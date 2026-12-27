/*
 * Lays out British Columbia and writes public/maps/british-columbia.bin (format: src/three/maps/groundRaster.ts).
 *
 * The real province is 45 times wider than this map, so its mountains can't simply be shrunk: they would be ripples.
 * Instead the real elevation says where water runs, how high each valley floor lies and how tall the peaks around it
 * are, and the mountains are carved again at this size by the standard landscape-evolution model (the stream power law,
 * Braun & Willett 2013): slopes steepen toward the ridges until rock would fail, valleys join the way real ones do.
 *
 * Vancouver stands in it at real size (scripts/geo/bake-vancouver.ts, which must be run first): the province is pushed back
 * beside it (`placer` in World.ts), and its shore and ground are led into the city's own along the edge.
 *
 * Run: npm run bake:british-columbia
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { gunzipSync } from 'node:zlib';
import { borderOf, computeWorldFrame, placer } from '../../src/three/World';
import { GroundRaster, type RasterLake } from '../../src/three/maps/groundRaster';
import { BRITISH_COLUMBIA as REGION } from '../../src/three/maps/british-columbia/region';
import { Noise2D } from '../../src/three/world/noise';
import { elevation, naturalEarth, type LonLat } from './publicData';
import { RADIUS, settle, type Reach, type Size, type Town } from './settle';
import { clamp, dist, lerp, rolling, smooth, smoothLine, stream, toRing, toSeg, writeMap, type P } from './tools';

const OUT = process.argv[2] ?? 'public/maps/british-columbia.bin';
const CELL = 32;
const MARGIN = 2300;
const REACH = 300;
const RISE = 0.45; // units of height per real metre (true scale would be 0.83)
const BOX: [number, number, number, number] = [-141, 47.3, -112.5, 60.9];

const rnd = stream(0xbc36);
const fbm = rolling(new Noise2D(4471));

// --- Frame ----------------------------------------------------------------------------------------------------------
const frame = computeWorldFrame(REGION.geo!);
const place = placer(REGION.geo!, frame);
const project = (lat: number, lon: number): P => place.toWorld(lat, lon);
const unproject = (p: P): { lat: number; lon: number } => place.toLatLon(p.x, p.z);
const N = 2 * Math.ceil((Math.max(frame.sizeX, frame.sizeZ) / 2 + MARGIN) / CELL);
const HALF = (N * CELL) / 2;
const at = (i: number): P => ({ x: ((i % N) + 0.5) * CELL - HALF, z: (Math.floor(i / N) + 0.5) * CELL - HALF });
const col = (v: number): number => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
const cellOf = (p: P): number => col(p.z) * N + col(p.x);
console.log(`${frame.sizeX.toFixed(0)} x ${frame.sizeZ.toFixed(0)} units, ${N} x ${N} cells, 1:${(1000 / frame.uPerKm / 1.2094).toFixed(0)}`);

// --- The real-size city ---------------------------------------------------------------------------------------------------
const zipped = gunzipSync(readFileSync(`public/${REGION.geo!.city!.ground}`));
const CITY = new GroundRaster(zipped.buffer.slice(zipped.byteOffset, zipped.byteOffset + zipped.byteLength) as ArrayBuffer);
const LIMIT = CITY.half - 30; // its own data stops at half
const outside = (p: P): number => Math.max(Math.abs(p.x - CITY.x), Math.abs(p.z - CITY.z)) - LIMIT; // units past its edge, negative in it
const nearest = (p: P): P => ({ x: CITY.x + clamp(p.x - CITY.x, -LIMIT, LIMIT), z: CITY.z + clamp(p.z - CITY.z, -LIMIT, LIMIT) });
const inCity = (i: number): boolean => outside(at(i)) < 0;
/** Distance to the city's tidal shore, carried straight on past its edge. */
const tide = (p: P): number => {
  const q = nearest(p);
  const l = CITY.nearLake(q.x, q.z);
  return l && l.level === 0 ? CITY.shore(q.x, q.z) : REACH;
};

