/*
 * Public map data the British Columbia bake starts from, downloaded once into scripts/geo/.cache/ (not committed):
 *   - Natural Earth 1:10m land, lakes, rivers (public domain)
 *   - Terrain Tiles on AWS, terrarium encoding. Over Canada: contains information licensed under the
 *     Open Government Licence - Canada; elsewhere ETOPO1 (NOAA) and SRTM / GMTED2010 / 3DEP (USGS)
 * Credits that must ship with the game live in public/maps/ATTRIBUTION.txt.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const CACHE = 'scripts/geo/.cache';
const NATURAL_EARTH = 'https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/';
const TILES = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/';

export type LonLat = [number, number];
export interface Feature {
  name: string;
  rings: LonLat[][]; // outer rings of polygons, or lines
}

async function cached(name: string, url: string): Promise<Buffer> {
  const file = `${CACHE}/${name}`;
  if (existsSync(file)) return readFileSync(file);
  mkdirSync(file.replace(/[^/]*$/, ''), { recursive: true });
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`);
  const body = Buffer.from(await res.arrayBuffer());
  writeFileSync(file, body);
  return body;
}

/** One Natural Earth layer, cut down to the features touching the box. */
export async function naturalEarth(layer: string, box: [west: number, south: number, east: number, north: number]): Promise<Feature[]> {
  const raw = JSON.parse((await cached(`${layer}.geojson`, `${NATURAL_EARTH}${layer}.geojson`)).toString()) as {
    features: { properties: { name?: string | null }; geometry: { type: string; coordinates: unknown } | null }[];
  };
  const inside = (p: LonLat): boolean => p[0] > box[0] && p[0] < box[2] && p[1] > box[1] && p[1] < box[3];
  const out: Feature[] = [];
  for (const f of raw.features) {
    if (!f.geometry) continue;
    const c = f.geometry.coordinates;
    const rings =
      f.geometry.type === 'Polygon' ? [(c as LonLat[][])[0]] :
      f.geometry.type === 'MultiPolygon' ? (c as LonLat[][][]).map((p) => p[0]) :
      f.geometry.type === 'LineString' ? [c as LonLat[]] :
      f.geometry.type === 'MultiLineString' ? (c as LonLat[][]) : [];
    const near = rings.filter((r) => r.some(inside));
    if (near.length) out.push({ name: f.properties.name ?? '', rings: near });
  }
  return out;
}

/** Decode an 8-bit RGB or RGBA PNG (all the terrain tiles are), returning its pixels and channel count. */
function decodePng(png: Buffer): { size: number; channels: number; px: Buffer } {
  let at = 8;
  let size = 0;
  let channels = 3;
  const idat: Buffer[] = [];
  while (at < png.length) {
    const len = png.readUInt32BE(at);
    const type = png.toString('latin1', at + 4, at + 8);
    const body = png.subarray(at + 8, at + 8 + len);
    if (type === 'IHDR') {
      size = body.readUInt32BE(0);
      if (body[8] !== 8 || (body[9] !== 2 && body[9] !== 6) || body[12]) throw new Error('unexpected PNG format');
      channels = body[9] === 6 ? 4 : 3;
    } else if (type === 'IDAT') idat.push(body);
    at += 12 + len;
  }
  const raw = inflateSync(Buffer.concat(idat));
  const row = size * channels;
  const px = Buffer.alloc(row * size);
  for (let y = 0; y < size; y++) {
    const filter = raw[y * (row + 1)];
    for (let x = 0; x < row; x++) {
      const a = x >= channels ? px[y * row + x - channels] : 0;
      const b = y ? px[(y - 1) * row + x] : 0;
      const c = x >= channels && y ? px[(y - 1) * row + x - channels] : 0;
      const p = a + b - c;
      const [pa, pb, pc] = [Math.abs(p - a), Math.abs(p - b), Math.abs(p - c)];
      const guess = [0, a, b, (a + b) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? b : c][filter];
      px[y * row + x] = raw[y * (row + 1) + 1 + x] + guess;
    }
  }
  return { size, channels, px };
}

/** Real elevation in metres (sea floor included), as a function of longitude and latitude, over a box. */
export async function elevation(box: [west: number, south: number, east: number, north: number], zoom: number): Promise<(lon: number, lat: number) => number> {
  const n = 2 ** zoom;
  const tx = (lon: number): number => ((lon + 180) / 360) * n;
  const ty = (lat: number): number => ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) * n;
  const [x0, x1, y0, y1] = [Math.floor(tx(box[0])), Math.floor(tx(box[2])), Math.floor(ty(box[3])), Math.floor(ty(box[1]))];
  const w = (x1 - x0 + 1) * 256;
  const h = (y1 - y0 + 1) * 256;
  const m = new Float32Array(w * h);
  const jobs: [number, number][] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) jobs.push([x, y]);
  await Promise.all(Array.from({ length: 12 }, async () => {
    for (let job = jobs.pop(); job; job = jobs.pop()) {
      const [x, y] = job;
      const { channels, px } = decodePng(await cached(`terrain/${zoom}/${x}_${y}.png`, `${TILES}${zoom}/${x}/${y}.png`));
      for (let j = 0; j < 256; j++) {
        for (let i = 0; i < 256; i++) {
          const k = (j * 256 + i) * channels;
          m[((y - y0) * 256 + j) * w + (x - x0) * 256 + i] = px[k] * 256 + px[k + 1] + px[k + 2] / 256 - 32768;
        }
      }
    }
  }));
  return (lon, lat) => {
    const u = Math.min(w - 1.001, Math.max(0, (tx(lon) - x0) * 256 - 0.5));
    const v = Math.min(h - 1.001, Math.max(0, (ty(lat) - y0) * 256 - 0.5));
    const [i, j] = [u | 0, v | 0];
    const [s, t] = [u - i, v - j];
    const k = j * w + i;
    return (m[k] * (1 - s) + m[k + 1] * s) * (1 - t) + (m[k + w] * (1 - s) + m[k + w + 1] * s) * t;
  };
}
