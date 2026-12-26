/**
 * HomeScreen — the branded main-menu HUB. A warm "fight"-register dispatch board: the pilot dossier
 * (callsign · rank · career · global rank · XP) + the PROVINCE Mission card (the game's open-world front
 * door), with the gear promo below and a fixed bottom RAIL (Home · Missions · Open Skies · Solo · Hangar · Shop).
 * Single-viewport / no-scroll per CLAUDE.md.
 *
 * Pure DOM over the shared `.bmf-app` stylesheet (styles.ts) — no Three. The Mission card + rail tabs open
 * the branded panels (menus.ts): Open Skies is the live shared lobby, Solo picks a map to fly alone, Shop
 * is its own screen; Board + Settings live on the dossier card. main.ts stays the routing authority.
 */
import type { MissionDef } from '../../missions/types';
import { loadProfile, availablePoints, MAPS } from '../profile';
import { PROVINCE_COPY } from '../../province/strings';
import { careerScore, rankFor, nextRankProgress } from '../../missions/rank';
import { isConfigured, fetchCareerStanding } from '../../leaderboard/client';
import { setMenuCatalog, navigateRail, openSettings, openBoard, openLiveFires } from './menus';
import { railNav } from './rail';
import { missionsDone } from '../missionList';
import { injectHomeStyles, spawnEmbers } from './styles';
import { attachCardGlow } from '../fx/cardGlow';
import { DEFS, FLAME_ONLY, HELMET, ic } from './icons';
import { fetchActiveFires, fetchReportedFires, fetchSummary, getCountryPref } from '../../livefire/client';
import { filterCountry, filterReportedCountry, countFires, countryLabel } from '../../livefire/normalize';
import { LIVEFIRE_COPY } from '../../livefire/strings';

export class HomeScreen {
  private root: HTMLDivElement;
  private disposed = false;
  private glowOff: () => void = () => {};

