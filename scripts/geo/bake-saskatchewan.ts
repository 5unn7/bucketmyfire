/*
 * Lays out Saskatchewan and writes public/maps/saskatchewan.bin (format: src/three/maps/groundRaster.ts).
 *
 * Real elevation, lakes and rivers at 1:45, the scale of the British Columbia map. The province tilts 400 m from south-west to
 * north-east, which nobody in a helicopter can see but which would turn every river into a staircase, so heights here
 * are taken above the nearest big water instead: hills and valleys keep their real shape and all rivers lie level.
 * High ground (the Cypress Hills, the Pasquia, the Athabasca shore) is then carved by running water as in bake-bc.ts, the
 * prairie rivers get the deep flat-floored valleys they really run in, and the Shield gets its thousands of lakes.
 *
 * Run: npm run bake:saskatchewan && npm run verify:world -- --update
 */
import { borderOf, computeWorldFrame, placer } from '../../src/three/World';
import type { RasterLake } from '../../src/three/maps/groundRaster';
import { SASKATCHEWAN as REGION } from '../../src/three/maps/saskatchewan/region';
import { Noise2D } from '../../src/three/world/noise';
import { makeGrid, type Box } from './grid';
import { elevation, naturalEarth, type LonLat } from './publicData';
import { RADIUS, settle, straightReaches, type Size, type Town } from './settle';
import { clamp, dist, lerp, rolling, smooth, smoothLine, stream, toRing, writeMap, type P } from './tools';

const OUT = process.argv[2] ?? 'public/maps/saskatchewan.bin';
const CELL = 24;
const MARGIN = 2300; // land past the outline, so the fog and not an edge ends the view
const REACH = 300;
const BANK = 80; // shore to natural ground
const RISE = 0.45; // units of height per real metre, as in British Columbia
const BOX: [number, number, number, number] = [-121, 47.5, -91, 61.2];

const rnd = stream(0x5a5c);
const fbm = rolling(new Noise2D(9157));

// --- Frame ----------------------------------------------------------------------------------------------------------
const geo = REGION.geo!;
const frame = computeWorldFrame(geo);
const place = placer(geo, frame);
const project = (lat: number, lon: number): P => place.toWorld(lat, lon);
const N = 2 * Math.ceil((Math.max(frame.sizeX, frame.sizeZ) / 2 + MARGIN) / CELL);
const HALF = (N * CELL) / 2;
const { at, cellOf, envelope, blur, lineField, ringField, around, erode } = makeGrid(N, CELL, REACH);
const border = borderOf(geo, place, null);
const inProvince = (p: P): number => -toRing(p, border);
const cells = <T extends Float32Array | Uint8Array>(into: T, f: (i: number) => number): T => {
  for (let i = 0; i < into.length; i++) into[i] = f(i);
  return into;
};
const field = (f: (i: number) => number): Float32Array => cells(new Float32Array(N * N), f);
console.log(`${frame.sizeX.toFixed(0)} x ${frame.sizeZ.toFixed(0)} units, ${N} x ${N} cells, 1:${(1000 / frame.uPerKm / 1.2094).toFixed(0)}`);

const LAT = new Float32Array(N * N);
const LON = new Float32Array(N * N);
for (let i = 0; i < LAT.length; i++) {
  const p = at(i);
  const g = place.toLatLon(p.x, p.z);
  [LAT[i], LON[i]] = [g.lat, g.lon];
}
/** 1 on the Canadian Shield (bare rock, lake after lake), 0 on the plains south-west of it. */
const SHIELD = field((i) => smooth(-0.5, 0.5, LAT[i] - 54.6 - 0.24 * (-102 - LON[i]) + 0.5 * fbm(at(i).x, at(i).z, 1500)));
/** 1 in farm country, 0 in the forest: the same line World.prairieAt draws. */
const { prairie } = REGION;
const PLAINS = field((i) => smooth(prairie!.north, prairie!.south, LAT[i] - prairie!.lean * (LON[i] - prairie!.about)) );

