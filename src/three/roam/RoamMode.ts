/**
 * Free roam's controller: feeds the stunt and job sims, keeps the money, and hands `Game` a short list of things to say
 * and do. Numbers only, like the sims it owns.
 */
import { ROAM } from '../config';
import { JobBoard, type Job, type JobEvent, type JobFrame, type JobLand, type Stop } from './JobBoard';
import { StuntSim, type StuntFrame, type StuntKind } from './StuntSim';
import { repairBill, type Savings } from './wallet';

/** What a job hangs on the aircraft; nothing the rest of the time. */
export type Rig = 'bucket' | 'cargo' | 'stretcher' | 'torch' | null;

export interface RoamFrame extends StuntFrame, JobFrame {}

export type RoamCue =
  | { do: 'say'; text: string; tone: 'info' | 'warn' | 'alert' }
  | { do: 'pop'; text: string; sub?: string; good: boolean } // the big line in the middle of the screen
  | { do: 'ignite'; x: number; z: number; r?: number }
  | { do: 'mop'; x: number; z: number; r: number }
  | { do: 'save' };

/** Everything the HUD shows for this mode. */
export interface RoamHud {
  cash: number;
  pot: number;
  chain: number;
  running: string | null;
  offer: { title: string; pay: number; km: number; left: number } | null;
  job: { title: string; step: string; km: number | null; left: number; hold: number; pay: number } | null;
}

const NAMES: Record<StuntKind, string> = { low: 'Low pass', trees: 'Treetop run', skim: 'Water skim', canyon: 'Canyon run', spin: '360 spin', dive: 'Dive and pull out', bridge: 'Under the bridge', summit: 'Summit landing', roof: 'Rooftop landing' };
export const dollars = (n: number): string => `$${Math.round(n).toLocaleString('en-CA')}`;
const { town: TOWN } = ROAM;

export class RoamMode {
  readonly stunts: StuntSim;
  readonly jobs: JobBoard;
  private low = 0; // s spent low and fast over a town
  private cool = 0; // s before the next fine

  constructor(land: JobLand, rng: () => number, readonly savings: Savings, private readonly unitsPerKm: number) {
    this.stunts = new StuntSim(land.groundAt, land.peak);
    this.jobs = new JobBoard(land, rng);
  }

  get stop(): Stop | null {
    return this.jobs.stop;
  }

  private choice: { job: Job | null; on: boolean } | null = null; // the pilot's own word on the bucket, for as long as this job (or none) is in hand

  /** What the job hangs, unless the pilot put a bucket on or took it off. */
  get rig(): Rig {
    const own = this.jobRig;
    if (!this.canSwap || this.choice?.job !== this.jobs.active) return own;
    return this.choice!.on ? 'bucket' : null;
  }

  /** The hook is free for a bucket, or has one on it: no crates, torch or patient in the way. */
  get canSwap(): boolean {
    const own = this.jobRig;
    return own === null || own === 'bucket';
  }

  /** Bucket on or off, wherever the aircraft is. */
  swapBucket(): RoamCue[] {
    if (!this.canSwap) return [];
    const on = this.rig !== 'bucket';
    this.choice = { job: this.jobs.active, on };
    return [{ do: 'say', text: on ? 'Bucket on. Get low over water to fill it.' : 'Bucket off.', tone: 'info' }];
  }

  /** The bucket for water, the torch for a burn; crates and patients from where they are picked up. */
  private get jobRig(): Rig {
    const { active: job, at } = this.jobs;
    const kind = job?.blaze?.kind;
    if (kind === 'burnout') return 'torch';
    if (kind === 'sprinklers') return at === 0 ? null : 'cargo';
    if (kind) return kind === 'cutoff' || kind === 'tanker' ? null : 'bucket'; // the crew ride in the cabin
    if (!job || at === 0) return null;
    return job.kind === 'supply' ? 'cargo' : job.kind === 'medevac' ? 'stretcher' : null;
  }