// --- Real elevation: every cell, and the valley floors and summits around it ----------------------------------------------
const DEM = await sampled();
/** The real elevation at each cell. Reading the tiles takes most of a minute, so the result is kept for the next run. */
async function sampled(): Promise<Float32Array> {
  const file = `scripts/geo/.cache/bc-${N}-${CELL}-${frame.uPerKm.toFixed(3)}-${createHash('sha1').update(JSON.stringify(REGION.geo!.city)).digest('hex').slice(0, 8)}.f32`;
  if (existsSync(file)) return new Float32Array(new Uint8Array(readFileSync(file)).buffer);
  const metres = await elevation(BOX, 8);
  const out = new Float32Array(N * N);
  for (let i = 0; i < out.length; i++) {
    const g = unproject(at(i));
    out[i] = Math.max(0, metres(clamp(g.lon, BOX[0], BOX[2]), clamp(g.lat, BOX[1], BOX[3])));
  }
  writeFileSync(file, new Uint8Array(out.buffer));
  return out;
}
/** Smallest or largest value within `r` cells, then blurred the same distance (two passes, rows then columns). */
function envelope(src: Float32Array, r: number, pick: (a: number, b: number) => number): Float32Array {
  let a = src;
  for (const [step, across] of [[1, N], [N, 1]] as const) {
    const b = new Float32Array(a.length);
    for (let j = 0; j < N; j++) {
      for (let k = 0; k < N; k++) {
        let v = a[j * across + k * step];
        for (let q = Math.max(0, k - r); q <= Math.min(N - 1, k + r); q++) v = pick(v, a[j * across + q * step]);
        b[j * across + k * step] = v;
      }
    }
    a = b;
  }
  return blur(blur(a, r), r);
}
function blur(src: Float32Array, r: number): Float32Array {
  let a = src;
  for (const [step, across] of [[1, N], [N, 1]] as const) {
    const b = new Float32Array(a.length);
    for (let j = 0; j < N; j++) {
      let sum = 0;
      const v = (k: number): number => a[j * across + clamp(k, 0, N - 1) * step];
      for (let q = -r; q <= r; q++) sum += v(q);
      for (let k = 0; k < N; k++) {
        b[j * across + k * step] = sum / (2 * r + 1);
        sum += v(k + r + 1) - v(k - r);
      }
    }
    a = b;
  }
  return a;
}
const FLOOR = envelope(DEM, 7, Math.min).map((m) => m * RISE);
/** 1 just north of the city, 0 well away: the North Shore, which has to fill the whole skyline at the city's own scale. */
const northShore = (q: P): number => {
  const p = { x: q.x + 700 * fbm(q.x, q.z, 900), z: q.z + 900 * fbm(q.x + 4000, q.z, 1000) * smooth(300, 1200, CITY.z - LIMIT - q.z) };
  const z = CITY.z - LIMIT - p.z;
  return smooth(-300, 0, z) * (1 - smooth(1500, 2700, z)) * (1 - smooth(LIMIT * 0.95, LIMIT * 1.45, Math.abs(p.x - CITY.x)));
};
const CREST = envelope(DEM, 9, Math.max).map((m, i) => Math.max(m * RISE, 980 * northShore(at(i)))) // Grouse, Seymour and the Lions at true height
  .map((m, i) => lerp(FLOOR[i] + 25, m, smooth(0, at(i).z < CITY.z - LIMIT ? 420 : 1300, outside(at(i))))); // flat land first, then the hills

// --- Towns ----------------------------------------------------------------------------------------------------------
const border = borderOf(REGION.geo!, place, frame.city);
const CITIES = new Set(['kamloops', 'prince-george']);
const towns: Town[] = REGION.anchors!.filter((a) => outside(project(a.lat, a.lon)) > 0).map((a) => {
  const p = project(a.lat, a.lon);
  const size: Size = a.kind === 'city' || CITIES.has(a.id) ? 'city' : a.kind === 'community' ? 'hamlet' : 'town';
  return { id: a.id, ...p, size, r: RADIUS[size], core: a.kind === 'city' ? 0 : 46, hub: p };
});

/** Where the highways leave the city: the widest street reaching its edge near `toward`, and a point just past it. */
const gates = [['east-gate', { x: LIMIT, z: -1500 }], ['north-gate', { x: 600, z: -LIMIT }]].map(([id, toward]) => {
  const t = { x: CITY.x + (toward as P).x, z: CITY.z + (toward as P).z };
  let best = { score: -Infinity, x: 0, z: 0, w: 0 };
  for (const r of CITY.roads) for (const e of [0, r.pts.length - 2]) {
    const p = { x: r.pts[e], z: r.pts[e + 1] };
    if (Math.abs(outside(p)) > 40 || dist(p, t) > 2200 || tide(p) < 60) continue;
    const score = r.w * 400 - dist(p, t);
    if (score > best.score) best = { score, ...p, w: r.w };
  }
  if (!best.w) throw new Error(`no street leaves the city at the ${id}`);
  const out = outside(best) + 110;
  const across = Math.abs(best.x - CITY.x) > Math.abs(best.z - CITY.z);
  const g = across ? { x: best.x + Math.sign(best.x - CITY.x) * out, z: best.z } : { x: best.x, z: best.z + Math.sign(best.z - CITY.z) * out };
  return { town: { id: id as string, ...g, size: 'hamlet' as Size, r: 1, core: 0, hub: g }, street: best };
});
towns.push(...gates.map((g) => g.town));
const routes = REGION.highwayRoutes!.map((h) => ({ ...h, through: h.through.map((id) => (id !== 'vancouver' ? id : h.name === 'Hwy 99' ? 'north-gate' : 'east-gate')) }));
const isGate = (t: Town): boolean => gates.some((g) => g.town === t);

