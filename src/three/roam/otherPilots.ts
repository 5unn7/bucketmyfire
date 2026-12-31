/**
 * The other helicopters in free roam. Each finds itself a small job near the player (supplies, a rescue, a fire of its own),
 * flies it, and finds the next. They keep out of the player's work, give way in the air, and take over calls the player
 * turns down. Numbers only: `meshes/otherPilots.ts` draws them.
 */
import { BUCKET3D, FIRE3D, FLIGHT, ROAM } from '../config';
import type { Pt } from './fireJobs';
import type { Job, JobLand } from './JobBoard';
import type { Rig } from './RoamMode';

const O = ROAM.others;
const HANG = BUCKET3D.ropeLength - BUCKET3D.bellyOffset; // a slung load rides this far below the skids
const GRAVITY = 9.8;

/** What they need to know and do beyond what the job board does. */
export interface Skies extends JobLand {
  /** The highest thing within `r` of here: ground, water or roof. Trees are not in it. */
  topAt(x: number, z: number, r: number): number;
  waterAt(x: number, z: number): number | null;
  ignite(x: number, z: number, r: number): void;
  burning(x: number, z: number, r: number): boolean;
  douse(x: number, z: number, r: number, litres: number): void;
  mop(x: number, z: number, r: number, share: number): void;
}

/** The player, and the places that are theirs: every stop of a job on offer or in hand. */
export interface Lead {
  x: number;
  y: number;
  z: number;
  velX: number;
  velZ: number;
  keep: readonly Pt[];
}

export interface Leg extends Pt {
  y: number; // height of the skids there
  do: 'land' | 'hook' | 'dip' | 'pour';
  sec: number;
  then?: Rig; // what hangs on the aircraft once this is done
  people?: 'on' | 'off';
}

export type OtherWork = 'supplies' | 'rescue' | 'fire';

const near = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.z - b.z);
const clamp = (v: number, lo: number, hi: number): number => Math.max(lo, Math.min(hi, v));
const wrap = (a: number): number => Math.atan2(Math.sin(a), Math.cos(a));

export class OtherPilot {
  x = 0;
  y = 0;
  z = 0;
  vx = 0;
  vy = 0;
  vz = 0;
  yaw = 0;
  bank = 0;
  pitch = 0;
  work: OtherWork | null = null;
  title = '';
  rig: Rig = null;
  fill = 0; // of the bucket, 0..1
  pouring = false;
  hold = 0; // 0..1 of the time this stop takes
  legs: Leg[] = [];
  /** A load standing on the ground: waiting to be hooked up, or just set down. */
  crate: { x: number; y: number; z: number } | null = null;
  fire: (Pt & { loads: number; end: number; water: Pt & { y: number } }) | null = null; // `end`: s of mopping up left once it is over, else 0
  moved = 0; // counts the times it was put somewhere else, so the drawing does not streak after it
  waiting = false; // holding off a stop that someone else is using
  settled = false; // down at its stop, or as good as
  private ax = 0;
  private az = 0;
  private turn = 0;
  private probe = 0;
  private want = 0; // height to fly at
  private cap: number = O.speed; // speed the climb ahead allows
  private idle = 0;

  constructor(readonly name: string, private readonly sky: Skies, private readonly rng: () => number, private readonly cruise: number = O.cruise) {}

  get leg(): Leg | null {
    return this.legs[0] ?? null;
  }

