import type { MapCard } from '../types';

/** Saskatchewan picker card. imageUrl is BASE_URL-relative — ui/profile.ts prefixes it. */
export const card: MapCard = {
  id: 'saskatchewan',
  name: 'Saskatchewan',
  tagline: 'Boreal north, open prairie',
  blurb: 'Lake Athabasca to the Cypress Hills: granite and cold lakes in the north, spruce and aspen through the middle, wheat fields and deep river valleys in the south.',
  available: true,
  accent: '#3f7d4a',
  glyph: '🌲',
  imageUrl: 'images/maps/Saskatchewan.webp',
  stats: { area: '651,900 km²', lakes: '100,000+ lakes' },
};
