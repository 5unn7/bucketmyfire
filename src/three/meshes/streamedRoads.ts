import * as THREE from 'three';
import type { RoadRuntime, World } from '../World';
import { GROUND, MOUNTAIN, ROADBANK, ROADS, STREAMED } from '../config';
import { tileTexture } from './groundSurface';
import { deckTopAt } from './bridges';
import { groundColour, SHADE_BASE } from './terrain';

/**
 * The roads of a baked map, cut to the ground tiles and built with them. A road lies on the ground as that tile
 * draws it, coarse triangles and all, so it never floats over a hollow the distant ground has smoothed away, and it
 * changes detail in the same frame. Across a slope it stays nearly level on an earth bank, as a real road does.
 */
export interface RoadLayer {
  readonly material: THREE.Material;
  /** The roads of the tile centred here and the banks beside them, or nothing. `drawn` is the height of that tile's own surface, `step` its triangle size. */
  make(cx: number, cz: number, step: number, drawn: (x: number, z: number) => number): Generator<void, THREE.Mesh[], void>;
}

interface P {
  x: number;
  z: number;
  dx: number; // the way the road runs here (unit)
  dz: number;
  i: number; // place along the whole road
}
interface Strip {
  line: readonly P[]; // the whole road this is a piece of
  pts: P[];
  width: number;
  paved: boolean;
}

export function createRoadLayer(world: World, size: number, half: number, ground: THREE.Material): RoadLayer {
  const n = Math.round((half * 2) / size);
  const cellOf = (x: number, z: number): number => {
    const i = Math.floor((x + half) / size);
    const j = Math.floor((z + half) / size);
    return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i;
  };
  const strips = roadTiles(world, cellOf);
  const material = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
  paintRoads(material);
  return {
    material,
    *make(cx, cz, step, drawn) {
      const list = strips.get(cellOf(cx, cz));
      // Coarse ground bends less often, so its roads need fewer cross-sections.
      return list ? yield* roadMesh(world, cx, cz, step, drawn, list.map((s) => thin(s, Math.max(1, Math.floor(step / STREAMED.roadStep / 2)))), material, ground) : [];
    },
  };
}

/** Roads cut into short pieces at tile borders (each piece keeps one point of the next, so ribbons join up). */
function roadTiles(world: World, cellOf: (x: number, z: number) => number): Map<number, Strip[]> {
  const out = new Map<number, Strip[]>();
  for (const road of world.roads) {
    let strip: Strip | null = null;
    let at = -2;
    const push = (p: P): void => {
      strip?.pts.push(p);
      const k = cellOf(p.x, p.z);
      if (k === at) return;
      at = k;
      strip = { line, pts: [p], width: road.width, paved: !!road.paved };
      if (k >= 0) out.set(k, [...(out.get(k) ?? []), strip]);
    };
    const line = roadLine(road);
    line.forEach(push);
  }
  return out;
}

/** A road's middle, with a point every few units and the way it runs at each. */
function roadLine(road: RoadRuntime): P[] {
  const all: { x: number; z: number }[] = [];
  for (let i = 1; i < road.pts.length; i++) {
    const [a, b] = [road.pts[i - 1], road.pts[i]];
    const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / STREAMED.roadStep));
    for (let s = i === 1 ? 0 : 1; s <= steps; s++) all.push({ x: a.x + ((b.x - a.x) * s) / steps, z: a.z + ((b.z - a.z) * s) / steps });
  }
  // Where one curve runs into the next, points crowd together, and a small rise between two of them reads as a step.
  const line: P[] = [];
  all.forEach((p, i) => {
    const last = line[line.length - 1];
    const near = (q: { x: number; z: number }): boolean => Math.hypot(p.x - q.x, p.z - q.z) < STREAMED.roadStep * 0.6;
    if (!last || i === all.length - 1 || (!near(last) && !near(all[all.length - 1]))) line.push({ ...p, dx: 0, dz: 0, i: line.length });
  });
  // Worked out before the road is cut up, so both sides of a tile border turn the same way.
  line.forEach((p, i) => {
    const [a, b] = [line[Math.max(0, i - 1)], line[Math.min(line.length - 1, i + 1)]];
    const len = Math.hypot(b.x - a.x, b.z - a.z) || 1;
    p.dx = (b.x - a.x) / len;
    p.dz = (b.z - a.z) / len;
  });
  return line;
}