  update(dt: number, f: RoamFrame): RoamCue[] {
    const cues: RoamCue[] = [];
    const s = this.stunts.update(dt, f);
    if (s.done) cues.push({ do: 'pop', text: NAMES[s.done.kind], sub: `+${dollars(s.done.pay)}${this.stunts.chain > 1 ? `  x${Math.min(this.stunts.chain, ROAM.stunts.comboMax)}` : ''}`, good: true });
    if (s.banked) {
      this.savings.bestCombo = Math.max(this.savings.bestCombo, s.banked);
      this.pay(s.banked);
      cues.push({ do: 'pop', text: 'Banked', sub: `+${dollars(s.banked)}`, good: true }, { do: 'save' });
    }
    this.tell(this.jobs.update(dt, f), cues);
    this.cool -= dt;
    this.low = f.town && !f.landed && f.speed > TOWN.speed && f.agl < TOWN.agl ? this.low + dt : 0;
    if (this.low > TOWN.sec && this.cool <= 0) {
      this.cool = TOWN.coolSec;
      const fine = Math.min(TOWN.fine, this.savings.cash);
      this.pay(-fine);
      cues.push({ do: 'say', text: `Too low and too fast over town. ${fine ? `That's a ${dollars(fine)} fine.` : 'Keep it up high here.'}`, tone: 'warn' }, { do: 'save' });
    }
    return cues;
  }

  accept(): RoamCue[] {
    const cues: RoamCue[] = [];
    this.tell(this.jobs.accept(), cues);
    return cues;
  }

  decline(): RoamCue[] {
    const cues: RoamCue[] = [];
    this.tell(this.jobs.decline(), cues);
    return cues;
  }

  drop(): RoamCue[] {
    const cues: RoamCue[] = [];
    this.tell(this.jobs.end('dropped'), cues);
    return cues;
  }

  /** Hit something and flew on: the combo is gone. */
  knock(): RoamCue[] {
    const lost = this.stunts.spoil();
    return lost ? [{ do: 'pop', text: 'Combo lost', sub: `-${dollars(lost)}`, good: false }] : [];
  }

  crash(): RoamCue[] {
    this.stunts.spoil();
    const cues: RoamCue[] = [];
    this.tell(this.jobs.end('crash'), cues);
    const bill = repairBill(this.savings.cash);
    this.pay(-bill);
    cues.push({ do: 'say', text: bill ? `Aircraft rebuilt. Repair bill ${dollars(bill)}.` : 'Aircraft rebuilt. This one is on us.', tone: 'warn' }, { do: 'save' });
    return cues;
  }

  /** `water` is how far the nearest water is, when the bucket hangs empty. */
  hud(f: { x: number; z: number }, water: number | null = null): RoamHud {
    const { offer, active: job, stop } = this.jobs;
    const km = (s: Stop): number => Math.hypot(s.x - f.x, s.z - f.z) / this.unitsPerKm;
    return {
      cash: this.savings.cash,
      pot: this.stunts.pot,
      chain: this.stunts.chain,
      running: this.stunts.running && NAMES[this.stunts.running],
      offer: offer && { title: offer.title, pay: offer.pay, km: km(offer.stops[0]), left: this.jobs.offerLeft / ROAM.jobs.offerSec },
      job: job && stop && { title: job.title, step: this.step(stop, water), km: stop.area ? this.toSearch(stop.area, f) : km(stop), left: this.jobs.left, hold: this.jobs.hold, pay: job.pay },
    };
  }

  /** How far to the ground to search; nothing once over it, since the rest is up to the heat camera. */
  private toSearch(a: { x: number; z: number; r: number }, f: { x: number; z: number }): number | null {
    const d = Math.hypot(a.x - f.x, a.z - f.z);
    return d < a.r ? null : d / this.unitsPerKm;
  }

  /** What to do now, with whatever the fire has to add. */
  private step(s: Stop, water: number | null): string {
    const { watch } = this.jobs;
    const gap = watch?.ahead ? `Fire ${Math.round((watch.ahead / this.unitsPerKm) * 100) * 10} m from ${this.jobs.active!.blaze!.run!.what}` : '';
    const dry = water === null || (s.kind !== 'fire' && s.kind !== 'fill') ? '' : water < 30 ? 'Bucket empty. Go low and dip it in' : `Bucket empty. Water ${Math.round((water / this.unitsPerKm) * 100) * 10} m`;
    return [dry || s.label, watch?.note || gap].filter(Boolean).join('\n');
  }

  private pay(n: number): void {
    this.savings.cash = Math.max(0, this.savings.cash + n);
  }

  private tell(events: JobEvent[], cues: RoamCue[]): void {
    for (const e of events) {
      if (e.is === 'offer') cues.push({ do: 'say', text: `${e.job.call} Pays ${dollars(e.job.pay)}.`, tone: 'info' });
      else if (e.is === 'ignite') cues.push({ do: 'ignite', x: e.x, z: e.z, r: e.r });
      else if (e.is === 'mop') cues.push({ do: 'mop', x: e.x, z: e.z, r: e.r });
      else if (e.is === 'stop' && e.next.kind === 'torch' && e.job.stops[0] !== e.next) cues.push({ do: 'pop', text: 'Lit', good: true });
      else if (e.is === 'stop' && e.next.kind === 'fire' && e.next.spark) cues.push({ do: 'pop', text: 'Hot spot found', sub: 'Drop on the smoke', good: true });
      else if (e.is === 'declined') cues.push({ do: 'say', text: "Copy. We'll give that one to someone else.", tone: 'info' });
      else if (e.is === 'stop' && e.next.kind !== 'gate') cues.push({ do: 'say', text: e.next.label.endsWith('.') ? e.next.label : `${e.next.label}.`, tone: 'info' });
      else if (e.is === 'stop' && e.job.stops[0] !== e.next) cues.push({ do: 'pop', text: e.next.label, good: true });
      else if (e.is === 'paid') {
        this.pay(e.pay);
        this.savings.jobs++;
        cues.push({ do: 'pop', text: 'Job done', sub: `+${dollars(e.pay)}`, good: true }, { do: 'say', text: e.hurry > 50 ? `Good work. ${dollars(e.hurry)} extra for being quick.` : 'Good work.', tone: 'info' }, { do: 'save' });
      } else if (e.is === 'failed') cues.push({ do: 'say', text: e.why === 'lost' ? e.job.blaze!.run!.lost : e.why === 'time' ? 'Too late on that one. Someone else has it.' : e.why === 'crash' ? "You're down. We'll send someone else." : "Copy, we'll find someone else.", tone: 'warn' });
    }
  }
}
