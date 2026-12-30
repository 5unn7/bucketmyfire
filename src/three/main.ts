import * as THREE from 'three';
import { loadMapData } from './maps/loadMap';
import { getRegion } from './maps/registry';
import { LandCrew } from './render/landCrew';
import { Game } from './Game';
import { FramePacer } from './render/framePacer';
import { FrameReadout } from './render/frameReadout';
import { QualityTier } from './render/QualityTier';
import { lowerQuality } from './render/quality';
import { Composer } from './postfx/Composer';
import { loadEnvironment, applyEnvironment } from './render/Environment';
import { ENV, GRADE } from './config';
import { shouldAutostart, defaultProfile } from './ui/Onboarding';
import { HomeScreen } from './ui/home/HomeScreen';
import { NewPilotScreen } from './ui/home/NewPilot';
import { TitleScreen } from './ui/title/TitleScreen';
import { CAMPAIGN, missionById } from './missions/catalog';
import { buildFreeForAll, isFfaId } from './missions/freeforall';
import { buildRoam, isRoamId } from './roam/buildRoam';
import { buildProvince, isProvinceId } from './province/buildProvince';
import { isOnboarded } from './province/career';
import { HELI_MODELS } from './meshes/heliModels';
import { coldStartSeen, hasNamedProfile } from './ui/profile';
import { openLeaderboard } from './ui/Leaderboard';
import { resetStaleStorage } from './storage/reset';
import { installErrorBeacon } from './telemetry/errorBeacon';
import { signalFirstFrame } from './splashSignal';
import { showLoading, hideLoading } from './ui/LoadingOverlay';
import { showBriefing } from './ui/Briefing';
import { injectFonts } from './ui/fonts';
import type { MissionDef } from './missions/types';
import type { EndScreenHooks } from './HUD';

/**
 * 3D entry point + campaign router. The home screen (the HomeScreen hub) is the DEFAULT landing for
 * RETURNING pilots (a saved callsign skips the title cinematic and lands on the hub); a brand-new
 * pilot still gets the cinematic TitleScreen → registration gate, which lands on the SAME hub once a
 * callsign is set. A mission runs only when the URL carries `?m=<id>`: picking a
 * mission, advancing (next), and retrying all navigate via `?m=` and reload, so a refresh resumes
 * the current mission with no Three.js teardown, while a fresh visit to the bare URL always lands
 * on the home screen (we deliberately do NOT persist a "resume into last mission" across sessions —
 * returning pilots see their record on the menu and pick from there).
 *
 * `?autostart` boots straight into the first mission (so the headless QA harness can drive
 * `window.__game`); `?m=<id>` deep-links a specific mission.
 */
const container = document.getElementById('game') as HTMLDivElement;

// Blurring what is behind a panel means blurring the moving game again for every panel, every frame. Phones can't spare it:
// in flight the panels keep their dark fill and lose the blur. Menus, where nothing moves, keep it.
const noBlur = document.createElement('style');
noBlur.textContent = '@media (pointer: coarse) { body > :not(.bmf-app), body > :not(.bmf-app) :not(.bmf-app, .bmf-app *) { -webkit-backdrop-filter: none !important; backdrop-filter: none !important; } }';
document.head.appendChild(noBlur);

// Brand type — inject the self-hosted JetBrains Mono @font-face before any UI paints, so the
// title/hub/HUD render in the real face (font-display:swap keeps the first paint instant on a cold cache).
injectFonts();

// Hard-lock browser zoom for the game session. This is a fixed-viewport app (no scroll, no zoom),
// and main.ts loads ONLY on a play deep-link — never the content front door, which keeps its
// accessibility zoom. iOS Safari IGNORES the `touch-action: none` already on the play surface for
// pinch-zoom (its page magnification rides the non-standard gesture* events), so two-thumb play
// (stick + throttle) otherwise magnifies the whole viewport mid-flight. Swallow those gestures.
lockViewportGestures();

// Crash/error beacon FIRST, so a failure during storage reset / renderer / world construction is
// reported too. Env-gated sink (VITE_ERROR_BEACON_URL); console-only when unset. PII-free.
installErrorBeacon(() => ({
  webgl2: typeof window.WebGL2RenderingContext !== 'undefined',
  dpr: window.devicePixelRatio,
  vw: window.innerWidth,
  vh: window.innerHeight,
}));

// Clean-slate switch: wipe all local game data once if the data epoch was bumped (e.g. after the
// scoring rescale). Runs before anything reads storage (Onboarding/profile/progress/menu).
resetStaleStorage();

const params = new URLSearchParams(location.search);

