/**
 * The Play page: the one place to choose what to fly. `/campaign/` opens on the missions and `/open-skies/` on the
 * shared shift; both boot this file, and a flight's MENU button comes back here (`#open-world` for free flying).
 * Everything on it is a plain link into the game, plus the helicopter picker. Pure DOM, no Three.
 */
import { injectFonts } from '../three/ui/fonts';
import { injectKitStyles } from '../three/ui/components/base';
import { makeTabs } from '../three/ui/components';
import { injectHomeStyles } from '../three/ui/home/styles';
import { DEFS, ic } from '../three/ui/home/icons';
import { setMenuCatalog } from '../three/ui/home/menus';
import { currentHeli, mountHeliGrid } from '../three/ui/home/heliGrid';
import { injectShellStyles, applyMotionPref, buildFooter, tabbarMarkup, openNotify } from '../site/shell';
import { injectFrontShell, frontScene, frontAppbar, spawnFrontEmbers, wireFrontAppbar } from '../site/frontShell';
import { OPEN_SKIES, OPEN_WORLD, SOLO_SHIFT, flightCard, injectFlightStyles } from '../site/flights';
import { resetStaleStorage } from '../three/storage/reset';
import { injectMissionListStyles, missionListHtml, missionsDone } from '../three/ui/missionList';
import { CAMPAIGN } from '../three/missions/catalog';
import { availablePoints } from '../three/ui/profile';

const TABS = [
  { id: 'missions', label: 'Missions', title: 'Eight missions.', sub: 'Finish one to open the next. New helicopters open on the way.' },
  { id: 'open-world', label: 'Open world', title: 'Fly anywhere.', sub: 'No order and no clock. Pick a province and take off.' },
  { id: 'open-skies', label: 'Open Skies', title: 'Same fire, every pilot.', sub: 'One shared shift a day, and one leaderboard.' },
] as const;

applyMotionPref();
injectFonts();
injectKitStyles();
injectHomeStyles();
injectShellStyles();
injectFrontShell();
injectFlightStyles();
injectMissionListStyles();
injectPlayStyles();

const game = document.getElementById('game');
if (game) {
  resetStaleStorage(); // the list below reads the save, and this page can be the first one opened
  setMenuCatalog(CAMPAIGN);
  const app = document.createElement('div');
  app.className = 'bmf-app front';
  app.innerHTML = DEFS + markup();
  game.replaceChildren(app);
  document.getElementById('fd-boot')?.remove();
  spawnFrontEmbers(app, 13);
  wireFrontAppbar(app);
  wire(app);
  // Back from a flight can restore this page as it was left, before the win.
  window.addEventListener('pageshow', (e) => e.persisted && location.reload());
}

function markup(): string {
  return `
${frontScene()}
${frontAppbar('campaign')}
<div class="pad fhome">
  <header class="pl-head">
    <h1></h1>
    <p></p>
  </header>
  <div class="pl-tabs"></div>
  <section class="pl-panel"></section>
  <section class="pl-hangar" id="helicopter" aria-label="Your helicopter">
    <div class="sec"><span class="tag">Your helicopter</span><span class="line"></span><span class="pts-bal"></span></div>
    <div class="pl-grid"></div>
  </section>
  ${buildFooter()}
</div>
${tabbarMarkup('campaign')}`;
}

function panel(tab: number): string {
  if (tab === 0) return missionListHtml();
  if (tab === 2) return `<div class="pl-cards one">${flightCard(OPEN_SKIES)}</div>`;
  return (
    `<div class="pl-cards">${flightCard(OPEN_WORLD)}${flightCard(SOLO_SHIFT)}</div>` +
    `<p class="pl-soon">Alberta and Ontario are being built. <button type="button" class="btn ghost sm" data-soon>${ic('bell')}Tell me when</button></p>`
  );
}

function wire(app: HTMLElement): void {
  const q = <T extends HTMLElement>(sel: string): T => app.querySelector<T>(sel)!;
  const { done, total } = missionsDone();

  const show = (i: number): void => {
    q('.pl-head h1').textContent = TABS[i].title;
    q('.pl-head p').textContent = i === 0 && done === total ? 'All eight done. Fly them again for three stars.' : TABS[i].sub;
    q('.pl-panel').innerHTML = panel(i);
  };
  const tabs = makeTabs(TABS.map((t, i) => (i === 0 ? `${t.label} ${done}/${total}` : t.label)), (i) => {
    show(i);
    history.replaceState(null, '', `#${TABS[i].id}`); // so Back from a flight lands on the same tab
  }, 'fight');
  q('.pl-tabs').appendChild(tabs.el);
  const pick = (): void => {
    const wanted = location.hash.slice(1) || (location.pathname.startsWith('/open-skies') ? 'open-skies' : 'missions');
    const i = Math.max(0, TABS.findIndex((t) => t.id === wanted));
    tabs.select(i);
    show(i);
  };
  pick();
  window.addEventListener('hashchange', pick);

  q('.pl-panel').addEventListener('click', (e) => {
    if ((e.target as HTMLElement).closest('[data-soon]')) openNotify('alberta');
  });

  const label = (): void => {
    q('.pts-bal').innerHTML = `${ic('spark')}<b>${availablePoints().toLocaleString('en-US')}</b><span>pts</span>`;
    q('.pl-hangar .tag').textContent = `Flying the ${currentHeli().name}`;
  };
  mountHeliGrid(q('.pl-grid'), label);
  label();
}

function injectPlayStyles(): void {
  const s = document.createElement('style');
  s.textContent = `
.bmf-app.front .pl-head { padding: 4px 2px 0; }
.bmf-app.front .pl-head h1 { margin: 0; font-size: var(--fs-banner); font-weight: var(--fw-black); line-height: 1.08; }
.bmf-app.front .pl-head p { margin: 6px 0 0; font-size: var(--fs-md); line-height: 1.45; color: var(--dim); }
.bmf-app.front .pl-tabs > div { display: grid !important; grid-template-columns: repeat(3, 1fr); border-radius: var(--r-lg) !important; max-width: 560px; }
.bmf-app.front .pl-tabs button { min-height: 44px; padding: 6px 4px !important; border-radius: var(--r-md) !important; white-space: nowrap; }
.bmf-app.front .pl-cards { display: grid; gap: 12px; }
.bmf-app.front .pl-soon { display: flex; align-items: center; flex-wrap: wrap; gap: 8px 12px; margin: 12px 0 0; font-size: var(--fs-sm); color: var(--dim); }
.bmf-app.front .pl-hangar { margin-top: 10px; scroll-margin-top: 80px; }
.bmf-app.front .pl-hangar .sec { margin: 0; }
.bmf-app.front .pl-grid .hc-art { flex: none; aspect-ratio: 1; }
@media (min-width: 760px) {
  .bmf-app.front .pl-cards:not(.one) { grid-template-columns: 1.5fr 1fr; }
  .bmf-app.front .pl-cards .flight { min-height: 330px; }
  .bmf-app.front .pl-grid .hc-art { aspect-ratio: 16 / 9; }
}
`;
  document.head.appendChild(s);
}
