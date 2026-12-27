import * as THREE from 'three';
import { BUCKET3D, FLIGHT, HANDLING, WASH, CRASH, HEALTH, resolveHeliClass, type HeliClass } from '../config';

export interface FlightInput {
  /** Pedals: -1 swing the nose left … +1 right (right stick X). Quick in a hover; at speed the airflow holds the tail. */
  turn: number;
  /** Throttle along the nose: -1 full reverse … +1 full forward (variable). */
  throttle: number;
  /** Lateral cyclic: -1 bank left … +1 bank right (left stick X). In a hover that slides the craft sideways; at speed
   *  it is how you turn: the nose follows the bank round. Optional + defaults to 0, so a zero/absent lateral
   *  leaves the model BIT-IDENTICAL (the verifiers drive turn/throttle/lift only). */
  lateral?: number;
  /** Collective: -1 descend … +1 climb. */
  lift: number;
}

/**
 * Engine-agnostic 3D flight model: a rotor disc that leans, pushes, and drags a fuselage and a bucket along behind it.
 * It owns only numbers (position, velocity, yaw/bank/pitch); the renderer reads those out each frame and poses the
 * mesh + camera. No Three.js scene objects, no DOM.
 *
 * Conventions (the mesh + camera depend on these):
 *   - Y is up; the craft flies in the XZ plane with altitude along +Y.
 *   - The nose points local +X. With `group.rotation.y = yaw`, world-forward is
 *     (cos yaw, 0, -sin yaw). The pilot YAWS the nose directly (it does not chase
 *     velocity, bar a slight weathervane) and the disc leans relative to it. This is
 *     what keeps the chase camera stable: the view swings when the player turns.
 */
export class HelicopterSim {
  readonly position = new THREE.Vector3();
  /** Velocity: x/z horizontal, y vertical (units/s). */
  private readonly vel = new THREE.Vector3();

  yaw = 0; // heading (rad), about +Y
  bank = 0; // roll (rad), about the forward axis
  pitch = 0; // pitch (rad), about the lateral axis
  ceiling = 0; // absolute height the aircraft may always climb to (mountain maps); 0 = only the band above the ground
  agl = FLIGHT.maxClearance; // height above the flight floor (above ground level)
  /** Downward speed (units/s) at the instant it bottomed out on the floor THIS frame, else 0.
   *  Read by Game as the hard-landing impact signal for the health/damage model. */
  landingImpact = 0;
  /** How fast the ground under the craft is coming up at it along its track (units/s), set by Game on mountain maps. With it
   *  at 0 (everywhere else) rising ground simply carries the craft up, as it always has. */
  terrainRise = 0;
  /** Is there ground (not water) under the skids? Then touching it with speed on is a blow. Set by Game. */
  hardGround = false;
  /** True on the one frame the craft hit a slope it was flying into; the blow itself is in `landingImpact`. */
  slopeHit = false;
  private slopeHold = 0; // s before the same slope can hit again, so one brush is one knock
  /** Easy handling: the aircraft stops itself when the stick is let go, holds its line in turns and shrugs off rough air. */
  assist = false;
  /** How rough the air is, 0..1 (wind, height, fire below). Set by Game. */
  rough = 0;
  /** Rising air under the craft (units/s). Set by Game. */
  updraft = 0;
  /** Nothing hangs from the hook, not even an empty bucket: it answers quicker. Set by Game. */
  bare = false;
  /** Where the slung load hangs relative to the hook, in world XZ (units). Set by Game; 0 with no bucket. */
  slingX = 0;
  slingZ = 0;
  /** Crash state — set once the airframe flies into the canopy (a tree strike). While `crashing` the
   *  pilot has no control: Game stops calling update() and calls updateCrash() instead, which lets the
   *  dead airframe CRUMBLE and FALL to the ground. `crashLanded` latches for the single frame it hits
   *  the deck, where Game breaks up the wreck. */
  crashing = false;
  crashLanded = false;
  /** Per-heli class — its capacity/feel/durability multipliers (defaults to the 205A-1 baseline). */
  private cls: HeliClass;
  // Tumble rates (rad/s) of the dead airframe while it falls — seeded at the strike from the live state.
  private tumbleWay = 1; // which way it spins and rolls
  private tumbleTime = 0;
  /** Turn rate, rad/s, + = nose going right. */
  get turning(): number {
    return this.yawSpeed;
  }

