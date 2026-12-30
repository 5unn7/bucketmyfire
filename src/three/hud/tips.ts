/**
 * FLIGHT_TIPS — the idle advisory pool for the top-center MessageBar. Short, declarative piloting +
 * wildland-firefighting technique that doubles as real gameplay guidance: each line maps to a mechanic
 * the player actually feels (wind drifts the drop, a full bucket flies heavy, height thins the water,
 * doused ground holds a line, big fires re-flare). They rotate slowly when nothing else is on the bar,
 * so they teach without nagging. Keep them tight (≈≤9 words), primal, and true to the sim — never filler.
 */
export const FLIGHT_TIPS: readonly string[] = [
  'Drop on the head. That’s where the fire runs.',
  'Wind carries your water. Aim upwind of the flames.',
  'Drop low. Height and wind scatter the load.',
  'Skim low over a lake to fill the bucket.',
  'A full bucket flies heavy. Climb early, bank wide.',
  'Fly smooth. A swinging bucket throws water wide.',
  'Land into the wind. A headwind holds you steady.',
  'Mind your height. Clip the trees and you go down.',
  'Big fires re-flare. Keep hitting until they’re cold.',
  'Wet a line ahead of the fire to stop its run.',
  'Watch the fuel. A heavy load burns it faster.',
  'Hit spot fires fast before the wind spreads them.',
  'Refuel and rig a fresh bucket at any base.',
  'Cut the head first, then knock down the flanks.',
];

/** Free roam with nothing on the hook: flying and stunts, not fire. */
export const ROAM_TIPS: readonly string[] = [
  'Stunts pay when you stop. Hit something and they’re gone.',
  'Mix your stunts. Variety multiplies the pot.',
  'Turn hard at speed to spin a full circle.',
  'Dive steep, then pull out low.',
  'Fly under a bridge for a big payout.',
  'Land into the wind. A headwind holds you steady.',
  'Skim the water fast and low. Keep the skids dry.',
  'Set down at a base to fit better parts.',
];