  /** Put it in the air, `far` from the player and roughly where the player is heading. */
  place(p: Lead, far: number): void {
    const ahead = Math.hypot(p.velX, p.velZ) > 8 ? Math.atan2(p.velZ, p.velX) : null;
    for (let i = 0; i < 12; i++) {
      const a = ahead === null || i > 7 ? this.rng() * Math.PI * 2 : ahead + (this.rng() - 0.5) * 1.6;
      this.x = p.x + Math.cos(a) * far;
      this.z = p.z + Math.sin(a) * far;
      if (this.sky.inside(this.x, this.z)) break;
    }
    this.want = this.y = this.sky.topAt(this.x, this.z, 12) + this.cruise + 15;
    this.yaw = Math.atan2(-(p.z - this.z), p.x - this.x);
    this.vx = Math.cos(this.yaw) * O.speed * 0.8;
    this.vz = -Math.sin(this.yaw) * O.speed * 0.8;
    this.vy = this.ax = this.az = this.turn = this.bank = this.pitch = this.probe = this.idle = 0;
    this.moved++;
    this.drop();
  }

  /** Leave whatever it was doing. */
  drop(): void {
    this.legs = [];
    this.work = null;
    this.title = '';
    this.rig = null;
    this.crate = null;
    this.fill = this.hold = 0;
    this.pouring = false;
  }

  begin(work: OtherWork, title: string, legs: Leg[]): void {
    this.drop();
    this.work = work;
    this.title = title;
    this.legs = legs;
    if (work === 'fire') this.rig = 'bucket';
    if (work === 'supplies') this.crate = { x: legs[0].x, y: legs[0].y - HANG, z: legs[0].z };
  }

  step(dt: number, p: Lead, others: readonly OtherPilot[]): void {
    const leg = this.leg;
    const goal = leg ?? this.wander(p, dt);
    const dx = goal.x - this.x;
    const dz = goal.z - this.z;
    const d = Math.hypot(dx, dz);
    const [ux, uz] = d > 0.01 ? [dx / d, dz / d] : [0, 0];
    const taken = !!leg && Math.max(this.y - leg.y, d) > 4 && (near(p, leg) < O.waitOff || others.some((o) => o !== this && near(o, leg) < Math.min(O.waitOff, d))); // whoever is nearer goes first
    this.waiting = taken;
    const over = leg?.do === 'pour';
    this.look(dt, ux, uz, d, leg, taken);

    // Speed toward the goal: what still lets it stop there, and what the climb ahead allows.
    const left = taken ? d - O.waitOff - 35 : d;
    let speed = Math.min(O.speed, this.cap, left > 0 ? Math.min(Math.sqrt(2 * O.accel * 0.5 * left), left * 0.55) : left * 0.3);
    if (over && !taken) speed = Math.max(speed, Math.min(this.cap, 11)); // water goes down on the move
    let wx = ux * speed;
    let wz = uz * speed;
    let high = this.want;
    this.settled = !!leg && d < 5 && this.y - leg.y < 6;
    if (!this.settled) for (const o of [p, ...others]) {
      if (o === this || (o instanceof OtherPilot && o.waiting && !taken)) continue; // the one who waits does the keeping clear
      const [ox, oz] = [this.x - o.x, this.z - o.z];
      const gap = Math.hypot(ox, oz) || 0.1;
      const apart = Math.abs(this.y - o.y);
      if (gap > O.wide || apart > 45) continue;
      const push = (1 - gap / O.wide) * O.speed * (1 - apart / 60) * Math.min(1, this.cap / 12); // no dodging sideways between the trees
      wx += (ox / gap) * push;
      wz += (oz / gap) * push;
      // Over the top, never underneath: that way there is always room. Of two of them, only one does, unless the other is busy at its stop.
      if (!(o instanceof OtherPilot) || this.name < o.name || o.settled) high = Math.max(high, o.y + 32);
    }
    this.fly(dt, wx, wz, high, leg, d);
    if (leg) this.serve(dt, leg, d);
  }

  /** Nothing to do: a wide circle round the player's part of the sky. */
  private wander(p: Lead, dt: number): Pt {
    this.idle += dt;
    const a = this.idle * 0.03 + this.name.length;
    return { x: p.x + Math.cos(a) * 700, z: p.z + Math.sin(a) * 700 };
  }

