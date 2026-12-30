/*
 * Lays out real Vancouver at true size: public/maps/vancouver.bin (ground, water, woods, streets; format in
 * src/three/maps/groundRaster.ts) and public/maps/vancouver-city.bin (buildings and bridge decks; src/three/maps/cityData.ts).
 *
 * Run scripts/geo/vancouver_data.py once for the city data, then: npm run bake:vancouver
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { computeWorldFrame, placer } from '../../src/three/World';
import { KIND, type CityDeck } from '../../src/three/maps/cityData';
import type { RasterLake, RasterRoad } from '../../src/three/maps/groundRaster';
import { BRITISH_COLUMBIA } from '../../src/three/maps/british-columbia/region';
import { MAPGEO } from '../../src/three/config';
import { Noise2D } from '../../src/three/world/noise';
import { elevation } from './publicData';
import { clamp, dist, lerp, rolling, smooth, writeMap, type P } from './tools';

type Ring = number[];
interface City {
  lat: number; lon: number; kx: number; ky: number; width: number; depth: number;
  buildings: [height: number, base: number, use: string, name: string, pts: Ring][];
  sea: Ring[][];
  lakes: [string, Ring[][]][];
  woods: Ring[][]; parks: Ring[][]; sand: Ring[][]; town: Ring[][]; piers: Ring[][];
  trees: number[];
  roads: [name: string, cls: string, width: number, bridges: [number, number][], pts: Ring][];
}
const city = JSON.parse(readFileSync('scripts/geo/.cache/vancouver/city.json', 'utf8')) as City;
const inset = BRITISH_COLUMBIA.geo!.city!;
const frame = computeWorldFrame(BRITISH_COLUMBIA.geo!);
const origin = frame.city!; // the middle of the city on the province's map; everything below is measured from it
const U = MAPGEO.realUnitsPerKm / 1000; // units per metre
const [east, south] = [(inset.lon - city.lon) * city.kx * U, -(inset.lat - city.lat) * city.ky * U]; // the download is centred a little elsewhere
const pts = (r: Ring): P[] => Array.from({ length: r.length / 2 }, (_, i) => ({ x: r[i * 2] * U - east, z: r[i * 2 + 1] * U - south }));

const CELL = 12;
const N = 2 * Math.round(inset.half / CELL);
const HALF = (N * CELL) / 2;
const at = (i: number): P => ({ x: ((i % N) + 0.5) * CELL - HALF, z: (Math.floor(i / N) + 0.5) * CELL - HALF });
const col = (v: number): number => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
console.log(`${2 * HALF} units, ${N} x ${N} cells, ${U.toFixed(4)} units a metre`);

/** Distance to the outline of some areas, negative inside them, up to `reach`. */
function field(areas: readonly Ring[][], reach: number): Float32Array {
  const d = new Float32Array(N * N).fill(reach);
  const flips = new Uint8Array(N * N);
  for (const ring of areas.flat()) {
    const p = pts(ring);
    for (let i = 0; i < p.length; i++) {
      const [a, b] = [p[i], p[(i + 1) % p.length]];
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const l2 = dx * dx + dz * dz || 1;
      for (let j = col(Math.min(a.z, b.z) - reach); j <= col(Math.max(a.z, b.z) + reach); j++) for (let k = col(Math.min(a.x, b.x) - reach); k <= col(Math.max(a.x, b.x) + reach); k++) {
        const x = (k + 0.5) * CELL - HALF;
        const z = (j + 0.5) * CELL - HALF;
        const t = clamp(((x - a.x) * dx + (z - a.z) * dz) / l2, 0, 1);
        d[j * N + k] = Math.min(d[j * N + k], Math.hypot(x - a.x - dx * t, z - a.z - dz * t));
      }
      const [lo, hi] = a.z < b.z ? [a, b] : [b, a];
      for (let j = Math.max(0, Math.ceil((lo.z + HALF) / CELL - 0.5)); j < N; j++) {
        const z = (j + 0.5) * CELL - HALF;
        if (z >= hi.z) break;
        const k = Math.max(0, Math.ceil((lo.x + ((hi.x - lo.x) * (z - lo.z)) / (hi.z - lo.z) + HALF) / CELL - 0.5));
        if (k < N) flips[j * N + k] ^= 1;
      }
    }
  }
  for (let j = 0; j < N; j++) for (let k = 0, inside = 0; k < N; k++) {
    inside ^= flips[j * N + k];
    if (inside) d[j * N + k] *= -1;
  }
  return d;
}

