/**
 * What you can hit that people built: every building as its true outline between two heights, plus bridge decks, piers and
 * towers. Numbers only. One flat grid finds the few shapes near the aircraft, so a frame costs the same downtown as at sea.
 */
import { CITY } from '../config';
import { roofPlant, type CityData } from '../maps/cityData';

interface Solid {
  pts: ArrayLike<number>; // corners x, z, x, z…
  lo: number;
  hi: number;
  deck: boolean;
  /** Set until first asked for: heights are above this ground, which is slow to read for 94,000 buildings at once. */
  at?: { x: number; z: number };
}

export interface Push {
  nx: number; // unit direction out of the wall
  nz: number;
  depth: number;
}

const CELL = 40;

export class CitySolids {
  private free: { x: number; z: number } | null = null;
  private readonly grid = new Map<number, Solid[]>();

  constructor(city: Pick<CityData, 'buildings' | 'decks'>, private readonly ground: (x: number, z: number) => number) {
    for (const b of city.buildings) {
      const at = { x: b.x, z: b.z };
      this.put({ pts: b.pts, lo: b.base > 0 ? b.base : -Infinity, hi: b.height, deck: false, at });
      const p = roofPlant(b);
      if (p) this.put({ pts: corners(p.x, p.z, p.along, p.across, p.ux, p.uz), lo: b.height, hi: b.height + p.tall, deck: false, at });
    }
    for (const d of city.decks) {
      for (let i = 3; i < d.pts.length; i += 3) {
        const [ax, ay, az, bx, by, bz] = d.pts.slice(i - 3, i + 3);
        const len = Math.hypot(bx - ax, bz - az);
        if (len < 0.1) continue;
        const [ox, oz] = [(-(bz - az) / len) * d.w, ((bx - ax) / len) * d.w];
        const steps = Math.max(1, Math.ceil(Math.abs(by - ay) / 1.2)); // a ramp is a flight of low steps
        for (let k = 0; k < steps; k++) {
          const [s, e] = [k / steps, (k + 1) / steps];
          const [x0, z0, x1, z1] = [ax + (bx - ax) * s, az + (bz - az) * s, ax + (bx - ax) * e, az + (bz - az) * e];
          const y = ay + ((by - ay) * (s + e)) / 2;
          this.put({ pts: [x0 - ox, z0 - oz, x1 - ox, z1 - oz, x1 + ox, z1 + oz, x0 + ox, z0 + oz], lo: y - 1.8, hi: y, deck: true });
        }
      }
    }
  }

  /** A turned box: piers, bridge towers, landmarks. Sizes are half-lengths. */
  box(x: number, z: number, along: number, across: number, yaw: number, lo: number, hi: number): void {
    const [c, s] = [Math.cos(yaw), -Math.sin(yaw)];
    this.put({ pts: corners(x, z, along, across, c, s), lo, hi, deck: false });
  }

  /** A house standing on the ground, `tall` high. Returns what to call when it burns down. */
  house(x: number, z: number, along: number, across: number, yaw: number, tall: number): () => void {
    const s: Solid = { pts: corners(x, z, along, across, Math.cos(yaw), -Math.sin(yaw)), lo: -Infinity, hi: tall, deck: false, at: { x, z } };
    this.put(s);
    return () => (s.hi = -Infinity);
  }

  /** The roof or road deck an aircraft at height `y` would come down on here, or null. */
  roofUnder(x: number, z: number, y: number): number | null {
    let top: number | null = null;
    for (const s of this.near(x, z)) if (s.hi <= y + CITY.solid.step && (top === null || s.hi > top) && gap(s.pts, x, z).inside) top = s.hi;
    return top;
  }

  /** Is the aircraft (a disc `r` wide, `tall` high, skids at `y`) in a wall? The way out, and how far. */
  wall(x: number, y: number, z: number, r: number, tall: number): Push | null {
    let worst: Push | null = null;
    this.around(x, z, r, (s) => {
      if (s.hi <= y + CITY.solid.step || s.lo >= y + tall) return;
      const g = gap(s.pts, x, z);
      const depth = g.inside ? r + g.d : r - g.d;
      if (depth > 0 && (!worst || depth > worst.depth)) worst = { nx: g.nx, nz: g.nz, depth };
    });
    return worst;
  }

  /** Is any part of a flying aircraft with its skids at `y` against a building? The blades reach further than the cabin, but higher up. */
  touched(x: number, y: number, z: number): boolean {
    const { rotor, rotorLow, body, step, tall } = CITY.solid;
    let hit = false;
    this.around(x, z, rotor, (s) => {
      if (hit || s.hi <= y + step || s.lo >= y + tall) return;
      const g = gap(s.pts, x, z);
      hit = g.inside || g.d < body || (g.d < rotor && s.hi > y + rotorLow);
    });
    return hit;
  }

