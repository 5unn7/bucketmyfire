import { REAL_SCALE } from '../config';

/**
 * Real-size mode: draws trees and buildings at the helicopter's own scale. Opt-in per page load with
 * `?scale=real`; without it every multiplier is 1 and the world is exactly as before.
 */
export interface SceneScale {
  readonly treeHeight: number;
  readonly treeGirth: number;
  readonly house: number;
  readonly block: number;
  readonly cabin: number;
  readonly depot: number;
}

const GAME: SceneScale = { treeHeight: 1, treeGirth: 1, house: 1, block: 1, cabin: 1, depot: 1 };

export function sceneScale(): SceneScale {
  return new URLSearchParams(location.search).get('scale') === 'real' ? REAL_SCALE : GAME;
}
