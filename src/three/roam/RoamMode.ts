/**
 * Free roam's controller: feeds the stunt and job sims, keeps the money, and hands `Game` a short list of things to say
 * and do. Numbers only, like the sims it owns.
 */
import { ROAM } from '../config';
import { JobBoard, type JobEvent, type JobFrame, type JobLand, type Stop } from './JobBoard';
import { StuntSim, type StuntFrame, type StuntKind } from './StuntSim';
import { repairBill, type Savings } from './wallet';

/** What a job hangs on the aircraft; nothing the rest of the time. */
export type Rig = 'bucket' | 'cargo' | 'stretcher' | null;

export interface RoamFrame extends StuntFrame, JobFrame {}

export type RoamCue =
  | { do: 'say'; text: string; tone: 'info' | 'warn' | 'alert' }
  | { do: 'pop'; text: string; sub?: string; good: boolean } // the big line in the middle of the screen
  | { do: 'ignite'; x: number; z: number }
  | { do: 'save' };

/** Everything the HUD shows for this mode. */
export interface RoamHud {
  cash: number;
  pot: number;
  chain: number;
  running: string | null;
  offer: { title: string; pay: number; km: number; left: number } | null;
  job: { title: string; step: string; km: number; left: number; hold: number; pay: number } | null;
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

  /** The bucket for a fire; crates and patients from where they are picked up. */
  get rig(): Rig {
    const { active: job, at } = this.jobs;
    if (job?.kind === 'fire') return 'bucket';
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

  hud(f: { x: number; z: number }): RoamHud {
    const { offer, active: job, stop } = this.jobs;
    const km = (s: Stop): number => Math.hypot(s.x - f.x, s.z - f.z) / this.unitsPerKm;
    return {
      cash: this.savings.cash,
      pot: this.stunts.pot,
      chain: this.stunts.chain,
      running: this.stunts.running && NAMES[this.stunts.running],
      offer: offer && { title: offer.title, pay: offer.pay, km: km(offer.stops[0]), left: this.jobs.offerLeft / ROAM.jobs.offerSec },
      job: job && stop && { title: job.title, step: stop.label, km: km(stop), left: this.jobs.left, hold: this.jobs.hold, pay: job.pay },
    };
  }

  private pay(n: number): void {
    this.savings.cash = Math.max(0, this.savings.cash + n);
  }

  private tell(events: JobEvent[], cues: RoamCue[]): void {
    for (const e of events) {
      if (e.is === 'offer') cues.push({ do: 'say', text: `${e.job.call} Pays ${dollars(e.job.pay)}.`, tone: 'info' });
      else if (e.is === 'ignite') cues.push({ do: 'ignite', x: e.x, z: e.z });
      else if (e.is === 'declined') cues.push({ do: 'say', text: "Copy. We'll give that one to someone else.", tone: 'info' });
      else if (e.is === 'stop' && e.next.kind !== 'gate') cues.push({ do: 'say', text: `${e.next.label}.`, tone: 'info' });
      else if (e.is === 'stop' && e.job.stops[0] !== e.next) cues.push({ do: 'pop', text: e.next.label, good: true });
      else if (e.is === 'paid') {
        this.pay(e.pay);
        this.savings.jobs++;
        cues.push({ do: 'pop', text: 'Job done', sub: `+${dollars(e.pay)}`, good: true }, { do: 'say', text: e.hurry > 50 ? `Good work. ${dollars(e.hurry)} extra for being quick.` : 'Good work.', tone: 'info' }, { do: 'save' });
      } else if (e.is === 'failed') cues.push({ do: 'say', text: e.why === 'time' ? 'Too late on that one. Someone else has it.' : e.why === 'crash' ? "You're down. We'll send someone else." : "Copy, we'll find someone else.", tone: 'warn' });
    }
  }
}
