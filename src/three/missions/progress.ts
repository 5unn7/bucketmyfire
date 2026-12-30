import type { MissionDef, CompletionRecord } from './types';
import { isDailyId } from './daily';

/**
 * Campaign progress persistence — a tiny localStorage wrapper. The campaign unlocks linearly:
 * mission 0 is always open, and finishing mission k unlocks k+1. We also keep the best score
 * per mission for the menu. Everything degrades gracefully if storage is unavailable (private
 * mode / blocked) — the campaign just won't remember between sessions.
 */

const KEY = 'bmf.campaign.v1';

export interface Progress {
  completed: string[]; // mission ids cleared at least once
  best: Record<string, number>; // mission id → best score
  completions: Record<string, CompletionRecord>; // mission id → best run's sub-task breakdown
  purchasedHelis: string[]; // heli ids unlocked by SPENDING career points (the points-economy path)
}

function load(): Progress {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const p = JSON.parse(raw) as Partial<Progress>;
      return {
        completed: p.completed ?? [],
        best: p.best ?? {},
        completions: p.completions ?? {},
        // Helis bought with points — an alternative unlock path alongside campaign progress. An old
        // save predating the economy has no field → no purchases (defaults to mission-gating only).
        purchasedHelis: Array.isArray(p.purchasedHelis) ? p.purchasedHelis.filter((x) => typeof x === 'string') : [],
      };
    }
  } catch {
    /* storage unavailable — fall through to defaults */
  }
  return { completed: [], best: {}, completions: {}, purchasedHelis: [] };
}

function save(p: Progress): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* ignore — progress just won't persist */
  }
}

export function getProgress(): Progress {
  return load();
}

/**
 * Record a win: mark the mission completed, keep the best score, and store the run's verified
 * sub-task completion breakdown (the ledger) when it's the best score so far.
 */
export function recordWin(id: string, score: number, completion?: CompletionRecord): void {
  const p = load();
  // Daily Burn is isolated from campaign UNLOCK progression: its wins never enter `completed[]`, so
  // they can't inflate the linear-unlock count that gates helicopters. Its best score IS kept (under
  // the date-stamped daily id) so every day's run counts toward career points / rank on the profile
  // card — each day is its own id, so daily bests accumulate over time. See missions/daily.ts.
  if (!isDailyId(id) && !p.completed.includes(id)) p.completed.push(id);
  const isBest = !(id in p.best) || score > p.best[id];
  if (isBest) p.best[id] = score;
  if (completion && (isBest || !(id in p.completions))) p.completions[id] = completion;
  save(p);
}

/** The heli ids the pilot has bought with career points (the spend-to-unlock path). */
export function getPurchasedHelis(): string[] {
  return load().purchasedHelis;
}

/**
 * Permanently unlock a helicopter by SPENDING career points. Records the id (idempotent — a second
 * call is a no-op) so the spend can never double-charge. Affordability is enforced by the caller
 * (ui/profile.buyHeli, which knows the cost table + wallet); this just persists the unlock.
 */
export function recordHeliPurchase(id: string): void {
  const p = load();
  if (!p.purchasedHelis.includes(id)) {
    p.purchasedHelis.push(id);
    save(p);
  }
}

/**
 * Bank a best score for an id WITHOUT touching the linear-unlock ledger — the endless modes (Open
 * Skies free-for-all) earn career points but must NOT enter `completed[]`, which gates helicopters
 * (that count is for CLEARED campaign missions only). Keeps the per-id MAX so a session's points
 * feed careerScore() → the spendable wallet, but a long Open Skies run can never inflate unlocks.
 */
export function recordScore(id: string, score: number): void {
  if (!(score > 0)) return;
  const p = load();
  if (!(id in p.best) || score > p.best[id]) {
    p.best[id] = score;
    save(p);
  }
}

/** Wipe ALL campaign progress (completions, best scores, ledger) — Settings → Reset. */
export function resetProgress(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable — nothing to clear */
  }
}

/** The persisted sub-task breakdown of a mission's best run (or null if never cleared). */
export function getCompletion(id: string): CompletionRecord | null {
  return load().completions[id] ?? null;
}

/**
 * Clear ALL campaign progress — unlocks, best scores, and completion ledgers. Used by the one-time
 * storage reset when the campaign itself is RESTRUCTURED (mission ids changed), so stale ids can't
 * leave a returning pilot half-unlocked (locked missions but an inflated heli-unlock count). The
 * pilot profile / cloud link live under separate keys and are untouched.
 */
