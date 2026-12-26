/*
 * Lays out Saskatchewan as a 10 km map and writes public/maps/saskatchewan.bin (format: src/three/maps/groundRaster.ts).
 *
 * The outline, lakes, rivers, towns and highways come from maps/saskatchewan/region.ts at their real places; everything
 * between them (hills, ponds, tree cover, streets, houses) is made up here, once, from a fixed seed. Change the region
 * or this script, then run: npm run bake:saskatchewan && npm run verify:world -- --update
 */
import { computeWorldFrame } from '../../src/three/World';
import type { RasterLake } from '../../src/three/maps/groundRaster';
import { SASKATCHEWAN as REGION } from '../../src/three/maps/saskatchewan/region';
import { decodeHeightmap, HeightPatch } from '../../src/three/world/heightPatch';
import { Noise2D } from '../../src/three/world/noise';
import { RADIUS, settle, type Reach, type Size, type Town } from './settle';
import { clamp, dist, lerp, rolling, smooth, smoothLine, STEP, stream, toRing, toSeg, writeMap, type P } from './tools';

const OUT = process.argv[2] ?? 'public/maps/saskatchewan.bin';
const CELL = 12;
const MARGIN = 2300; // land past the outline, so the fog and not an edge ends the view
const BANK = 80; // shore to natural ground
const CORE = 46; // left open at a town's centre for its base, pads and the cabins a shift defends

const rnd = stream(0x5a5c);
const fbm = rolling(new Noise2D(9157));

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

// --- Highways, streets, buildings ------------------------------------------------------------------------------
for (const b of reaches) b.surfaceY = waters.find((w) => w.river)!.level;
const { roads, buildings, bridges, BUILT } = settle({
  region: REGION, sizeX: frame.sizeX, sizeZ: frame.sizeZ, N, cell: CELL, F, H, at, cellOf, latAt, inProvince, towns, reaches, rivers, fbm, rnd,
  grid: 24, hill: 14, farmland: (p) => latAt(p.z) <= 53.3,
});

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

const kb = writeMap(OUT, N, CELL, { lakes, roads, buildings, bridges }, { H, ID, F, TREES, WET, BARE });
console.log(`${lakes.length} waters, ${roads.filter((r) => r.n).length} highways, ${roads.length} roads, ${bridges.length} of ${reaches.length} bridge sites, ${buildings.length} buildings`);
for (const t of towns) console.log(`  ${t.id}: ${t.x.toFixed(0)}, ${t.z.toFixed(0)}  water ${F[cellOf(t)].toFixed(0)}  ground ${H[cellOf(t)].toFixed(1)}`);
for (const b of bridges) console.log(`  ${b.name} at ${b.x.toFixed(0)}, ${b.z.toFixed(0)}`);
console.log(`${OUT}: ${kb} KB`);
