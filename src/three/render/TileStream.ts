import { STREAMED } from '../config';

/**
 * Loads a big map around the player: a grid of square tiles, each built nearest-first a few milliseconds a frame,
 * at a detail level set by its distance, and thrown away once it is well behind. What a tile holds is up to `make`.
 *
 * `make` is a generator so one tile can span frames: it yields between small pieces of work and returns the tile.
 * With a `send`, the slow half (`make`) is done by a background worker instead and only `place` runs here.
 * A tile changing detail stays on screen until its replacement is finished, so nothing ever blinks out.
 */
export interface TileJob<T, M = T> {
  size: number; // tile side (units)
  half: number; // tiles cover [-half, half] on both axes
  lodAt(distance: number): number; // detail level for a tile this far away (0 = finest), or -1 for none
  make(cx: number, cz: number, lod: number, size: number): Generator<void, M, void>;
  /** Turn what `make` worked out into the tile (default: it already is one). */
  place?(made: M, cx: number, cz: number, lod: number): Generator<void, T, void>;
  /** Hand `make` to the worker; `done(null)` if it failed. Returns false when there is none, and the tile is made here. */
  send?(cx: number, cz: number, lod: number, done: (made: M | null) => void): boolean;
  show(tile: T): void;
  drop(tile: T): void;
}

interface Slot<T> {
  lod: number;
  tile: T;
}

/** The way the player is looking, shared by every stream: what lies ahead is built first. Set once a frame. */
export const AHEAD = { x: 0, z: 0 };

export class TileStream<T, M = T> {
  private readonly n: number;
  private readonly reach: number; // no tile further than this is ever wanted
  private readonly live = new Map<number, Slot<T>>();
  private current: { key: number; lod: number; gen: Generator<void, T, void> } | null = null;
  private readonly asked = new Set<number>(); // with the worker
  private readonly back: { key: number; lod: number; made: M | null }[] = []; // from the worker, waiting to be placed
  /** Everything closer than this is built (Infinity once all that's in range is). */
  filled = 0;
  private idleAt = { x: Infinity, z: Infinity }; // where we last found nothing more to start

  constructor(private readonly job: TileJob<T, M>) {
    this.n = Math.round((job.half * 2) / job.size);
    let reach = 0;
    while (reach < job.half * 3 && job.lodAt(reach) >= 0) reach += job.size / 4;
    this.reach = reach;
  }

  /** Work for up to `budgetMs`. Returns true when everything in range is built at the right detail. */
  update(x: number, z: number, budgetMs: number): boolean {
    const t0 = performance.now();
    for (;;) {
      if (!this.current && !this.startNext(x, z)) return this.asked.size === 0;
      const step = this.current?.gen.next();
      if (step?.done) {
        const { key, lod } = this.current!;
        const old = this.live.get(key);
        this.job.show(step.value);
        if (old) this.job.drop(old.tile);
        this.live.set(key, { lod, tile: step.value });
        this.current = null;
        this.asked.delete(key);
        this.idleAt.x = Infinity;
      }
      if (performance.now() - t0 >= budgetMs) return false;
    }
  }

  /** Find something to do: a tile back from the worker, or the next one to make. False if there is nothing for now. */
  private startNext(x: number, z: number): boolean {
    const got = this.back.shift();
    if (got) {
      const [cx, cz] = this.centre(got.key);
      if (got.made !== null && this.job.lodAt(Math.max(0, this.away(got.key, x, z) - this.job.size * 0.25)) >= 0) this.current = { key: got.key, lod: got.lod, gen: this.placed(got.made, cx, cz, got.lod) };
      else this.asked.delete(got.key); // left behind while it was being made
      this.idleAt.x = Infinity;
      return true;
    }
    if (this.asked.size >= STREAMED.asks || Math.hypot(x - this.idleAt.x, z - this.idleAt.z) < this.job.size * 0.08) return false;
    const next = this.pick(x, z);
    if (!next) {
      this.idleAt = { x, z };
      return false;
    }
    const { key, lod } = next;
    const [cx, cz] = this.centre(key);
    this.asked.add(key);
    if (!this.job.send?.(cx, cz, lod, (made) => this.back.push({ key, lod, made }))) this.current = { key, lod, gen: this.whole(cx, cz, lod) };
    return true;
  }

  private *whole(cx: number, cz: number, lod: number): Generator<void, T, void> {
    return yield* this.placed(yield* this.job.make(cx, cz, lod, this.job.size), cx, cz, lod);
  }

  private *placed(made: M, cx: number, cz: number, lod: number): Generator<void, T, void> {
    return this.job.place ? yield* this.job.place(made, cx, cz, lod) : (made as unknown as T);
  }

  private centre(key: number): [number, number] {
    const { size, half } = this.job;
    return [((key % this.n) + 0.5) * size - half, (Math.floor(key / this.n) + 0.5) * size - half];
  }

  /** From a point to the nearest edge of a tile. */
  private away(key: number, x: number, z: number): number {
    const { size, half } = this.job;
    const dx = Math.max(0, Math.abs(x - ((key % this.n) + 0.5) * size + half) - size / 2);
    const dz = Math.max(0, Math.abs(z - (Math.floor(key / this.n) + 0.5) * size + half) - size / 2);
    return Math.sqrt(dx * dx + dz * dz);
  }

  tiles(): T[] {
    return [...this.live.values()].map((s) => s.tile);
  }

  /** The most urgent tile: nearest first, sooner if it lies ahead, and a gap before a tile that only needs more detail. Also drops far tiles. */
  private pick(x: number, z: number): { key: number; lod: number } | null {
    const { size, half } = this.job;
    let best = Infinity;
    let gap = Infinity;
    let next: { key: number; lod: number } | null = null;
    for (const [k, have] of this.live) {
      if (this.job.lodAt(Math.max(0, this.away(k, x, z) - size * 0.25)) >= 0) continue;
      this.job.drop(have.tile);
      this.live.delete(k);
    }
    const first = (at: number): number => Math.max(0, Math.floor((at + half - this.reach) / size));
    const last = (at: number): number => Math.min(this.n - 1, Math.floor((at + half + this.reach) / size));
    for (let j = first(z), jEnd = last(z); j <= jEnd; j++) {
      for (let i = first(x), iEnd = last(x); i <= iEnd; i++) {
        const key = j * this.n + i;
        const d = this.away(key, x, z);
        const have = this.live.get(key);
        let lod = this.job.lodAt(d);
        if (have) {
          // Leave a tile alone until it is clearly in the next band, so hovering on a line doesn't rebuild it.
          if (lod !== have.lod && this.job.lodAt(Math.max(0, d - size * 0.25)) === have.lod) lod = have.lod;
          if (lod === have.lod) continue;
        }
        if (lod < 0) continue;
        if (!have) gap = Math.min(gap, d);
        if (this.asked.has(key)) continue;
        const [cx, cz] = this.centre(key);
        const ahead = d > 0 ? ((cx - x) * AHEAD.x + (cz - z) * AHEAD.z) / Math.hypot(cx - x, cz - z) : 1; // 1 dead ahead, -1 behind
        // Losing detail can wait for ever; gaining it matters most close by.
        const urgency = d * (1.4 - 0.4 * ahead) + (!have ? 0 : lod > have.lod ? 9000 : STREAMED.sharpenAfter);
        if (urgency < best) {
          best = urgency;
          next = { key, lod };
        }
      }
    }
    this.filled = gap;
    return next;
  }
}
