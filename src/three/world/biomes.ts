import { BIOMES, MOUNTAIN } from '../config';
import { Noise2D } from './noise';

/**
 * Biome classification (Track A2). Blends the world's **elevation**, **slope**, and a
 * dedicated **moisture** noise channel (plus proximity to water) into the four boreal
 * biomes — shore / meadow / forest / rock — and turns that into the two outputs the
 * renderer needs: a terrain **vertex color** and a tree **density + foliage tint**.
 *
 * Pure math, engine-agnostic (returns plain `[r,g,b]` in 0..1 and scalars — no THREE,
 * no scene). It reads the height/slope/water fields from `World` via injected closures,
 * so it stays decoupled and the World keystone is still the single source of truth.
 */

export type Rgb = [number, number, number];

export interface BiomeSample {
  color: Rgb; // terrain vertex color
  treeDensity: number; // 0..1 acceptance probability for scattering a tree here
  treeTint: Rgb; // foliage color
  cover: [number, number, number]; // 0..1 ground-cover weights for the terrain shader: bare rock, shore sand, forest floor
  talus?: number; // 0..1 loose stone fallen from a cliff above (mountain maps)
}

/** Alpine banding for mountain maps: forest below the treeline, bare scree above, snow on the peaks. */
export interface AlpineBand {
  treeline: number; // elevation (units) above which trees vanish and ground turns to scree
  snowline: number; // elevation above which ground turns to snow
  blend: number; // smoothstep half-width (units) for the band transitions
  scree: number; // bare alpine rock/scree (hex)
  snow: number; // snow (hex)
}

/** What really grows here, 0..1 each (see maps/groundRaster.ts). */
export interface SurveyedCover {
  trees(x: number, z: number): number;
  wetland(x: number, z: number): number;
  built(x: number, z: number): number;
  steep(x: number, z: number): number; // slope of the mountainside as a whole, without its ribs and gullies
  talus(x: number, z: number): number; // slope of the ground just uphill of here
  open(x: number, z: number): number; // farmland: no granite breaking through
}

export class Biomes {
  private readonly moisture: Noise2D;
  private readonly alpine?: AlpineBand;
  private readonly screeRgb?: Rgb; // parsed once when an alpine band is present
  private readonly snowRgb?: Rgb;

  constructor(
    seed: number,
    private readonly heightAt: (x: number, z: number) => number,
    private readonly slopeAt: (x: number, z: number) => number,
    private readonly distanceToWater: (x: number, z: number) => number,
    alpine?: AlpineBand,
    private readonly survey?: SurveyedCover, // real tree cover (baked maps): replaces the moisture noise
  ) {
    this.moisture = new Noise2D(seed);
    if (alpine) {
      this.alpine = alpine;
      this.screeRgb = hexToRgb(alpine.scree);
      this.snowRgb = hexToRgb(alpine.snow);
    }
  }

  /** Moisture in 0..1: low-frequency noise, wetter in lowlands, drier on heights. */
  moistureAt(x: number, z: number, elevation: number): number {
    const n = this.moisture.fbm(x, z, {
      octaves: BIOMES.moistureOctaves,
      frequency: BIOMES.moistureFrequency,
      lacunarity: 2,
      gain: 0.5,
    });
    let m = n * 0.5 + 0.5; // → 0..1
    m += elevation < 0 ? 0.18 : 0; // muskeg lowlands hold water
    m -= elevation > BIOMES.rockHeight ? 0.2 : 0; // exposed heights dry out
    return clamp01(m);
  }

  /** Classify (x, z) into blended biome color + tree density/tint. */
  sample(x: number, z: number): BiomeSample {
    return this.classify(x, z, this.heightAt(x, z), this.slopeAt(x, z));
  }