  /** Speed (u/s) the falling airframe met the ground at. */
  crashSink = 0;
  private altitude = FLIGHT.startAltitude;
  private altVel = 0; // vertical speed (units/s), eased toward the collective target
  // The rotor disc's own tilt (rad): what actually pushes the aircraft. The fuselage (`pitch`/`bank`) swings after it.
  private discPitch = 0;
  private discPitchSpeed = 0;
  private discRoll = 0;
  private pitchSpeed = 0; // rad/s
  private rollSpeed = 0;
  private yawSpeed = 0; // rad/s, + = nose going right
  private yawAccel = 0;
  private lastLoad = 0; // bucket fill last frame, to feel the load go
  private clock = 0; // s of flight, drives the rough-air shoves
  // Eased control demands: a key tap or stick flick is a hard step, these take the edge off it.
  private turnInput = 0;
  private throttleInput = 0;
  private lateralInput = 0;
  private liftInput = 0;

  constructor(x = 0, z = 0, heliClass: HeliClass = resolveHeliClass()) {
    this.position.set(x, FLIGHT.startAltitude, z);
    this.cls = heliClass;
  }

  /**
   * Park the aircraft on the deck at (x, z): position + altitude sit on the flight floor and all
   * motion is zeroed — the cold-start pose before the pilot spools the rotors and lifts off. The
   * cold start freezes the flight step until the engine is up, so it stays put here until then.
   */
  land(x: number, z: number, floorY: number): void {
    const y = floorY + FLIGHT.minClearance;
    this.position.set(x, y, z);
    this.altitude = y;
    this.altVel = 0;
    this.vel.set(0, 0, 0);
    this.settle();
    this.agl = FLIGHT.minClearance;
  }

  /**
   * Start airborne and stationary, hovering at cruise clearance over (x, z). This is the QA /
   * autostart pose: those URLs skip the hold-to-start ritual, but we still want to spawn OVER HOME
   * rather than the world origin (an origin spawn reads as "mid air in the middle of nowhere", with
   * the pad and the crew LZs far off in some random direction). Syncs altitude + agl to the flight
   * floor so the first integrated frame doesn't jump.
   */
  hoverAt(x: number, z: number, floorY: number): void {
    const y = floorY + FLIGHT.startClearance;
    this.position.set(x, y, z);
    this.altitude = y;
    this.altVel = 0;
    this.vel.set(0, 0, 0);
    this.settle();
    this.agl = FLIGHT.startClearance;
  }

  /** Zero everything the airframe is in the middle of doing, but not its heading. */
  private settle(): void {
    this.discPitch = this.discPitchSpeed = this.discRoll = this.pitchSpeed = this.rollSpeed = this.yawSpeed = this.yawAccel = 0;
    this.turnInput = this.throttleInput = this.lateralInput = this.liftInput = 0;
    this.lastLoad = 0;
  }

  /** Flew into something upright: put back outside it, and the speed into it thrown back. Returns that speed. */
  hitWall(nx: number, nz: number, depth: number, bounce: number): number {
    this.position.x += nx * depth;
    this.position.z += nz * depth;
    const into = -(this.vel.x * nx + this.vel.z * nz);
    if (into <= 0) return 0;
    const back = into * (1 + bounce);
    this.vel.x += nx * back;
    this.vel.z += nz * back;
    return into;
  }

  /** Swap in a stronger (or weaker) airframe without touching how it is flying. */
  refit(cls: HeliClass): void {
    this.cls = cls;
  }

  /** Unit direction of travel in the ground plane. */
  get track(): [number, number] {
    const v = Math.hypot(this.vel.x, this.vel.z) || 1;
    return [this.vel.x / v, this.vel.z / v];
  }

