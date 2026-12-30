import { SKY } from '../config';

/**
 * Physically based sky: Rayleigh + Mie + ozone single scattering, integrated on the CPU into a small table.
 *
 * Air molecules scatter blue light about six times more than red (Rayleigh, ~1/wavelength^4), so the sky overhead
 * is blue and the long low path toward the horizon has lost its blue and turns gold. Haze and wildfire smoke
 * (Mie) scatter all colours forward, which is the bright glow around the sun; smoke also soaks up blue, which is
 * why a fire-season horizon goes amber. Ozone keeps the zenith blue once the sun is low.
 *
 * The table is indexed by angle-from-sun (columns) and elevation (rows, packed toward the horizon). The bottom
 * half holds Rayleigh + a multiple-scattering estimate, the top half the haze light WITHOUT its phase function:
 * the shader applies that per pixel so the glow round the sun stays smooth however small the table is.
 *
 * Pure numbers: no Three, no DOM. Distances in km.
 */

export const SKY_W = 32;
export const SKY_H = 48; // rows per half; the table is SKY_W x (2 * SKY_H)

const GROUND = 6360;
const TOP = 6430;
const EYE = GROUND + 0.4;
const STEPS = 22;
const T_H = 32; // transmittance table: heights…
const T_MU = 96; // …by sun height above the horizontal
const MU_MIN = -0.12;

const RAYLEIGH = [5.802e-3, 13.558e-3, 33.1e-3] as const;
const OZONE = [0.65e-3, 1.881e-3, 0.085e-3] as const;
const HAZE = 3.996e-3;
const RAY_H = 8;
const HAZE_H = 1.2;
const SMOKE_H = 1.6;

const ozoneAt = (h: number): number => Math.max(0, 1 - Math.abs(h - 25) / 15);

export class Atmosphere {
  smoke: number = SKY.smoke; // fire-season smoke in this map's air

  /** RGBA floats, SKY_W x (2 * SKY_H). Alpha is unused. */
  readonly table = new Float32Array(SKY_W * SKY_H * 2 * 4);
  /** Sunlight colour left after its trip down through the air (0..1). */
  readonly sunlight: [number, number, number] = [1, 1, 1];
  /** Scale that brings the raw radiance to a viewable level. */
  exposure = 1;

  private readonly trans = new Float32Array(T_H * T_MU * 3);
  private readonly work = new Float32Array(this.table.length);
  private readonly t: [number, number, number] = [1, 1, 1];
  private row = 0;
  private sunSin = 0.3;
  private sunCos = 0.95;

  constructor() {
    this.buildTransmittance();
  }

  /** Recompute the whole table now (load time). */
  solve(sunElevation: number): void {
    this.begin(sunElevation);
    while (!this.step(SKY_H, sunElevation));
  }

  /**
   * Do a few rows of the next table. Returns true on the call that finishes one; only then does `table` change,
   * so a half-built sky is never shown. The sun creeps, so a table a dozen frames old is indistinguishable.
   */
  step(rows: number, nextSunElevation: number): boolean {
    for (let n = 0; n < rows && this.row < SKY_H; n++, this.row++) this.solveRow(this.row);
    if (this.row < SKY_H) return false;
    this.table.set(this.work);
    this.sunTransmittance(EYE - GROUND, this.sunSin);
    this.sunlight[0] = this.t[0];
    this.sunlight[1] = this.t[1];
    this.sunlight[2] = this.t[2];
    this.exposure = this.meter();
    this.begin(nextSunElevation);
    return true;
  }

  private begin(sunElevation: number): void {
    this.row = 0;
    this.sunSin = Math.sin(sunElevation);
    this.sunCos = Math.cos(sunElevation);
  }

  /** Auto-exposure: hold the average sky at a brightness that eases down as the sun sets. */
  private meter(): number {
    let sum = 0;
    let n = 0;
    for (let j = (SKY_H * 0.25) | 0; j < SKY_H * 0.8; j += 3) {
      for (let k = 4; k < SKY_W; k += 4) {
        const i = (j * SKY_W + k) * 4;
        const m = i + SKY_W * SKY_H * 4;
        sum += lum(this.table, i) + lum(this.table, m) * hazePhase(Math.cos((k / (SKY_W - 1)) * Math.PI));
        n++;
      }
    }
    const day = Math.min(1, Math.max(0, this.sunSin / 0.5));
    const target = SKY.brightness[0] + (SKY.brightness[1] - SKY.brightness[0]) * Math.sqrt(day);
    return target / (1 - target) / Math.max(1e-6, sum / n);
  }

