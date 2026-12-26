/*
 * Lays out Saskatchewan as a 10 km map and writes public/maps/saskatchewan.bin (format: src/three/maps/groundRaster.ts).
 *
 * The outline, lakes, rivers, towns and highways come from maps/saskatchewan/region.ts at their real places; everything
 * between them (hills, ponds, tree cover, streets, houses) is made up here, once, from a fixed seed. Change the region
 * or this script, then run: npm run bake:saskatchewan && npm run verify:world -- --update
 */
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { computeWorldFrame } from '../../src/three/World';
import { BRIDGE } from '../../src/three/config';
import type { RasterBridge, RasterBuilding, RasterLake, RasterRoad } from '../../src/three/maps/groundRaster';
import { SASKATCHEWAN as REGION } from '../../src/three/maps/saskatchewan/region';
import { decodeHeightmap, HeightPatch } from '../../src/three/world/heightPatch';
import { Noise2D } from '../../src/three/world/noise';

type P = { x: number; z: number };
const OUT = process.argv[2] ?? 'public/maps/saskatchewan.bin';
const CELL = 12;
const SD = 2.4; // units per step of the shore-distance plane
const STEP = 0.1; // units per step of the height plane
const MARGIN = 2300; // land past the outline, so the fog and not an edge ends the view
const BANK = 80; // shore to natural ground
const CORE = 46; // left open at a town's centre for its base, pads and the cabins a shift defends

// --- Small tools -----------------------------------------------------------------------------------------------
let state = 0x5a5c;
const rnd = (): number => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
const noise = new Noise2D(9157);
const fbm = (x: number, z: number, wave: number, octaves = 3): number => noise.fbm(x, z, { octaves, frequency: 1 / wave, lacunarity: 2.03, gain: 0.48 });

/** Distance from p to the segment ab, and how far along it. */
function toSeg(p: P, a: P, b: P): { d: number; t: number } {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return { d: Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t), t };
}
/** Signed distance to a closed ring, negative inside. */
function toRing(p: P, ring: readonly P[]): number {
  let inside = false;
  let d = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
    d = Math.min(d, toSeg(p, a, b).d);
  }
  return inside ? -d : d;
}
/** A polyline through the same points with rounded corners, one point every `step` units. */
function smoothLine(pts: readonly P[], step: number): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    const n = Math.max(1, Math.round(dist(b, c) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (p: number, q: number, r: number, s: number): number =>
        0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
      out.push({ x: f(a.x, b.x, c.x, d.x), z: f(a.z, b.z, c.z, d.z) });
    }
  }
  return [...out, pts[pts.length - 1]];
}

// --- Frame ----------------------------------------------------------------------------------------------------
const geo = REGION.geo!;
const frame = computeWorldFrame(geo);
const KM_PER_DEG = 111.32;
const project = (lat: number, lon: number): P => ({
  x: ((lon - frame.lonCenter) * KM_PER_DEG * Math.cos((lat * Math.PI) / 180) - frame.offsetXKm) * frame.uPerKm,
  z: (-(lat - frame.latCenter) * KM_PER_DEG - frame.offsetZKm) * frame.uPerKm,
});
const latAt = (z: number): number => frame.latCenter - (z / frame.uPerKm + frame.offsetZKm) / KM_PER_DEG;
const N = 2 * Math.ceil((Math.max(frame.sizeX, frame.sizeZ) / 2 + MARGIN) / CELL);
const HALF = (N * CELL) / 2;
const border = geo.outline.map((c) => project(c.lat, c.lon));
const at = (i: number): P => ({ x: ((i % N) + 0.5) * CELL - HALF, z: (Math.floor(i / N) + 0.5) * CELL - HALF });
const cellOf = (p: P): number => clamp(Math.floor((p.z + HALF) / CELL), 0, N - 1) * N + clamp(Math.floor((p.x + HALF) / CELL), 0, N - 1);
console.log(`${frame.sizeX.toFixed(0)} x ${frame.sizeZ.toFixed(0)} units, ${N} x ${N} cells`);

// --- Towns ----------------------------------------------------------------------------------------------------
type Size = 'hamlet' | 'town' | 'city' | 'metro';
interface Town extends P {
  id: string;
  size: Size;
  r: number;
  core: number;
  hub: P; // where the highways meet
}
const RADIUS: Record<Size, number> = { hamlet: 125, town: 175, city: 270, metro: 390 };
const town = (id: string, lat: number, lon: number, size: Size, core: number): Town => {
  const p = project(lat, lon);
  return { id, ...p, size, r: RADIUS[size], core, hub: p };
};
const towns: Town[] = [
  ...REGION.anchors!.map((a) => {
    const size: Size = a.id === 'saskatoon' || a.id === 'regina' ? 'metro' : a.kind === 'city' || a.urban ? 'city' : a.kind === 'community' ? 'hamlet' : 'town';
    return town(a.id, a.lat, a.lon, size, a.kind === 'city' ? 0 : CORE);
  }),
  ...REGION.landmarks!.map((l) => town(l.name, l.lat, l.lon, 'hamlet', 0)),
];

