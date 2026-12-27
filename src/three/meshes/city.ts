import * as THREE from 'three';
import type { World } from '../World';
import { CITY } from '../config';
import { KIND, roofPlant, type CityBuilding, type CityData, type CityDeck } from '../maps/cityData';
import type { CitySolids } from '../sim/CitySolids';
import type { FrameContext } from '../render/FrameContext';
import { TileStream } from '../render/TileStream';
import { createVancouverLandmarks } from './cityLandmarks';
import { mkRng } from './buildingKit';

/**
 * A real city: every building raised from its true outline to its true height, loaded in tiles around the player.
 * Close by, everything stands; further out only what still shows at that distance, so the skyline reaches the horizon
 * for a few thousand triangles. One material draws it all: windows are worked out per pixel, not modelled.
 */
export function createCity(world: World, city: Pick<CityData, 'buildings' | 'decks'>, solids: CitySolids, scene: THREE.Scene, frame: FrameContext): { update(x: number, z: number, budgetMs: number): boolean; readonly filled: number } {
  const size = CITY.tile;
  const half = Math.ceil(world.raster!.half / size) * size;
  const n = Math.round((half * 2) / size);
  const byTile = new Map<number, CityBuilding[]>();
  const cellOf = (x: number, z: number): number => Math.floor((z + half) / size) * n + Math.floor((x + half) / size);
  for (const b of city.buildings) {
    const k = cellOf(b.x, b.z);
    const list = byTile.get(k);
    if (list) list.push(b);
    else byTile.set(k, [b]);
  }
  const material = facadeMaterial(frame);
  scene.add(createVancouverLandmarks(world, city, solids));
  const decks = deckMesh(city.decks, world, solids);
  if (decks) scene.add(decks);

  const stream = new TileStream<THREE.Object3D>({
    size,
    half,
    lodAt: (d) => CITY.lods.findIndex((l) => d < l.within),
    *make(cx, cz, lod) {
      const group = new THREE.Group();
      group.name = 'city';
      const out = new Walls(cx, cz);
      let since = 0;
      for (const b of byTile.get(cellOf(cx, cz)) ?? []) {
        if (b.height < CITY.lods[lod].tallest) continue;
        out.add(b, Math.max(world.groundHeightAt(b.x, b.z), (world.waterLevelAt(b.x, b.z) ?? -Infinity) + CITY.pier), lod); // piers stand clear of the tide
        if (++since % 2 === 0) yield;
      }
      const mesh = yield* out.build(material);
      if (mesh) {
        mesh.position.set(cx, 0, cz);
        mesh.castShadow = lod === 0;
        mesh.receiveShadow = true;
        group.add(mesh);
      }
      return group;
    },
    show: (g) => scene.add(g),
    drop: (g) => {
      scene.remove(g);
      g.traverse((m) => m instanceof THREE.Mesh && m.geometry.dispose());
    },
  });
  return {
    update: (x, z, ms) => stream.update(x, z, ms),
    get filled() {
      return stream.filled;
    },
  };
}

/** Collects walls and roofs into one mesh. `facade` holds what the shader needs: kind, seed, and whether this is a roof. */
class Walls {
  private readonly pos: number[] = [];
  private readonly nrm: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly facade: number[] = [];
  private readonly index: number[] = [];

  constructor(private readonly cx: number, private readonly cz: number) {}