// --- Water -------------------------------------------------------------------------------------------------------------
interface Water {
  name: string;
  level: number;
  river?: boolean;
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
/** Distance from every cell within reach to a line, by walking its segments. */
function lineField(line: readonly P[], reach: number, into: Float32Array): void {
  for (let i = 1; i < line.length; i++) {
    const [a, b] = [line[i - 1], line[i]];
    const [dx, dz] = [b.x - a.x, b.z - a.z];
    const l2 = dx * dx + dz * dz || 1;
    for (let j = col(Math.min(a.z, b.z) - reach); j <= col(Math.max(a.z, b.z) + reach); j++) {
      for (let k = col(Math.min(a.x, b.x) - reach); k <= col(Math.max(a.x, b.x) + reach); k++) {
        const c = j * N + k;
        const p = at(c);
        const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / l2, 0, 1);
        const d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
        if (d < into[c]) into[c] = d;
      }
    }
  }
}
/** Signed distance to a set of rings, negative inside, over the whole grid. */
function ringField(rings: readonly P[][], reach: number): Float32Array {
  const d = new Float32Array(N * N).fill(reach);
  const flips = new Uint8Array(N * N);
  for (const ring of rings) {
    const closed = [...ring, ring[0]];
    lineField(closed, reach, d);
    for (let i = 1; i < closed.length; i++) {
      const [a, b] = closed[i - 1].z < closed[i].z ? [closed[i - 1], closed[i]] : [closed[i], closed[i - 1]];
      for (let j = Math.max(0, Math.ceil((a.z + HALF) / CELL - 0.5)); j < N; j++) {
        const z = (j + 0.5) * CELL - HALF;
        if (z >= b.z) break;
        const x = a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z);
        const k = Math.max(0, Math.ceil((x + HALF) / CELL - 0.5));
        if (k < N) flips[j * N + k] ^= 1; // everything east of here changes side
      }
    }
  }
  for (let j = 0; j < N; j++) for (let k = 0, inside = 0; k < N; k++) {
    inside ^= flips[j * N + k];
    if (inside) d[j * N + k] *= -1;
  }
  return d;
}
/** The cells within reach of some points, as [first row, last row, first column, last column]. */
type Box = [number, number, number, number];
const around = (list: readonly P[]): Box => {
  const xs = list.map((p) => p.x);
  const zs = list.map((p) => p.z);
  return [col(Math.min(...zs) - REACH), col(Math.max(...zs) + REACH), col(Math.min(...xs) - REACH), col(Math.max(...xs) + REACH)];
};
/** Add a body of water, or more of one. Where two meet, the nearer shore decides. */
function flood(w: Water, field: (i: number) => number, [j0, j1, k0, k1]: Box = [0, N - 1, 0, N - 1]): void {
  let id = waters.indexOf(w) + 1;
  if (!id) id = waters.push(w);
  if (id > 254) throw new Error('the file holds 254 waters');
  for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) {
    const i = j * N + k;
    const f = field(i);
    if (w.name !== 'Pacific Ocean' && outside(at(i)) < 170) continue; // the city brings its own
    if (f < F[i]) [F[i], ID[i]] = [f, id];
  }
}
const shoreNoise = (i: number): number => {
  const p = at(i);
  return 16 * fbm(p.x, p.z, 260);
};

// Everything on a map this size is drawn wider than life, or fjords would be ditches and the great lakes threads.
const land = (await naturalEarth('ne_10m_land', BOX)).flatMap((f) => f.rings).map(pts).filter((r) => r.length > 3);
const coast = ringField(land, 420);
flood({ name: 'Pacific Ocean', level: 0 }, (i) => {
  // Near the city the two shores run into each other: a blend of distances moves the coast across smoothly.
  const p = at(i);
  const w = smooth(0, 1100, outside(p) * (1 + 1.3 * fbm(p.x, p.z, 900)));
  const parted = place.parted(p.x, p.z);
  const sea = Math.max(Math.min(-coast[i] - 48 + shoreNoise(i), parted > 40 ? 420 * fbm(p.x, p.z, 1100) + 90 - parted : REACH), lerp(-REACH, 200, northShore(p) * 1.4));
  return w >= 1 ? sea : lerp(tide(p), clamp(sea, -REACH, REACH), w);
});

const lakes = [...(await naturalEarth('ne_10m_lakes', BOX)), ...(await naturalEarth('ne_10m_lakes_north_america', BOX))];
for (const l of lakes) {
  for (const ring of l.rings.map(pts)) {
    const xs = ring.map((p) => p.x);
    const zs = ring.map((p) => p.z);
    const span = Math.hypot(Math.max(...xs) - Math.min(...xs), Math.max(...zs) - Math.min(...zs));
    if (span < (l.name ? 230 : 420) || Math.max(...xs) < -HALF || Math.min(...xs) > HALF || Math.max(...zs) < -HALF || Math.min(...zs) > HALF) continue;
    const field = ringField([ring], REACH);
    let level = 0;
    let n = 0;
    for (const p of ring) [level, n] = [level + DEM[cellOf(p)], n + 1];
    flood({ name: l.name.endsWith('Lake') || !l.name || /Lake|Reservoir/.test(l.name) ? l.name : `${l.name} Lake`, level: Math.round(((level / n) * RISE) / 4) * 4 }, (i) => field[i] - 42 + shoreNoise(i), around(ring));
  }
}
const lakeF = F.slice();
const lakeID = ID.slice();

