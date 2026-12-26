import * as THREE from 'three';
import type { World } from '../World';
import { STREAMED } from '../config';
import { TileStream } from '../render/TileStream';
import { groundColour, reliefShadeGrid } from './terrain';

/**
 * Ground and water for maps too big for one mesh, loaded around the player in tiles. Every vertex reads
 * `World.groundHeightAt`, so what you see is what the bucket and skids touch; tiles of different detail meet
 * behind a short downward skirt. The ground material and its shader are the same ones the one-piece terrain uses.
 */
export interface GroundTile {
  meshes: THREE.Mesh[];
}

export function createStreamedGround(world: World, scene: THREE.Scene, ground: THREE.Material, water: THREE.Material): TileStream<GroundTile> {
  const raster = world.raster!;
  const cfg = STREAMED;
  const bridges = world.bridgeSites();
  const half = Math.floor((raster.half * 2) / cfg.groundTile / 2) * cfg.groundTile;
  return new TileStream<GroundTile>({
    size: cfg.groundTile,
    half,
    lodAt: (d) => cfg.groundLods.findIndex((l) => d < l.within),
    *make(cx, cz, lod, size) {
      const bridged = bridges.some((b) => Math.abs(b.x - cx) < size / 2 + 60 && Math.abs(b.z - cz) < size / 2 + 60);
      const seg = cfg.groundLods[lod].segments * (bridged ? (lod ? 2 : 3) : 1); // the raised banks need finer ground
      const step = size / seg;
      const R = seg + 3; // one extra ring each side, so normals and shading agree with the neighbour's
      const x0 = cx - size / 2;
      const z0 = cz - size / 2;
      const h = new Float32Array(R * R);
      for (let j = 0, i = 0; j < R; j++) {
        for (let k = 0; k < R; k++, i++) h[i] = world.groundHeightAt(x0 + (k - 1) * step, z0 + (j - 1) * step);
        if ((j & 3) === 3) yield;
      }
      const V = seg + 1;
      const rim = 4 * seg;
      const count = V * V + rim;
      const pos = new Float32Array(count * 3);
      const nrm = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const cover = new THREE.BufferAttribute(new Uint8Array(count * 4), 4, true);
      for (let j = 0, v = 0; j < V; j++) {
        for (let k = 0; k < V; k++, v++) {
          const i = (j + 1) * R + k + 1;
          const x = x0 + k * step;
          const z = z0 + j * step;
          const gx = (h[i + 1] - h[i - 1]) / (2 * step);
          const gz = (h[i + R] - h[i - R]) / (2 * step);
          const inv = 1 / Math.hypot(gx, 1, gz);
          pos.set([x - cx, h[i], z - cz], v * 3);
          nrm.set([-gx * inv, inv, -gz * inv], v * 3);
          const [r, g, b] = groundColour(world, x, z, world.biomes.classify(x, z, h[i], Math.hypot(gx, gz)), v, cover);
          const shade = reliefShadeGrid(h, i, R, step, step);
          col.set([r * shade, g * shade, b * shade], v * 3);
        }
        if ((j & 3) === 3) yield;
      }
      // Skirt: the rim again, dropped, so a coarser neighbour's edge can't open a crack to the sky.
      const index: number[] = [];
      for (let j = 0; j < seg; j++) {
        for (let k = 0; k < seg; k++) {
          const a = j * V + k;
          index.push(a, a + V, a + 1, a + 1, a + V, a + V + 1);
        }
      }
      const ring: number[] = [];
      for (let k = 0; k < seg; k++) ring.push(k);
      for (let j = 0; j < seg; j++) ring.push(j * V + seg);
      for (let k = seg; k > 0; k--) ring.push(seg * V + k);
      for (let j = seg; j > 0; j--) ring.push(j * V);
      ring.forEach((a, q) => {
        const s = V * V + q;
        for (let c = 0; c < 3; c++) {
          pos[s * 3 + c] = pos[a * 3 + c] - (c === 1 ? cfg.skirt : 0);
          nrm[s * 3 + c] = nrm[a * 3 + c];
          col[s * 3 + c] = col[a * 3 + c];
        }
        for (let c = 0; c < 4; c++) cover.array[s * 4 + c] = cover.array[a * 4 + c];
        const next = (q + 1) % ring.length;
        index.push(a, ring[next], s, ring[next], V * V + next, s);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('cover', cover);
      geo.setIndex(index);
      geo.computeBoundingSphere();
      const land = new THREE.Mesh(geo, ground);
      land.name = 'terrain';
      land.position.set(cx, 0, cz);
      land.receiveShadow = true;
      yield;
      const lake = yield* waterTile(world, cx, cz, size, lod === 0 ? cfg.waterSegments * 2 : cfg.waterSegments, water);
      return { meshes: lake ? [land, lake] : [land] };
    },
    show: (t) => t.meshes.forEach((m) => scene.add(m)),
    drop: (t) => t.meshes.forEach((m) => {
      scene.remove(m);
      m.geometry.dispose();
    }),
  });
}

/** The lake surface inside one tile: flat at each lake's own level, kept a little past the shore so land cuts the waterline. */
function* waterTile(world: World, cx: number, cz: number, size: number, seg: number, material: THREE.Material): Generator<void, THREE.Mesh | null, void> {
  const raster = world.raster!;
  const step = size / seg;
  const pos: number[] = [];
  const depth: number[] = [];
  const index: number[] = [];
  const seen = new Map<number, number>();
  const vertex = (k: number, j: number, level: number, lake: number): number => {
    const key = (lake * (seg + 1) + j) * (seg + 1) + k;
    let v = seen.get(key);
    if (v === undefined) {
      v = pos.length / 3;
      seen.set(key, v);
      const x = k * step - size / 2;
      const z = j * step - size / 2;
      pos.push(x, level, z);
      depth.push(Math.max(0, level - raster.height(cx + x, cz + z)));
    }
    return v;
  };
  for (let j = 0; j < seg; j++) {
    for (let k = 0; k < seg; k++) {
      const x = cx + (k + 0.5) * step - size / 2;
      const z = cz + (j + 0.5) * step - size / 2;
      if (raster.shore(x, z) > step * 1.3) continue;
      const lake = raster.nearLake(x, z);
      if (!lake) continue;
      const id = raster.lakes.indexOf(lake);
      const a = vertex(k, j, lake.level, id);
      const b = vertex(k + 1, j, lake.level, id);
      const c = vertex(k, j + 1, lake.level, id);
      const d = vertex(k + 1, j + 1, lake.level, id);
      index.push(a, c, b, b, c, d);
    }
    if ((j & 3) === 3) yield;
  }
  if (!index.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(pos.length).map((_, i) => (i % 3 === 1 ? 1 : 0)), 3));
  geo.setAttribute('aDepth', new THREE.Float32BufferAttribute(depth, 1));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'lake';
  mesh.position.set(cx, 0, cz);
  mesh.receiveShadow = true;
  return mesh;
}