  add(b: CityBuilding, ground: number, lod: number): void {
    const rnd = mkRng(Math.round(b.x * 7) * 73856093 ^ Math.round(b.z * 7) * 19349663);
    const seed = Math.floor(rnd() * 255);
    const tints = CITY.walls[b.kind];
    const wall = new THREE.Color(tints[Math.floor(rnd() * tints.length)]);
    const v = 0.9 + rnd() * 0.2;
    const n = b.pts.length / 2;
    const bottom = b.base > 0 ? ground + b.base : ground - 3;
    const top = ground + b.height;
    let area = 0;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      area += b.pts[i * 2] * b.pts[j * 2 + 1] - b.pts[j * 2] * b.pts[i * 2 + 1];
    }
    const turn = area > 0 ? 1 : -1;
    let along = 0;
    for (let i = 0; i < n; i++) {
      const a = turn > 0 ? i : n - 1 - i;
      const c = turn > 0 ? (i + 1) % n : (n - 2 - i + n) % n;
      const [ax, az, bx, bz] = [b.pts[a * 2], b.pts[a * 2 + 1], b.pts[c * 2], b.pts[c * 2 + 1]];
      const len = Math.hypot(bx - ax, bz - az);
      if (len < 0.05) continue;
      const nx = (bz - az) / len;
      const nz = -(bx - ax) / len;
      const q = this.pos.length / 3;
      // Whole window bays per wall, so no window is cut in half at a corner.
      const bays = Math.max(1, Math.round(len / CITY.bay));
      for (const [x, z, y, u] of [[ax, az, bottom, 0], [bx, bz, bottom, bays], [bx, bz, top, bays], [ax, az, top, 0]]) {
        this.vertex(x, y, z, nx, 0, nz, u + along, y - ground, wall, v, b.kind, seed, 0);
      }
      this.index.push(q, q + 2, q + 1, q, q + 3, q + 2);
      along += bays;
    }
    const roofs = b.kind === KIND.house ? CITY.houseRoofs : CITY.flatRoofs;
    const roof = new THREE.Color(roofs[Math.floor(rnd() * roofs.length)]);
    if (b.kind === KIND.house && n === 4 && lod === 0) return this.hip(b, top, roof, v, seed);
    const outline = Array.from({ length: n }, (_, i) => new THREE.Vector2(b.pts[i * 2], b.pts[i * 2 + 1]));
    const q = this.pos.length / 3;
    for (const p of outline) this.vertex(p.x, top, p.y, 0, 1, 0, p.x, p.y, roof, v, b.kind, seed, 255);
    for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(outline, [])) {
      const [A, B, C] = [outline[i], outline[j], outline[k]];
      const up = (B.x - A.x) * (C.y - A.y) - (B.y - A.y) * (C.x - A.x) < 0;
      this.index.push(q + i, q + (up ? j : k), q + (up ? k : j));
    }
    if (lod === 0) this.plant(b, top, seed);
  }

  /** Lift and cooling housing on a tower's roof. */
  private plant(b: CityBuilding, top: number, seed: number): void {
    const p = roofPlant(b);
    if (!p) return;
    const h = p.tall;
    const corner = (i: number, k: number): [number, number] => [p.x + p.ux * p.along * i - p.uz * p.across * k, p.z + p.uz * p.along * i + p.ux * p.across * k];
    const tint = new THREE.Color(CITY.flatRoofs[0]);
    const ring = [corner(-1, -1), corner(1, -1), corner(1, 1), corner(-1, 1)];
    ring.forEach(([x, z], i) => {
      const [x2, z2] = ring[(i + 1) % 4];
      const l = Math.hypot(x2 - x, z2 - z);
      const q = this.pos.length / 3;
      for (const [px, pz, py] of [[x, z, top], [x2, z2, top], [x2, z2, top + h], [x, z, top + h]]) this.vertex(px, py, pz, (z2 - z) / l, 0, -(x2 - x) / l, px, py, tint, 1, KIND.hall, seed, 255);
      this.index.push(q, q + 2, q + 1, q, q + 3, q + 2);
    });
    const q = this.pos.length / 3;
    for (const [x, z] of ring) this.vertex(x, top + h, z, 0, 1, 0, x, z, tint, 1.1, KIND.hall, seed, 255);
    this.index.push(q, q + 2, q + 1, q, q + 3, q + 2);
  }

  /** A house roof sloping up to a ridge along its long side. */
  private hip(b: CityBuilding, top: number, roof: THREE.Color, v: number, seed: number): void {
    const P = (i: number): [number, number] => [b.pts[(i % 4) * 2], b.pts[(i % 4) * 2 + 1]];
    const side = (i: number): number => Math.hypot(P(i + 1)[0] - P(i)[0], P(i + 1)[1] - P(i)[1]);
    const o = side(0) >= side(1) ? 0 : 1; // corners o→o+1 is a long side
    const [long, short] = [side(o), side(o + 1)];
    const mid = (i: number): [number, number] => [(P(i)[0] + P(i + 1)[0]) / 2, (P(i)[1] + P(i + 1)[1]) / 2];
    const inset = Math.min(0.5, (0.35 * short) / long);
    const [m1, m2] = [mid(o + 1), mid(o + 3)];
    const R1: [number, number] = [m1[0] + (m2[0] - m1[0]) * inset, m1[1] + (m2[1] - m1[1]) * inset];
    const R2: [number, number] = [m2[0] + (m1[0] - m2[0]) * inset, m2[1] + (m1[1] - m2[1]) * inset];
    const y = top + short * 0.3;
    const face = (list: [number, number, number][]): void => {
      const [A, B, C] = list.map((p) => new THREE.Vector3(...p));
      const nrm = B.clone().sub(A).cross(C.clone().sub(A)).normalize();
      if (nrm.y < 0) {
        list.reverse();
        nrm.negate();
      }
      const q = this.pos.length / 3;
      for (const [x, py, z] of list) this.vertex(x, py, z, nrm.x, nrm.y, nrm.z, x, z, roof, v, b.kind, seed, 255);
      for (let i = 2; i < list.length; i++) this.index.push(q, q + i - 1, q + i);
    };
    const e = (i: number): [number, number, number] => [P(o + i)[0], top - 0.1, P(o + i)[1]];
    const r1: [number, number, number] = [R1[0], y, R1[1]];
    const r2: [number, number, number] = [R2[0], y, R2[1]];
    face([e(0), e(1), r1, r2]);
    face([e(2), e(3), r2, r1]);
    face([e(1), e(2), r1]);
    face([e(3), e(0), r2]);
  }

  private vertex(x: number, y: number, z: number, nx: number, ny: number, nz: number, u: number, w: number, c: THREE.Color, k: number, kind: number, seed: number, roof: number): void {
    this.pos.push(x - this.cx, y, z - this.cz);
    this.nrm.push(nx, ny, nz);
    this.uv.push(u, w);
    this.col.push(c.r * k, c.g * k, c.b * k);
    this.facade.push(kind, seed, roof, 0);
  }

  /** A pause between the steps: turning a downtown tile into one mesh at once would cost a phone a whole frame. */
  *build(material: THREE.Material): Generator<void, THREE.Mesh | null, void> {
    if (!this.index.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    yield;
    geo.setAttribute('normal', new THREE.BufferAttribute(Int8Array.from(this.nrm, (v) => Math.round(v * 127)), 3, true));
    yield;
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    geo.setAttribute('color', new THREE.BufferAttribute(Uint8Array.from(this.col, (v) => Math.min(255, Math.round(v * 255))), 3, true));
    yield;
    geo.setAttribute('facade', new THREE.BufferAttribute(Uint8Array.from(this.facade), 4));
    geo.setIndex(this.index);
    yield;
    geo.computeBoundingSphere();
    return new THREE.Mesh(geo, material);
  }
}

