/* A square grid of cells, and what the map bakes do on one: distance fields, envelopes, and hills carved by running water. */
import { clamp, lerp, type P } from './tools';

/** Some of the cells, as [first row, last row, first column, last column]. */
export type Box = [number, number, number, number];

export interface Erosion {
  rounds: number;
  HELD: Float32Array; // ground whose height is already decided (NaN elsewhere): water, towns, highway passes
  FLOOR: Float32Array; // valley floors
  relief: Float32Array; // how far the summits should stand above them
  steep: Float32Array; // how hard the land resists its rivers: raised or lowered until the summits fit
  cliff: Float32Array; // rise over run at which rock gives way
  after?(round: number): void;
}

/** @param reach how far out distances to a shore or a line matter */
export function makeGrid(N: number, CELL: number, REACH: number) {
  const HALF = (N * CELL) / 2;
  const at = (i: number): P => ({ x: ((i % N) + 0.5) * CELL - HALF, z: (Math.floor(i / N) + 0.5) * CELL - HALF });
  const col = (v: number): number => clamp(Math.floor((v + HALF) / CELL), 0, N - 1);
  const cellOf = (p: P): number => col(p.z) * N + col(p.x);
  const edge = (i: number): boolean => i < N || i >= N * (N - 1) || i % N === 0 || i % N === N - 1;
  const NEAR = [-N - 1, -N, -N + 1, -1, 1, N - 1, N, N + 1];
  const WIDE = NEAR.map((o) => (Math.abs(o) === 1 || Math.abs(o) === N ? CELL : CELL * Math.SQRT2));
  /** Smallest or largest value within `r` cells, then blurred the same distance (two passes, rows then columns). */
  function envelope(src: Float32Array, r: number, pick: (a: number, b: number) => number): Float32Array {
    let a = src;
    for (const [step, across] of [[1, N], [N, 1]] as const) {
      const b = new Float32Array(a.length);
      for (let j = 0; j < N; j++) {
        for (let k = 0; k < N; k++) {
          let v = a[j * across + k * step];
          for (let q = Math.max(0, k - r); q <= Math.min(N - 1, k + r); q++) v = pick(v, a[j * across + q * step]);
          b[j * across + k * step] = v;
        }
      }
      a = b;
    }
    return blur(blur(a, r), r);
  }
  function blur(src: Float32Array, r: number): Float32Array {
    let a = src;
    for (const [step, across] of [[1, N], [N, 1]] as const) {
      const b = new Float32Array(a.length);
      for (let j = 0; j < N; j++) {
        let sum = 0;
        const v = (k: number): number => a[j * across + clamp(k, 0, N - 1) * step];
        for (let q = -r; q <= r; q++) sum += v(q);
        for (let k = 0; k < N; k++) {
          b[j * across + k * step] = sum / (2 * r + 1);
          sum += v(k + r + 1) - v(k - r);
        }
      }
      a = b;
    }
    return a;
  }
  /** Distance from every cell within reach to a line, by walking its segments. */
  function lineField(line: readonly P[], reach: number, into: Float32Array): void {
    for (let i = 1; i < line.length; i++) {
      const [a, b] = [line[i - 1], line[i]];
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const l2 = dx * dx + dz * dz || 1;
      for (let j = col(Math.min(a.z, b.z) - reach); j <= col(Math.max(a.z, b.z) + reach); j++) {
        for (let k = col(Math.min(a.x, b.x) - reach); k <= col(Math.max(a.x, b.x) + reach); k++) {
          const c = j * N + k;
          const p = at(c);
          const t = clamp(((p.x - a.x) * dx + (p.z - a.z) * dz) / l2, 0, 1);
          const d = Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t);
          if (d < into[c]) into[c] = d;
        }
      }
    }
  }
  /** Signed distance to a set of rings, negative inside, over the whole grid. */
  function ringField(rings: readonly P[][], reach: number): Float32Array {
    const d = new Float32Array(N * N).fill(reach);
    const flips = new Uint8Array(N * N);
    for (const ring of rings) {
      const closed = [...ring, ring[0]];
      lineField(closed, reach, d);
      for (let i = 1; i < closed.length; i++) {
        const [a, b] = closed[i - 1].z < closed[i].z ? [closed[i - 1], closed[i]] : [closed[i], closed[i - 1]];
        for (let j = Math.max(0, Math.ceil((a.z + HALF) / CELL - 0.5)); j < N; j++) {
          const z = (j + 0.5) * CELL - HALF;
          if (z >= b.z) break;
          const x = a.x + ((b.x - a.x) * (z - a.z)) / (b.z - a.z);
          const k = Math.max(0, Math.ceil((x + HALF) / CELL - 0.5));
          if (k < N) flips[j * N + k] ^= 1; // everything east of here changes side
        }
      }
    }
    for (let j = 0; j < N; j++) for (let k = 0, inside = 0; k < N; k++) {
      inside ^= flips[j * N + k];
      if (inside) d[j * N + k] *= -1;
    }
    return d;
  }
  /** The cells within reach of some points. */
  const around = (list: readonly P[]): Box => {
    const xs = list.map((p) => p.x);
    const zs = list.map((p) => p.z);
    return [col(Math.min(...zs) - REACH), col(Math.max(...zs) + REACH), col(Math.min(...xs) - REACH), col(Math.max(...xs) + REACH)];
  };

  const order = new Int32Array(N * N);
  const down = new Int32Array(N * N);
  const far = new Float32Array(N * N);
  /** Fill hollows from the water up (Barnes 2014), noting for each cell which neighbour its rain runs to. */
  function drain(h: Float32Array, held: (i: number) => boolean): void {
    const heap = new Int32Array(N * N + 1);
    const key = new Float32Array(N * N);
    let size = 0;
    const push = (c: number): void => {
      let i = size++;
      while (i && key[heap[(i - 1) >> 1]] > key[c]) [heap[i], i] = [heap[(i - 1) >> 1], (i - 1) >> 1];
      heap[i] = c;
    };
    const pop = (): number => {
      const top = heap[0];
      const c = heap[--size];
      let i = 0;
      for (;;) {
        let k = 2 * i + 1;
        if (k >= size) break;
        if (k + 1 < size && key[heap[k + 1]] < key[heap[k]]) k++;
        if (key[heap[k]] >= key[c]) break;
        heap[i] = heap[k];
        i = k;
      }
      heap[i] = c;
      return top;
    };
    down.fill(-1);
    const seen = new Uint8Array(N * N);
    for (let i = 0; i < h.length; i++) if (held(i) || edge(i)) {
      [key[i], seen[i], down[i]] = [h[i], 1, i];
      push(i);
    }
    let n = 0;
    while (size) {
      const c = pop();
      order[n++] = c;
      if (edge(c)) continue;
      for (const o of NEAR) {
        const m = c + o;
        if (seen[m]) continue;
        seen[m] = 1;
        key[m] = Math.max(h[m], key[c] + 0.01);
        push(m);
      }
    }
    for (let i = 0; i < h.length; i++) {
      if (down[i] === i) continue;
      let best = -1;
      NEAR.forEach((o, k) => {
        const s = (key[i] - key[i + o]) / WIDE[k];
        if (s > best) [best, down[i], far[i]] = [s, i + o, WIDE[k]];
      });
    }
  }

  /** The stream power law, run to its steady state on `T`, then soil creep. */
  function erode(T: Float32Array, { rounds, HELD, FLOOR, relief, steep, cliff, after }: Erosion): void {
    const held = (i: number): boolean => HELD[i] === HELD[i];
    const area = new Float32Array(N * N);
    for (let round = 0; round < rounds; round++) {
      drain(T, held);
      area.fill(1);
      for (let n = order.length - 1; n >= 0; n--) if (down[order[n]] !== order[n]) area[down[order[n]]] += area[order[n]];
      const next = new Float32Array(N * N);
      for (let n = 0; n < order.length; n++) {
        const i = order[n];
        next[i] = down[i] === i ? (held(i) ? HELD[i] : FLOOR[i]) : next[down[i]] + far[i] * Math.min(cliff[i], steep[i] * area[i] ** -0.45);
      }
      const settle = round < 6 ? 0.9 : 0.55;
      for (let i = 0; i < T.length; i++) T[i] = lerp(T[i], next[i], settle);
      // Compare the summits that came out with the real ones, and stiffen or soften the ground under them.
      if (round % 4 === 3 && round < rounds - 6) {
        const top = envelope(T, 9, Math.max);
        for (let i = 0; i < T.length; i++) steep[i] = clamp(steep[i] * clamp(relief[i] / Math.max(12, top[i] - FLOOR[i]), 0.6, 1.6) ** 0.8, 0.03, 9);
      }
      after?.(round);
    }
    // Soil creep: rounds shoulders and valley sides, and takes the grid's own grain out of the ridges.
    for (let k = 0; k < 2; k++) {
      const b = T.slice();
      for (let i = 0; i < T.length; i++) if (!edge(i) && !held(i)) T[i] = 0.36 * b[i] + 0.11 * (b[i - 1] + b[i + 1] + b[i - N] + b[i + N]) + 0.05 * (b[i - N - 1] + b[i - N + 1] + b[i + N - 1] + b[i + N + 1]);
    }
  }
  return { at, col, cellOf, edge, NEAR, WIDE, envelope, blur, lineField, ringField, around, erode };
}
