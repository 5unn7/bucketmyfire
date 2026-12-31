# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

**bucketmyfire** (bucketmyfire.com) has grown from "a game" into a **wildfire website** built
around a mobile-browser helicopter simulator. Three public surfaces share **one** design
system and ship from **one** static client-side build:

1. **The game** — fly over northern Saskatchewan (and BC/AB/ON), scoop water into a slung Bambi
   bucket from lakes, and fight wildfire before it overruns the towns. Real-3D Three.js
   (`src/three/`), entirely client-side.
2. **A live wildfire tracker** — the front door is a live window onto *real* wildfire across
   Canada (agency-reported active fires, out-of-control count, area burned, satellite hotspots,
   fire weather) sourced from **CIFFC + CWFIS**, with a full Leaflet map overlay
   (`src/three/livefire/`). Keyless public feeds; an honest view, **not** an emergency tool.
3. **The Fireline + merch** — a tribute page (`/fireline/` → `src/halloffame/main.ts`; renamed from "Hall of Fame" 2026-06-12, redirect stub at the old path) honouring
   Canada's wildland firefighters through the documented historic moments (each with a full story page at /fireline/story/?ev=<id>), and a **"Wear the
   fight."** merch funnel to the standalone store at shop.bucketmyfire.com (a separate repo).
   (The old Prepare page + "Field Notes" blog/content engine were RETIRED 2026-06-11.)

Art is **procedural-first** (geometry + GLSL + runtime textures), with a **few licensed
downloaded assets** swapped in behind procedural fallbacks: the glTF helicopters under
`public/models/helis/`, the wildlife glb, the `public/textures/smoke-puff.png` sprite, and the
rotor-audio mp3 — each credited by a `license.txt`/`ATTRIBUTION.txt` beside it. (The old "zero
binary assets" rule has softened to "procedural unless procedural can't get there, then a
credited fallback.")

> **One optional exception to "no backend":** the global leaderboard + the **Open Skies / Living
> Province shared lobby** (`src/three/leaderboard/` + `@supabase/realtime-js`) talk to Supabase
> when `VITE_SUPABASE_URL` + `VITE_SUPABASE_ANON_KEY` are set at build time (see `.env.example` +
> `supabase/schema.sql`). It is **fully env-gated and degrades to an "offline" board / solo flight**
> when unconfigured — the game itself stays 100% client-side, and the local best-score store
> (`missions/progress.ts`) remains authoritative.

Design intent: a **real-3D** game with a Forza/GTA chase-cam sensibility, great
generative visuals, and flight/payload physics that *feel real* (momentum, inertia,
a bucket that swings and lags) — all holding 60fps on mobile browsers.

> **The game pivoted from 2D Phaser to real-3D Three.js.** The live game is the
> Three.js build under `src/three/`. The old Phaser prototype was **removed** once the 3D build
> was proven. **Entry point (changed):** `index.html` now boots **`src/hub.ts`** — the light
> **front-door controller** that paints the marketing/live-data home and lazy-loads the ~1 MB 3D
> game (`src/three/main.ts`) **only** when a play/QA deep-link is present (`?province`, `?ffa`,
> `?m`, `?autostart`, `?qa`, `?editor`, `?dev`, …). A bare URL = the front door. See
> `docs/ROADMAP.md` for the approved game vision; the site/content/front-door work sits in the
> `docs/FRONT-DOOR-PLAN.md` / `docs/CONTENT-STRATEGY.md` / `docs/livefire-honest-window-design.md`
> plans.

> **The game is open world.** Free roam (`?roam`, "Free roam" below) over British Columbia or Saskatchewan, with radio jobs coming in as you fly, is
> how both maps are played. The eight missions were removed (Sunny, 2026-12-30). Beside it sits the shared shift, an endless fight where dispatch
> calls emerge over a climbing fire-weather curve and you hold the province's towns: **Open Skies** (`?ffa`, shared daily-seed map, ghost pilots,
> live board), the **Living Province** (`?province`, the same with a dispatch director + onboarding arc), or a private
> **Solo** round (`?solo=1`). See "The Living Province" below.

> **This IS a git repo now** (`main` branch), and **every push to `main` auto-deploys** to
> GitHub Pages via `.github/workflows/deploy.yml` (CI builds → publishes `dist/` to `gh-pages`;
> manual fallback `scripts/deploy.ps1`). It is live at **bucketmyfire.com** (GitHub Pages custom domain).
> Prefer additive changes, but normal git hygiene applies — branch, commit, and don't be afraid
> to delete proven-dead code.

> **Project-specific skills (`.claude/skills/` + the gstack registry).** When the task matches, use
> them: **`bmf-verify`** (headless verification — there's no test runner), **`bmf-tune`** (balance
> values in `config.ts`), **`bmf-asset`** (procedural mesh / pooled VFX / shader / model),
> **`bmf-ui`** (the DOM HUD/menus/front-door glass-cockpit UI), **`bmf-map`** (per-region maps under
> `maps/<region>/`),
> **`bmf-art`** (on-brand image-generation prompts), and **`bmf-mission`** (mission *scenario* data —
> the `MissionDef` shape, the factory archetypes, and the completability oracle the Living Province uses).

## Commands

```bash
npm run dev        # Vite dev server on :5173, exposed on LAN (test on a real phone)
npm run build      # tsc --noEmit type-gate, then vite build → dist/ (multi-page static site)
npm run typecheck  # tsc --noEmit only
npm run preview    # serve the production build locally
npm run verify:sims  # esbuild-bundle the pure sims → Node: fire grid, dousing, generated scenarios winnable, old saves kept
npm run verify     # full pure-Node gate suite (see the list below — 15 gates now)
npm run verify:all # the above + verify:render (the only headless gate; catches broken shaders)
npm run build:legal      # regenerate public/privacy.html + public/terms.html
npm run gen:tokens # regenerate mockups/tokens.css FROM theme.ts — run after ANY token change
npm run verify:tokens    # CI check: mockups/tokens.css is in sync with theme.ts (red ⇒ run gen:tokens)
npm run lint       # eslint over src/
npm run format     # prettier over src/
```

There is no test runner. `npm run build` is the CI gate — it fails on any type error
because `tsc --noEmit` runs before `vite build`. The strict tsconfig has
`noUnusedLocals`/`noUnusedParameters` on, so unused imports break the build.

To deploy: `npm run build` and host `dist/` on any static host (`base: './'` in
`vite.config.ts` makes it path-independent).

### Verifying behavior (no unit tests) — see the `bmf-verify` skill

Three escalating levels (use the cheapest that catches your bug class):

1. **`npm run build`** — type gate only. It will happily ship a broken GLSL shader.
2. **Pure-sim Node assertions** — `sim/*.ts` are engine-agnostic, so bundle them with esbuild and
   assert the numbers in Node (no browser). `npm run verify:sims` is the worked example
   (`scripts/verify-sims.ts`): it runs a deterministic "perfect player" through generated scenarios.
   Best for flight/bucket/fire/fuel/crew logic and determinism from `WORLD3D.seed`.
