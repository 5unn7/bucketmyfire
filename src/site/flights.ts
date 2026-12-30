/**
 * What there is to fly, and what to offer a visitor first. The front door (src/hub.ts) and the Play page
 * (src/campaign/main.ts) both read it, so they always send people to the same place with the same words.
 */
import { CAMPAIGN } from '../three/missions/catalog';
import { missionsDone, nextMission } from '../three/ui/missionList';
import { ROAM_HREF } from '../three/roam/buildRoam';
import { esc } from './siteNav.mjs';

export interface Flight {
  href: string;
  img: string;
  kicker: string;
  name: string;
  text: string;
  cta: string;
}

export const OPEN_WORLD: Flight = {
  href: ROAM_HREF,
  img: '/images/maps/vancouver-flight.webp',
  kicker: 'Open world',
  name: 'British Columbia',
  text: 'Take off from Vancouver and go anywhere. Rescues, supply runs, fires and stunts all pay.',
  cta: 'Fly free',
};

export const SOLO_SHIFT: Flight = {
  href: '/?province=1&region=saskatchewan&solo=1',
  img: '/images/missions/saskatchewan/FirstLight.webp',
  kicker: 'Solo shift',
  name: 'Saskatchewan',
  text: 'Fires keep breaking out. Hold the towns, on your own and at your own pace.',
  cta: 'Fly solo',
};

export const OPEN_SKIES: Flight = {
  href: '/?province=1',
  img: '/images/missions/saskatchewan/Backburn.webp',
  kicker: 'Everyone together',
  name: 'Open Skies',
  text: 'Every pilot flies the same fires today, on one leaderboard. Hold the towns longer than they do.',
  cta: 'Join the shift',
};

/** The one flight to offer right now: mission 1 to a newcomer, the next mission after that, then the open world. */
export function nextFlight(): Flight {
  const next = nextMission();
  if (!next) return OPEN_WORLD;
  const href = `/?m=${encodeURIComponent(next.id)}`;
  const img = '/images/halloffame/homescreen-bg.webp';
  return missionsDone().done === 0
    ? { href, img, kicker: 'Free, in your browser', name: 'Fight the fire.', text: 'Fly a firefighting helicopter. Eight missions, then all of British Columbia to roam.', cta: 'Fly mission 1' }
    : { href, img, kicker: `Mission ${next.index + 1} of ${CAMPAIGN.length}`, name: next.name, text: next.tagline ?? next.brief, cta: `Fly mission ${next.index + 1}` };
}

/** A picture card that is one big link into a flight. `extra` is trusted markup for the top corner. */
export function flightCard(f: Flight, cls = '', extra = ''): string {
  return (
    `<a class="card cut flight ${cls}" href="${esc(f.href)}">` +
    `<img class="flight-img" src="${f.img}" alt="" /><span class="flight-fade"></span>` +
    `<span class="flight-top"><span class="flight-kick">${esc(f.kicker)}</span>${extra}</span>` +
    `<span class="flight-tx"><b>${esc(f.name)}</b><span>${esc(f.text)}</span><i class="btn secondary sm">${esc(f.cta)}</i></span></a>`
  );
}

export function injectFlightStyles(): void {
  if (document.getElementById('fd-flight-css')) return;
  const s = document.createElement('style');
  s.id = 'fd-flight-css';
  s.textContent = `
.bmf-app .flight { position: relative; display: flex; flex-direction: column; justify-content: space-between; gap: 40px; min-height: 230px; padding: 16px 17px; overflow: hidden; color: var(--text); text-decoration: none; }
.bmf-app .flight:hover { border-color: var(--warm-stroke); }
.bmf-app .flight-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; }
.bmf-app .flight-fade { position: absolute; inset: 0; background: linear-gradient(0deg, rgba(6,9,11,.94) 0%, rgba(6,9,11,.72) 42%, rgba(6,9,11,.12) 78%, rgba(6,9,11,.42) 100%); }
.bmf-app .flight-top, .bmf-app .flight-tx { position: relative; z-index: 1; }
.bmf-app .flight-top { display: flex; align-items: center; justify-content: space-between; gap: 10px; min-height: 26px; }
.bmf-app .flight-kick { font-family: var(--mono); font-size: var(--fs-label); font-weight: var(--fw-bold); letter-spacing: .14em; text-transform: uppercase; color: var(--menu); text-shadow: 0 1px 6px rgba(0,0,0,.8); }
.bmf-app .flight-tx { display: flex; flex-direction: column; align-items: flex-start; }
.bmf-app .flight-tx b { font-size: var(--fs-xl); font-weight: var(--fw-black); line-height: 1.1; }
.bmf-app .flight-tx > span { margin: 6px 0 13px; max-width: 46ch; font-size: var(--fs-body); line-height: 1.45; color: var(--text-subtle); }
.bmf-app .flight-tx i { font-style: normal; }
`;
  document.head.appendChild(s);
}
