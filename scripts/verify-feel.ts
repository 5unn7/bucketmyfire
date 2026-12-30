/*
 * Control-feel golden-trace verifier — locks how the aircraft HANDLES, which `verify:campaign`
 * (completability) is blind to. A stray edit to a FLIGHT/BUCKET3D constant or to the integrator in
 * `sim/HelicopterSim.ts` / `sim/BucketSim.ts` silently changes the feel; the perfect player still
 * wins, so nothing catches it. Both sims are engine-agnostic + RNG-free (they import only three's
 * math + config.ts — no Scene, no DOM), so we drive them through a SCRIPTED MANEUVER at a fixed dt
 * and assert the resulting trajectory DIGEST matches a committed baseline (scripts/feel-baseline.json).
 *
 * Feel is emergent from ~30 interacting constants; a recorded trajectory is sensitive to all of them
 * at once. When you change the feel ON PURPOSE, regenerate the baseline:
 *
 *   npm run verify:feel -- --update      (or: node scripts/.verify-feel.mjs --update)
 *
 * …and the diff in feel-baseline.json is the reviewable record of what the change did.
 *
 * Lives in scripts/ (outside src → not in the production tsc/vite build). Run: npm run verify:feel
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { HelicopterSim, type FlightInput } from '../src/three/sim/HelicopterSim';
import { BucketSim } from '../src/three/sim/BucketSim';
import { BUCKET3D, FLIGHT, HEALTH, HELI_CLASSES } from '../src/three/config';

const DT = 1 / 30; // fixed step — deterministic; finer than the campaign verifier's 0.1 so banks/dives read
const FLOOR = 0; // flat floor under the whole maneuver (no terrain coupling — we're testing the airframe)
const NO_OBSTACLE = -1e6; // bucket never collides — we're testing the free pendulum, not terrain drag
const SAMPLE_EVERY = 5; // record a digest row every N frames (keeps the baseline compact)
const EPS = 1e-4; // per-value tolerance on replay vs. baseline
const ROUND = (v: number): number => Math.round(v * 1000) / 1000;

const BASELINE = fileURLToPath(new URL('./feel-baseline.json', import.meta.url));

/** One scripted leg of the maneuver. Each is chosen to exercise a different cluster of constants. */
interface Leg {
  name: string;
  frames: number;
  turn: number;
  throttle: number;
  lift: number;
  fill: number; // bucket fill 0..1 — doubles as the heli payload ratio (a full bucket flies heavy)
  submerged: boolean; // bucket dipped in a lake → physical scoop tip/dip
  windX: number; // world units/s of crosswind air-mass drift
  lateral: number;
  rough: number; // rough air, 0..1
}

const L = (name: string, frames: number, p: Partial<Leg> = {}): Leg => ({
  name,
  frames,
  turn: 0,
  throttle: 0,
  lift: 0,
  fill: 0,
  submerged: false,
  windX: 0,
  lateral: 0,
  rough: 0,
  ...p,
});

// The maneuver: spool/hover → climb → accelerate to the cap → hard banked right turn → committed
// nose-down dive → flare + reverse to a stop → heavy full-bucket cruise → crosswind cruise → a scoop
// dip. Between them this touches yaw/bank/steerBank, drag/speed-cap/cruisePitch, pitchThrust/pitchDive/
// diveSpeedBoost/diveCommand, flareBrake/flareCommand, the payload penalties + bucket sag/lag, the
// wind→ground-velocity coupling, and the scoop tip/dip — i.e. almost every feel constant.
const MANEUVER: Leg[] = [
  L('hover', 30),
  L('climb', 30, { lift: 1 }),
  L('accel', 90, { throttle: 1 }),
  L('hard-right', 60, { throttle: 1, turn: 1 }),
  L('banked-right', 60, { throttle: 1, lateral: 1 }),
  L('dive', 45, { throttle: 1, lift: -1 }),
  L('flare-stop', 45, { throttle: -1, lift: 1 }),
  L('heavy-cruise', 75, { throttle: 1, fill: 1 }),
  L('crosswind', 60, { throttle: 1, windX: 6 }),
  L('scoop-dip', 30, { lift: -1, submerged: true, fill: 0.5 }),
  L('slide', 45, { lateral: 1 }),
  L('rough-coast', 60, { rough: 1 }),
];