// Pre-flight (launch-readiness P0.2): on the long tail of devices WebGL2 is disabled, blocked, or
// just absent. Constructing the renderer then throws and the player gets a silent blank screen. A
// capability check up front lets us show a friendly message instead of a black void.
if (webglAvailable()) {
  routeMission();
} else {
  showFatalMessage(
    container,
    'Graphics not supported',
    'Bucket My Fire needs WebGL to run, and this browser/device doesn\'t have it available. ' +
      'Try a different browser, enable hardware acceleration, or update your device.',
  );
}

/** Campaign router: a chosen mission (URL `?m=` / saved / autostart) boots the Game; otherwise we
 *  show the home-screen wizard. Pulled into a function so the WebGL guard above can gate it cleanly. */
function routeMission(): void {
  // Map editor (?editor): the in-3D map sculptor — lazy-loaded so none of it ships in a player's bundle.
  // `?map=<id>` opens a specific map. Bypasses the campaign/title router entirely.
  if (params.has('editor')) {
    void import('./editor/MapEditor').then((m) => m.bootEditor(container, params.get('map') ?? undefined));
    return;
  }

  // Dev tools hub (?dev) + helicopter viewer (?heliview) — lazy-loaded creator/inspector tools kept off the
  // player bundle. The hub gathers the Map Editor, the heli viewer, and the live Config panel in one place.
  if (params.has('dev')) {
    void import('./dev/DevHub').then((m) => m.bootDevHub(container));
    return;
  }
  if (params.has('heliview')) {
    void import('./dev/HeliViewer').then((m) => m.bootHeliViewer(container));
    return;
  }

  // Component-kit gallery (?kit): every kit component × state on one page — the visual-QA surface
  // this repo lacks (no test runner). Lazy-loaded so it never ships in the player bundle.
  if (params.has('kit')) {
    void import('./ui/components/gallery').then((m) => m.mountKitGallery(container));
    return;
  }

  // No `?m=` → TitleScreen is the first screen; PLAY mounts this hub. Returning pilot → HomeScreen;
  // new pilot → the registration gate.
  const openHome = (): void => {
    new HomeScreen(container, CAMPAIGN);
    // The hub is pure DOM with no render loop, so nothing else fires the cold-start splash teardown
    // — without this the splash lingers over the ready hub until the 12s safety net. On a warm-cache
    // reload (the in-game ☰ HOME nav) the splash paints straight into the ~1MB JS-parse stall, which
    // freezes its CSS embers mid-rise — reading as a "broken" frozen spinner. Hand off to the painted
    // hub after two frames, exactly like the TitleScreen reveal.
    requestAnimationFrame(() => requestAnimationFrame(() => signalFirstFrame()));
  };

  // Open Skies (?ffa): the endless FREE-FOR-ALL — the same daily-seeded Saskatchewan for everyone, fires
  // never stop, rack up a personal score. Bypasses the campaign router. No once-per-day lock (unlike the
  // daily): it's a sandbox you can re-enter anytime. Name-gated: a new pilot landing on this deep link
  // registers a callsign first (it's what the board flies under) — see bootNamed.
  if (params.has('ffa')) {
    bootNamed(() => buildFreeForAll(new Date()));
    return;
  }

  // Living Province (?province): the open-world "the map just opens" mode — Open Skies (shared) or a Solo
  // round (`?solo=1`). Dispatch calls emerge over a climbing fire-weather curve and you hold the province's
  // towns. `?region=` picks the map (default SK). Like Open Skies it's a shared daily seed (fair board +
  // ghosts), re-enterable anytime. Name-gated (bootNamed): no callsign → the New Pilot screen pops first.
  if (params.has('roam')) {
    bootNamed(() => buildRoam(new Date(), params.get('region') ?? undefined));
    return;
  }

  if (params.has('province')) {
    bootNamed(() => buildProvince(new Date(), params.get('region') ?? undefined));
    return;
  }

  // `?m=<id>` flies a mission (maps/<region>/missions.ts), name-gated like the open-world modes. Headless QA
  // (`?autostart`) and links to missions that no longer exist boot the province, so they land on a live game.
  const selectedId = params.get('m');
  const selected = selectedId ? missionById(selectedId) : undefined;

  if (selected) {
    bootNamed(() => selected);
  } else if (shouldAutostart() || selectedId) {
    bootMission(buildProvince(new Date(), params.get('region') ?? undefined));
  } else if (hasNamedProfile()) {
    // Returning pilot (saved callsign) → straight to the HomeScreen hub, no title cinematic in the way.
    // The home hub is the DEFAULT landing for everyone who's already played.
    // Headless/deep-link (?m= / ?autostart / ?qa) bypasses this branch and boots the game directly.
    openHome();
  } else {
    // New pilot → the cinematic TitleScreen first; PLAY routes into the branded registration gate
    // (NewPilotScreen), which lands on the SAME hub once a callsign is set.
    new TitleScreen(container, CAMPAIGN, () => {
      new NewPilotScreen(container, openHome);
    });
  }
}

