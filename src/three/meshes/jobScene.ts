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
const UP = new THREE.Vector3(0, 1, 0);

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
  private readonly trail: THREE.Vector3[] = []; // where the pilot has flown, for the tanker to follow
  private flying = false;
  private flown = 0; // units along the trail
  private alone = false; // it caught up with a slow pilot, and flies the rest of the gates by itself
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
    this.trail.length = 0;
    this.tank.group.visible = false;
    this.mist.points.visible = false;
    this.misting = kind === 'sprinklers';
    if (kind) this.spraying = kind === 'burnout' || kind === 'tanker' || this.flying;
    if (kind === 'burnout') this.spray.setColor(FLAME);
    if (kind === 'tanker') this.spray.setColor(RED);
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

  /** The tanker joins behind once the first gate is flown, keeps to the pilot's own line, and drops from the second gate on. */
  private fly(dt: number, job: Job | null, at: number, e: JobEyes): void {
    const lead = job?.blaze?.kind === 'tanker';
    if (lead) {
      const last = this.trail[this.trail.length - 1];
      if (!last || last.distanceTo(e.heli) > 10) this.trail.push(e.heli.clone());
      if (this.trail.length > 400) this.trail.shift(), (this.flown -= 10);
    }
    const p = this.plane.group;
    if (lead && at >= 1 && !this.flying) {
      this.flying = true;
      this.alone = false;
      this.flown = Math.max(0, (this.trail.length - 1) * 10 - 420);
      const from = this.trail[Math.floor(this.flown / 10)] ?? e.heli;
      const next = this.trail[Math.floor(this.flown / 10) + 3] ?? e.heli;
      this.nose.copy(next).sub(from).setY(0).normalize();
      if (!this.nose.lengthSq()) this.nose.set(1, 0, 0);
      p.position.copy(from).addScaledVector(UP, 60);
      p.visible = true;
    }
    if (!this.flying) return;
    const gap = (this.trail.length - 1) * 10 - this.flown;
    const speed = lead ? THREE.MathUtils.clamp(this.alone ? 40 : gap * 0.32, 26, 66) : 62;
    this.flown += speed * dt;
    const behind = this.trail[Math.floor(this.flown / 10) + 5];
    this.alone ||= lead && !behind;
    const aim = !lead ? undefined : this.alone ? this.gateAhead(job!, p.position) : behind;
    // Past the end of the line, or once the job is over, it holds its heading and climbs away.
    _want.copy(this.nose);
    if (aim) _want.copy(aim).addScaledVector(UP, 16).sub(p.position).normalize();
    else _want.y = 0.16;
    _want.y = THREE.MathUtils.clamp(_want.y, -0.3, 0.3);
    const before = Math.atan2(-this.nose.z, this.nose.x);
    this.nose.lerp(_want.normalize(), 1 - Math.exp(-1.6 * dt)).normalize();
    const yaw = Math.atan2(-this.nose.z, this.nose.x);
    const turn = Math.atan2(Math.sin(yaw - before), Math.cos(yaw - before)) / Math.max(dt, 1e-3);
    p.position.addScaledVector(this.nose, speed * dt);
    p.position.y = Math.max(p.position.y, this.ground.groundAt(p.position.x, p.position.z) + 22); // it never flies into the hill
    this.plane.spin(dt);
    p.rotation.set(THREE.MathUtils.lerp(p.rotation.x, THREE.MathUtils.clamp(-turn * 1.4, -0.6, 0.6), 1 - Math.exp(-2 * dt)), yaw, Math.asin(this.nose.y), 'YZX');
    const gates = this.dropping(p.position);
    if (gates) {
      if (this.puff <= 0) for (const back of [0, 1, 2]) this.spray.emit(p.position.x - this.nose.x * back, p.position.y - 2.6, p.position.z - this.nose.z * back, this.nose.x * speed, this.nose.z * speed, 9, 0, 2.6, 2);
      e.soak(p.position.x + this.nose.x * 18, p.position.z + this.nose.z * 18, 66);
    }
    if (p.position.distanceTo(e.eye) > 2200) {
      this.flying = p.visible = false;
      if (this.job?.blaze?.kind !== 'burnout') this.spraying = this.spray.points.visible = false;
    }
  }

  private run: { ax: number; az: number; ux: number; uz: number; len: number } | null = null;

  /** The first gate still in front of it, some way off; none once it is through the last. */
  private gateAhead(job: Job, p: THREE.Vector3): THREE.Vector3 | undefined {
    const [a, b] = [job.stops[0], job.stops[job.stops.length - 1]];
    const s = job.stops.find((q) => (q.x - p.x) * (b.x - a.x) + (q.z - p.z) * (b.z - a.z) > 30 * Math.hypot(b.x - a.x, b.z - a.z));
    return s && _gate.set(s.x, s.y ?? p.y, s.z);
  }

  /** Is the tanker over the stretch between the second gate and the last? */
  private dropping(p: THREE.Vector3): boolean {
    const s = this.job?.blaze?.kind === 'tanker' ? this.job.stops : null;
    if (s) {
      const [a, b] = [s[1], s[s.length - 1]];
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      this.run = { ax: a.x, az: a.z, ux: (b.x - a.x) / len, uz: (b.z - a.z) / len, len };
    }
    if (!this.run) return false;
    const { ax, az, ux, uz, len } = this.run;
    const d = (p.x - ax) * ux + (p.z - az) * uz;
    return d > 0 && d < len && Math.abs((p.x - ax) * uz - (p.z - az) * ux) < 140;
  }
}

const _want = new THREE.Vector3();
const _gate = new THREE.Vector3();
