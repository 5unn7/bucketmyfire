import * as THREE from 'three';
import { BUCKET3D, FLIGHT, HELI_CLASSES, ROAM, SPRAY } from '../config';
import { makeCallsign } from '../net/callsign';
import type { OtherPilot } from '../roam/otherPilots';
import { BucketSim } from '../sim/BucketSim';
import { createBucket, type BucketMesh } from './bucket';
import { createCrewFigures, type CrewFigures } from './crewFigures';
import { createHelicopter, type HelicopterMesh } from './helicopter';
import { createCargoNet, createStretcher } from './jobGear';
import type { Sheen } from './sheen';

const O = ROAM.others;
const SMALL = /^(crew|cabin|rubber|lamp|metal|steel|hub)$/; // parts nobody can make out from a distance
const NONE = -1e6; // nothing under a slung load but air
const LABEL_UP = 8; // over the rotor
const WAVE = 22; // s people stay where they were set down
const JOBS = { fire: 'Water', supplies: 'Supplies', rescue: 'Rescue' } as const;

export interface OtherEyes {
  eye: THREE.Vector3;
  /** Water leaving a bucket. */
  spray(x: number, y: number, z: number, vx: number, vz: number): void;
}

interface Craft {
  heli: HelicopterMesh;
  hook: readonly [number, number];
  side: readonly [number, number, number];
  bucket: BucketMesh;
  net: ReturnType<typeof createCargoNet>;
  stretcher: THREE.Group;
  load: BucketSim;
  rope: THREE.Line;
  crew: CrewFigures;
  wave: number;
  label: THREE.Sprite | null;
  said: string;
  small: THREE.Object3D[];
  warm: number; // frames left of being drawn wherever it is
  moved: number;
  slung: boolean;
  puff: number;
}

/**
 * Draws the other helicopters of free roam: the aircraft, what hangs from it, the people it picks up and its name. Everything
 * is built at load and drawn once out of sight, so nothing is compiled when one comes over the hill; far off, only the
 * outline is drawn, and past `ROAM.others.seen` nothing at all.
 */
export class OtherCraft {
  private readonly crafts: Craft[];