  /** Horizontal speed (units/s). */
  get speed(): number {
    return Math.hypot(this.vel.x, this.vel.z);
  }

  /** Horizontal velocity components (units/s) — fed to the slung bucket. */
  get velX(): number {
    return this.vel.x;
  }

  get velZ(): number {
    return this.vel.z;
  }

  /** Vertical speed (units/s): + climbing, − descending. For the HUD's VSI. */
  get vertSpeed(): number {
    return this.altVel;
  }

  /**
   * Step the flight model. The stick never pushes the aircraft: it tilts the ROTOR DISC, and the tilted disc
   * does the pushing. So the craft leans before it moves, keeps going until it is leaned the other way, and
   * how far the stick is held sets how fast it ends up going.
   *
   * `floorY` is the World flight floor under the heli's XZ (canopy clearance on land, scoop clearance over
   * water); the altitude band rides it. `payloadRatio` (water/capacity, 0..1) makes a full bucket fly heavy.
   * `windX/windZ` (world units/s) are the air mass moving over the ground: ground velocity is airspeed plus wind.
   */
  update(
    dt: number,
    input: FlightInput,
    floorY: number,
    payloadRatio = 0,
    windX = 0,
    windZ = 0,
    groundEffect = 0,
  ): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    const { clamp, lerp, smoothstep } = THREE.MathUtils;
    const ease = (perSec: number): number => 1 - Math.exp(-perSec * dt);
    this.clock += dt;

    // Per-heli class scales the airframe's power/feel; the payload penalties then stack on top.
    const cls = this.cls;
    const help = this.assist ? HANDLING.easy : HANDLING.real;
    const load = Number.isFinite(payloadRatio) ? clamp(payloadRatio, 0, 1) : 0;
    const power = FLIGHT.enginePower * cls.powerMul * (1 - FLIGHT.payloadAccelPenalty * load) * (this.bare ? FLIGHT.barePower : 1);
    const maxSpeed = FLIGHT.maxSpeed * cls.speedMul * (1 - FLIGHT.payloadSpeedPenalty * load);
    const climbSpeed = FLIGHT.climbSpeed * cls.climbMul * (1 - FLIGHT.payloadClimbPenalty * load) * (this.bare ? FLIGHT.bareClimb : 1);
    const nimble = cls.controlMul * (1 - FLIGHT.payloadAttitudePenalty * load) * (this.bare ? FLIGHT.bareNimble : 1);

    // --- Take the edge off the raw inputs (a key press is a hard step). The weight comes from the airframe below. ---
    const ctlA = ease(FLIGHT.controlResponse);
    this.turnInput += (clamp(input.turn, -1, 1) - this.turnInput) * ctlA;
    const wantGo = clamp(input.throttle, -1, 1);
    this.throttleInput += (wantGo - this.throttleInput) * (wantGo < this.throttleInput ? ease(FLIGHT.pullResponse) : ctlA); // coming back is gentler
    this.lateralInput += (clamp(input.lateral ?? 0, -1, 1) - this.lateralInput) * ctlA;
    this.liftInput += (clamp(input.lift, -1, 1) - this.liftInput) * ctlA;
    const { turnInput: turn, throttleInput: throttle, lateralInput: lateral, liftInput: lift } = this;

    // Nose-forward and body-right unit vectors in world XZ, and how fast we are going along each.
    let fx = Math.cos(this.yaw);
    let fz = -Math.sin(this.yaw);
    const fwd = this.vel.x * fx + this.vel.z * fz;
    const side = this.vel.x * -fz + this.vel.z * fx;
    const speed = Math.hypot(this.vel.x, this.vel.z);
    const pace = clamp(speed / FLIGHT.maxSpeed, 0, 1);
    const ahead = clamp(fwd / FLIGHT.maxSpeed, 0, 1);