/** Every nth point, both ends kept so ribbons still join. */
const thin = (s: Strip, every: number): Strip => (every < 2 ? s : { ...s, pts: s.pts.filter((_, i) => i % every === 0 || i === s.pts.length - 1) });

function* roadMesh(world: World, cx: number, cz: number, step: number, drawn: (x: number, z: number) => number, strips: readonly Strip[], material: THREE.Material, ground: THREE.Material): Generator<void, THREE.Mesh[], void> {
  const pos: number[] = [];
  const col: number[] = [];
  const lane: number[] = []; // across (−1..1), along, half-width in a city, kind (ROAD): for the shader
  const index: number[] = [];
  const gravel = new THREE.Color(ROADS.gravelColor);
  const asphalt = new THREE.Color(STREAMED.asphalt);
  const banks = new Banks(world, cx, cz, drawn);
  const concrete = new THREE.Color(STREAMED.roadBank.concrete);
  const bridges = world.bridgeSites();
  const raster = world.raster!;
  /** The surface you see here: the tile's ground, or the lake where its drawn edge laps over the shore. */
  const surface = (x: number, z: number): number => {
    const g = drawn(x, z);
    if (raster.shore(x, z) > step * 1.3) return g;
    const water = world.waterLevelAt(x, z);
    if (water !== null) return Math.max(g, water + ROADS.bridgeLift);
    return Math.max(g, Math.min(raster.nearLake(x, z)?.level ?? g, world.groundHeightAt(x, z)));
  };
  const vertex = (x: number, y: number, z: number, c: THREE.Color, v: number, e: number, along: number, width: number, kind: number): number => {
    pos.push(x - cx, y, z - cz);
    col.push(c.r * v, c.g * v, c.b * v);
    lane.push(e, along, width, kind);
    return pos.length / 3 - 1;
  };

  for (const s of strips) {
    const grade = gradeLine(world, s);
    const rows = s.pts.map((p) => {
      const nx = -p.dz * s.width;
      const nz = p.dx * s.width;
      const over = deckTopAt(bridges, p.x, p.z);
      if (over !== null) return { ...p, nx, nz, mid: over + 0.04, tilt: 0, deck: true };
      const [left, mid, right] = [surface(p.x + nx, p.z + nz), surface(p.x, p.z), surface(p.x - nx, p.z - nz)];
      const { y, tilt } = grade(p.i);
      return { ...p, nx, nz, mid: Math.max(y, mid, left - tilt, right + tilt) + STREAMED.roadLift, tilt, deck: false };
    });
    // A crease in the ground between two cross-sections would poke through: lift the road over it.
    for (let i = 1; i < rows.length; i++) {
      const [a, b] = [rows[i - 1], rows[i]];
      if (a.deck || b.deck) continue;
      let under = 0;
      for (const e of [1, 0, -1]) {
        const y = (a.mid + e * a.tilt + b.mid + e * b.tilt) / 2;
        under = Math.max(under, surface((a.x + e * a.nx + b.x + e * b.nx) / 2, (a.z + e * a.nz + b.z + e * b.nz) / 2) + STREAMED.roadLift / 2 - y);
      }
      a.mid += under;
      b.mid += under;
    }
    yield;
    const paint = s.paved ? asphalt : gravel;
    const first = pos.length / 3;
    let along = 0;
    rows.forEach((r, i) => {
      if (i) along += Math.hypot(r.x - rows[i - 1].x, r.z - rows[i - 1].z);
      const wide = world.cityAt(r.x, r.z) ? s.width : 0; // no sidewalks out in the country
      for (const e of [1, 0, -1]) {
        const x = r.x + r.nx * e;
        const z = r.z + r.nz * e;
        vertex(x, r.mid + e * r.tilt - (r.deck && e ? 0.05 : 0), z, paint, 0.88 + 0.2 * Math.abs((Math.sin(x * 12.9 + z * 78.2) * 43758.5) % 1), e, along, wide, s.paved || r.deck ? ROAD.paved : ROAD.gravel);
      }
      if (!i) return;
      const q = first + i * 3;
      for (const o of [0, 1]) index.push(q - 3 + o, q + o, q - 2 + o, q - 2 + o, q + o, q + 1 + o);
    });
    if (!s.pts.some((p) => world.cityAt(p.x, p.z) > 0.5)) {
      for (const e of [1, -1]) banks.lay(rows.map((q) => ({ x: q.x + q.nx * e, z: q.z + q.nz * e, y: q.mid + e * q.tilt, ox: (q.nx * e) / s.width, oz: (q.nz * e) / s.width, deck: q.deck })), e > 0);
      yield;
      continue;
    }
    // City streets stand on low concrete walls.
    for (const e of [1, -1]) {
      let last: [number, number] | null = null;
      let lastGap = 0;
      for (const r of rows) {
        const x = r.x + r.nx * e;
        const z = r.z + r.nz * e;
        const y = r.mid + e * r.tilt;
        const gap = r.deck ? 0 : y - drawn(x, z);
        if (r.deck) {
          last = null;
          continue;
        }
        const out = 1 + (0.4 + gap * STREAMED.roadBank.spread) / s.width;
        const fx = r.x + r.nx * e * out;
        const fz = r.z + r.nz * e * out;
        const c = concrete;
        const kind = ROAD.paved;
        const shade = 0.65 + 0.55 * Math.abs((Math.sin(x * 7.1 + z * 31.7) * 9371.3) % 1);
        const now: [number, number] = [vertex(x, y, z, c, shade, 0, 0, 0, kind), vertex(fx, Math.min(y, drawn(fx, fz)) - 0.6, fz, c, shade * 0.8, 0, 0, 0, kind)];
        if (last && Math.max(gap, lastGap) > STREAMED.roadLift + 0.1) {
          const [a, b] = last;
          const [d, f] = now;
          if (e > 0) index.push(a, b, d, d, b, f);
          else index.push(a, d, b, d, f, b);
        }
        last = now;
        lastGap = gap;
      }
    }
    yield;
  }
  if (!index.length) return [];
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setAttribute('lane', new THREE.Float32BufferAttribute(lane, 4));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = 'road';
  mesh.position.set(cx, 0, cz);
  mesh.receiveShadow = true;
  const beside = banks.mesh(ground);
  return beside ? [mesh, beside] : [mesh];
}

