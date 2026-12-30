/* Small tools shared by the map bakes. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import type { RasterBridge, RasterBuilding, RasterLake, RasterRoad } from '../../src/three/maps/groundRaster';
import type { Noise2D } from '../../src/three/world/noise';

export type P = { x: number; z: number };
export const STEP = 0.1; // units per step of the height plane
export const SD = 2.4; // units per step of the shore-distance plane

/** A repeatable stream of random numbers (mulberry32). */
export const stream = (state: number) => (): number => {
  state = (state + 0x6d2b79f5) | 0;
  let t = Math.imul(state ^ (state >>> 15), 1 | state);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const clamp = (v: number, a: number, b: number): number => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number): number => {
  const t = clamp((v - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
export const dist = (a: P, b: P): number => Math.hypot(a.x - b.x, a.z - b.z);
export type Fbm = (x: number, z: number, wave: number, octaves?: number) => number;
export const rolling = (noise: Noise2D): Fbm => (x, z, wave, octaves = 3) => noise.fbm(x, z, { octaves, frequency: 1 / wave, lacunarity: 2.03, gain: 0.48 });

/** Distance from p to the segment ab, and how far along it. */
export function toSeg(p: P, a: P, b: P): { d: number; t: number } {
  const dx = b.x - a.x;
  const dz = b.z - a.z;
  const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
  return { d: Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t), t };
}
/** Signed distance to a closed ring, negative inside. */
export function toRing(p: P, ring: readonly P[]): number {
  let inside = false;
  let d = Infinity;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [a, b] = [ring[i], ring[j]];
    if (a.z > p.z !== b.z > p.z && p.x < ((b.x - a.x) * (p.z - a.z)) / (b.z - a.z) + a.x) inside = !inside;
    d = Math.min(d, toSeg(p, a, b).d);
  }
  return inside ? -d : d;
}
/** A polyline through the same points with rounded corners, one point every `step` units. */
export function smoothLine(pts: readonly P[], step: number): P[] {
  const out: P[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    const n = Math.max(1, Math.round(dist(b, c) / step));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const f = (p: number, q: number, r: number, s: number): number =>
        0.5 * (2 * q + (r - p) * t + (2 * p - 5 * q + 4 * r - s) * t * t + (3 * q - p - 3 * r + s) * t * t * t);
      out.push({ x: f(a.x, b.x, c.x, d.x), z: f(a.z, b.z, c.z, d.z) });
    }
  }
  return [...out, pts[pts.length - 1]];
}

export interface Planes {
  H: Float32Array; // height
  ID: Uint8Array; // nearest water, 1-based
  F: Float32Array; // distance to its shore, negative on it
  TREES: Uint8Array;
  WET: Uint8Array;
  BARE: Uint8Array;
}

/** Write a map file (format: src/three/maps/groundRaster.ts). Returns its size in KB. */
export function writeMap(out: string, N: number, cell: number, list: { x?: number; z?: number; lakes: RasterLake[]; roads: RasterRoad[]; buildings: RasterBuilding[]; bridges: RasterBridge[] }, { H, ID, F, TREES, WET, BARE }: Planes): number {
  const head = JSON.stringify({ n: N, cell, step: STEP, sd: SD, ...list });
  const json = Buffer.from(head + ' '.repeat((4 - (Buffer.byteLength(head) % 4)) % 4));
  const len = Buffer.alloc(4);
  len.writeUInt32LE(json.length);
  const q = (i: number): number => Math.round(H[i] / STEP);
  const delta = new Int16Array(N * N);
  for (let i = 0; i < delta.length; i++) delta[i] = q(i) - (i % N ? q(i - 1) : i ? q(i - N) : 0);
  const shore = Uint8Array.from(F, (f) => clamp(Math.round(128 + f / SD), 0, 255));
  const file = gzipSync(Buffer.concat([len, json, Buffer.from(delta.buffer), ID, shore, TREES, WET, BARE]), { level: 9 });
  mkdirSync(out.replace(/[^/]*$/, '') || '.', { recursive: true });
  writeFileSync(out, file);
  return Math.round(file.length / 1024);
}
