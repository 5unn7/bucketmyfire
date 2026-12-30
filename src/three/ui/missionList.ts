/**
 * The mission list: one row per mission (job icon, name, one-line pitch, stars or lock). Shown on the Play page
 * (src/campaign/main.ts). Markup + token-only CSS; no Three.
 * A row is a plain link to `/?m=<id>`, which the front door hands to the game.
 */
import type { MissionDef } from '../missions/types';
import { CAMPAIGN } from '../missions/catalog';
import { bestStars, getProgress, isUnlocked } from '../missions/progress';
import { ic } from './home/icons';

/** The job at a glance, read off the def so it can't disagree with the mission. */
function jobIcon(m: MissionDef): string {
  if ((m.loadouts?.length ?? 0) > 1) return 'wind';
  if (m.payload === 'torch') return 'fire';
  if (m.payload === 'crew') return m.zones?.some((z) => z.lowHover) ? 'target' : 'users';
  return m.objectives.some((o) => o.kind === 'survive') ? 'shield' : (m.structures?.groups?.length ?? 0) > 1 ? 'house' : 'droplet';
}

export function missionsDone(): { done: number; total: number } {
  const completed = getProgress().completed;
  return { done: CAMPAIGN.filter((m) => completed.includes(m.id)).length, total: CAMPAIGN.length };
}

/** The next mission to fly, or undefined once all are done. */
export function nextMission(): MissionDef | undefined {
  const completed = getProgress().completed;
  return CAMPAIGN.find((m) => !completed.includes(m.id) && isUnlocked(m, CAMPAIGN));
}

export function missionListHtml(): string {
  const nextId = nextMission()?.id;
  const rows = CAMPAIGN.map((m) => {
    const open = isUnlocked(m, CAMPAIGN);
    const stars = bestStars(m.id);
    const end = !open
      ? `<span class="ml-end" aria-label="Locked">${ic('lock')}</span>`
      : stars
        ? `<span class="ml-end ml-stars" aria-label="${stars} of 3 stars">${'★'.repeat(stars)}<i>${'★'.repeat(3 - stars)}</i></span>`
        : `<span class="ml-end">${m.id === nextId ? `<b class="btn primary sm">${ic('play')}Fly</b>` : ic('chevron-right')}</span>`;
    const inner =
      `<span class="ml-ic">${ic(jobIcon(m))}</span>` +
      `<span class="ml-tx"><span class="ml-name">${m.index + 1}. ${m.name}</span><span class="ml-tag">${m.tagline ?? m.brief}</span></span>` +
      end;
    return open
      ? `<a class="ml-row${m.id === nextId ? ' next' : ''}" href="/?m=${encodeURIComponent(m.id)}">${inner}</a>`
      : `<div class="ml-row locked" aria-disabled="true">${inner}</div>`;
  });
  return `<div class="ml">${rows.join('')}</div>`;
}

export function injectMissionListStyles(): void {
  if (document.getElementById('bmf-ml-css')) return;
  const s = document.createElement('style');
  s.id = 'bmf-ml-css';
  s.textContent = `
.bmf-app .ml{ display:grid; grid-template-columns:minmax(0,1fr); gap:7px; }
.bmf-app .ml-row{ display:flex; align-items:center; gap:12px; min-height:56px; padding:7px 12px; box-sizing:border-box; border-radius:var(--r-sm);
  border:1px solid var(--stroke); background:var(--card-glass); color:var(--text); text-decoration:none; }
.bmf-app a.ml-row:hover, .bmf-app a.ml-row:focus-visible{ border-color:var(--warm-stroke); }
.bmf-app .ml-row.next{ border-color:var(--ember); }
.bmf-app .ml-row.locked{ opacity:.55; }
.bmf-app .ml-ic{ flex:0 0 auto; display:grid; place-items:center; width:24px; color:var(--ember-hi); }
.bmf-app .ml-ic svg{ width:20px; height:20px; }
.bmf-app .ml-tx{ flex:1; min-width:0; display:flex; flex-direction:column; gap:2px; }
.bmf-app .ml-name{ font-size:var(--fs-md); font-weight:var(--fw-bold); }
.bmf-app .ml-tag{ font-size:var(--fs-sm); color:var(--dim); }
.bmf-app .ml-name, .bmf-app .ml-tag{ white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
.bmf-app .ml-row.next .ml-tag{ white-space:normal; }
.bmf-app .ml-end{ flex:0 0 auto; display:flex; align-items:center; gap:6px; color:var(--dim); font-size:var(--fs-sm); }
.bmf-app .ml-end svg{ width:16px; height:16px; }
.bmf-app .ml-stars{ color:var(--menu); gap:0; letter-spacing:1px; }
.bmf-app .ml-stars i{ color:var(--faint); font-style:normal; }
@media (min-width:760px){ .bmf-app .ml{ grid-template-columns:repeat(2,minmax(0,1fr)); gap:10px; } }
@media (max-height:640px) and (max-width:759px){ .bmf-app .ml{ gap:5px; } .bmf-app .ml-row{ min-height:50px; padding:4px 12px; } }
`;
  document.head.appendChild(s);
}