// --- The lie of the land ----------------------------------------------------------------------------------------------
const metres = await elevation(BOX, 8);
const DEM = blur(field((i) => Math.max(150, metres(clamp(LON[i], BOX[0], BOX[2]), clamp(LAT[i], BOX[1], BOX[3])))), 1);
const cellsPerKm = frame.uPerKm / CELL;
const DATUM = envelope(DEM, Math.round(38 * cellsPerKm), Math.min); // the lowest ground within a morning's drive, smoothed
// Squeezed this close together, the long low uplands would stand up like mountains: only the Cypress Hills keep their full height.
const ABOVE = field((i) => {
  const h = Math.max(0, DEM[i] - DATUM[i]) * RISE;
  const cypress = smooth(50.4, 49.9, LAT[i]) * smooth(-107.9, -108.6, LON[i]);
  return Math.min(h, lerp(45 + Math.max(0, h - 45) * 0.4, h, cypress));
});
{
  // The few big hills stand a little taller than life, or from the air they would be lost in so much flat country.
  const [lo, hi] = [envelope(ABOVE, 8, Math.min), envelope(ABOVE, 8, Math.max)];
  for (let i = 0; i < ABOVE.length; i++) ABOVE[i] = lo[i] + (ABOVE[i] - lo[i]) * (1 + 0.5 * smooth(45, 95, hi[i] - lo[i]));
}
const FLOOR = envelope(ABOVE, 8, Math.min);
const CREST = envelope(ABOVE, 8, Math.max);
const RELIEF = field((i) => CREST[i] - FLOOR[i]);

// --- Water from the map data ----------------------------------------------------------------------------------------------
interface Water {
  name: string;
  level: number;
}
const waters: Water[] = [];
const F = new Float32Array(N * N).fill(REACH);
const ID = new Uint8Array(N * N);
const pts = (line: readonly LonLat[]): P[] => {
  const out: P[] = [];
  for (const [lon, lat] of line) {
    const p = project(lat, lon);
    if (!out.length || dist(p, out[out.length - 1]) > 9) out.push(p);
  }
  return out;
};
const idOf = (w: Water): number => {
  const id = waters.indexOf(w) + 1 || waters.push(w);
  if (id > 254) throw new Error('the file holds 254 waters');
  return id;
};
function flood(w: Water, f: (i: number) => number, [j0, j1, k0, k1]: Box): void {
  const id = idOf(w);
  for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
    const i = j * N + k;
    const d = f(i);
    if (d < F[i]) [F[i], ID[i]] = [d, id];
  }
}
const shoreNoise = (i: number): number => 11 * fbm(at(i).x, at(i).z, 210) + 5 * fbm(at(i).z, at(i).x, 80);