// --- Water ----------------------------------------------------------------------------------------------------
/** One body of water: `f` is roughly the distance to its shore, negative on the water. */
interface Water {
  name: string;
  box: [number, number, number, number];
  f(p: P): number;
  river?: boolean;
  level: number;
}
const REACH = 300; // how far out shore distances matter
const boxOf = (pts: readonly P[], grow: number): Water['box'] => [
  Math.min(...pts.map((p) => p.x)) - grow, Math.min(...pts.map((p) => p.z)) - grow,
  Math.max(...pts.map((p) => p.x)) + grow, Math.max(...pts.map((p) => p.z)) + grow,
];
const inBox = (p: P, b: Water['box'], grow = 0): boolean => p.x > b[0] - grow && p.z > b[1] - grow && p.x < b[2] + grow && p.z < b[3] + grow;
const waters: Water[] = [];

/** A traced lake: the real outline, roughened into bays and points, with islands where it is wide enough. */
function tracedLake(name: string, ring: P[]): void {
  waters.push({
    name,
    level: 0,
    box: boxOf(ring, 60),
    f(p) {
      const d = toRing(p, ring) + 46 * fbm(p.x, p.z, 280) + 12 * fbm(p.z, p.x, 70);
      const isle = (fbm(p.x + 900, p.z, 330) - 0.36) * 300;
      return Math.max(d, Math.min(isle, -d - 60));
    },
  });
}
/** A lake with only a size: an ellipse with lobes. */
function roundLake(name: string, c: P, r: number, elong = 1.3, turn = 0): void {
  const [cs, sn] = [Math.cos(turn), Math.sin(turn)];
  const [ra, rb] = [r * Math.sqrt(elong), r / Math.sqrt(elong)];
  const lobe = Math.min(30, r * 0.35);
  waters.push({
    name,
    level: 0,
    box: boxOf([{ x: c.x - ra, z: c.z - ra }, { x: c.x + ra, z: c.z + ra }], 40),
    f(p) {
      const u = (p.x - c.x) * cs + (p.z - c.z) * sn;
      const v = (p.z - c.z) * cs - (p.x - c.x) * sn;
      const k = Math.hypot(u / ra, v / rb) || 1e-3;
      return ((k - 1) * Math.hypot(u, v)) / k + lobe * fbm(p.x, p.z, 90 + r);
    },
  });
}
const lakeFrom = (name: string, l: { lat: number; lon: number; areaKm2?: number; elong?: number; bearingDeg?: number; outline?: readonly { lat: number; lon: number }[] }): void => {
  if (l.outline) return tracedLake(name, l.outline.map((c) => project(c.lat, c.lon)));
  const r = Math.max(95, Math.sqrt((l.areaKm2 ?? 0) / Math.PI) * frame.uPerKm);
  roundLake(name, project(l.lat, l.lon), r, l.elong, (((l.bearingDeg ?? 90) - 90) * Math.PI) / 180);
};
for (const a of REGION.anchors!) {
  if (!a.scoop?.outline) continue;
  // Several towns are pinned in the middle of their own lake: slide the lake off until the town stands on its shore.
  const p = project(a.lat, a.lon);
  const ring = a.scoop.outline.map((c) => project(c.lat, c.lon));
  const mid = { x: ring.reduce((t, q) => t + q.x, 0) / ring.length, z: ring.reduce((t, q) => t + q.z, 0) / ring.length };
  const away = Math.atan2(mid.z - p.z, mid.x - p.x);
  while (toRing(p, ring) < 85) {
    for (const q of ring) {
      q.x += Math.cos(away) * 6;
      q.z += Math.sin(away) * 6;
    }
  }
  tracedLake(a.scoop.lake, ring);
}
for (const l of REGION.namedLakes!) lakeFrom(l.name, l);

/** Shore distance to the nearest water, and which one. */
function nearest(p: P, skip?: Water): { f: number; w: Water | null } {
  let f = Infinity;
  let w: Water | null = null;
  for (const l of waters) {
    if (l === skip || !inBox(p, l.box, REACH)) continue;
    const d = l.f(p);
    if (d < f) [f, w] = [d, l];
  }
  return { f, w };
}

