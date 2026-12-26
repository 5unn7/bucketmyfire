/*
 * Lays out British Columbia and writes public/maps/british-columbia.bin (format: src/three/maps/groundRaster.ts).
 *
 * The real province is 45 times wider than this map, so its mountains can't simply be shrunk: they would be ripples.
 * Instead the real elevation says where water runs, how high each valley floor lies and how tall the peaks around it
 * are, and the mountains are carved again at this size by the standard landscape-evolution model (the stream power law,
 * Braun & Willett 2013): slopes steepen toward the ridges until rock would fail, valleys join the way real ones do.
 *
 * Run: npm run bake:british-columbia
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { computeWorldFrame } from '../../src/three/World';
import type { RasterLake } from '../../src/three/maps/groundRaster';
import { BRITISH_COLUMBIA as REGION } from '../../src/three/maps/british-columbia/region';
import { Noise2D } from '../../src/three/world/noise';
import { elevation, naturalEarth, type LonLat } from './publicData';

type P = { x: number; z: number };
const OUT = process.argv[2] ?? 'public/maps/british-columbia.bin';
const CELL = 32;
const SD = 2.4;
const STEP = 0.1;
const MARGIN = 2300;
const REACH = 300;
const RISE = 0.45; // units of height per real metre (true scale would be 0.83)
const BOX: [number, number, number, number] = [-141, 47.3, -112.5, 60.9];

const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const noise = new Noise2D(4471);
const fbm = (x: number, z: number, wave: number, octaves = 3): number => noise.fbm(x, z, { octaves, frequency: 1 / wave, lacunarity: 2.03, gain: 0.48 });

// --- Frame ----------------------------------------------------------------------------------------------------------
const frame = computeWorldFrame(REGION.geo!);
const KM = 111.32;
const project = (lat: number, lon: number): P => ({
  x: ((lon - frame.lonCenter) * KM * Math.cos((lat * Math.PI) / 180) - frame.offsetXKm) * frame.uPerKm,
  z: (-(lat - frame.latCenter) * KM - frame.offsetZKm) * frame.uPerKm,
});
const unproject = (p: P): { lat: number; lon: number } => {
  const lat = frame.latCenter - (p.z / frame.uPerKm + frame.offsetZKm) / KM;
  return { lat, lon: frame.lonCenter + (p.x / frame.uPerKm + frame.offsetXKm) / (KM * Math.cos((lat * Math.PI) / 180)) };
};
const N = 2 * Math.ceil((Math.max(frame.sizeX, frame.sizeZ) / 2 + MARGIN) / CELL);
const HALF = (N * CELL) / 2;
const at = (i: number): P => ({ x: ((i % N) + 0.5) * CELL - HALF, z: (Math.floor(i / N) + 0.5) * CELL - HALF });
const col = (v: number): number => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
const cellOf = (p: P): number => col(p.z) * N + col(p.x);
console.log(`${frame.sizeX.toFixed(0)} x ${frame.sizeZ.toFixed(0)} units, ${N} x ${N} cells, 1:${(1000 / frame.uPerKm / 1.2094).toFixed(0)}`);

// --- Real elevation: every cell, and the valley floors and summits around it ----------------------------------------------
const DEM = await sampled();
/** The real elevation at each cell. Reading the tiles takes most of a minute, so the result is kept for the next run. */
async function sampled(): Promise<Float32Array> {
  const file = `scripts/geo/.cache/bc-${N}-${CELL}-${frame.uPerKm.toFixed(3)}.f32`;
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
const CREST = envelope(DEM, 9, Math.max).map((m) => m * RISE);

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
flood({ name: 'Pacific Ocean', level: 0 }, (i) => -coast[i] - 48 + shoreNoise(i));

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
for (const r of [...(await naturalEarth('ne_10m_rivers_lake_centerlines', BOX)), ...(await naturalEarth('ne_10m_rivers_north_america', BOX))]) {
  if (!RIVERS.has(r.name)) continue;
  for (const raw of r.rings.map(pts)) {
    let line = raw;
    if (line.length < 4) continue;
    let real = line.map((p) => {
      let m = Infinity;
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) m = Math.min(m, DEM[cellOf({ x: p.x + dx * CELL, z: p.z + dz * CELL })]);
      return m;
    });
    if (real[0] < real[real.length - 1]) [line, real] = [line.reverse(), real.reverse()]; // downstream order
    // Never uphill: each point is as low as the lowest one upstream of it, then snapped to a pool.
    for (let i = 1; i < real.length; i++) real[i] = Math.min(real[i], real[i - 1]);
    const level = real.map((m, i) => {
      const c = cellOf(line[i]);
      return lakeF[c] < 0 ? waters[lakeID[c] - 1].level : Math.floor((m * RISE) / DROP) * DROP;
    });
    for (let a = 0; a < line.length - 1; ) {
      let b = a;
      while (b < line.length - 1 && level[b + 1] === level[a]) b++;
      const wet = line.slice(a, b + 1).some((p) => lakeF[cellOf(p)] < 0);
      if (!wet && b > a) {
        // Pools at one height share an entry in the file, wherever they are.
        const reach = line.slice(a, Math.min(line.length, b + 2));
        const d = new Float32Array(N * N).fill(REACH);
        lineField(reach, REACH, d);
        const pool = pools.get(level[a]) ?? { name: '', level: level[a], river: true };
        pools.set(level[a], pool);
        flood(pool, (i) => d[i] - 32 + shoreNoise(i) * 0.5, around(reach));
      }
      if (b < line.length - 1 && level[b] - level[b + 1] > 5) {
        const [p, q] = [line[b], line[b + 1]];
        const len = dist(p, q) || 1;
        falls.push({ x: q.x, z: q.z, ax: (q.x - p.x) / len, az: (q.z - p.z) / len, top: level[b], bottom: level[b + 1] });
      }
      a = b + 1;
    }
  }
}
for (const w of falls) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) {
  const c = cellOf({ x: w.x + dx * CELL, z: w.z + dz * CELL });
  const p = at(c);
  F[c] = Math.max(F[c], 40 - Math.abs((p.x - w.x) * w.ax + (p.z - w.z) * w.az));
}
console.log(`${waters.length} waters, ${falls.length} falls`);