/** The suburbs go on for miles in life; here they thin out into the forest before the square's edge. 1 in the city proper. */
const fbm = rolling(new Noise2D(611));
const keep = (p: P): number => smooth(-0.1, 0.42, (HALF - Math.max(Math.abs(p.x), Math.abs(p.z))) / 1100 + 0.34 * fbm(p.x, p.z, 520));

// --- Ground and water ------------------------------------------------------------------------------------------------
const place = placer(BRITISH_COLUMBIA.geo!, frame);
const metres = await elevation([inset.lon - 0.12, inset.lat - 0.08, inset.lon + 0.12, inset.lat + 0.08], 13);
const H = new Float32Array(N * N);
for (let i = 0; i < H.length; i++) {
  const p = at(i);
  const g = place.toLatLon(origin.x + clamp(p.x, -HALF + 1, HALF - 1), origin.z + clamp(p.z, -HALF + 1, HALF - 1));
  H[i] = Math.max(0, metres(g.lon, g.lat)) * U;
}
const F = field(city.sea, 300);
const ID = new Uint8Array(N * N).fill(1);
const lakes: RasterLake[] = [{ level: 0, x: 0, z: 0, r: 0, name: 'Burrard Inlet' }];
for (const [name, rings] of city.lakes) {
  const f = field(rings, 300);
  let level = Infinity;
  for (let i = 0; i < f.length; i++) if (f[i] < 0) level = Math.min(level, H[i]);
  if (level === Infinity) continue;
  lakes.push({ level: Math.max(1.5, Math.round(level * 2) / 2), x: 0, z: 0, r: 0, name });
  for (let i = 0; i < f.length; i++) if (f[i] < F[i]) [F[i], ID[i]] = [f[i], lakes.length];
}
for (let i = 0; i < H.length; i++) {
  const l = lakes[ID[i] - 1];
  if (-F[i] > l.r) Object.assign(l, { ...at(i), r: -F[i] });
  // A seawall: dry land starts a couple of metres above the tide, and the real ground takes over within a block.
  if (F[i] < 0) H[i] = l.level - Math.min(16, 0.3 * -F[i]);
  else H[i] = lerp(l.level + Math.min(2.4, 0.3 * F[i]), Math.max(H[i], l.level + 2.4), smooth(2, 60, F[i]));
}
const ground = (p: P): number => {
  const u = clamp((p.x + HALF) / CELL - 0.5, 0, N - 1.001);
  const v = clamp((p.z + HALF) / CELL - 0.5, 0, N - 1.001);
  const [i, j] = [u | 0, v | 0];
  const k = j * N + i;
  return lerp(lerp(H[k], H[k + 1], u - i), lerp(H[k + N], H[k + N + 1], u - i), v - j);
};