    // Rough air: slow, uneven shoves that never repeat. A pure function of the sim's own clock.
    const rough = clamp(this.rough, 0, 1) * help.rough;
    const t = this.clock;
    const shoveA = Math.sin(t * 1.31) * 0.6 + Math.sin(t * 2.87 + 1.3) * 0.4;
    const shoveB = Math.sin(t * 1.73 + 2.1) * 0.6 + Math.sin(t * 3.49 + 0.4) * 0.4;
    const shoveC = Math.sin(t * 0.97 + 4.0) * 0.6 + Math.sin(t * 2.21 + 3.1) * 0.4;

    // --- Tail: the pedals swing the nose. The boom has mass, so a turn builds, and stopping one runs on a little.
    // Pivots are quick in a hover and wide at speed, and the tail fin weathervanes the nose into the airflow. ---
    const yawTop = FLIGHT.yawRate * cls.yawMul * lerp(FLIGHT.yawHover, FLIGHT.yawCruise, pace);
    const vane = (side / (Math.abs(fwd) + 8)) * FLIGHT.weathervane * ahead;
    // At speed the side stick turns: the banked disc pulls the path round and the nose goes with it.
    const carve = smoothstep(fwd, FLIGHT.carveSpeed[0], FLIGHT.carveSpeed[1]);
    const follow = ((Math.tan(this.discRoll) * FLIGHT.bankPull) / Math.max(fwd, 12)) * carve * help.coordinate;
    const yawWant = turn * yawTop * (1 - FLIGHT.pedalFade * carve) + follow + vane + shoveC * FLIGHT.roughYaw * rough;
    const yawW = FLIGHT.tailResponse * nimble;
    this.yawAccel += (yawW * yawW * (yawWant - this.yawSpeed) - 2 * FLIGHT.tailDamping * yawW * this.yawAccel) * dt;
    this.yawSpeed += this.yawAccel * dt;
    this.yaw -= this.yawSpeed * dt; // stick-right turns the nose toward screen-right
    fx = Math.cos(this.yaw);
    fz = -Math.sin(this.yaw);
    const rx = -fz;
    const rz = fx;

    // --- Where the pilot wants the disc. Fore/aft: the stick, or with the stick let go, a lean against the drift. ---
    // A thumb pushed right over to bank has little forward stick left, so a turn at speed keeps its own power on.
    const go = throttle < 0 ? throttle : Math.max(throttle, Math.abs(lateral) * carve * FLIGHT.carvePower);
    const idle = Math.max(0, 1 - Math.abs(go) * 5);
    const wantPitch =
      go < 0
        ? // Pulling back picks up from the lean that is already holding it, so the first bit of stick never drops the nose.
          lerp(clamp(fwd * FLIGHT.holdGain, 0, help.holdLean), lerp(FLIGHT.leanBack[0], FLIGHT.leanBack[1], ahead), -go)
        : -go * FLIGHT.leanForward + idle * clamp(fwd * FLIGHT.holdGain, -help.holdLean, help.holdLean);
    // Side to side: the stick's bank (a slide in a hover; at speed, just what carries the turn asked for), what comes with the pedals, plus a lean against any sideways drift.
    const pull = -side * help.driftHold * (1 - Math.abs(lateral));
    const wantRoll = clamp(
      Math.atan(pull / FLIGHT.bankPull) + turn * lerp(FLIGHT.hoverBank, FLIGHT.pedalBank, carve) + lerp(lateral * FLIGHT.leanSide, Math.atan((lateral * FLIGHT.carveRate * cls.yawMul * Math.max(0, fwd)) / FLIGHT.bankPull), carve),
      -FLIGHT.maxBank,
      FLIGHT.maxBank,
    );
    const discA = ease(FLIGHT.discResponse * nimble);
    const spring = (go > 0 && this.discPitch <= 0 ? FLIGHT.pushEase : go > 0 ? FLIGHT.pushOver : FLIGHT.pullEase) * nimble;
    this.discPitchSpeed += (spring * spring * (wantPitch - this.discPitch) - 2 * spring * this.discPitchSpeed) * dt;
    this.discPitch += this.discPitchSpeed * dt;
    this.discRoll += (wantRoll - this.discRoll) * discA;

