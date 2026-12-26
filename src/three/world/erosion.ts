import type { World } from '../World';
import { EROSION } from '../config';
import { Noise2D } from './noise';

/**
 * Hydraulic + thermal erosion — a RENDER-ONLY weathering layer over the World heightfield.
 *
 * Classic particle erosion: thousands of raindrops run downhill across a grid copy of the ground,
 * picking up soil where they speed up and dropping it where they slow, which cuts branching gullies
 * and leaves sharp ridges between them. A thermal pass then slumps anything steeper than the talus
 * angle into scree aprons.
 *
 * GAMEPLAY INVARIANT: this never touches `World`. Flight floor, scooping, fire spread, collision and the
 * shared daily map all keep reading `World.groundHeightAt`, so a pilot with erosion OFF and one with it on
 * HIGH fly the identical map. What comes out is `offsetAt(x, z)`: how far the DRAWN ground sits from the
 * real ground. It is bounded so the picture stays honest:
 *   - it cuts DOWN (up to a slope-scaled limit) and barely builds UP (`maxRaise`, kept under
 *     FLIGHT.groundClearance), so the aircraft can never sink into visible ground;
 *   - it fades to zero at water, roads, settlements, pads and landing zones.
 *
 * Pure + seeded (no Math.random, no Three, no DOM).
 */

export type ErosionLevel = 'low' | 'high';

export interface ErosionField {
  /** Drawn-ground minus real-ground height at world (x, z). */
  offsetAt(x: number, z: number): number;
  readonly nx: number;
  readonly nz: number;
  /**
   * nx*nz RGBA floats for the terrain shader:
   * R,G = the weathered surface gradient (dh/dx, dh/dz), B = gully strength 0..1, A = scree strength 0..1.
   */
  readonly surface: Float32Array;
}

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const cells = (units: number, cell: number): number => Math.max(1, Math.round(units / cell));

