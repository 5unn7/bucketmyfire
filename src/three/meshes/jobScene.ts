import * as THREE from 'three';
import { MISSIONS, ROAM } from '../config';
import type { FxLevel } from '../render/fxSettings';
import type { Job, Stop } from '../roam/JobBoard';
import { WaterSpray } from '../vfx/WaterSpray';
import { createStructure, type StructureMesh } from './cabin';
import { createCrewFigures, type CrewFigures } from './crewFigures';
import { createLandingZone, type LandingZoneMesh } from './landingZone';
import { createTanker } from './tanker';

const F = ROAM.fires;
const RED = new THREE.Color(0x9c3322); // retardant
const FLAME = new THREE.Color(0xff9a3a); // burning fuel from the torch
const CABIN_OFF = 25; // units from the middle of the landing spot to the cabin: rotor clear of the wall
const LEAVE = 25; // s people stay standing where they were set down
const PUFF = 0.05; // s

export interface JobGround {
  groundAt(x: number, z: number): number; // the drawn ground
  dry(x: number, z: number): boolean;
  buildings: FxLevel;
  /** Makes a cabin solid; returns what to call when it is taken away. */
  solid(x: number, z: number, yaw: number): () => void;
}

export interface JobEyes {
  heli: THREE.Vector3;
  velX: number;
  velZ: number;
  eye: THREE.Vector3;
  hold: number;
  torch: THREE.Vector3 | null; // where fuel is dripping from, while it is
  fires: readonly { x: number; z: number }[]; // what still burns in this job
  say(text: string): void; // on the radio
  /** Something wet landed here: a tanker's load, a sprinkler. */
  soak(x: number, z: number, r: number): void;
}

/** The orange folding tank a ground crew pumps from: open on top, with the water rising inside. */
function createTank(): { group: THREE.Group; fill(t: number): void } {
  const group = new THREE.Group();
  group.name = 'crew-tank';
  const bag = new THREE.MeshStandardMaterial({ color: 0xd85a1c, roughness: 0.75, side: THREE.DoubleSide });
  const wall = new THREE.LatheGeometry([[3.5, 0], [3.65, 0.35], [3.4, 0.9], [2.85, 1.45], [2.6, 1.7]].map(([r, y]) => new THREE.Vector2(r, y)), 28);
  const side = new THREE.Mesh(wall, bag);
  side.castShadow = true;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.2, 8, 32).rotateX(Math.PI / 2).translate(0, 1.72, 0), new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 0.6 }));
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x24515c, roughness: 0.12, metalness: 0.1 }));
  const pump = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.6).translate(4.9, 0.35, 0.8), new THREE.MeshStandardMaterial({ color: 0x9c2a20, roughness: 0.6 }));
  const hose = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[4.6, 0.3, 0.8], [6, 0.1, 1.8], [8, 0.12, 1.2], [10.5, 0.12, 2.6]].map((p) => new THREE.Vector3(...(p as [number, number, number])))), 24, 0.09, 6), new THREE.MeshStandardMaterial({ color: 0xc9b98a, roughness: 0.9 }));
  group.add(side, collar, water, pump, hose);
  group.visible = false;
  return {
    group,
    fill(t) {
      const y = 0.12 + 1.35 * t;
      water.position.y = y;
      water.scale.setScalar(y < 0.9 ? 3.4 : 3.4 - (y - 0.9) * 1.1);
    },
  };
}

/** Everything that stands at the stops of a fire job. Built once; each job puts out what it needs. */
export class JobScene {
  private readonly group = new THREE.Group();
  private readonly tank = createTank();
  private readonly line: LandingZoneMesh[] = [];
  private readonly cabins: { mesh: StructureMesh; at: THREE.Vector3; wet: boolean }[] = [];
  private readonly crew: CrewFigures;
  private readonly spray = new WaterSpray(); // retardant, or burning fuel
  private readonly mist = new WaterSpray(); // the sprinklers
  private spraying = false;
  private misting = false;
  private readonly plane = createTanker();
  private pass: Pass | null = null; // the tanker's run, while it is flying one
  private led: Job | null = null; // the job it has already come in for
  private s = 0; // units along the run
  private high = 0; // still this far above it
  private speed = 0;
  private nextPass = 4; // s
  private readonly nose = new THREE.Vector3(1, 0, 0);
  private linger = 0;
  private wetClock = 0;
  private puff = 0; // s until the next puff: the pools are small, so what comes out is timed rather than drawn every frame
  private job: Job | null = null;
  private stop: Stop | null = null;
  private clear: (() => void)[] = [];

