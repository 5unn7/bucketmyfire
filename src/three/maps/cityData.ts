/**
 * Every building and bridge deck of a real city, laid out ahead of time (scripts/geo/bake-vancouver.ts). Pure numbers,
 * so the Node checks can load it too.
 *
 * File, after gunzip: u32 header length, JSON header, then i16s. One building: kind, corner count, height and base
 * (tenths of a unit above its ground), first corner x, z (quarter units from the city's centre), then the steps to each next corner.
 */
export const KIND = { glass: 0, concrete: 1, brick: 2, house: 3, hall: 4 } as const;

export interface CityBuilding {
  kind: number;
  height: number; // top, above the ground at its centre
  base: number; // underside: above 0 for the upper stages of a stepped tower
  x: number; // centre
  z: number;
  r: number; // furthest corner from the centre
  pts: Float32Array; // corners x, z, x, z…
}

/** The lift and cooling housing on a tower's roof: a turned box, kept to one side so a helicopter has room. */
export interface RoofPlant {
  x: number;
  z: number;
  ux: number; // unit direction of its long side
  uz: number;
  along: number; // half sizes
  across: number;
  tall: number;
}

export function roofPlant(b: CityBuilding): RoofPlant | null {
  if (b.height <= 14 || b.r <= 7) return null;
  const roll = Math.abs(Math.sin(b.x * 12.9898 + b.z * 78.233) * 43758.5453) % 1;
  const [ax, az] = [b.pts[2] - b.pts[0], b.pts[3] - b.pts[1]];
  const len = Math.hypot(ax, az) || 1;
  const [ux, uz] = [ax / len, az / len];
  const across = 1.8 + b.r * (0.05 + roll * 0.06);
  const along = across * (1.3 + roll);
  // Slide it out from the middle toward each side in turn, as far as the roof goes; no room beside the pad, no housing.
  for (const [i, k] of roll < 0.5 ? [[0, 1], [0, -1], [1, 0], [-1, 0]] : [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    const need = 7.4 + (i ? along : across);
    for (const out of [need + 3, need]) {
      const [x, z] = [b.x + (ux * i - uz * k) * out, b.z + (uz * i + ux * k) * out];
      const fits = [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([p, q]) => within(b.pts, x + ux * along * p - uz * across * q, z + uz * along * p + ux * across * q));
      if (fits) return { x, z, ux, uz, along, across, tall: 2 + roll * 2.5 };
    }
  }
  return null;
}

function within(p: ArrayLike<number>, x: number, z: number): boolean {
  let inside = false;
  for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
    if (p[j + 1] > z !== p[i + 1] > z && x < ((p[i] - p[j]) * (z - p[j + 1])) / (p[i + 1] - p[j + 1]) + p[j]) inside = !inside;
  }
  return inside;
}

/** A raised road: its centre line with the height of the road surface. */
export interface CityDeck {
  w: number; // half-width
  name: string;
  pts: number[]; // x, y, z, x, y, z…
}

export class CityData {
  readonly buildings: CityBuilding[] = [];
  readonly decks: readonly CityDeck[];

  constructor(raw: ArrayBuffer) {
    const len = new DataView(raw).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))) as { x: number; z: number; buildings: number; decks: CityDeck[] };
    this.decks = head.decks;
    const v = new Int16Array(raw, 4 + len);
    let at = 0;
    for (let b = 0; b < head.buildings; b++) {
      const [kind, n, height, base] = [v[at], v[at + 1], v[at + 2] / 10, v[at + 3] / 10];
      at += 4;
      const pts = new Float32Array(n * 2);
      let x = head.x;
      let z = head.z;
      let cx = 0;
      let cz = 0;
      for (let i = 0; i < n; i++) {
        x += v[at++] / 4;
        z += v[at++] / 4;
        pts[i * 2] = x;
        pts[i * 2 + 1] = z;
        cx += x / n;
        cz += z / n;
      }
      let r = 0;
      for (let i = 0; i < n; i++) r = Math.max(r, Math.hypot(pts[i * 2] - cx, pts[i * 2 + 1] - cz));
      this.buildings.push({ kind, height, base, x: cx, z: cz, r, pts });
    }
  }
}

const loaded = new Map<string, CityData>();
export const registerCity = (regionId: string, city: CityData): void => void loaded.set(regionId, city);
export const getCity = (regionId: string): CityData | null => loaded.get(regionId) ?? null;
