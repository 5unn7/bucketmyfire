import * as THREE from 'three';
import { bankLines } from '../water/banks';
import type { World } from '../World';
import { MOUNTAIN, STREAMED } from '../config';
import { TileStream } from '../render/TileStream';
import { createRoadLayer } from './streamedRoads';
import { groundColour, reliefShadeGrid } from './terrain';

/**
 * Ground, water and roads for maps too big for one mesh, loaded around the player in tiles. Every vertex reads
 * `World.groundHeightAt`, so what you see is what the bucket and skids touch; tiles of different detail meet
 * behind a short downward skirt. The ground material and its shader are the same ones the one-piece terrain uses.
 */
export interface GroundTile {
  meshes: THREE.Mesh[];
}

/** How a layer of tiles is cut: by default the near ground; `farShape` is the ring of mountains beyond it. */
export interface GroundShape {
  tile: number;
  lods: readonly { within: number; segments: number }[];
  skirt: number;
  waterSegments: number;
  far?: boolean; // coarse, slightly sunk, and carried on past the edge of the data by mirroring it
}
export const nearShape = (mountains: boolean): GroundShape => ({ tile: STREAMED.groundTile, lods: STREAMED.groundLods, skirt: mountains ? MOUNTAIN.skirt : STREAMED.skirt, waterSegments: STREAMED.waterSegments });
export const farShape: GroundShape = { tile: MOUNTAIN.farTile, lods: MOUNTAIN.farLods, skirt: MOUNTAIN.farSkirt, waterSegments: 24, far: true };

export function createStreamedGround(world: World, scene: THREE.Scene, ground: THREE.Material, water: THREE.Material, shape = nearShape(false)): TileStream<GroundTile> {
  const raster = world.raster!;
  const cfg = shape;
  const bridges = shape.far ? [] : world.bridgeSites();
  const reach = raster.half + (shape.far ? shape.lods[0].within : 0);
  const half = Math.floor((reach * 2) / cfg.tile / 2) * cfg.tile;
  const edge = raster.half - raster.cell * 2;
  const fold = (v: number): number => (Math.abs(v) <= edge ? v : Math.sign(v) * (2 * edge - Math.abs(v)));
  const heightAt = shape.far ? (x: number, z: number): number => raster.height(fold(x), fold(z)) - MOUNTAIN.farSink : (x: number, z: number): number => world.groundHeightAt(x, z);
  const roads = shape.far ? null : createRoadLayer(world, cfg.tile, half);
  return new TileStream<GroundTile>({
    size: cfg.tile,
    half,
    lodAt: (d) => cfg.lods.findIndex((l) => d < l.within),
    *make(cx, cz, lod, size) {
      const bridged = bridges.some((b) => Math.abs(b.x - cx) < size / 2 + 60 && Math.abs(b.z - cz) < size / 2 + 60);
      const seg = cfg.lods[lod].segments * (bridged ? (lod ? 2 : 3) : 1); // the raised banks need finer ground
      const step = size / seg;
      const R = seg + 3; // one extra ring each side, so normals and shading agree with the neighbour's
      const x0 = cx - size / 2;
      const z0 = cz - size / 2;
      const h = new Float32Array(R * R);
      for (let j = 0, i = 0; j < R; j++) {
        for (let k = 0; k < R; k++, i++) h[i] = heightAt(x0 + (k - 1) * step, z0 + (j - 1) * step);
        if ((j & 3) === 3) yield;
      }
      const V = seg + 1;
      const rim = 4 * seg;
      const count = V * V + rim;
      const pos = new Float32Array(count * 3);
      const nrm = new Float32Array(count * 3);
      const col = new Float32Array(count * 3);
      const ridge = world.hasSnow ? new THREE.BufferAttribute(new Uint8Array(count), 1, true) : null; // mountains between here and the sun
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
          const [r, g, b] = groundColour(world, fold(x), fold(z), world.biomes.classify(fold(x), fold(z), h[i], Math.hypot(gx, gz)), v, cover);
          ridge?.setX(v, Math.min(1, world.ridgeToSun(fold(x), fold(z), h[i]) / MOUNTAIN.shadeTop));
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
        ridge?.setX(s, ridge.getX(a));
        for (let c = 0; c < 4; c++) cover.array[s * 4 + c] = cover.array[a * 4 + c];
        const next = (q + 1) % ring.length;
        index.push(a, ring[next], s, ring[next], V * V + next, s);
      });
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      geo.setAttribute('cover', cover);
      if (ridge) geo.setAttribute('ridge', ridge);
      geo.setIndex(index);
      geo.computeBoundingSphere();
      const land = new THREE.Mesh(geo, ground);
      land.name = 'terrain';
      land.renderOrder = 2; // after trees and houses, so its costly pixels are skipped wherever they stand in front
      land.position.set(cx, 0, cz);
      land.receiveShadow = !shape.far;
      yield;
      const lake = yield* waterTile(world, cx, cz, size, shape.far ? 0 : 1, fold, lod === 0 && !shape.far ? cfg.waterSegments * 2 : cfg.waterSegments, water);
      /** The height of the triangle drawn at a point. */
      const drawn = (x: number, z: number): number => {
        const fx = (x - x0) / step + 1;
        const fz = (z - z0) / step + 1;
        const k = Math.max(0, Math.min(R - 2, Math.floor(fx)));
        const j = Math.max(0, Math.min(R - 2, Math.floor(fz)));
        const [u, v, i] = [fx - k, fz - j, j * R + k];
        return u + v <= 1 ? h[i] + (h[i + 1] - h[i]) * u + (h[i + R] - h[i]) * v : h[i + R + 1] + (h[i + R] - h[i + R + 1]) * (1 - u) + (h[i + 1] - h[i + R + 1]) * (1 - v);
      };
      const road = roads ? yield* roads.make(cx, cz, step, drawn) : null;
      return { meshes: [land, lake, road].filter((m) => m !== null) };
    },
    show: (t) => t.meshes.forEach((m) => scene.add(m)),
    drop: (t) => t.meshes.forEach((m) => {
      scene.remove(m);
      m.geometry.dispose();
    }),
  });
}

