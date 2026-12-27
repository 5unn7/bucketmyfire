/**
 * How much the aircraft helps its pilot, remembered on the device. Picked in Settings or from the in-flight "?" panel, and
 * takes effect at once. `?handling=easy|real` overrides it for one page load.
 */
import { makeTabs } from './ui/components/Tabs';

export type Handling = 'easy' | 'real';

const KEY = 'bmf.handling.v1';
const isHandling = (v: unknown): v is Handling => v === 'easy' || v === 'real';

let current: Handling | null = null;

/** Cheap enough to read every frame. */
export function handling(): Handling {
  if (current) return current;
  const url = new URLSearchParams(location.search).get('handling');
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    /* storage blocked */
  }
  return (current = isHandling(url) ? url : isHandling(saved) ? saved : 'real');
}

function setHandling(v: Handling): void {
  current = v;
  try {
    localStorage.setItem(KEY, v);
  } catch {
    /* storage unavailable: the choice just won't persist */
  }
}

/** The Easy / Real switch, set to the current choice. */
export function handlingTabs(): HTMLElement {
  const levels = ['easy', 'real'] as const;
  const tabs = makeTabs(['Easy', 'Real'], (i) => setHandling(levels[i]), 'fight');
  tabs.el.setAttribute('aria-label', 'Handling');
  tabs.select(levels.indexOf(handling()));
  return tabs.el;
}