  private solveRow(j: number): void {
    const v = j / (SKY_H - 1);
    const elevation = v * v * (Math.PI / 2);
    const sinE = Math.sin(elevation);
    const cosE = Math.cos(elevation);
    const b = EYE * sinE;
    const reach = -b + Math.sqrt(b * b + TOP * TOP - EYE * EYE); // to the top of the air
    for (let k = 0; k < SKY_W; k++) {
      const cosAz = Math.cos((k / (SKY_W - 1)) * Math.PI);
      const cosSun = sinE * this.sunSin + cosE * this.sunCos * cosAz;
      const phaseR = 0.0596831 * (1 + cosSun * cosSun);
      let r0 = 0, r1 = 0, r2 = 0, m0 = 0, m1 = 0, m2 = 0;
      let d0 = 0, d1 = 0, d2 = 0; // optical depth so far
      let prev = 0;
      for (let s = 1; s <= STEPS; s++) {
        const f = s / STEPS;
        const dist = reach * f * f; // short steps in the thick air near the eye
        const ds = dist - prev;
        const mid = (dist + prev) / 2;
        prev = dist;
        const r = Math.sqrt(EYE * EYE + mid * mid + 2 * EYE * mid * sinE);
        const h = r - GROUND;
        const mu = (EYE * this.sunSin + mid * cosSun) / r;
        const ray = Math.exp(-h / RAY_H);
        const haze = Math.exp(-h / HAZE_H);
        const smoke = this.smoke * Math.exp(-h / SMOKE_H);
        const oz = ozoneAt(h);
        const mie = HAZE * haze + SKY.smokeScatter * smoke;
        const e0 = RAYLEIGH[0] * ray + OZONE[0] * oz + mie * 1.1 + SKY.smokeAbsorb[0] * smoke;
        const e1 = RAYLEIGH[1] * ray + OZONE[1] * oz + mie * 1.1 + SKY.smokeAbsorb[1] * smoke;
        const e2 = RAYLEIGH[2] * ray + OZONE[2] * oz + mie * 1.1 + SKY.smokeAbsorb[2] * smoke;
        const w0 = Math.exp(-d0 - e0 * ds * 0.5) * ds;
        const w1 = Math.exp(-d1 - e1 * ds * 0.5) * ds;
        const w2 = Math.exp(-d2 - e2 * ds * 0.5) * ds;
        d0 += e0 * ds;
        d1 += e1 * ds;
        d2 += e2 * ds;
        // Light that has already bounced arrives from everywhere: estimate it from the sun higher up.
        this.sunTransmittance(h + 6, mu + 0.12);
        const b0 = this.t[0] * SKY.bounce, b1 = this.t[1] * SKY.bounce, b2 = this.t[2] * SKY.bounce;
        this.sunTransmittance(h, mu);
        const [t0, t1, t2] = this.t;
        r0 += w0 * (RAYLEIGH[0] * ray * (t0 * phaseR + b0) + mie * b0);
        r1 += w1 * (RAYLEIGH[1] * ray * (t1 * phaseR + b1) + mie * b1);
        r2 += w2 * (RAYLEIGH[2] * ray * (t2 * phaseR + b2) + mie * b2);
        m0 += w0 * mie * t0;
        m1 += w1 * mie * t1;
        m2 += w2 * mie * t2;
      }
      const i = (j * SKY_W + k) * 4;
      const m = i + SKY_W * SKY_H * 4;
      this.work[i] = r0;
      this.work[i + 1] = r1;
      this.work[i + 2] = r2;
      this.work[m] = m0;
      this.work[m + 1] = m1;
      this.work[m + 2] = m2;
    }
  }