  /** Read the ground on the way: how high to be, and how fast it can go and still get over what is ahead. */
  private look(dt: number, ux: number, uz: number, d: number, leg: Leg | null, taken: boolean): void {
    if ((this.probe -= dt) > 0) return;
    this.probe = 0.12;
    let high = -Infinity;
    let cap: number = O.speed;
    const v = Math.hypot(this.vx, this.vz);
    // Along the way it is really going while it turns, as well as toward the goal.
    const ways = v > 6 && (this.vx * ux + this.vz * uz) / v < 0.97 ? [[ux, uz, O.look], [this.vx / v, this.vz / v, 120]] : [[ux, uz, O.look]];
    for (const [wx, wz, far] of ways) for (let s = 0; s <= far; s += s < 60 ? 12 : 30) {
      const x = this.x + wx * s;
      const z = this.z + wz * s;
      const off = leg ? Math.hypot(leg.x - x, leg.z - z) : Infinity;
      if (leg && wx === ux && s > d + 6) break;
      const above = taken ? this.cruise : off < 9 ? 0 : Math.min(this.cruise, 19 + (off - 9) * 0.45);
      const top = (off < 9 ? leg!.y : this.sky.topAt(x, z, 12)) + above;
      if (top > high) high = top;
      const rise = top - above * 0.35 - this.y;
      if (rise > 0) cap = Math.min(cap, (Math.max(0, s - 14) / rise) * O.climb * 0.8);
    }
    this.want = high;
    this.cap = Math.max(cap, 0.5);
  }

  private fly(dt: number, wx: number, wz: number, high: number, leg: Leg | null, d: number): void {
    // Push toward the speed wanted; the push itself takes a moment to build, as leaning does.
    let ax = (wx - this.vx) * 0.95;
    let az = (wz - this.vz) * 0.95;
    const a = Math.hypot(ax, az);
    if (a > O.accel) [ax, az] = [(ax / a) * O.accel, (az / a) * O.accel];
    const ease = 1 - Math.exp(-3 * dt);
    this.ax += (ax - this.ax) * ease;
    this.az += (az - this.az) * ease;
    this.vx += this.ax * dt;
    this.vz += this.az * dt;
    const gentle = leg && d < 12 ? clamp((this.y - leg.y) * 0.5, 1.2, O.sink) : O.sink;
    this.vy += (clamp((high - this.y) * 0.8, -gentle, O.climb) - this.vy) * (1 - Math.exp(-2.2 * dt));
    this.x += this.vx * dt;
    this.z += this.vz * dt;
    this.y += this.vy * dt;
    const floor = leg && d < 9 ? leg.y : this.sky.topAt(this.x, this.z, 0);
    if (this.y < floor) [this.y, this.vy] = [floor, Math.max(0, this.vy)];

    const v = Math.hypot(this.vx, this.vz);
    const course = v > 5 ? Math.atan2(-this.vz, this.vx) : leg && d > 25 ? Math.atan2(-(leg.z - this.z), leg.x - this.x) : this.yaw;
    this.turn += (clamp(wrap(course - this.yaw) * 1.5, -0.75, 0.75) - this.turn) * (1 - Math.exp(-3 * dt));
    this.yaw = wrap(this.yaw + this.turn * dt);
    const [c, s] = [Math.cos(this.yaw), Math.sin(this.yaw)];
    const fore = this.ax * c - this.az * s;
    const side = this.ax * s + this.az * c;
    const lean = 1 - Math.exp(-2.4 * dt);
    this.pitch += (clamp(-Math.atan(fore / GRAVITY) * 0.5 - (v / O.speed) * 0.09, -0.35, 0.3) - this.pitch) * lean;
    this.bank += (clamp(Math.atan(side / GRAVITY), -0.6, 0.6) - this.bank) * lean;
  }