// Rivers wander between their traced points. On a few straight reaches they run dead straight and narrow: a bridge fits.
interface Reach extends RasterBridge {
  ends: [P, P]; // where the road meets the ground on either side
}
const reaches: Reach[] = [];
const rivers = REGION.rivers!.map((r) => {
  const pts = smoothLine(r.points.map((c) => project(c.lat, c.lon)), 60).map((p) => ({ x: p.x + 38 * fbm(p.x, p.z, 420), z: p.z + 38 * fbm(p.z + 777, p.x, 420) }));
  return { name: r.name, half: r.width! * 1.5, pts: smoothLine(pts, 10) };
});
const lakesOnly = [...waters];
const lakeGap = (p: P): number => Math.min(Infinity, ...lakesOnly.filter((l) => inBox(p, l.box, REACH)).map((l) => l.f(p)));
for (const r of rivers) {
  const K = 10; // points either side that a reach straightens
  let from = K + 4;
  while (from < r.pts.length - K - 4) {
    let best = -1;
    let bestCost = 26;
    for (let i = from; i < Math.min(from + 32, r.pts.length - K - 4); i++) {
      const p = r.pts[i];
      if (lakeGap(p) < 130 || toRing(p, border) > -150) continue;
      if (rivers.some((o) => o !== r && o.pts.some((q) => dist(p, q) < 170))) continue;
      const [a, b] = [r.pts[i - K], r.pts[i + K]];
      const cost = Math.max(...r.pts.slice(i - K, i + K).map((q) => toSeg(q, a, b).d));
      if (cost < bestCost) [bestCost, best] = [cost, i];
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
    reaches.push({ name: '', x: c.x, z: c.z, ax, az, surfaceY: 0, ends: [end(78), end(-78)] });
    from = best + 45;
  }
}
for (const r of rivers) {
  const half = r.pts.map((p) => {
    const pinch = Math.min(...reaches.map((b) => dist(p, b)));
    return lerp(15, r.half * (1 + 0.55 * fbm(p.x, p.z, 500)), smooth(70, 260, pinch));
  });
  const boxes: { box: Water['box']; i: number; j: number }[] = [];
  for (let i = 0; i < r.pts.length - 1; i += 20) boxes.push({ box: boxOf(r.pts.slice(i, i + 21), REACH + 60), i, j: Math.min(r.pts.length - 1, i + 20) });
  waters.push({
    name: r.name,
    river: true,
    level: 0,
    box: boxOf(r.pts, 60),
    f(p) {
      let f = Infinity;
      for (const b of boxes) {
        if (!inBox(p, b.box)) continue;
        for (let i = b.i; i < b.j; i++) {
          const s = toSeg(p, r.pts[i], r.pts[i + 1]);
          f = Math.min(f, s.d - lerp(half[i], half[i + 1], s.t));
        }
      }
      return f;
    },
  });
}

// Every base and town gets water within a short hop, then ponds fill the forest (few of them down on the prairie).
const inProvince = (p: P): number => -toRing(p, border);
for (const t of towns) {
  if (t.size === 'metro') continue;
  const { f } = nearest(t);
  if (f < 190 && f > -500) continue;
  for (let k = 0, turn = rnd() * 7; k < 40; k++) {
    const r = 62;
    const d = t.core + r + 50 + k * 4;
    const p = { x: t.x + Math.cos(turn + k * 2.4) * d, z: t.z + Math.sin(turn + k * 2.4) * d };
    if (nearest(p).f < r + 175 || towns.some((o) => o !== t && dist(o, p) < o.r + r)) continue;
    roundLake(t.id === 'missinipe' ? 'Otter Lake' : '', p, r, 1.5, turn + k * 2.4 + 1.6);
    break;
  }
}
const ponds = (count: number, ok: (p: P) => boolean, size: () => number): void => {
  for (let tries = 0; count > 0 && tries < 9000; tries++) {
    const p = { x: (rnd() - 0.5) * 2 * Math.min(HALF - 200, frame.sizeX / 2 + MARGIN), z: (rnd() - 0.5) * 2 * (HALF - 200) };
    const r = size();
    if (!ok(p) || nearest(p).f < r * 1.4 + 175 || towns.some((t) => dist(t, p) < t.r + r * 1.4 + 30)) continue;
    roundLake('', p, r, 1.1 + rnd() * 1.6, rnd() * 3.14);
    count--;
  }
};
const forestLake = (): number => 42 + 95 * rnd() ** 2.2;
ponds(135, (p) => inProvince(p) > 60 && latAt(p.z) > 53.6, forestLake);
ponds(26, (p) => inProvince(p) > 60 && latAt(p.z) < 53.6, () => 30 + 30 * rnd());
ponds(Math.min(50, 252 - waters.length), (p) => inProvince(p) < -120 && latAt(p.z) > 53, forestLake);
if (waters.length > 254) throw new Error(`${waters.length} waters: the file holds 254`);

// --- Shore distances over the whole grid, and which waters share a level ----------------------------------------
const F = new Float32Array(N * N).fill(REACH);
const ID = new Uint8Array(N * N);
const group = waters.map((_, i) => i);
const root = (i: number): number => (group[i] === i ? i : (group[i] = root(group[i])));
{
  const second = new Float32Array(N * N).fill(REACH);
  const cell = (v: number): number => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
  waters.forEach((w, k) => {
    for (let j = cell(w.box[1] - REACH); j <= cell(w.box[3] + REACH); j++) {
      for (let i = cell(w.box[0] - REACH); i <= cell(w.box[2] + REACH); i++) {
        const c = j * N + i;
        const f = w.f(at(c));
        if (f >= second[c]) continue;
        if (ID[c] && f + F[c] < 2 * BANK && f < BANK) group[root(k)] = root(ID[c] - 1); // banks would overlap: one level
        if (f < F[c]) {
          second[c] = F[c];
          F[c] = f;
          ID[c] = k + 1;
        } else second[c] = f;
      }
    }
  });
}
// Nobody lives in a lake: the middle of every town is dry.
for (const t of towns) {
  const keep = t.core ? 62 : 55;
  for (let j = -9; j <= 9; j++) {
    for (let i = -9; i <= 9; i++) {
      const c = cellOf({ x: t.x + i * CELL, z: t.z + j * CELL });
      F[c] = Math.max(F[c], Math.min(keep - dist(at(c), t), 30));
    }
  }
}

// --- Hills ---------------------------------------------------------------------------------------------------
const patches = REGION.heightPatches!.map((hp) => new HeightPatch({
  centerX: project(hp.lat, hp.lon).x,
  centerZ: project(hp.lat, hp.lon).z,
  halfWidth: hp.widthKm * frame.uPerKm * 0.8,
  halfLength: hp.lengthKm * frame.uPerKm * 0.8,
  rotation: ((hp.rotationDeg ?? 0) * Math.PI) / 180,
  baseHeight: 0,
  peakHeight: hp.prominenceM / 4.4, // the distances are squeezed, so the hills keep a quarter of their height
  grid: decodeHeightmap(hp.heightmap),
  n: hp.heightmap.n,
  edgeFalloff: 0.35,
}));
/** Ground before any water is cut into it: shield hills in the north, long swells on the prairie. Never below 2.5. */
function land(p: P): number {
  const north = smooth(52.6, 54.4, latAt(p.z) + 0.3 * fbm(p.x, p.z, 900, 2));
  const swell = 0.5 + 0.5 * fbm(p.x + 300, p.z, 1100, 4);
  const knob = Math.max(0, fbm(p.x, p.z + 4000, 300, 4) + 0.18);
  let h = 2.5 + lerp(9, 24, north) * swell ** 1.5 + north * 17 * knob ** 1.35;
  for (const hp of patches) h += hp.sample(p.x, p.z);
  return h;
}
const T = new Float32Array(N * N);
for (let i = 0; i < T.length; i++) T[i] = land(at(i));
for (const t of towns) {
  // Towns sit on level ground.
  const reach = t.r * 1.5;
  let mean = 0;
  let n = 0;
  const cells: number[] = [];
  for (let dz = -reach; dz <= reach; dz += CELL) for (let dx = -reach; dx <= reach; dx += CELL) if (Math.hypot(dx, dz) < reach) cells.push(cellOf({ x: t.x + dx, z: t.z + dz }));
  for (const c of cells) if (dist(at(c), t) < t.r) [mean, n] = [mean + T[c], n + 1];
  mean = Math.min(9, mean / n);
  for (const c of new Set(cells)) T[c] = lerp(T[c], mean, 0.92 * (1 - smooth(0.55, 1, dist(at(c), t) / reach)));
}
// A chain of water that touches a river lies at river level; the rest sit just below the lowest ground around them.
const levels = waters.map(() => Infinity);
for (let i = 0; i < T.length; i++) if (ID[i] && F[i] < BANK) levels[root(ID[i] - 1)] = Math.min(levels[root(ID[i] - 1)], T[i] - 1.6);
waters.forEach((w, k) => w.river && (levels[root(k)] = 0));
waters.forEach((w, k) => (w.level = Math.round(clamp(levels[root(k)], 0, 60) / STEP) * STEP));

const H = new Float32Array(N * N);
for (let i = 0; i < H.length; i++) {
  const f = F[i];
  if (!ID[i] || f >= BANK) {
    H[i] = T[i];
    continue;
  }
  const level = waters[ID[i] - 1].level;
  if (f < 0) H[i] = level - Math.min(9, 0.26 * -f);
  else H[i] = lerp(level + 0.26 * f * (1 - 0.35 * Math.min(1, f / 40)), Math.max(T[i], level + 1), smooth(4, BANK, f));
}

// --- Highways: cheapest path over dry ground, crossing rivers only where a bridge fits ---------------------------
const G = 24;
const gx = Math.ceil(frame.sizeX / G);
const gz = Math.ceil(frame.sizeZ / G);
const node = (p: P): number => clamp(Math.floor((p.z + frame.sizeZ / 2) / G), 0, gz - 1) * gx + clamp(Math.floor((p.x + frame.sizeX / 2) / G), 0, gx - 1);
const nodeAt = (n: number): P => ({ x: ((n % gx) + 0.5) * G - frame.sizeX / 2, z: (Math.floor(n / gx) + 0.5) * G - frame.sizeZ / 2 });
const cost = new Float32Array(gx * gz);
for (let n = 0; n < cost.length; n++) {
  const p = nodeAt(n);
  const f = F[cellOf(p)];
  const slope = Math.hypot(H[cellOf({ x: p.x + G, z: p.z })] - H[cellOf({ x: p.x - G, z: p.z })], H[cellOf({ x: p.x, z: p.z + G })] - H[cellOf({ x: p.x, z: p.z - G })]) / (2 * G);
  cost[n] = f < 22 || inProvince(p) < 70 ? Infinity : 1 + slope * 14 + (f < 45 ? 1.5 : 0) + 0.5 * fbm(p.x, p.z, 350);
  for (const t of towns) if (t.core && dist(p, t) < t.core + 4) cost[n] = Infinity;
}
const hop = new Map<number, { to: number; b: Reach; side: 0 | 1 }[]>();
for (const b of reaches) {
  const [m, n] = b.ends.map(node);
  if (cost[m] === Infinity || cost[n] === Infinity) continue;
  hop.set(m, [...(hop.get(m) ?? []), { to: n, b, side: 0 }]);
  hop.set(n, [...(hop.get(n) ?? []), { to: m, b, side: 1 }]);
}
const used = new Set<Reach>();
const roads: RasterRoad[] = [];
const roadCells = new Set<number>();

/** The new road needed to get from a to b: one piece, or several where the way already follows an older road. */
function route(a: P, b: P): P[][] | null {
  const [s, e] = [node(a), node(b)];
  const g = new Float32Array(cost.length).fill(Infinity);
  const from = new Int32Array(cost.length).fill(-1);
  const via = new Map<number, { b: Reach; side: 0 | 1 }>();
  const heap: [number, number][] = [[0, s]];
  const push = (v: [number, number]): void => {
    let i = heap.push(v) - 1;
    while (i && heap[(i - 1) >> 1][0] > v[0]) [heap[i], i] = [heap[(i - 1) >> 1], (i - 1) >> 1];
    heap[i] = v;
  };
  const pop = (): [number, number] => {
    const top = heap[0];
    const v = heap.pop()!;
    if (heap.length) {
      let i = 0;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= heap.length) break;
        if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++;
        if (heap[c][0] >= v[0]) break;
        heap[i] = heap[c];
        i = c;
      }
      heap[i] = v;
    }
    return top;
  };
  g[s] = 0;
  while (heap.length) {
    const [, n] = pop();
    if (n === e) break;
    const step = (m: number, w: number, over?: { b: Reach; side: 0 | 1 }): void => {
      if (g[n] + w >= g[m]) return;
      g[m] = g[n] + w;
      from[m] = n;
      if (over) via.set(m, over);
      else via.delete(m);
      push([g[m] + (dist(nodeAt(m), b) / G) * 0.3, m]);
    };
    const [i, j] = [n % gx, Math.floor(n / gx)];
    for (let dj = -1; dj <= 1; dj++) {
      for (let di = -1; di <= 1; di++) {
        const m = (j + dj) * gx + i + di;
        if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= gx || j + dj >= gz) continue;
        const c = m === e ? 1 : cost[m];
        if (c < Infinity) step(m, c * Math.hypot(di, dj) * (roadCells.has(m) ? 0.3 : 1));
      }
    }
    for (const h of hop.get(n) ?? []) step(h.to, used.has(h.b) ? 3 : 14, h);
  }
  if (from[e] < 0 && s !== e) return null;
  const nodes: number[] = [];
  for (let n = e; n >= 0; n = n === s ? -1 : from[n]) nodes.unshift(n);
  const old = nodes.map((n) => roadCells.has(n));
  const pieces: P[][] = [];
  let piece: P[] = [a];
  nodes.forEach((n, i) => {
    const over = i ? via.get(n) : undefined;
    if (i && old[i] && old[i - 1]) {
      // Along a road that is already there: end this piece on it and start again where the ways part.
      if (piece.length > 1) pieces.push(piece);
      piece = [onRoad(nodeAt(n))];
      return;
    }
    if (over) {
      used.add(over.b);
      const v = over.side ? -1 : 1;
      for (const k of [78, 60, 48, 36, 24, 12, 0, -12, -24, -36, -48, -60, -78]) piece.push({ x: over.b.x + over.b.az * k * v, z: over.b.z - over.b.ax * k * v });
    } else if (i && i < nodes.length - 1) piece.push(old[i] ? onRoad(nodeAt(n)) : nodeAt(n));
  });
  if (!old[old.length - 1] || !old[old.length - 2]) piece.push(b);
  if (piece.length > 1) pieces.push(piece);
  nodes.forEach((n) => roadCells.add(n));
  return pieces;
}
/** The closest point on the roads laid so far. */
function onRoad(p: P): P {
  let best = p;
  let d = 60;
  for (const r of roads) {
    for (let i = 2; i < r.pts.length; i += 2) {
      const [a, b] = [{ x: r.pts[i - 2], z: r.pts[i - 1] }, { x: r.pts[i], z: r.pts[i + 1] }];
      const s = toSeg(p, a, b);
      if (s.d < d) [d, best] = [s.d, { x: lerp(a.x, b.x, s.t), z: lerp(a.z, b.z, s.t) }];
    }
  }
  return best;
}
/** Take the grid's zigzag out of a route without bending it on a bridge or into the water, then thin the points. */
function ease(pts: P[]): P[] {
  const deck = (p: P, r: number): boolean => reaches.some((b) => used.has(b) && dist(p, b) < r);
  const onAxis = (p: P): boolean => reaches.some((b) => used.has(b) && Math.abs((p.x - b.x) * b.ax + (p.z - b.z) * b.az) < 0.5 && dist(p, b) < 79);
  const rough = pts.filter((p, i) => i === 0 || i === pts.length - 1 || onAxis(p) || !deck(p, 92));
  let line: P[] = [];
  for (let i = 1; i < rough.length; i++) {
    const n = Math.max(1, Math.round(dist(rough[i - 1], rough[i]) / 12));
    for (let k = 0; k < n; k++) line.push({ x: lerp(rough[i - 1].x, rough[i].x, k / n), z: lerp(rough[i - 1].z, rough[i].z, k / n) });
  }
  line.push(rough[rough.length - 1]);
  for (let k = 0; k < 56; k++) {
    const straight = k < 40 ? 84 : 50; // first bend everything but the approaches, then round their corners off
    line = line.map((p, i) => {
      if (!i || i === line.length - 1 || deck(p, straight)) return p;
      const q = { x: (line[i - 1].x + 2 * p.x + line[i + 1].x) / 4, z: (line[i - 1].z + 2 * p.z + line[i + 1].z) / 4 };
      return F[cellOf(q)] < 14 ? p : q;
    });
  }
  return thin(line, 0.8);
}
function thin(pts: P[], tol: number): P[] {
  if (pts.length < 3) return pts;
  let far = 0;
  let k = 0;
  for (let i = 1; i < pts.length - 1; i++) {
    const { d } = toSeg(pts[i], pts[0], pts[pts.length - 1]);
    if (d > far) [far, k] = [d, i];
  }
  return far < tol ? [pts[0], pts[pts.length - 1]] : [...thin(pts.slice(0, k + 1), tol).slice(0, -1), ...thin(pts.slice(k), tol)];
}
const flat = (pts: P[]): number[] => pts.flatMap((p) => [Math.round(p.x * 10) / 10, Math.round(p.z * 10) / 10]);