export function buildErosion(world: World, seed: number, level: ErosionLevel): ErosionField {
  const q = EROSION[level];
  const nx = Math.ceil(world.sizeX / q.cell) + 1;
  const nz = Math.ceil(world.sizeZ / q.cell) + 1;
  const cx = world.sizeX / (nx - 1);
  const cz = world.sizeZ / (nz - 1);
  const minX = -world.sizeX / 2;
  const minZ = -world.sizeZ / 2;
  const n = nx * nz;

  // 1. Copy the real ground, and work out how far each cell is allowed to be cut.
  const base = new Float32Array(n);
  for (let j = 0, i = 0; j < nz; j++) for (let k = 0; k < nx; k++, i++) base[i] = world.groundHeightAt(minX + k * cx, minZ + j * cz);

  // Worn crests: shave whatever stands proud of its close surroundings, so noise creases become rounded
  // shoulders. Fades out at water and clearings like every other cut.
  const near = boxBlur(boxBlur(base, nx, nz, cells(EROSION.wearRadius, cx), cells(EROSION.wearRadius, cz)), nx, nz, cells(EROSION.wearRadius, cx), cells(EROSION.wearRadius, cz));
  const worn = new Float32Array(n);
  const limit = new Float32Array(n);
  for (let j = 1; j < nz - 1; j++) {
    for (let k = 1; k < nx - 1; k++) {
      const i = j * nx + k;
      const x = minX + k * cx;
      const z = minZ + j * cz;
      const proud = base[i] - near[i];
      if (proud > 0.05) {
        const shore = smooth(EROSION.waterFade[0], EROSION.waterFade[1], world.distanceToWater(x, z));
        worn[i] = EROSION.maxWear * Math.tanh((proud * 1.3) / EROSION.maxWear) * shore * world.clearingFactor(x, z);
      }
      const slope = Math.hypot((base[i + 1] - base[i - 1]) / (2 * cx), (base[i + nx] - base[i - nx]) / (2 * cz));
      const steep = smooth(EROSION.slopeLo, EROSION.slopeHi, slope);
      if (steep <= 0) continue; // level ground, where you set down, stays exactly as it is
      let cut = EROSION.maxCut * steep;
      cut *= smooth(EROSION.waterFade[0], EROSION.waterFade[1], world.distanceToWater(x, z));
      if (cut > 0) cut *= world.clearingFactor(x, z);
      limit[i] = cut;
    }
  }
  // Hilltops keep their round shape. Slope alone can't say this: a summit is level, so it would stand
  // untouched while the flanks around it are cut away, and every hill would sharpen into a spike.
  const mean = boxBlur(base, nx, nz, cells(EROSION.crestRadius, cx), cells(EROSION.crestRadius, cz));
  for (let i = 0; i < n; i++) if (limit[i] > 0) limit[i] *= 1 - 0.9 * smooth(EROSION.crest[0], EROSION.crest[1], base[i] - mean[i]);
  fadeRoads(world, limit, nx, nz, cx, cz, minX, minZ);
  fadeRoads(world, worn, nx, nz, cx, cz, minX, minZ);
  const real = base.slice();
  for (let i = 0; i < n; i++) base[i] -= worn[i]; // everything below weathers the rounded hills

  // 2. Roughen steep ground slightly (downward only) so water has something to find: on a perfectly
  //    smooth cone every drop runs straight and no drainage network ever branches.
  const h = Float32Array.from(base);
  const noise = new Noise2D(seed ^ 0x5e0de);
  const fbm = { octaves: 3, frequency: EROSION.roughFrequency, lacunarity: 2.1, gain: 0.5 };
  for (let j = 0, i = 0; j < nz; j++) {
    for (let k = 0; k < nx; k++, i++) {
      if (limit[i] > 0.05) h[i] -= limit[i] * EROSION.roughness * Math.abs(noise.fbm(minX + k * cx, minZ + j * cz, fbm));
    }
  }

  // 3. Rain, then slumping.
  const flow = new Float32Array(n);
  const scree = new Float32Array(n);
  rain(h, limit, flow, nx, nz, seed, Math.round(n * q.dropsPerCell), q.steps);
  slump(h, scree, nx, nz, (cx + cz) / 2, q.slumpPasses);

  // 4. Clamp the simulated cut to its share of the honest bounds, and take the smooth gradient of the result.
  const offset = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const d = h[i] - base[i];
    const cap = limit[i] * EROSION.rainShare;
    // Soft knee on the cut: a hard clamp would leave flat-bottomed, terraced gullies at the limit.
    offset[i] = d >= 0 ? Math.min(EROSION.maxRaise * Math.min(1, limit[i]), d) : cap > 1e-4 ? -cap * Math.tanh(-d / cap) : 0;
    h[i] = base[i] + offset[i];
  }
  for (let i = 0; i < n; i++) offset[i] = h[i] - real[i];
  const gradX = new Float32Array(n);
  const gradZ = new Float32Array(n);
  for (let j = 0, i = 0; j < nz; j++) {
    const up = j > 0 ? 1 : 0;
    const dn = j < nz - 1 ? 1 : 0;
    for (let k = 0; k < nx; k++, i++) {
      const lf = k > 0 ? 1 : 0;
      const rt = k < nx - 1 ? 1 : 0;
      gradX[i] = (h[i + rt] - h[i - lf]) / ((lf + rt) * cx);
      gradZ[i] = (h[i + dn * nx] - h[i - up * nx]) / ((up + dn) * cz);
    }
  }

  // 5. Side gullies, on a grid twice as fine. Rain on a 4 to 7 unit grid finds the main valleys but cannot
  //    resolve the small feeder channels, and simulating finer costs seconds of load. So the feeders come
  //    from a slope-aligned gully filter: stripes that always run downhill, each octave steered by the one
  //    before, which makes small channels branch into bigger ones the way real drainage does.
  const fx = (nx - 1) * 2 + 1;
  const fz = (nz - 1) * 2 + 1;
  const gully = new Float32Array(fx * fz);
  const surface = new Float32Array(fx * fz * 4);
  const lerp2 = (g: Float32Array, i: number, u: number, v: number): number => {
    const r = u ? 1 : 0;
    const d = v ? nx : 0;
    return (g[i] + g[i + r] + g[i + d] + g[i + r + d]) / 4; // u,v are 0 or half a cell
  };
  for (let j = 0, f = 0; j < fz; j++) {
    for (let k = 0; k < fx; k++, f++) {
      const i = (j >> 1) * nx + (k >> 1);
      const u = k & 1;
      const v = j & 1;
      const gx = lerp2(gradX, i, u, v);
      const gz = lerp2(gradZ, i, u, v);
      const room = lerp2(limit, i, u, v) * (1 - EROSION.rainShare);
      if (room > 0.05) gully[f] = -room * gullies(minX + (k * cx) / 2, minZ + (j * cz) / 2, gx, gz, room, seed);
      const mask = Math.min(1, (lerp2(limit, i, u, v) / EROSION.maxCut) * 1.5);
      surface[f * 4] = gx;
      surface[f * 4 + 1] = gz;
      const feeder = room > 0.05 ? smooth(0.45, 0.95, -gully[f] / room) : 0;
      surface[f * 4 + 2] = mask * Math.max(feeder, smooth(EROSION.gullyFlow[0], EROSION.gullyFlow[1], lerp2(flow, i, u, v) / q.dropsPerCell));
      surface[f * 4 + 3] = mask * smooth(0.02, 0.5, lerp2(scree, i, u, v));
    }
  }
  for (let j = 1; j < fz - 1; j++) {
    for (let k = 1; k < fx - 1; k++) {
      const f = j * fx + k;
      surface[f * 4] += (gully[f + 1] - gully[f - 1]) / cx; // central difference over two half-cells
      surface[f * 4 + 1] += (gully[f + fx] - gully[f - fx]) / cz;
    }
  }

  const sample = (g: Float32Array, w: number, d: number, x: number, z: number): number => {
    const px = Math.min(w - 1.001, Math.max(0, ((x - minX) / world.sizeX) * (w - 1)));
    const pz = Math.min(d - 1.001, Math.max(0, ((z - minZ) / world.sizeZ) * (d - 1)));
    const k = Math.floor(px);
    const j = Math.floor(pz);
    const u = px - k;
    const v = pz - j;
    const i = j * w + k;
    return (g[i] * (1 - u) + g[i + 1] * u) * (1 - v) + (g[i + w] * (1 - u) + g[i + w + 1] * u) * v;
  };
  return {
    nx: fx,
    nz: fz,
    surface,
    offsetAt: (x, z) => sample(offset, nx, nz, x, z) + sample(gully, fx, fz, x, z),
  };
}