    // --- The tilted disc pushes; the air pushes back. Drag is set so full stick settles exactly at top speed. ---
    const push = (-Math.sin(this.discPitch) / Math.sin(FLIGHT.leanForward)) * power * (this.discPitch > 0 ? lerp(1, FLIGHT.flarePower, ahead) : 1);
    const backing = fwd < 0 && push < 0 ? lerp(1, FLIGHT.reversePower, clamp(-fwd / 8, 0, 1)) : 1; // tail-first flight is slow
    // Height is speed in the bank: a descent runs away with you, a climb costs you.
    const trade = -this.altVel * (this.altVel < 0 ? FLIGHT.diveTrade : FLIGHT.climbTrade) * ahead;
    const bleed = FLIGHT.turnBleed * Math.sin(this.discRoll) ** 2 * ahead;
    const aF = push * backing + trade - bleed;
    const aR = Math.tan(this.discRoll) * FLIGHT.bankPull - side * lerp(FLIGHT.sideDrag[0], FLIGHT.sideDrag[1], pace) * help.sideDrag;
    // A full bucket swinging out on the line drags the aircraft after it (its steady trail at speed is already in the drag).
    const tug = FLIGHT.slingTug * load;
    const aX = fx * aF + rx * aR + (this.slingX + this.vel.x * BUCKET3D.swayFromVel) * tug + shoveA * FLIGHT.roughPush * rough;
    const aZ = fz * aF + rz * aR + (this.slingZ + this.vel.z * BUCKET3D.swayFromVel) * tug + shoveB * FLIGHT.roughPush * rough;
    const thin = FLIGHT.linearDrag * cls.dragMul;
    const thick = Math.max(0, power - thin * maxSpeed) / (maxSpeed * maxSpeed);
    const drag = 1 / (1 + (thin + thick * speed) * dt);
    this.vel.x = (this.vel.x + aX * dt) * drag;
    this.vel.z = (this.vel.z + aZ * dt) * drag;