3. **Live headless** — the only way to catch shader-compile errors (they pass the build). `main.ts`
   hangs a debug handle on `window.__game`, but it's now **gated**: present only when
   `import.meta.env.DEV || ?qa`. So `npm run dev` exposes it always; a `vite preview`/prod build
   needs **`?qa`** on the URL. `__game.debug` is read-only state (`x,y,z,agl,floor,bucketY,water,
   firesLeft,burnedOut,lakes,fires[]`); `__game.fireSystem.igniteAt(...)` and
   `__game.heliSim.position` (teleport) drive it. URL router: `?autostart`, `?roam=1&region=<id>`.
   `scripts/shot.mjs` is a full screenshot example. The **`bmf-verify`** skill documents the
   "MCP Playwright browser is locked" workaround (vite preview + temp `playwright-core`).

The full pure-Node gate is **`npm run verify`** — now **15** gates: roam · others · livecount · sims · crash · voice ·
feel · world · area · coach · **province** · **livefire** · ui · **contrast** · tokens.
**`npm run verify:all`** adds the headless render/shader smoke (`verify:render`). All are wired
into `deploy.yml`, so a red gate blocks the deploy. New since the old list:
**`verify:province`** (the open-world dispatch mode stays winnable), **`verify:livefire`** (the
CIFFC/CWFIS feed normalizers parse the real shapes), **`verify:contrast`** (WCAG-AA on the token
palette). (`verify:content` retired with the Field Notes blog, 2026-06-11.) **`verify:tokens`** fails when
`mockups/tokens.css` has drifted from `theme.ts` — regenerate with **`npm run gen:tokens`** and
commit the result (it is generated; do not hand-edit it).

## The site shell (front door + live-fire + the Fireline) — `src/hub.ts`, `src/site/`

The page that loads is **not** the game — it's a light, crawlable, content-first **front door**.
Keep this layer Three-free: the ~1 MB game bundle must download **only** on a play deep-link.

- **`src/hub.ts`** — the front-door controller `index.html` boots. A bare URL builds the
  glass-cockpit **marketing bento** (positioning hero over the *live* national fire data, an Open
  Skies play tile, the Map card, the "Wear the fight." merch banner, and a Fireline promo).
  It uses the kit + `injectHomeStyles` components, one visual language with the game. Any `GAME_PARAMS` (`?m`,`autostart`,`qa`,`ffa`,`province`,`daily`,`editor`,`dev`,
  `heliview`,`kit`,`tune`) hand straight off to `import('./three/main')`.
- **One place to choose** (Sunny, 2026-12-30: "Dont change site, but only game page and selections", so keep the front page's design and order;
  "Remove 8 mission. Lets just keep open world with random missions popping"; then "Yes adapt site": its words follow the game). The Play page (`src/campaign/main.ts`, served at `/campaign/` and
  `/open-skies/`; the site's nav calls it Play) offers the maps in `src/site/flights.ts` as free roam, the helicopter picker (`ui/home/heliGrid.ts`,
  saved for every mode) and Open Skies. Helicopters open after `unlockJobs` radio jobs. There is **no in-game hub**: MENU returns to this page
  (`goToMenu`). Only a shared shift asks for a callsign first (`bootNamed`). An old `?m=` link lands in free roam over Saskatchewan.
- **Multi-page static site** (`vite.config.ts` `rollupOptions.input`): `index.html → src/hub.ts`,
  `campaign/index.html → src/campaign/main.ts`, `open-skies/index.html → src/campaign/main.ts`,
  `fireline/index.html → src/halloffame/main.ts`, `fireline/story/index.html → src/halloffame/story.ts`. Plus the generated legal pages
  (`public/privacy.html`, `public/terms.html`, via `npm run build:legal`). Each page is light +
  crawlable and lazy-loads the game only on a play link.
- **`src/site/siteNav.mjs` is THE single source of site chrome** — appbar, mobile tab bar,
  breadcrumb, footer brand, and the `NAV` list (Home · Play · Fireline · Map · Shop).
  It is **zero-import plain ESM** so BOTH worlds consume it: the Vite-bundled
  TS front door (`src/site/{frontShell,shell}.ts`, `hub.ts`) imports it, and
  the **Node-run legal renderer** (`scripts/content/legal.mjs`) imports it at build time and inlines
  its CSS. Add a nav item **here** — nowhere else — or the two worlds drift.
- **Live-fire (`src/three/livefire/`)** — the CIFFC + CWFIS data layer (keyless, CORS-`*` public
  feeds): `client.ts` (fetch), `normalize.ts` (parse to POJOs), `fields.ts`/`types.ts`/`strings.ts`,
  and `FireMap.ts` (the lazy Leaflet map with layer toggles + smoke scrubber + detail sheet). It
  hydrates BOTH the front-door national-data grid (`hub.ts hydrateNational`) **and** the full Map
  overlay (`openLiveFires`). When both authoritative feeds are down it shows an **honest fallback**
  ("live data unavailable → official sources"), never "no fires".
- **The Fireline (`fireline/` → `src/halloffame/main.ts` + `story.ts`, data `events.ts`)** — the tribute page: eleven documented
  moments from Canada's wildfire history (1825 Miramichi → the 2023 record season) on an ember-spine
  timeline, honouring the crews/pilots/lookouts/dispatchers as a whole, closing with a "Fly with
  them" hand-off into Open Skies. **The backbone rule survives the blog it came from:** every fact
  on this page is drawn from the public record (NRCan, CIFFC, Public Safety Canada, provincial
  governments, CBC archives) — keep figures conservative ("~", "more than") and NEVER invent people
  or deeds. (The Prepare page, readiness checklist, Field Notes blog and its content engine were
  retired 2026-06-11; `scripts/content/legal.mjs` survives as the legal-page generator, and the
  static `public/sitemap.xml` replaced the blog-generated one.)

## Architecture (the live 3D build, `src/three/`)

Plain Three.js — **no game framework**. `main.ts` owns the `WebGLRenderer` and a
single `setAnimationLoop` that clamps `dt`, samples the quality watchdog, steps
`Game.update(dt)`, and renders. `Game` owns the scene graph and per-frame
orchestration; everything else is a focused module it composes.

