import * as THREE from 'three';
import { sceneScale } from '../render/realScale';
import { GROUND, MOUNTAIN, PRAIRIE, TERRAIN_TEX, WORLD3D } from '../config';
import type { World } from '../World';
import { bedrockTile, brushTile, TILE_SLOPE_RANGE, TILE_SPAN, type GroundTile } from '../world/groundTiles';
import { loadAlbedo } from './pbrTextures';
import { speciesRng } from './treeSpecies';

/**
 * The realistic ground: height-blended texture splatting over real surface normals.
 *
 * Each pixel picks between brush, bedrock, needle litter and sand. The biome weights say roughly where each
 * belongs; the tiles' own HEIGHT decides the exact edge, so moss sits in the cracks of an outcrop and shrubs
 * overlap the sand instead of everything cross-fading through a blur. A second tap of each tile at another
 * scale and angle hides the repeat. Tree shade + needle litter come from a map splatted from the real trees.
 */
export type GroundLevel = 'low' | 'high';

export interface GroundSurface {
  readonly level: GroundLevel;
  readonly shade: ForestShade;
  readonly treeline: THREE.Vector2; // distance where planted trees thin out / are all gone
}

interface Dot {
  x: number;
  z: number;
  radius: number;
}

/** What stands on the ground, as soft dots: R = trees (needle litter, contact shade), G = people (trodden yards, paths). */
export interface ForestShade {
  readonly tex: THREE.DataTexture;
  trees(list: readonly Dot[]): void;
  wear(list: readonly Dot[]): void;
  /** Fill the tree channel from a density (0..1), for maps whose trees come and go with the camera. */
  canopy(density: (x: number, z: number) => number): void;
}

type Extent = Pick<World, 'sizeX' | 'sizeZ'>;

export function createGroundSurface(world: Extent, level: GroundLevel, treeView: number): GroundSurface {
  return { level, shade: createForestShade(world), treeline: new THREE.Vector2(treeView * GROUND.canopy[0], treeView * GROUND.canopy[1]) };
}

function createForestShade(world: Extent): ForestShade {
  const perUnit = GROUND.shadeTexels / Math.max(world.sizeX, world.sizeZ);
  const w = Math.max(4, Math.round((world.sizeX * perUnit) / 4) * 4); // rows must be 4-byte aligned
  const h = Math.max(4, Math.round(world.sizeZ * perUnit));
  const data = new Uint8Array(w * h * 2);
  const tex = new THREE.DataTexture(data, w, h, THREE.RGFormat, THREE.UnsignedByteType);
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  const splat = (list: readonly Dot[], channel: 0 | 1, spread: number): void => {
    for (const t of list) {
      const cx = (t.x / world.sizeX + 0.5) * w;
      const cz = (t.z / world.sizeZ + 0.5) * h;
      const r = t.radius * spread * perUnit;
      for (let j = Math.max(0, Math.floor(cz - r)); j <= Math.min(h - 1, cz + r); j++) {
        for (let k = Math.max(0, Math.floor(cx - r)); k <= Math.min(w - 1, cx + r); k++) {
          const f = 1 - ((k + 0.5 - cx) ** 2 + (j + 0.5 - cz) ** 2) / (r * r);
          if (f <= 0) continue;
          const i = (j * w + k) * 2 + channel;
          data[i] = 255 - Math.round((255 - data[i]) * (1 - 0.85 * f)); // screen: overlapping dots deepen, never clip
        }
      }
    }
    tex.needsUpdate = true;
  };
  return {
    tex,
    trees: (list) => splat(list, 0, GROUND.shadeSpread),
    wear: (list) => splat(list, 1, 1),
    canopy: (density) => {
      for (let j = 0, i = 0; j < h; j++) for (let k = 0; k < w; k++, i += 2) data[i] = 190 * density(((k + 0.5) / w - 0.5) * world.sizeX, ((j + 0.5) / h - 0.5) * world.sizeZ);
      tex.needsUpdate = true;
    },
  };
}