// The highway goes past a town's open middle, on the side away from the water.
for (const t of towns) {
  if (!t.core) continue;
  let best = -Infinity;
  for (let k = 0; k < 24; k++) {
    const p = { x: t.x + Math.cos((k / 24) * 6.283) * (t.core + 22), z: t.z + Math.sin((k / 24) * 6.283) * (t.core + 22) };
    const f = F[cellOf(p)];
    if (f > best && cost[node(p)] < Infinity) [best, t.hub] = [f, p];
  }
}
const joined = new Set<string>();
const byId = (id: string): Town => towns.find((t) => t.id === id)!;
const connect = (a: Town, b: Town, name: string, paved: 0 | 1): boolean => {
  const key = [a.id, b.id].sort().join();
  if (joined.has(key)) return true;
  const path = route(a.hub, b.hub);
  if (!path) {
    console.log(`  no way from ${a.id} to ${b.id}`);
    return false;
  }
  joined.add(key);
  for (const piece of path) roads.push({ n: name, w: paved ? 3 : 2.6, p: paved, pts: flat(ease(piece)) });
  return true;
};
for (const h of REGION.highwayRoutes!) for (let i = 1; i < h.through.length; i++) connect(byId(h.through[i - 1]), byId(h.through[i]), h.name, 1);
const linked = new Set(REGION.highwayRoutes!.flatMap((h) => h.through));
const spare = [...REGION.names.highways];
for (const t of [...towns].sort((a, b) => latAt(b.z) - latAt(a.z)).reverse()) {
  if (linked.has(t.id)) continue;
  for (const o of towns.filter((k) => linked.has(k.id)).sort((a, b) => dist(a, t) - dist(b, t)).slice(0, 3)) {
    if (!connect(t, o, spare[0] ?? '', 0)) continue;
    spare.shift();
    linked.add(t.id);
    break;
  }
}
const bridges: RasterBridge[] = [];
const townGap = (b: Reach): number => Math.min(...towns.map((t) => dist(t, b)));
for (const b of [...used].sort((p, q) => townGap(p) - townGap(q))) {
  const river = rivers.find((r) => r.pts.some((p) => dist(p, b) < 1))!.name;
  const near = [...towns].sort((p, q) => dist(p, b) - dist(q, b))[0];
  const label = REGION.anchors!.find((a) => a.id === near.id)?.name ?? near.id;
  const name = river === 'Churchill River' ? 'Churchill Crossing' : bridges.some((o) => o.name === `${label} bridge`) ? `${river.replace(/^S /, 'South ').replace(/ river$/i, '')} bridge` : `${label} bridge`;
  bridges.push({ name, x: b.x, z: b.z, ax: b.ax, az: b.az, surfaceY: waters.find((w) => w.river)!.level });
}