// --- Streets, and the parts of them that are bridges --------------------------------------------------------------------
const DECK: [RegExp, number][] = [[/Lions Gate/, 66], [/Burrard/, 29], [/Granville/, 31], [/Cambie/, 16], [/Viaduct/, 9]]; // metres above the tide
const roads: RasterRoad[] = [];
interface Span { name: string; w: number; line: P[]; cap: number }
const spans: Span[] = [];
for (const [name, , width, bridges, raw] of city.roads) {
  const line = pts(raw);
  if (line.every((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) > HALF - CELL)) continue;
  // Side streets go where their houses went; the roads that carry the traffic stay.
  if (width < 9 && !bridges.length && keep(line[line.length >> 1]) < 0.5) continue;
  const run = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + dist(line[i], line[i - 1]));
  const total = run[run.length - 1];
  const cut = (from: number, to: number): P[] => {
    const point = (s: number): P => {
      let i = 1;
      while (i < run.length - 1 && run[i] < s) i++;
      const t = (s - run[i - 1]) / (run[i] - run[i - 1] || 1);
      return { x: lerp(line[i - 1].x, line[i].x, t), z: lerp(line[i - 1].z, line[i].z, t) };
    };
    return [point(from), ...line.filter((_, i) => run[i] > from + 0.5 && run[i] < to - 0.5), point(to)];
  };
  let done = 0;
  const lay = (a: number, b: number): void => {
    const laid = b - a > 4 ? cut(a, b).filter((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < HALF - 4).flatMap((p) => [Math.round((p.x + origin.x) * 10) / 10, Math.round((p.z + origin.z) * 10) / 10]) : [];
    if (laid.length > 3) roads.push({ n: '', w: Math.round(width * U * 5) / 10, p: 1, pts: laid });
  };
  for (const [a, b] of [...bridges].sort((p, q) => p[0] - q[0])) {
    lay(done, a * total);
    if ((b - a) * total > 3 && cut(a * total, b * total).every((p) => Math.max(Math.abs(p.x), Math.abs(p.z)) < HALF - 20)) spans.push({ name, w: (width * U) / 2, line: cut(a * total, b * total), cap: (DECK.find(([k]) => k.test(name))?.[1] ?? 0) * U });
    done = b * total;
  }
  lay(done, total);
}
// A deck starts at the ground wherever its bridge ends, and climbs from there no steeper than a truck can, up to its height.
const GRADE = 0.055;
const key = (p: P): string => `${Math.round(p.x)},${Math.round(p.z)}`;
const joints = new Map<string, { n: number; y: number; cap: number }>();
for (const s of spans) for (const p of [s.line[0], s.line[s.line.length - 1]]) {
  const j = joints.get(key(p)) ?? { n: 0, y: Infinity, cap: 0 };
  joints.set(key(p), { n: j.n + 1, y: Infinity, cap: Math.max(j.cap, s.cap) });
}
for (const s of spans) for (const p of [s.line[0], s.line[s.line.length - 1]]) {
  const j = joints.get(key(p))!;
  if (j.n === 1) j.y = ground(p) + 0.3;
}
const length = (l: P[]): number => l.reduce((a, p, i) => a + (i ? dist(p, l[i - 1]) : 0), 0);
for (let round = 0; round < 40; round++) for (const s of spans) {
  const [a, b] = [joints.get(key(s.line[0]))!, joints.get(key(s.line[s.line.length - 1]))!];
  const rise = GRADE * length(s.line);
  if (a.n > 1) a.y = Math.min(a.y, b.y + rise);
  if (b.n > 1) b.y = Math.min(b.y, a.y + rise);
}
const decks: CityDeck[] = spans.map((s) => {
  const [a, b] = [joints.get(key(s.line[0]))!, joints.get(key(s.line[s.line.length - 1]))!];
  const total = length(s.line);
  const out: number[] = [];
  let run = 0;
  const steps = s.line.flatMap((p, i) => {
    if (!i) return [p];
    const n = Math.ceil(dist(p, s.line[i - 1]) / 12);
    return Array.from({ length: n }, (_, k) => ({ x: lerp(s.line[i - 1].x, p.x, (k + 1) / n), z: lerp(s.line[i - 1].z, p.z, (k + 1) / n) }));
  });
  steps.forEach((p, i) => {
    if (i) run += dist(p, steps[i - 1]);
    const top = s.cap || Math.max(a.y, b.y, 0) + 7;
    const free = Math.min(a.y + GRADE * run, b.y + GRADE * (total - run));
    // Rounded over at the top: a kink in a road deck shows from the air.
    const y = free < top - 6 ? free : top - 6 + 6 * (1 - Math.exp(-(free - top + 6) / 6));
    const floor = lerp(a.y, b.y, run / (total || 1));
    out.push(+(p.x + origin.x).toFixed(1), +Math.max(Math.min(y, Math.max(top, floor)), ground(p) + 0.3).toFixed(1), +(p.z + origin.z).toFixed(1));
  });
  return { w: +s.w.toFixed(1), name: s.name, pts: out };
});

