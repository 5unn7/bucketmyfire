// scripts/nodeMaps.ts
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { gunzipSync } from "node:zlib";

// src/three/maps/groundRaster.ts
var BLEND = 72;
var GroundRaster = class {
  constructor(raw) {
    /** A finer square of real-size city laid into this ground. Every query below answers for the two as one. */
    this.city = null;
    const len = new DataView(raw).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len)));
    this.n = head.n;
    this.cell = head.cell;
    this.half = head.n * head.cell / 2;
    this.x = head.x ?? 0;
    this.z = head.z ?? 0;
    this.lakes = head.lakes;
    this.roads = head.roads;
    this.buildings = head.buildings;
    this.bridges = head.bridges ?? [];
    this.sdStep = head.sd;
    const N = head.n * head.n;
    let at2 = 4 + len;
    const delta = new Int16Array(raw, at2, N);
    at2 += N * 2;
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
    const plane = () => {
      const p = new Uint8Array(raw, at2, N);
      at2 += N;
      return p;
    };
    this.id = plane();
    this.sd = plane();
    this.tree = plane();
    this.wet = plane();
    this.bare = plane();
  }
  /** Lay a city's ground into this one. Its sea is this map's sea. */
  attach(city2) {
    const sea = this.lakes.find((l) => l.level === 0);
    city2.lakes = city2.lakes.map((l) => l.level === 0 && sea || l);
    this.lakes = [...this.lakes, ...city2.lakes.filter((l) => l !== sea)];
    this.roads = [...this.roads, ...city2.roads];
    this.city = city2;
  }
  /** How much a point belongs to this square: 0 outside, 1 a short way in. */
  weight(x, z) {
    const t = clamp((this.half - Math.max(Math.abs(x - this.x), Math.abs(z - this.z)) - 2 * this.cell) / BLEND, 0, 1);
    return t * t * (3 - 2 * t);
  }
  /** Ground height: a cubic B-spline over the cells, so slopes have no facets at any distance. */
  height(x, z) {
    const w2 = this.city ? this.city.weight(x, z) : 0;
    if (w2 >= 1) return this.city.height(x, z);
    const own = this.spline(x - this.x, z - this.z);
    return w2 > 0 ? own + (this.city.height(x, z) - own) * w2 : own;
  }
  spline(x, z) {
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
    const b2 = h[i] * w0 + h[i + 1] * w1 + h[i + 2] * w2 + h[i + 3] * w3;
    i += n;
    const c = h[i] * w0 + h[i + 1] * w1 + h[i + 2] * w2 + h[i + 3] * w3;
    i += n;
    const d = h[i] * w0 + h[i + 1] * w1 + h[i + 2] * w2 + h[i + 3] * w3;
    return (a * (1 - 3 * s + 3 * s2 - s3) + b2 * (4 - 6 * s2 + 3 * s3) + c * (1 + 3 * s + 3 * s2 - 3 * s3) + d * s3) / 6;
  }
  /** Ground height straight between the cells: coarser than `height`, and several times cheaper. */
  rough(x, z) {
    return this.blend("h", x, z);
  }
  /** The largest height change per unit near this point, blended between cells (cheap; for texture, not physics). */
  steepness(x, z) {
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
    const at2 = (i2) => Math.hypot(h[i2 + 1] - h[i2 - 1], h[i2 + n] - h[i2 - n]);
    const i = iz * n + ix;
    return ((at2(i) * (1 - t) + at2(i + 1) * t) * (1 - s) + (at2(i + n) * (1 - t) + at2(i + n + 1) * t) * s) / (2 * this.cell);
  }
  /** The lake whose shore this point is near or inside, or null well away from water. */
  nearLake(x, z) {
    if (this.city && this.city.weight(x, z) > 0.5) return this.city.nearLake(x, z);
    const k = this.id[this.index(x - this.x, z - this.z)];
    return k ? this.lakes[k - 1] : null;
  }
  /** The lake covering this point, or null on land. Water is where the ground dips below its lake, inside or right at the
   * lake's shore: a valley floor lower than a lake on the hill beside it is dry. */
  lakeOver(x, z) {
    const lake = this.nearLake(x, z);
    return lake && this.shore(x, z) < this.cell * 0.4 && this.height(x, z) < lake.level ? lake : null;
  }
  /** Units to the nearest shore: negative on water. Saturates about 300 units out. */
  shore(x, z) {
    return (this.blend("sd", x, z) - 128) * this.sdStep;
  }
  trees(x, z) {
    return this.blend("tree", x, z) / 255;
  }
  wetland(x, z) {
    return this.blend("wet", x, z) / 255;
  }
  built(x, z) {
    return this.blend("bare", x, z) / 255;
  }
  index(x, z) {
    const n = this.n;
    const ix = clamp(Math.floor((x + this.half) / this.cell), 0, n - 1);
    const iz = clamp(Math.floor((z + this.half) / this.cell), 0, n - 1);
    return iz * n + ix;
  }
  /** One plane, straight between the cells. */
  blend(plane, x, z) {
    const w2 = this.city ? this.city.weight(x, z) : 0;
    if (w2 >= 1) return this.city.blend(plane, x, z);
    const own = this.linear(this[plane], x - this.x, z - this.z);
    return w2 > 0 ? own + (this.city.blend(plane, x, z) - own) * w2 : own;
  }
  linear(p, x, z) {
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
};
var loaded = /* @__PURE__ */ new Map();
function registerRaster(regionId, raster) {
  loaded.set(regionId, raster);
}
function getRaster(regionId) {
  const r = loaded.get(regionId);
  if (!r) throw new Error(`map data for "${regionId}" is not loaded: call loadMapData first`);
  return r;
}
function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

// src/three/maps/cityData.ts
var CityData = class {
  constructor(raw) {
    this.buildings = [];
    const len = new DataView(raw).getUint32(0, true);
    const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, len)));
    this.decks = head.decks;
    const v = new Int16Array(raw, 4 + len);
    let at2 = 0;
    for (let b2 = 0; b2 < head.buildings; b2++) {
      const [kind, n, height, base] = [v[at2], v[at2 + 1], v[at2 + 2] / 10, v[at2 + 3] / 10];
      at2 += 4;
      const pts = new Float32Array(n * 2);
      let x = head.x;
      let z = head.z;
      let cx = 0;
      let cz = 0;
      for (let i = 0; i < n; i++) {
        x += v[at2++] / 4;
        z += v[at2++] / 4;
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
};
var loaded2 = /* @__PURE__ */ new Map();
var registerCity = (regionId, city2) => void loaded2.set(regionId, city2);
var getCity = (regionId) => loaded2.get(regionId) ?? null;

// src/three/maps/saskatchewan/region.ts
var BASES = [
  { id: "la-ronge", name: "La Ronge", kind: "both", home: true, lat: 55.142, lon: -105.337, blurb: "The main air-attack base, on the edge of the Shield." },
  { id: "prince-albert", name: "Prince Albert", kind: "base", urban: true, lat: 53.149, lon: -105.722, blurb: "Where the farms stop and the forest starts." },
  { id: "saskatoon-base", name: "Saskatoon Airport", kind: "base", urban: true, lat: 52.36, lon: -106.892, blurb: "Just north of the bridge city." },
  { id: "regina-base", name: "Regina Airport", kind: "base", urban: true, lat: 50.55, lon: -104.98, blurb: "Deep in the southern plains." },
  { id: "cypress-hills", name: "Cypress Hills", kind: "base", lat: 49.68, lon: -109.42, blurb: "Pine forest on the highest ground in the province." },
  { id: "hudson-bay", name: "Hudson Bay", kind: "both", lat: 52.881, lon: -102.406, blurb: "Between the Pasquia and the Porcupine Hills." },
  { id: "meadow-lake", name: "Meadow Lake", kind: "both", lat: 54.13, lon: -108.43, blurb: "Gateway to the north-west lakes." },
  { id: "buffalo-narrows", name: "Buffalo Narrows", kind: "both", lat: 55.744, lon: -108.367, blurb: "On the narrows between two great lakes." },
  { id: "denare-beach", name: "Denare Beach", kind: "both", lat: 54.67, lon: -101.978, blurb: "A lakeside village near the Manitoba line." },
  { id: "southend", name: "Southend", kind: "both", lat: 56.33, lon: -103.377, blurb: "The south end of Reindeer Lake." },
  { id: "points-north", name: "Points North", kind: "base", lat: 58.27, lon: -104.08, blurb: "A gravel strip where the road runs out." },
  { id: "stony-rapids", name: "Stony Rapids", kind: "both", lat: 59.26, lon: -105.84, blurb: "The far north, on the Fond du Lac River." }
];
var town = (id, name, lat, lon) => ({ id, name, kind: "community", lat, lon });
var city = (id, name, lat, lon) => ({ id, name, kind: "city", lat, lon });
var TOWNS = [
  // The north
  town("weyakwin", "Weyakwin", 54.43, -105.82),
  town("missinipe", "Missinipe", 55.597, -104.801),
  town("stanley-mission", "Stanley Mission", 55.378, -104.625),
  town("pinehouse", "Pinehouse", 55.492, -106.48),
  town("beauval", "Beauval", 55.159, -107.713),
  town("ile-a-la-crosse", "\xCEle-\xE0-la-Crosse", 55.415, -108.076),
  town("patuanak", "Patuanak", 55.932, -107.856),
  town("la-loche", "La Loche", 56.48, -109.333),
  town("pelican-narrows", "Pelican Narrows", 55.269, -102.924),
  town("sandy-bay", "Sandy Bay", 55.477, -102.277),
  town("cumberland-house", "Cumberland House", 53.866, -102.292),
  town("wollaston-lake", "Wollaston Lake", 58.067, -103.114),
  town("key-lake", "Key Lake", 57.21, -105.66),
  town("uranium-city", "Uranium City", 59.574, -108.633),
  town("fond-du-lac", "Fond-du-Lac", 59.373, -107.199),
  // Where forest meets farmland
  town("dorintosh", "Dorintosh", 54.358, -108.616),
  town("green-lake", "Green Lake", 54.29, -107.79),
  town("big-river", "Big River", 53.809, -106.956),
  town("waskesiu", "Waskesiu", 53.92, -106.08),
  town("candle-lake", "Candle Lake", 53.707, -105.219),
  town("nipawin", "Nipawin", 53.34, -103.917),
  town("melfort", "Melfort", 52.86, -104.61),
  // The plains
  town("humboldt", "Humboldt", 52.2, -105.12),
  town("wynyard", "Wynyard", 51.77, -104.18),
  town("kelvington", "Kelvington", 52.16, -103.53),
  town("rosetown", "Rosetown", 51.55, -108),
  town("kindersley", "Kindersley", 51.47, -109.16),
  town("leader", "Leader", 50.89, -109.54),
  town("outlook", "Outlook", 51.5, -106.984),
  town("fort-quappelle", "Fort Qu'Appelle", 50.738, -103.817),
  town("moosomin", "Moosomin", 50.14, -101.78),
  town("weyburn", "Weyburn", 49.699, -103.811),
  town("assiniboia", "Assiniboia", 49.63, -105.99),
  town("shaunavon", "Shaunavon", 49.65, -108.42),
  town("val-marie", "Val Marie", 49.229, -107.781),
  town("maple-creek", "Maple Creek", 49.98, -109.48),
  city("saskatoon", "Saskatoon", 52.076, -106.561),
  city("regina", "Regina", 50.445, -104.619),
  city("moose-jaw", "Moose Jaw", 50.435, -105.553),
  city("swift-current", "Swift Current", 50.284, -107.864),
  city("north-battleford", "North Battleford", 52.78, -108.241),
  city("lloydminster", "Lloydminster", 53.28, -109.85),
  city("yorkton", "Yorkton", 51.21, -102.46),
  city("estevan", "Estevan", 49.168, -103.002)
];
var HIGHWAYS = [
  { name: "Hwy 1", through: ["maple-creek", "swift-current", "moose-jaw", "regina-base", "regina", "moosomin"] },
  { name: "Hwy 16", through: ["lloydminster", "north-battleford", "saskatoon-base", "saskatoon", "wynyard", "yorkton"] },
  { name: "Hwy 11", through: ["regina", "saskatoon", "saskatoon-base", "prince-albert"] },
  { name: "Hwy 2", through: ["assiniboia", "moose-jaw", "humboldt", "prince-albert", "waskesiu", "weyakwin", "la-ronge"] },
  { name: "Hwy 102", through: ["la-ronge", "missinipe", "southend"] },
  { name: "Hwy 905", through: ["southend", "points-north", "stony-rapids"] },
  { name: "Hwy 7", through: ["saskatoon", "rosetown", "kindersley"] },
  { name: "Hwy 4", through: ["val-marie", "swift-current", "rosetown", "north-battleford", "meadow-lake", "dorintosh"] },
  { name: "Hwy 55", through: ["meadow-lake", "green-lake", "big-river", "prince-albert", "nipawin"] },
  { name: "Hwy 155", through: ["green-lake", "beauval", "buffalo-narrows", "la-loche"] },
  { name: "Hwy 908", through: ["beauval", "ile-a-la-crosse"] },
  { name: "Hwy 165", through: ["beauval", "pinehouse", "la-ronge"] },
  { name: "Hwy 914", through: ["pinehouse", "key-lake"] },
  { name: "Hwy 106", through: ["nipawin", "denare-beach"] },
  { name: "Hwy 135", through: ["denare-beach", "pelican-narrows", "sandy-bay"] },
  { name: "Hwy 915", through: ["la-ronge", "stanley-mission"] },
  { name: "Hwy 120", through: ["prince-albert", "candle-lake"] },
  { name: "Hwy 123", through: ["nipawin", "cumberland-house"] },
  { name: "Hwy 3", through: ["prince-albert", "melfort", "hudson-bay"] },
  { name: "Hwy 9", through: ["hudson-bay", "yorkton", "estevan"] },
  { name: "Hwy 6", through: ["melfort", "wynyard", "regina"] },
  { name: "Hwy 5", through: ["saskatoon", "humboldt", "kelvington"] },
  { name: "Hwy 10", through: ["regina", "fort-quappelle", "yorkton"] },
  { name: "Hwy 39", through: ["moose-jaw", "weyburn", "estevan"] },
  { name: "Hwy 13", through: ["weyburn", "assiniboia", "shaunavon"] },
  { name: "Hwy 21", through: ["cypress-hills", "maple-creek", "leader", "kindersley"] },
  { name: "Hwy 37", through: ["shaunavon", "maple-creek"] },
  { name: "Hwy 15", through: ["rosetown", "outlook", "saskatoon"] }
];
var GEO = {
  fit: "bounds",
  mapKm: 27,
  // seven and a half minutes from end to end at the helicopter's top speed
  raster: "maps/saskatchewan.bin",
  latMin: 49,
  latMax: 60,
  lonMin: -110,
  lonMax: -101.36,
  outline: [
    { lat: 49, lon: -110 },
    { lat: 49, lon: -101.36 },
    // the Manitoba line steps west as it runs north
    { lat: 52.5, lon: -101.62 },
    { lat: 55.8, lon: -101.92 },
    { lat: 60, lon: -102 },
    { lat: 60, lon: -110 }
  ]
};
var SASKATCHEWAN = {
  id: "saskatchewan",
  label: "Saskatchewan",
  names: {
    lakes: ["Pinehouse Lake", "Otter Lake", "Nistowiak Lake", "Iskwatikan Lake", "Deschambault Lake", "Sandfly Lake", "Knee Lake", "Wapawekka Lake", "Trout Lake"],
    communities: ["Air Ronge", "Timber Bay", "Sucker River", "Jans Bay", "Cole Bay", "Michel Village", "Dillon", "Turnor Lake"],
    highways: ["Hwy 167", "Hwy 918", "Hwy 922", "Hwy 955"]
  },
  anchors: [...BASES, ...TOWNS],
  flyIn: ["uranium-city", "fond-du-lac", "wollaston-lake"],
  highwayRoutes: HIGHWAYS,
  // The real tree line runs from Lloydminster down to the south-east corner of the forest, near Hudson Bay.
  prairie: { north: 53.35, south: 52.45, lean: -0.17, about: -105.7, woods: [70, 130] },
  fireRadiusKm: 5,
  // outbreaks stay within a few minutes of the base you fly from
  callPatience: 2,
  geo: GEO
};

// src/three/dev/configOverrides.ts
var KEY = "bmf.config.overrides.v1";
function browser() {
  return typeof window !== "undefined" && typeof localStorage !== "undefined";
}
var cache = null;
function loadOverrides() {
  if (cache) return cache;
  if (!browser()) return cache = {};
  try {
    const raw = localStorage.getItem(KEY);
    cache = raw ? JSON.parse(raw) : {};
  } catch {
    cache = {};
  }
  return cache;
}
function clearAllOverrides() {
  cache = {};
  if (browser()) {
    try {
      localStorage.removeItem(KEY);
    } catch {
    }
  }
}
function countLeaves(node) {
  if (!node || typeof node !== "object") return 0;
  let n = 0;
  for (const v of Object.values(node)) {
    n += v && typeof v === "object" ? countLeaves(v) : 1;
  }
  return n;
}
function countOverrides() {
  return countLeaves(loadOverrides());
}
function deepAssign(target, src) {
  for (const k of Object.keys(src)) {
    const sv = src[k];
    const tv = target[k];
    if (sv && typeof sv === "object" && tv && typeof tv === "object") {
      deepAssign(tv, sv);
    } else {
      target[k] = sv;
    }
  }
}
function overridesAllowed() {
  if (import.meta.env.DEV) return true;
  try {
    const q = new URLSearchParams(window.location.search);
    return q.has("qa") || q.has("tune");
  } catch {
    return false;
  }
}
function applyConfigOverrides(registry) {
  if (!browser()) return;
  if (!overridesAllowed()) {
    if (countOverrides() > 0) clearAllOverrides();
    return;
  }
  const o = loadOverrides();
  const blocks = Object.keys(o);
  if (blocks.length === 0) return;
  for (const block of blocks) {
    const target = registry[block];
    const src = o[block];
    if (target && typeof target === "object" && src && typeof src === "object") {
      deepAssign(target, src);
    }
  }
  try {
    console.info(`[bmf] applied ${countOverrides()} config override(s) from the tuning panel \u2014 press \` to open it`);
  } catch {
  }
}

// src/three/config.ts
var WORLD3D = {
  size: 2100,
  // square terrain extent, centered at origin — ENLARGED 1500→2100 so the big lakes stop eating
  // the land (anchors spread ~1.4× further apart, lakes keep their absolute size → more dry ground, esp. La
  // Ronge). A side crossing is now ~70s at cruise (the map feels large). lakes/trees/fire-grid scale with this.
  seed: 1337,
  // one seed threads through noise/hydrology/placement/fire (determinism invariant)
  // LOAD-PERF: World bakes the SMOOTH base-terrain noise (warp+FBM+ridged+uplands) into a grid ONCE at
  // construction, then `baseHeight` bilinear-samples it — so the terrain mesh (~26k verts), fire grid, and
  // forest scatter stop re-running the noise stack per query (the dominant cold-start cost). This is the
  // grid cell size in world units; ~half the finest mesh segment (high tier ≈10u/seg over 2100u) keeps the
  // interpolation error sub-decimetre on the low-relief boreal floor. The SHARP carves (lake basins, river
  // channels, bridge valleys, pads, province falloff) stay EXACT per-call — only the smooth floor is gridded.
  // Smaller = sharper + more memory (5u→~709KB / 4u→~1.1MB on the 2100u square). Read once at load.
  baseGridCell: 5,
  // Carved lake basins: each lake's water sits in a smoothstepped bowl so "descend
  // to scoop" is identical everywhere (the Phase-1 keystone). All in world units,
  // measured relative to the lake's flat water surface.
  lakeBedDepth: 5,
  // deepest lakebed below the water surface (at the center)
  lakeShoreDrop: 0.9,
  // ground at the waterline sits this far below the surface (water meets land). Deeper = the
  // shoreline is unambiguously SUBMERGED, so no land sliver pokes through the disc edge where terrain undulates.
  // (Scoop reads the water SURFACE, not the bed, so a deeper edge never affects filling.)
  lakeBankHeight: 1.6,
  // raised lip above the water just outside the shore
  lakeBankWidth: 10,
  // radial width of that raised bank ring
  lakeBlendWidth: 22
  // radial width over which the bank blends back into base terrain
};
var MAPGEO = {
  fill: 0.93,
  // province N–S extent fills this fraction of the square world height (leaves a rim margin)
  // ENGINE-DECIDED WORLD SIZE (D2): a true-shape ('bounds'-fit) map's size is its REAL extent at a
  // CONSTANT real scale, not a fraction of a fixed budget — so every province shares one u/km and a
  // km-authored mission transfers unchanged. `unitsPerKm` is that scale (≈ the square-fit scale, so
  // Saskatchewan's ~1224 km long axis ≈ 2000u); the longest axis is then clamped into
  // [worldSizeMin, worldSizeMax] (aspect preserved) so a tiny province isn't a postage stamp and a
  // giant one can't blow the fire-cell / draw budget.
  unitsPerKm: 1.63,
  // world units per real km for bounds-fit maps (SK long axis ≈ 2000u)
  realUnitsPerKm: 826.875,
  // units in a kilometre at the helicopter's own scale (1 unit = 1.209 m), for maps flown at real size
  worldSizeMin: 1e3,
  // smallest allowed longest-axis extent (units) — scale UP below this
  worldSizeMax: 3e3,
  // largest allowed longest-axis extent (units) — scale DOWN above this (caps the budget)
  boundsFill: 0.98,
  // SUPERSEDED by unitsPerKm + the clamp above (kept for the radar/border comments); no longer
  // sizes the world. Was: the province's LONGEST projected axis fills this fraction of a fixed budget.
  // PROVINCE-OUTLINE MASK (Slice 2 — bounds-fit maps only): the visible land edge traces the real province
  // outline instead of filling the rectangle. The ground falls off to `offProvinceLevel` across a blend band
  // straddling the border (no cliff, no hard flight wall — beyond reads as off-province lowland + distance fog,
  // NOT ocean). Only active when a region's geo opts in via `fit:'bounds'`; square maps are untouched.
  outlineBlendBand: 90,
  // half-width (units) the ground transitions over, centred on the outline (±90u → ~180u total)
  offProvinceLevel: -12,
  // lowland Y the ground falls to beyond the border (below SK land ~[−5,9] but NOT a deep ocean)
  // Lake radius from REAL surface area (km²), compressed onto a playable band: radius = lerp(minR,maxR,t),
  // t = (√area − √areaMin)/(√areaMax − √areaMin) clamped 0..1. √area ∝ linear size, so a giant (Reindeer,
  // ~6650 km²) reads huge while a small lake stays scoopable — at true province scale a to-scale lake
  // would be an unscoopable dot, so the band trades literal scale for the right RELATIVE feel.
  lakeMinR: 30,
  // smallest scoop-lake radius (units) — still scoopable, but leaves more dry ground: the boreal
  // river-widening lakes that ring La Ronge floor here, so a lower floor opens up land between them
  lakeMaxR: 105,
  // largest (Athabasca-class) lake radius — TRIMMED 135→105 so the giants stop dominating the
  // (now larger) world; with the 2100u map the big lakes read big but no longer swallow the land around them
  lakeAreaMin: 30,
  // km² — areas at/below this map to lakeMinR
  lakeAreaMax: 7850,
  // km² — areas at/above this map to lakeMaxR (Lake Athabasca, the province's largest)
  lakeAreaDefault: 28,
  // km² assumed for anchor lakes with no published area (recreational river widenings) —
  // kept small so the unpublished Churchill-chain widenings near La Ronge stay tight and leave land between them
  // The map's ONE real-elevation↔world-unit vertical scale: terrain reliefs and region uplands are authored in
  // REAL metres and divided by this. Anchored so TERRAIN.baseAmplitude (9u) ≈ the shield's ~100 m of rolling
  // relief → ~11 m/unit; the SAME scale converts an upland's real prominence (Cypress Hills ≈ 590 m → ~54u).
  // Horizontal already has its scale (uPerKm, from the projection); this is its vertical companion, so an
  // upland is REAL data (km + m) through consistent scales — not hand-picked world units.
  metresPerUnit: 11
};
var TERRAIN = {
  // SMOOTHING PASS (2026-06-05): the map read as "lots of uneven terrain" — the culprit was the granite
  // ridge layer (tall, frequent spikes) + a violent domain warp. Eased to a calmer, rolling boreal shield:
  // ridge spikes are lower + rarer, the warp is gentler, lowlands flatter. Landform SCALE (the frequencies)
  // is unchanged so the map keeps its character — it's the same place, just less jagged. Dial back toward
  // the old jaggedness by raising ridgeAmplitude (was 6) / lowering ridgeThreshold (was 0.5) / warpStrength (was 85).
  baseAmplitude: 8,
  // vertical scale of the rolling FBM (units) — eased 9→8 for calmer hills (still shield relief)
  baseFrequency: 45e-4,
  // world→noise scale (lower = broader landforms)
  octaves: 5,
  lacunarity: 2,
  // frequency step per octave
  gain: 0.5,
  // amplitude falloff per octave
  warpStrength: 58,
  // domain-warp displacement (units) → winding ridgelines — eased 85→58 so valleys wind gently, not violently
  warpFrequency: 6e-3,
  ridgeAmplitude: 3.4,
  // rocky bedrock outcrops above the rolling base — eased 6→3.4 (the main "uneven/jagged" fix)
  ridgeFrequency: 0.011,
  ridgeOctaves: 3,
  ridgeThreshold: 0.62,
  // only ridge values above this rise — raised 0.5→0.62 so outcrops are rare landmarks, not a bumpy field
  lowlandFlatten: 0.62
  // 0..1 — compress below-water-line dips into flatter muskeg basins (eased 0.5→0.62, smoother flats)
};
var EROSION = {
  // Per-level cost. `cell` = grid spacing in world units, `segmentsMul` scales the tier's terrain mesh so the
  // carved ridges have geometry to live on (low keeps the tier mesh and carries the detail in the normals).
  low: { cell: 7, dropsPerCell: 0.9, steps: 28, slumpPasses: 3, segmentsMul: 1 },
  high: { cell: 4, dropsPerCell: 0.8, steps: 48, slumpPasses: 6, segmentsMul: 1.6 },
  // Honesty bounds: how far the picture may stray from the ground you actually fly over (world units).
  maxCut: 7,
  // on the steepest faces (level ground, where you set down, is never touched)
  maxRaise: 0.35,
  // never builds up more than this — stays under FLIGHT.groundClearance so skids never sink in
  crest: [-0.5, 2.5],
  // height above the local average (units) over which carving fades out: hilltops stay round
  crestRadius: 24,
  // how wide that local average is (units)
  maxWear: 3,
  // most a crest may be shaved (units)
  wearRadius: 11,
  // how wide a crest counts as a crease to round off (units)
  slopeLo: 0.1,
  // gradient where carving starts…
  slopeHi: 0.9,
  // …and where the full maxCut is allowed
  waterFade: [2, 16],
  // units from a shoreline over which carving fades in
  roadFade: [2, 14],
  // units past a road's edge over which carving fades in
  // Seed roughness that gives the runoff something to branch around.
  roughness: 0.35,
  // share of the local cut spent on it
  roughFrequency: 0.022,
  rainShare: 0.4,
  // share of the cut the simulated rain may use; the rest goes to the fine side gullies
  gullies: [[30, 0.46], [14, 0.33], [7, 0.21]],
  // side-gully octaves: [spacing in units, share of the cut] — shares sum to 1
  talus: 0.85,
  // gradient above which loose rock slides into scree
  gullyFlow: [3, 14],
  // runoff (relative to average) that reads as a gully
  rain: { inertia: 0.08, capacity: 2.2, minFall: 0.01, erode: 0.12, deposit: 0.25, gravity: 3, evaporate: 0.025 },
  // Shader tints (terrain.ts).
  screeColor: 9407104,
  // pale broken rock at the foot of a face
  screeStrength: 0.45,
  gullyDarken: 0.4
  // damp, shaded runoff channels
};
var LAKE_SHAPE = {
  elongMin: 1.25,
  // min long/short axis ratio
  elongMax: 1.95,
  // max — keep < ~2 so the radial boundary stays single-valued (star-convex)
  harmonics: 2,
  // number of angular lobes summed onto the ellipse
  harmonicAmp: 0.12,
  // max amplitude of each lobe (fraction of radius)
  meshRings: 14,
  // concentric rings in the water disc — enough for a smooth depth fade (no banding)
  // Authored-outline cleanup: a long/lobed real lake (Lac La Ronge) ray-cast from its centroid yields a
  // single-valued boundary LUT with SHARP notches where the nearest shore crossing jumps between angles —
  // those notches render as sliver triangles that shimmer ("low-graphic / glitch"). A wrap-around low-pass
  // pass over the LUT relaxes the notches into a smooth, uniform waterline. Shared by mesh + basin + isOverWater.
  outlineSmoothPasses: 4
  // 0 = off (verbatim outline); each pass is a 3-tap binomial blur over the 128-sample ring
};
var STREAM = {
  width: 3.4,
  // half-width of a mini-river water ribbon (units)
  tinyWidth: 2,
  // half-width of a tiny tributary
  depth: 2.6,
  // channel bed below the water surface (the bucket scoops off the SURFACE, so a deeper bed is free)
  shoreDrop: 0.8,
  // bank-edge ground sits this far below the surface (water meets land). Raised so the channel
  // EDGE is clearly submerged under the ribbon — kills the land slivers that showed through a too-shallow channel.
  bankHeight: 0.7,
  // low raised lip just outside the channel
  bankWidth: 3.5,
  // width of that bank ring
  blendWidth: 9,
  // blend the bank back into base terrain
  meander: 3,
  // intermediate meander control points per stream
  meanderAmp: 20,
  // lateral meander amplitude (units)
  resample: 6,
  // ribbon cross-section spacing (units) — smaller = smoother stream edges
  tinyLength: 55,
  // how far a tributary reaches uphill from its lake (units)
  tinyRise: 2.5,
  // how much higher the tributary source sits above its lake (units)
  tinyTries: 6,
  // seeded directions to try per lake before giving up on a tributary
  // Hydrology DENSITY (so the map doesn't read as one fully-plumbed lake network — a
  // boreal landscape has plenty of isolated kettle lakes). A lake only spills to its
  // lower neighbour on a seeded coin-flip AND only if that neighbour is reasonably near;
  // tributaries are rarer still. Tuned down from "every lake connected" on this map.
  connectChance: 0.5,
  // probability a lake spills a stream to its nearest lower lake
  maxConnectDist: 360,
  // don't draw a river to a lower lake farther than this (units)
  tributaryChance: 0.3,
  // probability a lake gets a tiny uphill feeder at all
  mouthBlend: 9
  // world units over which the channel carve fades out at a lake mouth (smooth join)
};
var BIOMES = {
  moistureFrequency: 4e-3,
  moistureOctaves: 3,
  forestMoistLow: 0.42,
  // below → meadow; above forestMoistHigh → full forest
  forestMoistHigh: 0.62,
  rockSlope: 0.5,
  // gradient magnitude where bare granite starts showing
  rockHeight: 6,
  // elevation (units) where outcrops turn rocky regardless of slope
  shoreWidth: 6,
  // world-unit band outside each waterline that reads as sandy shore
  // Swamp / muskeg: very wet, FLAT, LOW ground — boggy peatland between the rises.
  swampMoist: 0.74,
  // moisture above this (with low elevation + low slope) turns to swamp
  swampMaxHeight: 1.5,
  // only low ground (≤ this elevation) can be swamp
  swampMaxSlope: 0.18,
  // only near-flat ground can be swamp (bogs are level)
  // Palette (hex) — colour pass: greens pushed richer/more saturated and the shore warmed, so the
  // boreal floor reads vivid instead of a flat olive wash (paired with GRADE.saturation 1.18).
  colorShore: 11968618,
  // warm gravel/sand — a warm note against the greens + blue water
  colorMeadow: 8103994,
  // brighter spring-grass green (was a muted 0x6f8f3f)
  colorForest: 3108396,
  // deep boreal green, a touch more saturated/greener (was 0x355e2c)
  colorRock: 7435386,
  // granite grey, faintly cooler
  colorSwamp: 5464879,
  // mossier olive-green peat bog (less brown, more life)
  // Tree placement (acceptance probability + foliage tint per biome)
  densForest: 1,
  densMeadow: 0.45,
  // denser meadow scatter — more trees overall
  densShore: 0.06,
  densRock: 0.03,
  densSwamp: 0.14,
  // sparse stunted stand in the bog
  tintForest: 3104052,
  tintMeadow: 5209664,
  tintSwamp: 3820080
  // sickly dark green for swamp tamarack/black spruce
};
var FOREST = {
  baseCandidates: 2800,
  // tree candidates at the 600u reference size (Game scales by world AREA). Bumped back UP
  // (2000→2800) now that the forest is DEFERRED (streamed a few ms/frame post-first-frame, see Game.deferredBuild) —
  // the candidate cost no longer freezes the boot, so we can afford a fuller forest again.
  densityMul: 2,
  // candidate-count multiplier on med/high (forest fullness) — low tier stays at 1. Back to 2.0 (deferred).
  canopyTiers: 5,
  // overlapping cone tiers per conifer (4→5 — fuller crown; the deferred stream absorbs the build cost)
  radialSegments: 7,
  // near-LOD canopy roundness (8→7) — still round up close, one ring of verts off per cone
  nearRadius: 420,
  // a synchronous conifer patch of this radius around the spawn is built AT FIRST FRAME (so cone trees
  // are already around you on the pad) while the full forest streams in past it — see Game's near-patch.
  bottomRadius: 1.75,
  // widest (lowest) tier radius — a broader, more grounded base (old fixed: 1.5)
  topRadius: 0.42,
  // narrowest (apex) tier radius — a finer point
  aoGradient: 0.5,
  // how dark the crown BASE is vs the tips (0 = flat/old look, 1 = black base) — fakes self-shadow/AO
  topLift: 1.15,
  // brightness multiplier at the sun-caught apex (1 = no lift)
  gradientJitter: 0.08,
  // subtle per-vertex brightness noise so the needles don't read as a smooth ramp
  // --- Canopy floor tint (the bare-hills fix, half 2): tint the TERRAIN vertex colour toward the
  // forest canopy where trees stand, scaled by tree density. Up close it reads as understory shadow
  // under the stands; at distance — past the tree cull — the hills still read FORESTED instead of
  // bare green (the terrain used to be the same colour with or without trees). Baked in the streamed
  // colour pass (load-time, free per-frame). 0 = off (the old look).
  floorCanopy: 0.5,
  // max mix toward the canopy tint at full tree density
  floorCanopyDarken: 0.78
  // the canopy tint is darkened by this for the FLOOR (shadowed understory, not crown)
};
var FLIGHT = {
  // The stick tilts the rotor disc and the disc does the pushing (sim/HelicopterSim.ts). Units: u, u/s, u/s², rad.
  enginePower: 30,
  // push at full forward lean. With the drag below: about 2.5 s from a hover to 90% of top speed
  linearDrag: 0.12,
  // thin drag (per s): how a slow drift dies. The rest of the drag is worked out so full stick = maxSpeed
  maxSpeed: 50,
  // level AIRSPEED at full stick. INSTRUMENTS.topSpeedKt and the wind track this
  windSpeed: 8,
  // u/s of drift at full wind strength: headwinds eat ground speed, tailwinds add to it
  windHoldSpeed: 14,
  // airspeed below which wind fades out, so a hover holds station
  controlResponse: 7,
  // per s: takes the step out of a key press. NOT where the weight lives
  pullResponse: 3,
  // per s: the same for the left stick coming back, so a snatched pull is still a smooth one
  // --- Leaning ---
  leanForward: 0.4,
  // disc tilt at full forward stick
  leanBack: [0.36, 0.54],
  // ...at full back, hover → top speed: the flare that stops you, a hard pull-up when fast
  leanSide: 0.33,
  // ...at full slide
  discResponse: 8,
  // per s: how quickly the disc follows the stick. Lower = heavier, slower to answer
  pushEase: 14,
  // spring on the disc's fore-and-aft tilt with the stick forward...
  pushOver: 8,
  // ...forward from nose-up, so shoving over the top isn't a jolt...
  flarePower: 0.5,
  // braking left in a flare at top speed (all of it by the time it's slow): speed runs off, it doesn't hit a wall
  pullEase: 5,
  // ...and with it back or let go: the nose eases up and eases level again. Lower = gentler
  holdGain: 0.03,
  // lean against the drift with the stick let go, per u/s (capped by HANDLING.*.holdLean)
  reversePower: 0.3,
  // push left once actually flying tail-first
  bankPull: 35,
  // sideways pull of a 45° bank: sets how steeply a given turn has to be banked
  maxBank: 1,
  // steepest commanded bank (57°)
  carveRate: 0.8,
  // turn rate at full side stick once moving; the bank is whatever carries that turn at that speed
  carveSpeed: [6, 20],
  // forward speed where the side stick goes from sliding sideways to turning
  carvePower: 0.65,
  // least forward push held through a full-stick turn, so banking doesn't brake
  pedalFade: 0.65,
  // share of the pedals' turn rate lost to the airflow at speed
  pedalBank: 0.16,
  // ...and the bank that comes with them there
  hoverBank: 0.07,
  // the lean into a pedal turn at a standstill
  sideDrag: [0.35, 0.55],
  // per s, hover → cruise: how fast a skid through a turn scrubs off. Lower = more drift
  turnBleed: 3,
  // speed lost in a steep turn
  // --- The tail ---
  yawRate: 0.8,
  // turn rate at full stick, middle of the speed range...
  yawHover: 1.25,
  // ...times this in a hover
  yawCruise: 0.85,
  // ...and this at top speed
  tailResponse: 7,
  // spring on the turn RATE: lower = the boom takes longer to get going and to stop
  tailDamping: 1,
  // below 1 it swings past and back: that reads as a wobble, not weight
  weathervane: 0.5,
  // how hard the fin turns the nose into a sideways slide
  // --- The fuselage hanging under the disc ---
  bodyResponse: 6.5,
  bodyDamping: 1,
  // below 1 it rocks past the lean and back: that reads as a wobble too
  cruiseLevel: 0.4,
  // share of the disc's nose-down tilt the cabin does NOT take at top speed
  diveCommand: 0.62,
  // extra nose-down at speed with the collective right down
  flareCommand: 0.16,
  // extra nose-up at speed with it right up
  maxBankHard: 1.2,
  maxPitchHard: 0.95,
  // --- Trading height and speed ---
  diveTrade: 0.5,
  // forward push per u/s of descent, at speed
  climbTrade: 0.14,
  // speed cost per u/s of climb, at speed
  diveSink: 18,
  // extra sink in a full dive at top speed
  flareLift: 0.28,
  // climb per rad of nose-up per u/s forward: a hard stop balloons...
  zoomLift: 0.5,
  // ...and this much more at top speed, where hauling back swaps speed for height
  bankSink: 4,
  // sink × (1 − cos bank): steep turns want a little collective
  // --- Collective ---
  climbSpeed: 18,
  // full UP, empty bucket
  hoverClimb: 0.8,
  // ...times this from a standing hover, until the rotor is out of its own downwash
  cleanAir: [6, 18],
  // the speeds where that happens
  descendSpeed: 20,
  // full DOWN
  collectiveResponse: 0.07,
  // vertical inertia (per-60fps factor): lower = heavier
  cushionSpeed: [10, 24],
  // slower than the first the ground cushion is full, faster than the second there is none
  settleRate: 4,
  // the cushion's sink limit on the deck...
  settleRise: 1.5,
  // ...plus this per unit of height
  // --- Air and load ---
  roughLean: 0.02,
  // in fully rough air: lean...
  roughYaw: 0.03,
  // ...nose wander (rad/s)...
  roughPush: 1,
  // ...sideways shove...
  roughLift: 0.8,
  // ...and bumps
  roughWind: 0.5,
  // roughness of a full-strength wind up high; half that down among the trees
  roughFire: 0.8,
  // roughness right over a fire
  fireLift: 2.5,
  // u/s of rising air over one
  fireAirReach: [90, 110],
  // how far out and how high up a fire stirs the air
  // --- Nothing on the hook: no line, no bucket, no drag of either. Quicker, never faster (map crossings are timed on maxSpeed). ---
  barePower: 1.15,
  bareNimble: 1.05,
  bareClimb: 1.1,
  slingTug: 0.6,
  // how hard a full bucket swinging on the line pulls the aircraft (u/s² per unit of swing)
  dropLift: 5,
  // u/s the aircraft jumps when a full bucket goes
  rotorSpin: 26,
  // main-rotor visual spin (rad/s)
  tailRotorSpin: 42,
  // tail-rotor visual spin (rad/s)
  startAltitude: 60,
  // start comfortably airborne in the taller band (was 30)
  // --- AGL flight band (replaces the old absolute min/maxAltitude) ---
  // The heli flies in a band that RIDES the flight floor from World.flightFloorAt,
  // so a fixed-clearance descent always lands the same height above whatever's
  // below — ground on land, the water surface over a lake. The floor itself bakes
  // in the surface-specific offset (canopy over land, scoop over water); these two
  // are an extra global band around it.
  minClearance: 0,
  // hover margin above the floor at full descent (0 = sit on the floor)
  skidSpeed: 12,
  // touching the ground slower than this (units/s, about 30 kt) is a landing, faster is a scrape...
  skidCrash: 28,
  // ...and from this fast (about 75 kt) it tears the aircraft apart
  skidDrag: 3,
  // per s: speed lost with the skids on the ground
  slopeRide: 8,
  // mountain maps: a slope rising at you slower than this (units/s) just carries the craft up
  slopeKeep: 0.45,
  // share of speed kept after hitting one that rises faster
  slopeBounce: 7,
  // ...and the climb (units/s) it is thrown into
  slopeHold: 0.7,
  // s before the same slope can hit again
  maxClearance: 444,
  // ceiling above the floor at full climb → 2000 ft at ~4.5 ft/unit (LOWERED from
  // 555/2500 ft — keep INSTRUMENTS.ceilingFt in lockstep so the altimeter scale stays right). A tall
  // band you can climb into; normal flying stays low near the floor.
  startClearance: 111,
  // AGL the QA / autostart spawn drops you in at (≈ 500 ft) — comfortably airborne
  // in the working band, NOT pinned to the ceiling like before (which read as "starts at 2500 ft").
  groundClearance: 0.5,
  // land floor = ground + this — a SMALL skid clearance so you can SET DOWN ANYWHERE on open
  // ground (not just pads), and the craft is never auto-lifted to clear terrain/canopy. It is NOT a canopy buffer:
  // the trees are an OBSTACLE the rotor crashes into (the tree-strike in CRASH/Game), not a floor that elevators you
  // over them. So you fly ABOVE the canopy to cross forest, or drop into a clearing to land — your blades just can't
  // touch the trees. (Was `canopyClearance: 8`, which held you 8u over the canopy and auto-climbed rising terrain.)
  scoopClearance: 2,
  // water floor = waterLevel + this — low enough that the slung bucket dips under
  // Landing pad (cold start): right around the base helipad the flight floor eases DOWN from the full
  // canopy clearance to this, so the heli rests ON the pad (skids down) and lifts off without snapping
  // up to canopy height. Blended over `padBlendRadius` units around the pad; beyond that the floor is
  // the usual canopy/scoop clearance — so this only affects the cleared base, not the bush.
  landClearance: 0.35,
  // floor clearance on the pad → the skids rest on the deck
  padBlendRadius: 26,
  // units over which the floor eases from the pad up to the normal flight floor
  // --- Weight coupling: a full bucket flies heavy and sluggish, recovers on drop ---
  // Each penalty is the fraction shaved off the parameter at a full (ratio = 1) bucket.
  payloadAccelPenalty: 0.35,
  // engine thrust loss when loaded
  payloadSpeedPenalty: 0.18,
  // top-speed loss when loaded → 80 kt empty drops to ~66 kt full
  payloadClimbPenalty: 0.4,
  // climb-rate loss when loaded — the main "heavy to fly" effect
  // A full bucket sags DOWN only slightly — it doesn't auto-descend, it just settles
  // a touch at neutral collective and takes longer to spool the climb (responsePenalty).
  // The heavy feel comes mostly from the climb/accel/speed penalties, not this. Fades
  // as water drains.
  payloadAttitudePenalty: 0.25,
  // slower to lean and to turn when full
  payloadCushionPenalty: 0.3,
  // the ground cushion holds up less of a full load
  payloadSink: 1.5,
  // gentle downward drift (units/s) at a full bucket (small on purpose)
  payloadResponsePenalty: 0.5
  // fraction of vertical responsiveness lost when full (laggier collective)
};
var STARTUP = {
  holdSeconds: 7,
  // continuous hold on START to bring the rotor from 0 → full RPM (matches the 7s engine-start clip, audio/HeliAudio.ts)
  spinDownSeconds: 3
  // RPM bleeds back toward 0 over this long when START is released before full
};
var WASH = {
  reach: 28,
  // AGL (units) below which the downwash reaches the surface (0 above) — the
  // wash is strongest on the deck and squared in the sim, so only genuinely low passes blow
  groundReach: 16,
  // AGL below which the in-ground-effect cushion builds (≈ a rotor span)
  groundLift: 6,
  // buoyant climb assist (units/s) at the surface, hover collective — gated
  // by collective so a full DOWN descent still bottoms out on the floor (scoop unaffected)
  // --- Water: the downwash dimples a lake into concentric rings under the heli ---
  rippleInterval: 0.13,
  // seconds between downwash ripple rings (reuses the B1 ripple pool)
  rippleStrength: 0.6,
  // ring punch at full wash (cf. WATER.dipStrength 0.45 / dropStrength 0.9)
  // --- Foliage: the canopy directly below flattens OUTWARD, away from the rotor ---
  foliageRadius: 24,
  // trees within this of the wash center bend (units)
  foliageBend: 1.8,
  // max outward crown displacement (units) at full wash
  // --- Fire: flames near the heli whip harder under the wash (cosmetic only) ---
  fanRadius: 20,
  // fires within this of the heli are agitated (units)
  fanStrength: 1
  // agitation fed to the flame shader at full wash, point-blank
};
var INSTRUMENTS = {
  topSpeedKt: 133,
  // empty FLIGHT.maxSpeed maps to this on the airspeed tape (raised WITH maxSpeed,
  // 30→42→50, keeping the world→kt scale constant (~2.67 kt/unit) so the aircraft reads honestly; the
  // faster Black Hawk still tapes well above this)
  ceilingFt: 2e3,
  // top of the AGL band (FLIGHT.maxClearance) maps to this on the altimeter (LOWERED
  // from 2500 with maxClearance 555→444 — same ~4.5 ft/unit scale, just a lower cap)
  maxVsiFpm: 1600,
  // full-collective climb (FLIGHT.climbSpeed) maps to this on the VSI
  lowAltFt: 250
  // altimeter reads LOW (red) below this AGL
};
var BUCKET3D = {
  ropeLength: 7,
  // rest hang below the cargo hook (units)
  bellyOffset: 1.8,
  // height above the skid line the hang is MEASURED from (how low the bucket rides). The drawn line meets
  // the airframe at its own cargo hook, `HELI_CLASSES[id].hook`.
  // --- Longline flex (visual sag) ---
  // A real longline isn't a rigid stick: it bows into a catenary whose depth scales
  // with load. A LIGHT bucket lets the line go soft and droop; a FULL bucket's weight
  // pulls it taut and nearly straight. Game draws the rope as `ropeSegments` short
  // members dipped by a mid-span sag interpolated from fill (purely visual, O(1)).
  ropeSegments: 10,
  // line subdivisions for the drawn sag (visual only)
  ropeSagEmpty: 1.3,
  // mid-span droop (units) at an empty bucket — soft, flexible
  ropeSagFull: 0.25,
  // mid-span droop at a full bucket — taut, nearly straight
  stiffness: 8,
  // LATERAL (XZ) spring — low so the pendulum has a ~2s natural period and actually swings
  damping: 3,
  // lateral sway bleed (ratio ~0.53: underdamped, oscillates a few times then settles)
  massEmpty: 1,
  massFull: 1.6,
  // a full bucket is heavier → more lateral lag/overshoot
  // How hard the heli's velocity drags the bucket's rest target back. Higher =
  // the bucket (and the rope with it) trail further behind the faster you fly.
  // At top speed this pushes the offset toward maxSwing so the rope rakes way back.
  swayFromVel: 0.09,
  // heli velocity blended into the rest target (turn/speed trail)
  fullSag: 1.5,
  // extra hang when full
  // Vertical follow is a per-frame lerp toward the hang target (NOT a spring — no
  // oscillation, just smooth lag), and it scales with load so the line FEELS as
  // flexible as it looks: a LIGHT bucket follows loosely (more vertical give), a
  // FULL bucket follows tightly (the taut, weighted line reads rigid). Per design
  // feedback: still no springy Y bounce, just softer give when light.
  verticalFollowEmpty: 0.32,
  // loose vertical follow when light — flexible
  verticalFollowFull: 0.55,
  // tight vertical follow when full — rigid
  // Pendulum swing of the BODY (visual): the bucket hangs ALONG the longline instead
  // of staying bolt-upright, so when it lags in a turn it visibly swings out like a
  // real slung load. 0 = always upright (old look), 1 = the body fully aligns with the
  // rope (a free bob). Partial so it leans into the swing rather than dragging sideways.
  swingTilt: 0.7,
  maxStep: 1 / 30,
  // clamp dt so the spring can't explode after a stall
  capacity: 100,
  refillRate: 45,
  // litres/sec while dipped — ~2.2s to fill the bucket
  // --- Drop behavior (two real bucket archetypes) ---
  // 'bambi' = a classic Bambi bucket: ONE tap fully dumps the load — the whole
  //           tank empties automatically (at dumpRate) and there's no way to drop
  //           "just a little". 'valve' = a valve-equipped variant: hold DROP to
  //           pour and RELEASE to pause, so you can split a load across passes.
  type: "bambi",
  dumpRate: 200,
  // litres/sec while a latched 'bambi' dump runs — full tank gone in ~0.5s
  dropRate: 120,
  // litres/sec while a 'valve' bucket is held open — a tank lasts ~0.8s
  dropRadius: 30,
  // world units a drop douses around the bucket — WIDE + forgiving (was 20): a near-miss or
  // a swung bucket still lands meaningful water on the fire, so you don't have to hover dead-on. Per-cell
  // potency is unchanged (the douse dilute term scales with this), it just covers ~2× the area → a typical
  // fire clears in 1–2 passes. The predicted-impact ring mirrors this exactly, so what you aim is what hits.
  dipThreshold: 1.2,
  // bucket fills while its UNDERSIDE is at/below the surface (deeper always counts), or
  // within this much ABOVE it — so a sunk or tipped-over bucket reliably scoops, not just a perfect surface kiss.
  dipReach: 4,
  // horizontal tolerance (units) on the water test — a swung/tilted bucket whose origin drifts
  // this far past a lake's shoreline still scoops, so "looks like it's in the lake" == "it fills".
  // Physical scoop tip: while the bucket is submerged it eases a forward tilt and a
  // small downward dip offset, then levels out when it lifts clear. Vertical follow
  // (load-scaled) keeps the dip smooth so mainly the tilt + tiny dip read.
  scoopTip: 0.5,
  // forward tilt (rad) eased in while submerged
  scoopDip: 0.6,
  // extra downward offset (units) while submerged
  tipEase: 0.2,
  // per-frame lerp toward the tip/level target
  // Soft rope constraint: the bucket may swing, but never past this horizontal
  // distance from the heli (the rope goes taut). Mostly-vertical 7-unit rope.
  maxSwing: 6.5,
  // max horizontal bucket offset from the anchor (units) — room to rake back at speed
  // --- Terrain & tree collision (Track C) ---
  // The slung bucket can't pass through the ground or the treetops: it rests on
  // whatever's under it and DRAGS while in contact, so flying low scrapes it along
  // the dirt and snags it in the canopy (deeper contact = grabbier). Carrying water
  // while scraping slops some of it out.
  bottomOffset: 0.72,
  // bucket underside below its origin (scaled body half-height, 1.2 × 0.6) — the contact point
  // --- Parked-on-the-ground pose (cold start / landed) ---
  // When the heli is sitting on the pad the slung bucket isn't dangling under the belly — a ground
  // crew lays it out on the deck just ahead of the nose, line slack. While the heli's AGL is below
  // `parkAgl`, Game parks the bucket `parkAhead` units in front of the nose (upright, no swing) and
  // hands back to the pendulum once it lifts off.
  parkAhead: 6.5,
  // units ahead of the nose the bucket rests while landed
  parkAgl: 1.6,
  // park the slung load while the heli is within this AGL of the pad (i.e. on the ground)
  groundDrag: 7,
  // horizontal velocity bled/sec while in contact (the scrape) — higher = grabbier
  grabDepth: 4,
  // penetration (units) at which contact drag DOUBLES — a tall canopy grabs hard
  spillDragMin: 4,
  // drag speed (units/s) below which a scrape is gentle enough not to slop water
  spillPerDrag: 0.5
  // litres slopped per (unit/s) of drag speed, per second, while scraping with water
};
var DROP_PHYSICS = {
  // Height band (bucket AGL, units). One-sided: full strength at/below bandHi (a deck dump is never
  // wrongly nerfed); only ABOVE the band does the load spread thin + weak.
  bandHi: 90,
  // top of the sweet spot (raised 70 → 90): at/below this bucket-AGL density=1, radius≈dropRadius —
  // a WIDE in-band window so you don't have to nail a precise low altitude; a normal-height run still bites full.
  ceilAGL: 200,
  // at/above here the load is mist: min density, max spread // ~900ft — you SEE it drift, it does ~nothing
  // Footprint growth with height (multipliers on BUCKET3D.dropRadius).
  tightRadiusMul: 0.9,
  // radius mult on the deck — a tight, dense splash (0.9·30≈27u)
  wideRadiusMul: 1.7,
  // radius mult at/above ceilAGL — a wider thin veil (1.7·30≈51u), but still realistic
  // Effectiveness (per-litre density) above the band.
  minDensityMul: 0.2,
  // density at ceilAGL — mist does ~20% per-litre work (eased 0.12 → 0.2 so a high drop is weak, not useless)
  areaFalloff: 1,
  // 0 = density-only high penalty, 1 = full 1/areaRatio per-cell dilution as the disc widens
  // Radial coverage within the disc (EDGE falloff): water peaks at center, tapers to the rim.
  edgeFloor: 0.45,
  // min coverage at the very rim (0..1) — a near-miss / edge clip still lands REAL water
  // (rim ≈ half the center, not 1/8th): you don't have to be pixel-perfect, but dead-on is still best
  coverWetFloor: 0.6,
  // FLOOR on the wet-firebreak coverage — keep the HOLDING LINE broad even on edge hits
  // (decouples "edge doesn't extinguish" — good — from "edge doesn't hold a line" — a separate, riskier nerf)
  // Intensity resistance (DEAD-ON-HOT): a hotter cell absorbs less knock per litre → multiple passes.
  hotResist: 0.2,
  // diminishing-returns strength (0=flat/old, 1=max). Eased 0.4 → 0.2 so a hot crown cell
  // no longer shrugs off water — a dead-on full pass drives even a max-heat cell to 0 (extinguish, don't grind).
  hotResistFloor: 0.3,
  // least a fully-hot cell is knocked vs flat — hot cells still take real damage, just resist
  // A cell whose heat a drop knocks to/below this is OUT for good: it drops to 0 and SCORCHES to mud (locked —
  // a doused-out cell can't re-light). This is what makes a fire reliably SHRINK as you bucket it and turns the
  // orange ground BLACK, instead of leaving a faint re-flaring ember. Above the lock (edge clip / thin high drop)
  // a cell keeps its heat and re-flares (slowly, per FIRE3D.cellRegrow). Set ≈ the lowest live heat that still reads.
  extinguishLock: 0.3,
  // Wind drift of the impact point (falling water is carried downwind; more the higher you drop).
  fallG: 42,
  // gravity (u/s²) for fall-TIME only. = SPRAY.gravity so the douse offset & the visible spray fall in lockstep
  v0Down: 16,
  // initial downward droplet speed (= SPRAY.speedDown) for the exact fall-time form
  windDriftGain: 4,
  // world u/s of horizontal drift per 1.0 wind.strength — eased so wind nudges the drop
  // off target without yanking it off the fire (you still lead into the wind, but a calm drop lands true)
  windDriftMax: 22,
  // hard clamp on total drift (≈0.85·dropRadius) so a centered drop can still partially connect
  minDriftAgl: 2
  // below this AGL fall-time≈0 → no drift (avoids sqrt noise when the bucket scrapes the canopy)
};
var DROP_FX = {
  ringScale: 0.65,
  // the predicted-impact RING is drawn at this fraction of the douse footprint radius — a tighter,
  // less cluttered reticle that marks the DENSE CORE of the splash (where coverage peaks). Water still lands across
  // the full, wider footprint, tapering to the rim (DROP_PHYSICS.edgeFloor) — so the ring under-shows the splash
  // (the forgiving direction: you always soak at least the ring). VISUAL ONLY — never feeds the douse.
  markerShowAGL: 110,
  // show the predicted ring only below this bucket AGL (raised with the wider in-band window) // above = cruising, no clutter
  markerColorInBand: 4841632,
  // green-cyan: this drop will bite
  markerColorTooHigh: 16757322,
  // amber: weak/dispersed (matches the existing crew-toast amber)
  markerColorWide: 16734810,
  // red: predicted center far from any live fire — you'll miss
  markerWideDist: 42,
  // units from the nearest live fire beyond which the ring reads as a MISS (red) — raised with
  // the wider dropRadius so the ring only warns "you'll miss" when the bigger splash genuinely won't reach the fire
  markerHideDist: 180,
  // no active fire within this of the predicted center → hide the ring (not on a run)
  markerMinOpacity: 0.18,
  // floor opacity (too-high fades toward this)
  markerMaxOpacity: 0.75,
  // in-band opacity — bright = confident
  markerLift: 0.4,
  // raise the decal above terrain to avoid z-fight
  resultDirectFrac: 0.45,
  // heatRemoved/heatPresent at/above which a drop is a "Direct hit"
  resultEdgeFrac: 0.12,
  // below direct, above this = "Edge only"
  resultTooHighEff: 0.5,
  // average density below which the readout calls it "Too high — dispersed"
  resultGaugeTintMs: 1100
  // ms the water gauge flashes its result color
};
var FIREHEAD = {
  minHeat: 0.18,
  // a fire must be at least this hot (intensity×size) to mark a head (skip dying embers)
  color: 16769712,
  // pale amber: distinct from the green drop ring and from the flames
  lead: 12,
  // how far downwind of the fire centre the chevron sits (units) at full size + full wind
  sizeBase: 5,
  // chevron size (units) at size class 0
  sizePerSize: 5,
  // + this × the fire's size class — a big blaze gets a bigger head marker
  lift: 0.5,
  // height above the ground (avoid z-fight on slopes)
  minShare: 0.6,
  // only heads at least this hot next to the strongest get a mark
  baseOpacity: 0.6,
  // peak opacity of the STRONGEST head
  minOpacityFrac: 0.35,
  // a weaker head dims to this fraction of baseOpacity, so the MAIN head pops
  pulseHz: 2,
  // pulse rate (Hz) — a live, attention-drawing throb
  pulseDepth: 0.35
  // how deep the pulse modulates opacity (0 = steady, 1 = full blink)
};
var HELI_CLASSES = {
  "bell-205a1": {
    id: "bell-205a1",
    hook: [2.4, 0.5],
    side: [2.2, 0.95, 1.75],
    capacity: 100,
    fillRate: 45,
    powerMul: 1,
    speedMul: 1,
    climbMul: 1,
    yawMul: 1,
    dragMul: 1,
    controlMul: 1,
    collectiveMul: 1,
    toughness: 1
  },
  "bell-212": {
    id: "bell-212",
    hook: [2.4, 0.5],
    side: [2.2, 0.95, 1.75],
    capacity: 150,
    fillRate: 55,
    powerMul: 1.15,
    speedMul: 1.12,
    climbMul: 1.1,
    yawMul: 1.05,
    dragMul: 0.92,
    controlMul: 0.95,
    collectiveMul: 0.95,
    toughness: 1.15
  },
  "uh-60": {
    id: "uh-60",
    hook: [2.4, 0.5],
    side: [2.4, 0.95, 1.9],
    capacity: 200,
    fillRate: 70,
    powerMul: 1.4,
    speedMul: 1.34,
    climbMul: 1.25,
    yawMul: 1.25,
    dragMul: 0.78,
    controlMul: 0.82,
    collectiveMul: 0.82,
    toughness: 1.3
  }
};
var HEALTH = {
  lowWarn: 0.3,
  // health gauge flashes below this
  hardLandingSink: 14,
  // sink rate (units/s) a floor contact must beat to be a SAFE settle (no damage)
  impactDmgPerUnit: 0.05,
  // health lost per (unit/s) of sink ABOVE hardLandingSink on a SURVIVABLE hard landing
  // Catastrophic-impact gate ("over 50% → you explode"). A landing's SEVERITY ramps 0→1 across
  // [hardLandingSink … fatalSink]; once it crosses `explodeSeverity` the touchdown is fatal — the
  // airframe is destroyed outright and blows up where it sits (no slow bleed). 0.5 puts the
  // explosion threshold at the midpoint sink rate ((14 + 34) / 2 = 24 units/s) — a normal full-down
  // descent (~18 u/s) only dents; a committed dive-bomb into the deck blows up.
  fatalSink: 34,
  // sink rate (units/s) that reads as 100% severity (a vertical slam)
  explodeSeverity: 0.5,
  // severity fraction (0..1) at/above which the impact is unsurvivable → explode
  repairPerSec: 0.1
  // health/sec restored at a base (slower than refuel — no free instant patch)
};
var CRASH = {
  // --- Tree strike (the airframe flies into the canopy) ---
  heliRadius: 5,
  // horizontal collision reach of the airframe + rotor disc (units), added to a tree's core
  canopyCore: 0.62,
  // fraction of a tree's canopy radius that's a SOLID strike core (the outer fringe is just needles, no hit)
  strikeBite: 3,
  // a treetop must rise this far ABOVE the heli's belly (within reach) to be a fatal strike — raise to soften
  bodyRadius: 2.2,
  // the cabin itself: this close to the trunk...
  bodyBite: 1,
  // ...a treetop only has to reach this far above the skids
  warnBite: 1.5,
  // ...and this far above the belly to raise the "TERRAIN — PULL UP" caution (an early read on a rising canopy)
  warnSeconds: [1],
  // call TERRAIN when the ground crosses the track this many seconds ahead (mountain maps: MOUNTAIN.warnSeconds)
  // --- The fall after a strike (crumble + drop to the ground) ---
  gravity: 30,
  // downward accel (units/s²) once the engine is dead and the airframe is falling
  maxFall: 60,
  // terminal sink (units/s) of the dead airframe
  fallDrag: 0.5,
  // per-sec horizontal velocity bleed while tumbling (carries some momentum INTO the trees, then bleeds)
  initialDrop: 6,
  // immediate downward kick (units/s) at the strike instant so a climbing heli still falls, not floats
  tumbleYaw: 4.6,
  // with no tail rotor to hold it, the airframe winds up to this spin (rad/s)...
  tumbleBuild: 1.3,
  // ...at this rate (per s)
  tumbleRoll: 0.7,
  // how far it rolls each way as it goes round (rad)
  tumblePitch: 0.62,
  // nose-down it settles at (rad)
  rotorCutSeconds: 1.1,
  // rotor RPM bleeds 1 → 0 over this once the engine is dead (the disc winds down as it falls)
  // --- Detonation burst (cosmetic — reuses the ember + smoke pools, no new scene objects) ---
  explodeEmbers: 30,
  // sparks thrown when the wreck blows up
  fallAbove: 5,
  // killed higher up than this (a wall, a mid-air) it falls first, then hits
  // --- Hitting the ground: it breaks up and the pieces go their own way (sim/WreckSim, vfx/CrashScene) ---
  wreckGravity: 17,
  // units/s² on the pieces: lighter than the fall, so a bounce can be read
  bounce: 0.28,
  // share of a knock a piece comes back with
  friction: 0.7,
  plough: 0.9,
  // per s: speed lost to soil and brush while touching, on top of friction
  maxSpin: 9,
  // rad/s
  waterDrag: 2.2,
  // per s, in the water
  sinkSpeed: 1.1,
  // units/s it goes under at
  slowFor: 0.7,
  // s of slow motion at the moment of impact...
  slowTo: 0.35,
  // ...starting at this share of normal speed
  tailShare: 0.44,
  // the tail boom breaks off this far along from the tail
  scraps: 16,
  // bits of skin thrown off
  blastAfter: [0.55, 1.3],
  // s from the impact to the fuel going up: once it has nearly stopped, within these
  blastSpeed: 9,
  // "nearly stopped"
  burnFor: 40,
  // s the wreck burns
  charFor: 1.2,
  // s the paint takes to blacken once it burns
  orbit: 0.16,
  // rad/s the camera drifts round it
  follow: 7,
  // per s: how closely the camera keeps up with the falling airframe
  standBack: [8, 4.5],
  // extra distance and height of the camera through a crash
  holdAfter: 2.6,
  // s to watch it burn before the game moves on (respawn, or the end card)
  // --- GPWS-style descent warnings (the "proper warning" before you break the airframe) ---
  // Surfaced as a flashing centre caption (HUD.setAlert) so a player gets honest notice before a slam:
  // a SINK RATE caution while descending fast and low, escalating to PULL UP when the arrival would be
  // fatal. cautionAlt/pullUpAlt gate them by AGL so they never nag during normal high cruise.
  sinkCautionRate: 15,
  // descending faster than this (units/s) while low → "SINK RATE" caution (≈ HEALTH.hardLandingSink:
  // a touchdown at this sink would START denting the airframe, so the caution tracks a real consequence — not a nag)
  sinkWarningRate: 20,
  // ...this fast while VERY low → escalate to "PULL UP" (nearing the HEALTH explode threshold — you'll wreck it)
  cautionAlt: 90,
  // only warn when within this AGL of the floor (≈400 ft) — silent while cruising high
  pullUpAlt: 40
  // "PULL UP" / "TERRAIN" only fire this close to the ground (≈180 ft)
};
var BRIDGE = {
  enabled: true,
  // Span `river` (an authored RegionRiver name) at the point nearest `near`. `name` labels the clean-pass radio call.
  sites: [
    { name: "Churchill Crossing", river: "Churchill River", near: { lat: 56.683, lon: -106.099 } },
    // remote reach NW of Missinipe, clear of the lakes either side
    { name: "Saskatoon", river: "S Saskatchewan river", near: { lat: 51.963, lon: -107.126 } }
    // a straight reach just upriver of the city
  ],
  // --- Crossing search: land both ends on DRY banks instead of snapping to the raw nearest point ---
  crossingSearch: 90,
  // how far (units) from `near` to hunt along the river for a straight, clean crossing
  elbowRoom: 60,
  // wanted distance from any lake, other river or town centre, so the valley has land to shape
  // --- Road integration (only used when ROADS.enabled) ---
  roadSnapDist: 90,
  // pull a road's river crossing onto a bridge centre when it passes within this (units); 0 = off
  deckRideMargin: 3,
  // extend the on-deck footprint by this when draping a road so it fully rides the deck
  // --- Structure ---
  span: 84,
  // deck LENGTH, bank to bank
  roadway: 6.4,
  // deck WIDTH: two lanes, narrower than the helicopter is long
  archHalf: 26,
  // half-width of the clear opening between the arch feet
  springY: 3,
  // height of the arch feet above the river
  deckClearance: 15,
  // underside of the arch at mid-river, above the water: the headroom you fly under. The belly has
  // about 10 of it once the rotor clears, so even a hanging bucket (7 of rope) stays dry.
  deckThickness: 1.8,
  // arch crown + road slab
  railHeight: 1.05,
  // railing above the road, the only thing standing above the deck besides four low lamps
  // --- Collision (airframe vs bridge; engine-agnostic, in meshes/bridges.ts) ---
  heliReach: 4.5,
  // horizontal collision radius of the airframe + rotor disc added to every solid part
  heliTopRise: 5,
  // how far the rotor disc sits ABOVE the belly
  // --- Clean-pass reward (recognition only) ---
  rewardCooldown: 5,
  // seconds before another clean pass-under can be acknowledged again (no hover-farming)
  // --- River valley: World.applyBridgeValleys raises the banks to deck level around each bridge. The rise follows the
  // distance from the real shoreline (river bends and lakes included), so the bluffs track the water. RAISE-only,
  // smooth (quintic), no rng, resolved once at load. ---
  valley: {
    enabled: true,
    beach: 3,
    // level strip left beside the water before the bluff starts
    wall: 24,
    // width of the bluff from beach to full height; wider = gentler
    alongHalf: 24,
    // half-length of the full-height valley along the river
    alongTaper: 60,
    // distance over which it eases back to natural ground up and downriver
    approach: 14,
    // how far past the deck ends the ground holds deck height
    acrossTaper: 85
    // distance over which it then eases back to natural ground
  },
  // --- Approach road: a gravel track from each end that winds off and fades into the bush ---
  track: { width: 2, length: 74, bend: 34, clear: 8 }
};
var LAKES3D = [
  { x: -120, z: -70, r: 32 },
  { x: 150, z: 50, r: 28 },
  { x: 40, z: 175, r: 34 },
  { x: -175, z: 150, r: 26 }
];
var FIRE3D = {
  count: 3,
  // fires at the start — a few seeds that GROW, not a map full of blazes
  maxIntensity: 100,
  regrowth: 3.5,
  // intensity/sec when ignored (scaled by remaining fuel — a starved fire burns weaker)
  spreadIntervalMs: 4500,
  // creep cadence (quickened — fires feel alive, still winnable on mobile)
  spreadChance: 0.2,
  // per established active fire, per tick
  spreadDistance: 30,
  // world units a new fire spawns from its parent
  maxActive: 14,
  // hard cap — spread can't run away (also the FireMesh pool size)
  // Douse is by VOLUME of water delivered, not by time, so a fast one-shot dump
  // and a slow valve pour knock a fire down by the same amount per litre. With
  // capacity 100 and maxIntensity 100, ~1.2 means a full tank kills a full fire
  // (with margin) — and a half-load valve drop knocks it halfway. (Track C.)
  dousePerLitre: 1.2,
  // fire intensity removed per litre of water landing in radius
  // --- C3: fuel depletion (fires burn out) ---
  // Each fire carries a local fuel reserve that drains while it burns; at zero the
  // fire self-extinguishes and SCORCHES its patch (so it can't immediately reignite).
  // Intensity's ceiling tracks remaining fuel, so an ignored fire visibly dies down as
  // it starves. Depletion keeps a SMOLDER FLOOR (it never scales to zero with intensity)
  // so fuel reaches 0 in finite time — without it the fuel↔intensity coupling decays
  // exponentially and the fire asymptotes, never actually burning out.
  fuelStart: 1,
  // initial fuel reserve (0..1)
  burnRate: 0.03,
  // fuel/sec consumed at full intensity → a full fire burns out in ~55s if ignored
  smolderFloor: 0.35,
  // min fraction of burnRate a knocked-down fire still consumes (guarantees burn-out)
  scorchStrength: 0.85,
  // how much a burned-out cell's flammability is knocked down (0..1)
  // --- C3: wet firebreaks (doused ground resists reignition) ---
  firebreakStrength: 0.9,
  // flammability knockdown in cells hit by a drop (0..1)
  firebreakCooldownMs: 14e3,
  // how long a wet cell takes to dry back to flammable
  gridCells: 48,
  // suppression-grid resolution per side (fixed-size Float32Arrays; ~12.5u cells)
  // --- C3: slope-driven spread (fire climbs) ---
  slopeBias: 0.6,
  // 0..1 — how hard spread direction is pulled toward the local uphill vector
  // --- C3.1: size classes + growth + re-flare (a fire is a GROWING footprint, not a dot) ---
  // Each fire carries a `size` 0..1 (an NWCG Class-A spot → big blaze). It IGNITES small,
  // GROWS while it burns, and its intensity ceiling — and thus flame length, glow, and smoke —
  // rises with size. A fire only throws spot fires once grown past `spreadSizeThreshold`.
  // Dousing knocks down BOTH intensity and size; a fire is only OUT once knocked down AND
  // shrunk under `killSize`, so a big blaze RE-FLARES from its remaining size/fuel and takes
  // several passes (its smoke obscures it, too → genuinely hard to fight).
  initialSize: 0.35,
  // size of the opening fires (already established — immediate action)
  sizeStart: 0.12,
  // size of a freshly-spotted fire (a small Class-A ignition that must grow)
  sizeGrowth: 0.034,
  // size/sec gained at full intensity+fuel → a spot takes ~70–90s to reach a blaze
  // (slowed from 0.05 — fires escalate more gradually so the player has time to read + attack a front)
  sizeIntensityFloor: 0.22,
  // intensity ceiling fraction at size 0 (a tiny fire still has short flames)
  spreadSizeThreshold: 0.4,
  // a fire must reach this size before it can spot new fires
  sizeBurnBase: 0.5,
  // fuel-burn rate fraction at size 0 (small fires barely consume; big ones race)
  reflareBoost: 1.2,
  // extra intensity regrowth per unit size → big fires re-flare fast after a knockdown
  sizeDousePerLitre: 45e-4,
  // size shrunk per litre (a full 100L tank ≈ −0.45 size → a big blaze needs ~2–3 passes)
  killSize: 0.15,
  // a fire is OUT only once intensity hits 0 AND size drops under this
  // --- C5: CELLULAR FIRE FIELD (the real propagation model) ---------------------------
  // Fire is now a FIELD, not a handful of objects: a fixed grid of cells, each with a
  // `fuel` reserve (sampled once from world.fuelAt → forest burns, rock/water/road don't)
  // and a live `heat`. A burning cell PRE-HEATS its neighbours, weighted by wind, slope,
  // and their fuel; once a neighbour's accumulated pre-heat crosses the ignition
  // threshold it lights — a genuine advancing front that spots downwind and stalls at
  // firebreaks. The ≤maxActive flame MESHES are just a view of the hottest cell clusters.
  fireCells: 160,
  // grid resolution per side AT THE CANONICAL SQUARE WORLD (160² over the 2100u map ≈ 13.125u
  // cells) — this fixes the CANONICAL CELL SIZE `CELL_U = WORLD3D.size / fireCells = 13.125u`. Rectangular /
  // resized maps keep that SAME physical cell size (nx = round(sizeX/CELL_U), nz = round(sizeZ/CELL_U)) so the
  // fire game never silently rescales — see `fireGridFor` in sim/FireSystem.ts. (bumped 128→160 earlier so the
  // bigger world keeps fire fronts crisp; the forest cut below funds the extra grid cost)
  surveyAtLoad: 1e6,
  // above this many cells the fuel and height under them are read as fire arrives, not at load
  maxCells: 25600,
  // 160² — the fire-grid CELL BUDGET (mobile cap on the per-frame Float32Array cost). A province
  // larger than ~2100² at the canonical cell size would exceed this; `fireGridFor` then COARSENS the cell size
  // (cellSize = max(CELL_U, √(area/maxCells))) so SK and bounds-SK are untouched and only oversized maps coarsen.
  blobCells: 24,
  // coarse grid the field is clustered into → up to maxActive rendered "fires"
  townFuel: 0.7,
  // fuel in a baked town's streets and yards: enough for a front to reach the buildings, slower than forest
  seedHeat: 0.2,
  // heat a freshly-ignited cell starts at (0..1) — a weak lick that must build
  seedRadiusU: 13,
  // radius (WORLD UNITS) of the disc lit when a fire is seeded/spotted — start as a SPOT.
  // Authored in units (≈1 cell at CELL_U=13.125) not cells, so a coarser grid still seeds the same physical spot.
  cellRegrow: 0.03,
  // heat/sec a burning cell climbs toward its fuel ceiling — kept VERY LOW so a fire
  // barely re-heats: a cell you knock down but don't fully clear creeps back only slowly, so dousing makes
  // monotonic progress instead of racing a re-flare, and a fresh ignition builds gradually. (A wet cell's
  // regrow is near-frozen on top of this via wetRegrowSuppress below.) Established blazes still START hot —
  // missions seed them at an explicit per-size-class heat (scenario SIZE_CLASS), this only governs re-climb.
  cellBurnRate: 0,
  // fuel/sec a cell consumes at full heat. 0 = fires NEVER self-extinguish: a fire
  // burns until the PLAYER waters it out (you can't win by waiting). Kept as a lever — raise it to let
  // neglected fronts slowly starve again, but the design intent now is a persistent, player-fought blaze.
  cellSmolderFloor: 0.3,
  // min fraction of burn consumed when barely lit (only matters if cellBurnRate>0)
  charHeat: 0.5,
  // a cell must burn at least this hot to start charring its ground (the scar)
  charTime: 22,
  // seconds of hot burning before the ground blackens → `scorch` (visual scar; trails the front)
  // A doused-but-still-lit cell's regrow is suppressed while its ground is WET (set by a drop):
  // the knockdown HOLDS for ~the firebreak cooldown, then re-flares as it dries — so water is a
  // tactical holding action on a big blaze (knock the head, re-hit or cut a line), not a delete
  // button. A young/cool cell still dies outright in one good drop. (Track C — suppression depth.)
  wetRegrowSuppress: 0.85,
  // fraction of regrow removed in a fully-wet cell (0 = no effect, 1 = frozen)
  // Spread is SLOW and DIRECTIONAL: a creeping flank, a faster head running downwind. Base
  // time-to-ignite ≈ igniteThreshold / (spreadRate·heat·weight) − preheat decay, so these two
  // set the creep. These are the CALM BASELINE (eased hard — "spread was insane"): flat/no-wind
  // ≈ a cell every ~11s (~1 u/s); downwind head ≈ ~4s (~3 u/s). Each MISSION then dials the pace
  // up or down with `fire.spreadScale` (catalog.ts → FireSystem) — a near-static tutorial spot at
  // 0.25, a screaming firestorm at 1.3 — so spread is tuned PER MISSION instead of one hot rate.
  spreadRate: 0.2,
  // pre-heat deposited per (neighbour · heat · sec) — lower = slower creep (eased 0.34 → 0.2)
  igniteThreshold: 1.7,
  // pre-heat a cell must accumulate before it ignites — higher = slower (raised 1.25 → 1.7)
  preheatDecay: 0.34,
  // per-sec bleed of un-ignited pre-heat (raised: a stalled flank cools off faster, so creep dies)
  windSpread: 1.7,
  // extra pre-heat multiplier for a downwind neighbour (eased 2.6 → 1.7: the head still
  // RUNS with the wind, but no longer outpaces the player — reading the wind stays the core skill)
  slopeSpread: 1.3,
  // extra pre-heat multiplier for an uphill neighbour (eased 1.8 → 1.3 — fire still climbs)
  slopeRef: 6,
  // height diff (units) between cells that counts as a "full" slope for spread
  wetResist: 4,
  // a doused (wet) cell's ignition threshold is multiplied up to this — firebreaks hold
  minFuel: 0.06,
  // a cell below this fuel can't ignite or sustain (front stalls in thin fuel)
  spotChance: 18e-4,
  // per hot cell, per sec: throw an ember ahead — RARE, only in strong wind (eased 0.004 →
  // 0.0018, and scaled by the mission's spreadScale). Gated in code on wind + a very hot source — stops "fireworks".
  spotDist: 34,
  // how far downwind (units) a spotting ember lands — ~3 cells: stays VISUALLY
  // ATTACHED to the head (reads as the front advancing, not a new fire teleporting across the map)
  // CONTAINMENT (the "tide turns" rule — completability guarantee for `extinguishAll` score races like
  // Daily Burn). A mission may set `fire.containAfter` (FireTuning) = the number of fires the pilot must
  // knock out before the blaze is CONTAINED: from that moment the front stops throwing NEW spot fires and
  // its creep is throttled to `containedSpreadScale`, so the remaining fire can only SHRINK (doused cells
  // scorch permanently → no new heads can out-breed one bucket). Without this, a windy "clear every fire"
  // day can refill to the cap faster than a solo pilot clears it — a never-ending treadmill. Omit
  // `containAfter` (or 0) → no containment, existing missions byte-identical.
  containedSpreadScale: 0.2,
  // spread-rate multiplier once a mission's `containAfter` fires are out (spotting → 0
  // entirely). 0.2 = a slow residual creep the bucket trivially outpaces; raise toward 1 to keep more pressure.
  litresToClear: 35,
  // water litres that fully zero a cell's heat. A full 100L bambi dump (knockRef≈2.9) DECISIVELY
  // clears the cells it lands on — every cell in the ~27u disc is driven to 0, SCORCHES to mud, and locks out
  // (can't re-light). So actively bucketing a fire puts it OUT (was 135 > the 100L tank → impossible to clear a hot
  // cell; eased again 45 → 35 so it's reliably easy). A fire wider than one disc is walked pass by pass (≈1–2 passes
  // for a typical fire with the wider dropRadius); bigger buckets (212/UH-60) clear more. Pairs with DROP_PHYSICS.extinguishLock.
  fullSizeArea: 7924,
  // burning FOOTPRINT (world-u²) that reads as cluster size 1 (≈46 cells at CELL_U=13.125²).
  // Authored as an AREA so re-resolution converts it to this map's cells (round(area/cellSize²)) and the flame/
  // smoke scale tracks the same PHYSICAL footprint regardless of grid resolution. (raised earlier for the larger fronts)
  fireArea: 1378,
  // world-u² that counts as one "fire" for the burned-out / doused scoring counters (≈8 cells at CELL_U²)
  repMinHeat: 0.15,
  // minimum clustered heat for a cluster to be a rendered fire (below → it's out)
  repCellMin: 0.06,
  // a cell must be at least this hot to count toward a render cluster
  // --- C5: consequences (trees / fauna / smoke read the field) ------------------------
  treeIgniteHeat: 0.25,
  // a tree whose cell heat exceeds this catches fire
  treeBurnTime: 4.5,
  // seconds for a lit tree to char + collapse its canopy into a black snag
  treeScanInterval: 0.3,
  // seconds between (throttled) tree-ignition scans of the field
  faunaFleeHeat: 0.12,
  // fire heat near a critter (in its sample radius) that triggers PANIC
  faunaFleeRadius: 60,
  // how far a critter "senses" fire (units) → flees before it's on top of it
  faunaPanicSpeed: 7,
  // panic run speed (units/s) — ~4× the calm wander
  smokeBlindRadius: 130,
  // how far upwind of the camera fire heat is gathered into a blinding veil
  smokeBlindMax: 0.82
  // peak opacity of the smoke veil when the camera is deep in the column
};
var STRUCTURES = {
  cabinCount: 5,
  // wooden cabins seeded in flammable forest (where the fire goes)
  depot: true,
  // one larger lakeside base/depot
  threatRadius: 34,
  // a fire within this (world units) of a structure damages it
  damagePerSec: 0.06,
  // health/sec lost to a point-blank, full-intensity fire → ~17s to destroy
  minFromOrigin: 90,
  // keep structures off the player's spawn
  cabinSpacing: 55,
  // minimum spacing between structures (world units)
  // Buildings must read as SHORTER than the boreal canopy (trees are ~6–8 units tall):
  // cabin roof-peak ≈ cabinSize × 2, depot ≈ depotSize × 1.1, so keep these well under ~3.
  padRoom: 16,
  // no home's middle stands nearer than this to a landing spot: the painted ring and rotor clear of the wall
  cabinSize: 1.8,
  // cabin half-extent (units) → ~3.6u to the ridge, below the treetops
  depotSize: 3.6,
  // depot half-extent (units) → a wide, low lakeside base (~4u tall)
  // Per-cabin variety (deterministic from each structure's id) so a hamlet reads as
  // distinct dwellings, not stamped clones. Footprint/height jitter + a small palette of
  // boreal log/roof tints, and a chance each cabin gets a woodpile or a lean-to shed.
  sizeJitter: 0.18,
  // ± fraction applied to cabin body width/depth/height
  logTints: [7031343, 8017462, 6242601, 7426096, 5191202],
  // weathered log walls
  roofTints: [4861724, 3947059, 5586986, 3289131],
  // shingle / tin / tar-paper roofs
  woodpileChance: 0.5,
  // chance a cabin gets a stacked-log woodpile beside it
  shedChance: 0.4,
  // chance a cabin gets a small lean-to shed
  // Cabin detailing — the homestead read from the chase cam (all procedural, built once). The roof
  // peak stays ~4u, still well under the ~6–8u boreal canopy, so cabins don't poke above the trees.
  roofRiseFactor: 0.9,
  // gable rise as a fraction of cabinSize (the pitch)
  roofOverhang: 0.28,
  // eave/gable overhang as a fraction of the body footprint (real eaves, not flush)
  foundationTint: 5196356,
  // stone/earth footing skirt at the base (grounds the cabin)
  trimTint: 9075294,
  // window/door frame
  windowTint: 2367257,
  // dark glazing (kept emissive-free so the fire glow owns the emissive channel)
  porchChance: 0.45,
  // chance of a covered front porch (two posts + a low shed roof)
  stovepipeChance: 0.4
  // chance the chimney is a thin metal stovepipe instead of a stone stack
};
var STRUCT_FIRE = {
  // Flame footprint passed to the flame's setSize (0..1). The flame rises ~15u×size, so these scale
  // the blaze to the building: a cabin burns modestly, the base goes up big.
  cabinFlameSize: 0.16,
  depotFlameSize: 0.4,
  // Flame brightness ramps in the instant a building catches (a flare-up) and roars as it chars:
  // intensity = clamp(flameBase + healthLost × flameGain).
  flameBase: 0.5,
  // intensity at the moment of ignition — an immediate, visible flare
  flameGain: 0.5,
  // extra intensity as it burns down toward destruction
  glowHDR: 2.6,
  // peak emissive multiplier on the timber at full burn (HDR → blooms at night)
  // Smoke + sparks thrown off a burning building into the shared pools (scaled by burn).
  smokePuffsCabin: 2,
  // smoke puffs/burst off a burning cabin
  smokePuffsDepot: 5,
  // the base belches a much heavier column
  smokeCrownCabin: 4,
  // height (units) above the base where a cabin's smoke column starts
  smokeCrownDepot: 6,
  emberRateCabin: 0.5,
  // share of the per-burst ember budget a cabin throws (0..1)
  emberRateDepot: 1,
  // the base showers sparks
  // Progressive collapse: char + sag begin at this fraction of health lost and complete at
  // destruction (was a single binary slump the instant before it was already gone).
  collapseStart: 0.45,
  // Relative heat a burning structure contributes to the HeroFireLights candidate pool, so a burning
  // town actually lights the night (the base reads hotter and reaches farther).
  lightHeatCabin: 0.5,
  lightHeatDepot: 0.85,
  igniteCooldown: 18
  // seconds between pooled "cabins alight" callouts so a hamlet doesn't spam comms
};
var COMMUNITIES = {
  baseCount: 4,
  // lakeside BASES seeded across the map — refuel/repair pads (the FIRST is "home", where
  // you cold-start; the other three are forward bases you can also set down on). Each sits on its own
  // lake (a scoop source on hand) and they're spread apart so "nearest base" means different ones as you
  // range across the map. Only the HOME base is a damageable depot Structure; the forward bases are pure
  // refuel infrastructure (helipad + dock + label), so they never pad a mission's `protect` survivor count.
  baseSpacing: 360,
  // min spacing between bases (units) — spreads the four across the 1500u map
  townCount: 5,
  // small forest hamlets seeded across the map (the bases are extra)
  minFromOrigin: 130,
  // keep towns off the player's spawn (units)
  spacing: 200,
  // minimum spacing between community centers (units) — towns feel distinct
  clusterRadius: 26,
  // cabins of a hamlet scatter within this of its center (units)
  cabinSpacing: 9,
  // min spacing between cabins WITHIN a hamlet (tight, village-like)
  cabinsMin: 3,
  // fewest cabins in a hamlet
  cabinsMax: 6,
  // most cabins in a hamlet
  remoteCabins: 3,
  // lone trapper cabins out in the bush (spread bait), beyond the towns
  baseShoreSearch: 48,
  // how far past a lake's edge to ray-march for the base's dry shore
  // Cleared yard around each settlement: trees thin out and the ground reads as a trampled
  // dirt clearing, so a hamlet looks lived-in (not boxes buried in forest). The same radius
  // suppresses the forest scatter and sizes the dirt decal under the buildings.
  yardRadius: 34,
  // radius of the cleared/dirt yard around a community centre (units)
  yardInner: 0.5,
  // fraction of yardRadius fully cleared of trees before the rim feathers in
  yardColor: 7233093,
  // trampled dirt / packed-earth yard tint
  yardSpeckle: 0.14,
  // per-vertex brightness wobble on the yard (worn ground, not a flat slab)
  dockLength: 16
  // how far the base's jetty reaches out over the water (units)
};
var SETTLEMENT3D = {
  enabled: true,
  // Per tier: count = buildings, spread = scatter radius (u), minH/maxH = height range (u), footMin/Max =
  // footprint (u), spacing = min gap (u), flatRoof = city blocks vs gabled cabins, clearRadius = forest-cleared +
  // dirt-yard radius (u), innerHole = keep-clear radius at the centre (so a base's depot/pad isn't buried).
  tiers: {
    city: { count: 15, spread: 100, minH: 3, maxH: 8, footMin: 3, footMax: 6, spacing: 6, flatRoof: true, clearRadius: 100, innerHole: 0 },
    base: { count: 8, spread: 44, minH: 2, maxH: 3.5, footMin: 2.5, footMax: 4, spacing: 5, flatRoof: false, clearRadius: 40, innerHole: 16 },
    community: { count: 5, spread: 26, minH: 2, maxH: 2.5, footMin: 2, footMax: 3.5, spacing: 4, flatRoof: false, clearRadius: 26, innerHole: 0 }
  },
  baseInnerHole: 18,
  // any BASE (even one rendered city-tier, e.g. Prince Albert) keeps at least this clear at the centre for its depot
  lowRise: 4.2,
  // city lots shorter than this get a house instead of a block
  padClear: 12,
  // keep decorative buildings at least this far from any landing pad / crew LZ (so you can still set down)
  // Palettes (hex) — vertex-coloured into the merged mesh (one shared material for all settlements):
  cityWalls: [10134445, 9146521, 11576984, 8358549, 10920087, 7370880],
  // concrete / brick / glass-grey high-rise
  cityRoof: 4672337,
  // flat-roof parapet + rooftop mechanicals
  townWalls: [7032628, 8018492, 6178352, 8612426, 5195318],
  // log / timber cabin tints
  townRoof: [3819350, 4601130, 3095108, 5585194],
  // dark shingle / metal / rust roofs
  speckle: 0.1,
  // per-building brightness wobble (worn look; 0 = flat)
  sink: 0.7
  // sink each building this far into the ground so a flat base covers a gentle slope (no floating corner)
};
var ROADS = {
  // Master switch: the generated highway network is OFF — northern Saskatchewan is roadless bush, and the
  // road routing (avoid-water + bridge crossings) added complexity that didn't read as real. `false` makes
  // World.makeRoads return [] (no grid, no A*, no meshes; bridges + everything else unaffected). Flip to true
  // to bring the network back. Hand-painted authored roads (map editor) are also gated off by this.
  enabled: false,
  // Northern bush roads are GRAVEL, not painted asphalt — matte tan-brown, no centre line,
  // with speckled, slightly ragged shoulders so they read as worn dirt, not a cartoon strip.
  // A realistic narrow ~3u carriageway: about a third of the heli's length. Half-width here.
  width: 1.2,
  // half-width of the gravel ribbon (units) → ~3u carriageway
  lift: 0.2,
  // sit the road this far above the ground it hugs (clears z-fighting only)
  bridgeLift: 0.7,
  // extra height where a road crosses water (a low causeway over the surface)
  shoreClear: 0.8,
  // ride the road this far ABOVE a lake's surface (units) — clears the sub-water shore shelf so the deck doesn't drape at/under the waterline (the "road in the lake" 3D bug). Raise to push roads further up the bank
  smoothPasses: 2,
  // Laplacian smoothing passes over a road's interior points — gentle polish on the routed path (never relaxes a point onto water or a lake shelf)
  resample: 4.5,
  // ribbon cross-section spacing (units) — smaller = smoother road edges + better drape
  // --- Generated-network routing (World.makeRoads) — a water-aware grid A* lays each MST/corridor edge as a
  // path that goes AROUND lakes, crosses rivers SHORT (then bridged), prefers flatter ground, and MERGES onto
  // an existing road when it runs close, instead of the old straight-line-nudged-sideways (which zig-zagged). ---
  routeCell: 18,
  // A* grid cell size (units). Finer = tighter hug around shores + smoother detours, but more cells to build at load (cost ∝ 1/cell²)
  riverCrossCost: 5,
  // extra A* step cost through a river cell AWAY from a bridge → crossings stay short + roughly square; higher = the road detours harder to reach a bridge
  slopeCost: 6,
  // extra A* step cost × local slope → roads prefer flatter ground (gentler grades, fewer hill-climbs)
  mergeDiscount: 0.45,
  // cost multiplier (≤1) for a cell already carrying a road → a nearby road COALESCES onto the shared corridor (merge) rather than running parallel; 1 = no merging
  simplifyTol: 7,
  // line-of-sight simplify sampling step (units) — collapses the grid staircase into long straight runs that arc around lakes (kills the zigzag); the straighten never cuts across water
  // --- Bridge crossings: a road must cross a river ON its bridge, not causeway right beside it (which looks bad).
  // Within `bridgeAttract` of a bridge the river crossing is CHEAP (`bridgeCrossCost` ≪ `riverCrossCost`) and the
  // dry approach is discounted (`bridgeApproachDiscount`), so A* funnels through the deck; `snapRoadsToBridges`
  // (BRIDGE.roadSnapDist) then pins the exact crossing point onto the deck centre. ---
  bridgeAttract: 70,
  // radius (units) within which a bridge pulls a road's river crossing onto itself (≤ BRIDGE.roadSnapDist so the snap finishes the alignment)
  bridgeCrossCost: 0.3,
  // river-cross cost AT a bridge (≪ riverCrossCost) → crossing on the deck is far cheaper than a causeway elsewhere
  bridgeApproachDiscount: 0.75,
  // cost multiplier (≤1) for dry cells near a bridge → the road funnels its approach toward the deck
  edgeConform: 0.7,
  // 0..1: how much each edge follows its OWN ground height (1) vs the centre's (0)
  edgeRagged: 0.16,
  // shoulder wobble as a fraction of width — gravel roads aren't perfect strips
  gravelColor: 6970697,
  // packed tan-brown gravel (matte, no markings)
  speckleLo: 0.8,
  // per-vertex brightness floor → worn, speckled surface (kills the flat-slab look)
  speckleHi: 1.08
  // per-vertex brightness ceiling
};
var SCORE = {
  maxScore: 1400,
  // the ceiling — every total is clamped here (reachable only on a hard, flawless run)
  // --- Outcome: the base reward for what the run achieved -----------------------------------
  perFireDoused: 9,
  // each fire you extinguish with a water drop (not burned out on its own)
  perStructureSaved: 35,
  // each structure still standing when the last fire dies
  perCrewMoved: 21,
  // each crew inserted / evacuee flown out (mission objective)
  winBonus: 70,
  // flat bonus for completing the mission
  // --- Hardship: harder missions + scarier runs pay more (MODERATE weighting) ---------------
  // Difficulty multiplier = 1 + (difficulty-1)·step → diff 1 ×1.0 … diff 5 ×1.5.
  difficultyStep: 0.125,
  // Dynamic hardship: a small uplift for how dangerous it actually got — the worst structure
  // threat you survived, and the most fires you faced at once. Caps at +35% on a brutal run.
  hardshipPeakThreat: 0.2,
  // +20% at a full (1.0) peak threat survived
  hardshipFireLoad: 0.15,
  // +15% when you faced `hardshipFireLoadRef` active fires at once
  hardshipFireLoadRef: 6,
  // active-fire count that reads as "maximum load"
  // --- Skill: how WELL you flew (win only) --------------------------------------------------
  precisionMax: 42,
  // ×hit-rate (effective drops ÷ total drops)
  precisionMinDrops: 3,
  // need ≥ this many drops before precision scores (a lucky 1/1 isn't 100%)
  speedMax: 52,
  // beat par → full; decays linearly to 0 at `parSlackMul`×par
  parBase: 40,
  // par seconds = parBase + parPerFire·firesInitial + parPerCrew·crewsTotal
  parPerFire: 14,
  parPerCrew: 22,
  parSlackMul: 2.4,
  // elapsed at which the speed bonus reaches 0
  rangeMax: 28,
  // ×fuel remaining at the end (fuel-pressure missions only)
  // --- Coordination: holding everything together (win only) ---------------------------------
  perPristineStructure: 14,
  // structure saved at near-full health — you kept the fire off it entirely
  pristineHealth: 0.92,
  // health ≥ this counts as pristine
  multiFrontBonus: 42,
  // ≥2 communities / fronts AND not a single structure lost
  flawlessBonus: 88,
  // win + every structure pristine + every crew + zero fires left to burn out
  // --- Penalties: active, subtracted after the multiplier; total floored at 0 ---------------
  perStructureLost: 28,
  // each structure destroyed
  hardLandingPenalty: 9,
  // each airframe-denting hard landing (a crash is its own 0-score loss)
  wastedDropPenalty: 4,
  // each drop that missed or dispersed too high (sloppy water)
  // --- Loss handling + grade thresholds -----------------------------------------------------
  lossMultiplier: 0.35,
  // a failed mission keeps this fraction of its outcome points
  gradeS: 1.6,
  // grade = total ÷ baseline (baseline = a bonus-free competent win at this difficulty)
  gradeA: 1.35,
  gradeB: 1.15,
  gradeC: 0.9,
  // --- Stars (cosmetic, per-mission 1..3) ---------------------------------------------------
  // Stars reuse the SAME baseline ratio that drives the letter grade (scale-invariant, difficulty-
  // normalized) so they can never contradict it on the debrief: 1★ = mission cleared (any win),
  // 2★ = a clean competent win, 3★ = an excellent run. These TRACK gradeB / gradeS by design — keep
  // them equal unless you deliberately want stars to read differently from the letter.
  starTwo: 1.15,
  // ratio for the 2nd star (mirrors gradeB)
  starThree: 1.6
  // ratio for the 3rd star (mirrors gradeS)
};
var MISSIONS = {
  // --- Crew transport (land-and-board delivery + evacuation) ---
  // A crew move is a REAL ferry: SET DOWN on the zone's cleared pad (the flight floor eases to
  // skids height there, like the base helipad), bring the aircraft to a stop, and hold the
  // touchdown for the dwell while the crew board / disembark the cabin — then on to the next.
  // One crew at a time; no slung basket, no extra button — just fly it down and stop.
  lzRadius: 14,
  // horizontal distance (units) within which a touchdown counts as "on the zone" (narrow pad)
  lzClearRadius: 30,
  // forest cleared within this of an LZ so the skids reach the ground (inner core fully
  // clear within radius·yardInner ≈ 15u — wider than lzRadius so NO trees sit beside the hover/landing spot
  // where the rotor could strike; trees feather back in only outside the whole acceptance circle)
  landAgl: 1.2,
  // height above the eased pad floor (units) below which the heli counts as LANDED (skids down)
  landSpeed: 2,
  // airspeed (units/s) below which the heli counts as stopped (no boarding on the roll)
  pickupSec: 2.2,
  // landed dwell to BOARD a crew at a pickup/base zone
  dropSec: 2.2,
  // landed dwell to set a crew DOWN at a dropoff zone
  // HOVER delivery (a zone flagged `hover`, e.g. the hover-training mission): instead of landing, HOLD A
  // STATIONARY HOVER over the spot — airborne (above skids height), under the ceiling, near-still — for
  // `hoverSec`. Board on the pad, lift to a hover over the drop area, hold it, then set them down. CrewTransport reads these.
  hoverSec: 5,
  // seconds of held hover over a hover-zone to complete the drop (the "5-second hover" drill)
  hoverAglMax: 12,
  // ceiling (units above the eased floor) for a valid hover — above landAgl, below this
  hoverSpeed: 3.5,
  // airspeed (units/s) below which the hover counts as "holding station" (a touch looser than landSpeed)
  // LOW HOVER DRILL: drop into a TIGHT clearing ringed by trees and hold a low, steady hover. The skill
  // is now LATERAL precision, not knife-edge altitude: the HOLD is forgiving (a generous low band, a brief
  // wobble PAUSES the timer instead of zeroing it — `lowHoverGraceSec`), but the clearing is small
  // (`lowHoverClearRadius`, far tighter than a landing LZ) so the conifer ring stands close — drift into it
  // and the rotor strikes the canopy (the normal CRASH path → mission lost). AGL is GROUND-relative (rides
  // the flight floor); keep the ceiling LOW so the belly sits down among the treetops where the ring bites.
  lowHoverSec: 8,
  // seconds to hold the low hover at each spot (was 12 — shortened; the tree ring is the challenge now)
  lowHoverAglMax: 10,
  // ceiling (units above the eased pad floor) for a valid low hover — raised 3.5→10 so the
  // insertion hover holds comfortably over the clearing instead of knife-edge among the treetops; lateral
  // precision (stay inside `lowHoverRadius`, off the ring) is the skill now, not pinning the altitude
  lowHoverSpeed: 3,
  // max airspeed (units/s) — near-stationary, a touch forgiving for the drill
  lowHoverGraceSec: 1.2,
  // a brief breach (drift/climb/overspeed) shorter than this PAUSES the dwell instead of resetting it
  lowHoverRadius: 11,
  // horizontal acceptance radius (units) for a low-hover spot — tighter than lzRadius (the hole is small)
  lowHoverClearRadius: 19,
  // forest cleared within this of a low-hover spot — much TIGHTER than lzClearRadius so trees ring close
  zoneSmoke: 3789055,
  // marker-smoke / ring tint for an ACTIVE (next) zone (cyan)
  zoneGlowNear: 25,
  // camera within this of a landing zone: plain paint, no glow or light column to look through
  zoneGlowFar: 90,
  // beyond this it glows at full strength so you can find it
  zoneSmokeDone: 5925746,
  // tint once a zone is satisfied (greyed out)
  zoneHome: 6283424,
  // persistent tint for the reusable HOME base zone — always lit, distinct green from the cyan LZs
  zoneLost: 9059124,
  // tint for a zone whose trapped family the fire reached first (a dead, ashen red — beacon out)
  // --- Casualties (the `rescue` fail): a trapped family at a single LOAD zone the FIRE reaches first ---
  // While fire heat at a pending pickup zone stays at/above `casualtyHeat`, exposure accrues; past
  // `casualtyGrace` seconds the family is LOST (the fire overran them). Dousing near them knocks the
  // heat down and RESETS the timer — so watering a trapped family buys time to reach them. Tuned
  // forgiving (a competent pilot who beelines for them gets there); raise the grace to soften.
  casualtyHeat: 0.5,
  // fire heat (0..1) at the family's spot that counts as "the fire's on them"
  casualtyGrace: 20,
  // seconds of sustained that-hot exposure before the family is lost (resets if doused)
  // --- Backburn / helitorch (the `controlLine` + `torch` loadout mechanic) ---
  // Lay a deliberate firebreak between an advancing head fire and a town: fly the marked control line
  // LOW with IGNITE held; each segment within reach lights a real backfire that scorches a permanent
  // break. `torchLightRadius` is how close the slung torch must pass a segment to light it; `torchAgl`
  // is the ceiling to light (it's a low, raking drip-torch pass, not a high drop); the laid backfire is
  // seeded at `torchIgniteRadius` cells / `torchIgniteHeat` starting heat (a modest catch that grows).
  torchLightRadius: 18,
  // horizontal distance (units) within which a low IGNITE pass lights a control-line segment
  torchAgl: 42,
  // radar altitude (units) below which the torch can light (a low pass; mirrors the drop band)
  torchIgniteRadius: 2,
  // ignition disc (cells) of the seeded backfire at each lit segment (≈ a 'small' catch)
  torchIgniteHeat: 0.5,
  // starting heat (0..1) of the seeded backfire — catches and grows into a firebreak
  torchLineColor: 16742954,
  // control-line marker tint — a warm ember-orange (vs the cyan crew LZs), reads as "fire line"
  // --- Fuel / range (Track C6 — calibrated to the hero Bell 205A-1, 60× time compression:
  // full bucket + full power ≈ 2.5 min endurance, light loiter ≈ 4.2 min). Only missions
  // with `fuel:true` construct a FuelSim; everything else ignores this block. ---
  startFuel: 1,
  // tank fraction at spawn (0..1)
  idleBurn: 29e-4,
  // fuel/sec floor at a hover — EASED 0.004→0.0029 (≈1.4× endurance) so range keeps pace with
  // the 1.4× larger world (bases sit further apart now); ~5.7-min max-endurance loiter
  thrustBurn: 14e-4,
  // extra fuel/sec at full demand (½ throttle + ½ climb) — eased 0.002→0.0014 with idleBurn
  payloadBurn: 0.35,
  // a full bucket adds this fraction to the thrust term (heavy-lift premium)
  lowWarn: 0.2,
  // fuel gauge flashes below this (≈ the real "30-min reserve")
  refuelRadius: 26,
  // grounded/slow within this of the depot refuels
  refuelPerSec: 0.25,
  // tank fraction restored per second at the depot (full ≈ 4 s)
  refuelAgl: 16,
  // radar altitude (units) below which refuel can start
  refuelSpeed: 6,
  // airspeed (units/s) below which refuel can start
  starveSinkLift: -0.45
  // forced collective when starved — engine cut, the heli can only sink
};
var FAUNA = {
  ungulatePer1000: 14,
  // moose+deer per (1000 units)² of land → sparse, like real encounters
  ungulateMax: 90,
  // herd cap on maps at real distances
  mooseFraction: 0.4,
  // share of ungulates that are moose (rest deer)
  loonsPerLake: 3,
  // waterfowl floating on each lake
  wanderSpeed: 1.6,
  // ground-animal stroll speed (units/s)
  turnRate: 0.5,
  // how fast a wandering animal changes heading (rad/s)
  grazeChance: 0.5,
  // fraction of the time a ground animal is grazing (head down, stationary)
  bob: 0.06,
  // idle vertical bob amplitude (units)
  loonDrift: 0.5,
  // loon paddle speed on the water (units/s)
  cullDist: 420,
  // hide animals beyond this from the camera (just inside the fog)
  minFromOrigin: 80
  // keep wildlife off the player's spawn
};
var QUALITY = {
  presets: {
    // terrainSegments = grid resolution per side; higher = smoother carved SHORELINES
    // (the waterline reads jagged at low res). Water-disc edges (waterSegments) too.
    // bloom > 0 enables the post-fx composer (low skips it entirely → cheapest path).
    // msaa = composer multisample count (0 = none; the no-composer low path AAs via the
    // renderer's own antialias). dprCap = per-tier render-resolution ceiling.
    // terrain/waterSegments TRIMMED in the load-perf pass: every terrain vertex + lake-disc edge samples
    // groundHeightAt (which loops all lakes/rivers) at BUILD time, so grid resolution drives boot cost O(n²).
    // Lower res = faster boot + fewer runtime verts, at a slightly softer carved shoreline.
    // fill = gain on the light from the sky: low has no light probe (ENV) to lift its shadows, so it gets more.
    // treeViewDist = forest chunk cull radius (meshes/trees.ts). The fog now starts ~880-1050u out
    // (every SKY preset), so the old shared 480u cull stopped the forest in CLEAR AIR — a visible
    // treeless ring with bare hills beyond it. Med/high push the (cheap single-cone LOD) ring out
    // toward the fog; low keeps the original radius — its fill/draw budget is the tightest.
    low: { name: "low", dprCap: 1, shadows: false, shadowMapSize: 512, waterSegments: 88, terrainSegments: 128, bloom: 0, msaa: 0, treeViewDist: 640, fill: 2.6 },
    // dprCap 1: low-end devices skip the ~2.5s startup jank of rendering at 2× before the watchdog steps down
    med: { name: "med", dprCap: 2, shadows: true, shadowMapSize: 1024, waterSegments: 128, terrainSegments: 168, bloom: 1, msaa: 0, treeViewDist: 720, fill: 1.2 },
    high: { name: "high", dprCap: 2, shadows: true, shadowMapSize: 2048, waterSegments: 160, terrainSegments: 208, bloom: 1, msaa: 4, treeViewDist: 860, fill: 1.2 }
  },
  phoneHigh: { shadowMapSize: 1024, msaa: 0 },
  // what the high picture gives up on a phone (its small pixels hide both)
  // Adaptive render-resolution watchdog (the only runtime lever — recompile-free).
  dpr: {
    floor: 1,
    // never render below this DPR (the pixelation guard); also capped by the device DPR
    phoneStart: 1.5,
    // a phone starts here and climbs
    step: 0.25,
    // DPR nudge per adjustment — [1.0 .. 2.0] resolves in 4 steps
    upWindowSec: 4
    // sustained headroom (EMA < upgradeMs) before stepping DPR back UP
  },
  downgradeMs: 22,
  // EMA frame-time (≈45fps) above which we're "over budget" → step DPR down
  upgradeMs: 17.6,
  // steady at a 60 Hz screen's own pace (16.7) → step DPR up; one level too many is taken back and never retried
  downgradeWindowSec: 2.5,
  // sustained over-budget time before stepping DPR down
  struggleMs: 36,
  // a phone still slower than this (≈28fps) at its lowest sharpness…
  struggleSec: 12,
  // …for this long takes one picture level less from the next flight on
  emaAlpha: 0.08
  // smoothing on the frame-time average
};
var POSTFX = {
  bloomStrength: 0.9,
  // overall glow intensity — tightened so the fire HALOES its white-hot seat
  // instead of blooming the whole orange flame into a soft glowing cloud (the "orange smoke" look)
  bloomRadius: 0.55,
  // glow spread
  // Only HDR pixels bloom: the emissive flames (emissiveIntensity up to 2.6) and the sun
  // core clear this, but the LDR sky/fog (luminance ~0.8) stays crisp — so the fires glow
  // without the horizon washing out. (EffectComposer keeps HDR in a half-float target.)
  bloomThreshold: 1.05
  // raised again (0.95→1.05): only genuine HDR >1 pixels bloom — the fire
  // white-hot core + tight sun core still glow, but the broad amber sky/horizon halo (which crept
  // just over the old 0.95 when you faced the low sun) now stays crisp instead of blooming flat white
};
var ENV = {
  enabled: true,
  // was false — the IBL was fully wired but dark on every tier. Med/high only (main.ts gate).
  file: "textures/hdri/autumn_field_puresky_1k.hdr",
  intensity: 0.35
};
var HELIPAD = {
  radius: 7,
  // deck radius (units)
  fromHangar: [16, 20, 24],
  // how far from the middle of the base to look for a site, nearest first
  hangarRoom: 9.5,
  // a parked helicopter reaches 7.5 behind its mast: open ground from pad centre to hangar and tank
  textured: true,
  concrete: "brushed_concrete_03",
  // slug under public/textures/pbr/<slug>/
  concreteRepeat: 2.2,
  normalScale: 0.6,
  // Terrain GRADE under each base pad: World levels the ground flat within `gradeRadius` of the pad centre,
  // blending back to natural terrain at the rim — so the flat concrete slab sits flush and the hillside can't
  // poke through it (the "cutoff"). The slab+apron (~9u) must fit inside the perfectly-level inner zone.
  gradeRadius: 16,
  // units — flatten-to-rim radius around a base pad
  gradeFlatInner: 0.62
  // fraction of gradeRadius kept PERFECTLY level (covers slab + apron); the rest blends out
};
var MOUNTAIN = {
  farTile: 1653.75,
  // 2 km: side of a distant tile (4 ground tiles)
  farLods: [{ within: 4600, segments: 48 }, { within: 9500, segments: 24 }],
  // ~34u triangles on the next ridges, ~69u out to the last
  farSkirt: 60,
  skirt: 26,
  // near tiles hang down further than on the plains: neighbours differ more on a steep face
  farSink: 5,
  // distant ground sits this much lower, so it never shows through the near ground it overlaps
  view: 12500,
  // camera far plane
  near: 0.8,
  // camera near plane: pushed out so distant shorelines don't flicker
  sunBearing: [0.8, 0.58],
  // the way to the sun (x, z), near enough for every time of day: mountains shade what lies behind them
  shadeSteps: [45, 90, 150, 230, 340, 490, 700, 980, 1350, 1850],
  // how far along it to look for a higher ridge
  shadeTop: 2,
  // steepest ridge line stored (rise over run)
  shadeTree: 0.55,
  // brightness of trees planted in shadow
  haze: 29e-5,
  // blue air per unit of distance at valley-floor height…
  hazeThin: 14e-4,
  // …thinning this fast with height, so peaks stand clear above it
  fog: [7200, 9600],
  // the last of the land fades out over this range
  crag: [26, 11, 4.5],
  // height of the ribs and gullies on steep ground (units), big to small…
  cragWave: [150, 58, 23],
  // …and how far apart they are
  cragSlope: [0.4, 1.05],
  // slope where they start / stand full height
  face: [0.95, 1.35],
  // slope of a whole mountainside where rock starts to show / is all there is
  talus: [1.15, 1.6],
  // slope of the face above where loose stone starts / lies thick below it
  openShade: 1.5,
  // light from the sky on ground the sun can't reach (a wall of rock across the valley sends some back too)
  wallLight: 0.4,
  // how much of it reaches ground that leans away from the open sky
  bank: { cobble: 9275260, moss: 4870708 },
  // lakeshore stones; green creeping up a road bank
  cliff: [1.2, 1.7],
  // slope where forest gives way to bare rock / where nothing grows
  forest: 2.4,
  // spruce and fir stand this much closer than on the plains
  forestReach: { low: 900, med: 1100, high: 1200 },
  // how far trees are drawn, per quality tier
  forestEase: { slowMs: 26, fastMs: 19, least: 0.45, perSec: 0.05 },
  // a device slower than slowMs a frame draws them less far, a little at a time, and takes it back below fastMs
  forestThin: 0.4,
  // from this share of that distance they grow sparser, and the ground takes over their look
  leafy: 0.12,
  // share of birch and aspen left on mountain maps: the slopes are spruce and fir
  warnSeconds: [1.2, 2.4],
  // call TERRAIN when the hill crosses the track this many seconds ahead
  ceiling: 2300,
  // highest the aircraft can climb (absolute height, over the highest summit)
  camera: { height: 9.5, lookUp: 5 }
  // lower and level, so the walls rise above you instead of falling away below
};
var GROUND = {
  tileTexels: { low: { brush: 512, bedrock: 256 }, high: { brush: 1024, bedrock: 512 } },
  // painted once at load
  shadeTexels: 1536,
  // resolution of the tree-shade map along the world's long side
  shadeSpread: 1.9,
  // shade radius as a multiple of the crown's collision radius
  canopy: [0.6, 1.2],
  // ground takes on the dark, broken look of forest between these multiples of the tree view distance
  brushRelief: 0.55,
  // how strongly shrubs catch the light
  rockRelief: 0.6,
  // how strongly bedrock blocks and seams catch the light
  biomeHue: 0.22,
  // how far the biome map's own hue tints the vegetation (0 = none)
  grassA: 8223301,
  // dry meadow
  grassB: 6254648,
  // lush meadow
  shrubA: 3885604,
  // dark willow / alder
  shrubB: 6976567,
  // pale new growth
  rockA: 9209728,
  // clean granite
  rockB: 7694428,
  // iron-stained granite
  lichen: 10856079,
  // pale crust on exposed tops
  sand: 11047530,
  snow: 13883874
  // not pure white: bright snow in full sun would glare like a lamp
};
var PRAIRIE = {
  field: [54, 38],
  // one field, in world units
  crops: [12295512, 11045462, 13087605, 13022784, 8160070, 5917500, 10324572],
  // wheat, stubble, barley, canola, peas, fallow, hay
  grass: 10720092,
  // native grass on slopes, ditches and rough corners
  grid: 10259307,
  // gravel grid roads
  rowSpacing: 1.5,
  // crop rows, world units
  maxSlope: 0.1,
  // steeper ground is left to grass
  bluffTrees: 0.9,
  // tree density inside a poplar bluff, against normal forest
  riverside: [5, 22],
  // trees hold on within this distance of water
  elevatorPaint: [10238508, 14209988, 5073746, 11892282],
  elevatorRing: [32, 62]
  // how far from the middle of town a grain elevator stands
};
var TREE_CARDS = {
  low: { tiers: 6, perTier: 5, leafCards: 12, lodDist: 130 },
  high: { tiers: 9, perTier: 6, leafCards: 20, lodDist: 175 },
  spruceColor: 14467988,
  // multiplies the biome tint: pulls it from emerald to a dark, warm needle green
  birchColor: 13221778,
  spruceRadius: 1.5
  // crown half-width at the base (boreal spruce are narrow spires)
};
var BUILDINGS = {
  litChance: 0.3,
  // share of windows with a light on
  logs: [10122320, 9071180, 11043936, 8152144],
  // oiled to silvered timber
  roofs: [5986131, 7162426, 4740700, 8008489, 4938312],
  // asphalt, cedar, painted steel
  trims: [15131350, 14077885, 5981748],
  doors: [8006690, 3495531, 4151875, 7031344],
  sidings: [14473419, 12174532, 11121562, 13218956, 10242618, 8362152],
  // northern-town house paint
  bricks: [10706760, 9131074, 11897452],
  stucco: [13222318, 11843248, 11052179],
  awnings: [8006690, 3099972, 3495531],
  hangar: 13882056,
  hangarAccent: 9189932
};
var TERRAIN_TEX = {
  enabled: true,
  ground: "forest_ground_04",
  // flats — pine-forest floor grain
  litter: "forest_leaves_04",
  // needle + leaf litter under the trees (GROUND)
  rock: "rock_ground",
  // steep faces — boreal-shield granite
  scorch: "burned_ground_01",
  // the burn scar — cracked charred earth
  scale: 0.05,
  // world→uv frequency (smaller = larger surface features)
  groundStrength: 0.45,
  // how much ground grain modulates the biome lightness (0 = off, 1 = full)
  groundMidLuma: 0.42,
  // the ground texture's average luma — divides it out so the multiply is brightness-neutral
  rockStrength: 0.7,
  // how strongly real rock albedo takes over on steep faces
  rockBright: 1.7,
  // scales the rock albedo into a believable lit-granite brightness
  scorchStrength: 0.6
  // charred-earth detail blended into the burn scar
};
var TREE_TEX = {
  enabled: true,
  bark: "pine_bark",
  // trunk slug
  leaves: "forest_leaves_04",
  // foliage slug
  barkRepeat: 2,
  // tiling up the trunk
  leafRepeat: 1.6,
  // tiling across the canopy cones
  leafStrength: 0.5
  // how strongly the leaf albedo modulates the foliage tint (0 = off/procedural, 1 = full photo)
};
var GODRAYS = {
  passes: { low: 2, high: 3 },
  // blur rounds; each one multiplies the reach of the last
  taps: 7,
  // reads per round
  reach: 0.92,
  // how far toward the sun a shaft is traced, as a share of the way there
  decay: 0.975,
  // brightness kept from one read to the next
  threshold: 0.42,
  // sky dimmer than this throws no beam
  cap: 1.6,
  // brightest sky counted, so the sun's disc doesn't flash as trees cross it
  spread: 0.5,
  // how close to the sun the light must come from (in screen heights)
  strength: 0.95,
  belowHorizonFade: 0.03
  // sun height at which the beams are gone
};
var GRADE = {
  warmHighlights: 0.07,
  // how far highlights push warm (orange) — nudged for a touch more golden pop
  coolShadows: 0.05,
  // how far shadows push cool (teal)
  saturation: 1.18,
  // saturation lift (>1 richer, 1 = neutral). 1.08→1.18 in the colour pass — the boreal
  // greens + lake blues read fuller instead of dull/washed; kept under ~1.2 so it enriches, not over-cooks.
  contrast: 1.07,
  // gentle S-curve contrast around mid grey (1.05→1.07 — a hair more punch with the saturation)
  vignette: 0.32,
  // edge darkening strength (0 = none)
  grain: 0.035,
  // film grain amount (animated per frame)
  // --- Reactive lens (the game→grade signal channel): exposure and colour become storytelling.
  // Game.update drives Game.lens each frame; main.ts writes toneMappingExposure (ALL tiers, even
  // low's bare renderer) and Composer writes the grade uniforms (med/high). All decays are eased —
  // the lens breathes, it never pops.
  smokeExposureDrop: 0.32,
  // exposure shed inside a full smoke column (× smokeVeil) — smoked-out glass
  douseFlash: 0.45,
  // warm-white flash strength when a drop lands REAL water on fire (the hit-confirm)
  douseFlashHeat: 0.5,
  // cumulative heat a pour must knock down to earn the flash (skip trivial clips)
  flashDecay: 5,
  // per-second exponential decay of the flash (~200ms visible)
  flashExposure: 0.22,
  // exposure pop fraction at full flash (the low-tier path — no composer needed)
  damageVignette: 0.5,
  // vignette pulse added on an airframe hit / structure loss (scaled by severity)
  damageDecay: 2.2,
  // per-second exponential decay of the damage pulse
  weatherWarm: 0.06
  // extra warm-highlight push at the session's peak escalation (a bad afternoon LOOKS hotter)
};
var TOD_ARC = {
  enabled: true,
  fullSec: 300,
  // shift-seconds to reach the dusk climax (= PROVINCE.fwiPeakSec — light tracks the weather)
  citySec: 900,
  // a city's own clock: bright day, golden hour, then lit windows
  max: 1
  // how far toward DUSK the arc reaches at peak (0..1) — 1 = land exactly on the dusk preset
};
var SKY = {
  smoke: 4,
  // fire-season smoke in the air (0 = clean air: bluer sky, paler horizon)
  smokeScatter: 6e-3,
  // per km at ground level, per unit of smoke
  smokeAbsorb: [1e-3, 42e-4, 0.011],
  // smoke soaks up blue most: what turns the horizon amber
  bounce: 0.028,
  // light scattered more than once; keeps the low sky from going black
  hazeForward: 0.76,
  // how tightly haze glows around the sun (0 = even, 1 = laser)
  ceiling: 0.8,
  // brightest the sky gets beside the sun; under the bloom threshold so only the disc flares
  night: 0.09,
  // share of the sunset sky left once the sun is down (city maps only go that late)
  brightness: [0.25, 0.42],
  // average sky brightness with the sun on the horizon / well up
  sunDrop: 0.125,
  // radians: colour the sky as if the sun stood this much lower than it is drawn
  sunRadius: 0.014,
  // radians (the real sun is 0.0047; drawn larger so it reads on a phone)
  sunBright: 3,
  // over 1 blooms
  cloudCover: [0.42, 0.72],
  // noise value where cloud starts / is solid
  cloudOpacity: 0.72,
  cloudBright: 0.9,
  cloudScale: 0.11,
  // bigger = smaller clouds
  cloudDrift: [11e-4, 5e-4],
  // tile widths per second
  cloudShadeReach: 0.02,
  // how far toward the sun a cloud looks for its own shadow
  rowsPerFrame: 1,
  // table rows recomputed each frame (48 = the whole sky)
  // Lakes mirror this sky, so their own colour can be the dark, clear water of the shield.
  waterShallow: 3631466,
  waterDeep: 1389887,
  waterGlitter: 0.09,
  // sun sparkle; the mirrored sky already carries most of the sun's glow
  waterRoughness: 0.72,
  // keeps the sun's broad sheen from burning the whole lake white
  waterReflect: 0.85
  // how much of the sky a lake mirrors at a grazing angle
};
var FIRELIGHT = {
  count: 5,
  // pooled hero lights (repositioned to the nearest hot fires). Raised from 3 so a long
  // sustained fire LINE lays a continuous warm glow on the forest (the pool resizes once at load).
  color: 16742950,
  // warm ember orange
  intensity: 140,
  // peak light intensity at a full-strength fire — stronger golden-hour ground glow
  distance: 80,
  // falloff radius (units)
  decay: 1.6,
  // physical-ish falloff
  heightOffset: 3,
  // sit the light a touch above the flame base
  flicker: 0.18
  // ± intensity flicker fraction
};
var EMBERS = {
  max: 500,
  // pooled spark cap (ring buffer — recycles oldest)
  emitInterval: 0.08,
  // seconds between ember bursts (sparser)
  maxPerBurst: 3,
  // a small spot throws 1/burst; a full blaze up to this many
  rise: 6.5,
  // initial upward (buoyant) speed (units/s) — a low loft, not a fountain
  riseDamp: 1,
  // per-second cooling that bleeds the rise fast → the brand arcs over quickly
  gravity: 6,
  // downward accel (units/s^2) — once cooled, embers fall
  spread: 2.6,
  // lateral launch + drift spread (units/s) — tighter
  windInfluence: 15,
  // downwind drift the brand accelerates toward — STRONG: firebrands streak with the wind
  windCatch: 1.2,
  // how fast a brand is dragged to wind speed (per second) — caught quickly
  life: 2.2,
  // ember lifetime (seconds)
  size: 2.3,
  // base point size — small glowing motes, not bright blobs
  colorHot: 16756314,
  // fresh = hot ember orange (not white — that read as sparks)
  colorCool: 14168584,
  // aged = deep ember red
  twinkleHz: 7,
  // per-ember flicker rate (slower, less "glinting spark")
  minHeat: 0.3
  // only genuinely hot fires throw firebrands
};
var AMBIENT_EMBERS = {
  max: 130,
  // pooled mote cap — kept low so the air glints, never swarms (subtle, not a blizzard)
  radius: 95,
  // motes live within this horizontal radius of the camera (units)
  recycleScale: 1.25,
  // recycle a mote once it drifts past radius × this (then it respawns near cam)
  belowCam: 46,
  // motes spawn from this far BELOW the camera…
  aboveCam: 22,
  // …up to this far above it (the air column you actually see)
  rise: 0.45,
  // gentle buoyant drift up (units/s) — they float, they don't shoot
  drift: 0.5,
  // small random lateral launch speed (units/s)
  windInfluence: 3,
  // downwind drift the mote eases toward (units/s) — light; embers hang, not streak
  windCatch: 0.5,
  // how fast a mote is dragged to the wind drift (per second) — slow, lazy
  swayAmp: 0.45,
  // per-mote sine sway amplitude (units/s) — the lazy weave of a floating ember
  swayHz: 0.45,
  // sway frequency (Hz)
  life: 8,
  // seconds a mote lives before recycling (long → they linger in the air)
  fadeIn: 0.14,
  // fraction of life spent fading IN (no birth pop)
  fadeOut: 0.32,
  // fraction of life spent fading OUT (no death pop)
  size: 1.7,
  // base point size — tiny glowing motes
  baseAlpha: 0.42,
  // PEAK opacity — the subtlety dial (lower = more delicate)
  colorHot: 16758886,
  // warm amber (fresh / fire-fed motes)
  colorCool: 12865551,
  // deep ember (ambient / aged motes)
  twinkleHz: 2,
  // slow breathe rate (Hz) — a glow, not a glint
  ambientBright: 0.55,
  // alpha scale for a far-from-fire mote (dimmer — just atmosphere)
  fireBright: 1,
  // alpha scale for a fire-fed mote (brighter — it's a real ember)
  // Fire coupling: a blaze within `fireSenseRadius` of the camera pulls up to `fireBias` of the
  // respawns to spawn downwind of it → the air visibly thickens with embers near the fire.
  fireBias: 0.65,
  // max fraction of respawns pulled to near a fire (at full proximity)
  fireSenseRadius: 240,
  // a fire within this of the camera contributes density + is a spawn source (units)
  fireDownwind: 16,
  // how far downwind of a fire a fire-fed mote spawns (units)
  fireScatter: 16,
  // lateral scatter around the downwind spawn point (units)
  fireLift: 5,
  // base height above the fire a fire-fed mote spawns (units)
  fireLiftRand: 16,
  // extra random height on top (units) → a rising column of embers
  fireRise: 1.8
  // upward speed of a fire-fed mote (units/s) — rises faster than ambient
};
var WATER = {
  shallowColor: 5418697,
  // near-shore tint
  deepColor: 1857656,
  // deep-center tint (lightened so the middle isn't near-black)
  skyTint: 10471136,
  // matches the sky color — fresnel fakes a reflection toward it
  foamColor: 13623526,
  // soft pale blue-grey (was stark near-white, which read as grey streaks)
  foamStrength: 0.45,
  // MAX foam blend at the waterline (0..1) — shore stays watery, not a white rim
  depthRange: 7,
  // water depth (units) over which shallow→deep blends (gradual fade)
  foamWidth: 0.7,
  // shore band (units of depth) that foams — thin so it hugs the very edge
  clearDepth: 2.2,
  // water depth where the bed is lost from sight, looking straight down
  waveAmp: 0.08,
  // vertical surface ripple amplitude (units) — tiny, keeps it reading flat
  waveScale: 0.12,
  // spatial frequency of the surface swell
  waveSpeed: 1.3,
  // swell scroll speed
  normalStrength: 0.34,
  // how hard the animated normals perturb lighting (0..1) — softened so
  // the wave gradients don't smear the sky-tint into white-grey streaks across the lake
  fresnelPower: 5,
  // tighter to grazing angles (less sky-tint creeping over open water)
  fresnelTint: 0.4,
  // how much sky color the fresnel paints in (was 0.6 — dialed back vs streaks)
  opacity: 0.9,
  // Sun glitter — a sharp specular sparkle path toward the sun, broken into points by the
  // wave normals so the lake twinkles under the sun (the highlights feed the bloom).
  sunGlitterColor: 16773590,
  // warm sun-white highlight
  glitterStrength: 0.7,
  // additive highlight gain at the glints
  glitterPower: 180,
  // specular sharpness — high = tight, sparkly points (not a broad sheen)
  // Ripple rings (bucket dip + drop splash)
  rippleSpeed: 14,
  // ring expansion (units/sec)
  rippleLife: 1.6,
  // seconds a ring lives
  rippleWidth: 1.6,
  // ring thickness (units)
  dipStrength: 0.45,
  // ring punch from a scooping bucket dip
  dropStrength: 0.9
  // ring punch from a water drop impact
};
var CLOUDS = {
  scale: 17e-4,
  // world→noise frequency (smaller = broader cloud blobs)
  speed: 0.45,
  // how fast the shadows drift relative to the wind vector
  coverageLo: 0.46,
  // noise value where a shadow starts to form
  coverageHi: 0.74,
  // noise value of full shadow (between = soft penumbra)
  darken: 0.66
  // a full cloud shadow multiplies the ground/water color to this (0..1)
};
var SPRAY = {
  max: 1e3,
  // pooled particle cap (ring buffer — never grows, never recompiles). Big so the
  // dump reads as a dense WHITE CURTAIN/SHEET of water, not a scatter of droplets.
  perEmit: 28,
  // droplets spawned per emission while dropping — a thick, continuous column
  emitInterval: 0.016,
  // seconds between emissions while the drop is held (near every frame)
  speedDown: 16,
  // initial downward speed (units/s)
  spread: 6,
  // random lateral velocity spread (units/s) — tighter so it stays a column/sheet
  inherit: 0.55,
  // fraction of heli horizontal velocity carried into the spray
  gravity: 42,
  // downward accel (units/s^2) — water falls hard and fast
  life: 1.1,
  // particle lifetime (seconds) — also the impact fallback
  size: 5,
  // base point size — the fragment shapes each into a vertical streak
  color: 15398911,
  // bright water-white
  airDrag: 1.6,
  // per-second pull of the air on falling water: levels off near gravity / airDrag units/s
  mistChance: 0.35,
  // share of landing droplets that throw up mist
  mistSize: 9
  // base point size of that mist
};
var SMOKE = {
  tex: "textures/smoke-puff.png",
  // soft smoke-puff sprite billboarded per particle (real asset, see CREDITS.md)
  max: 2400,
  // pooled particle cap (ring buffer — recycles oldest, never grows). High so the dense,
  // near-opaque column sustains its full height without recycling the base out from under it.
  // Anti-POP recycle window (heavy stages): emit() scans this many slots forward from the cursor for a
  // genuinely DEAD slot before reusing one — so it never stomps a still-rising puff while free slots
  // exist (the cause of the mid-distance teleport pop). If the whole window is alive it recycles the
  // MOST-FADED puff in it (a near-gone puff blinking out is invisible). FIXED → O(1)/emit, no growth.
  recycleScan: 24,
  // slots scanned per emit for a free/faded victim (8 fires × ~6 puffs/burst worst case)
  // Distance-gated spawn budget (heavy stages can demand ~16× the pool): a fire this far from the eye
  // emits FEWER puffs (its column is small on-screen anyway), so the pool's budget is spent on the
  // columns the player can actually see instead of starving every column to flicker. 0 = no culling.
  spawnNearDist: 700,
  // within this (world units) a fire emits its full per-burst puff count
  spawnFarDist: 2600,
  // by this distance it emits the FLOOR count; beyond, still the floor (never 0)
  emitInterval: 0.07,
  // seconds between puff bursts (shorter → a denser, more continuous, occluding column)
  rise: 17,
  // initial upward speed (units/s) — the column SHOOTS up into a tall pillar
  riseDamp: 0.1,
  // per-second cooling that bleeds the rise (very low → it keeps climbing, towers)
  spread: 2.2,
  // initial random lateral speed (units/s)
  windInfluence: 9,
  // downwind drift the plume accelerates toward (units/s at full wind)
  windCatch: 0.55,
  // how fast a puff is dragged to wind speed (lower → a tall pillar that leans late)
  life: 18,
  // particle lifetime (seconds) — long so the pillar towers (pyrocumulus reach)
  startSize: 20,
  // point size when fresh (a fat, dense textured puff)
  endSize: 150,
  // point size when fully aged — huge billows up high (pyrocumulus anvil)
  opacity: 0.92,
  // peak alpha (per puff, before sprite + soft falloff) — thick, view-blocking column
  // Anti-FLICKER guards (a billboard you fly INTO must not slam the whole frame to black). The
  // on-screen point size is capped so no single puff can fill the view, and puffs within the
  // near band fade out as they approach the eye — so flying through a column dissolves the puffs
  // smoothly (the DOM smoke veil, FIRE3D.smokeBlind*, handles the actual in-column blinding)
  // instead of popping near-black sprites, especially when backlit by a low sun in heavy smoke.
  maxScreenSize: 680,
  // hard ceiling on a puff's on-screen pixel size (was an effectively full-screen 1800)
  nearFadeLo: 4,
  // closer than this (view-space units) a puff is fully faded (you've flown into it)
  nearFadeHi: 17,
  // by this distance it's back to full opacity — the soft-particle near fade band
  minIntensity: 0.1,
  // fires dimmer than this don't smoke
  // Heat reactivity (C3.1): heat = fire intensity × size. A big, hot fire throws a taller, bigger,
  // DENSER column that obscures the seat of the fire (read the wind, run in upwind). Scales per puff.
  maxPuffsPerBurst: 10,
  // a Class-A spot emits 1 puff/burst; a full blaze up to this many
  crownBase: 3,
  // smoke leaves the flame crown this low (units) at size 0 — boils right off the seat…
  crownPerSize: 15,
  // …plus this × size — a big fire's column starts high up the flame wall
  heatSize: 2.1,
  // extra puff size at full heat (×) — fat, billowing pyrocumulus over a big fire
  heatOpacity: 0.7,
  // extra alpha at full heat (×) — a big front's column reads thick/opaque
  // --- Volume color ZONING (orange base → black billows → grey body → pale anvil) ----------
  // Driven by `rise` = how far (world units) a puff has climbed above the crown it left.
  bodyColor: 5986127,
  // the dark ASH-GREY that makes up most of the column (reads against bright sky)
  darkColor: 1052172,
  // near-black OILY pockets low in the fresh, dense body
  paleColor: 11841446,
  // dispersing PALE grey at the anvil / oldest puffs
  warmColor: 16738846,
  // fire-lit ORANGE glow on the lowest puffs (the smoke base catches the flame light)
  warmRise: 22,
  // base orange glow fades out by this many units above the crown
  warmStrength: 1.5,
  // intensity of that base glow (×)
  darkLo: 2,
  // the black band starts this far above the crown…
  darkHi: 64,
  // …and fades back to grey by here (so the black sits in the lower-mid body)
  darkStrength: 0.95,
  // how black the oily pockets get (0..1 mix toward darkColor)
  paleRise: 120,
  // grey disperses toward pale above this rise (the dissipating top)
  // --- Nebula-style LIFE: churn + convective billow + lit-by-fire flicker (GPU-only, uTime-driven) -
  // The redstapler "nebula" look = soft cloud sprites that slowly ROTATE and are LIT by coloured
  // fire lights. We bring that life to the column without a 2nd draw call: each puff churns (its
  // sprite rotates over its life, mixed CW/CCW), the column BILLOWS (a travelling sideways S-wave so
  // it convects instead of rising as a straight cone), and the fire-lit base FLICKERS like firelight.
  spin: 0.28,
  // churn: per-puff sprite rotation rate (rad/s); mixed direction by seed (0 = old static look)
  swayAmp: 7,
  // convective billow: max lateral wander (world units) at the top of a puff's life
  swayFreq: 0.5,
  // temporal frequency of that billow (how fast the column meanders)
  swayWave: 0.02,
  // spatial frequency vs rise — gives a travelling S-curve up the column (0 = sways as a block)
  emberColor: 16723464,
  // deep-red ember tone the DENSE core of a lit base puff glows (orange rim → red core)
  warmFlicker: 0.4,
  // 0..1: how much the fire-lit base glow pulses like living firelight
  flickerSpeed: 7
  // temporal frequency of that base flicker (Hz-ish)
};
var HAZE = {
  enabled: true,
  strength: 6e-3,
  // MAX UV warp (screen fraction) at a fire's seat — subtle on purpose
  radiusWorld: 26,
  // world-space reach of the shimmer column, projected to a screen radius by distance
  riseHeight: 9,
  // how far above the fire crown the haze center sits (hot air rises) (units)
  noiseScale: 7,
  // spatial frequency of the refraction noise (screen space × aspect)
  noiseSpeed: 1.4,
  // how fast the shimmer churns upward
  minHeat: 0.25,
  // fires cooler than this (intensity × size) don't shimmer
  maxRadius: 0.3
  // clamp the screen radius so a very close fire doesn't warp the whole frame
};
var AUDIO = {
  masterVolume: 0.55,
  // overall ceiling
  fadeInSec: 0.9,
  // master fade when audio first unlocks (first user gesture)
  paramEaseSec: 0.14,
  // smoothing time for dynamic param changes (kills zipper noise)
  // Air rushing past the cabin (fx `air`): filtered noise, silent in a hover, that opens up and brightens with airspeed.
  windVolume: 1.1,
  // at the top-speed cap
  windCurve: 1.8,
  // loudness follows airspeed to this power
  windHz: [260, 1500],
  // lowpass cutoff: standing still → flat out
  windMask: 0.3,
  // how far the rush covers the rotor drone at top speed
  windWhistle: 0.12,
  // thin whistle round the door frames, only near top speed
  windGust: 0.28,
  // how much the rush swells and fades by itself
  // Blade slap: the "whop-whop" of blades cutting their own wake in a hard turn or a flare (fx `air` on high).
  bladePassHz: 10.6,
  // constant — a rotor holds its rpm, unlike a car engine
  slapVolume: 0.8,
  // at full rotor load
  // One-shots
  scoopVolume: 0.45,
  dropVolume: 0.5,
  winVolume: 0.4,
  crashVolume: 0.75
  // the impact boom when the airframe hits the ground / explodes (the loudest cue — it's a crash)
};
var CAMERA = {
  fov: 72,
  // the same at every speed bar speedFovMax. Wider means a smaller helicopter: `distance` is set to match
  distance: [16, 19],
  // how far behind the heli: nothing underneath, bucket on
  height: [6.2, 7.6],
  // how far above, likewise
  lookAhead: 12,
  // aim point ahead of the nose
  lookUp: [0.5, -2.5],
  // ...and this far above it. Below, with a bucket on: that lifts the helicopter in the frame to fit it in
  swing: 4.5,
  // per s: the camera comes round behind a turning nose on a damped spring, so a view swing never starts or stops sharply
  rigEase: 0.03,
  // moving between the two framings
  speedDistance: 1,
  // drops this much further back at top speed
  surge: 4,
  // ...and this much per (top speed)/s of acceleration: left behind as you pull away...
  surgeBrake: 0.25,
  // ...closing up as you brake, by this share of it (a flare points the tail at the lens)
  surgeEase: 0.05,
  heave: 0.05,
  // units left behind per u/s of climb or descent
  liftEase: 0.12,
  // how smoothly ground behind the craft raises it
  minGroundClearance: 5,
  // never let the cam dip below the ground at its XZ + this
  // --- Cold-start fly-in: every mission opens with the camera tucked CLOSE to the parked heli (a low
  // hero shot of the rotor spooling up), then pulls OUT to the normal trail as the engine tops out, so
  // the view "settles into" flight by the time the start cycle completes. Driven by spool RPM (0..1),
  // back-loaded (intro*PullStart) so it holds the close-up through most of the start. ChaseCamera eases
  // it MONOTONICALLY — a released START dial that bleeds RPM never yanks the camera back in. ---
  introDistance: 9.5,
  // how far behind the heli at full close-up
  introHeight: 3.6,
  // how far above at full close-up: a low, close, cinematic angle
  introLookAhead: 3,
  // aim point ahead of the nose at full close-up — frames the airframe, not past it
  introPullStart: 0.55,
  // spool fraction (0..1) at which the pull-out BEGINS — the transition lands exactly at full RPM
  // Free-look (drag ANYWHERE on the flight view — the eye button was retired): the camera orbits the
  // heli 1:1 with the drag. Each dragged pixel adds this many radians of orbit; release eases the view
  // back to the default chase pose. Tune these for drag sensitivity (bigger = the view swings faster).
  lookDragYaw: 9e-3,
  // rad of horizontal orbit per px dragged (~a 200px swipe ≈ 100°)
  lookDragPitch: 6e-3,
  // rad of vertical orbit per px dragged (lower = gentler tilt; clamped by lookPitch*)
  lookPitchMin: -0.45,
  // lowest the cam tilts (below the heli, looking up) — radians
  lookPitchMax: 1.15,
  // highest the cam tilts (overhead, looking down) — radians
  lookReturnLerp: 0.1,
  // how fast the view eases back to default on release (per 60fps frame)
  // --- Mobile-portrait readability (concern 6). `fov` is VERTICAL; a tall narrow viewport CROPS the
  // horizontal world, so the ground under the bucket vanishes. Hor+ derives a wider vertical fov in
  // portrait so a portrait player sees the same horizontal span a landscape player does. ALL no-ops in
  // landscape (aspect ≥ portraitFovBlendStart) → desktop framing is byte-identical. ---
  portraitHorizFovRef: 100,
  // deg HORIZONTAL fov to preserve in portrait (≈ what a 1.78 landscape player sees)
  portraitVfovMax: 96,
  // deg clamp on the derived vertical fov so an extreme-narrow phone doesn't fisheye
  portraitFovBlendStart: 1.05,
  // aspect at/above which fov = CAMERA.fov exactly (landscape untouched)
  portraitFovBlendEnd: 0.72,
  // aspect at/below which full Hor+ applies; smoothstep across the band (no pop at aspect≈1)
  // --- Gentle "bombing-run" look-down assist: when low + slow + carrying water near a fire, lift the cam
  // and tilt it down so the impact zone shows. Additive on free-look, portrait-only, eases in/out. ---
  bombingRun: true,
  // master enable
  bombingPortraitOnly: true,
  // engage only in portrait (aspect<1); landscape framing never moves on its own
  bombingExtraHeight: 10,
  // extra cam height at full engage (on top of `height`)
  bombingExtraPitch: 0.32,
  // extra look-down (rad ≈18°) ADDED to free-look curPitch, clamped to lookPitchMax
  bombingExtraLookAhead: 14,
  // extra lookAhead at full engage — frame the impact zone, not the nose
  bombingArmAgl: 130,
  // engage only when heliSim.agl < this (a low pass)
  bombingArmSpeed: 26,
  // engage only when heliSim.speed < this (lining up, not transiting)
  bombingArmWater: 1,
  // engage only when carrying ≥ this many litres
  bombingArmFireDist: 180,
  // engage only when the nearest active fire is within this (units)
  bombingEngageLerp: 0.05,
  // per-60fps ease of the 0..1 engage factor IN and OUT — glides, never snaps
  // --- Operated-camera pack: the camera stops being a tripod. All O(1) math in ChaseCamera.update;
  // every signal is a plain number Game already owns (sim boundary intact). Shake is ROTATION-ONLY —
  // the sky dome / forest cull / ambient embers read camera.position right after chase.update, so a
  // positional shake would jitter the culling. All of it scales to 0 under prefers-reduced-motion. ---
  speedFovMax: 6,
  // extra vertical FOV (deg) at the top-speed cap — full throttle WIDENS the lens
  speedFovEase: 0.06,
  // per-60fps ease of the FOV change (slow zoom, never a pump)
  lookIntoTurn: 3,
  // units the aim slides toward the inside of a turn, per rad/s of turn
  rollFollow: 0.14,
  // fraction of the airframe's visual bank the camera leans into a turn (0 = old flat
  // horizon). Negative flips the lean if a future model's pose reads mirrored.
  shakeAmp: 0.035,
  // peak shake rotation (rad) at full trauma — a violent kick, still readable
  shakeDecay: 1.7,
  // trauma shed per second (an impulse rings ~0.6s)
  rumbleWash: 0.22,
  // continuous trauma-floor from rotor wash in ground effect (× wash.surface)
  rumbleHeat: 0.4,
  // continuous trauma-floor skimming a fire (× proximity falloff) — the heat tremble
  rumbleHeatDist: 70,
  // full heat tremble at the fire's seat, fading to none this far out (units)
  kickDrop: 0.18,
  // impulse when 600L releases (the recoil dip)
  kickDouse: 0.3,
  // impulse when the drop lands REAL water on fire (with the lens flash — the thump)
  kickLanding: 0.55,
  // impulse on a survivable hard landing (× severity)
  kickStrike: 0.7,
  // impulse at the instant of a tree/bridge strike (the airframe is going down)
  kickCrash: 1
  // scale of the camera knock when the helicopter hits and when its fuel goes up
};
var FFA = {
  targetActive: 8,
  // keep roughly this many fires burning — the spawner tops up toward it while below
  spawnEverySec: 5,
  // cadence (s) at which the spawner tries to add one fire while under targetActive
  pointsPerFire: 50,
  // score awarded per fire knocked down with water
  pointsPerHit: 6,
  // small bonus per EFFECTIVE drop (rewards steady, accurate work between kills)
  pointsPerBridge: 2e3,
  // stunt bonus for cleanly threading UNDER a bridge deck (the "crazy move")
  fireMilestone: 10,
  // reserved — a separate fires-knocked-down readout (the in-flight HUD now shows ONE counter: Points)
  scoreMilestone: 500,
  // the live "Points  N/M" readout rounds the target up to the next multiple of this — keeps it always chasing
  boardEverySec: 45,
  // push the running score to the shared per-day board this often (so others see you climb)
  // Live presence (Slice 3): broadcast your heli pose over a Supabase Realtime channel so OTHER pilots
  // appear as ghosts in your sky (code-split; degrades to solo when Supabase is unconfigured).
  netSendHz: 12,
  // own-pose broadcast rate to the shared channel
  netInterpMs: 160,
  // remote-pilot smoothing time constant — rides through 12Hz jitter without lag
  netStaleMs: 6e3,
  // drop a remote pilot not heard from in this long (left / disconnected)
  netMaxRemotes: 8,
  // hard cap on simultaneously-rendered ghost pilots (perf)
  // Pose `flags` bitfield (set in Game.sendPose, decoded by RemotePilots). Lives here, NOT in the
  // code-split openSkies.ts, so Game can read it without statically pulling realtime-js into the bundle.
  poseFlagBucket: 1,
  // bit 0: a slung bucket is rigged (water payload + attached) → render the ghost's bucket
  poseFlagDropping: 2,
  // bit 1: pouring water right now → peers pour spray from the ghost's bucket mouth
  // Spawn scatter: every pilot's home pad is the SAME deterministic XZ, so a naive spawn stacks every ship
  // (and ghost) on one spot — they overlap and re-collide the instant immunity ends. Each client instead
  // takes a slot on a ring (this radius, world units) around the pad: deterministic from its own id when it
  // can't yet see peers (initial spawn), then occupancy-aware against the ghosts it sees (respawn).
  spawnRing: 18,
  // radius (u) of the home-pad spawn ring — ≥ 2× collideRadius so neighbouring slots clear
  // Pilot-vs-pilot: a mid-air collision blows BOTH ships out of the sky (each client detects it locally
  // against the ghost it renders → no host needed), then they respawn in flight.
  collideRadius: 9,
  // world units — centre-to-centre distance that counts as a collision (~an airframe length)
  collideMinAgl: 6,
  // both ships must be at least this high → helis parked at a base don't "collide"
  respawnInvulnSec: 2.5
  // collision immunity right after a respawn → can't be re-killed instantly by a ship camping the pad
};
var PROVINCE = {
  // --- Shift length (the ACHIEVEMENT loop): a "fly" is a BOUNDED shift of this many dispatch calls, not an
  //     endless grind. The director stops after `shiftCalls`; once every call is resolved the shift COMPLETES
  //     (a win + a grade + the shift-report debrief). Capping the calls is what gives a fly a finish line. ---
  shiftCalls: 12,
  // dispatch calls in one shift → ~4-6 min of flying, then "shift complete"
  // --- Fire-weather escalation (FWI 0..1 climbs over the shift → meaner, more frequent calls) ---
  fwiPeakSec: 300,
  // shift seconds to reach peak fire weather (FWI = 1) — tuned so a 12-call shift CLIMAXES near its end
  firstCallSec: 12,
  // grace before the first dispatch call (let the pilot get airborne)
  callIntervalCalm: 26,
  // seconds between calls at FWI 0 (sparse, learnable)
  callIntervalPeak: 9,
  // seconds between calls at FWI 1 (relentless firestorm)
  townThreatChanceCalm: 0.2,
  // P(a call is a town-threat vs a bush spot fire) at FWI 0
  townThreatChancePeak: 0.65,
  // …and at FWI 1 (the fire pushes on the towns as it grows)
  townLineOffsetCalm: 85,
  // a town-threat fire starts this far from town at FWI 0 (more reaction distance).
  townLineOffsetPeak: 55,
  // …and this close at FWI 1 (on the doorstep). Kept ≤ fuelPointNear's 90u recovery
  //                         search so a border town's doorstep fire always snaps back onto in-province land.
  // --- Reputation (banked → careerScore → rank/wallet, board-safe like FFA) ---
  repPerFire: 50,
  // reputation per fire knocked down with water (matches FFA.pointsPerFire feel)
  repPerHit: 6,
  // small bonus per effective drop (steady accurate work)
  repPerCallAnswered: 120,
  // bonus for resolving a dispatch call (scaled by its severity)
  // --- Province health (1 → 0 = stood down) ---
  healthPerMiss: 0.12,
  // health lost when a call goes unanswered past its deadline (× 0.5+severity)
  healthPerStructure: 0.08,
  // health lost per structure the fire destroys
  callDeadlineCalm: 70,
  // seconds a call may sit unanswered before it counts as missed, at FWI 0
  callDeadlinePeak: 40,
  // …and at FWI 1 (less slack when it's busy)
  // --- Fairness floor (the gate asserts the province can't collapse before this on a calm start) ---
  minShiftSec: 90,
  // a diligent-but-imperfect pilot can't be stood down before this many shift seconds
  boardEverySec: 45,
  // push live reputation to the shared per-day board this often (mirrors FFA)
  // --- Onboarding (a brand-new pilot's FIRST shift: a gentle, reactive scoop→drop→protect arc that
  //     replaces the campaign's teaching, then hands off to the open regime; gated by career.onboarded) ---
  onboardFirstSec: 8,
  // the first teaching call goes out this far in (room to spool up + lift off)
  onboardMaxWaitSec: 35
  // emit the NEXT teaching call by this long after the last even if unanswered (no soft-lock)
};
var LIVEFIRE = {
  // How many fires the console's "What to watch" triage rail lists (and the map halos, which read the
  // same ranked slice — see livefire/triage.ts). Deliberately small: the rail exists to answer "what
  // should I look at" for someone who can't read a map of 900 dots, and a list long enough to need
  // scrolling to its end has stopped answering that. ~10 fits the docked rail on a laptop without an
  // inner scroll, and fills roughly one phone sheet.
  threatRailCount: 10,
  // Fire-Weather-Index WMS raster opacity — a global multiplier ON TOP of the SLD's own per-stop alphas
  // (client FWI_WMS_SLD). On the LIGHT basemap the danger field has to read against bright white, so this is
  // 0.6, not the old 0.24 — at 0.24 the whole ramp (SLD max 0.84) topped out near 0.20 effective, a faint
  // pink you "couldn't see". The fire dots + towns sit on panes ABOVE this, so a stronger wash never buries
  // them; it only deepens over the basemap. Opt-in/default-off regardless. (Was 0.24 for the dark map.)
  fwiOpacity: 6,
  // Surface-smoke FORECAST raster (ECCC GeoMet FireWork) opacity, for the smoke layer. A global dimmer ON
  // TOP of the SLD's own per-density opacity (which already ramps 0→0.95 grey→white), kept below 1 so even a
  // bright-white dense plume lets the map read through. 0.85 × the SLD = a visible white smoke that doesn't
  // paint over the basemap.
  smokeOpacity: 0.85,
  // Smoke is animatable (hourly TIME frames). How many hours FORWARD from now the scrubber spans, and the
  // per-frame dwell when playing. The GeoMet FireWork run reaches ~72h; 48h keeps the timeline readable.
  smokeForecastHours: 48,
  smokeFrameMs: 900,
  // playback dwell per hourly frame (ms) — calm, not strobey, mobile-data-friendly
  // The smoke layer is DOUBLE-BUFFERED (two WMS panes, crossfaded): the next hour loads into the back buffer
  // and only fades in once its tiles are ready, so the trail MORPHS instead of blanking on every step. Keep
  // this SHORT — a long fade shows BOTH adjacent frames at once (a ghosty double-plume); 140ms reads as a
  // clean dissolve between fully-loaded frames.
  smokeFadeMs: 140,
  // Fire-Weather-Index forecast MORPH (the day-scrubber on the flat map crossfades day-to-day instead of
  // strobing; see livefire/FireMap FwiForecastLayer + client fwiFrameUrl). Each day is one GetMap PNG/source.
  fwiForecastDays: 7,
  // span of the daily FWI scrubber/morph (a week of continuous model forecast)
  fwiFrameMs: 1200,
  // playback dwell per day when Play is pressed (calmer than the hourly smoke step)
  fwiFadeMs: 1150,
  // crossfade/morph dissolve (ms) — ALMOST the full dwell so Play is a CONTINUOUS (video-like)
  // linear morph with no static hold between days, not a settle-then-dissolve step (a touch under fwiFrameMs so
  // each fade still completes before the next starts). The daily FWI field dissolves in place (no plume drift).
  fwiProxyWidth: 1024
  // GetMap PNG width handed to fwiFrameUrl (height follows the bbox aspect). 1024, not
  // 2048 — a 2048-wide national raster is ~700 kB/frame (~4 s on mobile) and the soft FWI danger wash is
  // already finer than the coarse source grid at 1024, so the halved payload loads reliably with no visible
  // loss (today's instant must appear fast on a phone; 2048 made it feel like it "doesn't load").
};
var CONFIG_REGISTRY = {
  WORLD3D,
  MAPGEO,
  TERRAIN,
  EROSION,
  LAKE_SHAPE,
  STREAM,
  BIOMES,
  FOREST,
  FLIGHT,
  STARTUP,
  WASH,
  INSTRUMENTS,
  BUCKET3D,
  DROP_PHYSICS,
  DROP_FX,
  FIREHEAD,
  HELI_CLASSES,
  HEALTH,
  CRASH,
  BRIDGE,
  FIRE3D,
  STRUCTURES,
  STRUCT_FIRE,
  COMMUNITIES,
  SETTLEMENT3D,
  ROADS,
  SCORE,
  MISSIONS,
  FFA,
  PROVINCE,
  FAUNA,
  HELIPAD,
  TERRAIN_TEX,
  TREE_TEX,
  GROUND,
  PRAIRIE,
  TREE_CARDS,
  BUILDINGS,
  QUALITY,
  POSTFX,
  ENV,
  GODRAYS,
  GRADE,
  TOD_ARC,
  FIRELIGHT,
  EMBERS,
  AMBIENT_EMBERS,
  WATER,
  CLOUDS,
  SKY,
  SPRAY,
  SMOKE,
  HAZE,
  AUDIO,
  CAMERA,
  LIVEFIRE
};
var CONFIG_DEFAULTS = JSON.parse(JSON.stringify(CONFIG_REGISTRY));
applyConfigOverrides(CONFIG_REGISTRY);

// src/three/maps/saskatchewan/terrain.ts
var SASKATCHEWAN2 = {
  ...TERRAIN,
  lakeMaxHeight: 3,
  // the literal scatterLakes used → unchanged
  lakeDensityScale: 1
  // unchanged lake count
  // no mountain layer, no treeline → all gated branches off, all alpine overlays no-op
};

// src/three/maps/saskatchewan/card.ts
var card = {
  id: "saskatchewan",
  name: "Saskatchewan",
  tagline: "Boreal north",
  blurb: "Northern Saskatchewan: glacier-scoured granite, the Churchill River chain, and cold kettle lakes from La Ronge to the Athabasca. The full campaign flies here.",
  available: true,
  accent: "#3f7d4a",
  glyph: "\u{1F332}",
  imageUrl: "images/maps/Saskatchewan.webp",
  stats: { area: "651,900 km\xB2", lakes: "100,000+ lakes" }
};

// src/three/maps/saskatchewan/missions.ts
var SK = "saskatchewan";
var compass = (deg) => (deg - 90) * Math.PI / 180;
var missions = [
  {
    id: "first-bucket",
    index: 0,
    name: "First Bucket",
    tagline: "A small fire, a lake next door.",
    situation: "A small fire in the bush west of La Ronge. Dip the bucket in the lake, then drop it on the flames.",
    brief: "A small fire in the bush west of La Ronge. Fill from the lake and put it all out.",
    difficulty: 1,
    seed: 2101,
    map: SK,
    homeBase: "la-ronge",
    timeOfDay: "dawn",
    wind: { angle: compass(270), strengthScale: 0.4 },
    fire: { spreadScale: 0.3, spotScale: 0, maxActive: 4 },
    fuel: false,
    fires: [{ at: "cluster", anchor: { community: "base" }, bearing: compass(285), distance: 150, spread: 40, count: 2, size: "small" }],
    structures: { depot: true },
    objectives: [{ kind: "extinguishAll", label: "Put the fire out" }],
    script: [
      { id: "brief", trigger: { at: "start" }, actions: [{ do: "comms", speaker: "dispatch", text: "Morning, Water-1. Small fire west of the base. Fill up in the lake on your way out." }] },
      { id: "one-down", trigger: { at: "firesDoused", n: 1 }, actions: [{ do: "comms", speaker: "dispatch", text: "Good hit, Water-1. Go back for another bucket and finish it." }] },
      { id: "won", trigger: { at: "won" }, actions: [{ do: "comms", speaker: "dispatch", text: "Fire's out. Nice, easy flying, Water-1." }] }
    ]
  },
  {
    id: "boots-on-the-ground",
    index: 1,
    name: "Boots on the Ground",
    tagline: "Land two crews near the fire.",
    situation: "No bucket today. Pick up a crew at the base, land at each marked clearing, and let them off.",
    brief: "Two ground crews need a ride. Land at the base to load, then set each one down at its clearing.",
    difficulty: 1,
    seed: 2202,
    map: SK,
    homeBase: "la-ronge",
    timeOfDay: "day",
    wind: { angle: compass(300), strengthScale: 0.5 },
    fire: { spreadScale: 0.3, spotScale: 0, maxActive: 4 },
    fuel: false,
    payload: "crew",
    fires: [{ at: "cluster", anchor: { community: "base" }, bearing: compass(285), distance: 330, spread: 45, count: 2, size: "medium" }],
    structures: { depot: true },
    zones: [
      { role: "load", single: false, at: "depot", label: "the base" },
      { role: "unload", single: true, at: "nearCommunity", community: "base", offset: 150, bearingDeg: 305, label: "Clearing 1" },
      { role: "unload", single: true, at: "nearCommunity", community: "base", offset: 200, bearingDeg: 265, label: "Clearing 2" }
    ],
    objectives: [{ kind: "deliver", n: 2, label: "Land both crews" }],
    script: [
      { id: "brief", trigger: { at: "start" }, actions: [{ do: "comms", speaker: "dispatch", text: "Water-1, two crews are waiting on the pad. Come to a full stop on the ground and they will load." }] },
      { id: "first", trigger: { at: "crewDelivered", n: 1 }, actions: [{ do: "comms", speaker: "crew", text: "We're out and clear. Thanks for the smooth ride. One more crew back at the base." }] },
      { id: "won", trigger: { at: "won" }, actions: [{ do: "comms", speaker: "crew", text: "Both crews on the ground. We can take it from here." }] }
    ]
  },
  {
    id: "hold-the-line",
    index: 2,
    name: "Hold the Line",
    tagline: "Keep fire off Denare Beach.",
    situation: "A wind-driven fire is running at Denare Beach. Keep it off the cabins until ground crews arrive.",
    brief: "You do not have to put it all out. Keep the fire off the cabins for two and a half minutes.",
    difficulty: 2,
    seed: 2303,
    map: SK,
    homeBase: "denare-beach",
    timeOfDay: "golden",
    wind: { angle: compass(150), strengthScale: 1.4 },
    fire: { spreadScale: 0.9, spotScale: 0.4, maxActive: 7 },
    fuel: false,
    fires: [{ at: "line", community: "base", offset: 60, length: 110, size: "medium" }],
    structures: { depot: true, groups: [{ community: "base", cabins: 5 }] },
    objectives: [{ kind: "survive", seconds: 150, label: "Hold until crews arrive" }],
    fails: [{ kind: "protect", min: 4, label: "Keep 4 of 6 buildings standing" }],
    script: [
      { id: "brief", trigger: { at: "start" }, actions: [{ do: "comms", speaker: "dispatch", text: "Water-1, it's coming in on the wind. Hit the edge closest to the cabins first.", urgency: "warn" }] },
      { id: "half", trigger: { at: "time", seconds: 75 }, actions: [{ do: "comms", speaker: "dispatch", text: "Halfway there. Trucks are on the road." }] },
      { id: "threat", trigger: { at: "threat", min: 0.5 }, actions: [{ do: "comms", speaker: "warning", text: "It's at the cabins, Water-1. Get water on it now.", urgency: "alert" }] },
      { id: "won", trigger: { at: "won" }, actions: [{ do: "comms", speaker: "crew", text: "Crews on scene. We've got it from here, Water-1." }] }
    ]
  },
  {
    id: "eye-of-the-needle",
    index: 3,
    name: "Eye of the Needle",
    tagline: "Three tight holes in the trees.",
    situation: "Three crews go in by rope, with no room to land. Drop into each gap in the trees and hold it steady.",
    brief: "Lower into each marked gap, stay low and still for eight seconds, and keep the rotor off the trees.",
    difficulty: 3,
    seed: 2404,
    map: SK,
    homeBase: "la-ronge",
    timeOfDay: "overcast",
    wind: { angle: compass(250), strengthScale: 0.8 },
    fire: { spreadScale: 0.3, spotScale: 0, maxActive: 4 },
    fuel: false,
    payload: "crew",
    fires: [{ at: "cluster", anchor: { community: "base" }, bearing: compass(300), distance: 330, spread: 45, count: 2, size: "medium" }],
    structures: { depot: true },
    zones: [
      { role: "unload", single: true, lowHover: true, at: "nearCommunity", community: "base", offset: 130, bearingDeg: 250, label: "Gap 1" },
      { role: "unload", single: true, lowHover: true, at: "nearCommunity", community: "base", offset: 185, bearingDeg: 285, label: "Gap 2" },
      { role: "unload", single: true, lowHover: true, at: "nearCommunity", community: "base", offset: 210, bearingDeg: 325, label: "Gap 3" }
    ],
    objectives: [{ kind: "deliver", n: 3, label: "Rope in three crews" }],
    script: [
      { id: "brief", trigger: { at: "start" }, actions: [{ do: "comms", speaker: "dispatch", text: "Rope crew is aboard, Water-1. Stop above the gap first, then come straight down into it." }] },
      { id: "first", trigger: { at: "crewDelivered", n: 1 }, actions: [{ do: "comms", speaker: "crew", text: "First crew is down. Straight up before you turn, please." }] },
      { id: "second", trigger: { at: "crewDelivered", n: 2 }, actions: [{ do: "comms", speaker: "crew", text: "Two down, one to go." }] },
      { id: "won", trigger: { at: "won" }, actions: [{ do: "comms", speaker: "crew", text: "All three in, and not a branch touched. Good hands, Water-1." }] }
    ]
  },
  {
    id: "get-them-out",
    index: 4,
    name: "Get Them Out",
    tagline: "Three families, one way out.",
    situation: "The road is cut near Buffalo Narrows. Three families are waiting. Fly each one back before the fire gets there.",
    brief: "Land beside each family, bring them to the base, and go back for the next. The closest to the fire goes first.",
    difficulty: 3,
    seed: 2505,
    map: SK,
    homeBase: "buffalo-narrows",
    timeOfDay: "dusk",
    wind: { angle: compass(255), strengthScale: 1.2 },
    fire: { spreadScale: 0.9, spotScale: 0.3, maxActive: 8 },
    fuel: false,
    payload: "crew",
    fires: [{ at: "cluster", anchor: { community: "base" }, bearing: compass(75), distance: 330, spread: 40, count: 3, size: "large" }],
    structures: { depot: true },
    zones: [
      { role: "unload", single: false, at: "depot", label: "the base" },
      { role: "load", single: true, at: "nearCommunity", community: "base", offset: 205, bearingDeg: 75, label: "Family 1" },
      { role: "load", single: true, at: "nearCommunity", community: "base", offset: 165, bearingDeg: 60, label: "Family 2" },
      { role: "load", single: true, at: "nearCommunity", community: "base", offset: 125, bearingDeg: 85, label: "Family 3" }
    ],
    objectives: [{ kind: "evacuate", n: 3, label: "Fly three families out" }],
    fails: [{ kind: "rescue", label: "Reach every family in time" }],
    script: [
      { id: "brief", trigger: { at: "start" }, actions: [{ do: "comms", speaker: "dispatch", text: "Water-1, three families cut off east of the base. The first one is right in front of the fire. Go.", urgency: "warn" }] },
      { id: "first", trigger: { at: "crewDelivered", n: 1 }, actions: [{ do: "comms", speaker: "dispatch", text: "One family safe. Two still out there and the fire isn't waiting." }] },
      { id: "second", trigger: { at: "crewDelivered", n: 2 }, actions: [{ do: "comms", speaker: "dispatch", text: "Two safe. Last run, Water-1." }] },
      { id: "won", trigger: { at: "won" }, actions: [{ do: "comms", speaker: "dispatch", text: "Everybody is accounted for. Everybody. Well done, Water-1." }] }
    ]
  },
  {
    id: "light-the-line",
    index: 5,
    name: "Light the Line",
    tagline: "Fight fire with fire.",
    situation: "This fire is too big for a bucket. Burn a strip in front of it so it has nothing left to reach La Ronge with.",
    brief: "Fly the marked line low with IGNITE held. Light all ten markers before the main fire gets to them.",
    difficulty: 3,
    seed: 2606,
    map: SK,
    homeBase: "la-ronge",
    timeOfDay: "golden",
    wind: { angle: compass(100), strengthScale: 1.1 },
    fire: { spreadScale: 0.7, spotScale: 0.2, maxActive: 9 },
    fuel: false,
    payload: "torch",
    fires: [{ at: "line", community: "base", offset: 270, length: 150, size: "large" }],
    controlLine: { community: "base", offset: 200, bearingDeg: 280, length: 320, points: 10 },
    structures: { depot: true, groups: [{ community: "base", cabins: 4 }] },
    objectives: [{ kind: "backburn", n: 10, label: "Light all ten markers" }],
    fails: [
      { kind: "protect", min: 4, label: "Keep 4 of 5 buildings standing" },
      { kind: "timeout", seconds: 120, label: "Before the main fire arrives" }
    ],
    script: [
      { id: "brief", trigger: { at: "start" }, actions: [{ do: "comms", speaker: "dispatch", text: "Torch is lit, Water-1. Start at one end, stay low, and don't stop until the line is burning.", urgency: "warn" }] },
      { id: "late", trigger: { at: "time", seconds: 60 }, actions: [{ do: "comms", speaker: "warning", text: "One minute before it reaches the line.", urgency: "alert" }] },
      { id: "won", trigger: { at: "won" }, actions: [{ do: "comms", speaker: "dispatch", text: "The line is lit. It's got nowhere to go now. Good work, Water-1." }] }
    ]
  },
  {
    id: "three-towns",
    index: 6,
    name: "Three Towns",
    tagline: "One helicopter, three towns.",
    situation: "Fires near La Ronge, Stanley Mission and Missinipe, all at once. Decide who needs you first.",
    brief: "Three towns have fire close by. Put every fire out, and do not let the towns burn.",
    difficulty: 4,
    seed: 2707,
    map: SK,
    homeBase: "la-ronge",
    timeOfDay: "noon",
    wind: { angle: compass(60), strengthScale: 1 },
    fire: { spreadScale: 0.85, spotScale: 0.2, maxActive: 7, containAfter: 4 },
    fuel: false,
    fires: [
      { at: "cluster", anchor: { community: "base" }, bearing: compass(290), distance: 100, spread: 35, count: 2, size: "small" },
      { at: "cluster", anchor: { community: "stanley-mission" }, bearing: compass(240), distance: 45, count: 1, size: "medium" },
      { at: "cluster", anchor: { community: "missinipe" }, bearing: compass(240), distance: 45, count: 1, size: "medium" }
    ],
    structures: {
      depot: true,
      groups: [
        { community: "base", cabins: 3 },
        { community: "stanley-mission", cabins: 3 },
        { community: "missinipe", cabins: 3 }
      ]
    },
    objectives: [{ kind: "extinguishAll", label: "Put out every fire" }],
    fails: [{ kind: "protect", min: 7, label: "Keep 7 of 10 buildings standing" }],
    script: [
      { id: "brief", trigger: { at: "start" }, actions: [{ do: "comms", speaker: "dispatch", text: "Three calls at once, Water-1. The two up north are bigger. Your pick.", urgency: "warn" }] },
      { id: "threat", trigger: { at: "threat", min: 0.5 }, actions: [{ do: "comms", speaker: "warning", text: "Fire at the buildings. Check your map and get over there.", urgency: "alert" }] },
      { id: "lost", trigger: { at: "structureLost" }, actions: [{ do: "comms", speaker: "dispatch", text: "We lost a building. Keep moving, there are more to save.", urgency: "warn" }] },
      { id: "last", trigger: { at: "firesLeft", n: 1 }, actions: [{ do: "comms", speaker: "dispatch", text: "Last one, Water-1. Finish it." }] },
      { id: "won", trigger: { at: "won" }, actions: [{ do: "comms", speaker: "dispatch", text: "All three towns are safe. I do not know how you did that." }] }
    ]
  },
  {
    id: "the-wind-turns",
    index: 7,
    name: "The Wind Turns",
    tagline: "Everything you know, all at once.",
    situation: "Two fires close to Buffalo Narrows and a shifting wind. Put them out, and be ready to change jobs.",
    brief: "Start with the bucket. If someone needs a ride, land at the base and swap to the crew cabin.",
    difficulty: 5,
    seed: 2808,
    map: SK,
    homeBase: "buffalo-narrows",
    timeOfDay: "dusk",
    wind: { angle: compass(10), strengthScale: 0.8 },
    fire: { spreadScale: 0.8, spotScale: 0.2, maxActive: 7, containAfter: 4 },
    fuel: false,
    payload: "water",
    loadouts: ["water", "crew"],
    fires: [
      { at: "cluster", anchor: { community: "base" }, bearing: compass(75), distance: 170, count: 1, size: "medium" },
      { at: "cluster", anchor: { community: "base" }, bearing: compass(65), distance: 55, count: 1, size: "medium" }
    ],
    structures: { depot: true, groups: [{ community: "base", cabins: 4 }] },
    zones: [{ role: "unload", single: false, at: "depot", label: "the base" }],
    // The rescue counts from the start, so putting the fires out before the call comes in does not end the mission.
    objectives: [
      { kind: "extinguishAll", label: "Put out every fire" },
      { kind: "evacuate", n: 1, label: "Bring everyone home" }
    ],
    fails: [
      { kind: "protect", min: 4, label: "Keep 4 of 5 buildings standing" },
      { kind: "rescue", label: "Leave nobody behind" }
    ],
    script: [
      { id: "brief", trigger: { at: "start" }, actions: [{ do: "comms", speaker: "dispatch", text: "Two fires east of us, Water-1. Wind is supposed to turn, so keep an eye on the cabins." }] },
      {
        id: "rescue",
        trigger: { at: "time", seconds: 40 },
        actions: [
          { do: "comms", speaker: "warning", text: "Two hikers just called in, south of the fire. Land at the base, swap to the crew cabin, and go get them.", urgency: "alert" },
          { do: "addZone", zone: { role: "load", single: true, at: "nearCommunity", community: "base", offset: 170, bearingDeg: 150, label: "the hikers" } }
        ]
      },
      {
        id: "shift",
        trigger: { at: "time", seconds: 80 },
        actions: [
          { do: "comms", speaker: "dispatch", text: "Here it comes. Wind is swinging toward the base.", urgency: "warn" },
          { do: "wind", angle: compass(255), strengthScale: 1.2, ease: 12 }
        ]
      },
      { id: "threat", trigger: { at: "threat", min: 0.5 }, actions: [{ do: "comms", speaker: "warning", text: "Fire at the cabins, Water-1.", urgency: "alert" }] },
      { id: "safe", trigger: { at: "crewDelivered", n: 1 }, actions: [{ do: "comms", speaker: "crew", text: "Hikers are safe at the base. They want to buy you a coffee." }] },
      { id: "won", trigger: { at: "won" }, actions: [{ do: "comms", speaker: "dispatch", text: "That's everything, Water-1. Fire out, everyone home. Shut her down and get some rest." }] }
    ]
  }
];

// src/three/maps/saskatchewan/index.ts
var saskatchewan = {
  id: "saskatchewan",
  country: "canada",
  card,
  region: SASKATCHEWAN,
  terrain: SASKATCHEWAN2,
  missions
};

// src/three/maps/british-columbia/region.ts
var BASES2 = [
  { id: "vancouver", name: "Vancouver Harbour", kind: "base", urban: true, home: true, lat: 49.2866, lon: -123.1062, blurb: "The heliport on the downtown waterfront." },
  { id: "kamloops", name: "Kamloops", kind: "base", urban: true, lat: 50.68, lon: -120.34, blurb: "Dry hills and the main interior fire centre." },
  { id: "prince-george", name: "Prince George", kind: "base", urban: true, lat: 53.91, lon: -122.76, blurb: "Plateau forest at the crossroads of the north." },
  { id: "revelstoke", name: "Revelstoke", kind: "both", lat: 50.99, lon: -118.2, blurb: "Deep valley between the Monashees and the Selkirks." },
  { id: "nelson", name: "Nelson", kind: "both", lat: 49.49, lon: -117.29, blurb: "Lake town in the Kootenays." },
  { id: "terrace", name: "Terrace", kind: "both", lat: 54.52, lon: -128.6, blurb: "Where the Skeena leaves the mountains." },
  { id: "fort-st-john", name: "Fort St. John", kind: "both", lat: 56.25, lon: -120.85, blurb: "Open Peace country east of the Rockies." },
  { id: "dease-lake", name: "Dease Lake", kind: "both", lat: 58.44, lon: -129.99, blurb: "The far north-west." }
];
var TOWNS2 = [
  // In the real-size city: these are at their true places on its streets.
  { id: "north-vancouver", name: "North Vancouver", kind: "community", lat: 49.3165, lon: -123.0725 },
  { id: "west-vancouver", name: "West Vancouver", kind: "community", lat: 49.324, lon: -123.144 },
  { id: "kitsilano", name: "Kitsilano", kind: "community", lat: 49.2735, lon: -123.154 },
  { id: "mount-pleasant", name: "Mount Pleasant", kind: "community", lat: 49.2675, lon: -123.1 },
  { id: "squamish", name: "Squamish", kind: "community", lat: 49.75, lon: -123.12 },
  { id: "whistler", name: "Whistler", kind: "community", lat: 50.12, lon: -122.95 },
  { id: "hope", name: "Hope", kind: "community", lat: 49.38, lon: -121.44 },
  { id: "lytton", name: "Lytton", kind: "community", lat: 50.23, lon: -121.58 },
  { id: "lillooet", name: "Lillooet", kind: "community", lat: 50.69, lon: -121.94 },
  { id: "merritt", name: "Merritt", kind: "community", lat: 50.11, lon: -120.79 },
  { id: "penticton", name: "Penticton", kind: "community", lat: 49.4, lon: -119.55 },
  { id: "golden", name: "Golden", kind: "community", lat: 51.3, lon: -116.97 },
  { id: "cranbrook", name: "Cranbrook", kind: "community", lat: 49.51, lon: -115.77 },
  { id: "clearwater", name: "Clearwater", kind: "community", lat: 51.65, lon: -120.04 },
  { id: "valemount", name: "Valemount", kind: "community", lat: 52.83, lon: -119.26 },
  { id: "williams-lake", name: "Williams Lake", kind: "community", lat: 52.14, lon: -122.14 },
  { id: "quesnel", name: "Quesnel", kind: "community", lat: 52.98, lon: -122.49 },
  { id: "bella-coola", name: "Bella Coola", kind: "community", lat: 52.37, lon: -126.75 },
  { id: "tofino", name: "Tofino", kind: "community", lat: 49.2, lon: -125.5 },
  { id: "campbell-river", name: "Campbell River", kind: "community", lat: 50.02, lon: -125.25 },
  { id: "prince-rupert", name: "Prince Rupert", kind: "community", lat: 54.3, lon: -129.75 },
  { id: "smithers", name: "Smithers", kind: "community", lat: 54.78, lon: -127.17 },
  { id: "stewart", name: "Stewart", kind: "community", lat: 55.94, lon: -129.99 },
  { id: "mackenzie", name: "Mackenzie", kind: "community", lat: 55.34, lon: -123.09 },
  { id: "fort-nelson", name: "Fort Nelson", kind: "community", lat: 58.81, lon: -122.7 },
  { id: "atlin", name: "Atlin", kind: "community", lat: 59.58, lon: -133.69 },
  { id: "victoria", name: "Victoria", kind: "city", lat: 48.46, lon: -123.4 },
  { id: "nanaimo", name: "Nanaimo", kind: "city", lat: 49.14, lon: -123.99 },
  { id: "kelowna", name: "Kelowna", kind: "city", lat: 49.88, lon: -119.45 }
];
var HIGHWAYS2 = [
  { name: "Hwy 1", through: ["vancouver", "hope", "lytton", "kamloops", "revelstoke", "golden"] },
  { name: "Hwy 99", through: ["vancouver", "squamish", "whistler", "lillooet", "lytton"] },
  { name: "Hwy 5", through: ["hope", "merritt", "kamloops", "clearwater", "valemount"] },
  { name: "Hwy 97", through: ["penticton", "kelowna", "kamloops", "williams-lake", "quesnel", "prince-george", "mackenzie", "fort-st-john", "fort-nelson"] },
  { name: "Hwy 16", through: ["prince-rupert", "terrace", "smithers", "prince-george", "valemount"] },
  { name: "Hwy 3", through: ["hope", "penticton", "nelson", "cranbrook"] },
  { name: "Hwy 95", through: ["cranbrook", "golden"] },
  { name: "Hwy 20", through: ["bella-coola", "williams-lake"] },
  { name: "Hwy 37", through: ["terrace", "stewart", "dease-lake", "atlin"] },
  { name: "Hwy 19", through: ["victoria", "nanaimo", "campbell-river"] },
  { name: "Hwy 4", through: ["nanaimo", "tofino"] }
];
var ring = (...pts) => pts.map(([lat, lon]) => ({ lat, lon }));
var GEO2 = {
  fit: "bounds",
  mapKm: 36,
  // twelve minutes across at the helicopter's top speed
  raster: "maps/british-columbia.bin",
  // Downtown, Stanley Park, the inlet and the North Shore waterfront at real size: 6.8 km across. Vancouver Island stands
  // further out to sea to make room. After changing this run `npm run bake:vancouver` and then the province's bake.
  city: {
    ground: "maps/vancouver.bin",
    buildings: "maps/vancouver-city.bin",
    lat: 49.296,
    lon: -123.115,
    half: 2796,
    shift: [-900, 2500],
    rift: {
      line: [[46.5, -123.1], [48.3, -123.12], [48.8, -123.2], [49.2, -123.6], [49.5, -124.2], [49.8, -124.75], [50.1, -125.1], [50.5, -126.1], [50.8, -127.2], [51.2, -128.2], [53, -130.6]],
      push: [-4700, 900],
      width: 150,
      fade: [49.7, 52.6]
    }
  },
  latMin: 48.2,
  latMax: 60,
  lonMin: -139.06,
  lonMax: -114.05,
  outline: ring(
    [49, -114.05],
    [49, -122.75],
    [48.85, -123.05],
    [48.55, -123.2],
    [48.25, -123.25],
    [48.22, -123.6],
    [48.45, -124.75],
    [48.7, -125.7],
    [49.2, -126.9],
    [50, -128.3],
    [50.7, -129.1],
    [51.7, -131],
    [52.4, -132],
    [53.3, -133.3],
    [54.15, -133.5],
    [54.45, -132.6],
    [54.55, -131.2],
    [54.75, -130.45],
    [55.3, -130.05],
    [56.08, -130.07],
    [56.59, -131.83],
    [57.08, -132.34],
    [58.4, -133.39],
    [59.24, -134.69],
    [59.57, -135.03],
    [59.79, -135.48],
    [59.62, -136.26],
    [59.17, -136.57],
    [58.9, -137.49],
    [59.24, -137.61],
    [60, -139.06],
    [60, -120],
    [53.82, -120],
    [53.36, -119.39],
    [52.84, -118.42],
    [52.37, -118.1],
    [51.72, -116.94],
    [51.31, -116.26],
    [50.85, -115.65],
    [50.55, -115.1],
    [49.6, -114.7]
  )
};
var BRITISH_COLUMBIA = {
  id: "british-columbia",
  label: "British Columbia",
  names: {
    lakes: ["Nicola Lake", "Bowron Lake", "Cariboo Lake", "Garibaldi Lake", "Azure Lake", "Kinaskan Lake"],
    communities: ["Ashcroft", "Cache Creek", "Burns Lake", "Vanderhoof", "Barriere", "Logan Lake", "Chetwynd"],
    highways: ["Hwy 24", "Hwy 6", "Hwy 33", "Hwy 27", "Hwy 31"]
  },
  anchors: [...BASES2, ...TOWNS2],
  highwayRoutes: HIGHWAYS2,
  fireRadiusKm: 6,
  // outbreaks stay within a few minutes of the base you fly from
  geo: GEO2
};

// src/three/maps/british-columbia/terrain.ts
var BRITISH_COLUMBIA2 = {
  baseAmplitude: 22,
  // ~2.4× SK — valley-floor / lower-slope relief
  baseFrequency: 26e-4,
  // lower than SK → broader basins
  octaves: 6,
  // +1 octave of slope detail on the larger relief
  lacunarity: 2,
  gain: 0.5,
  warpStrength: 140,
  // long winding valleys/passes (not radial cones)
  warpFrequency: 45e-4,
  ridgeAmplitude: 26,
  // real ridge spurs/buttresses
  ridgeFrequency: 6e-3,
  // long ridgelines, not pebbly
  ridgeOctaves: 4,
  ridgeThreshold: 0.42,
  // ridges over more of the map (a range, not specks)
  lowlandFlatten: 0.3,
  // less than SK — keep valley floors as real dips, not muskeg flats
  lakeMaxHeight: 14,
  // valley lakes only
  lakeDensityScale: 0.45,
  // mountains hold fewer water bodies
  soften: 16,
  // hillslope creep (units): weathers the ridged noise into broad, rounded shoulders instead of spikes
  mountainAmplitude: 100,
  // ridged crests rarely hit 1, so amplitude > target summit; gives ~95–110u peaks
  mountainFrequency: 17e-4,
  // broad massifs (~600u spacing across the 1500u map)
  mountainOctaves: 5,
  mountainGain: 0.5,
  mountainExponent: 1.8,
  // sharpen the ridged value → broad high country with distinct summits
  treeline: 700,
  // trees stop; above is bare scree
  snowline: 960,
  // snow caps the upper ~third of a full peak
  bandBlend: 90,
  // soft natural transition (not a hard ring)
  colorScree: 9078658,
  // pale weathered granite/scree (lighter than SK rock)
  colorSnow: 15922683
  // bright snow, a hair blue-cool
};

// src/three/maps/british-columbia/index.ts
var card2 = {
  id: "british-columbia",
  name: "British Columbia",
  tagline: "Free roam",
  blurb: "The whole province, with downtown Vancouver at real size, ten minutes across. Take radio jobs, string stunts through the canyons, and spend the pay on your helicopter.",
  available: true,
  accent: "#4f86a8",
  glyph: "\u{1F3D4}\uFE0F",
  imageUrl: "images/maps/BritishColumbia.webp",
  stats: { area: "944,735 km\xB2", lakes: "20,000+ lakes" }
};
var britishColumbia = {
  id: "british-columbia",
  country: "canada",
  card: card2,
  region: BRITISH_COLUMBIA,
  terrain: BRITISH_COLUMBIA2
};

// src/three/maps/alberta/region.ts
var ALBERTA = {
  id: "alberta",
  label: "Alberta",
  names: {
    lakes: [
      "Lesser Slave Lake",
      "Lake Athabasca",
      "Cold Lake",
      "Lac La Biche",
      "Calling Lake",
      "Utikuma Lake",
      "Wabasca Lake",
      "Peerless Lake",
      "Winefred Lake",
      "Christina Lake",
      "Touchwood Lake",
      "Gull Lake",
      "Sturgeon Lake",
      "Pigeon Lake"
    ],
    communities: [
      "Fort McMurray",
      "Slave Lake",
      "High Level",
      "Grande Prairie",
      "Peace River",
      "Fox Creek",
      "Whitecourt",
      "Hinton",
      "Edson",
      "Lac La Biche",
      "Athabasca",
      "Fort Chipewyan",
      "High Prairie",
      "Manning",
      "Valleyview",
      "Swan Hills",
      "Wabasca",
      "Conklin",
      "Rainbow Lake",
      "Zama City",
      "Red Earth Creek",
      "Cold Lake",
      "Fort Vermilion",
      "Janvier"
    ],
    highways: ["Hwy 63", "Hwy 88", "Hwy 35", "Hwy 43", "Hwy 40", "Hwy 881", "Hwy 686", "Hwy 2", "Hwy 58", "Hwy 813"]
  }
};

// src/three/maps/alberta/index.ts
var card3 = {
  id: "alberta",
  name: "Alberta",
  tagline: "Boreal & foothills",
  blurb: "Alberta\u2019s northern boreal and foothills: Fort McMurray, Slave Lake, the Peace country. Big seasons, fast crown runs through black spruce.",
  available: false,
  accent: "#c2702f",
  glyph: "\u{1F3D5}\uFE0F",
  imageUrl: "images/maps/Alberta.webp",
  stats: { area: "661,848 km\xB2", lakes: "600+ lakes" }
};
var alberta = {
  id: "alberta",
  country: "canada",
  card: card3,
  region: ALBERTA
};

// src/three/maps/ontario/region.ts
var ONTARIO = {
  id: "ontario",
  label: "Ontario",
  names: {
    lakes: [
      "Lake Nipigon",
      "Lake of the Woods",
      "Lac Seul",
      "Rainy Lake",
      "Wabigoon Lake",
      "Eagle Lake",
      "Lake Abitibi",
      "Lake Temagami",
      "Lake Nipissing",
      "Lake St. Joseph",
      "Trout Lake",
      "Lake Superior",
      "Lake Timiskaming",
      "Wabakimi Lake"
    ],
    communities: [
      "Thunder Bay",
      "Kenora",
      "Dryden",
      "Sioux Lookout",
      "Red Lake",
      "Atikokan",
      "Marathon",
      "Wawa",
      "Hearst",
      "Kapuskasing",
      "Cochrane",
      "Timmins",
      "Chapleau",
      "Nipigon",
      "Geraldton",
      "Ear Falls",
      "Nakina",
      "Fort Frances",
      "Ignace",
      "Manitouwadge",
      "Longlac",
      "Moosonee",
      "Terrace Bay",
      "Greenstone"
    ],
    highways: ["Hwy 11", "Hwy 17", "Hwy 71", "Hwy 72", "Hwy 105", "Hwy 599", "Hwy 101", "Hwy 144", "Hwy 129", "Hwy 61"]
  }
};

// src/three/maps/ontario/index.ts
var card4 = {
  id: "ontario",
  name: "Ontario",
  tagline: "Shield & boreal",
  blurb: "Northern Ontario\u2019s Canadian Shield: endless boreal forest and big cold lakes from Thunder Bay to the James Bay lowlands.",
  available: false,
  accent: "#2f8f7a",
  glyph: "\u{1F6F6}",
  imageUrl: "images/maps/Ontario.webp",
  stats: { area: "1,076,395 km\xB2", lakes: "250,000+ lakes" }
};
var ontario = {
  id: "ontario",
  country: "canada",
  card: card4,
  region: ONTARIO
};

// src/three/maps/registry.ts
var MAPS = [saskatchewan, britishColumbia, alberta, ontario];
var BY_ID = new Map(MAPS.map((m2) => [m2.id, m2]));
var DEFAULT_REGION_ID = "saskatchewan";
var fallback = () => BY_ID.get(DEFAULT_REGION_ID);
function getMap(id) {
  if (id === "vancouver") id = "british-columbia";
  return (id ? BY_ID.get(id) : void 0) ?? fallback();
}
function getRegion(id) {
  return getMap(id).region;
}
function getTerrainProfile(id) {
  return getMap(id).terrain ?? fallback().terrain;
}
function regionIds() {
  return [...BY_ID.keys()];
}

// scripts/nodeMaps.ts
var unpack = (file) => {
  const path = file && fileURLToPath(new URL(`../public/${file}`, import.meta.url));
  if (!path || !existsSync(path)) return null;
  const raw = gunzipSync(readFileSync(path));
  return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength);
};
for (const id of regionIds()) {
  const geo = getRegion(id).geo;
  const ground = unpack(geo?.raster);
  if (!ground) continue;
  const raster = new GroundRaster(ground);
  const [streets, buildings] = [unpack(geo?.city?.ground), unpack(geo?.city?.buildings)];
  if (streets) raster.attach(new GroundRaster(streets));
  if (buildings) registerCity(id, new CityData(buildings));
  registerRaster(id, raster);
}

// src/three/world/roadCurves.ts
var BEND = 0.06;
var REACH = 46;
var TURN = 0.09;
function roundCorners(pts, fixed) {
  if (pts.length < 3) return pts.slice();
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b2, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const [ux, uz, vx, vz] = [b2.x - a.x, b2.z - a.z, c.x - b2.x, c.z - b2.z];
    const [u, v] = [Math.hypot(ux, uz), Math.hypot(vx, vz)];
    const turn = Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz));
    if (turn < BEND || u < 1 || v < 1 || fixed(b2)) {
      out.push(b2);
      continue;
    }
    const cut = Math.min(REACH, u * 0.48, v * 0.48);
    const [p, q] = [{ x: b2.x - ux / u * cut, z: b2.z - uz / u * cut }, { x: b2.x + vx / v * cut, z: b2.z + vz / v * cut }];
    const n = Math.max(2, Math.ceil(turn / TURN));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const [f, g, h] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
      out.push({ x: p.x * f + b2.x * g + q.x * h, z: p.z * f + b2.z * g + q.z * h });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// src/three/world/noise.ts
var F2 = 0.5 * (Math.sqrt(3) - 1);
var G2 = (3 - Math.sqrt(3)) / 6;
var GRAD = [
  [1, 1],
  [-1, 1],
  [1, -1],
  [-1, -1],
  [1, 0],
  [-1, 0],
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [0, 1],
  [0, -1]
];
var Noise2D = class {
  constructor(seed) {
    this.perm = new Uint8Array(512);
    this.permMod12 = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;
    let s = seed >>> 0;
    const rnd = () => {
      s = s + 1831565813 | 0;
      let t = Math.imul(s ^ s >>> 15, 1 | s);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
    for (let i = 255; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      const tmp = p[i];
      p[i] = p[j];
      p[j] = tmp;
    }
    for (let i = 0; i < 512; i++) {
      this.perm[i] = p[i & 255];
      this.permMod12[i] = this.perm[i] % 12;
    }
  }
  /** 2D simplex noise in roughly [-1, 1]. */
  simplex(xin, yin) {
    const perm = this.perm;
    const permMod12 = this.permMod12;
    const s = (xin + yin) * F2;
    const i = Math.floor(xin + s);
    const j = Math.floor(yin + s);
    const t = (i + j) * G2;
    const x0 = xin - (i - t);
    const y0 = yin - (j - t);
    let i1;
    let j1;
    if (x0 > y0) {
      i1 = 1;
      j1 = 0;
    } else {
      i1 = 0;
      j1 = 1;
    }
    const x1 = x0 - i1 + G2;
    const y1 = y0 - j1 + G2;
    const x2 = x0 - 1 + 2 * G2;
    const y2 = y0 - 1 + 2 * G2;
    const ii = i & 255;
    const jj = j & 255;
    const gi0 = permMod12[ii + perm[jj]];
    const gi1 = permMod12[ii + i1 + perm[jj + j1]];
    const gi2 = permMod12[ii + 1 + perm[jj + 1]];
    let n0 = 0;
    let t0 = 0.5 - x0 * x0 - y0 * y0;
    if (t0 > 0) {
      t0 *= t0;
      n0 = t0 * t0 * (GRAD[gi0][0] * x0 + GRAD[gi0][1] * y0);
    }
    let n1 = 0;
    let t1 = 0.5 - x1 * x1 - y1 * y1;
    if (t1 > 0) {
      t1 *= t1;
      n1 = t1 * t1 * (GRAD[gi1][0] * x1 + GRAD[gi1][1] * y1);
    }
    let n2 = 0;
    let t2 = 0.5 - x2 * x2 - y2 * y2;
    if (t2 > 0) {
      t2 *= t2;
      n2 = t2 * t2 * (GRAD[gi2][0] * x2 + GRAD[gi2][1] * y2);
    }
    return 70 * (n0 + n1 + n2);
  }
  /** Fractal Brownian motion: summed octaves, normalized to ~[-1, 1]. */
  fbm(x, y, p) {
    let amp = 1;
    let freq = p.frequency;
    let sum = 0;
    let norm = 0;
    for (let o = 0; o < p.octaves; o++) {
      sum += amp * this.simplex(x * freq, y * freq);
      norm += amp;
      amp *= p.gain;
      freq *= p.lacunarity;
    }
    return norm > 0 ? sum / norm : 0;
  }
  /** Ridged multifractal: (1−|n|)² per octave → sharp crests. Normalized ~[0, 1]. */
  ridged(x, y, p) {
    let amp = 1;
    let freq = p.frequency;
    let sum = 0;
    let norm = 0;
    for (let o = 0; o < p.octaves; o++) {
      const n = 1 - Math.abs(this.simplex(x * freq, y * freq));
      sum += amp * n * n;
      norm += amp;
      amp *= p.gain;
      freq *= p.lacunarity;
    }
    return norm > 0 ? sum / norm : 0;
  }
  /**
   * Domain warp: displace (x, y) by two independent low-octave FBM channels before
   * the caller samples its real height there. This is what bends ridges/valleys into
   * winding, glacial shapes instead of straight noise contours.
   */
  warp(x, y, strength, frequency) {
    const p = { octaves: 3, frequency, lacunarity: 2, gain: 0.5 };
    const wx = this.fbm(x + 11.3, y + 17.7, p);
    const wy = this.fbm(x - 23.1, y + 5.2, p);
    return [x + wx * strength, y + wy * strength];
  }
};

// src/three/world/biomes.ts
var Biomes = class {
  constructor(seed, heightAt, slopeAt, distanceToWater, alpine, survey) {
    this.heightAt = heightAt;
    this.slopeAt = slopeAt;
    this.distanceToWater = distanceToWater;
    this.survey = survey;
    this.moisture = new Noise2D(seed);
    if (alpine) {
      this.alpine = alpine;
      this.screeRgb = hexToRgb(alpine.scree);
      this.snowRgb = hexToRgb(alpine.snow);
    }
  }
  /** Moisture in 0..1: low-frequency noise, wetter in lowlands, drier on heights. */
  moistureAt(x, z, elevation) {
    const n = this.moisture.fbm(x, z, {
      octaves: BIOMES.moistureOctaves,
      frequency: BIOMES.moistureFrequency,
      lacunarity: 2,
      gain: 0.5
    });
    let m2 = n * 0.5 + 0.5;
    m2 += elevation < 0 ? 0.18 : 0;
    m2 -= elevation > BIOMES.rockHeight ? 0.2 : 0;
    return clamp01(m2);
  }
  /** Classify (x, z) into blended biome color + tree density/tint. */
  sample(x, z) {
    return this.classify(x, z, this.heightAt(x, z), this.slopeAt(x, z));
  }
  /** `sample` for callers that already know the ground height and slope here (a terrain grid does). */
  classify(x, z, e, s) {
    if (this.survey) return this.surveyed(this.survey, x, z, e, s);
    const m2 = this.moistureAt(x, z, e);
    const dw = this.distanceToWater(x, z);
    const forestW = smoothstep(BIOMES.forestMoistLow, BIOMES.forestMoistHigh, m2);
    let color = mix(COL.meadow, COL.forest, forestW);
    let density = lerp(BIOMES.densMeadow, BIOMES.densForest, forestW);
    let tint = mix(TINT.meadow, TINT.forest, forestW);
    const swampW = smoothstep(BIOMES.swampMoist - 0.06, BIOMES.swampMoist + 0.06, m2) * (1 - smoothstep(BIOMES.swampMaxHeight, BIOMES.swampMaxHeight + 2, e)) * (1 - smoothstep(BIOMES.swampMaxSlope, BIOMES.swampMaxSlope + 0.1, s));
    color = mix(color, COL.swamp, swampW);
    density = lerp(density, BIOMES.densSwamp, swampW);
    tint = mix(tint, TINT.swamp, swampW);
    const rockW = Math.max(
      smoothstep(BIOMES.rockSlope - 0.12, BIOMES.rockSlope + 0.12, s),
      smoothstep(BIOMES.rockHeight - 2, BIOMES.rockHeight + 2, e)
    );
    color = mix(color, COL.rock, rockW);
    density = lerp(density, BIOMES.densRock, rockW);
    const shoreW = dw <= 0 ? 1 : 1 - smoothstep(0, BIOMES.shoreWidth, dw);
    color = mix(color, COL.shore, shoreW);
    density = lerp(density, BIOMES.densShore, shoreW);
    if (dw <= 0) density = 0;
    let bare = rockW * (1 - shoreW);
    if (this.alpine) {
      const a = this.alpine;
      const screeW = smoothstep(a.treeline - a.blend, a.treeline + a.blend, e);
      color = mix(color, this.screeRgb, screeW);
      const snowW = smoothstep(a.snowline - a.blend, a.snowline + a.blend, e);
      color = mix(color, this.snowRgb, snowW);
      density *= 1 - screeW;
      const steep = smoothstep(BIOMES.rockSlope - 0.05, BIOMES.rockSlope + 0.35, s);
      bare = Math.max(steep * (1 - shoreW), screeW);
    }
    return { color, treeDensity: clamp01(density), treeTint: tint, cover: [bare, shoreW, forestW * (1 - swampW)] };
  }
  /** Same outputs from real cover. The noise only decides what a satellite can't: tint drift and bare rock. */
  surveyed(c, x, z, e, s) {
    const dw = this.distanceToWater(x, z);
    const built = c.built(x, z);
    const trees = c.trees(x, z) * (1 - built);
    const wet = c.wetland(x, z) * (1 - trees);
    const n = this.moisture.fbm(x, z, { octaves: 3, frequency: 6e-3, lacunarity: 2.2, gain: 0.5 });
    const forestW = smoothstep(0.15, 0.7, trees);
    const swampW = smoothstep(0.25, 0.7, wet);
    const [bareFrom, bareTo] = this.alpine ? MOUNTAIN.cliff : [BIOMES.rockSlope - 0.12, BIOMES.rockSlope + 0.12];
    const rockW = this.alpine ? clamp01(0.8 * smoothstep(MOUNTAIN.face[0], MOUNTAIN.face[1], c.steep(x, z)) + 0.58 * smoothstep(bareFrom, bareTo, s) - 0.05) * (1 - built) : Math.max(smoothstep(bareFrom, bareTo, s), smoothstep(0.34, 0.5, n) * 0.8 * (1 - swampW) * (1 - built) * (1 - c.open(x, z)));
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
      const a = this.alpine;
      const lift = e + 150 * n - 90 * smoothstep(0.7, 1.4, s);
      const above = smoothstep(a.treeline - a.blend, a.treeline + a.blend, lift);
      const thin = smoothstep(a.treeline - 4 * a.blend, a.treeline + 0.5 * a.blend, lift);
      if (s > 0.35 && s < bareTo && shoreW < 1) talus = smoothstep(MOUNTAIN.talus[0], MOUNTAIN.talus[1], c.talus(x, z)) * smoothstep(0.35, 0.6, s) * (1 - smoothstep(bareFrom, bareTo, s)) * (1 - shoreW) * (1 - built);
      color = mix(color, mix(COL.meadow, this.screeRgb, smoothstep(0.3, 1, above)), above);
      const snow = smoothstep(a.snowline - a.blend, a.snowline + a.blend, e + 190 * n) * (1 - 0.85 * smoothstep(1.05, 1.6, s));
      color = mix(color, this.snowRgb, snow);
      density *= (1 - thin) * (1 - smoothstep(0.3, 0.75, rockW)) * (1 - 0.9 * talus);
      bare = Math.max(bare, smoothstep(0.55, 1, above));
    }
    return { color, treeDensity: clamp01(density), treeTint: tint, cover: [Math.max(bare, dw > -3 ? shoreW * 0.75 : 0), shoreW * 0.6, forestW * (1 - swampW)], talus };
  }
};
var COL = {
  shore: hexToRgb(BIOMES.colorShore),
  meadow: hexToRgb(BIOMES.colorMeadow),
  forest: hexToRgb(BIOMES.colorForest),
  rock: hexToRgb(BIOMES.colorRock),
  swamp: hexToRgb(BIOMES.colorSwamp)
};
var TINT = {
  meadow: hexToRgb(BIOMES.tintMeadow),
  forest: hexToRgb(BIOMES.tintForest),
  swamp: hexToRgb(BIOMES.tintSwamp)
};
function hexToRgb(hex) {
  return [(hex >> 16 & 255) / 255, (hex >> 8 & 255) / 255, (hex & 255) / 255];
}
function mix(a, b2, t) {
  return [lerp(a[0], b2[0], t), lerp(a[1], b2[1], t), lerp(a[2], b2[2], t)];
}
function lerp(a, b2, t) {
  return a + (b2 - a) * t;
}
function smoothstep(lo, hi, x) {
  const t = clamp01((x - lo) / (hi - lo || 1e-6));
  return t * t * (3 - 2 * t);
}
function clamp01(v) {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

// src/three/world/placement.ts
var Placement = class {
  constructor(world) {
    this.world = world;
  }
  /**
   * Flammable "fuel" at (x, z) in 0..1 — high in dense forest, low in open meadow,
   * ~0 on bare rock and water. Reuses the biome tree density (forest is fueled by its
   * trees), so fire naturally follows the forest the player can see.
   *
   * Off-province land (bounds-fit maps) is the lowered, fogged void past the real border:
   * unburnable, so no fire can establish, spread, or drift its centroid out there. The outline
   * mask already drops the GROUND there; this completes the intent for FUEL, matching the
   * `isInProvince` guards `fireSite`/`fuelPointNear` already use — so a fire disc whose rim spills
   * past the border can't catch the void. No-op on square maps (`isInProvince` → true).
   */
  fuelAt(x, z) {
    if (this.world.isOverWater(x, z)) return 0;
    if (!this.world.isInProvince(x, z)) return 0;
    return Math.max(this.world.biomes.sample(x, z).treeDensity, this.world.builtAt(x, z) * FIRE3D.townFuel);
  }
  /**
   * Pick a fire start position biased toward dry forest: rejection-sample candidates
   * and accept one with probability equal to its fuel. `rng` keeps it deterministic;
   * `minFromOrigin` keeps the first fires off the player's spawn. Returns null if no
   * fueled spot is found in the attempt budget (caller can retry or skip).
   *
   * `bound` is the X half-extent; `boundZ` (default = bound) the Z half-extent — so a true-shape
   * rectangular world keeps random fires inside the actual playfield, not in the void off its narrow
   * axis. Square maps pass one value → boundZ === bound → the rng stream + sites are byte-identical.
   */
  fireSite(rng, bound, minFromOrigin = 0, boundZ = bound, provinceMargin = 0) {
    const zone = this.world.fireZone();
    const cx = zone?.x ?? 0;
    const cz = zone?.z ?? 0;
    for (let i = 0; i < 80; i++) {
      const x = cx + (rng() * 2 - 1) * (zone?.r ?? bound);
      const z = cz + (rng() * 2 - 1) * (zone?.r ?? boundZ);
      if (minFromOrigin > 0 && Math.hypot(x - cx, z - cz) < minFromOrigin) continue;
      if (!this.world.isInProvince(x, z, provinceMargin)) continue;
      if (this.world.builtAt(x, z) > 0.3) continue;
      const fuel = this.fuelAt(x, z);
      if (fuel <= 0) continue;
      if (rng() < fuel) return { x, z };
    }
    return null;
  }
};

// src/three/world/names.ts
var NameDrawer = class {
  constructor(pool, rng, fallback2) {
    this.fallback = fallback2;
    this.i = 0;
    this.order = shuffle(pool.slice(), rng);
  }
  next() {
    if (this.i < this.order.length) return this.order[this.i++];
    return `${this.fallback} ${++this.i - this.order.length}`;
  }
};
function createNameSource(seed, names) {
  const lakes = new NameDrawer(names.lakes, mulberry32(seed ^ 439041101), "Lake");
  const towns = new NameDrawer(names.communities, mulberry32(seed ^ 1584364171), "Settlement");
  const hwys = new NameDrawer(names.highways, mulberry32(seed ^ 2618105391), "Route");
  return {
    lake: () => lakes.next(),
    community: () => towns.next(),
    highway: () => hwys.next()
  };
}
function shuffle(arr, rng) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    const t = arr[i];
    arr[i] = arr[j];
    arr[j] = t;
  }
  return arr;
}
function mulberry32(seed) {
  let s = seed >>> 0;
  return function() {
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// src/three/world/authored.ts
var AUTHORED_GRID = 256;
var AuthoredField = class {
  constructor(sizeX, sizeZ, dabs, resolution = AUTHORED_GRID) {
    const N = Math.max(2, Math.round(resolution));
    this.N = N;
    this.sizeX = sizeX;
    this.sizeZ = sizeZ;
    this.minX = -sizeX / 2;
    this.minZ = -sizeZ / 2;
    const grid = new Float32Array(N * N);
    const cellX = sizeX / (N - 1);
    const cellZ = sizeZ / (N - 1);
    const idxX = (v) => (v - this.minX) / cellX;
    const idxZ = (v) => (v - this.minZ) / cellZ;
    for (const d of dabs) {
      if (d.r <= 0 || d.amp === 0) continue;
      const cx0 = Math.max(0, Math.floor(idxX(d.x - d.r)));
      const cx1 = Math.min(N - 1, Math.ceil(idxX(d.x + d.r)));
      const cz0 = Math.max(0, Math.floor(idxZ(d.z - d.r)));
      const cz1 = Math.min(N - 1, Math.ceil(idxZ(d.z + d.r)));
      for (let iz = cz0; iz <= cz1; iz++) {
        const wz = this.minZ + iz * cellZ;
        for (let ix = cx0; ix <= cx1; ix++) {
          const wx = this.minX + ix * cellX;
          const dist = Math.hypot(wx - d.x, wz - d.z);
          if (dist >= d.r) continue;
          const t = 1 - dist / d.r;
          grid[iz * N + ix] += d.amp * t * t * (3 - 2 * t);
        }
      }
    }
    this.grid = grid;
  }
  /** Bilinear sample at world (x, z); clamps to the field edge (0 outside any dab's reach). */
  sample(x, z) {
    const N = this.N;
    const cellX = this.sizeX / (N - 1);
    const cellZ = this.sizeZ / (N - 1);
    const fx = (x - this.minX) / cellX;
    const fz = (z - this.minZ) / cellZ;
    const ix = Math.max(0, Math.min(N - 2, Math.floor(fx)));
    const iz = Math.max(0, Math.min(N - 2, Math.floor(fz)));
    const tx = Math.max(0, Math.min(1, fx - ix));
    const tz = Math.max(0, Math.min(1, fz - iz));
    const g = this.grid;
    const a = g[iz * N + ix];
    const b2 = g[iz * N + ix + 1];
    const c = g[(iz + 1) * N + ix];
    const d = g[(iz + 1) * N + ix + 1];
    return (a * (1 - tx) + b2 * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }
};

// src/three/world/heightPatch.ts
function decodeHeightmap(hm) {
  const bin = atob(hm.data);
  const n = hm.n;
  const grid = new Float32Array(n * n);
  for (let i = 0; i < grid.length && i < bin.length; i++) grid[i] = bin.charCodeAt(i) / 255;
  return grid;
}
var HeightPatch = class {
  constructor(o) {
    this.cx = o.centerX;
    this.cz = o.centerZ;
    this.halfW = Math.max(1e-3, o.halfWidth);
    this.halfL = Math.max(1e-3, o.halfLength);
    this.cos = Math.cos(o.rotation);
    this.sin = Math.sin(o.rotation);
    this.base = o.baseHeight;
    this.span = o.peakHeight - o.baseHeight;
    this.grid = o.grid;
    this.n = Math.max(2, o.n);
    this.edge = Math.min(0.5, Math.max(0, o.edgeFalloff ?? 0.12));
  }
  /** Height contribution (world units) at world (x, z); 0 outside the footprint. */
  sample(x, z) {
    const dx = x - this.cx;
    const dz = z - this.cz;
    const lx = dx * this.cos + dz * this.sin;
    const lz = -dx * this.sin + dz * this.cos;
    const u = lx / this.halfW;
    const v = lz / this.halfL;
    const au = Math.abs(u);
    const av = Math.abs(v);
    if (au >= 1 || av >= 1) return 0;
    const n = this.n;
    const fx = (u * 0.5 + 0.5) * (n - 1);
    const fz = (v * 0.5 + 0.5) * (n - 1);
    const ix = Math.min(n - 2, Math.max(0, Math.floor(fx)));
    const iz = Math.min(n - 2, Math.max(0, Math.floor(fz)));
    const tx = Math.min(1, Math.max(0, fx - ix));
    const tz = Math.min(1, Math.max(0, fz - iz));
    const g = this.grid;
    const a = g[iz * n + ix];
    const b2 = g[iz * n + ix + 1];
    const c = g[(iz + 1) * n + ix];
    const d = g[(iz + 1) * n + ix + 1];
    const hNorm = (a * (1 - tx) + b2 * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
    const fade = edgeFade(au, this.edge) * edgeFade(av, this.edge);
    return (this.base + hNorm * this.span) * fade;
  }
};
function edgeFade(a, m2) {
  if (m2 <= 0) return 1;
  const t = (1 - a) / m2;
  if (t >= 1) return 1;
  if (t <= 0) return 0;
  return t * t * (3 - 2 * t);
}

// src/three/World.ts
var World = class {
  /**
   * @param seed world seed — threads through noise/hydrology/placement/fire RNG so the same
   * seed grows the same map (the determinism invariant). Defaults to `WORLD3D.seed` (the
   * sandbox map); the mission campaign passes a per-mission seed (the "future maps" seam).
   * @param opts which MAP/region to grow (drives the place-name pools) + any authored name pins.
   */
  constructor(seed = WORLD3D.seed, opts = {}) {
    this.rasterLakes = [];
    // index-parallel with raster.lakes
    this.rasterClear = null;
    /** Placed authored anchors (bases + towns) for anchored maps; empty on procedural maps. */
    this.resolvedAnchors = [];
    /** River valleys shaped under the bridges (set after construction via setBridgeValleys); empty = no shaping. */
    this.bridgeValleys = [];
    /** Resolved scenic bridge sites (spans where a road crosses a river) — built in the ctor AFTER the
     *  rivers so makeRoads can route a crossing onto each. Empty off-SK / when BRIDGE.enabled is false. */
    this.bridgeSiteList = [];
    /** The province outline projected to world XZ, cached once (the projection frame is fixed at construction).
     *  `groundHeightAt` (per terrain vertex) + placement guards point-in-polygon against this, so it must NOT
     *  re-project the lat/lon ring every call. Null = not yet built or no geo. */
    this.cachedOutline = null;
    /** Precomputed SMOOTH base-terrain grid (the warp+FBM+ridged+uplands noise stack, NO carves) baked once in
     *  the ctor. `baseHeight` bilinear-samples it instead of re-running the noise per query, collapsing the
     *  terrain-mesh / fire-grid / forest-scatter sweeps from N noise evals to N cheap samples. The sharp carves
     *  (lakes/rivers/bridges/pads/province) stay exact in `groundHeightAt`. Frame mirrors AuthoredField:
     *  minX/minZ = -size/2, per-axis cell so a 'bounds'-fit rectangle covers without skew. Null until built. */
    this.baseGrid = null;
    this.bgNx = 0;
    this.bgNz = 0;
    this.bgMinX = 0;
    this.bgMinZ = 0;
    this.bgCellX = 0;
    this.bgCellZ = 0;
    /** Graded flat helipad sites (set by Game from the resolved base pads BEFORE the terrain mesh builds). */
    this.padLevels = [];
    this.clearingCenters = null;
    this.rng = mulberry322(seed);
    this.region = opts.region ?? getRegion(opts.regionId);
    this.homeBaseId = opts.homeBase;
    this.geo = resolveGeo(this.region);
    this.raster = this.geo?.raster ? getRaster(this.region.id) : null;
    const frame = computeWorldFrame(this.geo);
    this.place = placer(this.geo, frame);
    this.uPerKm = frame.uPerKm;
    this.city = this.geo?.city && frame.city ? { ...frame.city, half: this.geo.city.half } : null;
    this.sizeX = frame.sizeX;
    this.sizeZ = frame.sizeZ;
    this.size = Math.max(frame.sizeX, frame.sizeZ);
    this.nameSource = createNameSource(seed ^ 668265263, this.region.names);
    this.noise = new Noise2D(seed ^ 2654435769);
    this.profile = getTerrainProfile(opts.regionId);
    this.baseFbm = {
      octaves: this.profile.octaves,
      frequency: this.profile.baseFrequency,
      lacunarity: this.profile.lacunarity,
      gain: this.profile.gain
    };
    this.ridgeFbm = {
      octaves: this.profile.ridgeOctaves,
      frequency: this.profile.ridgeFrequency,
      lacunarity: this.profile.lacunarity,
      gain: this.profile.gain
    };
    this.mountainFbm = this.profile.mountainAmplitude ? {
      octaves: this.profile.mountainOctaves ?? 5,
      frequency: this.profile.mountainFrequency ?? 17e-4,
      lacunarity: this.profile.lacunarity,
      gain: this.profile.mountainGain ?? 0.5
    } : null;
    this.uplands = (this.region.uplands ?? []).map((u) => {
      const p = this.project(u.lat, u.lon);
      return { x: p.x, z: p.z, r: u.radiusKm * this.uPerKm, height: u.prominenceM / MAPGEO.metresPerUnit };
    });
    this.heightPatches = (this.region.heightPatches ?? []).map((hp) => {
      const p = this.project(hp.lat, hp.lon);
      return new HeightPatch({
        centerX: p.x,
        centerZ: p.z,
        halfWidth: hp.widthKm * this.uPerKm / 2,
        halfLength: hp.lengthKm * this.uPerKm / 2,
        rotation: (hp.rotationDeg ?? 0) * Math.PI / 180,
        baseHeight: (hp.baseM ?? 0) / MAPGEO.metresPerUnit,
        peakHeight: hp.prominenceM / MAPGEO.metresPerUnit,
        grid: decodeHeightmap(hp.heightmap),
        n: hp.heightmap.n
      });
    });
    this.authoredTerrain = this.buildAuthoredField(
      this.region.terrain,
      (d) => d.deltaM / MAPGEO.metresPerUnit
      // real metres → world units (matches the upland vertical scale)
    );
    this.authoredFoliage = this.buildAuthoredField(this.region.foliage, (d) => d.density);
    this.authoredBuildings = (this.region.buildings ?? []).map((b2) => {
      const p = this.project(b2.lat, b2.lon);
      return { x: p.x, z: p.z, kind: b2.kind, rotationDeg: b2.rotationDeg ?? 0 };
    });
    if (!this.raster) this.buildBaseGrid();
    this.lakes = this.raster ? this.surveyedLakes(this.raster) : this.scatterLakes();
    this.rivers = this.raster ? [] : this.makeRivers();
    this.bridgeSiteList = this.resolveBridgeSites();
    this.setBridgeValleys(this.bridgeSiteList);
    this.communities = this.makeCommunities();
    if (opts.pins) this.applyPins(opts.pins);
    this.roads = this.makeRoads();
    this.biomes = new Biomes(
      seed ^ 2246822507,
      (x, z) => this.shapedHeight(x, z, false),
      (x, z) => this.slopeAt(x, z),
      (x, z) => this.distanceToWater(x, z),
      // Alpine banding (treeline → scree → snow) only on maps that declare a treeline (BC). undefined
      // on SK, so biome samples stay byte-identical there.
      this.profile.treeline !== void 0 ? {
        treeline: this.profile.treeline,
        snowline: this.profile.snowline ?? this.profile.treeline + 28,
        blend: this.profile.bandBlend ?? 6,
        scree: this.profile.colorScree ?? 9078658,
        snow: this.profile.colorSnow ?? 15922683
      } : void 0,
      !this.raster ? void 0 : {
        trees: (x, z) => this.raster.trees(x, z),
        wetland: (x, z) => this.raster.wetland(x, z),
        built: (x, z) => this.raster.built(x, z),
        steep: (x, z) => this.raster.steepness(x, z),
        talus: (x, z) => this.slopeAbove(x, z),
        open: (x, z) => this.prairieAt(x, z)
      }
    );
    this.placement = new Placement(this);
  }
  /**
   * Lay mission-authored names over the seeded ones (A5): rename the home base and/or the towns the
   * mission references, so a briefing that says "hold the line at La Ronge" labels that very town
   * "La Ronge" on the radar. Pins index the TOWNS in `getCommunity()` order; anything left unpinned
   * keeps its seeded region name. Display-only — names never feed generation, so this is pure mutation.
   */
  applyPins(pins) {
    if (pins.base) {
      const home = this.communities.find((c) => c.kind === "base");
      if (home) home.name = pins.base;
    }
    if (pins.communities) {
      const towns = this.communities.filter((c) => c.kind === "town");
      pins.communities.forEach((name, i) => {
        if (name && towns[i]) towns[i].name = name;
      });
    }
  }
  /**
   * Resolve a mission placement reference to a community site. `'base'` → the lakeside base;
   * a number → that town (0-based among the forest hamlets), falling back to any community at
   * that index. Returns null if the seeded map didn't grow a matching site. Used by `Game` to
   * resolve `nearCommunity` fire/structure/zone specs against the generated world.
   */
  getCommunity(which) {
    if (which === "base") return this.communities.find((c) => c.kind === "base") ?? null;
    if (typeof which === "string") return this.communities.find((c) => c.anchorId === which) ?? null;
    const towns = this.communities.filter((c) => c.kind === "town");
    return towns[which] ?? null;
  }
  /**
   * Every lakeside BASE (refuel/repair pad). The FIRST is "home" — the largest lake's shore, where
   * the player cold-starts — and `getCommunity('base')` resolves to it; the rest are forward bases.
   */
  bases() {
    return this.communities.filter((c) => c.kind === "base");
  }
  /**
   * Project a real (lat, lon) onto world XZ with a cosine ("sinusoidal") projection about the geo box
   * centre: north → −Z (the radar's up), east (less-negative lon) → +X, and east–west scaled by the
   * point's own latitude cosine so meridians converge toward the pole — the province renders as its
   * real trapezoid (wider south, narrower north) rather than a stretched rectangle. uPerKm sizes the
   * whole thing so the N–S extent fills MAPGEO.fill of the world. No-op origin on a map without geo.
   */
  project(lat, lon) {
    return this.place.toWorld(lat, lon);
  }
  /** Does this map carry a real-world projection frame? False on procedural maps (the editor's lat/lon
   *  authoring needs a geo frame; without one project() is a degenerate identity at the origin). */
  get hasGeo() {
    return !!this.geo;
  }
  /** World units per real kilometre (the projection scale) — the map editor converts brush km ↔ units. */
  get unitsPerKm() {
    return this.uPerKm;
  }
  /** Public projection (lat/lon → world XZ) for the map editor — wraps the private `project`. */
  toWorld(lat, lon) {
    return this.project(lat, lon);
  }
  get regionId() {
    return this.region.id;
  }
  /** 1 in the real city, falling to 0 at its edge; 0 on maps without one. */
  cityAt(x, z) {
    return this.raster?.city?.weight(x, z) ?? 0;
  }
  /** Does this map have mountains high enough to carry snow? */
  get hasSnow() {
    return this.profile.treeline !== void 0;
  }
  /** How high the mountains stand between here and the sun, as rise over run: the sun is hidden when it is lower. */
  ridgeToSun(x, z, y) {
    if (!this.raster || !this.hasSnow) return 0;
    const [ux, uz] = MOUNTAIN.sunBearing;
    const len = Math.hypot(ux, uz);
    let top = 0;
    for (const d of MOUNTAIN.shadeSteps) top = Math.max(top, (this.raster.rough(x + ux / len * d, z + uz / len * d) - y) / d);
    return top;
  }
  /** How steep the ground is a little way uphill of here (baked maps). */
  slopeAbove(x, z) {
    const r = this.raster;
    const gx = r.rough(x + 16, z) - r.rough(x - 16, z);
    const gz = r.rough(x, z + 16) - r.rough(x, z - 16);
    const len = Math.hypot(gx, gz);
    if (len < 1e-3) return 0;
    const [ux, uz] = [gx / len, gz / len];
    return (r.rough(x + ux * 105, z + uz * 105) - r.rough(x + ux * 40, z + uz * 40)) / 65;
  }
  /** 0 in the northern forest, 1 on the open southern prairie (0 everywhere on maps without one). */
  prairieAt(x, z) {
    const band = this.region.prairie;
    if (!band || !this.geo) return 0;
    const g = this.toLatLon(x, z);
    const lat = g.lat - band.lean * (g.lon - band.about) + 0.16 * Math.sin(x * 21e-4 + 0.6) + 0.07 * Math.sin(x * 64e-4 + z * 35e-4);
    const t = Math.min(1, Math.max(0, (band.north - lat) / (band.north - band.south)));
    if (t <= 0) return 0;
    const high = this.raster ? smoothstep2((this.raster.rough(x, z) - band.woods[0]) / (band.woods[1] - band.woods[0])) : 0;
    return t * t * (3 - 2 * t) * (1 - high);
  }
  /** 1 where a baked town stands (streets, yards, houses), fading to 0 at its edge; 0 on grown maps. */
  builtAt(x, z) {
    return this.raster ? this.raster.built(x, z) : 0;
  }
  /** Inverse projection (world XZ → real lat/lon) for the map editor: it paints in XZ and stores dabs as
   *  lat/lon. Exact inverse of `project` (latitude from z, then longitude using that latitude's cosine). */
  toLatLon(x, z) {
    return this.place.toLatLon(x, z);
  }
  /**
   * Lake radius (units) from a real surface area (km²), compressed onto the MAPGEO playable band so a
   * giant reads huge while a small lake stays scoopable (a true-scale lake would be an unscoopable dot
   * at province scale). √area ∝ linear size; clamp to [areaMin, areaMax] then lerp [minR, maxR].
   * Undefined area → MAPGEO.lakeAreaDefault (unpublished recreational/river-widening lakes).
   */
  lakeRadiusFromArea(areaKm2) {
    const a = Math.max(MAPGEO.lakeAreaMin, Math.min(MAPGEO.lakeAreaMax, areaKm2 ?? MAPGEO.lakeAreaDefault));
    const sMin = Math.sqrt(MAPGEO.lakeAreaMin);
    const t = (Math.sqrt(a) - sMin) / (Math.sqrt(MAPGEO.lakeAreaMax) - sMin);
    return MAPGEO.lakeMinR + t * (MAPGEO.lakeMaxR - MAPGEO.lakeMinR);
  }
  /** The active map's real boundary projected to world XZ — the province outline the radar draws and
   *  shades the exterior against. Null on procedural maps (no geo). */
  provinceOutline() {
    if (!this.geo) return null;
    if (!this.cachedOutline) this.cachedOutline = borderOf(this.geo, this.place, this.city);
    return this.cachedOutline;
  }
  /**
   * Signed distance (world units) from (x,z) to the province outline: NEGATIVE inside, POSITIVE outside,
   * 0 on procedural maps (no geo, so the mask is a no-op there). Ray-cast point-in-polygon for the sign +
   * min point-to-segment distance for the magnitude — O(outline edges), and SK is 4 convex corners, so this
   * is cheap even called per terrain vertex. Reads the CACHED projected ring (never re-projects).
   */
  insideProvince(x, z) {
    const ring2 = this.provinceOutline();
    if (!ring2 || ring2.length < 3) return 0;
    let inside = false;
    let minD2 = Infinity;
    for (let i = 0, j = ring2.length - 1; i < ring2.length; j = i++) {
      const a = ring2[i];
      const b2 = ring2[j];
      if (a.z > z !== b2.z > z && x < (b2.x - a.x) * (z - a.z) / (b2.z - a.z) + a.x) inside = !inside;
      const d2 = pointToSegDist2(x, z, a.x, a.z, b2.x, b2.z);
      if (d2 < minD2) minD2 = d2;
    }
    const d = Math.sqrt(minD2);
    return inside ? -d : d;
  }
  /** Public boolean: is (x,z) at least `margin` units INSIDE the province polygon? True on procedural/square
   *  maps with no mask (geo present but not bounds-fit) so callers don't special-case. Used by placement
   *  guards to keep lakes/fires/structures off the lowered off-province band on a true-shape map. A positive
   *  `margin` requires extra clearance so a fire DISC seeded here (whose rendered centroid can drift toward
   *  the rim) still sits fully on real land — pass ≈ the fire's radius. */
  isInProvince(x, z, margin = 0) {
    if (this.raster && this.geo?.fit !== "bounds") return Math.abs(x) < this.sizeX / 2 - margin && Math.abs(z) < this.sizeZ / 2 - margin;
    if (!this.geo || this.geo.fit !== "bounds") return true;
    return this.insideProvince(x, z) < -margin;
  }
  /** Past the border of a map whose land goes on (baked ground): how far, and the direction back in. Null inside. */
  pastBorder(x, z) {
    const by = this.insideProvince(x, z);
    if (!this.raster || by <= 0) return null;
    const e = 1;
    const gx = this.insideProvince(x + e, z) - by;
    const gz = this.insideProvince(x, z + e) - by;
    const len = Math.hypot(gx, gz) || 1;
    return { by, x: -gx / len, z: -gz / len };
  }
  /** Decorative place labels (far-north + southern reference points) projected to world XZ — pure radar labels,
   *  NOT gameplay anchors/structures, so the whole province reads as Saskatchewan. Empty if the map has none. */
  landmarks() {
    return (this.region.landmarks ?? []).map((pl) => {
      const w2 = this.project(pl.lat, pl.lon);
      return { name: pl.name, x: w2.x, z: w2.z, kind: pl.kind };
    });
  }
  /** The LakeRuntime whose centre is nearest (x,z), or null if the map has no lakes. */
  nearestLakeRuntime(x, z) {
    let best = null;
    let bestD = Infinity;
    for (const l of this.lakes) {
      const d = (l.x - x) * (l.x - x) + (l.z - z) * (l.z - z);
      if (d < bestD) {
        bestD = d;
        best = l;
      }
    }
    return best;
  }
  /** Resolve an authored anchor by id to its placed world site (anchored maps only), or null. */
  anchor(id) {
    return this.resolvedAnchors.find((a) => a.id === id) ?? null;
  }
  /**
   * Is there scoopable open water within `range` units of (x,z)? True if any lake's (nominal) shoreline is
   * within range — so a pilot can refill the bucket nearby. The factory uses this to flag a town as
   * DEFENSIBLE (a fire near it can actually be fought) before authoring a defend-the-town mission there.
   */
  isScoopWaterWithin(x, z, range) {
    if (this.raster) return this.raster.shore(x, z) <= range;
    for (const l of this.lakes) {
      if (Math.hypot(l.x - x, l.z - z) - l.r <= range) return true;
    }
    return false;
  }
  /** Project a real (lat, lon) to world XZ via the active map's geo projection (anchored maps); a
   *  no-op origin on procedural maps. Public read-only wrapper for features pinned at real coords
   *  (e.g. the bridges) that need to resolve a lat/lon against the same projection the world used. */
  projectLatLon(lat, lon) {
    return this.project(lat, lon);
  }
  /**
   * Register base helipad sites to GRADE FLAT: within `r` of each, `groundHeightAt` is leveled to `level` (the
   * pad's own centre height) and blends smoothly back to natural terrain at the rim — so the flat concrete slab
   * sits flush and a hillside can't poke through it (the "cutoff"). Pure, rng-free; levels TO the natural centre
   * height so it barely perturbs anything. Empty = ungraded. Set by Game before `createTerrain` samples the mesh.
   */
  setPadLevels(pads) {
    this.padLevels = pads.slice();
  }
  /**
   * Shape a river VALLEY at each bridge: `groundHeightAt` then raises the banks to road level while the river and
   * its beach stay low. Called once in the constructor with the resolved sites (empty to clear), before anything
   * samples the ground. No rng and raise-only, so determinism + the campaign verifier are untouched.
   */
  setBridgeValleys(sites) {
    const v = BRIDGE.valley;
    const reach = Math.hypot(v.alongHalf + v.alongTaper, BRIDGE.span / 2 + v.approach + v.acrossTaper);
    const active = BRIDGE.enabled && v.enabled ? sites : [];
    this.bridgeValleys = active.map((s) => ({
      cx: s.x,
      cz: s.z,
      ax: s.ax,
      az: s.az,
      top: s.surfaceY + BRIDGE.deckClearance + BRIDGE.deckThickness - 0.12,
      // a hair under the road, so the slab shows
      water: this.rivers.flatMap((r) => {
        const keep = r.pts.filter((p) => Math.hypot(p.x - s.x, p.z - s.z) < reach + r.width + v.wall + 10);
        return keep.length > 1 ? [{ width: r.width, pts: keep }] : [];
      }),
      lakes: this.raster ? [] : this.lakes.filter((l) => Math.hypot(l.x - s.x, l.z - s.z) < reach + l.r * 2.5 + v.wall)
    }));
  }
  /** The resolved scenic bridge sites (where a bridge crosses a river). Game reads these to build the
   *  bridge meshes/colliders; resolved once in the ctor. Empty off-SK / when BRIDGE.enabled is false. */
  bridgeSites() {
    return this.bridgeSiteList.slice();
  }
  /**
   * Resolve every configured scenic bridge against this world: near each `BRIDGE.sites` entry's real lat/lon, pick
   * the straightest stretch of its river with dry banks and `BRIDGE.elbowRoom` clear of lakes, other rivers and
   * towns (the lakes and bends differ with every seed), and take the flow direction from the river as laid. Runs in the constructor so `makeRoads` can route onto the result.
   * Sites whose river isn't on this map are skipped. No rng, so determinism is untouched.
   */
  resolveBridgeSites() {
    if (!BRIDGE.enabled) return [];
    if (this.raster) return [...this.raster.bridges];
    const out = [];
    for (const spec of BRIDGE.sites) {
      const river = this.rivers.find((r) => r.name === spec.river);
      if (!river) continue;
      const pts = river.pts;
      const towns = (this.region.anchors ?? []).map((a) => this.project(a.lat, a.lon));
      const near = this.project(spec.near.lat, spec.near.lon);
      let best = null;
      let bestCost = Infinity;
      const chord = 4;
      for (let i = chord; i < pts.length - chord; i++) {
        const { x, z } = pts[i];
        const off = Math.hypot(x - near.x, z - near.z);
        if (off > BRIDGE.crossingSearch) continue;
        const a = pts[i - chord];
        const b2 = pts[i + chord];
        const len = Math.hypot(b2.x - a.x, b2.z - a.z) || 1;
        const ax = (b2.x - a.x) / len;
        const az = (b2.z - a.z) / len;
        let cost = off * 0.15;
        for (let k = i - chord; k <= i + chord; k++) cost += Math.abs((pts[k].x - x) * az - (pts[k].z - z) * ax);
        for (const s of [BRIDGE.archHalf, -BRIDGE.archHalf]) if (this.isOverWater(x + az * s, z - ax * s)) cost += 1e3;
        let room = BRIDGE.elbowRoom;
        for (const t of towns) room = Math.min(room, Math.hypot(t.x - x, t.z - z));
        for (const l of this.lakes) room = Math.min(room, Math.hypot(l.x - x, l.z - z) - this.lakeRadius(l, Math.atan2(z - l.z, x - l.x)));
        for (const r of this.rivers) if (r !== river) room = Math.min(room, distToPath(x, z, r.pts));
        cost += (BRIDGE.elbowRoom - room) * 2;
        for (const s of [BRIDGE.span / 2, -BRIDGE.span / 2]) {
          const ex = x + az * s;
          const ez = z - ax * s;
          let shore = distToPath(ex, ez, pts) - river.width;
          for (const l of this.lakes) shore = Math.min(shore, Math.hypot(l.x - ex, l.z - ez) - this.lakeRadius(l, Math.atan2(ez - l.z, ex - l.x)));
          cost += Math.max(0, BRIDGE.valley.beach + BRIDGE.valley.wall - shore) * 10;
        }
        if (cost >= bestCost) continue;
        bestCost = cost;
        best = { name: spec.name, x, z, surfaceY: this.waterLevelAt(x, z) ?? this.groundHeightAt(x, z), ax, az };
      }
      if (best) out.push(best);
    }
    return out;
  }
  /**
   * Route a road over each bridge: find the road's nearest INTERIOR point that's actually a river CROSSING (on
   * the water) and within `BRIDGE.roadSnapDist`, and move it onto the bridge centre — so the carriageway crosses
   * the deck rather than causeway-ing the river off to one side (Game then rides the road up onto the deck there).
   * Only the single nearest crossing point is pulled, so a road that doesn't cross near a bridge is untouched (the
   * span just stands over the river as before). Endpoints stay pinned to their towns. Pure geometry, no rng.
   */
  snapRoadsToBridges(roads) {
    for (const b2 of this.bridgeSiteList) {
      let bestRoad = null;
      let bestI = -1;
      let bestD = BRIDGE.roadSnapDist;
      for (const road of roads) {
        for (let i = 1; i < road.pts.length - 1; i++) {
          const p = road.pts[i];
          const d = Math.hypot(p.x - b2.x, p.z - b2.z);
          if (d >= bestD) continue;
          if (!this.isOverWater(p.x, p.z) && !this.nearestRiver(p.x, p.z)) continue;
          bestD = d;
          bestRoad = road;
          bestI = i;
        }
      }
      if (bestRoad && bestI >= 0) bestRoad.pts[bestI] = { x: b2.x, z: b2.z };
    }
  }
  /** All placed anchors (bases + towns) for the active map; empty on procedural maps. */
  anchors() {
    return this.resolvedAnchors.slice();
  }
  /** The home base anchor (cold-start / default refuel), or null if the map has no anchors. */
  homeAnchor() {
    return this.resolvedAnchors.find((a) => a.home) ?? null;
  }
  /** The real lakes of a baked map, plus one entry for the water in front of each base (a big lake's own entry sits
   *  kilometres out, and docks, pads and fires near a base want the shore that is actually there). */
  surveyedLakes(raster) {
    const shape = { elong: 1, elongAngle: 0, harmonics: [] };
    for (const l of raster.lakes) this.rasterLakes.push({ x: l.x, z: l.z, r: l.r, waterLevel: l.level, shape, name: l.name });
    const out = this.rasterLakes.filter((l) => this.isInProvince(l.x, l.z));
    for (const a of this.region.anchors ?? []) {
      if (a.kind === "community" || a.kind === "city") continue;
      const p = this.project(a.lat, a.lon);
      const r = 24;
      search: for (let d = 0; d < 260; d += 12) {
        for (let k = 0; k < 24; k++) {
          const x = p.x + Math.cos(k / 24 * Math.PI * 2) * d;
          const z = p.z + Math.sin(k / 24 * Math.PI * 2) * d;
          const lake = raster.shore(x, z) < -r ? raster.lakeOver(x, z) : null;
          if (!lake) continue;
          out.push({ x, z, r, waterLevel: lake.level, shape, name: "" });
          break search;
        }
      }
    }
    return out;
  }
  rasterLake(l) {
    return this.rasterLakes[this.raster.lakes.indexOf(l)];
  }
  /** The country fires break out in on a map too wide to cross for every call; null = the whole map. */
  fireZone() {
    const r = this.region.fireRadiusKm;
    const home = this.communities[0];
    return r && home ? { x: home.x, z: home.z, r: r * (this.geo?.mapKm ? MAPGEO.realUnitsPerKm : this.uPerKm) } : null;
  }
  /** How much longer a call may wait here than on a small map (flights are longer). */
  get callPatience() {
    return this.region.callPatience ?? 1;
  }
  /**
   * Scatter lakes across the world, seeded + deterministic. Count scales with area
   * (keeping the same per-area water density the 600-unit map had), centers are biased
   * to lowlands (so lakes sit in valleys, not on peaks), kept apart so basins don't
   * overlap, and clear of the origin so you don't start mid-lake. Radii are drawn from
   * the curated LAKES3D set so the size distribution still feels hand-tuned.
   */
  scatterLakes() {
    const lakes = [];
    const scoopAnchors = (this.region.anchors ?? []).filter((a) => a.scoop);
    scoopAnchors.sort((a, b2) => {
      const abase = a.kind !== "community";
      const bbase = b2.kind !== "community";
      if (abase !== bbase) return abase ? -1 : 1;
      return this.lakeRadiusFromArea(b2.scoop.areaKm2) - this.lakeRadiusFromArea(a.scoop.areaKm2);
    });
    for (const a of scoopAnchors) {
      const isBase = a.kind !== "community";
      const sc = a.scoop;
      const reqR = this.lakeRadiusFromArea(sc.areaKm2);
      const r = sc.elong ? reqR / Math.sqrt(sc.elong) : reqR;
      const shape = sc.elong ? this.makeLakeShape({ elong: sc.elong, elongAngle: bearingToElongAngle(sc.bearingDeg ?? 0) }) : this.makeLakeShape();
      const p = this.project(a.lat, a.lon);
      const limX = this.sizeX / 2 - r - 30;
      const limZ = this.sizeZ / 2 - r - 30;
      p.x = Math.max(-limX, Math.min(limX, p.x));
      p.z = Math.max(-limZ, Math.min(limZ, p.z));
      if (!isBase && lakes.some((o) => Math.hypot(o.x - p.x, o.z - p.z) < o.r + r * 0.4)) continue;
      const lake = { x: p.x, z: p.z, r, waterLevel: this.baseHeight(p.x, p.z), shape, name: sc.lake };
      this.applyOutline(lake, sc.outline);
      lakes.push(lake);
    }
    const density = LAKES3D.length / (600 * 600);
    const count = Math.max(LAKES3D.length, Math.round(density * this.sizeX * this.sizeZ * this.profile.lakeDensityScale));
    const boundX = this.sizeX / 2 - 60;
    const boundZ = this.sizeZ / 2 - 60;
    const radii = LAKES3D.map((l) => l.r);
    let guard = 0;
    while (lakes.length < count && guard++ < count * 80) {
      const x = (this.rng() * 2 - 1) * boundX;
      const z = (this.rng() * 2 - 1) * boundZ;
      const r = radii[Math.floor(this.rng() * radii.length)];
      if (Math.hypot(x, z) < 90) continue;
      if (this.baseHeight(x, z) > this.profile.lakeMaxHeight) continue;
      let ok = true;
      for (const o of lakes) {
        if (Math.hypot(o.x - x, o.z - z) < o.r + r + 80) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      lakes.push({
        x,
        z,
        r,
        waterLevel: this.baseHeight(x, z),
        shape: this.makeLakeShape(),
        // On an anchored map the ONLY named lakes are the real ones pinned at anchors — the random
        // background ponds stay nameless so the radar never labels a real SK lake at a fake spot
        // ("hallucinated" Wollaston/Knee/Hatchet Lakes scattered everywhere). Procedural maps keep names.
        name: this.region.anchors?.length ? "" : this.nameSource.lake()
      });
    }
    const named = this.region.namedLakes ?? [];
    for (let i = 0; i < named.length; i++) {
      const nl = named[i];
      const reqR = this.lakeRadiusFromArea(nl.areaKm2);
      const elong = nl.elong && nl.elong > 1 ? nl.elong : 1;
      const r = elong > 1 ? reqR / Math.sqrt(elong) : reqR;
      const p = this.project(nl.lat, nl.lon);
      const limX = this.sizeX / 2 - r - 20;
      const limZ = this.sizeZ / 2 - r - 20;
      p.x = Math.max(-limX, Math.min(limX, p.x));
      p.z = Math.max(-limZ, Math.min(limZ, p.z));
      const lake = { x: p.x, z: p.z, r, waterLevel: this.baseHeight(p.x, p.z), shape: namedLakeShape(elong, bearingToElongAngle(nl.bearingDeg ?? 0), i), name: nl.name };
      this.applyOutline(lake, nl.outline);
      lakes.push(lake);
    }
    return this.applyNoLakeZones(lakes);
  }
  /**
   * Drop NAMELESS procedural ponds whose centre falls inside a region `noLakeZones` exclusion — to clear a stray
   * pond from a stretch that should read as open land/river. Named scoop + geographic lakes are ALWAYS kept.
   * Applied AFTER the seeded scatter, so the rng stream — and thus every other lake — stays byte-identical; only
   * the excluded ponds vanish. No-op when the region declares no zones (every other map is unchanged).
   */
  applyNoLakeZones(lakes) {
    const zones = this.region.noLakeZones;
    if (!zones?.length) return lakes;
    return lakes.filter((l) => {
      if (l.name) return true;
      for (const z of zones) {
        const p = this.project(z.lat, z.lon);
        if (Math.hypot(l.x - p.x, l.z - p.z) <= z.radiusKm * this.unitsPerKm) return false;
      }
      return true;
    });
  }
  /**
   * Generate one lake's seeded irregular boundary (elongation + angular lobes). A signature lake passes an
   * `override` to stamp its REAL silhouette (axis ratio + orientation); the random draws are still CONSUMED
   * either way so the seeded world is identical regardless of which lakes carry an override.
   */
  makeLakeShape(override) {
    const rElong = LAKE_SHAPE.elongMin + this.rng() * (LAKE_SHAPE.elongMax - LAKE_SHAPE.elongMin);
    const rAngle = this.rng() * Math.PI * 2;
    const elong = override?.elong ?? rElong;
    const elongAngle = override?.elongAngle ?? rAngle;
    const harmonics = [];
    for (let i = 0; i < LAKE_SHAPE.harmonics; i++) {
      harmonics.push({
        k: 2 + Math.floor(this.rng() * 3),
        // 2..4 lobes
        amp: LAKE_SHAPE.harmonicAmp * (0.5 + this.rng() * 0.5),
        phase: this.rng() * Math.PI * 2
      });
    }
    return { elong, elongAngle, harmonics };
  }
  /**
   * Boundary radius of a lake at world angle `phi` (from its center): an ellipse
   * (elongation along the lake's long axis) modulated by its lobe harmonics. The
   * carved basin, the water-disc mesh, and isOverWater all read this same function,
   * so the irregular shoreline is identical across geometry, physics, and queries.
   */
  lakeRadius(lake, phi) {
    const lut = lake.radial;
    if (lut) {
      const n = lut.length;
      let a2 = phi / (Math.PI * 2);
      a2 -= Math.floor(a2);
      const f = a2 * n;
      const i = Math.floor(f) % n;
      const frac = f - Math.floor(f);
      return lut[i] * (1 - frac) + lut[(i + 1) % n] * frac;
    }
    const s = lake.shape;
    const a = phi - s.elongAngle;
    const ca = Math.cos(a);
    const sa = Math.sin(a);
    const ellipse = 1 / Math.sqrt(ca / s.elong * (ca / s.elong) + sa * sa);
    let w2 = 1;
    for (const h of s.harmonics) w2 += h.amp * Math.sin(h.k * phi + h.phase);
    return lake.r * ellipse * w2;
  }
  /**
   * Stamp an authored freeform outline onto a lake: project its real lat/lon ring to world XZ, re-centre the
   * lake on the ring centroid, and ray-cast a per-angle boundary LUT from there (`radial`). After this the lake
   * traces the EXACT drawn shore everywhere `lakeRadius` is read. Determinism is untouched — the lake's seeded
   * `shape` (and its rng draws) were already taken; this only overrides the boundary, centre, radius and water
   * level. No-op for a missing/degenerate ring, so the lake keeps its ellipse. (Assumes a star-convex outline —
   * the editor's default; a wild concavity past the centre is bridged radially, never a hole.)
   */
  applyOutline(lake, outline) {
    if (!outline || outline.length < 3) return;
    const verts = outline.map((o) => this.project(o.lat, o.lon));
    let cx = 0;
    let cz = 0;
    for (const v of verts) {
      cx += v.x;
      cz += v.z;
    }
    cx /= verts.length;
    cz /= verts.length;
    const lut = buildLakeLUT(cx, cz, verts, LAKE_OUTLINE_SAMPLES);
    let maxR = 0;
    for (const t of lut) if (t > maxR) maxR = t;
    if (maxR <= 0) return;
    lake.x = cx;
    lake.z = cz;
    lake.r = maxR;
    lake.radial = lut;
    lake.waterLevel = this.baseHeight(cx, cz);
  }
  // --- Rivers / streams (A4) ---------------------------------------------------
  /**
   * Build the stream network: SOME lakes spill a mini river down to their nearest LOWER
   * lake (a seeded coin-flip, and only when that lake is reasonably near), plus the
   * occasional short tributary feeding a lake from uphill ground. Deliberately sparse —
   * a boreal landscape has plenty of isolated kettle lakes, not one plumbed network.
   * Seeded + deterministic.
   */
  makeRivers() {
    const rivers = [];
    this.addAuthoredRivers(rivers);
    for (const src of this.lakes) {
      if (this.rng() > STREAM.connectChance) continue;
      let dst = null;
      let best = Infinity;
      for (const cand of this.lakes) {
        if (cand === src || cand.waterLevel >= src.waterLevel) continue;
        const dd = Math.hypot(cand.x - src.x, cand.z - src.z);
        if (dd < best) {
          best = dd;
          dst = cand;
        }
      }
      if (!dst || best > STREAM.maxConnectDist) continue;
      const ux = (dst.x - src.x) / best;
      const uz = (dst.z - src.z) / best;
      const aR = this.lakeRadius(src, Math.atan2(uz, ux));
      const bR = this.lakeRadius(dst, Math.atan2(-uz, -ux));
      rivers.push(
        this.buildRiver(
          src.x + ux * aR,
          src.z + uz * aR,
          dst.x - ux * bR,
          dst.z - uz * bR,
          src.waterLevel,
          dst.waterLevel,
          STREAM.width,
          STREAM.meanderAmp
        )
      );
    }
    for (const lake of this.lakes) {
      if (this.rng() > STREAM.tributaryChance) continue;
      for (let attempt = 0; attempt < STREAM.tinyTries; attempt++) {
        const ang = this.rng() * Math.PI * 2;
        const ux = Math.cos(ang);
        const uz = Math.sin(ang);
        const aR = this.lakeRadius(lake, ang);
        const ex = lake.x + ux * (aR + STREAM.tinyLength);
        const ez = lake.z + uz * (aR + STREAM.tinyLength);
        if (this.baseHeight(ex, ez) < lake.waterLevel + STREAM.tinyRise) continue;
        if (this.lakeAt(ex, ez)) continue;
        rivers.push(
          this.buildRiver(
            ex,
            ez,
            lake.x + ux * aR,
            lake.z + uz * aR,
            lake.waterLevel + STREAM.tinyRise,
            lake.waterLevel,
            STREAM.tinyWidth,
            STREAM.meanderAmp * 0.6
          )
        );
        break;
      }
    }
    return rivers;
  }
  /**
   * Lay each authored region river (a real lat/lon polyline) as a chain of short carved channels — one
   * RiverRuntime per consecutive pair of points. The water surface is sampled from the terrain at each
   * vertex (`baseHeight`), so the channel hugs the ground and stays scoopable everywhere `waterLevelAt`
   * reads it; `width` is the FULL ribbon width (halved here for the channel half-width `buildRiver` expects,
   * default = the mini-river width). Uses NO rng — determinism is untouched. Each segment is its own mesh in
   * Game, so frustum culling keeps the draw cost to the few segments near the camera.
   */
  addAuthoredRivers(rivers) {
    for (const def of this.region.rivers ?? []) {
      const verts = def.points.map((p) => this.project(p.lat, p.lon));
      if (verts.length < 2) continue;
      const half = (def.width ?? STREAM.width * 2) / 2;
      rivers.push({ ...this.buildAuthoredRiver(verts, half, STREAM.meanderAmp * 0.5), name: def.name });
    }
  }
  /**
   * Build ONE continuous river from an authored lat/lon polyline: resample the whole run into a dense, gently
   * meandering point list, then give it a per-vertex water surface that FOLLOWS the terrain DOWNHILL — a
   * monotonic-descending lower envelope of the natural ground along the path (flowing from the higher end). That
   * keeps the surface at or below ground everywhere, so the carved channel stays submerged in one continuous
   * ribbon instead of breaking into puddles where the old per-segment straight-line surface poked above a
   * mid-segment rise. RNG-free (so it can't perturb the seeded world); `baseHeight` here is pre-carve terrain.
   */
  buildAuthoredRiver(verts, half, meanderAmp) {
    const segLen = [];
    let totalIn = 0;
    for (let i = 0; i < verts.length - 1; i++) {
      const l = Math.hypot(verts[i + 1].x - verts[i].x, verts[i + 1].z - verts[i].z);
      segLen.push(l);
      totalIn += l;
    }
    totalIn = totalIn || 1;
    const pts = [];
    let acc = 0;
    for (let i = 0; i < verts.length - 1; i++) {
      const a = verts[i];
      const b2 = verts[i + 1];
      const L = segLen[i] || 1;
      const nx = -(b2.z - a.z) / L;
      const nz = (b2.x - a.x) / L;
      const segs = Math.max(1, Math.ceil(L / STREAM.resample));
      for (let k = i === 0 ? 0 : 1; k <= segs; k++) {
        const tt = k / segs;
        const bx = a.x + (b2.x - a.x) * tt;
        const bz = a.z + (b2.z - a.z) * tt;
        const gt = (acc + L * tt) / totalIn;
        const off = this.noise.simplex(bx * 0.02 + 13, bz * 0.02 - 7) * meanderAmp * Math.sin(Math.PI * gt);
        pts.push({ x: bx + nx * off, z: bz + nz * off });
      }
      acc += L;
    }
    const n = pts.length;
    const terr = pts.map((p) => this.baseHeight(p.x, p.z));
    const surf = new Array(n);
    if (terr[0] >= terr[n - 1]) {
      surf[0] = terr[0];
      for (let i = 1; i < n; i++) surf[i] = Math.min(terr[i], surf[i - 1]);
    } else {
      surf[n - 1] = terr[n - 1];
      for (let i = n - 2; i >= 0; i--) surf[i] = Math.min(terr[i], surf[i + 1]);
    }
    const cum = [0];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < n; i++) {
      if (i > 0) cum[i] = cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      minX = Math.min(minX, pts[i].x);
      maxX = Math.max(maxX, pts[i].x);
      minZ = Math.min(minZ, pts[i].z);
      maxZ = Math.max(maxZ, pts[i].z);
    }
    return { pts, width: half, surf, surfStart: surf[0], surfEnd: surf[n - 1], cum, total: cum[cum.length - 1] || 1, minX, maxX, minZ, maxZ };
  }
  /** Resample a straight A→B run into a meandering polyline + cached lengths/bbox. */
  buildRiver(ax, az, bx, bz, surfStart, surfEnd, width, meanderAmp) {
    const L = Math.hypot(bx - ax, bz - az) || 1;
    const nx = -(bz - az) / L;
    const nz = (bx - ax) / L;
    const segs = Math.max(STREAM.meander + 1, Math.ceil(L / STREAM.resample));
    const pts = [];
    for (let k = 0; k <= segs; k++) {
      const t = k / segs;
      const bxp = ax + (bx - ax) * t;
      const bzp = az + (bz - az) * t;
      const off = this.noise.simplex(bxp * 0.02 + 13, bzp * 0.02 - 7) * meanderAmp * Math.sin(Math.PI * t);
      pts.push({ x: bxp + nx * off, z: bzp + nz * off });
    }
    const cum = [0];
    let minX = Infinity;
    let maxX = -Infinity;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (let i = 0; i < pts.length; i++) {
      if (i > 0) cum[i] = cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z);
      minX = Math.min(minX, pts[i].x);
      maxX = Math.max(maxX, pts[i].x);
      minZ = Math.min(minZ, pts[i].z);
      maxZ = Math.max(maxZ, pts[i].z);
    }
    return { pts, width, surfStart, surfEnd, cum, total: cum[cum.length - 1] || 1, minX, maxX, minZ, maxZ };
  }
  /**
   * Nearest stream to (x, z): the closest river within its carve influence, with the
   * perpendicular distance `d` and the interpolated water surface `surf` at that point.
   * Null if no stream is near. Drives the channel carve and the water queries.
   */
  nearestRiver(x, z) {
    let best = null;
    for (const r of this.rivers) {
      const inf2 = r.width + STREAM.bankWidth + STREAM.blendWidth;
      if (x < r.minX - inf2 || x > r.maxX + inf2 || z < r.minZ - inf2 || z > r.maxZ + inf2) continue;
      const hit = pointToRiver(x, z, r);
      if (!best || hit.d < best.d) best = { river: r, d: hit.d, surf: hit.surf };
    }
    if (!best) return null;
    const inf = best.river.width + STREAM.bankWidth + STREAM.blendWidth;
    return best.d <= inf ? best : null;
  }
  // --- Settlements + highways (A5) ---------------------------------------------
  /**
   * Seed the named communities: up to `COMMUNITIES.baseCount` lakeside BASES (refuel/repair pads —
   * the first is "home", on the largest lake's dry shore, where the player cold-starts), plus a
   * handful of forest HAMLETS on moderate dry ground, spaced apart and off the player's spawn.
   * Deterministic. Structures.ts fills the HOME base with a depot; the forward bases are refuel
   * infrastructure (helipad/dock/label), placed by Game, not damageable Structures.
   */
  makeCommunities() {
    const out = [];
    if (this.region.anchors?.length) {
      this.placeAnchoredSites(out);
      return out;
    }
    for (const base of this.pickLakesideSites(COMMUNITIES.baseCount)) out.push(base);
    this.scatterAmbientTowns(out);
    return out;
  }
  /**
   * Place the region's authored anchors (bases + towns) at their relative coords. The HOME anchor goes
   * FIRST so `bases()[0]` / `getCommunity('base')` resolve to it. Bases sit on the dry shore of their
   * guaranteed scoop lake; towns sit at their coord (nudged off water if one happens to cover it). Records
   * `resolvedAnchors` so `anchor()/homeAnchor()` and `getCommunity(id)` can look them up.
   */
  placeAnchoredSites(out) {
    this.resolvedAnchors = [];
    const all = this.region.anchors ?? [];
    const chosen = this.homeBaseId && all.find((a) => a.id === this.homeBaseId && (a.kind === "base" || a.kind === "both")) || all.find((a) => a.home) || all.find((a) => a.kind === "base" || a.kind === "both") || null;
    const anchors = chosen ? [chosen, ...all.filter((a) => a.id !== chosen.id)] : [...all];
    for (const a of anchors) {
      const p = this.project(a.lat, a.lon);
      const lake = this.lakeAt(p.x, p.z) ?? this.nearestLakeRuntime(p.x, p.z);
      const isBase = a.kind === "base" || a.kind === "both";
      const isCity = a.kind === "city";
      let site = p;
      if (this.raster) site = this.nudgeToDryLand(p.x, p.z);
      else if (isBase && lake) {
        const s = this.lakeShorePointNear(lake, p.x, p.z) ?? this.lakeShorePoint(lake);
        if (s) site = s;
      } else if (!isBase && this.isOverWater(p.x, p.z)) {
        site = this.nudgeToDryLand(p.x, p.z);
      }
      out.push({
        name: a.name,
        x: site.x,
        z: site.z,
        kind: isCity ? "city" : isBase ? "base" : "town",
        radius: COMMUNITIES.clusterRadius,
        buildings: isBase || isCity ? 0 : COMMUNITIES.cabinsMin + COMMUNITIES.cabinsMax >> 1,
        anchorId: a.id,
        // Decoration tier: a 'city' anchor → dense skyline; a base reads as a city when it's `urban` (Prince
        // Albert) else a medium base cluster; a community → a sparse hamlet.
        tier: isCity ? "city" : isBase ? a.urban ? "city" : "base" : "community"
      });
      this.resolvedAnchors.push({ id: a.id, name: a.name, kind: a.kind, x: site.x, z: site.z, home: a.id === chosen?.id, lake });
    }
    this.separateTownSites(out);
  }
  /**
   * Push apart any TOWN sites that landed too close (tight real clusters like the Churchill-chain
   * villages around La Ronge, or two towns nudged onto the same shore arc) so each stays a distinct,
   * readable marker rather than an overlapping blob. A few relaxation passes; each move re-snaps to dry
   * land. Bases are left alone (they're far apart and pinned to their lake). `out` and `resolvedAnchors`
   * are index-parallel, so both are updated together.
   */
  separateTownSites(out) {
    const MIN_SEP = 26;
    const towns = out.map((c, i) => ({ c, i })).filter((o) => o.c.kind === "town");
    for (let iter = 0; iter < 8; iter++) {
      let moved = false;
      for (let m2 = 0; m2 < towns.length; m2++) {
        for (let n = m2 + 1; n < towns.length; n++) {
          const A = out[towns[m2].i];
          const B = out[towns[n].i];
          const dx = B.x - A.x;
          const dz = B.z - A.z;
          const d = Math.hypot(dx, dz);
          if (d >= MIN_SEP) continue;
          const ux = d > 1e-3 ? dx / d : Math.cos(towns[m2].i);
          const uz = d > 1e-3 ? dz / d : Math.sin(towns[m2].i);
          const push = (MIN_SEP - d) / 2 + 0.5;
          const an = this.nudgeToDryLand(A.x - ux * push, A.z - uz * push);
          const bn = this.nudgeToDryLand(B.x + ux * push, B.z + uz * push);
          A.x = an.x;
          A.z = an.z;
          B.x = bn.x;
          B.z = bn.z;
          this.resolvedAnchors[towns[m2].i].x = an.x;
          this.resolvedAnchors[towns[m2].i].z = an.z;
          this.resolvedAnchors[towns[n].i].x = bn.x;
          this.resolvedAnchors[towns[n].i].z = bn.z;
          moved = true;
        }
      }
      if (!moved) break;
    }
  }
  /** Scatter `COMMUNITIES.townCount` random forest hamlets on dry ground, off spawn + off existing
   *  sites — the procedural-map populated layer (unused on anchored maps). */
  scatterAmbientTowns(out) {
    const boundX = this.sizeX / 2 - 80;
    const boundZ = this.sizeZ / 2 - 80;
    let towns = 0;
    let guard = 0;
    while (towns < COMMUNITIES.townCount && guard++ < 800) {
      const x = (this.rng() * 2 - 1) * boundX;
      const z = (this.rng() * 2 - 1) * boundZ;
      if (Math.hypot(x, z) < COMMUNITIES.minFromOrigin) continue;
      if (this.lakeAt(x, z)) continue;
      if (this.nearestRiver(x, z)) continue;
      const h = this.baseHeight(x, z);
      if (h < 0.5 || h > 8) continue;
      let ok = true;
      for (const c of out) {
        if (Math.hypot(c.x - x, c.z - z) < COMMUNITIES.spacing) {
          ok = false;
          break;
        }
      }
      if (!ok) continue;
      const buildings = COMMUNITIES.cabinsMin + Math.floor(this.rng() * (COMMUNITIES.cabinsMax - COMMUNITIES.cabinsMin + 1));
      out.push({
        name: this.nameSource.community(),
        x,
        z,
        kind: "town",
        radius: COMMUNITIES.clusterRadius,
        buildings,
        tier: "community"
      });
      towns++;
    }
  }
  /**
   * Pick up to `count` lakeside BASE sites, one per lake, biggest-lake-first so "home" lands on the
   * largest lake's shore. A lake whose shore sits within `COMMUNITIES.baseSpacing` of a base already
   * chosen is skipped, so the bases spread across the map rather than clumping on neighbouring lakes.
   * Returns fewer than `count` only on a cramped map (always ≥1 home when any lake exists). Deterministic.
   */
  pickLakesideSites(count) {
    const lakesByR = [...this.lakes].sort((a, b2) => b2.r - a.r);
    const sites = [];
    for (const lake of lakesByR) {
      if (sites.length >= count) break;
      const shore = this.lakeShorePoint(lake);
      if (!shore) continue;
      if (sites.some((s) => Math.hypot(s.x - shore.x, s.z - shore.z) < COMMUNITIES.baseSpacing)) continue;
      sites.push({
        name: this.nameSource.community(),
        x: shore.x,
        z: shore.z,
        kind: "base",
        radius: COMMUNITIES.clusterRadius,
        buildings: 0,
        tier: "base"
      });
    }
    return sites;
  }
  /** Dry shore point just past a lake's edge (ray-march outward from the centre), or null if landlocked. */
  lakeShorePoint(lake) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 12) {
      const dx = Math.cos(a);
      const dz = Math.sin(a);
      const rr = this.lakeRadius(lake, a);
      for (let m2 = rr + 6; m2 < rr + COMMUNITIES.baseShoreSearch; m2 += 3) {
        const x = lake.x + dx * m2;
        const z = lake.z + dz * m2;
        if (this.isOverWater(x, z)) continue;
        return { x, z };
      }
    }
    return null;
  }
  /** Dry shore point of `lake` NEAREST world (px,pz): ray-march outward from the lake centre THROUGH
   *  that point to the first dry spot, so each anchor that shares a lake lands on its OWN side of the
   *  shore (near its real position) instead of every anchor collapsing onto one point. When (px,pz) is
   *  ~the lake centre (e.g. a base pinned at its lake) the angle defaults to +x. Null if landlocked. */
  lakeShorePointNear(lake, px, pz) {
    const a0 = Math.atan2(pz - lake.z, px - lake.x);
    const dx = Math.cos(a0);
    const dz = Math.sin(a0);
    const rr = this.lakeRadius(lake, a0);
    for (let m2 = rr + 6; m2 < rr + COMMUNITIES.baseShoreSearch; m2 += 3) {
      const x = lake.x + dx * m2;
      const z = lake.z + dz * m2;
      if (!this.isOverWater(x, z)) return { x, z };
    }
    return null;
  }
  /** Nearest dry land to (px,pz): expanding-ring search in all directions (independent of any one lake's
   *  centre), so a town sitting on shared water moves the SHORTEST way ashore near its real spot. Returns
   *  the input unchanged if surrounded by water out to the search cap (heavily-watered country). */
  nudgeToDryLand(px, pz) {
    if (!this.isOverWater(px, pz)) return { x: px, z: pz };
    for (let r = 8; r <= 180; r += 8) {
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * Math.PI * 2;
        const x = px + Math.cos(a) * r;
        const z = pz + Math.sin(a) * r;
        if (!this.isOverWater(x, z)) return { x, z };
      }
    }
    return { x: px, z: pz };
  }
  /**
   * Highway network. The TOPOLOGY (which towns connect) is a tree — any AUTHORED provincial-highway corridors
   * the region declares (real routes through real towns, e.g. Hwy 2: Prince Albert → Weyakwin → La Ronge), then
   * a minimum spanning tree (Prim's) over the community centers for whatever's still isolated. A tree means roads
   * MERGE at the towns they share and never lay a redundant second edge between the same pair (no overlap).
   *
   * Each edge's PATH is then routed by a water-aware grid A* (`routeRoad`), not a straight line nudged sideways:
   * the path goes AROUND lakes, crosses rivers short (then bridges them), prefers flatter ground, and coalesces
   * onto an already-laid road when it runs close — then it's line-of-sight simplified into long straight runs, so
   * there's no zig-zag. The cost grid is built once and shared by every edge. No rng → determinism untouched.
   */
  makeRoads() {
    if (this.raster) {
      const inside = (v) => Math.abs(v) < this.raster.half - 40;
      const ends = /* @__PURE__ */ new Set();
      const cell = (x, z) => `${Math.round(x / 12)},${Math.round(z / 12)}`;
      for (const r of this.raster.roads) for (const i of [0, r.pts.length - 2]) ends.add(cell(r.pts[i], r.pts[i + 1]));
      const nearEnd = (p) => [-6, 6].some((dx) => [-6, 6].some((dz) => ends.has(cell(p.x + dx, p.z + dz))));
      const fixed = (p) => this.cityAt(p.x, p.z) > 0 || nearEnd(p) || this.waterLevelAt(p.x, p.z) !== null;
      return this.raster.roads.map((r) => {
        const pts = [];
        for (let i = 0; i < r.pts.length; i += 2) if (inside(r.pts[i]) && inside(r.pts[i + 1])) pts.push({ x: r.pts[i], z: r.pts[i + 1] });
        return { name: r.n, pts: roundCorners(pts, fixed), width: r.w, paved: r.p === 1 };
      }).filter((r) => r.pts.length > 1);
    }
    if (!ROADS.enabled) return [];
    const nodes = this.communities;
    const roads = [];
    if (nodes.length < 2) {
      this.addAuthoredRoads(roads);
      return roads;
    }
    const grid = this.buildRoadGrid();
    const built = /* @__PURE__ */ new Set();
    const edgeKey = (i, j) => i < j ? `${i}-${j}` : `${j}-${i}`;
    const nodeOf = (anchorId) => nodes.findIndex((n) => n.anchorId === anchorId);
    for (const route of this.region.highwayRoutes ?? []) {
      let prev = -1;
      for (const id of route.through) {
        const i = nodeOf(id);
        if (i < 0) continue;
        if (prev >= 0 && prev !== i && !built.has(edgeKey(prev, i))) {
          roads.push(this.routeRoad(grid, nodes[prev], nodes[i], route.name));
          built.add(edgeKey(prev, i));
        }
        prev = i;
      }
    }
    const inTree = new Array(nodes.length).fill(false);
    inTree[0] = true;
    for (let added = 1; added < nodes.length; added++) {
      let bi = -1;
      let bj = -1;
      let bd = Infinity;
      for (let i = 0; i < nodes.length; i++) {
        if (!inTree[i]) continue;
        for (let j = 0; j < nodes.length; j++) {
          if (inTree[j]) continue;
          const dd = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].z - nodes[j].z);
          if (dd < bd) {
            bd = dd;
            bi = i;
            bj = j;
          }
        }
      }
      if (bj < 0) break;
      inTree[bj] = true;
      if (!built.has(edgeKey(bi, bj))) {
        roads.push(this.routeRoad(grid, nodes[bi], nodes[bj]));
        built.add(edgeKey(bi, bj));
      }
    }
    this.addAuthoredRoads(roads);
    this.snapRoadsToBridges(roads);
    return roads;
  }
  /**
   * Lay each authored region road (a real lat/lon polyline from the map editor) as a draped `RoadRuntime`.
   * The user painted the exact path, so the points are projected straight to world XZ (no meander, no MST) —
   * the road mesh still drapes them on the ground/water surface in Game. `width` is the half-width (default
   * `ROADS.width`); an unnamed road draws a designation from the region's highway pool. Uses NO rng.
   */
  addAuthoredRoads(roads) {
    for (const def of this.region.roads ?? []) {
      const pts = def.points.map((p) => this.project(p.lat, p.lon));
      if (pts.length < 2) continue;
      roads.push({ name: def.name ?? this.nameSource.highway(), pts, width: def.width ?? ROADS.width });
    }
  }
  /**
   * Build the shared road cost grid once: a coarse field over the playfield where lakes (and their sub-water
   * shore shelf) are IMPASSABLE, rivers cost extra (a short bridged crossing), and steep ground costs more, so
   * an A* over it naturally goes around water and prefers gentle slopes. `occupied` starts empty and fills in as
   * edges are laid, giving later roads a merge discount onto the shared corridor. Pure + deterministic (no rng).
   */
  buildRoadGrid() {
    const cell = ROADS.routeCell;
    const minX = -this.sizeX / 2;
    const minZ = -this.sizeZ / 2;
    const nx = Math.max(1, Math.ceil(this.sizeX / cell));
    const nz = Math.max(1, Math.ceil(this.sizeZ / cell));
    const cost = new Float32Array(nx * nz);
    const occupied = new Uint8Array(nx * nz);
    const bridges = this.bridgeSiteList;
    const attract2 = ROADS.bridgeAttract * ROADS.bridgeAttract;
    for (let iz = 0; iz < nz; iz++) {
      const cz = minZ + (iz + 0.5) * cell;
      for (let ix = 0; ix < nx; ix++) {
        const cx = minX + (ix + 0.5) * cell;
        const idx = iz * nx + ix;
        if (this.roadCellBlocked(cx, cz)) {
          cost[idx] = Infinity;
          continue;
        }
        let nearBridge = false;
        for (const b2 of bridges) {
          const dx = cx - b2.x;
          const dz = cz - b2.z;
          if (dx * dx + dz * dz <= attract2) {
            nearBridge = true;
            break;
          }
        }
        let c = 1 + this.slopeAt(cx, cz) * ROADS.slopeCost;
        if (this.isOverWater(cx, cz)) {
          c += nearBridge ? ROADS.bridgeCrossCost : ROADS.riverCrossCost;
        } else if (nearBridge) {
          c *= ROADS.bridgeApproachDiscount;
        }
        cost[idx] = c;
      }
    }
    return { cost, occupied, nx, nz, cell, minX, minZ };
  }
  /** Is (x, z) impassable to a road — inside a lake disc, or on the sub-water shore shelf carved below a nearby
   *  lake's surface (a road there drapes at/under the waterline)? Rivers are NOT blocked (they get bridged). */
  roadCellBlocked(x, z) {
    if (this.lakeAt(x, z)) return true;
    const g = this.groundHeightAt(x, z);
    for (const lake of this.lakes) {
      const dx = x - lake.x;
      const dz = z - lake.z;
      const reach = lake.r * 2.5 + WORLD3D.lakeBankWidth + WORLD3D.lakeBlendWidth;
      if (dx * dx + dz * dz > reach * reach) continue;
      if (g < lake.waterLevel + ROADS.shoreClear) return true;
    }
    return false;
  }
  /**
   * Route one road A→B over the cost grid: A* for a coarse cell path that avoids water + prefers gentle ground,
   * mark its cells `occupied` so later roads merge onto it, then line-of-sight simplify the path into long
   * straight runs (kills the zig-zag, arcs around lakes), resample to the mesh's ribbon spacing, and lightly
   * smooth. Endpoints are pinned to the two towns. Falls back to a straight line only if A* finds no route.
   */
  routeRoad(grid, a, b2, name) {
    const sIdx = this.nearestOpenCell(grid, a.x, a.z);
    const gIdx = this.nearestOpenCell(grid, b2.x, b2.z);
    let coarse;
    const path = sIdx >= 0 && gIdx >= 0 ? this.aStarRoad(grid, sIdx, gIdx) : null;
    if (path && path.length >= 2) {
      for (const idx of path) grid.occupied[idx] = 1;
      coarse = path.map((idx) => this.cellCenter(grid, idx));
      coarse[0] = { x: a.x, z: a.z };
      coarse[coarse.length - 1] = { x: b2.x, z: b2.z };
    } else {
      if (sIdx >= 0) grid.occupied[sIdx] = 1;
      coarse = [{ x: a.x, z: a.z }, { x: b2.x, z: b2.z }];
    }
    const straight = this.simplifyRoadPath(coarse);
    const dense = this.resampleRoad(straight);
    this.smoothRoad(dense);
    return { name: name ?? this.nameSource.highway(), pts: dense, width: ROADS.width };
  }
  /** Grid A* (8-connected, binary-heap, lazy-deletion). Step cost = destination cell cost × step length, with a
   *  merge discount on cells already carrying a road. Returns the cell-index path start→goal, or null if blocked. */
  aStarRoad(grid, start, goal) {
    const { cost, occupied, nx, nz, cell } = grid;
    const N = nx * nz;
    const g = new Float32Array(N);
    g.fill(Infinity);
    const f = new Float32Array(N);
    f.fill(Infinity);
    const came = new Int32Array(N);
    came.fill(-1);
    const closed = new Uint8Array(N);
    const gx = goal % nx;
    const gz = goal / nx | 0;
    const heur = (ix, iz) => Math.hypot((ix - gx) * cell, (iz - gz) * cell);
    const heap = [];
    const up = (c2) => {
      while (c2 > 0) {
        const p = c2 - 1 >> 1;
        if (f[heap[p]] <= f[heap[c2]]) break;
        const t = heap[p];
        heap[p] = heap[c2];
        heap[c2] = t;
        c2 = p;
      }
    };
    const push = (i) => {
      heap.push(i);
      up(heap.length - 1);
    };
    const pop = () => {
      const top = heap[0];
      const last = heap.pop();
      if (heap.length) {
        heap[0] = last;
        let c2 = 0;
        for (; ; ) {
          const l = 2 * c2 + 1;
          const r = l + 1;
          let s = c2;
          if (l < heap.length && f[heap[l]] < f[heap[s]]) s = l;
          if (r < heap.length && f[heap[r]] < f[heap[s]]) s = r;
          if (s === c2) break;
          const t = heap[s];
          heap[s] = heap[c2];
          heap[c2] = t;
          c2 = s;
        }
      }
      return top;
    };
    g[start] = 0;
    f[start] = heur(start % nx, start / nx | 0);
    push(start);
    while (heap.length) {
      const cur = pop();
      if (closed[cur]) continue;
      if (cur === goal) break;
      closed[cur] = 1;
      const cix = cur % nx;
      const ciz = cur / nx | 0;
      for (let dz = -1; dz <= 1; dz++) {
        for (let dx = -1; dx <= 1; dx++) {
          if (dx === 0 && dz === 0) continue;
          const nix = cix + dx;
          const niz = ciz + dz;
          if (nix < 0 || niz < 0 || nix >= nx || niz >= nz) continue;
          const nIdx = niz * nx + nix;
          if (closed[nIdx] || cost[nIdx] === Infinity) continue;
          const stepLen = dx !== 0 && dz !== 0 ? cell * Math.SQRT2 : cell;
          const cc = cost[nIdx] * (occupied[nIdx] ? ROADS.mergeDiscount : 1);
          const tentative = g[cur] + cc * stepLen;
          if (tentative < g[nIdx]) {
            came[nIdx] = cur;
            g[nIdx] = tentative;
            f[nIdx] = tentative + heur(nix, niz);
            push(nIdx);
          }
        }
      }
    }
    if (start !== goal && came[goal] < 0) return null;
    const out = [];
    let c = goal;
    while (c !== -1) {
      out.push(c);
      if (c === start) break;
      c = came[c];
    }
    out.reverse();
    return out;
  }
  /** Nearest grid cell to a world point that a road can actually sit on (the town's own cell, else a short ring
   *  search outward) — towns sit on lake shores, so their exact cell can be blocked. −1 if nothing open is near. */
  nearestOpenCell(grid, x, z) {
    const { cost, nx, nz, cell, minX, minZ } = grid;
    const ix0 = Math.max(0, Math.min(nx - 1, Math.floor((x - minX) / cell)));
    const iz0 = Math.max(0, Math.min(nz - 1, Math.floor((z - minZ) / cell)));
    if (cost[iz0 * nx + ix0] !== Infinity) return iz0 * nx + ix0;
    for (let r = 1; r <= 12; r++) {
      let best = -1;
      let bestD = Infinity;
      for (let dz = -r; dz <= r; dz++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dz)) !== r) continue;
          const ix = ix0 + dx;
          const iz = iz0 + dz;
          if (ix < 0 || iz < 0 || ix >= nx || iz >= nz) continue;
          const idx = iz * nx + ix;
          if (cost[idx] === Infinity) continue;
          const d = dx * dx + dz * dz;
          if (d < bestD) {
            bestD = d;
            best = idx;
          }
        }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  /** World-space centre of a grid cell. */
  cellCenter(grid, idx) {
    const ix = idx % grid.nx;
    const iz = idx / grid.nx | 0;
    return { x: grid.minX + (ix + 0.5) * grid.cell, z: grid.minZ + (iz + 0.5) * grid.cell };
  }
  /**
   * Line-of-sight simplify: collapse the A* cell staircase into the fewest control points whose straight
   * segments stay clear of lakes — long straight runs that arc around the water, no zig-zag. Crossing a river on
   * a straight is fine (it's bridged); only LAKE water blocks a shortcut. Endpoints are always kept.
   */
  simplifyRoadPath(pts) {
    if (pts.length <= 2) return pts.slice();
    const out = [pts[0]];
    let i = 0;
    while (i < pts.length - 1) {
      let j = pts.length - 1;
      for (; j > i + 1; j--) if (this.segClearOfLakes(pts[i], pts[j])) break;
      out.push(pts[j]);
      i = j;
    }
    return out;
  }
  /** Does the straight segment p→q stay off lake water (sampled every `ROADS.simplifyTol` units)? */
  segClearOfLakes(p, q) {
    const L = Math.hypot(q.x - p.x, q.z - p.z);
    const steps = Math.max(1, Math.ceil(L / ROADS.simplifyTol));
    for (let s = 1; s < steps; s++) {
      const t = s / steps;
      if (this.roadCellBlocked(p.x + (q.x - p.x) * t, p.z + (q.z - p.z) * t)) return false;
    }
    return true;
  }
  /** Resample a sparse control polyline to ~`ROADS.resample` spacing so the road MESH has smooth, evenly-spaced
   *  cross-sections that drape the terrain (the mesh uses each point as one cross-section). Endpoints preserved. */
  resampleRoad(pts) {
    if (pts.length < 2) return pts.slice();
    const out = [{ x: pts[0].x, z: pts[0].z }];
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1];
      const b2 = pts[i];
      const L = Math.hypot(b2.x - a.x, b2.z - a.z);
      const segs = Math.max(1, Math.round(L / ROADS.resample));
      for (let k = 1; k <= segs; k++) {
        const t = k / segs;
        out.push({ x: a.x + (b2.x - a.x) * t, z: a.z + (b2.z - a.z) * t });
      }
    }
    return out;
  }
  /**
   * Laplacian smoothing of a road's INTERIOR points — relax each toward the average of its neighbours a couple
   * passes, for gentle, polished bends where the simplified path turns around a lake. A point is NEVER relaxed
   * onto water OR a sub-water lake shelf (that would re-drape the deck at the waterline), and the endpoints stay
   * pinned to their towns. Cheap, one-time at world build.
   */
  smoothRoad(pts) {
    for (let pass = 0; pass < ROADS.smoothPasses; pass++) {
      for (let i = 1; i < pts.length - 1; i++) {
        const cx = (pts[i - 1].x + pts[i].x + pts[i + 1].x) / 3;
        const cz = (pts[i - 1].z + pts[i].z + pts[i + 1].z) / 3;
        if (this.roadPointOk(cx, cz)) pts[i] = { x: cx, z: cz };
      }
    }
  }
  /**
   * Is (x, z) safe to drape a road on? Off all water AND up on the bank — above any nearby lake's surface by
   * ROADS.shoreClear, never on the sub-water shore shelf (carved below the water plane), which would sit the
   * deck at/under the waterline. Used by the smoothing pass; the dodge does the equivalent against its own lake.
   */
  roadPointOk(x, z) {
    if (this.isOverWater(x, z)) return false;
    const g = this.groundHeightAt(x, z);
    for (const lake of this.lakes) {
      const dx = x - lake.x;
      const dz = z - lake.z;
      const reach = lake.r * 2.5 + WORLD3D.lakeBankWidth + WORLD3D.lakeBlendWidth;
      if (dx * dx + dz * dz > reach * reach) continue;
      if (g < lake.waterLevel + ROADS.shoreClear) return false;
    }
    return true;
  }
  // --- Base terrain ------------------------------------------------------------
  /**
   * Bake the smooth base-terrain noise (`baseHeightNoise`) into a grid covering the whole world rectangle,
   * once, in the ctor. The cell is `WORLD3D.baseGridCell` world-units (≈half the finest mesh segment), per
   * axis so a 'bounds'-fit rectangle (sizeX ≠ sizeZ) covers without skew. This is ONE noise sweep — the same
   * cost as one existing terrain pass — after which every `baseHeight` query is an O(1) bilinear sample.
   */
  buildBaseGrid() {
    const cell = Math.max(1, WORLD3D.baseGridCell);
    const nx = Math.max(2, Math.ceil(this.sizeX / cell) + 1);
    const nz = Math.max(2, Math.ceil(this.sizeZ / cell) + 1);
    this.bgNx = nx;
    this.bgNz = nz;
    this.bgMinX = -this.sizeX / 2;
    this.bgMinZ = -this.sizeZ / 2;
    this.bgCellX = this.sizeX / (nx - 1);
    this.bgCellZ = this.sizeZ / (nz - 1);
    const grid = new Float32Array(nx * nz);
    for (let iz = 0; iz < nz; iz++) {
      const wz = this.bgMinZ + iz * this.bgCellZ;
      for (let ix = 0; ix < nx; ix++) {
        const wx = this.bgMinX + ix * this.bgCellX;
        grid[iz * nx + ix] = this.baseHeightNoise(wx, wz);
      }
    }
    this.baseGrid = this.profile.soften ? this.creep(grid, this.profile.soften) : grid;
  }
  /**
   * Hillslope diffusion (soil creep): over geological time loose ground slides downhill at a rate set by the
   * slope, which is the heat equation run on the heightfield. It rounds knife-edge crests and spikes first and
   * leaves broad landforms alone. `radius` = how far material has crept, in world units. Profiles without
   * `soften` never get here, so their maps are untouched.
   */
  creep(h, radius) {
    const nx = this.bgNx;
    const nz = this.bgNz;
    const kx = 0.2 / Math.max(1, (this.bgCellX / this.bgCellZ) ** 2);
    const kz = 0.2 / Math.max(1, (this.bgCellZ / this.bgCellX) ** 2);
    const passes = Math.ceil(radius * radius / (2 * 0.2 * this.bgCellX * this.bgCellZ));
    let from = h;
    let to = new Float32Array(h.length);
    for (let p = 0; p < passes; p++) {
      for (let j = 0, i = 0; j < nz; j++) {
        const up = j > 0 ? -nx : 0;
        const dn = j < nz - 1 ? nx : 0;
        for (let k = 0; k < nx; k++, i++) {
          const lf = k > 0 ? -1 : 0;
          const rt = k < nx - 1 ? 1 : 0;
          to[i] = from[i] + kx * (from[i + lf] + from[i + rt] - 2 * from[i]) + kz * (from[i + up] + from[i + dn] - 2 * from[i]);
        }
      }
      [from, to] = [to, from];
    }
    return from;
  }
  /**
   * Base terrain height (no carves) at world (x, z): a bilinear sample of the precomputed `baseGrid` (built
   * in the ctor before any consumer). Clamps to the grid edge — out-of-bounds reads the nearest cell, never
   * extrapolates (safe: every sweep samples within [-size/2, +size/2], and the province falloff that owns
   * the rim runs later in groundHeightAt and is LOWER-only). Falls back to the exact noise pre-bake (a safety
   * net only — the invariant is the grid exists first). `groundHeightAt` carves lakes/rivers/etc. on top.
   */
  baseHeight(x, z) {
    const g = this.baseGrid;
    if (!g) return this.baseHeightNoise(x, z);
    const nx = this.bgNx;
    const fx = (x - this.bgMinX) / this.bgCellX;
    const fz = (z - this.bgMinZ) / this.bgCellZ;
    const ix = Math.max(0, Math.min(nx - 2, Math.floor(fx)));
    const iz = Math.max(0, Math.min(this.bgNz - 2, Math.floor(fz)));
    const tx = Math.max(0, Math.min(1, fx - ix));
    const tz = Math.max(0, Math.min(1, fz - iz));
    const a = g[iz * nx + ix];
    const b2 = g[iz * nx + ix + 1];
    const c = g[(iz + 1) * nx + ix];
    const d = g[(iz + 1) * nx + ix + 1];
    return (a * (1 - tx) + b2 * tx) * (1 - tz) + (c * (1 - tx) + d * tx) * tz;
  }
  /**
   * Pure base terrain noise (no lakes) at world (x, z) — Track A1's seeded noise, and the determinism source
   * of truth that fills `baseGrid`. Boreal-Shield recipe: domain-warp the coords (winding ridgelines), sample
   * a low-relief FBM for the rolling base, add a ridged layer above a threshold for granite outcrops, then
   * compress sub-waterline dips into flatter muskeg basins. Pure + deterministic.
   */
  baseHeightNoise(x, z) {
    const p = this.profile;
    const [wx, wz] = this.noise.warp(x, z, p.warpStrength, p.warpFrequency);
    let h = this.noise.fbm(wx, wz, this.baseFbm) * p.baseAmplitude;
    const ridge = this.noise.ridged(wx, wz, this.ridgeFbm);
    if (ridge > p.ridgeThreshold) {
      const t = (ridge - p.ridgeThreshold) / (1 - p.ridgeThreshold);
      h += t * t * p.ridgeAmplitude;
    }
    if (this.mountainFbm) {
      const r = this.noise.ridged(wx, wz, this.mountainFbm);
      h += Math.pow(r, p.mountainExponent ?? 2) * p.mountainAmplitude;
    }
    if (h < 0) h *= 1 - p.lowlandFlatten;
    for (const u of this.uplands) {
      const d = Math.hypot(x - u.x, z - u.z);
      if (d >= u.r) continue;
      const t = 1 - d / u.r;
      const s = t * t * (3 - 2 * t);
      const ridge2 = this.noise.ridged(wx, wz, this.ridgeFbm);
      h += u.height * s * (1 + ridge2 * 0.18);
    }
    for (const hp of this.heightPatches) {
      const hh = hp.sample(x, z);
      if (hh === 0) continue;
      const ridge2 = this.noise.ridged(wx, wz, this.ridgeFbm);
      h += hh * (1 + ridge2 * 0.12);
    }
    if (this.authoredTerrain) h += this.authoredTerrain.sample(x, z);
    return h;
  }
  /**
   * Build a load-time AuthoredField from a region's painted brush dabs (terrain or foliage), projecting
   * each lat/lon to world XZ and its real km radius to units. Returns null when nothing is authored, so
   * the per-frame samplers can short-circuit. Pure + rng-free (the determinism invariant).
   */
  buildAuthoredField(dabs, amp) {
    if (!dabs || !dabs.length) return null;
    const proj = dabs.map((d) => {
      const p = this.project(d.lat, d.lon);
      return { x: p.x, z: p.z, r: d.radiusKm * this.uPerKm, amp: amp(d) };
    });
    return new AuthoredField(this.sizeX, this.sizeZ, proj);
  }
  /**
   * Tree-density multiplier from the hand-painted foliage layer (map editor): max(0, 1 + field), so a
   * painted dab of +1 doubles trees there and −1 clears them. 1 everywhere when nothing is authored.
   * Game's forest scatter multiplies the biome density by this (alongside the clearing factor).
   */
  authoredFoliageMul(x, z) {
    if (!this.authoredFoliage) return 1;
    return Math.max(0, 1 + this.authoredFoliage.sample(x, z));
  }
  // --- Ground (base + carved lake basins) -------------------------------------
  /**
   * Ground surface Y at world (x, z): the base terrain with each nearby lake's bowl
   * carved in. The bowl is a smoothstep profile — lakebed → shore shelf → raised
   * bank → blend back to terrain — so the water plane always sits inside a visible
   * depression. Lakes are far apart (non-overlapping basins); the lerp accumulation
   * is a no-op outside a lake's influence radius.
   */
  groundHeightAt(x, z) {
    return this.shapedHeight(x, z, true);
  }
  /** The ground with or without the bridge valleys' built-up banks (biomes judge elevation without them, so a
   *  raised bank keeps the forest or fields it had instead of turning to bare rock). */
  shapedHeight(x, z, valleys) {
    if (this.raster) {
      const g = this.surveyedHeight(this.raster, x, z);
      return this.applyPadLevels(x, z, valleys ? this.applyBridgeValleys(x, z, g) : g);
    }
    let h = this.baseHeight(x, z);
    let nearLakeSigned = Infinity;
    for (const lake of this.lakes) {
      const dx = x - lake.x;
      const dz = z - lake.z;
      const d = Math.hypot(dx, dz);
      if (d > lake.r * 2.5 + WORLD3D.lakeBankWidth + WORLD3D.lakeBlendWidth) continue;
      const rAt = this.lakeRadius(lake, Math.atan2(dz, dx));
      const sd = d - rAt;
      if (sd < nearLakeSigned) nearLakeSigned = sd;
      const w2 = basinWeight(d, rAt);
      if (w2 <= 0) continue;
      h = lerp2(h, basinProfile(d, lake, rAt), w2);
    }
    const rv = this.nearestRiver(x, z);
    if (rv) {
      let w2 = channelWeight(rv.d, rv.river.width);
      if (w2 > 0 && nearLakeSigned < STREAM.mouthBlend) {
        w2 *= smoothstep2((nearLakeSigned + 2) / (STREAM.mouthBlend + 2));
      }
      if (w2 > 0) h = lerp2(h, channelProfile(rv.d, rv.river.width, rv.surf), w2);
    }
    if (valleys) h = this.applyBridgeValleys(x, z, h);
    h = this.applyPadLevels(x, z, h);
    return this.applyOutlineFalloff(x, z, h);
  }
  /** Surveyed ground plus the knolls and hollows a 20 m survey can't see. They only ever raise dry land, and fade
   *  out at the shore, so the real waterline stays exactly where it is. */
  surveyedHeight(raster, x, z) {
    const h = raster.height(x, z);
    const shore = raster.shore(x, z);
    if (shore <= 6) return h;
    const w2 = Math.min(1, (shore - 6) / 40) * (1 - 0.85 * raster.built(x, z)) * (1 - 0.8 * raster.wetland(x, z));
    const n = this.noise.fbm(x, z, SURVEY_DETAIL);
    return h + w2 * (SURVEY_KNOLLS * Math.max(0, n + 0.25) + (this.hasSnow ? this.crags(raster, x, z) : 0));
  }
  /** Ribs, gullies and ledges on steep mountainsides, too fine for the baked grid. Made here from noise, so they cost
   *  nothing to download; zero on gentle ground. */
  crags(raster, x, z) {
    const [lo, hi] = MOUNTAIN.cragSlope;
    let w2 = smoothstep2((raster.steepness(x, z) - lo) / (hi - lo));
    if (w2 > 0) w2 *= 1 - Math.min(1, raster.built(x, z) * 5);
    if (w2 > 0) w2 *= 1 - this.cityAt(x, z);
    if (w2 <= 0) return 0;
    let h = 0;
    for (let k = 0; k < MOUNTAIN.crag.length; k++) {
      const f = 1 / MOUNTAIN.cragWave[k];
      const n = this.noise.simplex(x * f + k * 31.7, z * f - k * 17.3);
      h += MOUNTAIN.crag[k] * (1 - Math.abs(n)) ** 2;
    }
    return h * w2;
  }
  /**
   * Level the ground toward each registered base-pad height within its grade radius (see setPadLevels), so a
   * flat helipad slab sits flush on flat ground. Fully flat inside `gradeFlatInner·r`, then a smooth (smootherstep)
   * blend back to natural terrain at the rim. A no-op outside every pad's reach, or when no pads are registered.
   */
  applyPadLevels(x, z, h) {
    if (this.padLevels.length === 0) return h;
    for (const p of this.padLevels) {
      const d2 = (x - p.x) * (x - p.x) + (z - p.z) * (z - p.z);
      if (d2 >= p.r * p.r) continue;
      const d = Math.sqrt(d2);
      const inner = p.r * HELIPAD.gradeFlatInner;
      const t = d <= inner ? 0 : (d - inner) / (p.r - inner);
      const w2 = 1 - smootherstep(t);
      h = h + (p.level - h) * w2;
    }
    return h;
  }
  /**
   * Raise the banks of every bridge valley at (x, z) to road level (see setBridgeValleys). The bluff climbs with the
   * distance from the nearest shoreline, so it follows every river bend and leaves the beach, the water and the
   * fly-under opening alone. Raise-only; overlapping valleys take the higher target, so they merge.
   */
  applyBridgeValleys(x, z, h) {
    let target = h;
    const v = BRIDGE.valley;
    for (const b2 of this.bridgeValleys) {
      const dx = x - b2.cx;
      const dz = z - b2.cz;
      const along = Math.abs(dx * b2.ax + dz * b2.az) - v.alongHalf;
      const across = Math.abs(dx * b2.az - dz * b2.ax) - (BRIDGE.span / 2 + v.approach);
      if (along >= v.alongTaper || across >= v.acrossTaper || b2.top <= h) continue;
      let rise = (1 - smootherstep(along / v.alongTaper)) * (1 - smootherstep(across / v.acrossTaper));
      if (this.raster) rise *= smootherstep((this.raster.shore(x, z) - v.beach) / v.wall);
      for (const r of b2.water) {
        if (rise <= 0) break;
        rise *= smootherstep((distToPath(x, z, r.pts) - r.width - v.beach) / v.wall);
      }
      for (const l of b2.lakes) {
        if (rise <= 0) break;
        const lx = x - l.x;
        const lz = z - l.z;
        rise *= smootherstep((Math.hypot(lx, lz) - this.lakeRadius(l, Math.atan2(lz, lx)) - v.beach) / v.wall);
      }
      target = Math.max(target, lerp2(h, b2.top, rise));
    }
    return target;
  }
  /**
   * PROVINCE-OUTLINE MASK (Slice 2 — bounds-fit maps only): lower the ground toward `offProvinceLevel`
   * across a blend band straddling the projected outline, so the visible land edge traces the real province
   * instead of filling the rectangle. LOWER-ONLY (Math.min) so it never fights the lake basin carve or a
   * bridge raise — whichever is lower wins, giving a smooth transition, never a notch. The smoothstep puts
   * the half-lowered point exactly ON the outline, fully lowered one band past it (beyond = off-province
   * lowland; the distance fog swallows it — no ocean, no cliff, no hard flight wall). `flightFloorAt` reads
   * `groundHeightAt`, so the altitude band follows automatically. GATED on `fit:'bounds'` → square/procedural
   * maps are a no-op (byte-identical). Called last in `groundHeightAt` (after lakes/river/bridges).
   */
  applyOutlineFalloff(x, z, h) {
    if (!this.geo || this.geo.fit !== "bounds") return h;
    const band = MAPGEO.outlineBlendBand;
    const low = MAPGEO.offProvinceLevel;
    const sd = this.insideProvince(x, z);
    if (sd <= -band) return h;
    if (sd >= band) return Math.min(h, low);
    const t = (sd + band) / (2 * band);
    return Math.min(h, lerp2(h, low, smoothstep2(t)));
  }
  // --- Water -------------------------------------------------------------------
  /**
   * Water-surface Y if (x, z) lies on water, else null — a lake's flat plane, or a
   * stream's locally-interpolated surface. Generalized for A4 so scoop/flight-floor
   * work over rivers exactly as over lakes (the keystone signature is unchanged).
   */
  waterLevelAt(x, z) {
    const lake = this.lakeAt(x, z);
    if (lake) return lake.waterLevel;
    const rv = this.nearestRiver(x, z);
    return rv && rv.d <= rv.river.width ? rv.surf : null;
  }
  isOverWater(x, z) {
    return this.waterLevelAt(x, z) !== null;
  }
  /** The lake whose (irregular) water disc covers (x, z), or null. */
  lakeAt(x, z) {
    if (this.raster) {
      const l = this.raster.lakeOver(x, z);
      return l && this.rasterLake(l);
    }
    for (const lake of this.lakes) {
      const dx = x - lake.x;
      const dz = z - lake.z;
      const d = Math.hypot(dx, dz);
      if (d > lake.r * 2.5) continue;
      if (d <= this.lakeRadius(lake, Math.atan2(dz, dx))) return lake;
    }
    return null;
  }
  /**
   * Water-surface Y scoopable from (x, z) with a horizontal tolerance `reach`, else null. A direct hit
   * (over a lake/river) returns its surface exactly like `waterLevelAt`; otherwise a lake whose irregular
   * shoreline is within `reach` of (x, z) still counts (its flat `waterLevel`). The slung bucket reads this
   * so a swung / tipped-over bucket that drifts a little past the exact waterline still fills — "looks like
   * it's in the lake" == "it scoops". `reach <= 0` is identical to `waterLevelAt`. O(lakes), like `lakeAt`.
   */
  scoopWaterAt(x, z, reach) {
    const direct = this.waterLevelAt(x, z);
    if (direct !== null) return direct;
    if (reach <= 0) return null;
    if (this.raster) return this.raster.shore(x, z) <= reach ? this.raster.nearLake(x, z)?.level ?? null : null;
    for (const lake of this.lakes) {
      const dx = x - lake.x;
      const dz = z - lake.z;
      const d = Math.hypot(dx, dz);
      if (d > lake.r * 2.5 + reach) continue;
      if (d - this.lakeRadius(lake, Math.atan2(dz, dx)) <= reach) return lake.waterLevel;
    }
    return null;
  }
  /**
   * Signed distance (world units) to the nearest lake's shoreline: negative inside
   * the water, positive on land. Approximated along the radial to each center, which
   * is exact for the star-convex lake boundaries. Used by biomes for the shore band.
   */
  distanceToWater(x, z) {
    if (this.raster) return this.raster.shore(x, z);
    let min = Infinity;
    for (const lake of this.lakes) {
      const dx = x - lake.x;
      const dz = z - lake.z;
      const d = Math.hypot(dx, dz);
      if (d > lake.r * 2.5 + 60) continue;
      min = Math.min(min, d - this.lakeRadius(lake, Math.atan2(dz, dx)));
    }
    const rv = this.nearestRiver(x, z);
    if (rv) min = Math.min(min, rv.d - rv.river.width);
    return min;
  }
  // --- Flight floor ------------------------------------------------------------
  /**
   * Minimum heli altitude at (x, z) — the surface the AGL band rides. Over water it
   * sits a small scoopClearance above the flat surface (so a full descent dips the
   * slung bucket under); on land it sits a small groundClearance above the ground, so
   * you can SET DOWN ANYWHERE on open ground and the craft is never auto-lifted to clear
   * terrain. The trees are an obstacle the rotor crashes into (CRASH), NOT a floor that
   * elevators you over them. HelicopterSim adds the [minClearance, maxClearance] band on top.
   */
  flightFloorAt(x, z) {
    const wl = this.waterLevelAt(x, z);
    if (wl !== null) return wl + FLIGHT.scoopClearance;
    return this.groundHeightAt(x, z) + FLIGHT.groundClearance;
  }
  // --- Slope -------------------------------------------------------------------
  /** Gradient magnitude of the ground at (x, z) — central differences. */
  slopeAt(x, z) {
    const e = 1;
    const dx = (this.groundHeightAt(x + e, z) - this.groundHeightAt(x - e, z)) / (2 * e);
    const dz = (this.groundHeightAt(x, z + e) - this.groundHeightAt(x, z - e)) / (2 * e);
    return Math.hypot(dx, dz);
  }
  /**
   * Distance from world (x, z) to the nearest road CENTRELINE (units), or Infinity when there are
   * no roads. Pure point-to-segment geometry over the road polylines — lets placement code keep
   * pads/LZs off the carriageway (a road's painted half-width is `RoadRuntime.width`). Cheap: the
   * MST has only a handful of short, coarsely-resampled roads.
   */
  distanceToRoad(x, z) {
    let best = Infinity;
    for (const road of this.roads) {
      const pts = road.pts;
      for (let i = 1; i < pts.length; i++) {
        const ax = pts[i - 1].x;
        const az = pts[i - 1].z;
        const dx = pts[i].x - ax;
        const dz = pts[i].z - az;
        const len2 = dx * dx + dz * dz || 1;
        let t = ((x - ax) * dx + (z - az) * dz) / len2;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = Math.hypot(x - (ax + dx * t), z - (az + dz * t));
        if (d < best) best = d;
      }
    }
    return best;
  }
  /**
   * Register the centres that get a cleared yard (where buildings actually stand). Set by
   * `Game` from the resolved structure plan, so empty named-but-unbuilt community sites don't
   * grow phantom clearings in the forest. Falls back to all communities until set.
   */
  setClearings(centers) {
    this.clearingCenters = centers.slice();
  }
  /**
   * Forest-clearing weight in 0..1: 1 out in the open bush, falling to 0 inside a registered
   * cleared patch so trees thin out where people live (a hamlet shouldn't be boxes buried in
   * forest) AND where the heli must touch down (a crew LZ — a NARROW patch via a per-centre
   * `radius`). Each centre clears fully within `radius * yardInner`, then feathers up to 1 at
   * its rim for a natural edge; a centre with no `radius` falls back to the hamlet `yardRadius`.
   * Returns the MIN over all centres (any patch clears). The yard decal in `meshes/clearing.ts`
   * uses the same radii so the dirt and the cleared trees line up.
   */
  clearingFactor(x, z) {
    let k = 1;
    const centers = this.clearingCenters ?? this.communities;
    for (const c of centers) {
      const r = c.radius ?? COMMUNITIES.yardRadius;
      const d2 = (c.x - x) * (c.x - x) + (c.z - z) * (c.z - z);
      if (d2 >= r * r) continue;
      const inner = r * COMMUNITIES.yardInner;
      const d = Math.sqrt(d2);
      const t = d <= inner ? 0 : (d - inner) / (r - inner);
      const w2 = t * t * (3 - 2 * t);
      if (w2 < k) k = w2;
    }
    return this.raster && this.builtOver(this.raster, x, z) ? 0 : k;
  }
  /** Is a real road or building here (with a margin)? Read from coarse masks stamped once, on first use. */
  builtOver(raster, x, z) {
    if (!this.rasterClear) {
      const whole = new ClearMask(0, 0, raster.half, raster.half > 9e3 ? 12 : 6);
      const town2 = raster.city && new ClearMask(raster.city.x, raster.city.z, raster.city.half, 6);
      this.rasterClear = town2 ? [town2, whole] : [whole];
      const stamp = (px, pz, r) => (town2?.covers(px, pz) ? town2 : whole).stamp(px, pz, r);
      for (const road of this.roads) {
        for (let i = 1; i < road.pts.length; i++) {
          const [a, b2] = [road.pts[i - 1], road.pts[i]];
          const steps = Math.ceil(Math.hypot(b2.x - a.x, b2.z - a.z) / 4) || 1;
          for (let k = 0; k <= steps; k++) stamp(a.x + (b2.x - a.x) * k / steps, a.z + (b2.z - a.z) * k / steps, road.width + 2.5);
        }
      }
      for (const [bx, bz, len] of raster.buildings) stamp(bx, bz, len / 2 + 3);
      for (const b2 of getCity(this.region.id)?.buildings ?? []) stamp(b2.x, b2.z, Math.min(60, b2.r * 0.8) + 1);
    }
    return this.rasterClear.find((m2) => m2.covers(x, z))?.at(x, z) ?? false;
  }
};
var ClearMask = class {
  constructor(x, z, half, cell) {
    this.x = x;
    this.z = z;
    this.half = half;
    this.cell = cell;
    this.n = Math.ceil(half * 2 / cell);
    this.on = new Uint8Array(this.n * this.n);
  }
  covers(x, z) {
    return Math.abs(x - this.x) < this.half && Math.abs(z - this.z) < this.half;
  }
  stamp(x, z, r) {
    const c = (v) => Math.max(0, Math.min(this.n - 1, Math.floor((v + this.half) / this.cell)));
    for (let j = c(z - this.z - r); j <= c(z - this.z + r); j++) for (let i = c(x - this.x - r); i <= c(x - this.x + r); i++) this.on[j * this.n + i] = 1;
  }
  at(x, z) {
    return this.on[Math.floor((z - this.z + this.half) / this.cell) * this.n + Math.floor((x - this.x + this.half) / this.cell)] === 1;
  }
};
var SURVEY_DETAIL = { octaves: 3, frequency: 0.011, lacunarity: 2.3, gain: 0.45 };
var SURVEY_KNOLLS = 5;
var KM_PER_DEG_LAT = 111.32;
var DEG2RAD = Math.PI / 180;
var LAKE_OUTLINE_SAMPLES = 128;
function rayHitSeg(ox, oz, dx, dz, ax, az, bx, bz) {
  const ex = bx - ax;
  const ez = bz - az;
  const det = ex * dz - ez * dx;
  if (Math.abs(det) < 1e-9) return -1;
  const wx = ax - ox;
  const wz = az - oz;
  const t = (ex * wz - ez * wx) / det;
  const u = (dx * wz - dz * wx) / det;
  if (u < -1e-6 || u > 1 + 1e-6 || t < 0) return -1;
  return t;
}
function buildLakeLUT(cx, cz, verts, samples) {
  const lut = new Array(samples).fill(0);
  for (let s = 0; s < samples; s++) {
    const a = s / samples * Math.PI * 2;
    const dx = Math.cos(a);
    const dz = Math.sin(a);
    let best = Infinity;
    for (let i = 0; i < verts.length; i++) {
      const A = verts[i];
      const B = verts[(i + 1) % verts.length];
      const t = rayHitSeg(cx, cz, dx, dz, A.x, A.z, B.x, B.z);
      if (t >= 0 && t < best) best = t;
    }
    lut[s] = Number.isFinite(best) ? best : 0;
  }
  for (let s = 0; s < samples; s++) {
    if (lut[s] > 0) continue;
    for (let step = 1; step < samples; step++) {
      const a = lut[(s - step + samples) % samples];
      const b2 = lut[(s + step) % samples];
      if (a > 0 || b2 > 0) {
        lut[s] = Math.max(a, b2);
        break;
      }
    }
  }
  smoothLakeLUT(lut, LAKE_SHAPE.outlineSmoothPasses);
  return lut;
}
function smoothLakeLUT(lut, passes) {
  const n = lut.length;
  if (passes <= 0 || n < 3) return;
  for (let p = 0; p < passes; p++) {
    const src = lut.slice();
    for (let s = 0; s < n; s++) {
      const a = src[(s - 1 + n) % n];
      const b2 = src[s];
      const c = src[(s + 1) % n];
      lut[s] = (a + 2 * b2 + c) * 0.25;
    }
  }
}
function bearingToElongAngle(bearingDeg) {
  const b2 = bearingDeg * DEG2RAD;
  return Math.atan2(-Math.cos(b2), Math.sin(b2));
}
function namedLakeShape(elong, elongAngle, idx) {
  const harmonics = [];
  for (let i = 0; i < LAKE_SHAPE.harmonics; i++) {
    const t = idx * 1.37 + i * 2.11 + 0.5;
    harmonics.push({
      k: 2 + (idx + i) % 3,
      // 2..4 lobes
      amp: LAKE_SHAPE.harmonicAmp * (0.55 + 0.45 * Math.abs(Math.sin(t * 1.7))),
      phase: t * 2.399 % (Math.PI * 2)
    });
  }
  return { elong: Math.max(1, elong), elongAngle, harmonics };
}
function resolveGeo(region) {
  if (region.geo) return region.geo;
  const anchors = region.anchors;
  if (!anchors?.length) return null;
  let latMin = Infinity;
  let latMax = -Infinity;
  let lonMin = Infinity;
  let lonMax = -Infinity;
  for (const a of anchors) {
    latMin = Math.min(latMin, a.lat);
    latMax = Math.max(latMax, a.lat);
    lonMin = Math.min(lonMin, a.lon);
    lonMax = Math.max(lonMax, a.lon);
  }
  const padLat = (latMax - latMin) * 0.1 || 0.1;
  const padLon = (lonMax - lonMin) * 0.1 || 0.1;
  latMin -= padLat;
  latMax += padLat;
  lonMin -= padLon;
  lonMax += padLon;
  return {
    latMin,
    latMax,
    lonMin,
    lonMax,
    outline: [
      { lat: latMin, lon: lonMin },
      { lat: latMin, lon: lonMax },
      { lat: latMax, lon: lonMax },
      { lat: latMax, lon: lonMin }
    ]
  };
}
function placer(geo, f) {
  const flat = (lat, lon) => ({
    x: ((lon - f.lonCenter) * KM_PER_DEG_LAT * Math.cos(lat * DEG2RAD) - f.offsetXKm) * f.uPerKm,
    z: (-(lat - f.latCenter) * KM_PER_DEG_LAT - f.offsetZKm) * f.uPerKm
  });
  const unflat = (x, z) => {
    const lat = f.latCenter - (z / f.uPerKm + f.offsetZKm) / KM_PER_DEG_LAT;
    return { lat, lon: f.lonCenter + (x / f.uPerKm + f.offsetXKm) / (KM_PER_DEG_LAT * Math.cos(lat * DEG2RAD)) };
  };
  const city2 = geo?.city;
  if (!city2 || !f.city) return { toWorld: flat, toLatLon: unflat, parted: () => 0 };
  const { x: cx, z: cz } = f.city;
  const perLat = KM_PER_DEG_LAT * MAPGEO.realUnitsPerKm;
  const perLon = perLat * Math.cos(city2.lat * DEG2RAD);
  const { push, width, fade } = city2.rift;
  const line = city2.rift.line.map(([lat, lon]) => flat(lat, lon));
  const moved = (x, z) => {
    const north = f.latCenter - (z / f.uPerKm + f.offsetZKm) / KM_PER_DEG_LAT;
    const along = smoothstep2((fade[1] - north) / (fade[1] - fade[0]));
    return along > 0 ? along * across(x, z) : 0;
  };
  const across = (x, z) => {
    let near = Infinity;
    let west = 0;
    for (let i = 1; i < line.length; i++) {
      const [a, b2] = [line[i - 1], line[i]];
      const d = pointToSegDist2(x, z, a.x, a.z, b2.x, b2.z);
      if (d >= near) continue;
      near = d;
      west = (b2.x - a.x) * (z - a.z) - (b2.z - a.z) * (x - a.x) < 0 ? 1 : -1;
    }
    return smoothstep2((west * Math.sqrt(near) + width) / (2 * width));
  };
  const share = (x, z) => {
    let [lo, hi] = [0, 1];
    for (let i = 0; i < 18; i++) {
      const k = (lo + hi) / 2;
      if (moved(x - push[0] * k, z - push[1] * k) > k) lo = k;
      else hi = k;
    }
    return lo;
  };
  return {
    toWorld: (lat, lon) => {
      const [ex, ez] = [(lon - city2.lon) * perLon, -(lat - city2.lat) * perLat];
      if (Math.abs(ex) <= city2.half && Math.abs(ez) <= city2.half) return { x: cx + ex, z: cz + ez };
      const p = flat(lat, lon);
      const k = moved(p.x, p.z);
      return { x: p.x + push[0] * k, z: p.z + push[1] * k };
    },
    toLatLon: (x, z) => {
      const [dx, dz] = [x - cx, z - cz];
      if (Math.abs(dx) <= city2.half && Math.abs(dz) <= city2.half) return { lat: city2.lat - dz / perLat, lon: city2.lon + dx / perLon };
      const k = share(x, z);
      return unflat(x - push[0] * k, z - push[1] * k);
    },
    parted: (x, z) => {
      const k = share(x, z);
      const a = across(x - push[0] * k, z - push[1] * k);
      return Math.min(a, 1 - a) * Math.hypot(push[0], push[1]);
    }
  };
}
function computeWorldFrame(geo) {
  if (!geo) {
    return { latCenter: 0, lonCenter: 0, uPerKm: 1, sizeX: WORLD3D.size, sizeZ: WORLD3D.size, offsetXKm: 0, offsetZKm: 0, city: null };
  }
  const latCenter = (geo.latMin + geo.latMax) / 2;
  const lonCenter = (geo.lonMin + geo.lonMax) / 2;
  if (geo.fit !== "bounds") {
    const uPerKm2 = WORLD3D.size * MAPGEO.fill / ((geo.latMax - geo.latMin) * KM_PER_DEG_LAT);
    return { latCenter, lonCenter, uPerKm: uPerKm2, sizeX: WORLD3D.size, sizeZ: WORLD3D.size, offsetXKm: 0, offsetZKm: 0, city: null };
  }
  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;
  for (const c of geo.outline) {
    const zKm = -(c.lat - latCenter) * KM_PER_DEG_LAT;
    const xKm = (c.lon - lonCenter) * KM_PER_DEG_LAT * Math.cos(c.lat * DEG2RAD);
    if (xKm < minX) minX = xKm;
    if (xKm > maxX) maxX = xKm;
    if (zKm < minZ) minZ = zKm;
    if (zKm > maxZ) maxZ = zKm;
  }
  const widthKm = Math.max(1e-3, maxX - minX);
  const heightKm = Math.max(1e-3, maxZ - minZ);
  let uPerKm = geo.mapKm ? geo.mapKm * MAPGEO.realUnitsPerKm / Math.max(widthKm, heightKm) : MAPGEO.unitsPerKm;
  const longest = Math.max(widthKm, heightKm) * uPerKm;
  if (geo.mapKm) {
  } else if (longest > MAPGEO.worldSizeMax) uPerKm *= MAPGEO.worldSizeMax / longest;
  else if (longest < MAPGEO.worldSizeMin) uPerKm *= MAPGEO.worldSizeMin / longest;
  if (geo.city) {
    const c = placer(null, { latCenter, lonCenter, uPerKm, offsetXKm: 0, offsetZKm: 0, city: null }).toWorld(geo.city.lat, geo.city.lon);
    c.x += geo.city.shift[0];
    c.z += geo.city.shift[1];
    const ring2 = borderOf(geo, placer(geo, { latCenter, lonCenter, uPerKm, offsetXKm: 0, offsetZKm: 0, city: c }), c);
    const [xs, zs] = [ring2.map((p) => p.x), ring2.map((p) => p.z)];
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const [mx, mz] = [(x0 + x1) / 2, (z0 + z1) / 2];
    return { latCenter, lonCenter, uPerKm, sizeX: x1 - x0, sizeZ: z1 - z0, offsetXKm: mx / uPerKm, offsetZKm: mz / uPerKm, city: { x: c.x - mx, z: c.z - mz } };
  }
  return {
    city: null,
    latCenter,
    lonCenter,
    uPerKm,
    sizeX: widthKm * uPerKm,
    sizeZ: heightKm * uPerKm,
    offsetXKm: (minX + maxX) / 2,
    offsetZKm: (minZ + maxZ) / 2
  };
}
function borderOf(geo, place, city2) {
  if (!geo.city || !city2) return geo.outline.map((c) => place.toWorld(c.lat, c.lon));
  const half = geo.city.half + CITY_VERGE;
  const inSquare = (p) => Math.abs(p.x - city2.x) < half && Math.abs(p.z - city2.z) < half;
  let ring2 = geo.outline.flatMap((a, i) => {
    const b2 = geo.outline[(i + 1) % geo.outline.length];
    const n = Math.min(a.lat, b2.lat) < geo.city.lat + 1 && a.lon < -120 ? 24 : 1;
    return Array.from({ length: n }, (_, k) => place.toWorld(a.lat + (b2.lat - a.lat) * k / n, a.lon + (b2.lon - a.lon) * k / n));
  });
  const start = ring2.findIndex((p) => !inSquare(p));
  ring2 = [...ring2.slice(start), ...ring2.slice(0, start)];
  const first = ring2.findIndex(inSquare);
  if (first < 0) return ring2;
  let last = first;
  ring2.forEach((p, i) => inSquare(p) && (last = i));
  const [from, to] = [ring2[first - 1], ring2[(last + 1) % ring2.length]];
  const corners = [[1, -1], [1, 1], [-1, 1], [-1, -1]].map(([x, z]) => ({ x: city2.x + x * half, z: city2.z + z * half }));
  const within = (p) => {
    let odd = false;
    for (let i = 0, j = ring2.length - 1; i < ring2.length; j = i++) if (ring2[i].z > p.z !== ring2[j].z > p.z && p.x < (ring2[j].x - ring2[i].x) * (p.z - ring2[i].z) / (ring2[j].z - ring2[i].z) + ring2[i].x) odd = !odd;
    return odd;
  };
  const past = corners.filter((c) => !within(c));
  const angle = (p) => Math.atan2(p.z - city2.z, p.x - city2.x);
  const turn = (p) => (angle(p) - angle(from) + 4 * Math.PI) % (2 * Math.PI);
  const ahead = past.sort((a, b2) => turn(a) - turn(b2));
  if (ahead.length && turn(ahead[0]) > turn(to)) ahead.reverse();
  return [...ring2.slice(0, first), ...ahead, ...ring2.slice(last + 1)];
}
var CITY_VERGE = 420;
function basinWeight(d, r) {
  const bankEnd = r + WORLD3D.lakeBankWidth;
  const outer = bankEnd + WORLD3D.lakeBlendWidth;
  if (d <= bankEnd) return 1;
  if (d >= outer) return 0;
  return 1 - smoothstep2((d - bankEnd) / WORLD3D.lakeBlendWidth);
}
function basinProfile(d, lake, r) {
  const wl = lake.waterLevel;
  const bed = wl - WORLD3D.lakeBedDepth;
  const shore = wl - WORLD3D.lakeShoreDrop;
  const bankTop = wl + WORLD3D.lakeBankHeight;
  if (d <= r) {
    return lerp2(bed, shore, smoothstep2(d / r));
  }
  const bankEnd = r + WORLD3D.lakeBankWidth;
  if (d <= bankEnd) {
    return lerp2(shore, bankTop, smoothstep2((d - r) / WORLD3D.lakeBankWidth));
  }
  return bankTop;
}
function channelWeight(d, w2) {
  const bankEnd = w2 + STREAM.bankWidth;
  const outer = bankEnd + STREAM.blendWidth;
  if (d <= bankEnd) return 1;
  if (d >= outer) return 0;
  return 1 - smoothstep2((d - bankEnd) / STREAM.blendWidth);
}
function channelProfile(d, w2, surf) {
  const bed = surf - STREAM.depth;
  const shore = surf - STREAM.shoreDrop;
  const bankTop = surf + STREAM.bankHeight;
  if (d <= w2) return lerp2(bed, shore, smoothstep2(d / w2));
  const bankEnd = w2 + STREAM.bankWidth;
  if (d <= bankEnd) return lerp2(shore, bankTop, smoothstep2((d - w2) / STREAM.bankWidth));
  return bankTop;
}
function distToPath(x, z, pts) {
  let best = Infinity;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1];
    const dx = pts[i].x - a.x;
    const dz = pts[i].z - a.z;
    const t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
    best = Math.min(best, (x - a.x - dx * t) ** 2 + (z - a.z - dz * t) ** 2);
  }
  return Math.sqrt(best);
}
function pointToRiver(x, z, r) {
  let bestD = Infinity;
  let bestLen = 0;
  let bestI = 0;
  let bestU = 0;
  for (let i = 0; i < r.pts.length - 1; i++) {
    const p0 = r.pts[i];
    const p1 = r.pts[i + 1];
    const vx = p1.x - p0.x;
    const vz = p1.z - p0.z;
    const len2 = vx * vx + vz * vz || 1;
    let u = ((x - p0.x) * vx + (z - p0.z) * vz) / len2;
    if (u < 0) u = 0;
    else if (u > 1) u = 1;
    const cx = p0.x + u * vx;
    const cz = p0.z + u * vz;
    const dd = Math.hypot(x - cx, z - cz);
    if (dd < bestD) {
      bestD = dd;
      bestLen = r.cum[i] + u * Math.sqrt(len2);
      bestI = i;
      bestU = u;
    }
  }
  if (r.surf) return { d: bestD, surf: r.surf[bestI] + (r.surf[bestI + 1] - r.surf[bestI]) * bestU };
  const t = bestLen / r.total;
  return { d: bestD, surf: r.surfStart + (r.surfEnd - r.surfStart) * t };
}
function smoothstep2(t) {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * (3 - 2 * c);
}
function pointToSegDist2(px, pz, ax, az, bx, bz) {
  const vx = bx - ax;
  const vz = bz - az;
  const wx = px - ax;
  const wz = pz - az;
  const len2 = vx * vx + vz * vz;
  let t = len2 > 0 ? (wx * vx + wz * vz) / len2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const dx = px - (ax + t * vx);
  const dz = pz - (az + t * vz);
  return dx * dx + dz * dz;
}
function smootherstep(t) {
  const c = t < 0 ? 0 : t > 1 ? 1 : t;
  return c * c * c * (c * (c * 6 - 15) + 10);
}
function lerp2(a, b2, t) {
  return a + (b2 - a) * t;
}
function mulberry322(seed) {
  let s = seed >>> 0;
  return function() {
    s = s + 1831565813 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

// scripts/.t.ts
var w = new World(4242, { regionId: "saskatchewan" });
var b = w.bridgeSites().find((b2) => b2.name.startsWith("Pineh"));
console.log(b);
for (let v = -140; v <= 140; v += 14) {
  const x = b.x + b.az * v, z = b.z - b.ax * v;
  console.log(v, "g", w.groundHeightAt(x, z).toFixed(1), "raster", w.raster.height(x, z).toFixed(1), "shore", w.raster.shore(x, z).toFixed(0), w.raster.nearLake(x, z)?.level);
}
console.log([...w.communities].sort((p, q) => Math.hypot(p.x - b.x, p.z - b.z) - Math.hypot(q.x - b.x, q.z - b.z)).slice(0, 2).map((c) => [c.name, Math.hypot(c.x - b.x, c.z - b.z)]));
var m = 0;
var at;
for (let x = -w.sizeX / 2; x < w.sizeX / 2; x += 40) for (let z = -w.sizeZ / 2; z < w.sizeZ / 2; z += 40) {
  if (!w.isInProvince(x, z)) continue;
  const h = w.groundHeightAt(x, z);
  if (h > m) {
    m = h;
    at = [x, z];
  }
}
console.log("highest in province", m, at);
for (const c of w.communities) console.log(c.name, c.x.toFixed(0), c.z.toFixed(0));
