/**
 * Shared cockpit theme — THE single source of the glass-cockpit visual language and
 * the DOM helpers that build it. The whole DOM UI layer reads from here: the in-flight
 * `HUD.ts`, the touch `Input.ts`, and the full-screen overlays (the home-hub menus,
 * `Leaderboard.ts`, `CloudSave.ts`) — which used to each carry their own near-duplicate
 * `UI` token object that had quietly drifted (different text alpha, blur, shadow, and
 * three separate "success greens"). Those copies were folded in here so there is now
 * one palette of record. See `DESIGN.md` at the repo root for the prose system this
 * encodes (roles, state colours, type scale, motion).
 *
 * It also exports `anchor()` — the placement primitive that makes the HUD/controls
 * responsive and notch-safe for free. An anchor is a fixed, safe-area-aware corner
 * container that reads its inset/gap from the CSS vars `layout.ts` maintains, so a
 * new HUD widget is one line: `anchor('top-left').appendChild(widget)`.
 *
 * Zero binary assets — pure DOM + inline styles, matching the project ethos.
 */

// --- Design tokens ----------------------------------------------------------
// One palette for every DOM surface. Where two surfaces genuinely need a different
// treatment for the same idea, that is a distinct ROLE and gets its own key (the
// in-world HUD chip `panel` vs the full-screen overlay `cardGlass`; the subtle HUD
// `shadow` vs the lift-off-a-busy-background `shadowCard`). Where copies had only
// drifted by accident (text 0.94 vs 0.96, blur 12 vs 14, two menu greens), they were
// converged to the HUD's values so the in-flight HUD is byte-identical and only the
// overlays shift sub-perceptually onto the shared token.

// Type — ONE face now. JetBrains Mono is BOTH `--font` and `--mono`: the whole product speaks the
// cockpit instrument voice (Saira retired — user call: "doesn't match"). Single source so the two
// tokens can never drift; every consumer (DOM + canvas) resolves here.
const MONO_FAMILY =
  '"JetBrains Mono Variable", ui-monospace, "SF Mono", "Cascadia Code", Menlo, Consolas, monospace';

