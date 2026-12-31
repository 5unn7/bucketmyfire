import * as THREE from 'three';
import { createTerrain, createTerrainMaterial } from './meshes/terrain';
import { getRegion } from './maps/registry';
import { beyond, createStreamedGround, farShape, nearShape } from './meshes/streamedGround';
import { createStreamedTrees, type StreamedTrees } from './meshes/streamedTrees';
import { createCity } from './meshes/city';
import { createCityTraffic } from './meshes/cityTraffic';
import { CitySolids } from './sim/CitySolids';
import { createCargoNet, createStretcher, createTorch } from './meshes/jobGear';
import { JobScene } from './meshes/jobScene';
import { OtherCraft } from './meshes/otherPilots';
import { OtherPilots, type Lead } from './roam/otherPilots';
import { jobLand } from './roam/jobLand';
import type { Job, JobLand } from './roam/JobBoard';
import { getCity, type CityData } from './maps/cityData';
import { createSurveyedTown } from './meshes/surveyedTown';
import { buildErosion, type ErosionField } from './world/erosion';
import { fxLevel, type FxLevel } from './render/fxSettings';
import { handling } from './handling';
import { LandCrew } from './render/landCrew';
import { AHEAD } from './render/TileStream';
import { treeRoom, wild, type ForestPlan, type TreeKind } from './world/forest';
import { sceneScale, setRealScaleMap } from './render/realScale';
import { createGroundSurface, yardWear } from './meshes/groundSurface';
import { leafyBirch, spruceSpecies } from './meshes/foliageCards';
import { createTreeField, defaultConiferSpecies, fellTrees, TreeField, type TreeSpecies } from './meshes/trees';
import { createTreeRing } from './meshes/treeRing';
import { deciduousSpecies, snagSpecies, speciesRng } from './meshes/treeSpecies';
import { createRiverMesh } from './meshes/river';
import { createRoadMesh } from './meshes/road';
import { createYardPatch, createYardMaterial } from './meshes/clearing';
import { createDock } from './meshes/dock';
import { createHelipad } from './meshes/helipad';
import { createRealDock, createRealPad } from './meshes/airfield';
import { applyFoliageSway, type LeafDetail } from './meshes/foliageWind';
import { loadAlbedo } from './meshes/pbrTextures';
import { createHelicopter, HelicopterMesh } from './meshes/helicopter';
import { createCargoHook, createBucket, BucketMesh } from './meshes/bucket';
import { HelicopterSim } from './sim/HelicopterSim';
import { BucketSim } from './sim/BucketSim';
import { Wind } from './sim/Wind';
import { RotorWash } from './sim/RotorWash';
import type { WreckGround } from './sim/WreckSim';
import { CrashScene } from './vfx/CrashScene';
import { FireSystem, fireGridFor } from './sim/FireSystem';
import { Structures } from './sim/Structures';
import { createFire, FireMesh } from './meshes/fire';
import { createStructure, StructureMesh } from './meshes/cabin';
import { Lake } from './Lake';
import { World, type CommunitySite } from './World';
import { createSettlement, createSettlementMaterial, type SettlementTier } from './meshes/settlement';
import { Fauna } from './Fauna';
import { buildMinimap } from './world/minimap';
import { ChaseCamera } from './ChaseCamera';
import { Obstacles } from './Obstacles';
import { Input, ControlState } from './Input';
import { type HudState, HUD } from './HUD';
import { FrameContext } from './render/FrameContext';
import { FireFieldTexture } from './render/FireFieldTexture';
import { QualityTier, type TierName } from './render/QualityTier';
import { Ripples } from './water/Ripples';
import { createWaterMaterial } from './water/WaterMaterial';
import { WaterSpray } from './vfx/WaterSpray';
import { DropMarker } from './vfx/DropMarker';
import { FireHeadMarkers } from './vfx/FireHeadMarkers';
import { SmokePlume } from './vfx/SmokePlume';
import { SmokeColumns, type Smoke, type SkyLights } from './vfx/SmokeColumns';
import { grassAt } from './world/forest';
import { FlameFront } from './vfx/FlameFront';
import { RotorVortices } from './vfx/RotorVortices';
import { createSheen, type Sheen } from './meshes/sheen';
import { smokeSheets } from './vfx/smokeBake';
import { Embers } from './vfx/Embers';
import { AmbientEmbers } from './vfx/AmbientEmbers';
import { createSkyDome } from './sky/SkyDome';
import { PhysicalSky } from './sky/PhysicalSky';
import { useMountainAir } from './render/mountainAir';
import { applyAtmosphere, applyAtmosphereLive, lerpPreset, makeLerpedSky, NIGHTFALL, SKY_PRESETS, SUN_DISTANCE } from './sky/TimeOfDay';
import { HeroFireLights } from './lighting/HeroFireLights';
import type { HazeSource, LensState } from './postfx/Composer';
import { HeliAudio } from './audio/HeliAudio';
import { Profile } from './ui/profile';
import { createCrewFigures, CrewFigures } from './meshes/crewFigures';
import { createLandingZone, LandingZoneMesh } from './meshes/landingZone';
import { createElevator } from './meshes/elevator';
import { prairieTrees } from './world/prairie';
import { approachTracks, createBridge, deckTopAt, type Bridge } from './meshes/bridges';
import { CrewTransport, CrewZone } from './sim/CrewTransport';
import { Backburn } from './sim/Backburn';
import { FuelSim } from './sim/FuelSim';
import { HealthSim } from './sim/HealthSim';
import { MissionRuntime } from './missions/MissionRuntime';
import { MissionDirector } from './missions/MissionDirector';
import { recordWin, recordScore } from './missions/progress';
import { markColdStartSeen } from './ui/profile';
import { submitScore, getClientId } from './leaderboard/client';
import type { OpenSkiesNet, DouseEvent } from './net/openSkies';
import type { RemotePilots } from './net/RemotePilots';
import { cloudAutoSave } from './leaderboard/cloudSave';
import { button, div, UI } from './ui/theme';
import { makeIconSvg } from './ui/svgIcons';
import { coached, coachBump } from './ui/hints';
import { CoachDirector } from './ui/coach/CoachDirector';
import { tutorialDone, markTutorialDone } from './ui/coach/coachStore';
import type { MissionDef, MissionSignals, MissionAction, ZonePlacement, ScoreTally } from './missions/types';
import type { EndScreenHooks } from './HUD';
import { seedFires, structurePlan, crewZones, resolveCrewZone, igniteFromPlacement, backburnLine } from './missions/scenario';
import { RoamMode, type Rig, type RoamCue } from './roam/RoamMode';
import { buyPart, fitted, loadSavings, saveSavings, type Savings } from './roam/wallet';
import { JobMarker } from './meshes/jobMarker';
import type { RoamPanel } from './hud/RoamPanel';
import { ProvinceMode, type TownPin, type ShiftResult } from './province/ProvinceMode';
import { provinceTownRefs } from './province/buildProvince';
import { markFlown as markProvinceFlown, recordShift as recordProvinceShift, type ShiftSummary } from './province/career';
import { GROUND, MAPGEO, ROAM, PING, WORLD3D, FLIGHT, STARTUP, BUCKET3D, DROP_PHYSICS, DROP_FX, FIREHEAD, CAMERA, FIRE3D, WATER, WASH, SPRAY, SMOKE, EMBERS, INSTRUMENTS, ROADS, MISSIONS, FFA, PROVINCE, COMMUNITIES, SETTLEMENT3D, HELIPAD, SCORE, FOREST, TREE_TEX, STRUCT_FIRE, CRASH, HEALTH, BRIDGE, GRADE, TOD_ARC, DUSKLIGHT, EROSION, STREAMED, FLAMES, PLUME, AIR, resolveHeliClass, MOUNTAIN, CITY, STRUCTURES } from './config';

// Instrument calibration factors (world units → real-world HUD units). Derived from
// the FLIGHT caps so the gauges stay consistent if those are retuned.
const KT_PER_UNIT = INSTRUMENTS.topSpeedKt / FLIGHT.maxSpeed; // airspeed → knots
const FT_PER_UNIT = INSTRUMENTS.ceilingFt / FLIGHT.maxClearance; // AGL → feet
const FPM_PER_UNIT = FT_PER_UNIT * 60; // vertical speed → ft/min (coherent with the altitude scale)
const SEA_LEVEL = 0; // world-Y datum the MSL altimeter measures from (terrain centers near 0)

// Scratch objects for posing the slung bucket each frame (no per-frame allocation —
// mobile-60fps invariant). _UP/_X are constant local axes; the rest are reused temps.
const _UP = new THREE.Vector3(0, 1, 0);
const _X = new THREE.Vector3(1, 0, 0);
const _ropeDir = new THREE.Vector3();
const _swingQuat = new THREE.Quaternion();
const _tipQuat = new THREE.Quaternion();
const _bucketQuat = new THREE.Quaternion();
const _swivel = new THREE.Vector3();
const _clear = new THREE.Vector3();
const _beyond = new THREE.Vector3();
const _nozzle = new THREE.Vector3(); // where the burn torch drips from
const _ping = new THREE.Vector3();
const _hook = new THREE.Vector3(); // cargo hook in the world: on the belly under the mast, moving with the airframe's tilt
const _bellyAnchor = new THREE.Vector3(); // what the pendulum hangs from: over the hook, at the height the hang is measured from

/**
 * The 3D scene + per-frame orchestration. Owns the Three scene graph (sky, light,
 * terrain, forest, lakes, fires, helicopter + slung bucket), the engine-agnostic
 * sims (flight, bucket, wind), the chase camera, input, and the DOM HUD. Each
 * frame it advances the sims, poses meshes from their numbers, runs the scoop /
 * drop / fire-spread game logic, trails the camera, and syncs the HUD. All the
 * "feel" math lives in the sim modules so Game.ts stays "draw + rules".
 */
type CrashCause = 'tree' | 'building' | 'impact' | 'airframe' | 'bridge' | 'collision';
const _wreckVel = new THREE.Vector3();

const OPEN_SHADE = new THREE.Color(0xb4cdea);

export class Game {
  readonly scene = new THREE.Scene();
  private readonly chase: ChaseCamera;
  private readonly sun: THREE.DirectionalLight;
  // The sun's world offset from the heli (preset.sunDir × SUN_DISTANCE) — set once from the
  // mission's time-of-day preset, re-added to the heli each frame so shadows + god-rays track it.
  private readonly sunOffset = new THREE.Vector3();
  private readonly skyDome: THREE.Object3D; // gradient sky (B2) — follows the camera
  private readonly input: Input;
  private readonly hud: HUD;

  private readonly heliSim: HelicopterSim; // built in the ctor with the selected heli's class
  private readonly healthSim: HealthSim; // airframe health/damage (crash on zero) — every mission
  private readonly heli: HelicopterMesh;
  private readonly bucketSim: BucketSim;
  private readonly bucket: BucketMesh;
  private readonly rope: THREE.Line;
  private readonly ropeGeom: THREE.BufferGeometry;

  private readonly wind: Wind; // seeded from the mission's wind override (angle + strength)
  private readonly wash = new RotorWash(); // C4: rotor-downwash signal (water/foliage/fire + ground effect)
  private readonly world: World; // built from the mission seed (assigned first in the ctor)
  private readonly fauna: Fauna; // wildlife (moose/deer/loons…) — depends on world
  private readonly forest: TreeField; // chunked conifer forest (DEFERRED) — culled each frame to what's in view
  private readonly forestNear: TreeField; // small SYNCHRONOUS conifer patch around the spawn — present at first frame
  private readonly hoverRings: TreeField[] = []; // dense conifer walls ringing each Low Hover Drill clearing (collider hazards)
  // Decorative accent fields, built one tick AFTER the first frame (see buildAccentFoliage): they're
  // not colliders and the sim is frozen on the briefing/cold-start deck while they pop in, so deferring
  // them off the construction critical path shaves the first-frame freeze with no visible cost. Null
  // until that deferred build runs (and again after dispose), so the per-frame use sites guard with `?.`.
  private groves: TreeField | null = null; // deciduous (birch/aspen) accent trees
  private readonly fellers: StreamedTrees[] = [];
  private snags: TreeField | null = null; // burnt dead-standing snags
  private accentFoliageTimer: ReturnType<typeof setTimeout> | null = null;
  private disposed = false; // set by dispose(): stops deferred work + per-frame stepping after teardown
  // Deferred scene build (load-perf): the heavy NON-critical meshing (lakes/rivers/roads/yards + the
  // FOREST) is queued here and pumped a few-ms/frame by main.ts AFTER the first frame, so it streams in
  // under the cold-start spool instead of freezing the boot. The CRITICAL scene (terrain, heli, pad,
  // sky, fire, structures) is still built synchronously in the constructor. Each item is a budget-aware
  // stepper `(budgetMs) => done`: one-shot items (a lake/river/road) ignore the budget and return true;
  // the forest returns false until its internal `buildStep` has scattered + meshed every chunk.
  private readonly deferredBuild: ((budgetMs: number) => boolean)[] = [];
  private deferredIdx = 0;
  private streamTurn = 0;
  private borderWarned = -Infinity; // mission time of the last "leaving the fire zone" call
  private traffic: { update(dt: number, x: number, z: number): void } | null = null; // cars, on real-city maps
  private wide = false; // a baked map: long views, height haze, land drawn to the horizon
  private readonly nearby: { stream: { update(x: number, z: number, ms: number): boolean; readonly filled: number }; first: number }[] = []; // what must stand before the first look: land, city
  private treeShare = 1;
  private frameMs = 16.7;
  private treeline: THREE.Vector2 | null = null;
  private landCrew: LandCrew | null = null; // builds land and trees in the background on real-distance maps
  private plan: ForestPlan | null = null;
  private readonly streamers: ((budgetMs: number) => boolean)[] = []; // real-distance maps: ground + town loading around the player
  private obstacles: Obstacles; // bucket collision height field — rebuilt when the deferred forest finishes
  private readonly frame = new FrameContext(); // shared time/wind/sun uniform bus (B0)
  private readonly ripples = new Ripples(); // 8-slot water ripple pool (B1)
  private readonly spray = new WaterSpray(); // pooled water-drop spray (B4/C2)
  private readonly airLevel = fxLevel('air');
  private eyeRoom = 1; // share of its normal distance the camera has, with a building behind it
  private vortices: RotorVortices | null = null; // vapour off the rotor tips in hard turns
  private rotorLoad = 0; // 0..1 eased: how hard the rotor is pulling (bank or flare, at speed)
  private rotorSize = { of: null as THREE.Object3D | null, radius: 6 }; // measured off whichever model is on
  private readonly rotorHub = new THREE.Vector3();
  private readonly vapourLight = new THREE.Color();
  private readonly white = new THREE.Color();
  /** The hot plume behind the engine, bent into the picture by the composer. */
  readonly exhaust = { from: new THREE.Vector3(), to: new THREE.Vector3(), heat: 0 };
  private readonly smoke: Smoke; // pooled smoke over every fire
  private readonly flames: FlameFront | null; // flames over the whole burning area; null = the simple ones per fire
  private readonly embers = new Embers(); // pooled per-fire sparks/embers (cinematic layer)
  private readonly ambientEmbers = new AmbientEmbers(); // subtle drifting amber motes around the camera
  private readonly audio = new HeliAudio(fxLevel('air')); // rotor drone, wind + scoop/drop/win SFX
  private readonly lakes: Lake[] = [];
  // C3: engine-agnostic fire sim (owns fire state as numbers) + a FIXED pool of fire
  // meshes synced to its active fires each frame (no runtime scene add/remove → no
  // shader recompiles, honoring the mobile-60fps invariant).
  private readonly fireSystem: FireSystem;
  private readonly fireMeshes: FireMesh[] = [];
  // C5 continuous burn: the live fire field packed into a DataTexture each frame, sampled by the
  // terrain (char + ember glow) and rasterized onto the radar (burn scar) — so the fire reads as
  // one advancing region, not ≤14 dots, and the ground it crosses chars + the minimap shades it.
  // Sized to the world's RECTANGULAR fire grid → built in the ctor after `this.world` exists (TDZ).
  private readonly fireField: FireFieldTexture;
  private erosion: ErosionField | null = null; // weathered terrain look; null = off
  /** How far the DRAWN ground sits from the real ground here (0 with erosion off). Visuals only. */
  private readonly drawOffset = (x: number, z: number): number => this.erosion?.offsetAt(x, z) ?? 0;
  /** 0..1 room for a tree here: none in the clearings, nor in the shallows along a river's drawn shoreline. */
  private readonly treeRoom = (x: number, z: number): number => treeRoom(this.world, x, z);
  private readonly heroFire = new HeroFireLights(this.scene); // B3: fixed pool of fire lights
  // C3 stakes: structures to defend (engine-agnostic state) + a fixed pool of meshes
  // synced to them each frame. Lose when every structure burns down.
  private readonly structures: Structures;
  // Burning-structure event tracking: edge-detect ignite/lost per structure for the radio callouts,
  // with a cooldown so a whole hamlet catching doesn't spam comms. (Indices align with structures.list.)
  private structIgniteTimer = 0;
  private readonly structBurnPrev: boolean[] = [];
  private readonly structDeadPrev: boolean[] = [];
  private readonly structFall: (() => void)[] = [];
  private readonly structureMeshes: StructureMesh[] = [];

  private water = 0;
  private dumping = false; // 'bambi' bucket: a one-tap dump is in progress (drains to empty)
  // --- Water-drop physical model (height → footprint, wind drift) ----------------------------------
  private readonly dropMarker: DropMarker; // predicted-impact ring (built in the ctor once scene exists)
  private readonly fireHeads: FireHeadMarkers; // hot chevrons on each fire's advancing head (where to drop)
  private bucketObstacleY = 0; // cached collision surface under the bucket (set in update) → drop AGL
  // Reused scratch for the resolved drop geometry (alloc-free): impact center, footprint, density, AGL.
  private readonly _drop = { cx: 0, cz: 0, radius: BUCKET3D.dropRadius, densityMul: 1, agl: 0, inBand: true };
  private dropActive = false; // a drop is currently pouring (drives the one-shot readout on release)
  // Per-drop tally (reused) → the post-drop Dispatch readout: cumulative heat removed, peak heat present,
  // and density-weighted litres so we can classify "Direct hit" / "Edge only" / "Too high" / "Missed".
  private readonly dropTally = { heatRemoved: 0, peakHeatPresent: 0, effSum: 0, litreSum: 0 };
  // Cold engine start: every mission begins shut down on the deck at base. The pilot HOLDS the START
  // dial to spool the rotor from rest to full; flight + the mission clock stay frozen until then.
  // `rotorRpm` scales the rotor visuals + the audio drone; `engineStarted` latches at full RPM.
  // Headless QA skips the ritual (engineStarted true, rpm 1, airborne at origin as before).
  private rotorRpm: number;
  private engineStarted: boolean;
  private won = false;
  private lost = false; // C3: every structure destroyed → mission failed (latches the sim off)
  private crashed = false; // airframe destroyed (a Game-level loss, any mission) — explosion has fired
  private crashCause: CrashCause | null = null; // why the wreck — picks the mayday copy
  /** The scenic bridges on this map (empty on maps without any / when BRIDGE.enabled is false). Public for QA via __game. */
  bridges: Bridge[] = [];
  // Per-bridge clean-pass tracking (indices align with `bridges`): are we under it, which side we
  // entered from, and the per-bridge cooldown until another clean pass can be acknowledged.
  private bridgePass: { under: boolean; enterU: number; cd: number }[] = [];
  /** Clean pass-throughs under any bridge this session (read by QA / future achievements). */
  bridgePasses = 0;
  private crashHold = Infinity; // s left to watch the wreck before the game moves on (set once it burns or goes under)
  private crash!: CrashScene; // the break-up: pieces, blast, burning wreck
  private crashYaw = 0; // heading the camera keeps while the helicopter spins under it
  private readonly crashEye = new THREE.Vector3(); // what the camera follows through a crash: the airframe, a beat late
  private airframeHitCd = 0; // cooldown (s) so one hard landing fires ONE damage warning, not a per-frame burst
  private bucketFull = false; // latched once a scoop tops off — one "bucket full" cue per fill, re-armed on release
  private finalScore = 0; // computed once when the mission ends (win or loss)
  // --- Score telemetry (feeds the reworked ScoreTally → missions/score.ts) ---------------------------
  // Accumulated over the run: drop precision (effective vs wasted pours), the worst conditions actually
  // faced (peak threat + peak fire load → dynamic hardship), and airframe-denting hard landings (a penalty).
  private scoreDrops = 0; // committed pours that released water
  private scoreDropsEffective = 0; // pours that knocked down meaningful heat (a "hit")
  private scoreDropsWasted = 0; // pours that missed or dispersed too high
  private peakThreat = 0; // worst structure threat survived, 0..1
  private peakFireLoad = 0; // most fires active at once
  private hardLandings = 0; // airframe-denting touchdowns
  private elapsed = 0; // total seconds, drives fire flicker
  private rippleTimer = 0; // throttles ripple-ring spawns while scooping/dropping
  // Reused HUD-radar buffers so the per-frame HUD payload allocates NO new arrays/objects for the
  // radar (the mobile-60fps no-per-frame-alloc invariant). `fireRadar` is a pooled {x,z} list refilled
  // in place and trimmed to the live fire count; `lakeRadar` is cached + invalidated once the deferred
  // lake build drains (pumpBuild), since lakes now stream in over the first frames.
  private readonly fireRadar: { x: number; z: number }[] = [];
  private lakeRadar: { x: number; z: number; r: number }[] | null = null;
  private washRippleTimer = 0; // throttles the downwash ripple rings under a low heli (C4)
  private sprayAccum = 0; // throttles drop-spray emission to SPRAY.emitInterval
  private netLeaking = false; // latest "pouring water" state (drop OR scrape-slop) → broadcast so peers spray
  private readonly skyLights: SkyLights; // what the smoke is lit by
  private readonly hotSpot = { x: 0, z: 0, y: 0, grass: 0 }; // where the next puff or spark leaves a fire (reused)
  private smokeAccum = 0; // throttles per-fire smoke puff bursts to SMOKE.emitInterval
  private emberAccum = 0; // throttles per-fire ember bursts to EMBERS.emitInterval
  private smokeVeil = 0; // C5: eased blinding-smoke veil opacity (camera-in-plume)
  // Reactive lens (GRADE.* reactive fields): exposure/flash/warm/vignette signals eased here each
  // frame; main.ts routes exposure to renderer.toneMappingExposure (ALL tiers) and the Composer
  // writes the rest as grade uniforms (med/high). The lens narrates: smoke dims, a douse flashes,
  // damage pulses the vignette, the escalating shift warms the grade.
  readonly lens: LensState = { exposure: 1, flash: 0, warmPush: 0, vignettePulse: 0 };
  private dropFlashFired = false; // one douse-confirm flash per pour (re-armed in beginDropTally)
  // Time-of-day arc (TOD_ARC): golden → ember-dusk over the shift, endless/living modes only.
  private readonly liveSky = makeLerpedSky(); // the reused lerp snapshot (zero per-frame alloc)
  // Every building, and in a city its bridges.
  private solids = new CitySolids({ buildings: [], decks: [] }, (x, z) => this.world.groundHeightAt(x, z));
  private city: Pick<CityData, 'buildings' | 'decks'> | null = null; // real buildings, less those that made way for our bases
  private homeFall: (() => void) | null = null; // the home hangar burned down
  private roofY: number | null = null; // the roof or bridge deck under the aircraft
  private readonly underPass: { from: { x: number; z: number } | null; rest: number } = { from: null, rest: 0 };
  private readonly realSky: PhysicalSky | null; // scattering sky; null = the simple gradient
  private readonly skyUniforms: Record<string, THREE.IUniform>; // the dome's live colour uniforms
  private readonly hemi: THREE.HemisphereLight; // kept for the per-frame atmosphere writes
  private readonly fill: number; // sky light, made up where the tier has no light probe
  private readonly treeViewDist: number; // per-tier forest cull radius (QUALITY.presets.treeViewDist)
  // B4 heat haze: a pooled list of the active fire crowns + heat, refreshed each frame and read
  // by the postfx HeatHaze pass (Composer.render). Pooled to maxActive so there's no per-frame
  // alloc; entries past `hazeCount` carry heat 0 and the pass skips them.
  readonly hazeSources: HazeSource[] = Array.from({ length: FIRE3D.maxActive }, () => ({
    x: 0,
    y: 0,
    z: 0,
    heat: 0,
  }));
  private hazeCount = 0;

  private readonly pilotName?: string; // callsign from onboarding (display only)
  private readonly mapId?: string; // selected map id (v1: nominal — one playable map)
  private readonly heliId?: string; // selected helicopter id (v1: nominal — one playable heli)
  private capacity: number; // this heli's bucket capacity (litres) — from HELI_CLASSES
  private fillRate: number; // this heli's scoop fill rate (litres/sec) — from HELI_CLASSES

  // --- Campaign layer -------------------------------------------------------
  private readonly mission: MissionDef;
  private readonly runtime: MissionRuntime; // objective/fail evaluation (engine-agnostic)
  private readonly director: MissionDirector; // reactive beats: comms / flare-ups / wind shifts
  private readonly fireBoundX: number; // valid-fire-site X half-extent (rect-aware; matches scenario seeding)
  private readonly fireBoundZ: number; // …and Z half-extent (= fireBoundX on square maps)
  private inBriefing = true; // pre-flight briefing card up → sim + clock paused until BEGIN
  private readonly coach: CoachDirector; // interactive first-flight tutorial (inert unless gated on)
  private coachShown = false; // the coach overlay has been surfaced this game
  private coachCompleted = false; // tutorial finished/skipped → stop driving the coach
  private payloadMode: 'water' | 'crew' | 'torch'; // CURRENT slung loadout (mutable: mixed missions re-rig at base)
  private rig: Rig = null; // free roam: what the job has hung on the aircraft (other modes leave it null and use the loadout)
  private cargo: ReturnType<typeof createCargoNet> | null = null;
  private stretcher: THREE.Group | null = null;
  private bucketAttached = true; // water missions: is the slung bucket rigged? DETACH jettisons it; a base re-rigs a fresh one
  private readonly loadouts: ('water' | 'crew' | 'torch')[]; // loadouts the pilot can re-rig between; >1 → swap enabled
  private loadoutIdx = 0; // index into `loadouts` of the current payload
  private readonly bucketType: 'bambi' | 'valve';
  private readonly crew?: CrewTransport; // crew land-and-board transport (crew payload missions)
  private backburn?: Backburn; // backburn control-line tracker (torch missions) — lit as you fly the line
  private readonly backburnMeshes: LandingZoneMesh[] = []; // control-line segment markers (parallel to backburn.views)
  private readonly lzMeshes: LandingZoneMesh[] = []; // landing-zone markers (parallel to crew zones)
  private readonly crewFigures: CrewFigures[] = []; // animated crew at each zone (parallel to crew zones)
  private readonly crewZones: CrewZone[] = []; // resolved world-space crew endpoints (refined to flat landing spots)
  private readonly scale: ReturnType<typeof sceneScale>;
  private readonly stature: { height: number; girth: number };
  private readonly landingPads: { x: number; z: number }[] = []; // where the flight floor eases to skids height (every base helipad + crew LZs)
  private readonly homeBeacons: { zone: LandingZoneMesh; x: number; z: number }[] = []; // green home columns to dim while the heli is parked on the pad
  private readonly fuelSim?: FuelSim; // range model — now universal (every mission unless `fuel:false`)
  private rtbWarned = false; // latched once Dispatch has called the low-fuel return-to-base (re-arms above the warn line)
  private lowFuelAlert: string | null = null; // persistent centred caption while on the reserve (cleared on refuel/shutdown)
  private fuelLost = false; // Game-level dry-tank loss (universal, not just `fuelOut` missions) — routes the fuel end-banner cause
  private slung: THREE.Group; // the mesh hanging on the longline (bucket or crew basket)
  private readonly heliHook: readonly [number, number]; // this airframe's cargo hook, see HELI_CLASSES
  private readonly cargoHook = createCargoHook(); // the hook itself, on the belly
  private slungAnchorY: number; // its swivel-head local Y (rope attach point)
  private readonly depotXZ: { x: number; z: number } | null; // HOME base/depot site (cold-start + crew base + radar anchor)
  private readonly baseSites: { x: number; z: number }[] = []; // ALL lakeside bases (home + forward refuel pads) — drives nearest-base refuel + RTB
  private readonly helipadXZ: { x: number; z: number; yaw: number } | null; // home cold-start landing pad (off the home depot)
  private firesInitial = 0; // active fire count captured once the scenario is seeded
  // ENDLESS free-for-all ("Open Skies"): the never-ending spawner + live score. Set from mission.endless.
  private readonly endless: boolean = false;
  private ffaSpawnTimer = 0; // seconds since the last ambient fire top-up (vs FFA.spawnEverySec)
  private ffaBoardTimer = 0; // seconds since the last shared-board score push (vs FFA.boardEverySec)
  private ffaScore = 0; // live cumulative free-for-all score (fires knocked down + accurate-drop bonus)
  private ffaLastDoused = 0; // doused count at the last frame — diff drives the per-douse "+N" points pop
  // LIVING PROVINCE (mission.living): the open-world dispatch-driven shift. Reuses the endless plumbing
  // (so `this.endless` is also true) but swaps the flat spawner for the ProvinceMode controller + a
  // shift/stakes outcome. `province` is null for FFA/campaign/daily; set when mission.living.
  private readonly living: boolean = false;
  private roam: RoamMode | null = null; // free roam (mission.roam): jobs, stunts, money
  private roamPanel: RoamPanel | null = null;
  private torch: ReturnType<typeof createTorch> | null = null;
  private fillAt: { x: number; y: number; z: number } | null = null; // the nearest water, while the bucket is empty
  private fillLook = 0;
  private others: OtherPilots | null = null; // the other helicopters, about their own work
  private otherCraft: OtherCraft | null = null;
  private readonly lead: Lead = { x: 0, y: 0, z: 0, velX: 0, velZ: 0, keep: [] }; // where we are and which places are ours, for them
  private sheen: Sheen | undefined;
  private jobScene: JobScene | null = null; // what stands at a fire job's stops, and the air tanker
  private pour: { x: number; z: number; agl: number; litres: number } | null = null; // water let go this frame, for the crew's tank
  private mops: { x: number; z: number; r: number; left: number }[] = []; // fires that ground crews are putting out
  private jobMarker: JobMarker | null = null;
  private ping: { x: number; y: number; z: number; near: boolean } | null = null; // the pilot's mark on the map
  private readonly pingLight = createLandingZone(false, parseInt(UI.ping.slice(1), 16), false);
  private province: ProvinceMode | null = null;
  private provBoardTimer = 0; // seconds since the last shared-board reputation push (vs PROVINCE.boardEverySec)
  private readonly provTownPins: TownPin[] = []; // reused each frame → no per-frame radar-pin allocation
  private provFlownMarked = false; // career.markFlown fired once per shift (first board push)
  private provShiftRecorded = false; // career.recordShift fired once per shift (at stand-down)
  private provShiftResult: ShiftResult | null = null; // the end-of-shift tally (cached once) → the SHIFT REPORT debrief
  // Open Skies live presence (Slice 3): the realtime transport + ghost-pilot view (both code-split,
  // lazily created when endless AND Supabase is configured; null otherwise → solo, no ghosts).
  private openSkies: OpenSkiesNet | null = null;
  private remotePilots: RemotePilots | null = null;
  // Solo session (the map-pick "fly alone" path): a private endless/province round — no live presence
  // (no ghost pilots) and no shared-board submit, so it never mixes with the live Open Skies world. Local
  // points (career wallet) still bank exactly the same.
  private solo = false;
  private ffaNetSendTimer = 0; // seconds since the last own-pose broadcast (vs 1/FFA.netSendHz)
  // Pending douse to broadcast (Open Skies): accumulate this window's released water at the latest impact
  // centre, then flush ONE event on the pose cadence so peers extinguish the same fire (released=0 → none owed).
  private readonly netDouse: DouseEvent = { cx: 0, cz: 0, radius: 0, released: 0, densityMul: 1 };
  // Set when a replayed peer douse mutates the fire field while we're frozen → force the next fire-field
  // repack so the terrain char/glow/scar doesn't lag the (correctly-vanishing) flame meshes.
  private fireFieldDirty = false;
  private ffaInvuln = 0; // post-respawn collision immunity (s) — can't be re-killed by a ship camping the pad
  private missionElapsed = 0; // seconds the mission has been active (stops on win/lose)
  private readonly end?: EndScreenHooks;

