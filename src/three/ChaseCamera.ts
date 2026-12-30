import * as THREE from 'three';
import { CAMERA, CRASH, MOUNTAIN } from './config';
import { World } from './World';

/** Free-look orbit input fed in from a drag ANYWHERE on the flight view (the eye button was retired).
 *  While `active`, the per-frame deltas orbit the camera 1:1 with the drag (consumed directly — Input
 *  already accumulated them between frames); on release it eases back to the default trail. */
export interface LookOffset {
  active: boolean;
  yawDelta: number; // horizontal orbit increment this frame, rad (sign = direction)
  pitchDelta: number; // vertical orbit increment this frame, rad (+ = rise & look down)
}

/**
 * Forza/GTA-style follow camera. It trails close behind the helicopter's heading,
 * lifted above it, and aims at a point slightly ahead of the nose. The camera is held
 * RELATIVE to the helicopter, never chased after it in world space: a chase lags further
 * the faster you fly and stutters with every uneven frame. What moves it instead is the
 * flying itself: it swings wide late in a turn, drops back when the craft pulls away or
 * goes fast, closes up under braking, and rises and sinks a beat behind the helicopter.
 *
 * The "eye" button feeds in a {@link LookOffset}: while it's active the camera
 * orbits freely around the heli by the dragged angles; on release the offsets
 * ease back to zero so the view settles into the default trailing pose.
 */
export class ChaseCamera {
  readonly camera: THREE.PerspectiveCamera;
  /** Is anything hanging under the helicopter? With a bucket on, the camera sits back far enough to frame it. Set by Game. */
  slung = false;
  /** Something is going down: back off and watch it. Set by Game. */
  standBack = false;
  private back = 0; // ...eased
  private readonly lookTarget = new THREE.Vector3();
  private trailYaw = 0; // the heading the camera is behind: follows the nose a beat late
  private trailSpin = 0; // rad/s it is coming round at
  private rig = 0; // 0 clean .. 1 bucket on, eased
  private lastSpeed = 0;
  private surge = 0; // units the camera is left behind (+) or closes up (-) by a change of speed
  private lastY = 0;
  private heave = 0; // units the camera is below (-) or above (+) its place while the craft climbs or sinks
  private lift = 0; // units it is held up by ground behind the helicopter
  private initialized = false;
  // Accumulated orbit offsets — integrated from the drag rate while looking, then
  // eased back to 0 on release. `wasLooking` catches the release edge.
  private curYaw = 0;
  private curPitch = 0;
  private wasLooking = false;
  private aspect = 1; // viewport aspect (w/h); drives the portrait Hor+ FOV compensation
  private engage = 0; // 0..1 eased "bombing-run" look-down factor (lifts + tilts the cam over a drop)
  // Cold-start fly-in: 1 = normal trailing framing, 0 = full close-up on the parked heli. Defaults to 1
  // (no intro — the QA skip and any post-spool frame stay at flight framing); `beginIntro()` arms it to 0
  // when the engine-start ritual starts, and `update`'s `spool` pulls it back to 1 as the rotor tops out.
  // Monotonic toward 1 so a released START dial that bleeds RPM never pushes the camera back in.
  private introT = 1;
  // --- Operated-camera pack (speed-FOV / roll-into-bank / impulse shake) ---
  private baseVfov = CAMERA.fov; // the aspect-derived vertical FOV (Hor+ in portrait) — speed widens FROM this
  private fovOffset = 0; // eased extra FOV from speed (deg)
  private lastYaw = 0;
  private turnRate = 0;
  private rollCur = 0; // eased camera lean (rad) following the airframe's visual bank
  // Trauma spring: impulses (drop recoil, douse thump, hard landing, crash) ADD trauma which decays
  // exponentially; continuous sources (rotor wash in ground effect, fire-proximity heat) feed a rumble
  // FLOOR per frame. The perturbation ∝ trauma² is applied as ROTATION-ONLY noise after lookAt — the
  // sky dome / forest cull / ambient embers read camera.position right after update, so a positional
  // shake would jitter the culling. Honors prefers-reduced-motion (shake + roll scale to 0).
  private trauma = 0;
  private shakeT = 0; // running clock for the shake noise (decoupled from world time)
  private readonly motionScale =
    typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 0 : 1;

  private readonly lookUp: number = 0; // aim this far above the aircraft