```
main.ts (renderer + loop + QualityTier + Composer + campaign router)
  └─ Game.ts (scene graph + per-frame "draw + rules")
       ├─ World.ts ........... heightfield: single source of ground/water truth (rectangular, province-masked)
       ├─ world/ ............. generation: noise, biomes, placement, minimap, names
       ├─ maps/ ............. per-region SOURCE OF TRUTH (data): region geo/terrain/card + registry
       ├─ sim/ ............... engine-agnostic physics (numbers only, no Three scene/DOM)
       │    ├─ HelicopterSim   momentum flight integrator (the core "feel")
       │    ├─ BucketSim       spring-damped slung-bucket pendulum
       │    ├─ FireSystem      cellular fire FIELD (spread/burn-out/re-flare/scorch)
       │    ├─ Structures      cabins/depot with health (the stakes / lose condition)
       │    ├─ FuelSim         thrust+payload-metered range model (refuel at depot)
       │    ├─ CrewTransport   slung crew/cargo insertion + evacuation
       │    ├─ RotorWash       AGL → downwash + ground-effect signals
       │    └─ Wind            drifting wind vector (biases fire + water)
       ├─ meshes/ ............ procedural geometry (terrain, trees, heli, bucket, lake, fire, cabin…)
       ├─ water/ ............. shared animated water ShaderMaterial + ripple pool
       ├─ vfx/ ............... pooled GPU Points (water spray, smoke plumes, embers)
       ├─ sky/ ............... camera-following sky dome + time-of-day presets
       ├─ postfx/ ............ EffectComposer: bloom, sunbeams, heat-haze, color grade
       ├─ lighting/ .......... pooled hero fire point-lights (no recompiles)
       ├─ render/ ............ FrameContext (shared uniforms) + QualityTier + FireFieldTexture
       ├─ province/ .......... the GAME MODE: open-world dispatch (buildProvince · ProvinceMode · DispatchDirector · career · OnboardingScript)
       ├─ missions/ .......... scenario plumbing (types/scenario/runtime/director) + freeforall + factory/ + oracle
       ├─ livefire/ .......... CIFFC+CWFIS real-data layer (client/normalize/fields) + the Leaflet FireMap (shared with the front door)
       ├─ leaderboard/ ....... env-gated Supabase client (plain fetch) + cloudSave; Open Skies adds a realtime shared lobby
       ├─ ui/ ................ HUD, site panels (settings, fire map), onboarding/coach, leaderboard, profile/picker
       ├─ audio/ ............. HeliAudio (recorded rotor loop + procedural SFX)
       ├─ ChaseCamera.ts ..... trailing follow-cam with ground-clearance guard + free-look
       ├─ Input.ts ........... keyboard + touch merged behind read(): ControlState
       └─ config.ts .......... ALL gameplay + visual tuning (see the bmf-tune skill)
```

### `World` is the keystone — read it first

`src/three/World.ts` is the **single source of ground/water truth** (the Phase-1
foundation in the roadmap). It owns **no Three.js objects** — it's pure math over
world-space `(x, z)`. Terrain displacement, lake water planes, the flight floor, and
slope all flow from this one frame of reference, so "descend to scoop" means the same
thing at every lake and a fixed altitude band rides the hills without clipping.

**Locked API — never break these signatures** (a future chunk-streamer is meant to
swap in *behind* them without touching any consumer):

```
groundHeightAt(x,z): number          // base terrain with lake basins carved in (+ off-province falloff on bounds maps)
waterLevelAt(x,z): number | null     // flat per-lake water plane Y, else null
isOverWater(x,z): boolean
lakeAt(x,z): LakeRuntime | null
flightFloorAt(x,z): number           // ground+canopyClearance on land; waterLevel+scoopClearance over water
slopeAt(x,z): number                 // gradient magnitude (for fire/biomes later)
```

Each lake's `waterLevel` is sampled **once** (so the plane stays flat); the ground is
then carved into a smoothstepped bowl *below* it, so water sits in a depression, not on
a hump. World generation is **deterministic from `WORLD3D.seed`** via a mulberry32 PRNG.

**The world is RECTANGULAR + true-shape now** (the maps-foundation slices). `World` carries
`sizeX`/`sizeZ` (≠ on a true-shape map; `size` = the bounding square for square-grid consumers). A region
whose geo declares `fit:'bounds'` (Saskatchewan and British Columbia) is masked to the real province
outline: `groundHeightAt`/`flightFloorAt` fall off to `MAPGEO.offProvinceLevel` across `MAPGEO.outlineBlendBand`
straddling the projected outline, so the visible land edge traces the trapezoid (beyond = off-province
lowland + fog, no ocean, no hard wall). Additive read-only queries (the locked API is unchanged): `isInProvince(x,z,margin?)`,
`isScoopWaterWithin(x,z,range)`, `provinceOutline()`. Square/procedural maps are byte-identical (the mask is
gated on `fit==='bounds'`). Engine-decided SIZE: a bounds map's extent = its real bbox at a constant
`MAPGEO.unitsPerKm`, clamped to `[worldSizeMin, worldSizeMax]`.

### Maps are data — `src/three/maps/` is the per-region source of truth

A map is a self-contained `src/three/maps/<region>/` module (`region` geo/anchors/lakes/names, optional
`terrain` profile + `card`), resolved through `maps/registry.ts`
(`getMap`/`getRegion`/`getTerrainProfile`/`mapCards`). `World(seed, {regionId, …})`
grows the chosen region. **Four regions ship now:** `saskatchewan` (the primary, true-shape `fit:'bounds'`
playfield, baked: see below), plus `british-columbia`, `alberta`, and `ontario` (geography fleshed
out to varying depth). **The old `world/regions.ts` + `world/terrainProfile.ts` + `world/maps/saskatchewan-true.ts`
are DELETED** — do not reference them; add a map under `maps/`, not to those. See the `bmf-map` skill.

**Saskatchewan is 27 km from north to south at the helicopter's own scale** (`geo.mapKm: 27`, 1:45 like BC, 24 u cells): real outline, elevation,
big lakes, rivers, towns and highways; small lakes, streets and houses are made up. `scripts/geo/bake-saskatchewan.ts` lays it out from `region.ts` and the
public data in `scripts/geo/publicData.ts`: after editing either, run `npm run bake:saskatchewan` and `npm run verify:world -- --update` (`PREVIEW=<file>.png` draws it). It prints a
MOVE hint for any town standing in water. `scripts/geo/grid.ts` (erosion, distance fields) and `settle.ts` are shared with the BC bake, whose output must stay byte-identical.
Every river lies at level 0 and heights are above local drainage. The plains must stay close to flat (`calm`) and only the Cypress Hills keep full height: squeezed 1:45, anything
else reads as mountains. A map file holds at most 254 waters, so small lakes share pooled levels.
The seed no longer moves its lakes or towns, only fires and fine detail. Node scripts that build a `World` must `import './nodeMaps'` first.

That file, `public/maps/saskatchewan.bin`, is fetched by `maps/loadMap.ts` before `new World()` and read through `maps/groundRaster.ts` behind
the same locked World API (`world.raster` is set). A separate surveyed La Ronge map existed briefly and was removed (2026-12-26, in git history).
Nothing on a baked map is built whole: `render/TileStream.ts` loads land with its roads (`streamedGround`, `streamedRoads`: a road lies on the triangles its own tile draws, never on `groundHeightAt`), town (`surveyedTown`) and trees (`streamedTrees`)
around the camera within `STREAMED.budgetMs` a frame, and the data runs 3 km past the border so no edge shows. Real-size trees and
buildings (`render/realScale.ts`) are always on there. Gate: `npm run verify:area`. Every other map takes the old path unchanged.
Land, roads and trees are worked out by a background worker (`render/landWorker.ts`, called through `render/landCrew.ts`) that grows its own copy of the `World` and runs the same `make` code; the
game only places the finished arrays (`place`). So anything deciding ground colour, road shape or tree cover (`groundColour`, `biomes`, `streamedRoads`, `world/forest.ts`) must stay a pure function of `World` and `config`:
no DOM, scene or `fxLevel`. Without a worker (`?nocrew`, or a browser that refuses) tiles are made between frames as before. `MOUNTAIN.forest*` sets how thick and far BC's forest is; slow devices draw it less far (`forestEase`).

