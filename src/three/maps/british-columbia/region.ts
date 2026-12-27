import type { GeoFrame, HighwayRoute, MapAnchor, Region } from '../types';

// --- british-columbia: the whole province in its true proportions, 36 km from west to east --------------------------
// The outline, towns and highways below are at their real places. Coast, lakes, rivers and the lie of the mountains come
// from public map data (scripts/geo/publicData.ts) when the ground is baked: after changing anything in this file run
// `npm run bake:british-columbia`.

const BASES: readonly MapAnchor[] = [
  { id: 'vancouver', name: 'Vancouver Harbour', kind: 'base', urban: true, home: true, lat: 49.2866, lon: -123.1062, blurb: 'The heliport on the downtown waterfront.' },
  { id: 'kamloops', name: 'Kamloops', kind: 'base', urban: true, lat: 50.68, lon: -120.34, blurb: 'Dry hills and the main interior fire centre.' },
  { id: 'prince-george', name: 'Prince George', kind: 'base', urban: true, lat: 53.91, lon: -122.76, blurb: 'Plateau forest at the crossroads of the north.' },
  { id: 'revelstoke', name: 'Revelstoke', kind: 'both', lat: 50.99, lon: -118.2, blurb: 'Deep valley between the Monashees and the Selkirks.' },
  { id: 'nelson', name: 'Nelson', kind: 'both', lat: 49.49, lon: -117.29, blurb: 'Lake town in the Kootenays.' },
  { id: 'terrace', name: 'Terrace', kind: 'both', lat: 54.52, lon: -128.6, blurb: 'Where the Skeena leaves the mountains.' },
  { id: 'fort-st-john', name: 'Fort St. John', kind: 'both', lat: 56.25, lon: -120.85, blurb: 'Open Peace country east of the Rockies.' },
  { id: 'dease-lake', name: 'Dease Lake', kind: 'both', lat: 58.44, lon: -129.99, blurb: 'The far north-west.' },
];

const TOWNS: readonly MapAnchor[] = [
  // In the real-size city: these are at their true places on its streets.
  { id: 'north-vancouver', name: 'North Vancouver', kind: 'community', lat: 49.3165, lon: -123.0725 },
  { id: 'west-vancouver', name: 'West Vancouver', kind: 'community', lat: 49.3240, lon: -123.1440 },
  { id: 'kitsilano', name: 'Kitsilano', kind: 'community', lat: 49.2735, lon: -123.154 },
  { id: 'mount-pleasant', name: 'Mount Pleasant', kind: 'community', lat: 49.2675, lon: -123.1000 },
  { id: 'squamish', name: 'Squamish', kind: 'community', lat: 49.75, lon: -123.12 },
  { id: 'whistler', name: 'Whistler', kind: 'community', lat: 50.12, lon: -122.95 },
  { id: 'hope', name: 'Hope', kind: 'community', lat: 49.38, lon: -121.44 },
  { id: 'lytton', name: 'Lytton', kind: 'community', lat: 50.23, lon: -121.58 },
  { id: 'lillooet', name: 'Lillooet', kind: 'community', lat: 50.69, lon: -121.94 },
  { id: 'merritt', name: 'Merritt', kind: 'community', lat: 50.11, lon: -120.79 },
  { id: 'penticton', name: 'Penticton', kind: 'community', lat: 49.4, lon: -119.55 },
  { id: 'golden', name: 'Golden', kind: 'community', lat: 51.3, lon: -116.97 },
  { id: 'cranbrook', name: 'Cranbrook', kind: 'community', lat: 49.51, lon: -115.77 },
  { id: 'clearwater', name: 'Clearwater', kind: 'community', lat: 51.65, lon: -120.04 },
  { id: 'valemount', name: 'Valemount', kind: 'community', lat: 52.83, lon: -119.26 },
  { id: 'williams-lake', name: 'Williams Lake', kind: 'community', lat: 52.14, lon: -122.14 },
  { id: 'quesnel', name: 'Quesnel', kind: 'community', lat: 52.98, lon: -122.49 },
  { id: 'bella-coola', name: 'Bella Coola', kind: 'community', lat: 52.37, lon: -126.75 },
  { id: 'tofino', name: 'Tofino', kind: 'community', lat: 49.2, lon: -125.5 },
  { id: 'campbell-river', name: 'Campbell River', kind: 'community', lat: 50.02, lon: -125.25 },
  { id: 'prince-rupert', name: 'Prince Rupert', kind: 'community', lat: 54.3, lon: -129.75 },
  { id: 'smithers', name: 'Smithers', kind: 'community', lat: 54.78, lon: -127.17 },
  { id: 'stewart', name: 'Stewart', kind: 'community', lat: 55.94, lon: -129.99 },
  { id: 'mackenzie', name: 'Mackenzie', kind: 'community', lat: 55.34, lon: -123.09 },
  { id: 'fort-nelson', name: 'Fort Nelson', kind: 'community', lat: 58.81, lon: -122.7 },
  { id: 'atlin', name: 'Atlin', kind: 'community', lat: 59.58, lon: -133.69 },
  { id: 'victoria', name: 'Victoria', kind: 'city', lat: 48.46, lon: -123.4 },
  { id: 'nanaimo', name: 'Nanaimo', kind: 'city', lat: 49.14, lon: -123.99 },
  { id: 'kelowna', name: 'Kelowna', kind: 'city', lat: 49.88, lon: -119.45 },
];