const EVEN = 10; // passes of evening out: each reaches one point further along the road

const REACH = 16; // points worked out at a time

/**
 * The drawn road as something to drive on: its points, and the height and lean at each, worked out a stretch at a time
 * when `at` first asks for it. Follows the same grade as the ribbon, decks and causeways included.
 */
export function drivenRoad(world: World, road: RoadRuntime): { pts: readonly { x: number; z: number }[]; at(i: number): { y: number; tilt: number } } {
  const line = roadLine(road);
  const known: ({ y: number; tilt: number } | undefined)[] = [];
  const bridges = world.bridgeSites();
  const surface = (x: number, z: number): number => Math.max(world.groundHeightAt(x, z), (world.waterLevelAt(x, z) ?? -Infinity) + ROADS.bridgeLift);
  return {
    pts: line,
    at(i) {
      const have = known[i];
      if (have) return have;
      const from = i - (i % REACH);
      const pts = line.slice(from, from + REACH);
      const grade = gradeLine(world, { line, pts, width: road.width, paved: true });
      for (const p of pts) {
        const over = deckTopAt(bridges, p.x, p.z);
        const { y, tilt } = grade(p.i);
        const [nx, nz] = [-p.dz * road.width, p.dx * road.width];
        known[p.i] = over !== null ? { y: over + 0.04, tilt: 0 } : { y: Math.max(y, surface(p.x, p.z), surface(p.x + nx, p.z + nz) - tilt, surface(p.x - nx, p.z - nz) + tilt) + STREAMED.roadLift, tilt };
      }
      return known[i]!;
    },
  };
}

