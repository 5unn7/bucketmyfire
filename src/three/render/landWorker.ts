import { MeshBasicMaterial } from 'three';
import { STREAMED } from '../config';
import { loadMapData } from '../maps/loadMap';
import { farShape, groundMaker, nearShape, packTile } from '../meshes/streamedGround';
import { scatterStand } from '../meshes/streamedTrees';
import { World } from '../World';
import type { LandAsk, LandOrder, LandReply } from './landCrew';

/**
 * Works out tiles of land and forest away from the game's own thread, so flying never waits for the map and the map
 * never waits for a spare moment between frames. It grows its own copy of the same world (same seed, same baked
 * file) and runs the very functions the game would run, so a tile is the same whoever makes it.
 */
let make: ((ask: LandAsk) => Generator<void, unknown, void>) | null = null;
let grown: Promise<World> | null = null;

const post = (m: LandReply, move: Transferable[] = []): void => (self as unknown as { postMessage(m: unknown, move: Transferable[]): void }).postMessage(m, move);

self.onmessage = async ({ data }: MessageEvent<LandOrder>) => {
  try {
    if (data.do === 'grow') {
      grown = loadMapData(data.opts.regionId).then(() => new World(data.seed, data.opts));
      await grown;
    } else if (data.do === 'lay') {
      const world = await grown!;
      world.setPadLevels(data.pads);
      world.setClearings(data.clearings);
      const blank = new MeshBasicMaterial(); // the game puts its own materials on
      const near = groundMaker(world, blank, blank, nearShape(data.plan.mountains));
      const far = data.plan.mountains ? groundMaker(world, blank, blank, farShape) : null;
      make = (ask) => {
        if ('lod' in ask) return packed(ask.what === 'near' ? near.make(ask.cx, ask.cz, ask.lod, STREAMED.groundTile) : far!.make(ask.cx, ask.cz, ask.lod, farShape.tile));
        return scatterStand(world, data.plan, ask.what, ask.seed, ask.sun, ask.crown, ask.cx, ask.cz);
      };
      post({ ready: true });
    } else {
      const job = make!(data.ask);
      let step = job.next();
      while (!step.done) step = job.next();
      const move = new Set<Transferable>();
      buffers(step.value, move);
      post({ id: data.id, made: step.value }, [...move]);
    }
  } catch (err) {
    post({ failed: String(err) });
  }
};

function* packed(tile: ReturnType<ReturnType<typeof groundMaker>['make']>): Generator<void, unknown, void> {
  return packTile(yield* tile);
}

/** Every array in a reply is handed over, not copied. */
function buffers(v: unknown, out: Set<Transferable>): void {
  if (ArrayBuffer.isView(v)) out.add(v.buffer as ArrayBuffer);
  else if (v && typeof v === 'object') for (const inner of Object.values(v)) buffers(inner, out);
}

post({ up: true });