export const UI = {
  // Accents — cyan is the one interactive/live colour; it marks only what can be
  // acted on or what is happening right now (selection, primary action, fill bars).
  accent: '#67e8ff',
  accentSoft: 'rgba(103,232,255,0.55)',
  accentFill: 'rgba(103,232,255,0.10)', // wash behind a selected card / "NEXT" pill
  accentHi: '#9af1ff', // brighter cyan for an accent's hover / active / peak state (still "interactive")
  // State / semantic
  warn: '#ff5d4d', // amber-red — RTB cue, threatened structure, critical gauge
  fire: '#ff7a45', // orange — fire / the DROP action
  fireMarker: '#ff2a2a', // RADAR fire blip — a vivid RED so a fire MARKER never reads as the orange
  // burning-front shade of the burn overlay (the two were both orange and bled together). Distinct from
  // `warn` (the amber-red RTB / burning-structure highlight) so a fire dot ≠ a threatened building.
  warm: '#ff7a45', // Input's name for the DROP / fire accent (== fire)
  // Ember — the BRAND HERO colour on the warm "fight" register (title / briefing / share card /
  // merch). The cockpit's interactive accent stays cyan; fire is what the eye goes to on a brand
  // surface (see DESIGN.md → Brand Platform / Two registers). NOT for in-flight instruments.
  ember: '#ff6a2c', // deeper brand ember — warm CTA gradient base + brand accents
  emberHi: '#ffc24a', // bright top stop for a warm CTA gradient / ember highlight
  water: '#56c4ee', // scoop water
  waterBody: 'rgba(86,196,238,0.34)', // translucent water FILL inside the DROP "bucket" button — rises as you scoop, drains as you drop
  waterCrest: 'rgba(120,224,255,0.9)', // the bright crest line atop that fill — reads as the water surface
  ok: '#63d68a', // success / "cleared" green (unified the menus' two greens; the in-world AIRFRAME gauge
  // keeps a deeper #46d17a tuned to read against bright terrain — a documented exception, see DESIGN.md)
  caution: '#ffc861', // amber "heads up" — the middle state between ok (green) and warn (red): low fuel, a
  // gauge dipping, a soft advisory. Distinct from `warn` so a caution never reads as a hard alarm.
  friendly: '#74d0bf', // calm teal for welcoming / informational copy (tips, onboarding, neutral hints) —
  // a non-alarming "we've got you" tone that is NOT the interactive cyan accent.
  // Podium medals (leaderboard top three)
  gold: '#ffd66b',
  silver: '#cfe0ee',
  bronze: '#e6a268',
  // Menu / "fight" register — the warm GOLD accent for the home wizard + the map / aircraft / mission
  // pickers (brand law: menu surfaces are warm, the cockpit stays cyan — see DESIGN.md → Two registers).
  // The selection ring, the progress + carousel dots, the NEXT pill and the FLY cue use this on the menu;
  // the in-flight HUD never does. `cta`/`ctaHi` are the gold gradient + its hover; `ctaInk` is the dark
  // text that rides ON the gold; `ctaGlow` its drop shadow.
  menu: '#ffc24a',
  menuSoft: 'rgba(255,194,74,0.55)',
  menuFill: 'rgba(255,194,74,0.12)',
  cta: 'linear-gradient(180deg, #ffd45e 0%, #efaa2b 100%)',
  ctaHi: 'linear-gradient(180deg, #ffdd76 0%, #f4b441 100%)',
  ctaInk: '#3a2406',
  ctaGlow: 'rgba(239,170,43,0.42)',
  ping: '#ff6be6', // the pilot's own map ping and the line to it: magenta, as real glass cockpits draw the active waypoint
  // Text hierarchy
  text: 'rgba(255,255,255,0.94)',
  textSubtle: 'rgba(255,255,255,0.76)', // subtle body / SUBTEXT white — softened from 0.82 so the secondary
  // copy you READ (card taglines / brief copy, the blog article body) is gentler on the eye over long
  // sessions, while bright headlines still pop. Dimmer than `text`, brighter than `dim`. Still clears AA (~11:1).
  textCool: 'rgba(198,224,236,0.82)', // body text that wants a COOL cast without claiming "interactive" —
  // the correct home for the cyan-tinted prose that was wrongly using the `accent` (cyan = actionable only).
  ink: '#0c1410', // near-black text for drawing ON a bright fill (a gold medal chip, an accent pill).
  dim: 'rgba(255,255,255,0.60)', // secondary labels/units — lifted from 0.45 so a caption still clears AA
  // (≥3:1) over the HUD glass in direct sun, where the old value washed out to ~2:1 (verify:contrast).
  faint: 'rgba(255,255,255,0.48)', // smallest labels, captions, separators — lifted from 0.34 for the same
  // sun-legibility floor; as a hairline divider it reads only a touch firmer, which also helps outdoors.
  // Surfaces
  bg: '#0e1318', // the app / page BASE fill — a LIFTED near-black (was a hand-typed `#05080b` void). Still
  // deep + premium, but not pure-black against bright type, so long sessions fatigue the eye less and the
  // pure-white headlines stop blooming. The home for the `#05080b`/blog `#07090b` background literals.
  panel: 'rgba(14,20,27,0.50)', // HUD frosted chip fill — raised from 0.38 so white readouts hold ≥4.5:1
  // over BRIGHT sunlit terrain (verify:contrast). Still 50% translucent + blurred, so the world reads through.
  glass: 'rgba(12,18,25,0.52)', // touch-button fill — a touch more opaque than `panel`, holds up over bright terrain
  warmGlass: 'rgba(44,17,13,0.46)', // DROP hero fill
  cardGlass: 'rgba(16,24,32,0.60)', // overlay card fill (menus / leaderboard / cloud-save) — over the DARK game
  // A near-opaque sibling of cardGlass for overlays that float over the LIGHT wildfire map (the fire-detail +
  // Layers + Sources sheets). At cardGlass's 0.60 the bright white basemap bleeds ~40% through and the panel
  // turns milky — washing the deep-cockpit look AND the 7%-white hairline dividers. 0.93 keeps a hint of frost
  // (the blur still works) while reading as a crisp dark readout on any backdrop, bright or dark.
  cardGlassDeep: 'rgba(16,24,32,0.93)',
  cardSoft: 'rgba(16,24,32,0.42)', // a quieter card — leaderboard list rows
  rowMine: 'rgba(103,232,255,0.14)', // accent-tinted row: "this one is you"
  field: 'rgba(8,13,18,0.60)', // recessed input / text-field fill
  track: 'rgba(255,255,255,0.10)', // recessed track / subtle white fill (progress bars, avatar bg)
  bezel: 'rgba(0,0,0,0.18)', // a recessed instrument-CHAMBER well inside the HUD strip — groups gauge pods into bezelled clusters
  recess: 'rgba(5,9,13,0.55)', // a DEEPER inset well than `field` — score-tally rows, stat readouts, any
  // sunken panel that should read as carved into the card rather than floating on it.
  // Strokes
  warmStroke: 'rgba(255,138,110,0.85)',
  stroke: 'rgba(255,255,255,0.12)', // default hairline (HUD panels, overlay cards)
  strokeStrong: 'rgba(255,255,255,0.18)', // touch-button border
  hair: 'rgba(255,255,255,0.07)', // faintest divider between list rows
  // Effects
  blur: 'blur(12px) saturate(120%)',
  shadow: '0 6px 28px rgba(0,0,0,0.32)', // HUD panels (subtle, in-world)
  textLift: '0 1px 4px rgba(0,0,0,0.75)', // words laid straight over the world, with no panel behind them
  textOnWorld: '0 0 2px rgba(0,0,0,0.6), 0 1px 7px rgba(0,0,0,0.7)', // big flight numbers with no panel: holds over snow and bright lakes
  shadowBtn: '0 6px 22px rgba(0,0,0,0.40)', // touch buttons
  shadowCard: '0 8px 30px rgba(0,0,0,0.45)', // overlay cards — stronger, lifts off a busy backdrop
  // The `shadowCard` lift expressed as a FILTER, for surfaces that carry a `clip-path` (the corner-cut
  // panel notch). `clip-path` clips an element's box-shadow away entirely, so a notched card would lose
  // its lift and float shadowless on the bright wildfire basemap; `filter:drop-shadow` follows the clipped
  // silhouette instead. Blur is ~half the box-shadow radius — drop-shadow's blur reads roughly twice as
  // wide for the same value, so this matches `shadowCard` visually rather than numerically.
  dropShadowCard: 'drop-shadow(0 8px 15px rgba(0,0,0,0.45))',
  bevelTop: 'rgba(255,255,255,0.14)', // lit top-edge rim on panels and cards (rim-lighting top highlight)
  bevelHi: 'rgba(255,255,255,0.5)', // strong lit top-edge on the raised primary CTA (the bright bevel highlight)
  bevelLo: 'rgba(0,0,0,0.18)', // shaded bottom-edge inset on the raised primary CTA (the bevel shadow)
  bevelEdge: 'rgba(255,255,255,0.06)', // faint inner top rim on warm/secondary buttons (a hair of lift)
  warmGlassHi: 'rgba(60,24,18,0.6)', // secondary-button HOVER fill — warmer + denser than warmGlass
  cardGradient: 'linear-gradient(158deg, rgba(22,32,44,0.72) 0%, rgba(12,18,26,0.68) 52%, rgba(8,12,18,0.64) 100%)', // cockpit card fill: directional depth, lighter at top-left
  cardGradientFight: 'linear-gradient(158deg, rgba(32,22,14,0.74) 0%, rgba(16,10,6,0.70) 52%, rgba(10,6,4,0.66) 100%)', // fight-register card fill: same direction, warm-dark tint
  shadowCardRich: '0 10px 36px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.13), inset 1px 0 0 rgba(255,255,255,0.05), inset 0 -1px 0 rgba(0,0,0,0.22)', // stronger drop shadow + top/left/bottom inset rim
  glow: '0 0 10px rgba(103,232,255,0.45)', // ambient cyan accent glow (cockpit register)
  emberGlow: '0 0 16px rgba(255,106,44,0.5)', // warm brand glow — the fight-register analog of `glow`
  // Instrument + warm-control tokens — the homes for values HUD.ts / Input.ts used to hand-type: the
  // cyan-tinted instrument white, the crew/advisory amber, the momentary objective-flash wash, and the
  // warm DROP / RELEASE-bucket control glows + glyph text. One home per value so the cockpit can't drift.
  instrument: '#eaf6ff', // near-white with a faint cool cast — HUD gauge-icon strokes, hints, captions
  commsAmber: '#ffb24a', // crew / advisory amber (radio comms + the closing-threat bar) — between caution and fire
  accentFlash: 'rgba(103,232,255,0.22)', // momentary cyan wash when an objective ticks done (brighter than accentFill)
  warmText: '#ffe7df', // warm off-white glyph text on the DROP / RELEASE-bucket touch controls
  dropGlow: 'drop-shadow(0 0 13px rgba(255,90,60,0.42)) drop-shadow(0 3px 6px rgba(0,0,0,0.45))', // DROP hero hex glow
  detachGlow: 'drop-shadow(0 0 10px rgba(255,90,60,0.34)) drop-shadow(0 2px 5px rgba(0,0,0,0.4))', // RELEASE-bucket hex glow (slightly smaller)
  knob: 'rgba(214,234,244,0.30)', // the thumb pads you drag: a flat, see-through disc
  padGlass: 'rgba(8,14,20,0.26)', // the wells they move in: light enough to fly through
  // Type — JetBrains Mono Variable is the voice (self-hosted latin woff2 via ui/fonts.ts; tokens.ts
  // emits it as BOTH `--font` and `--mono`): wordmark, headlines, UI, buttons, HUD numerals, eyebrows,
  // tags, rail, pills — tabular by construction. Saira retired. System monospace stacks trail as the
  // swap fallback. (`font`/`fontMono` are distinct keys for consumer clarity but resolve identically.)
  font: MONO_FAMILY,
  fontMono: MONO_FAMILY,
  // The ONE exception to all-mono: long-form READING prose (the legal pages).
  // Mono is punishing at paragraph length, so running body copy uses a neutral system sans — highly
  // readable, zero payload (no webfont, always-available). Headings / chips / numerals / code in that
  // prose stay mono so the surface still reads as the cockpit brand; only the paragraphs relax. Consumed
  // as `--font-read`. See DESIGN.md → Typography.
  fontRead: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
};