  /** `sample` for callers that already know the ground height and slope here (a terrain grid does). */
  classify(x: number, z: number, e: number, s: number): BiomeSample {
    if (this.survey) return this.surveyed(this.survey, x, z, e, s);
    const m = this.moistureAt(x, z, e);
    const dw = this.distanceToWater(x, z); // <0 inside water, >0 on land

    // Meadow↔forest base by moisture.
    const forestW = smoothstep(BIOMES.forestMoistLow, BIOMES.forestMoistHigh, m);
    let color = mix(COL.meadow, COL.forest, forestW);
    let density = lerp(BIOMES.densMeadow, BIOMES.densForest, forestW);
    let tint = mix(TINT.meadow, TINT.forest, forestW);

    // Swamp / muskeg overlay: very wet, FLAT, LOW ground turns to murky peat bog with
    // only a sparse stunted stand. Gated on all three so bogs sit in the wet lowlands.
    const swampW =
      smoothstep(BIOMES.swampMoist - 0.06, BIOMES.swampMoist + 0.06, m) *
      (1 - smoothstep(BIOMES.swampMaxHeight, BIOMES.swampMaxHeight + 2, e)) *
      (1 - smoothstep(BIOMES.swampMaxSlope, BIOMES.swampMaxSlope + 0.1, s));
    color = mix(color, COL.swamp, swampW);
    density = lerp(density, BIOMES.densSwamp, swampW);
    tint = mix(tint, TINT.swamp, swampW);

    // Rock overlay: steep ground or high outcrops show bare granite.
    const rockW = Math.max(
      smoothstep(BIOMES.rockSlope - 0.12, BIOMES.rockSlope + 0.12, s),
      smoothstep(BIOMES.rockHeight - 2, BIOMES.rockHeight + 2, e),
    );
    color = mix(color, COL.rock, rockW);
    density = lerp(density, BIOMES.densRock, rockW);

    // Shore overlay: a sandy band just outside the waterline (and the submerged bed).
    const shoreW = dw <= 0 ? 1 : 1 - smoothstep(0, BIOMES.shoreWidth, dw);
    color = mix(color, COL.shore, shoreW);
    density = lerp(density, BIOMES.densShore, shoreW);
    if (dw <= 0) density = 0; // never scatter trees on the water itself

    // Alpine banding (mountain maps only): above the treeline the ground turns to bare scree and
    // trees thin to zero; above the snowline it caps with snow. Gated on `this.alpine` → a no-op on
    // maps without it (SK), so those biome samples are byte-identical. Reuses the elevation `e`
    // already sampled above — no new field reads, no rng.
    let bare = rockW * (1 - shoreW);
    if (this.alpine) {
      const a = this.alpine;
      const screeW = smoothstep(a.treeline - a.blend, a.treeline + a.blend, e);
      color = mix(color, this.screeRgb!, screeW);
      const snowW = smoothstep(a.snowline - a.blend, a.snowline + a.blend, e);
      color = mix(color, this.snowRgb!, snowW);
      density *= 1 - screeW; // trees stop at the treeline
      // Mountains stand far above the lowland outcrop height, so slope and treeline decide what is bare here.
      const steep = smoothstep(BIOMES.rockSlope - 0.05, BIOMES.rockSlope + 0.35, s);
      bare = Math.max(steep * (1 - shoreW), screeW);
    }

    return { color, treeDensity: clamp01(density), treeTint: tint, cover: [bare, shoreW, forestW * (1 - swampW)] };
  }