// --- Streets and buildings ------------------------------------------------------------------------------------
const buildings: RasterBuilding[] = [];
const BUILT = new Float32Array(N * N);
const TAKEN = 2.5;
const taken = new Set<string>();
const key = (x: number, z: number): string => `${Math.round(x / TAKEN)},${Math.round(z / TAKEN)}`;
const claimRoad = (r: RasterRoad): void => {
  for (let i = 2; i < r.pts.length; i += 2) {
    const [a, b] = [{ x: r.pts[i - 2], z: r.pts[i - 1] }, { x: r.pts[i], z: r.pts[i + 1] }];
    const n = Math.ceil(dist(a, b) / 2) || 1;
    const wide = r.w + 1;
    for (let k = 0; k <= n; k++) for (let dx = -wide; dx <= wide; dx += 2) for (let dz = -wide; dz <= wide; dz += 2) taken.add(key(lerp(a.x, b.x, k / n) + dx, lerp(a.z, b.z, k / n) + dz));
  }
};
roads.forEach(claimRoad);
/** Put a building down if its whole footprint is free, dry and clear of the bridges. */
function build(c: P, len: number, wid: number, dir: number, h = 0): boolean {
  const cells: string[] = [];
  const [cs, sn] = [Math.cos(dir), Math.sin(dir)];
  for (let a = -len / 2 - 1; a <= len / 2 + 1; a += 2) {
    for (let b = -wid / 2 - 1; b <= wid / 2 + 1; b += 2) {
      const p = { x: c.x + a * cs + b * sn, z: c.z - a * sn + b * cs };
      const k = key(p.x, p.z);
      if (taken.has(k) || F[cellOf(p)] < 13) return false;
      cells.push(k);
    }
  }
  if (bridges.some((b) => dist(b, c) < 78)) return false;
  cells.forEach((k) => taken.add(k));
  const r1 = (v: number): number => Math.round(v * 10) / 10;
  buildings.push(h ? [r1(c.x), r1(c.z), r1(len), r1(wid), Math.round(dir * 1000) / 1000, r1(h)] : [r1(c.x), r1(c.z), r1(len), r1(wid), Math.round(dir * 1000) / 1000]);
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) BUILT[cellOf({ x: c.x + i * CELL, z: c.z + j * CELL })] = 1;
  return true;
}
for (const t of towns) {
  // Streets line up with the highway where it passes through.
  const main = roads.flatMap((r) => Array.from({ length: r.pts.length / 2 - 1 }, (_, i) => ({ a: { x: r.pts[i * 2], z: r.pts[i * 2 + 1] }, b: { x: r.pts[i * 2 + 2], z: r.pts[i * 2 + 3] } })))
    .filter((s) => dist(s.a, s.b) > 6).sort((p, q) => toSeg(t.hub, p.a, p.b).d - toSeg(t.hub, q.a, q.b).d)[0];
  const dir = main && t.size !== 'metro' ? Math.atan2(-(main.b.z - main.a.z), main.b.x - main.a.x) : 0.12;
  const [cs, sn] = [Math.cos(dir), Math.sin(dir)];
  const o = t.hub;
  const world = (a: number, b: number): P => ({ x: o.x + a * cs + b * sn, z: o.z - a * sn + b * cs });
  const edge = (p: P): number => dist(p, t) / t.r + 0.35 * fbm(p.x, p.z, 170);
  const open = (p: P): boolean => dist(p, t) > t.core + 6 && F[cellOf(p)] > 15 && edge(p) < 1 && !bridges.some((b) => dist(b, p) < 80);
  const deep = 46; // house, yard, lane, yard, house
  const long = t.size === 'metro' || t.size === 'city' ? 92 : 78;
  const span = Math.ceil((t.r * 1.6) / deep) + 1;
  const streets: { p: P; q: P; along: boolean }[] = [];
  const run = (from: P, to: P, along: boolean): void => {
    const n = Math.ceil(dist(from, to) / 6);
    let start: P | null = null;
    let last = from;
    for (let k = 0; k <= n + 1; k++) {
      const p = { x: lerp(from.x, to.x, k / n), z: lerp(from.z, to.z, k / n) };
      if (k <= n && open(p)) {
        start ??= p;
        last = p;
      } else if (start) {
        if (dist(start, last) > 40) streets.push({ p: start, q: last, along });
        start = null;
      }
    }
  };
  for (let k = -span; k <= span; k++) run(world(-t.r * 1.8, k * deep), world(t.r * 1.8, k * deep), true);
  for (let k = -span; k <= span; k++) run(world(k * long, -t.r * 1.8), world(k * long, t.r * 1.8), false);
  const paved: 0 | 1 = t.size === 'hamlet' ? 0 : 1;
  for (const s of streets) {
    const r: RasterRoad = { n: '', w: paved ? 2.5 : 2.1, p: paved, pts: flat([s.p, s.q]) };
    roads.push(r);
    claimRoad(r);
  }
  const big = t.size === 'metro' ? 135 : t.size === 'city' ? 85 : t.size === 'town' ? 60 : 0; // downtown
  for (const s of streets.filter((k) => k.along)) {
    const len = dist(s.p, s.q);
    for (const side of [1, -1]) {
      for (let a = 8; a < len - 6; ) {
        const mid = { x: lerp(s.p.x, s.q.x, a / len), z: lerp(s.p.z, s.q.z, a / len) };
        const from = dist(mid, t.core ? t.hub : t);
        const shop = from < big && rnd() < 0.86;
        const l = shop ? 13 + rnd() * 9 : 8 + rnd() * 4;
        const w = shop ? 11 + rnd() * 5 : 6 + rnd() * 2;
        const back = side * (2.5 + (shop ? 4 : 4.5) + w / 2);
        const c = { x: mid.x + (l / 2) * cs + back * sn, z: mid.z - (l / 2) * sn + back * cs };
        const tall = t.size === 'metro' ? 26 * Math.max(0, 1 - from / big) ** 0.8 * (0.35 + rnd()) : t.size === 'city' ? 8 * Math.max(0, 1 - from / big) * rnd() : 0;
        if (shop) build(c, l, w, dir, 4 + rnd() * 2 + tall);
        else if (rnd() < 0.9) build(c, l, w, dir);
        a += l + (shop ? 2.5 : 4.5) + rnd() * 3;
      }
    }
  }
  t.core && build({ x: o.x + 26 * cs, z: o.z - 26 * sn }, 15, 10, dir, 4);
}
// Farmyards along the prairie highways: a house and a couple of barns.
for (const r of [...roads]) {
  if (!r.n) continue;
  for (let i = 2; i < r.pts.length; i += 2) {
    const [a, b] = [{ x: r.pts[i - 2], z: r.pts[i - 1] }, { x: r.pts[i], z: r.pts[i + 1] }];
    if (latAt(a.z) > 53.3 || dist(a, b) < 20 || rnd() > dist(a, b) / 420) continue;
    const dir = Math.atan2(-(b.z - a.z), b.x - a.x);
    const side = rnd() < 0.5 ? 1 : -1;
    const spot = (u: number, v: number): P => ({ x: (a.x + b.x) / 2 + u * Math.cos(dir) + side * v * Math.sin(dir), z: (a.z + b.z) / 2 - u * Math.sin(dir) + side * v * Math.cos(dir) });
    if (inProvince(spot(0, 40)) < 60 || towns.some((t) => dist(t, a) < t.r + 90)) continue;
    build(spot(0, 24), 10, 7, dir);
    build(spot(20, 38), 19, 11, dir + 1.571);
    build(spot(-18, 40), 14, 8, dir);
  }
}
for (const t of towns) {
  const clear = t.core ? t.core + 8 : 0;
  for (let dz = -clear; dz <= clear; dz += CELL) for (let dx = -clear; dx <= clear; dx += CELL) if (Math.hypot(dx, dz) < clear) BUILT[cellOf({ x: t.x + dx, z: t.z + dz })] = 1;
}

