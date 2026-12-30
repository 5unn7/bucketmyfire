import type { World } from '../World';

/** Directions looked in, 45 degrees apart from +X toward +Z: the shader blends the ones nearest its mirrored ray. */
const DIRS = Array.from({ length: 8 }, (_, i) => [Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)] as const);
const REACH = [35, 80, 170, 360, 750, 1500];
const NODES = 8; // looked up on this many cells a side, and blended between

/**
 * How high the land stands around a piece of water, as rise over run in eight directions: what a lake mirrors before it
 * mirrors any sky. A planar reflection would draw the whole scene again; this is a few height reads when the tile loads.
 * A pure function of the world, so it can run anywhere the tiles are built.
 */
export function bankLines(world: World, cx: number, cz: number, size: number): (x: number, z: number, level: number, out: number[]) => void {
  const raster = world.raster!;
  const nodes = new Map<number, Float32Array>();
  const at = (i: number, j: number, level: number): Float32Array => {
    const key = (Math.round(level * 8) * 64 + j) * 64 + i;
    let line = nodes.get(key);
    if (line) return line;
    line = new Float32Array(8);
    const x = cx + (i / NODES - 0.5) * size;
    const z = cz + (j / NODES - 0.5) * size;
    DIRS.forEach(([ux, uz], d) => {
      for (const r of REACH) line![d] = Math.max(line![d], (raster.rough(x + ux * r, z + uz * r) - level) / r);
    });
    nodes.set(key, line);
    return line;
  };
  /** `x`, `z` run 0..1 across the tile. Appends eight numbers. */
  return (x, z, level, out) => {
    const i = Math.min(NODES - 1, Math.floor(x * NODES));
    const j = Math.min(NODES - 1, Math.floor(z * NODES));
    const [u, v] = [x * NODES - i, z * NODES - j];
    const [a, b, c, d] = [at(i, j, level), at(i + 1, j, level), at(i, j + 1, level), at(i + 1, j + 1, level)];
    for (let k = 0; k < 8; k++) out.push((a[k] * (1 - u) + b[k] * u) * (1 - v) + (c[k] * (1 - u) + d[k] * u) * v);
  };
}
