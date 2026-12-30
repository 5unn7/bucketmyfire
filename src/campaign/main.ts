/**
 * The Play page: pick a map, pick a helicopter, fly. Served at `/campaign/` and `/open-skies/` (both boot this file), and
 * a flight's MENU button comes back here. The maps are plain links into free roam, where radio jobs come up as you fly.
 * Pure DOM, no Three.
 */
import { injectFonts } from '../three/ui/fonts';
import { injectKitStyles } from '../three/ui/components/base';
import { injectHomeStyles } from '../three/ui/home/styles';
import { DEFS, ic } from '../three/ui/home/icons';
import { currentHeli, mountHeliGrid } from '../three/ui/home/heliGrid';
import { injectShellStyles, applyMotionPref, buildFooter, tabbarMarkup } from '../site/shell';
import { injectFrontShell, frontScene, frontAppbar, spawnFrontEmbers, wireFrontAppbar } from '../site/frontShell';
import { MAPS, OPEN_SKIES, flightCard, injectFlightStyles } from '../site/flights';
import { resetStaleStorage } from '../three/storage/reset';
import { availablePoints } from '../three/ui/profile';

applyMotionPref();
injectFonts();
injectKitStyles();
injectHomeStyles();
injectShellStyles();
injectFrontShell();
injectFlightStyles();
injectPlayStyles();

const game = document.getElementById('game');
if (game) {
  resetStaleStorage(); // the helicopters below read the save, and this page can be the first one opened
  const app = document.createElement('div');
  app.className = 'bmf-app front';
  app.innerHTML = DEFS + markup();
  game.replaceChildren(app);
  document.getElementById('fd-boot')?.remove();
  spawnFrontEmbers(app, 13);
  wireFrontAppbar(app);
  wire(app);
  // Back from a flight can restore this page as it was left, before the jobs just flown.
  window.addEventListener('pageshow', (e) => e.persisted && location.reload());
}

function markup(): string {
  return `
${frontScene()}
${frontAppbar('campaign')}
<div class="pad fhome">
  <header class="pl-head">
    <h1>Pick a map.</h1>
    <p>Fly anywhere. Fires, rescues and supply runs come in on the radio.</p>
  </header>
  <section class="pl-maps" aria-label="Maps">${MAPS.map((m) => flightCard(m)).join('')}</section>
  <section class="pl-hangar" id="helicopter" aria-label="Your helicopter">
    <div class="sec"><span class="tag">Your helicopter</span><span class="line"></span><span class="pts-bal"></span></div>
    <div class="pl-grid"></div>
  </section>
  <section class="pl-skies" aria-label="Open Skies">${flightCard(OPEN_SKIES)}</section>
  ${buildFooter()}
</div>
${tabbarMarkup('campaign')}`;
}

function wire(app: HTMLElement): void {
  const q = <T extends HTMLElement>(sel: string): T => app.querySelector<T>(sel)!;
  const label = (): void => {
    const pts = availablePoints();
    q('.pts-bal').hidden = pts === 0;
    q('.pts-bal').innerHTML = `${ic('spark')}<b>${pts.toLocaleString('en-US')}</b><span>pts</span>`;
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
.bmf-app.front .pl-maps { display: grid; gap: 12px; }
.bmf-app.front .pl-maps .flight { min-height: 200px; }
.bmf-app.front .pl-skies .flight { min-height: 170px; gap: 20px; }
.bmf-app.front .pl-hangar { margin-top: 6px; scroll-margin-top: 80px; }
.bmf-app.front .pl-hangar .sec { margin: 0; }
.bmf-app.front .pts-bal[hidden] { display: none; }
.bmf-app.front .pl-grid .hc-art { flex: none; aspect-ratio: 1; }
@media (min-width: 760px) {
  .bmf-app.front .pl-maps { grid-template-columns: 1fr 1fr; }
  .bmf-app.front .pl-maps .flight { min-height: 330px; }
  .bmf-app.front .pl-grid .hc-art { aspect-ratio: 16 / 9; }
}
`;
  document.head.appendChild(s);
}