// --- Cover ---------------------------------------------------------------------------------------------------
const TREES = new Uint8Array(N * N);
const WET = new Uint8Array(N * N);
const BARE = new Uint8Array(N * N);
for (let i = 0; i < T.length; i++) {
  const p = at(i);
  const lat = latAt(p.z);
  const stand = smooth(-0.55, 0.12, fbm(p.x, p.z + 2500, 420, 4)); // meadows, old burns and thin spots
  const muskeg = smooth(0.3, 0.55, fbm(p.x + 5000, p.z, 520, 3)) * (1 - smooth(9, 20, T[i])) * smooth(53.4, 54, lat);
  TREES[i] = Math.round(255 * lerp(0.42, 0.97, stand) * (1 - 0.6 * muskeg));
  WET[i] = Math.round(255 * muskeg);
  // Blur the built cells a little, so yards fade into the bush.
  let b = 0;
  for (const [o, w] of [[0, 0.4], [1, 0.15], [-1, 0.15], [N, 0.15], [-N, 0.15]]) b += (BUILT[i + o] ?? 0) * w;
  // The whole town is lawns and yards, not forest or crops.
  const home = Math.max(...towns.map((t) => (Math.abs(p.x - t.x) < t.r * 1.5 && Math.abs(p.z - t.z) < t.r * 1.5 ? 0.86 * (1 - smooth(0.9, 1.15, dist(p, t) / t.r + 0.35 * fbm(p.x, p.z, 170))) : 0)));
  BARE[i] = Math.round(255 * Math.min(1, Math.max(home, b * 1.3)));
}

