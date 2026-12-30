import type { GeoFrame, HighwayRoute, MapAnchor, Region } from '../types';

// --- saskatchewan: the whole province in its true proportions, 27 km from south to north ------------------------------
// The same scale as British Columbia (1:45). Towns and highways below are at their real places. The lie of the land, the
// lakes and the rivers come from public map data (scripts/geo/publicData.ts) when the ground is baked: after changing
// anything in this file run `npm run bake:saskatchewan && npm run verify:world -- --update`.

const BASES: readonly MapAnchor[] = [
  { id: 'la-ronge', name: 'La Ronge', kind: 'both', home: true, lat: 55.142, lon: -105.337, blurb: 'The main air-attack base, on the edge of the Shield.' },
  { id: 'prince-albert', name: 'Prince Albert', kind: 'base', urban: true, lat: 53.149, lon: -105.722, blurb: 'Where the farms stop and the forest starts.' },
  { id: 'saskatoon-base', name: 'Saskatoon Airport', kind: 'base', urban: true, lat: 52.36, lon: -106.892, blurb: 'Just north of the bridge city.' },
  { id: 'regina-base', name: 'Regina Airport', kind: 'base', urban: true, lat: 50.55, lon: -104.98, blurb: 'Deep in the southern plains.' },
  { id: 'cypress-hills', name: 'Cypress Hills', kind: 'base', lat: 49.68, lon: -109.42, blurb: 'Pine forest on the highest ground in the province.' },
  { id: 'hudson-bay', name: 'Hudson Bay', kind: 'both', lat: 52.881, lon: -102.406, blurb: 'Between the Pasquia and the Porcupine Hills.' },
  { id: 'meadow-lake', name: 'Meadow Lake', kind: 'both', lat: 54.13, lon: -108.43, blurb: 'Gateway to the north-west lakes.' },
  { id: 'buffalo-narrows', name: 'Buffalo Narrows', kind: 'both', lat: 55.744, lon: -108.367, blurb: 'On the narrows between two great lakes.' },
  { id: 'denare-beach', name: 'Denare Beach', kind: 'both', lat: 54.67, lon: -101.978, blurb: 'A lakeside village near the Manitoba line.' },
  { id: 'southend', name: 'Southend', kind: 'both', lat: 56.33, lon: -103.377, blurb: 'The south end of Reindeer Lake.' },
  { id: 'points-north', name: 'Points North', kind: 'base', lat: 58.27, lon: -104.08, blurb: 'A gravel strip where the road runs out.' },
  { id: 'stony-rapids', name: 'Stony Rapids', kind: 'both', lat: 59.26, lon: -105.84, blurb: 'The far north, on the Fond du Lac River.' },
];

const town = (id: string, name: string, lat: number, lon: number): MapAnchor => ({ id, name, kind: 'community', lat, lon });
const city = (id: string, name: string, lat: number, lon: number): MapAnchor => ({ id, name, kind: 'city', lat, lon });
const TOWNS: readonly MapAnchor[] = [
  // The north
  town('weyakwin', 'Weyakwin', 54.43, -105.82),
  town('missinipe', 'Missinipe', 55.597, -104.801),
  town('stanley-mission', 'Stanley Mission', 55.378, -104.625),
  town('pinehouse', 'Pinehouse', 55.492, -106.48),
  town('beauval', 'Beauval', 55.159, -107.713),
  town('ile-a-la-crosse', 'Île-à-la-Crosse', 55.415, -108.076),
  town('patuanak', 'Patuanak', 55.932, -107.856),
  town('la-loche', 'La Loche', 56.48, -109.333),
  town('pelican-narrows', 'Pelican Narrows', 55.269, -102.924),
  town('sandy-bay', 'Sandy Bay', 55.477, -102.277),
  town('cumberland-house', 'Cumberland House', 53.866, -102.292),
  town('wollaston-lake', 'Wollaston Lake', 58.067, -103.114),
  town('key-lake', 'Key Lake', 57.21, -105.66),
  town('uranium-city', 'Uranium City', 59.574, -108.633),
  town('fond-du-lac', 'Fond-du-Lac', 59.373, -107.199),
  // Where forest meets farmland
  town('dorintosh', 'Dorintosh', 54.358, -108.616),
  town('green-lake', 'Green Lake', 54.29, -107.79),
  town('big-river', 'Big River', 53.809, -106.956),
  town('waskesiu', 'Waskesiu', 53.92, -106.08),
  town('candle-lake', 'Candle Lake', 53.707, -105.219),
  town('nipawin', 'Nipawin', 53.34, -103.917),
  town('melfort', 'Melfort', 52.86, -104.61),
  // The plains
  town('humboldt', 'Humboldt', 52.2, -105.12),
  town('wynyard', 'Wynyard', 51.77, -104.18),
  town('kelvington', 'Kelvington', 52.16, -103.53),
  town('rosetown', 'Rosetown', 51.55, -108),
  town('kindersley', 'Kindersley', 51.47, -109.16),
  town('leader', 'Leader', 50.89, -109.54),
  town('outlook', 'Outlook', 51.5, -106.984),
  town('fort-quappelle', "Fort Qu'Appelle", 50.738, -103.817),
  town('moosomin', 'Moosomin', 50.14, -101.78),
  town('weyburn', 'Weyburn', 49.699, -103.811),
  town('assiniboia', 'Assiniboia', 49.63, -105.99),
  town('shaunavon', 'Shaunavon', 49.65, -108.42),
  town('val-marie', 'Val Marie', 49.229, -107.781),
  town('maple-creek', 'Maple Creek', 49.98, -109.48),
  city('saskatoon', 'Saskatoon', 52.076, -106.561),
  city('regina', 'Regina', 50.445, -104.619),
  city('moose-jaw', 'Moose Jaw', 50.435, -105.553),
  city('swift-current', 'Swift Current', 50.284, -107.864),
  city('north-battleford', 'North Battleford', 52.78, -108.241),
  city('lloydminster', 'Lloydminster', 53.28, -109.85),
  city('yorkton', 'Yorkton', 51.21, -102.46),
  city('estevan', 'Estevan', 49.168, -103.002),
];