// --- Mountains: the stream power law, run to its steady state ---------------------------------------------------------------
const wet = (i: number): boolean => ID[i] > 0 && F[i] < 10;
const edge = (i: number): boolean => i < N || i >= N * (N - 1) || i % N === 0 || i % N === N - 1;
const NEAR = [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1];
const WIDE = NEAR.map((o) => (Math.abs(o) === 1 || Math.abs(o) === N ? CELL : CELL * Math.SQRT2));
const relief = CREST.map((c, i) => Math.max(18, c - FLOOR[i]));
const steep = relief.map((r) => 0.12 + r / 420); // how hard the land resists its rivers: raised or lowered until the summits fit
let T = new Float32Array(N * N);
for (let i = 0; i < T.length; i++) T[i] = wet(i) ? waters[ID[i] - 1].level : FLOOR[i] + 0.25 * (DEM[i] * RISE - FLOOR[i]) + 6 * fbm(at(i).x, at(i).z, 200);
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
  for (let i = 0; i < h.length; i++) if (wet(i) || edge(i)) {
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
    next[i] = down[i] === i ? (wet(i) ? T[i] : FLOOR[i]) : next[down[i]] + far[i] * Math.min(cliff[i], steep[i] * area[i] ** -0.45);
  }
  const settle = round < 6 ? 0.9 : 0.55;
  for (let i = 0; i < T.length; i++) T[i] = lerp(T[i], next[i], settle);
  // Compare the summits that came out with the real ones, and stiffen or soften the ground under them.
  if (round % 4 === 3 && round < ROUNDS - 6) {
    const top = envelope(T, 9, Math.max);
    for (let i = 0; i < T.length; i++) steep[i] = clamp(steep[i] * clamp(relief[i] / Math.max(12, top[i] - FLOOR[i]), 0.6, 1.6) ** 0.8, 0.03, 9);
  }
  if (round % 11 === 10) console.log(`  round ${round + 1}: highest ${T.reduce((a, b) => Math.max(a, b), 0).toFixed(0)}`);
}
// Soil creep: rounds shoulders and valley sides, and takes the grid's own grain out of the ridges.
for (let k = 0; k < 2; k++) {
  const b = T.slice();
  for (let i = 0; i < T.length; i++) if (!edge(i) && !wet(i)) T[i] = 0.36 * b[i] + 0.11 * (b[i - 1] + b[i + 1] + b[i - N] + b[i + N]) + 0.05 * (b[i - N - 1] + b[i - N + 1] + b[i + N - 1] + b[i + N + 1]);
}