// --- Lakes, as the file lists them: where each is deepest --------------------------------------------------------
const lakes: RasterLake[] = waters.map((w) => ({ level: w.level, x: 0, z: 0, r: -Infinity, name: w.river ? '' : w.name }));
for (let i = 0; i < T.length; i++) {
  const l = ID[i] && lakes[ID[i] - 1];
  if (l && -F[i] > l.r) Object.assign(l, { ...at(i), r: -F[i] });
}
for (const l of lakes) l.r = Math.max(6, Math.round(l.r));

// --- Write ---------------------------------------------------------------------------------------------------
const head = JSON.stringify({ n: N, cell: CELL, step: STEP, sd: SD, lakes, roads, buildings, bridges });
const json = Buffer.from(head + ' '.repeat((4 - (Buffer.byteLength(head) % 4)) % 4));
const len = Buffer.alloc(4);
len.writeUInt32LE(json.length);
const q = (i: number): number => Math.round(H[i] / STEP);
const delta = new Int16Array(N * N);
for (let i = 0; i < delta.length; i++) delta[i] = q(i) - (i % N ? q(i - 1) : i ? q(i - N) : 0);
const shore = Uint8Array.from(F, (f) => clamp(Math.round(128 + f / SD), 0, 255));
const raw = Buffer.concat([len, json, Buffer.from(delta.buffer), ID, shore, TREES, WET, BARE]);
mkdirSync(OUT.replace(/[^/]*$/, '') || '.', { recursive: true });
writeFileSync(OUT, gzipSync(raw, { level: 9 }));
console.log(`${lakes.length} waters, ${roads.filter((r) => r.n).length} highways, ${roads.length} roads, ${bridges.length} of ${reaches.length} bridge sites, ${buildings.length} buildings`);
for (const t of towns) console.log(`  ${t.id}: ${t.x.toFixed(0)}, ${t.z.toFixed(0)}  water ${F[cellOf(t)].toFixed(0)}  ground ${H[cellOf(t)].toFixed(1)}`);
for (const b of bridges) console.log(`  ${b.name} at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`);
console.log(`${OUT}: ${(gzipSync(raw, { level: 9 }).length / 1024).toFixed(0)} KB`);
