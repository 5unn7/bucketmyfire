/**
 * Design tokens as CSS custom properties — THE single source, derived from `theme.ts`, for BOTH:
 *   - the live runtime inject (`home/styles.ts` wraps these on `.bmf-app`), and
 *   - the generated `mockups/tokens.css` (`scripts/gen-tokens.ts` writes them on `:root`).
 *
 * Before this existed, `mockups/kit.css` hand-transcribed the same values and drifted silently
 * (see `mockups/README.md`). Now both surfaces read ONE function, so a token change in `theme.ts`
 * propagates to the live UI and the mockups with no hand copy. Pure brand tokens only — screen-local
 * cosmetic extras (the `--metal` instrument gradients, `--rail-h`) stay with their screen, not here.
 */
import { UI, HOME, MAP, FS, FW, R, AR } from './theme';

/** The `--token:value;` declarations (no selector wrapper). Callers wrap in `.bmf-app{…}` or `:root{…}`. */
export function tokenDecls(): string {
  return [
    `--ember:${UI.ember};--ember-hi:${UI.emberHi};--fire:${UI.fire};`,
    `--menu:${UI.menu};--menu-soft:${UI.menuSoft};--menu-fill:${UI.menuFill};`,
    `--cta:${UI.cta};--cta-hi:${UI.ctaHi};--cta-ink:${UI.ctaInk};--cta-glow:${UI.ctaGlow};`,
    `--warn:${UI.warn};--ok:${UI.ok};--caution:${UI.caution};--gold:${UI.gold};--silver:${UI.silver};--bronze:${UI.bronze};`,
    `--text:${UI.text};--text-subtle:${UI.textSubtle};--ink:${UI.ink};--dim:${UI.dim};--faint:${UI.faint};`,
    `--bg:${UI.bg};--card-glass:${UI.cardGlass};--card-glass-deep:${UI.cardGlassDeep};--card-soft:${UI.cardSoft};--warm-glass:${UI.warmGlass};--warm-glass-hi:${UI.warmGlassHi};`,
    `--track:${UI.track};--recess:${UI.recess};--field:${UI.field};--rowmine:${UI.rowMine};`,
    `--stroke:${UI.stroke};--stroke-strong:${UI.strokeStrong};--warm-stroke:${UI.warmStroke};--hair:${UI.hair};`,
    `--shadow-card:${UI.shadowCard};--drop-shadow-card:${UI.dropShadowCard};--shadow-card-rich:${UI.shadowCardRich};--bevel-top:${UI.bevelTop};--bevel-hi:${UI.bevelHi};--bevel-lo:${UI.bevelLo};--bevel-edge:${UI.bevelEdge};--ember-glow:${UI.emberGlow};--blur:${UI.blur};`,
    `--card-gradient:${UI.cardGradient};--card-gradient-fight:${UI.cardGradientFight};`,
    `--accent:${UI.accent};--accent-hi:${UI.accentHi};--accent-soft:${UI.accentSoft};--accent-fill:${UI.accentFill};--glow:${UI.glow};`,
    // In-flight HUD instrument tokens — the cockpit-only values HUD.ts / Input.ts used to hard-type inline
    // (so the new `.bmf-hud` stylesheet reads vars, not literals). `--shadow`/`--shadow-btn` are the HUD's
    // in-world panel + touch-button drop shadows (subtler than the overlay `--shadow-card`).
    `--instrument:${UI.instrument};--comms-amber:${UI.commsAmber};--panel:${UI.panel};--glass:${UI.glass};--bezel:${UI.bezel};`,
    `--shadow:${UI.shadow};--shadow-btn:${UI.shadowBtn};--text-on-world:${UI.textOnWorld};`,
    `--ember-05:${HOME.ember05};--ember-10:${HOME.ember10};--ember-12:${HOME.ember12};--ember-14:${HOME.ember14};--ember-18:${HOME.ember18};--ember-20:${HOME.ember20};--ember-22:${HOME.ember22};--ember-30:${HOME.ember30};--ember-32:${HOME.ember32};--ember-35:${HOME.ember35};--ember-40:${HOME.ember40};--ember-42:${HOME.ember42};--ember-50:${HOME.ember50};`,
    `--fire-06:${HOME.fire06};--fire-12:${HOME.fire12};--fire-16:${HOME.fire16};--fire-28:${HOME.fire28};--fire-55:${HOME.fire55};`,
    `--glow-50:${HOME.glow50};--glow-60:${HOME.glow60};--glow-80:${HOME.glow80};--glow-90:${HOME.glow90};--warm-26:${HOME.warm26};--warm-38:${HOME.warm38};`,
    `--gold-32:${HOME.gold32};--gold-70:${HOME.gold70};--ok-12:${HOME.ok12};--ok-50:${HOME.ok50};--ok-glaze:${HOME.okGlaze};--ok-glaze-soft:${HOME.okGlazeSoft};`,
    `--caution-12:${HOME.caution12};--caution-50:${HOME.caution50};`,
    `--warn-10:${HOME.warn10};--warn-16:${HOME.warn16};--warn-18:${HOME.warn18};--warn-22:${HOME.warn22};--warn-50:${HOME.warn50};`,
    `--rank:${HOME.rank};--card-bg:${HOME.cardBg};`,
    // Live-fire map console — the stage ramp the legend swatches, triage rows and threat bar paint with,
    // so the DOM chrome and the Leaflet marks can never disagree about what a stage looks like.
    `--map-ink:${MAP.landInk};--map-oc:${MAP.ocFill};--map-oc-ring:${MAP.ocRing};--map-bh:${MAP.bhFill};--map-bh-ring:${MAP.bhRing};--map-uc-ring:${MAP.ucRing};--map-out:${MAP.outFill};--map-halo:${MAP.halo};--map-casing:${MAP.casing};`,
    `--font:${UI.font};--mono:${UI.fontMono};--font-read:${UI.fontRead};`,
    `--fs-micro:${FS.micro};--fs-tag:${FS.tag};--fs-label:${FS.label};--fs-meta:${FS.meta};--fs-sm:${FS.sm};--fs-body:${FS.body};--fs-md:${FS.md};--fs-lg:${FS.lg};--fs-xl:${FS.xl};--fs-title:${FS.title};--fs-hero:${FS.hero};--fs-display:${FS.display};--fs-banner:${FS.banner};--fs-mega:${FS.mega};`,
    `--fw-medium:${FW.medium};--fw-semibold:${FW.semibold};--fw-bold:${FW.bold};--fw-heavy:${FW.heavy};--fw-black:${FW.black};`,
    `--r-xs:${R.xs};--r-sm:${R.sm};--r-md:${R.md};--r-lg:${R.lg};--r-xl:${R.xl};--r-pill:${R.pill};--r-round:${R.round};`,
    `--ar-poster:${AR.poster};`,
  ].join('\n  ');
}

/** A full stylesheet block scoping the tokens under `selector` (e.g. `:root` for mockups, `.bmf-app` for the live hub). */
export function tokenBlock(selector: string): string {
  return `${selector}{\n  ${tokenDecls()}\n}`;
}