const HIGHWAYS: readonly HighwayRoute[] = [
  { name: 'Hwy 1', through: ['vancouver', 'hope', 'lytton', 'kamloops', 'revelstoke', 'golden'] },
  { name: 'Hwy 99', through: ['vancouver', 'squamish', 'whistler', 'lillooet', 'lytton'] },
  { name: 'Hwy 5', through: ['hope', 'merritt', 'kamloops', 'clearwater', 'valemount'] },
  { name: 'Hwy 97', through: ['penticton', 'kelowna', 'kamloops', 'williams-lake', 'quesnel', 'prince-george', 'mackenzie', 'fort-st-john', 'fort-nelson'] },
  { name: 'Hwy 16', through: ['prince-rupert', 'terrace', 'smithers', 'prince-george', 'valemount'] },
  { name: 'Hwy 3', through: ['hope', 'penticton', 'nelson', 'cranbrook'] },
  { name: 'Hwy 95', through: ['cranbrook', 'golden'] },
  { name: 'Hwy 20', through: ['bella-coola', 'williams-lake'] },
  { name: 'Hwy 37', through: ['terrace', 'stewart', 'dease-lake', 'atlin'] },
  { name: 'Hwy 19', through: ['victoria', 'nanaimo', 'campbell-river'] },
  { name: 'Hwy 4', through: ['nanaimo', 'tofino'] },
];

// The land border, then out around the islands: the sea inside this ring is part of the map.
const ring = (...pts: [lat: number, lon: number][]): GeoFrame['outline'] => pts.map(([lat, lon]) => ({ lat, lon }));
const GEO: GeoFrame = {
  fit: 'bounds',
  mapKm: 36, // twelve minutes across at the helicopter's top speed
  raster: 'maps/british-columbia.bin',
  // Downtown, Stanley Park, the inlet and the North Shore waterfront at real size: 6.8 km across. Vancouver Island stands
  // further out to sea to make room. After changing this run `npm run bake:vancouver` and then the province's bake.
  city: {
    ground: 'maps/vancouver.bin',
    buildings: 'maps/vancouver-city.bin',
    lat: 49.296,
    lon: -123.115,
    half: 2796,
    shift: [-900, 2500],
    rift: {
      line: [[46.5, -123.1], [48.3, -123.12], [48.8, -123.2], [49.2, -123.6], [49.5, -124.2], [49.8, -124.75], [50.1, -125.1], [50.5, -126.1], [50.8, -127.2], [51.2, -128.2], [53, -130.6]],
      push: [-4700, 900],
      width: 150,
      fade: [49.7, 52.6],
    },
  },
  latMin: 48.2,
  latMax: 60,
  lonMin: -139.06,
  lonMax: -114.05,
  outline: ring(
    [49, -114.05], [49, -122.75], [48.85, -123.05], [48.55, -123.2], [48.25, -123.25], [48.22, -123.6], [48.45, -124.75], [48.7, -125.7], [49.2, -126.9], [50, -128.3], [50.7, -129.1],
    [51.7, -131.0], [52.4, -132.0], [53.3, -133.3], [54.15, -133.5], [54.45, -132.6], [54.55, -131.2], [54.75, -130.45], [55.3, -130.05], [56.08, -130.07], [56.59, -131.83], [57.08, -132.34],
    [58.4, -133.39], [59.24, -134.69], [59.57, -135.03], [59.79, -135.48], [59.62, -136.26], [59.17, -136.57], [58.9, -137.49], [59.24, -137.61], [60, -139.06], [60, -120], [53.82, -120],
    [53.36, -119.39], [52.84, -118.42], [52.37, -118.1], [51.72, -116.94], [51.31, -116.26], [50.85, -115.65], [50.55, -115.1], [49.6, -114.7],
  ),
};

export const BRITISH_COLUMBIA: Region = {
  id: 'british-columbia',
  label: 'British Columbia',
  names: {
    lakes: ['Nicola Lake', 'Bowron Lake', 'Cariboo Lake', 'Garibaldi Lake', 'Azure Lake', 'Kinaskan Lake'],
    communities: ['Ashcroft', 'Cache Creek', 'Burns Lake', 'Vanderhoof', 'Barriere', 'Logan Lake', 'Chetwynd'],
    highways: ['Hwy 24', 'Hwy 6', 'Hwy 33', 'Hwy 27', 'Hwy 31'],
  },
  anchors: [...BASES, ...TOWNS],
  highwayRoutes: HIGHWAYS,
  fireRadiusKm: 6, // outbreaks stay within a few minutes of the base you fly from
  geo: GEO,
};