**British Columbia** (`geo.mapKm: 36`, ~29768×27757 u, 32 u cells, same file size as Saskatchewan). `scripts/geo/bake-bc.ts`
(`npm run bake:british-columbia`) downloads public elevation and coast data once (`scripts/geo/publicData.ts`, credited in `public/maps/ATTRIBUTION.txt`),
squeezes it 1:45 across and about 1:1.8 up, and erodes the mountains between real drainage lines; towns, streets and roads come from
`scripts/geo/settle.ts`, shared with the Saskatchewan bake. Every baked map gets the long view (`Game.wide`, `MOUNTAIN` in `config.ts`):
land drawn to the horizon, height haze (`render/mountainAir.ts`), a fixed ceiling, and slopes you can hit (`HelicopterSim.terrainRise`). Snow, crags and the lower camera are for maps with a treeline (`World.hasSnow`).
A fire field above `FIRE3D.surveyAtLoad` cells reads its ground as fire arrives; never loop over all of `heat`, walk `liveLo`/`liveHi`.

**Vancouver is inside the BC map** (`region.geo.city`, a 6.8 km square at true size; everything else there is 1:45). `World.placer` parts the map along a line down
the Strait of Georgia and moves Vancouver Island west to make the room, so the mainland keeps its shape. `project` is therefore not linear: never work out a BC position by scale.
The square is a finer raster (`GroundRaster.city`, 12 u cells) blended over the province's; `World.cityAt(x,z)` is 0..1. Towns meant to be in the city must lie inside the square.
`scripts/geo/vancouver_data.py` downloads Overture/OpenStreetMap data (developer only). `npm run bake:vancouver` writes `vancouver.bin` (ground) and `vancouver-city.bin`
(`maps/cityData.ts`: outlines + bridge decks); **then run `npm run bake:british-columbia`**, which copies the city's ground and grows the North Shore mountains around it. The data is ODbL: keep the
credits in `ATTRIBUTION.txt` and the Credits card. Drawn by `meshes/city.ts` (tiles, windows in the shader), `cityLandmarks.ts`, `cityTraffic.ts`; hit through `sim/CitySolids.ts`
(walls, roofs, decks, sight line for the camera). Anything new that stands up must also be given to `CitySolids`. The sky clock runs day to night (`TOD_ARC.citySec`, `NIGHTFALL`).

**Frame hitches:** `?fps` prints frame rate, longest gap, script time and draw counts on a real phone. Tile `make` generators must `yield` often (one step is one unbreakable stall),
and per-frame work must skip what hasn't changed (fire texture, radar). Use squared distances in anything `groundHeightAt` calls.

### The sim boundary (architecture invariant — hold it)

`sim/*.ts` are **engine-agnostic**: they import only Three's math + `config.ts` — no
`Scene`, no DOM. They own only numbers (position, velocity, angles) which `Game.ts`
reads out each frame to pose meshes and the camera. Physics→visuals signals are plain
numbers/POJOs (`agl`, `tip`, `submerged`, water events). `Game.ts` is the **only**
Three-touching gameplay layer. Keep new physics here, not inlined into `Game`.

### Flight model (the core "feel")

`sim/HelicopterSim.ts`: the stick tilts the **rotor disc**, the tilted disc pushes, drag pushes back. So the craft leans
before it moves, takes about 3 s to reach speed, runs on when the stick is let go, and stick position sets speed. The
fuselage swings after the disc (`pitch`/`bank`). The tail is a spring on the turn rate; turns at speed are flown by
banking (`lateral`: the nose follows the bank round; in a hover the same stick slides sideways), pedals (`turn`) are for hovers and fine aim. Descents gain speed, climbs cost it; a slow descent settles on the ground cushion; `Game.feelAir`
feeds it rough air, rising air over fires and the swinging bucket. **Easy / Real** (`handling.ts`, `HANDLING` in config;
Settings and the in-flight "?" panel) changes how much the craft helps, live. `verify:feel` holds the character
(leans first, takes seconds to build, stops, cushions) and proves the real aircraft keeps up with the pace radio jobs allow for.

`ChaseCamera` is held relative to the craft (never eased after it in world space: that lags with speed and stutters) and sits close
enough that the lean fills the frame; `CAMERA.distance/height/lookUp` are [clean, bucket on] pairs. With nothing on the longline
(`rope.visible` false) `HelicopterSim.bare` makes it quicker, not faster.

**What crashes you:** every tree is solid, leafy and dead ones too (`Obstacles.heliStrike`: the rotor within `heliRadius`, the cabin within `bodyRadius`), and so is ground met with
speed on (`HelicopterSim.hardGround`, `FLIGHT.skidSpeed`/`skidCrash`): under about 30 kt is a landing, faster scrapes, about 75 kt is a crash. Water is exempt, so scooping at speed is fine.
Every building is solid on every map (`Game.solids`, a `CitySolids`): houses, blocks, defended cabins, hangars, fuel tanks and grain elevators; whatever draws one registers it through `house()`.
**No bumps** (Sunny, 2026-12-28): touching one with the blades or the cabin is a crash at any speed (`CitySolids.touched`, `CITY.solid`), never a nudge; roofs can be landed on. So anything the
game asks you to land at must be on a roof or keep the painted ring and the rotor clear: `SETTLEMENT3D.padClear`, `STRUCTURES.padRoom`, `HELIPAD.hangarRoom`, `jobLand`, `findFlatSpotNear`. Free-roam jobs at a base use its helipad.
Coming back on the stick is eased more than going forward (`pullResponse`, `pullEase`, `flarePower`).

**Crashing** is a sequence, never a freeze: `Game.goDown` (blades off, load drops, spinning fall) → `hitGround` (the airframe breaks up) → the fuel goes up →
the wreck burns, or it splashes and sinks. `sim/WreckSim.ts` moves the pieces, `vfx/CrashScene.ts` cuts them from the real model once, `vfx/Blast.ts` draws the
puffs; values in `CRASH`. The camera backs off and holds its own heading. `verify:crash` proves pieces settle and stay above ground.

A crash always ends: `CRASH.giveUp` is the longest wait, whatever became of the wreck (one that slid into a lake before it caught fire used to hang the game).

**Smooth first.** A pass that added speed shake, a wide speed zoom, streaking dust, 57° banks and springy (underdamped) lean was rejected as
"too rough" (2026-12-27). Then Sunny asked for a wider view and "more acrobatic": steep banks and dives are welcome, roughness is not. Nothing shakes the view for speed alone; the camera follows the nose on a damped spring and never copies it; lean and
tail are critically damped; Easy is the default handling. `render/framePacer.ts` evens out the frame times everything moves by,
and `QualityTier` never retries a sharpness that proved too heavy (each change is a visible hitch).

The nose does not chase the velocity vector beyond a slight weathervane: that keeps the chase camera stable.