  constructor(scene: THREE.Scene, private readonly ground: JobGround) {
    this.crew = createCrewFigures({ groundAt: ground.groundAt });
    for (let i = 0; i < F.linePoints; i++) this.line.push(createLandingZone(false, MISSIONS.torchLineColor, false));
    for (let i = 0; i < F.cabins; i++) this.cabins.push({ mesh: createStructure('cabin', 311 + i * 7, ground.buildings), at: new THREE.Vector3(), wet: false });
    this.group.name = 'JobScene';
    this.group.add(this.tank.group, this.crew.group, this.plane.group, ...this.line.map((z) => z.group), ...this.cabins.map((c) => c.mesh.group));
    for (const o of this.group.children) o.visible = false;
    scene.add(this.group, this.spray.points, this.mist.points);
    this.spray.points.visible = this.mist.points.visible = false; // each shows itself while anything is in the air
  }

  setLight(sun: THREE.DirectionalLight, sky: THREE.HemisphereLight): void {
    this.mist.setLight(sun, sky);
    if (this.job?.blaze?.kind === 'burnout') this.spray.setFlat(1.6);
    else this.spray.setLight(sun, sky);
  }

  /** `at` is the stop being flown to; the job is null when nothing is on. */
  update(dt: number, job: Job | null, at: number, e: JobEyes): void {
    if (job !== this.job) this.setUp(job);
    this.puff = this.puff > 0 ? this.puff - dt : PUFF;
    const stop = job?.stops[at] ?? null;
    if (stop !== this.stop) this.arrive(stop);
    if (this.tank.group.visible && stop?.kind === 'fill') this.tank.fill(e.hold);
    if (stop?.people) {
      if (stop.people === 'crew') this.crew.setMode(e.hold > 0 ? 'boarding' : 'standing', e.hold, e.heli);
      else this.crew.setMode(e.hold > 0 ? 'disembarking' : 'hidden', e.hold, e.heli);
    } else if (this.linger > 0 && (this.linger -= dt) <= 0) this.crew.setMode('hidden');
    if (job?.blaze?.kind === 'burnout') {
      this.line.forEach((z, i) => {
        z.setState(i < at ? 'done' : i === at ? 'active' : 'inactive');
        z.setViewDistance(z.group.position.distanceTo(e.eye));
      });
      if (e.torch && this.puff <= 0) this.spray.emit(e.torch.x, e.torch.y, e.torch.z, e.velX, e.velZ, 16);
    }
    if (job?.blaze?.kind === 'sprinklers') this.sprinkle(dt, at, e);
    this.fly(dt, job, at, e);
    if (this.spraying) this.spray.update(dt, this.ground.groundAt);
    if (this.misting) this.mist.update(dt, this.ground.groundAt);
  }

  private setUp(job: Job | null): void {
    this.job = job;
    const kind = job?.blaze?.kind;
    if (!job) {
      this.line.forEach((z) => (z.group.visible = false));
      return; // cabins, tank and people stay where they are until the next job wants them
    }
    this.clear.forEach((f) => f());
    this.clear = [];
    this.nextPass = 4;
    if (kind) this.pass = null, (this.plane.group.visible = false);
    this.tank.group.visible = false;
    this.mist.points.visible = false;
    this.misting = kind === 'sprinklers';
    if (kind) this.spraying = kind === 'burnout';
    if (kind === 'burnout') this.spray.setColor(FLAME);
    const fill = job.stops.find((s) => s.kind === 'fill');
    if (fill) {
      this.tank.group.visible = true;
      this.tank.group.position.set(fill.x, this.ground.groundAt(fill.x, fill.z) - 0.05, fill.z);
      this.tank.fill(0);
    }
    this.line.forEach((z, i) => {
      const s = kind === 'burnout' ? job.stops[i] : undefined;
      z.group.visible = !!s;
      if (s) z.group.position.set(s.x, this.ground.groundAt(s.x, s.z), s.z);
    });
    const sites = job.stops.filter((s) => s.cabin);
    this.cabins.forEach((c, i) => {
      const s = sites[i];
      c.wet = false;
      c.mesh.group.visible = !!s;
      if (s) this.settle(c, s);
    });
  }