  /** At the stop: land, hook up, fill or pour, and go on once it is done. */
  private serve(dt: number, leg: Leg, d: number): void {
    if (leg.do === 'pour') {
      if (d < 13 && this.y < leg.y + 22) this.pouring = true;
      if (!this.pouring) return;
      this.fill -= dt / leg.sec;
      this.sky.douse(this.x, this.z, O.pourRadius, (O.litres * dt) / leg.sec);
      if (this.fill > 0) return;
      this.fill = 0;
      this.pouring = false;
      if (this.fire) this.fire.loads++;
      this.legs.shift();
      return;
    }
    const there = d < 3 && Math.abs(this.y - leg.y) < 0.8 && Math.hypot(this.vx, this.vz) < 1.6;
    if (there) this.hold += dt / leg.sec;
    if (leg.do === 'dip' && there) this.fill = Math.min(1, this.hold);
    if (this.hold < 1) return;
    this.hold = 0;
    if (leg.then !== undefined) {
      if (leg.do === 'hook') this.crate = leg.then === 'cargo' ? null : { x: this.x, y: leg.y - HANG, z: this.z };
      this.rig = leg.then;
    }
    this.legs.shift();
  }
}

export class OtherPilots {
  readonly pilots: OtherPilot[];
  private talk = 12; // s before the first of them is heard
  private last: OtherWork | null = null;
  private readonly pause: number[];
  private readonly wish = new Map<OtherPilot, { kind: OtherWork; tries: number }>(); // what each is looking for

  constructor(private readonly sky: Skies, private readonly rng: () => number) {
    this.pilots = O.callsigns.map((n, i) => new OtherPilot(n, sky, rng, O.cruise + i * O.layer)); // each its own height, as pilots agree to
    this.pause = this.pilots.map((_, i) => i * 3);
  }

  /** Put everyone in the air round the player: the first close enough to be seen straight away. */
  start(p: Lead): void {
    this.pilots.forEach((o, i) => o.place(p, 420 + i * 500));
  }

  /** Returns something said on the radio now and then. */
  update(dt: number, p: Lead): string | null {
    let said: string | null = null;
    this.talk -= dt;
    this.pilots.forEach((o, i) => {
      if (near(o, p) > O.lost) {
        this.endFire(o, true);
        o.place(p, O.back);
        this.pause[i] = 0;
      }
      this.tend(dt, o, p);
      if (!o.leg && (this.pause[i] -= dt) <= 0) {
        this.pause[i] = this.find(o, p) ? 4 : 0.12; // looking is spread over many frames, a few places at a time
        if (o.work && this.talk <= 0 && near(o, p) < O.back) {
          this.talk = O.talkSec;
          said = `${o.name}: ${o.title}.`;
        }
      }
      o.step(dt, p, this.pilots);
    });
    return said;
  }

  /** A call the player turned down. Whoever is nearest and free of a fire takes it. False if it isn't one for them. */
  take(job: Job): string | null {
    if (job.kind !== 'medevac' && job.kind !== 'supply') return null;
    const o = this.pilots.filter((q) => !q.fire).sort((a, b) => near(a, job.stops[0]) - near(b, job.stops[0]))[0];
    if (!o || near(o, job.stops[0]) > O.lost) return null;
    const [from, to] = job.stops;
    const y = (s: Pt & { y?: number }): number => s.y ?? this.sky.topAt(s.x, s.z, 2);
    if (job.kind === 'medevac') o.begin('rescue', job.title, this.lift({ ...from, y: y(from) }, { ...to, y: y(to) }));
    else o.begin('supplies', job.title, this.haul({ ...from, y: y(from) }, { ...to, y: y(to) }));
    return o.name;
  }

  /** Someone flew into this one: it is gone, and another turns up later. */
  lose(o: OtherPilot, p: Lead): void {
    this.endFire(o, true);
    o.place(p, O.back);
    this.pause[this.pilots.indexOf(o)] = 10;
  }

