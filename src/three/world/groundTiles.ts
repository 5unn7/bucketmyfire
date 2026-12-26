/**
 * Seamless ground tiles, painted once at load: what a helicopter pilot sees looking down at the bush.
 * Close-up photo textures only carry pebbles and twigs, which blur to one flat colour from the air, so the
 * mid-scale structure (shrubs, moss hummocks, fractured bedrock) is synthesised here instead.
 *
 *  - `brush`: thousands of rounded shrubs max-composited over tussock grass.
 *  - `bedrock`: Worley (cellular) fracture blocks at three scales, each block a tilted flat face, over fbm.
 *
 * Both tile exactly (all noise is periodic) and pack a full surface into one RGBA8 texel:
 *   R,G = slope of the surface, B = height 0..1, A = a slow random 0..1 for colour variety.
 * One tap therefore gives normal, cavity shading, height-blend weight and tint. Pure + seeded.
 */

export interface GroundTile {
  readonly size: number;
  readonly data: Uint8Array;
}

/** World units one tile covers. */
export const TILE_SPAN = 40;
/** Slope stored in R,G is scaled so ±1 of the byte range means this gradient. */
export const TILE_SLOPE_RANGE = 2;

function hash2(x: number, y: number, s: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(s, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Value noise on a lattice that wraps every `period` cells. x, y in cells, already >= 0. */
function periodicNoise(x: number, y: number, period: number, s: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = x - ix;
  const fy = y - iy;
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  const x0 = ((ix % period) + period) % period;
  const y0 = ((iy % period) + period) % period;
  const x1 = (x0 + 1) % period;
  const y1 = (y0 + 1) % period;
  const top = hash2(x0, y0, s) * (1 - u) + hash2(x1, y0, s) * u;
  const bot = hash2(x0, y1, s) * (1 - u) + hash2(x1, y1, s) * u;
  return top * (1 - v) + bot * v;
}

function periodicFbm(u: number, v: number, period: number, octaves: number, s: number): number {
  let sum = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    const p = period << o;
    sum += periodicNoise(u * p, v * p, p, s + o * 17) * amp;
    norm += amp;
    amp *= 0.5;
  }
  return sum / norm;
}

/** Turn a height field (world units) + tint field into the packed texel layout. */
function pack(size: number, h: Float32Array, tint: Float32Array): GroundTile {
  let lo = Infinity;
  let hi = -Infinity;
  for (const v of h) {
    if (v < lo) lo = v;
    if (v > hi) hi = v;
  }
  const data = new Uint8Array(size * size * 4);
  const texel = TILE_SPAN / size;
  const slope = (d: number): number => Math.round(Math.min(1, Math.max(0, d / (2 * texel) / TILE_SLOPE_RANGE / 2 + 0.5)) * 255);
  const mask = size - 1;
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      data[i * 4] = slope(h[y * size + ((x + 1) & mask)] - h[y * size + ((x - 1) & mask)]);
      data[i * 4 + 1] = slope(h[((y + 1) & mask) * size + x] - h[((y - 1) & mask) * size + x]);
      data[i * 4 + 2] = Math.round(((h[i] - lo) / (hi - lo || 1)) * 255);
      data[i * 4 + 3] = Math.round(Math.min(1, Math.max(0, tint[i])) * 255);
    }
  }
  return { size, data };
}