// Rivers are chains of level pools; where one drops to the next there is a rock sill, and a waterfall.
const RIVERS = new Set(['Fraser', 'Thompson', 'North Thompson', 'Columbia', 'Kootenay', 'Skeena', 'Bulkley', 'Nass', 'Stikine', 'Iskut', 'Peace', 'Finlay', 'Parsnip', 'Liard', 'Kechika', 'Fort Nelson', 'Muskwa', 'Chilcotin', 'Nechako', 'Similkameen', 'Squamish', 'Lillooet', 'Homathko', 'Klinaklini', 'Dean', 'Bella Coola', 'Taku', 'Dease', 'Quesnel', 'Elk']);
const DROP = 44; // units between pools
interface Fall extends P { ax: number; az: number; top: number; bottom: number }
const falls: Fall[] = [];
const pools = new Map<number, Water>();
interface River { name: string; pts: P[]; level: number[] }
const rivers: River[] = [];
for (const r of [...(await naturalEarth('ne_10m_rivers_lake_centerlines', BOX)), ...(await naturalEarth('ne_10m_rivers_north_america', BOX))]) {
  if (!RIVERS.has(r.name)) continue;
  for (const raw of r.rings.map(pts)) {
    if (raw.length < 4) continue;
    const line = smoothLine(raw, 10);
    const real = line.map((p) => {
      let m = Infinity;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) m = Math.min(m, DEM[cellOf({ x: p.x + dx * CELL, z: p.z + dz * CELL })]);
      return m;
    });
    if (real[0] < real[real.length - 1]) [line, real].forEach((l) => l.reverse()); // downstream order
    for (let i = 1; i < real.length; i++) real[i] = Math.min(real[i], real[i - 1]); // never uphill
    const level = real.map((m, i) => {
      const c = cellOf(line[i]);
      return lakeF[c] < 0 ? waters[lakeID[c] - 1].level : Math.floor((m * RISE) / DROP) * DROP;
    });
    rivers.push({ name: `${r.name} River`, pts: line, level });
  }
}
// On some reaches the river runs straight and narrow: a bridge fits.
const reaches: Reach[] = [];
for (const r of rivers) {
  const K = 10;
  for (let from = K + 4; from < r.pts.length - K - 4; ) {
    let best = -1;
    let bestCost = 26;
    for (let i = from; i < Math.min(from + 32, r.pts.length - K - 4); i++) {
      const p = r.pts[i];
      if (lakeF[cellOf(p)] < 130 || r.level[i - K - 4] !== r.level[i + K + 4]) continue;
      const [a, b] = [r.pts[i - K], r.pts[i + K]];
      const cost = Math.max(...r.pts.slice(i - K, i + K).map((q) => toSeg(q, a, b).d));
      if (cost >= bestCost || toRing(p, border) > -150) continue;
      if (rivers.some((o) => o !== r && o.pts.some((q) => Math.abs(q.x - p.x) < 170 && dist(p, q) < 170))) continue;
      [bestCost, best] = [cost, i];
    }
    if (best < 0) {
      from += 32;
      continue;
    }
    const [a, b] = [r.pts[best - K], r.pts[best + K]];
    for (let i = best - K; i <= best + K; i++) r.pts[i] = { x: lerp(a.x, b.x, (i - best + K) / (2 * K)), z: lerp(a.z, b.z, (i - best + K) / (2 * K)) };
    const len = dist(a, b);
    const [ax, az] = [(b.x - a.x) / len, (b.z - a.z) / len];
    const c = r.pts[best];
    const end = (v: number): P => ({ x: c.x + az * v, z: c.z - ax * v });
    reaches.push({ name: '', x: c.x, z: c.z, ax, az, surfaceY: r.level[best], ends: [end(78), end(-78)] });
    from = best + 60;
  }
}
for (const { pts: line, level } of rivers) {
  for (let a = 0; a < line.length - 1; ) {
    let b = a;
    while (b < line.length - 1 && level[b + 1] === level[a]) b++;
    const inLake = line.slice(a, b + 1).some((p) => lakeF[cellOf(p)] < 0);
    if (!inLake && b > a) {
      // Pools at one height share an entry in the file, wherever they are.
      const reach = line.slice(a, Math.min(line.length, b + 2));
      const d = new Float32Array(N * N).fill(REACH);
      lineField(reach, REACH, d);
      const pool = pools.get(level[a]) ?? { name: '', level: level[a], river: true };
      pools.set(level[a], pool);
      const near = reaches.filter((q) => q.surfaceY === level[a]);
      flood(pool, (i) => {
        if (d[i] >= REACH) return REACH;
        const p = at(i);
        const pinch = near.reduce((m, q) => Math.min(m, dist(p, q)), 400);
        return d[i] - lerp(21, 32 - shoreNoise(i) * 0.5, smooth(70, 260, pinch));
      }, around(reach));
    }
    if (b < line.length - 1 && level[b] - level[b + 1] > 5) {
      const [p, q] = [line[b], line[b + 1]];
      const len = dist(p, q) || 1;
      falls.push({ x: q.x, z: q.z, ax: (q.x - p.x) / len, az: (q.z - p.z) / len, top: level[b], bottom: level[b + 1] });
    }
    a = b + 1;
  }
}
for (const w of falls) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const c = cellOf({ x: w.x + dx * CELL, z: w.z + dz * CELL });
  const p = at(c);
  F[c] = Math.max(F[c], 40 - Math.abs((p.x - w.x) * w.ax + (p.z - w.z) * w.az));
}
// A crossing needs open water below it: none beside a fall, none where a town centre is about to be levelled.
const clear = reaches.filter((b) => falls.every((w) => dist(b, w) > 160) && towns.every((t) => dist(b, t) > 170));
reaches.splice(0, reaches.length, ...clear);
// Towns stand on dry ground just above the water nearest them; one with none in reach gets a small lake.
const townWater: number[] = []; // …and which water that is (0 = the city's own)
const townLevel = towns.map((t, k) => {
  townWater[k] = 0;
  if (isGate(t)) return CITY.height(nearest(t).x, nearest(t).z);
  let best = Infinity;
  let level = FLOOR[cellOf(t)];
  for (let dz = -20; dz <= 20; dz++) for (let dx = -20; dx <= 20; dx++) {
    const c = cellOf({ x: t.x + dx * CELL, z: t.z + dz * CELL });
    const d = Math.hypot(dx, dz) * CELL;
    if (ID[c] && F[c] < 0 && d < best) [best, level, townWater[k]] = [d, waters[ID[c] - 1].level + 6, ID[c]];
  }
  if (best > 240) {
    const turn = rnd() * 6.283;
    const c = { x: t.x + Math.cos(turn) * 165, z: t.z + Math.sin(turn) * 165 };
    flood({ name: '', level: Math.round(level - 6) }, (i) => dist(at(i), c) - 74 + shoreNoise(i), around([c]));
    townWater[k] = waters.length;
  }
  for (let dz = -5; dz <= 5; dz++) for (let dx = -5; dx <= 5; dx++) {
    const c = cellOf({ x: t.x + dx * CELL, z: t.z + dz * CELL });
    F[c] = Math.max(F[c], Math.min(80 - dist(at(c), t), 40));
  }
  return level;
});
// Where a river steps down on its way through a town, bring the whole reach down to the town's own water: no pool stands over the streets.
towns.forEach((t, k) => {
  if (!townWater[k]) return;
  const R = t.r * 1.1;
  const n = Math.ceil(R / CELL) + 1;
  const cells: number[] = [];
  for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) cells.push(cellOf({ x: t.x + dx * CELL, z: t.z + dz * CELL }));
  const lowered = new Set(cells.filter((c) => dist(at(c), t) < R && ID[c] && F[c] < 90 && waters[ID[c] - 1].level > townLevel[k] && !inCity(c)));
  if (!lowered.size) return;
  for (const c of lowered) ID[c] = townWater[k];
  // A sill of rock at the edge of town, where the water comes down.
  for (const c of cells) if (!lowered.has(c) && ID[c] && F[c] < 20 && waters[ID[c] - 1].level > townLevel[k] && [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1].some((o) => lowered.has(c + o))) F[c] = 20;
  for (let q = reaches.length - 1; q >= 0; q--) if (dist(reaches[q], t) < R + 120 && reaches[q].surfaceY > townLevel[k]) reaches.splice(q, 1);
});
console.log(`${waters.length} waters, ${falls.length} falls`);