type Row = number[];

/** Run the full maneuver for one heli class and return the sampled trajectory digest. */
function trace(classId: string): Row[] {
  const cls = HELI_CLASSES[classId];
  const heli = new HelicopterSim(0, 0, cls);
  const bucket = new BucketSim(0, heli.position.y, 0);
  const rows: Row[] = [];
  let frame = 0;
  for (const leg of MANEUVER) {
    const input: FlightInput = { turn: leg.turn, throttle: leg.throttle, lateral: leg.lateral, lift: leg.lift };
    heli.rough = leg.rough;
    for (let i = 0; i < leg.frames; i++) {
      heli.update(DT, input, FLOOR, leg.fill, leg.windX, 0);
      bucket.update(DT * 1000, heli.position, heli.velX, heli.velZ, leg.fill, leg.submerged, NO_OBSTACLE);
      if (frame % SAMPLE_EVERY === 0) {
        rows.push([
          ROUND(heli.position.x), ROUND(heli.position.y), ROUND(heli.position.z),
          ROUND(heli.yaw), ROUND(heli.bank), ROUND(heli.pitch),
          ROUND(heli.speed), ROUND(heli.vertSpeed),
          ROUND(bucket.position.x), ROUND(bucket.position.y), ROUND(bucket.position.z),
          ROUND(bucket.tip), ROUND(bucket.dragSpeed),
        ]);
      }
      frame++;
    }
  }
  return rows;
}

/** Peak horizontal speed reached over the maneuver — used for the per-class handling-spread check. */
function peakSpeed(classId: string): number {
  const cls = HELI_CLASSES[classId];
  const heli = new HelicopterSim(0, 0, cls);
  let peak = 0;
  for (const leg of MANEUVER) {
    const input: FlightInput = { turn: leg.turn, throttle: leg.throttle, lateral: leg.lateral, lift: leg.lift };
    heli.rough = leg.rough;
    for (let i = 0; i < leg.frames; i++) {
      heli.update(DT, input, FLOOR, leg.fill, leg.windX, 0);
      peak = Math.max(peak, heli.speed);
    }
  }
  return peak;
}

const FIELDS = ['x', 'y', 'z', 'yaw', 'bank', 'pitch', 'speed', 'vsi', 'bx', 'by', 'bz', 'tip', 'drag'];

let pass = 0;
let fail = 0;
const failures: string[] = [];
function ok(name: string, cond: boolean, detail = ''): void {
  if (cond) pass++;
  else {
    fail++;
    failures.push(`${name}${detail ? ' — ' + detail : ''}`);
  }
}

const baseTrace = trace('bell-205a1');

// --- Sanity: no NaN/Inf anywhere in the trace (a divide-by-zero or bad clamp would surface here) ---
const allFinite = baseTrace.every((r) => r.every((v) => Number.isFinite(v)));
ok('feel: trace is all finite (no NaN/Inf)', allFinite);

// --- --update: rewrite the golden baseline and exit (the deliberate "I re-tuned the feel" path) ---
if (process.argv.includes('--update')) {
  writeFileSync(BASELINE, JSON.stringify(baseTrace) + '\n');
  console.log(`feel: baseline UPDATED → ${BASELINE} (${baseTrace.length} rows × ${FIELDS.length} fields)`);
  process.exit(0);
}

// --- Golden compare: every sampled value must match the committed baseline within EPS ---
let golden: Row[] | null = null;
try {
  golden = JSON.parse(readFileSync(BASELINE, 'utf8'));
} catch {
  console.error(`feel: no baseline at ${BASELINE} — generate it once with:  npm run verify:feel -- --update`);
  process.exit(1);
}

