/**
 * Stunts, as numbers only: what the aircraft just did, what it pays, and the combo it belongs to. Money waits in a pot
 * while stunts follow one another; it is banked when they stop and lost if the aircraft hits something first.
 */
import { ROAM } from '../config';

const S = ROAM.stunts;

export type StuntKind = 'low' | 'trees' | 'skim' | 'canyon' | 'spin' | 'dive' | 'bridge' | 'summit' | 'roof';

export interface StuntFrame {
  x: number;
  y: number;
  z: number;
  /** Unit direction of travel in the ground plane. */
  track: readonly [number, number];
  speed: number;
  climb: number; // + up
  yaw: number;
  agl: number; // above the ground or water
  over: 'water' | 'forest' | 'open';
  landed: boolean;
  roof?: number; // standing on a building: its height above the street
  town: boolean; // over people: nothing counts here
  bridges: number; // clean passes so far this session
}

export interface StuntNews {
  /** A stunt that has just been completed, or a run that is still paying. */
  done?: { kind: StuntKind; pay: number };
  banked?: number;
  lost?: number;
}

type Run = 'low' | 'trees' | 'skim' | 'canyon';
const RUN_PAY: Record<Run, number> = { low: S.lowPay, trees: S.lowPay * 1.5, skim: S.skimPay, canyon: S.canyonPay };

export class StuntSim {
  pot = 0;
  /** Different stunts in this combo; the pot is multiplied by it when banked. */
  chain = 0;
  /** The run being flown now, for the HUD. */
  running: Run | null = null;
  best = 0; // biggest combo banked
  private quiet = 0; // s since the last stunt
  private held = 0; // s the current run has lasted
  private runPaid = 0;
  private last: StuntKind | null = null;
  private turned = 0;
  private prevYaw: number | null = null;
  private diveTop: number | null = null;
  private bridges = 0;
  private wasLanded = true;
  private readonly touched = new Set<string>();

  constructor(private readonly ground: (x: number, z: number) => number, private readonly peak: number = S.peakLevel) {}

  get worth(): number {
    return Math.round(this.pot * Math.max(1, Math.min(S.comboMax, this.chain)));
  }

  update(dt: number, f: StuntFrame): StuntNews {
    const news: StuntNews = {};
    this.quiet += dt;
    if (f.town) this.dropRun();
    else {
      this.run(dt, f, news);
      this.spin(dt, f, news);
      this.dive(f, news);
    }
    if (f.bridges > this.bridges) this.score('bridge', S.bridgePay * (f.bridges - this.bridges), news);
    this.bridges = f.bridges;
    if (f.landed && !this.wasLanded && this.isSummit(f)) this.score('summit', S.peakPay, news);
    if (f.landed && !this.wasLanded && f.roof && f.roof >= S.roofLevel && this.fresh(f, 40)) this.score('roof', S.roofPay + f.roof * S.roofPer, news);
    this.wasLanded = f.landed;
    this.prevYaw = f.yaw;
    const spinning = Math.abs(this.turned) > Math.PI / 2; // a full turn outlasts comboSec, so one under way holds the combo open
    if (this.pot > 0 && !this.running && !spinning && (this.quiet >= S.comboSec || (f.landed && this.quiet > 1))) {
      news.banked = this.worth;
      this.best = Math.max(this.best, news.banked);
      this.clear();
    }
    return news;
  }

  /** The aircraft hit something: whatever was waiting is gone. */
  spoil(): number {
    const lost = this.worth;
    this.clear();
    this.dropRun();
    this.turned = 0;
    this.diveTop = null;
    return lost;
  }

  private clear(): void {
    this.pot = 0;
    this.chain = 0;
    this.last = null;
  }

  private dropRun(): void {
    this.running = null;
    this.held = 0;
    this.runPaid = 0;
  }

  private score(kind: StuntKind, pay: number, news: StuntNews): void {
    if (kind !== this.last) this.chain++; // variety raises the multiplier, repetition only adds
    this.last = kind;
    this.pot += pay;
    this.quiet = 0;
    news.done = { kind, pay: Math.round(pay) };
  }

  /** Low passes, water skims and canyon runs: they pay by the second for as long as they last. */
  private run(dt: number, f: StuntFrame, news: StuntNews): void {
    let kind: Run | null = null;
    if (!f.landed && f.speed >= S.canyonSpeed && this.walled(f)) kind = 'canyon';
    else if (!f.landed && f.speed >= S.lowSpeed) {
      if (f.over === 'water' && f.agl < S.skimAgl) kind = 'skim';
      else if (f.over === 'open' && f.agl < S.lowAgl) kind = 'low';
      else if (f.over === 'forest' && f.agl < S.forestAgl) kind = 'trees';
    }
    if (!kind) return this.dropRun();
    if (kind !== this.running) this.runPaid = 0;
    this.held = this.running ? this.held + dt : 0;
    this.running = kind;
    if (this.held < S.holdSec) return;
    const pay = RUN_PAY[kind] * (this.runPaid === 0 ? S.holdSec : dt);
    if (this.runPaid === 0) this.score(kind, pay, news);
    else {
      this.pot += pay;
      this.quiet = 0;
    }
    this.runPaid += pay;
  }

  private walled(f: StuntFrame): boolean {
    const [tx, tz] = f.track;
    const wall = (side: number): boolean => [0.55, 1].some((k) => this.ground(f.x - tz * side * S.canyonReach * k, f.z + tx * side * S.canyonReach * k) > f.y + S.canyonWall);
    return wall(1) && wall(-1);
  }

  private spin(dt: number, f: StuntFrame, news: StuntNews): void {
    if (this.prevYaw === null || dt <= 0) return;
    const d = f.yaw - this.prevYaw;
    if (f.landed || f.speed < S.spinSpeed || Math.abs(d) / dt < S.spinRate || d * this.turned < 0) {
      this.turned = 0;
      return;
    }
    this.turned += d;
    if (Math.abs(this.turned) >= Math.PI * 2) {
      this.turned = 0;
      this.score('spin', S.spinPay, news);
    }
  }

  private dive(f: StuntFrame, news: StuntNews): void {
    if (f.climb < -S.diveRate) {
      this.diveTop = Math.max(this.diveTop ?? f.y, f.y);
      return;
    }
    if (this.diveTop === null || f.climb < -3) return; // still easing out of it
    if (!f.landed && this.diveTop - f.y >= S.diveDrop && f.agl < S.diveOut && f.speed > S.canyonSpeed) this.score('dive', S.divePay, news);
    this.diveTop = null;
  }

  private isSummit(f: StuntFrame): boolean {
    const here = this.ground(f.x, f.z);
    if (here < this.peak) return false;
    for (let a = 0; a < 8; a++) {
      if (this.ground(f.x + Math.cos((a * Math.PI) / 4) * S.peakReach, f.z + Math.sin((a * Math.PI) / 4) * S.peakReach) > here + 4) return false;
    }
    return this.fresh(f, 300);
  }

  /** The first landing in this spot, to within `cell`. */
  private fresh(f: StuntFrame, cell: number): boolean {
    const key = `${cell}:${Math.round(f.x / cell)},${Math.round(f.z / cell)}`;
    if (this.touched.has(key)) return false;
    this.touched.add(key);
    return true;
  }
}