/**
 * The height and lean a road crew would have built: over small dips, not down into them. It is worked out from the land
 * itself and from the road on both sides of this piece, so the tiles that share a border agree on it exactly.
 */
function gradeLine(world: World, { line, pts, width }: Strip): (i: number) => { y: number; tilt: number } {
  const from = Math.max(0, pts[0].i - EVEN);
  const to = Math.min(line.length - 1, pts[pts.length - 1].i + EVEN);
  const most = width * STREAMED.roadBank.tilt;
  const ground: [number, number, number][] = [];
  let y: number[] = [];
  let tilt: number[] = [];
  for (let i = from; i <= to; i++) {
    const p = line[i];
    const [nx, nz] = [-p.dz * width, p.dx * width];
    const across: [number, number, number] = [world.groundHeightAt(p.x + nx, p.z + nz), world.groundHeightAt(p.x, p.z), world.groundHeightAt(p.x - nx, p.z - nz)];
    ground.push(across);
    tilt.push(Math.max(-most, Math.min(most, (across[0] - across[2]) / 2)));
    y.push(across[1]);
  }
  const mid = (v: readonly number[], i: number): number => (v[Math.max(0, i - 1)] + v[Math.min(v.length - 1, i + 1)]) / 2;
  for (let pass = 0; pass < EVEN; pass++) {
    tilt = tilt.map((t, i) => (t + mid(tilt, i)) / 2);
    y = y.map((h, i) => Math.max(h, mid(y, i), ground[i][0] - tilt[i], ground[i][2] + tilt[i]));
  }
  return (i) => ({ y: y[i - from], tilt: tilt[i - from] });
}

/** One edge of a road at one cross-section: where it is, and which way leads off it (unit). */
interface Verge {
  x: number;
  y: number;
  z: number;
  ox: number;
  oz: number;
  deck: boolean;
}

/**
 * The land beside a road: a gravel shoulder, then a slope that runs out until it meets the hill. It is drawn with the
 * ground's own material and takes its cover from the ground beneath, so grass, stone and forest floor carry on up to the
 * shoulder and nothing marks where the hill stops and the bank begins.
 */
class Banks {
  private readonly pos: number[] = [];
  private readonly nrm: number[] = [];
  private readonly col: number[] = [];
  private readonly cover: number[] = [];
  private readonly ridge: number[] = [];
  private readonly index: number[] = [];

  constructor(
    private readonly world: World,
    private readonly cx: number,
    private readonly cz: number,
    private readonly drawn: (x: number, z: number) => number,
  ) {}