ok('feel: row count matches baseline', golden!.length === baseTrace.length, `got ${baseTrace.length}, want ${golden!.length}`);

const diffs: string[] = [];
const n = Math.min(golden!.length, baseTrace.length);
for (let r = 0; r < n && diffs.length < 5; r++) {
  for (let c = 0; c < FIELDS.length && diffs.length < 5; c++) {
    const want = golden![r][c];
    const got = baseTrace[r][c];
    if (Math.abs(want - got) > EPS) diffs.push(`row ${r} ${FIELDS[c]}: want ${want}, got ${got}`);
  }
}
ok('feel: trajectory matches the golden baseline', diffs.length === 0, diffs.join(' | '));
if (diffs.length) {
  console.log('\nFeel drift (first divergences):');
  for (const d of diffs) console.log('  ~ ' + d);
  console.log('  If this change to the feel was INTENTIONAL, re-baseline:  npm run verify:feel -- --update\n');
}

// --- Per-class handling spread: the three airframes must NOT collapse to identical handling. The
// speedMul table orders 205 < 212 < UH-60, so peak speed must too — a class-table edit that flattens
// the roster (or swaps the ordering) is caught here without baselining all three traces. ---
const s205 = peakSpeed('bell-205a1');
const s212 = peakSpeed('bell-212');
const s60 = peakSpeed('uh-60');
ok('feel: heli classes stay distinct (205 < 212 < UH-60 peak speed)', s205 < s212 && s212 < s60, `205=${s205.toFixed(2)} 212=${s212.toFixed(2)} uh60=${s60.toFixed(2)}`);