interface Lake { ring: P[]; water: Water; name: string }
const lakes: Lake[] = [];
for (const l of [...(await naturalEarth('ne_10m_lakes', BOX)), ...(await naturalEarth('ne_10m_lakes_north_america', BOX))]) {
  for (const ring of l.rings.map(pts)) {
    if (ring.length < 4) continue;
    const xs = ring.map((p) => p.x);
    const zs = ring.map((p) => p.z);
    const span = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    const mid = { x: (Math.max(...xs) + Math.min(...xs)) / 2, z: (Math.max(...zs) + Math.min(...zs)) / 2 };
    if (span < (l.name ? 110 : 170) || Math.max(Math.abs(mid.x), Math.abs(mid.z)) > HALF || inProvince(mid) < -1500) continue;
    const name = !l.name || /Lake|Lac|Reservoir/.test(l.name) ? l.name.replace('Lac la', 'Lac La') : `${l.name} Lake`;
    lakes.push({ ring, name, water: { name, level: -1 } });
  }
}
const RIVERS: Record<string, { half: number; deep?: number; floor?: number }> = {
  // half: half the width of the water; deep: how far its valley is cut below the plain; floor: half the width of the valley floor
  Saskatchewan: { half: 34, deep: 22 }, 'North Saskatchewan': { half: 28, deep: 32 }, 'South Saskatchewan': { half: 28, deep: 36 }, Churchill: { half: 40 },
  "Qu'Appelle": { half: 13, deep: 50, floor: 120 }, Assiniboine: { half: 14, deep: 34, floor: 90 }, Battle: { half: 14, deep: 32, floor: 80 }, Frenchman: { half: 12, deep: 44, floor: 90 },
  Souris: { half: 13, deep: 18 }, 'Red Deer': { half: 18, deep: 18 }, Carrot: { half: 13 }, 'Swift Current': { half: 12, deep: 16 }, 'Moose Jaw': { half: 12, deep: 14 }, Torch: { half: 13, deep: 16 },
  Beaver: { half: 18, deep: 22 }, Waterhen: { half: 15 }, Clearwater: { half: 20, deep: 66, floor: 80 }, Cree: { half: 20 }, Geikie: { half: 18 }, MacFarlane: { half: 15 }, William: { half: 15 },
  Foster: { half: 15 }, Montreal: { half: 15 }, Wathaman: { half: 15 }, Mudjatik: { half: 15 }, Haultain: { half: 15 }, 'Sturgeon-Weir': { half: 18 }, Mossy: { half: 13 }, Smoothstone: { half: 14 },
  Dillon: { half: 14 }, Cochrane: { half: 18 }, Porcupine: { half: 15 }, 'La Loche': { half: 14 }, Reindeer: { half: 22 }, 'Fond du Lac': { half: 24 },
};
interface River { name: string; pts: P[]; level: number[]; half: number; deep: number; floor: number }
const rivers: River[] = [];
const unnamed: string[] = [];
for (const r of [...(await naturalEarth('ne_10m_rivers_lake_centerlines', BOX)), ...(await naturalEarth('ne_10m_rivers_north_america', BOX))]) {
  const size = RIVERS[r.name];
  for (const raw of r.rings.map(pts)) {
    if (raw.length < 4 || !raw.some((p) => inProvince(p) > -900)) continue;
    if (!size && !r.name) unnamed.push(((g) => `${g.lat.toFixed(1)},${g.lon.toFixed(1)}`)(place.toLatLon(raw[raw.length >> 1].x, raw[raw.length >> 1].z)));
    if (!size && (r.name || raw.length < 12)) continue;
    // Between the points of the survey a river wanders.
    const line = smoothLine(smoothLine(raw, 60).map((p) => ({ x: p.x + 26 * fbm(p.x, p.z, 380), z: p.z + 26 * fbm(p.z + 777, p.x, 380) })), 10);
    rivers.push({ name: r.name ? `${r.name} River` : '', pts: line, level: line.map(() => 0), half: size?.half ?? 16, deep: size?.deep ?? 0, floor: size?.floor ?? 60 });
  }
}
console.log(`${lakes.length} lakes and ${rivers.length} pieces of river from the map data; unnamed ${unnamed.join(' ')}`);

// --- Towns ----------------------------------------------------------------------------------------------------------------
const METRO = new Set(['saskatoon', 'regina']);
const towns: Town[] = REGION.anchors!.map((a) => {
  const p = project(a.lat, a.lon);
  const size: Size = METRO.has(a.id) ? 'metro' : a.kind === 'city' || a.id === 'prince-albert' ? 'city' : a.kind === 'community' ? 'hamlet' : 'town';
  return { id: a.id, ...p, size, r: RADIUS[size], core: a.kind === 'city' ? 0 : 46, hub: p };
});

