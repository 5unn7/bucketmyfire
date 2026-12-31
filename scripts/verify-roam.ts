/*
 * Free roam check, no browser: jobs drawn on the real British Columbia map can be flown in the time given, stunts pay for
 * what they say they pay for, and money survives saving, spending and a crash. Run: npm run verify:roam
 */
import './nodeMaps';
import { CITY, FLIGHT, HELI_CLASSES, ROAM } from '../src/three/config';
import { HelicopterSim } from '../src/three/sim/HelicopterSim';
import { CitySolids } from '../src/three/sim/CitySolids';
import { getCity } from '../src/three/maps/cityData';
import { jobLand } from '../src/three/roam/jobLand';
import { World } from '../src/three/World';
import { getMap } from '../src/three/maps/registry';
import { buildRoam, isRoamId, ROAM_MAPS } from '../src/three/roam/buildRoam';
import { JobBoard, type Job, type JobFrame, type JobLand } from '../src/three/roam/JobBoard';
import { FireCalls, FIRE_KINDS } from '../src/three/roam/fireJobs';
import { flyFireJob } from './firePilot';
import { RoamMode, type RoamFrame } from '../src/three/roam/RoamMode';
import { StuntSim, type StuntFrame } from '../src/three/roam/StuntSim';
import { buyPart, fitted, mergeSavings, nextCost, readSavings, repairBill } from '../src/three/roam/wallet';