/** Can this device create a WebGL2 context (what THREE.WebGLRenderer requires since r163)?
 *  A false here means the renderer would fail — we show a message instead of a blank canvas. */
function webglAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(window.WebGL2RenderingContext && canvas.getContext('webgl2'));
  } catch {
    return false;
  }
}

/** Suppress the browser's pinch-zoom for the whole game session. iOS Safari does NOT honour
 *  `touch-action: none` for pinch — its page magnification fires the non-standard WebKit `gesture*`
 *  events, so the only reliable block is to preventDefault them (non-passive). Double-tap-zoom is
 *  already killed by the `touch-action: none` on `body.bmf-playing` + the touch controls, and we
 *  deliberately DON'T touch `touchend`/taps here so rapid DROP/throttle taps and menu clicks are
 *  unaffected. No-ops on engines without gesture* events (Chrome/Firefox honour touch-action). */
function lockViewportGestures(): void {
  const swallow = (e: Event): void => {
    if (e.cancelable) e.preventDefault();
  };
  for (const type of ['gesturestart', 'gesturechange', 'gestureend']) {
    document.addEventListener(type, swallow, { passive: false });
  }
}

/** Replace the game container with a centered, styled fatal message (used for the no-WebGL
 *  pre-flight and for context-loss recovery). Pure DOM — no renderer needed. */
function showFatalMessage(host: HTMLElement, title: string, body: string): void {
  host.innerHTML = '';
  const wrap = document.createElement('div');
  wrap.style.cssText =
    'position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;' +
    'justify-content:center;gap:12px;padding:24px;text-align:center;background:#0c1411;' +
    'font-family:system-ui,-apple-system,sans-serif;color:#cdd6e0;';
  const h = document.createElement('div');
  h.textContent = title;
  h.style.cssText = 'font-size:20px;font-weight:700;letter-spacing:0.04em;color:#7fd4ff;';
  const p = document.createElement('div');
  p.textContent = body;
  p.style.cssText = 'font-size:14px;max-width:440px;line-height:1.55;opacity:0.85;';
  wrap.append(h, p);
  host.appendChild(wrap);
  signalFirstFrame(); // no canvas will render on this path — clear the splash so the message shows
}

/**
 * Navigate the campaign by URL, making the `m` deep-link param AUTHORITATIVE while preserving
 * incidental params (e.g. `qa`). Pass a mission id to boot it, or `null` to return to the menu.
 *
 * Why not a bare `location.reload()`: `routeMission()` reads `?m=<id>` with precedence over the
 * localStorage handoff, and a reload keeps the current URL — so when the game was opened via a
 * `?m=` deep link, the in-game MENU button (and NEXT) just re-booted the SAME mission and never
 * reached the menu / advanced. Rewriting the URL here fixes both. (`autostart` is also dropped on
 * the way to the menu so "menu" actually lands on the menu rather than auto-booting mission 0.)
 */
function gotoCampaign(missionId: string | null): void {
  const url = new URL(location.href);
  url.searchParams.delete('daily'); // leaving Daily Burn → never carry ?daily into a campaign/menu nav
  url.searchParams.delete('ffa'); // leaving Open Skies → never carry ?ffa into a campaign/menu nav
  url.searchParams.delete('roam');
  url.searchParams.delete('province'); // leaving the Living Province → never carry ?province into a campaign/menu nav
  url.searchParams.delete('solo'); // a solo flag is per-session — never leak it onto the menu/home URL
  url.searchParams.delete('region'); // drop the picked map too; the home/menu is map-agnostic
  if (missionId) {
    url.searchParams.set('m', missionId);
  } else {
    url.searchParams.delete('m');
    url.searchParams.delete('autostart');
  }
  location.assign(url.toString());
}

/** Boot (or re-boot) Open Skies via `?ffa`, dropping any campaign params. A reload is fine here —
 *  it's the free-for-all's restart (after a crash) and re-entry path, mirroring the province nav. */
function gotoFfa(): void {
  const url = new URL(location.href);
  url.searchParams.delete('m');
  url.searchParams.delete('autostart');
  url.searchParams.delete('daily');
  url.searchParams.delete('province');
  url.searchParams.delete('roam');
  url.searchParams.delete('solo');
  url.searchParams.delete('region');
  url.searchParams.set('ffa', '1');
  location.assign(url.toString());
}

/** Boot (or re-boot) the Living Province via `?province` (a reload, like the FFA restart) — the path after
 *  a stood-down shift and the re-entry point. Preserves `?region` so you re-enter the same province. */