// --- Cover --------------------------------------------------------------------------------------------------------------
const [woods, parks, sand, town] = [field(city.woods, 40), field(city.parks, 40), field(city.sand, 40), field(city.town, 60)];
const TREES = new Uint8Array(N * N);
const WET = new Uint8Array(N * N);
const BARE = new Uint8Array(N * N);
const street = new Float32Array(N * N);
// How much of each block is built on by anything bigger than a house: that ground is paved, the rest is lawns and gardens.
let dense = new Float32Array(N * N);
for (const [h, base, , , raw] of city.buildings) {
  const p = pts(raw);
  if (Math.max(Math.abs(p[0].x), Math.abs(p[0].z)) > HALF) continue;
  const a = Math.abs(p.reduce((s, q, i) => s + q.x * p[(i + 1) % p.length].z - p[(i + 1) % p.length].x * q.z, 0)) / 2;
  if (base < 3 && (h > 13 || a > 300)) dense[col(p[0].z) * N + col(p[0].x)] += Math.min(a, 2600) / (CELL * CELL);
}
for (const [step, across] of [[1, N], [N, 1], [1, N], [N, 1]]) {
  const b = new Float32Array(N * N);
  const r = 5;
  for (let j = 0; j < N; j++) for (let k = r; k < N - r; k++) {
    let s = 0;
    for (let q = -r; q <= r; q++) s += dense[j * across + (k + q) * step];
    b[j * across + k * step] = s / (2 * r + 1);
  }
  dense = b;
}
for (let i = 0; i < city.trees.length; i += 2) street[col(city.trees[i + 1] * U - south) * N + col(city.trees[i] * U - east)] += 0.16;
for (let i = 0; i < TREES.length; i++) {
  const p = at(i);
  const slopeside = p.z < -900 - south && H[i] > 160 && town[i] > 8; // above the last streets of the North Shore it is all forest
  const wood = Math.max(1 - smooth(-6, 10, woods[i]), slopeside ? 1 : 0, 1 - keep(p));
  const park = 1 - smooth(-4, 6, parks[i]);
  TREES[i] = Math.round(255 * clamp(Math.max(wood, street[i], park * 0.1, town[i] < 0 ? 0.24 : 0.05), 0, 1));
  BARE[i] = Math.round(255 * clamp((1 - wood) * (1 - park) * lerp(0.3, 1, smooth(0.08, 0.26, dense[i])), 0, 1));
}

// --- Buildings ------------------------------------------------------------------------------------------------------------
const body: number[] = [];
let count = 0;
for (const [height, base, use, , raw] of city.buildings) {
  const p = pts(raw);
  const c = p.reduce((s, q) => ({ x: s.x + q.x / p.length, z: s.z + q.z / p.length }), { x: 0, z: 0 });
  if (Math.abs(c.x) > HALF - 60 || Math.abs(c.z) > HALF - 60 || p.length > 200 || keep(c) < 0.35 + 0.3 * (Math.abs(Math.sin(c.x * 3.1 + c.z * 7.7) * 9999) % 1)) continue;
  const area = Math.abs(p.reduce((s, q, i) => s + q.x * p[(i + 1) % p.length].z - p[(i + 1) % p.length].x * q.z, 0)) / 2;
  const luck = Math.abs(Math.sin(c.x * 12.99 + c.z * 78.23) * 43758.5) % 1;
  const kind =
    height < 13 && area < 300 ? KIND.house :
    area > 2600 && height < 40 ? KIND.hall :
    height > 45 ? (luck < 0.62 || use === 'commercial' ? KIND.glass : KIND.concrete) :
    height > 18 ? (luck < 0.3 ? KIND.glass : luck < 0.75 ? KIND.concrete : KIND.brick) : luck < 0.55 ? KIND.brick : KIND.concrete;
  body.push(kind, p.length, Math.round(height * U * 10), Math.round(base * U * 10));
  let [px, pz] = [0, 0];
  for (const q of p) {
    const [x, z] = [Math.round(q.x * 4), Math.round(q.z * 4)];
    body.push(x - px, z - pz);
    [px, pz] = [x, z];
  }
  count++;
}

// --- Write --------------------------------------------------------------------------------------------------------------------
for (const l of lakes) Object.assign(l, { x: l.x + origin.x, z: l.z + origin.z, r: Math.max(6, Math.round(l.r)) });
const kb = writeMap('public/maps/vancouver.bin', N, CELL, { ...origin, lakes, roads, buildings: [], bridges: [] }, { H, ID, F, TREES, WET, BARE });
const head = JSON.stringify({ ...origin, buildings: count, decks });
const json = Buffer.from(head + ' '.repeat((4 - (Buffer.byteLength(head) % 4)) % 4));
const len = Buffer.alloc(4);
len.writeUInt32LE(json.length);
const file = gzipSync(Buffer.concat([len, json, Buffer.from(Int16Array.from(body).buffer)]), { level: 9 });
writeFileSync('public/maps/vancouver-city.bin', file);
console.log(`ground ${kb} KB, city ${Math.round(file.length / 1024)} KB: ${count} buildings, ${roads.length} streets, ${decks.length} deck pieces, highest ground ${Math.max(...lakes.map(() => H.reduce((a, b) => Math.max(a, b), 0))).toFixed(0)}`);
for (const d of decks) if (/Lions/.test(d.name)) console.log(d.name, d.pts.filter((_, i) => i % 3 === 1).filter((_, i) => i % 8 === 0).join(' '));