  /** Beside the landing spot, on the levellest dry ground around it, front to the pad. */
  private settle(c: { mesh: StructureMesh; at: THREE.Vector3 }, s: Stop): void {
    const y = this.ground.groundAt(s.x, s.z);
    let least = Infinity;
    for (let k = 0; k < 12; k++) {
      const x = s.x + Math.cos(k * 0.524) * CABIN_OFF;
      const z = s.z + Math.sin(k * 0.524) * CABIN_OFF;
      const h = this.ground.groundAt(x, z);
      const tilt = Math.abs(this.ground.groundAt(x + 3, z) - h) + Math.abs(this.ground.groundAt(x, z + 3) - h) + Math.abs(h - y) * 0.2 + (this.ground.dry(x, z) ? 0 : 99);
      if (tilt < least) [least] = [tilt, c.at.set(x, h, z)];
    }
    const yaw = Math.atan2(-(s.z - c.at.z), s.x - c.at.x);
    c.mesh.group.position.copy(c.at);
    c.mesh.group.rotation.y = yaw;
    this.clear.push(this.ground.solid(c.at.x, c.at.z, yaw));
  }

  private arrive(stop: Stop | null): void {
    const before = this.stop;
    this.stop = stop;
    if (before?.people === 'off') {
      this.crew.setMode('standing');
      this.linger = LEAVE;
    }
    if (!stop?.people) {
      if (before?.people === 'crew') this.crew.setMode('hidden');
      return;
    }
    this.linger = 0;
    this.crew.group.position.set(stop.x, this.ground.groundAt(stop.x, stop.z), stop.z);
    this.crew.setMode(stop.people === 'crew' ? 'standing' : 'hidden');
  }

  /** A cabin with its kit set up stands in its own rain. */
  private sprinkle(dt: number, at: number, e: JobEyes): void {
    this.wetClock += dt;
    const soak = this.wetClock > 0.5;
    this.cabins.forEach((c, i) => {
      if (at <= i + 1) return; // the first stop is the loading
      if (soak) e.soak(c.at.x, c.at.z, 50);
      if (this.puff > 0 || c.at.distanceTo(e.eye) > 900) return;
      const a = this.wetClock * 9 + i * 2.1;
      for (const s of [0, Math.PI]) this.mist.emit(c.at.x + Math.cos(a + s) * 0.8, c.at.y + 5.5, c.at.z + Math.sin(a + s) * 0.8, Math.cos(a + s) * 14, Math.sin(a + s) * 14, 6, 7);
    });
    if (soak) this.wetClock %= 0.5;
  }

  /** The tanker being led, or one crossing a fire that is being fought; it climbs away when its run is done. */
  private fly(dt: number, job: Job | null, at: number, e: JobEyes): void {
    const kind = job?.blaze?.kind;
    const p = this.plane.group;
    if (!this.pass) {
      if (kind === 'tanker' && at >= 1) this.join(job!, e);
      else if (e.fires.length && kind !== 'burnout' && kind !== 'tanker') this.cross(dt, e);
    }
    if (!this.pass) return;
    const r = this.pass;
    const before = this.nose.clone();
    if (this.s < r.len + 40) {
      // On its line: led, it keeps its place in front of the pilot; crossing, it simply flies through.
      const lead = r.led ? (e.heli.x - r.ax) * r.ux + (e.heli.z - r.az) * r.uz + F.tankerAhead - this.s : 0;
      const speed = r.led ? THREE.MathUtils.clamp(Math.hypot(e.velX, e.velZ) + lead * 0.5, 22, 78) : 54;
      this.speed += (speed - this.speed) * (1 - Math.exp(-2.5 * dt));
      this.s += this.speed * dt;
      this.high *= Math.exp(-0.55 * dt); // comes down onto the line
      _want.set(r.ax + r.ux * this.s, this.lineHeight(r, this.s) + this.high, r.az + r.uz * this.s);
      this.nose.copy(_want).sub(p.position);
      if (this.nose.lengthSq() > 1e-6) this.nose.normalize().setY(THREE.MathUtils.clamp(this.nose.y, -0.3, 0.3));
      else this.nose.copy(before);
      this.nose.lerpVectors(before, this.nose, 1 - Math.exp(-3 * dt)).normalize(); // the pitch eases, whatever the line does
      p.position.copy(_want);
    } else {
      this.speed += (62 - this.speed) * (1 - Math.exp(-dt));
      _want.set(r.ux, 0.2, r.uz).normalize();
      this.nose.lerp(_want, 1 - Math.exp(-0.9 * dt)).normalize();
      p.position.addScaledVector(this.nose, this.speed * dt);
    }
    p.position.y = Math.max(p.position.y, this.ground.groundAt(p.position.x, p.position.z) + 18); // it never flies into the hill
    this.plane.spin(dt);
    p.rotation.set(0, Math.atan2(-this.nose.z, this.nose.x), Math.asin(this.nose.y), 'YZX');
    if (this.s > r.from && this.s < r.to) {
      if (this.puff <= 0) for (const back of [0, 1, 2]) this.spray.emit(p.position.x - this.nose.x * back, p.position.y - 2.6, p.position.z - this.nose.z * back, this.nose.x * this.speed, this.nose.z * this.speed, 9, 0, 2.6, 2);
      e.soak(p.position.x + this.nose.x * 18, p.position.z + this.nose.z * 18, r.led ? 66 : 34);
    }
    if (this.s > r.len && p.position.distanceTo(e.eye) > 1400) {
      this.pass = null;
      p.visible = false;
      if (this.job?.blaze?.kind !== 'burnout') this.spraying = this.spray.points.visible = false;
    }
  }

