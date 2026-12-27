/**
 * Unified flight input: keyboard + on-screen touch controls, merged behind one
 * `read()`. This is a mobile-browser game, so the touch UI is always present
 * (it also works with a mouse) and the keyboard is a desktop convenience.
 *
 * Controls (laid out as in a real helicopter: cyclic in the left hand's stick, collective and pedals on the right):
 *   - Bank: push the LEFT stick LEFT/RIGHT, or A/D. Slides sideways in a hover, turns at speed.
 *   - Nose down to go, nose up to flare and stop: push the LEFT stick UP/DOWN, or W/S.
 *   - Altitude (collective): the RIGHT pad — drag up to climb / down to descend, the further the faster;
 *     release and it springs to centre (altitude HOLD). Or ↑ / ↓ (also I / J).
 *   - Swing the nose (yaw): drag the RIGHT pad LEFT/RIGHT, or ←/→ (also Q / E).
 *   - Drop water: the DROP button, or Space. A 'bambi' bucket dumps fully on a
 *     single tap; a 'valve' bucket pours while held and pauses on release. The DROP
 *     button doubles as the BUCKET gauge — water rises inside it as you scoop.
 *   - Look around: press-and-drag ANYWHERE on the empty flight view (touch or mouse)
 *     to orbit the chase camera; release eases it back. (No dedicated button.)
 *
 * A "?" help icon toggles the quick-start modal (`ui/HelpModal`) — a how-to-play
 * tutorial plus the controls reference. It auto-opens once for a first-time pilot.
 *
 * Scooping is NOT a button — you descend over a lake until the slung bucket
 * dips into the water and fills (handled in Game from the bucket's height).
 *
 * Layout: every cluster is mounted on a responsive, safe-area-aware `anchor()` (see `ui/theme.ts`) and
 * SIZED by the injected `.bmf-hud` stylesheet (hud/styles.ts) — fluid `clamp()` vars (--stick / --drop /
 * --detach / --help) that reflow between portrait/landscape/desktop with no per-orientation JS here.
 */
import { CAMERA } from './config';
import type { LookOffset } from './ChaseCamera';
import { UI, FW, FS, R, div, button, setBlur, anchor, prefersReducedMotion, accentAlpha } from './ui/theme';
import { makeIconSvg } from './ui/svgIcons';
import { injectHudStyles } from './hud/styles';
import { HelpModal, hasSeenHelp, markHelpSeen } from './ui/HelpModal';
import type { HighlightId } from './ui/coach/CoachDirector';

export interface ControlState {
  turn: number; // -1 turn left .. +1 turn right (yaw — right pad X)
  throttle: number; // -1 reverse .. +1 forward (variable along the nose — LEFT stick Y)
  lateral: number; // -1 bank left .. +1 bank right (LEFT stick X)
  lift: number; // -1 descend .. +1 climb (collective — the vertical slider, analog)
  drop: boolean; // DROP held this frame (the 'valve' bucket pours while held)
  dropPressed: boolean; // DROP went down THIS frame (edge) — a one-tap 'bambi' dump trigger
  swapPressed: boolean; // SWAP went down THIS frame (edge) — re-rig bucket↔crew at base (mixed missions)
  detachPressed: boolean; // DETACH went down THIS frame (edge) — jettison the slung bucket (RTB to re-rig)
}

/** Stick travel that reads as zero. Banking gets the wider band, so pushing straight ahead doesn't wander off course. */
const BANK_DEADZONE = 0.15;
const THROTTLE_DEADZONE = 0.08;
/** Curve after the deadzone. Lean sets speed roughly by its square root, so this makes speed follow the thumb evenly. */
const STICK_EXPO = 1.6;
/** Banking is gentler still around the middle, so small corrections stay small. */
const BANK_EXPO = 2;
/** Time constant (s) of the low-pass on the stick: takes finger jitter out. The weight is the flight model's job. */
const STICK_SMOOTH_TC = 0.05;
/** Right pad: a small rest zone up/down (hold height), a wider one sideways so a climb doesn't swing the nose. */
const COLL_DEADZONE = 0.1;
const YAW_DEADZONE = 0.22;
/** How far around the left stick a thumb can land. The stick centres itself under it, so the first touch never lurches. */
const STICK_CATCH = { top: 80, right: 44, bottom: 40, left: 40 };

/** A held key is a full push; the bank is eased a touch, as a thumb would. */
const KEY_BANK = 0.8;

/** Drop shadow under the bucket % readout — keeps the digits legible over the cyan water fill. */
const PCT_SHADOW = '0 1px 2px rgba(0,0,0,0.55)';

export class Input {
  private readonly held = new Set<string>();

  // Touch state. ONE 2-axis stick (bottom-left) + a right-hand PAD (bottom-right):
  //   LEFT stick: X = bank, Y = nose down / up (go / flare). Self-centres → release levels out.
  //   RIGHT: drag up/down for an ANALOG climb/descend rate, left/right to yaw; release → hold.
  private leftX = 0; // -1..1, right = bank right
  private leftY = 0; // -1..1, up = forward
  private leftActive = false;
  private collTouch = 0; // -1 descend .. +1 climb — analog collective from the slider
  private yawTouch = 0; // -1 left .. +1 right — pedals, from the same pad
  private collActive = false; // collective slider engaged this frame (overrides keyboard I/J)
  // One-pole low-pass on the stick command (see STICK_SMOOTH_TC) — the cinematic glide. `lastReadT`
  // is performance.now() at the previous read() so the filter is frame-rate-independent.
  private smoothBank = 0;
  private smoothThrottle = 0;
  private lastReadT = 0;
  private btnDrop = false;
  private prevDrop = false; // last frame's drop level, for press-edge detection
  private dropEnabled = true; // false while a crew low-hover hold owns the controls — DROP greys out + ignores taps/Space
  private btnSwap = false;
  private prevSwap = false; // last frame's swap level, for press-edge detection
  private btnDetach = false;
  private prevDetach = false; // last frame's detach level, for press-edge detection

