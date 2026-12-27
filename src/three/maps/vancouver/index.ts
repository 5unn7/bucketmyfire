import type { MapCard, MapModule } from '../types';
import { BRITISH_COLUMBIA as COAST_MOUNTAINS } from '../british-columbia/terrain';
import { VANCOUVER } from './region';

const card: MapCard = {
  id: 'vancouver',
  name: 'Vancouver',
  tagline: 'Free roam',
  blurb: 'The real city at real size: downtown towers, Stanley Park, Lions Gate Bridge and the North Shore mountains.',
  available: true,
  accent: '#5aa0b8',
  glyph: '🌉',
  imageUrl: 'images/maps/Vancouver.webp',
  stats: { area: '15 × 13 km', lakes: 'Burrard Inlet' },
};

/** Vancouver at true size. Its ground and buildings are baked from public map data by scripts/geo/bake-vancouver.ts. */
export const vancouver: MapModule = { id: 'vancouver', country: 'canada', card, region: VANCOUVER, terrain: { ...COAST_MOUNTAINS, treeline: 1010, snowline: 880, bandBlend: 120 } };
