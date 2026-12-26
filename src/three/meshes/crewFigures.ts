import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * The people at a landing zone: fire crew in Nomex and hard hats, or the family you came for in their own
 * clothes. Procedural, about 1.8 m tall at the helicopter's scale (1 unit = 1.2 m), feet on the ground.
 *
 * They wait well clear of where the skids come down and MOVE with the ferry; `Game` drives `setMode`:
 *   - `standing`        waiting at their spots
 *   - `boarding`(t)     walk in to the helicopter and climb aboard
 *   - `disembarking`(t) step out and walk to their spots, or slide down a rope when it is hovering
 *   - `hidden`          aboard, or not there yet
 *
 * One draw call per person: the walk is a short cycle of poses baked once and shared by everyone.
 */

export type CrewMode = 'hidden' | 'standing' | 'boarding' | 'disembarking';

export interface CrewFigures {
  group: THREE.Group;
  /** Pose the crew. `t` (0..1) is the dwell progress; `heli` the aircraft's belly in world space. */
  setMode(mode: CrewMode, t?: number, heli?: THREE.Vector3): void;
}

interface Look {
  shirt: number;
  legs: number;
  hat: number; // hard hat, or hair
  hard: boolean;
  pack: number | null;
  height: number;
}

const CREW: Look[] = [
  { shirt: 0xc79a2e, legs: 0x2e3a2c, hat: 0xb8241c, hard: true, pack: 0x23282c, height: 1 },
  { shirt: 0xbf922a, legs: 0x2a3528, hat: 0xc9a21f, hard: true, pack: 0x7a2a1c, height: 0.96 },
  { shirt: 0xcda037, legs: 0x313d2f, hat: 0xb9bcb8, hard: true, pack: 0x23282c, height: 1.03 },
];
const FAMILY: Look[] = [
  { shirt: 0x3e5f7d, legs: 0x2b3442, hat: 0x2a1c13, hard: false, pack: null, height: 1 },
  { shirt: 0x8a3b32, legs: 0x3b3a38, hat: 0x4a2f1b, hard: false, pack: 0x4c5a3a, height: 0.94 },
  { shirt: 0x5d7f4f, legs: 0x35425a, hat: 0x3a2516, hard: false, pack: null, height: 0.66 },
];

const SKIN = 0x9c6b4c;
const BOOT = 0x1b1714;
const STRIPE = 0xaeb3ad;
const POSES = 8; // steps in one walk cycle
const STAND = POSES; // index of the standing pose
const WAIT_RADIUS = 5.7; // units from the zone centre: clear of the fuselage, inside the cleared ground
const DOOR = 1.5; // how far from the helicopter's centre line they disappear inside
const STRIDES = 3; // walk cycles between the waiting spot and the door
const HOVER = 2.6; // belly this far above the ground = roped in, not walked out

const poseCache = new Map<Look, THREE.BufferGeometry[]>();

/** One part, tinted, turned about a joint by `swing` (radians, fore and aft) and set in place. */
function part(geo: THREE.BufferGeometry, color: number, y: number, z = 0, x = 0, swing = 0, jointY = y): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo;
  g.deleteAttribute('uv');
  g.translate(0, y - jointY, 0);
  if (swing) g.rotateX(swing);
  g.translate(x, jointY, z);
  const c = new THREE.Color(color);
  const n = g.getAttribute('position').count;
  const a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}

