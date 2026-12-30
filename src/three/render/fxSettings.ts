import { quality, type TierName } from './quality';

/**
 * Visual-effect preferences: one off / low / high level per named technique, chosen in
 * Settings → Visual effects and remembered on the device. A pilot who has never touched a setting gets
 * the default for their hardware tier. Read once at load; a change applies on the next flight.
 *
 * `?fx=erosion:high` overrides a level for one page load (QA + before/after captures).
 */

export type FxLevel = 'off' | 'low' | 'high';

export interface FxDef {
  readonly id: string;
  readonly label: string;
  readonly sub: string; // one plain line under the label
  readonly icon: string; // home/icons.ts name
  readonly byTier: Record<TierName, FxLevel>;
}

/** Every switchable effect, in the order Settings lists them. Add a technique here and its row appears. */
export const FX = [
  {
    id: 'erosion',
    label: 'Erosion',
    sub: 'Ridges, gullies, scree',
    icon: 'mountain',
    byTier: { low: 'off', med: 'low', high: 'high' },
  },
  {
    id: 'ground',
    label: 'Ground',
    sub: 'Rock, brush, forest floor',
    icon: 'map',
    byTier: { low: 'low', med: 'low', high: 'high' },
  },
  {
    id: 'trees',
    label: 'Trees',
    sub: 'Needles, leaves, branches',
    icon: 'tree',
    byTier: { low: 'low', med: 'low', high: 'high' },
  },
  {
    id: 'buildings',
    label: 'Buildings',
    sub: 'Houses, pads, bridges',
    icon: 'house',
    byTier: { low: 'low', med: 'low', high: 'high' },
  },
  {
    id: 'sky',
    label: 'Sky',
    sub: 'Sunlight, haze, clouds',
    icon: 'sun',
    byTier: { low: 'low', med: 'low', high: 'high' },
  },
  {
    id: 'fire',
    label: 'Fire and smoke',
    sub: 'Flames, coals, smoke columns',
    icon: 'fire',
    byTier: { low: 'low', med: 'low', high: 'high' },
  },
  {
    id: 'beams',
    label: 'Sunbeams',
    sub: 'Light through smoke, clouds',
    icon: 'spark',
    byTier: { low: 'off', med: 'low', high: 'high' },
  },
  {
    id: 'sheen',
    label: 'Reflections',
    sub: 'Sky on paint and glass',
    icon: 'heli',
    byTier: { low: 'low', med: 'low', high: 'high' },
  },
  {
    id: 'air',
    label: 'Air',
    sub: 'Wind, rotor trails, exhaust',
    icon: 'wind',
    byTier: { low: 'low', med: 'high', high: 'high' },
  },
] as const satisfies readonly FxDef[];

export type FxId = (typeof FX)[number]['id'];

const KEY = 'bmf.fx.v1';
const isLevel = (v: unknown): v is FxLevel => v === 'off' || v === 'low' || v === 'high';

function stored(): Record<string, unknown> {
  try {
    const v: unknown = JSON.parse(localStorage.getItem(KEY) ?? '{}');
    return v && typeof v === 'object' ? (v as Record<string, unknown>) : {};
  } catch {
    return {}; // blocked or corrupt storage → defaults
  }
}

/** The active level for an effect: URL override, then the pilot's choice, then the tier default. */
export function fxLevel(id: FxId, tier: TierName = quality()): FxLevel {
  const url = new URLSearchParams(location.search).get('fx');
  for (const pair of url?.split(',') ?? []) {
    const [k, v] = pair.split(':');
    if (k === id && isLevel(v)) return v;
  }
  const saved = stored()[id];
  if (isLevel(saved)) return saved;
  return FX.find((f) => f.id === id)!.byTier[tier];
}

export function setFxLevel(id: FxId, level: FxLevel): void {
  try {
    localStorage.setItem(KEY, JSON.stringify({ ...stored(), [id]: level }));
  } catch {
    /* storage unavailable — the choice just won't persist */
  }
}

/** Forget per-effect choices, so every effect follows the overall picture level again. */
export function clearFxLevels(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}
