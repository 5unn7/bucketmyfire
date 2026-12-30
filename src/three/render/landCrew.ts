import type { TreeSpecies } from '../meshes/trees';
import type { World, WorldOptions } from '../World';
import type { ForestPlan, TreeKind } from '../world/forest';

/** One tile to work out: a layer of ground, or a kind of tree. */
export type LandAsk =
  | { what: 'near' | 'far'; cx: number; cz: number; lod: number }
  | { what: TreeKind; cx: number; cz: number; seed: number; sun: { x: number; y: number; z: number }; crown: Pick<TreeSpecies, 'apex' | 'collideRadius'> };

export type LandOrder =
  | { do: 'grow'; seed: number; opts: WorldOptions }
  | { do: 'lay'; pads: Parameters<World['setPadLevels']>[0]; clearings: Parameters<World['setClearings']>[0]; plan: ForestPlan }
  | { do: 'make'; id: number; ask: LandAsk };

export type LandReply = { up: true } | { ready: true } | { id: number; made: unknown } | { failed: string };

/**
 * The game's side of the background worker (landWorker.ts). Until it is ready, and for good if the browser won't run
 * one or it ever fails, `send` answers false and tiles are made between frames as before.
 */
export class LandCrew {
  /** One that is waiting for a game: called up before the first, or left by the last when it was retried. */
  private static spare: LandCrew | null = null;

  /** Call one up for this world, or take the spare if it already knows it. */
  static for(seed: number, opts: WorldOptions): LandCrew {
    const key = JSON.stringify([seed, opts.regionId, opts.pins, opts.homeBase]);
    const spare = LandCrew.spare;
    LandCrew.spare = null;
    if (spare?.key === key) return spare;
    spare?.stop();
    return new LandCrew(key, seed, opts);
  }

  /** Call one up ahead of the game, which holds the page still while it is built: the worker grows its world meanwhile. */
  static async early(seed: number, opts: WorldOptions): Promise<void> {
    const crew = LandCrew.for(seed, opts);
    LandCrew.spare = crew;
    await Promise.race([crew.up, new Promise((r) => setTimeout(r, 2500))]);
  }

  private worker: Worker | null = null;
  private ready = false;
  private id = 0;
  private readonly waiting = new Map<number, (made: unknown) => void>();
  private readonly up: Promise<void>;

  private constructor(private readonly key: string, seed: number, opts: WorldOptions) {
    let up!: () => void;
    this.up = new Promise((r) => (up = r));
    if (typeof Worker === 'undefined' || new URLSearchParams(location.search).has('nocrew')) {
      up();
      return;
    }
    try {
      this.worker = new Worker(new URL('./landWorker.ts', import.meta.url), { type: 'module' });
    } catch {
      up();
      return;
    }
    this.worker.onerror = () => {
      this.stop();
      up();
    };
    this.worker.onmessage = ({ data }: MessageEvent<LandReply>) => {
      if ('up' in data) up();
      else if ('ready' in data) this.ready = true;
      else if ('failed' in data) {
        console.warn('[bmf] land worker stopped, building between frames:', data.failed);
        this.stop();
      } else {
        this.waiting.get(data.id)?.(data.made);
        this.waiting.delete(data.id);
      }
    };
    this.order({ do: 'grow', seed, opts });
  }

  /** The world is final: pads graded, clearings set. */
  lay(pads: Parameters<World['setPadLevels']>[0], clearings: Parameters<World['setClearings']>[0], plan: ForestPlan): void {
    this.order({ do: 'lay', pads, clearings, plan });
  }

  send<M>(ask: LandAsk, done: (made: M | null) => void): boolean {
    if (!this.ready) return false;
    this.waiting.set(++this.id, done as (made: unknown) => void);
    this.order({ do: 'make', id: this.id, ask });
    return true;
  }

  /** This game is over. A retry of the same mission picks the worker up again, world and all. */
  dispose(): void {
    this.waiting.clear();
    this.ready = false; // until the next game lays out its own pads and clearings
    if (!this.worker || LandCrew.spare) return this.stop();
    LandCrew.spare = this;
  }

  private stop(): void {
    this.worker?.terminate();
    this.worker = null;
    this.ready = false;
    for (const done of this.waiting.values()) done(null);
    this.waiting.clear();
  }

  private order(o: LandOrder): void {
    this.worker?.postMessage(o);
  }
}
