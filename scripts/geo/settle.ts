/* Highways, streets and buildings for a baked map: laid over finished ground, the same way for every province. */
import type { RasterBridge, RasterBuilding, RasterRoad } from '../../src/three/maps/groundRaster';
import type { Region } from '../../src/three/maps/types';
import { clamp, dist, lerp, toSeg, type Fbm, type P } from './tools';

export type Size = 'hamlet' | 'town' | 'city' | 'metro';
export const RADIUS: Record<Size, number> = { hamlet: 125, town: 175, city: 270, metro: 390 };
export interface Town extends P {
  id: string;
  size: Size;
  r: number;
  core: number; // left open at the centre
  hub: P; // where the highways meet
}
/** A straight, narrow piece of river a bridge fits over. */
export interface Reach extends RasterBridge {
  ends: [P, P]; // where the road meets the ground on either side
}

/** Find the reaches a bridge fits on, and pull the river straight there. Points are 10 units apart, downstream order. */
export function straightReaches(rivers: readonly { pts: P[]; level: number[] }[], ok: (p: P) => boolean): Reach[] {
  const reaches: Reach[] = [];
  for (const r of rivers) {
    const K = 10;
    for (let from = K + 4; from < r.pts.length - K - 4; ) {
      let best = -1;
      let bestCost = 26;
      for (let i = from; i < Math.min(from + 32, r.pts.length - K - 4); i++) {
        const p = r.pts[i];
        if (r.level[i - K - 4] !== r.level[i + K + 4]) continue;
        const [a, b] = [r.pts[i - K], r.pts[i + K]];
        const cost = Math.max(...r.pts.slice(i - K, i + K).map((q) => toSeg(q, a, b).d));
        if (cost >= bestCost || !ok(p)) continue;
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
  return reaches;
}

export interface Site {
  region: Region;
  sizeX: number;
  sizeZ: number;
  N: number;
  cell: number;
  F: Float32Array;
  H: Float32Array;
  at(i: number): P;
  cellOf(p: P): number;
  latAt(z: number): number;
  inProvince(p: P): number; // distance inside the border
  towns: Town[];
  reaches: Reach[];
  rivers: { name: string; pts: P[] }[];
  fbm: Fbm;
  rnd(): number;
  grid: number; // cell size of the route search
  hill: number; // what a unit of slope costs a highway
  farmland(p: P): boolean; // farmyards along the highways here?
}

export function settle(ctx: Site): { roads: RasterRoad[]; buildings: RasterBuilding[]; bridges: RasterBridge[]; BUILT: Float32Array } {
  const { region: REGION, N, cell: CELL, F, H, at, cellOf, latAt, inProvince, towns, reaches, rivers, fbm, rnd, farmland } = ctx;
  const frame = { sizeX: ctx.sizeX, sizeZ: ctx.sizeZ };
  // --- Highways: cheapest path over dry ground, crossing rivers only where a bridge fits ---------------------------
  const G = ctx.grid;
  const gx = Math.ceil(frame.sizeX / G);
  const gz = Math.ceil(frame.sizeZ / G);
  const node = (p: P): number => clamp(Math.floor((p.z + frame.sizeZ / 2) / G), 0, gz - 1) * gx + clamp(Math.floor((p.x + frame.sizeX / 2) / G), 0, gx - 1);
  const nodeAt = (n: number): P => ({ x: ((n % gx) + 0.5) * G - frame.sizeX / 2, z: (Math.floor(n / gx) + 0.5) * G - frame.sizeZ / 2 });
  const cost = new Float32Array(gx * gz);
  for (let n = 0; n < cost.length; n++) {
    const p = nodeAt(n);
    const f = F[cellOf(p)];
    const slope = Math.hypot(H[cellOf({ x: p.x + G, z: p.z })] - H[cellOf({ x: p.x - G, z: p.z })], H[cellOf({ x: p.x, z: p.z + G })] - H[cellOf({ x: p.x, z: p.z - G })]) / (2 * G);
    cost[n] = f < 22 || inProvince(p) < 70 ? Infinity : 1 + slope * ctx.hill + (f < 45 ? 1.5 : 0) + 0.5 * fbm(p.x, p.z, 350);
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
    if (linked.has(t.id) || REGION.flyIn?.includes(t.id)) continue;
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
    bridges.push({ name, x: b.x, z: b.z, ax: b.ax, az: b.az, surfaceY: b.surfaceY });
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
      if (!farmland(a) || dist(a, b) < 20 || rnd() > dist(a, b) / 420) continue;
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
  return { roads, buildings, bridges, BUILT };
}