// --- Banks and beds ---------------------------------------------------------------------------------------------------------
const BANK = 90;
const H = new Float32Array(N * N);
for (let i = 0; i < H.length; i++) {
  const f = F[i];
  if (!ID[i] || f >= BANK) {
    H[i] = T[i];
    continue;
  }
  const { level, river } = waters[ID[i] - 1];
  if (f < 0) H[i] = level - Math.min(river ? 7 : 16, 0.26 * -f);
  else H[i] = lerp(level + 0.2 * f, Math.max(T[i], level + 1), smooth(4, BANK, f));
}

// --- Cover ------------------------------------------------------------------------------------------------------------------
const TREES = new Uint8Array(N * N);
const WET = new Uint8Array(N * N);
const BARE = new Uint8Array(N * N);
for (let i = 0; i < TREES.length; i++) {
  const p = at(i);
  const stand = smooth(-0.6, 0.05, fbm(p.x, p.z + 2500, 520, 4));
  TREES[i] = Math.round(255 * lerp(0.5, 1, stand));
}

// --- Write ------------------------------------------------------------------------------------------------------------------
const list: RasterLake[] = waters.map((w) => ({ level: w.level, x: 0, z: 0, r: -Infinity, name: w.river ? '' : w.name }));
for (let i = 0; i < T.length; i++) {
  const l = ID[i] && list[ID[i] - 1];
  if (l && -F[i] > l.r) Object.assign(l, { ...at(i), r: -F[i] });
}
for (const l of list) l.r = Math.max(6, Math.round(l.r));
const head = JSON.stringify({ n: N, cell: CELL, step: STEP, sd: SD, lakes: list, roads: [], buildings: [], bridges: [] });
const json = Buffer.from(head + ' '.repeat((4 - (Buffer.byteLength(head) % 4)) % 4));
const len = Buffer.alloc(4);
len.writeUInt32LE(json.length);
const q = (i: number): number => Math.round(H[i] / STEP);
const delta = new Int16Array(N * N);
for (let i = 0; i < delta.length; i++) delta[i] = q(i) - (i % N ? q(i - 1) : i ? q(i - N) : 0);
const shore = Uint8Array.from(F, (f) => clamp(Math.round(128 + f / SD), 0, 255));
const gz = gzipSync(Buffer.concat([len, json, Buffer.from(delta.buffer), ID, shore, TREES, WET, BARE]), { level: 9 });
mkdirSync(OUT.replace(/[^/]*$/, '') || '.', { recursive: true });
writeFileSync(OUT, gz);
console.log(`${OUT}: ${(gz.length / 1024).toFixed(0)} KB`);
for (const a of REGION.anchors!) {
  const c = cellOf(project(a.lat, a.lon));
  console.log(`  ${a.id}: ground ${H[c].toFixed(0)}, water ${F[c].toFixed(0)}, peaks ${CREST[c].toFixed(0)}`);
}
if (process.env.PREVIEW) {
  // A shaded picture of the whole map, as a PPM.
  const rgb = Buffer.alloc(N * N * 3);
  for (let i = 0; i < H.length; i++) {
    const s = clamp(0.62 + ((H[i] - (H[i + 1] ?? H[i])) * 0.5 + (H[i] - (H[i + N] ?? H[i])) * 0.5) / CELL * 0.7, 0.1, 1.3);
    const c = ID[i] && F[i] < 0 ? [40, 90, 150] : H[i] > 900 ? [235, 240, 250] : H[i] > 720 ? [150, 145, 135] : [70, 105, 60];
    c.forEach((v, k) => (rgb[i * 3 + k] = clamp(v * (F[i] < 0 && ID[i] ? 1 : s), 0, 255)));
  }
  writeFileSync(process.env.PREVIEW, Buffer.concat([Buffer.from(`P6 ${N} ${N} 255\n`), rgb]));
}