/** `UI.accent` at an arbitrary alpha — for the cockpit-cyan glow RAMPS (the joystick's axis ticks, the
 *  coach pulse's box-shadow keyframes) whose half-dozen stops don't each warrant a token. Keeps the
 *  accent's channel values in ONE home, so retinting `UI.accent` retints every derived glow; modules
 *  must call this instead of hand-typing `rgba(103,232,255,…)` (the hand copies are what drift). */
export function accentAlpha(alpha: number): string {
  const hex = UI.accent;
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

// Home-hub (.bmf-app) WARM "fight"-register ramp — fixed-alpha stops of the brand ember (#ff6a2c),
// fire (#ff7a45 / the 255,122,69 secondary), warm glow (255,140,50/60), gold (#ffc24a), the shared
// success-green (UI.ok #63d68a) and danger-red (UI.warn #ff5d4d), plus the card backplate + rank ember.
// These live HERE (the single token source) so home/styles.ts references them via CSS vars instead of
// re-hard-coding the same oranges/greens/reds in its injected stylesheet (DESIGN.md → one design
// system; Two registers → the hub is WARM, never cockpit cyan). Alpha-suffixed so each stop has exactly
// ONE home. Excluded from the verify:ui ratchet (theme.ts is not scanned), so this is the legal sink for
// the values styles.ts used to hard-code. NOT a second `UI` object — keeps the structural check green.
export const HOME = {
  ember05: 'rgba(255,106,44,0.05)',
  ember10: 'rgba(255,106,44,0.10)',
  ember12: 'rgba(255,106,44,0.12)',
  ember14: 'rgba(255,106,44,0.14)',
  ember18: 'rgba(255,106,44,0.18)',
  ember20: 'rgba(255,106,44,0.20)',
  ember22: 'rgba(255,106,44,0.22)',
  ember30: 'rgba(255,106,44,0.30)',
  ember32: 'rgba(255,106,44,0.32)',
  ember35: 'rgba(255,106,44,0.35)',
  ember40: 'rgba(255,106,44,0.40)',
  ember42: 'rgba(255,106,44,0.42)',
  ember50: 'rgba(255,106,44,0.50)',
  fire06: 'rgba(255,122,69,0.06)',
  fire12: 'rgba(255,122,69,0.12)',
  fire16: 'rgba(255,122,69,0.16)',
  fire28: 'rgba(255,122,69,0.28)',
  fire55: 'rgba(255,122,69,0.55)',
  glow50: 'rgba(255,140,50,0.5)',
  glow60: 'rgba(255,140,50,0.6)',
  glow80: 'rgba(255,140,50,0.8)',
  glow90: 'rgba(255,140,50,0.9)',
  warm26: 'rgba(255,140,60,0.26)', // the .brand/.glyph radial-highlight warm
  warm38: 'rgba(255,140,60,0.38)',
  gold32: 'rgba(255,194,74,0.32)', // section-rule gradient + star glow (UI.menu channels)
  gold70: 'rgba(255,194,74,0.7)',
  ok12: 'rgba(99,214,138,0.12)', // UI.ok wash
  ok50: 'rgba(99,214,138,0.5)', // UI.ok edge
  okGlaze: 'rgba(99,214,138,0.16)', // green "readiness" card glaze — hi corner stop (the warm-card glaze in a safe/ready register)
  okGlazeSoft: 'rgba(99,214,138,0.06)', // green readiness card glaze — soft mid stop
  caution12: 'rgba(255,200,97,0.12)', // UI.caution wash (the amber "being held" badge)
  caution50: 'rgba(255,200,97,0.5)', // UI.caution edge
  warn10: 'rgba(255,93,77,0.1)', // UI.warn wash (danger button)
  warn16: 'rgba(255,93,77,0.16)', // danger modal glow
  warn18: 'rgba(255,93,77,0.18)',
  warn22: 'rgba(255,93,77,0.22)', // danger glyph fill
  warn50: 'rgba(255,93,77,0.5)', // UI.warn edge
  rank: '#ffa033', // the `--rk` rank-chip default ember
  cardBg: '#0a0e12', // the mission/art card backplate
};

// Leaderboard "timing-tower" surfaces — the warm (fight-register) fills the global board paints, kept
// here so the board reads on tokens, not inline literals (DESIGN.md → one design system). `team` is the
// F1-style grid palette: each callsign hashes to one stable hue, so a board reads as a field of distinct
// entrants. Vivid but ember/gold-led so the whole surface still belongs to "the fight".
export const BOARD = {
  bgTop: 'rgba(34,20,14,0.97)', // overlay backdrop — warm-dark radial (top)
  bgBot: 'rgba(8,5,4,0.992)', // overlay backdrop — near-black (bottom)
  table: 'rgba(20,13,9,0.55)', // the tower's body fill
  colHead: 'rgba(0,0,0,0.18)', // the column-label strip
  rowLeader: 'rgba(255,170,70,0.07)', // P1 row — a faint gold wash
  rowAlt: 'rgba(255,255,255,0.012)', // zebra tint on alternating rows
  card: 'rgba(28,16,11,0.6)', // the daily strip + "your device" panel
  youRow: 'rgba(22,12,8,0.92)', // the sticky "YOU" row, lifted off the scroll
  skeleton: 'rgba(20,13,9,0.5)', // loading shimmer frame
  mine: 'rgba(255,128,52,0.15)', // warm "this one is you" row wash (the ember analogue of UI.rowMine)
  avatarInk: '#1a0f08', // dark initials drawn ON a bright team-colour avatar
  team: ['#ff6a2c', '#ffc24a', '#ff8f5c', '#ffd66b', '#63d68a', '#56c4ee', '#74d0bf', '#9a8cff', '#ff7aa8', '#f4a13b'],
};

/**
 * Live-fire MAP surfaces — the wildfire console's own palette. The map is a distinct SURFACE (a
 * dark instrument backdrop the whole country is drawn on), so its marks need roles the general
 * `UI` palette doesn't carry. Kept here, with HOME/BOARD, so the map reads on tokens, never literals.
 *
 * THE RULE THIS ENCODES — hue always means FIRE; stage of control is carried by TREATMENT, not hue.
 * The map used to paint stage as a traffic light (warn red / caution amber / ok GREEN). On a map about
 * wildfire that inverted the brand: "under control" is ~half of all fires, so a sea of green dots read
 * as *all clear* and the eye went to the calmest thing on screen. Now one ember family runs the whole
 * ramp and rank is luminance + fill:
 *   Out of control → bright hot fill + pale ring (and, for the top threats, a live pulsing halo)
 *   Being held     → same hue, darker fill, warm ring, no pulse
 *   Under control  → NO fill, dim ember outline only (contained reads as an outline, not a threat)
 *   Out            → cold ash, clearly subordinate
 * So the eye lands on what is still winning. See DESIGN.md → Two registers (the map is `fight`).
 */
export const MAP = {
  // Basemap tints, one per mode. Composited on the tile PANE (one filter for the whole frame, not one
  // per tile). SATELLITE is the default: real imagery is what actually answers "where is this?" —
  // lakes, rivers, the treeline, old burn scars and the shape of the land are all legible in a way an
  // abstract basemap simply cannot be. It's darkened hard so the ember marks stay the brightest thing
  // on the map; at full brightness daylight imagery out-shouts the fire and the console stops reading
  // as a console. `tileTint` is the abstract dark mode, `tileTintDay` the sun-readable light fallback.
  landInk: '#0a0f14', // the deep base the tiles sit on (also what shows through while they load)
  // Brightness buys mark dominance; contrast buys back the land detail that darkening costs. Tuned
  // against a national view where Arctic ice and cloud are the brightest things in frame — left
  // untouched they out-glare the fire, which is the one thing on this map that must never happen.
  tileTintSat: 'brightness(52%) saturate(78%) contrast(118%)',
  tileTint: 'saturate(72%) brightness(88%) contrast(112%) hue-rotate(178deg)',
  tileTintDay: 'saturate(96%) brightness(101%) contrast(96%)',
  // Stage-of-control ramp — ONE ember hue, ranked by luminance + fill (see the rule above).
  ocFill: '#ff7a2f', // out of control — the hottest thing on the map
  ocRing: '#ffdcae', // near-white ember halo, so an OC dot survives any backdrop
  bhFill: '#c2551b', // being held — same hue, dropped in luminance
  bhRing: '#ff9a52',
  ucFill: 'rgba(0,0,0,0)', // under control — hollow by design (contained ≠ a filled threat)
  ucRing: '#a06334', // dim ember outline
  outFill: '#46525f', // reported out — cold ash, clearly subordinate to anything still burning
  outRing: '#6d7c8b',
  // The dark casing drawn UNDER a mark so it separates from tiles, smoke wash and FWI raster alike.
  casing: 'rgba(3,6,9,0.72)',
  // Priority halo — the animated ring on the handful of fires the triage rail ranks highest. Only a
  // dozen DOM markers carry it (canvas dots can't animate), which is exactly the point: it marks the
  // fires the console is telling you to look at, and ties a rail row to its mark on the map.
  halo: 'rgba(255,122,47,0.55)',
  haloCore: 'rgba(255,220,174,0.95)',
  // True-footprint disc (a fire's real hectares drawn to scale). Deliberately a faint OUTLINE with
  // barely any fill: individually a 13%-alpha wash looks right, but hundreds of them overlap across
  // the boreal northwest and the alphas accumulate into one solid orange mass that buries the marks.
  // As a ring it still says "this is the real extent" without competing with the fire it belongs to.
  areaFill: 'rgba(255,122,47,0.05)',
  areaStroke: 'rgba(255,150,80,0.30)',
  // Satellite-mapped burn scar (M3 perimeters) — burnt ground, not active flame: desaturated + cold.
  scarFill: 'rgba(120,72,44,0.20)',
  scarStroke: 'rgba(168,104,64,0.45)',
  // Curated place labels on the dark map: a light label with a dark halo (inverted from the light map).
  labelInk: 'rgba(226,238,247,0.88)',
  labelHalo: 'rgba(4,8,12,0.95)',
  labelInkDay: 'rgba(12,20,16,0.94)',
  labelHaloDay: 'rgba(255,255,255,0.95)',
};

// Score-grade → colour, keyed by `ScoreGrade` ('S' | 'A' | 'B' | 'C' | 'D'). One map so the debrief
// grade letter, a badge, and any grade chip all paint the same colour per rank instead of each module
// re-deciding "what colour is an A". Typed loosely (Record<string,string>) to avoid a UI→missions
// import; the five keys mirror `missions/types.ts` ScoreGrade. (DS-5)
export const GRADE: Record<string, string> = {
  S: UI.gold, // flawless — the podium gold
  A: UI.ok, // great — success green
  B: UI.accent, // solid — the live cyan
  C: UI.water, // passable — cool water blue
  D: UI.dim, // rough — dimmed
};

// --- Type / weight / radius scales ------------------------------------------
// One scale each, role-named, so a type or shape change happens in one place. Values
// were extracted from the inline px the UI used; a few odd steps were normalised onto
// the scale (12.5/11.5 → 12px, 19 → 18px; radii 7→8, 10/11→12, 16/20→18). The flight
// tapes and the radar draw their own numerals on canvas and keep their own px.
export const FS = {
  micro: '8px', // comms speaker tag
  tag: '9px', // micro tags, nav-group labels
  label: '10px', // uppercase labels
  meta: '11px', // sub-labels, metadata, comms text
  sm: '12px', // secondary body, mission brief
  body: '13px', // chips, tabs, card titles, intro
  md: '14px', // body copy, button labels
  lg: '15px', // leaderboard row name
  xl: '16px', // callsign input
  title: '18px', // mission name, score, big values
  hero: '20px', // section header
  display: '24px', // overlay title
  banner: '32px', // end-banner headline
  mega: '42px', // score-grade letter on the debrief
};

export const FW = {
  medium: '500',
  semibold: '600',
  bold: '700',
  heavy: '800',
  // JetBrains Mono's variable weight axis maxes at 800; a 900 request just clamps to 800,
  // so name it honestly rather than imply a heavier face exists.
  black: '800',
};

export const R = {
  xs: '2px', // ticks, tiny chips
  sm: '8px', // small chips
  md: '12px', // cards, chips (the default)
  lg: '10px', // buttons + panels — a tighter, more technical/rugged radius (was 14px; the soft
  // pill-ish buttons read off-brand for a firefighting/aviation product)
  xl: '18px', // modals, hero cards
  pill: '99px', // pills, fill tracks, badges
  round: '50%', // LEDs, avatars, round buttons
};

// Aspect-ratio scale — `aspect-ratio` strings, emitted by tokens.ts as `--ar-*`. One value of record
// for a recurring card SHAPE, the same way `R` is the one source for a radius. A POSTER/art card —
// any card carrying key-art (the `.fd-mcard` poster cards, the Maps/Hangar `.artcard` carousel,
// the mockup `.poster`) — is PORTRAIT: on a phone a wide key-art card flattens into a letterbox and
// throws the poster read away, so it locks taller-than-wide everywhere (DESIGN.md → Spacing & Layout).
export const AR = {
  poster: '3 / 4', // portrait poster/art card — .fd-mcard posters, Maps/Hangar carousel, mockup posters
};

// --- DOM helpers ------------------------------------------------------------

/** Create an element with inline styles (+ optional text). Generic over tag so
 *  future HUD bits can make spans/buttons; `div()` is the common shorthand. */
export function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  style: Partial<CSSStyleDeclaration>,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  Object.assign(node.style, style);
  if (text !== undefined) node.textContent = text;
  return node;
}

