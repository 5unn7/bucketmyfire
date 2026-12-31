/**
 * The fire jobs: every kind of call that has something burning in it, and what the fire does while the job is flown.
 * Numbers only, like the board that hands them out: `Game` lights the ground, hangs the gear and draws what is at the stop.
 */
import { ROAM } from '../config';
import type { Job, JobEvent, JobFrame, JobLand, Place, Stop } from './JobBoard';

const J = ROAM.jobs;
const F = ROAM.fires;

export interface Pt {
  x: number;
  z: number;
}
export type Spark = Pt & { r?: number }; // how wide it is when it starts, if not the usual size

export type FireKind = 'spot' | 'town' | 'strikes' | 'hidden' | 'cutoff' | 'tank' | 'burnout' | 'sprinklers' | 'tanker';
export const FIRE_KINDS: readonly FireKind[] = ['spot', 'town', 'strikes', 'hidden', 'cutoff', 'tank', 'burnout', 'sprinklers', 'tanker'];

/** A fire on the move. It gets one step along the path each time the clock runs out, but only from ground still burning. */
export interface Run {
  path: Pt[]; // where it starts, first; the last point is what must not burn
  every: number; // s a step
  lead: number; // s before the first one, for the pilot to get there
  what: string; // "Hope", "the crew"
  lost: string; // what dispatch says when it gets there
  until?: number; // it stops mattering once this many stops are done
}

export interface Blaze {
  kind: FireKind;
  sparks: Spark[]; // lit when the job is taken
  run?: Run;
  area: Pt & { r: number }; // what the ground crews put out afterwards
}

const far = (a: Pt, b: Pt): number => Math.hypot(a.x - b.x, a.z - b.z);
const along = (a: Pt, angle: number, d: number): Pt => ({ x: a.x + Math.cos(angle) * d, z: a.z + Math.sin(angle) * d });

/** Draws the calls. `price` and `limit` are the board's own, so a fire pays by the same rules as everything else. */
export class FireCalls {
  constructor(private readonly land: JobLand, private readonly rng: () => number) {}

  draw(kind: FireKind, from: Pt): Job | null {
    return this[kind](from);
  }

  private spot(f: Pt): Job | null {
    const p = this.seek(f, (q) => this.fightable(q));
    if (!p) return null;
    const near = this.nameFor(p);
    return this.job('spot', f, `Wildfire near ${near}`, `New smoke near ${near}. You're the closest bucket.`, [{ kind: 'fire', ...p, spots: [p], r: J.fireRadius, label: 'Put the fire out' }], [p], J.fireSec);
  }

  /** A line of fire running at a town, a step at a time, until its head is put out. */
  private town(f: Pt): Job | null {
    const towns = this.land.places.filter((p) => far(p, f) < J.far && !this.land.city?.(p.x, p.z)).sort(() => this.rng() - 0.5);
    for (const t of towns) {
      const path = this.approach(t, F.townSteps, F.step);
      if (!path || !this.land.waterNear(path[0].x, path[0].z)) continue;
      const grass = this.open(path[0]);
      const every = grass ? F.grassEvery : F.townEvery;
      const mid = path[Math.floor(path.length / 2)];
      const a = Math.atan2(path[1].z - path[0].z, path[1].x - path[0].x) + Math.PI / 2;
      const sparks = [along(path[0], a, -F.front), path[0], along(path[0], a, F.front)];
      const run: Run = { path, every, lead: this.travel(f, path[0]) + F.lead, what: t.name, lost: `The fire is into the edge of ${t.name}. Pull back, the engines have it now.` };
      const stop: Stop = { kind: 'fire', ...mid, spots: [...path.slice(0, -1), ...sparks], r: F.spotRadius, label: `Stop it before it reaches ${t.name}` };
      return this.job(
        'town', f, grass ? `Grass fire running at ${t.name}` : `Fire running at ${t.name}`,
        grass ? `Grass fire, moving fast on ${t.name}. Hit the front of it first.` : `The wind has turned a fire on ${t.name}. Hit the front of it first.`,
        [stop], sparks, run.lead + every * path.length + F.mopSec, { run },
      );
    }
    return null;
  }