/** Walls with windows worked out per pixel: glass curtain, concrete with balconies, brick with set windows. */
function facadeMaterial(frame: FrameContext): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 });
  m.onBeforeCompile = (s) => {
    s.uniforms.uSunDir = frame.uSunDir;
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 facade;\nvarying vec4 vFacade;\nvarying vec2 vWall;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvFacade = facade;\nvWall = uv;')
      .replace('#include <common>', '#include <common>\n#define USE_WALL_UV')
      .replace('void main() {', 'void main() {');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */ `#include <common>
uniform vec3 uSunDir;
varying vec4 vFacade;
varying vec2 vWall;
float cityHash(vec3 p) { p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yzx + 33.33); return fract((p.x + p.y) * p.z); }
// How much of this pixel lies inside [lo, hi] of a repeating unit cell: exact at any distance, so windows never shimmer.
float cityBand(float x, float w, float lo, float hi) {
  float a = x - 0.5 * w, b = x + 0.5 * w;
  float A = floor(a) * (hi - lo) + clamp(fract(a) - lo, 0.0, hi - lo);
  float B = floor(b) * (hi - lo) + clamp(fract(b) - lo, 0.0, hi - lo);
  return clamp((B - A) / max(w, 1e-4), 0.0, 1.0);
}`)
      .replace('#include <roughnessmap_fragment>', /* glsl */ `#include <roughnessmap_fragment>
float cityGlass = 0.0;
float cityLit = 0.0;
if (vFacade.z < 128.0) {
  float kind = floor(vFacade.x + 0.5);
  float seed = floor(vFacade.y + 0.5);
  vec2 cell = vec2(vWall.x, vWall.y / ${CITY.storey.toFixed(3)});
  vec2 w = max(fwidth(cell), vec2(1e-4));
  vec2 lo = vec2(0.03, 0.12), hi = vec2(0.97, 1.0);                               // glass curtain wall
  if (kind > 0.5) { lo = vec2(0.12, 0.3); hi = vec2(0.88, 0.88); }                // concrete
  if (kind > 1.5) { lo = vec2(0.24, 0.3); hi = vec2(0.76, 0.82); }                // brick
  if (kind > 2.5) { lo = vec2(0.3, 0.32); hi = vec2(0.62, 0.74); }                // house
  if (kind > 3.5) { lo = vec2(0.05, 0.62); hi = vec2(0.95, 0.9); }                // hall
  if (kind > 0.5 && kind < 1.5 && mod(seed, 3.0) < 0.5) { lo.x = 0.0; hi.x = 1.0; } // ribbon windows
  cityGlass = cityBand(cell.x, w.x, lo.x, hi.x) * cityBand(cell.y, w.y, lo.y, hi.y);
  float far = clamp(max(w.x, w.y) * 1.4, 0.0, 1.0);
  float room = cityHash(vec3(floor(cell), seed));
  // Panes differ a little: blinds, curtains, dark rooms.
  vec3 pane = mix(vec3(0.045, 0.07, 0.085), vec3(0.16, 0.18, 0.18), mix(step(0.72, room) * 0.8, 0.22, far));
  if (kind < 0.5) pane = mix(pane, diffuseColor.rgb * vec3(0.4, 0.36, 0.32), 0.65); // the mirrored sky brings its own blue
  if (kind > 0.5) pane = mix(pane, diffuseColor.rgb * 0.5, 0.25 + 0.3 * far);
  // The condo towers this city is known for: green glass between pale floor slabs.
  float pale = kind < 0.5 && mod(seed, 5.0) > 1.5 ? 1.0 : 0.0;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.63, 0.61), pale);
  diffuseColor.rgb = mix(diffuseColor.rgb, pane, cityGlass);
  diffuseColor.rgb *= 0.92 + 0.16 * cityHash(vec3(floor(cell.y / 7.0), seed, 1.0));
  roughnessFactor = mix(roughnessFactor, 0.55, cityGlass);
  float night = 1.0 - smoothstep(-0.02, 0.24, uSunDir.y);
  vec2 in01 = fract(cell);
  // Rooms, not lamps: each its own brightness, brightest under the ceiling, some behind blinds. Whole dark floors in between.
  float lamp = cityHash(vec3(floor(cell) + 7.0, seed));
  float busy = 0.5 + 0.28 * cityHash(vec3(floor(cell.y), seed, 2.0));
  float glow = step(busy + 0.06, lamp) * (0.25 + 0.75 * fract(lamp * 57.0)) * (0.35 + 0.65 * in01.y) * (0.75 + 0.25 * step(0.4, fract(lamp * 13.0 + in01.x)));
  cityLit = cityGlass * night * mix(glow, 0.13, far);
} else {
  diffuseColor.rgb *= 0.86 + 0.24 * cityHash(vec3(floor(vWall * 0.7), 3.0));
}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
if (cityGlass > 0.0) {
  // What the glass mirrors: sky above, the street and the towers opposite below. Each pane sits a hair off true.
  vec3 ray = inverseTransformDirection(reflect(-normalize(vViewPosition), normal), viewMatrix);
  float up = ray.y + (cityHash(vec3(floor(vWall.x), floor(vWall.y / ${CITY.storey.toFixed(3)}), 5.0)) - 0.5) * 0.12;
  vec3 mirrored = mix(fogColor * vec3(0.95, 0.98, 1.0), fogColor * vec3(0.42, 0.56, 0.78), smoothstep(0.0, 0.7, up));
  mirrored = mix(fogColor * vec3(0.2, 0.21, 0.22), mirrored, smoothstep(-0.16, 0.05, up));
  float grazing = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 4.0);
  totalEmissiveRadiance += mirrored * cityGlass * (vFacade.x < 0.5 ? 0.3 + 0.6 * grazing : 0.1 + 0.5 * grazing);
}
totalEmissiveRadiance += cityLit * mix(vec3(1.0, 0.72, 0.4), vec3(0.9, 0.95, 1.0), step(0.8, fract(vFacade.y * 0.37))) * ${CITY.windowLight.toFixed(2)};`);
  };
  m.customProgramCacheKey = () => 'city-facade';
  return m;
}

