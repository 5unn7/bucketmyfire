/**
 * Baked ground: laid out ahead of time (Saskatchewan: scripts/geo/bake-province.ts).
 *
 * A map whose `geo.raster` names a baked file is not grown from noise: its hills, shorelines, islands, tree
 * cover, roads and buildings are read from here instead. Pure numbers (no Three, no DOM, no fetch), so the
 * Node checks can load the same file. The browser side of loading lives in `maps/loadMap.ts`.
 *
 * File, after gunzip: u32 header length, JSON header, then planes of n×n cells, north row first:
 *   i16 height (row deltas, `step` units each) · u8 nearest lake id · u8 signed shore distance (128 = shore,
 *   `sd` units each, land positive) · u8 tree cover · u8 wetland · u8 built or bare
 */
export interface RasterLake {
  level: number; // flat surface Y
  x: number; // the open-water point furthest from any shore
  z: number;
  r: number; // distance from there to the nearest shore
  name: string;
}

export interface RasterRoad {
  n: string; // name, or ''
  w: number; // half-width in units
  p: 0 | 1; // paved
  pts: number[]; // x, z, x, z…
}

/** x, z, length, width, direction of the long side (world-forward = (cos, −sin)), and a height where it matters. */
export type RasterBuilding = [x: number, z: number, len: number, wid: number, dir: number, height?: number];

/** A place a road crosses a river on an arch bridge: mid-river, unit flow direction, water level. */
export interface RasterBridge {
  name: string;
  x: number;
  z: number;
  ax: number;
  az: number;
  surfaceY: number;
}

interface Header {
  x?: number; // centre of the square on the map, for a city's own ground
  z?: number;
  n: number;
  cell: number;
  step: number;
  sd: number;
  lakes: RasterLake[];
  roads: RasterRoad[];
  buildings: RasterBuilding[];
  bridges?: RasterBridge[];
}

const BLEND = 72; // units over which a city's ground takes over from the map's

export class GroundRaster {
  readonly n: number;
  readonly cell: number;
  readonly half: number; // the data spans [-half, half] on both axes, further than the playfield
  readonly x: number; // …around this centre (0 except for a city's ground)
  readonly z: number;
  /** A finer square of real-size city laid into this ground. Every query below answers for the two as one. */
  city: GroundRaster | null = null;
  lakes: readonly RasterLake[];
  roads: readonly RasterRoad[];
  readonly buildings: readonly RasterBuilding[];
  readonly bridges: readonly RasterBridge[];
  private readonly h: Float32Array;
  private readonly id: Uint8Array;
  private readonly sd: Uint8Array;
  private readonly sdStep: number;
  private readonly tree: Uint8Array;
  private readonly wet: Uint8Array;
  private readonly bare: Uint8Array;