  private buildTransmittance(): void {
    for (let j = 0; j < T_H; j++) {
      const r = GROUND + 0.01 + (j / (T_H - 1)) ** 2 * (TOP - GROUND - 0.02);
      for (let k = 0; k < T_MU; k++) {
        const mu = MU_MIN + (k / (T_MU - 1)) ** 2 * (1 - MU_MIN);
        const b = r * mu;
        const reach = -b + Math.sqrt(b * b + TOP * TOP - r * r);
        let ray = 0, haze = 0, smoke = 0, oz = 0;
        const n = 40;
        for (let s = 0; s < n; s++) {
          const x = (reach * (s + 0.5)) / n;
          const h = Math.max(0, Math.sqrt(r * r + x * x + 2 * r * x * mu) - GROUND);
          ray += Math.exp(-h / RAY_H);
          haze += Math.exp(-h / HAZE_H);
          smoke += Math.exp(-h / SMOKE_H);
          oz += ozoneAt(h);
        }
        const ds = reach / n;
        for (let c = 0; c < 3; c++) {
          const depth = RAYLEIGH[c] * ray + OZONE[c] * oz + HAZE * 1.1 * haze + this.smoke * (SKY.smokeScatter * 1.1 + SKY.smokeAbsorb[c]) * smoke;
          this.trans[(j * T_MU + k) * 3 + c] = Math.exp(-depth * ds);
        }
      }
    }
  }

  /** Sunlight surviving to height `h` with the sun at sine-elevation `mu`, into `this.t`. */
  private sunTransmittance(h: number, mu: number): void {
    const y = Math.sqrt(Math.min(1, Math.max(0, h / (TOP - GROUND)))) * (T_H - 1);
    const x = Math.sqrt(Math.min(1, Math.max(0, (mu - MU_MIN) / (1 - MU_MIN)))) * (T_MU - 1);
    const j = Math.min(T_H - 2, y | 0);
    const k = Math.min(T_MU - 2, x | 0);
    const fy = y - j;
    const fx = x - k;
    const a = (j * T_MU + k) * 3;
    const b = a + T_MU * 3;
    for (let c = 0; c < 3; c++) {
      const lo = this.trans[a + c] + (this.trans[a + 3 + c] - this.trans[a + c]) * fx;
      const hi = this.trans[b + c] + (this.trans[b + 3 + c] - this.trans[b + c]) * fx;
      this.t[c] = lo + (hi - lo) * fy;
    }
  }

  /** Displayed colour just above the horizon, `azimuth` radians away from the sun, into `out` (linear rgb). */
  /** Average colour of the sky on one side (low to halfway up), scaled so its brightest channel is 1. */
  wash(azimuth: number, out: { r: number; g: number; b: number }): void {
    const sum = [0, 0, 0];
    for (const turn of [0, 0.35, 0.8]) {
      const k = Math.round((Math.abs(Math.abs(azimuth) - turn * Math.PI * 0.6) / Math.PI) * (SKY_W - 1));
      for (const row of [6, 14, 24, 34]) {
        const i = (Math.min(SKY_H - 1, row) * SKY_W + k) * 4;
        const m = i + SKY_W * SKY_H * 4;
        for (let c = 0; c < 3; c++) sum[c] += this.table[i + c] + this.table[m + c] * 0.08; // haze spread evenly
      }
    }
    const top = Math.max(...sum, 1e-6);
    [out.r, out.g, out.b] = sum.map((v) => v / top);
  }

  horizon(azimuth: number, out: { r: number; g: number; b: number }): void {
    const x = (Math.abs(azimuth) / Math.PI) * (SKY_W - 1);
    const k = Math.min(SKY_W - 2, x | 0);
    const f = x - k;
    const row = 4; // ~0.7 degrees up
    const i = (row * SKY_W + k) * 4;
    const m = i + SKY_W * SKY_H * 4;
    const phase = hazePhase(Math.cos(azimuth) * this.sunCos);
    const at = (c: number): number => {
      const ray = this.table[i + c] + (this.table[i + 4 + c] - this.table[i + c]) * f;
      const mie = this.table[m + c] + (this.table[m + 4 + c] - this.table[m + c]) * f;
      return (ray + mie * phase) * this.exposure;
    };
    const r = at(0), g = at(1), b = at(2);
    const squeeze = SKY.ceiling / (1 + r * 0.2126 + g * 0.7152 + b * 0.0722); // same curve as the shader's skyTone
    out.r = r * squeeze;
    out.g = g * squeeze;
    out.b = b * squeeze;
  }
}

const lum = (a: Float32Array, i: number): number => a[i] * 0.2126 + a[i + 1] * 0.7152 + a[i + 2] * 0.0722;

/** How strongly haze throws light this many degrees off the sun's direction (Henyey-Greenstein). */
function hazePhase(cosSun: number): number {
  const g = SKY.hazeForward;
  return (0.0795775 * (1 - g * g)) / Math.pow(1 + g * g - 2 * g * cosSun, 1.5);
}
