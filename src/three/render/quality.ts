/**
 * Which picture level to fly with. High is the default on every device (Sunny, 2026-12-30). It is not guessed from the graphics
 * chip's name: Brave and other private browsers hide it, which used to put strong phones on the plainest picture for good.
 * Instead the game starts high and learns: a phone that stays slow, runs out of graphics memory or dies while starting
 * takes one level less next time. A level the pilot picks in Settings is never lowered for being slow, only for a crash.
 */
export type TierName = 'low' | 'med' | 'high';

const LEVELS: readonly TierName[] = ['low', 'med', 'high'];
const KEY = 'bmf.quality.v1';
const BOOT = 'bmf.quality.boot';
const FLYING_MS = 25000; // this long without the page dying counts as started

interface Saved {
  level: TierName;
  chosen: boolean;
}

function saved(): Saved | null {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Saved> | null;
    return v && LEVELS.includes(v.level as TierName) ? { level: v.level as TierName, chosen: !!v.chosen } : null;
  } catch {
    return null;
  }
}

function save(v: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch {
    /* storage unavailable: every flight starts from the default */
  }
}

export function isPhone(): boolean {
  if (typeof navigator === 'undefined') return false;
  // iPadOS reports a desktop browser, so a "Mac" with a touch screen counts too.
  return /Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent ?? '') || (/Macintosh/i.test(navigator.userAgent ?? '') && (navigator.maxTouchPoints ?? 0) > 1);
}

/** `?quality=low|med|high` wins for one load. */
export function quality(): TierName {
  if (typeof location !== 'undefined') {
    const url = new URLSearchParams(location.search).get('quality') as TierName | null;
    if (url && LEVELS.includes(url)) return url;
  }
  return saved()?.level ?? firstGuess();
}

function firstGuess(): TierName {
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as Navigator & { deviceMemory?: number; brave?: unknown };
  // Under 3 GB the high picture can close the whole tab. Brave makes this number up, so there it says nothing.
  if (isPhone() && !nav.brave && nav.deviceMemory !== undefined && nav.deviceMemory < 3) return 'low';
  return 'high';
}

export function chooseQuality(level: TierName): void {
  save({ level, chosen: true });
}

export function lowerQuality(why: 'slow' | 'crash'): void {
  if (why === 'slow' && saved()?.chosen) return;
  const now = quality();
  save({ level: LEVELS[Math.max(0, LEVELS.indexOf(now) - 1)], chosen: false });
}

/** Leaves a mark in this tab while a flight starts. If it is still there next time, the browser closed the page under us.
 * Per tab, so a second window opened during a healthy start is not taken for a crash. */
export function trackBoot(): void {
  try {
    if (sessionStorage.getItem(BOOT)) lowerQuality('crash');
    sessionStorage.setItem(BOOT, '1');
    const clear = (): void => sessionStorage.removeItem(BOOT);
    window.setTimeout(clear, FLYING_MS);
    window.addEventListener('pagehide', clear);
    document.addEventListener('visibilitychange', clear);
  } catch {
    /* storage unavailable */
  }
}
