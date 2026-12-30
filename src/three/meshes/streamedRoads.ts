import * as THREE from 'three';
import type { World } from '../World';
import { ROADS, STREAMED } from '../config';
import { deckTopAt } from './bridges';

/**
 * The roads of a baked map, cut to the ground tiles and built with them. A road lies on the ground as that tile
 * draws it, coarse triangles and all, so it never floats over a hollow the distant ground has smoothed away, and it
 * changes detail in the same frame. Across a slope it stays nearly level on an earth bank, as a real road does.
 */
export interface RoadLayer {
  readonly material: THREE.Material;
  /** The roads of the tile centred here, or null. `drawn` is the height of that tile's own surface, `step` its triangle size. */
  make(cx: number, cz: number, step: number, drawn: (x: number, z: number) => number): Generator<void, THREE.Mesh | null, void>;
}

interface P {
  x: number;
  z: number;
}
interface Strip {
  pts: P[];
  width: number;
  paved: boolean;
}

export function createRoadLayer(world: World, size: number, half: number): RoadLayer {
  const n = Math.round((half * 2) / size);
  const cellOf = (x: number, z: number): number => {
    const i = Math.floor((x + half) / size);
    const j = Math.floor((z + half) / size);
    return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i;
  };
  const strips = roadTiles(world, cellOf);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  if (world.city) paintLanes(material);
  return {
    material,
    *make(cx, cz, step, drawn) {
      const list = strips.get(cellOf(cx, cz));
      // Coarse ground bends less often, so its roads need fewer cross-sections.
      return list ? yield* roadMesh(world, cx, cz, step, drawn, list.map((s) => thin(s, Math.max(1, Math.floor(step / STREAMED.roadStep / 2)))), material) : null;
    },
  };
}

/** Roads cut into short pieces at tile borders (each piece keeps one point of the next, so ribbons join up). */
function roadTiles(world: World, cellOf: (x: number, z: number) => number): Map<number, Strip[]> {
  const out = new Map<number, Strip[]>();
  for (const road of world.roads) {
    let strip: Strip | null = null;
    let at = -2;
    const push = (p: P): void => {
      strip?.pts.push(p);
      const k = cellOf(p.x, p.z);
      if (k === at) return;
      at = k;
      strip = { pts: [p], width: road.width, paved: !!road.paved };
      if (k >= 0) out.set(k, [...(out.get(k) ?? []), strip]);
    };
    for (let i = 1; i < road.pts.length; i++) {
      const [a, b] = [road.pts[i - 1], road.pts[i]];
      const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STREAMED.roadStep));
      for (let s = i === 1 ? 0 : 1; s <= steps; s++) push({ x: a.x + ((b.x - a.x) * s) / steps, z: a.z + ((b.z - a.z) * s) / steps });
    }
  }
  return out;
}

/** Every nth point, both ends kept so ribbons still join. */
const thin = (s: Strip, every: number): Strip => (every < 2 ? s : { ...s, pts: s.pts.filter((_, i) => i % every === 0 || i === s.pts.length - 1) });