Altitude is a **real Y axis** now (the 2D build faked it). Collective is **AGL**: the
altitude band rides `World.flightFloorAt`, so a full descent always bottoms out a fixed
clearance above whatever's below (canopy over land, just-dipping over water). A full
bucket flies **heavy** — `payloadRatio` shaves engine power / top speed / climb rate.

Do **not** let input set velocity or acceleration directly: that removes the inertia that is the whole point.

### Bucket physics

`sim/BucketSim.ts` is a 3D spring-damped pendulum slung under the heli on a rope. It
lags in turns, overshoots on stops, sags when full, and obeys a soft max-swing
constraint. **Water leaves the bucket's world XZ, not the heli's** — so a swung bucket
misses, and smooth flying bombs true. `Game` draws the rope as a `THREE.Line` between
heli and bucket each frame.

### Scoop & drop (both physical, no scoop button)

- **Scoop** is purely positional: while the slung bucket's Y is within `dipThreshold`
  of a lake's water level, the bucket fills. The player just descends over a lake.
- **Drop** is the DROP button / E: water drains and douses any fire within `dropRadius`
  of the **bucket's** XZ. A pooled GPU-Points spray (`vfx/WaterSpray.ts`) pours from the
  bucket mouth, and impacts on water spawn ripple rings.

### Fire simulation

Fire is a **cellular FIELD**, not a handful of objects (`sim/FireSystem.ts`, engine-agnostic —
World fields are injected as callbacks, it never imports `World`). A **rectangular** grid (`nx×nz` at a
CONSTANT cell size `CELL_U=13.125u` via the shared `fireGridFor(sizeX,sizeZ)`, capped by `FIRE3D.maxCells`,
so the fire game is scale-INVARIANT — square SK stays 160×160 byte-identical, true-shape SK is 78×152) of
cells each hold `fuel` (sampled once from `world.fuelAt` → forest burns, rock/water/road don't) and live `heat`; a
burning cell **pre-heats neighbours** weighted by wind + slope + fuel, so an advancing **front**
creeps, runs downwind, climbs uphill, and **stalls at firebreaks** (doused ground stays wet for a
cooldown). Each fire carries a `size` 0..1 that **grows** while it burns and only **spots** new
fires once established; dousing knocks down intensity **and** size, so a big blaze **re-flares**
and needs several passes (`killSize`). The ≤`maxActive` flame **meshes** are a pooled view of the
hottest cell clusters (built once, no runtime add/remove). The field is packed into a DataTexture
each frame (`render/FireFieldTexture.ts`) that drives terrain char + ember glow + the radar scar.
Fires also ignite **trees** and panic **fauna**, and damage **`sim/Structures.ts`** within
`threatRadius` — **lose** when every structure is destroyed. **Win** = every fire out (water kills
score more than natural burn-outs). All of this is `FIRE3D`/`STRUCTURES` in `config.ts`.

### Rendering performance system

- `render/quality.ts` — the picture level (low/med/high). **High is the default on every device** (Sunny, 2026-12-30). Never guess it from the
  GPU's name: Brave hides it, which kept strong phones on the plainest picture. A phone that stays under 28fps at its lowest sharpness, loses its
  graphics context or dies while starting takes one level less next flight; a level picked in Settings is only lowered by a crash. `?quality=` overrides.
- `render/QualityTier.ts` — turns the level into scene complexity, fixed at load (shadows, tessellation, post-fx; phones on high skip MSAA:
  `QUALITY.phoneHigh`). Render **resolution (DPR)** is the one lever that moves in flight, recompile-free: a frame-time watchdog steps it down under
  sustained load and up when the screen's own pace is held. `main.ts` re-applies each change to the renderer + composer.
- `render/FrameContext.ts` — a shared uniform bus (`uTime`, `uWind`, `uSunDir`, `uWash`). Every
  animated material grabs the **same `{ value }` references** in its `onBeforeCompile`,
  so one `update()` per frame propagates to all of them with no per-material plumbing.
- `postfx/Composer.ts` — the main loop renders **through** an EffectComposer (bloom → sunbeams →
  heat-haze → tonemap/color-grade), tier-gated (off on low → bare renderer; on for med/high at the
  renderer's full DPR, with MSAA on high; chosen once at load — the scene is **not** rendered
  half-res). `lighting/HeroFireLights.ts` is a **fixed pool** of point-lights repositioned onto the
  hottest fires each frame (never added/removed → no recompiles).

- `render/fxSettings.ts` — the pilot's **off / low / high per visual effect** (Settings → Visual effects;
  tier default until they choose; `?fx=<id>:<level>` overrides for QA). Add an effect to `FX` and its row appears.
  Every level shows the realistic look, so judge changes on `low` too.
- Draw order saves fill: land has `renderOrder` 2 and the sky dome 1000 (on the far plane), so neither shades pixels something else covers.
  `GROUND.canopy` turns land beyond the planted trees into forest. HUD panels never use backdrop blur on touch devices (it is redone every frame).
- `world/erosion.ts` — hydraulic erosion of the **drawn** terrain only. Sims keep reading `World.groundHeightAt`;
  anything *drawn* on the ground adds `Game.drawOffset(x, z)`. `verify:world` guards that split.
- `meshes/buildingKit.ts` + `buildings.ts` + `airfield.ts` (fx `buildings`) — houses, town blocks, air base, helipad and dock
  built from one trim sheet painted at load (one body + one glass material); `off` falls back to the simple originals.
- `sky/atmosphere.ts` + `sky/PhysicalSky.ts` (fx `sky`) — Rayleigh/haze/smoke scattering solved on the CPU into a small table
  (3 rows a frame as the sun moves). The dome, lake reflections and fog colour all read it; `off` = the gradient `SkyDome`.
- `meshes/archBridge.ts` (fx `buildings`) — low concrete arch bridges; nothing above the road but a railing. Mesh and
  `BridgeCollider` share `archUnderside()`; `World` picks a straight reach per seed and raises the banks to the deck
  (`BRIDGE.valley`), and `terrain.ts` splits its grid finer around each site.
- `World.prairieAt` / `world/prairie.ts` — southern SK is farmland: field ground, thinner trees, grain elevators. Look + tree cover
  only; `fuelAt` and heights ignore it.
- **Mountain look:** rock comes from the slope of the whole mountainside (`MOUNTAIN.face`, `Biomes.surveyed`), then ribs drawn down the face in the shader; loose
  stone below cliffs shares the paving channel of `cover` (`TALUS_SHARE`). `Game.fillShadows` lights the ground from the drawn sky at dusk (`DUSKLIGHT`): glow from the
  sun's side, blue from the other; nothing in shadow goes black. Lakes mirror the land around them from eight skyline heights per vertex (`water/banks.ts`), not a second render;
  the mirror is added as light, so never light it again. `aDepth` below 0 means dry land under an overhanging lake edge: draws nothing.
