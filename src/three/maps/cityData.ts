/**
 * Every building and bridge deck of a real city, laid out ahead of time (scripts/geo/bake-vancouver.ts). Pure numbers,
 * so the Node checks can load it too.
 *
 * File, after gunzip: u32 header length, JSON header, then i16s. One building: kind, corner count, height and base
 * (tenths of a unit above its ground), first corner x, z (quarter units), then the steps to each next corner.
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
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len))) as { buildings: number; decks: CityDeck[] };
    this.decks = head.decks;
    const v = new Int16Array(raw, 4 + len);
    let at = 0;
    for (let b = 0; b < head.buildings; b++) {
      const [kind, n, height, base] = [v[at], v[at + 1], v[at + 2] / 10, v[at + 3] / 10];
      at += 4;
      const pts = new Float32Array(n * 2);
      let x = 0;
      let z = 0;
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