// --- Mountains: the stream power law, run to its steady state ---------------------------------------------------------------
const wet = (i: number): boolean => ID[i] > 0 && F[i] < 10;
const HELD = new Float32Array(N * N).fill(NaN); // ground whose height is already decided: water, towns, highway passes
const held = (i: number): boolean => HELD[i] === HELD[i];
for (let i = 0; i < HELD.length; i++) if (wet(i)) HELD[i] = waters[ID[i] - 1].level;
for (let i = 0; i < HELD.length; i++) if (inCity(i)) HELD[i] = Math.max(0, CITY.height(at(i).x, at(i).z));
const TOWN = new Uint8Array(N * N); // ground levelled for a town
towns.forEach((t, k) => {
  const n = Math.ceil((t.r * 1.4) / CELL);
  for (let dz = -n; dz <= n; dz++) for (let dx = -n; dx <= n; dx++) {
    const c = cellOf({ x: t.x + dx * CELL, z: t.z + dz * CELL });
    const p = at(c);
    const street = !isGate(t) && dist(p, t) / t.r + 0.35 * fbm(p.x, p.z, 170) < 1.12; // as far out as settle() lays streets
    if (!wet(c) && !inCity(c) && (street || dist(p, t) < t.r * 1.1)) [HELD[c], TOWN[c]] = [townLevel[k], 1];
  }
});
const edge = (i: number): boolean => i < N || i >= N * (N - 1) || i % N === 0 || i % N === N - 1;
const NEAR = [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1];
const WIDE = NEAR.map((o) => (Math.abs(o) === 1 || Math.abs(o) === N ? CELL : CELL * Math.SQRT2));
const relief = CREST.map((c, i) => Math.max(18, c - FLOOR[i]));
const steep = relief.map((r) => 0.12 + r / 420); // how hard the land resists its rivers: raised or lowered until the summits fit
const T = new Float32Array(N * N);
for (let i = 0; i < T.length; i++) T[i] = held(i) ? HELD[i] : FLOOR[i] + 0.25 * (DEM[i] * RISE - FLOOR[i]) + 6 * fbm(at(i).x, at(i).z, 200);
const order = new Int32Array(N * N);
const down = new Int32Array(N * N);
const far = new Float32Array(N * N);
const area = new Float32Array(N * N);

/** Fill hollows from the water up (Barnes 2014), noting for each cell which neighbour its rain runs to. */
function drain(h: Float32Array): void {
  const heap = new Int32Array(N * N + 1);
  const key = new Float32Array(N * N);
  let size = 0;
  const push = (c: number): void => {
    let i = size++;
    while (i && key[heap[(i - 1) >> 1]] > key[c]) [heap[i], i] = [heap[(i - 1) >> 1], (i - 1) >> 1];
    heap[i] = c;
  };
  const pop = (): number => {
    const top = heap[0];
    const c = heap[--size];
    let i = 0;
    for (;;) {
      let k = 2 * i + 1;
      if (k >= size) break;
      if (k + 1 < size && key[heap[k + 1]] < key[heap[k]]) k++;
      if (key[heap[k]] >= key[c]) break;
      heap[i] = heap[k];
      i = k;
    }
    heap[i] = c;
    return top;
  };
  down.fill(-1);
  const seen = new Uint8Array(N * N);
  for (let i = 0; i < h.length; i++) if (held(i) || edge(i)) {
    [key[i], seen[i], down[i]] = [h[i], 1, i];
    push(i);
  }
  let n = 0;
  while (size) {
    const c = pop();
    order[n++] = c;
    if (edge(c)) continue;
    for (const o of NEAR) {
      const m = c + o;
      if (seen[m]) continue;
      seen[m] = 1;
      key[m] = Math.max(h[m], key[c] + 0.01);
      push(m);
    }
  }
  for (let i = 0; i < h.length; i++) {
    if (down[i] === i) continue;
    let best = -1;
    NEAR.forEach((o, k) => {
      const s = (key[i] - key[i + o]) / WIDE[k];
      if (s > best) [best, down[i], far[i]] = [s, i + o, WIDE[k]];
    });
  }
}
/**
 * Highways need passes. Find the easiest way between each pair of towns over the half-grown mountains, cut it down to a
 * grade a truck can climb, and hold it there: the rest of the mountains then grow around it as they would round a creek.
 */