- **Roads:** map data turns corners at a single point, so `world/roadCurves.ts` rounds them (not junctions, bridges or city streets). A road's height comes from `gradeLine`, which looks
  past the tile's edge so neighbouring tiles agree. `Banks` in `streamedRoads.ts` is the land beside it: drawn with the ground's own material, coloured from the ground at both its ends (`ROADBANK`).
  Traffic drives the drawn grade too (`drivenRoad`), decks included; put nothing else on a road by `groundHeightAt`.
  Very bright ground is drawn as snow, so anything pale that isn't snow must say so in `cover` (sand does).
- `meshes/groundSurface.ts` (fx `ground`) — height-blended splatting over tiles painted at load (`world/groundTiles.ts`:
  brush, bedrock). `meshes/foliageCards.ts` (fx `trees`) — alpha-tested branch cards with the cone trees' exact collision.

- `vfx/SmokeColumns.ts` + `vfx/FlameFront.ts` (fx `fire`) — six-way-lit smoke puffs (lightmaps baked at load, `vfx/smokeBake.ts`) riding an
  entraining, wind-bent plume, and flame tongues on every burning cell of the fire field. Tuned in `PLUME`/`FLAMES`; `off` = `SmokePlume` + `FireMesh`.
- **Fire in grass and fire in trees are two different fires** (Sunny, 2026-12-30). `world/forest.ts` `grassAt` says which, from the trees really planted (never from fuel, which is as high on
  farmland); `FireSystem` keeps it per cell (`grass`). Grass: a thin line of flame along the edge, black stubble behind, thin pale smoke lying down in the wind, a burn that stretches downwind
  (`FIRE3D.grassHead`/`grassFlank`: raise them and the town fire in B.C. stops being winnable). Trees: flames over the canopy, tallest at the head, black standing snags, a dark billowing column.

- `postfx/SunBeams.ts` (fx `beams`, `GODRAYS`) — half-res radial-blur light shafts from the sun through smoke, cloud and trees; med/high tiers only.
- `meshes/sheen.ts` (fx `sheen`, `SHEEN`) — sky and ground mirrored in the helicopter's paint, glass and blades. `calmGlint` in `heliModels.ts`
  keeps the airframe below the bloom threshold on every setting: no glow on the helicopter, ever.
- `Game.updateAir` (fx `air`, `AIR`) — one `rotorLoad` 0..1 drives the tip vortices (`vfx/RotorVortices.ts`), the blade slap (`HeliAudio`) and
  the camera shudder; the exhaust ripple is part of `postfx/HeatHaze.ts`. Wind noise follows airspeed. Keep summed audio peaks under 1.

**Mobile-60fps invariants** (from the roadmap, enforce them): heavy generation is
one-time at load; per-frame work is O(1); **no shader recompiles after load** (fixed
light pools, fixed-size uniform arrays — e.g. `RIPPLE_SLOTS`, `SPRAY.max`); DPR is the one
adaptive runtime lever (capped at 2, recoverable); quality tiers scale everything else.

### Water shader gotcha (logged, will bite you again)

In `water/WaterMaterial.ts` (onBeforeCompile over `MeshStandardMaterial`), patch albedo/
normal at the `<lights_physical_fragment>` chunk, **not** `<lights_fragment_begin>` — the
PBR material struct is built before the latter, so patching there renders white.

### The Living Province (the game) — `src/three/province/`

The game's main mode is an endless open-world fight over a seeded `World`.
`province/buildProvince.ts` (`isProvinceId`) assembles the scenario; `ProvinceMode` +
`DispatchDirector.ts` emit dispatch calls over a climbing fire-weather curve while you hold the
province's towns; `career.ts` (`isOnboarded`) gates a new pilot's guided first shift
(`OnboardingScript.ts`, `?onboard=1/0`). `main.ts` routes it three ways (each reloads to (re)boot;
RETRY rebuilds a Game in place, no full reload):

- **`?province`** — the Living Province: shared daily seed (fair board + ghost pilots) + the dispatch
  director + onboarding. `?region=<id>` picks the map (default Saskatchewan).
- **`?ffa`** — **Open Skies**, the endless free-for-all on the same daily-seeded map
  (`missions/freeforall.ts` `buildFreeForAll`/`isFfaId`): live shared lobby, ghost pilots, personal
  score, re-enterable anytime, always boots in flight.
- **`?solo=1`** — a PRIVATE round of the dispatch (no ghosts, no shared board) for a picked map.

A nameless pilot opening a shared shift registers a callsign first (`bootNamed`): it's what the board flies under. `missions/progress.ts` persists best score to localStorage.

**`missions/` is the shared scenario engine the province builds on.** A `MissionDef`
(`missions/types.ts`) is **pure SCENARIO data** (seed + placements + win/lose; `config.ts` `MISSIONS`
holds the mechanic VALUES); `missions/scenario.ts` resolves specs against the seeded `World` and feeds
a per-frame `MissionSignals` snapshot to `missions/MissionRuntime.ts` (latches objectives + fails).
`missions/oracle.ts` is the engine-agnostic "perfect player" trust anchor, and `missions/factory/`
(`archetypes.ts` parametric templates · `generateMission` · `MapContext.ts`) deterministically
produces `MissionDef`s; `verify:sims` + `verify:province` prove completability OFFLINE across
seeds — never run the oracle on a phone. There are no authored missions any more. RETRY rebuilds the Game in place, and a Game is
built paused: `switchMission` must end in `begin()`. Saves keep wins on the retired missions (they count toward helicopters), so never reuse a retired mission id.

**Helicopter models** are built offline: `node scripts/build-helis.mjs [bells|hawk]` sorts the credited masters in `assets/helis/` (not served) into
named materials, bakes contact shade, adds crew and cabins, and writes `public/models/helis/`. Never edit those .glb files. Paint is not in them: `meshes/heliPaint.ts`
draws each livery on a canvas and projects it from the side and top. Keep the material names (`paint`, `glass`, `blade`, `hub`…): `heliModels.ts` and the crash scene go by them.

**3 helicopters are playable** (`meshes/heliModels.ts` registry + `ui/profile.ts` picker; physics is
shared; unlock via career points OR spending wallet points). Audio is `audio/HeliAudio.ts` (a recorded
rotor loop + procedural scoop/drop/win SFX). The optional global leaderboard (`leaderboard/`) posts
scores to Supabase via env-gated plain `fetch` and degrades to "offline" when unconfigured; Open Skies
adds a `@supabase/realtime-js` shared lobby for ghost pilots.

### Free roam (`src/three/roam/`, `?roam`)

