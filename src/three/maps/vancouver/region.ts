import type { GeoFrame, Region } from '../types';

// --- vancouver: the real city at the helicopter's own scale, one unit to 1.21 m ---------------------------------------
// Shoreline, mountains, streets and every building outline come from public map data (scripts/geo/vancouver_data.py);
// after changing anything in this file run `npm run bake:vancouver`.

const SOUTH = 49.254;
const NORTH = 49.392;
const WEST = -123.216;
const EAST = -123.038;

const GEO: GeoFrame = {
  fit: 'bounds',
  mapKm: 15.362, // the box's true height, so nothing is squeezed
  raster: 'maps/vancouver.bin',
  city: 'maps/vancouver-city.bin',
  latMin: SOUTH,
  latMax: NORTH,
  lonMin: WEST,
  lonMax: EAST,
  outline: [{ lat: SOUTH, lon: WEST }, { lat: SOUTH, lon: EAST }, { lat: NORTH, lon: EAST }, { lat: NORTH, lon: WEST }],
};

export const VANCOUVER: Region = {
  id: 'vancouver',
  label: 'Vancouver, British Columbia',
  geo: GEO,
  anchors: [
    { id: 'harbour', name: 'Vancouver Harbour', kind: 'base', urban: true, home: true, lat: 49.2866, lon: -123.1062, blurb: 'The heliport on the downtown waterfront.' },
    { id: 'capilano', name: 'Capilano', kind: 'both', lat: 49.3585, lon: -123.1115, blurb: 'Reservoir and forest under Grouse Mountain.' },
    { id: 'north-vancouver', name: 'North Vancouver', kind: 'community', lat: 49.3165, lon: -123.0725 },
    { id: 'west-vancouver', name: 'West Vancouver', kind: 'community', lat: 49.3335, lon: -123.166 },
    { id: 'kitsilano', name: 'Kitsilano', kind: 'community', lat: 49.2735, lon: -123.154 },
    { id: 'cypress', name: 'Cypress', kind: 'community', lat: 49.381, lon: -123.1804 },
    { id: 'lynn-headwaters', name: 'Lynn Headwaters', kind: 'community', lat: 49.381, lon: -123.0576 },
    { id: 'point-grey', name: 'Point Grey', kind: 'community', lat: 49.2637, lon: -123.2035 },
    { id: 'lynn-valley', name: 'Lynn Valley', kind: 'community', lat: 49.3385, lon: -123.043 },
    { id: 'hastings', name: 'Hastings', kind: 'community', lat: 49.279, lon: -123.052 },
  ],
  names: { lakes: ['Capilano Lake'], communities: ['Lonsdale'], highways: ['Hwy 1'] },
};