  // Free-look: drag ANYWHERE on the flight view to orbit the camera 1:1 (the eye button was retired).
  // The deltas are ACCUMULATED across pointermoves and consumed (zeroed) once per frame by `look`.
  private lookActive = false;
  private lookYawAccum = 0; // horizontal orbit drag (rad) banked since the last `look` read
  private lookPitchAccum = 0; // vertical orbit drag (rad) banked since the last `look` read

  // The joystick "radius" (max thumb travel) is read LIVE from each dish's measured size in makeJoystick.
  // The dishes are CSS-sized now (the --stick clamp var in hud/styles.ts), so there's no per-breakpoint
  // pixel state to keep here — the pointer math tracks the on-screen size for free.

  // Element refs (the controls themselves are CSS-sized via the `.bmf-hud` clamp vars). Only the stick
  // BASES are kept — the coach spotlights them; the knobs + ticks live under each base and need no ref.
  private leftBase!: HTMLDivElement;
  private collBase!: HTMLDivElement; // the collective slider track (the coach spotlights it for climb/descend)
  private dropBtn!: HTMLDivElement;
  // The DROP hero IS the bucket: a cool water layer rises inside it as you scoop and drains as you
  // drop (carry + spend fused into one element). These three refs drive that fill + its % readout.
  private dropLabel!: HTMLDivElement; // the action word ("DROP" / "IGNITE") — relabelled by setActionLabel
  private dropPct!: HTMLDivElement; // the water % readout under the word
  private dropWater!: HTMLDivElement; // the rising water fill layer (clipped to the round button)
  private dropWave!: HTMLDivElement; // the animated wave riding the water surface (a sloshing crest)
  private dropWaterActive = true; // false on crew/torch loadouts (no bucket) → fill hidden, button is just the action
  private flashBucketTimer = 0; // setTimeout id: restore the % readout after a drop-result tint
  private swapBtn!: HTMLDivElement;
  private detachBtn!: HTMLDivElement; // the small round RELEASE-BUCKET button (clustered above DROP)
  private helpBtn!: HTMLDivElement;
  private help!: HelpModal;
  /** The control currently spotlit by the coach (so a change clears the previous one). */
  private highlighted: HTMLElement | null = null;
  // Teardown handles (in-place mission switch): the touch-UI root, the three window key listeners,
  // and the layout subscription — all stored so dispose() can detach them and a dead game's input
  // never lingers bound to window / firing on resize. (Listeners on elements INSIDE `root` go away
  // for free when the root is removed.)
  private root!: HTMLDivElement;
  private readonly onKeyDown: (e: KeyboardEvent) => void;
  private readonly onKeyUp: (e: KeyboardEvent) => void;
  private readonly onBlur: () => void;

  constructor(parent: HTMLElement) {
    this.onKeyDown = (e: KeyboardEvent): void => {
      this.held.add(e.code);
      if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault();
    };
    this.onKeyUp = (e: KeyboardEvent): void => void this.held.delete(e.code);
    this.onBlur = (): void => this.held.clear();
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onBlur);