function gotoProvince(): void {
  const url = new URL(location.href);
  url.searchParams.delete('m');
  url.searchParams.delete('autostart');
  url.searchParams.delete('daily');
  url.searchParams.delete('ffa');
  url.searchParams.set('province', '1');
  location.assign(url.toString());
}

/**
 * Boot a live mode (Open Skies / Solo / province) but gate a NAMELESS new pilot behind the registration
 * screen first — you can't fly Open Skies or Solo without a callsign (it's what the leaderboard flies
 * under, and an un-named score posts as a generic "Pilot"). Reached on a DEEP LINK: opening
 * `?province` / `?province&solo=1` / `?ffa` directly (a shared/bookmarked link) skips the TitleScreen →
 * New Pilot flow that named users go through, so we re-assert it here. The mission is built via a thunk
 * AFTER registration so its daily seed reflects the actual boot moment. Headless/QA boots (?qa /
 * ?autostart) skip the gate so the verify:render harness still reaches the game unattended.
 */
function bootNamed(make: () => MissionDef): void {
  if (!hasNamedProfile() && !params.has('qa') && !params.has('autostart')) {
    new NewPilotScreen(container, () => bootMission(make()));
    // The New Pilot screen is pure DOM (no render loop), and on a deep link it mounts WITHOUT the
    // TitleScreen that normally clears the cold-start splash — so hand the splash off here after two
    // frames (the openHome pattern), else it lingers over the registration card until the 12s net.
    requestAnimationFrame(() => requestAnimationFrame(() => signalFirstFrame()));
    return;
  }
  bootMission(make());
}

/**
 * Smart lazy load: paint the Game UI (the pre-flight DISPATCH briefing) INSTANTLY, then build the
 * World behind it. The briefing reads only from the MissionDef, so it shows BEFORE the heavy
 * `new Game()` (World gen + terrain mesh + minimap). The cold-start splash hands off to this painted
 * UI right away; the World builds while the pilot reads the slip, so launching a mission no longer
 * stalls on a multi-second spinner. Tapping Fly calls `game.begin()`, which thaws the paused sim.
 */
function bootMission(mission: MissionDef): void {
  let firstGame: Game | null = null; // the booted Game once built — the live one the briefing's Fly begins
  let beginRequested = false; // pilot tapped Fly before the build landed (rare) — begin the instant it does
  let dismissBriefing: () => void = () => {};
  const requestBegin = (): void => {
    if (firstGame) {
      firstGame.begin(); // thaw the sim + arm the cold-start dial / cinematic fly-in (idempotent)
      dismissBriefing();
    } else {
      beginRequested = true;
    }
  };
  dismissBriefing = showBriefing(container, mission, defaultProfile().name, requestBegin);
  // Hand the cold-start splash off to the painted briefing (mirrors the home-hub reveal): one frame so
  // the briefing is real pixels before the splash fades, then build the World on the NEXT frame so its
  // synchronous construction is hidden behind the interactive briefing, not the static splash.
  requestAnimationFrame(() => {
    signalFirstFrame();
    requestAnimationFrame(async () => {
      try {
        const map = mission.map ?? params.get('region') ?? defaultProfile().mapId;
        // Surveyed maps ship their ground as a file, and a background worker that builds it.
        await Promise.all([loadMapData(map), getRegion(map).geo?.raster && LandCrew.early(mission.seed, { regionId: map, pins: mission.places, homeBase: mission.homeBase })]);
      } catch (err) {
        console.error('[bmf:map]', err);
        showFatalMessage(container, 'MAP DID NOT LOAD', 'The land data for this map could not be downloaded. Check your connection and reload the page.');
        return;
      }
      const game = buildAndRunMission(mission);
      firstGame = game;
      // Headless QA / autostart expects a running, airborne aircraft, and the sim stays FROZEN behind
      // the briefing (inBriefing) until begin() — so auto-begin the instant the Game exists. A pilot tap
      // queued during the (thread-blocking) build also lands here.
      if (params.has('qa') || params.has('autostart') || beginRequested) {
        game.begin();
        dismissBriefing();
      }
    });
  });
}

/** Build the renderer + Game + composer + render loop for `mission` and return the freshly built Game.
 *  Split out of `bootMission` so the pre-flight briefing can paint before this heavy synchronous work
 *  (World gen + terrain mesh + minimap) runs. The returned Game is the FIRST one built — RETRY/NEXT
 *  rebuild a new Game in place via `switchMission` below, which the render loop picks up live. */