  private start(pass: Pass, s: number, high: number, speed: number): void {
    this.pass = pass;
    this.s = s;
    this.high = high;
    this.speed = speed;
    this.nose.set(pass.ux, 0, pass.uz);
    this.plane.group.position.set(pass.ax + pass.ux * s, this.lineHeight(pass, s) + high, pass.az + pass.uz * s);
    this.plane.group.visible = this.spraying = true;
    this.spray.setColor(RED);
  }

  /** In from behind and over the pilot's head, then down onto the line of gates. */
  private join(job: Job, e: JobEyes): void {
    if (this.led === job) return;
    this.led = job;
    const [a, b] = [job.stops[0], job.stops[job.stops.length - 1]];
    const len = Math.hypot(b.x - a.x, b.z - a.z);
    const [ux, uz] = [(b.x - a.x) / len, (b.z - a.z) / len];
    const step = len / (job.stops.length - 1);
    // Over to the fire's side, so the next gate stays in plain view and the load lands between the two.
    const fire = job.blaze!.sparks[0];
    const side = Math.sign((fire.x - a.x) * -uz + (fire.z - a.z) * ux) * F.tankerSide;
    this.start({ led: true, ax: a.x - uz * side, az: a.z + ux * side, ux, uz, len, from: step, to: len, step, ys: job.stops.map((s) => s.y! + F.tankerUp) }, (e.heli.x - a.x) * ux + (e.heli.z - a.z) * uz - 110, 34, 70);
  }

  /** Straight across in front of whoever is fighting this fire, dropping along its near side, clear of the smoke. */
  private cross(dt: number, e: JobEyes): void {
    if ((this.nextPass -= dt) > 0) return;
    const f = e.fires.reduce((a, b) => (Math.hypot(b.x - e.heli.x, b.z - e.heli.z) < Math.hypot(a.x - e.heli.x, a.z - e.heli.z) ? b : a));
    const d = Math.hypot(f.x - e.heli.x, f.z - e.heli.z);
    if (d > F.passRange || d < 130) return; // near enough to see it, not so near that it comes through the rotor
    this.nextPass = F.passEvery;
    const [dx, dz] = [(f.x - e.heli.x) / d, (f.z - e.heli.z) / d];
    const mid = { x: f.x - dx * F.passBeside, z: f.z - dz * F.passBeside };
    const side = e.velX * -dz + e.velZ * dx < 0 ? -1 : 1; // the way the pilot is already drifting
    const [ux, uz] = [-dz * side, dx * side];
    const half = 480;
    const [ax, az] = [mid.x - ux * half, mid.z - uz * half];
    const step = 120;
    const tops = Array.from({ length: (half * 2) / step + 1 }, (_, i) => Math.max(...[-1, 0, 1].map((k) => this.ground.groundAt(ax + ux * (i + k * 0.5) * step, az + uz * (i + k * 0.5) * step))));
    const low = tops[half / step] + F.passUp;
    this.start({ led: false, ax, az, ux, uz, len: half * 2, from: half - 110, to: half + 110, step, ys: tops.map((y, i) => Math.max(y + F.passUp * 0.7, low + Math.abs(i - half / step) * 5)) }, 0, 0, 54);
    e.say('Tanker coming across in front of you. Watch the drop.');
  }

  private lineHeight(r: Pass, s: number): number {
    const k = THREE.MathUtils.clamp(s / r.step, 0, r.ys.length - 1);
    const i = Math.min(r.ys.length - 2, Math.floor(k));
    const t = k - i;
    return r.ys[i] + (r.ys[i + 1] - r.ys[i]) * t * t * (3 - 2 * t);
  }
}

/** A straight run: where it starts, which way, how high along it, and the stretch the load comes out over. */
interface Pass {
  led: boolean; // keeps pace with the pilot
  ax: number;
  az: number;
  ux: number;
  uz: number;
  len: number;
  from: number;
  to: number;
  step: number; // between the heights
  ys: number[];
}

const _want = new THREE.Vector3();