  lay(rows: readonly Verge[], left: boolean): void {
    const { world, drawn } = this;
    const B = ROADBANK;
    // How far out each slope meets the ground; evened out along the road so its foot is a line, not a saw.
    const reach = rows.map((v) => {
      const top = v.y - B.drop;
      for (let d = B.shoulder; d < B.reach; d += 1) if (top - (d - B.shoulder) * B.grade <= drawn(v.x + v.ox * d, v.z + v.oz * d)) return d + 0.6;
      return B.reach;
    });
    for (let pass = 0; pass < 3; pass++) for (let i = 1; i < reach.length - 1; i++) reach[i] = (reach[i - 1] + 2 * reach[i] + reach[i + 1]) / 4;
    const tmp = new THREE.BufferAttribute(new Uint8Array(4), 4, true);
    const first = this.pos.length / 3;
    rows.forEach((v, i) => {
      const far = Math.max(reach[i], B.shoulder + 1);
      const [fx, fz] = [v.x + v.ox * far, v.z + v.oz * far];
      const e = 3;
      const gx = (drawn(fx + e, fz) - drawn(fx - e, fz)) / (2 * e);
      const gz = (drawn(fx, fz + e) - drawn(fx, fz - e)) / (2 * e);
      // Colour, cover and mountain shade at both ends of the slope, so its foot looks like the ground it lands on.
      const look = (x: number, z: number, y: number): number[] => [
        ...groundColour(world, x, z, world.biomes.sample(x, z), 0, tmp).map((c) => c * SHADE_BASE),
        ...tmp.array,
        world.hasSnow ? Math.min(1, world.ridgeToSun(x, z, y) / MOUNTAIN.shadeTop) * 255 : 0,
      ];
      const top = v.y - B.drop;
      const foot = drawn(fx, fz) - 0.35;
      const tall = Math.max(0, top - foot);
      const stone = 255 * B.stone * Math.min(1, Math.max(0, (tall - B.stoneFrom) / B.stoneFrom)); // a tall one shows the hill's rock
      const upper = look(v.x + v.ox * B.shoulder, v.z + v.oz * B.shoulder, top);
      const lower = look(fx, fz, foot);
      const lump = Math.min(0.5, tall * 0.1) * (Math.sin(v.x * 0.21 + v.z * 0.13) + Math.sin(v.x * 0.09 - v.z * 0.17 + 2));
      const inv = 1 / Math.hypot(gx, 1, gz);
      // The slope's own steepness, across the road.
      const fall = tall / Math.max(1, far - B.shoulder);
      const sinv = 1 / Math.hypot(fall, 1);
      const across: [number, number, number, number][] = [
        // out, height, share of gravel, share of the slope's own lean in the normal
        [-0.25, v.y - 0.12, 1, 0],
        [B.shoulder, top, 1, 0.25],
        [B.shoulder + (far - B.shoulder) * 0.3, top - tall * 0.26 + lump * 0.5, 0, 1],
        [B.shoulder + (far - B.shoulder) * 0.65, top - tall * 0.66 + lump, 0, 1],
        [far, foot, 0, 0],
      ];
      across.forEach(([out, y, gravel, lean], k) => {
        const [x, z] = [v.x + v.ox * out, v.z + v.oz * out];
        // On the shoulder's own side of the hill the ground may stand higher: never dig, just disappear under it.
        this.pos.push(x - this.cx, k ? Math.min(y, v.y - 0.1) : y, z - this.cz);
        if (k === 4) this.nrm.push(-gx * inv, inv, -gz * inv);
        else this.nrm.push(v.ox * fall * sinv * lean, lean ? sinv + (1 - sinv) * (1 - lean) : 1, v.oz * fall * sinv * lean);
        const down = Math.min(1, Math.max(0, (out - B.shoulder) / (far - B.shoulder)));
        const [cr, cg, cb, c0, c1, c2, c3, ridge] = upper.map((u, n) => u + (lower[n] - u) * down);
        const own = [c0, c1, c2, c3];
        this.col.push(cr, cg, cb);
        const rock = k === 2 || k === 3 ? Math.max(own[0], stone) : own[0];
        this.cover.push(gravel ? 0 : rock, gravel ? 255 * (world.hasSnow ? B.gravel : B.gravelLow) : own[1], gravel ? 0 : own[2], gravel ? 0 : own[3]);
        this.ridge.push(ridge);
      });
      if (!i || v.deck || rows[i - 1].deck) return;
      const q = first + i * 5;
      for (let k = 0; k < 4; k++) {
        const [a, b2, c, d] = [q - 5 + k, q - 4 + k, q + k, q + 1 + k];
        if (left) this.index.push(a, b2, c, c, b2, d);
        else this.index.push(a, c, b2, c, d, b2);
      }
    });
  }

