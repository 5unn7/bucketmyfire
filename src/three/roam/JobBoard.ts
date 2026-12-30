/**
 * Radio jobs. Every so often a call comes in for something near the pilot; taken, it becomes a list of stops to fly.
 * Numbers only: `Game` lights the fires, draws the markers and says the words.
 */
import { ROAM } from '../config';

const J = ROAM.jobs;

export type JobKind = 'fire' | 'medevac' | 'supply' | 'race';

export interface Stop {
  kind: 'land' | 'gate' | 'fire';
  x: number;
  z: number;
  y?: number; // gates hang in the air, rooftops stand above the street
  facing?: number; // gates: heading through it
  pad?: boolean; // on a base's own helipad
  label: string;
}

export interface Job {
  kind: JobKind;
  title: string;
  call: string; // what dispatch says
  stops: Stop[];
  pay: number;
  limit: number; // s
}

interface Rescue {
  x: number;
  y?: number;
  z: number;
  title: string;
  call: string;
}

export interface Place {
  name: string;
  x: number;
  z: number;
  base: boolean;
  pad?: boolean; // a concrete pad, which needs no painted ring
}

/** What the board needs to know about the land. */
export interface JobLand {
  places: readonly Place[];
  roofs?: readonly { x: number; y: number; z: number }[]; // towers with room to land
  roads: readonly { name: string; pts: readonly { x: number; z: number }[] }[];
  groundAt(x: number, z: number): number;
  landable(x: number, z: number): boolean; // dry, level enough for the skids, and clear of traffic
  steep?(x: number, z: number): number; // slope of the ground
  peak?: number; // ground above this is a summit
  outback?: boolean; // a map of lakes, bush and farms rather than mountains: calls come from out there too
  prairie?(x: number, z: number): number; // 0..1 farmland
  shore?(x: number, z: number): string | null; // the lake or river this is right beside ('water' if it has no name), else null
  burnable(x: number, z: number): boolean;
  waterNear(x: number, z: number): boolean; // enough to scoop, within reach
  inside(x: number, z: number): boolean;
}

export interface JobFrame {
  x: number;
  y: number;
  z: number;
  yaw: number;
  landed: boolean;
  /** Is anything still burning around this point? Asked about twice a second. */
  burning(x: number, z: number, radius: number): boolean;
}

export type JobEvent =
  | { is: 'offer'; job: Job }
  | { is: 'missed'; job: Job }
  | { is: 'declined'; job: Job }
  | { is: 'ignite'; x: number; z: number }
  | { is: 'stop'; job: Job; next: Stop }
  | { is: 'paid'; job: Job; pay: number; hurry: number }
  | { is: 'failed'; job: Job; why: 'time' | 'dropped' | 'crash' };

const far = (a: { x: number; z: number }, b: { x: number; z: number }): number => Math.hypot(a.x - b.x, a.z - b.z);

export class JobBoard {
  offer: Job | null = null;
  offerLeft = 0;
  active: Job | null = null;
  at = 0; // index of the stop being flown to
  left = 0; // s
  hold = 0; // 0..1 of the time on the ground this stop needs
  done = 0;
  private wait: number = J.firstSec;
  private look = 0;
  private lastKind: JobKind | null = null;

  constructor(private readonly land: JobLand, private readonly rng: () => number) {}

  get stop(): Stop | null {
    return this.active?.stops[this.at] ?? null;
  }

  update(dt: number, f: JobFrame): JobEvent[] {
    const out: JobEvent[] = [];
    if (this.active) this.fly(dt, f, out);
    else if (this.offer) {
      this.offerLeft -= dt;
      if (this.offerLeft <= 0) {
        out.push({ is: 'missed', job: this.offer });
        this.offer = null;
        this.wait = J.everySec;
      }
    } else if ((this.wait -= dt) <= 0) {
      this.offer = this.draw(f);
      this.wait = this.offer ? 0 : 3; // nowhere suitable here: try again as the pilot moves on
      if (this.offer) {
        this.offerLeft = J.offerSec;
        this.lastKind = this.offer.kind;
        out.push({ is: 'offer', job: this.offer });
      }
    }
    return out;
  }

  accept(): JobEvent[] {
    const job = this.offer;
    if (!job) return [];
    this.offer = null;
    this.active = job;
    this.at = 0;
    this.hold = 0;
    this.look = 3; // give a fresh fire time to take before asking whether it is out
    this.left = job.limit;
    const s = job.stops[0];
    return [...(s.kind === 'fire' ? [{ is: 'ignite' as const, x: s.x, z: s.z }] : []), { is: 'stop', job, next: s }];
  }