function buildAndRunMission(mission: MissionDef): Game {
  // Tier FIRST: it decides whether the post-fx composer runs, which decides whether the renderer's own
  // MSAA backbuffer is worth paying for. With the composer on (med/high) the scene is drawn into the
  // composer's targets and `antialias` buys nothing while still allocating a full multisampled
  // backbuffer — pure bandwidth and GPU memory, and on a phone that memory is the difference between
  // running and losing the context. The low tier renders straight to the canvas, so THERE it is the
  // only anti-aliasing available and stays on.
  const tier = new QualityTier();
  const composerOn = tier.current.bloom > 0;

  // A WebGL context is not guaranteed. On Android it can fail outright (GPU blocklisted, driver OOM,
  // too many live contexts), and Three throws. Uncaught, that left the player staring at a black
  // container with no explanation — say what happened instead.
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: !composerOn, powerPreference: 'high-performance' });
  } catch (e) {
    showFatalMessage(
      container,
      'Graphics unavailable',
      "This browser could not start 3D graphics (WebGL). Try closing other tabs, or open the site in Chrome or Safari.",
    );
    throw e instanceof Error ? e : new Error(String(e));
  }
  renderer.setSize(container.clientWidth, container.clientHeight);
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Cinematic lens: ACES filmic tone mapping rolls the HDR fire core off into film-like
  // highlights instead of clipping to flat white — the single biggest "Hollywood" lever.
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  // Base exposure (lowered from 1.15: that lifted the whole golden-hour frame into a milky wash; a
  // near-neutral exposure keeps deep shadows so the fire + dark smoke read with punch). The render
  // loop multiplies it by the game's reactive lens each frame — smoke dims it, a confirmed douse
  // pops it — which is PRE-tonemap and renderer-level, so even the low tier's bare render gets the
  // storytelling. Recompile-free (toneMappingExposure is a uniform).
  const BASE_EXPOSURE = 1.02;
  renderer.toneMappingExposure = BASE_EXPOSURE;
  container.appendChild(renderer.domElement);

  // Context-loss recovery (launch-readiness P0.2): under mobile memory pressure the GPU can yank
  // the GL context — without this the game freezes on a dead canvas. preventDefault() is required
  // for the browser to consider restoring; we pause the loop and offer a one-tap reload.
  renderer.domElement.addEventListener(
    'webglcontextlost',
    (e) => {
      e.preventDefault();
      renderer.setAnimationLoop(null);
      lowerQuality('crash'); // come back with a lighter picture
      showFatalMessage(
        container,
        'Graphics paused',
        'The graphics context was lost (the device may be low on memory). Tap to resume.',
      );
      container.addEventListener('pointerdown', () => location.reload(), { once: true });
    },
    false,
  );

  // Quality tier (constructed above, before the renderer, so `antialias` could be decided from it):
  // scene complexity (shadows / tessellation / post-fx) is fixed at load; render resolution (DPR) is
  // the one runtime-adaptive lever. Apply the starting DPR before the composer is built below (it
  // reads getPixelRatio() at construction). On mobile that start value is the FLOOR and the watchdog
  // climbs from there — see QualityTier's constructor.
  renderer.setPixelRatio(tier.dpr);
  renderer.shadowMap.enabled = tier.current.shadows;

  // Headless QA (?qa drives __game; ?autostart boots straight into a mission) skips the cold-start
  // ritual — the autopilot/teleport/screenshot flows expect a running, airborne aircraft.
  // Skip the hold-to-spool ritual for headless QA/autostart, AND once the pilot has completed it once
  // before (#9) — after the first time it's a speed bump, so later missions boot engine-running.
  // Open Skies (free-for-all) ALWAYS boots in flight — "no start cycle" (it's a drop-in sandbox, and a
  // respawn is in-flight too). The Living Province / Solo (and campaign/daily) keep the cold-start
  // ritual for a first-time pilot: the very first round parks shut-down on the home pad so the pilot
  // spools the rotors and lifts off from base — then coldStartSeen() boots later rounds engine-running.
  const skipColdStart = params.has('qa') || params.has('autostart') || coldStartSeen() || isFfaId(mission.id);
  // The interactive first-flight coach must be OFF under headless QA — it would interfere with the
  // verify:render scoop→drop autopilot (a hard CI deploy gate). Real boots leave it on; the Game
  // gates it further to a new pilot's first campaign mission.
  const disableCoach = params.has('qa') || params.has('autostart');
  // QA / dev: fly ANY airframe regardless of unlock progress with ?heli=<id> (bell-205a1 | bell-212 |
  // uh-60), e.g. ?m=first-light&autostart&heli=uh-60. Unknown ids fall back to the saved default.
  const heliOverride = params.get('heli');
  // QA / dev: force the world MAP regardless of the saved pick with ?region=<id> (e.g.
  // ?region=british-columbia). Unknown ids fall back to the default map (saskatchewan, now the
  // true-shape rectangular playfield) inside World.getRegion, so a typo can't crash the boot.
  const regionOverride = params.get('region');
  // QA / dev: force the Living Province ONBOARDING arc on (`?onboard=1`) or off (`?onboard=0`) regardless of
  // career.onboarded — so a dogfood can re-see (or skip) a new pilot's guided first shift without wiping
  // localStorage. Absent → the real rule (off under headless qa; else on until the pilot's first shift).
  const onboardParam = params.get('onboard');
  // Solo session (the map-pick "fly alone" path): `?solo=1` runs the province dispatch PRIVATELY — no
  // ghost pilots, no shared board. Read once and passed to every (re)built Game so a retry stays solo.
  const soloParam = params.get('solo') === '1' || isRoamId(mission.id); // free roam is private too
  let profile = defaultProfile();
  if (heliOverride && HELI_MODELS[heliOverride]) profile = { ...profile, heliId: heliOverride };
  if (regionOverride) profile = { ...profile, mapId: regionOverride };

  // The live Game. `let`, because RETRY and NEXT now rebuild it IN PLACE (no page reload): the
  // renderer, composer, window listeners, and the render loop below are created ONCE and reused, and
  // only the Game (scene graph + sims + HUD) is torn down and rebuilt. Every closure below reads
  // `game` from this scope, so a reassignment is picked up transparently on the next frame.
  let tBoot = performance.now(); // restarted by switchMission: the loading grace below is per mission
  let game = buildGame(mission);
  let firstFrameLogged = false;
  let aroundLoaded = false; // the world waits, clock and all, behind the loading screen
  let switching = false; // a RETRY/NEXT is being built
  let buildComplete = false; // deferred (lakes/rivers/roads) scene build — pumped a few ms/frame after first frame
  let tBuilt = performance.now(); // also restarted by switchMission: how long the land around you may hold the loader
  if (params.has('qa')) console.log('[boot] Game constructed in', Math.round(tBuilt - tBoot), 'ms');

  // Bloom post-process (B3) — fire/sun glow, render path chosen by tier at load. Re-aimed at the
  // new scene/camera on each in-place switch via composer.setScene (see switchMission).
  const composer = new Composer(renderer, game.scene, game.camera, tier);

  // Adaptive resolution: the watchdog scales DPR up/down within the device range under
  // sustained load / headroom. Re-apply it to the renderer AND the composer (which draws
  // the on-screen image) in lockstep — recompile-free, just a render-target resize.
  tier.onDpr((dpr) => {
    renderer.setPixelRatio(dpr);
    composer.setPixelRatio(dpr);
  });

  // Image-based environment lighting (downloaded CC0 HDRI). Loaded + PMREM-prefiltered ONCE
  // (cached in the module), applied as `scene.environment` for specular reflections + soft ambient
  // on the heli body and lake water — the procedural sky dome stays the visible background. Gated
  // OFF on the low tier. Re-applied to each new scene on the in-place mission switch below.
  let envTex: THREE.Texture | null = null;
  if (ENV.enabled && tier.current.name !== 'low') {
    void loadEnvironment(renderer).then((tex) => {
      envTex = tex;
      applyEnvironment(game.scene, tex); // the scene live at resolve time (first mission, or a later one)
    });
  }

  // Live tuning panel (dev only): an auto-generated slider board over every config.ts block.
  // Toggle with the backtick key or the ⚙ button. Lazy-imported so it stays out of a player's
  // bundle; gated like __game plus an explicit ?tune for opening it on a prod ?qa session.
  if (import.meta.env.DEV || params.has('qa') || params.has('tune')) {
    void import('./dev/ConfigPanel').then((m) => m.mountConfigPanel()).catch(() => {});
  }

  function resize(): void {
    const w = container.clientWidth;
    const h = container.clientHeight;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    game.resize(w / h);
  }
  window.addEventListener('resize', resize);
  // A phone rotate fires 'orientationchange' (and sometimes only that), so re-run the Hor+ FOV /
  // portrait framing immediately on rotate, not just on a width 'resize'.
  window.addEventListener('orientationchange', resize);

  // Tab-blur pause (launch-readiness): a hidden tab keeps Web Audio playing through a throttled rAF —
  // i.e. the rotor drone blares on in the background. Suspend audio + skip stepping while hidden, and
  // reseed the clock on return so a single resume frame can't lurch the sim.
  let hidden = document.hidden;
  document.addEventListener('visibilitychange', () => {
    hidden = document.hidden;
    game.setActive(!hidden);
  });

  // dt is derived from the rAF timestamp Three hands the loop. The first frame only seeds the
  // clock and bails: dt must be > 0 or the sim's acceleration term (Δvel / dt) divides by zero.
  let prevTime = 0;
  const pacer = new FramePacer();
  const readout = params.has('fps') ? new FrameReadout(renderer, document.body) : null; // test flights on a real phone
  let loopErrorReported = false; // surface a frame-throw to the beacon ONCE, then keep going
  let consecutiveThrows = 0; // a PERSISTENT throw (NaN-poisoned sim / broken pass) → recover screen
  const LOOP_FATAL_AFTER = 60; // ~1s of solid throwing = unrecoverable; reload beats a silent 60fps spin
  renderer.setAnimationLoop((time: number) => {
    if (hidden) {
      prevTime = 0; // tab backgrounded — skip stepping; reseed the clock so resume doesn't lurch
      return;
    }
    if (prevTime === 0) {
      prevTime = time;
      return;
    }
    const raw = Math.min((time - prevTime) / 1000, 1 / 10); // clamp big stalls so physics stays sane
    const dt = pacer.next(raw);
    const gap = time - prevTime;
    prevTime = time;
    // GUARD THE LOOP. A throw escaping this rAF callback kills setAnimationLoop forever — the scene
    // freezes, audio keeps playing, controls go dead (the prod-freeze class: a bad mesh merge, a NaN,
    // a streamed builder regression). Swallow a TRANSIENT throw so rAF keeps scheduling: a bad frame
    // degrades to a dropped frame, not a permanent freeze. Re-surface it ONCE on a macrotask so the
    // global 'error' listener (→ console + error beacon) records it without re-killing the loop. But
    // a PERSISTENT throw (every frame — a corrupt sim or a broken pass) would otherwise spin silently
    // at 60fps on a black canvas, which is no better than the old freeze — so after ~1s of solid
    // throwing, stop the loop and show a tap-to-reload screen (mirrors the context-loss recovery).
    try {
      if (!aroundLoaded) {
        aroundLoaded = game.loadAround(40) || performance.now() - tBuilt > 9000; // never hold a slow phone for good
        if (!aroundLoaded) return;
        hideLoading(); // a RETRY waits behind the loader; no-op otherwise
      }
      tier.sample(raw); // adaptive frame-time watchdog (scales DPR down under load, up under headroom)
      const t0 = performance.now();
      game.update(dt);
      const t1 = performance.now();
      // Reactive lens: exposure rides the renderer (all tiers — smoke dims, a douse pops); the
      // flash/warm/vignette signals ride the composer's grade uniforms (med/high).
      renderer.toneMappingExposure =
        BASE_EXPOSURE * game.lens.exposure * (1 + game.lens.flash * GRADE.flashExposure);
      composer.render(renderer, game.scene, game.camera, game.sunDir, game.hazeSources, game.lens, game.exhaust);
      readout?.frame(gap, t1 - t0, performance.now() - t1);
      if (params.has('qa') && !firstFrameLogged) {
        firstFrameLogged = true;
        console.log('[boot] first frame at', Math.round(performance.now() - tBoot), 'ms (since Game ctor start)');
      }
      signalFirstFrame(); // first mission frame is on screen — fade out the cold-start splash
      // Stream the deferred scene build (lakes/rivers/roads/yards) in a few ms/frame now that the
      // first frame is up — it fills in under the cold-start spool instead of having frozen the boot.
      if (!buildComplete) buildComplete = game.pumpBuild(6);
      consecutiveThrows = 0; // a clean frame clears the persistent-throw count
    } catch (err) {
      if (!loopErrorReported) {
        loopErrorReported = true;
        console.error('[bmf:loop] frame threw — recovering (subsequent frames continue):', err);
        setTimeout(() => {
          throw err; // re-throw off the rAF stack → caught by window 'error' → beacon, loop survives
        });
      }
      if (++consecutiveThrows >= LOOP_FATAL_AFTER) {
        renderer.setAnimationLoop(null); // every frame is throwing — stop the silent spin
        signalFirstFrame(); // tear down the cold-start splash so the recover screen is visible
        showFatalMessage(container, 'Something went wrong', 'The game hit an unexpected error. Tap to reload.');
        container.addEventListener('pointerdown', () => location.reload(), { once: true });
      }
    }
  });

  /** Construct a Game for `m` with its end-hooks + (dev/QA) debug handle. The renderer/composer/tier
   *  are the shared ones captured above — only the Game itself is per-mission. */
  function buildGame(m: MissionDef): Game {
    // Onboarding only applies to the Living Province, and only a NEW pilot's first shift (career.onboarded
    // flips after it). Resolved per-build so a RETRY after onboarding correctly drops the teaching arc.
    const onboarding = !m.living
      ? false
      : onboardParam === '1'
        ? true
        : onboardParam === '0'
          ? false
          : !params.has('qa') && !isOnboarded();
    const g = new Game(container, tier, m, profile, makeEndHooks(m), { skipColdStart, disableCoach, onboarding, solo: soloParam });
    // Debug/QA hook: lets a test harness read flight/game/mission state. On in dev always; in a prod
    // build only when `?qa` is present — re-pointed so a switched-to mission stays inspectable.
    if (import.meta.env.DEV || params.has('qa')) {
      (window as unknown as Record<string, unknown>).__game = g;
    }
    return g;
  }

  /** Switch missions WITHOUT a page reload: dispose the old Game (closes its audio context, detaches
   *  its listeners + DOM overlays, frees its GPU resources), build the new one, re-aim the composer
   *  at its scene/camera, and rewrite the `?m=` deep link so a refresh resumes the right mission. This
   *  is the Phase-2 win — it removes a full bundle re-parse + renderer rebuild from every retry/advance. */
  function switchMission(m: MissionDef, brief: boolean): void {
    if (switching) return; // a double tap must not build two games
    switching = true;
    // Every Game is built PAUSED and stays so until begin(), so each switch has to call it: from the briefing's
    // Fly button on a new mission, by itself on a retry. A switch that never does leaves a frozen picture.
    let built: Game | null = null;
    let flyNow = !brief;
    let dismissBriefing: () => void = () => {};
    const start = (): void => {
      flyNow = true;
      if (!built || !aroundLoaded) showLoading(); // tapped before the land is in: the loop hides it again
      built?.begin();
      dismissBriefing();
    };
    if (brief) dismissBriefing = showBriefing(container, m, defaultProfile().name, start);
    else showLoading();
    // Two frames so the briefing or loader paints before the constructor blocks the thread.
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        game.dispose();
        game = built = buildGame(m);
        buildComplete = false; // the new Game has its own deferred queue to pump
        aroundLoaded = false; // and its own land to load before the first frame
        tBoot = tBuilt = performance.now();
        composer.setScene(game.scene, game.camera);
        applyEnvironment(game.scene, envTex); // re-point the cached env map at the freshly built scene
        const url = new URL(location.href);
        url.searchParams.delete('daily'); // a campaign switch never carries a stale ?daily
        url.searchParams.set('m', m.id);
        history.replaceState(null, '', url.toString());
        switching = false;
        if (flyNow) game.begin();
      }),
    );
  }

  // Dev/QA hook (gated exactly like __game): drive an in-place mission switch headlessly, e.g.
  // `window.__switchMission('three-towns', true)` (true = with its briefing, as NEXT does), so the dispose→rebuild path can be exercised without
  // playing a mission to its end screen. Never present in a normal player's prod bundle.
  if (import.meta.env.DEV || params.has('qa')) {
    (window as unknown as Record<string, unknown>).__switchMission = (id: string, brief = false): void =>
      switchMission(missionById(id) ?? mission, brief);
  }

  /** End-banner + in-game buttons. RETRY and NEXT rebuild in place (instant — no reload); MENU still
   *  navigates back to the home screen via a reload (it crosses into the TitleScreen's own renderer). */
  function makeEndHooks(m: MissionDef): EndScreenHooks {
    // Open Skies (free-for-all): the run is endless, so the end screen is only ever reached by a CRASH.
    // RETRY restarts a fresh Open Skies (recovers from the wreck); MENU returns to the hub; the board is
    // this session's per-day FFA board. No campaign NEXT.
    if (isFfaId(m.id)) {
      return {
        hasNext: false,
        onNext: () => gotoCampaign(null),
        onRetry: () => gotoFfa(), // restart the free-for-all
        onMenu: () => gotoCampaign(null),
        onLeaderboard: () => openLeaderboard([...CAMPAIGN, m], m.id),
      };
    }
    // Living Province: the end screen is reached when the province is overrun (stood down). RETRY re-opens
    // a fresh shift on today's province; MENU returns to the hub; the board is this province's per-day board.
    if (isProvinceId(m.id)) {
      return {
        hasNext: false,
        onNext: () => gotoCampaign(null),
        onRetry: () => gotoProvince(), // fly the province again after a stand-down
        onMenu: () => gotoCampaign(null),
        onLeaderboard: () => openLeaderboard([...CAMPAIGN, m], m.id),
      };
    }
    // Advance stays within the SAME map (each map owns its own campaign), so per-map indices are honoured.
    const next = CAMPAIGN.find((c) => (c.map ?? '') === (m.map ?? '') && c.index === m.index + 1);
    return {
      hasNext: !!next,
      onNext: () => {
        if (next) switchMission(next, true); // in-place advance, briefing first
      },
      onRetry: () => switchMission(m, false), // in-place restart, straight back into flight
      onMenu: () => gotoCampaign(null), // drop ?m= (+ autostart) so the router lands on the home screen
      onLeaderboard: () => openLeaderboard(CAMPAIGN, m.id),
    };
  }

  // Hand the freshly built Game back so the (external) pre-flight briefing's Fly button can begin it.
  return game;
}