/** Local average height: a running-sum box blur along each axis. */
function boxBlur(src: Float32Array, nx: number, nz: number, rx: number, rz: number): Float32Array {
  const pass = (from: Float32Array, lines: number, count: number, lineStep: number, step: number, r: number): Float32Array => {
    const to = new Float32Array(from.length);
    for (let l = 0; l < lines; l++) {
      const o = l * lineStep;
      const at = (k: number): number => from[o + Math.min(count - 1, Math.max(0, k)) * step];
      let sum = 0;
      for (let k = -r; k <= r; k++) sum += at(k);
      for (let k = 0; k < count; k++) {
        to[o + k * step] = sum / (2 * r + 1);
        sum += at(k + r + 1) - at(k - r);
      }
    }
    return to;
  };
  return pass(pass(src, nz, nx, nx, 1, rx), nx, nz, 1, nx, rz);
}

/** Cheap integer hash → 32 random bits. */
function hash(x: number, z: number, s: number): number {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ s;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

/**
 * Slope-aligned gully filter, 0 on a ridge line .. 1 in a channel. Each octave blends stripe waves from
 * jittered points in the surrounding cells; the stripes run along the fall line, so the wave only varies
 * ACROSS the slope. The wave is a plain cosine, so spurs and channels are both rounded, like old, weathered hills.
 */
function gullies(x: number, z: number, gx: number, gz: number, room: number, seed: number): number {
  let sum = 0;
  for (let o = 0; o < EROSION.gullies.length; o++) {
    const [size, amp] = EROSION.gullies[o];
    const len = Math.hypot(gx, gz);
    if (len < 1e-4) break;
    const sx = -gz / len; // unit vector across the slope
    const sz = gx / len;
    const px = x / size;
    const pz = z / size;
    const ix = Math.floor(px);
    const iz = Math.floor(pz);
    let c = 0;
    let s = 0;
    for (let j = -1; j <= 1; j++) {
      for (let k = -1; k <= 1; k++) {
        const r = hash(ix + k, iz + j, seed + o * 101); // one hash, split into the two jitters
        const vx = px - (ix + k + (r & 0xffff) / 65536);
        const vz = pz - (iz + j + (r >>> 16) / 65536);
        const fall = 1 - (vx * vx + vz * vz) / 2.25; // smooth bump reaching 0 at 1.5 cells
        if (fall <= 0) continue;
        const w = fall * fall * fall;
        const phase = (vx * sx + vz * sz) * Math.PI * 2;
        c += w * Math.cos(phase);
        s += w * Math.sin(phase);
      }
    }
    const angle = Math.atan2(s, c);
    sum += amp * (0.5 - 0.5 * Math.cos(angle));
    // Tilt the slope by the fold just cut, so the next octave drains INTO this channel.
    const tilt = (-room * amp * Math.PI * Math.sin(angle)) / size;
    gx += tilt * sx;
    gz += tilt * sz;
  }
  return sum;
}

/** Zero the cut along every road ribbon. Walks the roads (few, short) instead of asking every cell. */
function fadeRoads(world: World, limit: Float32Array, nx: number, nz: number, cx: number, cz: number, minX: number, minZ: number): void {
  for (const road of world.roads) {
    const r0 = road.width + EROSION.roadFade[0];
    const r1 = road.width + EROSION.roadFade[1];
    // Measure every cell against the whole road first, then apply once — overlapping segments must not
    // multiply their fades together.
    const near = new Map<number, number>();
    for (let s = 1; s < road.pts.length; s++) {
      const a = road.pts[s - 1];
      const b = road.pts[s];
      const dx = b.x - a.x;
      const dz = b.z - a.z;
      const len2 = dx * dx + dz * dz || 1;
      const k0 = Math.max(0, Math.floor((Math.min(a.x, b.x) - r1 - minX) / cx));
      const k1 = Math.min(nx - 1, Math.ceil((Math.max(a.x, b.x) + r1 - minX) / cx));
      const j0 = Math.max(0, Math.floor((Math.min(a.z, b.z) - r1 - minZ) / cz));
      const j1 = Math.min(nz - 1, Math.ceil((Math.max(a.z, b.z) + r1 - minZ) / cz));
      for (let j = j0; j <= j1; j++) {
        for (let k = k0; k <= k1; k++) {
          const x = minX + k * cx;
          const z = minZ + j * cz;
          const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / len2));
          const d = Math.hypot(x - a.x - dx * t, z - a.z - dz * t);
          const i = j * nx + k;
          if (d < r1 && d < (near.get(i) ?? Infinity)) near.set(i, d);
        }
      }
    }
    for (const [i, d] of near) limit[i] *= smooth(r0, r1, d);
  }
}