  /** Not this one: it goes to someone else, and another kind of job comes up shortly. */
  decline(): JobEvent[] {
    const job = this.offer;
    if (!job) return [];
    this.offer = null;
    this.wait = J.declinedSec;
    return [{ is: 'declined', job }];
  }

  end(why: 'time' | 'dropped' | 'crash'): JobEvent[] {
    const job = this.active;
    if (!job) return [];
    this.active = null;
    this.wait = J.everySec;
    return [{ is: 'failed', job, why }];
  }

  private fly(dt: number, f: JobFrame, out: JobEvent[]): void {
    const job = this.active!;
    const s = this.stop!;
    this.left -= dt;
    let there = false;
    if (s.kind === 'gate') there = far(f, s) < J.gateRadius && Math.abs(f.y - s.y!) < J.gateRadius;
    else if (s.kind === 'land') {
      this.hold = f.landed && far(f, s) < J.landRadius && (s.y === undefined || Math.abs(f.y - s.y) < 6) ? this.hold + dt / J.holdSec : 0;
      there = this.hold >= 1;
    } else if ((this.look -= dt) <= 0) {
      this.look = 0.5;
      there = !f.burning(s.x, s.z, J.fireRadius);
    }
    if (there) {
      this.at++;
      this.hold = 0;
      const next = this.stop;
      if (next) out.push({ is: 'stop', job, next });
      else {
        const hurry = Math.round(job.pay * J.hurryBonus * Math.max(0, this.left / job.limit));
        this.active = null;
        this.wait = J.everySec;
        this.done++;
        out.push({ is: 'paid', job, pay: job.pay + hurry, hurry });
      }
    } else if (this.left <= 0) out.push(...this.end('time'));
  }