const lakeFields = lakes.map((l) => ({ l, box: around(l.ring), f: ringField([l.ring], REACH) }));
const riverPool: Water = { name: '', level: 0 };
{
  // A lake a river runs through lies at river level. The others sit in the lowest ground around them.
  const lineD = new Float32Array(N * N).fill(REACH);
  for (const r of rivers) lineField(r.pts, 60, lineD);
  for (const { l, box: [j0, j1, k0, k1], f } of lakeFields) {
    let low = Infinity;
    for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
      const i = j * N + k;
      if (f[i] < 40) low = Math.min(low, lineD[i] < 45 ? 0 : ABOVE[i] + 3);
    }
    l.water.level = Math.round(clamp(low, 0, 90) / 2) * 2;
  }
}
const reaches = straightReaches(rivers, (p) => inProvince(p) > 150 && towns.every((t) => dist(t, p) > (t.size === 'metro' ? 130 : 190)) && lakeFields.every(({ f }) => f[cellOf(p)] > 110));
for (const { l, box, f } of lakeFields) flood(l.water, (i) => f[i] - 16 + shoreNoise(i), box);
for (const r of rivers) {
  const d = new Float32Array(N * N).fill(REACH);
  lineField(r.pts, REACH, d);
  flood(riverPool, (i) => {
    if (d[i] >= REACH) return REACH;
    const p = at(i);
    const pinch = reaches.reduce((m, q) => Math.min(m, dist(p, q)), 400);
    return d[i] - lerp(Math.min(r.half, 17), r.half * (1 + 0.5 * fbm(p.x, p.z, 480)), smooth(70, 260, pinch));
  }, around(r.pts));
}
// Anyone standing in the water? The region file is where to move them.
for (const t of towns) {
  const need = t.size === 'metro' ? 95 : 88;
  if (F[cellOf(t)] >= need) continue;
  let best: { d: number; p: P } | null = null;
  for (let r = CELL; r < 900 && !best; r += CELL / 2) for (let a = 0; a < 40; a++) {
    const p = { x: t.x + Math.cos((a / 40) * 6.283) * r, z: t.z + Math.sin((a / 40) * 6.283) * r };
    if (F[cellOf(p)] >= need + 6 && inProvince(p) > 160 && towns.every((o) => o === t || dist(o, p) > (o.r + t.r) * 0.95)) {
      best = { d: r, p };
      break;
    }
  }
  const g = best && place.toLatLon(best.p.x, best.p.z);
  console.log(`  MOVE ${t.id}: ${F[cellOf(t)].toFixed(0)} from water; dry at ${g ? `${g.lat.toFixed(3)}, ${g.lon.toFixed(3)} (${(best!.d / frame.uPerKm).toFixed(0)} km)` : 'nowhere near'}`);
}