let failed = 0;
const check = (ok: boolean, what: string): void => {
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${what}`);
  if (!ok) failed++;
};
const DT = 1 / 30;

// --- Jobs, on the land they will be flown over ---
for (const id of ROAM_MAPS) {
  const def = buildRoam(new Date(0), id);
  check(isRoamId(def.id) && def.map === id && getMap(id).card.available === true, `${id}: opens from its map card`);
  const w = new World(def.seed, { regionId: id });
  let a = 11;
  const rng = (): number => (a = (a * 16807) % 2147483647) / 2147483647;
  const city = getCity(id);
  const solids = city && new CitySolids(city, (x, z) => Math.max(w.groundHeightAt(x, z), (w.waterLevelAt(x, z) ?? -Infinity) + CITY.pier));
  const land = jobLand(w, city, solids);
  const board = new JobBoard(land, rng);
  const jobs: { job: Job; from: { x: number; z: number } }[] = [];
  const silent: string[] = [];
  for (const c of land.places) {
    let n = 0;
    for (let k = 0; k < 10; k++) {
      const job = board.draw({ x: c.x, z: c.z, yaw: rng() * 6.28 });
      if (job) n++, jobs.push({ job, from: c });
    }
    if (n < 9) silent.push(`${c.name} ${n}/10`);
  }
  check(silent.length === 0, `work comes in at every town (${jobs.length} jobs drawn${silent.length ? `; quiet: ${silent.join(', ')}` : ''})`);
  const seen = new Set(jobs.map((j) => j.job.kind));
  check(seen.size === 4, `all four kinds turn up (${[...seen].join(', ')})`);
  const fires = jobs.filter((j) => j.job.blaze);
  const mix = new Map<string, number>();
  for (const { job } of fires) mix.set(job.blaze!.kind, (mix.get(job.blaze!.kind) ?? 0) + 1);
  check(mix.size === FIRE_KINDS.length && Math.min(...mix.values()) >= 4, `every kind of fire comes up in play: ${[...mix].map(([k, n]) => `${k} ${n}`).join(', ')}`);
  const bad: string[] = [];
  for (const { job } of fires) if (job.pay < 500 || job.pay > 6000) bad.push(`${job.title}: pays ${job.pay}`);
  for (const { job, from } of jobs.filter((j) => !j.job.blaze)) {
    // A steady pilot: straight lines at 70% of top speed, climbing over whatever is in the way, half a minute a landing.
    let t = 0;
    let p = from;
    for (const s of job.stops) {
      const d = Math.hypot(s.x - p.x, s.z - p.z);
      let top = 0;
      for (let k = 0; k <= 20; k++) top = Math.max(top, w.groundHeightAt(p.x + ((s.x - p.x) * k) / 20, p.z + ((s.z - p.z) * k) / 20));
      const climb = Math.max(0, top - w.groundHeightAt(p.x, p.z)) / FLIGHT.climbSpeed;
      t += s.kind === 'gate' ? d / (FLIGHT.maxSpeed * 0.85) : Math.max(d / (FLIGHT.maxSpeed * 0.7), climb) + (s.kind === 'land' ? 25 : 60);
      p = s;
      if (s.kind === 'land' && (w.isOverWater(s.x, s.z) || w.slopeAt(s.x, s.z) > 0.8)) bad.push(`${job.title}: cannot set down at ${s.label} (slope ${w.slopeAt(s.x, s.z).toFixed(2)})`);
      if (s.kind === 'gate' && w.groundHeightAt(s.x, s.z) > s.y! - 20) bad.push(`${job.title}: gate in the ground`);
    }
    if (t > job.limit) bad.push(`${job.title}: ${t.toFixed(0)} s to fly, ${job.limit} s allowed`);
    if (job.pay < 500 || job.pay > 6000) bad.push(`${job.title}: pays ${job.pay}`);
  }
  if (land.outback) {
    const calls = new Set(jobs.filter((j) => j.job.kind === 'medevac').map((j) => j.job.title.split(' near ')[0].split(' above ')[0].split(' on ')[0]));
    check(calls.size >= 5, `rescues from all over: ${[...calls].join(', ')}`);
  }
  // Road rescues wait beside the road: a landing mark in the traffic is no place to set down.
  const rescues = jobs.filter((j) => /^Crash on/.test(j.job.title)).map((j) => j.job.stops[0]);
  const off = (p: { x: number; z: number }): number => {
    let least = Infinity;
    for (const r of w.roads) for (let i = 1; i < r.pts.length; i++) {
      const [a, b] = [r.pts[i - 1], r.pts[i]];
      const [dx, dz] = [b.x - a.x, b.z - a.z];
      const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      least = Math.min(least, Math.hypot(p.x - a.x - dx * t, p.z - a.z - dz * t) - r.width);
    }
    return least;
  };
  const gaps = rescues.map(off);
  check(rescues.length > 5 && Math.min(...gaps) > 10, `${rescues.length} road rescues, all beside the road (nearest ${Math.min(...gaps).toFixed(0)} u from the asphalt)`);
  check(bad.length === 0, `every job can be flown in time (${bad.length} bad)${bad.slice(0, 6).map((b) => `\n         ${b}`).join('')}`);

  // Every kind of fire, fought with the real fire by a slow pilot with the smallest bucket; left alone, each must be lost.
  const calls = new FireCalls(land, rng);
  for (const kind of FIRE_KINDS) {
    const ends: string[] = [];
    const idle: string[] = [];
    let least = 1;
    for (const c of land.places) {
      if (ends.length >= 8) break;
      const job = calls.draw(kind, c);
      if (!job) continue;
      const r = flyFireJob(w, land, job, c, rng);
      ends.push(r.end);
      least = Math.min(least, r.left);
      if (idle.length < 2) idle.push(flyFireJob(w, land, job, c, rng, true).end);
    }
    const won = ends.filter((e) => e === 'paid').length;
    check(ends.length >= 5 && won >= ends.length - 1 && !idle.includes('paid'), `fire, ${kind}: won ${won} of ${ends.length}, closest with ${Math.round(least * 100)}% of the time left; never by doing nothing`);
  }

  // Fly one of each through the board itself.
  for (const kind of seen) {
    const b = new JobBoard(land, rng);
    const job = jobs.find((j) => j.job.kind === kind && (kind !== 'fire' || j.job.blaze!.kind === 'spot'))!.job;
    b.offer = job;
    const events = b.accept();
    let paid = 0;
    let burning = true;
    for (let t = 0; t < 60 && b.active; t += DT) {
      const s = b.stop!;
      const f: JobFrame = { x: s.x, y: s.y ?? 0, z: s.z, yaw: 0, agl: 5, landed: s.kind === 'land', trigger: s.kind === 'torch', pour: s.kind === 'fill' ? { x: s.x, z: s.z, agl: 5, litres: 100 } : null, burning: () => burning };
      if (t > 10) burning = false;
      for (const e of b.update(DT, f)) if (e.is === 'paid') paid = e.pay;
        else events.push(e);
    }
    check(paid >= job.pay && (kind !== 'fire' || events.some((e) => e.is === 'ignite')), `${kind}: flown and paid ${paid}`);
  }
}

// --- A real city is solid ---
{
  const w = new World(4242, { regionId: 'british-columbia' });
  const city = getCity('british-columbia')!;
  const t0 = performance.now();
  const solids = new CitySolids(city, (x, z) => Math.max(w.groundHeightAt(x, z), (w.waterLevelAt(x, z) ?? -Infinity) + CITY.pier));
  console.log(`       ${city.buildings.length} buildings laid out in ${(performance.now() - t0).toFixed(0)} ms`);
  const S = CITY.solid;
  const core = w.project(49.284, -123.119);
  const towers = city.buildings.filter((b) => b.height > 60 && b.base === 0 && b.r > 10 && Math.hypot(b.x - core.x, b.z - core.z) < 900);
  let [through, soft, steps, ms, runs] = [0, 0, 0, 0, 0];
  for (const b of towers) {
    for (let k = 0; k < 6; k++) {
      // Straight at it from 160 u out, full throttle, 25 u above the street.
      const h = new HelicopterSim(b.x, b.z);
      const yaw = k * 1.047 + 0.2;
      const y = w.groundHeightAt(b.x, b.z) + 25;
      h.land(b.x - Math.cos(yaw) * 160, b.z + Math.sin(yaw) * 160, y);
      h.yaw = yaw;
      if (solids.wall(h.position.x, y, h.position.z, S.radius, S.tall)) continue; // starts inside a neighbour
      runs++;
      let blow = 0;
      for (let t = 0; t < 12; t += DT) {
        h.update(DT, { turn: 0, throttle: 1, lateral: 0, lift: 0 }, Math.max(y - 10, solids.roofUnder(h.position.x, h.position.z, h.position.y) ?? -Infinity)); // roofs hold it up, as in the game
        const t1 = performance.now();
        blow = Math.max(blow, solids.collide(h));
        ms += performance.now() - t1;
        steps++;
        const inside = solids.wall(h.position.x, h.position.y, h.position.z, 0.1, S.tall);
        if (inside && inside.depth > 1) through++;
      }
      if (blow < 8) soft++;
    }
  }
  check(towers.length > 20 && through === 0, `no way through ${towers.length} downtown towers from any side (${through} frames inside a wall)`);
  check(soft < runs * 0.1, `flying straight at one is a real blow (${runs - soft} of ${runs} runs)`);
  check(ms / steps < 0.05, `wall check costs ${(ms / steps * 1000).toFixed(1)} microseconds a frame`);
  const roofs = jobLand(w, city, solids).roofs!;
  check(roofs.length > 60 && roofs.every((r) => solids.roofUnder(r.x, r.z, r.y + 1) === r.y && !solids.wall(r.x, r.y, r.z, S.radius, S.tall)), `${roofs.length} tower roofs have clear room to land`);
  // However slowly it drifts in: open air a rotor and a half away, a strike once the blades reach the wall, and none while standing on the roof.
  const shy = towers.filter((b) => {
    const y = w.groundHeightAt(b.x, b.z) + 25;
    let d = b.r + 40;
    while (d > 0 && !solids.touched(b.x + d, y, b.z)) d -= 0.5;
    return d <= 0 || !solids.wall(b.x + d, y, b.z, S.rotor + 0.1, S.tall);
  });
  check(shy.length === 0 && roofs.every((r) => !solids.touched(r.x, r.y, r.z)), `the lightest touch of a tower counts, landing on one does not`);
  const lions = city.decks.filter((d) => /Lions Gate/.test(d.name)).sort((p, q) => q.pts.length - p.pts.length)[0];
  const mid = Math.floor(lions.pts.length / 6) * 3;
  const over = Array.from({ length: lions.pts.length / 3 }, (_, i) => i * 3).filter((i) => w.isOverWater(lions.pts[i], lions.pts[i + 2]));
  const at = over[Math.floor(over.length / 2)] ?? mid;
  const [bx, by, bz] = lions.pts.slice(at, at + 3);
  check(solids.underBridge(bx, 15, bz) && !solids.wall(bx, 15, bz, S.radius, S.tall) && solids.clipped(bx, by - 4, bz, S.tall) && solids.roofUnder(bx, bz, by + 3) !== null, `Lions Gate Bridge: room to fly under, solid from below, road on top (${by.toFixed(0)} u up)`);
  const homes = jobLand(w, city, solids).places.filter((p) => solids.top(p.x, p.z, 8) > -Infinity).map((p) => p.name);
  check(homes.length === 0, `every stop has open ground${homes.length ? `: not ${homes}` : ''}`);
}

// --- Stunts ---
const flat = (): number => 0;
const base: StuntFrame = { x: 0, y: 200, z: 0, track: [1, 0], speed: 40, climb: 0, yaw: 0, agl: 200, over: 'open', landed: false, town: false, bridges: 0 };
/** Fly a scripted few seconds; report what was done and what was banked. */
const fly = (sim: StuntSim, secs: number, at: (t: number) => Partial<StuntFrame>): { done: string[]; banked: number } => {
  const done: string[] = [];
  let banked = 0;
  for (let t = 0; t < secs; t += DT) {
    const n = sim.update(DT, { ...base, ...at(t) });
    if (n.done) done.push(n.done.kind);
    banked += n.banked ?? 0;
  }
  return { done, banked };
};
{
  const s = new StuntSim(flat);
  check(fly(s, 60, () => ({})).done.length === 0, 'cruising pays nothing');
  const low = fly(s, 5, () => ({ agl: 8 }));
  const bank = fly(s, 8, () => ({}));
  check(low.done.join() === 'low' && bank.banked > 150 && bank.banked < 250, `a five second low pass pays once, about $200 (${bank.banked})`);
  check(fly(s, 5, () => ({ agl: 8, town: true })).done.length === 0, 'nothing counts over a town');
  check(fly(s, 5, () => ({ agl: 6, over: 'water' })).done.join() === 'skim', 'low over water is a skim');
  s.spoil();
  check(fly(s, 10, () => ({})).banked === 0, 'hitting something loses the pot');
}
{
  const roof = { landed: true, roof: 100 };
  const s = new StuntSim(flat);
  check(fly(s, 4, (t) => (t < 1 ? {} : roof)).done.join() === 'roof' && fly(s, 4, (t) => (t < 1 ? {} : roof)).done.length === 0, 'landing on a tower pays once');
}
{
  const s = new StuntSim(flat);
  const { done } = fly(s, 6, (t) => ({ yaw: t * 1.4 }));
  check(done.join() === 'spin', 'a full turn at speed is one spin');
  check(fly(new StuntSim(flat), 6, (t) => ({ yaw: Math.sin(t * 2) })).done.length === 0, 'weaving is not');
}
// The turning and diving stunts, flown by the real aircraft on a keyboard (both sticks into the turn).
for (const [id, cls] of Object.entries(HELI_CLASSES)) {
  const flown = (secs: number, height: number, input: (t: number, agl: number) => { turn: number; lift: number }): string[] => {
    const h = new HelicopterSim(0, 0, cls);
    h.land(0, 0, height);
    const s = new StuntSim(flat);
    s.pot = 100; // a combo already going, which a spin must be able to join
    s.chain = 1;
    return fly(s, secs, (t) => {
      const i = input(t, h.position.y);
      h.update(DT, { turn: t < 4 ? 0 : i.turn, throttle: 0.6, lateral: t < 4 ? 0 : i.turn * 0.9, lift: t < 4 ? 0 : i.lift }, 0);
      if (t < 4) return { landed: false, bridges: 0, agl: 200, speed: 0, over: 'water' };
      return { x: h.position.x, y: h.position.y, z: h.position.z, speed: h.speed, climb: h.vertSpeed, yaw: h.yaw, agl: h.position.y, track: h.track };
    }).done;
  };
  check(flown(16, 200, () => ({ turn: 0.9, lift: 0 })).includes('spin'), `${id}: can fly a spin`);
  check(flown(30, 260, (_t, agl) => ({ turn: 0, lift: agl > 45 ? -1 : 1 })).includes('dive'), `${id}: can fly a dive`);
}
{
  const s = new StuntSim(flat);
  const slowest = FLIGHT.yawRate * 0.9 * Math.min(...Object.values(HELI_CLASSES).map((c) => c.yawMul));
  fly(s, 3, () => ({ agl: 8 }));
  const { done, banked } = fly(s, 11, (t) => ({ yaw: t * slowest }));
  check(done.join() === 'spin' && banked === 0 && s.chain === 2, 'a spin started inside a combo joins it');
}
{
  const y = (t: number): number => Math.max(20, 220 - t * 25);
  const { done } = fly(new StuntSim(flat), 10, (t) => ({ y: y(t), agl: y(t), climb: y(t) > 20 ? -25 : 0 }));
  check(done.includes('dive'), 'a long dive pulled out low is a stunt');
  const canyon = (_x: number, z: number): number => Math.min(300, Math.abs(z) * 4);
  check(fly(new StuntSim(canyon), 4, () => ({ y: 60, agl: 60 })).done.join() === 'canyon', 'flying between two walls is a canyon run');
  const cone = (x: number, z: number): number => 900 - Math.hypot(x, z);
  const top = new StuntSim(cone);
  fly(top, 1, () => ({ y: 960, agl: 60 }));
  check(fly(top, 1, () => ({ y: 900, agl: 0, landed: true, speed: 0 })).done.join() === 'summit', 'touching down on a summit counts');
  fly(top, 1, () => ({ y: 960, agl: 60 }));
  check(fly(top, 1, () => ({ y: 900, agl: 0, landed: true, speed: 0 })).done.length === 0, 'the same summit only once');
}
{
  const s = new StuntSim(flat);
  fly(s, 3, () => ({ agl: 8 }));
  const one = s.pot;
  fly(s, 1, () => ({ bridges: 1 }));
  check(s.chain === 2 && s.worth === Math.round((one + ROAM.stunts.bridgePay) * 2), 'a different stunt straight after doubles the pot');
}

// --- Money ---
{
  check(readSavings('not json').cash === 0 && readSavings('null').cash === 0 && readSavings('{"cash":-5,"parts":{"engine":99}}').parts.engine === ROAM.shop.cost.length, 'a damaged save is survivable');
  const [fresh, cloud] = [readSavings('{"cash":50,"parts":{"pump":1}}'), readSavings('{"cash":900,"jobs":7,"parts":{"engine":2}}')];
  const both = mergeSavings(fresh, cloud);
  check(both.jobs === 7 && both.cash === 900 && both.parts.engine === 2 && both.parts.pump === 1 && mergeSavings(cloud, fresh).jobs === 7, 'a cloud save brings back jobs flown, cash and parts, whichever side is newer');
  const s = readSavings(JSON.stringify({ cash: 3500 }));
  check(!buyPart({ ...s, cash: 10, parts: { ...s.parts } }, 'engine') && buyPart(s, 'engine') && s.cash === 3500 - ROAM.shop.cost[0] && s.parts.engine === 1, 'parts cost what they say');
  s.parts = { engine: 3, bucket: 3, pump: 3, frame: 3 };
  check(nextCost(s, 'frame') === null, 'and stop at the top level');
  const cls = HELI_CLASSES['bell-205a1'];
  const f = fitted(cls, s.parts);
  check(f.capacity > cls.capacity && f.fillRate > cls.fillRate && f.speedMul > cls.speedMul && f.toughness > cls.toughness && fitted(cls, readSavings(null).parts).capacity === cls.capacity, 'fitted parts make a stronger aircraft, no parts change nothing');
  check(repairBill(0) === 0 && repairBill(1e6) === ROAM.crash.max && repairBill(1000) < 1000, 'a crash never cleans you out');
}
{
  const land: JobLand = { places: [{ name: 'A', x: 0, z: 0, base: true }], roads: [], groundAt: flat, landable: () => true, burnable: () => false, waterNear: () => true, inside: () => true };
  const b = new JobBoard(land, () => 0.5);
  b.offer = { kind: 'race', title: 'T', call: '', stops: [{ kind: 'gate', x: 0, z: 0, y: 0, label: '' }], pay: 1, limit: 9 };
  const said = b.decline();
  check(said.length === 1 && said[0].is === 'declined' && !b.offer && !b.active && b.decline().length === 0, 'a job on offer can be turned down');
  const m = new RoamMode(land, () => 0.5, readSavings('{"cash":1000}'), 827);
  const frame: RoamFrame = { ...base, trigger: false, pour: null, burning: () => false };
  check(m.rig === null && m.canSwap && m.swapBucket().length === 1 && m.rig === 'bucket' && m.swapBucket().length === 1 && m.rig === null, 'a bucket goes on and off in free flight');
  const hang = (kind: 'spot' | 'tank' | 'cutoff' | 'tanker' | 'burnout'): (string | null)[] => {
    m.jobs.active = { kind: 'fire', title: 'T', call: '', stops: [{ kind: 'fire', x: 0, z: 0, label: '' }], pay: 1, limit: 9, blaze: { kind, sparks: [], area: { x: 0, z: 0, r: 1 } } };
    const own = m.rig;
    m.swapBucket();
    return [own, m.rig];
  };
  check(JSON.stringify([hang('spot'), hang('cutoff'), hang('burnout')]) === '[["bucket",null],[null,"bucket"],["torch","torch"]]', 'a job hangs what it needs, and the pilot can still swap the bucket but not the torch');
  m.jobs.active = null;
  const run = (secs: number, f: Partial<RoamFrame>): string[] => {
    const said: string[] = [];
    for (let t = 0; t < secs; t += DT) for (const c of m.update(DT, { ...frame, ...f })) if (c.do === 'say' && /fine/.test(c.text)) said.push(c.text);
    return said;
  };
  check(run(5, { town: true, agl: 120 }).length === 0 && m.savings.cash === 1000, 'flying high over town is fine');
  check(run(10, { town: true, agl: 20 }).length === 1 && m.savings.cash === 1000 - ROAM.town.fine, 'low and fast over town is one fine, not a stream of them');
}

console.log(failed ? `\n${failed} check(s) failed` : '\nall good');
process.exit(failed ? 1 : 0);
