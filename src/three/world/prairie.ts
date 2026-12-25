import { PRAIRIE } from '../config';
import type { World } from '../World';

/**
 * How the open prairie changes what grows. Look and tree cover only: ground height, water, fire fuel and
 * mission placement never read this, so the rules of the game are the same in the south as in the north.
 */

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Soft blobs in 0..1, about 60 units across: where a poplar bluff stands in a sea of crops. */
function bluffs(x: number, z: number): number {
  return 0.5 + 0.25 * (Math.sin(x * 0.071 + 1.7 * Math.sin(z * 0.043)) + Math.sin(z * 0.083 + 1.9 * Math.sin(x * 0.037 + 2)));
}

/** Tree-density multiplier: spruce give way entirely; poplar and birch hold on in bluffs and along water. */
export function prairieTrees(world: World, x: number, z: number, kind: 'spruce' | 'leafy'): number {
  const p = world.prairieAt(x, z);
  if (p <= 0) return 1;
  const river = 1 - smooth(PRAIRIE.riverside[0], PRAIRIE.riverside[1], world.distanceToWater(x, z));
  const stand = Math.max(river * 0.6, smooth(0.76, 0.88, bluffs(x, z)));
  return 1 - p + p * stand * (kind === 'leafy' ? PRAIRIE.bluffTrees : PRAIRIE.bluffTrees * 0.08);
}