// --- Ground ------------------------------------------------------------------------------------------------------------------
/** Noise stretched along the way the ice went, north-east to south-west: it left the Shield's ridges and lakes in long rows. */
const grain = (p: P, wave: number, octaves = 4): number => {
  const [u, v] = [p.x * 0.64 - p.z * 0.77, p.x * 0.77 + p.z * 0.64];
  return fbm(u / 2.6, v, wave, octaves);
};
/** The plains are close to flat, flattest round the cities: only the big hills and the river valleys stand out. */
const calm = field((i) => {
  if (!PLAINS[i]) return 1;
  const p = at(i);
  const near = towns.reduce((m, t) => (t.size === 'metro' || t.size === 'city' ? Math.min(m, smooth(t.r * 1.4, t.r * 1.4 + 1100, dist(p, t))) : m), 1);
  return lerp(1, lerp(0.15, 1, near), PLAINS[i]);
});
const T = field((i) => {
  const p = at(i);
  const shield = SHIELD[i];
  const plains = PLAINS[i];
  const knob = Math.max(0, grain({ x: p.x + 4000, z: p.z }, 260) + 0.12);
  const swell = Math.max(0, 0.5 + 0.5 * fbm(p.x + 300, p.z, 1100, 4));
  // Knob and kettle country in belts, and between them the dead flat beds of the old ice lakes.
  const kettle = 9 * Math.max(0, fbm(p.x, p.z + 900, 260, 3)) * plains * smooth(-0.05, 0.3, fbm(p.x + 6000, p.z, 2600, 2));
  const flat = plains * (1 - smooth(80, 150, RELIEF[i]));
  return 3 + ABOVE[i] * (1 - 0.35 * plains) * (1 - flat * (1 - 0.45 * calm[i])) + 30 * shield * knob ** 1.25 + (1 - shield) * (10 * swell ** 1.5 + kettle);
});
{
  // The big hills: raised to their real height again by running water, which gives them ravines and spurs.
  const HELD = new Float32Array(N * N).fill(NaN);
  const high = field((i) => smooth(62, 120, RELIEF[i] + 14 * fbm(at(i).x, at(i).z, 500)));
  for (let i = 0; i < HELD.length; i++) {
    if (ID[i] && F[i] < 10) HELD[i] = waters[ID[i] - 1].level;
    else if (high[i] <= 0) HELD[i] = T[i];
  }
  const E = T.slice();
  const relief = field((i) => Math.max(18, RELIEF[i]));
  erode(E, { rounds: 32, HELD, FLOOR, relief, steep: relief.map((r) => 0.1 + r / 700), cliff: field((i) => 0.52 * (1 + 0.5 * fbm(at(i).x, at(i).z, 420, 4))) });
  for (let i = 0; i < T.length; i++) T[i] = lerp(T[i], Math.min(E[i], CREST[i] * 1.15 + 10), high[i]);
}
{
  // Prairie valleys: a flat floor, then broken walls up to the plain, whose edge the side ravines eat into.
  const wall = new Float32Array(N * N).fill(1); // 0 on a valley floor, 1 up on the plain
  const rim = new Float32Array(N * N); // how high the plain stands along the valley
  for (const r of rivers.filter((q) => q.deep)) {
    const d = new Float32Array(N * N).fill(1e9);
    lineField(r.pts, 1600, d);
    for (let i = 0; i < d.length; i++) {
      if (d[i] > 1600) continue;
      const p = at(i);
      const gully = 1 - Math.abs(fbm(p.x, p.z, 430, 3)) * 5; // 1 along a side ravine
      const from = d[i] - r.floor * (1 + 0.4 * fbm(p.z, p.x, 700)) - lerp(210, 130, PLAINS[i]) * Math.max(0, gully) * (1 - smooth(150, 520, d[i]));
      wall[i] = Math.min(wall[i], smooth(0, 170, from));
      rim[i] = Math.max(rim[i], r.deep * calm[i] * (1 - smooth(450, 1600, d[i])));
    }
  }
  for (let i = 0; i < T.length; i++) if (wall[i] < 1 || rim[i] > 0) T[i] = lerp(3 + 0.12 * T[i], Math.max(T[i], rim[i] + 0.35 * T[i]), wall[i]);
}

