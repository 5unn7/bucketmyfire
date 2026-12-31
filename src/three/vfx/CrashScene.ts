import * as THREE from 'three';
import { CRASH, DROP_PHYSICS } from '../config';
import type { HelicopterMesh } from '../meshes/helicopter';
import type { FrameContext } from '../render/FrameContext';
import { WreckSim, type WreckGround, type WreckPiece } from '../sim/WreckSim';
import { Blast, PUFF } from './Blast';
import type { SkyLights } from './SmokeColumns';

interface Part {
  group: THREE.Group;
  centre: THREE.Vector3; // of its box, in the frame of the thing it came off
  half: THREE.Vector3;
}

/** What just happened, for Game to answer with sound, light and shake. */
export interface CrashNews {
  blast: boolean; // the fuel went up this frame
  knock: number; // speed of the cabin's hardest bump this frame
}

const scatter = (n: number): number => (Math.random() * 2 - 1) * n;
const _p = new THREE.Vector3();
const _v = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _m = new THREE.Matrix4();
const _s = new THREE.Vector3();

/**
 * The crash you watch: blades fly off, the airframe hits, the tail snaps, the pieces tumble and slide, then the fuel goes up
 * and the wreck burns where it stopped. In the water it goes under in a wall of spray instead.
 *
 * The pieces are the real aircraft: `prepare()` sorts its triangles into parts that share the original's vertices and
 * materials, so nothing is copied to the graphics chip and no shader is built mid-flight.
 */
export class CrashScene {
  readonly root = new THREE.Group();
  /** Where the cabin is, once it has come apart. */
  readonly at = new THREE.Vector3();
  readonly drift = new THREE.Vector3();
  /** How fiercely the wreck burns, 0..1. */
  fire = 0;
  /** Seconds since it hit the ground, -1 before. */
  since = -1;
  drowned = false;

  private readonly sim: WreckSim;
  private readonly blast: Blast;
  private readonly scraps: THREE.InstancedMesh;
  private readonly bits: WreckPiece[] = [];
  private readonly moving: { part: Part; piece: WreckPiece }[] = [];
  private readonly paint = new Map<THREE.MeshStandardMaterial, THREE.Color>();
  private body: Part[] = []; // cabin, tail
  private blades: Part[] = [];
  private cabin: WreckPiece | null = null;
  private load: { group: THREE.Object3D; piece: WreckPiece } | null = null;
  private burnt = -1; // s since the fuel went up
  private trail = 0;
  private lick = 0;
  private readonly news: CrashNews = { blast: false, knock: 0 };

  constructor(private readonly heli: HelicopterMesh, private readonly ground: WreckGround, frame: FrameContext, sheetSize: number) {
    this.sim = new WreckSim(ground);
    this.blast = new Blast(frame, sheetSize);
    const scrap = new THREE.BoxGeometry(1, 1, 1);
    this.scraps = new THREE.InstancedMesh(scrap, new THREE.MeshStandardMaterial({ roughness: 0.6, metalness: 0.4 }), CRASH.scraps);
    this.scraps.frustumCulled = false;
    this.scraps.castShadow = true;
    const paints = [0xb31f2a, 0x15171c, 0x6b7078, 0x33373d].map((c) => new THREE.Color(c));
    for (let i = 0; i < CRASH.scraps; i++) {
      this.scraps.setColorAt(i, paints[i % paints.length]);
      this.scraps.setMatrixAt(i, _m.makeScale(0, 0, 0));
    }
    this.root.add(this.scraps, this.blast.mesh);
  }

  /** Has the aircraft been sorted into parts? Call `prepare` in a quiet moment, once its real model is in. */
  get ready(): boolean {
    return this.body.length > 0;
  }