  /** Dry lightning: several small fires at once, none of them big yet. */
  private strikes(f: Pt): Job | null {
    const c = this.seek(f, (q) => this.fightable(q));
    if (!c) return null;
    const spots = [c];
    for (let i = 0; i < 60 && spots.length < F.strikes; i++) {
      const p = along(c, this.rng() * 6.28, 180 + this.rng() * 320);
      if (this.fightable(p) && spots.every((s) => far(s, p) > 170)) spots.push(p);
    }
    if (spots.length < F.strikes) return null;
    const near = this.nameFor(c);
    return this.job('strikes', f, `Lightning strikes near ${near}`, `Dry lightning near ${near}. ${spots.length} new fires, all small. Get them before they join up.`, [{ kind: 'fire', ...this.middle(spots), spots, r: F.spotRadius, label: 'Put out every strike' }], spots.map((p) => ({ ...p, r: F.small })), this.travel(f, c) + J.slackSec + spots.length * F.strikeSec);
  }

  /** The flames are out but it is still alive underground: fly low to find where, then drown it. */
  private hidden(f: Pt): Job | null {
    const c = this.seek(f, (q) => this.fightable(q));
    if (!c) return null;
    const spots: Pt[] = [];
    for (let i = 0; i < 80 && spots.length < F.hidden; i++) {
      const p = along(c, this.rng() * 6.28, Math.sqrt(this.rng()) * F.searchRadius);
      if (this.fightable(p) && spots.every((s) => far(s, p) > 110)) spots.push(p);
    }
    if (spots.length < F.hidden) return null;
    const stops = spots.flatMap((p, i): Stop[] => [
      { kind: 'scan', ...p, area: { ...c, r: F.searchRadius }, label: `Find hot spot ${i + 1} of ${spots.length}. Stay low.` },
      { kind: 'fire', ...p, spots: [p], r: F.spotRadius, spark: { ...p, r: F.small }, label: 'Drown it' },
    ]);
    const near = this.nameFor(c);
    return this.job('hidden', f, `Hidden hot spots near ${near}`, `The fire near ${near} looks out, but it's still burning underground. Sweep it low with the heat camera, and bring water.`, stops, [], this.travel(f, c) + J.slackSec + spots.length * F.hiddenSec);
  }

  /** A crew with fire coming at them and no road out. */
  private cutoff(f: Pt): Job | null {
    for (let i = 0; i < 80; i++) {
      const at = this.around(f, J.near * 0.7, J.far * 0.5);
      if (!this.site(at)) continue;
      const to = this.haven(at, 200);
      const path = this.line(at, F.crewGap, F.crewSteps, F.crewStep);
      if (!path || !to) continue;
      const near = this.nameFor(at);
      const lead = this.travel(f, at) + F.crewLead;
      const stops: Stop[] = [
        { kind: 'land', ...at, people: 'crew', label: 'Land and get the crew out' },
        { kind: 'land', x: to.x, z: to.z, pad: to.pad, people: 'off', label: `Take them to ${to.name}` },
      ];
      return this.job('cutoff', f, `Crew cut off near ${near}`, `Fire crew cut off near ${near}. It's coming at them and there's no road out.`, stops, [path[0]], lead + F.crewEvery * path.length + this.travel(at, to) + J.slackSec, {
        run: { path: [...path, at], every: F.crewEvery, lead, what: 'the crew', lost: 'Fire is on the landing spot. The crew ran for the black, they are safe. Stay clear.', until: 1 },
      });
    }
    return null;
  }

