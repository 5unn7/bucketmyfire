/*
 * An unhurried pilot for the fire jobs: flies straight at a cruise, takes real time to scoop, aim and land, and fights
 * the game's own fire. Says whether a job can be finished, and with how much time to spare.
 */
import { BUCKET3D, FIRE3D, MISSIONS, ROAM } from '../src/three/config';
import type { World } from '../src/three/World';
import { FireSystem } from '../src/three/sim/FireSystem';
import { grassAt } from '../src/three/world/forest';
import { Wind } from '../src/three/sim/Wind';
import { JobBoard, type Job, type JobFrame, type JobLand } from '../src/three/roam/JobBoard';

const DT = 0.1;
const PACE = 26; // units/s door to door, about half of what the slowest aircraft can do
const SCOOP = 9; // s to come down, fill and climb out
const LITRES = 100; // the smallest bucket
const F = ROAM.fires;

export interface Flown {
  end: 'paid' | 'lost' | 'time' | 'stuck';
  left: number; // share of the time still on the clock
  trips: number;
}

export function flyFireJob(w: World, land: JobLand, job: Job, from: { x: number; z: number }, rng: () => number, idle = false): Flown {
  const fire = new FireSystem(
    { rng, groundHeightAt: (x, z) => w.groundHeightAt(x, z), isOverWater: (x, z) => w.isOverWater(x, z), fuelAt: (x, z) => w.placement.fuelAt(x, z), grassAt: (x, z) => grassAt(w, x, z), pickSite: () => null, sizeX: w.sizeX, sizeZ: w.sizeZ },
    { spreadScale: 0.45 },
  );
  const wind = new Wind(Math.floor(rng() * 1e6));
  const board = new JobBoard(land, rng);
  board.offer = job;
  const act = (events: ReturnType<JobBoard['accept']>): Flown['end'] | null => {
    for (const e of events) {
      if (e.is === 'ignite') fire.igniteAt(e.x, e.z, fire.cellsFromU(e.r ?? ROAM.jobs.fireStart));
      if (e.is === 'paid') return 'paid';
      if (e.is === 'failed') return e.why === 'lost' ? 'lost' : 'time';
    }
    return null;
  };
  act(board.accept());
  const p = { x: from.x, z: from.z };
  let water = 0;
  let busy = 0; // s left of whatever is being done with the hands
  let then: (() => void) | null = null;
  let trips = 0;
  let pour: JobFrame['pour'] = null;
  const go = (q: { x: number; z: number }, close: number): boolean => {
    const d = Math.hypot(q.x - p.x, q.z - p.z);
    if (d <= close) return true;
    const s = Math.min(PACE * DT, d);
    p.x += ((q.x - p.x) / d) * s;
    p.z += ((q.z - p.z) / d) * s;
    return false;
  };
  const wait = (s: number, f: () => void): void => {
    busy = s;
    then = f;
  };
  let lake: { x: number; z: number } | null = null;
  const nearestWater = (c: { x: number; z: number }): { x: number; z: number } | null => {
    for (let r = 20; r < 1600; r += 20) for (let a = 0; a < 6.28; a += 20 / r) {
      const q = { x: c.x + Math.cos(a) * r, z: c.z + Math.sin(a) * r };
      if (w.scoopWaterAt(q.x, q.z, BUCKET3D.dipReach) !== null) return q;
    }
    return null;
  };
  const total = job.limit;
  for (let t = 0; t < total + 5; t += DT) {
    wind.update(DT * 1000);
    fire.update(DT * 1000, wind);
    pour = null;
    const s = board.stop!;
    let landed = false;
    let trigger = false;
    let agl = 20;
    if (!idle) {
      if (busy > 0) {
        if ((busy -= DT) <= 0) then?.();
      } else if (s.kind === 'land') landed = go(s, 3);
      else if (s.kind === 'gate' || s.kind === 'torch') {
        go(s, 2);
        trigger = true;
      } else if (s.kind === 'scan') go(s, 5); // finds it by the numbers on the display; time for the hunt is charged below
      else if (water <= 0) {
        const goal = board.watch?.live[0] ?? s;
        lake ??= nearestWater(goal);
        if (!lake) return { end: 'stuck', left: 0, trips };
        if (go(lake, 4)) wait(SCOOP, () => ((water = LITRES), (lake = null), trips++));
      } else if (s.kind === 'fill') {
        if (go(s, 3)) wait(6, () => ((pour = { x: p.x, z: p.z, agl: 12, litres: water }), (water = 0)));
      } else {
        // The front first: whatever burns nearest to what it is running at, or nearest the aircraft.
        const run = job.blaze?.run;
        const to = run ? run.path[run.path.length - 1] : p;
        const lit: { x: number; z: number }[] = [];
        const v = fire.fieldView();
        for (let row = 0; row < v.nz; row++) for (let i = v.liveLo[row]; i <= v.liveHi[row]; i++) {
          if (v.heat[row * v.nx + i] >= FIRE3D.repCellMin) lit.push({ x: -v.halfX + (i + 0.5) * v.cellSize, z: -v.halfZ + (row + 0.5) * v.cellSize });
        }
        const off = (q: { x: number; z: number }): number => Math.hypot(q.x - to.x, q.z - to.z);
        const front = lit.reduce((m, q) => Math.min(m, off(q)), Infinity);
        let best: { x: number; z: number } | null = null;
        let most = 0;
        for (const q of lit) {
          if (off(q) > front + 60) continue;
          const n = lit.filter((o) => Math.hypot(o.x - q.x, o.z - q.z) < 22).length; // in the thick of it, not at its edge
          if (n > most) [best, most] = [q, n];
        }
        if (best && go(best, 3)) wait(4, () => (fire.douse(p.x, p.z, 30, water, 1), (water = 0)));
      }
    }
    if (landed && s.kind === 'land') agl = MISSIONS.landAgl * 0.5;
    const end = act(board.update(DT, { x: p.x, y: s.y ?? agl, z: p.z, yaw: 0, agl, landed, trigger, pour, burning: (x, z, r) => fire.burningNear(x, z, r) }));
    if (end) return { end, left: board.left / total, trips };
    if (board.stop !== s && s.kind === 'scan') wait((F.searchRadius * 3) / PACE, () => {}); // the sweeps it took to find it
  }
  return { end: 'stuck', left: 0, trips };
}