/** Trodden ground for a cluster of buildings: a yard round each, and a path from it to the middle of town. */
export function yardWear(sites: readonly { x: number; z: number }[], centre: { x: number; z: number }): Dot[] {
  const dots: Dot[] = [];
  for (const s of sites) {
    dots.push({ x: s.x, z: s.z, radius: 4.2 });
    const len = Math.hypot(centre.x - s.x, centre.z - s.z);
    if (len > 45) continue; // too far to walk: a path from every city block would fan out like a starburst
    const bend = Math.sin(s.x * 1.7 + s.z) * len * 0.12;
    for (let d = 2; d < len; d += 0.8) {
      const t = d / len;
      const side = (Math.sin(t * Math.PI) * bend) / len;
      dots.push({ x: s.x + (centre.x - s.x) * t - (centre.z - s.z) * side, z: s.z + (centre.z - s.z) * t + (centre.x - s.x) * side, radius: 1.15 });
    }
  }
  return dots;
}

const tiles = new Map<string, THREE.DataTexture>();

/** Tiles don't depend on the map, so one pair serves every flight for the life of the page. */
export function tileTexture(kind: 'brush' | 'bedrock', size: number): THREE.DataTexture {
  const key = `${kind}${size}`;
  const hit = tiles.get(key);
  if (hit) return hit;
  const tile: GroundTile = (kind === 'brush' ? brushTile : bedrockTile)(size, WORLD3D.seed);
  const tex = new THREE.DataTexture(tile.data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = size > 512 ? 8 : 3; // phones pay for every extra tap
  tex.needsUpdate = true;
  tex.userData.shared = true;
  tiles.set(key, tex);
  return tex;
}

const NOISE_CELLS = 32; // noise cells across the tile
let noise: THREE.DataTexture | null = null;

/** Soft tileable noise, painted once: one read per lookup where the shader would otherwise work out twelve hashes. */
function noiseTexture(): THREE.DataTexture {
  if (noise) return noise;
  const size = 256;
  const data = new Uint8Array(size * size);
  const octave = (cells: number, seed: number): ((u: number, v: number) => number) => {
    const rnd = speciesRng(seed);
    const lattice = Float32Array.from({ length: cells * cells }, () => rnd());
    return (u, v) => {
      const x = u * cells;
      const y = v * cells;
      const x0 = Math.floor(x);
      const y0 = Math.floor(y);
      const fx = (x - x0) ** 2 * (3 - 2 * (x - x0));
      const fy = (y - y0) ** 2 * (3 - 2 * (y - y0));
      const at = (i: number, j: number): number => lattice[((y0 + j) % cells) * cells + ((x0 + i) % cells)];
      return (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy;
    };
  };
  const a = octave(NOISE_CELLS, 0x51a7);
  const b = octave(Math.round(NOISE_CELLS * 2.3), 0x51a8);
  const c = octave(Math.round(NOISE_CELLS * 4.7), 0x51a9);
  for (let j = 0, i = 0; j < size; j++) for (let k = 0; k < size; k++, i++) data[i] = 255 * (a(k / size, j / size) * 0.6 + b(k / size, j / size) * 0.3 + c(k / size, j / size) * 0.1);
  noise = new THREE.DataTexture(data, size, size, THREE.RedFormat, THREE.UnsignedByteType);
  noise.wrapS = noise.wrapT = THREE.RepeatWrapping;
  noise.magFilter = THREE.LinearFilter;
  noise.minFilter = THREE.LinearMipmapLinearFilter;
  noise.generateMipmaps = true;
  noise.needsUpdate = true;
  noise.userData.shared = true;
  return noise;
}

/** The terrain shader's `fbm2`, read from the tile. */
export const NOISE_FBM = /* glsl */ `uniform sampler2D uNoise;
        float fbm2(vec2 p){ return texture2D(uNoise, p * ${(1 / NOISE_CELLS).toFixed(5)}).r; }`;

export function groundUniforms(g: GroundSurface, world: { sizeX: number; sizeZ: number; hasSnow: boolean; paved?: boolean }): Record<string, THREE.IUniform> {
  const col = (hex: number): THREE.IUniform => ({ value: new THREE.Color(hex) }); // sRGB hex → linear
  const size = GROUND.tileTexels[g.level];
  return {
    uBrush: { value: tileTexture('brush', size.brush) },
    uBedrock: { value: tileTexture('bedrock', size.bedrock) },
    uNoise: { value: noiseTexture() },
    uShade: { value: g.shade.tex },
    uTreeline: { value: g.treeline },
    uShadeInv: { value: new THREE.Vector2(1 / world.sizeX, 1 / world.sizeZ) },
    uLitterTex: { value: loadAlbedo(TERRAIN_TEX.litter, g.level === 'high' ? 8 : 2) },
    uGrainTex: { value: loadAlbedo(TERRAIN_TEX.rock, g.level === 'high' ? 8 : 2) },
    uGrassA: col(GROUND.grassA),
    uGrassB: col(GROUND.grassB),
    uShrubA: col(GROUND.shrubA),
    uShrubB: col(GROUND.shrubB),
    uRockA: col(GROUND.rockA),
    uRockB: col(GROUND.rockB),
    uLichen: col(GROUND.lichen),
    uSand: col(GROUND.sand),
    uSnow: col(GROUND.snow),
    uCobble: col(MOUNTAIN.bank.cobble),
    uSnowOn: { value: world.hasSnow ? 1 : 0 },
    uPavedOn: { value: world.paved ? 1 : 0 },
    uCrops: { value: PRAIRIE.crops.map((c) => new THREE.Color(c)) },
    uPrairieGrass: col(PRAIRIE.grass),
    uGrid: col(PRAIRIE.grid),
  };
}

export const GROUND_PARS = /* glsl */ `
uniform sampler2D uBrush, uBedrock, uShade, uLitterTex, uGrainTex;
uniform vec2 uShadeInv, uTreeline;
uniform vec3 uGrassA, uGrassB, uShrubA, uShrubB, uRockA, uRockB, uLichen, uSand, uSnow, uCobble;
uniform vec3 uCrops[${PRAIRIE.crops.length}];
uniform vec3 uPrairieGrass, uGrid;
uniform float uSnowOn;
uniform float uPavedOn;
varying vec4 vCover;
vec2 tileSlope(vec4 t){ return (t.rg - 0.5) * ${(TILE_SLOPE_RANGE * 2).toFixed(1)}; }`;

/** Runs with `terrN` (unit surface normal), `vTerrWorld`, `vCover` and the biome `diffuseColor` in scope. */
export function groundBody(level: GroundLevel): string {
  const high = level === 'high';
  const f = (v: number): string => v.toFixed(4);
  const field = sceneScale().fields;
  return /* glsl */ `
  vec2 gp = vTerrWorld.xz;
  float slope = 1.0 - clamp(terrN.y, 0.0, 1.0);
  float macro = fbm2(gp * 0.021);
  float ragged = fbm2(gp * 0.11 + 5.0);
  float macro2 = fbm2(gp * 0.0063 + 17.0);

  // Second octave of each tile: 2.7x larger and turned, so the 40-unit repeat never lines up with itself.
  mat2 turn = mat2(0.8, 0.6, -0.6, 0.8);
  vec4 b1 = texture2D(uBrush, gp * ${f(1 / TILE_SPAN)});
  vec4 r1 = texture2D(uBedrock, gp * ${f(1 / TILE_SPAN)});
  vec4 b2 = texture2D(uBrush, turn * gp * ${f(1 / (TILE_SPAN * 2.7))} + 0.37);
  vec4 r2 = texture2D(uBedrock, turn * gp * ${f(1 / (TILE_SPAN * 2.7))} + 0.61);
  vec2 bSlope = tileSlope(b1) + 0.35 * (tileSlope(b2) * turn);
  vec2 rSlope = tileSlope(r1) + 0.8 * (tileSlope(r2) * turn);
  float bh = b1.b * 0.8 + b2.b * 0.2;
  float rh = r1.b * 0.55 + r2.b * 0.45;
  ${
    high
      ? /* glsl */ `
  // Cliffs: project the bedrock from the side too, or it smears down the face.
  float side = smoothstep(0.35, 0.7, slope);
  float faceX = smoothstep(0.35, 0.65, abs(terrN.x) / max(abs(terrN.x) + abs(terrN.z), 1e-3));
  vec4 r3 = mix(texture2D(uBedrock, vTerrWorld.xy * ${f(1 / TILE_SPAN)}), texture2D(uBedrock, vTerrWorld.zy * ${f(1 / TILE_SPAN)}), faceX);
  rh = mix(rh, r3.b, side);
  rSlope = mix(rSlope, tileSlope(r3), side);`
      : ''
  }

  // Height-blend: the biome weight proposes, the surface height decides.
  float scree = 0.0;
  float rib = 0.0;
  float strata = 0.5;
  if (uSnowOn > 0.5) {
    // Noise drawn on the face itself, long down it and narrow across: rock comes out in ribs with green chutes between.
    float facing = smoothstep(0.35, 0.65, abs(terrN.x) / max(abs(terrN.x) + abs(terrN.z), 1e-3));
    vec3 q = vTerrWorld;
    rib = mix(fbm2(vec2(q.x * 0.085, q.y * 0.017)), fbm2(vec2(q.z * 0.085, q.y * 0.017) + 9.0), facing)${high ? ` * 0.65
        + mix(fbm2(vec2(q.x * 0.31, q.y * 0.07)), fbm2(vec2(q.z * 0.31, q.y * 0.07) + 4.0), facing) * 0.35` : ''};
    // Beds of rock: level bands, tilted and bent a little, each its own shade.
    float bed = q.y * 0.16 + (q.x + q.z) * 0.018 + macro2 * 7.0 + rib * 1.2;
    strata = mix(h21(vec2(floor(bed), 3.0)), h21(vec2(floor(bed) + 1.0, 3.0)), smoothstep(0.75, 1.0, fract(bed)));
    scree = vCover.w < 0.4 ? smoothstep(0.3, 0.62, vCover.w * ${(1 / 0.36).toFixed(2)} + (rib - 0.5) * 0.9 + (ragged - 0.5) * 0.25) : 0.0;
  }
  float rockW = clamp(max(vCover.x, smoothstep(0.16, 0.34, slope - 0.3 * vCover.w - 0.25 * uSnowOn)), 0.0, 1.0);
  float rock = uSnowOn > 0.5
    ? smoothstep(0.42, 0.58, max(vCover.x - vCover.y * 1.25, 0.0) + (rib - 0.5) * 1.3 + (rh - 0.5) * 0.3 - (bh - 0.3) * 0.15)
    : smoothstep(0.44, 0.56, rockW + (rh - 0.5) * 0.7 - (bh - 0.3) * 0.35 + (macro - 0.5) * 0.45 + (ragged - 0.5) * 0.6);
  scree *= 1.0 - rock;
  float sand = smoothstep(0.42, 0.58, vCover.y - (bh - 0.25) * 0.6 + (macro - 0.5) * 0.25) * (1.0 - rock);
  vec2 tread = texture2D(uShade, gp * uShadeInv + 0.5).rg;
  float shade = tread.r;
  float worn = smoothstep(0.3, 0.75, tread.g + (ragged - 0.5) * 0.7) * (1.0 - rock);
  float shrub = smoothstep(0.24, 0.4, bh);

  // Brush: dry or lush grass, darker shrubs over it, each plant its own shade.
  vec3 grass = mix(uGrassA, uGrassB, clamp(macro2 * 1.5 - 0.35 + (b1.a - 0.5) * 0.5, 0.0, 1.0));
  vec3 bush = mix(uShrubA, uShrubB, clamp(b1.a * 0.8 + (macro - 0.5) * 0.7, 0.0, 1.0));
  vec3 veg = mix(grass, bush, shrub * mix(0.75, 1.0, vCover.z));
  veg *= mix(1.0, 0.72, vCover.z);
  // Keep the map's own colour story (autumn stands, muskeg, lush and dry districts) as a hue shift.
  float biomeL = max(dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114)), 1e-3);
  veg *= mix(vec3(1.0), clamp(diffuseColor.rgb / biomeL, 0.0, 2.2), ${f(GROUND.biomeHue)});
  veg *= mix(0.42, 1.18, smoothstep(0.05, 0.75, bh)); // deep gaps between plants are dark

  // Prairie: the survey grid of fields, each one crop with its own row direction, gravel roads between them.
  float farm = 0.0;
  vec2 rowSlope = vec2(0.0);
  if (vCover.w > 0.01 && uPavedOn < 0.5) {
    vec2 field = gp / vec2(${f(field[0])}, ${f(field[1])});
    vec2 id = floor(field);
    float split = step(0.55, h21(id + 3.7)); // some fields are worked as two halves
    vec2 local = fract(field);
    id.x += split * step(0.5, local.x) * 0.5;
    float pick = h21(id * 1.37 + 9.1);
    vec3 crop = uCrops[int(floor(pick * ${f(PRAIRIE.crops.length - 0.01)}))];
    float along = step(0.5, h21(id + 21.3));
    float across = mix(gp.x, gp.y, along);
    float wide = fwidth(across) * ${f(1 / PRAIRIE.rowSpacing)};
    float row = sin(across * ${f(6.2831853 / PRAIRIE.rowSpacing)}) * (1.0 - smoothstep(0.25, 0.7, wide));
    float swath = sin(across * ${f(6.2831853 / (PRAIRIE.rowSpacing * 6))}); // the wider passes of a combine
    crop *= 1.0 + 0.13 * row + 0.03 * swath + (macro - 0.5) * 0.4 + (b1.b - 0.4) * 0.35;
    vec2 edge = (0.5 - abs(local - 0.5)) * vec2(${f(field[0])}, ${f(field[1])});
    float rim = min(edge.x, edge.y) + (ragged - 0.5) * 0.8;
    farm = smoothstep(0.35, 0.75, vCover.w + (macro - 0.5) * 0.3) * (1.0 - smoothstep(${f(PRAIRIE.maxSlope * 0.05)}, ${f(PRAIRIE.maxSlope * 0.16)}, slope)) * (1.0 - smoothstep(0.02, 0.15, vCover.y));
    vec3 steppe = uPrairieGrass * mix(0.75, 1.15, macro) * mix(0.8, 1.1, b1.a) * mix(0.7, 1.1, smoothstep(0.05, 0.6, bh));
    vec3 land = mix(steppe, crop, farm * smoothstep(1.3, 2.0, rim));
    land = mix(land, uGrid * mix(0.85, 1.1, ragged), farm * (1.0 - smoothstep(0.55, 0.9, rim)));
    veg = mix(veg, land, smoothstep(0.1, 0.6, vCover.w));
    farm *= smoothstep(1.3, 2.0, rim);
    rowSlope = mix(vec2(1.0, 0.0), vec2(0.0, 1.0), along) * cos(across * ${f(6.2831853 / PRAIRIE.rowSpacing)}) * 0.22 * farm * (1.0 - smoothstep(0.25, 0.7, wide));
  }

  // Yards and footpaths: mown grass at the edge, bare packed earth where people walk.
  veg = mix(veg, uGrassB * mix(0.8, 1.15, b1.a) , smoothstep(0.05, 0.4, tread.g) * 0.8);
  veg = mix(veg, uSand * vec3(0.62, 0.55, 0.47) * mix(0.75, 1.2, macro), worn * 0.9);

  // Between city buildings: concrete slabs and patched asphalt.
  float paved = uPavedOn * smoothstep(0.42, 0.62, vCover.w + (ragged - 0.5) * 0.12);
  if (paved > 0.0) {
    vec2 slab = abs(fract(gp * 0.42) - 0.5);
    float seam = smoothstep(0.47, 0.5, max(slab.x, slab.y)) * (1.0 - smoothstep(0.15, 0.5, fwidth(gp.x) * 0.42));
    vec3 pavement = mix(vec3(0.16, 0.158, 0.152), vec3(0.27, 0.262, 0.248), h21(floor(gp * 0.055) + 2.0) * 0.6 + macro * 0.5) * (0.9 + 0.2 * b1.a) * (1.0 - 0.25 * seam);
    veg = mix(veg, pavement, paved);
  }

  // Under the trees: needle litter and moss.
  vec3 litter = texture2D(uLitterTex, gp * 0.16).rgb * mix(0.55, 0.9, macro);
  veg = mix(veg, litter * vec3(0.62, 0.72, 0.5), shade * (1.0 - 0.6 * shrub) * 0.75);

  // Bedrock: grey to rust-stained granite, pale lichen on the tops, dark seams.
  float grain = dot(texture2D(uGrainTex, gp * ${high ? '0.13' : '0.09'}).rgb, vec3(0.333)) / 0.17;
  vec3 stone = mix(uRockA, uRockB, clamp(r1.a * 0.9 + (macro2 - 0.5) * 0.8, 0.0, 1.0));
  stone = mix(stone, uLichen, smoothstep(0.52, 0.68, r2.a + (macro - 0.5) * 0.4) * smoothstep(0.4, 0.6, rh) * 0.6);
  stone *= mix(0.4, 1.12, smoothstep(0.15, 0.55, rh)) * mix(1.0, clamp(grain, 0.4, 1.7), 0.55);

  if (uSnowOn > 0.5) stone *= mix(0.86, 1.08, strata) * mix(0.5, 1.12, smoothstep(0.3, 0.55, rib));

  // Forest too far away for trees: dark crowns and darker gaps, coarse enough not to shimmer.
  float woods = vCover.z * smoothstep(uTreeline.x, uTreeline.y, distance(vTerrWorld, cameraPosition));
  if (woods > 0.0) {
    float crowns = vnoise(gp * 0.14) * 0.6 + vnoise(gp * 0.05 + 3.1) * 0.4;
    vec3 stand = mix(vec3(0.016, 0.028, 0.013), vec3(0.085, 0.115, 0.042), smoothstep(0.25, 0.8, crowns)) * mix(0.8, 1.25, macro);
    stand = mix(stand, stand * vec3(1.9, 1.35, 0.7), smoothstep(0.62, 0.78, ragged) * (1.0 - uSnowOn)); // birch and aspen among the spruce
    veg = mix(veg, stand, woods * smoothstep(0.18, 0.4, vCover.z + (ragged - 0.5) * 0.3));
  }

  vec3 beach = uSand * mix(0.8, 1.12, macro) * mix(1.0, clamp(grain, 0.5, 1.5), 0.4);

  vec3 surf = mix(mix(veg, beach, sand), stone, rock);
  if (uSnowOn > 0.5) {
    // Lakeshores up here are cobbles, dark where the water has just been.
    vec4 r4 = ${high ? `texture2D(uBedrock, turn * gp * ${f(9.5 / TILE_SPAN)})` : 'r1'};
    vec3 cobble = uCobble * mix(0.6, 1.2, smoothstep(0.15, 0.8, r4.b * 0.6 + b2.b * 0.4)) * mix(0.75, 1.15, macro) * mix(1.0, clamp(grain, 0.5, 1.5), 0.5) * mix(0.85, 1.15, r1.a);
    float shoreline = smoothstep(0.26, 0.42, vCover.y + (ragged - 0.5) * 0.5 + (r4.b - bh) * 0.25);
    surf = mix(surf, cobble * mix(1.0, 0.55, smoothstep(0.5, 0.6, vCover.y + (ragged - 0.5) * 0.08)), shoreline);
    // Fallen stone: grey rubble in tongues, finer and greener toward its edges.
    surf = mix(surf, mix(uRockA, uRockB, 0.35) * mix(0.35, 1.15, r4.b) * mix(0.8, 1.1, rib), scree * (1.0 - shoreline));
    rock = max(rock, max(shoreline, scree) * 0.6);
  }
  // Snow (alpine maps only) keeps the biome's own white, lying in the hollows first.
  float snow = smoothstep(0.62, 0.8, biomeL + (0.5 - rh) * 0.25) * uSnowOn * (1.0 - smoothstep(0.08, 0.25, vCover.y)); // pale sand is as bright as snow
  surf = mix(surf, uSnow, snow);
  surf *= 1.0 - 0.5 * shade * (1.0 - rock); // contact shade under crowns

  vec2 fine = mix(mix(bSlope * ${f(GROUND.brushRelief)} * (1.0 - 0.85 * smoothstep(0.05, 0.4, tread.g)) * (1.0 - 0.8 * farm) * (1.0 - 0.95 * paved) + rowSlope, bSlope * 0.12, sand), rSlope * ${f(GROUND.rockRelief)}, rock) * (1.0 - 0.7 * snow);
  terrN = normalize(vec3(terrN.x / max(terrN.y, 0.2) - fine.x, 1.0, terrN.z / max(terrN.y, 0.2) - fine.y));
  normal = normalize((viewMatrix * vec4(terrN, 0.0)).xyz);
  diffuseColor.rgb = surf;
  roughnessFactor = mix(0.97, 0.82, rock);
  float dh = 0.5;`;
}