/** A person facing +Z, feet at y = 0, 1.5 units tall. `phase` null = standing. */
function pose(look: Look, phase: number | null): THREE.BufferGeometry {
  const step = phase === null ? 0 : Math.sin(phase * Math.PI * 2) * 0.55;
  const arm = phase === null ? 0.06 : -step * 0.8;
  const cyl = (top: number, bottom: number, h: number): THREE.BufferGeometry => new THREE.CylinderGeometry(top, bottom, h, 7);
  const parts: THREE.BufferGeometry[] = [];
  for (const side of [-1, 1]) {
    const s = step * side;
    parts.push(part(cyl(0.095, 0.075, 0.68), look.legs, 0.4, 0, side * 0.095, s, 0.74));
    const boot = new THREE.BoxGeometry(0.13, 0.1, 0.25);
    boot.translate(0, 0, 0.04);
    parts.push(part(boot, BOOT, 0.05, 0, side * 0.095, s, 0.74));
    const a = arm * side;
    parts.push(part(cyl(0.062, 0.048, 0.5), look.shirt, 0.97, 0, side * 0.222, a, 1.2));
    parts.push(part(new THREE.SphereGeometry(0.078, 7, 5), look.shirt, 1.195, 0, side * 0.2));
    parts.push(part(new THREE.SphereGeometry(0.055, 6, 5), look.hard ? BOOT : SKIN, 0.71, 0, side * 0.222, a, 1.2));
    if (look.hard) parts.push(part(cyl(0.063, 0.06, 0.045), STRIPE, 0.94, 0, side * 0.222, a, 1.2));
  }
  const torso = new THREE.CylinderGeometry(0.2, 0.155, 0.5, 9);
  torso.scale(1, 1, 0.68);
  parts.push(part(torso, look.shirt, 0.97));
  const shoulders = new THREE.SphereGeometry(0.2, 9, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  shoulders.scale(1.05, 0.42, 0.7);
  parts.push(part(shoulders, look.shirt, 1.215));
  const belt = new THREE.CylinderGeometry(0.162, 0.162, 0.05, 9);
  belt.scale(1, 1, 0.7);
  parts.push(part(belt, BOOT, 0.735));
  if (look.hard) {
    const band = new THREE.CylinderGeometry(0.193, 0.188, 0.05, 9);
    band.scale(1, 1, 0.7);
    parts.push(part(band, STRIPE, 1.0));
  }
  parts.push(part(cyl(0.05, 0.055, 0.1), SKIN, 1.3));
  const head = new THREE.SphereGeometry(0.105, 9, 7);
  head.scale(0.92, 1.12, 1);
  parts.push(part(head, SKIN, 1.41));
  const cap = new THREE.SphereGeometry(look.hard ? 0.135 : 0.118, 10, 5, 0, Math.PI * 2, 0, Math.PI / 2);
  parts.push(part(cap, look.hat, look.hard ? 1.435 : 1.42, -0.008));
  if (look.hard) {
    const brim = new THREE.CylinderGeometry(0.165, 0.17, 0.018, 12);
    brim.scale(1, 1, 1.12);
    parts.push(part(brim, look.hat, 1.435, 0.012));
  }
  if (look.pack !== null) parts.push(part(new THREE.BoxGeometry(0.28, 0.38, 0.16), look.pack, 1.0, -0.2));
  const g = mergeGeometries(parts);
  g.scale(look.height, look.height, look.height);
  return g;
}

function poses(look: Look): THREE.BufferGeometry[] {
  let p = poseCache.get(look);
  if (!p) {
    p = Array.from({ length: POSES }, (_, i) => pose(look, i / POSES));
    p.push(pose(look, null));
    poseCache.set(look, p);
  }
  return p;
}

/** `groundAt` (world x, z) keeps every pair of feet on the ground; the caller sets `group.position` first. */
export function createCrewFigures(opts: { family?: boolean; groundAt?: (x: number, z: number) => number } = {}): CrewFigures {
  const group = new THREE.Group();
  group.name = 'crewFigures';
  const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, metalness: 0 });
  const looks = opts.family ? FAMILY : CREW;

  const figs = looks.map((look, i) => {
    const a = 0.75 + (i - 1) * 0.17; // a loose line, off to one side of the pad
    const r = WAIT_RADIUS + (i === 1 ? 0.5 : 0);
    const mesh = new THREE.Mesh(poses(look)[STAND], mat);
    mesh.castShadow = true;
    group.add(mesh);
    return { mesh, look, x: Math.cos(a) * r, z: Math.sin(a) * r, faceIn: Math.atan2(-Math.cos(a), -Math.sin(a)) + (i - 1) * 0.35 };
  });
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1, 5), new THREE.MeshStandardMaterial({ color: 0x3a3a34, roughness: 1 }));
  rope.visible = false;
  group.add(rope);

  const groundY = (x: number, z: number): number => (opts.groundAt ? opts.groundAt(group.position.x + x, group.position.z + z) - group.position.y : 0);

  function setMode(mode: CrewMode, t = 0, heli?: THREE.Vector3): void {
    group.visible = mode !== 'hidden';
    rope.visible = false;
    if (mode === 'hidden') return;
    const hx = heli ? heli.x - group.position.x : 0;
    const hz = heli ? heli.z - group.position.z : 0;
    const belly = heli ? heli.y - group.position.y : 0;
    const roped = mode === 'disembarking' && belly > HOVER;

    figs.forEach((f, i) => {
      const set = poses(f.look);
      if (mode === 'standing') {
        f.mesh.visible = true;
        f.mesh.geometry = set[STAND];
        f.mesh.position.set(f.x, groundY(f.x, f.z), f.z);
        f.mesh.rotation.y = f.faceIn;
        return;
      }
      // One after another, each with their own share of the dwell.
      const own = THREE.MathUtils.clamp((t - i * 0.16) / 0.68, 0, 1);
      const slide = roped ? 0.45 : 0; // the first part of their turn is spent on the rope
      const walk = roped ? THREE.MathUtils.clamp((own - slide) / (1 - slide), 0, 1) : own;
      const out = mode === 'boarding' ? 1 - walk : walk; // 0 at the helicopter, 1 at the waiting spot
      const dx = f.x - hx;
      const dz = f.z - hz;
      const len = Math.hypot(dx, dz) || 1;
      const from = roped ? 0 : Math.min(DOOR / len, 0.9);
      const k = from + (1 - from) * out;
      const x = hx + dx * k;
      const z = hz + dz * k;
      const ground = groundY(x, z);
      f.mesh.visible = mode === 'boarding' ? own < 0.995 : own > 0.005;
      f.mesh.position.set(x, roped && own < slide ? THREE.MathUtils.lerp(Math.max(ground, belly - 1.5), ground, own / slide) : ground, z);
      const moving = walk > 0.001 && walk < 0.999;
      f.mesh.geometry = set[moving ? Math.floor(out * STRIDES * POSES) % POSES : STAND];
      f.mesh.rotation.y = mode === 'boarding' ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz);
    });

    if (roped && t < 0.8) {
      const bottom = groundY(hx, hz);
      rope.visible = true;
      rope.scale.y = Math.max(0.1, belly - bottom);
      rope.position.set(hx, (belly + bottom) / 2, hz);
    }
  }

  setMode('hidden');
  return { group, setMode };
}