// --- The lakes no map this size lists ------------------------------------------------------------------------------------------
{
  const want = field((i) => {
    const p = at(i);
    // Thick on the Shield, scattered in the forest, sloughs on the plains.
    const n = lerp(fbm(p.x + 7000, p.z, 300), grain(p, 250), SHIELD[i]);
    const slough = fbm(p.x - 5000, p.z + 3000, 150, 2) + 0.12 * fbm(p.x + 6000, p.z, 2600, 2);
    const need = lerp(lerp(0.42, 0.2, SHIELD[i]), 0.9, PLAINS[i]);
    return Math.min(need - n, lerp(9, 0.52, PLAINS[i]) - slough);
  });
  const slope = field((i) => Math.hypot(T[i + 1] - T[i - 1] || 0, T[i + N] - T[i - N] || 0) / (2 * CELL));
  const d = field((i) => {
    if (i % N < 2 || i % N > N - 3 || i < 2 * N || i >= N * (N - 2)) return REACH;
    const g = Math.hypot(want[i + 1] - want[i - 1], want[i + N] - want[i - N]) / (2 * CELL);
    let f = want[i] / Math.max(g, 0.0012);
    if (F[i] < 100) f = Math.max(f, 100 - F[i]); // clear of the mapped waters
    if (slope[i] > 0.16) f = Math.max(f, (slope[i] - 0.16) * 400);
    return clamp(f, -REACH, REACH);
  });
  for (const t of towns) {
    const n = Math.ceil((t.r * 1.75) / CELL);
    for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) {
      const c = cellOf({ x: t.x + dx * CELL, z: t.z + dz * CELL });
      d[c] = Math.max(d[c], t.r * 1.7 - dist(at(c), t));
    }
  }
  for (const b of reaches) for (let dz = -11; dz <= 11; dz++) for (let dx = -11; dx <= 11; dx++) {
    const c = cellOf({ x: b.x + dx * CELL, z: b.z + dz * CELL });
    d[c] = Math.max(d[c], 250 - dist(at(c), b)); // a bridge needs its banks
  }
  // One number per lake; puddles go, and lakes with hardly a strip between them share a level.
  const lake = new Int32Array(N * N);
  const list: { cells: number[]; low: number }[] = [];
  for (let s = 0; s < d.length; s++) {
    if (d[s] >= 0 || lake[s]) continue;
    const found: number[] = [s];
    lake[s] = list.length + 1;
    for (let q = 0; q < found.length; q++) for (const o of [1, -1, N, -N, N + 1, N - 1, 1 - N, -1 - N]) {
      const m = found[q] + o;
      if (d[m] < 0 && !lake[m]) lake[m] = list.length + 1, found.push(m);
    }
    list.push({ cells: found, low: Infinity });
  }
  for (const l of list) if (l.cells.length < 5) for (const c of l.cells) [d[c], lake[c]] = [12, 0];
  // Distances further out, passed on from cell to cell.
  for (let i = 0; i < d.length; i++) if (!lake[i]) {
    let shore = false;
    for (const o of [1, -1, N, -N]) if (lake[i + o] > 0) [shore, lake[i]] = [true, -lake[i + o]];
    d[i] = shore ? clamp(d[i], 2, CELL) : REACH;
  }
  const near = Int32Array.from(lake, Math.abs);
  const pass = (from: number, to: number, step: number, back: readonly [number, number][]): void => {
    for (let i = from; i !== to; i += step) {
      if (d[i] <= 0) continue;
      for (const [o, w] of back) {
        const m = i + o;
        if (m >= 0 && m < d.length && near[m] && Math.max(0, d[m]) + w < d[i]) [d[i], near[i]] = [Math.max(0, d[m]) + w, near[m]];
      }
    }
  };
  const [one, two] = [CELL, CELL * Math.SQRT2];
  for (let k = 0; k < 2; k++) {
    pass(0, d.length, 1, [[-1, one], [-N, one], [-N - 1, two], [-N + 1, two]]);
    pass(d.length - 1, -1, -1, [[1, one], [N, one], [N + 1, two], [N - 1, two]]);
  }
  const group = list.map((_, i) => i);
  const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i])));
  for (let i = 0; i < d.length - N - 1; i++) for (const o of [1, N]) if (near[i] && near[i + o] && near[i] !== near[i + o] && d[i] < 15 && d[i + o] < 15) group[root(near[i] - 1)] = root(near[i + o] - 1);
  for (let i = 0; i < d.length; i++) if (near[i] && d[i] < 50) list[root(near[i] - 1)].low = Math.min(list[root(near[i] - 1)].low, T[i]);
  const pools = new Map<number, Water>();
  let count = 0;
  list.forEach((l, k) => {
    if (l.cells.length < 5) return;
    count++;
    const low = list[root(k)].low;
    const level = Math.round(clamp(low - 1.6, 0, 120) / 3) * 3 + 1;
    if (!pools.has(level)) pools.set(level, { name: '', level });
  });
  const levelOf = (k: number): number => Math.round(clamp(list[root(k)].low - 1.6, 0, 120) / 3) * 3 + 1;
  for (let i = 0; i < d.length; i++) if (near[i] && d[i] < F[i]) [F[i], ID[i]] = [d[i], idOf(pools.get(levelOf(near[i] - 1))!)];
  console.log(`${count} more lakes at ${pools.size} levels; water covers ${((100 * F.filter((f, i) => f < 0 && inProvince(at(i)) > 0).length) / F.filter((_, i) => inProvince(at(i)) > 0).length).toFixed(0)}% of the province`);
}