  /** Crews on a dry hill pump from a folding tank. Keep it full. */
  private tank(f: Pt): Job | null {
    for (let i = 0; i < 100; i++) {
      const at = this.around(f, J.near, J.far * 0.6);
      if (!this.site(at, F.flat) || !this.land.waterNear(at.x, at.z)) continue;
      const fire = this.ring(at, F.tankGap, (q) => this.land.burnable(q.x, q.z));
      if (!fire) continue;
      const near = this.nameFor(at);
      const stops: Stop[] = [{ kind: 'fill', ...at, need: F.tankLitres, label: 'Fill the orange tank. Low and slow.' }];
      return this.job('tank', f, `Dry hoses near ${near}`, `Ground crew near ${near} has a fire and no water. Fill their tank from your bucket.`, stops, [fire], this.travel(f, at) + J.slackSec + F.tankSec);
    }
    return null;
  }

  /** Burn the ground ahead of the fire so there is nothing left when it arrives. */
  private burnout(f: Pt): Job | null {
    for (let i = 0; i < 120; i++) {
      const c = this.around(f, J.near, J.far * 0.6);
      const a = this.rng() * 6.28;
      const n = F.linePoints;
      const pts = Array.from({ length: n }, (_, k) => along(c, a, (k - (n - 1) / 2) * F.lineStep));
      if (!pts.every((p) => this.wild(p) && this.land.burnable(p.x, p.z))) continue;
      const path = this.line(c, F.lineGap, F.lineRunSteps, F.lineRunStep, [a + Math.PI / 2, a - Math.PI / 2]);
      if (!path) continue;
      if (far(f, pts[n - 1]) < far(f, pts[0])) pts.reverse(); // start from the near end
      const near = this.nameFor(c);
      const lead = this.travel(f, pts[0]) + F.lineLead;
      const run: Run = { path: [...path, c], every: F.lineEvery, lead, what: 'the line', lost: 'It beat us to the line. Pull out, crews are falling back to the road.' };
      const side = [along(path[0], a, -F.front), path[0], along(path[0], a, F.front)];
      return this.job('burnout', f, `Burn a line near ${near}`, `Big one near ${near}, too hot for water. Light the ground ahead of it so it has nothing left to burn.`, pts.map((p, k): Stop => ({ kind: 'torch', ...p, spark: p, label: `Light the line, ${k + 1} of ${n}. Low, hold ignite.` })), side, lead + F.lineEvery * (path.length + 1), { run });
    }
    return null;
  }

  /** Sprinkler kits for cabins in the fire's way: set them up and the fire goes round. */
  private sprinklers(f: Pt): Job | null {
    const from = this.haven(f, 0);
    if (!from || far(from, f) > J.far) return null;
    for (let i = 0; i < 80; i++) {
      const first = this.around(from, J.near, J.far * 0.5);
      if (!this.camp(first)) continue;
      const sites = [first];
      for (let k = 0; k < 40 && sites.length < F.cabins; k++) {
        const p = along(first, this.rng() * 6.28, 150 + this.rng() * 260);
        if (this.camp(p) && sites.every((s) => far(s, p) > 140)) sites.push(p);
      }
      if (sites.length < F.cabins) continue;
      const path = this.line(first, F.cabinGap, F.cabinSteps, F.cabinStep);
      if (!path || path.some((p) => sites.some((s) => far(p, s) < 45))) continue;
      const near = this.nameFor(first);
      const travel = this.travel(f, from) + this.travel(from, first);
      const lead = travel + F.cabinLead;
      const stops: Stop[] = [
        { kind: 'land', x: from.x, z: from.z, pad: from.pad, label: `Load sprinklers at ${from.name}` },
        ...sites.map((p, k): Stop => ({ kind: 'land', ...p, cabin: true, label: `Drop a kit at cabin ${k + 1} of ${sites.length}` })),
      ];
      // The nearest cabin to the fire comes first: once its sprinklers run, the fire has nothing to take.
      return this.job('sprinklers', f, `Save the cabins near ${near}`, `Fire is heading for ${sites.length} cabins near ${near}. Load sprinkler kits at ${from.name} and set one down at each.`, stops, [path[0]], lead + F.cabinEvery * path.length + sites.length * F.cabinSec, {
        run: { path: [...path, first], every: F.cabinEvery, lead, what: 'the first cabin', lost: 'We lost the first cabin. Nobody was in it. Come on home.', until: 2 },
      });
    }
    return null;
  }