export function div(style: Partial<CSSStyleDeclaration>, text?: string): HTMLDivElement {
  return el('div', style, text);
}

/** Add backdrop-blur (with the -webkit- prefix iOS/Safari still needs). */
export function setBlur(node: HTMLElement): void {
  node.style.backdropFilter = UI.blur;
  node.style.setProperty('-webkit-backdrop-filter', UI.blur);
}

/** Modal-backdrop blur — heavier than the in-world HUD blur (`UI.blur`) so a full-screen
 *  overlay reads as a focused layer that visibly pushes the frozen game behind it out of focus. */
export const SCRIM_BLUR = 'blur(9px) saturate(108%)';

/**
 * A full-screen blurred backdrop that lifts a modal off the (frozen) game behind it — the shared
 * "dim + blur the world so the dialog is the focus" primitive overlays use (the end-of-mission
 * banner, the pre-flight briefing). Centers its content and CAPTURES pointer events so taps don't
 * leak through to the game underneath. Mount the card inside it.
 */
export function scrim(extra?: Partial<CSSStyleDeclaration>): HTMLDivElement {
  const node = div({
    position: 'absolute',
    inset: '0',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    padding: '20px',
    boxSizing: 'border-box',
    background: 'radial-gradient(120% 90% at 50% 42%, rgba(6,12,18,0.46), rgba(3,6,10,0.74))',
    backdropFilter: SCRIM_BLUR,
    pointerEvents: 'auto',
    zIndex: '40',
    ...extra,
  });
  node.style.setProperty('-webkit-backdrop-filter', SCRIM_BLUR);
  return node;
}

