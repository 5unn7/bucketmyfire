import * as THREE from 'three';
import type { World } from '../World';
import { CITY, ROADS, STREAMED } from '../config';
import type { CityData } from '../maps/cityData';
import type { FrameContext } from '../render/FrameContext';
import { deckTopAt } from './bridges';
import { drivenRoad } from './streamedRoads';
import { mkRng } from './buildingKit';

interface Lane {
  pts: number[]; // x, y, z…
  run: number[]; // distance along to each point
  w: number;
  open: ReturnType<typeof drivenRoad> | null; // a road out into the country: hilly, and quiet once out there; knows its own height at each point
  next: number[]; // lanes leaving from its end (negative = driven backwards, as ~index)
  prev: number[]; // and from its start
}
interface Car {
  y: number; // height now, the ground it is settling onto, and the lane that height belongs to
  ground: number;
  on: number;
  lane: number; // -1 = parked out of sight
  dir: 1 | -1;
  s: number;
  v: number;
}

/**
 * Cars on the real streets: a fixed number of them, always near the player, turning at random where streets meet.
 * One instanced mesh; a car left behind is simply put back on a street ahead of you.
 */
export function createCityTraffic(world: World, city: Pick<CityData, 'buildings' | 'decks'>, scene: THREE.Scene, frame: FrameContext, count: number): { update(dt: number, x: number, z: number): void } {
  const T = CITY.traffic;
  const narrowest = world.city ? T.minWidth : T.minTown;
  const lanes: Lane[] = [];
  const ends = new Map<string, number[]>();
  const add = (pts: number[], w: number, open: Lane['open'] = null): void => {
    const run = [0];
    for (let i = 3; i < pts.length; i += 3) run.push(run[run.length - 1] + Math.hypot(pts[i] - pts[i - 3], pts[i + 2] - pts[i - 1]));
    const k = lanes.push({ pts, run, w, open, next: [], prev: [] }) - 1;
    for (const [at, id] of [[0, k], [pts.length - 3, ~k]] as const) {
      const key = `${Math.round(pts[at] / 2)},${Math.round(pts[at + 2] / 2)}`;
      ends.set(key, [...(ends.get(key) ?? []), id]);
    }
  };
  const flat = (pts: readonly { x: number; z: number }[]): number[] => pts.flatMap((p) => [p.x, NaN, p.z]);
  for (const r of world.roads) {
    if (r.width < narrowest) continue;
    const road = r.pts.some((p) => !world.cityAt(p.x, p.z)) ? drivenRoad(world, r) : null;
    add(flat(road?.pts ?? r.pts), r.width, road);
  }
  for (const d of city.decks) if (d.w >= T.minWidth) add(d.pts, d.w);
  lanes.forEach((l, k) => {
    const key = (at: number): string => `${Math.round(l.pts[at] / 2)},${Math.round(l.pts[at + 2] / 2)}`;
    l.prev = (ends.get(key(0)) ?? []).filter((e) => e !== k);
    l.next = (ends.get(key(l.pts.length - 3)) ?? []).filter((e) => e !== ~k);
  });
  // The road as it is drawn: over a bridge it is the deck, over other water a causeway.
  const bridges = world.bridgeSites();
  const roadAt = (x: number, z: number): number => deckTopAt(bridges, x, z) ?? Math.max(world.groundHeightAt(x, z), (world.waterLevelAt(x, z) ?? -Infinity) + ROADS.bridgeLift) + STREAMED.roadLift;
  const near: { lane: number; i: number; upTo: number }[] = []; // stretches of road in reach; `upTo` adds up how busy they are
  let room = 0; // cars these roads can hold
  let nearAt = { x: Infinity, z: Infinity };

  const geo = carShape();
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.uSunDir = frame.uSunDir;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float lamp;\nvarying float vLamp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLamp = lamp;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uSunDir;\nvarying float vLamp;')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += (vLamp > 0.5 ? vec3(1.0, 0.9, 0.7) * 0.95 : vLamp < -0.5 ? vec3(0.9, 0.05, 0.03) : vec3(0.0)) * (0.03 + 0.97 * (1.0 - smoothstep(0.0, 0.3, uSunDir.y)));');
  };
  mat.customProgramCacheKey = () => 'city-car';
  const mesh = new THREE.InstancedMesh(geo, mat, count);
  mesh.name = 'city-traffic';
  mesh.frustumCulled = false;
  const rnd = mkRng(0x7ca2);
  const tint = new THREE.Color();
  const cars: Car[] = Array.from({ length: count }, (_, i) => {
    mesh.setColorAt(i, tint.set(T.paint[Math.floor(rnd() * T.paint.length)]));
    return { lane: -1, dir: 1, s: 0, v: 0, y: 0, ground: 0, on: -1 };
  });
  scene.add(mesh);

  let turn = 0;
  const hidden = new THREE.Matrix4().makeTranslation(0, -5000, 0); // not scale 0: that divides the normals by nothing
  const place = (c: Car, first: boolean, x: number, z: number): void => {
    if (!near.length) return;
    for (let tries = 0; tries < 6; tries++) {
      const at = rnd() * near[near.length - 1].upTo;
      let [lo, hi] = [0, near.length - 1];
      while (lo < hi) {
        const m = (lo + hi) >> 1;
        if (near[m].upTo < at) lo = m + 1;
        else hi = m;
      }
      const { lane: k, i } = near[lo];
      const l = lanes[k];
      const t = rnd();
      const s = l.run[i] + (l.run[i + 1] - l.run[i]) * t;
      const away = Math.hypot(l.pts[i * 3] + (l.pts[i * 3 + 3] - l.pts[i * 3]) * t - x, l.pts[i * 3 + 2] + (l.pts[i * 3 + 5] - l.pts[i * 3 + 2]) * t - z);
      if (away > T.reach || (!first && away < T.reach * 0.55)) continue;
      Object.assign(c, { lane: k, dir: rnd() < 0.5 ? 1 : -1, s, v: T.speed[0] + rnd() * (T.speed[1] - T.speed[0]) + (l.w > 5 ? 3 : 0) });
      return;
    }
  };
  return {
    update(dt, x, z) {
      turn++;
      const fresh = !(Math.hypot(x - nearAt.x, z - nearAt.z) < T.reach); // just arrived: fill the streets at once
      if (Math.hypot(x - nearAt.x, z - nearAt.z) > 120) {
        nearAt = { x, z };
        near.length = 0;
        let busy = 0;
        room = 0;
        lanes.forEach((l, k) => {
          for (let i = 0; i < l.run.length - 1; i++) {
            const len = l.run[i + 1] - l.run[i];
            const reach = T.reach + len / 2;
            const dx = (l.pts[i * 3] + l.pts[i * 3 + 3]) / 2 - x;
            const dz = (l.pts[i * 3 + 2] + l.pts[i * 3 + 5]) / 2 - z;
            if (dx * dx + dz * dz > reach * reach) continue;
            const quiet = l.open && !world.cityAt(x + dx, z + dz);
            room += Math.min(len, T.reach * 2) / T.gap[quiet ? 1 : 0];
            near.push({ lane: k, i, upTo: (busy += len * (quiet ? T.gap[0] / T.gap[1] : 1) * (l.w > 5 ? 3 : l.w > 4 ? 1.4 : 0.5)) }); // main streets are busier
          }
        });
      }
      if (fresh) for (const c of cars) c.lane = -1;
      cars.forEach((c, i) => {
        if (c.lane < 0 && i < room) place(c, fresh, x, z);
        if (c.lane < 0) {
          mesh.setMatrixAt(i, hidden);
          return;
        }
        let l = lanes[c.lane];
        c.s += c.v * dt * c.dir;
        const end = l.run[l.run.length - 1];
        if (c.s < 0 || c.s > end) {
          const ways = c.s < 0 ? l.prev : l.next;
          if (!ways.length) {
            c.lane = -1;
            mesh.setMatrixAt(i, hidden);
            return;
          }
          const w = ways[Math.floor(rnd() * ways.length)];
          c.lane = w < 0 ? ~w : w;
          l = lanes[c.lane];
          c.dir = w < 0 ? -1 : 1;
          c.s = w < 0 ? l.run[l.run.length - 1] : 0;
        }
        let k = 1;
        while (k < l.run.length - 1 && l.run[k] < c.s) k++;
        const t = (c.s - l.run[k - 1]) / (l.run[k] - l.run[k - 1] || 1);
        const [a, b] = [(k - 1) * 3, k * 3];
        const [dx, dz] = [l.pts[b] - l.pts[a], l.pts[b + 2] - l.pts[a + 2]];
        const len = Math.hypot(dx, dz) || 1;
        const keep = l.w * 0.42 * c.dir; // keep right
        const px = l.pts[a] + dx * t - (dz / len) * keep;
        const pz = l.pts[a + 2] + dz * t + (dx / len) * keep;
        if (Math.hypot(px - x, pz - z) > T.reach * 1.25) {
          c.lane = -1;
          mesh.setMatrixAt(i, hidden);
          return;
        }
        const [here, there] = l.open ? [l.open.at(k - 1), l.open.at(k)] : [null, null];
        if (here && there) [l.pts[a + 1], l.pts[b + 1]] = [here.y, there.y];
        const raised = l.pts[a + 1] === l.pts[a + 1];
        // City streets are close to flat, so a car looks up the ground under it one frame in eight and settles onto it.
        const newLane = c.on !== c.lane;
        if (!raised && (newLane || (i + turn) % 8 === 0)) c.ground = roadAt(px, pz);
        c.on = c.lane;
        c.y = raised ? l.pts[a + 1] + (l.pts[b + 1] - l.pts[a + 1]) * t : newLane && !(Math.abs(c.ground - c.y) < 2) ? c.ground : c.y + (c.ground - c.y) * 0.15;
        const y = c.y + (here && there ? (here.tilt + (there.tilt - here.tilt) * t) * 0.42 * c.dir : 0);
        const climb = raised ? (l.pts[b + 1] - l.pts[a + 1]) / len : 0;
        // Written out rather than composed from angles: this runs for hundreds of cars every frame.
        const [fx, fz] = [(dx / len) * c.dir, (dz / len) * c.dir];
        const up = climb * c.dir;
        const g = 1 / Math.sqrt(1 + up * up);
        const o = i * 16;
        const e = mesh.instanceMatrix.array;
        e[o] = fx * g; e[o + 1] = up * g; e[o + 2] = fz * g; e[o + 3] = 0;
        e[o + 4] = -fx * up * g; e[o + 5] = g; e[o + 6] = -fz * up * g; e[o + 7] = 0;
        e[o + 8] = -fz; e[o + 9] = 0; e[o + 10] = fx; e[o + 11] = 0;
        e[o + 12] = px; e[o + 13] = y; e[o + 14] = pz; e[o + 15] = 1;
      });
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** A small car, nose along +X, 4.5 m long. Lamps are marked +1 (front) and −1 (back). */
function carShape(): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const lamp: number[] = [];
  const box = (x0: number, x1: number, y0: number, y1: number, w: number, taper: number, k: number, lit = 0): void => {
    const c = (x: number, y: number, z: number): number[] => [x + (y === y1 ? (x === x0 ? taper : -taper) : 0), y, z * (y === y1 && taper ? 0.86 : 1)];
    const f = [
      [c(x0, y0, w), c(x1, y0, w), c(x1, y1, w), c(x0, y1, w)], [c(x1, y0, -w), c(x0, y0, -w), c(x0, y1, -w), c(x1, y1, -w)],
      [c(x1, y0, w), c(x1, y0, -w), c(x1, y1, -w), c(x1, y1, w)], [c(x0, y0, -w), c(x0, y0, w), c(x0, y1, w), c(x0, y1, -w)],
      [c(x0, y1, w), c(x1, y1, w), c(x1, y1, -w), c(x0, y1, -w)],
    ];
    for (const [A, B, C, D] of f) for (const p of [A, B, C, A, C, D]) {
      pos.push(...p);
      col.push(k, k, k);
      lamp.push(lit);
    }
  };
  box(-1.85, 1.85, 0.22, 0.72, 0.75, 0, 1);
  box(-1.45, 0.75, 0.72, 1.2, 0.68, 0.42, 0.12);
  for (const s of [-0.5, 0.5]) for (const [x0, x1, l] of [[1.84, 1.9, 1], [-1.9, -1.84, -1]]) {
    const n = pos.length;
    box(x0, x1, 0.45, 0.62, 0.17, 0, 0.8, l);
    for (let i = n + 2; i < pos.length; i += 3) pos[i] += s;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('lamp', new THREE.Float32BufferAttribute(lamp, 1));
  geo.computeVertexNormals();
  return geo;
}