function passes(): void {
  const g = new Float32Array(N * N);
  const from = new Int32Array(N * N);
  for (const h of routes) for (let k = 1; k < h.through.length; k++) {
    const [a, b] = [h.through[k - 1], h.through[k]].map((id) => towns.find((t) => t.id === id)!);
    const [s, e] = [cellOf(a), cellOf(b)];
    g.fill(Infinity);
    from.fill(-1);
    g[s] = 0;
    const heap: [number, number][] = [[0, s]];
    while (heap.length) {
      const [, c] = heap[0];
      const last = heap.pop()!;
      for (let i = 0; heap.length; ) {
        let q = 2 * i + 1;
        if (q + 1 < heap.length && heap[q + 1][0] < heap[q][0]) q++;
        if (q >= heap.length || heap[q][0] >= last[0]) {
          heap[i] = last;
          break;
        }
        heap[i] = heap[q];
        i = q;
      }
      if (c === e) break;
      NEAR.forEach((o, n) => {
        const m = c + o;
        const water = ID[m] && F[m] < 24;
        if (edge(m) || (water && !waters[ID[m] - 1].river)) return;
        const w = g[c] + (WIDE[n] / CELL) * (water ? 14 : 1) + (Math.abs(T[m] - T[c]) / CELL) * 9;
        if (w >= g[m]) return;
        [g[m], from[m]] = [w, c];
        const item: [number, number] = [w + dist(at(m), b) / CELL, m];
        let i = heap.push(item) - 1;
        while (i && heap[(i - 1) >> 1][0] > item[0]) [heap[i], i] = [heap[(i - 1) >> 1], (i - 1) >> 1];
        heap[i] = item;
      });
    }
    const way: number[] = [];
    for (let c = e; c >= 0; c = from[c]) way.push(c);
    if (way.length < 2) {
      console.log(`  no pass from ${a.id} to ${b.id}`);
      continue;
    }
    const grade = 0.11 * CELL;
    const y = way.map((c) => (held(c) ? HELD[c] : T[c]));
    for (let i = 1; i < y.length; i++) y[i] = Math.min(y[i], y[i - 1] + grade);
    for (let i = y.length - 2; i >= 0; i--) y[i] = Math.min(y[i], y[i + 1] + grade);
    way.forEach((c, i) => {
      for (const o of [0, 1, -1, N, -N]) if (!held(c + o)) HELD[c + o] = Math.max(y[i], ID[c + o] && F[c + o] < 60 ? waters[ID[c + o] - 1].level + 4 : 0);
    });
  }
}
const ROUNDS = 44;
// Rise over run at which rock gives way: some rock stands steeper than other rock, which is what breaks up a valley wall.
const cliff = Float32Array.from(DEM, (_, i) => {
  const p = at(i);
  return 1.02 * (1 + 0.55 * fbm(p.x, p.z, 520, 4));
});
for (let round = 0; round < ROUNDS; round++) {
  drain(T);
  area.fill(1);
  for (let n = order.length - 1; n >= 0; n--) if (down[order[n]] !== order[n]) area[down[order[n]]] += area[order[n]];
  const next = new Float32Array(N * N);
  for (let n = 0; n < order.length; n++) {
    const i = order[n];
    next[i] = down[i] === i ? (held(i) ? HELD[i] : FLOOR[i]) : next[down[i]] + far[i] * Math.min(cliff[i], steep[i] * area[i] ** -0.45);
  }
  const settle = round < 6 ? 0.9 : 0.55;
  for (let i = 0; i < T.length; i++) T[i] = lerp(T[i], next[i], settle);
  // Compare the summits that came out with the real ones, and stiffen or soften the ground under them.
  if (round % 4 === 3 && round < ROUNDS - 6) {
    const top = envelope(T, 9, Math.max);
    for (let i = 0; i < T.length; i++) steep[i] = clamp(steep[i] * clamp(relief[i] / Math.max(12, top[i] - FLOOR[i]), 0.6, 1.6) ** 0.8, 0.03, 9);
  }
  if (round === 13) passes();
  if (round % 11 === 10) console.log(`  round ${round + 1}: highest ${T.reduce((a, b) => Math.max(a, b), 0).toFixed(0)}`);
}
// Soil creep: rounds shoulders and valley sides, and takes the grid's own grain out of the ridges.
for (let k = 0; k < 2; k++) {
  const b = T.slice();
  for (let i = 0; i < T.length; i++) if (!edge(i) && !held(i)) T[i] = 0.36 * b[i] + 0.11 * (b[i - 1] + b[i + 1] + b[i - N] + b[i + N]) + 0.05 * (b[i - N - 1] + b[i - N + 1] + b[i + N - 1] + b[i + N + 1]);
}