  constructor(private readonly scene: THREE.Scene, private readonly pilots: readonly OtherPilot[], playerHeli: string | undefined, groundAt: (x: number, z: number) => number, sheen?: Sheen) {
    const own = playerHeli && HELI_CLASSES[playerHeli] ? playerHeli : 'bell-205a1';
    const types = Object.keys(HELI_CLASSES).filter((id) => id !== own); // never the player's double
    this.crafts = pilots.map((p, i) => {
      const id = types[i % types.length];
      const c: Craft = {
        heli: createHelicopter(id, sheen, 1024),
        hook: HELI_CLASSES[id].hook,
        side: HELI_CLASSES[id].side,
        bucket: createBucket(),
        net: createCargoNet(),
        stretcher: createStretcher(),
        load: new BucketSim(p.x, p.y, p.z),
        rope: new THREE.Line(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array((BUCKET3D.ropeSegments + 1) * 3), 3)), new THREE.LineBasicMaterial({ color: 0x2a2118 })),
        crew: createCrewFigures({ family: true, groundAt }),
        wave: 0,
        label: null,
        said: '',
        small: [],
        warm: 0,
        moved: -1,
        slung: false,
        puff: 0,
      };
      c.heli.group.name = 'other-helicopter';
      c.rope.frustumCulled = false;
      c.crew.setMode('hidden');
      scene.add(c.heli.group, c.bucket.group, c.net.group, c.stretcher, c.rope, c.crew.group);
      return c;
    });
  }

  update(dt: number, e: OtherEyes): void {
    this.pilots.forEach((p, i) => this.pose(dt, p, this.crafts[i], e));
  }

  /** Once the real model is in: note its small parts, and have everything drawn for two frames to get the shaders built. */
  private ready(c: Craft): void {
    if (c.warm || !c.heli.setRpm) return;
    c.warm = 3;
    c.heli.group.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh) return;
      const name = (m.material as THREE.Material).name;
      if (SMALL.test(name)) c.small.push(m), (m.castShadow = false);
    });
    c.heli.setRpm(1);
    this.unseen(c, true);
  }

  private unseen(c: Craft, on: boolean): void {
    for (const g of [c.heli.group, c.bucket.group, c.net.group, c.stretcher, c.crew.group]) g.traverse((o) => (o.frustumCulled = !on));
  }

  private pose(dt: number, p: OtherPilot, c: Craft, e: OtherEyes): void {
    this.ready(c);
    const { group } = c.heli;
    group.position.set(p.x, p.y, p.z);
    group.rotation.set(p.bank, p.yaw, p.pitch, 'YZX');
    const away = group.position.distanceTo(e.eye);
    const warming = c.warm > 1;
    if (warming && --c.warm === 1) this.unseen(c, false);
    const seen = away < O.seen || warming;
    group.visible = seen;
    const fresh = c.moved !== p.moved;
    c.moved = p.moved;
    if (seen) {
      c.heli.rotor.rotation.y += FLIGHT.rotorSpin * dt;
      c.heli.tailRotor.rotation.x += FLIGHT.tailRotorSpin * dt;
      const fine = away < O.detail || warming;
      for (const m of c.small) m.visible = fine;
    }
    this.hang(dt, p, c, e, seen && (away < O.seen / 2 || warming), fresh, warming);
    this.people(dt, p, c, away < 700, fresh, warming);
    this.name(p, c, away);
  }

  private hang(dt: number, p: OtherPilot, c: Craft, e: OtherEyes, seen: boolean, fresh: boolean, warming: boolean): void {
    const { group } = c.heli;
    const slung = p.rig === 'bucket' || p.rig === 'cargo';
    c.bucket.group.visible = seen && (p.rig === 'bucket' || warming);
    c.net.group.visible = seen && (p.rig === 'cargo' || !!p.crate || warming);
    c.stretcher.visible = seen && (p.rig === 'stretcher' || warming);
    c.rope.visible = seen && slung;
    if (c.stretcher.visible) {
      c.stretcher.position.set(...c.side).applyQuaternion(group.quaternion).add(group.position);
      c.stretcher.quaternion.copy(group.quaternion);
    }
    if (p.crate) {
      c.net.group.position.set(p.crate.x, p.crate.y, p.crate.z);
      c.net.group.quaternion.identity();
    }
    if (!slung) {
      c.slung = false;
      return;
    }
    _hook.set(c.hook[0], c.hook[1], 0).applyQuaternion(group.quaternion).add(group.position);
    _anchor.set(_hook.x, p.y + BUCKET3D.bellyOffset, _hook.z);
    if (fresh || !c.slung) c.load.parkAt(_anchor.x, _anchor.y - BUCKET3D.ropeLength, _anchor.z);
    else c.load.update(dt * 1000, _anchor, p.vx, p.vz, p.rig === 'cargo' ? ROAM.jobs.cargoLoad : p.fill, false, NONE);
    c.slung = true;
    const at = c.load.position;
    if (p.pouring && (c.puff -= dt) <= 0) {
      c.puff = SPRAY.emitInterval;
      e.spray(at.x, at.y, at.z, p.vx, p.vz);
    }
    if (!seen) return;
    const load = p.rig === 'cargo' ? c.net : c.bucket;
    if (p.rig === 'bucket') c.bucket.setFill(p.fill);
    _turn.setFromUnitVectors(UP, _dir.subVectors(_hook, at).normalize());
    load.group.position.copy(at);
    load.group.quaternion.identity().slerp(_turn, BUCKET3D.swingTilt);
    _dir.set(0, load.topAnchorY, 0).applyQuaternion(load.group.quaternion).add(at);
    const line = c.rope.geometry.attributes.position as THREE.BufferAttribute;
    const n = BUCKET3D.ropeSegments;
    const sag = p.rig === 'cargo' || p.fill > 0.5 ? BUCKET3D.ropeSagFull : BUCKET3D.ropeSagEmpty;
    for (let i = 0; i <= n; i++) {
      const t = i / n;
      line.setXYZ(i, _hook.x + (_dir.x - _hook.x) * t, _hook.y + (_dir.y - _hook.y) * t - sag * 4 * t * (1 - t), _hook.z + (_dir.z - _hook.z) * t);
    }
    line.needsUpdate = true;
  }

  private people(dt: number, p: OtherPilot, c: Craft, seen: boolean, fresh: boolean, warming: boolean): void {
    const leg = p.leg;
    const { crew } = c;
    if (warming) {
      crew.group.position.set(p.x, p.y - 30, p.z);
      crew.setMode('standing');
    } else if (leg?.people && seen) {
      crew.group.position.set(leg.x, leg.y, leg.z);
      if (leg.people === 'on') crew.setMode(p.hold > 0 ? 'boarding' : 'standing', p.hold, c.heli.group.position);
      else crew.setMode(p.hold > 0 ? 'disembarking' : 'hidden', p.hold, c.heli.group.position);
      c.wave = leg.people === 'off' && p.hold > 0 ? WAVE : 0;
    } else if (c.wave > 0 && seen && !fresh) {
      crew.setMode('standing');
      c.wave -= dt;
    } else {
      crew.setMode('hidden');
      c.wave = 0;
    }
  }

  /** Name and job over the rotor, about the same size on the screen whatever the distance. */
  private name(p: OtherPilot, c: Craft, away: number): void {
    const text = p.work ? `${p.name} · ${JOBS[p.work]}` : p.name;
    if (text !== c.said) {
      if (c.label) {
        this.scene.remove(c.label);
        c.label.material.map?.dispose();
        c.label.material.dispose();
      }
      c.said = text;
      c.label = makeCallsign(text, 24).sprite;
      this.scene.add(c.label);
    }
    const l = c.label!;
    l.visible = away < O.label && away > 12;
    if (!l.visible) return;
    const tall = Math.max(1.6, away * 0.03);
    l.scale.set((l.scale.x / l.scale.y) * tall, tall, 1);
    l.position.set(p.x, p.y + LABEL_UP + tall * 0.6, p.z);
    l.material.opacity = Math.min(1, (O.label - away) / 200) * 0.9;
  }
}

const UP = new THREE.Vector3(0, 1, 0);
const _hook = new THREE.Vector3();
const _anchor = new THREE.Vector3();
const _dir = new THREE.Vector3();
const _turn = new THREE.Quaternion();