  /** Fly the tanker's run: it comes in over the pilot at the first gate and drops along the line in front of them. */
  private tanker(f: Pt): Job | null {
    for (let i = 0; i < 80; i++) {
      const c = this.around(f, J.near * 1.2, J.far * 0.6);
      const a = Math.atan2(c.z - f.z, c.x - f.x) + (this.rng() - 0.5) * 0.8; // more or less straight on, so it is joined and not chased
      const gates = Array.from({ length: F.leadGates }, (_, k) => along(c, a, (k - (F.leadGates - 1) / 2) * F.leadStep));
      if (!this.wild(c) || !gates.every((p) => this.land.inside(p.x, p.z))) continue;
      const wind = this.land.wind?.() ?? { x: 0, z: 0 };
      const lee = Math.cos(a + Math.PI / 2) * wind.x + Math.sin(a + Math.PI / 2) * wind.z < 0 ? -1 : 1; // the fire on the side its smoke blows away from the line
      const side = along(c, a + (lee * Math.PI) / 2, F.leadOff);
      const sparks = [-1, 0, 1].map((k) => along(side, a, k * 60)).filter((p) => this.land.burnable(p.x, p.z));
      if (sparks.length < 2) continue;
      const ys = gates.map((p) => this.land.groundAt(p.x, p.z) + F.leadHeight);
      // A loaded tanker neither dives nor climbs hard: ease the line over the bumps, and give up on ground that takes it too high to hit anything.
      const low = [...ys];
      const slope = F.leadStep * F.leadSlope;
      for (let k = 1; k < ys.length; k++) ys[k] = Math.max(ys[k], ys[k - 1] - slope);
      for (let k = ys.length - 2; k >= 0; k--) ys[k] = Math.max(ys[k], ys[k + 1] - slope);
      // Flown straight from gate to gate, the line must clear the treetops on every rise between them.
      let dip = 0;
      for (let k = 1; k < gates.length; k++) for (let t = 0; t <= 1; t += 8 / F.leadStep) {
        const y = this.land.groundAt(gates[k - 1].x + (gates[k].x - gates[k - 1].x) * t, gates[k - 1].z + (gates[k].z - gates[k - 1].z) * t) + F.leadHeight;
        dip = Math.max(dip, y - ys[k - 1] - (ys[k] - ys[k - 1]) * t);
      }
      for (let k = 0; k < ys.length; k++) ys[k] += dip;
      if (ys.some((y, k) => y - low[k] > F.leadHigh)) continue;
      const near = this.nameFor(c);
      const stops = gates.map((p, k): Stop => ({ kind: 'gate', ...p, y: ys[k], facing: -a, label: k < F.leadGates - 1 ? `Lead the tanker, gate ${k + 1} of ${F.leadGates}` : 'Last gate, then break off' }));
      return this.job('tanker', f, `Lead a tanker near ${near}`, `Air tanker inbound for the fire near ${near}. Fly the line through the gates. It comes in over you and drops along it.`, stops, sparks, this.travel(f, gates[0]) + J.slackSec + (F.leadStep * F.leadGates) / F.leadPace, { area: { ...c, r: 260 } });
    }
    return null;
  }

  private job(kind: FireKind, from: Pt, title: string, call: string, stops: Stop[], sparks: Spark[], limit: number, more: { run?: Run; area?: Pt & { r: number } } = {}): Job {
    const pts = [...sparks, ...stops.filter((s) => s.kind !== 'land'), ...(more.run?.path ?? [])];
    const c = this.middle(pts);
    const area = more.area ?? { ...c, r: Math.max(...pts.map((p) => far(p, c))) + 160 };
    let d = 0;
    stops.forEach((s, i) => (d += far(i ? stops[i - 1] : from, s)));
    return { kind: 'fire', title, call, stops, pay: Math.round((F.pay[kind] + d * J.perUnit) / 50) * 50, limit: Math.round(limit), blaze: { kind, sparks, run: more.run, area } };
  }