/** The lake surface inside one tile: flat at each lake's own level, kept a little past the shore so land cuts the waterline. */
function* waterTile(world: World, cx: number, cz: number, size: number, detail: 0 | 1, fold: (v: number) => number, seg: number, material: THREE.Material): Generator<void, THREE.Mesh | null, void> {
  const raster = world.raster!;
  const step = size / seg;
  const pos: number[] = [];
  const depth: number[] = [];
  const banks: number[] = [];
  const bankAt = bankLines(world, cx, cz, size);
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
      pos.push(x, detail ? level : level - MOUNTAIN.farSink, z);
      bankAt(k / seg, j / seg, level, banks);
      const [wx, wz] = [fold(cx + x), fold(cz + z)];
      // Past the shore the ground may fall away below the lake: that is a dry hillside, and the sheet over it must not show.
      const deep = level - raster.height(wx, wz);
      const shore = raster.shore(wx, wz);
      depth.push(deep > 0.5 && (shore > 10 || deep > 12 + Math.max(0, -shore) * 0.6) ? -1 : Math.max(0, deep));
    }
    return v;
  };
  for (let j = 0; j < seg; j++) {
    for (let k = 0; k < seg; k++) {
      const x = fold(cx + (k + 0.5) * step - size / 2);
      const z = fold(cz + (j + 0.5) * step - size / 2);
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
  const around = new THREE.InterleavedBuffer(new Float32Array(banks), 8);
  geo.setAttribute('aBankA', new THREE.InterleavedBufferAttribute(around, 4, 0));
  geo.setAttribute('aBankB', new THREE.InterleavedBufferAttribute(around, 4, 4));
  geo.setIndex(index);
  geo.computeBoundingSphere();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'lake';
  mesh.position.set(cx, 0, cz);
  mesh.receiveShadow = true;
  return mesh;
}

/** A material for the far tiles: the same look, but open in the middle where the near ground already stands. */
export function beyond(material: THREE.MeshStandardMaterial, radius: THREE.IUniform<number>): THREE.MeshStandardMaterial {
  const inner = material.onBeforeCompile;
  material.onBeforeCompile = (shader, renderer) => {
    inner.call(material, shader, renderer);
    shader.uniforms.uNearRadius = radius;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vFarXZ;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFarXZ = (modelMatrix * vec4(position, 1.0)).xz;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uNearRadius;\nvarying vec2 vFarXZ;')
      .replace('#include <clipping_planes_fragment>', '#include <clipping_planes_fragment>\nif (distance(vFarXZ, cameraPosition.xz) < uNearRadius) discard;');
  };
  const key = material.customProgramCacheKey();
  material.customProgramCacheKey = () => `far ${material.transparent} ${key}`;
  return material;
}
