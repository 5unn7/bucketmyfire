import * as THREE from 'three';
import type { RiverRuntime } from '../World';
import { STREAM } from '../config';

/**
 * Procedural stream / mini-river surface (Track A4) — a thin water ribbon that follows
 * the river's meandering polyline, its surface descending along the run. Built in WORLD
 * coordinates (mesh sits at the origin) so it shares the one animated water material
 * with the lakes: each vertex carries the same `aDepth` (surface − ground) the shader
 * uses for depth-fade color + shoreline foam, so streams read as the same water.
 *
 * Each cross-section is five vertices, center out to a little past both shores. The outer pair
 * runs in UNDER the rising bank, so the land draws the shoreline instead of the ribbon's straight
 * edge; consecutive sections are stitched into a strip. Winding is corrected to face +Y after the fact.
 */
export function createRiverMesh(
  river: RiverRuntime,
  groundHeightAt: (x: number, z: number) => number,
  material: THREE.Material,
): THREE.Mesh {
  const n = river.pts.length;
  const positions = new Float32Array(n * 5 * 3);
  const depth = new Float32Array(n * 5);
  const offs = [river.width + STREAM.bankWidth * 0.85, river.width, 0, -river.width, -river.width - STREAM.bankWidth * 0.85];

  for (let i = 0; i < n; i++) {
    const p = river.pts[i];
    const prev = river.pts[Math.max(0, i - 1)];
    const next = river.pts[Math.min(n - 1, i + 1)];
    let tx = next.x - prev.x;
    let tz = next.z - prev.z;
    const tl = Math.hypot(tx, tz) || 1;
    tx /= tl;
    tz /= tl;
    const nx = -tz; // perpendicular to the tangent
    const nz = tx;
    // Per-vertex surface (authored rivers follow the terrain downhill) when present; else the linear model.
    const surf = river.surf ? river.surf[i] : river.surfStart + (river.surfEnd - river.surfStart) * (river.cum[i] / river.total);

    offs.forEach((o, k) => writeVert(positions, depth, i * 5 + k, p.x + nx * o, surf, p.z + nz * o, groundHeightAt));
  }

  const indices: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    for (let k = 0; k < 4; k++) {
      const a = i * 5 + k;
      const c = a + 5;
      indices.push(a, a + 1, c + 1, a, c + 1, c);
    }
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute('aDepth', new THREE.BufferAttribute(depth, 1));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // Ensure the ribbon faces up; reverse winding once if computeVertexNormals points it down.
  const nrm = geometry.attributes.normal as THREE.BufferAttribute;
  if (nrm.getY(2) < 0) {
    for (let i = 0; i < indices.length; i += 3) {
      const t = indices[i + 1];
      indices[i + 1] = indices[i + 2];
      indices[i + 2] = t;
    }
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
  }

  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = 'river';
  mesh.receiveShadow = true;
  return mesh;
}

function writeVert(
  pos: Float32Array,
  depth: Float32Array,
  i: number,
  x: number,
  y: number,
  z: number,
  groundHeightAt: (x: number, z: number) => number,
): void {
  pos[i * 3] = x;
  pos[i * 3 + 1] = y;
  pos[i * 3 + 2] = z;
  depth[i] = Math.max(0, y - groundHeightAt(x, z));
}