/** Particle rain. Heights stay in world units; positions run in grid cells. */
function rain(h: Float32Array, limit: Float32Array, flow: Float32Array, nx: number, nz: number, seed: number, drops: number, steps: number): void {
  const R = EROSION.rain;
  let s = (seed ^ 0x9e3779b9) >>> 0;
  const rnd = (): number => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  // 3x3 brush: spreading each bite over the neighbours stops drops drilling one-cell pits.
  const brush = [-nx - 1, -nx, -nx + 1, -1, 0, 1, nx - 1, nx, nx + 1];
  const weight = [0.0625, 0.125, 0.0625, 0.125, 0.25, 0.125, 0.0625, 0.125, 0.0625];

  for (let d = 0; d < drops; d++) {
    let px = 2 + rnd() * (nx - 5);
    let pz = 2 + rnd() * (nz - 5);
    // Flat country has almost nothing to carve, so don't spend a droplet's whole life there.
    if (limit[Math.floor(pz) * nx + Math.floor(px)] < 0.2) continue;
    let dx = 0;
    let dz = 0;
    let speed = 1;
    let water = 1;
    let soil = 0;
    for (let k = 0; k < steps; k++) {
      const ix = Math.floor(px);
      const iz = Math.floor(pz);
      const i = iz * nx + ix;
      const u = px - ix;
      const v = pz - iz;
      const a = h[i];
      const b = h[i + 1];
      const c = h[i + nx];
      const e = h[i + nx + 1];
      const gx = (b - a) * (1 - v) + (e - c) * v;
      const gz = (c - a) * (1 - u) + (e - b) * u;
      const here = (a * (1 - u) + b * u) * (1 - v) + (c * (1 - u) + e * u) * v;

      dx = dx * R.inertia - gx * (1 - R.inertia);
      dz = dz * R.inertia - gz * (1 - R.inertia);
      const len = Math.hypot(dx, dz);
      if (len < 1e-5) break;
      dx /= len;
      dz /= len;
      px += dx;
      pz += dz;
      if (px < 2 || pz < 2 || px >= nx - 3 || pz >= nz - 3) break;

      const jx = Math.floor(px);
      const jz = Math.floor(pz);
      const j = jz * nx + jx;
      const ju = px - jx;
      const jv = pz - jz;
      const next = (h[j] * (1 - ju) + h[j + 1] * ju) * (1 - jv) + (h[j + nx] * (1 - ju) + h[j + nx + 1] * ju) * jv;
      const fall = next - here; // negative = running downhill
      const carry = Math.max(-fall, R.minFall) * speed * water * R.capacity;
      flow[i] += water;

      if (fall > 0 || soil > carry) {
        // Uphill step: fill the dip just left. Otherwise drop a share of the excess.
        const drop = fall > 0 ? Math.min(fall, soil) : (soil - carry) * R.deposit;
        soil -= drop;
        h[i] += drop * (1 - u) * (1 - v);
        h[i + 1] += drop * u * (1 - v);
        h[i + nx] += drop * (1 - u) * v;
        h[i + nx + 1] += drop * u * v;
      } else {
        const bite = Math.min((carry - soil) * R.erode, -fall);
        for (let q = 0; q < 9; q++) h[i + brush[q]] -= bite * weight[q];
        soil += bite;
      }
      speed = Math.sqrt(Math.max(0.01, speed * speed - fall * R.gravity));
      water *= 1 - R.evaporate;
    }
  }
}

/** Thermal erosion: ground steeper than the talus angle slides downhill and piles up as scree. */
function slump(h: Float32Array, scree: Float32Array, nx: number, nz: number, cell: number, passes: number): void {
  const maxStep = EROSION.talus * cell;
  const nb = [1, -1, nx, -nx];
  for (let p = 0; p < passes; p++) {
    for (let j = 1; j < nz - 1; j++) {
      for (let k = 1; k < nx - 1; k++) {
        const i = j * nx + k;
        let worst = 0;
        let to = -1;
        for (const o of nb) {
          const diff = h[i] - h[i + o];
          if (diff > worst) {
            worst = diff;
            to = i + o;
          }
        }
        if (to < 0 || worst <= maxStep) continue;
        const move = (worst - maxStep) * 0.35;
        h[i] -= move;
        h[to] += move;
        scree[to] += move;
      }
    }
  }
}
