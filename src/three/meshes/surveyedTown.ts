import * as THREE from 'three';
import type { World } from '../World';
import { BUILDINGS, ROADS, STREAMED } from '../config';
import type { FxLevel } from '../render/fxSettings';
import { sceneScale } from '../render/realScale';
import { TileStream } from '../render/TileStream';
import { deckTopAt } from './bridges';
import { BuildingKit, buildingMaterials, mkRng } from './buildingKit';
import { townBlock, townHouse } from './buildings';
import type { CitySolids } from '../sim/CitySolids';
import type { RasterBuilding } from '../maps/groundRaster';

/**
 * The real streets and buildings of a surveyed map: every footprint in its true place, size and direction. Near
 * the player they are full buildings; further out, plain boxes with roofs, so a town reads as a town from the air.
 * Scenery only: the structures a shift defends are separate and do burn.
 */
export interface SurveyedTown {
  update(x: number, z: number, budgetMs: number): boolean;
}

const BIG = 420; // footprint (square units) above which a building is a school, store or hangar, not a house

/** Each building's own dice, whether it is a big one, and how high its walls go. */
function plan(b: number, [, , len, wid, , tall]: RasterBuilding): { rnd: () => number; big: boolean; height: number } {
  const rnd = mkRng(b * 7919 + 17);
  const big = !!tall || len * wid > BIG;
  return { rnd, big, height: tall ? tall : big ? 3 + Math.min(3, (len * wid) / 1500) + rnd() : 2.3 + rnd() * 0.7 };
}

export function createSurveyedTown(world: World, scene: THREE.Scene, level: FxLevel, clear: readonly { x: number; z: number; r: number }[], solids: CitySolids): SurveyedTown {
  const raster = world.raster!;
  const size = STREAMED.groundTile;
  const half = Math.floor((raster.half * 2) / size / 2) * size;
  const n = Math.round((half * 2) / size);
  const cellOf = (x: number, z: number): number => {
    const i = Math.floor((x + half) / size);
    const j = Math.floor((z + half) / size);
    return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i;
  };
  const byTile = new Map<number, number[]>();
  raster.buildings.forEach((building, b) => {
    const [x, z, len, wid, dir] = building;
    if (clear.some((c) => Math.hypot(c.x - x, c.z - z) < c.r + len / 2) || world.isOverWater(x, z)) return;
    const k = cellOf(x, z);
    if (k < 0) return;
    byTile.set(k, [...(byTile.get(k) ?? []), b]);
    const { big, height } = plan(b, building);
    solids.house(x, z, len / 2, wid / 2, dir, big ? height : height + wid * 0.27); // nearly to the ridge
  });
  const roads = roadTiles(world, cellOf);
  const roadMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  if (world.city) paintLanes(roadMat);
  const mats = level === 'off' ? null : buildingMaterials();
  const plain = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9 });
  const scale = sceneScale();

  const stream = new TileStream<THREE.Object3D>({
    size,
    half,
    lodAt: (d) => (d < STREAMED.townDetail && mats ? 0 : d < STREAMED.townFar ? 1 : -1),
    *make(cx, cz, lod) {
      const k = cellOf(cx, cz);
      const group = new THREE.Group();
      group.name = 'town';
      const strips = roads.get(k);
      if (strips) {
        const mesh = yield* roadMesh(world, lod > 0 && world.cityAt(cx, cz) ? strips.map(thin) : strips, roadMat);
        if (mesh) group.add(mesh);
      }
      const list = byTile.get(k) ?? [];
      const kit = lod === 0 ? new BuildingKit() : null;
      const boxes = kit ? null : new PlainBoxes();
      for (const b of list) {
        const [x, z, len, wid, dir] = raster.buildings[b];
        const { rnd, big, height } = plan(b, raster.buildings[b]);
        const y = world.groundHeightAt(x, z);
        if (kit) {
          const s = big ? scale.block : scale.house;
          kit.at(x, y, z, dir, s);
          if (big) townBlock(kit, len / s, wid / s, height / s, rnd, level as 'low' | 'high');
          else townHouse(kit, Math.max(2.6, len / s), Math.max(2.1, wid / s), height / s, rnd, level as 'low' | 'high');
        } else boxes!.add(x, y, z, len, wid, height, dir, big, rnd);
        yield;
      }
      const made = kit ? (list.length ? kit.build(mats!) : null) : boxes!.build(plain);
      if (made) group.add(made);
      return group;
    },
    show: (g) => scene.add(g),
    drop: (g) => {
      scene.remove(g);
      g.traverse((m) => m instanceof THREE.Mesh && m.geometry.dispose());
    },
  });
  return { update: (x, z, ms) => stream.update(x, z, ms) };
}

interface Strip {
  pts: { x: number; z: number }[];
  width: number;
  paved: boolean;
}