/** Bridges and viaducts: road surface, edge beams, parapet, and piers down to the ground or the water. */
function deckMesh(decks: readonly CityDeck[], world: World, solids: CitySolids): THREE.Mesh | null {
  const pos: number[] = [];
  const col: number[] = [];
  const road = new THREE.Color(CITY.deckRoad);
  const side = new THREE.Color(CITY.deckSide);
  const quad = (a: number[], b: number[], c: number[], d: number[], k: THREE.Color): void => {
    for (const p of [a, b, c, a, c, d]) {
      pos.push(...p);
      col.push(k.r, k.g, k.b);
    }
  };
  for (const d of decks) {
    const lions = /Lions Gate/.test(d.name);
    const n = d.pts.length / 3;
    const p = (i: number): THREE.Vector3 => new THREE.Vector3(d.pts[i * 3], d.pts[i * 3 + 1], d.pts[i * 3 + 2]);
    const across = Array.from({ length: n }, (_, i) => {
      const t = p(Math.min(n - 1, i + 1)).sub(p(Math.max(0, i - 1)));
      const l = Math.hypot(t.x, t.z) || 1;
      return [-t.z / l, t.x / l];
    });
    const at = (i: number, s: number, dy: number): number[] => [d.pts[i * 3] + across[i][0] * d.w * s, d.pts[i * 3 + 1] + dy, d.pts[i * 3 + 2] + across[i][1] * d.w * s];
    let since = 20;
    for (let i = 1; i < n; i++) {
      quad(at(i - 1, -1, 0), at(i - 1, 1, 0), at(i, 1, 0), at(i, -1, 0), road);
      for (const s of [-1, 1]) {
        quad(at(i - 1, s, -1.8), at(i, s, -1.8), at(i, s, 0.9), at(i - 1, s, 0.9), side);
        quad(at(i - 1, s * 0.96, 0.9), at(i, s * 0.96, 0.9), at(i, s * 0.96, 0), at(i - 1, s * 0.96, 0), side);
      }
      quad(at(i - 1, 1, -1.8), at(i - 1, -1, -1.8), at(i, -1, -1.8), at(i, 1, -1.8), side);
      since += p(i).distanceTo(p(i - 1));
      const c = p(i);
      const ground = world.groundHeightAt(c.x, c.z);
      if (since > 34 && c.y - ground > 5 && !(lions && world.isOverWater(c.x, c.z))) {
        since = 0;
        for (const s of [-0.6, 0.6]) {
          const [x, z] = [c.x + across[i][0] * d.w * s, c.z + across[i][1] * d.w * s];
          solids.box(x, z, 0.8, 0.8, 0, ground - 1, c.y - 1.7);
          for (let f = 0; f < 4; f++) {
            const o = [[-0.8, -0.8], [0.8, -0.8], [0.8, 0.8], [-0.8, 0.8]];
            const [a, b] = [o[f], o[(f + 1) % 4]];
            quad([x + a[0], ground - 1, z + a[1]], [x + b[0], ground - 1, z + b[1]], [x + b[0], c.y - 1.7, z + b[1]], [x + a[0], c.y - 1.7, z + a[1]], side);
          }
        }
      }
    }
  }
  if (!pos.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
  mesh.name = 'city-decks';
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
