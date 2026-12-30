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
  const pad = (c: { x: number; z: number }, gap: number = clear): { x: number; z: number } => {
    for (let r = 0; r <= 160; r += 10) for (let a = 0; a < 6.28; a += r ? 12 / r : 7) {
      const p = { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r };
      if (w.isOverWater(p.x, p.z) || w.slopeAt(p.x, p.z) > 0.18 || !open(p.x, p.z, 12) || !offRoad(p.x, p.z, gap)) continue;
      if (homes.every(([x, z]) => Math.hypot(x - p.x, z - p.z) > 26)) return p;
    }
    return gap > 0 ? pad(c, 0) : c; // nowhere clear of the traffic: a street will have to do
  };
  const offRoad = roadFinder(w.roads);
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
  // Water that really takes a bucket, looked for in widening rings. (The map's own distance to water stops counting at 300.)
  const water = (x: number, z: number): boolean => {
    for (let r = 0; r <= 700; r += 35) for (let a = 0; a < 6.28; a += r ? 35 / r : 7) if (w.isOverWater(x + Math.cos(a) * r, z + Math.sin(a) * r)) return true;
    return false;
  };
  return {
    // A base is met on its own helipad; a town on the nearest open ground.
    places: w.communities.map((c) => {
      const deck = c.kind === 'base' && pads.find((p) => Math.hypot(p.x - c.x, p.z - c.z) < 30);
      return { name: c.name, base: c.kind === 'base', pad: !!deck, ...(deck ? { x: deck.x, z: deck.z } : pad(c)) };
    }),
    roads: w.roads.filter((r) => r.name && r.pts.length > 2),
    roofs,
    peak: w.hasSnow ? ROAM.stunts.peakLevel : ROAM.stunts.hillLevel,
    outback: !w.hasSnow,
    prairie: (x, z) => w.prairieAt(x, z),
    shore: (x, z) => {
      const lake = w.raster && w.raster.shore(x, z) < 45 ? w.raster.nearLake(x, z) : null;
      return lake && (lake.name || 'water');
    },
    steep: (x, z) => w.slopeAt(x, z),
    groundAt: (x, z) => Math.max(w.groundHeightAt(x, z), solids ? solids.top(x, z, 9) : -Infinity),
    // Room for the rotor too: no more than a stray tree's chance of anything growing within reach of the blades.
    landable: (x, z) => !w.isOverWater(x, z) && w.slopeAt(x, z) < 0.8 && open(x, z, clear) && offRoad(x, z, clear) && [0, 1, 2, 3, 4, 5].every((k) => growth(x + Math.cos(k * 1.05) * 10, z + Math.sin(k * 1.05) * 10) < 0.12),
    clearable: (x, z) => w.slopeAt(x, z) < 0.35 && !w.isOverWater(x, z) && open(x, z, clear) && offRoad(x, z, clear),
    burnable: (x, z) => !w.isOverWater(x, z) && w.placement.fuelAt(x, z) > 0.35 && w.slopeAt(x, z) < 0.7,
    waterNear: water,
    inside: (x, z) => w.isInProvince(x, z),
    city: (x, z) => w.cityAt(x, z) > 0.02,
    built: (x, z) => w.builtAt(x, z) > 0.05,
  };
}

const CELL = 80;

/** Answers "is this spot at least `gap` from the edge of every road?" without walking the whole network each time. */
function roadFinder(roads: World['roads']): (x: number, z: number, gap: number) => boolean {
  type Seg = { ax: number; az: number; dx: number; dz: number; w: number };
  const cells = new Map<string, Seg[]>();
  const put = (i: number, j: number, s: Seg): void => {
    const k = `${i},${j}`;
    const have = cells.get(k);
    if (have) have.push(s);
    else cells.set(k, [s]);
  };
  for (const r of roads) for (let i = 1; i < r.pts.length; i++) {
    const [a, b] = [r.pts[i - 1], r.pts[i]];
    const s = { ax: a.x, az: a.z, dx: b.x - a.x, dz: b.z - a.z, w: r.width };
    const [x0, x1, z0, z1] = [Math.min(a.x, b.x), Math.max(a.x, b.x), Math.min(a.z, b.z), Math.max(a.z, b.z)].map((v) => Math.floor(v / CELL));
    for (let p = x0; p <= x1; p++) for (let q = z0; q <= z1; q++) put(p, q, s);
  }
  return (x, z, gap) => {
    if (gap <= 0) return true;
    const [i, j] = [Math.floor(x / CELL), Math.floor(z / CELL)];
    for (let p = i - 1; p <= i + 1; p++) for (let q = j - 1; q <= j + 1; q++) for (const s of cells.get(`${p},${q}`) ?? []) {
      const t = Math.max(0, Math.min(1, ((x - s.ax) * s.dx + (z - s.az) * s.dz) / (s.dx * s.dx + s.dz * s.dz || 1)));
      if (Math.hypot(x - s.ax - s.dx * t, z - s.az - s.dz * t) < s.w + gap) return false;
    }
    return true;
  };
}
