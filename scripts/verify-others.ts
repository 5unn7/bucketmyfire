/*
 * The other helicopters in free roam, no browser: on both real maps they find work, finish it, stay out of the ground, the
 * towers, each other and the player, move smoothly, and never touch the player's job. Run: npm run verify:others
 */
import './nodeMaps';
import { CITY, ROAM } from '../src/three/config';
import { World } from '../src/three/World';
import { getCity } from '../src/three/maps/cityData';
import { FireSystem } from '../src/three/sim/FireSystem';
import { CitySolids } from '../src/three/sim/CitySolids';
import { Wind } from '../src/three/sim/Wind';
import { buildRoam, ROAM_MAPS } from '../src/three/roam/buildRoam';
import { JobBoard } from '../src/three/roam/JobBoard';
import { jobLand } from '../src/three/roam/jobLand';
import { OtherPilots, type Lead, type Skies } from '../src/three/roam/otherPilots';

let failed = 0;
const check = (ok: boolean, what: string): void => {
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${what}`);
  if (!ok) failed++;
};
const DT = 1 / 30;
const O = ROAM.others;

for (const id of ROAM_MAPS) {
  const def = buildRoam(new Date(0), id);
  const w = new World(def.seed, { regionId: id });
  let a = 77;
  const rng = (): number => (a = (a * 16807) % 2147483647) / 2147483647;
  const city = getCity(id);
  const solids = new CitySolids(city ?? { buildings: [], decks: [] }, (x, z) => Math.max(w.groundHeightAt(x, z), (w.waterLevelAt(x, z) ?? -Infinity) + CITY.pier));
  const land = jobLand(w, city, solids);
  const fire = new FireSystem(
    { rng, groundHeightAt: (x, z) => w.groundHeightAt(x, z), isOverWater: (x, z) => w.isOverWater(x, z), fuelAt: (x, z) => w.placement.fuelAt(x, z), pickSite: () => null, sizeX: w.sizeX, sizeZ: w.sizeZ },
    { spreadScale: 0.45 },
  );
  const wind = new Wind(5);
  let lit = 0;
  const top = (x: number, z: number, r: number): number => Math.max(w.groundHeightAt(x, z), w.waterLevelAt(x, z) ?? -Infinity, solids.top(x, z, r));
  const keep: { x: number; z: number }[] = [];
  let trespass = 0;
  const sky: Skies = {
    ...land,
    topAt: top,
    waterAt: (x, z) => w.waterLevelAt(x, z),
    ignite: (x, z, r) => {
      lit++;
      if (keep.some((k) => Math.hypot(k.x - x, k.z - z) < O.keepOff)) trespass++;
      fire.igniteAt(x, z, fire.cellsFromU(r));
    },
    burning: (x, z, r) => fire.burningNear(x, z, r),
    douse: (x, z, r, l) => void fire.douse(x, z, r, l, 1, false),
    mop: (x, z, r, s) => fire.mop(x, z, r, s),
  };
  const crew = new OtherPilots(sky, rng);
  const done: Record<string, number> = {};
  const out = { won: 0, crews: 0 };
  let [low, lowAt, meet, player, jerk, slow, jumps, stuck, shown, frames] = [Infinity, '', Infinity, Infinity, 0, 0, 0, 0, 0, 0];
  const over: number[] = [];
  for (const place of land.places.filter((_, i) => i % 3 === 0)) {
    // Six minutes round each town: some of it standing still, some of it on the way out at full speed.
    const p: Lead = { x: place.x, y: top(place.x, place.z, 0) + 30, z: place.z, velX: 0, velZ: 0, keep };
    keep.length = 0;
    if (rng() < 0.5) keep.push(...(new JobBoard(land, rng).draw({ x: p.x, z: p.z, yaw: 0 })?.stops ?? []));
    crew.start(p);
    const head = rng() * 6.28;
    const still = crew.pilots.map(() => 0);
    const left: ({ x: number; z: number } | null)[] = crew.pilots.map(() => null); // the stop each has just flown from
    for (let t = 0; t < 360; t += DT) {
      if (t > 290) {
        p.velX = Math.cos(head) * 50;
        p.velZ = Math.sin(head) * 50;
        p.x += p.velX * DT;
        p.z += p.velZ * DT;
        p.y = top(p.x, p.z, 10) + 30;
      }
      const was = crew.pilots.map((o) => ({ x: o.x, z: o.z, vx: o.vx, vz: o.vz, vy: o.vy, bank: o.bank, yaw: o.yaw, moved: o.moved, leg: o.leg, legs: o.legs.length, work: o.work, fire: o.fire }));
      const t0 = performance.now();
      crew.update(DT, p);
      const ms = performance.now() - t0;
      over.push(ms);
      wind.update(DT * 1000);
      if (frames++ % 3 === 0) fire.update(DT * 3000, wind);
      crew.pilots.forEach((o, i) => {
        const b = was[i];
        if (Number.isNaN(o.x + o.y + o.z + o.yaw + o.bank)) failed++;
        if (b.fire && !o.fire) b.fire.loads >= O.loads ? out.crews++ : out.won++;
        if (b.moved !== o.moved) return;
        if (b.legs === 1 && o.legs.length === 0 && b.work && b.work !== 'fire') done[b.work] = (done[b.work] ?? 0) + 1;
        const leg = o.leg;
        if (b.leg && b.leg !== leg) left[i] = b.leg;
        const d = leg ? Math.hypot(leg.x - o.x, leg.z - o.z) : Infinity;
        const gap = o.y - top(o.x, o.z, 5);
        if (d > 14 && (!left[i] || Math.hypot(left[i]!.x - o.x, left[i]!.z - o.z) > 25) && gap < low) [low, lowAt] = [gap, `${place.name}, ${o.work} ${leg?.do}, ${d.toFixed(0)} from it, t ${t.toFixed(0)}`];
        jerk = Math.max(jerk, Math.hypot(o.vx - b.vx, o.vz - b.vz) / DT);
        jumps = Math.max(jumps, Math.abs(o.bank - b.bank) / DT);
        if (Math.hypot(o.vx, o.vz) < 1 && o.hold === 0 && Math.abs(o.vy) < 0.5) still[i] += DT;
        else still[i] = 0;
        stuck = Math.max(stuck, still[i]);
        if (t < 290 && t > 5) {
          slow++;
          if (Math.hypot(o.x - p.x, o.z - p.z) < 1000) shown++;
        }
        if (d > 5) player = Math.min(player, Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z));
      });
      const [m, n] = crew.pilots;
      const sep = Math.hypot(m.x - n.x, m.y - n.y, m.z - n.z);
      meet = Math.min(meet, sep);
    }
  }
  over.sort((x, y) => x - y);
  console.log(`       ${id}: ${land.places.length} places, ${lit} fires lit; ${JSON.stringify(done)}; fires put out ${out.won}, left to the ground crews ${out.crews}`);
  check((done.supplies ?? 0) > 5 && (done.rescue ?? 0) > 5 && out.won > 5, `${id}: all three kinds of work get done`);
  check(low > 7, `${id}: clear of the ground and the roofs away from their stops (least ${low.toFixed(1)}: ${lowAt})`);
  check(meet > 14 && player > 14, `${id}: never close to each other (${meet.toFixed(0)}) or to the player (${player.toFixed(0)})`);
  check(jerk < O.accel + 0.5 && jumps < 1.3, `${id}: smooth (push ${jerk.toFixed(1)} u/s2, roll ${jumps.toFixed(2)} rad/s)`);
  check(stuck < 20, `${id}: nobody hangs about (longest ${stuck.toFixed(0)} s)`);
  check(trespass === 0, `${id}: no fire of theirs near the player's job`);
  check(shown / slow > 0.45, `${id}: within a kilometre of the player ${Math.round((shown / slow) * 100)}% of the time`);
  console.log(`       a frame costs ${over[over.length >> 1].toFixed(3)} ms, 99.9% under ${over[Math.floor(over.length * 0.999)].toFixed(2)} ms, worst ${over[over.length - 1].toFixed(1)} ms`);

  // The player takes a job right where one of theirs is burning: theirs is out before it can count.
  let p: Lead = { x: 0, y: 0, z: 0, velX: 0, velZ: 0, keep: [] };
  for (const c of land.places) {
    p = { ...p, x: c.x, y: top(c.x, c.z, 0) + 30, z: c.z };
    crew.start(p);
    for (let t = 0; t < 120 && !crew.pilots.some((q) => q.fire && q.fire.end === 0); t += DT) crew.update(DT, p);
    if (crew.pilots.some((q) => q.fire && q.fire.end === 0)) break;
  }
  const his = crew.pilots.find((q) => q.fire);
  if (his?.fire) {
    const f = { ...his.fire };
    const q = { ...p, keep: [{ x: f.x + 200, z: f.z }] };
    for (let t = 0; t < O.mopSec + 1; t += DT) crew.update(DT, q);
    check(!fire.burningNear(f.x, f.z, 170) && his.fire === null, `${id}: they clear out when the player gets work there`);
  } else check(false, `${id}: a fire to test with`);
  // A call turned down goes to one of them.
  const board = new JobBoard(land, rng);
  let took: string | null = null;
  for (let i = 0; i < 60 && !took; i++) {
    const job = board.draw({ x: p.x, z: p.z, yaw: 0 });
    if (job) took = crew.take(job);
  }
  check(!!took && crew.pilots.some((q) => q.name === took && q.legs.length === 2), `${id}: a call turned down is taken by ${took}`);
}
if (failed) {
  console.error(`\n${failed} failed`);
  process.exit(1);
}
console.log('\nThe other pilots are flying safely.');