// --- Town sites: level, dry, water close by -------------------------------------------------------------------------------------
const TOWN = new Uint8Array(N * N);
for (const t of towns) {
  const reach = t.r * 1.5;
  const near: number[] = [];
  for (let dz = -reach; dz <= reach; dz += CELL) for (let dx = -reach; dx <= reach; dx += CELL) if (Math.hypot(dx, dz) < reach) near.push(cellOf({ x: t.x + dx, z: t.z + dz }));
  const wet = near.filter((c) => ID[c] && F[c] < 0).map((c) => waters[ID[c] - 1].level);
  const own = near.filter((c) => dist(at(c), t) < t.r);
  const mean = own.reduce((s, c) => s + T[c], 0) / own.length;
  const level = clamp(mean, Math.max(0, ...wet) + 5, wet.length ? Math.max(...wet) + 9 : 1e9);
  for (const c of new Set(near)) {
    T[c] = lerp(T[c], level, 0.94 * (1 - smooth(0.6, 1, dist(at(c), t) / reach)));
    if (dist(at(c), t) < t.r) TOWN[c] = 1;
  }
  for (const c of near) F[c] = Math.max(F[c], Math.min(80 - dist(at(c), t), 40));
  if (!near.some((c) => ID[c] && F[c] < -14)) {
    const from = rnd() * 6.283;
    const spot = (k: number): P => ({ x: t.x + Math.cos(from + k * 0.4) * (t.r + 62), z: t.z + Math.sin(from + k * 0.4) * (t.r + 62) });
    const c = Array.from({ length: 16 }, (_, k) => spot(k)).sort((a, b) => F[cellOf(b)] - F[cellOf(a)])[0]; // well clear of any river
    const water = waters.find((w) => !w.name && Math.abs(w.level - (level - 4)) < 2) ?? { name: '', level: Math.max(0, Math.round(level - 4)) };
    flood(water, (i) => dist(at(i), c) - 58 + shoreNoise(i), around([c]));
  }
}

// --- Banks and beds -----------------------------------------------------------------------------------------------------------------
const H = field((i) => {
  const f = F[i];
  if (!ID[i] || f >= BANK) return T[i];
  const { level } = waters[ID[i] - 1];
  if (f < 0) return level - Math.min(11, 0.26 * -f);
  // Shield shores are rock and stand up out of the water; the rest are low.
  const lip = lerp(0.2, 0.34, SHIELD[i]) * f;
  return lerp(level + lip, Math.max(T[i], level + 1.2), smooth(4, BANK, f));
});

// --- Highways, streets, buildings ---------------------------------------------------------------------------------------------------
const { roads, buildings, bridges, BUILT } = settle({
  region: REGION, sizeX: frame.sizeX, sizeZ: frame.sizeZ, N, cell: CELL, F, H, at, cellOf, latAt: (z) => place.toLatLon(0, z).lat, inProvince, towns, reaches, rivers, fbm, rnd,
  grid: 28, hill: 20, farmland: (p) => PLAINS[cellOf(p)] > 0.6,
});

// A crossing needs low banks: open the valley walls out around it.
for (const b of bridges) for (let dz = -12; dz <= 12; dz++) for (let dx = -12; dx <= 12; dx++) {
  const c = cellOf({ x: b.x + dx * CELL, z: b.z + dz * CELL });
  if (ID[c] && F[c] >= 0) H[c] = Math.min(H[c], b.surfaceY + 3 + 0.6 * Math.max(0, dist(at(c), b) - 130));
}

