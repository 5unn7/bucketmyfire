import * as THREE from 'three';
import { STREAMED } from '../config';
import { TileStream, type TileJob } from '../render/TileStream';
import type { World } from '../World';
import { forestSample, type ForestPlan, type TreeKind } from '../world/forest';
import { createTreeField, fellTrees, scatterTrees, type PackedCell, type TreeCollider, type TreeField, type TreeSpecies } from './trees';
import { speciesRng } from './treeSpecies';

/**
 * A forest for maps too big to plant all at once. Each tile is an ordinary tree field grown from its own seed, so a
 * tile you come back to has the same trees; it is planted as you approach and dropped once the fog has it. Looks like
 * one TreeField to the rest of the game. A tile that burned while you were away comes back as bare ground (`burnt`).
 */
export interface StreamedTreeOptions {
  world: World;
  plan: ForestPlan;
  kind: TreeKind;
  seed: number;
  species: TreeSpecies;
  burnable: boolean;
  viewDist: number;
  thin?: number; // see TreeFieldOptions
  sun: { x: number; y: number; z: number };
  burnt: (x: number, z: number) => boolean;
  send?: TileJob<Stand, ScatteredStand>['send'];
  onPlant: (colliders: readonly TreeCollider[]) => void; // trees became solid
  onClear: (colliders: readonly TreeCollider[]) => void; // and are gone again
}

/** A tile's trees as plain arrays: what the background worker hands over. */
export interface ScatteredStand {
  cells: PackedCell[];
  solid: Float32Array<ArrayBuffer>; // x, z, base, top, radius of each tree (x and z from the tile's centre)
}

export interface Stand {
  field: TreeField;
  cx: number;
  cz: number;
  solid: Float32Array; // as in ScatteredStand
  colliders: TreeCollider[]; // world space, made once the helicopter comes near
}

export interface StreamedTrees extends TreeField {
  /** Plant for up to `budgetMs`; true once everything in view stands. */
  update(camX: number, camZ: number, budgetMs: number): boolean;
  readonly filled: number;
  /** Clear the trees already standing within `r`, and keep the spot clear in every tile planted from now on. */
  fell(x: number, z: number, r: number): void;
}

/** Scatter one tile of one kind of tree. Runs in the worker, or a little at a time in the game where there is none. */
export function* scatterStand(world: World, plan: ForestPlan, kind: TreeKind, seed: number, sun: { x: number; y: number; z: number }, crown: Pick<TreeSpecies, 'apex' | 'collideRadius'>, cx: number, cz: number): Generator<void, ScatteredStand, void> {
  const size = STREAMED.treeTile;
  const sample = forestSample(world, plan, kind, sun);
  const { plant, pack, colliders } = scatterTrees(
    {
      size,
      heightAt: (x, z) => world.groundHeightAt(cx + x, cz + z),
      sample: (x, z) => sample(cx + x, cz + z),
      rng: speciesRng(seed ^ Math.imul(Math.round(cx), 73856093) ^ Math.imul(Math.round(cz), 19349663)),
      stature: plan.stature,
    },
    crown,
  );
  const tries = Math.round(plan.tries[kind] * size * size);
  for (let i = 0; i < tries; i++) {
    plant(i);
    if ((i & 31) === 31) yield;
  }
  const cells: PackedCell[] = [];
  for (const c of pack()) {
    cells.push(c);
    yield;
  }
  const solid = new Float32Array(colliders.length * 5);
  colliders.forEach((c, i) => solid.set([c.x, c.z, c.baseY, c.topY, c.radius], i * 5));
  return { cells, solid };
}