// --- How it should fly, in words. These hold whatever the numbers are tuned to. ---
type Stick = Partial<FlightInput>;
function airborne(classId = 'bell-205a1', easy = false): HelicopterSim {
  const h = new HelicopterSim(0, 0, HELI_CLASSES[classId]);
  h.assist = easy;
  h.hoverAt(0, 0, FLOOR);
  return h;
}
/** Fly for `sec`, or until `until` says so. Returns the seconds flown. */
function fly(h: HelicopterSim, sec: number, stick: Stick | (() => Stick), load = 0, until?: () => boolean): number {
  let t = 0;
  for (; t < sec && !until?.(); t += DT) {
    h.slingX = -h.velX * BUCKET3D.swayFromVel;
    h.slingZ = -h.velZ * BUCKET3D.swayFromVel;
    h.update(DT, { turn: 0, throttle: 0, lift: 0, ...(typeof stick === 'function' ? stick() : stick) }, FLOOR, load);
  }
  return t;
}
for (const id of Object.keys(HELI_CLASSES)) {
  const cls = HELI_CLASSES[id];
  const h = airborne(id);
  fly(h, 0.25, { throttle: 1 });
  ok(`${id}: leans before it moves`, h.pitch < -0.04 && h.speed < 3.5, `pitch=${h.pitch.toFixed(2)} speed=${h.speed.toFixed(1)}`);
  const top = FLIGHT.maxSpeed * cls.speedMul;
  const build = fly(h, 20, { throttle: 1 }, 0, () => h.speed > top * 0.9);
  ok(`${id}: takes seconds, not an instant, to reach speed`, build > 1.8 && build < 5, `${build.toFixed(1)} s`);
  fly(h, 20, { throttle: 1 });
  ok(`${id}: full stick settles at its top speed`, Math.abs(h.speed - top) < 1, `${h.speed.toFixed(1)} vs ${top.toFixed(1)}`);
  fly(h, 1, {});
  ok(`${id}: carries on when the stick is let go`, h.speed > top * 0.5);
  const half = airborne(id);
  fly(half, 30, { throttle: 0.5 });
  ok(`${id}: half stick is a middling speed`, half.speed > top * 0.5 && half.speed < top * 0.8, half.speed.toFixed(1));
}
{
  const h = airborne();
  fly(h, 20, { throttle: 1 });
  const yaw0 = h.yaw;
  fly(h, 0.25, { throttle: 1, lateral: 1 });
  ok('turn: the bank leads the nose', h.bank > yaw0 - h.yaw && h.bank > 0.03, `bank=${h.bank.toFixed(2)} turned=${(yaw0 - h.yaw).toFixed(2)}`);
  // It rolls in and out of a turn once, without rocking past and back.
  const w = airborne();
  fly(w, 12, { throttle: 1 });
  let [last, turns, way] = [w.bank, 0, 1];
  for (const lateral of [1, 0])
    fly(w, 4, () => {
      const step = w.bank - last;
      last = w.bank;
      if (Math.abs(step) > 1e-3 && Math.sign(step) !== way) [way, turns] = [Math.sign(step), turns + 1];
      return { throttle: 1, lateral };
    });
  ok('no wobble: one roll in, one roll out', turns <= 1, `${turns} reversals`);
  const coast = (easy: boolean): number => {
    const c = airborne('bell-205a1', easy);
    fly(c, 20, { throttle: 1 });
    return fly(c, 60, {}, 0, () => c.speed < 3);
  };
  ok('easy handling stops itself sooner', coast(true) < coast(false) * 0.7, `${coast(true).toFixed(1)} s vs ${coast(false).toFixed(1)} s`);
  const down = airborne();
  let hit = 0;
  fly(down, 30, () => ((hit = Math.max(hit, down.landingImpact)), { lift: -1 }));
  ok('a slow full descent lands on the cushion, undented', hit > 0 && hit < HEALTH.hardLandingSink, hit.toFixed(1));
  const jump = airborne();
  fly(jump, 5, {}, 1);
  const before = jump.vertSpeed;
  fly(jump, DT, {}, 0);
  ok('it jumps when the load goes', jump.vertSpeed > before + 2);
}
// Radio jobs give time for a steady pilot covering ground at about this pace, stops included. The real aircraft has to be able to.
const PACED = { speed: 27, settleSec: 3 }; // units/s; s to line up at the end of a leg
for (const easy of [true, false])
 for (const load of [0, 1])
  for (const dist of [60, 150, 400, 1000]) {
    const h = airborne('bell-205a1', easy);
    h.yaw = 1; // starts pointing well off the line
    const time = fly(h, 120, () => {
      const dx = dist - h.position.x;
      const dz = -h.position.z;
      const off = Math.atan2(-dz, dx) - h.yaw;
      const err = Math.atan2(Math.sin(off), Math.cos(off));
      const gap = Math.hypot(dx, dz);
      const stopping = (h.speed * h.speed) / 26 + h.speed * 0.45;
      const steer = Math.max(-1, Math.min(1, -err * 2.5));
      return { turn: steer, lateral: h.speed > 15 ? steer : 0, throttle: Math.abs(err) > 0.7 ? 0 : gap > stopping ? 1 : -1 };
    }, load, () => Math.hypot(dist - h.position.x, h.position.z) < 15 && h.speed < 8);
    const allowed = dist / PACED.speed + PACED.settleSec;
    ok(`pace, ${easy ? 'easy' : 'real'}: ${dist} u with ${load ? 'a full' : 'an empty'} bucket`, time <= allowed, `${time.toFixed(1)} s, missions allow ${allowed.toFixed(1)}`);
    console.log(`  ${easy ? 'easy' : 'real'} leg ${dist} u, bucket ${load ? 'full' : 'empty'}: ${time.toFixed(1)} s (missions allow ${allowed.toFixed(1)})`);
  }

console.log(
  `\nControl-feel golden trace — ${baseTrace.length} rows × ${FIELDS.length} fields @ dt=${DT.toFixed(4)}\n` +
    `  peak speed: 205=${s205.toFixed(1)}  212=${s212.toFixed(1)}  UH-60=${s60.toFixed(1)} u/s`,
);
console.log(`\n${pass} passed, ${fail} failed`);
if (failures.length) {
  console.log('\nFailures:');
  for (const f of failures) console.log('  ✗ ' + f);
  process.exit(1);
}