`buildRoam` sets `endless` + `roam`: no shift, no board, private. `RoamMode` owns two engine-agnostic sims, `StuntSim` (runs, spins, dives,
bridges, summits; a pot that banks when you stop and is lost if you hit something) and `JobBoard` (radio calls that become stops to fly:
fire, medevac, supply, time trial), plus `wallet.ts` (`bmf.roam.v1`: cash and fitted parts, applied through `fitted(HeliClass)`). It returns cues;
`Game.stepRoam`/`runRoam` act on them. HUD in `hud/RoamPanel.ts`, markers in `meshes/jobMarker.ts`, all values in `ROAM`. Play stays lawful and in
the aircraft. Maps in `ROAM_MAPS` open this mode from the pickers. What hangs on the aircraft follows the job (`RoamMode.rig` → `Game.setRig`): bucket for a fire, crates
for supply, stretcher for medevac, nothing otherwise. The bucket button (B) puts one on or takes it off anywhere the hook is free (`RoamMode.swapBucket`), and while it hangs empty the nearest
water is marked in the world, on the radar and in the job panel (`Game.findFill`). A job on offer can be taken or declined (Y / N), one in hand cancelled. The workshop button in the top bar opens
wherever the aircraft stands (`Game.setDown`: ground, pad or roof, not water). Landing stops are never on a road (`jobLand` `offRoad`), and taking a job fells the trees round
them (`Game.cutGlades`, `ROAM.jobs.glade`). None of it is tied to one region: `JobLand` tells the board what the land is like
(`outback`, `prairie`, `shore`, `peak`), so Saskatchewan gets canoeists, anglers, farmers and bush camps where BC gets climbers. Cars drive both maps in free roam. Gate: `npm run verify:roam`.