  constructor(raw: ArrayBuffer) {
    const len = new DataView(raw).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))) as Header;
    this.n = head.n;
    this.cell = head.cell;
    this.half = (head.n * head.cell) / 2;
    this.x = head.x ?? 0;
    this.z = head.z ?? 0;
    this.lakes = head.lakes;
    this.roads = head.roads;
    this.buildings = head.buildings;
    this.bridges = head.bridges ?? [];
    this.sdStep = head.sd;
    const N = head.n * head.n;
    let at = 4 + len;
    const delta = new Int16Array(raw, at, N);
    at += N * 2;
    this.h = new Float32Array(N);
    for (let j = 0, i = 0, row = 0; j < head.n; j++) {
      row += delta[i];
      let v = row;
      this.h[i++] = v * head.step;
      for (let k = 1; k < head.n; k++, i++) {
        v += delta[i];
        this.h[i] = v * head.step;
      }
    }
    const plane = (): Uint8Array => {
      const p = new Uint8Array(raw, at, N);
      at += N;
      return p;
    };
    this.id = plane();
    this.sd = plane();
    this.tree = plane();
    this.wet = plane();
    this.bare = plane();
  }

  /** Lay a city's ground into this one. Its sea is this map's sea. */
  attach(city: GroundRaster): void {
    const sea = this.lakes.find((l) => l.level === 0);
    city.lakes = city.lakes.map((l) => (l.level === 0 && sea) || l);
    this.lakes = [...this.lakes, ...city.lakes.filter((l) => l !== sea)];
    this.roads = [...this.roads, ...city.roads];
    this.city = city;
  }

  /** How much a point belongs to this square: 0 outside, 1 a short way in. */
  weight(x: number, z: number): number {
    const t = clamp((this.half - Math.max(Math.abs(x - this.x), Math.abs(z - this.z)) - 2 * this.cell) / BLEND, 0, 1);
    return t * t * (3 - 2 * t);
  }

  /** Ground height: a cubic B-spline over the cells, so slopes have no facets at any distance. */
  height(x: number, z: number): number {
    const w = this.city ? this.city.weight(x, z) : 0;
    if (w >= 1) return this.city!.height(x, z);
    const own = this.spline(x - this.x, z - this.z);
    return w > 0 ? own + (this.city!.height(x, z) - own) * w : own;
  }

  private spline(x: number, z: number): number {
    const n = this.n;
    const fx = clamp((x + this.half) / this.cell - 0.5, 1, n - 2.001);
    const fz = clamp((z + this.half) / this.cell - 0.5, 1, n - 2.001);
    const ix = fx | 0;
    const iz = fz | 0;
    const t = fx - ix;
    const s = fz - iz;
    const t2 = t * t;
    const t3 = t2 * t;
    const w0 = (1 - 3 * t + 3 * t2 - t3) / 6;
    const w1 = (4 - 6 * t2 + 3 * t3) / 6;
    const w2 = (1 + 3 * t + 3 * t2 - 3 * t3) / 6;
    const w3 = t3 / 6;
    const s2 = s * s;
    const s3 = s2 * s;
    const h = this.h;
    let i = (iz - 1) * n + ix - 1;
    const a = h[i] * w0 + h[i + 1] * w1 + h[i + 2] * w2 + h[i + 3] * w3;
    i += n;
    const b = h[i] * w0 + h[i + 1] * w1 + h[i + 2] * w2 + h[i + 3] * w3;
    i += n;
    const c = h[i] * w0 + h[i + 1] * w1 + h[i + 2] * w2 + h[i + 3] * w3;
    i += n;
    const d = h[i] * w0 + h[i + 1] * w1 + h[i + 2] * w2 + h[i + 3] * w3;
    return (a * (1 - 3 * s + 3 * s2 - s3) + b * (4 - 6 * s2 + 3 * s3) + c * (1 + 3 * s + 3 * s2 - 3 * s3) + d * s3) / 6;
  }

  /** Ground height straight between the cells: coarser than `height`, and several times cheaper. */
  rough(x: number, z: number): number {
    return this.blend('h', x, z);
  }

  /** The largest height change per unit near this point, blended between cells (cheap; for texture, not physics). */
  steepness(x: number, z: number): number {
    if (this.city && this.city.weight(x, z) > 0.5) return this.city.steepness(x, z);
    x -= this.x;
    z -= this.z;
    const n = this.n;
    const fx = clamp((x + this.half) / this.cell - 0.5, 1, n - 3.001);
    const fz = clamp((z + this.half) / this.cell - 0.5, 1, n - 3.001);
    const ix = fx | 0;
    const iz = fz | 0;
    const t = fx - ix;
    const s = fz - iz;
    const h = this.h;
    const at = (i: number): number => Math.hypot(h[i + 1] - h[i - 1], h[i + n] - h[i - n]);
    const i = iz * n + ix;
    return ((at(i) * (1 - t) + at(i + 1) * t) * (1 - s) + (at(i + n) * (1 - t) + at(i + n + 1) * t) * s) / (2 * this.cell);
  }

  /** The lake whose shore this point is near or inside, or null well away from water. */
  nearLake(x: number, z: number): RasterLake | null {
    if (this.city && this.city.weight(x, z) > 0.5) return this.city.nearLake(x, z);
    const k = this.id[this.index(x - this.x, z - this.z)];
    return k ? this.lakes[k - 1] : null;
  }

  /** The lake covering this point, or null on land. Water is where the ground dips below its lake, inside or right at the
   * lake's shore: a valley floor lower than a lake on the hill beside it is dry. */
  lakeOver(x: number, z: number): RasterLake | null {
    const lake = this.nearLake(x, z);
    return lake && this.shore(x, z) < this.cell * 0.4 && this.height(x, z) < lake.level ? lake : null;
  }

  /** Units to the nearest shore: negative on water. Saturates about 300 units out. */
  shore(x: number, z: number): number {
    return (this.blend('sd', x, z) - 128) * this.sdStep;
  }

  trees(x: number, z: number): number {
    return this.blend('tree', x, z) / 255;
  }
  wetland(x: number, z: number): number {
    return this.blend('wet', x, z) / 255;
  }
  built(x: number, z: number): number {
    return this.blend('bare', x, z) / 255;
  }

  private index(x: number, z: number): number {
    const n = this.n;
    const ix = clamp(Math.floor((x + this.half) / this.cell), 0, n - 1);
    const iz = clamp(Math.floor((z + this.half) / this.cell), 0, n - 1);
    return iz * n + ix;
  }

  /** One plane, straight between the cells. */
  private blend(plane: 'h' | 'sd' | 'tree' | 'wet' | 'bare', x: number, z: number): number {
    const w = this.city ? this.city.weight(x, z) : 0;
    if (w >= 1) return this.city!.blend(plane, x, z);
    const own = this.linear(this[plane], x - this.x, z - this.z);
    return w > 0 ? own + (this.city!.blend(plane, x, z) - own) * w : own;
  }

  private linear(p: ArrayLike<number>, x: number, z: number): number {
    const n = this.n;
    const fx = clamp((x + this.half) / this.cell - 0.5, 0, n - 1.001);
    const fz = clamp((z + this.half) / this.cell - 0.5, 0, n - 1.001);
    const ix = fx | 0;
    const iz = fz | 0;
    const t = fx - ix;
    const s = fz - iz;
    const i = iz * n + ix;
    return (p[i] * (1 - t) + p[i + 1] * t) * (1 - s) + (p[i + n] * (1 - t) + p[i + n + 1] * t) * s;
  }
}

const loaded = new Map<string, GroundRaster>();

export function registerRaster(regionId: string, raster: GroundRaster): void {
  loaded.set(regionId, raster);
}

export function getRaster(regionId: string): GroundRaster {
  const r = loaded.get(regionId);
  if (!r) throw new Error(`map data for "${regionId}" is not loaded: call loadMapData first`);
  return r;
}

export function hasRaster(regionId: string): boolean {
  return loaded.has(regionId);
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
