import type { World } from '../World';
import type { CitySolids } from '../sim/CitySolids';
import type { CityData } from '../maps/cityData';
import { MISSIONS, ROAM } from '../config';
import type { JobLand } from './JobBoard';

/** The land as the job board sees it: open places to set down, fuel to burn, and in a city the roofs worth landing on. */
export function jobLand(w: World, city: CityData | null, solids: CitySolids | null, pads: readonly { x: number; z: number }[] = []): JobLand {
  const clear = MISSIONS.lzRadius * 0.72 + 1.5; // the painted ring and the whole aircraft, with nothing standing inside
  const homes = w.raster?.buildings ?? [];
  const open = (x: number, z: number, r: number): boolean => !solids || solids.top(x, z, r) === -Infinity;
  // Set down beside the houses, not on them: the nearest open, level, dry ground to each town's centre.
  const pad = (c: { x: number; z: number }): { x: number; z: number } => {
    for (let r = 0; r <= 160; r += 10) for (let a = 0; a < 6.28; a += r ? 12 / r : 7) {
      const p = { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r };
      if (w.isOverWater(p.x, p.z) || w.slopeAt(p.x, p.z) > 0.18 || !open(p.x, p.z, 12)) continue;
      if (homes.every(([x, z]) => Math.hypot(x - p.x, z - p.z) > 26)) return p;
    }
    return c;
  };
  const growth = (x: number, z: number): number => w.biomes.sample(x, z).treeDensity * w.clearingFactor(x, z);
  const roofs: { x: number; y: number; z: number }[] = [];
  if (city && solids) {
    for (const b of city.buildings) {
      if (b.height < ROAM.jobs.roofHeight || b.r < 10) continue;
      const y = solids.top(b.x, b.z);
      // The whole pad must be this roof: nothing standing higher beside it, no edge under the skids.
      const flat = y > -Infinity && [0, 1, 2, 3, 4, 5].every((k) => Math.abs(solids.top(b.x + Math.cos(k * 1.05) * 7, b.z + Math.sin(k * 1.05) * 7) - y) < 0.1) && solids.top(b.x, b.z, 9) <= y + 0.1;
      if (flat && w.isInProvince(b.x, b.z)) roofs.push({ x: b.x, y, z: b.z });
    }
  }
  return {
    // A base is met on its own helipad; a town on the nearest open ground.
    places: w.communities.map((c) => {
      const deck = c.kind === 'base' && pads.find((p) => Math.hypot(p.x - c.x, p.z - c.z) < 30);
      return { name: c.name, base: c.kind === 'base', pad: !!deck, ...(deck ? { x: deck.x, z: deck.z } : pad(c)) };
    }),
    roads: w.roads.filter((r) => r.name && r.pts.length > 2),
    roofs,
    groundAt: (x, z) => Math.max(w.groundHeightAt(x, z), solids ? solids.top(x, z, 9) : -Infinity),
    // Room for the rotor too: no more than a stray tree's chance of anything growing within reach of the blades.
    landable: (x, z) => !w.isOverWater(x, z) && w.slopeAt(x, z) < 0.8 && open(x, z, clear) && [0, 1, 2, 3, 4, 5].every((k) => growth(x + Math.cos(k * 1.05) * 10, z + Math.sin(k * 1.05) * 10) < 0.12),
    burnable: (x, z) => !w.isOverWater(x, z) && w.placement.fuelAt(x, z) > 0.35 && w.slopeAt(x, z) < 0.7,
    waterNear: (x, z) => w.isScoopWaterWithin(x, z, 700),
    inside: (x, z) => w.isInProvince(x, z),
    prairie: (x, z) => w.prairieAt(x, z),
    built: (x, z) => w.builtAt(x, z) > 0.05,
  };
}
