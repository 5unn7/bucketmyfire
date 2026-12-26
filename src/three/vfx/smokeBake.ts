import * as THREE from 'three';
import { mkRng } from '../meshes/buildingKit';

/**
 * Smoke puffs baked for SIX-WAY LIGHTING: a few small volumes of billowing density are built once at load, and for
 * each one we store how much light reaches the visible smoke from the right, left, top, bottom, front and back.
 * The particle shader then blends those six by where the sun, the sky and the fire really are, so flat cards shade
 * like solid billows from any side. (The technique game engines use for explosion and smoke sheets.)
 *
 * Two atlases of 2x2 puffs. `a`: right, top, back light + coverage. `b`: left, bottom, front light.
 */
export interface SmokeSheets {
  a: THREE.DataTexture;
  b: THREE.DataTexture;
  wisp: THREE.DataTexture; // tiling noise that frays the puff edges
}

const cache = new Map<number, SmokeSheets>();

/** `n` = pixels per puff (and voxels across its volume). */
export function smokeSheets(n: number): SmokeSheets {
  const hit = cache.get(n);
  if (hit) return hit;
  const size = n * 2;
  const a = new Uint8Array(size * size * 4);
  const b = new Uint8Array(size * size * 4);
  for (let k = 0; k < 4; k++) bakePuff(n, 40 + k * 17, a, b, size, (k % 2) * n, (k >> 1) * n);
  const sheets = { a: texture(a, size, false), b: texture(b, size, false), wisp: texture(wispNoise(128), 128, true) };
  cache.set(n, sheets);
  return sheets;
}

function texture(data: Uint8Array, size: number, tile: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  if (tile) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.userData.shared = true; // outlives a Game
  t.needsUpdate = true;
  return t;
}

/** Trilinear value noise on a wrapped 16³ lattice, -1..1. */
function lattice(seed: number): (x: number, y: number, z: number) => number {
  const rnd = mkRng(seed);
  const g = Float32Array.from({ length: 4096 }, () => rnd() * 2 - 1);
  return (x, y, z) => {
    const xi = Math.floor(x);
    const yi = Math.floor(y);
    const zi = Math.floor(z);
    let u = x - xi;
    let v = y - yi;
    let w = z - zi;
    u *= u * (3 - 2 * u);
    v *= v * (3 - 2 * v);
    w *= w * (3 - 2 * w);
    const x0 = xi & 15;
    const x1 = (xi + 1) & 15;
    const y0 = (yi & 15) << 4;
    const y1 = ((yi + 1) & 15) << 4;
    const z0 = (zi & 15) << 8;
    const z1 = ((zi + 1) & 15) << 8;
    const l = (p: number, q: number, t: number): number => p + (q - p) * t;
    return l(
      l(l(g[z0 | y0 | x0], g[z0 | y0 | x1], u), l(g[z0 | y1 | x0], g[z0 | y1 | x1], u), v),
      l(l(g[z1 | y0 | x0], g[z1 | y0 | x1], u), l(g[z1 | y1 | x0], g[z1 | y1 | x1], u), v),
      w,
    );
  };
}

function bakePuff(n: number, seed: number, a: Uint8Array, b: Uint8Array, stride: number, ox: number, oy: number): void {
  const noise = lattice(seed);
  const nz = n >> 1; // half the depth resolution is plenty: only sums along it are ever seen
  const dens = new Float32Array(n * n * nz);
  const at = (x: number, y: number, z: number): number => (z * n + y) * n + x;
  for (let z = 0; z < nz; z++) {
    const pz = ((z + 0.5) / nz) * 2 - 1;
    for (let y = 0; y < n; y++) {
      const py = ((y + 0.5) / n) * 2 - 1;
      for (let x = 0; x < n; x++) {
        const px = ((x + 0.5) / n) * 2 - 1;
        const r = Math.sqrt(px * px + py * py + pz * pz);
        if (r > 0.98) continue;
        // |noise| gives round lobes meeting in sharp creases: the cauliflower look of a convecting plume.
        const lobes = Math.abs(noise(px * 2.3 + 3, py * 2.3, pz * 2.3)) * 0.62 + Math.abs(noise(px * 4.9, py * 4.9 + 7, pz * 4.9)) * 0.3 + Math.abs(noise(px * 10, py * 10, pz * 10 + 5)) * 0.15;
        dens[at(x, y, z)] = Math.min(1, Math.max(0, (0.5 + lobes * 0.75 - r) * 5));
      }
    }
  }
  // Light reaching each voxel from the six sides: Beer's law over the smoke it has to cross.
  const lit = [0, 1, 2, 3, 4, 5].map(() => new Float32Array(dens.length));
  const K = 11 / n;
  const sweep = (len: number, first: number, step: number, out: Float32Array, k: number): void => {
    let depth = 0;
    for (let i = 0, p = first; i < len; i++, p += step) {
      out[p] = Math.exp(-depth * k);
      depth += dens[p];
    }
  };
  for (let z = 0; z < nz; z++) {
    for (let i = 0; i < n; i++) {
      sweep(n, at(n - 1, i, z), -1, lit[0], K); // from the right
      sweep(n, at(0, i, z), 1, lit[1], K); // left
      sweep(n, at(i, n - 1, z), -n, lit[2], K); // top
      sweep(n, at(i, 0, z), n, lit[3], K); // bottom
    }
  }
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      sweep(nz, at(x, y, nz - 1), -n * n, lit[4], K * 2); // front (the viewer's side, +Z)
      sweep(nz, at(x, y, 0), n * n, lit[5], K * 2); // back
      // Look through the puff front to back, averaging the light on what is seen.
      let clear = 1;
      const sum = [0, 0, 0, 0, 0, 0];
      for (let z = nz - 1; z >= 0; z--) {
        const p = at(x, y, z);
        const seen = clear * (1 - Math.exp((-dens[p] * 22) / n));
        if (seen <= 0) continue;
        for (let d = 0; d < 6; d++) sum[d] += seen * lit[d][p];
        clear -= seen;
      }
      const cover = 1 - clear;
      const o = ((oy + y) * stride + ox + x) * 4;
      const v = (d: number): number => (cover > 0.002 ? (sum[d] / cover) * 255 : 128);
      a.set([v(0), v(2), v(5), cover * 255], o);
      b.set([v(1), v(3), v(4), 255], o);
    }
  }
}

/** Tiling fbm in all four channels at different seeds; flames and smoke both fray their edges with it. */
function wispNoise(n: number): Uint8Array {
  const out = new Uint8Array(n * n * 4);
  for (let ch = 0; ch < 4; ch++) {
    const noise = lattice(900 + ch);
    for (let y = 0; y < n; y++) {
      for (let x = 0; x < n; x++) {
        let v = 0;
        // The lattice repeats every 16, so only multiples of 16 cells across the tile wrap cleanly.
        for (const [f, w] of [[16, 0.6], [32, 0.3], [64, 0.15]]) v += noise((x / n) * f, (y / n) * f, f / 16 + 0.5) * w;
        out[(y * n + x) * 4 + ch] = Math.min(255, Math.max(0, (v * 0.75 + 0.5) * 255));
      }
    }
  }
  return out;
}