  constructor(aspect: number, private readonly world: World) {
    const wide = !!world.raster; // land drawn to the horizon
    this.camera = new THREE.PerspectiveCamera(CAMERA.fov, aspect, wide ? MOUNTAIN.near : 0.1, wide ? MOUNTAIN.view : 2000);
    if (wide && world.hasSnow) this.lookUp = MOUNTAIN.camera.lookUp;
    this.setAspect(aspect);
  }

  /** Add an impulse to the shake spring (0..1 — a drop recoil ~0.2, a detonation 1). Clamped. */
  kick(strength: number): void {
    this.trauma = Math.min(1, this.trauma + Math.max(0, strength));
  }

  /**
   * Arm the cold-start fly-in: snap the camera CLOSE to the heli, to pull out to the normal trail as
   * the rotor spools (see `update`'s `spool`). Call once when the engine-start ritual begins — the QA
   * skip never calls it, so the camera stays at flight framing. `initialized = false` re-snaps so the
   * close-up is the OPENING pose (no sweep-in from wherever the cam sat during the briefing).
   */
  beginIntro(): void {
    this.introT = 0;
    this.initialized = false;
  }

  /**
   * Set the viewport aspect AND derive the vertical FOV. `fov` is VERTICAL, so a tall PORTRAIT viewport
   * crops the horizontal world away — the ground under the bucket vanishes (concern 6). Hor+ widens the
   * vertical fov in portrait to preserve a target HORIZONTAL fov, smoothstepped across a blend band so
   * there's no pop near aspect≈1. Landscape (aspect ≥ portraitFovBlendStart) stays EXACTLY CAMERA.fov.
   */
  setAspect(aspect: number): void {
    this.aspect = aspect;
    let vfov = CAMERA.fov;
    if (aspect < CAMERA.portraitFovBlendStart) {
      const targetH = (CAMERA.portraitHorizFovRef * Math.PI) / 180; // horizontal fov to preserve (rad)
      const hor = (2 * Math.atan(Math.tan(targetH / 2) / aspect) * 180) / Math.PI; // vfov that yields it (deg)
      const cap = Math.min(CAMERA.portraitVfovMax, hor); // clamp so extreme-narrow doesn't fisheye
      const u = (CAMERA.portraitFovBlendStart - aspect) / (CAMERA.portraitFovBlendStart - CAMERA.portraitFovBlendEnd);
      const s = Math.min(1, Math.max(0, u));
      const w = s * s * (3 - 2 * s); // smoothstep
      vfov = CAMERA.fov + (cap - CAMERA.fov) * w;
    }
    this.baseVfov = vfov; // speed-FOV widens from this aspect-correct base each frame
    this.camera.fov = vfov + this.fovOffset;
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  /**
   * Re-aim behind `pos` for heading `yaw`. Call every frame after the sim. `arm` (0..1) requests the
   * gentle "bombing-run" look-down (Game arms it when low + slow + carrying water near a fire); it's
   * ignored while free-looking (and in landscape if `bombingPortraitOnly`), and always eases in/out.
   * The operated-camera signals are all plain numbers: `speed01` (airspeed / cap) widens the lens,
   * `bank` (the airframe's VISUAL roll, rad) leans the camera into turns, and `rumble` (0..1) is the
   * continuous shake floor (wash buzz / fire-heat tremble) under the impulse trauma from `kick()`.
   */
  update(
    dt: number,
    pos: THREE.Vector3,
    yaw: number,
    look?: LookOffset,
    arm = 0,
    spool = 1,
    speed01 = 0,
    bank = 0,
    rumble = 0,
  ): void {
    // Free-look: while active, add the drag DELTA directly so the camera orbits 1:1 with the finger /
    // mouse (Input accumulated the movement between frames). Yaw is unbounded (trig wraps it), so a
    // long drag can swing a full 360°. On release, fold any accumulated spins into (-π, π] so the ease
    // takes the SHORT way home, then lerp both offsets back to 0 (the default trailing pose).
    if (look?.active) {
      this.curYaw += look.yawDelta;
      this.curPitch = clampN(this.curPitch + look.pitchDelta, CAMERA.lookPitchMin, CAMERA.lookPitchMax);
    } else {
      if (this.wasLooking) this.curYaw = wrapPi(this.curYaw);
      const lookA = 1 - Math.pow(1 - CAMERA.lookReturnLerp, dt * 60);
      this.curYaw -= this.curYaw * lookA;
      this.curPitch -= this.curPitch * lookA;
    }
    this.wasLooking = !!look?.active;

    // Bombing-run assist: ease `engage` toward the armed target — but never while the player is
    // free-looking (don't fight the orbit), and only in portrait if bombingPortraitOnly is set.
    const armTarget = look?.active
      ? 0
      : !CAMERA.bombingRun
        ? 0
        : CAMERA.bombingPortraitOnly && this.aspect >= 1
          ? 0
          : arm;
    this.engage += (armTarget - this.engage) * (1 - Math.pow(1 - CAMERA.bombingEngageLerp, dt * 60));
    // The effective pitch lifts + tilts the cam down by the engage factor (on top of any free-look pitch).
    const pitch = clampN(this.curPitch + CAMERA.bombingExtraPitch * this.engage, CAMERA.lookPitchMin, CAMERA.lookPitchMax);

    // Cold-start fly-in: pull the framing OUT from the close-up toward the normal trail as the rotor
    // spools, back-loaded (introPullStart) so the close-up holds through most of the start and only
    // settles into the trail as RPM tops out — landing on flight framing exactly when the engine is up.
    // Monotonic: introT only ever rises toward 1, so a released dial bleeding RPM never re-closes the cam.
    const pull = smoothstep(CAMERA.introPullStart, 1, spool);
    if (pull > this.introT) this.introT = pull;
    const ease60 = (k: number): number => 1 - Math.pow(1 - k, dt * 60);
    const s01 = clampN(speed01, 0, 1);
    if (!this.initialized) {
      this.trailYaw = this.lastYaw = yaw;
      this.trailSpin = 0;
      this.lastSpeed = s01;
      this.lastY = pos.y;
      this.rig = this.slung ? 1 : 0;
      this.surge = this.heave = this.lift = 0;
    }
    this.rig += ((this.slung ? 1 : 0) - this.rig) * ease60(CAMERA.rigEase);
    const rate = dt > 0 ? 1 / dt : 0;
    const gain = clampN((s01 - this.lastSpeed) * rate, -1, 1);
    const climb = clampN((pos.y - this.lastY) * rate, -30, 30);
    this.lastSpeed = s01;
    this.lastY = pos.y;
    this.surge += (gain * (gain < 0 ? CAMERA.surgeBrake : 1) * CAMERA.surge * this.motionScale - this.surge) * ease60(CAMERA.surgeEase);
    this.heave += (-climb * CAMERA.heave * this.motionScale - this.heave) * ease60(CAMERA.surgeEase);

    this.back += ((this.standBack ? 1 : 0) - this.back) * ease60(0.035);
    const trail = this.back * CRASH.standBack[0] + lerpN(CAMERA.distance[0], CAMERA.distance[1], this.rig) + CAMERA.speedDistance * s01 * s01 + this.surge;
    const above = this.back * CRASH.standBack[1] + lerpN(CAMERA.height[0], CAMERA.height[1], this.rig) + this.heave;
    const distance = lerpN(CAMERA.introDistance, trail, this.introT);
    const height = lerpN(CAMERA.introHeight, above, this.introT);
    const lookAheadBase = lerpN(CAMERA.introLookAhead, CAMERA.lookAhead, this.introT);

    // World-forward for this heading (matches the sim's convention).
    const fx = Math.cos(yaw);
    const fz = -Math.sin(yaw);

    // The trail sits behind `trailYaw`, which follows the nose late, so a turn shows the helicopter's flank. Free-look adds
    // `curYaw` around it and `pitch` lifts the cam, shrinking the horizontal reach so it orbits over the top.
    const { swing } = CAMERA;
    this.trailSpin += (swing * swing * wrapPi(yaw - this.trailYaw) - 2 * swing * this.trailSpin) * dt;
    this.trailYaw += this.trailSpin * dt;
    const ang = Math.PI - this.trailYaw + this.curYaw;
    const horiz = Math.cos(pitch);
    const eye = this.camera.position;
    eye.set(
      pos.x + Math.cos(ang) * distance * horiz,
      pos.y + height + CAMERA.bombingExtraHeight * this.engage + Math.sin(pitch) * distance,
      pos.z + Math.sin(ang) * distance * horiz,
    );
    // Ground-clearance guard: rising ground behind the helicopter lifts the camera, smoothly, and never lets it through.
    const ground = this.world.groundHeightAt(eye.x, eye.z);
    const need = Math.max(0, ground + CAMERA.minGroundClearance - eye.y);
    this.lift = this.initialized ? this.lift + (need - this.lift) * ease60(CAMERA.liftEase) : need;
    eye.y = Math.max(eye.y + this.lift, ground + CAMERA.minGroundClearance * 0.4);
    // Aim ahead of the nose normally; as the orbit swings round the side/front, fade
    // the lead to 0 so the camera keeps looking right at the heli instead of past it.
    const ahead =
      (lookAheadBase + CAMERA.bombingExtraLookAhead * this.engage) *
      (1 - this.back) *
      Math.max(0, 1 - Math.abs(this.curYaw) / (Math.PI * 0.5));
    // Look into the turn: the aim slides toward the inside, so you see where you are going, not where you point.
    const turned = clampN(wrapPi(this.lastYaw - yaw) * rate, -2, 2); // rad/s, + = nose going right
    this.lastYaw = yaw;
    this.turnRate += (turned - this.turnRate) * ease60(0.04);
    const inside = look?.active ? 0 : this.turnRate * CAMERA.lookIntoTurn * s01;
    // Aim along the trail heading, never the nose: a twitch of the stick moves the helicopter in the frame, not the whole view.
    const ax = Math.cos(this.trailYaw);
    const az = -Math.sin(this.trailYaw);
    this.lookTarget.set(pos.x + ax * ahead - fz * inside, pos.y + this.lookUp * this.introT * (1 - this.engage) * (1 - this.rig) + lerpN(CAMERA.lookUp[0], CAMERA.lookUp[1], this.rig * this.introT), pos.z + az * ahead + fx * inside);
    this.initialized = true;

    this.camera.lookAt(this.lookTarget);

    // --- Operated-camera pack (all AFTER lookAt: pure view-orientation work, position untouched) ---
    // Speed-FOV: full throttle widens the lens (quadratic — only real speed reads). The projection
    // recompute is a single mat4 — recompile-free, negligible.
    const fovTarget = CAMERA.speedFovMax * s01 * s01;
    this.fovOffset += (fovTarget - this.fovOffset) * ease60(CAMERA.speedFovEase);
    const fov = this.baseVfov + this.fovOffset;
    if (Math.abs(fov - this.camera.fov) > 1e-3) {
      this.camera.fov = fov;
      this.camera.updateProjectionMatrix();
    }

    // Roll-into-bank: lean a fraction of the airframe's visual bank around the view axis so turns
    // read FLOWN, not surveilled. The camera looks along the heli's forward (≈ its roll axis), so the
    // lean is a local-Z roll; eased so a stick flick never snaps the horizon. Suppressed while
    // free-looking (the orbit can face any direction — a heading-frame roll there reads wrong).
    const rollTarget = look?.active ? 0 : -bank * CAMERA.rollFollow * this.motionScale;
    this.rollCur += (rollTarget - this.rollCur) * ease60(0.05);
    if (Math.abs(this.rollCur) > 1e-4) this.camera.rotateZ(this.rollCur);

    // Impulse/rumble shake — rotation-only (culling reads camera.position; see the field comment).
    this.trauma = Math.max(0, this.trauma - CAMERA.shakeDecay * dt);
    const eff = Math.min(1, this.trauma + clampN(rumble, 0, 1));
    if (eff > 1e-3 && this.motionScale > 0) {
      this.shakeT += dt;
      const t = this.shakeT;
      const amp = CAMERA.shakeAmp * eff * eff * this.motionScale;
      // Three detuned sine pairs ≈ smooth noise — deterministic, alloc-free, no Math.random.
      const nx = Math.sin(t * 31.7) + 0.6 * Math.sin(t * 47.3 + 1.7);
      const ny = Math.sin(t * 27.1 + 4.2) + 0.6 * Math.sin(t * 41.9 + 0.8);
      const nz = Math.sin(t * 23.3 + 2.5) + 0.6 * Math.sin(t * 53.1 + 3.9);
      this.camera.rotateX(nx * amp);
      this.camera.rotateY(ny * amp * 0.6);
      this.camera.rotateZ(nz * amp * 0.4);
    }
  }
}

function clampN(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function lerpN(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/** Hermite ease from 0→1 across [edge0, edge1] (flat outside) — the back-loaded fly-in pull-out curve. */
function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/** Fold an angle into (-π, π] so easing back from a multi-turn spin goes the short way. */
function wrapPi(a: number): number {
  const t = ((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI);
  return t - Math.PI;
}