  prepare(): void {
    if (this.ready) return;
    const { group, rotor } = this.heli;
    group.updateMatrixWorld(true);
    const hull = meshesOf(group, rotor);
    const box = bounds(hull, group);
    const cut = box.min.x + (box.max.x - box.min.x) * CRASH.tailShare;
    this.body = [split(hull, group, (x) => x >= cut), split(hull, group, (x) => x < cut)];
    const disc = meshesOf(rotor);
    const reach = bounds(disc, rotor).getSize(_s);
    const along = reach.x > reach.z;
    this.blades = [1, -1].map((side) => split(disc, rotor, (x, _y, z) => (along ? x : z) * side >= 0));
    for (const part of [...this.body, ...this.blades]) {
      part.group.visible = false;
      this.root.add(part.group);
    }
    for (const m of [...hull, ...disc]) {
      for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
        const paint = mat as THREE.MeshStandardMaterial;
        if (paint.color && !paint.userData.shared) this.paint.set(paint, paint.color.clone());
      }
    }
  }

  /** Control is gone in the air: the blades shatter and whatever hung on the line drops away. */
  strike(vel: THREE.Vector3, slung: THREE.Object3D | null): void {
    this.prepare();
    const { rotor, group } = this.heli;
    if (rotor.visible) {
      group.updateMatrixWorld(true);
      rotor.matrixWorld.decompose(_p, _q, _s);
      for (const part of this.blades) {
        const out = part.centre.clone().applyQuaternion(_q).setY(0).normalize();
        const fling = new THREE.Vector3(-out.z, 0, out.x).multiplyScalar(-15).addScaledVector(out, 11).add(vel);
        fling.y += 7 + Math.random() * 5;
        this.launch(part, _p, _q, fling, new THREE.Vector3(scatter(3), -11, scatter(3)));
      }
      rotor.visible = false;
      for (let i = 0; i < 7; i++) this.blast.puff(PUFF.smoke, _p.x + scatter(1.5), _p.y, _p.z + scatter(1.5), vel.x * 0.5 + scatter(5), 3 + scatter(3), vel.z * 0.5 + scatter(5), 0.6, 3.4, 1.1);
    }
    if (slung) {
      const piece = this.sim.add(slung.position, slung.quaternion, _v.copy(vel), new THREE.Vector3(scatter(1.5), scatter(1), scatter(1.5)), new THREE.Vector3(0.9, 1, 0.9));
      this.load = { group: slung, piece };
    }
  }

  /** It meets the ground (or the water), still carrying `vel`. */
  land(vel: THREE.Vector3, spin: THREE.Vector3, slung: THREE.Object3D | null): void {
    const { group } = this.heli;
    this.strike(vel, slung);
    group.updateMatrixWorld(true);
    group.visible = false;
    const [cabin, tail] = this.body;
    this.cabin = this.launch(cabin, group.position, group.quaternion, vel, spin);
    const { x, z } = group.position;
    const level = this.ground.water(x, z);
    const y = this.ground.height(x, z, group.position.y);
    this.drowned = level !== null && group.position.y < level + 6 && y < level;
    const sink = Math.max(10, -vel.y);
    // The tail is still going round when it lets go.
    const kick = tail.centre.clone().applyQuaternion(group.quaternion).cross(spin).multiplyScalar(-1).clampLength(0, 16).add(vel).multiplyScalar(0.8);
    this.launch(tail, group.position, group.quaternion, kick.setY(Math.abs(vel.y) * 0.3 + 4), new THREE.Vector3(scatter(3), spin.y * 1.3 + scatter(2), scatter(4)));

    this.since = 0;
    this.burnt = -1;
    this.at.copy(this.cabin.pos);
    const half = new THREE.Vector3();
    for (let i = 0; i < CRASH.scraps; i++) {
      half.set(0.12 + Math.random() * 0.4, 0.03 + Math.random() * 0.05, 0.1 + Math.random() * 0.3);
      _p.copy(this.cabin.pos).add(_v.set(scatter(2), 0.4 + Math.random(), scatter(1.4)));
      _v.set(vel.x * (0.4 + Math.random() * 0.7) + scatter(11), 5 + Math.random() * sink * 0.5, vel.z * (0.4 + Math.random() * 0.7) + scatter(11));
      this.bits.push(this.sim.add(_p, _q.identity(), _v, half.clone().set(scatter(14), scatter(14), scatter(14)), half));
    }
    if (this.drowned) this.splash(x, level!, z, vel, sink);
    else {
      // Dirt goes out low in a ring, and up where it went in.
      for (let i = 0; i < 20; i++) {
        const a = (i / 20) * Math.PI * 2;
        const out = 9 + Math.random() * 9;
        this.blast.puff(PUFF.dust, x + Math.cos(a) * 2, y + 0.8, z + Math.sin(a) * 2, Math.cos(a) * out + vel.x * 0.35, 1.5 + Math.random() * 4, Math.sin(a) * out + vel.z * 0.35, 1.2, 4 + Math.random() * 3, 1.6 + Math.random() * 1.2);
      }
    }
  }

  private splash(x: number, y: number, z: number, vel: THREE.Vector3, sink: number): void {
    this.blast.waterline = y;
    for (let i = 0; i < 44; i++) {
      const a = Math.random() * Math.PI * 2;
      const out = i < 14 ? Math.random() * 3 : 6 + Math.random() * 7; // a column in the middle, a crown round it
      const up = (i < 14 ? 15 : 9) + Math.random() * Math.min(14, sink * 0.4);
      this.blast.puff(PUFF.spray, x + Math.cos(a) * 1.5, y, z + Math.sin(a) * 1.5, Math.cos(a) * out + vel.x * 0.25, up, Math.sin(a) * out + vel.z * 0.25, 0.7, 2.4 + Math.random() * 2, 1.2 + Math.random() * 0.6);
    }
  }

  private explode(): void {
    const { x, y, z } = this.at;
    for (let i = 0; i < 30; i++) {
      const a = Math.random() * Math.PI * 2;
      const up = Math.random();
      const out = (1 - up * 0.6) * (5 + Math.random() * 11);
      this.blast.puff(PUFF.fire, x + scatter(1.6), y + 0.6 + up, z + scatter(1.6), Math.cos(a) * out, 3 + up * 17, Math.sin(a) * out, 1.6, 4.5 + Math.random() * 3.5, 1.3 + Math.random() * 1.3);
    }
    // It throws the pieces again.
    for (const p of this.sim.pieces) {
      const away = _v.copy(p.pos).sub(this.at).setY(0);
      const near = Math.max(0, 1 - away.length() / 14);
      if (near === 0) continue;
      const big = p === this.cabin;
      p.resting = false;
      p.still = 0;
      p.vel.addScaledVector(away.normalize(), big ? 0 : near * 13).setY(p.vel.y + near * (big ? 4.5 : 12));
      p.spin.add(_v.set(scatter(big ? 1 : 6), scatter(big ? 0.6 : 5), scatter(big ? 1.6 : 6)));
    }
  }

  /** `craft` is where the falling airframe is until it lands; after that the wreck looks after itself. */
  update(dt: number, wind: { x: number; z: number }, camera: THREE.Camera, lights: SkyLights): CrashNews {
    const { news, cabin } = this;
    news.blast = false;
    news.knock = 0;
    this.sim.update(dt);
    for (const { part, piece } of this.moving) {
      part.group.quaternion.copy(piece.quat);
      part.group.position.copy(piece.pos).sub(_v.copy(part.centre).applyQuaternion(piece.quat));
    }
    if (this.load) {
      this.load.group.position.copy(this.load.piece.pos);
      this.load.group.quaternion.copy(this.load.piece.quat);
    }
    if (this.bits.length) {
      this.bits.forEach((b, i) => this.scraps.setMatrixAt(i, _m.compose(b.pos, b.quat, _s.copy(b.half).multiplyScalar(2))));
      this.scraps.instanceMatrix.needsUpdate = true;
    }
    if (cabin && this.since >= 0) {
      this.since += dt;
      this.at.copy(cabin.pos);
      this.drift.copy(cabin.vel);
      news.knock = cabin.hit;
      const speed = cabin.vel.length();
      if (cabin.hit > 6 && !this.drowned) {
        for (let i = 0; i < 4; i++) this.blast.puff(PUFF.dust, cabin.pos.x + scatter(2), cabin.pos.y - 0.6, cabin.pos.z + scatter(2), cabin.vel.x * 0.5 + scatter(4), 1 + Math.random() * 3, cabin.vel.z * 0.5 + scatter(4), 1, 3.6, 1.3);
      }
      if (cabin.wet && !this.drowned && this.burnt < 0) {
        this.drowned = true; // slid off the bank before the fuel caught
        this.splash(cabin.pos.x, this.ground.water(cabin.pos.x, cabin.pos.z)!, cabin.pos.z, cabin.vel, speed);
      }
      const [soonest, latest] = CRASH.blastAfter;
      if (this.burnt < 0 && !this.drowned && this.since > soonest && (speed < CRASH.blastSpeed || this.since > latest)) {
        this.explode();
        this.burnt = 0;
        news.blast = true;
      }
      if (this.burnt >= 0) this.burn(dt, wind);
    }
    this.blast.update(dt, wind.x * DROP_PHYSICS.windDriftGain, wind.z * DROP_PHYSICS.windDriftGain, camera, lights);
    return news;
  }

  private burn(dt: number, wind: { x: number; z: number }): void {
    this.burnt += dt;
    this.fire = Math.max(0, 1 - Math.max(0, this.burnt - CRASH.burnFor * 0.6) / (CRASH.burnFor * 0.4));
    if (this.at.y < (this.ground.water(this.at.x, this.at.z) ?? -Infinity)) this.fire = 0; // it slid into the water
    const black = Math.min(1, this.burnt / CRASH.charFor);
    for (const [mat, colour] of this.paint) mat.color.copy(colour).multiplyScalar(1 - 0.86 * black);
    this.lick -= dt;
    if (this.lick > 0 || this.fire <= 0) return;
    this.lick = 0.055;
    const { x, y, z } = this.at;
    if (Math.random() < 0.55) this.blast.puff(PUFF.smoke, x + scatter(1.4), y + 2.2, z + scatter(1), scatter(1), 6 + Math.random() * 2, scatter(1), 1.4, 4 + 2.5 * Math.random(), 3 + Math.random() * 1.4);
    this.blast.puff(PUFF.fire, x + scatter(2.1), y + scatter(0.4), z + scatter(1.3), wind.x + scatter(1), 3 + Math.random() * 3, wind.z + scatter(1), 0.8, 1.6 + 1.3 * this.fire * Math.random(), 0.7 + Math.random() * 0.5);
  }

  /** Smoke streaming off the airframe on its way down. */
  fallTrail(dt: number, from: THREE.Vector3, vel: THREE.Vector3): void {
    this.trail -= dt;
    if (this.trail > 0) return;
    this.trail = 0.045;
    const hot = Math.random() < 0.35;
    this.blast.puff(hot ? PUFF.fire : PUFF.smoke, from.x + scatter(0.6), from.y + 1.4, from.z + scatter(0.6), vel.x * 0.3 + scatter(1), vel.y * 0.3, vel.z * 0.3 + scatter(1), hot ? 0.6 : 0.8, hot ? 1.6 : 3.4, hot ? 0.6 : 1.7);
  }

  /** A whole aircraft again. */
  reset(): void {
    this.heli.group.visible = this.heli.rotor.visible = true;
    for (const part of [...this.body, ...this.blades]) part.group.visible = false;
    for (const [mat, colour] of this.paint) mat.color.copy(colour);
    for (let i = 0; i < CRASH.scraps; i++) this.scraps.setMatrixAt(i, _m.makeScale(0, 0, 0));
    this.scraps.instanceMatrix.needsUpdate = true;
    this.sim.clear();
    this.blast.clear();
    this.moving.length = this.bits.length = 0;
    this.cabin = this.load = null;
    this.fire = 0;
    this.since = this.burnt = -1;
    this.drowned = false;
  }

  /** Another aircraft blowing up in the air. Only while a crash is on, since that is when the puffs move. */
  burst(x: number, y: number, z: number, vx: number, vz: number): void {
    for (let i = 0; i < 16; i++) this.blast.puff(i < 10 ? PUFF.fire : PUFF.smoke, x + scatter(2), y + scatter(1.5), z + scatter(2), vx * 0.4 + scatter(9), scatter(7), vz * 0.4 + scatter(9), 1.4, 4 + Math.random() * 3, 1.2 + Math.random() * 1.2);
  }

  private launch(part: Part, origin: THREE.Vector3, quat: THREE.Quaternion, vel: THREE.Vector3, spin: THREE.Vector3): WreckPiece {
    const piece = this.sim.add(part.centre.clone().applyQuaternion(quat).add(origin), quat, vel, spin, part.half);
    part.group.visible = true;
    this.moving.push({ part, piece });
    return piece;
  }
}