**Fire jobs** (`roam/fireJobs.ts`, values in `ROAM.fires`): nine kinds, drawn from a shuffled bag so each comes round: `spot`, `town` (a grass or forest fire running
at houses), `strikes`, `hidden` (find it low and slow), `cutoff` (crew out before it arrives), `tank` (fill the crew's orange tank), `burnout` (light a line with the slung torch),
`sprinklers` (kits to three cabins) and `tanker` (lead the air tanker through gates). `FireCalls` picks real ground for one; `FireWatch` runs its fire. The fire field alone spreads
slowly and stalls, so a fire that is coming at something is a `Run`: a path whose next step lights only while the one before still burns. Put its front out and it stops. When a job ends, won or
lost, ground crews mop the area up (`FireSystem.mop`), so fires never pile up. Fires stay out of Vancouver (`land.city`). `meshes/jobScene.ts` draws the tank, cabins, sprinklers, people and tanker.
The tanker must be seen: led, it comes in over the pilot and holds `tankerAhead` in front of them; at other fires being fought it crosses the near side every `passEvery` s. Never fly it behind the camera.
`scripts/firePilot.ts` fights every kind with the real fire for the gate: a slow pilot with the smallest bucket must win, and doing nothing must lose.

**Map ping** (every mode, `PING` in config): the radar (`hud/Radar.ts`) opens into a north-up map that zooms out to the whole playfield (`clampZoom` works it out from the world's
longest side; never hard-code a limit). A tap on it sets the pilot's one ping, a tap on the ping clears it, the X closes the map. `Game.setPing`/`stepPing` own it: a light over the place,
a mark with the distance in the view (`hud/PingMarker.ts`), a pin and a line on the radar, all in `UI.ping`. It clears itself on arrival.

**Other pilots** (`roam/otherPilots.ts`, drawn by `meshes/otherPilots.ts`, values in `ROAM.others`): two computer-flown helicopters, never the player's own type, that find supply
runs, rescues and small fires within about 1500 u of the player, on both maps. They fly at different heights, give way to the player, and light nothing within `keepOff` of a job on
offer or in hand. A medevac or supply call the player declines or misses goes to the nearest one (`Game.passOn`). Past `lost` they are put back out of sight nearer the player. Flying
into one is a crash. Their fires are left off the player's radar and fire count (`owns`). Everything is built and drawn once at load, so nothing compiles in flight. Gate: `npm run verify:others`.

### Input

`Input.ts` merges keyboard and on-screen touch behind one `read(): ControlState`
(`turn`, `throttle`, `lateral`, `lift`, `drop`). Laid out as in a real helicopter (Sunny's choice, 2026-12-27): the left
stick is the cyclic (bank + nose down/up, centres itself under the thumb), the right pad is collective (up/down) and pedals
(left/right), plus DROP. Keyboard = WASD cyclic, arrows collective + pedals (also I/J, Q/E), Space (drop). Touch overrides keyboard when engaged.

### Tuning

`src/three/config.ts` is the **single source of gameplay + visual tuning** — ~30 blocks now:
`WORLD3D`/`MAPGEO` (world size + true-shape mask: `unitsPerKm`, `worldSizeMin/Max`, `outlineBlendBand`,
`offProvinceLevel`)/`TERRAIN`/`LAKE_SHAPE`/`STREAM`/`BIOMES` (world gen), `FLIGHT`/`HANDLING`/`WASH`/`BUCKET3D`
(physics feel), `FIRE3D`/`STRUCTURES`/`COMMUNITIES`/`ROADS` (fire + map), `MISSIONS`/`SCORE`
(campaign mechanics + scoring), `QUALITY`/`POSTFX`/`GODRAYS`/`GRADE`/`FIRELIGHT`/`EMBERS`/`WATER`/
`CLOUDS`/`SPRAY`/`SMOKE`/`HAZE` (visuals), `AUDIO`, `CAMERA`, `FAUNA`, `INSTRUMENTS`. Prefer
changing values here over hard-coding them in modules — the **`bmf-tune`** skill maps "change X" to
the right block.

## Conventions

- TypeScript strict mode. Y-up world; the craft flies in the XZ plane, altitude along +Y.
  The heli mesh nose points local **+X**; with `group.rotation.y = yaw`, world-forward is
  `(cos yaw, 0, -sin yaw)`. Airframe is posed `rotation.set(bank, yaw, pitch, 'YZX')`.
- **Procedural-first art** — geometry + GLSL (ShaderMaterial / onBeforeCompile) + runtime/data
  textures. A *few* licensed downloaded assets exist (glTF helis/wildlife, smoke sprite, rotor mp3)
  swapped in **behind a procedural fallback** and credited by a `license.txt`/`ATTRIBUTION.txt`
  beside the file under `public/`. Build procedural unless it truly can't reach the look; then add
  a credited fallback. To swap in real art, replace a `meshes/createX()` builder — nothing
  downstream changes. See the **`bmf-asset`** skill.
- **Additive but git-backed** — this *is* a git repo (auto-deploys on push to `main`). Prefer new
  files over risky rewrites and don't delete until a replacement is proven, but use normal git
  hygiene (branch, commit), and don't be afraid to delete proven-dead code (the legacy Phaser tree
  was removed this way once the 3D build was solid).
- `Training/` and `water-b1-beauty.jpeg` hold concept/reference art — **not** game assets.
- **DOM UI = one design system.** All HUD / menu / overlay styling reads tokens from
  `src/three/ui/theme.ts` — the machine source: the `UI` palette + the `HOME`/`BOARD`/`GRADE` ramps +
  `FS`/`FW`/`R` scales, plus shared `el`/`div`/`setBlur`/`anchor`/`frosted` helpers.
  `src/three/ui/tokens.ts` (`tokenDecls`/`tokenBlock`) is the **derived CSS-custom-property layer**
  built FROM those consts: the live UI injects it (`.bmf-app` via `home/styles.ts`; `:root` globally
  via the kit `components/base.ts` `injectKitStyles`), and `npm run gen:tokens` writes the same vars
  to `mockups/tokens.css` (mockups `@import` it; `verify:tokens` guards drift). Above tokens sits the
  component kit (`ui/components/`) — the **one button of record** is `.btn` (defined in
  `injectKitStyles`, emitted by `makeButton()`; no round pills). The prose system — colour/state
  semantics, type scale, motion, the button system, anti-patterns — lives in **`DESIGN.md`** at the
  repo root; read it before any visual/UI change. Never add a second `UI` token object, **never
  hand-mirror a token value** (consume `theme.ts`/`tokens.ts`), and never hard-code a
  colour/blur/shadow in a module — add it to `theme.ts` (then `gen:tokens`).
- **No-scroll, single-viewport UI (hard rule).** The game is a fixed-viewport app, not a scrolling
  web page — **the page itself must never scroll.** Lock the app surface to the viewport
  (`100dvh`/`100svh`, body non-scrolling) and size every screen / menu / overlay to fit *above* the
  fixed bottom rail + HUD. Design menus to **fit, not flow**: compress, use carousels, or paginate.
  A bounded inner scroll region is permitted **only** for a genuinely long list (mission select,
  leaderboard) and never for primary hub screens (home, title, briefing, debrief, settings) — those
  always fit on a phone with zero scroll. Treat "user has to scroll to reach an action" as a bug.

## Roadmap

`docs/ROADMAP.md` is the approved plan and is **largely shipped**: Phase 1 (unified `World` + AGL
flight), Track **A** (noise → biomes → placement → rivers), Track **B** (water, atmosphere, bloom,
smoke/embers, terrain shading, models/foliage + tree LOD), Track **C** (fire dynamics + stakes,
fire size classes, rotor wash + ground effect), and Track **D** (the campaign work, which delivered
the C6 fuel/range model now carried by the Living Province) are all marked **done**.
Remaining/optional: C5 assists,
C6 forward fuel caches, SSAO, and a few polish items — check the roadmap's status markers before
starting.

**Beyond the roadmap — the maps-foundation + factory slices (2026-06, shipped & live):** the world is no
longer a fixed 2100u square. Slice 1 made the engine **scale-invariant** (rectangular fire grid via
`fireGridFor`, km-authored placements, engine-decided size, `missions/oracle.ts`); Slice 2 **flipped
Saskatchewan to its true province shape** (`geo.fit:'bounds'`, ~1029×1996u, outline-masked); Slice 3 added
the **mission factory** (`missions/factory/`). The canonical record is in the spec
`~/.claude/plans/mutable-inventing-trinket.md` and the auto-memory `map-foundation-and-mission-factory`.

**Beyond that — the product is now a wildfire *website* (the last few days, mostly uncommitted on `main`):**
(1) **Living Province** — one open-world mode (`province/` + Open Skies / Solo), where the fires keep coming.
(2) **Front door** — `index.html` boots `src/hub.ts`, a content-first marketing/live-data home that lazy-loads
the game; a multi-page static site (Home/Campaign/Open Skies/Fireline) shares one nav source
(`src/site/siteNav.mjs`). (3) **Live wildfire tracker** — `src/three/livefire/` surfaces real CIFFC + CWFIS
data on the front door and a Leaflet map. (4) **The Fireline** — `/fireline/`, the tribute timeline that
REPLACED the Prepare surface + the "Field Notes" blog/content engine (both retired 2026-06-11).
(5) **"Wear the fight." merch funnel**
to the standalone store at shop.bucketmyfire.com. These are tracked in `docs/FRONT-DOOR-PLAN.md`,
`docs/FREE-FOR-ALL.md`, `docs/livefire-honest-window-design.md`, and the
`MEMORY.md` auto-memory index.
(Live Playwright visual passes remain "pending" — the MCP browser was repeatedly locked; see the
**`bmf-verify`** skill for how to verify live anyway.)

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. When in doubt, invoke the skill.

Key routing rules (gstack):
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → invoke /investigate
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore

Project skills (bucketmyfire-specific — see "Project-specific skills" above):
- Verify a `src/three/` change (no test runner) → invoke /bmf-verify
- Balance/tune a gameplay or visual value in `config.ts` → invoke /bmf-tune
- Build/refine the DOM HUD / menus / front-door UI → invoke /bmf-ui
- Add/polish a per-region map under `maps/<region>/` → invoke /bmf-map
- Write an on-brand image-generation prompt → invoke /bmf-art
- Add a procedural mesh / pooled VFX / shader / model → invoke /bmf-asset
- Author/edit a mission *scenario* (the `MissionDef` machinery the province uses) → invoke /bmf-mission

Deploy caveat: every push to `main` auto-deploys to prod (GitHub Pages). Treat /ship and any
`git push` as outward-facing — confirm before pushing, since it goes live immediately.

## ⚠️ The "Working in this app (built with October)" block below DOES NOT APPLY to this repo

It is injected and rewritten automatically by the October tool host (note the
`october:canvas-guide` HTML markers), so it is generic boilerplate, **not** guidance about
bucketmyfire. It is factually wrong here and following it would damage the codebase:

- **There is no router and there are no route files.** `index.html` boots `src/hub.ts`; the site is
  a multi-page **Vite static build** whose pages are declared in `vite.config.ts`
  (`rollupOptions.input`). Screens are **imperative DOM builders** — dozens live in the single file
  `src/three/ui/home/menus.ts` by design. Do **not** split them into "one screen per route file".
- **This is not Expo / React Native.** Ignore the `npx expo install` guidance; use plain `npm`.
- The October bus / `add_terminal` / `message_peer` tools are not part of this project's workflow.

Everything ABOVE this heading is the real, authoritative guidance for this repo. If the block below
ever conflicts with it, the block below loses. (Safe to delete the block entirely — the tool host
will simply re-add it; this notice sits outside the markers so it survives that.)

<!-- october:canvas-guide:start -->
# Working in this app (built with October)

This project is built inside **October**, a spatial canvas where each app **screen/route shows up as its own node**. October discovers screens by scanning the route files on disk, so how you structure routes is exactly what the user sees on the canvas.

## One screen = one route file

Give every screen its own route and its own component file, and register each route in the app's router. Use flat, lowercase, hyphenated route paths (e.g. `/sign-up`).

## When the user asks for a flow or multiple screens

Onboarding, a wizard, "a few screens", steps, a set of screens — **create one separate route file per screen.** Never put multiple screens inside a single component: no internal step/pager/carousel state standing in for separate screens, and no extra screen components exported from one file. One screen = one file = one route, so each shows up as its own node on the canvas.

## Dependencies

When you import a new package, add it to `package.json` in the same change (for Expo / React Native, run `npx expo install <pkg>` so it picks a compatible version and writes `package.json` for you). Anything missing from `package.json` disappears on a clean install and crashes the app.

## Working with other agents

If you're connected to October's bus (the october-bus MCP tools), you can bring on helper agents instead of doing everything yourself. When a task splits into independent parts, `add_terminal` (or `add_chat`) with an `agent` for each part — use `isolate:true` when several will touch the same repo — then drive each with `send_to_node` and coordinate via `message_peer`. A spawned agent is auto-connected to you, so you can message it right away; `wait_for_nodes` fans work back in when they finish.
<!-- october:canvas-guide:end -->
