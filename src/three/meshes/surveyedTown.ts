import * as THREE from 'three';
import type { World } from '../World';
import { BUILDINGS, STREAMED } from '../config';
import type { FxLevel } from '../render/fxSettings';
import { sceneScale } from '../render/realScale';
import { TileStream } from '../render/TileStream';
import { BuildingKit, buildingMaterials, mkRng } from './buildingKit';
import { townBlock, townHouse } from './buildings';
import type { CitySolids } from '../sim/CitySolids';
import type { RasterBuilding } from '../maps/groundRaster';

/**
 * The real buildings of a surveyed map: every footprint in its true place, size and direction. Near
 * the player they are full buildings; further out, plain boxes with roofs, so a town reads as a town from the air.
 * Scenery only: the structures a shift defends are separate and do burn.
 */
export interface SurveyedTown {
  update(x: number, z: number, budgetMs: number): boolean;
}

const FOOT = 5; // how far a distant building's walls go into the ground, which is drawn coarser out there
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
      quad([p(a, b, -FOOT), p(a2, b2, -FOOT), p(a2, b2, h), p(a, b, h)], wall);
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