function meshesOf(root: THREE.Object3D, except?: THREE.Object3D): THREE.Mesh[] {
  const out: THREE.Mesh[] = [];
  const walk = (o: THREE.Object3D): void => {
    if (o === except || o.userData.ghost) return;
    if ((o as THREE.Mesh).isMesh && (o as THREE.Mesh).geometry.getAttribute('position')) out.push(o as THREE.Mesh);
    o.children.forEach(walk);
  };
  walk(root);
  return out;
}

/** `mesh`'s place in the frame of `root`. */
function within(mesh: THREE.Object3D, root: THREE.Object3D): THREE.Matrix4 {
  return new THREE.Matrix4().copy(root.matrixWorld).invert().multiply(mesh.matrixWorld);
}

function bounds(meshes: THREE.Mesh[], root: THREE.Object3D): THREE.Box3 {
  const box = new THREE.Box3();
  for (const m of meshes) {
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    box.union(m.geometry.boundingBox!.clone().applyMatrix4(within(m, root)));
  }
  return box;
}

/** The triangles whose middle passes `keep`, as meshes that share the originals' vertices and materials. */
function split(meshes: THREE.Mesh[], root: THREE.Object3D, keep: (x: number, y: number, z: number) => boolean): Part {
  const group = new THREE.Group();
  const box = new THREE.Box3();
  const [a, b, c] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  for (const m of meshes) {
    const from = m.geometry;
    const pos = from.getAttribute('position');
    const place = within(m, root);
    const list: number[] = [];
    const count = from.index ? from.index.count : pos.count;
    const at = (i: number): number => (from.index ? from.index.getX(i) : i);
    for (let i = 0; i + 2 < count; i += 3) {
      const [i0, i1, i2] = [at(i), at(i + 1), at(i + 2)];
      a.fromBufferAttribute(pos, i0).applyMatrix4(place);
      b.fromBufferAttribute(pos, i1).applyMatrix4(place);
      c.fromBufferAttribute(pos, i2).applyMatrix4(place);
      if (!keep((a.x + b.x + c.x) / 3, (a.y + b.y + c.y) / 3, (a.z + b.z + c.z) / 3)) continue;
      list.push(i0, i1, i2);
      box.expandByPoint(a).expandByPoint(b).expandByPoint(c);
    }
    if (!list.length) continue;
    const g = new THREE.BufferGeometry();
    for (const name of Object.keys(from.attributes)) g.setAttribute(name, from.attributes[name]);
    g.setIndex(list);
    const piece = new THREE.Mesh(g, Array.isArray(m.material) ? m.material[0] : m.material);
    piece.matrixAutoUpdate = false;
    piece.matrix.copy(place);
    piece.castShadow = m.castShadow;
    piece.receiveShadow = m.receiveShadow;
    piece.frustumCulled = false;
    group.add(piece);
  }
  if (box.isEmpty()) box.set(new THREE.Vector3(-0.1, -0.1, -0.1), new THREE.Vector3(0.1, 0.1, 0.1));
  const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
  half.set(Math.max(half.x, 0.08), Math.max(half.y, 0.08), Math.max(half.z, 0.08));
  return { group, centre: box.getCenter(new THREE.Vector3()), half };
}
