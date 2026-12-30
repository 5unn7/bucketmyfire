import type { MapModule } from '../types';
import { SASKATCHEWAN } from './region';
import { SASKATCHEWAN as SASKATCHEWAN_TERRAIN } from './terrain';
import { card } from './card';

/** Saskatchewan — the live world (world identity + terrain + picker card) for free roam.
 *  The open-world province shift is separate and lives in src/three/province/. */
export const saskatchewan: MapModule = {
  id: 'saskatchewan',
  country: 'canada',
  card,
  region: SASKATCHEWAN,
  terrain: SASKATCHEWAN_TERRAIN,
};