  /** Something to do near here, never the same kind twice running. */
  draw(f: { x: number; z: number; yaw: number }): Job | null {
    const kinds: JobKind[] = (['fire', 'medevac', 'supply', 'race'] as const).filter((k) => k !== this.lastKind);
    for (let i = kinds.length - 1; i > 0; i--) {
      const j = Math.floor(this.rng() * (i + 1));
      [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
    }
    for (const k of kinds) {
      const job = this[k](f);
      if (job) return job;
    }
    return null;
  }

  private price(kind: JobKind, from: { x: number; z: number }, stops: Stop[]): number {
    let d = 0;
    let p = from;
    for (const s of stops) {
      d += far(p, s);
      p = s;
    }
    return Math.round((J.pay[kind] + d * J.perUnit) / 50) * 50;
  }

  private limit(from: { x: number; z: number }, stops: Stop[]): number {
    let t = 0;
    let p = from;
    for (const s of stops) {
      t += far(p, s) / J.pace + J.slackSec;
      p = s;
    }
    return Math.round(t);
  }

  private spot(f: { x: number; z: number }, near: number, reach: number): { x: number; z: number } {
    const a = this.rng() * Math.PI * 2;
    const d = near + (reach - near) * this.rng();
    return { x: f.x + Math.cos(a) * d, z: f.z + Math.sin(a) * d };
  }

  private place(from: { x: number; z: number }, near: number, base = false): Place | null {
    const list = this.land.places.filter((p) => far(p, from) > near && (!base || p.base)).sort((a, b) => far(a, from) - far(b, from));
    return list[base ? 0 : Math.floor(this.rng() * Math.min(3, list.length))] ?? null;
  }

  private nearest(p: { x: number; z: number }): string {
    return [...this.land.places].sort((a, b) => far(a, p) - far(b, p))[0].name;
  }

  private fire(f: { x: number; z: number }): Job | null {
    for (let i = 0; i < 40; i++) {
      const p = this.spot(f, J.near, J.far * 0.6);
      if (!this.land.inside(p.x, p.z) || !this.land.burnable(p.x, p.z) || !this.land.waterNear(p.x, p.z)) continue;
      const stops: Stop[] = [{ kind: 'fire', ...p, label: 'Put the fire out' }];
      const near = this.nearest(p);
      return { kind: 'fire', title: `Wildfire near ${near}`, call: `New smoke near ${near}. You're the closest bucket.`, stops, pay: this.price('fire', f, stops), limit: J.fireSec };
    }
    return null;
  }

  /** Someone hurt on a summit or a highway, and the nearest base to take them to. */
  private medevac(f: { x: number; z: number }): Job | null {
    const wild = (): Rescue | null => (this.land.outback && this.rng() < 0.75 ? this.outback(f) : null) ?? this.summit(f);
    const from: Rescue | null = this.rooftop(f) ?? (this.rng() < (this.land.outback ? 0.7 : 0.5) ? (wild() ?? this.roadside(f)) : (this.roadside(f) ?? wild()));
    if (!from) return null;
    const to = this.place(from, 200, true);
    if (!to) return null;
    const stops: Stop[] = [
      { kind: 'land', x: from.x, z: from.z, y: from.y, label: from.y !== undefined ? 'Land on the roof and pick up the patient' : 'Land and pick up the patient' },
      { kind: 'land', x: to.x, z: to.z, pad: to.pad, label: `Fly the patient to ${to.name}` },
    ];
    return { kind: 'medevac', title: from.title, call: from.call, stops, pay: this.price('medevac', f, stops), limit: this.limit(f, stops) };
  }

  /** In a city, most rescues are off a tower. */
  private rooftop(f: { x: number; z: number }): { x: number; y: number; z: number; title: string; call: string } | null {
    const near = (this.land.roofs ?? []).filter((r) => far(r, f) > J.near * 0.4 && far(r, f) < J.far);
    if (!near.length || this.rng() > 0.65) return null;
    const r = near[Math.floor(this.rng() * near.length)];
    return { ...r, title: 'Rooftop rescue', call: `Worker hurt on a tower roof, near ${this.nearest(r)}. The lifts are out.` };
  }

  /** Somebody hurt where no road goes: a lakeshore, a farm, a camp in the bush. */
  private outback(f: { x: number; z: number }): Rescue | null {
    const wanted = this.rng() < 0.6; // most of them by the water
    for (let i = 0; i < 80; i++) {
      const p = this.spot(f, J.near, J.far * 0.7);
      const lake = this.land.shore?.(p.x, p.z);
      if (i < 50 && !!lake !== wanted) continue;
      if (!this.land.inside(p.x, p.z) || (this.land.steep?.(p.x, p.z) ?? 0) > 0.25 || !this.land.landable(p.x, p.z)) continue;
      const near = this.nearest(p);
      const who = this.rng();
      if ((this.land.prairie?.(p.x, p.z) ?? 0) > 0.6 && !lake) return { ...p, title: `Farmer hurt near ${near}`, call: `Farm accident in a field near ${near}. The ambulance is an hour out.` };
      if (lake) {
        const where = lake === 'water' ? `the shore near ${near}` : lake;
        return who < 0.5
          ? { ...p, title: `Canoeist hurt near ${near}`, call: `Canoeist hurt on ${where}. No road in, you're the ride out.` }
          : { ...p, title: `Angler hurt near ${near}`, call: `Angler down at a fishing camp on ${where}. Bring them out.` };
      }
      return who < 0.5
        ? { ...p, title: `Trapper hurt near ${near}`, call: `Trapper hurt in the bush near ${near}. There's a clearing to set down in.` }
        : { ...p, title: `Camp worker hurt near ${near}`, call: `Worker hurt at a bush camp near ${near}. No road in.` };
    }
    return null;
  }

  private summit(f: { x: number; z: number }): { x: number; z: number; title: string; call: string } | null {
    for (let i = 0; i < 10; i++) {
      let p = this.spot(f, J.near, J.far * 0.7);
      let h = this.land.groundAt(p.x, p.z);
      for (let step = 160; step > 8; ) {
        let best = p;
        for (let a = 0; a < 8; a++) {
          const q = { x: p.x + Math.cos((a * Math.PI) / 4) * step, z: p.z + Math.sin((a * Math.PI) / 4) * step };
          const y = this.land.groundAt(q.x, q.z);
          if (y > h) [best, h] = [q, y];
        }
        if (best === p) step /= 2;
        else p = best;
        if (far(p, f) > J.far) break;
      }
      if (h < (this.land.peak ?? ROAM.stunts.peakLevel) || far(p, f) > J.far || !this.land.inside(p.x, p.z)) continue;
      // The very top can be a knife edge: take the nearest shoulder there is room to stand on.
      const ledge = [0, 9, 18, 28].flatMap((r) => Array.from({ length: r ? 8 : 1 }, (_, a) => ({ x: p.x + Math.cos((a * Math.PI) / 4) * r, z: p.z + Math.sin((a * Math.PI) / 4) * r }))).find((q) => this.land.landable(q.x, q.z));
      if (!ledge) continue;
      const near = this.nearest(p);
      if (this.land.outback) return { ...ledge, title: `Hiker hurt above ${near}`, call: `Hiker hurt on a hilltop above ${near}. No trail an ambulance can use.` };
      return { ...ledge, title: `Climber down above ${near}`, call: `Injured climber on a summit above ${near}. Only a helicopter gets there.` };
    }
    return null;
  }

  /** Beside the highway, never on it: the traffic keeps moving. The levellest open ground within a short carry of the road. */
  private roadside(f: { x: number; z: number }): { x: number; z: number; title: string; call: string } | null {
    for (let i = 0; i < 60; i++) {
      const road = this.land.roads[Math.floor(this.rng() * this.land.roads.length)];
      if (!road) return null;
      const k = Math.floor(this.rng() * road.pts.length);
      const p = road.pts[k];
      if (far(p, f) < J.near * 0.6 || far(p, f) > J.far) continue;
      const [a, b] = [road.pts[Math.max(0, k - 1)], road.pts[Math.min(road.pts.length - 1, k + 1)]];
      const len = far(a, b) || 1;
      let best: { x: number; z: number } | null = null;
      let least = Infinity;
      for (const off of J.verge) for (const side of [-1, 1]) {
        const q = { x: p.x - ((b.z - a.z) / len) * off * side, z: p.z + ((b.x - a.x) / len) * off * side };
        const cost = (this.land.steep?.(q.x, q.z) ?? 0) + off * 0.004;
        if (cost < least && this.land.landable(q.x, q.z)) [best, least] = [q, cost];
      }
      if (best) return { ...best, title: `Crash on ${road.name}`, call: `Crash on ${road.name}, near ${this.nearest(p)}. The ambulance can't get through.` };
    }
    return null;
  }

  private supply(f: { x: number; z: number }): Job | null {
    const from = this.place(f, 0, true);
    const to = from && this.place(from, J.near);
    if (!from || !to || far(from, f) > J.far || far(from, to) > J.far * 1.6) return null;
    const stops: Stop[] = [
      { kind: 'land', x: from.x, z: from.z, pad: from.pad, label: `Load up at ${from.name}` },
      { kind: 'land', x: to.x, z: to.z, pad: to.pad, label: `Deliver to ${to.name}` },
    ];
    return { kind: 'supply', title: `Supplies for ${to.name}`, call: `${to.name} is short on supplies. Load up at ${from.name} and run them over.`, stops, pay: this.price('supply', f, stops), limit: this.limit(f, stops) };
  }

  /** Gates down the lowest ground ahead, which is a valley, a canyon or a fjord. */
  private race(f: { x: number; z: number; yaw: number }): Job | null {
    let head = f.yaw;
    let p = { x: f.x, z: f.z };
    const stops: Stop[] = [];
    while (stops.length < J.gates) {
      let best = Infinity;
      let turn = 0;
      for (let k = -4; k <= 4; k++) {
        const a = head + k * 0.2;
        const q = { x: p.x + Math.cos(a) * J.gateStep, z: p.z - Math.sin(a) * J.gateStep };
        if (!this.land.inside(q.x, q.z)) continue;
        const cost = this.rise(p, a) + Math.abs(k) * 3;
        if (cost < best) [best, turn] = [cost, k * 0.2];
      }
      if (best === Infinity) return null;
      const y = this.rise(p, head + turn) + J.gateHeight;
      head += turn;
      p = { x: p.x + Math.cos(head) * J.gateStep, z: p.z - Math.sin(head) * J.gateStep };
      stops.push({ kind: 'gate', ...p, y, facing: head, label: `Gate ${stops.length + 1} of ${J.gates}` });
    }
    // No climb between gates may be steeper than the aircraft can fly at speed.
    for (let i = stops.length - 2; i >= 0; i--) stops[i].y = Math.max(stops[i].y!, stops[i + 1].y! - J.gateStep * 0.22);
    return { kind: 'race', title: 'Time trial', call: `Time trial: ${J.gates} gates ${this.land.outback ? 'low across the country' : 'down the valley'} ahead. Beat the clock.`, stops, pay: this.price('race', f, stops), limit: Math.round((J.gateStep * J.gates) / J.racePace) + 14 };
  }

  /** Highest ground along one step from `p` on heading `a`. */
  private rise(p: { x: number; z: number }, a: number): number {
    let top = -Infinity;
    for (let k = 1; k <= 7; k++) top = Math.max(top, this.land.groundAt(p.x + (Math.cos(a) * J.gateStep * k) / 6, p.z - (Math.sin(a) * J.gateStep * k) / 6));
    return top;
  }
}