  constructor(
    container: HTMLElement,
    tier: QualityTier,
    mission: MissionDef,
    profile?: Profile,
    end?: EndScreenHooks,
    opts: { skipColdStart?: boolean; disableCoach?: boolean; onboarding?: boolean; solo?: boolean } = {},
  ) {
    this.mission = mission;
    this.solo = opts.solo ?? false; // map-pick solo round: no ghosts, no shared board (local points still bank)
    // Living Province onboarding (a brand-new pilot's first shift runs the reactive teaching arc instead of
    // the open dispatch schedule). main resolves this from career.onboarded (+ a ?onboard dogfood override),
    // and only ever sets it for `living` missions.
    const onboarding = opts.onboarding ?? false;
    // Interactive first-flight coach (control pulses): a new pilot's first Living Province shift — the
    // province is the front door now (the campaign retired), so it teaches the controls. Never under
    // headless QA — it would interfere with the verify:render scoop→drop autopilot.
    this.coach = new CoachDirector(!opts.disableCoach && !tutorialDone() && !!mission.living && onboarding);
    this.end = end;
    // Cold start (every mission) unless a headless QA boot opts out (?qa / ?autostart): then the
    // aircraft is already running and airborne at origin, so the existing autopilot/teleport flows
    // and screenshots work unchanged.
    this.engineStarted = opts.skipColdStart ?? false;
    this.rotorRpm = this.engineStarted ? 1 : 0;
    // Mixed missions list the loadouts the pilot can re-rig between (bucket↔crew) at the home base;
    // a normal mission omits `loadouts` → a single fixed loadout, exactly as before. `payload` is the
    // STARTING loadout; keep `payloadMode` derived from the cycle so the two never disagree.
    this.loadouts = mission.loadouts?.length ? mission.loadouts : [mission.payload ?? 'water'];
    const startIdx = this.loadouts.indexOf(mission.payload ?? this.loadouts[0]);
    this.loadoutIdx = startIdx >= 0 ? startIdx : 0;
    this.payloadMode = this.loadouts[this.loadoutIdx];
    this.bucketType = mission.bucket ?? (BUCKET3D.type as 'bambi' | 'valve');
    this.pilotName = profile?.name;
    this.mapId = profile?.mapId;
    this.heliId = profile?.heliId;
    // The selected airframe's class drives its feel (flight multipliers), payload (capacity/fill),
    // and durability (toughness). Unknown/undefined → the 205A-1 baseline. The flight sim + the
    // health sim take it now; capacity/fillRate replace the shared BUCKET3D constants below.
    const savings = mission.roam ? loadSavings() : null;
    const heliClass = savings ? fitted(resolveHeliClass(this.heliId), savings.parts) : resolveHeliClass(this.heliId);
    this.capacity = heliClass.capacity;
    this.fillRate = heliClass.fillRate;
    this.heliSim = new HelicopterSim(0, 0, heliClass);
    this.healthSim = new HealthSim(heliClass.toughness);
    const aspect = container.clientWidth / container.clientHeight;

    // Build the seeded world FIRST (every mesh/sim below reads from it), the mission wind,
    // and the wildlife that depends on the world. (These were field initializers; they move
    // into the ctor now that they take the per-mission seed / wind override.)
    // Grow the mission's MAP (its authored region, else the player's chosen map, else the default)
    // and lay any authored place-name pins over the seeded ones so briefings match the radar.
    const geo = getRegion(mission.map ?? this.mapId).geo;
    setRealScaleMap(!!geo?.mapKm);
    this.scale = sceneScale();
    this.stature = { height: this.scale.treeHeight, girth: this.scale.treeGirth };
    this.world = new World(mission.seed, { regionId: mission.map ?? this.mapId, pins: mission.places, homeBase: mission.homeBase });
    if (this.world.raster) this.landCrew = LandCrew.for(mission.seed, { regionId: mission.map ?? this.mapId, pins: mission.places, homeBase: mission.homeBase });
    // Bridge sites are resolved INSIDE World (after rivers, before roads) so the roads route over the decks
    // and the river VALLEYS are already shaped into the terrain. Read them here to build the meshes/colliders
    // below; empty off-SK / when disabled. (The deck-riding road draping uses these too — see roadSurfaceAt.)
    const bridgeSites = this.world.bridgeSites();
    this.wind = new Wind(mission.seed, mission.wind?.angle, mission.wind?.strengthScale ?? 1);
    this.fauna = new Fauna(this.scene, this.world, this.drawOffset);
    this.depotXZ = (() => {
      const base = this.world.getCommunity('base'); // 'base' = the HOME base (largest lake, cold-start)
      return base ? { x: base.x, z: base.z } : null;
    })();
    this.baseSites = this.world.bases().map((b) => ({ x: b.x, z: b.z })); // all four — refuel/repair points

    // Home cold-start helipad: a flat pad on cleared ground just off the home depot building (which sits
    // AT the home base XZ). Resolved first because the cold start (below) parks the airframe on it.
    this.helipadXZ = this.depotXZ ? this.findHelipadSpot(this.depotXZ, 0) : null;

    // Every base (home + the three forward refuel pads) gets a helipad you can set down on, registered in
    // `landingPads` so `landingFloorAt` eases the flight floor to skids height there (a real touchdown, not
    // a hover) and the forest clears its yard (via setClearings below — all bases are in `builtSites`).
    // The HOME base's depot building is a damageable Structure (built later); each FORWARD base gets a
    // decorative depot building HERE — scenery only, never a Structure, so it never pads a mission's
    // `protect` survivor count. (For a QA skip the heli stays airborne at origin; the pads are just scenery.)
    const buildings = fxLevel('buildings', tier.current.name);
    const bases = this.world.bases();
    const padGrades: { x: number; z: number; r: number; level: number }[] = [];
    const forwardDepots: { x: number; z: number; i: number }[] = [];
    const landmarks: THREE.Object3D[] = []; // things standing far out on a streamed map, hidden until their ground has loaded
    for (let i = 0; i < bases.length; i++) {
      const b = bases[i];
      const isHome = i === 0;
      const pad = isHome ? this.helipadXZ : this.findHelipadSpot({ x: b.x, z: b.z }, i * 1.7);
      if (!pad) continue;
      const padY = this.world.groundHeightAt(pad.x, pad.z); // the pad sits at — and grades the ground TO — this height
      const padMesh = (buildings !== 'off' && createRealPad(7, this.frame.uWind)) || createHelipad();
      padMesh.position.set(pad.x, padY, pad.z);
      this.scene.add(padMesh);
      landmarks.push(padMesh);
      this.landingPads.push({ x: pad.x, z: pad.z });
      padGrades.push({ x: pad.x, z: pad.z, r: HELIPAD.gradeRadius, level: padY });
      if (!isHome) forwardDepots.push({ x: b.x, z: b.z, i });
    }
    // Grade the terrain FLAT under every base pad BEFORE the terrain mesh builds (createTerrain, below), so each
    // slab sits flush on level ground — no hillside poking through the pad (the "cutoff"). Levels to the pad's own
    // height, so it barely perturbs the world. The pad Y sampled above already used the natural (pre-grade) value.
    this.world.setPadLevels(padGrades);
    // Forward-base depot buildings — placed AFTER the grade so they sit on the now-final ground (the pad grade
    // feathers out to a forward base's centre, so a pre-grade Y would float/sink the building).
    const forwardDepotMeshes: THREE.Object3D[] = [];
    for (const d of forwardDepots) {
      const depotMesh = createStructure('depot', 7000 + d.i, buildings); // decorative forward-base building (NOT a Structure)
      depotMesh.group.position.set(d.x, this.world.groundHeightAt(d.x, d.z), d.z);
      depotMesh.group.rotation.y = d.i * 1.7;
      this.scene.add(depotMesh.group);
      forwardDepotMeshes.push(depotMesh.group);
      landmarks.push(depotMesh.group);
    }

    // Crew landing pads (crew missions): resolve each crew endpoint to a flat dry landing spot — the
    // base endpoint snaps to the home helipad you cold-start on — then register them all in `landingPads`
    // so (a) `landingFloorAt` eases the flight floor down to skids height there (a real touchdown, not
    // a hover) and (b) the forest clears a NARROW patch around each (registered with setClearings
    // below). Resolved HERE, before the cold start queries `landingFloorAt` and before the forest builds.
    if (this.mission.zones?.length) {
      for (const z of this.resolveCrewZones()) {
        this.crewZones.push(z);
        this.landingPads.push({ x: z.x, z: z.z });
      }
    }

    const whole = getCity(this.world.regionId);
    // The bases are ours, not the data's: whatever really stands there gives way to the pad and hangar.
    const yards = [...this.landingPads, ...this.world.bases()];
    this.city = whole && { decks: whole.decks, buildings: whole.buildings.filter((b) => yards.every((p) => Math.hypot(b.x - p.x, b.z - p.z) > b.r + CITY.yard)) };
    if (this.city) this.solids = new CitySolids(this.city, (x, z) => Math.max(this.world.groundHeightAt(x, z), (this.world.waterLevelAt(x, z) ?? -Infinity) + CITY.pier));
    // Hangar and fuel tank of every base, before anyone is put in the air beside one.
    bases.forEach((b, i) => {
      const fall = this.solidBase(b.x, b.z, i * (i ? 1.7 : 1.3));
      if (i === 0) this.homeFall = fall;
    });

    // HOME beacon: a persistent green marker over the home helipad in EVERY mission, so "where's
    // home / the fuel pump" is always obvious from the air. Crew missions already render this via the
    // base crew zone (the always-lit `home` LandingZone), so only add a standalone one when no crew
    // zone sits on the pad — avoids a doubled beacon. Static (always `home` state), no per-frame cost.
    if (this.helipadXZ) {
      const p = this.helipadXZ;
      const crewAtHome = this.crewZones.some((z) => Math.hypot(z.x - p.x, z.z - p.z) < 4);
      if (!crewAtHome) {
        const home = createLandingZone(true, MISSIONS.zoneSmoke, false); // beacon-only: the concrete helipad IS the pad here
        home.group.position.set(p.x, this.world.groundHeightAt(p.x, p.z), p.z);
        this.scene.add(home.group);
        this.homeBeacons.push({ zone: home, x: p.x, z: p.z });
      }
    }

    // Cold start vs QA skip: in normal play we park the airframe shut-down ON the pad so the pilot
    // spools the rotors and lifts off from home, nose pointed out to open ground. Under ?qa/?autostart
    // (skipColdStart → engineStarted) we skip the ritual but still spawn airborne OVER HOME rather than
    // the world origin — an origin spawn read as "mid air in the middle of nowhere", with the home pad
    // and the crew LZs off in some random direction.
    if (this.helipadXZ) {
      const p = this.helipadXZ;
      // Open Skies: every pilot's pad is the same XZ, so scatter the AIRBORNE spawn around it (a ring slot
      // deterministic from this client's id — see ffaSpawnXZ) so ships/ghosts don't all stack on one spot.
      const s = this.mission.endless && this.engineStarted ? this.ffaSpawnXZ(p) : p;
      const floorY = this.landingFloorAt(s.x, s.z);
      if (this.engineStarted) this.heliSim.hoverAt(s.x, s.z, floorY);
      else this.heliSim.land(p.x, p.z, floorY);
      this.heliSim.yaw = p.yaw;
    }

    // POPULATED MAP (2026-06-05): every settlement is decorated below, so cleared yards + radar place-names line
    // up with real buildings everywhere — no phantom clearings, no town name floating over empty bush. Each
    // community carries a population `tier` (city / base / community) that sizes its cleared yard + its skyline.
    // The mission's structure plan still drives the DEFENDED hamlets (real, burnable cabins); those are excluded
    // from the decorative scatter so a town never doubles up (decoration doesn't burn).
    const structPlan = structurePlan(this.world, this.mission);
    const defended = new Set(structPlan.groups.map((g) => g.community)); // hamlets that get real (burnable) Structures
    const tierOf = (c: CommunitySite): SettlementTier => c.tier ?? (c.kind === 'base' ? 'base' : 'community');
    const settlements = this.world.communities.map((c) => {
      const tier = tierOf(c);
      return { name: c.name, x: c.x, z: c.z, tier, clearRadius: SETTLEMENT3D.tiers[tier].clearRadius, site: c };
    });
    // Radar place-names: every settlement (all now have buildings under them).
    const builtSites: { name: string; x: number; z: number }[] = settlements.map((s) => ({ name: s.name, x: s.x, z: s.z }));
    // Forest-clearing + dirt-yard per settlement, sized by tier (a city clears a wide pad, a hamlet a small one);
    // crew LZs get a NARROW cleared patch so the heli can set its skids down without the canopy in the way.
    // A landing LZ clears a WIDE patch (no trees beside the skids); a LOW-HOVER drill spot clears only a
    // TIGHT hole (`lowHoverClearRadius`) so the conifer ring stands close — drifting into it strikes the rotor.
    // Pop-up rescues (`addZone` beats) appear mid-mission but the forest is built once, so clear their spots now.
    const popUpZones = (this.mission.script ?? []).flatMap((b) => b.actions).flatMap((a) => (a.do === 'addZone' ? [this.settleCrewZone(resolveCrewZone(this.world, a.zone))] : []));
    const lzClearings = [...this.crewZones, ...popUpZones].map((z) => ({ x: z.x, z: z.z, radius: z.lowHover ? MISSIONS.lowHoverClearRadius : MISSIONS.lzClearRadius }));
    // Bridge decks and their tracks stay clear of trees too, so nothing grows up through the road.
    const tracks = this.world.raster ? [] : bridgeSites.flatMap(approachTracks); // baked maps have real roads over theirs
    const bridgeClearings = [
      ...tracks.flatMap((t) => t.pts),
      ...bridgeSites.flatMap((s) => [-36, -28, -20, 20, 28, 36].map((v) => ({ x: s.x + s.az * v, z: s.z - s.ax * v }))),
    ].map((p) => ({ x: p.x, z: p.z, radius: BRIDGE.track.clear }));
    const clearings = [...settlements.map((s) => ({ x: s.x, z: s.z, radius: s.clearRadius })), ...lzClearings, ...bridgeClearings];
    this.world.setClearings(clearings);

    // Atmosphere (B2): a gradient sky dome + aerial-perspective fog + sun/hemisphere
    // light, all configured from one time-of-day preset so they stay coherent (fog
    // fades distant hills into the sky's horizon band; the sun glows in the dome).
    const hemi = new THREE.HemisphereLight();
    this.hemi = hemi; // kept: the time-of-day arc re-writes the hemisphere per frame
    this.scene.add(hemi);
    this.sun = new THREE.DirectionalLight();
    this.sun.castShadow = true;
    const shadowRes = tier.current.shadowMapSize; // quality-tier driven (load-time)
    this.sun.shadow.mapSize.set(shadowRes, shadowRes);
    const cam = this.sun.shadow.camera;
    cam.near = 1;
    cam.far = 400;
    cam.left = -90;
    cam.right = 90;
    cam.top = 90;
    cam.bottom = -90;
    this.scene.add(this.sun);
    this.scene.add(this.sun.target); // shadow follows the heli via this target
    // Per-mission time of day (default golden hour). The preset carries the sun's elevation/
    // azimuth too, so dawn rakes low, noon sits overhead — cache the world offset once.
    const sky = SKY_PRESETS[mission.timeOfDay ?? 'golden'];
    this.sunOffset.copy(sky.sunDir).multiplyScalar(SUN_DISTANCE);
    this.wide = !!this.world.raster;
    useMountainAir(this.wide);
    if (this.wide) this.heliSim.ceiling = MOUNTAIN.ceiling;
    this.fill = tier.current.fill;
    applyAtmosphere(this.scene, this.sun, hemi, sky);
    this.fillShadows();
    this.farFog();
    const skyLevel = fxLevel('sky', tier.current.name);
    this.realSky = skyLevel === 'off' ? null : new PhysicalSky(this.frame, sky.sunDir, skyLevel, this.world.city || mission.roam ? CITY.smoke : undefined);
    this.skyDome = this.realSky?.mesh ?? createSkyDome(this.frame, sky);
    this.scene.add(this.skyDome); // follows the camera each frame (see update)
    // The dome's colour uniforms, kept LIVE so the time-of-day arc can write them per frame
    // (they were baked once at creation; grabbing the refs costs nothing and recompiles nothing).
    this.skyUniforms = ((this.skyDome as THREE.Mesh).material as THREE.ShaderMaterial).uniforms;
    this.treeViewDist = this.wide ? MOUNTAIN.forestReach[tier.current.name] : tier.current.treeViewDist; // per-tier forest cull radius for every tree field

    // C5 fire field DataTexture — sized to the world's rectangular fire grid (square map = 160², the
    // legacy 2100u mapping byte-identical). Built HERE (not as a field initializer) so `this.world`
    // already exists; FireSystem resolves the SAME grid from world.sizeX/sizeZ below, so they agree.
    const forestDensityMul = tier.current.name === 'low' ? 1 : FOREST.densityMul;
    const spawn = this.helipadXZ ?? { x: 0, z: 0 }; // the forest fills AROUND where the heli starts
    const nearR = FOREST.nearRadius;
    const raster = this.world.raster; // a real-distance map: its land, trees and town load around the helicopter
    const fullGrid = fireGridFor(this.world.sizeX, this.world.sizeZ);
    const win = STREAMED.fireWindow;
    const fireGrid = raster ? { nx: win, nz: win, cellSize: fullGrid.cellSize, halfX: (win * fullGrid.cellSize) / 2, halfZ: (win * fullGrid.cellSize) / 2 } : fullGrid;
    this.fireField = new FireFieldTexture(
      fireGrid.nx,
      fireGrid.nz,
      -fireGrid.halfX,
      -fireGrid.halfZ,
      fireGrid.nx * fireGrid.cellSize,
      fireGrid.nz * fireGrid.cellSize,
    );

    // Terrain (vertices displaced from the World heightfield, basins carved in) +
    // lake discs (each sits at the World's flat water level, inside its bowl) + forest.
    // Weathering (render-only, see world/erosion.ts): built AFTER the pads, clearings and roads are final so
    // it can leave them alone. Everything DRAWN on the ground adds `drawOffset`; no sim ever does.
    const erosionLevel = fxLevel('erosion', tier.current.name);
    const segmentsMul = erosionLevel === 'off' ? 1 : EROSION[erosionLevel].segmentsMul;
    if (erosionLevel !== 'off' && !raster) this.erosion = buildErosion(this.world, mission.seed, erosionLevel);
    for (const m of forwardDepotMeshes) m.position.y += this.drawOffset(m.position.x, m.position.z); // seat on the DRAWN ground
    const groundLevel = fxLevel('ground', tier.current.name);
    const ground = groundLevel === 'off' ? undefined : createGroundSurface(raster ? { sizeX: raster.half * 2, sizeZ: raster.half * 2 } : this.world, groundLevel, this.treeViewDist);
    this.treeline = ground?.treeline ?? null;
    const fireLevel = fxLevel('fire', tier.current.name);
    this.smoke = fireLevel === 'off' ? new SmokePlume(this.frame) : new SmokeColumns(this.frame, fireLevel);
    this.skyLights = { sun: this.sun, sky: hemi };
    this.flames = fireLevel === 'off' ? null : new FlameFront(this.frame, fireLevel, (x, z) => (this.world.isOverWater(x, z) ? null : this.world.groundHeightAt(x, z) + this.drawOffset(x, z)));
    if (fireLevel !== 'off') this.heroFire.gain = FLAMES.groundLight;
    const burn = {
      tex: this.fireField.texture,
      minX: this.fireField.worldMinX,
      minZ: this.fireField.worldMinZ,
      sizeX: this.fireField.worldSizeX,
      sizeZ: this.fireField.worldSizeZ,
      coals: fireLevel === 'off' ? undefined : smokeSheets(fireLevel === 'high' ? 80 : 56).wisp,
      min: this.fireField.min,
    };
    const grain = tier.current.name !== 'low'; // real PBR ground grain on med/high; low stays fully procedural
    const terrain = raster ? null : createTerrain(this.world, Math.round(tier.current.terrainSegments * segmentsMul), this.frame, burn, grain, this.erosion ?? undefined, ground);
    if (terrain) this.scene.add(terrain.mesh);
    // LOAD-PERF: the heavy per-vertex BIOME colour pass is streamed off the boot critical path (the mesh
    // ships at frame 1 with a flat neutral fallback colour; the real biome colours fill in over the next
    // few frames under the cold-start spool). Queued FIRST so the ground colours in before the cosmetic
    // lake/river/road discs. Geometry + normals are already final and synchronous, so the ground is solid
    // and correctly shaped immediately — only the colour is deferred (like the lakes/forest below).
    if (terrain) this.deferredBuild.push((budgetMs) => terrain.colorStep(budgetMs));

    // One shared animated water material across every lake (B1), wired to the shared
    // FrameContext (time/wind) + ripple pool. Disc tessellation scales with the tier.
    const waterMat = createWaterMaterial(this.frame, this.ripples, this.realSky ?? undefined, !!this.world.raster);
    const waterSegments = tier.current.waterSegments;
    // DEFERRED (one closure per lake) — ~58 tessellated discs, each sampling the shoreline, were a big
    // chunk of the boot freeze. Streamed in a few per frame after first frame. Scooping is unaffected
    // (it reads World.waterLevelAt, not the lake MESH), so a not-yet-built lake disc is purely cosmetic.
    if (raster) {
      // The same mix as the one-piece maps, packed closer.
      const tries = (n: number): number => (STREAMED.treeDensity * n * forestDensityMul) / 360000;
      this.plan = { spawn, nearR, leafy: this.world.hasSnow ? MOUNTAIN.leafy : FOREST.leafy, stature: this.stature, tries: { spruce: tries(FOREST.baseCandidates) * MOUNTAIN.forest, leafy: tries(2800), snag: tries(950) / forestDensityMul } };
      this.landCrew!.lay(padGrades, clearings, this.plan);
      ground?.shade.canopy((x, z) => raster.trees(x, z) * this.world.clearingFactor(x, z) * (1 - this.world.prairieAt(x, z)));
      const extent = { sizeX: raster.half * 2, sizeZ: raster.half * 2, hasSnow: this.world.hasSnow, mountains: this.wide, paved: !!this.world.city };
      const groundMat = createTerrainMaterial(extent, this.frame, burn, grain, undefined, ground);
      const land = createStreamedGround(this.world, this.scene, groundMat, waterMat, nearShape, (cx, cz, lod, done) => this.landCrew!.send({ what: 'near', cx, cz, lod }, done));
      const city = this.city;
      const town = createSurveyedTown(this.world, this.scene, buildings, [...this.landingPads, ...bases].map((p) => ({ x: p.x, z: p.z, r: SETTLEMENT3D.padClear })), this.solids);
      const eye = (): { x: number; z: number } => this.chase?.camera.position ?? this.heliSim.position;
      this.streamers.push((ms) => land.update(eye().x, eye().z, ms), (ms) => town.update(eye().x, eye().z, ms));
      land.update(this.heliSim.position.x, this.heliSim.position.z, 120); // the ground under the first frame
      this.nearby.push({ stream: land, first: STREAMED.firstLook });
      if (this.wide) {
        // Beyond the near ground: every ridge out to the horizon, in tiles four times the size.
        const hole = { value: 0 };
        const farGround = beyond(createTerrainMaterial(extent, this.frame, undefined, grain, undefined, ground), hole);
        const farWater = beyond(createWaterMaterial(this.frame, this.ripples, this.realSky ?? undefined, !!this.world.raster), hole);
        const ridges = createStreamedGround(this.world, this.scene, farGround, farWater, farShape, (cx, cz, lod, done) => this.landCrew!.send({ what: 'far', cx, cz, lod }, done));
        this.nearby.push({ stream: ridges, first: STREAMED.firstRidges });
        const nearEnd = STREAMED.groundLods[STREAMED.groundLods.length - 1].within;
        this.streamers.push((ms) => {
          const done = ridges.update(eye().x, eye().z, ms);
          hole.value = Math.max(0, Math.min(nearEnd, land.filled) - 40);
          return done;
        });
        this.deferredBuild.push(this.streamers[2]);
      }
      const [loadLand, loadTown] = this.streamers;
      if (city) {
        const blocks = createCity(this.world, city, this.solids, this.scene, this.frame);
        this.nearby.push({ stream: blocks, first: STREAMED.firstLook });
        this.streamers.push((ms) => blocks.update(eye().x, eye().z, ms));
        this.deferredBuild.push(this.streamers[this.streamers.length - 1]);
      }
      if (city || mission.roam) this.traffic = createCityTraffic(this.world, city ?? { buildings: [], decks: [] }, this.scene, this.frame, CITY.traffic.cars[tier.current.name]);
      this.deferredBuild.push(loadLand, () => {
        for (const o of landmarks) o.visible = true;
        return true;
      }, loadTown);
    }
    for (const l of raster ? [] : this.world.lakes) {
      this.deferredBuild.push(() => {
        this.lakes.push(
          new Lake(this.scene, l.x, l.z, l.r, l.waterLevel, waterSegments, (phi) => this.world.lakeRadius(l, phi), (x, z) => this.world.groundHeightAt(x, z), waterMat),
        );
        return true;
      });
    }

    // Streams / mini rivers (A4): a water ribbon per stream, sharing the same animated
    // material as the lakes. You can scoop from them too (World.waterLevelAt generalizes). DEFERRED.
    for (const r of this.world.rivers) {
      this.deferredBuild.push(() => {
        this.scene.add(createRiverMesh(r, (x, z) => this.world.groundHeightAt(x, z), waterMat));
        return true;
      });
    }

    // Cleared yards (A5 polish): a packed-dirt clearing draped under each settlement, sharing
    // one transparent vertex-coloured material. Drawn before the roads/buildings (renderOrder
    // -1) so those layer cleanly on top; the forest already thinned here via clearingFactor.
    const yardMat = createYardMaterial();
    for (const s of raster ? [] : settlements) {
      this.deferredBuild.push(() => {
        this.scene.add(createYardPatch(s.x, s.z, (x, z) => this.world.groundHeightAt(x, z), yardMat, s.clearRadius)); // DEFERRED
        return true;
      });
    }
    // Decorative skyline / cabins POPULATING every settlement (cities dense, bases medium, communities sparse).
    // Pure scenery off a LOCAL seed (never world.rng) → determinism + the verifier are untouched. A defended
    // hamlet is skipped (its real, burnable Structures stand there instead). Each is merged to ≈1 draw call,
    // deferred, and candidates avoid the landing pads / crew LZs so you can still set down at a base.
    if (SETTLEMENT3D.enabled && !raster) {
      const settleMat = createSettlementMaterial();
      const avoid: { x: number; z: number; r: number }[] = this.landingPads.map((p) => ({ x: p.x, z: p.z, r: SETTLEMENT3D.padClear }));
      avoid.push(...bridgeClearings.map((p) => ({ x: p.x, z: p.z, r: p.radius })));
      for (const s of settlements) {
        if (defended.has(s.site)) continue;
        // A base always keeps its depot/pad clear at the centre, even when it's rendered city-tier (Prince Albert).
        const innerHole = s.site.kind === 'base' ? Math.max(SETTLEMENT3D.tiers[s.tier].innerHole, SETTLEMENT3D.baseInnerHole) : SETTLEMENT3D.tiers[s.tier].innerHole;
        const seed = (Math.floor(s.x) * 73856093) ^ (Math.floor(s.z) * 19349663); // deterministic, off world.rng
        this.deferredBuild.push(() => {
          const g = createSettlement(
            { x: s.x, z: s.z, tier: s.tier, groundAt: (x, z) => this.world.groundHeightAt(x, z) + this.drawOffset(x, z), isWater: (x, z) => this.world.isOverWater(x, z), seed, innerHole, avoid, level: buildings, solids: this.solids },
            settleMat,
          );
          if (g) this.scene.add(g);
          if (g?.userData.sites) ground?.shade.wear(yardWear(g.userData.sites, s));
          return true;
        });
        if (buildings !== 'off' && this.world.prairieAt(s.x, s.z) > 0.6) {
          this.deferredBuild.push(() => {
            const g = createElevator(this.world, s, avoid, this.drawOffset, undefined, this.solids);
            if (g) {
              this.scene.add(g);
              ground?.shade.wear(g.userData.sites.map((p: { x: number; z: number }) => ({ ...p, radius: 13 })));
            }
            return true;
          });
        }
      }
    }

    // Baked towns come with their own streets and houses (surveyedTown), so only the elevator is added, at their edge.
    for (const s of raster && buildings !== 'off' ? settlements : []) {
      if (this.world.prairieAt(s.x, s.z) <= 0.6) continue;
      this.deferredBuild.push(() => {
        const houses = raster!.buildings.filter(([x, z]) => Math.hypot(x - s.x, z - s.z) < 560).map(([x, z, len]) => ({ x, z, r: len / 2 + 4 }));
        const g = createElevator(this.world, s, [...houses, ...bridgeSites.map((b) => ({ x: b.x, z: b.z, r: 90 }))], this.drawOffset, [70, 540], this.solids);
        if (g) this.scene.add(g);
        return true;
      });
    }

    // Highways (A5): draped GRAVEL ribbons linking the communities. The deck DRAPES on the
    // terrain (ground+lift), riding a low causeway over any water it crosses — it does not
    // carve the World heightfield, so flight/scoop are unaffected. One shared vertex-coloured
    // material for all roads (the per-vertex gravel speckle lives in the geometry → no
    // per-road state, no recompiles).
    const gravelMat = new THREE.MeshStandardMaterial({
      color: ROADS.gravelColor,
      roughness: 1,
      metalness: 0,
      vertexColors: true,
    });
    // Road draping height. Over a BRIDGE deck the road rides the deck TOP — so the carriageway crosses the span
    // (fly-under tunnel still open below, arch below); over other water it's a low causeway; on land it
    // hugs the ground. The deck footprint is the bridge's local (along-flow × across-span) box, grown by
    // deckRideMargin so the ribbon fully sits on it (roads were snapped to cross AT each bridge in World).
    const roadSurfaceAt = (x: number, z: number): number => {
      const deck = deckTopAt(bridgeSites, x, z);
      if (deck !== null) return deck;
      const wl = this.world.waterLevelAt(x, z);
      return wl !== null ? wl + ROADS.bridgeLift : this.world.groundHeightAt(x, z) + ROADS.lift;
    };
    for (const rd of raster ? [] : this.world.roads) {
      this.deferredBuild.push(() => {
        this.scene.add(createRoadMesh(rd, roadSurfaceAt, gravelMat)); // DEFERRED
        return true;
      });
    }

    // The gravel track off each end of a bridge: level with the deck where they meet, sinking into the ground where it
    // gives out. Render-only, like the bridge itself.
    const trackMat = new THREE.MeshStandardMaterial({ roughness: 1, vertexColors: true });
    for (const t of tracks) {
      ground?.shade.wear(t.pts.map((p) => ({ x: p.x, z: p.z, radius: 4.5 })));
      const end = t.pts[t.pts.length - 1];
      this.scene.add(createRoadMesh(t, (x, z) => this.world.groundHeightAt(x, z) + this.drawOffset(x, z) + 0.15 - Math.max(0, 1 - Math.hypot(x - end.x, z - end.z) / 14), trackMat));
    }

    // Forest scattered by BIOME (A2): each candidate is accepted with the biome's tree density and
    // tinted by biome. This is the HEAVIEST build (the whole "forest" boot phase), so it's DEFERRED —
    // streamed chunk-by-chunk a few ms/frame after the first frame (under the cold-start spool) via the
    // stepper below. It runs on its OWN seeded rng stream (not world.rng): the candidate scatter spans
    // several frames, which would otherwise interleave with the FireSystem's gameplay draws on the shared
    // world.rng and break determinism — an independent stream (like the groves/snags) makes deferral safe.
    // Same seed → same forest. (Decoupling also removes the world.rng tier-divergence flagged for co-op.)
    // Real CC0 leaf-litter detail blended into every canopy (TREE_TEX) — loaded once, module-cached + shared.
    const leaf: LeafDetail | undefined = TREE_TEX.enabled
      ? { tex: loadAlbedo(TREE_TEX.leaves), strength: TREE_TEX.leafStrength, repeat: TREE_TEX.leafRepeat }
      : undefined;
    const swayFoliage = (field: TreeField): void => {
      const fol = field.object.getObjectByName('TreeFoliage') as THREE.Mesh | null;
      if (fol) applyFoliageSway(fol.material as THREE.Material, this.frame, leaf); // B6 wind sway + leaf detail
    };

    // --- Near-spawn conifer patch (SYNCHRONOUS — present at the FIRST frame) -------------------------
    // The full forest below is DEFERRED (streams over the spool), so without this the pad would start
    // treeless. Build a small disc of conifers AROUND the spawn now (cheap vs the whole map) so cone trees
    // are already standing as the rotors spool. Built around the origin then shifted onto the spawn; the
    // full forest fades to 0 inside `nearR` so they don't double up. Static (not burnable/culled) — it's the
    // defended home pad and it's always under the camera.
    const fullDensity = this.plan?.tries.spruce ?? Math.round(FOREST.baseCandidates * forestDensityMul * (this.world.sizeX / 600) * (this.world.sizeZ / 600)) / (this.world.sizeX * this.world.sizeZ);
    const treeLevel = fxLevel('trees', tier.current.name);
    const conifer = treeLevel === 'off' ? undefined : spruceSpecies(treeLevel); // undefined → the solid cone tree
    const nearPatch = createTreeField({
      species: conifer,
      candidates: Math.round(fullDensity * (2 * nearR) * (2 * nearR)), // box of candidates; radial cutoff below → disc
      size: 2 * nearR,
      heightAt: (x, z) => this.world.groundHeightAt(spawn.x + x, spawn.z + z), // local → world = spawn + local
      drawOffsetAt: (x, z) => this.drawOffset(spawn.x + x, spawn.z + z),
      sample: (x, z) => {
        if (x * x + z * z > nearR * nearR) return { treeDensity: 0, treeTint: [0, 0, 0] }; // radial cutoff → a disc
        const wx = spawn.x + x;
        const wz = spawn.z + z;
        const s = this.world.biomes.sample(wx, wz);
        return { treeDensity: s.treeDensity * this.treeRoom(wx, wz) * this.world.authoredFoliageMul(wx, wz) * prairieTrees(this.world, wx, wz, 'spruce') * wild(this.world, wx, wz), treeTint: s.treeTint };
      },
      rng: speciesRng(WORLD3D.seed ^ 0x1a2b3c4d),
      burnable: false,
      stature: this.stature,
      viewDist: this.treeViewDist,
    });
    nearPatch.object.position.set(spawn.x, 0, spawn.z); // shift the origin-built patch onto the spawn
    this.scene.add(nearPatch.object);
    this.forestNear = nearPatch;
    swayFoliage(nearPatch);
    const nearColliders = nearPatch.colliders.map((c) => ({ ...c, x: c.x + spawn.x, z: c.z + spawn.z })); // → world XZ

    // --- Low-hover tree rings: a deliberate WALL of timber circling each drill clearing -------------------
    // The forest only THINS at these spots (clearingFactor over lowHoverClearRadius); this lays a dense,
    // deterministic conifer ring in that cleared annulus so the spot reads as a real hole with a clean
    // cutout to drop into. The ring's canopy colliders go into Obstacles below, so drifting into the wall
    // strikes the rotor — the wall is the hazard the drill trains against. Built SYNCHRONOUSLY (a handful of
    // small fields) so the walls stand from frame 1, like the near patch. Each ring gets its OWN seeded
    // stream keyed off the spot so its layout is deterministic and independent of the forest scatter.
    const ringColliders: typeof nearColliders = [];
    for (const z of this.crewZones) {
      if (!z.lowHover) continue;
      const ring = createTreeRing({
        species: conifer,
        stature: this.stature,
        cx: z.x,
        cz: z.z,
        heightAt: (x, zz) => this.world.groundHeightAt(x, zz),
        sample: (x, zz) => this.world.biomes.sample(x, zz),
        rng: speciesRng(WORLD3D.seed ^ (0x4ee9 + (Math.round(z.x) * 73856093) ^ (Math.round(z.z) * 19349663))),
      });
      this.scene.add(ring.object);
      swayFoliage(ring);
      this.hoverRings.push(ring);
      ringColliders.push(...ring.colliders);
    }

    // --- The full forest (DEFERRED, own rng) — fades to 0 inside the near patch so they don't overlap ----
    // Collision is live from frame 1 for the near patch + the hover-drill tree rings; the full forest joins
    // when it finishes (or, on a real-distance map, tile by tile as it is planted).
    this.obstacles = new Obstacles(this.world, [...nearColliders, ...ringColliders]);
    const planted = raster && this.streamTrees('spruce', conifer ?? defaultConiferSpecies(), 0x6f1bbcdd, leaf);
    if (planted) this.nearby.push({ stream: planted, first: STREAMED.firstTrees });
    const forest = planted || createTreeField({
      heightAt: (x, z) => this.world.groundHeightAt(x, z),
      drawOffsetAt: this.drawOffset,
      sample: (x, z) => {
        const s = this.world.biomes.sample(x, z);
        // clearingFactor thins trees in settlement yards/LZs; authoredFoliageMul is the map editor's brush.
        const t = Math.min(1, Math.max(0, (Math.hypot(x - spawn.x, z - spawn.z) - nearR) / 90));
        const nearFade = t * t * (3 - 2 * t); // 0 inside nearR (the near patch owns it) → 1 just past it
        return { treeDensity: s.treeDensity * this.treeRoom(x, z) * this.world.authoredFoliageMul(x, z) * prairieTrees(this.world, x, z, 'spruce') * nearFade, treeTint: s.treeTint };
      },
      burnable: true, // C5: conifers ignite + char + collapse when the fire field reaches them
      stature: this.stature,
      viewDist: this.treeViewDist, // med/high reach the forest toward the fog (the bare-hills fix)
      species: conifer,
      candidates: Math.round(FOREST.baseCandidates * forestDensityMul * (this.world.sizeX / 600) * (this.world.sizeZ / 600)),
      size: this.world.sizeX,
      sizeZ: this.world.sizeZ,
      rng: speciesRng(WORLD3D.seed ^ 0x6f1bbcdd), // own stream → safe to scatter across deferred frames
      deferred: true, // stream the candidate scatter + per-chunk meshing via buildStep (pumped in main.ts)
    });
    this.forest = forest;
    if (!planted) this.scene.add(forest.object); // present but EMPTY now — fills as the deferred stepper runs
    if (planted) this.deferredBuild.push((budgetMs) => planted.update(this.heliSim.position.x, this.heliSim.position.z, budgetMs));
    else ground?.shade.trees([...nearColliders, ...ringColliders]);
    if (!planted) this.deferredBuild.push((budgetMs) => {
      const done = forest.buildStep!(budgetMs);
      if (done) {
        this.obstacles.add(forest.colliders); // full canopy collision now live
        swayFoliage(forest);
        ground?.shade.trees(forest.colliders);
      }
      return done;
    });

    // The bridge meshes + colliders, built from the sites resolved above (their valleys are already
    // shaped into the terrain). Empty off-SK / when disabled, so this self-skips.
    for (const site of bridgeSites) {
      const bridge = createBridge(site, buildings);
      this.scene.add(bridge.group);
      this.bridges.push(bridge);
      this.bridgePass.push({ under: false, enterU: 0, cd: 0 });
      landmarks.push(bridge.group);
    }
    // Until the land finishes loading, a distant bridge or pad would hang in the sky.
    if (raster) {
      const from = this.heliSim.position;
      for (const o of landmarks) o.visible = Math.hypot(o.position.x - from.x, o.position.z - from.z) < STREAMED.groundLods[0].within;
    }

    // Mixed-forest variety (deciduous accents + burnt snags) is built one tick after the first
    // frame paints — see buildAccentFoliage. Each is seeded off its OWN stream, so deferring it
    // doesn't perturb the conifer/fire layout, and it's not a collider, so nothing gameplay-side
    // waits on it. `forestDensityMul` is captured for the deferred closure. The sim is frozen on
    // the briefing/cold-start deck while they pop in (a frame or two later), so it's invisible.
    if (this.accentFoliageTimer) clearTimeout(this.accentFoliageTimer); // drop any pending deferred build first
    this.accentFoliageTimer = setTimeout(() => {
      this.accentFoliageTimer = null;
      this.buildAccentFoliage(forestDensityMul, leaf, tier.current.name);
    }, 0);

    // C3 fire sim: World fields injected as callbacks (so the sim never imports
    // World). A fixed pool of fire meshes (size maxActive) is built once and synced
    // to the sim's active fires each frame — fires never add/remove scene objects.
    // Valid-fire-site half-extents — per axis so random fires stay inside the true-shape rectangle (on a
    // square map both = WORLD3D.size/2 − 40, so seeding is byte-identical). Captured for the director beats too.
    this.fireBoundX = this.world.sizeX / 2 - 40;
    this.fireBoundZ = this.world.sizeZ / 2 - 40;
    this.fireSystem = new FireSystem(
      {
        rng: this.world.rng,
        groundHeightAt: (x, z) => this.world.groundHeightAt(x, z),
        isOverWater: (x, z) => this.world.isOverWater(x, z),
        fuelAt: (x, z) => this.world.placement.fuelAt(x, z),
        grassAt: (x, z) => grassAt(this.world, x, z),
        pickSite: (minFromOrigin) => this.world.placement.fireSite(this.world.rng, this.fireBoundX, minFromOrigin, this.fireBoundZ),
        sizeX: this.world.sizeX, // rectangular fire grid (square map → WORLD3D.size, byte-identical)
        sizeZ: this.world.sizeZ,
      },
      {
        spreadScale: this.mission.fire?.spreadScale, // per-mission spread pacing (FIRE3D baseline × this)
        spotScale: this.mission.fire?.spotScale, // throttle ember-spotting WITHOUT slowing the front (solo balance)
        maxActive: this.mission.fire?.maxActive, // cap simultaneous fires below the pool (solo ceiling)
        containAfter: this.mission.fire?.containAfter, // "tide turns": after N fires out, stop spotting + slow creep (completability)
      },
    );
    for (let i = 0; i < FIRE3D.maxActive; i++) {
      const m = createFire();
      m.light.visible = false; // perf: many dynamic lights force recompiles (see meshes/fire.ts)
      m.group.visible = false;
      this.scene.add(m.group);
      this.fireMeshes.push(m);
    }
    // Seed the mission's fires at their chosen sites/sizes (vs the random sandbox seeding) via
    // the shared scenario resolver, then capture the active count as the "initial fires" baseline.
    // EXCEPT a Living Province ONBOARDING shift starts on a clean slate: the teaching arc ignites the
    // first fire itself, so the def's 2 opening bush fires are skipped — otherwise an off-script douse of
    // an opener would prematurely advance the lesson narration (the arc paces on cumulative douses).
    if (!(this.mission.living && onboarding)) {
      seedFires(this.world, this.fireSystem, this.mission, { vx: this.wind.vx, vz: this.wind.vz }, this.fireBoundX, this.fireBoundZ);
    }
    this.firesInitial = this.fireSystem.activeCount;

    // C3 stakes: cabins + lakeside depot. The mission drives placement explicitly (which
    // hamlets to defend), falling back to a depot-only plan so the base always exists (it's
    // the refuel point + crew base + radar anchor).
    this.structures = new Structures({
      groundHeightAt: (x, z) => this.world.groundHeightAt(x, z),
      isOverWater: (x, z) => this.world.isOverWater(x, z),
      pickSite: (minFromOrigin) => this.world.placement.fireSite(this.world.rng, this.fireBoundX, minFromOrigin, this.fireBoundZ),
      lakes: this.world.lakes.map((l) => ({ x: l.x, z: l.z, r: l.r })),
      rng: this.world.rng,
      communities: this.world.communities,
      plan: structPlan,
      pads: this.landingPads,
    });
    this.structures.list.forEach((s, i) => {
      const m = createStructure(s.kind, s.id + 1, buildings); // +1 so id 0 still seeds varied geometry
      const fall = s.kind === 'depot' ? this.homeFall : this.solidCabin(s.x, s.z, i * 1.3);
      if (fall) this.structFall[i] = fall;
      m.group.position.set(s.x, s.y + this.drawOffset(s.x, s.z), s.z); // seat on the DRAWN ground
      m.group.rotation.y = i * 1.3; // deterministic per-index yaw for variety
      this.scene.add(m.group);
      this.structureMeshes.push(m);
    });
    if (buildings !== 'off') {
      const homes = this.structures.list.filter((s) => s.kind !== 'depot');
      for (const c of this.world.communities) {
        const near = homes.filter((s) => Math.hypot(s.x - c.x, s.z - c.z) < 40);
        if (near.length) ground?.shade.wear(yardWear(near, c));
      }
    }

    // Authored decorative buildings (map editor): pure scenery dropped on the terrain — NOT pushed into
    // structureMeshes (that array is index-paired with sim/Structures; a mismatch would crash the damage
    // loop) and never a Structure, so they never burn-count or affect win/lose. Empty when none are painted.
    this.world.authoredBuildings.forEach((b, i) => {
      const m = createStructure(b.kind, 9000 + i, buildings);
      m.group.position.set(b.x, this.world.groundHeightAt(b.x, b.z) + this.drawOffset(b.x, b.z), b.z);
      m.group.rotation.y = (b.rotationDeg * Math.PI) / 180;
      if (b.kind === 'depot') this.solidBase(b.x, b.z, m.group.rotation.y);
      else this.solidCabin(b.x, b.z, m.group.rotation.y);
      this.scene.add(m.group);
    });

    // Dock (A5 polish): a jetty off EACH lakeside base, reaching out over its lake — sells every base
    // as a real waterfront refuel stop (and a scoop source on hand). Built once per base.
    for (const b of this.world.bases()) this.addBaseDock(b, buildings);

    // Helicopter + the bucket slung beneath it on a rope. The selected model (if any)
    // swaps in behind the procedural hero; unknown ids fall back to the Bell 205A-1.
    const sheenLevel = fxLevel('sheen', tier.current.name);
    this.sheen = this.realSky && sheenLevel !== 'off' ? createSheen(this.realSky, (this.scene.fog as THREE.Fog).color, this.sun.color, sheenLevel) : undefined;
    this.heli = createHelicopter(
      this.heliId,
      this.sheen,
      tier.current.name === 'low' ? 1024 : 2048,
    );
    if (this.airLevel !== 'off') {
      this.scene.add((this.vortices = new RotorVortices(this.airLevel)).mesh);
    }
    this.scene.add(this.heli.group);
    this.crash = new CrashScene(this.heli, this.wreckGround(), this.frame, fireLevel === 'high' ? 80 : 56);
    this.scene.add(this.crash.root);
    const p = this.heliSim.position;
    this.bucketSim = new BucketSim(p.x, p.y, p.z);
    this.bucket = createBucket();
    this.scene.add(this.bucket.group, this.cargoHook);
    this.heliHook = resolveHeliClass(this.heliId).hook;
    // Payload: water missions sling the Bambi bucket. Crew missions carry the crew IN THE CABIN —
    // the heli LANDS to load/unload — so there's no slung load and no longline at all; the bucket
    // is hidden and the rope (below) is switched off. `slung` is left pointing at the hidden bucket
    // only to satisfy the field; it's never posed for crew (the bucket/rope block is water-gated).
    this.slung = this.bucket.group;
    this.slungAnchorY = this.bucket.topAnchorY;
    // Only a WATER mission slings the bucket. Crew ride in the cabin; the torch (helitorch) lays fire
    // from the aircraft itself — both hide the bucket + rope (the slung-bucket block is water-gated).
    if (this.payloadMode !== 'water') this.bucket.group.visible = this.cargoHook.visible = false;
    // The longline is drawn as a short chain of segments so it can BOW into a
    // catenary (a single straight segment can't sag). Endpoints + sag are set every
    // frame in update(); the depth of the sag scales with how full the bucket is.
    const ropePts = BUCKET3D.ropeSegments + 1;
    this.ropeGeom = new THREE.BufferGeometry();
    this.ropeGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ropePts * 3), 3));
    this.rope = new THREE.Line(this.ropeGeom, new THREE.LineBasicMaterial({ color: 0x2a2118 }));
    // The geometry's bounding sphere is computed once from the initial (0,0,0)
    // endpoints (radius 0 at the origin); we move the endpoints every frame but
    // never recompute it, so once the heli flies away from the origin the line
    // gets frustum-culled and vanishes. It's only two points — skip culling.
    this.rope.frustumCulled = false;
    if (this.payloadMode !== 'water') this.rope.visible = false; // no longline in crew / torch missions
    this.scene.add(this.rope);
    this.dropMarker = new DropMarker(this.scene); // predicted-impact ring (adds itself to the scene)
    this.fireHeads = new FireHeadMarkers(this.scene); // fire-head chevrons (adds itself to the scene)
    this.pingLight.setState('active');
    this.pingLight.group.scale.set(PING.column[0], PING.column[1], PING.column[0]);
    this.pingLight.group.visible = false;
    this.pingLight.group.traverse((o) => {
      if (o instanceof THREE.Mesh) (o.material as THREE.Material).blending = THREE.NormalBlending; // keeps its colour against a bright sky
    });
    this.scene.add(this.pingLight.group);
    this.scene.add(this.spray.points); // pooled drop-spray particle cloud
    this.scene.add(this.smoke.points); // pooled per-fire smoke plumes
    if (this.flames) this.scene.add(this.flames.mesh);
    this.scene.add(this.embers.points); // pooled per-fire sparks/embers
    this.scene.add(this.ambientEmbers.points); // subtle ambient amber motes (atmosphere)

    // Crew landing zones (delivery/evac missions): the endpoints were resolved to flat landing spots
    // up front (`this.crewZones`). Drop a marker + a knot of standing crew at each, then hand the list
    // to the transport sim. The crew figures are toggled per-frame from the transport state (waiting →
    // boarded → set down). No-op for water missions.
    if (this.crewZones.length) {
      for (const z of this.crewZones) {
        const gy = this.world.groundHeightAt(z.x, z.z);
        const lz = createLandingZone(!z.single, MISSIONS.zoneSmoke, z.single); // base zone (!single) sits on the concrete helipad → beacon-only, no doubled ring
        lz.group.position.set(z.x, gy, z.z);
        this.scene.add(lz.group);
        this.lzMeshes.push(lz);
        if (!z.single) this.homeBeacons.push({ zone: lz, x: z.x, z: z.z }); // the green HOME column — dim it while parked on the pad
        this.addCrewFigures(z, gy);
      }
      this.crew = new CrewTransport(this.crewZones, this.mission.startLoaded ?? false);
    }

    // Backburn control line (torch missions): resolve the marked segments through the SAME scenario
    // code the verifier uses, drop an ember-orange marker over each, and hand the points to the tracker.
    // The pilot lights each by flying it low with IGNITE held (the per-frame torch block in update()).
    const bbPoints = backburnLine(this.world, this.mission, { vx: this.wind.vx, vz: this.wind.vz });
    if (bbPoints.length) {
      for (const p of bbPoints) {
        const gy = this.world.groundHeightAt(p.x, p.z);
        const m = createLandingZone(false, MISSIONS.torchLineColor); // ember-orange "fire line" marker
        m.group.position.set(p.x, gy, p.z);
        this.scene.add(m.group);
        this.backburnMeshes.push(m);
      }
      this.backburn = new Backburn(bbPoints);
    }

    // Fuel/range model (Track C6) — only constructed when the mission opts in.
    // Fuel/range (C6) is now the UNIVERSAL pressure: every mission burns fuel and you return to a base
    // to top up. A mission may still opt out with `fuel: false` (e.g. a pure tutorial). Running the tank
    // dry is now a UNIVERSAL loss (loseOnFuel) — the opt-in `fuelOut` FAIL still drives a mission's stated
    // stakes, but every fuel mission now ends if you run empty. The 20% RTB callout + held LOW FUEL — RTB
    // caption warn you long before that.
    if (this.mission.fuel !== false) this.fuelSim = new FuelSim();

    this.runtime = new MissionRuntime(this.mission);
    this.director = new MissionDirector(this.mission); // reactive arc (briefing/beats/debrief)
    // Open Skies: a never-met `survive` objective + no `fails` means the runtime never ends — Game's
    // endless driver (stepEndless) keeps fires coming and tallies the live free-for-all score.
    this.endless = !!this.mission.endless;
    // Living Province: the open-world dispatch shift. The def also sets `endless` (so it inherits the
    // shared-clock wind + respawn + presence + board), but Game runs a ProvinceMode instead of the flat
    // spawner. Resolve the protectable towns straight off the built world (the cabins seeded above sit at
    // these anchors), and hand them to the deterministic director.
    this.living = !!this.mission.living;
    if (this.living) {
      const towns = provinceTownRefs(this.mission.map)
        .map((ref) => {
          const c = this.world.getCommunity(ref);
          return c ? { ref, name: c.name, x: c.x, z: c.z } : null;
        })
        .filter((t): t is { ref: string; name: string; x: number; z: number } => t !== null);
      // Shared Open Skies (`!solo`) is ENDLESS — the dispatch never exhausts, so the live world (where you
      // see other pilots) is neverending. A SOLO round (the map-pick "fly alone" path) is the BOUNDED shift:
      // a limited run of dispatch calls per flight → "shift complete" → reset. That's the key Open-Skies-vs-
      // Solo split (ghosts/board already key off `!solo` below; this makes the dispatch ITSELF differ).
      this.province = new ProvinceMode(this.mission.seed, towns, onboarding, !this.solo, this.world.callPatience);
    }
    // Live presence (Slice 3): lazily connect the realtime channel + ghost-pilot view so OTHER players
    // appear in your sky. Dynamic-imported (the realtime client is code-split off the solo bundle) and a
    // no-op when Supabase is unconfigured — the free-for-all stays fully playable solo either way. A
    // SOLO round (map-pick "fly alone") never connects — it's a deliberately private session, no ghosts.
    if (this.endless && !this.solo) void this.initOpenSkies();

    this.chase = new ChaseCamera(aspect, this.world);
    this.input = new Input(container);
    if (this.payloadMode === 'torch') this.input.setActionLabel('IGNITE'); // helitorch: DROP lays a backburn
    this.hud = new HUD(
      container,
      buildMinimap(this.world, raster ? STREAMED.radarPixels : 320),
      {
        // Only label communities that were actually BUILT (the depot base + defended hamlets),
        // so a radar place-name always has a real settlement under it — no town names floating
        // over empty bush. `builtSites` is the same set that gets cleared yards + buildings.
        communities: builtSites.map((c) => ({ name: c.name, x: c.x, z: c.z })),
        // Only label NAMED larger lakes — on the anchored SK map the random background ponds are
        // nameless (World), so this is just the real pinned lakes; no fake names floating on the radar.
        lakes: this.world.lakes.filter((l) => l.r >= 30 && l.name).map((l) => ({ name: l.name, x: l.x, z: l.z })),
        // Decorative reference places (far-north settlements + southern cities) so the WHOLE province reads as
        // Saskatchewan on the expanded radar — pure labels, no buildings/yards (not gameplay anchors).
        landmarks: this.world.landmarks(),
        // Real province boundary (world XZ) — the expanded radar fits + clips to this so the map reads
        // as Saskatchewan's shape, north-up. Null on procedural maps (radar stays the local scope).
        outline: this.world.provinceOutline() ?? undefined,
      },
      this.pilotName,
      this.end,
    );
    // The "?" help + the mute toggle as ONE small horizontal cluster — SIDE BY SIDE so they read as a
    // matched pair — sharing the map column and reflowing down when the radar expands. The mute is the
    // only way to silence the rotor on touch (the 'M' key is desktop-only); persisted, stays in sync.
    const utilRow = div({ display: 'flex', alignItems: 'center', gap: 'var(--bmf-gap)' });
    utilRow.append(this.buildMuteButton(), this.input.helpButton);
    this.hud.mountUnderRadar(utilRow);
    this.input.mountReadouts(this.hud.speed.el, this.hud.height.el);
    // C5: hand the radar the live fire field so it shades the burnt area (and the live front).
    this.hud.setBurnField(this.fireSystem.fieldView());
    this.hud.onPing((at) => this.setPing(at));
    if (savings) this.startRoam(savings, buildings);
    // The pre-flight DISPATCH briefing card no longer lives here — it's painted by `ui/Briefing.ts`
    // BEFORE this Game is constructed (so the UI loads instantly while the World builds behind it; see
    // main.ts bootMission). The sim + mission clock stay paused (inBriefing starts true) until that
    // briefing's Fly button calls `begin()` below. We still capture the mission context for the
    // end-screen / Share text here, exactly as showBriefing used to.
    this.hud.setMissionContext(this.mission);
  }

  /**
   * Thaw the sim and start the mission — the handoff from the (now external) pre-flight briefing. Sets
   * `inBriefing = false` so update() steps physics + the mission clock, and for a cold start hands off
   * to the engine-start dial + arms the cinematic fly-in (the camera snaps CLOSE to the parked heli and
   * pulls out to the normal trail as the rotor spools). Idempotent: once flight has begun this is a
   * no-op, so a double-tap on Fly (or a qa auto-begin racing a manual one) can't re-trigger the intro.
   * First-time pilots are taught by the interactive CoachDirector (driven in update once the rotors are
   * up), not an auto-popped manual; the "?" reference modal stays reopenable anytime.
   */
  begin(): void {
    if (!this.inBriefing) return;
    this.inBriefing = false;
    if (!this.engineStarted) {
      this.hud.showEngineStart();
      this.chase.beginIntro();
    }
  }

  /** Behind the loading screen: build the land and city around the player. True once all of it stands as far out as the first look needs. */
  loadAround(budgetMs: number): boolean {
    const { x, z } = this.heliSim.position;
    const short = this.nearby.filter((s) => s.stream.filled < s.first);
    for (const s of short) s.stream.update(x, z, budgetMs / short.length);
    return this.nearby.every((s) => s.stream.filled >= s.first);
  }

  /**
   * Pump the deferred (non-critical) scene build — lakes / rivers / roads / yards — for up to
   * `budgetMs` per call, so it streams in AFTER the first frame (under the cold-start spool) instead
   * of freezing the boot. `main.ts` calls this each frame until it returns true. When the queue drains
   * the cached lake radar is invalidated so it rebuilds with the full lake set. No-op once disposed.
   */
  pumpBuild(budgetMs = 6): boolean {
    if (this.disposed) return true;
    const t0 = performance.now();
    while (this.deferredIdx < this.deferredBuild.length) {
      const remaining = budgetMs - (performance.now() - t0);
      if (remaining <= 0) break;
      let itemDone = false;
      try {
        itemDone = this.deferredBuild[this.deferredIdx](remaining);
      } catch (err) {
        // A throwing deferred builder must NOT be retried forever (it would wedge the whole queue and
        // silently truncate the streamed map — the settlement-merge prod-freeze class). Skip the bad
        // layer and continue; surface it once to the beacon without escaping into the render loop.
        this.deferredIdx++;
        console.error('[bmf:pumpBuild] deferred builder threw — skipped its layer:', err);
        setTimeout(() => {
          throw err; // → window 'error' → error beacon; queue keeps draining
        });
        continue;
      }
      if (itemDone) this.deferredIdx++; // one-shot item built (or the forest finished) — advance
      else break; // a multi-frame stepper (the forest) isn't done yet — resume it next frame
    }
    const done = this.deferredIdx >= this.deferredBuild.length;
    if (done) this.lakeRadar = null; // refresh the radar now that every lake disc exists
    return done;
  }

  /**
   * Decorative accent foliage — deciduous (birch/aspen) groves + burnt snags — built one tick
   * AFTER the first frame so it stays off the construction critical path (see the constructor's
   * deferred schedule). Reuses the conifer's chunk/LOD machinery via the species slot, on its OWN
   * seeded stream (so it never perturbs the conifer/fire layout) with its own tint. Birch sways too.
   * They are as solid as the conifers. Guarded against a dispose racing the
   * timer: if the scene's gone there's nothing to add to.
   */
  private buildAccentFoliage(forestDensityMul: number, leafDetail: LeafDetail | undefined, tier: TierName): void {
    if (this.disposed) return;
    const treeLevel = fxLevel('trees', tier);
    if (this.world.raster) {
      this.groves = this.streamTrees('leafy', treeLevel === 'off' ? deciduousSpecies() : leafyBirch(deciduousSpecies(), treeLevel), 0x2bd1e995, leafDetail);
      this.snags = this.streamTrees('snag', snagSpecies(), 0x7f4a7c13, null);
      return;
    }
    this.groves = createTreeField({
      candidates: Math.round(2800 * forestDensityMul * (this.world.sizeX / 600) * (this.world.sizeZ / 600)), // bumped 2200→2800 (deferred — more birch/aspen)
      size: this.world.sizeX,
      sizeZ: this.world.sizeZ,
      heightAt: (x, z) => this.world.groundHeightAt(x, z),
      drawOffsetAt: this.drawOffset,
      sample: (x, z) => ({ treeDensity: this.world.biomes.sample(x, z).treeDensity * 0.38 * this.treeRoom(x, z) * prairieTrees(this.world, x, z, 'leafy'), treeTint: [0.62, 0.66, 0.33] }),
      rng: speciesRng(WORLD3D.seed ^ 0x2bd1e995),
      species: treeLevel === 'off' ? deciduousSpecies() : leafyBirch(deciduousSpecies(), treeLevel),
      burnable: true, // C5: birch/aspen groves burn too
      stature: this.stature,
      viewDist: this.treeViewDist,
    });
    this.scene.add(this.groves.object);
    this.obstacles.add(this.groves.colliders);
    const gFol = this.groves.object.getObjectByName('TreeFoliage') as THREE.Mesh | null;
    if (gFol) applyFoliageSway(gFol.material as THREE.Material, this.frame, leafDetail);

    this.snags = createTreeField({
      candidates: Math.round(950 * (this.world.sizeX / 600) * (this.world.sizeZ / 600)), // bumped 700→950 (more snags)
      size: this.world.sizeX,
      sizeZ: this.world.sizeZ,
      heightAt: (x, z) => this.world.groundHeightAt(x, z),
      drawOffsetAt: this.drawOffset,
      sample: (x, z) => ({ treeDensity: this.world.biomes.sample(x, z).treeDensity * 0.07 * this.treeRoom(x, z) * prairieTrees(this.world, x, z, 'spruce'), treeTint: [0.3, 0.28, 0.25] }),
      rng: speciesRng(WORLD3D.seed ^ 0x7f4a7c13),
      species: snagSpecies(),
      stature: this.stature,
      viewDist: this.treeViewDist,
    });
    this.scene.add(this.snags.object);
    this.obstacles.add(this.snags.colliders);
  }

  /** Open shade is lit by blue sky, whatever the sun is doing. Med and high get most of that from the light probe. */
  private fillShadows(): void {
    this.hemi.color.lerp(OPEN_SHADE, Math.min(0.6, (this.fill - 1) * 0.4));
    // A plain picture (no light probe) already gets a big share of its light this way, so it needs less of each boost.
    const share = Math.min(1, 1.2 / this.fill);
    this.hemi.intensity *= this.fill * (this.wide ? MOUNTAIN.openShade ** share : 1);
    if (this.wide) this.hemi.groundColor.lerp(OPEN_SHADE, MOUNTAIN.wallLight);
    const sun = this.frame.uSunDir.value;
    const low = this.realSky ? 1 - THREE.MathUtils.smoothstep(sun.y, 0.12, 0.42) : 0;
    if (!low) {
      this.hemi.position.set(0, 1, 0);
      return;
    }
    // A low sun leaves most of the ground lit by the sky alone, and that sky is no longer one colour: glowing on the
    // sun's side, blue on the other. Tip the light from the sky over toward the glow and give each half its own colour.
    const night = this.realSky!.uniforms.uSkyNight.value as number;
    const run = Math.max(1e-3, Math.hypot(sun.x, sun.z));
    this.hemi.position.set((sun.x / run) * DUSKLIGHT.tip * low, 1, (sun.z / run) * DUSKLIGHT.tip * low);
    this.hemi.color.lerp(this.realSky!.glow, low * DUSKLIGHT.glow);
    this.hemi.groundColor.lerp(this.realSky!.shade, low * DUSKLIGHT.shade);
    this.hemi.intensity *= 1 + low * (DUSKLIGHT.lift ** share - 1) * (1 - night * DUSKLIGHT.nightDrop);
  }

  /** On a baked map the land fades out much further off than the time-of-day presets say. */
  private farFog(): void {
    if (this.wide) [(this.scene.fog as THREE.Fog).near, (this.scene.fog as THREE.Fog).far] = MOUNTAIN.fog;
  }

  /** How much of the forest's reach this device can draw: eases down while frames run slow and back up when they don't. */
  private forestShare(dt: number): number {
    if (!this.wide) return 1;
    const { slowMs, fastMs, least, perSec } = MOUNTAIN.forestEase;
    this.frameMs += (dt * 1000 - this.frameMs) * 0.03;
    if (this.frameMs > slowMs) this.treeShare = Math.max(least, this.treeShare - perSec * dt);
    else if (this.frameMs < fastMs) this.treeShare = Math.min(1, this.treeShare + perSec * 0.5 * dt);
    this.treeline?.set(GROUND.canopy[0], GROUND.canopy[1]).multiplyScalar(this.treeViewDist * this.treeShare); // the ground's own forest look moves in with it
    return this.treeShare;
  }

  /** Load what's coming into range. Land, town and trees take turns, so none can starve the others. */
  private stream(budgetMs: number): void {
    const t0 = performance.now();
    this.streamTurn++;
    AHEAD.x = Math.cos(this.heliSim.yaw);
    AHEAD.z = -Math.sin(this.heliSim.yaw);
    for (let i = 0; i < this.streamers.length; i++) {
      const left = budgetMs - (performance.now() - t0);
      if (left <= 0) return;
      this.streamers[(this.streamTurn + i) % this.streamers.length](left); // one that is only waiting for the worker leaves its time to the next
    }
  }

  /** Baked maps have land past their border: rather than a wall, a headwind that builds until it stops you. */
  private borderWind(): { x: number; z: number } {
    const out = this.world.pastBorder(this.heliSim.position.x, this.heliSim.position.z);
    if (!out) return { x: 0, z: 0 };
    if (this.missionElapsed - this.borderWarned > 20) {
      this.borderWarned = this.missionElapsed;
      this.hud.pushComms('warning', 'Water-1, you are leaving the fire zone. Turn back.', 'warn');
    }
    const push = Math.min(1.15, (out.by / STREAMED.edgeSoft) ** 2) * FLIGHT.maxSpeed;
    return { x: out.x * push, z: out.z * push };
  }

  /** Plant one species around the player (real-distance maps). They all catch the bucket and the rotor. */
  private streamTrees(kind: TreeKind, species: TreeSpecies, seed: number, sway: LeafDetail | undefined | null): StreamedTrees {
    if (sway !== null) applyFoliageSway(species.foliageMat, this.frame, sway); // null = this species doesn't move
    const sun = this.frame.uSunDir.value;
    const at = WORLD3D.seed ^ seed;
    const crown = { apex: species.apex, collideRadius: species.collideRadius };
    const trees = createStreamedTrees({
      world: this.world,
      plan: this.plan!,
      kind,
      species,
      seed: at,
      burnable: kind !== 'snag',
      viewDist: this.treeViewDist,
      thin: this.wide ? MOUNTAIN.forestThin : undefined,
      sun,
      burnt: (x, z) => this.fireSystem.scorchedAt(x, z),
      send: (cx, cz, _lod, done) => this.landCrew!.send({ what: kind, cx, cz, seed: at, sun: { x: sun.x, y: sun.y, z: sun.z }, crown }, done),
      onPlant: (c) => this.obstacles.add(c),
      onClear: (c) => this.obstacles.remove(c),
    });
    this.scene.add(trees.object);
    this.fellers.push(trees);
    this.streamers.push((ms) => trees.update(this.chase.camera.position.x, this.chase.camera.position.z, ms));
    return trees;
  }

  get camera(): THREE.PerspectiveCamera {
    return this.chase.camera;
  }

  /** Unit vector pointing TOWARD the sun (world space) — drives the post-process god-rays. */
  get sunDir(): THREE.Vector3 {
    return this.frame.uSunDir.value;
  }

  /** Read-only state for QA/debug autopilot (see the window hook in main.ts). */
  get debug() {
    return {
      pilot: this.pilotName, // onboarding selections (v1: map/heli are nominal)
      mapId: this.mapId,
      heliId: this.heliId,
      x: this.heliSim.position.x,
      y: this.heliSim.position.y,
      z: this.heliSim.position.z,
      agl: this.heliSim.agl,
      floor: this.world.flightFloorAt(this.heliSim.position.x, this.heliSim.position.z),
      bucketY: this.bucketSim.position.y,
      bucketContact: this.bucketSim.contact,
      bucketDragSpeed: this.bucketSim.dragSpeed,
      // C4 rotor downwash: surface strength (water/foliage/fire) + ground-effect cushion.
      wash: this.wash.surface,
      groundEffect: this.wash.groundEffect,
      water: this.water,
      health: this.healthSim.health, // airframe health 0..1 (for headless damage/crash assertions)
      crashed: this.crashed,
      crashing: this.heliSim.crashing, // mid-air crash fall in progress (tree strike → crumble + drop)
      firesLeft: this.fireSystem.activeCount,
      burnedOut: this.fireSystem.burnedOut, // C3: fires that consumed their fuel and self-extinguished
      lakes: this.lakes.map((l) => ({ x: l.x, z: l.z, r: l.r })),
      // C3: expose fuel + intensity so the new dynamics (burn-out, spread) are headless-assertable.
      fires: this.fireSystem.active().map((f) => ({ x: f.x, z: f.z, y: f.y, intensity: f.intensity, size: f.size, fuel: f.fuel })),
      // C3 stakes: structures, threat, win/lose + score for headless verification.
      won: this.won,
      lost: this.lost,
      score: this.finalScore,
      threat: this.structures.threat,
      structuresLeft: this.structures.aliveCount,
      structures: this.structures.list.map((s) => ({ x: s.x, z: s.z, kind: s.kind, health: s.health, burning: s.burning, destroyed: s.destroyed })),
      // A5 map polish: hydrology density + settlements + highways, headless-assertable.
      rivers: this.world.rivers.length,
      communities: this.world.communities.map((c) => ({ name: c.name, x: c.x, z: c.z, kind: c.kind })),
      roads: this.world.roads.map((r) => ({ name: r.name, points: r.pts.length })),
      // Campaign layer — headless-assertable mission state (objectives, crews, fuel).
      mission: {
        id: this.mission.id,
        index: this.mission.index,
        state: this.runtime.state,
        verified: this.runtime.verified, // every goal sub-task latched done
        payload: this.payloadMode,
        firesInitial: this.firesInitial,
        elapsed: this.missionElapsed,
        events: this.runtime.events.map((e) => ({ at: e.at, type: e.type, label: e.label })),
        crewsDelivered: this.crew?.delivered ?? 0,
        crewsTotal: this.crew?.total ?? 0,
        carrying: this.crew?.carrying ?? false,
        fuel: this.fuelSim?.fuel,
        starved: this.fuelSim?.starved ?? false,
        objectives: this.runtime.tracker.map((t) => ({
          label: t.label,
          done: t.done,
          failed: t.failed,
          current: t.current,
          target: t.target,
          timeLeft: t.timeLeft,
        })),
      },
    };
  }

  resize(aspect: number): void {
    this.chase.setAspect(aspect);
  }

  /** "Skip tutorial" from the coach overlay: mark it done, fold the overlay + spotlight away, and
   *  stop driving the coach for the rest of this game. */
  private skipCoach(): void {
    this.coach.skip();
    this.coachCompleted = true;
    markTutorialDone();
    this.hud.hideCoach();
    this.input.setHighlight(null);
  }

  /**
   * Tear down for an in-place mission switch (no page reload). Detaches every owned external
   * resource — the audio context (browsers cap them, so this MUST close), the input + HUD window
   * listeners and DOM overlays, the deferred-foliage timer, the fire-and-forget fauna load — then
   * disposes the scene's GPU geometries/materials/textures so VRAM doesn't grow per switch. The
   * renderer + composer are owned by main.ts and reused (it re-points the composer at the new
   * Game's scene). After this the instance is dead. Order: stop stepping → detach → free GPU.
   */
  dispose(): void {
    if (this.disposed) return;
    this.disposed = true;
    this.landCrew?.dispose();
    if (this.endless) this.postFfaScore(); // capture the final free-for-all score before tearing down
    this.openSkies?.close(); // leave the presence channel (others see us drop on staleness)
    this.remotePilots?.dispose(); // detach ghost helis from the scene
    if (this.accentFoliageTimer) clearTimeout(this.accentFoliageTimer);
    this.audio.dispose(); // CLOSE the AudioContext — browsers cap ~6/page, so retries would go silent
    this.input.dispose(); // window key listeners + the touch overlay (+ help modal scrim)
    this.hud.dispose(); // HUD root + its layout subscription + engine-start key listeners
    this.fauna.dispose(); // block the async animal pack from populating a dead scene
    this.disposeSceneGPU(); // free geometries/materials/textures (skips module-shared singletons)
  }

  /**
   * Free every GPU resource the scene holds: geometries, materials, and the textures those
   * materials reference (standard map slots + ShaderMaterial uniform textures). THREE frees no GPU
   * memory on GC — only dispose() does — so without this VRAM climbs every mission switch. Materials
   * flagged `userData.shared` (the module-level procedural rotor mats) are SKIPPED: they're reused by
   * the next Game. A `seen` set avoids re-disposing the shared-per-game materials (water/yard/gravel)
   * that many meshes point at. Finally the fire-field DataTexture + the scene's children are dropped.
   */
  private disposeSceneGPU(): void {
    const seenMat = new Set<THREE.Material>();
    const TEX_SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'displacementMap', 'envMap'] as const;
    const disposeMat = (m: THREE.Material): void => {
      if (seenMat.has(m) || m.userData?.shared) return;
      seenMat.add(m);
      const anyM = m as unknown as Record<string, unknown> & { uniforms?: Record<string, { value?: unknown }> };
      for (const slot of TEX_SLOTS) {
        const tex = anyM[slot];
        if (tex instanceof THREE.Texture && !tex.userData?.shared) tex.dispose(); // skip module-cached PBR/albedo textures
      }
      if (anyM.uniforms) {
        for (const u of Object.values(anyM.uniforms)) {
          const tex = u?.value as THREE.Texture | undefined;
          if (tex?.isTexture && !tex.userData?.shared) tex.dispose(); // skip shared (loadAlbedo/loadPBR) textures
        }
      }
      m.dispose();
    };
    this.scene.traverse((obj) => {
      const mesh = obj as Partial<THREE.Mesh> & { material?: THREE.Material | THREE.Material[] };
      if (mesh.geometry) (mesh.geometry as THREE.BufferGeometry).dispose();
      const mat = mesh.material;
      if (Array.isArray(mat)) mat.forEach(disposeMat);
      else if (mat) disposeMat(mat);
    });
    this.fireField.texture.dispose(); // per-game DataTexture (also referenced by the terrain uniform)
    this.scene.clear();
  }

  /**
   * Refill the pooled fire-radar buffer in place from the live fires, trimmed to the live count, so
   * the per-frame HUD payload allocates nothing for the radar (the {x,z} objects are reused frame to
   * frame; only a change in fire count touches the pool). Returns the SAME array each frame — the HUD
   * consumes it synchronously while drawing the radar, so the shared reference is safe.
   */
  private refillFireRadar(active: readonly { x: number; z: number }[]): { x: number; z: number }[] {
    const buf = this.fireRadar;
    const n = active.length;
    for (let i = 0; i < n; i++) {
      const f = active[i];
      const slot = buf[i];
      if (slot) {
        slot.x = f.x;
        slot.z = f.z;
      } else {
        buf[i] = { x: f.x, z: f.z };
      }
    }
    if (buf.length > n) buf.length = n; // drop the stale tail when fewer fires are active
    return buf;
  }

  update(dt: number): void {
    if (this.disposed) return; // a frame slipped in after an in-place switch began — do nothing
    // The moment of impact runs slow, then picks up again.
    if (this.crashed && this.crash.since < CRASH.slowFor * 0.6) dt *= THREE.MathUtils.lerp(CRASH.slowTo, 1, Math.max(0, this.crash.since / (CRASH.slowFor * 0.6)) ** 2);
    const dtMs = dt * 1000;
    this.elapsed += dt;
    const c = this.input.read();

    // --- Cold engine start: after BEGIN, the rotors sit still until the pilot HOLDS the START dial
    // to spool them to full RPM. Hold accumulates, releasing bleeds it back down; rotor visuals +
    // audio scale by `rotorRpm` so the disc and the drone wind up together. Flight and the mission
    // clock stay frozen (below) until the engine is up, then the authored 'start' beat radios in. ---
    if (!this.engineStarted && !this.inBriefing) {
      const holding = this.hud.engineHold;
      const rate = holding ? dt / STARTUP.holdSeconds : -dt / STARTUP.spinDownSeconds;
      this.rotorRpm = Math.max(0, Math.min(1, this.rotorRpm + rate));
      this.hud.setEngineStart(this.rotorRpm, holding);
      if (this.rotorRpm >= 1) {
        this.engineStarted = true;
        this.hud.hideEngineStart();
        markColdStartSeen(); // #9: ritual done once → later missions boot with the engine already running
      }
    }

    // Freeze the sim when the mission is over (win/loss), the airframe has been DESTROYED (the
    // explosion has fired — gameplay stops while we linger on the wreck), while the pre-flight briefing
    // card is up, or while the engine is still spooling — so the fire doesn't spread and the mission
    // clock doesn't run before the pilot hits BEGIN and brings the rotors up to speed.
    const frozen = this.won || this.lost || this.crashed || this.inBriefing || !this.engineStarted;
    let hazardAlert: string | null = null; // GPWS-style caption to show this frame (null = clear it)

    // Down: gameplay is over but the wreck is not. It tumbles, stops, goes up and burns, and only then does the game move on.
    if (this.crashed && !this.lost) {
      this.rotorRpm = Math.max(0, this.rotorRpm - (dt * 3) / CRASH.rotorCutSeconds);
      this.crashHold -= dt;
      if (this.crashHold <= 0) this.finishCrash();
    }

    // Loadout re-rig (mixed crew+water missions): set down at the home base to SWAP the slung load
    // bucket↔crew. Only a >1-loadout mission shows the button / accepts G; everyone else: button hidden,
    // swap inert — zero behaviour change for normal missions.
    if (this.loadouts.length > 1) {
      const canSwap = !frozen && !this.heliSim.crashing && this.atHomeBaseLanded();
      this.input.setSwapVisible(canSwap);
      if (canSwap && c.swapPressed) this.swapLoadout();
    }

    // Bucket DETACH / re-attach (water missions). The DETACH button jettisons the slung bucket anytime
    // in flight — you then fly with no scoop/no drop until you set down at a base, where a fresh bucket
    // is auto-rigged. Hidden at base (you'd just re-rig there) and on crew missions (no bucket).
    if (this.roam) {
      const live = !frozen && !this.heliSim.crashing && this.roam.canSwap;
      this.input.setDetachVisible(live, this.rig === 'bucket' ? '' : 'Bucket');
      if (live && c.detachPressed) this.runRoam(this.roam.swapBucket());
    }
    else if (this.payloadMode === 'water') {
      const live = !frozen && !this.heliSim.crashing;
      this.input.setDetachVisible(live && this.bucketAttached && !this.atHomeBaseLanded());
      if (live && this.bucketAttached && c.detachPressed) this.detachBucket();
      if (live && !this.bucketAttached && this.canRefuel()) this.attachBucket(); // back at a base → new bucket
    } else {
      this.input.setDetachVisible(false);
    }

    if (this.heliSim.crashing && !this.crashed) {
      // Going down: no control. It spins and falls, trailing smoke, until it meets the ground and comes apart.
      const sim = this.heliSim;
      sim.updateCrash(dt, this.landingFloorAt(sim.position.x, sim.position.z));
      this.solids.collide(sim);
      this.rotorRpm = Math.max(0, this.rotorRpm - dt / CRASH.rotorCutSeconds);
      if (sim.crashLanded) this.hitGround(this.crashCause ?? 'tree', sim.crashSink);
    } else if (!frozen) {
      this.missionElapsed += dt; // mission clock (drives survive/timeout; stops on win/lose)
      // Open Skies (endless): drive the wind off a SHARED wall-clock so peers sample the same wind from one
      // clock → fire fronts drift together and a peer's douse tends to land on the blaze we both see. The
      // wind noise is slow by design, so the only inexactness — each device reading its own (sub-second-
      // skewed) wall clock — moves the wind imperceptibly; exact identity would need a negotiated clock,
      // which isn't warranted while the douse itself is broadcast at resolved world coords. Solo/campaign/
      // daily omit the clock → a private local-elapsed one (still fully seed-deterministic for the gates).
      this.wind.update(dtMs, this.endless ? Date.now() / 1000 : undefined);
      // AGL flight: the altitude band rides the World floor under the heli, and a
      // full bucket flies heavy (weight coupling).
      const floorY = this.landingFloorAt(this.heliSim.position.x, this.heliSim.position.z);
      const payloadRatio = this.rig === 'cargo' || this.rig === 'torch' ? ROAM.jobs.cargoLoad : this.water / this.capacity;
      // Wind drift in world units/s — pushes the heli over the ground (headwind hurts).
      const back = this.borderWind();
      const windX = this.wind.vx * FLIGHT.windSpeed + back.x;
      const windZ = this.wind.vz * FLIGHT.windSpeed + back.z;
      // C4 rotor downwash: recompute from LAST frame's AGL + the collective demand (one-
      // frame lag is imperceptible). Its groundEffect cushions low passes; surface drives
      // the water/foliage/fire response below.
      this.wash.update(this.heliSim.agl, c.lift);
      // Fuel starvation (C6): a dry tank cuts engine power — zero throttle and force a
      // sinking collective, so the player makes a forced landing wherever they are.
      const turn = c.turn;
      let throttle = c.throttle;
      const lateral = c.lateral;
      let lift = c.lift;
      if (this.fuelSim?.starved) {
        throttle = 0;
        lift = Math.min(lift, MISSIONS.starveSinkLift);
      }
      if (this.wide) this.heliSim.terrainRise = this.slopeAhead();
      this.heliSim.hardGround = this.roofY !== null || !this.world.isOverWater(this.heliSim.position.x, this.heliSim.position.z);
      this.feelAir(payloadRatio);
      this.heliSim.update(dt, { turn, throttle, lateral, lift }, floorY, payloadRatio, windX, windZ, this.wash.groundEffect);

      // Drain / refuel after the flight step (so speed + AGL reflect this frame).
      if (this.fuelSim) {
        const climbUp = Math.max(0, this.heliSim.vertSpeed / FLIGHT.climbSpeed);
        const refueling = this.canRefuel();
        this.fuelSim.update(dt, {
          throttle01: Math.abs(c.throttle),
          climbUp,
          payloadRatio,
          refueling,
        });
        // Universal low-fuel callout: the first time you cross onto the reserve away from a base,
        // Dispatch tells you to return to the nearest base. Re-arms once you're back above the warn
        // line (a fresh top-up), so each genuine low-fuel run gets one call, not a per-frame spam.
        if (this.fuelSim.low && !this.rtbWarned && !refueling) {
          this.rtbWarned = true;
          this.hud.pushComms('warning', 'Water-1, fuel low. Set down at the nearest base to refuel.', 'warn');
          this.audio.playSquelch('warn');
        } else if (!this.fuelSim.low) {
          this.rtbWarned = false;
        }
        // Persistent low-fuel caption: an unmissable centred warning HELD while airborne below the reserve,
        // and cleared the instant you refuel back above the line (or shut down). It shares the GPWS caption
        // slot but yields to a crash hazard, which takes priority — see the setAlert combine below.
        this.lowFuelAlert = this.fuelSim.low && !this.fuelSim.starved && !refueling ? 'LOW FUEL: RTB' : null;
        // Dry tank is now a UNIVERSAL loss: run the tank empty on ANY fuel mission and the mission is over
        // (the opt-in `fuelOut` fail used to be the only one that lost — elsewhere the engine just cut).
        if (this.fuelSim.starved) this.loseOnFuel();
      }

      // Crash hazards (after the flight step so position/AGL/sink are current): detect a tree strike
      // (→ begin the crumble-and-fall) and compute the GPWS-style caption (SINK RATE / PULL UP /
      // TERRAIN) that warns the player BEFORE they slam in. Returns the caption (or null to clear).
      this.hitCity(dt);
      hazardAlert = this.checkHazards();
      // Easter-egg: acknowledge a clean thread UNDER the Missinipe bridge (no-op without one).
      this.updateBridgePass(dt);
    }

    // Drive the centred caption — cleared whenever the sim is frozen or already crashing. A crash hazard
    // (SINK RATE / PULL UP) takes the slot first; otherwise a held LOW FUEL — RTB warning shows.
    this.hud.setAlert(frozen || this.heliSim.crashing ? null : (hazardAlert ?? this.lowFuelAlert));

    // --- Pose the airframe from the sim (YZX: yaw about +Y, pitch +Z, roll +X) ---
    const g = this.heli.group;
    g.position.copy(this.heliSim.position);
    g.rotation.set(this.heliSim.bank, this.heliSim.yaw, this.heliSim.pitch, 'YZX');
    if (this.stretcher?.visible) {
      // Posed rather than parented: the downloaded airframe replaces the group's children when it arrives.
      this.stretcher.position.set(...resolveHeliClass(this.heliId).side).applyQuaternion(g.quaternion).add(g.position);
      this.stretcher.quaternion.copy(g.quaternion);
    }
    // Rotors spin at a rate scaled by the live RPM (0 on the cold deck → full once spooled).
    this.heli.rotor.rotation.y += FLIGHT.rotorSpin * this.rotorRpm * dt;
    this.heli.tailRotor.rotation.x += FLIGHT.tailRotorSpin * this.rotorRpm * dt;
    this.heli.setRpm?.(this.rotorRpm);

    if (this.crashed || this.heliSim.crashing) this.updateWreck(dt);
    else if (this.engineStarted && !this.crash.ready && g.getObjectByName('heliModel')) this.crash.prepare();

    // --- Swing the bucket, pose it, and redraw the rope between heli and bucket ---
    // "Submerged" is read from the World water plane under the bucket's XZ (using
    // last frame's position — one-frame lag is imperceptible), and is consistent
    // with the flight floor and every other height query.
    // Slung bucket + scoop/scrape/drop is WATER payload only. Crew missions carry the crew in the
    // CABIN and LAND to load/unload — no slung load, no rope, no scoop — so for them this is skipped
    // and the readouts stay inert; the crew-transport block below drives those missions instead.
    let scooping = false;
    let scraping = false;
    let dropping = false;
    let overWater = false;
    if (this.payloadMode === 'water' && (this.bucketAttached || this.rig === 'cargo' || this.rig === 'torch') && !this.crashed && !this.heliSim.crashing) {
      ({ scooping, scraping, dropping, overWater } = this.updateSlungBucket(dtMs, c, frozen));
    }

    // --- Crew transport (delivery/evac missions): advance the LAND-and-board ferry, recolor the
    // landing-zone markers, and show/hide the standing crew at each zone so a pickup/drop reads. ---
    if (this.crew) {
      // The ferry only advances while the CREW sling is the rigged loadout — on a mixed mission the
      // crew sit tight (markers still drawn below, greyed) until the pilot re-rigs from the bucket.
      if (!frozen && !this.heliSim.crashing && this.payloadMode === 'crew') {
        this.crew.update(dt, this.heliSim.position.x, this.heliSim.position.z, this.heliSim.agl, this.heliSim.speed);
      }
      // DROP is inert in a crew loadout — grey the hexagon out while actively holding a zone (the hover
      // insertion owns the controls), and hand it back the instant you lift off the spot.
      if (this.payloadMode === 'crew') this.input.setDropEnabled(!this.crew.working);
      // Casualties: a trapped family the FIRE reaches first is lost — and that happens whatever you're
      // rigged for (they burn while you're off fighting flames in the water loadout). Warn when the
      // fire's on them, mayday when it's too late; the `rescue` fail (if the mission has one) then
      // latches the loss off `crewsLost`.
      if (!frozen && !this.heliSim.crashing && this.crew.total > 0) {
        const cas = this.crew.checkCasualties((x, z) => this.fireSystem.heatAt(x, z), dt);
        if (cas.danger >= 0) {
          const label = this.crew.views[cas.danger]?.label ?? 'the LZ';
          this.hud.pushComms('warning', `Fire's on the family at ${label}. Get them out, now!`, 'warn');
          this.audio.playSquelch('warn');
        }
        if (cas.lost >= 0) {
          const label = this.crew.views[cas.lost]?.label ?? 'the LZ';
          this.hud.pushComms('warning', `We've lost the family at ${label}. The fire got there first.`, 'alert');
          this.lens.vignettePulse = Math.min(1, this.lens.vignettePulse + GRADE.damageVignette);
          this.hud.flashDamage(0.6);
          this.audio.playSquelch('alert');
        }
      }
      const views = this.crew.views;
      const delivered = this.crew.delivered;
      const total = this.crew.total;
      const activeZone = this.crew.activeZone; // the zone currently being worked (or -1)
      const prog = this.crew.progress; // 0..1 dwell on that zone — drives the walk in/out
      for (let i = 0; i < this.lzMeshes.length; i++) {
        const v = views[i];
        // A lost family's pad dies (ashen red, beacon out); otherwise the base is the lit HOME pad and
        // the rest cycle active/inactive/done.
        this.lzMeshes[i].setState(v.lost ? 'lost' : v.home ? 'home' : v.done ? 'done' : v.active ? 'active' : 'inactive');
        const figs = this.crewFigures[i];
        if (!figs) continue;
        if (i === activeZone) {
          // Crew on the move: walk INTO the heli at a LOAD zone, OUT of it at an UNLOAD zone.
          figs.setMode(v.role === 'load' ? 'boarding' : 'disembarking', prog, this.heliSim.position);
        } else {
          // Idle figures, decoupled from which zone is the single LIT target (so an evac shows ALL
          // the waiting families, not just the next one). A LOAD zone shows crew while it still has
          // someone to give — a single cabin until it's picked up (and NOT once the fire took them),
          // the reusable base while crews remain. An UNLOAD zone shows them once SET DOWN.
          const show =
            v.role === 'load'
              ? v.single
                ? !v.done && !v.lost
                : delivered < total
              : v.single
                ? v.done
                : delivered > 0;
          figs.setMode(show ? 'standing' : 'hidden');
        }
      }
    }

    // --- Backburn (torch missions): lay the control-line backfire. Fly each marked segment LOW with
    // IGNITE (the DROP button) held; lighting a segment seeds a real backfire — it burns the fuel out and
    // scorches a permanent firebreak that stalls the head — and its marker goes from ember-orange to
    // spent. Laying the whole line meets the `backburn` objective (the win latches before the head lands). ---
    if (this.backburn) {
      if (!frozen && !this.heliSim.crashing && this.payloadMode === 'torch' && c.drop && this.heliSim.agl <= MISSIONS.torchAgl) {
        const lit = this.backburn.tryLight(this.heliSim.position.x, this.heliSim.position.z, MISSIONS.torchLightRadius);
        if (lit) {
          this.fireSystem.igniteAt(lit.x, lit.z, MISSIONS.torchIgniteRadius, MISSIONS.torchIgniteHeat);
          this.audio.playSquelch('info'); // a blip per segment laid
        }
      }
      const bbViews = this.backburn.views;
      for (let i = 0; i < this.backburnMeshes.length; i++) {
        this.backburnMeshes[i].setState(bbViews[i].lit ? 'done' : 'active');
      }
    }

    // Dim the green HOME beacon column while the heli is parked on (or in a low hover right over) its
    // pad — the additive marker otherwise fires straight up through the parked airframe at cold-start
    // and clutters the view. It pops back as soon as you climb away, so it still guides you home. The
    // painted ring/pad always stay. (Only the green home zones are registered here — the cyan crew LZs
    // keep their beacon so the active target still reads while you set down on it.)
    if (this.homeBeacons.length) {
      const hx = this.heliSim.position.x;
      const hz = this.heliSim.position.z;
      const low = this.heliSim.agl < 15; // still on the deck / a low hover, not overflying home at altitude
      for (let i = 0; i < this.homeBeacons.length; i++) {
        const b = this.homeBeacons[i];
        const onPad = low && Math.hypot(hx - b.x, hz - b.z) < MISSIONS.lzRadius;
        b.zone.setBeaconVisible(!onPad);
      }
    }

    // Markers glow so you can find them from far off, and fade to plain paint as you arrive.
    const eye = this.chase.camera.position;
    for (const m of this.lzMeshes) m.setViewDistance(eye.distanceTo(m.group.position));
    for (const m of this.backburnMeshes) m.setViewDistance(eye.distanceTo(m.group.position));
    for (const b of this.homeBeacons) b.zone.setViewDistance(eye.distanceTo(b.zone.group.position));

    // --- C3 fire dynamics: burn + fuel depletion + wind/slope spread; fires damage any
    // structures they reach. The MISSION decides win/lose (below), not these directly. ---
    if (!frozen) {
      this.fireSystem.update(dtMs, this.wind);
      if (this.roam) this.stepRoam(dt, c.drop);
      else if (this.living) this.stepProvince(dt); // Living Province: emit dispatch calls + run the shift
      else if (this.endless) this.stepEndless(dt); // Open Skies: top up fires + tally the live score
      this.structures.update(dtMs, this.fireSystem.active());
      const sig = this.missionSignals();
      this.runtime.update(sig);
      // Reactive arc: fire the mission's authored beats for the current state, then execute their
      // actions. This is the ONLY mission layer that touches the world/HUD/audio (the director is pure).
      if (!this.director.spent) {
        const actions = this.director.update(sig, this.runtime);
        // Apply any WIND shift FIRST, so a same-beat ignite lays its new fire along the NEW wind
        // (the ignite reads wind.intendedVx/Vz — the heading the gust is now easing toward).
        for (let i = 0; i < actions.length; i++) if (actions[i].do === 'wind') this.runMissionAction(actions[i]);
        for (let i = 0; i < actions.length; i++) if (actions[i].do !== 'wind') this.runMissionAction(actions[i]);
      }
      if (this.runtime.state !== 'active') this.latchOutcome();
    }
    // C5: repack the live fire field into the shared DataTexture the terrain chars/glows from —
    // the continuous burn the player sees. O(cells) memcpy after the sim steps; skipped while frozen
    // (won/lost) since the field normally can't change then — EXCEPT a replayed peer douse (Open Skies,
    // stepPresence runs even while frozen), which sets `fireFieldDirty` so the char/glow/scar follow the
    // extinguished cells within a frame instead of lagging until we unfreeze.
    if (!frozen || this.fireFieldDirty) {
      if (this.world.raster) this.fireField.packAround(this.fireSystem.fieldView(), this.chase.camera.position.x, this.chase.camera.position.z);
      else this.fireField.pack(this.fireSystem.fieldView());
      this.fireFieldDirty = false;
    }
    // Sync the fixed fire-mesh pool to the sim's active fires (burned-out + put-out vanish).
    // C4: a fire within the wash radius of a low heli gets fanned (cosmetic flame whip).
    const activeFires = this.fireSystem.active();
    const washX = this.heliSim.position.x;
    const washZ = this.heliSim.position.z;
    for (let i = 0; i < this.fireMeshes.length; i++) {
      const m = this.fireMeshes[i];
      const f = activeFires[i];
      if (f) {
        m.group.visible = !this.flames;
        if (this.flames) continue;
        m.group.position.set(f.x, f.y + this.drawOffset(f.x, f.z), f.z);
        m.setIntensity(f.intensity / FIRE3D.maxIntensity);
        m.setSize(f.size); // C3.1: footprint grows with the fire's size class
        const fanFall = Math.max(0, 1 - Math.hypot(f.x - washX, f.z - washZ) / WASH.fanRadius);
        m.setFan(this.wash.surface * fanFall * WASH.fanStrength);
        m.flicker(this.elapsed);
      } else if (m.group.visible) {
        m.group.visible = false;
      }
    }
    this.flames?.update(dt, this.fireSystem.fieldView(), this.chase.camera.position, this.wind, (x, z) => this.wash.surface * Math.max(0, 1 - Math.hypot(x - washX, z - washZ) / WASH.fanRadius) * WASH.fanStrength);
    // --- Airframe health: a hard-landing IMPACT model only — a high-sink floor contact dents the
    // airframe (toughness divides it), repair grounded/slow at a base. Zero health → crash (instant
    // fail, any mission). Flying low through fire, scraping the bucket, and overspeed no longer cook
    // the airframe — FUEL is the resource that ticks down and forces a return to base (FuelSim). ---
    if (!frozen && !this.heliSim.crashing) {
      const hpBefore = this.healthSim.health;
      this.healthSim.update(dt, {
        impact: this.heliSim.landingImpact,
        repairing: this.canRefuel(),
        // A contact on the water floor (a scoop) is cushioned — it can dent but never explodes, so a
        // firm scoop descent isn't a death sentence (the explosion gate is for slamming the ground).
        overWater: this.roofY === null && this.world.isOverWater(this.heliSim.position.x, this.heliSim.position.z),
      });
      // A hard landing dents the airframe SILENTLY in the model — players never noticed the number drop.
      // Detect the loss here (delta > 0 only on a damage frame; repair raises it) and FIRE feedback:
      // a red impact flash + a severity-scaled Dispatch warning + a squelch. A short cooldown means a
      // touchdown that bottoms out over a couple frames reads as one hit, not a burst.
      if (this.airframeHitCd > 0) this.airframeHitCd -= dt;
      const hpLost = hpBefore - this.healthSim.health;
      if (hpLost > 0.001 && this.airframeHitCd <= 0 && !this.healthSim.dead) {
        this.airframeHitCd = 0.8;
        this.hardLandings++; // score penalty: a denting touchdown
        this.reportAirframeHit(hpLost);
        if (this.roam) this.runRoam(this.roam.knock());
      }
      // Airframe destroyed: an unsurvivable slam (fatalImpact → explode in place) or ground down across
      // several bad landings. Either way the airframe is gone: wreck it.
      if (this.healthSim.dead && !this.won && !this.lost && !this.crashed) {
        this.wreck(this.healthSim.fatalImpact ? 'impact' : 'airframe');
      }
    }
    // Sync the structure meshes: char + progressive collapse with damage, flames + HDR glow while
    // burning, advance their flame animation, and edge-detect ignite/lost for the radio callouts.
    const sList = this.structures.list;
    this.structIgniteTimer -= dt;
    let newCabinIgnite = false;
    for (let i = 0; i < this.structureMeshes.length; i++) {
      const s = sList[i];
      const m = this.structureMeshes[i];
      m.setDamage(1 - s.health);
      m.setBurning(s.burning);
      m.flicker(this.elapsed);
      if (s.burning && !this.structBurnPrev[i]) {
        // Just caught fire. The base always announces (it's the lifeline); cabins are pooled behind a
        // cooldown so a hamlet lighting up doesn't spam the radio.
        if (s.kind === 'depot') this.hud.pushComms('warning', 'The base is alight. We lose it, we lose our fuel and water. Get on it!', 'alert');
        else newCabinIgnite = true;
      }
      if (s.destroyed && !this.structDeadPrev[i]) {
        this.hud.pushComms('warning', s.kind === 'depot' ? 'We’ve lost the base!' : 'A cabin’s gone. We couldn’t hold it.', 'alert');
      }
      this.structBurnPrev[i] = s.burning;
      if (s.destroyed && !this.structDeadPrev[i]) this.structFall[i]?.(); // burned down: nothing left to hit
      this.structDeadPrev[i] = s.destroyed;
    }
    if (newCabinIgnite && this.structIgniteTimer <= 0) {
      this.structIgniteTimer = STRUCT_FIRE.igniteCooldown;
      this.hud.pushComms('crew', 'Fire’s into the cabins. Structures alight down there.', 'warn');
    }
    // B3: point the fixed pool of hero fire-lights at the nearest hottest fires. Pass HEAT
    // (intensity × size) so a big blaze throws more, reachier light than a small spot.
    const lightTargets = activeFires.map((f) => ({ x: f.x, y: f.y, z: f.z, intensity: fireHeat(f) }));
    // A burning structure joins the candidate pool so a burning town actually lights the night (the
    // base reads hotter). The fixed 5-light pool still picks the top few by heat×proximity.
    for (const s of sList) {
      if (!s.burning || s.destroyed) continue;
      const heat = (s.kind === 'depot' ? STRUCT_FIRE.lightHeatDepot : STRUCT_FIRE.lightHeatCabin) * (0.5 + 0.5 * (1 - s.health));
      lightTargets.push({ x: s.x, y: s.y + 2, z: s.z, intensity: heat });
    }
    if (this.crash.fire > 0) lightTargets.push({ x: this.crash.at.x, y: this.crash.at.y + 2.5, z: this.crash.at.z, intensity: this.crash.fire });
    this.heroFire.update(lightTargets, this.heliSim.position, this.elapsed);

    // B4 heat haze: refresh the pooled fire-crown list the postfx HeatHaze pass reads. Pooled
    // (no per-frame alloc); entries past hazeCount keep heat 0 so the pass skips them.
    this.hazeCount = 0;
    for (let i = 0; i < activeFires.length && this.hazeCount < this.hazeSources.length; i++) {
      const f = activeFires[i];
      const s = this.hazeSources[this.hazeCount++];
      s.x = f.x;
      s.y = f.y;
      s.z = f.z;
      s.heat = fireHeat(f);
    }
    for (let i = this.hazeCount; i < this.hazeSources.length; i++) this.hazeSources[i].heat = 0;

    // B4/C3.1: per-fire smoke plumes — a big, hot fire emits MORE puffs per burst from a
    // HIGHER crown, and (in the shader) bigger/denser/darker ones, so its column towers and
    // obscures the seat of the fire. Then integrate the pool (rise + bend downwind).
    this.smokeAccum += dt;
    const puff = this.smokeAccum >= SMOKE.emitInterval;
    if (puff) this.smokeAccum -= SMOKE.emitInterval;
    if (puff) {
      const scx = this.chase.camera.position.x;
      const scz = this.chase.camera.position.z;
      for (const f of activeFires) {
        const heat = fireHeat(f);
        if (heat <= SMOKE.minIntensity) continue;
        const crown = f.y + SMOKE.crownBase + SMOKE.crownPerSize * f.size;
        // Floor of 2 so even a small spot fire throws a readable column, scaling up to a dense
        // wall of puffs for a big blaze (which then obscures its own seat).
        let puffs = 2 + Math.round(heat * (SMOKE.maxPuffsPerBurst - 2));
        // Distance-gate the spawn budget: a far fire (small on-screen) emits toward the FLOOR, so the
        // fixed pool isn't drained by columns the player can't see (which would starve near columns to
        // flicker on heavy stages). Floor of 2 keeps every fire's column present, never zero. O(1).
        const dist = Math.hypot(f.x - scx, f.z - scz);
        const near = THREE.MathUtils.clamp(
          1 - (dist - SMOKE.spawnNearDist) / (SMOKE.spawnFarDist - SMOKE.spawnNearDist),
          0,
          1,
        );
        puffs = 2 + Math.round((puffs - 2) * near);
        const at = this.hotSpot;
        for (let k = 0; k < puffs; k++) {
          if (!this.flames || !this.fireSystem.hotSpot(f, Math.random, at)) this.smoke.emit(f.x, crown, f.z, heat, this.flames ? f.grass : 0);
          else if (Math.random() < 1 - at.grass * (1 - PLUME.grass.share)) {
            // Forest smoke gathers towards the middle of the fire; grass smoke comes off the line where it burns.
            const pull = PLUME.pull * (1 - at.grass);
            this.smoke.emit(at.x + (f.x - at.x) * pull, at.y + 1.5 + (crown - f.y - 1.5) * (1 - at.grass), at.z + (f.z - at.z) * pull, heat, Math.max(at.grass, f.grass * 0.7)); // a few trees in a burning field don't make a column of their own
          }
        }
      }
      // Burning structures throw their own column off the rooftop — the base belches a heavy one.
      for (const s of sList) {
        if (!s.burning || s.destroyed) continue;
        const heat = THREE.MathUtils.clamp(STRUCT_FIRE.flameBase + (1 - s.health) * STRUCT_FIRE.flameGain, 0, 1);
        const crown = s.y + (s.kind === 'depot' ? STRUCT_FIRE.smokeCrownDepot : STRUCT_FIRE.smokeCrownCabin);
        const puffs = s.kind === 'depot' ? STRUCT_FIRE.smokePuffsDepot : STRUCT_FIRE.smokePuffsCabin;
        for (let k = 0; k < puffs; k++) this.smoke.emit(s.x, crown, s.z, heat);
      }
    }
    this.smoke.update(dt, this.wind.vx, this.wind.vz, this.chase.camera, this.skyLights);

    // Cinematic embers/sparks — stream up off the flame body of each burning fire, scaled
    // by heat, then integrate the pool (buoyant rise → arc over → bend downwind → twinkle).
    this.emberAccum += dt;
    const spark = this.emberAccum >= EMBERS.emitInterval;
    if (spark) this.emberAccum -= EMBERS.emitInterval;
    if (spark) {
      for (const f of activeFires) {
        const heat = fireHeat(f);
        if (heat <= EMBERS.minHeat) continue;
        const crown = f.y + 1.5 + 6 * f.size; // sparks leave the flame body, low-to-mid
        const n = 1 + Math.round(heat * (EMBERS.maxPerBurst - 1));
        const at = this.hotSpot;
        for (let k = 0; k < n; k++) {
          if (!this.flames || !this.fireSystem.hotSpot(f, Math.random, at)) this.embers.emit(f.x, crown, f.z, heat);
          else if (Math.random() > at.grass * 0.8) this.embers.emit(at.x, at.y + 1 + (1 - at.grass) * 14 * Math.random(), at.z, heat); // off the crowns, hardly any off grass
        }
      }
      // Sparks off burning structures (the base showers more).
      for (const s of sList) {
        if (!s.burning || s.destroyed) continue;
        const heat = THREE.MathUtils.clamp(STRUCT_FIRE.flameBase + (1 - s.health) * STRUCT_FIRE.flameGain, 0, 1);
        const rate = s.kind === 'depot' ? STRUCT_FIRE.emberRateDepot : STRUCT_FIRE.emberRateCabin;
        const n = Math.max(1, Math.round(heat * EMBERS.maxPerBurst * rate));
        const crown = s.y + (s.kind === 'depot' ? 3 : 1.5);
        for (let k = 0; k < n; k++) this.embers.emit(s.x, crown, s.z, heat);
      }
    }
    this.embers.update(dt, this.wind.vx, this.wind.vz, this.elapsed);

    // --- Sun shadow follows the aircraft; camera trails it; HUD reflects state ---
    const hp = this.heliSim.position;
    // Time-of-day ARC (endless/living modes): the atmosphere lerps golden → ember dusk on the same
    // clock as the dispatch fire-weather escalation, so the world darkens as the fight peaks. Pure
    // uniform/colour writes (applyAtmosphereLive mutates the fog in place; the dome colours are live
    // uniforms; the moving sunOffset feeds the SAME per-frame sun-follow + shadow pass below) —
    // zero added GPU, ~a dozen lerps of CPU. Authored missions keep their fixed preset.
    if (TOD_ARC.enabled && (this.endless || this.living)) {
      const city = !!this.world.city || !!this.roam; // the long clock
      const raw = Math.min(1, this.missionElapsed / Math.max(1, city ? TOD_ARC.citySec : TOD_ARC.fullSec)) * TOD_ARC.max;
      const t = city ? Math.min(1, Math.max(0, raw * 2.5 - 1)) : raw * raw * (3 - 2 * raw); // smoothstep: eases out of golden, settles into dusk
      // Free roam's clock runs longer: clear daylight, golden hour at two fifths, dusk at four fifths, then night.
      const p =
        city && raw < 0.4 ? lerpPreset(SKY_PRESETS.day, SKY_PRESETS.golden, raw * 2.5, this.liveSky) :
        city && raw > 0.8 ? lerpPreset(SKY_PRESETS.dusk, NIGHTFALL, raw * 5 - 4, this.liveSky) :
        lerpPreset(SKY_PRESETS.golden, SKY_PRESETS.dusk, t, this.liveSky);
      applyAtmosphereLive(this.scene, this.sun, this.hemi, p);
      this.fillShadows();
      this.farFog();
      this.sunOffset.copy(p.sunDir).multiplyScalar(SUN_DISTANCE);
      if (!this.realSky) {
        (this.skyUniforms.uZenith.value as THREE.Color).copy(p.zenith);
        (this.skyUniforms.uHorizon.value as THREE.Color).copy(p.horizon);
        (this.skyUniforms.uSunHalo.value as THREE.Color).copy(p.sunHalo);
      }
      // The grade warms with the escalation — the reactive-lens half of the same story.
      this.lens.warmPush = t * GRADE.weatherWarm;
    }
    // The sun rides at the mission's time-of-day offset (set once from the preset's sunDir —
    // or per frame by the arc above): low + raking for dawn/golden/dusk, high overhead for noon.
    // The god-ray pass reads this direction (via frame.uSunDir) so the shafts emanate from
    // wherever the sun actually sits.
    this.sun.position.copy(hp).add(this.sunOffset);
    this.sun.target.position.set(hp.x, hp.y, hp.z);
    // Bombing-run assist (portrait readability, concern 6): when lining up a drop — low, slow, carrying
    // water near a fire — arm the camera's gentle look-down so the impact zone shows. ChaseCamera eases
    // it in/out and ignores it while free-looking.
    const armBombing =
      CAMERA.bombingRun &&
      this.payloadMode === 'water' &&
      this.water >= CAMERA.bombingArmWater &&
      this.heliSim.agl < CAMERA.bombingArmAgl &&
      this.heliSim.speed < CAMERA.bombingArmSpeed &&
      this.nearestFireDist(hp.x, hp.z, activeFires) < CAMERA.bombingArmFireDist
        ? 1
        : 0;
    // Spool progress (0..1) drives the cold-start fly-in pull-out; 1 once the engine is up (or under a
    // QA skip) so the camera holds the normal flight trail thereafter.
    const spool = this.engineStarted ? 1 : this.rotorRpm;
    // Operated-camera signals (plain numbers — the sim boundary holds): airspeed widens the lens,
    // the airframe's VISUAL bank (sim bank × the model's chirality sign) leans the view into turns,
    // and rotor wash in ground effect + fire proximity feed the continuous shake floor. Impulse
    // kicks (drop recoil / douse thump / hard landing / strike / detonation) arrive via chase.kick
    // at their events.
    const speed01 = Math.min(1, this.heliSim.speed / FLIGHT.maxSpeed);
    const visualBank = this.heliSim.bank;
    const heatProx = Math.max(0, 1 - this.nearestFireDist(hp.x, hp.z, activeFires) / CAMERA.rumbleHeatDist);
    const downed = this.crashed || this.heliSim.crashing;
    const rumble = downed
      ? 0
      : this.wash.surface * CAMERA.rumbleWash + heatProx * CAMERA.rumbleHeat + this.rotorLoad * AIR.shudder;
    this.chase.slung = !this.heliSim.bare;
    // Through a crash the camera backs off and keeps its own heading while the helicopter spins and tumbles in front of it.
    this.chase.standBack = downed;
    if (downed) {
      this.crashYaw += CRASH.orbit * dt;
      this.crashEye.lerp(this.heliSim.position, 1 - Math.exp(-CRASH.follow * dt));
    }
    this.chase.update(dt, downed ? this.crashEye : this.heliSim.position, downed ? this.crashYaw : this.heliSim.yaw, this.input.look, armBombing, spool, speed01, downed ? 0 : visualBank, rumble);
    // A tower behind you would hide everything: come in until the view is clear.
    const [lens, craft] = [this.chase.camera.position, this.heliSim.position];
    _clear.set(craft.x, craft.y + 3, craft.z);
    const far = lens.distanceTo(_clear);
    // Look a little past the camera, so it starts moving before a wall reaches it, and glide: a tower flicking past must not
    // snap the view in and out.
    _beyond.lerpVectors(_clear, lens, 1.25);
    const want = Math.max(Math.min(1, this.solids.sight(_clear, _beyond) * 1.25), Math.min(1, CITY.solid.eye / far));
    this.eyeRoom += (want - this.eyeRoom) * (1 - Math.exp(-(want < this.eyeRoom ? 9 : 1.4) * dt));
    if (this.eyeRoom < 0.999) lens.lerpVectors(_clear, lens, this.eyeRoom);
    this.updateAir(dt);
    this.realSky?.update(this.frame.uSunDir.value, this.chase.camera, this.scene);
    this.skyDome.position.copy(this.chase.camera.position); // keep the sky centered on the eye
    // Ambient amber motes drift in the air around the eye and thicken near a blaze (atmosphere).
    const cam = this.chase.camera.position;
    this.ambientEmbers.update(dt, cam.x, cam.y, cam.z, this.wind.vx, this.wind.vz, this.elapsed, activeFires, FIRE3D.maxIntensity);
    // Forest LOD: only keep the tree chunks near the camera (frustum culling drops the
    // rest); centered on the eye so chunks ahead/behind toggle correctly.
    this.stream(STREAMED.budgetMs);
    const share = this.forestShare(dt);
    this.forest.cull(this.chase.camera.position.x, this.chase.camera.position.z, share);
    const patch = this.forestNear.object.position; // the sync near-spawn patch is built around its own origin
    this.forestNear.cull(this.chase.camera.position.x - patch.x, this.chase.camera.position.z - patch.z);
    for (const ring of this.hoverRings) ring.cull(this.chase.camera.position.x, this.chase.camera.position.z); // low-hover tree walls
    this.traffic?.update(dt, this.heliSim.position.x, this.heliSim.position.z);
    this.groves?.cull(this.chase.camera.position.x, this.chase.camera.position.z, share); // null until the deferred build runs
    this.snags?.cull(this.chase.camera.position.x, this.chase.camera.position.z, share);
    // C5: trees the fire field reaches ignite, char, and collapse into black snags.
    const fireHeatAt = (x: number, z: number): number => this.fireSystem.heatAt(x, z);
    const alight = (x: number, z: number, r: number): boolean => this.fireSystem.burningNear(x, z, r);
    this.forest.updateFire(dt, fireHeatAt, alight);
    this.groves?.updateFire(dt, fireHeatAt, alight);
    this.fauna.update(dt, this.elapsed, this.chase.camera.position, fireHeatAt); // wildlife bob/wander/flee + cull

    // C5: BLINDING SMOKE — thicken a full-screen veil when the camera is downwind of (inside)
    // a plume. Sample fire heat UPWIND of the eye (smoke drifts downwind from the fire); fade
    // it out at altitude so climbing out of the column restores visibility (read the wind!).
    {
      const cp = this.chase.camera.position;
      const wl = Math.hypot(this.wind.vx, this.wind.vz);
      const ux = wl > 1e-3 ? this.wind.vx / wl : 0;
      const uz = wl > 1e-3 ? this.wind.vz / wl : 0;
      const R = FIRE3D.smokeBlindRadius;
      const thick = (x: number, z: number): number => this.fireSystem.heatAt(x, z) * (1 - 0.55 * this.fireSystem.grassUnder(x, z)); // you can see through grass smoke
      let s = thick(cp.x, cp.z);
      for (const d of [0.4, 0.75, 1.0]) {
        s = Math.max(s, thick(cp.x - ux * R * d, cp.z - uz * R * d));
      }
      const aglFade = THREE.MathUtils.clamp(1 - (this.heliSim.agl - 90) / 170, 0, 1);
      const target = Math.min(FIRE3D.smokeBlindMax, s * 1.3) * aglFade;
      this.smokeVeil += (target - this.smokeVeil) * Math.min(1, 4 * dt);
      this.hud.setSmoke(this.smokeVeil);
    }

    // --- Reactive lens easing: smoke dims the exposure (smoked-out glass — main.ts routes this to
    // toneMappingExposure, so even the low tier's bare renderer gets it), the douse flash and the
    // damage vignette decay exponentially toward rest. warmPush is written by the time-of-day arc. ---
    {
      const L = this.lens;
      const expTarget = 1 - GRADE.smokeExposureDrop * this.smokeVeil;
      L.exposure += (expTarget - L.exposure) * Math.min(1, 6 * dt);
      L.flash *= Math.max(0, 1 - GRADE.flashDecay * dt);
      if (L.flash < 1e-3) L.flash = 0;
      L.vignettePulse *= Math.max(0, 1 - GRADE.damageDecay * dt);
      if (L.vignettePulse < 1e-3) L.vignettePulse = 0;
    }

    // --- Animate the water: age ripples, spawn rings from scoop/drop, tick the
    // shared time/wind/sun uniforms once for every material that reads them. ---
    this.ripples.update(dt);
    this.rippleTimer -= dt;
    if (this.rippleTimer <= 0) {
      if (dropping) {
        // Rings appear where the water LANDS — the wind-drifted impact center (resolveDrop set _drop
        // this frame), not under the bucket — so the splash agrees with the doused cells + the spray.
        this.ripples.spawn(this._drop.cx, this._drop.cz, WATER.dropStrength);
        this.rippleTimer = 0.1;
      } else if (scooping) {
        this.ripples.spawn(this.bucketSim.position.x, this.bucketSim.position.z, WATER.dipStrength);
        this.rippleTimer = 0.18;
      }
    }

    // C4 rotor downwash on water: when the heli flies low over a lake, the wash dimples
    // the surface into concentric rings emanating from beneath it (separate cadence from
    // the bucket dip/drop rings; punch scales with how hard the wash reaches the surface).
    this.washRippleTimer -= dt;
    if (this.wash.surface > 0.05 && this.washRippleTimer <= 0 && this.world.isOverWater(washX, washZ)) {
      this.ripples.spawn(washX, washZ, WASH.rippleStrength * this.wash.surface);
      this.washRippleTimer = WASH.rippleInterval;
    }
    // Share the downwash disc with the foliage shader (canopy bends outward beneath the heli).
    this.frame.setWash(washX, washZ, WASH.foliageRadius, this.wash.surface);

    // --- Water-drop spray: pour droplets from the bucket mouth while dropping, then
    // integrate them (gravity + impact). Droplets that land on a lake nudge a ripple. ---
    this.sprayAccum += dt;
    const leaking = dropping || (scraping && this.water > 0); // dump OR slop-from-scrape
    this.netLeaking = leaking; // broadcast (Open Skies) so peers pour spray from our bucket too
    if (leaking && this.sprayAccum >= SPRAY.emitInterval) {
      this.sprayAccum = 0;
      // Launch the sheet from the bucket mouth, but carry the WIND as a constant velocity so a droplet
      // that lives ~its life drifts the same offset resolveDrop applied to the douse center — the
      // visible curtain blows downwind exactly as far as the water actually lands.
      this.spray.emit(
        this.bucketSim.position.x,
        this.bucketSim.position.y,
        this.bucketSim.position.z,
        this.heliSim.velX + this.wind.vx * DROP_PHYSICS.windDriftGain,
        this.heliSim.velZ + this.wind.vz * DROP_PHYSICS.windDriftGain,
      );
    }
    this.spray.setLight(this.sun, this.hemi);
    this.spray.update(dt, (x, z) => this.surfaceAt(x, z), (x, z) => {
      if (this.world.isOverWater(x, z) && Math.random() < 0.15) this.ripples.spawn(x, z, WATER.dipStrength);
    });

    // --- Predicted-impact ring (concern 1 + 6): while carrying water low, draw a ground ring at the
    // SAME wind-drifted center + footprint the douse would use, colored by quality — green (will bite) /
    // amber (too high, dispersed) / red (no fire under it, you'll miss). Hidden when cruising high or
    // with no fire in reach. It's literally a visualization of resolveDrop, so what you aim is what hits. ---
    if (this.payloadMode === 'water' && this.water > 0 && !this.won && !this.lost) {
      const pm = this.resolveDrop(this.bucketSim.position.x, this.bucketSim.position.z, this.bucketSim.position.y);
      const nearFire = this.nearestFireDist(pm.cx, pm.cz, activeFires);
      if (pm.agl >= DROP_FX.markerShowAGL || nearFire > DROP_FX.markerHideDist) {
        this.dropMarker.hide();
      } else {
        let color: number;
        let opacity: number;
        if (nearFire > DROP_FX.markerWideDist) {
          color = DROP_FX.markerColorWide; // a fire's in reach but your predicted center misses it
          opacity = DROP_FX.markerMinOpacity + 0.18;
        } else if (!pm.inBand) {
          color = DROP_FX.markerColorTooHigh; // over the fire but too high → fades toward min as you climb
          const k = Math.min(1, Math.max(0, (pm.agl - DROP_PHYSICS.bandHi) / (DROP_FX.markerShowAGL - DROP_PHYSICS.bandHi)));
          opacity = DROP_FX.markerMaxOpacity + (DROP_FX.markerMinOpacity - DROP_FX.markerMaxOpacity) * k;
        } else {
          color = DROP_FX.markerColorInBand; // dead on — this drop bites
          opacity = DROP_FX.markerMaxOpacity;
        }
        this.dropMarker.show(pm.cx, pm.cz, pm.radius * DROP_FX.ringScale, color, opacity, this.world.groundHeightAt(pm.cx, pm.cz) + this.drawOffset(pm.cx, pm.cz));
      }
    } else {
      this.dropMarker.hide();
    }

    // --- Fire-HEAD chevrons: mark each active fire's advancing (downwind) head so the player can read
    // where to drop. The chevron sits on the leading edge and POINTS the way the fire runs; opacity
    // scales with the fire's heat relative to the strongest head (so the main head pops) and pulses. ---
    {
      const wl = Math.hypot(this.wind.vx, this.wind.vz);
      const wux = wl > 1e-3 ? this.wind.vx / wl : 1;
      const wuz = wl > 1e-3 ? this.wind.vz / wl : 0;
      let maxHeat = 0;
      for (let i = 0; i < activeFires.length; i++) {
        const h = fireHeat(activeFires[i]);
        if (h > maxHeat) maxHeat = h;
      }
      const pulse = 1 - FIREHEAD.pulseDepth * (0.5 + 0.5 * Math.sin(this.elapsed * FIREHEAD.pulseHz * Math.PI * 2));
      let shown = 0;
      for (let i = 0; i < activeFires.length; i++) {
        const f = activeFires[i];
        const heat = fireHeat(f);
        if (heat < FIREHEAD.minHeat) continue;
        const lead = FIREHEAD.lead * (0.4 + 0.6 * f.size) * (0.3 + 0.7 * Math.min(1, wl));
        const hx = f.x + wux * lead;
        const hz = f.z + wuz * lead;
        const rel = maxHeat > 0 ? heat / maxHeat : 1;
        if (rel < FIREHEAD.minShare) continue;
        const opacity = FIREHEAD.baseOpacity * (FIREHEAD.minOpacityFrac + (1 - FIREHEAD.minOpacityFrac) * rel) * pulse;
        this.fireHeads.show(shown, hx, hz, this.world.groundHeightAt(hx, hz) + this.drawOffset(hx, hz), wux, wuz, f.size, opacity);
        shown++;
      }
      this.fireHeads.hideFrom(shown);
    }

    this.frame.update(dt, this.wind.vx, this.wind.vz, this.sun.position, this.sun.target.position);

    const fires = this.others ? activeFires.filter((f) => !this.others!.owns(f.x, f.z)) : activeFires; // the other pilots have theirs in hand
    const firesLeft = fires.length;

    // --- Interactive first-flight coach: read the loop state we just computed and drive the overlay +
    // control spotlight. Inert (active=false) on every mission but a new pilot's first mission. ---
    if (!this.coachCompleted && (this.coach.active || this.coachShown)) {
      const cs = this.coach.update({
        dt,
        engineStarted: this.engineStarted,
        inBriefing: this.inBriefing,
        frozen,
        speed: this.heliSim.speed,
        yawRate: Math.max(Math.abs(c.turn), Math.abs(c.lateral)),
        overWater,
        scooping,
        water: this.water,
        capacity: this.capacity,
        dropping,
        firesLeft,
        won: this.won,
        lost: this.lost,
      });
      if (cs.kind === 'running') {
        if (!this.coachShown) {
          this.hud.showCoach({ onSkip: () => this.skipCoach() });
          this.coachShown = true;
        }
        this.hud.setCoach(cs.prompt);
        this.input.setHighlight(cs.prompt.highlight);
      } else if (cs.kind === 'complete') {
        this.coachCompleted = true;
        markTutorialDone();
        this.hud.completeCoach();
        this.input.setHighlight(null);
      } else if (this.coachShown) {
        // Inactive after it had been running → the mission ended (loss); fold the coach away.
        this.hud.hideCoach();
        this.coachShown = false;
        this.input.setHighlight(null);
      }
    }

    // Crew missions guide to the next zone; water missions warn on scrape, else guide the scoop. On a
    // mixed mission the hint follows the RIGGED loadout, and a "re-rig at base" cue shows once set down.
    const swapHint =
      this.loadouts.length > 1 && this.atHomeBaseLanded()
        ? `⇄ SWAP / G → re-rig to the ${this.loadouts[(this.loadoutIdx + 1) % this.loadouts.length] === 'water' ? 'bucket' : 'crew sling'}`
        : null;
    const hint =
      swapHint ??
      (this.crew && this.payloadMode === 'crew'
        ? this.crew.hint()
        : scraping
          ? this.water > 0
            ? 'Bucket dragging. Climb! (spilling water)'
            : 'Bucket dragging. Climb!'
          : this.noBucketHint() ?? this.scoopHint(overWater, scooping));

    // Open Skies live presence: broadcast our pose + render ghost pilots. Outside the frozen guard so
    // remote pilots keep flying even while our own sim is paused (cold start / crash). No-op when solo.
    if (this.endless) this.stepPresence(dt);
    if (this.others) this.stepOthers(dt);

    // Drive the DROP "bucket": the water level rises/drains inside the action button (carry + spend
    // fused into one element). Inactive on crew/torch loadouts (no bucket on the line); "detached"
    // reads NO until a fresh bucket is rigged at a base.
    this.input.setBucket(this.capacity > 0 ? this.water / this.capacity : 0, {
      active: this.payloadMode === 'water' && this.rig !== 'torch',
      scooping,
      detached: this.payloadMode === 'water' && !this.bucketAttached,
    });

    this.hud.update({
      water: this.water,
      waterMax: this.capacity,
      scooping, // bucket actively filling → the HUD glows the water bar so "keep dipping" reads
      bucketDetached: !this.roam && this.payloadMode === 'water' && !this.bucketAttached, // jettisoned → water pod reads "NO BUCKET"

      health: this.crashed || this.heliSim.crashing ? 0 : this.healthSim.health, // a tree strike ends the aircraft without wearing it down first
      healthLow: this.healthSim.low,
      firesLeft,
      hint,
      won: this.won,
      // MSL altimeter: height above the sea-level datum — rises whenever you climb,
      // independent of the terrain below (fixes "reads low when high over a hill").
      altFt: Math.max(0, (this.heliSim.position.y - SEA_LEVEL) * FT_PER_UNIT),
      // Radar altitude: true height above the surface (water or ground) directly below —
      // the number you fly down to the pad on, and what the LOW warning keys off.
      raFt: Math.max(
        0,
        (this.heliSim.position.y - this.surfaceAt(this.heliSim.position.x, this.heliSim.position.z)) *
          FT_PER_UNIT,
      ),
      speed: this.heliSim.speed * KT_PER_UNIT, // knots airspeed
      vertSpeed: this.heliSim.vertSpeed * FPM_PER_UNIT, // ft/min
      heliX: this.heliSim.position.x,
      heliZ: this.heliSim.position.z,
      yaw: this.heliSim.yaw,
      windKt: this.wind.strength * FLIGHT.windSpeed * KT_PER_UNIT,
      windDir: this.wind.angle, // Wind.vx/vz = cos/sin(angle) → blows toward `angle`
      fires: this.refillFireRadar(fires),
      lakes: this.lakeRadar ?? (this.lakeRadar = this.lakes.map((l) => ({ x: l.x, z: l.z, r: l.r }))),
      worldSize: WORLD3D.size, // bounding square (= fire-field/burn-overlay extent), unchanged
      worldSizeX: this.world.sizeX, // true playfield rect — drives the radar's satellite-map blit
      worldSizeZ: this.world.sizeZ,
      // C3 stakes: structures to defend, the threat gauge, lose state + final score.
      structures: sList.map((s) => ({ x: s.x, z: s.z, kind: s.kind, health: s.health, burning: s.burning })),
      // Refuel bases (home + forward pads) — radar markers + the low-fuel RTB cue point to the nearest.
      bases: this.roam ? [this.nearestBase()] : this.baseSites, // twenty rim pointers would point nowhere
      threat: this.structures.threat,
      threatName: this.structures.threatName,
      lost: this.lost,
      score: this.finalScore,
      // Campaign layer: live objective checklist, fuel gauge, crew landing-zone radar blips. The open-world
      // modes (Open Skies + Living Province) hide the checklist entirely — they use the LIVE pilots+points
      // readout (`live`, below) instead; only the campaign/sandbox renders the objective ledger.
      objectives: this.endless ? undefined : this.runtime.tracker,
      ping: this.stepPing(),
      fuel: this.fuelSim ? this.fuelSim.fuel : undefined,
      fuelLow: this.fuelSim ? this.fuelSim.low : undefined,
      zones: this.roam ? this.roamPins() : this.crew ? this.crew.views.map((v) => ({ x: v.x, z: v.z, active: v.active, done: v.done, home: v.home, lost: v.lost })) : undefined,
      // Open-world LIVE readout (Open Skies / Living Province): pilots in the sky (you + ghost peers) + the
      // running points total. Replaces the old province "DISPATCH" shift panel + the FFA "Points" objective
      // row. In a solo round there are no peers, so it reads 1 pilot (you) + your banked points.
      roam: this.roam?.hud(this.heliSim.position, this.fillAt && Math.hypot(this.fillAt.x - this.heliSim.position.x, this.fillAt.z - this.heliSim.position.z)),
      traffic: this.others?.pilots,
      landed: !!this.roam && this.setDown(),
      live: this.endless ? { pilots: (this.remotePilots?.count ?? 0) + 1, points: this.ffaScore } : undefined,
      townPins: this.living && this.province ? this.province.townPins(this.provTownPins) : undefined,
      shiftReport: this.provShiftResult ?? undefined, // set once the shift ends → the SHIFT REPORT debrief

      // Crew aboard count + live board/disembark dwell → the strip's crew icon + the BOARDING bar.
      crew: this.crew
        ? {
            onboard: this.crew.onboard,
            delivered: this.crew.delivered,
            total: this.crew.total,
            mode: this.crew.mode,
            progress: this.crew.progress,
          }
        : undefined,
      // Debrief summary (only meaningful at outcome; the banner reads it when it shows).
      debrief:
        this.won || this.lost
          ? {
              firesOut: Math.max(0, this.firesInitial - firesLeft),
              firesTotal: this.firesInitial,
              structSaved: this.structures.aliveCount,
              structTotal: this.structures.total,
              crewDone: this.crew?.delivered ?? 0,
              crewTotal: this.crew?.total ?? 0,
              timeSec: this.missionElapsed,
              breakdown: this.runtime.breakdown ?? undefined, // line-itemed score + grade (null on a crash)
              cause: this.lost ? this.failCause() : undefined, // drives the blunt cause-aware loss sub-line
            }
          : undefined,
    });

    // --- Audio: constant rotor drone whose blade-slap swells with effort, plus
    // scoop/drop/win one-shots (edge-detected inside HeliAudio). ---
    this.audio.update({
      throttle: c.throttle,
      lift: c.lift,
      speed: this.heliSim.speed,
      maxSpeed: FLIGHT.maxSpeed,
      scooping,
      dropping,
      won: this.won,
      load: this.rotorLoad,
      rpm: this.rotorRpm, // cold-start spool: the drone winds up with the rotor
      engineHolding: !this.engineStarted && this.hud.engineHold, // crank only sounds while START is held
    });
  }

  private setPing(at: { x: number; z: number } | null): void {
    this.pingLight.group.visible = !!at;
    this.ping = null;
    if (!at) return;
    const y = this.surfaceAt(at.x, at.z);
    this.pingLight.group.position.set(at.x, y, at.z);
    this.ping = { ...at, y, near: this.pingAway(at) < PING.reach };
  }

  private pingAway(at: { x: number; z: number }): number {
    return Math.hypot(at.x - this.heliSim.position.x, at.z - this.heliSim.position.z);
  }

  /** Clears the ping once flown to, and works out where it stands in the view. One set where you already are waits until you have left. */
  private stepPing(): HudState['ping'] {
    const { ping } = this;
    if (!ping) return undefined;
    const away = this.pingAway(ping);
    if (away > PING.reach) ping.near = false;
    else if (!ping.near) {
      this.setPing(null);
      this.roamPanel?.say("You're there", undefined, true);
      return undefined;
    }
    const cam = this.chase.camera;
    this.pingLight.setViewDistance(this.pingLight.group.position.distanceTo(cam.position));
    cam.updateMatrixWorld();
    const eye = _ping.set(ping.x, ping.y + PING.lift, ping.z).applyMatrix4(cam.matrixWorldInverse);
    const ahead = eye.z < 0;
    const right = eye.x >= 0;
    eye.applyMatrix4(cam.projectionMatrix);
    const [sx, sy] = [(eye.x + 1) / 2, (1 - eye.y) / 2];
    const side = ahead && sx > PING.edge && sx < 1 - PING.edge ? 0 : right ? 1 : -1;
    const [top, bottom] = side ? PING.band : [0.12, 0.8];
    return {
      x: ping.x,
      z: ping.z,
      km: away / MAPGEO.realUnitsPerKm,
      sx: side === 0 ? sx : side > 0 ? 1 - PING.edge : PING.edge,
      sy: ahead ? THREE.MathUtils.clamp(sy, top, bottom) : (top + bottom) / 2,
      side,
    };
  }

  /** What the air does round the aircraft: rotor load (sound, shudder), tip vapour and the exhaust plume. */
  private updateAir(dt: number): void {
    if (this.airLevel === 'off') return;
    const sim = this.heliSim;
    const { smoothstep } = THREE.MathUtils;
    const speed01 = Math.min(1, sim.speed / FLIGHT.maxSpeed);
    const pull = Math.max(smoothstep(Math.abs(sim.bank), ...AIR.loadBank), smoothstep(sim.pitch, ...AIR.loadPull));
    const want = this.engineStarted && !sim.crashing && !this.lost ? pull * smoothstep(speed01, 0.35, 0.8) : 0;
    this.rotorLoad += (want - this.rotorLoad) * Math.min(1, AIR.loadEase * dt);

    const { group, rotor } = this.heli;
    group.updateMatrixWorld();
    const model = rotor.children[0] ?? null;
    if (model && this.rotorSize.of !== model) {
      // Blade reach: the longest horizontal half-side of the rotor in its own frame, whatever way it is turned now.
      const turned = rotor.rotation.y;
      rotor.rotation.y = 0;
      const pose = group.quaternion.clone();
      group.quaternion.identity();
      group.updateMatrixWorld(true);
      const size = new THREE.Box3().setFromObject(rotor).getSize(new THREE.Vector3());
      group.quaternion.copy(pose);
      rotor.rotation.y = turned;
      group.updateMatrixWorld(true);
      this.rotorSize = { of: model, radius: Math.max(size.x, size.z) / 2 };
    }
    const R = this.rotorSize.radius;
    const { sun, hemi } = this;
    this.vapourLight.copy(sun.color).multiplyScalar(sun.intensity * 0.32);
    for (const c of ['r', 'g', 'b'] as const) this.vapourLight[c] += hemi.color[c] * hemi.intensity * 0.6;
    this.rotorHub.setFromMatrixPosition(rotor.matrixWorld);
    // Mist scatters every colour alike: keep the brightness of the light but only part of its tint.
    const { r, g, b } = this.vapourLight;
    this.vapourLight.lerp(this.white.setScalar(Math.max(r, g, b)), 0.65);
    this.vortices?.update(dt, this.rotorHub, R, group.quaternion, this.rotorLoad, this.wind.vx * FLIGHT.windSpeed, this.wind.vz * FLIGHT.windSpeed, this.chase.camera.position, this.vapourLight);

    // Hot gas leaves the pipe behind the mast, streams aft and is left behind by the airspeed.
    this.exhaust.heat = this.airLevel === 'high' ? this.rotorRpm : 0;
    const [pipeX, pipeY] = this.heli.exhaust ?? [rotor.position.x - R * 0.34, rotor.position.y - R * 0.13];
    this.exhaust.from.set(pipeX, pipeY, 0).applyMatrix4(group.matrixWorld);
    this.exhaust.to
      .set(-AIR.exhaustLength * (0.6 + 0.4 * speed01), AIR.exhaustLength * 0.25 * (1 - speed01), 0)
      .applyQuaternion(group.quaternion)
      .add(this.exhaust.from);
  }

  /** Execute one reactive-beat action — the thin Game-side bridge from the pure director to the
   *  world / HUD / audio. Posts a radio line (+ squelch), ignites a flare-up, or shifts the wind. */
  private runMissionAction(a: MissionAction): void {
    if (a.do === 'comms') {
      const urgency = a.urgency ?? 'info';
      this.hud.pushComms(a.speaker, a.text, urgency);
      this.audio.playSquelch(urgency === 'info' ? 'info' : urgency === 'warn' ? 'warn' : 'alert');
    } else if (a.do === 'ignite') {
      // Use the wind the gust is easing TOWARD (intended), so a fire lit in the same beat as a wind
      // shift orients to the NEW wind, not the pre-shift vector.
      igniteFromPlacement(this.world, this.fireSystem, a.place, { vx: this.wind.intendedVx, vz: this.wind.intendedVz }, this.fireBoundX, this.fireBoundZ);
    } else if (a.do === 'wind') {
      this.wind.shiftTo(a.angle, a.strengthScale, a.ease);
    } else if (a.do === 'addObjective') {
      // A crew objective with no transport can never be delivered → it would softlock the mission.
      // Warn loud (authoring guardrail) rather than fail silently; the catalog always pairs these.
      if ((a.objective.kind === 'deliver' || a.objective.kind === 'evacuate') && !this.crew)
        console.warn('[mission] addObjective added a crew goal but this mission has no crew transport — give it a base `zones` endpoint or it cannot be completed.');
      this.runtime.addObjective(a.objective); // a rescue/task pops up mid-mission
    } else if (a.do === 'addZone') {
      this.addCrewZoneRuntime(a.zone); // its cabin/family appears in the world
    }
  }

  /**
   * Spawn a pop-up rescue endpoint at runtime (the `addZone` beat): resolve + refine to a flat
   * landable spot like the opening zones, drop its marker + waiting crew, register it as a landing pad
   * (so the flight floor eases for a touchdown), then hand it to the live transport. Requires the
   * mission to be crew-capable from the start (CrewTransport already built); otherwise a no-op.
   */
  private addCrewZoneRuntime(spec: ZonePlacement): void {
    if (!this.crew) {
      console.warn('[mission] addZone fired but this mission has no crew transport — give it a base `zones` endpoint to enable pop-up rescues.');
      return;
    }
    const refined = this.settleCrewZone(resolveCrewZone(this.world, spec));
    const gy = this.world.groundHeightAt(refined.x, refined.z);
    const lz = createLandingZone(!refined.single, MISSIONS.zoneSmoke, refined.single); // a base endpoint sits on the helipad → beacon-only
    lz.group.position.set(refined.x, gy, refined.z);
    this.scene.add(lz.group);
    this.lzMeshes.push(lz);
    if (!refined.single) this.homeBeacons.push({ zone: lz, x: refined.x, z: refined.z });
    this.addCrewFigures(refined, gy);
    this.crewZones.push(refined);
    this.landingPads.push({ x: refined.x, z: refined.z }); // ease the flight floor so the skids meet ground here
    this.crew.addZone(refined);
  }

  /** The people at a landing zone: a family where someone is being picked up in the field, fire crew otherwise. */
  private addCrewFigures(z: CrewZone, gy: number): void {
    const family = this.mission.objectives.some((o) => o.kind === 'evacuate') || (z.single && z.role === 'load');
    const pad = this.helipadXZ;
    // The home pad's deck stands above the ground around it; everywhere else they walk on the drawn terrain.
    const onPad = (x: number, y: number): boolean => !!pad && Math.hypot(x - pad.x, y - pad.z) < HELIPAD.radius;
    const figs = createCrewFigures({ family, groundAt: (x, y) => (onPad(x, y) ? this.world.groundHeightAt(pad!.x, pad!.z) + FLIGHT.landClearance : this.world.groundHeightAt(x, y) + this.drawOffset(x, y)) });
    figs.group.position.set(z.x, gy, z.z);
    this.scene.add(figs.group);
    this.crewFigures.push(figs);
  }

  /** Build the per-frame snapshot the mission evaluator reads (Game already tracks all of it). */
  private missionSignals(): MissionSignals {
    // Track the worst conditions actually faced — these only grow, captured up to the outcome frame
    // (this runs only while the sim is live), and feed the dynamic-hardship score multiplier.
    if (this.structures.threat > this.peakThreat) this.peakThreat = this.structures.threat;
    if (this.fireSystem.activeCount > this.peakFireLoad) this.peakFireLoad = this.fireSystem.activeCount;
    return {
      firesActive: this.fireSystem.activeCount,
      firesInitial: this.firesInitial,
      firesDoused: this.fireSystem.doused,
      structuresAlive: this.structures.aliveCount,
      structuresTotal: this.structures.total,
      crewsDelivered: this.crew?.delivered ?? 0,
      crewsTotal: this.crew?.total ?? 0,
      crewsLost: this.crew?.lostCount ?? 0,
      backburnLit: this.backburn?.lit ?? 0,
      elapsed: this.missionElapsed,
      fuel: this.fuelSim?.fuel ?? 1,
      starved: this.fuelSim?.starved ?? false,
      threat: this.structures.threat,
      windAngle: this.wind.angle,
      tally: this.scoreTally(),
    };
  }

  /** Snapshot the run aggregates the scorer reads at the win/lose frame (see missions/score.ts). */
  private scoreTally(): ScoreTally {
    const saved = this.structures.aliveCount;
    const pristine = this.structures.list.reduce((n, s) => n + (s.health >= SCORE.pristineHealth ? 1 : 0), 0);
    return {
      firesDoused: this.fireSystem.doused,
      firesBurnedOut: this.fireSystem.burnedOut,
      firesInitial: this.firesInitial,
      structuresSaved: saved,
      structuresTotal: this.structures.total,
      structuresLost: this.structures.total - saved,
      structuresPristine: pristine,
      crewsDelivered: this.crew?.delivered ?? 0,
      crewsTotal: this.crew?.total ?? 0,
      drops: this.scoreDrops,
      dropsEffective: this.scoreDropsEffective,
      dropsWasted: this.scoreDropsWasted,
      peakThreat: this.peakThreat,
      peakFireLoad: this.peakFireLoad,
      fuelEnd: this.fuelSim?.fuel ?? 1,
      hardLandings: this.hardLandings,
      crashed: this.crashed,
    };
  }

  /**
   * Endless free-for-all driver (Open Skies). Two jobs, both O(1)/frame: keep the sky lit by topping
   * fires up toward `FFA.targetActive` on a cadence (reusing the same `random` placement + fuel-snapping
   * the opening fires use, so a spawned fire always catches on real in-province land), and tally a LIVE
   * cumulative score from fires knocked down + accurate drops. Runs only when `mission.endless`.
   */
  private stepEndless(dt: number): void {
    this.ffaSpawnTimer += dt;
    if (this.ffaSpawnTimer >= FFA.spawnEverySec) {
      this.ffaSpawnTimer = 0;
      if (this.fireSystem.activeCount < FFA.targetActive) {
        igniteFromPlacement(
          this.world,
          this.fireSystem,
          { at: 'random', count: 1, size: 'small' },
          { vx: this.wind.vx, vz: this.wind.vz },
          this.fireBoundX,
          this.fireBoundZ,
        );
      }
    }
    this.ffaScore =
      this.fireSystem.doused * FFA.pointsPerFire +
      this.scoreDropsEffective * FFA.pointsPerHit +
      this.bridgePasses * FFA.pointsPerBridge;

    // Points collection: each fire you knock down banks points — pop a "+N" on the radio the instant the
    // douse lands so the single live "Points" counter visibly pays out (the objective row also flashes).
    if (this.fireSystem.doused > this.ffaLastDoused) {
      const gained = (this.fireSystem.doused - this.ffaLastDoused) * FFA.pointsPerFire;
      this.ffaLastDoused = this.fireSystem.doused;
      this.hud.pushComms('dispatch', `Fire out  +${gained}`, 'info');
    }

    // Push the running score to the shared per-day board on a cadence so others see you climb live.
    // submitScore is fire-and-forget + no-ops when Supabase is unconfigured (board reads "offline").
    // The board view (mission_best) takes each pilot's MAX, and ffaScore only grows → the latest push
    // IS the live standing. Row cost is bounded by the cadence; an upsert RPC is a clean follow-up.
    this.ffaBoardTimer += dt;
    if (this.ffaBoardTimer >= FFA.boardEverySec) {
      this.ffaBoardTimer = 0;
      this.postFfaScore();
    }
  }

  /** Free roam: build the mode once the world and the HUD exist. */
  private startRoam(savings: Savings, buildings: FxLevel): void {
    const w = this.world;
    const land: JobLand = { ...jobLand(w, this.city, this.solids, this.landingPads), wind: () => ({ x: this.wind.vx, z: this.wind.vz }) };
    this.roam = new RoamMode(land, Math.random, savings, MAPGEO.realUnitsPerKm);
    this.cargo = createCargoNet();
    this.stretcher = createStretcher();
    this.torch = createTorch();
    this.scene.add(this.cargo.group, this.stretcher, this.torch.group);
    this.jobScene = new JobScene(this.scene, {
      groundAt: (x, z) => w.groundHeightAt(x, z) + this.drawOffset(x, z),
      dry: (x, z) => !w.isOverWater(x, z),
      buildings,
      solid: (x, z, yaw) => {
        this.cutGlade(x, z, 11);
        return this.solidCabin(x, z, yaw);
      },
    });
    this.setRig(null);
    this.startOthers(land);
    this.jobMarker = new JobMarker(this.scene, (x, z) => w.groundHeightAt(x, z) + this.drawOffset(x, z));
    this.roamPanel = this.hud.startRoam({
      savings,
      accept: () => {
        this.runRoam(this.roam!.accept());
        this.cutGlades();
      },
      decline: () => {
        const { offer } = this.roam!.jobs;
        this.runRoam(this.roam!.decline());
        this.passOn(offer);
      },
      drop: () => this.runRoam(this.roam!.drop()),
      buy: (part) => {
        if (!buyPart(savings, part)) return false;
        saveSavings(savings);
        const cls = fitted(resolveHeliClass(this.heliId), savings.parts);
        this.heliSim.refit(cls);
        this.healthSim.toughness = cls.toughness;
        this.capacity = cls.capacity;
        this.fillRate = cls.fillRate;
        return true;
      },
    });
  }

  /** The other pilots, on the same land as the job board. Built with the rest so nothing of theirs loads in flight. */
  private startOthers(land: JobLand): void {
    const w = this.world;
    const fire = this.fireSystem;
    this.others = new OtherPilots(
      {
        ...land,
        topAt: (x, z, r) => Math.max(w.groundHeightAt(x, z) + this.drawOffset(x, z), w.waterLevelAt(x, z) ?? -Infinity, this.solids.top(x, z, r)),
        waterAt: (x, z) => w.waterLevelAt(x, z),
        ignite: (x, z, r) => fire.igniteAt(x, z, fire.cellsFromU(r)),
        burning: (x, z, r) => fire.burningNear(x, z, r),
        douse: (x, z, r, litres) => fire.douse(x, z, r, litres, 1, false),
        mop: (x, z, r, share) => fire.mop(x, z, r, share),
      },
      Math.random,
    );
    this.meetOthers();
    this.others.start(this.lead);
    this.otherCraft = new OtherCraft(this.scene, this.others.pilots, this.heliId, (x, z) => w.groundHeightAt(x, z) + this.drawOffset(x, z), this.sheen);
  }

  /** Tell them where we are, and which places are ours for now. */
  private meetOthers(): void {
    const { position: p, velX, velZ } = this.heliSim;
    const { active, offer } = this.roam!.jobs;
    const job = active ?? offer;
    Object.assign(this.lead, { x: p.x, y: p.y, z: p.z, velX, velZ, keep: job ? (job.blaze ? [...job.stops, job.blaze.area] : job.stops) : [] });
  }

  /** They fly on while we start up or crash. */
  private stepOthers(dt: number): void {
    this.meetOthers();
    const said = this.others!.update(dt, this.lead);
    if (said && !this.roam!.jobs.offer) this.hud.pushComms('pilot', said, 'info');
    this.otherCraft!.update(dt, {
      eye: this.chase.camera.position,
      spray: (x, y, z, vx, vz) => this.spray.emit(x, y, z, vx + this.wind.vx * DROP_PHYSICS.windDriftGain, vz + this.wind.vz * DROP_PHYSICS.windDriftGain),
    });
    const { position: p, crashing } = this.heliSim;
    if (this.ffaInvuln > 0 || this.crashed || crashing || !this.engineStarted) return;
    const o = this.others!.hit(p.x, p.y, p.z, FFA.collideRadius);
    if (!o) return;
    this.wreck('collision');
    this.crash.burst(o.x, o.y + 1.5, o.z, o.vx, o.vz);
    this.others!.lose(o, this.lead);
  }

  /** A call we let go: one of the others may fly it. */
  private passOn(job: Job | null): void {
    const who = job && this.others?.take(job);
    if (!who) return;
    this.cutGlades(job);
    this.hud.pushComms('pilot', `${who}: I'll take that one.`, 'info');
  }

  /** Room to land wherever the job in hand asks for it: no tree left inside the ring or within reach of the blades. */
  private cutGlades(job = this.roam?.jobs.active): void {
    for (const s of job?.stops ?? []) {
      if ((s.kind === 'land' || s.kind === 'fill') && s.y === undefined && !s.pad) this.cutGlade(s.x, s.z, ROAM.jobs.glade);
    }
  }

  private cutGlade(x: number, z: number, r: number): void {
    for (const f of this.fellers) f.fell(x, z, r);
    const patch = this.forestNear.object.position;
    fellTrees(this.forestNear, x - patch.x, z - patch.z, r);
    this.obstacles.fell(x, z, r);
  }

  private nearestBase(): { x: number; z: number } {
    const { x, z } = this.heliSim.position;
    const away = (b: { x: number; z: number }): number => Math.hypot(b.x - x, b.z - z);
    return this.baseSites.reduce((a, b) => (away(b) < away(a) ? b : a));
  }

  /** Standing on its skids: on the ground, a pad or a roof, but not on water or in pieces. */
  private setDown(): boolean {
    const { position: p, speed, agl, crashing } = this.heliSim;
    return !this.crashed && !crashing && agl <= MISSIONS.landAgl && speed <= MISSIONS.landSpeed && (this.roofY !== null || !this.world.isOverWater(p.x, p.z));
  }

  /** The nearest water with room to hover over, for as long as the bucket hangs empty. */
  private findFill(dt: number): void {
    const { x, z } = this.heliSim.position;
    if (this.rig !== 'bucket' || this.water > this.capacity * 0.05) {
      this.fillAt = null;
      this.fillLook = 0; // look at once when it is next empty
    } else if ((this.fillLook -= dt) <= 0) { // by the clock alone: over dry land, finding nothing must not mean looking every frame
      this.fillLook = 2;
      const w = this.world;
      const had = this.fillAt;
      this.fillAt = null;
      search: for (let r = 0; r <= ROAM.fires.waterLook; r += 40) for (let a = 0; a < 6.28; a += r ? 40 / r : 7) {
        const [px, pz] = [x + Math.cos(a) * r, z + Math.sin(a) * r];
        if (w.distanceToWater(px, pz) > -7) continue; // the cheap question first
        const y = w.waterLevelAt(px, pz);
        if (y === null) continue;
        this.fillAt = { x: px, y, z: pz };
        break search;
      }
      // Hold still while it is as good as the last one, or the mark would hop about under the pilot.
      const gap = (p: { x: number; z: number }): number => Math.hypot(p.x - x, p.z - z);
      if (had && this.fillAt && gap(had) < gap(this.fillAt) + 60) this.fillAt = had;
    }
    this.jobMarker!.showWater(this.fillAt && Math.hypot(this.fillAt.x - x, this.fillAt.z - z) > 45 ? this.fillAt : null); // over it already: out of the way
  }

  private stepRoam(dt: number, trigger: boolean): void {
    const roam = this.roam!;
    const { position: p, speed, vertSpeed, yaw, agl, track } = this.heliSim;
    const w = this.world;
    const roof = this.roofY;
    const water = roof === null && w.isOverWater(p.x, p.z);
    const { offer } = roam.jobs;
    this.runRoam(
      roam.update(dt, {
        x: p.x,
        y: p.y,
        z: p.z,
        track,
        speed,
        climb: vertSpeed,
        yaw,
        agl,
        over: water ? 'water' : roof === null && w.placement.fuelAt(p.x, p.z) > 0.35 ? 'forest' : 'open',
        landed: this.setDown(),
        roof: roof === null ? 0 : roof - w.groundHeightAt(p.x, p.z),
        // Vancouver is one big town: city flying there is what the job is, so the streets are open to you.
        town: !w.cityAt(p.x, p.z) && w.communities.some((c) => Math.hypot(c.x - p.x, c.z - p.z) < c.radius + 60),
        bridges: this.bridgePasses,
        burning: (x, z, r) => this.fireSystem.burningNear(x, z, r),
        trigger,
        pour: this.pour,
      }),
    );
    if (offer && !roam.jobs.offer && !roam.jobs.active) this.passOn(offer); // it ran out unanswered
    const { active, at } = roam.jobs;
    this.jobMarker!.update(roam.stop, active?.stops[at + 1] ?? null, this.chase.camera.position);
    this.pour = null;
    this.findFill(dt);
    this.mops = this.mops.filter((m) => {
      this.fireSystem.mop(m.x, m.z, m.r, dt * (1 / ROAM.fires.mopUpSec + FIRE3D.cellRegrow)); // faster than it grows back
      return (m.left -= dt) > 0;
    });
    const lit = this.rig === 'torch' && trigger && agl > MISSIONS.landAgl;
    this.jobScene!.setLight(this.sun, this.hemi);
    this.jobScene!.update(dt, active, at, {
      heli: p,
      velX: this.heliSim.velX,
      velZ: this.heliSim.velZ,
      eye: this.chase.camera.position,
      hold: roam.jobs.hold,
      torch: lit ? _nozzle.copy(this.bucketSim.position).setY(this.bucketSim.position.y + this.torch!.nozzleY) : null,
      soak: (x, z, r) => this.fireSystem.mop(x, z, r, 1),
      fires: roam.jobs.watch?.live ?? [],
      say: (text) => this.hud.pushComms('dispatch', text, 'info'),
    });
  }

  /** Hang what the job needs and take off what it doesn't: free flight is a clean aircraft. */
  private setRig(rig: Rig): void {
    this.rig = rig;
    const load = rig === 'cargo' ? this.cargo! : rig === 'torch' ? this.torch! : this.bucket;
    const slung = rig === 'bucket' || rig === 'cargo' || rig === 'torch';
    this.slung = load.group;
    this.slungAnchorY = load.topAnchorY;
    this.bucketAttached = rig === 'bucket';
    this.bucket.group.visible = rig === 'bucket';
    this.cargo!.group.visible = rig === 'cargo';
    this.torch!.group.visible = rig === 'torch';
    this.stretcher!.visible = rig === 'stretcher';
    this.rope.visible = this.cargoHook.visible = slung;
    this.water = 0;
    this.bucketFull = this.dumping = this.dropActive = false;
    this.dropMarker.hide();
    this.input.setDropVisible(rig === 'bucket' || rig === 'torch');
    this.input.setActionLabel(rig === 'torch' ? 'IGNITE' : 'DROP');
    this.hud.setFireTips(rig === 'bucket');
    const p = this.heliSim.position;
    this.bucketSim.parkAt(p.x, p.y - BUCKET3D.ropeLength, p.z);
  }

  private runRoam(cues: RoamCue[]): void {
    if (this.roam!.rig !== this.rig) this.setRig(this.roam!.rig);
    for (const c of cues) {
      if (c.do === 'say') {
        this.hud.pushComms('dispatch', c.text, c.tone);
        this.audio.playSquelch(c.tone);
      } else if (c.do === 'pop') this.roamPanel!.say(c.text, c.sub, c.good);
      else if (c.do === 'ignite') this.fireSystem.igniteAt(c.x, c.z, this.fireSystem.cellsFromU(c.r ?? ROAM.jobs.fireStart));
      else if (c.do === 'mop') this.mops.push({ ...c, left: ROAM.fires.mopUpSec + 1 });
      else {
        const flown = loadSavings().jobs;
        saveSavings(this.roam!.savings);
        if (this.roam!.savings.jobs > flown) void cloudAutoSave();
      }
    }
  }

  /** The radar's pointer: the stop being flown to, or where the call on offer is. */
  private roamPins(): NonNullable<HudState['zones']> {
    const water = this.fillAt ? [{ ...this.fillAt, active: true, done: false, home: false, water: true }] : [];
    const { stop, watch, offer } = this.roam!.jobs;
    if (stop?.kind === 'fire' && watch?.live.length) return [...water, ...watch.live.map((f) => ({ ...f, active: true, done: false, home: false }))];
    const s = stop?.area ?? stop ?? offer?.stops[0]?.area ?? offer?.stops[0];
    return s ? [...water, { x: s.x, z: s.z, active: true, done: false, home: false }] : water;
  }

  /**
   * Living Province driver (parallel to stepEndless). Each frame: feed the world snapshot to ProvinceMode,
   * which emits any due dispatch calls + folds them into the province memory; run the returned actions
   * (comms + ignite) through the SAME action switch the campaign uses; mirror reputation into `ffaScore`
   * so the existing board push + presence broadcast carry it; and, when the province is overrun, end the
   * shift as a stood-down loss (banking the reputation earned). Runs only when `mission.living`.
   */
  private stepProvince(dt: number): void {
    if (!this.province) return;
    const r = this.province.update({
      shiftElapsed: this.missionElapsed,
      doused: this.fireSystem.doused,
      dropsEffective: this.scoreDropsEffective,
      structuresAlive: this.structures.aliveCount,
      structuresTotal: this.structures.total,
    });
    for (let i = 0; i < r.actions.length; i++) this.runMissionAction(r.actions[i]);
    // Reputation IS the score: feed the same field the shared-board push + presence broadcast read.
    // Plus the bridge-thread stunt bonus (mirrors stepEndless) — without this the "+2000" radio nod
    // for a clean fly-under fired but the points were never credited in the Living Province / Solo
    // (this branch overwrote ffaScore each frame with reputation only).
    this.ffaScore = this.province.reputation + this.bridgePasses * FFA.pointsPerBridge;
    // Teaching arc handed off ⇒ the pilot has been through the loop: mark onboarded NOW so it never
    // replays, even if they leave before the 45s board push below (the early-leave re-onboard gap).
    if (r.justOnboarded && !this.provFlownMarked) {
      this.provFlownMarked = true;
      markProvinceFlown(this.mission.map ?? 'saskatchewan');
    }
    this.provBoardTimer += dt;
    if (this.provBoardTimer >= PROVINCE.boardEverySec) {
      this.provBoardTimer = 0;
      this.postFfaScore();
      // First board push ⇒ a genuine shift: flip `onboarded` + log the region (covers a non-onboarding
      // pilot whose handoff never fires). Idempotent + guarded, so it never double-counts with the above.
      if (!this.provFlownMarked) {
        this.provFlownMarked = true;
        markProvinceFlown(this.mission.map ?? 'saskatchewan');
      }
    }
    // Shift COMPLETE ⇒ a WIN: the pilot rode out the whole quota of calls. Freeze the sim and show the
    // shift-report debrief (the achievement payoff). Reputation already banked via postFfaScore on cadence;
    // bank the final tally + log the graded shift once.
    if (r.justComplete && !this.lost && !this.won) {
      this.won = true;
      this.finalScore = this.province.reputation;
      if (!this.provFlownMarked) {
        this.provFlownMarked = true;
        markProvinceFlown(this.mission.map ?? 'saskatchewan');
      }
      this.postFfaScore();
      this.logProvinceShift();
    }
    if (r.justStoodDown && !this.lost && !this.won) {
      this.lost = true; // freezes the sim → the end banner shows (main.ts wires province retry/menu)
      this.finalScore = this.province.reputation;
      this.postFfaScore(); // bank the shift's reputation → wallet + board
      this.logProvinceShift(); // append the season-log entry (once)
    }
  }

  /** Append this shift to the career season log (once per run). The reputation itself already banked
   *  through postFfaScore → recordScore; this records the open-world META (grade, outcome, calls, towns). */
  private logProvinceShift(): void {
    if (this.provShiftRecorded || !this.province) return;
    this.provShiftRecorded = true;
    const res = this.province.shiftResult();
    this.provShiftResult = res; // cache for the SHIFT REPORT debrief (the end screen reads it from setState)
    const sum: ShiftSummary = {
      region: this.mission.map ?? 'saskatchewan',
      reputation: res.reputation,
      grade: res.grade,
      completed: res.completed,
      callsHeld: res.callsHeld,
      callsTotal: res.callsTotal,
      townsStanding: res.townsStanding,
      townsTotal: res.townsTotal,
    };
    recordProvinceShift(sum);
  }

  /** Post the live free-for-all score to today's shared Open Skies board (fire-and-forget) AND bank it
   *  locally so the points earned here feed careerScore() → the spendable wallet (heli unlocks). The
   *  local record keeps the per-day MAX under the ffa id and never enters `completed[]`, so an endless
   *  run grows your points without ever inflating the mission-clear count that gates aircraft. */
  private postFfaScore(): void {
    if (!this.endless || this.ffaScore <= 0) return;
    recordScore(this.mission.id, this.ffaScore); // bank points → wallet (best-only, unlock-safe) — solo too
    // A SOLO round stays off the shared per-day board (it's a private practice flight); the career wallet
    // above still banks. The live Open Skies world is the only thing that competes on the board.
    if (!this.solo) void submitScore({ pilot: this.pilotName ?? 'Pilot', missionId: this.mission.id, score: this.ffaScore, timeS: this.missionElapsed });
  }

  /** Lazily wire the live-presence layer: dynamic-import the (code-split) transport + ghost view,
   *  connect the shared channel, and stash both. Best-effort — any failure (offline / unconfigured /
   *  load error) just leaves Open Skies as a solo round with no ghosts. */
  private async initOpenSkies(): Promise<void> {
    try {
      const [{ connectOpenSkies }, { RemotePilots }] = await Promise.all([import('./net/openSkies'), import('./net/RemotePilots')]);
      if (this.disposed) return; // Game torn down while the chunks loaded
      const net = connectOpenSkies(this.mission.id, { id: getClientId(), name: this.pilotName ?? 'Pilot', heli: this.heliId ?? '' }, FFA.netStaleMs);
      if (!net) return; // Supabase unconfigured → solo
      if (this.disposed) {
        net.close();
        return;
      }
      this.openSkies = net;
      this.remotePilots = new RemotePilots(this.scene);
    } catch {
      /* presence is optional — the free-for-all plays fine solo */
    }
  }

  /** Per-frame presence step (Open Skies): broadcast our own pose on a cadence and render the ghosts.
   *  Runs regardless of `frozen` so remote pilots keep flying even while our own sim is paused (cold
   *  start / crash). No-op until the presence layer has connected (or forever, when solo). */
  private stepPresence(dt: number): void {
    if (this.ffaInvuln > 0) this.ffaInvuln -= dt; // the grace after a respawn runs out when flying alone too
    if (!this.openSkies || !this.remotePilots) return;
    this.ffaNetSendTimer += dt;
    if (this.ffaNetSendTimer >= 1 / FFA.netSendHz) {
      this.ffaNetSendTimer = 0;
      const p = this.heliSim.position;
      this.openSkies.sendPose({
        x: p.x,
        y: p.y,
        z: p.z,
        yaw: this.heliSim.yaw,
        bank: this.heliSim.bank,
        pitch: this.heliSim.pitch,
        agl: this.heliSim.agl,
        fill: this.capacity > 0 ? this.water / this.capacity : 0,
        // flags bitfield: bit 0 = a slung bucket is rigged (water payload + attached) so peers render it;
        // bit 1 = pouring water right now so peers pour spray from our ghost's bucket mouth.
        flags:
          (this.payloadMode === 'water' && this.bucketAttached ? FFA.poseFlagBucket : 0) |
          (this.netLeaking ? FFA.poseFlagDropping : 0),
        score: this.ffaScore,
      });
      // Flush this window's douse (if any water poured) so peers knock down the same fire we just hit.
      if (this.netDouse.released > 0) {
        this.openSkies.sendDouse(this.netDouse);
        this.netDouse.released = 0;
      }
    }
    // Replay peer douses onto OUR fire field (countDoused=false → the kill credits them, not us). The big
    // seeded fires sit at the same XZ on every client, so a remote pour lands on the blaze we both see; a
    // douse over a fire that only exists on their field harmlessly wets empty ground here.
    for (const d of this.openSkies.drainDouses()) {
      this.fireSystem.douse(d.cx, d.cz, d.radius, d.released, d.densityMul, false);
      this.fireFieldDirty = true; // a peer put fire out on our field → repack even if we're frozen
    }
    this.remotePilots.sync(this.openSkies.remotes(), dt);

    // Pour spray from any peer dropping water, out of their bucket mouth, through the shared pool — so a
    // remote douse reads exactly like our own. Drift the curtain downwind the same way the local drop does.
    this.remotePilots.forEachDrop((x, y, z, vx, vz) => {
      this.spray.emit(x, y, z, vx + this.wind.vx * DROP_PHYSICS.windDriftGain, vz + this.wind.vz * DROP_PHYSICS.windDriftGain);
    });

    // Pilot-vs-pilot: a mid-air collision with another ship blows us out of the sky. Detected LOCALLY
    // against the ghost we render, so both pilots independently explode (no host / authority needed).
    // Gated to actual flight — engine up, airborne, not already going down, past the respawn-immunity
    // window — so helis parked at a base (or just-respawned over the pad) don't "collide".
    if (this.ffaInvuln <= 0 && this.engineStarted && !this.crashed && !this.heliSim.crashing && !this.inBriefing && this.heliSim.agl >= FFA.collideMinAgl) {
      const p = this.heliSim.position;
      if (this.remotePilots.collides(p.x, p.y, p.z, FFA.collideRadius, FFA.collideMinAgl)) this.wreck('collision');
    }
  }

  /** Build the on-screen mute toggle (mounted under the radar, beside the "?" help). Styled to MATCH the
   *  help icon — same small round-glass `.help-btn` (sized by `--help`), a clean Lucide speaker glyph
   *  (not an emoji) inheriting the muted instrument colour. Subscribes to HeliAudio so the 'M' key keeps
   *  the glyph in sync; reddens when muted. */
  private buildMuteButton(): HTMLDivElement {
    const btn = button('', { position: 'relative', color: UI.dim });
    btn.className = 'help-btn'; // share the help icon's size + round-glass chrome so they read as a pair
    btn.title = 'Mute / unmute sound (M)';
    btn.setAttribute('aria-label', 'Mute or unmute sound');
    const sync = (m: boolean): void => {
      const svg = makeIconSvg(m ? 'volume-off' : 'volume');
      svg.style.width = 'calc(var(--help) * 0.66)'; // track the help "?" glyph scale off the same var
      svg.style.height = 'calc(var(--help) * 0.66)';
      btn.replaceChildren(svg);
      btn.style.color = m ? UI.warn : UI.dim;
    };
    btn.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.audio.toggleMute();
    });
    this.audio.onMuteChange(sync);
    sync(this.audio.isMuted);
    return btn;
  }

  /**
   * Active/background toggle (driven by main.ts off `visibilitychange`): when the tab is hidden we
   * suspend the audio graph so a backgrounded game goes silent and stops draining battery, restoring
   * the exact prior level (muted or not) on return. The render loop is gated separately in main.ts.
   */
  setActive(active: boolean): void {
    this.audio.setSuspended(!active);
  }

  /** Latch the mission outcome from the runtime once (freezes the sim, persists a win). */
  private latchOutcome(): void {
    if (this.won || this.lost) return;
    this.won = this.runtime.state === 'won';
    this.lost = this.runtime.state === 'lost';
    this.finalScore = this.runtime.score;
    if (this.won) {
      recordWin(this.mission.id, this.finalScore, this.runtime.completion());
      // Global leaderboard (optional): fire-and-forget — submitScore never throws and no-ops
      // when Supabase isn't configured, so the win flow is unaffected if the network/board is down.
      void submitScore({
        pilot: this.pilotName ?? 'Pilot',
        missionId: this.mission.id,
        score: this.finalScore,
        timeS: this.missionElapsed,
      });
      // Cloud progress sync (optional): if this device is linked to an email account, push the
      // freshly-recorded unlocks/scores. No-ops when unlinked or Supabase is unconfigured.
      void cloudAutoSave();
    } else if (this.lost) {
      // Loss capstone: Dispatch closes the loop straight, no sugar (every mission authors a triumphant
      // 'won' beat but none a 'lost' one, and losing was otherwise silent on the radio). Crashes never
      // reach here — they go through finishCrash and already mayday'd — so this is the mission-rule
      // loss, keyed off the constraint that actually latched. ('Water-1' → the pilot's callsign.)
      const line =
        this.runtime.failedKind === 'rescue'
          ? "Water-1, the family's gone. The fire beat you to them. Break it off."
          : this.runtime.failedKind === 'fuelOut'
            ? "Water-1, you're out of fuel. That's the mission. Should've watched the gauge."
            : this.runtime.failedKind === 'timeout'
              ? "Water-1, that's time. The fire got past us. Break it off."
              : this.runtime.failedKind === 'protect'
                ? "Water-1, break it off. The community's gone. We lost this one."
                : "Water-1, break it off. The fire beat us this time.";
      this.hud.pushComms('dispatch', line, 'alert');
      this.audio.playSquelch('alert');
    }
  }

  /**
   * Why the run ended in failure — drives the blunt, cause-specific end-banner sub-line. A crash
   * carries its sub-cause (`crashCause`, set at the strike/slam); a mission-rule loss is read live
   * from the signals (dry tank → fuel, a structure past the protect line → structures). 'fire' is the
   * catch-all (e.g. a timeout, or a structures-min loss with everything still standing).
   */
  private failCause(): 'tree' | 'building' | 'impact' | 'airframe' | 'bridge' | 'fuel' | 'casualty' | 'timeout' | 'structures' | 'fire' {
    if (this.crashed) return this.crashCause === 'collision' ? 'impact' : (this.crashCause ?? 'airframe'); // a crash isn't a mission-rule loss
    if (this.fuelLost) return 'fuel'; // universal dry-tank loss (latched Game-level, runtime may not have failed)
    // Otherwise map the constraint that actually latched (precise — not a re-guess from signals).
    switch (this.runtime.failedKind) {
      case 'rescue':
        return 'casualty';
      case 'fuelOut':
        return 'fuel';
      case 'protect':
        return 'structures';
      case 'timeout':
        return 'timeout';
      default:
        return 'fire';
    }
  }

  /**
   * Finish a crash: latch the mission LOSS once the death hold has elapsed (the modal trigger — `lost`
   * keeps `frozen` true and the HUD shows the MISSION FAILED banner next frame). `hitGround()` already
   * fired the explosion + mayday at the impact; this is just the delayed end-of-run. Kept Game-level
   * (not a MissionRuntime fail) so it's universal and the campaign verifier is untouched.
   */
  private finishCrash(): void {
    if (this.won || this.lost) return;
    // Free-for-all: a crash is NOT a game over — pop back into the sky and keep flying (score persists).
    if (this.endless) {
      this.respawnInFlight();
      return;
    }
    this.lost = true;
    this.finalScore = this.runtime.score;
  }

  /**
   * Open Skies spawn scatter: pick a slot on a ring around the home pad so ships (and their ghosts) don't
   * all stack on one spot and re-collide the instant immunity ends. The slot is deterministic from THIS
   * client's id, which (a) spreads pilots when no peers are visible yet — the initial spawn, before the
   * channel connects — and (b) orders each client's candidate sweep differently, so two pilots picking at
   * the same instant diverge instead of choosing the same gap. When peers ARE visible (respawn), it takes
   * the first slot comfortably clear of every ghost, falling back to the clearest slot on a crowded ring.
   */
  private ffaSpawnXZ(pad: { x: number; z: number }): { x: number; z: number } {
    // Stable per-client base angle (small string hash over the id).
    const cid = getClientId();
    let h = 0;
    for (let i = 0; i < cid.length; i++) h = (Math.imul(31, h) + cid.charCodeAt(i)) | 0;
    const base = (((h % 360) + 360) % 360) * (Math.PI / 180);

    // Ghosts to avoid (empty at the initial spawn — the presence channel hasn't connected yet).
    const occ: { x: number; z: number }[] = [];
    this.remotePilots?.occupiedXZ(occ);

    const R = FFA.spawnRing;
    const SLOTS = 12; // candidate angles swept around the ring
    const GOLDEN = 2.399963; // golden-angle step (rad) → a low-collision sweep, client-ordered from `base`
    let best = { x: pad.x + Math.cos(base) * R, z: pad.z + Math.sin(base) * R };
    let bestClear = -Infinity;
    for (let i = 0; i < SLOTS; i++) {
      const ang = base + i * GOLDEN;
      const x = pad.x + Math.cos(ang) * R;
      const z = pad.z + Math.sin(ang) * R;
      if (this.solids.top(x, z, 9) > -Infinity) continue; // beside the hangar
      let clear = Infinity;
      for (const o of occ) clear = Math.min(clear, Math.hypot(o.x - x, o.z - z));
      if (clear >= FFA.collideRadius * 1.5) return { x, z }; // first comfortably-clear slot wins
      if (clear > bestClear) {
        bestClear = clear;
        best = { x, z };
      }
    }
    return best; // crowded ring → the clearest slot we found
  }

  /**
   * Free-for-all respawn: once the brief death hold elapses, put the airframe back in the AIR over home
   * with the engine already running (NO cold-start ritual) and a fresh, pristine airframe — the endless
   * round continues and the accumulated score is kept. Reuses the airborne-spawn pose and snaps the slung
   * bucket directly under the heli so the rope doesn't streak across the map from the crash site.
   */
  private respawnInFlight(): void {
    if (this.roam) this.runRoam(this.roam.crash());
    // Clear the crash state.
    this.crashed = false;
    this.crashHold = Infinity;
    this.crashCause = null;
    this.crash.reset();
    this.heliSim.crashing = false;
    this.heliSim.crashLanded = false;
    // Back in the air over home, engine running (no spool), level attitude. The home pad is the SAME
    // deterministic XZ for every pilot, so scatter onto a ring slot clear of the ghosts we can see —
    // two pilots who died together don't respawn overlapped (which would re-collide the instant immunity
    // ends), and stragglers re-entering a crowded pad land in a gap.
    const home = this.helipadXZ ?? { x: 0, z: 0, yaw: 0 };
    const pad = this.roam ? { yaw: home.yaw, ...this.nearestBase() } : home;
    const s = this.ffaSpawnXZ(pad);
    const floorY = this.landingFloorAt(s.x, s.z);
    this.heliSim.hoverAt(s.x, s.z, floorY);
    this.heliSim.yaw = pad.yaw;
    this.heliSim.bank = 0;
    this.heliSim.pitch = 0;
    this.engineStarted = true;
    this.rotorRpm = 1;
    // Fresh airframe; clear lingering warnings (score is NOT reset — the free-for-all tally carries over).
    this.healthSim.reset();
    this.airframeHitCd = 0;
    this.ffaInvuln = FFA.respawnInvulnSec; // brief collision immunity so a camped pad can't insta-kill us
    this.lowFuelAlert = null;
    this.hud.setAlert(null);
    // Re-rig a fresh, empty bucket snapped under the heli (water mode) — no map-spanning rope snap.
    if (this.roam) this.setRig(this.roam.rig);
    else if (this.payloadMode === 'water') {
      this.bucketAttached = true;
      this.water = 0;
      this.bucketFull = false;
      this.dumping = false;
      this.dropActive = false;
      this.bucket.group.visible = this.cargoHook.visible = true;
      this.rope.visible = true;
      const hp = this.heliSim.position;
      this.bucketSim.parkAt(hp.x, hp.y - BUCKET3D.ropeLength, hp.z);
    }
    this.hud.pushComms('dispatch', 'Back in the air. Get after it.', 'info');
    this.audio.playSquelch('info');
  }

  /**
   * Universal fuel-out loss: running the tank completely dry now ends the mission on EVERY fuel mission,
   * not just the opt-in `fuelOut`-fail ones. Kept Game-level (like finishCrash) so it's universal and the
   * campaign verifier is untouched; `fuelLost` routes the end banner to the fuel cause/sub-line. Fires
   * once (guarded on the outcome). The same dispatch line covers both the universal and opt-in paths.
   */
  private loseOnFuel(): void {
    if (this.won || this.lost || this.crashed) return;
    this.lost = true;
    this.fuelLost = true;
    this.finalScore = this.runtime.score;
    this.lowFuelAlert = null;
    this.hud.setAlert(null);
    this.hud.pushComms('dispatch', "Water-1, you're out of fuel. That's the mission. Should've watched the gauge.", 'alert');
    this.audio.playSquelch('alert');
  }

  /** The airframe is finished. On the deck it breaks up where it is; higher up it has to fall first. */
  private wreck(cause: CrashCause): void {
    if (this.crashed || this.heliSim.crashing) return;
    if (this.heliSim.agl > CRASH.fallAbove) this.goDown(cause);
    else this.hitGround(cause, Math.max(this.heliSim.landingImpact, HEALTH.hardLandingSink));
  }

  /** Control is lost in the air: the blades go, the load drops, and it spins down. `hitGround` finishes it. */
  private goDown(cause: CrashCause): void {
    const sim = this.heliSim;
    if (sim.crashing || this.crashed || this.won || this.lost) return;
    this.crashCause = cause;
    if (cause === 'bridge') for (const st of this.bridgePass) st.under = false; // a clipped pass is not a clean one
    this.startCrashCamera();
    this.crash.strike(_wreckVel.set(sim.velX, sim.vertSpeed, sim.velZ), this.dropLoad());
    sim.beginCrash();
    this.chase.kick(CAMERA.kickStrike);
    this.hud.flashDamage(1);
    this.hud.setAlert(null);
    this.audio.playCrash('strike');
    this.hud.pushComms(
      'warning',
      cause === 'tree' ? 'Mayday! Rotor strike! Going down!' : cause === 'bridge' || cause === 'building' ? 'Clipped it. Mayday, going in!' : cause === 'collision' ? 'Mid-air! We tangled with another ship, going down!' : 'Mayday! She’s coming apart. Going down!',
      'alert',
    );
    this.audio.playSquelch('alert');
  }

  /**
   * It meets the ground at `sink` u/s, still carrying its forward speed. Gameplay stops here (`crashed`), but the wreck keeps going:
   * `CrashScene` breaks it up, and `updateWreck` answers the fuel going up. Fires once.
   */
  private hitGround(cause: CrashCause, sink: number): void {
    if (this.crashed) return;
    const sim = this.heliSim;
    if (!sim.crashing) this.startCrashCamera();
    this.crashed = true;
    this.crashHold = CRASH.giveUp; // shortened when it burns or goes under; never left waiting on the wreck
    this.crashCause = cause;
    const { group } = this.heli;
    group.position.copy(sim.position);
    group.rotation.set(sim.bank, sim.yaw, sim.pitch, 'YZX');
    // Forward speed pitches it over its nose; whatever turn or roll it had carries on.
    const v = _wreckVel.set(sim.velX, -sink, sim.velZ);
    const spin = new THREE.Vector3(v.z, 0, -v.x).multiplyScalar(0.05).add(new THREE.Vector3(0, -sim.turning, 0));
    this.crash.land(v, spin, this.dropLoad());
    if (this.stretcher) this.stretcher.visible = false;
    if (this.crash.drowned) {
      for (let i = 0; i < 3; i++) this.ripples.spawn(sim.position.x + (i - 1) * 3, sim.position.z + (i % 2) * 3, WATER.dropStrength);
      this.crashHold = CRASH.holdAfter + 1;
    } else for (let i = 0; i < CRASH.explodeEmbers / 2; i++) this.embers.emit(sim.position.x, sim.position.y + 0.8, sim.position.z, 0.5);
    this.chase.kick(CAMERA.kickCrash * 0.7);
    this.lens.vignettePulse = 1;
    this.hud.flashDamage(1);
    this.hud.setAlert(null);
    this.audio.playCrash(this.crash.drowned ? 'splash' : 'hit');
    this.hud.pushComms(
      'warning',
      this.crash.drowned
        ? 'She’s in the water. Mayday, mayday.'
        : cause === 'tree'
          ? 'Airframe down in the trees. Mayday, mayday.'
          : cause === 'impact'
            ? 'Heavy impact. She’s gone. Mayday.'
            : 'Mayday. Airframe down!',
      'alert',
    );
    this.audio.playSquelch('alert');
  }

  /** Per frame from the moment control is lost: the pieces, the blast, and the camera's eye on the cabin. */
  private updateWreck(dt: number): void {
    const { crash, heliSim: sim } = this;
    if (!this.crashed) crash.fallTrail(dt, sim.position, _wreckVel.set(sim.velX, sim.vertSpeed, sim.velZ));
    const dry = !crash.drowned;
    const news = crash.update(dt, { x: this.wind.vx, z: this.wind.vz }, this.chase.camera, this.skyLights);
    if (!this.crashed) return;
    sim.followWreck(crash.at, crash.drift, this.surfaceAt(crash.at.x, crash.at.z));
    if (news.knock > 7 && crash.since > 0.25) this.audio.playCrash('scrape', Math.min(1, news.knock / 25));
    if (dry && crash.drowned) {
      // It slid off the bank: no fire to wait for, just the time to watch it go under.
      this.crashHold = Math.min(this.crashHold, CRASH.holdAfter + 1);
      this.audio.playCrash('splash');
    }
    if (!news.blast) return;
    const { x, y, z } = crash.at;
    for (let i = 0; i < CRASH.explodeEmbers; i++) this.embers.emit(x, y + 1.5, z, 1);
    this.chase.kick(CAMERA.kickCrash * 0.6);
    this.lens.flash = Math.max(this.lens.flash, 0.3);
    this.audio.playCrash('blast');
    this.crashHold = CRASH.holdAfter;
  }

  private startCrashCamera(): void {
    this.crashYaw = this.heliSim.yaw;
    this.crashEye.copy(this.heliSim.position);
  }

  /** Let go of whatever hangs on the line, so it falls on its own. Null if nothing does. */
  private dropLoad(): THREE.Object3D | null {
    this.dropMarker.hide();
    if (!this.rope.visible) return null;
    this.rope.visible = this.cargoHook.visible = false;
    return this.slung;
  }

  /** The ground as the wreck meets it: drawn land, roofs, water and walls. */
  private wreckGround(): WreckGround {
    return {
      height: (x, z, y) => {
        const land = this.world.groundHeightAt(x, z) + this.drawOffset(x, z);
        return Math.max(land, this.solids.roofUnder(x, z, y) ?? -Infinity);
      },
      water: (x, z) => (this.solids.roofUnder(x, z, this.heliSim.position.y) === null ? this.world.waterLevelAt(x, z) : null),
      wall: (x, y, z, r) => this.solids.wall(x, y, z, r, 1.5),
    };
  }

  /**
   * Track threading the bridges for the clean-pass reward (the "secret trick"). A pass counts when the
   * airframe enters the tunnel under a deck on one side and exits the OTHER side without striking —
   * acknowledged with a "that was some crazy move" radio nod (and, in Open Skies, worth
   * FFA.pointsPerBridge toward ffaScore), rate-limited per bridge so hovering can't farm it. No-op
   * (and cheap) on maps without any bridges.
   */
  private updateBridgePass(dt: number): void {
    const p = this.heliSim.position;
    for (let i = 0; i < this.bridges.length; i++) {
      const bridge = this.bridges[i];
      const st = this.bridgePass[i];
      if (st.cd > 0) st.cd -= dt;
      const { under, u } = bridge.collider.pass(p.x, p.y, p.z);
      if (under && !st.under) {
        // Entered the tunnel — remember which side, so a straight-through pass can be told from a back-out.
        st.enterU = Math.sign(u) || 1;
      } else if (!under && st.under) {
        // Left the tunnel: a clean pass is an exit on the opposite side (crossed under, didn't reverse out).
        if (Math.sign(u) === -st.enterU && st.cd <= 0 && !this.crashed && !this.won && !this.lost) {
          this.bridgePasses++;
          st.cd = BRIDGE.rewardCooldown;
          // In Open Skies the pass is worth points (fed into ffaScore in stepEndless), so call out the
          // bonus; elsewhere it's pure recognition. Same headline message either way.
          const msg = this.endless && !this.roam ? `That was some crazy move  +${FFA.pointsPerBridge}` : 'That was some crazy move';
          this.hud.pushComms('crew', msg, 'info');
          this.audio.playSquelch('info');
        }
      }
      st.under = under;
    }
  }

  /** Tell the flight model about the air it is in and the load on its hook: gusts, fire below, a swinging bucket. */
  private feelAir(load: number): void {
    const sim = this.heliSim;
    const p = sim.position;
    sim.assist = handling() === 'easy';
    sim.bare = !this.rope.visible; // the longline is drawn exactly when something hangs from the hook
    const [out, up] = FLIGHT.fireAirReach;
    const over = Math.max(0, 1 - this.nearestFireDist(p.x, p.z, this.fireSystem.active()) / out) * Math.max(0, 1 - sim.agl / up);
    const flying = Math.min(1, sim.agl / 12); // nothing shakes it on the ground
    sim.rough = flying * Math.min(1, this.wind.strength * FLIGHT.roughWind * (0.5 + 0.5 * Math.min(1, sim.agl / 80)) + over * FLIGHT.roughFire);
    sim.updraft = flying * over * FLIGHT.fireLift;
    // A bucket set down beside the landed aircraft hangs on a slack line and pulls on nothing.
    const hung = load > 0 && this.payloadMode === 'water' && this.bucketAttached && sim.agl >= BUCKET3D.parkAgl;
    sim.slingX = hung ? this.bucketSim.position.x - this.cargoHook.position.x : -sim.velX * BUCKET3D.swayFromVel;
    sim.slingZ = hung ? this.bucketSim.position.z - this.cargoHook.position.z : -sim.velZ * BUCKET3D.swayFromVel;
  }

  /**
   * Per-frame crash hazards, evaluated after the flight step. Detects a TREE STRIKE — the airframe's
   * disc overlapping a treetop's solid core, deep enough (`CRASH.strikeBite`) to be fatal — and, if so,
   * begins the crumble-and-fall. Otherwise it returns the GPWS-style hazard caption (or null): a
   * "SINK RATE" / "PULL UP" descent warning and a "TERRAIN" / "TERRAIN — PULL UP" canopy-proximity
   * warning, so the player gets honest, aviation-correct notice before they slam in. Returns null when
   * a strike was triggered (the crash takes over) or when there's nothing to warn about.
   */
  /** What a hanging bucket would rest on: ground, treetop, or a roof below the aircraft. */
  private restAt(x: number, z: number): number {
    return Math.max(this.obstacles.heightAt(x, z), this.solids.roofUnder(x, z, this.heliSim.position.y) ?? -Infinity);
  }

  /** Buildings and bridges are solid: touching one with any part of the aircraft is a crash, however slowly. Flying under a bridge is a stunt. */
  private hitCity(dt: number): void {
    const S = CITY.solid;
    const p = this.heliSim.position;
    if (this.solids.clipped(p.x, p.y, p.z, S.tall)) return this.goDown('bridge');
    if (this.ffaInvuln <= 0 && this.solids.touched(p.x, p.y, p.z)) return this.wreck('building');
    const pass = this.underPass;
    pass.rest -= dt;
    if (this.solids.underBridge(p.x, p.y, p.z)) pass.from ??= { x: p.x, z: p.z };
    else if (pass.from) {
      if (Math.hypot(p.x - pass.from.x, p.z - pass.from.z) > S.radius && this.heliSim.speed > ROAM.stunts.spinSpeed && pass.rest <= 0) {
        this.bridgePasses++;
        pass.rest = S.bridgeAgain;
      }
      pass.from = null;
    }
  }

  /** How fast the ground is coming up at the craft along its track, units/s. Averaged over a rotor's length, so a kerb or bank is no wall. */
  private slopeAhead(): number {
    const { position: p, speed } = this.heliSim;
    if (speed < 4) return 0;
    const [vx, vz] = this.heliSim.track;
    const reach = 14;
    return ((this.world.groundHeightAt(p.x + vx * reach, p.z + vz * reach) - this.world.groundHeightAt(p.x, p.z)) / reach) * speed;
  }

  /** Will the present track run into the ground or a building ahead within a few seconds? */
  private hillAhead(): boolean {
    const { position: p, speed, vertSpeed } = this.heliSim;
    if (speed < 12) return false;
    const [vx, vz] = this.heliSim.track;
    if (this.solids.touched(p.x + vx * speed, p.y + vertSpeed, p.z + vz * speed)) return true; // a wall, one second off
    for (const s of this.wide ? MOUNTAIN.warnSeconds : CRASH.warnSeconds) {
      const y = p.y + Math.max(vertSpeed, 0) * s;
      if (this.world.groundHeightAt(p.x + vx * speed * s, p.z + vz * speed * s) > y) return true;
    }
    return false;
  }

  private checkHazards(): string | null {
    const x = this.heliSim.position.x;
    const z = this.heliSim.position.z;
    const belly = this.heliSim.position.y; // the heli's lowest point (skid line) = its group Y
    const agl = this.heliSim.agl;
    const sink = -this.heliSim.vertSpeed; // + = descending

    // Bridge strike: the airframe clipped the arch or deck of any bridge. (One O(1)
    // box test per bridge; harmless when there are none.) Threading cleanly UNDER returns false.
    for (const bridge of this.bridges) {
      if (bridge.collider.strike(x, belly, z)) {
        this.goDown('bridge');
        return null;
      }
    }

    // Tree strike / canopy proximity (one O(1) grid query for the worst treetop near the airframe).
    const strike = this.obstacles.heliStrike(x, z, belly, CRASH.heliRadius, CRASH.canopyCore);
    const trunk = this.obstacles.heliStrike(x, z, belly, CRASH.bodyRadius, CRASH.canopyCore);
    if ((strike && strike.pen >= CRASH.strikeBite) || (trunk && trunk.pen >= CRASH.bodyBite)) {
      this.goDown('tree');
      return null;
    }
    const terrainClose = !!strike && strike.pen >= CRASH.warnBite;
    // Descending onto WATER is a scoop — an intended low, sometimes fast, approach the lake cushions —
    // so the sink callouts are suppressed there (no nag every scoop). Terrain warnings can't fire over
    // water anyway (no trees), so they're unaffected.
    const overWater = this.world.isOverWater(x, z);
    const sinkArmed = !overWater;

    // Priority: an imminent slam (fast sink, very low) → PULL UP; closing on the canopy that low →
    // TERRAIN — PULL UP; an approaching canopy → TERRAIN. (The lower-severity "SINK RATE" caution was
    // retired — only the imminent-slam PULL UP fires for a fast descent now.)
    if (sinkArmed && agl < CRASH.pullUpAlt && sink >= CRASH.sinkWarningRate) return 'PULL UP';
    if (terrainClose && agl < CRASH.pullUpAlt) return 'TERRAIN: PULL UP';
    if (terrainClose) return 'TERRAIN';
    if (this.hillAhead()) return 'TERRAIN: PULL UP';
    return null;
  }

  /**
   * Hard-landing feedback: the airframe number quietly dropping went unnoticed, so a dent now FIRES a
   * red impact flash + a severity-scaled Dispatch warning + a squelch. `lost` is the health fraction
   * shed this touchdown; once the airframe crosses the warn line it escalates to a critical alert. The
   * HEALTH bar in the strip visibly drops alongside (animated). hitGround() owns the mayday + explosion
   * when a slam is fatal (or grinds the airframe to zero); this is only the SURVIVABLE-dent feedback.
   */
  private reportAirframeHit(lost: number): void {
    const critical = this.healthSim.low; // airframe now in the warning band
    const sev = Math.min(1, lost / 0.25); // a ~quarter-bar loss reads as a full-strength flash
    this.chase.kick(CAMERA.kickLanding * sev); // the touchdown jolt, scaled by how hard you hit
    this.lens.vignettePulse = Math.min(1, this.lens.vignettePulse + GRADE.damageVignette * sev);
    this.hud.flashDamage(critical ? Math.max(sev, 0.7) : sev);
    if (critical) {
      this.hud.pushComms('warning', 'Hard impact! Airframe critical. Set down at a base to repair.', 'alert');
      this.audio.playSquelch('alert');
    } else {
      const text = lost > 0.15 ? 'Heavy landing. Airframe damage taken.' : 'Hard landing. Ease the descent on touchdown.';
      this.hud.pushComms('warning', text, 'warn');
      this.audio.playSquelch('warn');
    }
  }

  /** Grounded + slow within refuel range of ANY base (home or a forward pad) → refuelling/repairing. */
  private canRefuel(): boolean {
    if (this.baseSites.length === 0) return false;
    if (this.heliSim.agl > MISSIONS.refuelAgl || this.heliSim.speed > MISSIONS.refuelSpeed) return false;
    for (const b of this.baseSites) {
      if (Math.hypot(this.heliSim.position.x - b.x, this.heliSim.position.z - b.z) <= MISSIONS.refuelRadius) return true;
    }
    return false;
  }

  /**
   * WATER-payload per-frame: swing + pose the slung Bambi bucket, redraw the longline catenary,
   * fill it while dipped in a lake (scoop), spill on a hard scrape, and resolve a drop. Returns the
   * flags Game's ripple/spray/HUD/audio read. Crew missions never call this — they carry the crew in
   * the cabin and LAND to load/unload, so they fly with no slung load and no rope.
   */
  private updateSlungBucket(
    dtMs: number,
    c: ControlState,
    frozen: boolean,
  ): { scooping: boolean; scraping: boolean; dropping: boolean; overWater: boolean } {
    const crates = this.rig === 'cargo' || this.rig === 'torch';
    const fillRatio = crates ? ROAM.jobs.cargoLoad : this.water / this.capacity;
    // The load hangs under the rotor mast, so it pulls straight down through the lift. The hook tilts with the
    // airframe; the hang height does not, so how low you fly to scoop never depends on your pitch.
    const g = this.heli.group;
    _hook.set(this.heliHook[0], this.heliHook[1], 0).applyQuaternion(g.quaternion).add(g.position);
    this.cargoHook.position.copy(_hook);
    this.cargoHook.quaternion.copy(g.quaternion);
    _bellyAnchor.set(_hook.x, this.heliSim.position.y + BUCKET3D.bellyOffset, _hook.z);
    // When the heli is on the deck the slung load isn't dangling under the belly — a ground crew lays
    // it out on the pad just ahead of the nose, line slack. While AGL is below `parkAgl` we PARK the
    // bucket there (upright, motion zeroed) and hand back to the pendulum once it lifts off.
    // Never over water: a full descent there is a scoop, and parking the bucket would stop it filling.
    const onGround = this.heliSim.agl < BUCKET3D.parkAgl && (this.roofY !== null || !this.world.isOverWater(this.heliSim.position.x, this.heliSim.position.z));
    let dipping = false;
    if (onGround) {
      const fx = Math.cos(this.heliSim.yaw);
      const fz = -Math.sin(this.heliSim.yaw); // world-forward for this heading (nose = +X)
      const px = this.heliSim.position.x + fx * BUCKET3D.parkAhead;
      const pz = this.heliSim.position.z + fz * BUCKET3D.parkAhead;
      const py = this.restAt(px, pz) + BUCKET3D.bottomOffset; // rest on the ground
      this.bucketSim.parkAt(px, py, pz);
    } else {
      // "Submerged" is read from the World water plane under the bucket's XZ (last frame's position —
      // one-frame lag is imperceptible), consistent with the flight floor and every other height query.
      // Forgiving on both axes so a SUNK or TIPPED-OVER bucket reliably scoops, not just a perfect surface
      // kiss: (1) a small horizontal `dipReach` tolerates the bucket swinging a little past the shoreline,
      // and (2) the test is on the bucket's UNDERSIDE — so once the mouth is at/below the surface (and
      // deeper always counts) it fills, instead of demanding the higher origin point sit in a thin band.
      const wl = this.world.scoopWaterAt(this.bucketSim.position.x, this.bucketSim.position.z, BUCKET3D.dipReach);
      dipping = !crates && wl !== null && this.bucketSim.position.y - BUCKET3D.bottomOffset <= wl + BUCKET3D.dipThreshold;
      // Collision surface under the bucket (terrain raised to any treetop it'd catch on).
      const obstacleY = this.restAt(this.bucketSim.position.x, this.bucketSim.position.z);
      this.bucketObstacleY = obstacleY; // cache the raw surface under the bucket for the drop-AGL term
      this.bucketSim.update(dtMs, _bellyAnchor, this.heliSim.velX, this.heliSim.velZ, fillRatio, dipping, obstacleY);
    }
    const bp = this.bucketSim.position;
    this.slung.position.copy(bp);
    this.bucket.setFill(fillRatio);
    const tip = this.bucketSim.tip;
    // --- Pendulum swing: in the air the bucket HANGS ALONG the longline instead of staying bolt-
    // upright, so the lateral lag the sim already produces also reads as the body swinging out. Align
    // its local up-axis toward the belly anchor (the rope direction), partially by swingTilt so it
    // leans into the swing, then layer the scoop tip on as an extra forward pitch about local X.
    // Parked on the deck it just sits upright. ---
    if (onGround) {
      _bucketQuat.identity(); // sits upright on the pad
    } else {
      _ropeDir
        .set(
          _hook.x - bp.x,
          _hook.y - bp.y,
          _hook.z - bp.z,
        )
        .normalize();
      _swingQuat.setFromUnitVectors(_UP, _ropeDir); // full hang-along-the-rope tilt
      _bucketQuat.identity().slerp(_swingQuat, BUCKET3D.swingTilt); // partial lean
      _bucketQuat.multiply(_tipQuat.setFromAxisAngle(_X, tip)); // + scoop tip (local X)
    }
    this.slung.quaternion.copy(_bucketQuat);

    // Attach the longline to the bucket's SWIVEL HEAD — but the swivel now rides wherever the swing
    // puts it, so derive its WORLD position from the bucket transform. Then draw the rope as a sagging
    // catenary that EASES with load — a light bucket bows soft, a full one pulls it taut and straight.
    _swivel.set(0, this.slungAnchorY, 0).applyQuaternion(_bucketQuat).add(bp);
    const sx = _hook.x;
    const sy = _hook.y;
    const sz = _hook.z;
    const ex = _swivel.x;
    const ey = _swivel.y;
    const ez = _swivel.z;
    const sag = BUCKET3D.ropeSagEmpty + (BUCKET3D.ropeSagFull - BUCKET3D.ropeSagEmpty) * fillRatio;
    const rp = this.ropeGeom.attributes.position as THREE.BufferAttribute;
    const segs = BUCKET3D.ropeSegments;
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const droop = sag * 4 * t * (1 - t); // parabolic bow: 0 at both ends, max at mid-span
      rp.setXYZ(i, sx + (ex - sx) * t, sy + (ey - sy) * t - droop, sz + (ez - sz) * t);
    }
    rp.needsUpdate = true;

    // --- Scoop is physical: fill while the bucket is dipped into a lake ---
    let scooping = false;
    if (!frozen && dipping && this.water < this.capacity) {
      this.water = Math.min(this.capacity, this.water + this.fillRate * (dtMs / 1000));
      scooping = true;
      // Topped-off cue on the rising edge to full — tells the pilot to STOP dipping and go (re-armed
      // below once the load is released). Pairs with the live "Filling… N%" hint + the water bar.
      if (this.water >= this.capacity && !this.bucketFull) {
        this.bucketFull = true;
        const teach = !coached('scoop'); // coach the first couple fills, then trust the pilot
        coachBump('scoop');
        // The spoken "bucket full" cue is a teaching line, so it stops after a couple fills (no more
        // "bucket filled, go dump" every scoop); the squelch stays as a quiet, non-verbal confirmation.
        if (teach) this.hud.pushComms('dispatch', 'Bucket full. Go work the fire.', 'info');
        this.audio.playSquelch('info');
      }
    }
    if (this.water < this.capacity) this.bucketFull = false; // re-arm after any release (drop / spill)

    // --- Scrape: the bucket is dragging on terrain/treetops (the sim clamps + drags it). Drag fast
    // enough and a loaded bucket slops water out the top — the cost of flying too low. This is a
    // DIRT/CANOPY scrape only: dragging along a lake BOTTOM (deep dip) is a scoop, not a spill, so it
    // must NOT slop water out — otherwise going deeper would cancel the fill and "stop scooping". ---
    const overWater = this.world.isOverWater(bp.x, bp.z);
    let scraping = false;
    if (this.bucketSim.contact && this.bucketSim.dragSpeed > BUCKET3D.spillDragMin && !overWater && !dipping) {
      scraping = true;
      if (this.water > 0) {
        const spill = BUCKET3D.spillPerDrag * this.bucketSim.dragSpeed * (dtMs / 1000);
        this.water = Math.max(0, this.water - spill);
      }
    }

    const dropping = !crates && this.updateDrop(c, dtMs);
    return { scooping, scraping, dropping, overWater };
  }

  /** Top surface at (x, z): the lake water level over a lake, else the ground. */
  private surfaceAt(x: number, z: number): number {
    const wl = this.world.waterLevelAt(x, z);
    return wl !== null ? wl : this.world.groundHeightAt(x, z);
  }

  /**
   * Pick a flat, on-land spot for the helipad a short way off the depot building (which sits AT the
   * base XZ, so the pad can't share it). Samples a ring inside the cleared yard and takes the
   * flattest dry candidate, BIASED onto the lake-facing shore. The parked heli faces OUT over the
   * base's scoop lake (the water it scoops from), so a cold-start lift-off points at open water.
   */
  private findHelipadSpot(depot: { x: number; z: number }, facing: number): { x: number; z: number; yaw: number } {
    const roadClear = 10; // keep the ~7u-radius deck this far off a road centreline
    // The base sits on the shore of its scoop lake — find that lake (nearest to the depot) so the deck
    // can sit on its shore and the nose can point at the water. Null only on a (theoretical) lakeless map.
    let lake: { x: number; z: number } | null = null;
    let lakeD = Infinity;
    for (const l of this.world.lakes) {
      const d = Math.hypot(l.x - depot.x, l.z - depot.z);
      if (d < lakeD) {
        lakeD = d;
        lake = { x: l.x, z: l.z };
      }
    }
    let best: { x: number; z: number; yaw: number } | null = null;
    let bestScore = -Infinity;
    // Rings inside the cleared yard: the nominal offset, then wider ones to step off a road that grazes the yard (the
    // home base is the road network's root, so a highway leaves right past it).
    const yard = new CitySolids({ buildings: [], decks: [] }, () => 0);
    this.solidBase(depot.x, depot.z, facing, yard);
    for (const R of HELIPAD.fromHangar) {
      if (best && this.world.distanceToRoad(best.x, best.z) >= roadClear) break;
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const x = depot.x + Math.cos(a) * R;
        const z = depot.z + Math.sin(a) * R;
        if (this.world.isOverWater(x, z)) continue; // a pad in the lake is no good
        if (yard.top(x, z, HELIPAD.hangarRoom) > -Infinity) continue; // room for tail and blades beside the hangar
        // Keep the deck clear of the carriageway: a strong penalty inside `roadClear` so a truly
        // clear candidate always wins, but if a road hugs the whole yard we still pick the least-bad.
        const dRoad = this.world.distanceToRoad(x, z);
        const roadPenalty = dRoad < roadClear ? (roadClear - dRoad) * 12 : 0;
        // Pull the deck toward the lake-facing shore (so the parked nose looks out over the water, not
        // back across the depot). Weak enough that flatness/off-road still dominate the pick.
        const lakeBias = lake ? -Math.hypot(x - lake.x, z - lake.z) * 0.6 : 0;
        const score = -this.world.slopeAt(x, z) * 40 - Math.hypot(x, z) * 0.04 - roadPenalty + lakeBias; // flat + off-road + lake-side
        if (score > bestScore) {
          bestScore = score;
          // world-forward (cos yaw, -sin yaw) should point at the lake (face the water); with no lake,
          // fall back to facing OUT from the depot so the bucket still lays over open deck.
          const yaw = lake ? Math.atan2(-(lake.z - z), lake.x - x) : Math.atan2(-(z - depot.z), x - depot.x);
          best = { x, z, yaw };
        }
      }
    }
    return best ?? { x: depot.x, z: depot.z, yaw: 0 };
  }

  /** A base's hangar and fuel tank, as `airBase` draws them, made solid. Returns what to call when it burns down. */
  private solidBase(x: number, z: number, yaw: number, into = this.solids): () => void {
    const s = STRUCTURES.depotSize * sceneScale().depot;
    const tank = s * 1.78;
    const parts = [into.house(x, z, s * 1.1, s * 0.8, yaw, s * 0.93), into.house(x + Math.cos(yaw) * tank, z - Math.sin(yaw) * tank, s * 0.35, s * 0.64, yaw, s * 0.5)];
    return () => parts.forEach((fall) => fall());
  }

  private solidCabin(x: number, z: number, yaw: number): () => void {
    const s = STRUCTURES.cabinSize * sceneScale().cabin;
    return this.solids.house(x, z, s * 1.1, s * 0.9, yaw, s * (1.15 + STRUCTURES.roofRiseFactor * 0.8));
  }

  /** True when the heli is set DOWN (skids down, stopped) on the home-base pad — the re-rig spot. */
  private atHomeBaseLanded(): boolean {
    if (!this.depotXZ) return false;
    const p = this.heliSim.position;
    return (
      this.heliSim.agl <= MISSIONS.landAgl &&
      this.heliSim.speed <= MISSIONS.landSpeed &&
      // Beside the depot or anywhere on the pad: the pad sits ~12 units off the depot, so testing the depot alone left out its far side.
      [this.depotXZ, this.helipadXZ].some((c) => c && Math.hypot(p.x - c.x, p.z - c.z) <= MISSIONS.lzRadius)
    );
  }

  /**
   * Re-rig the slung load to the next loadout in the cycle (bucket↔crew). The fresh rig is EMPTY (you
   * scoop after re-rigging; a crew sling carries no water), so this zeroes the tank + fill latches and
   * toggles the bucket/longline visibility. Crew progress is gated on `payloadMode` elsewhere, so the
   * ferry simply pauses while the bucket is rigged and resumes on the swap back. Radios the change.
   */
  private swapLoadout(): void {
    this.loadoutIdx = (this.loadoutIdx + 1) % this.loadouts.length;
    this.payloadMode = this.loadouts[this.loadoutIdx];
    const water = this.payloadMode === 'water';
    this.bucketAttached = water; // a swap at base always re-rigs a FRESH bucket (clears any prior jettison)
    this.bucket.group.visible = this.cargoHook.visible = water;
    this.rope.visible = water;
    this.water = 0;
    this.bucketFull = false;
    this.dumping = false;
    // Discard any pour that was in flight when we re-rigged — otherwise `dropActive` is stranded true
    // (the water/drop block is payloadMode-gated and never closes it), surfacing a phantom "Direct hit"
    // readout + a stale score increment on the swap BACK to the bucket.
    this.dropActive = false;
    this.beginDropTally();
    this.hud.pushComms('dispatch', water ? 'Bucket rigged. Fill from the lake.' : 'Crew sling rigged. Go bring them out.', 'info');
  }

  /**
   * Jettison the slung bucket (the DETACH button / B). A real helitanker can release its bucket on the
   * longline — here it cuts the line: the bucket is gone, you fly LIGHTER (no payload), and you can't
   * scoop or drop until you set down at a base for a fresh one (`attachBucket`). Water-payload only;
   * no-op if already detached. Empties the tank + clears any in-flight pour so nothing is stranded.
   */
  private detachBucket(): void {
    if (!this.bucketAttached || this.payloadMode !== 'water') return;
    this.bucketAttached = false;
    this.water = 0;
    this.bucketFull = false;
    this.dumping = false;
    this.dropActive = false;
    this.beginDropTally();
    this.bucket.group.visible = this.cargoHook.visible = false;
    this.rope.visible = false;
    this.dropMarker.hide();
    this.hud.pushComms('warning', 'Bucket released.', 'warn');
    this.audio.playSquelch('warn');
  }

  /**
   * Rig a fresh bucket — fired once when a detached water mission returns to a base (grounded + slow in
   * refuel range, via `canRefuel`). Restores the slung load + longline empty (scoop to fill). No-op if
   * one's already attached. Mirrors `swapLoadout`'s fresh-rig reset, minus the loadout cycle.
   */
  private attachBucket(): void {
    if (this.bucketAttached || this.payloadMode !== 'water') return;
    this.bucketAttached = true;
    this.water = 0;
    this.bucketFull = false;
    this.bucket.group.visible = this.cargoHook.visible = true;
    this.rope.visible = true;
    this.hud.pushComms('dispatch', 'Fresh bucket rigged. Fill from the lake.', 'info');
    this.audio.playSquelch('info');
  }

  /**
   * Resolve the mission's crew endpoints to flat, landable spots. The nominal point comes from the
   * seeded scenario (`crewZones`); the BASE endpoint snaps to the helipad you cold-start on (so you
   * board where you're parked), and every other LZ is nudged to the flattest dry spot in a small
   * ring so the skids meet level ground rather than a slope. Deterministic from the world seed.
   */
  private resolveCrewZones(): CrewZone[] {
    return crewZones(this.world, this.mission).map((z) => this.settleCrewZone(z));
  }

  /** One endpoint of the above; also used for pop-up rescues, so their cleared patch and marker agree. */
  private settleCrewZone(z: CrewZone): CrewZone {
    const depot = this.depotXZ;
    const pad = this.helipadXZ;
    if (depot && pad && Math.hypot(z.x - depot.x, z.z - depot.z) < 2) {
      return { ...z, x: pad.x, z: pad.z }; // the base zone boards/disembarks on the helipad
    }
    const spot = this.findFlatSpotNear(z.x, z.z, 10);
    return { ...z, x: spot.x, z: spot.z };
  }

  /** Flattest dry spot in a small ring around (cx,cz) — keeps a crew LZ near its nominal point but
   *  off slopes/water so a touchdown sits level. Falls back to the nominal point. */
  private findFlatSpotNear(cx: number, cz: number, R: number): { x: number; z: number } {
    const roadClear = 9; // keep the touchdown + painted ring off the carriageway, but still roadside
    // Score a candidate: flat, dry, near the nominal point, and off the road. `rr` is its offset from
    // the nominal point (0 for the nominal itself) — so the nominal is judged on the SAME terms and a
    // nominal that landed ON a road loses to a shoulder spot instead of winning the tie by default.
    const score = (x: number, z: number, rr: number): number => {
      if (this.world.isOverWater(x, z) || this.solids.top(x, z, SETTLEMENT3D.padClear) > -Infinity) return -Infinity;
      const dRoad = this.world.distanceToRoad(x, z);
      const roadPenalty = dRoad < roadClear ? (roadClear - dRoad) * 8 : 0; // steep inside the keep-clear band
      return -this.world.slopeAt(x, z) * 40 - rr * 0.1 - roadPenalty; // flat, near nominal, off-road
    };
    let best = { x: cx, z: cz };
    let bestScore = score(cx, cz, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      // A third, wider ring gives the search room to actually clear a road running through the nominal
      // point (the inner rings can all still be on the carriageway when the LZ is sited right on it).
      // Wider still only when buildings or water fill all of that.
      for (const rr of [R * 0.5, R, R * 1.6, ...(bestScore === -Infinity ? [R * 2.4, R * 3.4, R * 4.6] : [])]) {
        const x = cx + Math.cos(a) * rr;
        const z = cz + Math.sin(a) * rr;
        const s = score(x, z, rr);
        if (s > bestScore) {
          bestScore = s;
          best = { x, z };
        }
      }
    }
    return best;
  }

  /**
   * The altitude floor the flight model rests on — `World.flightFloorAt`, but eased DOWN to the
   * landing-pad clearance within `padBlendRadius` of any landing pad (the base helipad AND every
   * crew LZ) so the heli sits skids-down on the deck and lifts off cleanly (no snap up to canopy
   * height). Takes the MIN over all pads and the real floor — easing can only ever LOWER it (so a
   * low scoop over water away from a pad still bottoms out normally).
   */
  private landingFloorAt(x: number, z: number): number {
    this.roofY = this.solids.roofUnder(x, z, this.heliSim?.position.y ?? Infinity) ?? null;
    const real = this.world.flightFloorAt(x, z);
    let floor = real;
    for (const pad of this.landingPads) {
      const d = Math.hypot(x - pad.x, z - pad.z);
      if (d >= FLIGHT.padBlendRadius) continue;
      const padFloor = this.world.groundHeightAt(pad.x, pad.z) + FLIGHT.landClearance;
      const t = d / FLIGHT.padBlendRadius;
      const s = t * t * (3 - 2 * t); // smoothstep: pad floor at the deck → the real floor at the rim
      const eased = Math.min(real, padFloor + (real - padFloor) * s);
      if (eased < floor) floor = eased;
    }
    return this.roofY === null ? floor : Math.max(floor, this.roofY + FLIGHT.landClearance); // a roof beside a pad still holds you up
  }

  /**
   * Lay one base's jetty out over its lake. Finds the base's nearest lake, marches from the base
   * toward that lake's centre to the shoreline, and places the dock there yawed so its deck (local
   * +X) runs out over the water at the lake's flat surface. No-op if there's no lake (the dock is
   * pure decoration — never gated by it). Called once per base (home + forward refuel pads).
   */
  private addBaseDock(base: { x: number; z: number }, level: FxLevel): void {
    if (this.world.lakes.length === 0) return;
    // Nearest lake to the base (it was sited on the largest lake's shore, so this is it).
    let lake = this.world.lakes[0];
    let bestD = Infinity;
    for (const l of this.world.lakes) {
      const d = Math.hypot(l.x - base.x, l.z - base.z);
      if (d < bestD) {
        bestD = d;
        lake = l;
      }
    }
    const dx = lake.x - base.x;
    const dz = lake.z - base.z;
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    // March from the base toward the lake centre to the first point over water (the shoreline).
    let shoreX = base.x;
    let shoreZ = base.z;
    let found = false;
    for (let m = 0; m <= len; m += 1) {
      const x = base.x + ux * m;
      const z = base.z + uz * m;
      if (this.world.isOverWater(x, z)) {
        shoreX = x;
        shoreZ = z;
        found = true;
        break;
      }
    }
    if (!found) return;
    if (this.world.raster && Math.hypot(shoreX - base.x, shoreZ - base.z) > 90) return; // an inland airfield
    const dock = (level !== 'off' && createRealDock(COMMUNITIES.dockLength)) || createDock(COMMUNITIES.dockLength);
    dock.position.set(shoreX, lake.waterLevel, shoreZ);
    // Local +X maps to world (cos y, 0, -sin y); aim it at the lake → y = atan2(-uz, ux).
    dock.rotation.y = Math.atan2(-uz, ux);
    this.scene.add(dock);
  }

  /**
   * Status line: COACH the dip a couple of times, then trust the pilot. A CONSTANT string (the old
   * version embedded a live % that changed every frame and so re-flashed the hint perpetually — the
   * "bucket filled, go dump" nag); the water-bar GLOW now carries the live fill feedback. Once
   * `coached('scoop')` (a few fills in) it goes quiet for good. Clears at full (the bucket-full cue +
   * the topped-off bar take over).
   */
  private noBucketHint(): string | null {
    if (!this.roam?.canSwap || this.roam.jobs.active || this.rig === 'bucket') return null;
    const { x, z } = this.heliSim.position;
    return this.fireSystem.burningNear(x, z, ROAM.fires.passRange * 0.7) ? 'Fire near you. The bucket button hooks one on' : null;
  }

  private scoopHint(overWater: boolean, scooping: boolean): string | null {
    if (this.water >= this.capacity) return null;
    if (this.roam && this.water > 0 && !scooping) return null;
    if (!this.roam && coached('scoop')) return null; // taught it — the water-bar glow carries fill feedback from here
    if (scooping) return 'Hold low to fill the bucket';
    if (overWater) return 'Descend to dip the bucket in';
    return null;
  }

  /**
   * Resolve the drop for this frame and release water if active. Returns whether
   * water is actively pouring (drives the spray + ripple rings).
   *
   * 'bambi' — a tap (dropPressed) LATCHES a full dump: the whole tank empties on
   *           its own at dumpRate and can't be paused or feathered. You can't drop
   *           "just a little" — that's the real Bambi bucket, all or nothing.
   * 'valve' — water pours only while DROP is HELD and PAUSES on release, so a load
   *           can be split across several passes (the variant with a control valve).
   */
  private updateDrop(c: ControlState, dtMs: number): boolean {
    if (this.won || this.lost || this.water <= 0) {
      if (this.dropActive) this.finishDrop(); // pour ended (tank empty / mission over) → one readout
      this.dumping = false;
      return false;
    }

    if (this.payloadMode === 'crew') return false; // no water in crew payload mode

    let rate: number;
    if (this.bucketType === 'bambi') {
      if (c.dropPressed) this.dumping = true; // one tap → commit to a full dump
      if (!this.dumping) {
        if (this.dropActive) this.finishDrop();
        return false;
      }
      rate = BUCKET3D.dumpRate;
    } else {
      if (!c.drop) {
        if (this.dropActive) this.finishDrop(); // valve released → close out this pour
        return false;
      }
      rate = BUCKET3D.dropRate;
    }

    const released = Math.min(this.water, rate * (dtMs / 1000));
    this.water -= released;
    if (this.water <= 0) {
      this.water = 0;
      this.dumping = false;
    }

    // Water leaves the BUCKET's world position, not the heli's — a swung bucket misses. The shared
    // resolveDrop() then drifts the impact center downwind (more the higher you drop), widens the
    // footprint + thins the density with height, and the douse applies edge falloff + hot-resist
    // inside FireSystem. Same resolved geometry feeds the spray, ripples and aim ring, so what the
    // player saw predicted is what lands.
    if (!this.dropActive) {
      this.beginDropTally();
      this.dropActive = true;
      this.chase.kick(CAMERA.kickDrop); // the payload releases — the airframe (and camera) feel it go
    }
    const p = this.resolveDrop(this.bucketSim.position.x, this.bucketSim.position.z, this.bucketSim.position.y);
    this.pour = { x: p.cx, z: p.cz, agl: p.agl, litres: released };
    const res = this.fireSystem.douse(p.cx, p.cz, p.radius, released, p.densityMul);
    // Open Skies: stash this pour into the pending broadcast (latest centre, accumulated litres) so peers
    // replay it onto their own fire field — flushed on the pose cadence in stepPresence.
    if (this.openSkies && released > 0) {
      const nd = this.netDouse;
      nd.cx = p.cx;
      nd.cz = p.cz;
      nd.radius = p.radius;
      nd.densityMul = p.densityMul;
      nd.released += released;
    }
    const t = this.dropTally;
    t.heatRemoved += res.heatRemoved; // cumulative across the pour
    if (res.heatPresent > t.peakHeatPresent) t.peakHeatPresent = res.heatPresent; // peak (don't double-count cells)
    t.effSum += p.densityMul * released;
    if (this.roam?.jobs.stop?.kind !== 'fill') t.litreSum += released; // water for the crew's tank is no miss: say nothing about it
    // Douse-confirm beat (once per pour): the drop just knocked REAL heat down → a warm-white lens
    // flash + a camera thump. The hit-confirm of the whole game, fired the frame the water bites.
    if (!this.dropFlashFired && t.heatRemoved >= GRADE.douseFlashHeat) {
      this.dropFlashFired = true;
      this.lens.flash = Math.min(1, this.lens.flash + GRADE.douseFlash);
      this.chase.kick(CAMERA.kickDouse);
    }
    return released > 0;
  }

  /**
   * Resolve a drop's physical geometry from the bucket's release state — the ONE source of truth so
   * the doused cells, the spray sheet, the ripples and the predicted-impact ring all agree. Reads the
   * bucket's AGL (over the cached collision surface), the live wind, and DROP_PHYSICS. Numbers in →
   * a reused scratch out (alloc-free). Stays Game-side because it reads World/obstacle height.
   */
  private resolveDrop(bx: number, bz: number, by: number) {
    const D = DROP_PHYSICS;
    const base = BUCKET3D.dropRadius;
    const d = this._drop;
    const agl = Math.max(0, by - this.bucketObstacleY);
    // Fall time with the droplet's initial downward speed, capped at its life so the douse offset can't
    // out-drift a droplet that dies before landing (keeps the spray sheet & the impact center in lockstep).
    let tFall = 0;
    if (agl > D.minDriftAgl) {
      tFall = Math.min(SPRAY.life, (Math.sqrt(D.v0Down * D.v0Down + 2 * D.fallG * agl) - D.v0Down) / D.fallG);
    }
    // Wind carries the falling water downwind (clamped so a centered drop still partially connects).
    let dx = this.wind.vx * D.windDriftGain * tFall;
    let dz = this.wind.vz * D.windDriftGain * tFall;
    const dm = Math.hypot(dx, dz);
    if (dm > D.windDriftMax) {
      const s = D.windDriftMax / dm;
      dx *= s;
      dz *= s;
    }
    // Height → footprint + density. One-sided band: full strength at/below bandHi, thinning above.
    const k = Math.min(1, Math.max(0, (agl - D.bandHi) / (D.ceilAGL - D.bandHi))); // 0 in-band .. 1 mist
    const tR = Math.min(1, Math.max(0, agl / D.ceilAGL)); // footprint grows with height from the deck up
    d.radius = base * (D.tightRadiusMul + (D.wideRadiusMul - D.tightRadiusMul) * tR);
    d.densityMul = agl <= D.bandHi ? 1 : 1 + (D.minDensityMul - 1) * k;
    d.cx = bx + dx;
    d.cz = bz + dz;
    d.agl = agl;
    d.inBand = agl <= D.bandHi;
    return d;
  }

  /** Distance (world units) to the nearest active fire from (x,z) — Infinity if nothing burns. */
  private nearestFireDist(x: number, z: number, fires: ReadonlyArray<{ x: number; z: number }>): number {
    let best = Infinity;
    for (let i = 0; i < fires.length; i++) {
      const d = Math.hypot(fires[i].x - x, fires[i].z - z);
      if (d < best) best = d;
    }
    return best;
  }

  /** Reset the per-drop tally at the first frame water starts pouring. */
  private beginDropTally(): void {
    const t = this.dropTally;
    t.heatRemoved = 0;
    t.peakHeatPresent = 0;
    t.effSum = 0;
    t.litreSum = 0;
    this.dropFlashFired = false; // re-arm the douse-confirm flash for this pour
  }

  /**
   * Fired once when a pour ENDS (bambi tank empty / valve released): classify what the drop achieved
   * and radio a Dispatch readout + flash the water gauge, so the player KNOWS whether they hit the spot
   * (concern 1). Presentation only — never feeds the sim.
   */
  private finishDrop(): void {
    this.dropActive = false;
    const t = this.dropTally;
    if (t.litreSum <= 0) return; // nothing actually poured
    const effAvg = t.effSum / t.litreSum; // ~average density (1 in-band → 0.12 mist)
    const frac = t.heatRemoved / Math.max(1e-3, t.peakHeatPresent); // share of the fire knocked down
    let text: string;
    let urgency: 'info' | 'warn';
    let color: number;
    let wasted = false; // a missed / too-high pour — sloppy water (score precision + penalty)
    if (t.peakHeatPresent < 1e-2) {
      text = 'Missed. Bucket swung wide';
      urgency = 'warn';
      color = DROP_FX.markerColorWide;
      wasted = true;
    } else if (effAvg < DROP_FX.resultTooHighEff) {
      text = 'Too high. Water dispersed';
      urgency = 'warn';
      color = DROP_FX.markerColorTooHigh;
      wasted = true;
    } else if (frac >= DROP_FX.resultDirectFrac) {
      text = `Direct hit: ${Math.round(Math.min(1, frac) * 100)}% knocked down`;
      urgency = 'info';
      color = DROP_FX.markerColorInBand;
    } else if (frac >= DROP_FX.resultEdgeFrac) {
      text = 'Edge only. Reposition';
      urgency = 'info';
      color = DROP_FX.markerColorTooHigh;
    } else {
      text = 'Grazing hit. Light dampening';
      urgency = 'info';
      color = DROP_FX.markerColorInBand;
    }
    // Score precision: every committed pour counts; missed/too-high ones are wasted (lower hit-rate + a penalty).
    this.scoreDrops++;
    if (wasted) this.scoreDropsWasted++;
    else this.scoreDropsEffective++;
    this.hud.pushComms('dispatch', text, urgency);
    this.input.flashBucket(cssHex(color), DROP_FX.resultGaugeTintMs); // tint the DROP bucket's % readout with the result
  }
}

/**
 * A fire's "heat" 0..1 = intensity × size — the master visual signal. Size dominates so
 * the glow, hero-light reach, and smoke column all scale with the fire's size class, not
 * just its instantaneous flame brightness.
 */
function fireHeat(f: { intensity: number; size: number }): number {
  return (f.intensity / FIRE3D.maxIntensity) * (0.35 + 0.65 * f.size);
}

/** A 0xRRGGBB color number → a `#rrggbb` CSS string (for tinting the HUD water gauge on a drop result). */
function cssHex(n: number): string {
  return '#' + (n & 0xffffff).toString(16).padStart(6, '0');
}