    this.buildTouchUI(parent);
    // No layout subscription: the controls are CSS-sized (clamp vars) and reflow on resize for free.
  }

  /** Teardown for an in-place mission switch: detach the window listeners + layout subscription,
   *  dispose the help modal (its body-level scrim), and remove the touch-UI overlay (which detaches
   *  every pointer listener on the buttons/stick inside it). Idempotent. */
  dispose(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onBlur);
    window.clearTimeout(this.flashBucketTimer);
    this.help?.dispose();
    this.setHighlight(null); // drop any coach spotlight class before the elements go
    this.root?.remove();
  }

  /** Spotlight one on-screen control for the interactive coach (or clear with `null`). Toggles a single
   *  keyframed glow class on the existing stick/cluster/DROP elements — box-shadow only, so no relayout
   *  and no pointer-capture change. One class add/remove per CHANGE, not per frame. Driven by Game. */
  setHighlight(id: HighlightId | null): void {
    injectPulseStyles();
    const map: Record<HighlightId, HTMLElement | undefined> = {
      stick: this.leftBase, // movement lives on the left stick
      climb: this.collBase, // climb + descend both live on the one collective slider now
      descend: this.collBase,
      drop: this.dropBtn,
    };
    const next = id ? (map[id] ?? null) : null;
    if (next === this.highlighted) return;
    this.highlighted?.classList.remove('bmf-coach-pulse');
    next?.classList.add('bmf-coach-pulse');
    this.highlighted = next;
  }

  read(): ControlState {
    const k = this.held;

    // Keyboard steering: WASD is the cyclic, the arrows are collective and pedals (I/J and Q/E too).
    let kBank = 0;
    let kThrottle = 0;
    if (k.has('KeyW')) kThrottle += 1; // forward
    if (k.has('KeyS')) kThrottle -= 1; // reverse
    if (k.has('KeyA')) kBank -= KEY_BANK;
    if (k.has('KeyD')) kBank += KEY_BANK;

    // The touch stick overrides the keyboard for its axes when engaged (deadzoned + rescaled). It
    // self-centres, so releasing levels out.
    const rawBank = this.leftActive ? deadzone(this.leftX, BANK_DEADZONE, BANK_EXPO) : kBank;
    const rawThrottle = this.leftActive ? deadzone(this.leftY, THROTTLE_DEADZONE) : kThrottle;
    // Cinematic glide: a frame-rate-independent one-pole low-pass smooths the stick command so finger
    // jitter never reaches the airframe and the input eases on/off like a weighted control. dt is real
    // wall-clock (performance.now) so the time constant holds at any frame rate — and it's self-correcting
    // if read() is ever called more than once a frame (the extra call advances by a near-zero dt).
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    const dt = this.lastReadT ? Math.min((now - this.lastReadT) / 1000, 0.1) : 1 / 60;
    this.lastReadT = now;
    const aSmooth = 1 - Math.exp(-dt / STICK_SMOOTH_TC);
    this.smoothBank += (rawBank - this.smoothBank) * aSmooth;
    this.smoothThrottle += (rawThrottle - this.smoothThrottle) * aSmooth;
    const lateral = this.smoothBank;
    const throttle = this.smoothThrottle;

    // Right pad (overrides the keyboard when engaged), or the arrows / I, J (climb, descend) and Q, E (yaw).
    let lift: number;
    let turn: number;
    if (this.collActive) {
      lift = deadzone(this.collTouch, COLL_DEADZONE, 1.4);
      turn = deadzone(this.yawTouch, YAW_DEADZONE, 2);
    } else {
      lift = 0;
      turn = (k.has('KeyE') || k.has('ArrowRight') ? 1 : 0) - (k.has('KeyQ') || k.has('ArrowLeft') ? 1 : 0);
      if (k.has('KeyI') || k.has('ArrowUp')) lift += 1;
      if (k.has('KeyJ') || k.has('ArrowDown')) lift -= 1;
    }

    // Drop: Space (or the on-screen DROP button). Gated off while disabled (a crew low-hover hold) so a
    // held button or Space can't leak a phantom drop through.
    const drop = this.dropEnabled && (this.btnDrop || k.has('Space'));
    const dropPressed = drop && !this.prevDrop; // rising edge → one-tap dump trigger
    this.prevDrop = drop;

    // Swap loadout (G, or the contextual SWAP button) — edge-detected, one re-rig per press.
    const swap = this.btnSwap || k.has('KeyG');
    const swapPressed = swap && !this.prevSwap;
    this.prevSwap = swap;

    // Detach the bucket (B, or the DETACH button) — edge-detected, one jettison per press.
    const detach = this.btnDetach || k.has('KeyB');
    const detachPressed = detach && !this.prevDetach;
    this.prevDetach = detach;

    return { turn, throttle, lateral, lift, drop, dropPressed, swapPressed, detachPressed };
  }

  /** Relabel the primary action (DROP) button — Game sets it to "IGNITE" on a torch (helitorch) mission,
   *  where the same button lays a backburn instead of dropping water. Keyboard Space is unchanged. */
  setActionLabel(label: string): void {
    if (this.dropLabel) this.dropLabel.textContent = label;
  }

  /** Enable or disable the DROP action entirely. `Game` disables it during a crew low-hover hold (no bucket
   *  to drop): the button greys out and stops intercepting taps + Space, so the inert control reads as
   *  inactive instead of a dead button you keep mashing. Change-guarded — safe to call every frame. */
  setDropEnabled(on: boolean): void {
    if (on === this.dropEnabled) return;
    this.dropEnabled = on;
    if (this.dropBtn) {
      this.dropBtn.style.pointerEvents = on ? '' : 'none';
      this.dropBtn.style.opacity = on ? '1' : '0.3';
      this.dropBtn.style.filter = on ? '' : 'grayscale(1)';
    }
    if (!on) this.btnDrop = false; // release any held press so it doesn't latch through the disable
  }

  /**
   * Drive the DROP "bucket": the water LEVEL `frac` (0..1) rising inside the button, the % readout, the
   * scooping glow, and the detached / inactive states. Game calls this each frame. `active` is false on
   * crew / torch loadouts (no bucket on the line) — the water fill hides and the button is just the
   * action word. While a drop-result flash owns the readout, the level keeps animating but the % text
   * is left alone until the flash clears.
   */
  setBucket(frac: number, opts: { active: boolean; scooping?: boolean; detached?: boolean }): void {
    if (!this.dropWater) return;
    if (opts.active !== this.dropWaterActive) {
      this.dropWaterActive = opts.active;
      this.dropWater.style.display = opts.active ? 'block' : 'none';
      this.dropPct.style.display = opts.active ? 'block' : 'none';
    }
    if (!opts.active) return;
    if (opts.detached) {
      // No bucket on the line — empty, dimmed, "NO" in warn-amber (RTB to a base to rig a fresh one).
      this.dropWater.style.height = '0%';
      this.dropWater.style.boxShadow = 'none';
      this.dropWave.style.opacity = '0';
      this.dropBtn.style.opacity = '0.6';
      if (!this.flashBucketTimer) {
        this.dropPct.textContent = 'NO';
        this.dropPct.style.color = UI.warn;
      }
      return;
    }
    this.dropBtn.style.opacity = '1';
    const f = frac < 0 ? 0 : frac > 1 ? 1 : frac;
    this.dropWater.style.height = `${Math.round(f * 100)}%`;
    this.dropWater.style.boxShadow = opts.scooping ? `inset 0 0 16px ${UI.accent}` : 'none'; // glow while filling → "keep dipping"
    this.dropWave.style.opacity = f > 0.02 ? '1' : '0'; // the surface wave only when there's water
    if (this.flashBucketTimer) return; // a drop-result tint owns the % readout — don't fight it
    this.dropPct.textContent = `${Math.round(f * 100)}`;
    this.dropPct.style.color = opts.scooping ? UI.accentHi : UI.water;
  }

  /**
   * Flash the bucket % readout a drop-RESULT colour (green direct / amber too-high / red miss) for `ms`,
   * then restore — the quick confirmation of where the water landed (this was `HUD.flashGauge` before the
   * water gauge moved into the DROP button). Event-driven (one call per committed drop), so no per-frame cost.
   */
  flashBucket(color: string, ms: number): void {
    if (!this.dropPct) return;
    window.clearTimeout(this.flashBucketTimer);
    this.dropPct.style.color = color;
    this.dropPct.style.textShadow = `0 0 8px ${color}`;
    this.flashBucketTimer = window.setTimeout(() => {
      this.dropPct.style.textShadow = PCT_SHADOW;
      this.flashBucketTimer = 0;
    }, ms);
  }

  /** Free flight has nothing to drop, so it has no DROP button. */
  setDropVisible(on: boolean): void {
    if (this.dropBtn) this.dropBtn.style.visibility = on ? '' : 'hidden';
    if (!on) this.btnDrop = false;
  }

  /** Show/hide the DETACH (jettison-bucket) button. Game shows it on a water mission while a bucket is
   *  attached — press it to release the slung bucket; you then RTB to a base for a fresh one. */
  setDetachVisible(on: boolean): void {
    if (this.detachBtn) this.detachBtn.style.display = on ? 'flex' : 'none';
  }

  /** Show/hide the contextual SWAP-loadout button. Game calls this each frame: it's only
   *  visible on a mixed crew+water mission while the heli is set down at the home base. */
  setSwapVisible(on: boolean): void {
    if (this.swapBtn) this.swapBtn.style.display = on ? 'flex' : 'none';
  }

  /** Free-look orbit for the chase camera, driven by a drag ANYWHERE on the empty flight view (the
   *  dedicated eye button was retired). Returns the orbit DELTA banked since the last read, then ZEROES
   *  it — so this MUST be read exactly once per frame (Game does, in chase.update). `active` stays true
   *  while dragging; on release ChaseCamera eases the view back to the default chase pose. */
  get look(): LookOffset {
    const yawDelta = this.lookYawAccum;
    const pitchDelta = this.lookPitchAccum;
    this.lookYawAccum = 0;
    this.lookPitchAccum = 0;
    return { active: this.lookActive, yawDelta, pitchDelta };
  }

  /** The "?" help button. Game mounts it under the radar (HUD.mountUnderRadar) so it lives in
   *  the minimap's top-right corner rather than floating at the bottom of the screen. */
  get helpButton(): HTMLDivElement {
    return this.helpBtn;
  }

  // --- Touch UI -------------------------------------------------------------
  // Sizing is CSS now (the --stick / --drop / --detach / --help clamp vars on `.bmf-hud`, hud/styles.ts):
  // the sticks, DROP hero, RELEASE button and "?" help scale fluidly with the viewport and reflow on resize
  // for free — no per-breakpoint JS. The pointer math reads each dish's live measured radius in makeJoystick.

  private buildTouchUI(parent: HTMLElement): void {
    injectHudStyles(); // the `.bmf-hud` stylesheet (idempotent) — sizes these controls via --stick / --drop / …
    const root = div({
      position: 'fixed',
      inset: '0',
      pointerEvents: 'none',
      touchAction: 'none',
      zIndex: '10',
    });
    root.className = 'bmf-hud'; // carry the token + sizing vars onto this overlay root too

    this.buildLookLayer(root); // first → sits BENEATH the controls; drags on empty space orbit the camera
    this.buildLeftStick(root);
    this.buildRightControls(root); // collective ▲/▼ + the DROP / RELEASE-BUCKET cluster
    this.buildSwapUI(root);
    this.buildHelpUI(root);

    // iOS Safari IGNORES `touch-action: none` (set on every control above) for DOUBLE-TAP-to-zoom, just
    // as it does for pinch — so pumping ▲/▼ or quickly re-tapping any control magnifies the whole
    // viewport mid-flight. Swallow it: cancel a touchend that lands within the system double-tap window
    // of the previous one. Bubbled touchends from every child land here, so one listener covers the
    // whole control surface. Scoped to this flight overlay (no click-driven menu buttons live under it)
    // and harmless to the controls — they run on pointer events already dispatched by now; this only
    // kills the browser's zoom + the dead synthetic click. Non-passive so preventDefault takes effect;
    // it rides on `root`, so dispose() drops it with the overlay.
    let lastTapEnd = 0;
    root.addEventListener(
      'touchend',
      (e) => {
        const t = e.timeStamp;
        if (t - lastTapEnd <= 350 && e.cancelable) e.preventDefault();
        lastTapEnd = t;
      },
      { passive: false },
    );

    this.root = root; // stored so dispose() can pull the whole overlay (and its listeners) at once
    parent.appendChild(root);
  }

  /** SWAP — bottom-centre, hidden until Game calls setSwapVisible(true).
   *  Re-rig bucket↔crew at the home base (mixed crew+water missions). */
  private buildSwapUI(root: HTMLElement): void {
    const swap = button('⇄ SWAP', {
      position: 'relative',
      display: 'none',
      padding: '0 18px',
      height: '46px',
      borderRadius: R.pill,
      fontSize: FS.body,
      fontWeight: FW.bold,
      letterSpacing: '1.5px',
      color: UI.text,
      borderColor: UI.accentSoft,
      boxShadow: `0 0 16px ${UI.accent}33, ${UI.shadowBtn}`,
    });
    this.swapBtn = swap;
    holdButton(swap, (on) => (this.btnSwap = on));

    const col = div({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px', marginBottom: '14px' });
    col.appendChild(swap);
    const a = anchor('bottom-center');
    a.appendChild(col);
    root.appendChild(a);
  }

  /** Build one 2-axis virtual joystick — a frosted dish with a 4-way tick cross and a glowing cyan knob,
   *  so it reads as an instrument rather than a flat blob. The left flight stick uses it; the caller maps the
   *  normalised knob offset to its axes via `apply(nx, ny)` (ny is UP-positive). `clear()` fires on release
   *  — the knob springs back to centre, so the axes return to 0 (heading + altitude hold). */
  private makeJoystick(opts: {
    apply: (nx: number, ny: number) => void;
    clear: () => void;
  }): { base: HTMLDivElement; zone: HTMLDivElement } {
    const base = div({
      position: 'relative',
      borderRadius: R.round,
      background: 'radial-gradient(circle at 50% 42%, rgba(24,34,44,0.34), rgba(8,12,18,0.52))',
      border: `1px solid ${UI.strokeStrong}`,
      boxShadow: `inset 0 1px 22px rgba(0,0,0,0.42), ${UI.shadowBtn}`,
      pointerEvents: 'auto',
      touchAction: 'none',
    });
    base.className = 'stick'; // diameter from CSS (--stick); the pointer math reads the live measured size
    setBlur(base);
    // Inner guide ring.
    base.appendChild(
      div({ position: 'absolute', inset: '20px', borderRadius: R.round, border: '1px solid rgba(255,255,255,0.08)' }),
    );

    // Four faint axis ticks (N/E/S/W) → "this stick moves in every direction". The CSS `.stick-tick` sets
    // the transform-origin (the stick centre) off the --stick var; the per-tick rotate stays inline.
    for (let i = 0; i < 4; i++) {
      const tick = div({
        position: 'absolute',
        left: '50%',
        top: '6px',
        width: '2px',
        height: '8px',
        marginLeft: '-1px',
        borderRadius: R.xs,
        background: accentAlpha(0.35),
        transform: `rotate(${i * 90}deg)`,
      });
      tick.className = 'stick-tick';
      base.appendChild(tick);
    }

    const thumb = div({
      position: 'absolute',
      left: '50%',
      top: '50%',
      borderRadius: R.round,
      background: `radial-gradient(circle at 40% 34%, rgba(255,255,255,0.55), ${UI.knobHi})`,
      border: `1.5px solid ${UI.accentSoft}`,
      boxShadow: '0 3px 10px rgba(0,0,0,0.45)',
      transition: 'box-shadow 0.12s ease, border-color 0.12s ease',
      pointerEvents: 'none',
    });
    thumb.className = 'stick-thumb'; // knob size + centring offset from CSS (--stick)
    base.appendChild(thumb);

    const setKnobActive = (on: boolean) => {
      thumb.style.boxShadow = on
        ? `0 0 16px ${UI.accentSoft}, 0 3px 10px rgba(0,0,0,0.45)`
        : '0 3px 10px rgba(0,0,0,0.45)';
      thumb.style.borderColor = on ? UI.accent : UI.accentSoft;
    };

    // The dish floats: it slides to wherever the thumb comes down inside the catch zone, then stays put until release.
    const zone = div({ position: 'relative', pointerEvents: 'auto', touchAction: 'none' });
    zone.style.padding = `${STICK_CATCH.top}px ${STICK_CATCH.right}px ${STICK_CATCH.bottom}px ${STICK_CATCH.left}px`;
    zone.style.margin = `-${STICK_CATCH.top}px -${STICK_CATCH.right}px -${STICK_CATCH.bottom}px -${STICK_CATCH.left}px`;
    base.style.pointerEvents = 'none';
    zone.appendChild(base);

    let pid = -1;
    let cx = 0;
    let cy = 0;
    let rad = 1;
    const onMove = (e: PointerEvent) => {
      const dx = e.clientX - cx;
      const dy = e.clientY - cy;
      const k = Math.min(1, rad / (Math.hypot(dx, dy) || 1));
      thumb.style.transform = `translate(${dx * k}px, ${dy * k}px)`;
      opts.apply((dx * k) / rad, (-dy * k) / rad); // push up → +1 (screen-up is −y)
      setKnobActive(true);
    };
    const release = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      pid = -1;
      base.style.transition = 'transform 0.2s ease';
      base.style.transform = 'none';
      thumb.style.transform = 'translate(0px, 0px)';
      setKnobActive(false);
      opts.clear();
    };
    zone.addEventListener('pointerdown', (e) => {
      if (pid !== -1) return; // a second finger doesn't steal the stick
      pid = e.pointerId;
      zone.setPointerCapture(e.pointerId);
      base.style.transition = 'none';
      base.style.transform = 'none';
      const home = base.getBoundingClientRect();
      rad = Math.min(home.width, home.height) / 2;
      // Under the thumb, but never off the edge of the screen.
      cx = Math.max(rad + 4, e.clientX);
      cy = Math.min(window.innerHeight - rad - 4, e.clientY);
      base.style.transform = `translate(${cx - home.left - home.width / 2}px, ${cy - home.top - home.height / 2}px)`;
      onMove(e);
    });
    zone.addEventListener('pointermove', (e) => {
      if (e.pointerId === pid) onMove(e);
    });
    zone.addEventListener('pointerup', release);
    zone.addEventListener('pointercancel', release);

    return { base, zone };
  }

  /** LEFT stick (bottom-left): the cyclic. X = bank, Y = nose down / up. */
  private buildLeftStick(root: HTMLElement): void {
    const { base, zone } = this.makeJoystick({
      apply: (nx, ny) => {
        this.leftX = nx; // push right → bank right
        this.leftY = ny; // push up → forward
        this.leftActive = true;
      },
      clear: () => {
        this.leftActive = false;
        this.leftX = 0;
        this.leftY = 0;
      },
    });
    this.leftBase = base;

    const a = anchor('bottom-left');
    a.appendChild(zone);
    root.appendChild(a);
  }

  /** RIGHT controls (bottom-right): the DROP / RELEASE-BUCKET cluster sits INBOARD (left) with the
   *  collective SLIDER toward the corner, sharing one baseline so they read as one right-thumb group.
   *  DROP is inboard so the corner-resting thumb on the slider never hides its rising-water fill. */
  private buildRightControls(root: HTMLElement): void {
    const collective = this.buildCollective();
    const cluster = this.buildDropCluster();

    const row = div({
      display: 'flex',
      flexDirection: 'row',
      alignItems: 'flex-end',
      gap: 'calc(var(--bmf-gap) * 1.9)',
    });
    row.append(cluster, collective); // [DROP + RELEASE] [collective] — DROP inboard (fill stays in view), lever toward the corner

    const a = anchor('bottom-right');
    a.appendChild(row);
    root.appendChild(a);
  }

  /** The right pad. Up/down is the collective: the further from centre the faster the climb or descent. Left/right are the
   *  pedals: they swing the nose. Let go and both spring back: height holds. */
  private buildCollective(): HTMLDivElement {
    const base = div({
      position: 'relative',
      borderRadius: R.xl,
      background: 'linear-gradient(180deg, rgba(24,34,44,0.40), rgba(8,12,18,0.55))',
      border: `1px solid ${UI.strokeStrong}`,
      boxShadow: `inset 0 1px 22px rgba(0,0,0,0.42), ${UI.shadowBtn}`,
      pointerEvents: 'auto',
      touchAction: 'none',
      overflow: 'hidden',
    });
    base.className = 'coll-slider'; // width/height from CSS (--coll / --coll-h)
    setBlur(base);
    // Centre detent (the HOLD notch) + faint ▲ climb / ▼ descend markers so "up = climb" reads at a glance.
    base.appendChild(div({ position: 'absolute', left: '20%', right: '20%', top: '50%', height: '1px', marginTop: '-0.5px', background: accentAlpha(0.3) }));
    base.appendChild(div({ position: 'absolute', top: '6%', left: '0', right: '0', textAlign: 'center', fontSize: 'calc(var(--coll) * 0.32)', lineHeight: '1', color: accentAlpha(0.5), pointerEvents: 'none' }, '▲'));
    base.appendChild(div({ position: 'absolute', bottom: '6%', left: '0', right: '0', textAlign: 'center', fontSize: 'calc(var(--coll) * 0.32)', lineHeight: '1', color: accentAlpha(0.5), pointerEvents: 'none' }, '▼'));
    for (const [edge, mark] of [['left', '◀'], ['right', '▶']] as const) {
      const arrow = div({ position: 'absolute', top: '50%', transform: 'translateY(-50%)', fontSize: 'calc(var(--coll) * 0.24)', lineHeight: '1', color: accentAlpha(0.4), pointerEvents: 'none' }, mark);
      arrow.style[edge] = '6%';
      base.appendChild(arrow);
    }

    const knob = div({
      position: 'absolute',
      left: '50%',
      top: '50%',
      borderRadius: R.round,
      background: `radial-gradient(circle at 40% 34%, rgba(255,255,255,0.55), ${UI.knobHi})`,
      border: `1.5px solid ${UI.accentSoft}`,
      boxShadow: '0 3px 10px rgba(0,0,0,0.45)',
      transform: 'translate(-50%, -50%)',
      pointerEvents: 'none',
    });
    knob.className = 'coll-knob'; // size from CSS (--coll)
    base.appendChild(knob);
    this.collBase = base;

    const setActive = (on: boolean): void => {
      knob.style.boxShadow = on ? `0 0 16px ${UI.accentSoft}, 0 3px 10px rgba(0,0,0,0.45)` : '0 3px 10px rgba(0,0,0,0.45)';
      knob.style.borderColor = on ? UI.accent : UI.accentSoft;
    };

    let pid = -1;
    const onMove = (e: PointerEvent): void => {
      const rect = base.getBoundingClientRect();
      const reach = (size: number, knobSize: number): number => Math.max(1, (size - knobSize) / 2 - 4); // keep the knob inside
      const tx = reach(rect.width, knob.offsetWidth);
      const ty = reach(rect.height, knob.offsetHeight);
      const x = Math.max(-1, Math.min(1, (e.clientX - rect.left - rect.width / 2) / ty)); // same thumb travel as up/down
      const y = Math.max(-1, Math.min(1, (e.clientY - rect.top - rect.height / 2) / ty)); // + = below centre
      knob.style.transition = 'none'; // 1:1 with the finger while dragging
      knob.style.transform = `translate(calc(-50% + ${Math.max(-tx, Math.min(tx, x * ty))}px), calc(-50% + ${y * ty}px))`;
      this.collTouch = -y; // screen-up (−y) → climb (+1)
      this.yawTouch = x;
      this.collActive = true;
      setActive(true);
    };
    const release = (): void => {
      pid = -1;
      knob.style.transition = 'transform 0.2s ease'; // spring back to centre smoothly (cinematic)
      knob.style.transform = 'translate(-50%, -50%)';
      this.collTouch = 0;
      this.yawTouch = 0;
      this.collActive = false;
      setActive(false);
    };
    base.addEventListener('pointerdown', (e) => {
      pid = e.pointerId;
      base.setPointerCapture(e.pointerId);
      onMove(e);
    });
    base.addEventListener('pointermove', (e) => {
      if (e.pointerId === pid) onMove(e);
    });
    base.addEventListener('pointerup', release);
    base.addEventListener('pointercancel', release);

    return base;
  }

  /** The DROP + RELEASE-BUCKET cluster, in the bottom-right corner beside the collective ▲/▼. DROP is a round WATER-GAUGE button
   *  (warm): a cool water layer rises with the bucket's fill and drains as you drop, behind the warm
   *  action word, with an animated crest sloshing on its surface (the round button clips the fill to a
   *  filling porthole). RELEASE BUCKET is a small round button stacked ABOVE it — clustered with DROP
   *  (not stranded on the screen edge), but clearly smaller + up-and-inboard so a rare jettison is never
   *  a fat-finger DROP; hidden until Game calls setDetachVisible(true). Returns the column to mount. */
  private buildDropCluster(): HTMLDivElement {
    const drop = button('', {
      position: 'relative',
      overflow: 'hidden', // clip the rising water fill to the round silhouette
      background: UI.warmGlass,
      borderColor: UI.warmStroke,
      color: UI.warmText,
      fontWeight: FW.bold,
      letterSpacing: '1.5px',
      boxShadow: `${UI.emberGlow}, ${UI.shadowBtn}`,
    });
    drop.className = 'drop'; // diameter from CSS (--drop)
    const water = div({
      position: 'absolute',
      left: '0',
      right: '0',
      bottom: '0',
      height: '0%',
      background: `linear-gradient(to top, ${UI.waterBody}, rgba(86,196,238,0.10))`,
      boxSizing: 'border-box',
      transition: 'height 0.16s ease, box-shadow 0.2s ease, opacity 0.2s ease',
      pointerEvents: 'none',
    });
    const wave = div({
      position: 'absolute',
      left: '0',
      top: '-3px', // ride ON the surface
      width: '200%', // two wave tiles wide so a -28px translate loops seamlessly
      height: '8px',
      backgroundRepeat: 'repeat-x',
      backgroundSize: '28px 8px',
      pointerEvents: 'none',
    });
    wave.style.backgroundImage = `url("data:image/svg+xml,${encodeURIComponent(waterWaveSvg())}")`;
    injectWaveStyles();
    if (!prefersReducedMotion()) wave.style.animation = 'bmf-water-wave 1.15s linear infinite'; // sloshing crest
    water.appendChild(wave);
    const content = div({
      position: 'relative', // paints above the water layer
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      lineHeight: '1',
      pointerEvents: 'none',
    });
    const lbl = div({}, 'DROP');
    lbl.className = 'drop-label'; // font-size from CSS (--drop)
    const pct = div({ marginTop: '3px', fontWeight: FW.semibold, color: UI.water, textShadow: PCT_SHADOW }, '');
    pct.className = 'drop-pct';
    pct.style.setProperty('font-variant-numeric', 'tabular-nums');
    content.append(lbl, pct);
    drop.append(water, content);
    this.dropBtn = drop;
    this.dropLabel = lbl;
    this.dropPct = pct;
    this.dropWater = water;
    this.dropWave = wave;
    holdButton(drop, (on) => (this.btnDrop = on), UI.warm);

    // RELEASE BUCKET — a small round, warm button above DROP, hidden until shown (water missions only).
    const detach = button('', {
      position: 'relative',
      display: 'none',
      background: UI.warmGlass,
      borderColor: UI.warmStroke,
      color: UI.warmText,
      boxShadow: `${UI.emberGlow}, ${UI.shadowBtn}`,
    });
    detach.className = 'detach-btn'; // size from CSS (--detach)
    detach.appendChild(makeIconSvg('bucket-release', 20));
    this.detachBtn = detach;
    holdButton(detach, (on) => (this.btnDetach = on), UI.warm);

    // Column: RELEASE above DROP. The row aligns to its BOTTOM, so DROP stays put when RELEASE toggles.
    const col = div({ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 'calc(var(--bmf-gap) * 1.4)' });
    col.append(detach, drop);
    return col;
  }

  // --- Free-look: drag anywhere to orbit ------------------------------------

  /**
   * A transparent full-screen layer behind every control: a press-and-drag on the empty flight view
   * orbits the chase camera 1:1 with the drag (the dedicated eye button was retired). It sits at a low
   * z-index so the joystick, the collective/DROP cluster and the HUD's radar/help all intercept their
   * own touches first — only drags on "nothing" reach this. Each pointermove banks its delta (scaled by
   * the CAMERA.lookDrag* sensitivity); `look` drains that once per frame; release eases the view back.
   */
  private buildLookLayer(root: HTMLElement): void {
    const layer = div({
      position: 'fixed',
      inset: '0',
      pointerEvents: 'auto',
      touchAction: 'none',
      cursor: 'grab',
      zIndex: '1', // BELOW the controls (anchors are z 10) — empty space orbits, controls win where they sit
    });
    let pid = -1;
    let lastX = 0;
    let lastY = 0;

    const begin = (e: PointerEvent) => {
      pid = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
      this.lookActive = true;
      layer.setPointerCapture(e.pointerId);
      layer.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== pid) return;
      // Bank the drag DELTA since the last move (consumed 1:1 by ChaseCamera). Drag right → orbit right;
      // drag down → raise the cam and look down on the heli (matches the retired eye's mapping).
      this.lookYawAccum += -(e.clientX - lastX) * CAMERA.lookDragYaw;
      this.lookPitchAccum += (e.clientY - lastY) * CAMERA.lookDragPitch;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const end = () => {
      pid = -1;
      this.lookActive = false; // ChaseCamera eases the view back to the default chase pose
      layer.style.cursor = 'grab';
    };
    layer.addEventListener('pointerdown', begin);
    layer.addEventListener('pointermove', move);
    layer.addEventListener('pointerup', end);
    layer.addEventListener('pointercancel', end);

    root.appendChild(layer);
  }

  // --- Help / quick-start ---------------------------------------------------

  /** A "?" icon that opens the quick-start modal (`ui/HelpModal`) — a how-to-play tutorial plus
   *  the touch/keyboard controls reference. It auto-opens ONCE for a first-time pilot (gated in
   *  localStorage) so the greeting shows exactly once but stays reopenable forever. The icon is
   *  mounted under the radar by Game (HUD.mountUnderRadar); the modal owns its own body-level
   *  scrim, so nothing extra is parented here. */
  private buildHelpUI(_root: HTMLElement): void {
    this.help = new HelpModal();

    // Size from CSS (--help, floored at 44px); the "?" glyph font-size is set inline because theme.button()
    // pins its own fontSize that a class rule can't beat. The inline calc still resolves off the --help var.
    const icon = button('?', { position: 'relative', color: UI.dim, fontWeight: FW.semibold, fontSize: 'calc(var(--help) * 0.62)' });
    icon.className = 'help-btn';
    this.helpBtn = icon;
    icon.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.help.toggle();
    });
    // NB: the first-run auto-open is deliberately NOT here — it used to stack the quick-start ON TOP
    // OF the pre-flight briefing card. Game calls openHelpFirstTime() AFTER the briefing's BEGIN.
  }

  /** Open the quick-start ONCE for a first-time pilot (gated in localStorage), then never auto-again
   *  (the "?" button still reopens it anytime). Game calls this after the briefing is dismissed, so
   *  the tutorial follows the mission brief instead of stacking on top of it. */
  openHelpFirstTime(): void {
    if (hasSeenHelp()) return;
    markHelpSeen();
    this.help.open();
  }
}