export function clearCampaign(): void {
  save({ completed: [], best: {}, completions: {}, purchasedHelis: [] });
}

/**
 * Two of today's missions share an id with a mission from the first campaign (retired 2026-06): each is listed with
 * the mission that comes before it today. A win on one without the other is from the old campaign.
 */
const REUSED_IDS: Record<string, string> = { 'hold-the-line': 'boots-on-the-ground', 'three-towns': 'light-the-line' };

/**
 * Move first-campaign wins off the reused ids, so they can't pass for wins today. They are renamed, not deleted:
 * the points they earned and the count that opens helicopters stay with the pilot.
 */
export function retireOldWins(p: Progress): Progress {
  const old = Object.keys(REUSED_IDS).filter((id) => p.completed.includes(id) && !p.completed.includes(REUSED_IDS[id]));
  if (!old.length) return p;
  const name = (id: string): string => (old.includes(id) ? `first-campaign:${id}` : id);
  const rename = <T>(rec: Record<string, T>): Record<string, T> =>
    Object.fromEntries(Object.entries(rec).map(([id, v]) => [name(id), v]));
  return { ...p, completed: p.completed.map(name), best: rename(p.best), completions: rename(p.completions) };
}

/** `retireOldWins` on this device's save. Run once (storage/reset.ts). */
export function retireStoredOldWins(): void {
  save(retireOldWins(load()));
}

/** The full progress snapshot (for cloud-save upload). Same shape `recordWin` maintains. */
export function exportProgress(): Progress {
  return load();
}

/**
 * Fold an imported progress (a cloud restore) into the local one. Non-destructive by design: the
 * union of completed missions, the MAX best score per mission, and the completion ledger of
 * whichever side won that mission — so loading an old save can only ever ADD unlocks/scores, never
 * wipe local ones. `incoming` may be partial/untrusted (it comes off the network), so every field
 * is read defensively.
 */
export function importProgress(incoming: Partial<Progress>): void {
  const cur = load();
  // An old cloud save still carries first-campaign wins under ids that mean other missions now.
  const inc = retireOldWins({
    completed: Array.isArray(incoming.completed) ? incoming.completed.filter((id) => typeof id === 'string') : [],
    best: incoming.best && typeof incoming.best === 'object' ? incoming.best : {},
    completions: incoming.completions && typeof incoming.completions === 'object' ? incoming.completions : {},
    purchasedHelis: [],
  });
  const { completed: inCompleted, best: inBest, completions: inCompletions } = inc;
  const inPurchased = Array.isArray(incoming.purchasedHelis) ? incoming.purchasedHelis : [];

  const out: Progress = {
    completed: Array.from(new Set([...cur.completed, ...inCompleted])),
    best: { ...cur.best },
    completions: { ...cur.completions },
    // Heli purchases are additive (union): a cloud restore can only ever ADD unlocks, never revoke a
    // ship you've already bought. (Career points are the same max-per-mission union, so the wallet a
    // merge produces can't go negative against the purchases it carries.)
    purchasedHelis: Array.from(new Set([...cur.purchasedHelis, ...inPurchased.filter((id) => typeof id === 'string')])),
  };

  for (const [id, score] of Object.entries(inBest)) {
    if (typeof score !== 'number' || !isFinite(score)) continue;
    if (!(id in out.best) || score > out.best[id]) {
      out.best[id] = score;
      if (inCompletions[id]) out.completions[id] = inCompletions[id]; // keep the winning side's ledger
    }
  }
  // Fill in any completion ledgers for missions local never recorded at all.
  for (const [id, rec] of Object.entries(inCompletions)) {
    if (rec && !(id in out.completions)) out.completions[id] = rec;
  }

  save(out);
}

/** Linear unlock: a mission opens once every mission before it has been completed. */
export function isUnlocked(def: MissionDef, catalog: MissionDef[]): boolean {
  const { completed } = load();
  return catalog.every((m) => m.index >= def.index || completed.includes(m.id));
}

export function bestScore(id: string): number | null {
  const b = load().best[id];
  return b ?? null;
}

/**
 * Best-run star medal for a mission: 0 if never cleared, else 1..3. A completion persisted before
 * the `stars` field existed has no count — but any persisted completion means the mission was WON,
 * so it backfills to 1★ (cleared) until the player replays for a fresh rating.
 */
export function bestStars(id: string): number {
  const rec = load().completions[id];
  if (!rec) return 0;
  return rec.stars ?? 1;
}