    // --- Collective: a climb rate the machine has to work up to. A loaded bucket cuts it, sags, and slows it. ---
    const clean = smoothstep(speed, FLIGHT.cleanAir[0], FLIGHT.cleanAir[1]); // out of its own downwash the rotor bites harder
    let want = lift >= 0 ? lift * climbSpeed * lerp(FLIGHT.hoverClimb, 1, clean) : lift * FLIGHT.descendSpeed;
    want -= FLIGHT.payloadSink * load;
    // Shoving the nose down at speed is a dive: it drops faster than the collective alone.
    const dive = Math.max(0, -lift) * ahead;
    want -= FLIGHT.diveSink * dive;
    // A flare balloons, a steep bank spills lift, fire below lifts you, rough air bumps.
    want += Math.max(0, this.discPitch) * Math.max(0, -throttle) * Math.max(0, fwd) * (FLIGHT.flareLift + FLIGHT.zoomLift * ahead * ahead); // only when hauled on: hands off holds height
    want -= (1 - Math.cos(this.discRoll)) * FLIGHT.bankSink * help.spill;
    want += this.updraft + shoveB * FLIGHT.roughLift * rough;
    // Ground effect (C4): pulling UP near the deck, the rotor rides its own downwash. Only when actually pulling, so a
    // landed craft at neutral collective sits put.
    const ge = Number.isFinite(groundEffect) ? clamp(groundEffect, 0, 1) : 0;
    want += WASH.groundLift * ge * Math.max(0, lift);
    // ...and coming down slowly, the same cushion takes the last of the sink. Arrive fast and you outrun it.
    const cushion = (1 - smoothstep(speed, FLIGHT.cushionSpeed[0], FLIGHT.cushionSpeed[1])) * (1 - FLIGHT.payloadCushionPenalty * load);
    const soft = -(FLIGHT.settleRate + Math.max(0, this.agl) * FLIGHT.settleRise);
    if (want < soft) want = lerp(want, soft, cushion);
    const resp = FLIGHT.collectiveResponse * cls.collectiveMul * (1 - FLIGHT.payloadResponsePenalty * load);
    this.altVel += (want - this.altVel) * (1 - Math.pow(1 - resp, dt * 60));
    if (load < this.lastLoad) this.altVel += (this.lastLoad - load) * FLIGHT.dropLift; // the load goes, the craft jumps
    this.lastLoad = load;
    this.altitude += this.altVel * dt;
    const minAlt = floorY + FLIGHT.minClearance;
    const maxAlt = Math.max(floorY + FLIGHT.maxClearance, this.ceiling);
    // Hard-landing signal: capture the DOWNWARD speed at the instant the heli bottoms out on the
    // floor (descending into it), then arrest it. Game reads this as the impact for the damage model;
    // cleared to 0 on any frame that doesn't bottom out, so it's a one-shot per touchdown.
    this.landingImpact = 0;
    this.slopeHit = false;
    this.slopeHold = Math.max(0, this.slopeHold - dt);
    // Skids on the ground: they drag, and arriving with speed on is a scrape or a crash however gently it comes down.
    const touching = this.hardGround && this.altitude <= minAlt + 0.02;
    if (touching && speed > FLIGHT.skidSpeed && this.slopeHold === 0) {
      const share = ((speed - FLIGHT.skidSpeed) / (FLIGHT.skidCrash - FLIGHT.skidSpeed)) * HEALTH.explodeSeverity;
      this.landingImpact = HEALTH.hardLandingSink + share * (HEALTH.fatalSink - HEALTH.hardLandingSink);
    }
    if (this.altitude < minAlt) {
      if (this.altVel < 0) {
        this.landingImpact = Math.max(this.landingImpact, -this.altVel);
        this.altVel = 0;
      }
      // A mountainside is solid: the hill coming up is the same blow as the craft coming down. It costs speed too.
      if (this.terrainRise > FLIGHT.slopeRide && this.slopeHold === 0) {
        this.landingImpact += this.terrainRise;
        this.slopeHit = true;
        this.slopeHold = FLIGHT.slopeHold;
        this.vel.multiplyScalar(FLIGHT.slopeKeep);
        this.altVel = Math.max(this.altVel, FLIGHT.slopeBounce);
      }
      this.altitude = minAlt;
    } else if (this.altitude > maxAlt) {
      this.altitude = maxAlt;
      if (this.altVel > 0) this.altVel = 0;
    }
    if (touching) {
      if (speed > FLIGHT.skidSpeed) this.slopeHold = Math.max(this.slopeHold, FLIGHT.slopeHold);
      this.vel.multiplyScalar(Math.exp(-FLIGHT.skidDrag * dt));
    }
    this.agl = this.altitude - floorY;

    // --- Integrate position: GROUND velocity = airspeed + wind (so a headwind
    // drags you back over the ground, a tailwind pushes you along). Wind only takes
    // hold once you're actually flying — at/near a hover it fades out so the pilot
    // holds station and releasing the stick doesn't let the wind carry you away. ---
    const windGain = clamp(speed / FLIGHT.windHoldSpeed, 0, 1) * help.wind;
    this.position.x += (this.vel.x + windX * windGain) * dt;
    this.position.z += (this.vel.z + windZ * windGain) * dt;
    this.position.y = this.altitude;

