import type { MapModule, MapCard } from '../types';
import { BRITISH_COLUMBIA } from './region';
import { BRITISH_COLUMBIA as BC_TERRAIN } from './terrain';

const card: MapCard = {
  id: 'british-columbia',
  name: 'British Columbia',
  tagline: 'Free roam',
  blurb: 'The whole province, with downtown Vancouver at real size, ten minutes across. Take radio jobs, string stunts through the canyons, and spend the pay on your helicopter.',
  available: true,
  accent: '#4f86a8',
  glyph: '🏔️',
  imageUrl: 'images/maps/BritishColumbia.webp',
  stats: { area: '944,735 km²', lakes: '20,000+ lakes' },
};

/** British Columbia: the free-roam map. Its ground is baked from public elevation data by scripts/geo/bake-bc.ts. */
export const britishColumbia: MapModule = {
  id: 'british-columbia',
  country: 'canada',
  card,
  region: BRITISH_COLUMBIA,
  terrain: BC_TERRAIN,
};