  hit(x: number, y: number, z: number, r: number): OtherPilot | null {
    return this.pilots.find((o) => (o.x - x) ** 2 + (o.y - y) ** 2 + (o.z - z) ** 2 < r * r) ?? null;
  }

  /** Is this one of their fires? The player's map leaves those out. */
  owns(x: number, z: number): boolean {
    return this.pilots.some((o) => o.fire && near(o.fire, { x, z }) < 150);
  }

  private lift(from: Pt & { y: number }, to: Pt & { y: number }): Leg[] {
    return [
      { x: from.x, y: from.y + FLIGHT.landClearance, z: from.z, do: 'land', sec: O.landSec, then: 'stretcher', people: 'on' },
      { x: to.x, y: to.y + FLIGHT.landClearance, z: to.z, do: 'land', sec: O.landSec, then: null, people: 'off' },
    ];
  }

  private haul(from: Pt & { y: number }, to: Pt & { y: number }): Leg[] {
    const up = HANG + 0.75; // half the height of the load
    return [
      { x: from.x, y: from.y + up, z: from.z, do: 'hook', sec: O.hookSec, then: 'cargo' },
      { x: to.x, y: to.y + up, z: to.z, do: 'hook', sec: O.hookSec, then: null },
    ];
  }

  /** Its fire: fetch and drop until it is out or enough is enough, then let the ground crews finish. */
  private tend(dt: number, o: OtherPilot, p: Lead): void {
    const f = o.fire;
    if (!f) return;
    if (f.end > 0) {
      this.sky.mop(f.x, f.z, 170, dt * (1.2 / O.mopSec + FIRE3D.cellRegrow));
      if ((f.end -= dt) <= 0) {
        this.sky.mop(f.x, f.z, 170, 1);
        o.fire = null;
      }
      return;
    }
    if (p.keep.some((k) => near(k, f) < O.keepOff)) {
      this.endFire(o, false); // the player has work here now
      o.drop();
    } else if (!o.leg) {
      if (f.loads >= O.loads || !this.sky.burning(f.x, f.z, 120)) {
        this.endFire(o, false);
        o.drop();
      } else o.legs = this.bucketRun(f);
    }
  }

  private endFire(o: OtherPilot, now: boolean): void {
    const f = o.fire;
    if (!f) return;
    if (now) {
      this.sky.mop(f.x, f.z, 170, 1);
      o.fire = null;
    } else if (f.end <= 0) f.end = O.mopSec;
  }

  private find(o: OtherPilot, p: Lead): boolean {
    if (o.fire) return false; // still being mopped up
    let w = this.wish.get(o);
    if (!w || w.tries-- <= 0) {
      const busy = this.pilots.map((q) => q.work);
      const kinds = (['fire', 'supplies', 'rescue'] as OtherWork[]).filter((k) => k !== this.last && k !== w?.kind && !busy.includes(k));
      w = { kind: kinds[Math.floor(this.rng() * kinds.length)] ?? 'supplies', tries: 25 };
      this.wish.set(o, w);
    }
    if (!this[w.kind](o, p)) return false;
    this.last = w.kind;
    this.wish.delete(o);
    return true;
  }

  /** A random place round the player that passes `ok`, away from the player and the player's work. */
  private spot(p: Lead, ok: (q: Pt) => boolean, tries: number, from: Pt = p, least: number = O.near, most: number = O.reach): Pt | null {
    for (let i = 0; i < tries; i++) {
      const a = this.rng() * Math.PI * 2;
      const r = least + (most - least) * this.rng();
      const q = { x: from.x + Math.cos(a) * r, z: from.z + Math.sin(a) * r };
      if (this.sky.inside(q.x, q.z) && near(q, p) > O.near * 0.7 && p.keep.every((k) => near(k, q) > 150) && ok(q)) return q;
    }
    return null;
  }

  private readonly level = (q: Pt): boolean => (this.sky.steep?.(q.x, q.z) ?? 0) < 0.2 && this.sky.landable(q.x, q.z);