// Coach spotlight — a soft cyan glow ring the interactive tutorial pulses onto a control. box-shadow
// only (follows each element's own border-radius), injected once; reduced-motion gets a static ring.
let pulseStylesInjected = false;
function injectPulseStyles(): void {
  if (pulseStylesInjected) return;
  pulseStylesInjected = true;
  const tag = document.createElement('style');
  tag.textContent = `
  @keyframes bmf-coach-pulse-kf {
    0%, 100% { box-shadow: 0 0 0 2px ${accentAlpha(0.5)}, 0 0 16px 2px ${accentAlpha(0.32)}; }
    50% { box-shadow: 0 0 0 3px ${accentAlpha(0.95)}, 0 0 26px 7px ${accentAlpha(0.55)}; }
  }
  .bmf-coach-pulse { animation: bmf-coach-pulse-kf 1.1s ease-in-out infinite; }
  @media (prefers-reduced-motion: reduce) {
    .bmf-coach-pulse { animation: none; box-shadow: 0 0 0 3px ${accentAlpha(0.85)}, 0 0 18px 3px ${accentAlpha(0.45)}; }
  }
  `;
  document.head.appendChild(tag);
}

/** The SVG for the sloshing water crest — one wave cycle over 28px, tiled + scrolled to animate. */
function waterWaveSvg(): string {
  return `<svg xmlns='http://www.w3.org/2000/svg' width='28' height='8' viewBox='0 0 28 8'><path d='M0 5 Q 7 1 14 5 T 28 5' fill='none' stroke='${UI.waterCrest}' stroke-width='1.6'/></svg>`;
}