  private travel(a: Pt, b: Pt): number {
    return far(a, b) / J.pace;
  }

  /** Room for a fire: no streets or houses within reach of it. */
  private wild(p: Pt): boolean {
    if (!this.land.inside(p.x, p.z) || this.land.city?.(p.x, p.z)) return false;
    return !this.land.built || [0, 1.57, 3.14, 4.71].every((a) => !this.land.built!(p.x + Math.cos(a) * 110, p.z + Math.sin(a) * 110));
  }

  private fightable(p: Pt): boolean {
    return this.wild(p) && this.land.burnable(p.x, p.z) && this.land.waterNear(p.x, p.z);
  }

  /** Somewhere to set down once the trees round it are cut, which `Game` does when the job is taken. */
  private site(p: Pt, tilt = 0.35): boolean {
    return this.wild(p) && (this.land.steep?.(p.x, p.z) ?? 0) < tilt && (this.land.clearable ?? this.land.landable)(p.x, p.z);
  }

  /** Out in the woods, away from any town. */
  private camp(p: Pt): boolean {
    return this.site(p, F.flat) && this.land.burnable(p.x, p.z) && !this.open(p) && far(this.nearest(p), p) > 450;
  }

  private open(p: Pt): boolean {
    return (this.land.prairie?.(p.x, p.z) ?? 0) > 0.5;
  }

  private around(f: Pt, near: number, reach: number): Pt {
    return along(f, this.rng() * 6.28, near + (reach - near) * this.rng());
  }

  private seek(f: Pt, ok: (p: Pt) => boolean): Pt | null {
    for (let i = 0; i < 40; i++) {
      const p = this.around(f, J.near, J.far * 0.6);
      if (ok(p)) return p;
    }
    return null;
  }

  private ring(c: Pt, r: number, ok: (p: Pt) => boolean): Pt | null {
    const a = this.rng() * 6.28;
    for (let k = 0; k < 12; k++) {
      const p = along(c, a + k * 0.524, r);
      if (ok(p)) return p;
    }
    return null;
  }

  /** Points running in on `c`, furthest first, all on ground that carries fire; the nearest is `gap` away. */
  private line(c: Pt, gap: number, n: number, step: number, tries?: number[]): Pt[] | null {
    const a0 = this.rng() * 6.28;
    for (const a of tries ?? Array.from({ length: 16 }, (_, k) => a0 + k * 0.393)) {
      const pts = Array.from({ length: n }, (_, k) => along(c, a, gap + (n - 1 - k) * step));
      if (pts.every((p) => this.land.inside(p.x, p.z) && this.land.burnable(p.x, p.z))) return pts;
    }
    return null;
  }

  /** The same towards a town, ending at the last of its houses rather than its middle. */
  private approach(t: Place, n: number, step: number): Pt[] | null {
    const a0 = this.rng() * 6.28;
    for (let k = 0; k < 16; k++) {
      const a = a0 + k * 0.393;
      let edge = F.townEdge;
      while (edge < 900 && this.land.built?.(along(t, a, edge).x, along(t, a, edge).z)) edge += 25;
      const path = this.line(t, edge + step, n, step, [a]);
      if (path) return [...path, along(t, a, edge)];
    }
    return null;
  }

  private haven(p: Pt, near: number): Place | null {
    return this.land.places.filter((b) => b.base && far(b, p) > near).sort((a, b) => far(a, p) - far(b, p))[0] ?? null;
  }