  /** Same outputs from real cover. The noise only decides what a satellite can't: tint drift and bare rock. */
  private surveyed(c: SurveyedCover, x: number, z: number, e: number, s: number): BiomeSample {
    const dw = this.distanceToWater(x, z);
    const built = c.built(x, z);
    const trees = c.trees(x, z) * (1 - built);
    const wet = c.wetland(x, z) * (1 - trees);
    const n = this.moisture.fbm(x, z, { octaves: 3, frequency: 0.006, lacunarity: 2.2, gain: 0.5 });
    const forestW = smoothstep(0.15, 0.7, trees);
    const swampW = smoothstep(0.25, 0.7, wet);
    // Shield country: granite breaks through on steep ground, on dry knolls, and all along the waterline.
    const [bareFrom, bareTo] = this.alpine ? MOUNTAIN.cliff : [BIOMES.rockSlope - 0.12, BIOMES.rockSlope + 0.12];
    // On a mountain the whole face decides, and its own ribs only nudge the edge: rock in sheets, not in spots.
    const rockW = this.alpine
      ? clamp01(0.8 * smoothstep(MOUNTAIN.face[0], MOUNTAIN.face[1], c.steep(x, z)) + 0.58 * smoothstep(bareFrom, bareTo, s) - 0.05) * (1 - built)
      : Math.max(smoothstep(bareFrom, bareTo, s), smoothstep(0.34, 0.5, n) * 0.8 * (1 - swampW) * (1 - built) * (1 - c.open(x, z)));
    const shoreW = dw <= 0 ? 1 : 1 - smoothstep(0, 5, dw);
    let color = mix(COL.meadow, COL.forest, forestW);
    let tint = mix(TINT.meadow, TINT.forest, clamp01(0.5 + n));
    color = mix(color, COL.swamp, swampW);
    tint = mix(tint, TINT.swamp, swampW);
    color = mix(color, COL.rock, rockW);
    color = mix(color, COL.shore, shoreW);
    let density = dw < 2 ? 0 : trees * (1 - 0.7 * rockW) * smoothstep(1, 7, dw);
    let bare = rockW * (1 - shoreW);
    let talus = 0;
    if (this.alpine) {
      // Up the mountain: closed forest, then thinning krummholz, meadow and scree, then snow. The lines wander with the
      // ground, reach higher on gentle benches than on cliffs, and snow won't lie on the steepest faces.
      const a = this.alpine;
      const lift = e + 150 * n - 90 * smoothstep(0.7, 1.4, s);
      const above = smoothstep(a.treeline - a.blend, a.treeline + a.blend, lift);
      const thin = smoothstep(a.treeline - 4 * a.blend, a.treeline + 0.5 * a.blend, lift); // the forest opens long before it ends
      // Loose stone gathers where a face eases off below: too steep to hold soil, not steep enough to be cliff.
      if (s > 0.35 && s < bareTo && shoreW < 1) talus = smoothstep(MOUNTAIN.talus[0], MOUNTAIN.talus[1], c.talus(x, z)) * smoothstep(0.35, 0.6, s) * (1 - smoothstep(bareFrom, bareTo, s)) * (1 - shoreW) * (1 - built);
      color = mix(color, mix(COL.meadow, this.screeRgb!, smoothstep(0.3, 1, above)), above);
      const snow = smoothstep(a.snowline - a.blend, a.snowline + a.blend, e + 190 * n) * (1 - 0.85 * smoothstep(1.05, 1.6, s));
      color = mix(color, this.snowRgb!, snow);
      density *= (1 - thin) * (1 - smoothstep(0.3, 0.75, rockW)) * (1 - 0.9 * talus);
      bare = Math.max(bare, smoothstep(0.55, 1, above));
    }
    return { color, treeDensity: clamp01(density), treeTint: tint, cover: [Math.max(bare, dw > -3 ? shoreW * 0.75 : 0), shoreW * 0.6, forestW * (1 - swampW)], talus };
  }
}

// --- palette as 0..1 rgb (parsed once from the config hex values) ---
const COL = {
  shore: hexToRgb(BIOMES.colorShore),
  meadow: hexToRgb(BIOMES.colorMeadow),
  forest: hexToRgb(BIOMES.colorForest),
  rock: hexToRgb(BIOMES.colorRock),
  swamp: hexToRgb(BIOMES.colorSwamp),
};
const TINT = {
  meadow: hexToRgb(BIOMES.tintMeadow),
  forest: hexToRgb(BIOMES.tintForest),
  swamp: hexToRgb(BIOMES.tintSwamp),
};

function hexToRgb(hex: number): Rgb {
  return [((hex >> 16) & 255) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255];
}

function mix(a: Rgb, b: Rgb, t: number): Rgb {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function smoothstep(lo: number, hi: number, x: number): number {
  const t = clamp01((x - lo) / (hi - lo || 1e-6));
  return t * t * (3 - 2 * t);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