// --- Banks and beds ---------------------------------------------------------------------------------------------------------
const BANK = 90;
const H = new Float32Array(N * N);
for (let i = 0; i < H.length; i++) {
  if (inCity(i)) {
    const p = at(i);
    H[i] = CITY.height(p.x, p.z);
    continue;
  }
  const f = F[i];
  if (!ID[i] || f >= BANK) {
    H[i] = T[i];
    continue;
  }
  const { level, river } = waters[ID[i] - 1];
  if (TOWN[i] && level > T[i]) H[i] = T[i]; // a higher pool upstream doesn't lift the street it falls past
  else if (f < 0) H[i] = level - Math.min(river ? 7 : 16, 0.26 * -f);
  else H[i] = lerp(level + 0.2 * f, Math.max(T[i], level + 1), smooth(4, BANK, f));
}
// The city's own hills run on past the edge of its square instead of ending in a bluff.
for (let i = 0; i < H.length; i++) {
  const w = 1 - smooth(0, 480, outside(at(i)));
  if (w <= 0 || inCity(i) || TOWN[i]) continue;
  const q = nearest(at(i));
  H[i] = lerp(H[i], Math.max(H[i] * 0.2, CITY.height(q.x, q.z)), w * (ID[i] ? smooth(4, BANK, F[i]) : 1));
}

// --- Highways, streets, buildings ---------------------------------------------------------------------------------------
const inProvince = (p: P): number => Math.min(-toRing(p, border), 66 + outside(p)); // new roads and houses keep out of the city
const { roads, buildings, bridges, BUILT } = settle({
  region: { ...REGION, highwayRoutes: routes }, sizeX: frame.sizeX, sizeZ: frame.sizeZ, N, cell: CELL, F, H, at, cellOf, latAt: (z) => unproject({ x: 0, z }).lat, inProvince, towns, reaches, rivers, fbm, rnd,
  grid: 32, hill: 24, farmland: () => false,
});

for (const { town, street } of gates) roads.push({ n: '', w: street.w, p: 1, pts: [street.x, street.z, town.x, town.z].map((v) => Math.round(v * 10) / 10) });

// The roadbed: smooth each country road's climbs, then cut and fill the land around it to that line.
const groundAt = (p: P): number => {
  const [fx, fz] = [(p.x + HALF) / CELL - 0.5, (p.z + HALF) / CELL - 0.5].map((v) => clamp(v, 0, N - 1.001));
  const [k, j] = [Math.floor(fx), Math.floor(fz)];
  const c = j * N + k;
  return lerp(lerp(H[c], H[c + 1], fx - k), lerp(H[c + N], H[c + N + 1], fx - k), fz - j);
};
for (let round = 0; round < 2; round++) {
  const near = new Float32Array(N * N).fill(Infinity);
  const bed = new Float32Array(N * N);
  for (const r of roads) {
    const line: P[] = [];
    for (let i = 2; i < r.pts.length; i += 2) {
      const [a, b] = [{ x: r.pts[i - 2], z: r.pts[i - 1] }, { x: r.pts[i], z: r.pts[i + 1] }];
      const n = Math.max(1, Math.round(dist(a, b) / 8));
      for (let k = i === 2 ? 0 : 1; k <= n; k++) line.push({ x: lerp(a.x, b.x, k / n), z: lerp(a.z, b.z, k / n) });
    }
    let y = line.map(groundAt);
    const fixed = line.map((p) => TOWN[cellOf(p)] > 0 || inCity(cellOf(p)) || bridges.some((b) => dist(b, p) < 110));
    if (fixed.every(Boolean)) continue;
    // Beside a lake it keeps low along the shore: there is no room for a high road between the water and the cliff.
    const most = line.map((p, i) => {
      const c = cellOf(p);
      return !fixed[i] && ID[c] && F[c] < 110 ? waters[ID[c] - 1].level + 4 + 0.6 * Math.max(0, F[c] - 16) : Infinity;
    });
    for (let k = 0; k < 110; k++) y = y.map((v, i) => (!i || i === y.length - 1 || fixed[i] ? v : Math.min(k < 100 ? most[i] : Infinity, (y[i - 1] + 2 * v + y[i + 1]) / 4)));
    line.forEach((p, i) => {
      for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
        const c = cellOf({ x: p.x + dx * CELL, z: p.z + dz * CELL });
        const d = dist(at(c), p);
        if (d < near[c]) [near[c], bed[c]] = [d, y[i]];
      }
    });
  }
  for (let i = 0; i < H.length; i++) {
    if (near[i] > 95 || TOWN[i] || inCity(i) || (ID[i] && F[i] < 10)) continue;
    const dry = ID[i] && F[i] < 26 ? waters[ID[i] - 1].level + 2 : -Infinity;
    H[i] = lerp(H[i], Math.max(bed[i], dry), 1 - smooth(34, 95, near[i]));
  }
}

// In a canyon the walls would stand over the bridge deck: open them out around each crossing, and lay the road level to it.
for (const b of bridges) for (let dz = -9; dz <= 9; dz++) for (let dx = -9; dx <= 9; dx++) {
  const c = cellOf({ x: b.x + dx * CELL, z: b.z + dz * CELL });
  if (ID[c] && F[c] >= 0) H[c] = Math.min(H[c], b.surfaceY + 3 + 0.9 * Math.max(0, dist(at(c), b) - 130));
}