  /** What people would call it: the nearest town, or Vancouver rather than one of its neighbourhoods. */
  private nameFor(p: Pt): string {
    const t = this.nearest(p);
    return this.land.city?.(t.x, t.z) ? 'Vancouver' : t.name;
  }

  private nearest(p: Pt): Place {
    return this.land.places.reduce((a, b) => (far(b, p) < far(a, p) ? b : a));
  }

  private middle(pts: readonly Pt[]): Pt {
    return { x: pts.reduce((s, p) => s + p.x, 0) / pts.length, z: pts.reduce((s, p) => s + p.z, 0) / pts.length };
  }
}

/** One fire job being flown: moves the fire along, and says when a stop is done. */
export class FireWatch {
  hold = 0; // 0..1 of a tank filled, or how warm the heat camera is
  note = ''; // the line under the title when it has more to say than the stop's label
  ahead: number | null = null; // units between the fire and what it is running at
  private clock: number;
  private look: number = F.settle; // give a fresh fire time to take before asking whether it is out
  private poured = 0;
  private stop: Stop | null = null;

  constructor(private readonly job: Job) {
    this.clock = job.blaze!.run?.lead ?? 0;
  }

  /** The fires still burning at the current stop, for the radar. */
  live: Pt[] = [];

  update(dt: number, f: JobFrame, stop: Stop, at: number, out: JobEvent[]): 'there' | 'lost' | null {
    if (stop !== this.stop) {
      this.stop = stop;
      this.hold = this.poured = 0;
      this.note = '';
      this.look = stop.spark || at === 0 ? F.settle : 0.5;
      this.live = stop.spots ?? [];
    }
    this.look -= dt;
    const asked = this.look <= 0;
    if (asked) this.look = 0.5;
    const { run } = this.job.blaze!;
    if (run && at < (run.until ?? Infinity)) {
      this.clock -= dt;
      if (asked || this.clock <= 0) {
        let head = run.path.length - 2;
        while (head >= 0 && !f.burning(run.path[head].x, run.path[head].z, F.headRadius)) head--;
        this.ahead = head < 0 ? null : far(run.path[head], run.path[run.path.length - 1]);
        if (this.clock <= 0) {
          this.clock = run.every;
          if (head === run.path.length - 2) return 'lost';
          if (head >= 0) out.push({ is: 'ignite', ...run.path[head + 1] });
        }
      }
    } else this.ahead = null;
    return this.done(dt, f, stop, asked) ? 'there' : null;
  }

  private done(dt: number, f: JobFrame, s: Stop, asked: boolean): boolean {
    if (s.kind === 'fire') {
      if (!asked) return false;
      this.live = s.spots!.filter((p) => f.burning(p.x, p.z, s.r!));
      if (s.spots!.length > 1 && !this.job.blaze!.run) this.note = `${this.live.length} of ${s.spots!.length} still burning`;
      return this.live.length === 0;
    }
    if (s.kind === 'scan') {
      const d = far(f, s);
      const low = f.agl < F.scanAgl;
      this.hold = low ? Math.max(0, 1 - d / F.scanReach) : 0;
      this.note = !low ? 'Too high for the heat camera' : this.hold > 0.6 ? 'Very warm, right here somewhere' : this.hold > 0.25 ? 'Getting warmer' : '';
      return low && d < F.scanFind;
    }
    if (s.kind === 'torch') return f.trigger && f.agl < F.torchAgl && far(f, s) < F.torchReach;
    if (s.kind === 'fill') {
      const p = f.pour;
      if (p && far(p, s) < F.tankReach) {
        if (p.agl < F.tankAgl) this.poured += p.litres;
        else this.note = 'Too high, it blew away';
      } else if (p) this.note = 'Missed the tank';
      this.hold = Math.min(1, this.poured / s.need!);
      if (p && far(p, s) < F.tankReach && p.agl < F.tankAgl) this.note = `Tank ${Math.round(this.hold * 100)}% full`;
      return this.hold >= 1;
    }
    void dt;
    return false;
  }
}
