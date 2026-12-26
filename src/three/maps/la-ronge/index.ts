import type { MapModule } from '../types';
import { LA_RONGE } from './region';

/** La Ronge at real distances. Open it with `?province&region=la-ronge` or from the map picker. */
export const laRonge: MapModule = {
  id: 'la-ronge',
  country: 'canada',
  card: {
    id: 'la-ronge',
    name: 'La Ronge',
    tagline: 'Real distances',
    blurb: 'Ten real kilometres around La Ronge: the true shoreline of Lac La Ronge, its islands, the highway and every street in town. Map data © OpenStreetMap contributors, Overture, ESA WorldCover.',
    available: true,
    accent: '#3f6f8a',
    glyph: '🛶',
    stats: { area: '100 km²', lakes: 'Lac La Ronge' },
  },
  region: LA_RONGE,
};
