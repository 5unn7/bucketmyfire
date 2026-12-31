import { CITY, MOUNTAIN } from '../config';
import type { World } from '../World';
import type { TreeSample } from '../meshes/trees';
import { prairieTrees } from './prairie';

/**
 * Where trees stand on a baked map, and what colour they are. A pure function of the world and this plan, so the
 * game and its background worker (render/landWorker.ts) plant exactly the same forest.
 */
export type TreeKind = 'spruce' | 'leafy' | 'snag';

export interface ForestPlan {
  spawn: { x: number; z: number };
  nearR: number; // a patch planted before the first frame covers this circle around the spawn
  leafy: number; // share of birch and aspen among the spruce, against the small maps
  tries: Record<TreeKind, number>; // planting tries per square unit
  stature: { height: number; girth: number };
}

/** 0..1 room for a tree here: none in the clearings, nor in the shallows along a river's drawn shoreline. */
export function treeRoom(world: World, x: number, z: number): number {
  const r = world.nearestRiver(x, z);
  return r && r.d < r.river.width + 2 ? 0 : world.clearingFactor(x, z);
}

/** 1 in real forest, 0 among city streets, where the trees are planted broadleaves instead. Always 1 outside a city. */
export function wild(world: World, x: number, z: number): number {
  const city = world.cityAt(x, z);
  return city ? 1 - city * (1 - Math.min(1, Math.max(0, (world.raster!.trees(x, z) - 0.35) / 0.25))) : 1;
}

/**
 * How a fire burns here: 0 in standing trees, 1 in grass, crops and open brush. Reads the trees that are really
 * planted (a poplar bluff in a wheat field burns as forest), not the fuel, which is as high on farmland as in the woods.
 */
export function grassAt(world: World, x: number, z: number): number {
  const trees = world.biomes.sample(x, z).treeDensity * world.clearingFactor(x, z) * Math.max(prairieTrees(world, x, z, 'spruce'), prairieTrees(world, x, z, 'leafy') * 0.6);
  const t = Math.min(1, Math.max(0, (trees - 0.12) / 0.26));
  return 1 - t * t * (3 - 2 * t);
}

/** `sun`: the direction to the sun. Trees standing in a hill's shadow are planted darker. */
export function forestSample(world: World, plan: ForestPlan, kind: TreeKind, sun: { x: number; y: number; z: number }): (x: number, z: number) => TreeSample {
  const rise = sun.y / (Math.hypot(sun.x, sun.z) || 1);
  const shade = (x: number, z: number, tint: [number, number, number]): [number, number, number] => {
    const lit = Math.min(1, Math.max(0, (rise - world.ridgeToSun(x, z, world.groundHeightAt(x, z) + 6)) * 8 + 0.5));
    const k = MOUNTAIN.shadeTree + (1 - MOUNTAIN.shadeTree) * lit;
    return [tint[0] * k, tint[1] * k, tint[2] * k];
  };
  if (kind === 'spruce') {
    return (x, z) => {
      const s = world.biomes.sample(x, z);
      const t = Math.min(1, Math.max(0, (Math.hypot(x - plan.spawn.x, z - plan.spawn.z) - plan.nearR) / 90));
      const nearFade = t * t * (3 - 2 * t); // 0 inside nearR (the near patch owns it), 1 just past it
      const treeDensity = s.treeDensity * treeRoom(world, x, z) * world.authoredFoliageMul(x, z) * prairieTrees(world, x, z, 'spruce') * wild(world, x, z) * nearFade;
      return { treeDensity, treeTint: treeDensity > 0 ? shade(x, z, s.treeTint) : s.treeTint };
    };
  }
  const cover = (x: number, z: number): number => world.biomes.sample(x, z).treeDensity * world.clearingFactor(x, z) * prairieTrees(world, x, z, 'leafy');
  if (kind === 'snag') return (x, z) => ({ treeDensity: cover(x, z) * 0.07, treeTint: [0.3, 0.28, 0.25] });
  return (x, z) => {
    const share = CITY.streetTrees + (plan.leafy - CITY.streetTrees) * wild(world, x, z);
    const treeDensity = cover(x, z) * 0.38 * share;
    const tint: [number, number, number] = world.cityAt(x, z) > 0.5 ? [0.36, 0.5, 0.24] : [0.62, 0.66, 0.33];
    return { treeDensity, treeTint: treeDensity > 0 ? shade(x, z, tint) : tint };
  };
}
