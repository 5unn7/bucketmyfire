import type { Region } from '../types';

/**
 * La Ronge, Saskatchewan, at real distances: 10 km × 10 km around the town, one unit = 1.21 m. The ground,
 * shorelines, islands, tree cover, roads and buildings are surveyed (public/maps/la-ronge.bin), not grown.
 * The centre must match scripts/geo/bake-area.py.
 */
const LAT = 55.12;
const LON = -105.27;
const HALF_LAT = 5 / 111.32;
const HALF_LON = 5 / (111.32 * Math.cos((LAT * Math.PI) / 180));

export const LA_RONGE: Region = {
  id: 'la-ronge',
  label: 'La Ronge, Saskatchewan',
  names: { lakes: ['Lac La Ronge'], communities: ['La Ronge'], highways: ['Highway 2'] },
  geo: {
    latMin: LAT - HALF_LAT,
    latMax: LAT + HALF_LAT,
    lonMin: LON - HALF_LON,
    lonMax: LON + HALF_LON,
    outline: [
      { lat: LAT - HALF_LAT, lon: LON - HALF_LON },
      { lat: LAT - HALF_LAT, lon: LON + HALF_LON },
      { lat: LAT + HALF_LAT, lon: LON + HALF_LON },
      { lat: LAT + HALF_LAT, lon: LON - HALF_LON },
    ],
    realKm: 10,
    unitsPerKm: 826.875, // 1 unit = 1.209 m: the helicopter's own scale (10.5 units = 12.7 m)
    raster: 'maps/la-ronge.bin',
  },
  anchors: [
    { id: 'la-ronge', name: 'La Ronge Water Base', kind: 'base', lat: 55.1044, lon: -105.2747, home: true, blurb: 'The waterfront below town.' },
    { id: 'la-ronge-airport', name: 'La Ronge Airport', kind: 'base', lat: 55.1487, lon: -105.2669 },
    { id: 'la-ronge-town', name: 'La Ronge', kind: 'community', lat: 55.1146, lon: -105.2888 },
    { id: 'air-ronge', name: 'Air Ronge', kind: 'community', lat: 55.0859, lon: -105.3234 },
    { id: 'nut-point', name: 'Nut Point', kind: 'community', lat: 55.1227, lon: -105.2574 },
  ],
  fireRadiusKm: 3, // about a minute's flight from home
  callPatience: 2,
};