    // --- Fuselage: it hangs under the disc and swings after it, nodding a little when the disc stops. At a steady
    // cruise it rides nearer level than the disc does. A dive tucks the nose, hauling up at speed lifts it. ---
    const level = this.discPitch < 0 ? 1 - FLIGHT.cruiseLevel * ahead : 1;
    const bodyPitch = clamp(
      this.discPitch * level - dive * FLIGHT.diveCommand + Math.max(0, lift) * ahead * FLIGHT.flareCommand + shoveA * FLIGHT.roughLean * rough,
      -FLIGHT.maxPitchHard,
      FLIGHT.maxPitchHard,
    );
    const bodyRoll = clamp(this.discRoll + shoveC * FLIGHT.roughLean * rough, -FLIGHT.maxBankHard, FLIGHT.maxBankHard); // + = right side down
    const w = FLIGHT.bodyResponse * nimble;
    const damp = 2 * FLIGHT.bodyDamping * w;
    this.pitchSpeed += (w * w * (bodyPitch - this.pitch) - damp * this.pitchSpeed) * dt;
    this.rollSpeed += (w * w * (bodyRoll - this.bank) - damp * this.rollSpeed) * dt;
    this.pitch += this.pitchSpeed * dt;
    this.bank += this.rollSpeed * dt;
  }

  /**
   * Begin a CRASH: the airframe has flown into the forest canopy (a rotor/fuselage strike). Flight is
   * over — the craft now CRUMBLES and FALLS under gravity (see `updateCrash`), tumbling, until it hits
   * the ground. It keeps its horizontal momentum (so it carries on into the trees) plus an immediate
   * downward kick, so a heli that was climbing at the strike still drops instead of floating up on the
   * last frame of lift. Tumble direction is seeded off the live state (no RNG → the pure sim stays
   * deterministic for the verifier, which never crashes). No-op if already crashing.
   */
  beginCrash(): void {
    if (this.crashing) return;
    this.crashing = true;
    this.crashLanded = false;
    this.altVel = Math.min(this.altVel, -CRASH.initialDrop); // ensure it starts falling, never floats up
    this.tumbleWay = Math.sign(this.bank + this.turnInput) || 1; // spin the way it was already leaning
    this.tumbleTime = 0;
  }

  /** The airframe is wreckage now: go where the wreck goes, so the camera, shadow and land streaming do too. */
  followWreck(p: THREE.Vector3, v: THREE.Vector3, floorY: number): void {
    this.position.copy(p);
    this.altitude = p.y;
    this.vel.set(v.x, 0, v.z);
    this.altVel = this.yawSpeed = 0;
    this.agl = Math.max(0, p.y - floorY);
  }

  /**
   * Step the airframe while it's CRASHING: no pilot input, no thrust. Gravity pulls it down (capped at
   * a terminal sink), its horizontal momentum bleeds via drag, and the body tumbles — the visible
   * crumble. When it bottoms out on the flight floor it settles and latches `crashLanded` for one frame
   * (Game breaks up the wreck there). `floorY` is the World floor under the heli's XZ, same as update().
   */
  updateCrash(dt: number, floorY: number): void {
    this.crashLanded = false; // one-shot — true only on the touchdown frame
    this.landingImpact = 0; // the crash path detonates directly; never feed the hard-landing model
    if (!this.crashing || !Number.isFinite(dt) || dt <= 0) return;

    // Gravity → terminal fall.
    this.altVel = Math.max(-CRASH.maxFall, this.altVel - CRASH.gravity * dt);
    this.altitude += this.altVel * dt;

    // Horizontal momentum carries the wreck on, bleeding to a stop (the engine is dead — no thrust).
    const drag = Math.max(0, 1 - CRASH.fallDrag * dt);
    this.vel.x *= drag;
    this.vel.z *= drag;
    this.position.x += this.vel.x * dt;
    this.position.z += this.vel.z * dt;

    // Nothing holds the tail any more: the spin winds up from whatever turn it was in, the nose drops, and it rolls as it goes round.
    this.tumbleTime += dt;
    const way = this.tumbleWay;
    const build = 1 - Math.exp(-CRASH.tumbleBuild * dt);
    this.yawSpeed += (CRASH.tumbleYaw * way - this.yawSpeed) * build;
    this.yaw -= this.yawSpeed * dt;
    this.pitch += (-CRASH.tumblePitch + 0.22 * Math.sin(this.tumbleTime * 3.1) - this.pitch) * build;
    this.bank += (way * CRASH.tumbleRoll * Math.sin(this.tumbleTime * 2.2 + 0.6) - this.bank) * Math.min(1, build * 2);

    // Ground contact: settle on the floor and signal the detonation (once).
    const minAlt = floorY + FLIGHT.minClearance;
    if (this.altitude <= minAlt) {
      this.altitude = minAlt;
      this.crashSink = -this.altVel;
      this.altVel = 0;
      this.crashLanded = true;
    }
    this.position.y = this.altitude;
    this.agl = this.altitude - floorY;
  }
}