/** Roads cut into short pieces at tile borders (each piece keeps one point of the next, so ribbons join up). */
function roadTiles(world: World, cellOf: (x: number, z: number) => number): Map<number, Strip[]> {
  const out = new Map<number, Strip[]>();
  for (const road of world.roads) {
    let strip: Strip | null = null;
    let at = -2;
    const push = (p: { x: number; z: number }): void => {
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

/** A distant city street follows the ground less closely: half the points, both ends kept so ribbons still join. */
const thin = (s: Strip): Strip => ({ ...s, pts: s.pts.filter((_, i) => i % 2 === 0 || i === s.pts.length - 1) });

function* roadMesh(world: World, strips: readonly Strip[], material: THREE.Material): Generator<void, THREE.Mesh | null, void> {
  const pos: number[] = [];
  const col: number[] = [];
  const lane: number[] = []; // across (−1..1), along, half-width: for the painted lines of a city
  const index: number[] = [];
  const gravel = new THREE.Color(ROADS.gravelColor);
  const asphalt = new THREE.Color(STREAMED.asphalt);
  const bridges = world.bridgeSites();
  const deck = (x: number, z: number): number => {
    const over = deckTopAt(bridges, x, z);
    if (over !== null) return over + 0.04;
    const water = world.waterLevelAt(x, z);
    return Math.max(world.groundHeightAt(x, z), water === null ? -Infinity : water + ROADS.bridgeLift) + STREAMED.roadLift;
  };
  for (const s of strips) {
    const base = s.paved ? asphalt : gravel;
    const first = pos.length / 3;
    let along = 0;
    s.pts.forEach((p, i) => {
      if (i) along += Math.hypot(p.x - s.pts[i - 1].x, p.z - s.pts[i - 1].z);
      const a = s.pts[Math.max(0, i - 1)];
      const b = s.pts[Math.min(s.pts.length - 1, i + 1)];
      const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
      const nx = (-(b.z - a.z) / len) * s.width;
      const nz = ((b.x - a.x) / len) * s.width;
      const mid = deck(p.x, p.z);
      for (const e of [1, 0, -1]) {
        const x = p.x + nx * e;
        const z = p.z + nz * e;
        pos.push(x, e ? Math.max(deck(x, z), mid - 0.25) : mid, z);
        const v = 0.88 + 0.2 * Math.abs((Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1);
        col.push(base.r * v, base.g * v, base.b * v);
        if (world.city) lane.push(e, along, world.cityAt(p.x, p.z) ? s.width : 0); // no sidewalks out in the country
      }
      if (i) {
        const q = first + i * 3;
        for (const o of [0, 1]) index.push(q - 3 + o, q + o, q - 2 + o, q - 2 + o, q + o, q + 1 + o);
      }
    });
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

/** Far buildings: walls and a gable (or flat) roof, eleven triangles or so each, merged per tile. */
class PlainBoxes {
  private readonly pos: number[] = [];
  private readonly col: number[] = [];

  add(x: number, y: number, z: number, len: number, wid: number, h: number, dir: number, flat: boolean, rnd: () => number): void {
    const wall = new THREE.Color(BUILDINGS.sidings[Math.floor(rnd() * BUILDINGS.sidings.length)]);
    const roof = new THREE.Color(flat ? 0x77777a : BUILDINGS.roofs[Math.floor(rnd() * BUILDINGS.roofs.length)]);
    const c = Math.cos(dir);
    const s = Math.sin(dir);
    const p = (a: number, b: number, e: number): [number, number, number] => [x + a * c + b * s, y + e, z - a * s + b * c];
    const L = len / 2;
    const W = wid / 2;
    const rise = flat ? 0 : wid * 0.3;
    const quad = (q: [number, number, number][], k: THREE.Color): void => {
      for (const i of [0, 1, 2, 0, 2, 3]) {
        this.pos.push(...q[i]);
        this.col.push(k.r, k.g, k.b);
      }
    };
    const side = [[-L, W], [L, W], [L, -W], [-L, -W]];
    side.forEach(([a, b], i) => {
      const [a2, b2] = side[(i + 1) % 4];
      quad([p(a, b, -1), p(a2, b2, -1), p(a2, b2, h), p(a, b, h)], wall);
    });
    if (rise) for (const e of [-1, 1]) quad([p(e * L, e * W, h), p(e * L, -e * W, h), p(e * L, 0, h + rise), p(e * L, 0, h + rise)], wall);
    quad([p(-L, W, h), p(L, W, h), p(L, 0, h + rise), p(-L, 0, h + rise)], roof);
    quad([p(L, -W, h), p(-L, -W, h), p(-L, 0, h + rise), p(L, 0, h + rise)], roof);
  }

  build(material: THREE.Material): THREE.Mesh | null {
    if (!this.pos.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, material);
  }
}