  constructor(parent: HTMLElement, catalog: MissionDef[]) {
    injectHomeStyles();
    // Seed the rail router: the catalog the Board reads.
    setMenuCatalog(catalog);
    this.root = document.createElement('div');
    this.root.className = 'bmf-app home';
    this.root.innerHTML = DEFS + this.markup();
    parent.appendChild(this.root);
    const embers = this.root.querySelector<HTMLElement>('.embers');
    if (embers) spawnEmbers(embers, 13);
    this.wire();
    this.glowOff = attachCardGlow(this.root); // faint cursor spotlight + floating glazing rim on the glass cards
    this.loadGlobalRank();
    this.loadLiveFires();
  }

  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.glowOff();
    this.root.remove();
  }

  // ---- markup ----------------------------------------------------------------
  private markup(): string {
    const profile = loadProfile();
    const name = (profile?.name || 'Pilot').toUpperCase();

    const pts = careerScore();
    const wallet = availablePoints(); // the spendable points balance (career minus what's been spent on aircraft)
    const rank = rankFor(pts);
    const np = nextRankProgress(pts);
    const missions = missionsDone();
    const xpLine = np.next ? `${np.next.name} in ${np.remaining.toLocaleString('en-US')}` : 'Top rank';

    // The home hero is the PROVINCE front door now (the campaign retired — the province IS the game).
    // Backdrop = the region's map-card art; the copy is the locked creative-director slate (strings.ts).
    const regionName = MAPS[0].name;
    const provinceImg = MAPS[0].imageUrl;

    // A neutral loading skeleton, never a "#–" stub (which reads as broken for the async beat). loadGlobalRank()
    // settles it to a real "#N Global" or drops the badge when there's no standing yet.
    const grank = isConfigured() ? `<div class="badge grank loading" aria-hidden="true"><span class="sk"></span></div>` : '';

    return `
<div class="scene"></div><div class="embers"></div>
<div class="pad">

  <!-- ambient fire data strip — slim world-state ticker at the top; taps to open the full fire map.
       Settles from the CIFFC summary (same source as the old fire banner) via loadLiveFires(). -->
  <button class="datastrip rise d1" data-act="fires" aria-label="Live wildfire tracker">
    <span class="ds-ic">${ic('fire')}</span>
    <span class="ds-text" data-ds-strip>${LIVEFIRE_COPY.title}</span>
    <span class="ds-arr">${ic('chevron-right')}</span>
  </button>

  <!-- profile / dossier — compact identity card (brand row removed; board+settings inline with name) -->
  <header class="card warm cut rise d2">
    <div class="row" style="gap:11px;align-items:center;">
      <div class="helmet"><div class="clip">${HELMET}<span class="sheen"></span></div></div>
      <div class="grow" style="min-width:0;">
        <div class="row between" style="gap:6px;align-items:center;">
          <span class="h-screen doss-name">${name}</span>
          <div class="row" style="gap:5px;flex-shrink:0;">
            ${grank}
            <button class="iconbtn" data-act="board" aria-label="Leaderboard">${ic('trophy')}</button>
            <button class="iconbtn" data-act="settings" aria-label="Settings">${ic('settings')}</button>
          </div>
        </div>
        <div class="row" style="gap:8px;margin-top:5px;flex-wrap:wrap;">
          <span class="rank" style="--rk:${rank.color}"><i></i>${rank.name}</span>
          <span class="pts-ic mono" style="font-size:var(--fs-meta);color:var(--dim);">${ic('spark')}<b>${wallet.toLocaleString('en-US')}</b> pts</span>
        </div>
      </div>
    </div>
    <div style="margin-top:9px;">
      <div class="barrow"><span class="l">Rank advance</span><span class="r">${xpLine}</span></div>
      <div class="bar"><i style="width:${Math.round(np.frac * 100)}%"></i></div>
    </div>
  </header>

  <div class="zone z-cont">
  <!-- the province MISSION CARD — the game's open-world front door (pick aircraft → fly the shift) -->
  <div class="sec rise d3"><span class="tag">Dispatch</span><span class="line"></span><span class="stamp">${regionName}</span></div>
  <article class="artcard rise d3" data-act="province">
    ${provinceImg ? `<img class="img" src="${provinceImg}" alt="">` : `<div class="fallback"><b>SK</b></div>`}
    <div class="scrim"></div>
    <div class="brackets"><i></i><i></i><i></i></div>
    <div class="inner">
      <div class="row" style="gap:7px;"><span class="chip">${FLAME_ONLY}${PROVINCE_COPY.chip}</span><span class="chip ghost reg">${ic('pin')}${regionName}</span></div>
      <div class="grow" style="min-height:8px;"></div>
      <h2 class="h-big">${PROVINCE_COPY.headline}</h2>
      <p class="clamp2" style="margin-top:8px;font-size:var(--fs-body);line-height:1.42;color:var(--text-subtle);max-width:32ch;text-shadow:0 1px 6px rgba(0,0,0,0.75);">${PROVINCE_COPY.sub}</p>
      <div class="row" style="gap:10px;margin-top:14px;">
        <button class="btn ember grow" data-act="province">${ic('play')}${PROVINCE_COPY.cta}</button>
        <button class="btn secondary grow" style="white-space:nowrap;" data-act="missions">Missions ${missions.done}/${missions.total}</button>
      </div>
    </div>
  </article>
  </div>

  <div class="zone z-shop">
  <!-- gear promo — opens the standalone bucketmyfire storefront. Desktop shows the section label; the
       banner shows on phone/tablet too and drops only on the shortest viewports (styles.ts). -->
  <div class="sec shop-sec rise d4"><span class="tag">BMF Gear</span><span class="line"></span><span class="stamp">Coming soon</span></div>
  <button class="shopbanner card warm cut rise d4" data-act="shop" aria-label="Open the BMF Gear store">
    <span class="sb-art" aria-hidden="true"><img src="/images/cardsbg/wearthefightbg.webp" alt="" loading="lazy" /></span>
    <span class="sb-ic">${ic('shop')}</span>
    <span class="sb-copy">
      <span class="sb-title">Wear the fight.</span>
      <span class="sb-sub">Gear built around the fight. The first collection is in final prep.</span>
    </span>
    <span class="sb-go">${ic('chevron-right')}</span>
  </button>
  </div>

</div>

${railNav('home')}`;
  }

  // ---- wiring ----------------------------------------------------------------
  private wire(): void {
    // Content actions (boot a mission / open the wizard) route through the HomeNav callbacks.
    this.root.querySelectorAll<HTMLElement>('[data-act]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        this.act(el.dataset.act || '');
      });
    });
    // Rail tabs route through the shared menu router so the rail stays live across every panel.
    this.root.querySelectorAll<HTMLElement>('.rail [data-rail]').forEach((el) => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        navigateRail(el.dataset.rail || 'home');
      });
    });
  }

  private act(name: string): void {
    switch (name) {
      case 'province':
        return navigateRail('coop'); // open the province lobby (pick aircraft → Fly)
      case 'missions':
        return navigateRail('missions');
      case 'shop':
        return navigateRail('shop'); // navigates to the standalone bucketmyfire storefront in the same tab
      case 'fires':
        return openLiveFires(); // the live wildfire tracker overlay
      case 'board':
        return openBoard();
      case 'settings':
        return openSettings();
    }
  }

  private loadGlobalRank(): void {
    const el = this.root.querySelector<HTMLElement>('.grank');
    if (!el) return; // unconfigured → no badge was rendered
    // Settle the loading skeleton to a real standing, or drop the badge when there's none yet — the dossier
    // never carries a "#–" / perpetually-spinning placeholder.
    const settle = (rank: number | null): void => {
      if (this.disposed) return;
      if (rank == null) {
        el.remove();
        return;
      }
      el.classList.remove('loading');
      el.removeAttribute('aria-hidden');
      el.innerHTML = `<b>#${rank}</b><span>Global</span>`;
    };
    const p = loadProfile();
    if (!p?.name) {
      settle(null);
      return;
    }
    fetchCareerStanding(p.name)
      .then((s) => settle(s ? s.rank : null))
      .catch(() => settle(null));
  }

  /** Settle the data strip's fire count from the live feed (best-effort). The active count comes from the
   *  REPORTED feed (the same fires the map plots + the front-door home shows), paired with the CIFFC
   *  summary's season area — so every "active fires" number in the app agrees. The reported feed is
   *  Canada-only, so for US/MX (or a down feed) we fall back to the summary, then to the satellite
   *  clustered count. The strip stays tappable in every state — a quiet/offline result just softens the
   *  line without hiding the fire-map entry point. */
  private loadLiveFires(): void {
    const el = this.root.querySelector<HTMLElement>('[data-ds-strip]');
    if (!el) return;
    const country = getCountryPref(); // defaults to Canada
    Promise.all([fetchReportedFires().catch(() => null), fetchSummary().catch(() => null)])
      .then(([feed, summary]) => {
        if (this.disposed) return;
        const sumLive = !!summary && summary.meta.status === 'live';
        // Canada → the reported-feed active count is canonical (matches the map dots + the front door).
        if (feed && feed.meta.status === 'live' && country === 'CA') {
          const n = filterReportedCountry(feed.fires, country).length;
          el.textContent = sumLive && summary!.areaBurnedHa > 0
            ? LIVEFIRE_COPY.bannerActiveAndArea(n, summary!.areaBurnedHa)
            : LIVEFIRE_COPY.bannerSub(n, countryLabel(country));
          return;
        }
        // Reported feed down (or US/MX, which it doesn't cover) → the authoritative national summary.
        if (sumLive && (summary!.activeFires > 0 || summary!.areaBurnedHa > 0)) {
          el.textContent = LIVEFIRE_COPY.bannerSummary(summary!);
          return;
        }
        this.fallbackLiveFireCount(el); // both down/empty → the satellite count
      })
      .catch(() => {
        if (!this.disposed) this.fallbackLiveFireCount(el);
      });
  }

  /** Fallback banner line: the clustered satellite hotspot count for the saved country. */
  private fallbackLiveFireCount(el: HTMLElement): void {
    const country = getCountryPref(); // defaults to Canada
    const label = countryLabel(country);
    fetchActiveFires()
      .then((feed) => {
        if (this.disposed) return;
        if (feed.meta.status !== 'live') {
          el.textContent = LIVEFIRE_COPY.bannerOffline;
          return;
        }
        const n = countFires(filterCountry(feed.hotspots, country));
        el.textContent = n > 0 ? LIVEFIRE_COPY.bannerSub(n, label) : LIVEFIRE_COPY.bannerQuiet(label);
      })
      .catch(() => {
        if (!this.disposed) el.textContent = LIVEFIRE_COPY.bannerOffline;
      });
  }
}