// --- Cover ------------------------------------------------------------------------------------------------------------------
const TREES = new Uint8Array(N * N);
const WET = new Uint8Array(N * N);
const BARE = new Uint8Array(N * N);
const ROADSIDE = new Uint8Array(N * N);
for (const r of roads) if (r.n) for (let i = 2; i < r.pts.length; i += 2) {
  const [a, b] = [{ x: r.pts[i - 2], z: r.pts[i - 1] }, { x: r.pts[i], z: r.pts[i + 1] }];
  for (let k = 0, n = Math.ceil(dist(a, b) / 10) || 1; k <= n; k++) ROADSIDE[cellOf({ x: lerp(a.x, b.x, k / n), z: lerp(a.z, b.z, k / n) })] = 1;
}
for (let i = 0; i < TREES.length; i++) {
  const p = at(i);
  const g = unproject(p);
  const stand = smooth(-0.6, 0.05, fbm(p.x, p.z + 2500, 520, 4));
  // The dry belt: sagebrush and scattered pine on the low ground from Lillooet through Kamloops to the Okanagan.
  const dry = smooth(-122.6, -121.6, g.lon) * (1 - smooth(-119, -118.4, g.lon)) * (1 - smooth(50.9, 51.4, g.lat)) * (1 - smooth(260, 480, T[i]));
  if (inCity(i)) {
    [TREES[i], BARE[i]] = [Math.round(255 * CITY.trees(p.x, p.z)), Math.round(255 * CITY.built(p.x, p.z))];
    continue;
  }
  TREES[i] = Math.round(255 * lerp(0.5, 1, stand) * (1 - 0.75 * dry));
  const home = Math.max(...towns.filter((t) => !isGate(t)).map((t) => (Math.abs(p.x - t.x) < t.r * 1.5 && Math.abs(p.z - t.z) < t.r * 1.5 ? 0.86 * (1 - smooth(0.9, 1.15, dist(p, t) / t.r + 0.35 * fbm(p.x, p.z, 170))) : 0)));
  BARE[i] = Math.round(255 * Math.min(1, Math.max(home, BUILT[i] * 0.9, ROADSIDE[i] * 0.3)));
}

// --- Write ------------------------------------------------------------------------------------------------------------------
// A pond a town was built over holds no water any more: leave it out.
const wetted = new Set<number>();
for (let i = 0; i < T.length; i++) if (ID[i] && F[i] < -3) wetted.add(ID[i]);
const kept = waters.map((_, k) => k + 1).filter((k) => wetted.has(k));
const renumber = new Uint8Array(256);
kept.forEach((k, n) => (renumber[k] = n + 1));
for (let i = 0; i < T.length; i++) {
  if (ID[i] && !renumber[ID[i]]) F[i] = REACH;
  ID[i] = renumber[ID[i]];
}
const list: RasterLake[] = kept.map((k) => waters[k - 1]).map((w) => ({ level: w.level, x: 0, z: 0, r: -Infinity, name: w.river ? '' : w.name }));
for (let i = 0; i < T.length; i++) {
  const l = ID[i] && list[ID[i] - 1];
  if (l && -F[i] > l.r) Object.assign(l, { ...at(i), r: -F[i] });
}
for (const l of list) l.r = Math.max(6, Math.round(l.r));
const kb = writeMap(OUT, N, CELL, { lakes: list, roads, buildings, bridges }, { H, ID, F, TREES, WET, BARE });
console.log(`${OUT}: ${kb} KB, ${roads.filter((r) => r.n).length} highways, ${bridges.length} of ${reaches.length} bridge sites, ${buildings.length} buildings, highest ${H.reduce((a, b) => Math.max(a, b), 0).toFixed(0)}`);
for (const [k, t] of towns.entries()) {
  const c = cellOf(t);
  console.log(`  ${t.id}: ground ${H[c].toFixed(0)} (level ${townLevel[k].toFixed(0)}), water ${F[c].toFixed(0)}, peaks ${CREST[c].toFixed(0)}`);
}
if (process.env.PREVIEW) {
  // A shaded picture of the whole map, as a PPM.
  const rgb = Buffer.alloc(N * N * 3);
  for (let i = 0; i < H.length; i++) {
    const s = clamp(0.62 + ((H[i] - (H[i + 1] ?? H[i])) * 0.5 + (H[i] - (H[i + N] ?? H[i])) * 0.5) / CELL * 0.7, 0.1, 1.3);
    const c = ID[i] && F[i] < 0 ? [40, 90, 150] : H[i] > 900 ? [235, 240, 250] : H[i] > 720 ? [150, 145, 135] : [70, 105, 60];
    c.forEach((v, k) => (rgb[i * 3 + k] = clamp(v * (F[i] < 0 && ID[i] ? 1 : s), 0, 255)));
  }
  for (const r of roads) for (let i = 2; i < r.pts.length; i += 2) {
    const [a, b] = [{ x: r.pts[i - 2], z: r.pts[i - 1] }, { x: r.pts[i], z: r.pts[i + 1] }];
    for (let k = 0, n = Math.ceil(dist(a, b) / 16) || 1; k <= n; k++) [255, 190, 60].forEach((v, q) => (rgb[cellOf({ x: lerp(a.x, b.x, k / n), z: lerp(a.z, b.z, k / n) }) * 3 + q] = v));
  }
  writeFileSync(process.env.PREVIEW, Buffer.concat([Buffer.from(`P6 ${N} ${N} 255\n`), rgb]));
}
