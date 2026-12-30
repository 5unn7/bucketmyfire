/**
 * Free roam: the open-world way to fly a mountain map. No shift to survive and nothing to lose but money: fly where you
 * like, take radio jobs, string stunts together, spend the pay at a base. Pure data, like `buildProvince`.
 */
import type { MissionDef } from '../missions/types';
import { getMap } from '../maps/registry';
import { dailySeed } from '../missions/daily';

/** The maps built for roaming: their picker cards open this mode instead of a solo shift. */
export const ROAM_MAPS: readonly string[] = ['british-columbia', 'saskatchewan'];

/** The link that starts free roam. */
export const ROAM_HREF = `/?roam=1&region=${ROAM_MAPS[0]}`;

export function isRoamId(id: string): boolean {
  return id.startsWith('roam-');
}

export function buildRoam(date: Date, region = ROAM_MAPS[0]): MissionDef {
  const map = getMap(region);
  return {
    id: `roam-${map.id}`,
    index: 0,
    name: map.card.name,
    brief: 'The whole province is yours. Take the calls you want, fly how you like, and bring the aircraft home.',
    tagline: 'Free roam',
    situation: 'Free roam. Listen for calls on the radio. Stunts pay too, if you land them.',
    difficulty: 1,
    seed: (dailySeed(date) ^ 0x2b0a57) >>> 0,
    map: map.id,
    timeOfDay: map.region.geo?.city ? 'day' : 'golden',
    endless: true, // respawn after a crash, no end screen
    roam: true,
    fuel: false,
    fire: { spreadScale: 0.45 },
    fires: [],
    structures: { depot: true },
    script: [{ id: 'hello', trigger: { at: 'start' }, actions: [{ do: 'comms', speaker: 'dispatch', urgency: 'info', text: 'Dispatch. The sky is yours. Calls will come in on the radio.' }] }],
    objectives: [{ kind: 'survive', seconds: 1e9, label: 'Fly.' }],
    fails: [],
  };
}