  private up(q: Pt): Pt & { y: number } {
    return { x: q.x, z: q.z, y: this.sky.topAt(q.x, q.z, 2) };
  }

  private town(q: Pt, far: number, clear: readonly Pt[]) {
    return this.sky.places.filter((c) => near(c, q) < far && clear.every((k) => near(k, c) > 150)).sort((a, b) => near(a, q) - near(b, q))[0] ?? null;
  }

  private near(q: Pt): string {
    return this.sky.places.reduce((a, b) => (near(b, q) < near(a, q) ? b : a)).name;
  }

  private supplies(o: OtherPilot, p: Lead): boolean {
    const from = this.town(p, O.reach * 1.5, [...p.keep, p]) ?? this.spot(p, this.level, 6);
    const to = from && this.spot(p, (q) => near(q, from) > 350 && this.level(q), 6);
    if (!from || !to) return false;
    o.begin('supplies', `Taking supplies to a camp near ${this.near(to)}`, this.haul(this.up(from), this.up(to)));
    return true;
  }

  private rescue(o: OtherPilot, p: Lead): boolean {
    const from = this.spot(p, this.level, 6);
    const to = from && (this.town(from, O.lost, [...p.keep, p, from]) ?? this.spot(p, (q) => near(q, from) > 400 && this.level(q), 6));
    if (!from || !to) return false;
    const [x, z] = [from.x, from.z];
    const who = this.sky.shore?.(x, z) ? 'an angler' : (this.sky.prairie?.(x, z) ?? 0) > 0.6 ? 'a farmer' : this.sky.city?.(x, z) || this.sky.built?.(x, z) ? 'someone hurt' : 'a hiker';
    o.begin('rescue', `Picking up ${who} near ${this.near(from)}`, this.lift(this.up(from), this.up(to)));
    return true;
  }

  private fire(o: OtherPilot, p: Lead): boolean {
    const { sky } = this;
    const at = this.spot(p, (q) => sky.burnable(q.x, q.z) && !sky.city?.(q.x, q.z) && !sky.built?.(q.x, q.z) && p.keep.every((k) => near(k, q) > O.keepOff * 1.2) && sky.places.every((c) => near(c, q) > O.townGap), 4, p, O.near * 1.6);
    const water = at && this.water(at);
    if (!at || !water) return false;
    o.begin('fire', `Dropping water on a fire near ${this.near(at)}`, []);
    o.fire = { ...at, loads: 0, end: 0, water };
    sky.ignite(at.x, at.z, O.fire);
    o.legs = this.bucketRun(o.fire);
    return true;
  }

  private bucketRun(f: NonNullable<OtherPilot['fire']>): Leg[] {
    // Whatever part of it still burns.
    let hot: Pt = f;
    for (let i = 0; i < 12 && !this.sky.burning(hot.x, hot.z, 14); i++) {
      const [a, r] = [this.rng() * Math.PI * 2, 12 + i * 6];
      hot = { x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r };
    }
    return [
      { ...f.water, y: f.water.y + HANG - 0.4, do: 'dip', sec: O.fillSec },
      { ...hot, y: this.sky.topAt(hot.x, hot.z, 0) + HANG + 19, do: 'pour', sec: O.pourSec },
    ];
  }

  /** The nearest water with room round it for the bucket. */
  private water(f: Pt): (Pt & { y: number }) | null {
    for (let r = 40; r <= O.water; r += 45) for (let a = 0; a < 6.28; a += 45 / r) {
      const q = { x: f.x + Math.cos(a) * r, z: f.z + Math.sin(a) * r };
      const y = this.sky.waterAt(q.x, q.z);
      if (y !== null && [0, 1, 2, 3].every((k) => this.sky.waterAt(q.x + Math.cos(k * 1.57) * 11, q.z + Math.sin(k * 1.57) * 11) !== null)) return { ...q, y };
    }
    return null;
  }
}