/** Respect the OS "reduce motion" setting — gate non-essential entrance animations on this so
 *  motion-sensitive players skip rise/scale transitions. Defaults to false where unsupported. */
export function prefersReducedMotion(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** A frosted-glass panel: translucent fill, hairline border, backdrop blur. */
export function frosted(extra: Partial<CSSStyleDeclaration>): HTMLDivElement {
  const node = div({
    background: UI.panel,
    border: `1px solid ${UI.stroke}`,
    borderRadius: R.md,
    boxShadow: UI.shadow,
    backdropFilter: UI.blur,
    ...extra,
  });
  node.style.setProperty('-webkit-backdrop-filter', UI.blur);
  return node;
}

/** A round frosted touch button (the stick cluster / DROP / eye / help share this). */
export function button(label: string, style: Partial<CSSStyleDeclaration>): HTMLDivElement {
  const node = div({
    position: 'fixed',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: R.round,
    background: UI.glass,
    border: `1px solid ${UI.strokeStrong}`,
    color: UI.text,
    fontFamily: UI.font,
    fontSize: FS.display,
    fontWeight: FW.semibold,
    boxShadow: UI.shadowBtn,
    userSelect: 'none',
    pointerEvents: 'auto',
    touchAction: 'none',
    ...style,
  });
  setBlur(node);
  node.textContent = label;
  return node;
}

/** Create a DPR-crisp 2D canvas positioned via inline styles. Mirrors any
 *  `backdropFilter` into the -webkit- prefix for Safari/iOS. */
export function makeCanvas(
  w: number,
  h: number,
  style: Partial<CSSStyleDeclaration>,
): { canvas: HTMLCanvasElement; ctx: CanvasRenderingContext2D } {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  Object.assign(canvas.style, { width: `${w}px`, height: `${h}px`, pointerEvents: 'none' }, style);
  if (style.backdropFilter) canvas.style.setProperty('-webkit-backdrop-filter', style.backdropFilter);
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D;
  ctx.scale(dpr, dpr);
  return { canvas, ctx };
}

export function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

// --- Anchors (responsive, safe-area-aware placement) ------------------------

export type AnchorPlace =
  | 'top-left'
  | 'top-center'
  | 'top-right'
  | 'left-center'
  | 'right-center'
  | 'bottom-left'
  | 'bottom-center'
  | 'bottom-right';

/**
 * A fixed, full-safe-area-aware container pinned to one screen region. It reads
 * its edge inset and stack gap from the CSS custom properties `layout.ts` keeps
 * current (`--bmf-edge`, `--bmf-gap`) plus the static `--bmf-safe-*` insets, so
 * everything mounted inside it stays clear of notches/indicators and reflows when
 * the breakpoint changes — with no per-element JS.
 *
 * Top anchors stack downward; bottom anchors stack upward (first child nearest its
 * edge). The container itself is click-through (`pointerEvents:none`); interactive
 * children opt back in. Children align to the anchor's edge so corners read tidy.
 */
export function anchor(place: AnchorPlace): HTMLDivElement {
  const t = 'calc(var(--bmf-safe-t) + var(--bmf-edge))';
  const r = 'calc(var(--bmf-safe-r) + var(--bmf-edge))';
  const b = 'calc(var(--bmf-safe-b) + var(--bmf-edge))';
  const l = 'calc(var(--bmf-safe-l) + var(--bmf-edge))';

  const node = div({
    position: 'fixed',
    display: 'flex',
    gap: 'var(--bmf-gap)',
    pointerEvents: 'none',
    zIndex: '10',
  });

  switch (place) {
    case 'top-left':
      Object.assign(node.style, { top: t, left: l, flexDirection: 'column', alignItems: 'flex-start' });
      break;
    case 'top-center':
      Object.assign(node.style, {
        top: t,
        left: '50%',
        transform: 'translateX(-50%)',
        flexDirection: 'column',
        alignItems: 'center',
      });
      break;
    case 'top-right':
      Object.assign(node.style, { top: t, right: r, flexDirection: 'column', alignItems: 'flex-end' });
      break;
    case 'left-center':
      Object.assign(node.style, {
        left: l,
        top: '50%',
        transform: 'translateY(-50%)',
        flexDirection: 'column',
        alignItems: 'flex-start',
      });
      break;
    case 'right-center':
      Object.assign(node.style, {
        right: r,
        top: '50%',
        transform: 'translateY(-50%)',
        flexDirection: 'column',
        alignItems: 'flex-end',
      });
      break;
    case 'bottom-left':
      Object.assign(node.style, { bottom: b, left: l, flexDirection: 'column-reverse', alignItems: 'flex-start' });
      break;
    case 'bottom-center':
      Object.assign(node.style, {
        bottom: b,
        left: '50%',
        transform: 'translateX(-50%)',
        flexDirection: 'column-reverse',
        alignItems: 'center',
      });
      break;
    case 'bottom-right':
      Object.assign(node.style, { bottom: b, right: r, flexDirection: 'column-reverse', alignItems: 'flex-end' });
      break;
  }
  return node;
}
