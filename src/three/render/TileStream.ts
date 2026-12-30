/**
 * Loads a big map around the player: a grid of square tiles, each built nearest-first a few milliseconds a frame,
 * at a detail level set by its distance, and thrown away once it is well behind. What a tile holds is up to `make`.
 *
 * `make` is a generator so one tile can span frames: it yields between small pieces of work and returns the tile.
 * A tile changing detail stays on screen until its replacement is finished, so nothing ever blinks out.
 */
export interface TileJob<T> {
  size: number; // tile side (units)
  half: number; // tiles cover [-half, half] on both axes
  lodAt(distance: number): number; // detail level for a tile this far away (0 = finest), or -1 for none
  make(cx: number, cz: number, lod: number, size: number): Generator<void, T, void>;
  show(tile: T): void;
  drop(tile: T): void;
}

interface Slot<T> {
  lod: number;
  tile: T;
}

export class TileStream<T> {
  private readonly n: number;
  private readonly reach: number; // no tile further than this is ever wanted
  private readonly live = new Map<number, Slot<T>>();
  private current: { key: number; lod: number; gen: Generator<void, T, void> } | null = null;
  /** Everything closer than this is built (Infinity once all that's in range is). */
  filled = 0;
  private idleAt = { x: Infinity, z: Infinity }; // where we last found nothing to do

  constructor(private readonly job: TileJob<T>) {
    this.n = Math.round((job.half * 2) / job.size);
    let reach = 0;
    while (reach < job.half * 3 && job.lodAt(reach) >= 0) reach += job.size / 4;
    this.reach = reach;
  }

  /** Work for up to `budgetMs`. Returns true when everything in range is built at the right detail. */
  update(x: number, z: number, budgetMs: number): boolean {
    const t0 = performance.now();
    for (;;) {
      if (!this.current) {
        if (Math.hypot(x - this.idleAt.x, z - this.idleAt.z) < this.job.size * 0.08) return true;
        if (!this.pick(x, z)) {
          this.idleAt = { x, z };
          return true;
        }
      }
      const step = this.current!.gen.next();
      if (step.done) {
        const { key, lod } = this.current!;
        const old = this.live.get(key);
        this.job.show(step.value);
        if (old) this.job.drop(old.tile);
        this.live.set(key, { lod, tile: step.value });
        this.current = null;
      }
      if (performance.now() - t0 >= budgetMs) return false;
    }
  }

  tiles(): T[] {
    return [...this.live.values()].map((s) => s.tile);
  }

  /** Queue the most urgent tile: anything missing first, then wrong detail, nearest first. Also drops far tiles. */
  private pick(x: number, z: number): boolean {
    const { size, half } = this.job;
    let best = Infinity;
    let gap = Infinity;
    let key = -1;
    let lod = 0;
    const away = (i: number, j: number): number => {
      const dx = Math.max(0, Math.abs(x - (i + 0.5) * size + half) - size / 2);
      const dz = Math.max(0, Math.abs(z - (j + 0.5) * size + half) - size / 2);
      return Math.sqrt(dx * dx + dz * dz);
    };
    for (const [k, have] of this.live) {
      if (this.job.lodAt(Math.max(0, away(k % this.n, Math.floor(k / this.n)) - size * 0.25)) >= 0) continue;
      this.job.drop(have.tile);
      this.live.delete(k);
    }
    const first = (at: number): number => Math.max(0, Math.floor((at + half - this.reach) / size));
    const last = (at: number): number => Math.min(this.n - 1, Math.floor((at + half + this.reach) / size));
    for (let j = first(z), jEnd = last(z); j <= jEnd; j++) {
      for (let i = first(x), iEnd = last(x); i <= iEnd; i++) {
        const d = away(i, j);
        const k = j * this.n + i;
        const have = this.live.get(k);
        let want = this.job.lodAt(d);
        if (have) {
          // Leave a tile alone until it is clearly in the next band, so hovering on a line doesn't rebuild it.
          if (want !== have.lod && this.job.lodAt(Math.max(0, d - size * 0.25)) === have.lod) want = have.lod;
          if (want === have.lod || want < 0) continue;
        }
        if (want < 0) continue;
        if (!have) gap = Math.min(gap, d);
        const urgency = d + (have ? 4000 : 0);
        if (urgency < best) {
          best = urgency;
          key = k;
          lod = want;
        }
      }
    }
    this.filled = gap;
    if (key < 0) return false;
    const cx = ((key % this.n) + 0.5) * size - half;
    const cz = (Math.floor(key / this.n) + 0.5) * size - half;
    this.current = { key, lod, gen: this.job.make(cx, cz, lod, size) };
    return true;
  }
}
