import type { MapModule } from '../types';
import { SASKATCHEWAN } from './region';
import { SASKATCHEWAN as SASKATCHEWAN_TERRAIN } from './terrain';
import { card } from './card';
import { missions } from './missions';

/** Saskatchewan — the live world (world identity + terrain + picker card) and the eight missions flown on it.
 *  The open-world province shift is separate and lives in src/three/province/. */
export const saskatchewan: MapModule = {
  id: 'saskatchewan',
  country: 'canada',
  card,
  region: SASKATCHEWAN,
  terrain: SASKATCHEWAN_TERRAIN,
  missions,
};