  /** Keep a falling wreck out of the walls. Returns the speed of the blow, 0 if it touched nothing. */
  collide(craft: { position: { x: number; y: number; z: number }; hitWall(nx: number, nz: number, depth: number, bounce: number): number }): number {
    const { radius, tall, bounce } = CITY.solid;
    const p = craft.position;
    let blow = 0;
    for (let k = 0; k < 4; k++) { // a corner between two walls takes more than one push
      const w = this.wall(p.x, p.y, p.z, radius, tall);
      if (!w) {
        this.free = { x: p.x, z: p.z };
        return blow;
      }
      blow = Math.max(blow, craft.hitWall(w.nx, w.nz, w.depth, bounce));
    }
    // Wedged between buildings that touch, each pushing into the next: back to the last open air.
    const f = this.free;
    if (f && Math.hypot(p.x - f.x, p.z - f.z) < 30) [p.x, p.z] = [f.x, f.z];
    return blow;
  }

  /** Has the aircraft come up into the underside of a bridge? */
  clipped(x: number, y: number, z: number, tall: number): boolean {
    return this.near(x, z).some((s) => s.deck && s.lo < y + tall && s.hi > y + CITY.solid.step && gap(s.pts, x, z).inside);
  }

  /** Under a bridge with real room below it? */
  underBridge(x: number, y: number, z: number): boolean {
    return this.near(x, z).some((s) => s.deck && s.lo > y && s.lo - Math.max(0, this.ground(x, z)) > CITY.solid.bridgeRoom && gap(s.pts, x, z).inside);
  }

  /** Highest top within `r`, or -Infinity in the open. */
  top(x: number, z: number, r = 0): number {
    let top = -Infinity;
    this.around(x, z, r, (s) => {
      if (s.hi <= top) return;
      const g = gap(s.pts, x, z);
      if (g.inside || g.d < r) top = s.hi;
    });
    return top;
  }

  /** How much of the straight line from a to b is open air, 0..1. */
  sight(a: { x: number; y: number; z: number }, b: { x: number; y: number; z: number }): number {
    const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) / 2));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const [x, y, z] = [a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, a.z + (b.z - a.z) * t];
      for (const s of this.near(x, z)) if (y > s.lo - 1 && y < s.hi + 1 && gap(s.pts, x, z).inside) return (i - 1) / n;
    }
    return 1;
  }

  private near(x: number, z: number): readonly Solid[] {
    const list = this.grid.get(key(Math.floor(x / CELL), Math.floor(z / CELL)));
    if (!list) return [];
    for (const s of list) if (s.at) this.settle(s);
    return list;
  }

  private around(x: number, z: number, r: number, each: (s: Solid) => void): void {
    for (let j = Math.floor((z - r) / CELL); j <= Math.floor((z + r) / CELL); j++) {
      for (let i = Math.floor((x - r) / CELL); i <= Math.floor((x + r) / CELL); i++) for (const s of this.near((i + 0.5) * CELL, (j + 0.5) * CELL)) each(s);
    }
  }

  private settle(s: Solid): void {
    const base = this.ground(s.at!.x, s.at!.z);
    s.lo += base;
    s.hi += base;
    s.at = undefined;
  }

  private put(s: Solid): void {
    let [x0, z0, x1, z1] = [Infinity, Infinity, -Infinity, -Infinity];
    for (let i = 0; i < s.pts.length; i += 2) {
      x0 = Math.min(x0, s.pts[i]);
      x1 = Math.max(x1, s.pts[i]);
      z0 = Math.min(z0, s.pts[i + 1]);
      z1 = Math.max(z1, s.pts[i + 1]);
    }
    for (let j = Math.floor(z0 / CELL); j <= Math.floor(z1 / CELL); j++) {
      for (let i = Math.floor(x0 / CELL); i <= Math.floor(x1 / CELL); i++) {
        const k = key(i, j);
        const list = this.grid.get(k);
        if (list) list.push(s);
        else this.grid.set(k, [s]);
      }
    }
  }
}

const corners = (x: number, z: number, along: number, across: number, ux: number, uz: number): number[] =>
  [[-1, -1], [1, -1], [1, 1], [-1, 1]].flatMap(([i, k]) => [x + ux * along * i - uz * across * k, z + uz * along * i + ux * across * k]);

const key = (i: number, j: number): number => (j + 4096) * 8192 + i + 4096;

/** Distance from a point to an outline, which side it is on, and the unit direction to open air. */
function gap(p: ArrayLike<number>, x: number, z: number): { d: number; inside: boolean; nx: number; nz: number } {
  let d2 = Infinity;
  let [cx, cz] = [0, 0];
  let inside = false;
  const n = p.length;
  for (let i = 0, j = n - 2; i < n; j = i, i += 2) {
    const [ax, az, bx, bz] = [p[j], p[j + 1], p[i], p[i + 1]];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
    const [ex, ez] = [bx - ax, bz - az];
    const t = Math.max(0, Math.min(1, ((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez || 1)));
    const [qx, qz] = [ax + ex * t, az + ez * t];
    const q = (x - qx) ** 2 + (z - qz) ** 2;
    if (q < d2) [d2, cx, cz] = [q, qx, qz];
  }
  const d = Math.sqrt(d2);
  const k = (inside ? -1 : 1) / (d || 1);
  return { d, inside, nx: (x - cx) * k, nz: (z - cz) * k };
}
