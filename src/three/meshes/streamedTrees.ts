import * as THREE from 'three';
import { STREAMED } from '../config';
import { TileStream } from '../render/TileStream';
import { createTreeField, type TreeCollider, type TreeField, type TreeFieldOptions, type TreeSpecies } from './trees';
import { speciesRng } from './treeSpecies';

/**
 * A forest for maps too big to plant all at once. Each tile is an ordinary tree field grown from its own seed, so a
 * tile you come back to has the same trees; it is planted as you approach and dropped once the fog has it. Looks like
 * one TreeField to the rest of the game. A tile that burned while you were away comes back as bare ground
 * (`sample` should return no trees on scorched ground).
 */
export interface StreamedTreeOptions extends Pick<TreeFieldOptions, 'heightAt' | 'sample' | 'burnable' | 'stature'> {
  perUnit2: number; // planting tries per square unit
  half: number; // half-width of the planted area
  seed: number;
  species: TreeSpecies;
  viewDist: number;
  onPlant?: (colliders: readonly TreeCollider[]) => void; // trees became solid
  onClear?: (colliders: readonly TreeCollider[]) => void; // and are gone again
}

interface Stand {
  field: TreeField;
  cx: number;
  cz: number;
  colliders: TreeCollider[]; // world space
}

export interface StreamedTrees extends TreeField {
  /** Plant for up to `budgetMs`; true once everything in view stands. */
  grow(camX: number, camZ: number, budgetMs: number): boolean;
}

export function createStreamedTrees(o: StreamedTreeOptions): StreamedTrees {
  const group = new THREE.Group();
  group.name = 'TreeField';
  const size = STREAMED.treeTile;
  const stream = new TileStream<Stand>({
    size,
    half: Math.floor(o.half / size) * size,
    lodAt: (d) => (d < o.viewDist ? 0 : -1),
    *make(cx, cz) {
      const field = createTreeField({
        candidates: Math.round(o.perUnit2 * size * size),
        size,
        heightAt: (x, z) => o.heightAt(cx + x, cz + z),
        sample: (x, z) => o.sample(cx + x, cz + z),
        rng: speciesRng(o.seed ^ Math.imul(Math.round(cx), 73856093) ^ Math.imul(Math.round(cz), 19349663)),
        species: o.species,
        burnable: o.burnable,
        stature: o.stature,
        viewDist: o.viewDist,
        deferred: true,
      });
      field.object.position.set(cx, 0, cz);
      while (!field.buildStep!(1)) yield;
      return { field, cx, cz, colliders: o.onPlant ? field.colliders.map((c) => ({ ...c, x: c.x + cx, z: c.z + cz })) : [] };
    },
    show: (s) => {
      group.add(s.field.object);
      o.onPlant?.(s.colliders);
    },
    drop: (s) => {
      group.remove(s.field.object);
      s.field.object.traverse((m) => m instanceof THREE.InstancedMesh && m.dispose()); // geometry + materials are the species'
      o.onClear?.(s.colliders);
    },
  });
  return {
    object: group,
    colliders: [],
    grow: (x, z, budgetMs) => stream.update(x, z, budgetMs),
    cull(x, z) {
      for (const s of stream.tiles()) s.field.cull(x - s.cx, z - s.cz);
    },
    updateFire(dt, heatAt) {
      for (const s of stream.tiles()) s.field.updateFire(dt, (x, z) => heatAt(x + s.cx, z + s.cz));
    },
  };
}
