import * as THREE from 'three';
import { CRASH } from '../config';

/** What the wreck can land on. World fields come in as callbacks, as everywhere in `sim/`. */
export interface WreckGround {
  height(x: number, z: number, y: number): number; // solid surface under a piece at height `y` (ground, lake bed, roof)
  water(x: number, z: number): number | null; // water level, null on land
  wall?(x: number, y: number, z: number, r: number): { nx: number; nz: number; depth: number } | null;
}

/** One rigid box: the cabin, the tail boom, a blade, the bucket or a scrap of skin. */
export interface WreckPiece {
  readonly pos: THREE.Vector3; // centre of mass
  readonly vel: THREE.Vector3;
  readonly quat: THREE.Quaternion;
  readonly spin: THREE.Vector3; // rad/s, world axes
  readonly half: THREE.Vector3; // half-extents of the box
  still: number; // s it has barely moved
  resting: boolean;
  wet: boolean; // in the water
  hit: number; // speed of the hardest knock this step (0 = none)
}

const CORNERS = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => new THREE.Vector3(x, y, z))));
const STEP = 1 / 120;
const _r = new THREE.Vector3();
const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _j = new THREE.Vector3();
const _t = new THREE.Vector3();
const _q = new THREE.Quaternion();

/**
 * The break-up after a crash: a handful of rigid boxes that fall, strike the ground with their corners, tumble, slide
 * and come to rest. Impulses at the corners do all of it, so a nose-in arrival cartwheels and a flat one skids. Engine-agnostic
 * (numbers only); `vfx/CrashScene.ts` hangs the real geometry on the boxes.
 */
export class WreckSim {
  readonly pieces: WreckPiece[] = [];
  private owed = 0;

  constructor(private readonly ground: WreckGround) {}

  add(pos: THREE.Vector3, quat: THREE.Quaternion, vel: THREE.Vector3, spin: THREE.Vector3, half: THREE.Vector3): WreckPiece {
    const piece: WreckPiece = { pos: pos.clone(), vel: vel.clone(), quat: quat.clone(), spin: spin.clone(), half: half.clone(), still: 0, resting: false, wet: false, hit: 0 };
    this.pieces.push(piece);
    return piece;
  }

  clear(): void {
    this.pieces.length = 0;
    this.owed = 0;
  }

  update(dt: number): void {
    if (!(dt > 0)) return;
    for (const p of this.pieces) p.hit = 0;
    this.owed = Math.min(this.owed + dt, 0.1);
    for (; this.owed >= STEP; this.owed -= STEP) for (const p of this.pieces) if (!p.resting) this.step(p, STEP);
  }

  private step(p: WreckPiece, dt: number): void {
    const { pos, vel, spin, half } = p;
    const level = this.ground.water(pos.x, pos.z);
    p.wet = level !== null && pos.y < level + half.y * 0.5;
    if (p.wet) {
      // It wallows, then goes under: thick drag, and just less lift than weight.
      const drag = Math.exp(-CRASH.waterDrag * dt);
      vel.x *= drag;
      vel.z *= drag;
      vel.y += (-CRASH.sinkSpeed - vel.y) * (1 - Math.exp(-5 * dt));
      spin.multiplyScalar(drag);
    } else {
      vel.y = Math.max(-CRASH.maxFall, vel.y - CRASH.wreckGravity * dt);
      spin.multiplyScalar(Math.exp(-0.25 * dt));
    }
    pos.addScaledVector(vel, dt);
    turn(p.quat, spin, dt);

    const reach = half.length();
    const wall = this.ground.wall?.(pos.x, pos.y - half.y, pos.z, Math.max(half.y, half.z));
    if (wall) {
      pos.x += wall.nx * wall.depth;
      pos.z += wall.nz * wall.depth;
      const into = -(vel.x * wall.nx + vel.z * wall.nz);
      if (into > 0) {
        vel.x += wall.nx * into * (1 + CRASH.bounce);
        vel.z += wall.nz * into * (1 + CRASH.bounce);
        p.hit = Math.max(p.hit, into);
      }
    }

    const base = this.ground.height(pos.x, pos.z, pos.y);
    if (pos.y - reach > base + 4) return; // well clear of the ground
    const e = 1.2;
    _n.set(base - this.ground.height(pos.x + e, pos.z, pos.y), e, base - this.ground.height(pos.x, pos.z + e, pos.y));
    // A roof edge or a bank reads as a cliff: treat it as flat rather than fire the wreck off it.
    if (_n.y < Math.hypot(_n.x, _n.z) * 0.5) _n.set(0, 1, 0);
    _n.normalize();
    const mass = 1 / ((half.x * half.x + half.y * half.y + half.z * half.z) * 0.45); // 1 / (radius of gyration)²
    let deepest = 0;
    for (const c of CORNERS) {
      _r.copy(c).multiply(half).applyQuaternion(p.quat);
      // Depth below the tangent plane under the centre: one height lookup for all eight corners.
      const depth = base * _n.y - ((pos.y + _r.y) * _n.y + _r.x * _n.x + _r.z * _n.z);
      if (depth <= 0) continue;
      deepest = Math.max(deepest, depth);
      _v.copy(spin).cross(_r).add(vel);
      const into = -_v.dot(_n);
      if (into <= 0) continue;
      p.hit = Math.max(p.hit, into);
      const arm = _j.copy(_r).cross(_n).lengthSq() * mass;
      const push = ((1 + (into > 3 ? CRASH.bounce : 0)) * into) / (1 + arm);
      _t.copy(_v).addScaledVector(_n, into); // what is left of the velocity is along the ground
      const slide = _t.length();
      _j.copy(_n).multiplyScalar(push);
      if (slide > 1e-4) {
        _t.divideScalar(slide);
        const grip = _v.copy(_r).cross(_t).lengthSq() * mass;
        _j.addScaledVector(_t, -Math.min(CRASH.friction * push, slide / (1 + grip)));
      }
      vel.add(_j);
      spin.addScaledVector(_v.copy(_r).cross(_j), mass);
    }
    if (deepest <= 0) {
      p.still = 0;
      return;
    }
    pos.addScaledVector(_n, deepest * 0.35);
    // Ploughing through soil and brush: more than friction alone, and what settles a rocking wreck.
    vel.multiplyScalar(Math.exp(-CRASH.plough * dt));
    spin.multiplyScalar(Math.exp(-CRASH.plough * 1.6 * dt));
    spin.clampLength(0, CRASH.maxSpin);
    p.still = vel.lengthSq() < 1.2 && spin.lengthSq() < 0.5 ? p.still + dt : 0;
    if (p.still > 0.35) p.resting = true;
  }
}

/** Turn `q` by an angular velocity in world axes for `dt`. */
function turn(q: THREE.Quaternion, spin: THREE.Vector3, dt: number): void {
  const w = spin.length();
  if (w < 1e-5) return;
  q.premultiply(_q.setFromAxisAngle(_v.copy(spin).divideScalar(w), w * dt)).normalize();
}