  mesh(material: THREE.Material): THREE.Mesh | null {
    if (!this.index.length) return null;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    geo.setAttribute('cover', new THREE.BufferAttribute(Uint8Array.from(this.cover), 4, true));
    if (this.world.hasSnow) geo.setAttribute('ridge', new THREE.BufferAttribute(Uint8Array.from(this.ridge), 1, true));
    geo.setIndex(this.index);
    geo.computeBoundingSphere();
    const mesh = new THREE.Mesh(geo, material);
    mesh.name = 'terrain'; // it is ground: same material, same drawing order
    mesh.renderOrder = 2;
    mesh.position.set(this.cx, 0, this.cz);
    mesh.receiveShadow = true;
    return mesh;
  }
}

const ROAD = { paved: 0, gravel: 1 } as const;

/**
 * City streets get sidewalks, a yellow centre line and dashed white lanes on the wide ones. Gravel roads get two worn
 * wheel tracks with loose stone between and grass creeping in at the edges.
 */
function paintRoads(m: THREE.MeshStandardMaterial): void {
  m.onBeforeCompile = (s) => {
    s.uniforms.uStone = { value: tileTexture('bedrock', GROUND.tileTexels.low.bedrock) };
    s.uniforms.uMoss = { value: new THREE.Color(MOUNTAIN.bank.moss) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 lane;\nvarying vec4 vLane;\nvarying vec3 vRoad;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLane = lane;\nvRoad = (modelMatrix * vec4(position, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec4 vLane;\nvarying vec3 vRoad;\nuniform sampler2D uStone;\nuniform vec3 uMoss;\nvec2 stoneTilt = vec2(0.0);')
      .replace('#include <color_fragment>', /* glsl */ `#include <color_fragment>
if (vLane.w > 0.5) {
  vec4 grit = texture2D(uStone, vRoad.xz * 0.21);
  float worn = texture2D(uStone, vRoad.zx * 0.017).a;
  float track = 1.0 - smoothstep(0.1, 0.26, abs(abs(vLane.x) - 0.44) + (grit.b - 0.5) * 0.12);
  diffuseColor.rgb *= mix(0.7, 1.2, grit.b) * mix(0.82, 1.12, track) * mix(0.85, 1.12, worn);
  float verge = smoothstep(0.7, 1.0, abs(vLane.x) + (worn - 0.5) * 0.5 + (grit.b - 0.5) * 0.4);
  diffuseColor.rgb = mix(diffuseColor.rgb, uMoss * mix(0.55, 1.25, grit.b), verge * 0.9);
  stoneTilt = (grit.rg - 0.5) * 0.8;
}
float off = abs(vLane.x) * vLane.z; // units from the middle
float px = max(fwidth(off), 1e-3);
float walk = smoothstep(-px, px, off - (vLane.z - 1.25));
#define STRIPE(at, half) (clamp((half - abs(off - at)) / px + 0.5, 0.0, 1.0) * min(1.0, 2.0 * half / px))
float dash = step(0.55, fract(vLane.y * 0.13));
float white = vLane.z > 4.6 ? STRIPE(vLane.z * 0.42, 0.09) * dash : 0.0;
float yellow = vLane.z > 3.9 ? STRIPE(0.16, 0.07) : 0.0;
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.62, 0.62, 0.6), white * 0.8);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.6, 0.42, 0.06), yellow * 0.8);
diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.3, 0.29, 0.275), walk * step(2.9, vLane.z));`)
      .replace('#include <lights_physical_fragment>', 'normal = normalize(normal + (viewMatrix * vec4(stoneTilt.x, -abs(stoneTilt.y) * 0.4, stoneTilt.y, 0.0)).xyz * 0.55);\n#include <lights_physical_fragment>');
  };
  m.customProgramCacheKey = () => 'bmf-road-v3';
}