/** Shrubs, moss and tussock grass. `size` must be a power of two. */
export function brushTile(size: number, seed: number): GroundTile {
  const h = new Float32Array(size * size);
  const tint = new Float32Array(size * size);
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      const u = x / size;
      const v = y / size;
      h[i] = (0.55 * periodicFbm(u, v, 20, 4, seed) + 0.45 * periodicFbm(u, v, 110, 2, seed + 2)) * 0.62;
      tint[i] = 0.25 + 0.5 * periodicFbm(u, v, 6, 3, seed + 5);
    }
  }
  const px = size / TILE_SPAN;
  const mask = size - 1;
  const tries = 9000;
  for (let n = 0; n < tries; n++) {
    const cu = hash2(n, 1, seed);
    const cv = hash2(n, 2, seed);
    // Shrubs come in drifts, with open grass between them.
    if (periodicFbm(cu, cv, 5, 2, seed + 9) < 0.3 + 0.42 * hash2(n, 3, seed)) continue;
    const r = 0.14 + 0.95 * Math.pow(hash2(n, 4, seed), 5); // many small, few large
    const id = hash2(n, 5, seed);
    const reach = Math.ceil(r * px * 1.2);
    const cx = Math.floor(cu * size);
    const cy = Math.floor(cv * size);
    for (let dy = -reach; dy <= reach; dy++) {
      for (let dx = -reach; dx <= reach; dx++) {
        const i = ((cy + dy) & mask) * size + ((cx + dx) & mask);
        const lobe = Math.sin(Math.atan2(dy, dx) * (3 + ((id * 5) | 0)) + id * 40) * 0.16; // no two outlines alike
        const lump = hash2(cx + dx, cy + dy, seed + 3) - 0.5; // leafy, uneven outline
        const d = Math.hypot(dx, dy) / (r * px) + lump * 0.4 + lobe;
        if (d >= 1) continue;
        const top = 0.24 + r * 0.7 * Math.sqrt(1 - d * d) + lump * 0.3 * r;
        if (top > h[i]) {
          h[i] = top;
          tint[i] = id;
        }
      }
    }
  }
  return pack(size, h, tint);
}

/** Fractured, weathered shield granite. `size` must be a power of two. */
export function bedrockTile(size: number, seed: number): GroundTile {
  const h = new Float32Array(size * size);
  const tint = new Float32Array(size * size);
  // [cells across the tile, step between blocks, tilt of each face, seam depth]: ledges, blocks, rubble.
  const scales = [
    [6, 1.0, 1.5, 0.3],
    [17, 0.34, 0.75, 0.1],
    [47, 0.1, 0.3, 0],
  ] as const;
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i++) {
      const u = x / size;
      const v = y / size;
      // Warp the lookup so joints wander instead of running as straight cell walls.
      const wu = u + (periodicFbm(u, v, 9, 3, seed + 21) - 0.5) * 0.05;
      const wv = v + (periodicFbm(u, v, 9, 3, seed + 22) - 0.5) * 0.05;
      let sum = periodicFbm(u, v, 5, 7, seed + 1) * 2.2;
      for (let s = 0; s < scales.length; s++) {
        const [cells, step, tilt, seam] = scales[s];
        const px = wu * cells;
        const py = wv * cells * 1.4; // joints run longer one way
        const ny = Math.round(cells * 1.4);
        const qy = (py / (cells * 1.4)) * ny;
        const ix = Math.floor(px);
        const iy = Math.floor(qy);
        let f1 = 9;
        let f2 = 9;
        let id = 0;
        let ox = 0;
        let oy = 0;
        for (let b = -1; b <= 1; b++) {
          for (let a = -1; a <= 1; a++) {
            const cx = (((ix + a) % cells) + cells) % cells;
            const cy = (((iy + b) % ny) + ny) % ny;
            const dx = ix + a + hash2(cx, cy, seed + s * 7 + 31) - px;
            const dy = iy + b + hash2(cx, cy, seed + s * 7 + 32) - qy;
            const d = dx * dx + dy * dy;
            if (d < f1) {
              f2 = f1;
              f1 = d;
              id = hash2(cx, cy, seed + s * 7 + 33);
              ox = dx;
              oy = dy;
            } else if (d < f2) f2 = d;
          }
        }
        // Every block is a flat face with its own level and lean, so edges are real angular steps. Only some
        // joints have opened into a seam; a full net of them reads as cracked mud.
        sum += step * (id - 0.5) + (tilt / cells) * 6 * (ox * (id - 0.5) + oy * (((id * 7.3) % 1) - 0.5));
        if (seam > 0) {
          const near = 1 - Math.min(1, (Math.sqrt(f2) - Math.sqrt(f1)) * 7);
          sum -= seam * near * near * Math.max(0, periodicFbm(u, v, 7, 2, seed + s + 51) * 4 - 1.9);
        }
      }
      h[i] = sum;
      tint[i] = periodicFbm(u, v, 9, 5, seed + 41);
    }
  }
  return pack(size, h, tint);
}