const HIGHWAYS: readonly HighwayRoute[] = [
  { name: 'Hwy 1', through: ['maple-creek', 'swift-current', 'moose-jaw', 'regina-base', 'regina', 'moosomin'] },
  { name: 'Hwy 16', through: ['lloydminster', 'north-battleford', 'saskatoon-base', 'saskatoon', 'wynyard', 'yorkton'] },
  { name: 'Hwy 11', through: ['regina', 'saskatoon', 'saskatoon-base', 'prince-albert'] },
  { name: 'Hwy 2', through: ['assiniboia', 'moose-jaw', 'humboldt', 'prince-albert', 'waskesiu', 'weyakwin', 'la-ronge'] },
  { name: 'Hwy 102', through: ['la-ronge', 'missinipe', 'southend'] },
  { name: 'Hwy 905', through: ['southend', 'points-north', 'stony-rapids'] },
  { name: 'Hwy 7', through: ['saskatoon', 'rosetown', 'kindersley'] },
  { name: 'Hwy 4', through: ['val-marie', 'swift-current', 'rosetown', 'north-battleford', 'meadow-lake', 'dorintosh'] },
  { name: 'Hwy 55', through: ['meadow-lake', 'green-lake', 'big-river', 'prince-albert', 'nipawin'] },
  { name: 'Hwy 155', through: ['green-lake', 'beauval', 'buffalo-narrows', 'la-loche'] },
  { name: 'Hwy 908', through: ['beauval', 'ile-a-la-crosse'] },
  { name: 'Hwy 165', through: ['beauval', 'pinehouse', 'la-ronge'] },
  { name: 'Hwy 914', through: ['pinehouse', 'key-lake'] },
  { name: 'Hwy 106', through: ['nipawin', 'denare-beach'] },
  { name: 'Hwy 135', through: ['denare-beach', 'pelican-narrows', 'sandy-bay'] },
  { name: 'Hwy 915', through: ['la-ronge', 'stanley-mission'] },
  { name: 'Hwy 120', through: ['prince-albert', 'candle-lake'] },
  { name: 'Hwy 123', through: ['nipawin', 'cumberland-house'] },
  { name: 'Hwy 3', through: ['prince-albert', 'melfort', 'hudson-bay'] },
  { name: 'Hwy 9', through: ['hudson-bay', 'yorkton', 'estevan'] },
  { name: 'Hwy 6', through: ['melfort', 'wynyard', 'regina'] },
  { name: 'Hwy 5', through: ['saskatoon', 'humboldt', 'kelvington'] },
  { name: 'Hwy 10', through: ['regina', 'fort-quappelle', 'yorkton'] },
  { name: 'Hwy 39', through: ['moose-jaw', 'weyburn', 'estevan'] },
  { name: 'Hwy 13', through: ['weyburn', 'assiniboia', 'shaunavon'] },
  { name: 'Hwy 21', through: ['cypress-hills', 'maple-creek', 'leader', 'kindersley'] },
  { name: 'Hwy 37', through: ['shaunavon', 'maple-creek'] },
  { name: 'Hwy 15', through: ['rosetown', 'outlook', 'saskatoon'] },
];

const GEO: GeoFrame = {
  fit: 'bounds',
  mapKm: 27, // seven and a half minutes from end to end at the helicopter's top speed
  raster: 'maps/saskatchewan.bin',
  latMin: 49,
  latMax: 60,
  lonMin: -110,
  lonMax: -101.36,
  outline: [
    { lat: 49, lon: -110 },
    { lat: 49, lon: -101.36 }, // the Manitoba line steps west as it runs north
    { lat: 52.5, lon: -101.62 },
    { lat: 55.8, lon: -101.92 },
    { lat: 60, lon: -102 },
    { lat: 60, lon: -110 },
  ],
};

export const SASKATCHEWAN: Region = {
  id: 'saskatchewan',
  label: 'Saskatchewan',
  names: {
    lakes: ['Pinehouse Lake', 'Otter Lake', 'Nistowiak Lake', 'Iskwatikan Lake', 'Deschambault Lake', 'Sandfly Lake', 'Knee Lake', 'Wapawekka Lake', 'Trout Lake'],
    communities: ['Air Ronge', 'Timber Bay', 'Sucker River', 'Jans Bay', 'Cole Bay', 'Michel Village', 'Dillon', 'Turnor Lake'],
    highways: ['Hwy 167', 'Hwy 918', 'Hwy 922', 'Hwy 955'],
  },
  anchors: [...BASES, ...TOWNS],
  flyIn: ['uranium-city', 'fond-du-lac', 'wollaston-lake'],
  highwayRoutes: HIGHWAYS,
  // The real tree line runs from Lloydminster down to the south-east corner of the forest, near Hudson Bay.
  prairie: { north: 53.35, south: 52.45, lean: -0.17, about: -105.7, woods: [70, 130] },
  fireRadiusKm: 5, // outbreaks stay within a few minutes of the base you fly from
  callPatience: 2,
  geo: GEO,
};