/** Take the trees out that stand on burnt ground. */
function unburnt(s: ScatteredStand, burnt: (x: number, z: number) => boolean): ScatteredStand {
  const pick = (from: Float32Array<ArrayBuffer>, width: number, keep: readonly number[]): Float32Array<ArrayBuffer> => {
    const out = new Float32Array(keep.length * width);
    keep.forEach((k, i) => out.set(from.subarray(k * width, (k + 1) * width), i * width));
    return out;
  };
  const kept = (n: number, x: (i: number) => number, z: (i: number) => number): number[] => Array.from({ length: n }, (_, i) => i).filter((i) => !burnt(x(i), z(i)));
  return {
    cells: s.cells
      .map((c) => {
        const keep = kept(c.mats.length / 16, (i) => c.mats[i * 16 + 12], (i) => c.mats[i * 16 + 14]);
        return { ...c, mats: pick(c.mats, 16, keep), cols: pick(c.cols, 3, keep) };
      })
      .filter((c) => c.mats.length),
    solid: pick(s.solid, 5, kept(s.solid.length / 5, (i) => s.solid[i * 5], (i) => s.solid[i * 5 + 1])),
  };
}

export function createStreamedTrees(o: StreamedTreeOptions): StreamedTrees {
  const group = new THREE.Group();
  group.name = 'TreeField';
  const size = STREAMED.treeTile;
  const felled: { x: number; z: number; r: number }[] = [];
  const clear = (s: Stand, x: number, z: number, r: number): void => {
    if (Math.max(Math.abs(x - s.cx), Math.abs(z - s.cz)) > size / 2 + r) return;
    fellTrees(s.field, x - s.cx, z - s.cz, r);
    for (let i = 0; i < s.solid.length; i += 5) if (Math.hypot(s.solid[i] + s.cx - x, s.solid[i + 1] + s.cz - z) <= r) s.solid[i + 3] = s.solid[i + 2] = -1e6; // not solid once it hardens, either
  };
  const stream = new TileStream<Stand, ScatteredStand>({
    size,
    half: Math.floor(o.world.raster!.half / size) * size,
    lodAt: (d) => (d < o.viewDist ? 0 : -1),
    send: o.send,
    make: (cx, cz) => scatterStand(o.world, o.plan, o.kind, o.seed, o.sun, o.species, cx, cz),
    *place(made, cx, cz) {
      const { cells, solid } = unburnt(made, (x, z) => o.burnt(cx + x, cz + z));
      yield;
      const field = createTreeField({ candidates: 0, size, stand: { cells, colliders: [] }, species: o.species, burnable: o.burnable, viewDist: o.viewDist, thin: o.thin, deferred: true });
      field.object.position.set(cx, 0, cz);
      while (!field.buildStep!(1)) yield;
      return { field, cx, cz, solid, colliders: [] };
    },
    show: (s) => {
      for (const f of felled) clear(s, f.x, f.z, f.r); // cut while this tile was still being planted
      group.add(s.field.object);
    },
    drop: (s) => {
      group.remove(s.field.object);
      s.field.object.traverse((m) => m instanceof THREE.InstancedMesh && m.dispose()); // geometry + materials are the species'
      o.onClear(s.colliders);
    },
  });
  /** Trees become solid as the helicopter nears their tile, a few hundred a frame. */
  const harden = (x: number, z: number): void => {
    let left = 300;
    for (const s of stream.tiles()) {
      const done = s.colliders.length;
      if (done * 5 >= s.solid.length || Math.max(Math.abs(x - s.cx), Math.abs(z - s.cz)) > size / 2 + STREAMED.solidWithin) continue;
      for (let i = done * 5; i < s.solid.length && left > 0; i += 5, left--) s.colliders.push({ x: s.solid[i] + s.cx, z: s.solid[i + 1] + s.cz, baseY: s.solid[i + 2], topY: s.solid[i + 3], radius: s.solid[i + 4] });
      o.onPlant(s.colliders.slice(done));
      if (left <= 0) return;
    }
  };
  return {
    object: group,
    colliders: [],
    get filled() {
      return stream.filled;
    },
    update: (x, z, budgetMs) => stream.update(x, z, budgetMs),
    fell(x, z, r) {
      felled.push({ x, z, r });
      for (const s of stream.tiles()) clear(s, x, z, r);
    },
    cull(x, z, share) {
      harden(x, z);
      for (const s of stream.tiles()) s.field.cull(x - s.cx, z - s.cz, share);
    },
    updateFire(dt, heatAt, near) {
      for (const s of stream.tiles()) s.field.updateFire(dt, (x, z) => heatAt(x + s.cx, z + s.cz), near && ((x, z, r) => near(x + s.cx, z + s.cz, r)));
    },
  };
}