// The crest-scroll keyframe (translate one tile so a 200%-wide, repeat-x wave loops seamlessly).
let waveStylesInjected = false;
function injectWaveStyles(): void {
  if (waveStylesInjected) return;
  waveStylesInjected = true;
  const tag = document.createElement('style');
  tag.textContent = '@keyframes bmf-water-wave { from { transform: translateX(0); } to { transform: translateX(-28px); } }';
  document.head.appendChild(tag);
}

/** Zero inside the rest zone, then rescaled so it starts from nothing and still reaches full at the edge. */
function deadzone(v: number, zone: number, expo = STICK_EXPO): number {
  const a = Math.abs(v);
  return a < zone ? 0 : Math.sign(v) * Math.min(1, (a - zone) / (1 - zone)) ** expo;
}

/** Wire a div to call `set(true)` while pressed and `set(false)` on release, with
 *  an accent ring + glow on press (warm for DROP, cyan otherwise). */
function holdButton(node: HTMLElement, set: (on: boolean) => void, accent: string = UI.accent): void {
  const restShadow = node.style.boxShadow;
  const restBorder = node.style.borderColor;
  const press = (e: PointerEvent) => {
    set(true);
    node.setPointerCapture(e.pointerId);
    node.style.filter = 'brightness(1.25)';
    node.style.borderColor = accent;
    node.style.boxShadow = `0 0 18px ${accent}, inset 0 0 14px ${accent}55`;
  };
  const release = () => {
    set(false);
    node.style.filter = 'none';
    node.style.borderColor = restBorder;
    node.style.boxShadow = restShadow;
  };
  node.addEventListener('pointerdown', press);
  node.addEventListener('pointerup', release);
  node.addEventListener('pointercancel', release);
  node.addEventListener('pointerleave', release);
}
