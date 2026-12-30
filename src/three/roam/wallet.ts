/** Free-roam savings: cash, what has been fitted to the aircraft, and a few records. Kept on this device. */
import { ROAM, type HeliClass } from '../config';

const KEY = 'bmf.roam.v1';
const S = ROAM.shop;

export type Part = 'engine' | 'bucket' | 'pump' | 'frame';

export interface Savings {
  cash: number;
  parts: Record<Part, number>; // levels fitted, 0..3
  jobs: number;
  bestCombo: number;
}

export const PARTS: readonly { id: Part; name: string; gain: string }[] = [
  { id: 'engine', name: 'Engine', gain: 'Faster, stronger climb' },
  { id: 'bucket', name: 'Bigger bucket', gain: `${S.bucket * 100}% more water` },
  { id: 'pump', name: 'Quick fill', gain: `Scoops ${Math.round(S.pump * 100)}% faster` },
  { id: 'frame', name: 'Airframe', gain: 'Takes harder knocks' },
];

const count = (v: unknown, max = Infinity): number => (typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(0, Math.floor(v))) : 0);

export function readSavings(raw: string | null): Savings {
  let o: Partial<Savings> = {};
  try {
    o = (JSON.parse(raw ?? '{}') as Partial<Savings> | null) ?? {};
  } catch {
    // unreadable save: start over
  }
  const p = o.parts ?? ({} as Partial<Record<Part, number>>);
  const max = S.cost.length;
  return { cash: count(o.cash), parts: { engine: count(p.engine, max), bucket: count(p.bucket, max), pump: count(p.pump, max), frame: count(p.frame, max) }, jobs: count(o.jobs), bestCombo: count(o.bestCombo) };
}

export function loadSavings(): Savings {
  try {
    return readSavings(localStorage.getItem(KEY));
  } catch {
    return readSavings(null); // private mode
  }
}

export function saveSavings(s: Savings): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // private mode: this session only
  }
}

/** Free-roam savings brought back from the cloud. Whichever copy has flown more jobs is the current one; fitted parts are never lost. */
export function mergeSavings(here: Savings, there: Savings): Savings {
  const lead = there.jobs > here.jobs ? there : here;
  const parts = Object.fromEntries(PARTS.map(({ id }) => [id, Math.max(here.parts[id], there.parts[id])])) as Record<Part, number>;
  return { ...lead, parts, bestCombo: Math.max(here.bestCombo, there.bestCombo) };
}

/** Price of the next level, or null when fully fitted. */
export function nextCost(s: Savings, part: Part): number | null {
  return S.cost[s.parts[part]] ?? null;
}

export function buyPart(s: Savings, part: Part): boolean {
  const cost = nextCost(s, part);
  if (cost === null || cost > s.cash) return false;
  s.cash -= cost;
  s.parts[part]++;
  return true;
}

/** The helicopter with its parts fitted. */
export function fitted(cls: HeliClass, parts: Savings['parts']): HeliClass {
  return {
    ...cls,
    powerMul: cls.powerMul * (1 + S.engine.power * parts.engine),
    speedMul: cls.speedMul * (1 + S.engine.speed * parts.engine),
    climbMul: cls.climbMul * (1 + S.engine.climb * parts.engine),
    capacity: Math.round(cls.capacity * (1 + S.bucket * parts.bucket)),
    fillRate: cls.fillRate * (1 + S.pump * parts.pump),
    toughness: cls.toughness * (1 + S.frame * parts.frame),
  };
}

export function repairBill(cash: number): number {
  return Math.min(ROAM.crash.max, Math.round(cash * ROAM.crash.share));
}