function* roadMesh(world: World, cx: number, cz: number, step: number, drawn: (x: number, z: number) => number, strips: readonly Strip[], material: THREE.Material): Generator<void, THREE.Mesh | null, void> {
  const pos: number[] = [];
  const col: number[] = [];
  const lane: number[] = []; // across (−1..1), along, half-width: for the painted lines of a city
  const index: number[] = [];
  const gravel = new THREE.Color(ROADS.gravelColor);
  const asphalt = new THREE.Color(STREAMED.asphalt);
  const earth = new THREE.Color(STREAMED.roadBank.earth);
  const rock = new THREE.Color(STREAMED.roadBank.rock);
  const bank = new THREE.Color();
  const concrete = new THREE.Color(STREAMED.roadBank.concrete);
  const bridges = world.bridgeSites();
  const raster = world.raster!;
  /** The surface you see here: the tile's ground, or the lake where its drawn edge laps over the shore. */
  const surface = (x: number, z: number): number => {
    const g = drawn(x, z);
    if (raster.shore(x, z) > step * 1.3) return g;
    const water = world.waterLevelAt(x, z);
    if (water !== null) return Math.max(g, water + ROADS.bridgeLift);
    return Math.max(g, Math.min(raster.nearLake(x, z)?.level ?? g, world.groundHeightAt(x, z)));
  };
  const vertex = (x: number, y: number, z: number, c: THREE.Color, v: number, e: number, along: number, width: number): number => {
    pos.push(x - cx, y, z - cz);
    col.push(c.r * v, c.g * v, c.b * v);
    if (world.city) lane.push(e, along, width);
    return pos.length / 3 - 1;
  };

  for (const s of strips) {
    const rows = s.pts.map((p, i) => {
      const a = s.pts[Math.max(0, i - 1)];
      const b = s.pts[Math.min(s.pts.length - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = (-(b.z - a.z) / len) * s.width;
      const nz = ((b.x - a.x) / len) * s.width;
      const over = deckTopAt(bridges, p.x, p.z);
      if (over !== null) return { ...p, nx, nz, mid: over + 0.04, tilt: 0, deck: true };
      const [left, mid, right] = [surface(p.x + nx, p.z + nz), surface(p.x, p.z), surface(p.x - nx, p.z - nz)];
      const most = s.width * STREAMED.roadBank.tilt;
      const tilt = Math.max(-most, Math.min(most, (left - right) / 2));
      return { ...p, nx, nz, mid: Math.max(mid, left - tilt, right + tilt) + STREAMED.roadLift, tilt, deck: false };
    });
    // A crease in the ground between two cross-sections would poke through: lift the road over it.
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = [rows[i - 1], rows[i]];
      if (a.deck || b.deck) continue;
      let under = 0;
      for (const e of [1, 0, -1]) {
        const y = (a.mid + e * a.tilt + b.mid + e * b.tilt) / 2;
        under = Math.max(under, surface((a.x + e * a.nx + b.x + e * b.nx) / 2, (a.z + e * a.nz + b.z + e * b.nz) / 2) + STREAMED.roadLift / 2 - y);
      }
      a.mid += under;
      b.mid += under;
    }
    yield;
    const paint = s.paved ? asphalt : gravel;
    const first = pos.length / 3;
    let along = 0;
    rows.forEach((r, i) => {
      if (i) along += Math.hypot(r.x - rows[i - 1].x, r.z - rows[i - 1].z);
      const wide = world.cityAt(r.x, r.z) ? s.width : 0; // no sidewalks out in the country
      for (const e of [1, 0, -1]) {
        const x = r.x + r.nx * e;
        const z = r.z + r.nz * e;
        vertex(x, r.mid + e * r.tilt - (r.deck && e ? 0.05 : 0), z, paint, 0.88 + 0.2 * Math.abs((Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1), e, along, wide);
      }
      if (!i) return;
      const q = first + i * 3;
      for (const o of [0, 1]) index.push(q - 3 + o, q + o, q - 2 + o, q - 2 + o, q + o, q + 1 + o);
    });
    // Banks: from each edge that stands clear of the ground, a slope of earth down into it.
    for (const e of [1, -1]) {
      let last: [number, number] | null = null;
      let lastGap = 0;
      for (const r of rows) {
        const x = r.x + r.nx * e;
        const z = r.z + r.nz * e;
        const y = r.mid + e * r.tilt;
        const gap = r.deck ? 0 : y - drawn(x, z);
        if (r.deck) {
          last = null;
          continue;
        }
        const out = 1 + (0.4 + gap * STREAMED.roadBank.spread) / s.width;
        const fx = r.x + r.nx * e * out;
        const fz = r.z + r.nz * e * out;
        const c = world.cityAt(r.x, r.z) > 0.5 ? concrete : bank.lerpColors(earth, rock, Math.min(1, gap / 4)); // a tall one is a wall of the hill's own rock
        const shade = 0.65 + 0.55 * Math.abs((Math.sin(x * 7.1 + z * 31.7) * 9371.3) % 1);
        const now: [number, number] = [vertex(x, y, z, c, shade, 0, 0, 0), vertex(fx, Math.min(y, drawn(fx, fz)) - 0.6, fz, c, shade * 0.8, 0, 0, 0)];
        if (last && Math.max(gap, lastGap) > STREAMED.roadLift + 0.1) {
          const [a, b] = last;
          const [d, f] = now;
          if (e > 0) index.push(a, b, d, d, b, f);
          else index.push(a, d, b, d, f, b);
        }
        last = now;
        lastGap = gap;
      }
    }
    yield;
  }
  if (!index.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  if (lane.length) geo.setAttribute('lane', new THREE.Float32BufferAttribute(lane, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'road';
  mesh.position.set(cx, 0, cz);
  mesh.receiveShadow = true;
  return mesh;
}

/** City streets: a concrete sidewalk each side, a yellow centre line, and dashed white lanes on the wide ones. */
function paintLanes(m: THREE.MeshStandardMaterial): void {
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 lane;\nvarying vec3 vLane;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane = lane;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vLane;').replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
float off = abs(vLane.x) * vLane.z; // units from the middle
float px = max(fwidth(off), 1e-3);
float walk = smoothstep(-px, px, off - (vLane.z - 1.25));
#define STRIPE(at, half) (clamp((half - abs(off - at)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half / px))
float dash = step(0.55, fract(vLane.y * 0.13));
float white = vLane.z > 4.6 ? STRIPE(vLane.z * 0.42, 0.09) * dash : 0.0;
float yellow = vLane.z > 3.9 ? STRIPE(0.16, 0.07) : 0.0;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.62, 0.6), white * 0.8);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.42, 0.06), yellow * 0.8);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.29, 0.275), walk * step(2.9, vLane.z));`);
  };
  m.customProgramCacheKey = () => 'city-street';
}