// --- Cover --------------------------------------------------------------------------------------------------------------------------
const TREES = new Uint8Array(N * N);
const WET = new Uint8Array(N * N);
const BARE = new Uint8Array(N * N);
for (let i = 0; i < T.length; i++) {
  const p = at(i);
  const stand = smooth(-0.6, 0.02, fbm(p.x, p.z + 2500, 480, 4));
  const burn = smooth(0.36, 0.48, fbm(p.x - 9000, p.z * 1.2, 1500, 3)) * (1 - PLAINS[i]); // old fires, growing back
  const muskeg = smooth(0.12, 0.4, fbm(p.x + 5000, p.z, 600, 3)) * (1 - smooth(18, 34, T[i])) * (1 - PLAINS[i]) * (1 - 0.6 * SHIELD[i]);
  const thin = smooth(58.6, 60.3, LAT[i]); // toward the tree line
  TREES[i] = Math.round(255 * lerp(0.5, 1, stand) * (1 - 0.6 * muskeg) * (1 - 0.7 * burn) * (1 - 0.45 * thin));
  WET[i] = Math.round(255 * muskeg);
  let b = 0;
  for (const [o, w] of [[0, 0.4], [1, 0.15], [-1, 0.15], [N, 0.15], [-N, 0.15]]) b += (BUILT[i + o] ?? 0) * w;
  const home = Math.max(...towns.map((t) => (Math.abs(p.x - t.x) < t.r * 1.5 && Math.abs(p.z - t.z) < t.r * 1.5 ? 0.86 * (1 - smooth(0.9, 1.15, dist(p, t) / t.r + 0.35 * fbm(p.x, p.z, 170))) : 0)));
  BARE[i] = Math.round(255 * Math.min(1, Math.max(home, b * 1.3)));
}

// --- Write --------------------------------------------------------------------------------------------------------------------------
const list: RasterLake[] = waters.map((w) => ({ level: w.level, x: 0, z: 0, r: -Infinity, name: w.name }));
for (let i = 0; i < T.length; i++) {
  const l = ID[i] && list[ID[i] - 1];
  if (l && -F[i] > l.r) Object.assign(l, { ...at(i), r: -F[i] });
}
for (const l of list) l.r = Math.max(6, Math.round(l.r));
const kb = writeMap(OUT, N, CELL, { lakes: list, roads, buildings, bridges }, { H, ID, F, TREES, WET, BARE });
console.log(`${OUT}: ${kb} KB, ${waters.length} waters, ${roads.filter((r) => r.n).length} highway pieces, ${bridges.length} of ${reaches.length} bridge sites, ${buildings.length} buildings, highest ${H.reduce((a, b) => Math.max(a, b), 0).toFixed(0)}`);
for (const t of towns) console.log(`  ${t.id}: ground ${H[cellOf(t)].toFixed(0)}, water ${F[cellOf(t)].toFixed(0)}, relief ${RELIEF[cellOf(t)].toFixed(0)}`);
for (const b of bridges) console.log(`  ${b.name} at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`);

if (process.env.PREVIEW) {
  const { default: sharp } = await import('sharp');
  const rgb = Buffer.alloc(N * N * 3);
  for (let i = 0; i < H.length; i++) {
    const s = clamp(0.75 + (((H[i] - (H[i + 1] ?? H[i])) + (H[i] - (H[i + N] ?? H[i]))) / CELL) * 1.1, 0.2, 1.5);
    const wet = ID[i] && F[i] < 0;
    const c = wet ? [40, 90, 150] : PLAINS[i] > 0.5 && H[i] < 90 ? [170, 150, 95] : [70, 105 - 30 * (1 - TREES[i] / 255), 60];
    const out = inProvince(at(i)) < 0 ? 0.55 : 1;
    c.forEach((v, k) => (rgb[i * 3 + k] = clamp(v * (wet ? 1 : s) * out, 0, 255)));
  }
  for (const r of roads) for (let i = 2; i < r.pts.length; i += 2) {
    const [a, b] = [{ x: r.pts[i - 2], z: r.pts[i - 1] }, { x: r.pts[i], z: r.pts[i + 1] }];
    for (let k = 0, n = Math.ceil(dist(a, b) / 16) || 1; k <= n; k++) (r.n ? [255, 90, 60] : [255, 220, 200]).forEach((v, q) => (rgb[cellOf({ x: lerp(a.x, b.x, k / n), z: lerp(a.z, b.z, k / n) }) * 3 + q] = v));
  }
  const left = Math.floor((HALF - frame.sizeX / 2) / CELL) - 20;
  await sharp(rgb, { raw: { width: N, height: N, channels: 3 } }).extract({ left, top: 60, width: N - 2 * left, height: N - 120 }).png().toFile(process.env.PREVIEW);
}
