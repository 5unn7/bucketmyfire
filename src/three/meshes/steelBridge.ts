import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BRIDGE } from '../config';
import { dataTexture, mkRng, normalFromPaint } from './buildingKit';
import { trussTopChordY } from './bridges';

/**
 * The detailed truss bridge: a riveted through-truss as the prairie railways built them. Same span, deck height,
 * piers and truss line as the simple one, so `BridgeCollider` fits it exactly and the gap you thread is unchanged.
 * Everything that hangs under the deck stays inside the slab's old thickness for the same reason.
 *
 * Chords and end posts are riveted plate; web members are laced (two channels tied by a zigzag of flat bars),
 * painted into one small texture at load. Gusset plates cover every joint. Two draw calls: steel and concrete.
 */

type P = readonly [number, number, number];
type Skin = 'plate' | 'laced';

const TEX = 256;
let paint: { map: THREE.Texture; normal: THREE.Texture } | null = null;

/** Top half: riveted plate. Bottom half: laced member. Both repeat along their length. */
function steelTextures(): typeof paint {
  if (paint) return paint;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEX;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) return null;
  const rnd = mkRng(9917);
  const half = TEX / 2;
  c.fillStyle = 'rgb(196,160,134)';
  c.fillRect(0, 0, TEX, TEX);
  const blotch = (n: number, colors: readonly string[], size: number, y0: number, h: number): void => {
    for (let i = 0; i < n; i++) {
      const r = size * (0.3 + rnd());
      const x = rnd() * TEX;
      const y = y0 + rnd() * h;
      c.globalAlpha = 0.1 + rnd() * 0.25;
      c.fillStyle = colors[(rnd() * colors.length) | 0];
      for (const o of [-TEX, 0, TEX]) {
        c.beginPath();
        c.ellipse(x + o, y, r * 1.5, r, 0, 0, 7);
        c.fill();
      }
    }
    c.globalAlpha = 1;
  };
  // Oxide primer worn through to brown rust, with a few pale scraps of the last coat of paint.
  blotch(170, ['rgb(128,84,60)', 'rgb(150,98,66)', 'rgb(104,72,58)', 'rgb(196,178,160)'], 13, 0, TEX);
  blotch(420, ['rgb(92,58,42)', 'rgb(170,104,62)', 'rgb(206,194,180)'], 3, 0, TEX);
  const rivet = (x: number, y: number): void => {
    c.fillStyle = 'rgba(40,24,18,0.75)';
    c.beginPath();
    c.arc(x + 1, y + 1.5, 4.6, 0, 7);
    c.fill();
    c.fillStyle = 'rgb(206,176,152)';
    c.beginPath();
    c.arc(x, y, 3.4, 0, 7);
    c.fill();
  };
  // Plate: flange angles along both edges, a rivet line down each.
  for (const y of [22, half - 22]) {
    c.fillStyle = 'rgba(44,26,20,0.7)';
    c.fillRect(0, y - 1.5 + (y < half / 2 ? 14 : -14), TEX, 3);
    for (let x = 8; x < TEX; x += 16) rivet(x, y);
  }
  // Laced: open web in deep shadow, crossed by flat bars.
  c.fillStyle = 'rgb(30,24,22)';
  c.fillRect(0, half + 34, TEX, half - 68);
  c.lineWidth = 11;
  for (const [stroke, dy] of [['rgb(66,44,34)', 3], ['rgb(168,132,108)', 0]] as const) {
    c.strokeStyle = stroke;
    for (let x = -64; x < TEX + 64; x += 64) {
      c.beginPath();
      c.moveTo(x, half + 26 + dy);
      c.lineTo(x + 32, TEX - 26 + dy);
      c.lineTo(x + 64, half + 26 + dy);
      c.stroke();
    }
  }
  for (let x = 0; x <= TEX; x += 32) rivet(x, x % 64 ? TEX - 22 : half + 22);
  const img = c.getImageData(0, 0, TEX, TEX).data;
  paint = { map: dataTexture(new Uint8Array(img.buffer), TEX, true), normal: normalFromPaint(img, TEX, 2.2) };
  return paint;
}

class Steelwork {
  private readonly pos: number[] = [];
  private readonly nrm: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];
  private readonly rnd = mkRng(31);

  constructor(private readonly deckY: number) {}

  /** A straight member from `a` to `b`: `w` across the truss plane, `d` through it (along local z). */
  beam(a: P, b: P, w: number, d: number, skin: Skin, sides: Skin = 'plate'): void {
    const l = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const len = Math.hypot(l[0], l[1], l[2]);
    if (len < 1e-3) return;
    const f = new THREE.Vector3(l[0] / len, l[1] / len, l[2] / len);
    const side = Math.abs(f.z) > 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(-f.y, f.x, 0).normalize();
    const out = new THREE.Vector3().crossVectors(f, side).normalize();
    side.crossVectors(out, f);
    const tone = 0.98 + this.rnd() * 0.22;
    const shift = this.rnd();
    const face = (n: THREE.Vector3, across: THREE.Vector3, off: number, half: number, s: Skin): void => {
      const o = this.pos.length / 3;
      const v = s === 'plate' ? [0.02, 0.48] : [0.52, 0.98];
      for (const [t, q] of [[0, -1], [1, -1], [1, 1], [0, 1]]) {
        const x = a[0] + l[0] * t + n.x * off + across.x * half * q;
        const y = a[1] + l[1] * t + n.y * off + across.y * half * q;
        const z = a[2] + l[2] * t + n.z * off + across.z * half * q;
        this.pos.push(x, y, z);
        this.nrm.push(n.x, n.y, n.z);
        this.uv.push(shift + (t * len) / 3.2, q < 0 ? v[0] : v[1]);
        // Rust gathers low, where the road salt and spray sit.
        const g = tone * (0.7 + 0.3 * Math.min(1, Math.max(0, (y - this.deckY) / 9)));
        this.col.push(g, g * 0.97, g * 0.93);
      }
      const flip = new THREE.Vector3().crossVectors(f, across).dot(n) < 0;
      this.idx.push(...(flip ? [o, o + 2, o + 1, o, o + 3, o + 2] : [o, o + 1, o + 2, o, o + 2, o + 3]));
    };
    const neg = (v: THREE.Vector3): THREE.Vector3 => v.clone().negate();
    face(out, side, d / 2, w / 2, skin);
    face(neg(out), side, d / 2, w / 2, skin);
    face(side, out, w / 2, d / 2, sides);
    face(neg(side), out, w / 2, d / 2, sides);
  }

  build(): THREE.Mesh | null {
    const t = steelTextures();
    if (!t) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, color: 0xa8988c, vertexColors: true, metalness: 0.25, roughness: 0.78 }));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

const POUR = 8; // world units one concrete tile covers
let concretePaint: { map: THREE.Texture; normal: THREE.Texture } | null = null;

/** Old board-formed concrete: blotchy, a seam at each pour, tie holes, rust and lime running from them. */
function concreteTextures(): typeof concretePaint {
  if (concretePaint) return concretePaint;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = TEX;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) return null;
  const rnd = mkRng(505);
  c.fillStyle = 'rgb(178,172,158)';
  c.fillRect(0, 0, TEX, TEX);
  for (let i = 0; i < 900; i++) {
    const r = 1 + rnd() ** 3 * 34;
    const v = 110 + rnd() * 110;
    c.fillStyle = `rgba(${v},${v * 0.97},${v * 0.9},${0.05 + rnd() * 0.12})`;
    const x = rnd() * TEX;
    const y = rnd() * TEX;
    for (const ox of [-TEX, 0, TEX]) for (const oy of [-TEX, 0, TEX]) {
      c.beginPath();
      c.arc(x + ox, y + oy, r, 0, 7);
      c.fill();
    }
  }
  for (let row = 0; row < 2; row++) {
    const y = row * 128;
    c.fillStyle = 'rgba(70,64,56,0.6)';
    c.fillRect(0, y, TEX, 2);
    c.fillRect(row * 128, y, 1.5, 128);
    for (let k = 0; k < 4; k++) {
      const x = 32 + k * 64;
      const run = c.createLinearGradient(0, y + 34, 0, y + 34 + 50 + rnd() * 40);
      run.addColorStop(0, rnd() < 0.5 ? 'rgba(120,78,48,0.4)' : 'rgba(225,220,208,0.4)');
      run.addColorStop(1, 'rgba(150,140,124,0)');
      c.fillStyle = run;
      c.fillRect(x - 2 - rnd() * 3, y + 34, 5 + rnd() * 5, 92);
      c.fillStyle = 'rgb(66,60,54)';
      c.beginPath();
      c.arc(x, y + 32, 2.4, 0, 7);
      c.fill();
    }
  }
  const img = c.getImageData(0, 0, TEX, TEX).data;
  concretePaint = { map: dataTexture(new Uint8Array(img.buffer), TEX, true), normal: normalFromPaint(img, TEX, 1.2) };
  for (const t of [concretePaint.map, concretePaint.normal]) t.wrapT = THREE.RepeatWrapping;
  return concretePaint;
}

class Concrete {
  private readonly parts: THREE.BufferGeometry[] = [];

  /** Box with its underside at `y`; `tone` lightens or darkens it. Damp and dark near the waterline (y = 0). */
  box(x: number, y: number, z: number, w: number, h: number, d: number, tone: number): void {
    const g = new THREE.BoxGeometry(w, h, d, 1, Math.max(1, Math.round(h / 1.5)), 1);
    g.translate(x, y + h / 2, z);
    const { position: p, normal: n, uv } = g.attributes;
    const col = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) {
      const across = Math.abs(n.getX(i)) > 0.5 ? p.getZ(i) : p.getX(i);
      const up = Math.abs(n.getY(i)) > 0.5 ? p.getZ(i) : -p.getY(i); // image rows run downward
      uv.setXY(i, across / POUR, up / POUR);
      const damp = 0.5 + 0.5 * Math.min(1, Math.max(0, (p.getY(i) + 0.2) / 2.2));
      col.set([tone * damp, tone * damp * 0.99, tone * damp * 0.95], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
  }

  build(): THREE.Mesh | null {
    const t = concreteTextures();
    const g = t && mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    if (!g) return null;
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, vertexColors: true, roughness: 0.93 }));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

/** Steel + concrete meshes in the bridge's local frame (+X across the span, +Z along the flow, y = 0 at the water). */
export function createSteelBridge(level: 'low' | 'high'): THREE.Object3D[] | null {
  const N = BRIDGE.trussBays;
  const half = BRIDGE.span / 2;
  const road = BRIDGE.roadway / 2;
  const under = BRIDGE.deckClearance;
  const top = under + BRIDGE.deckThickness;
  const x = (i: number): number => -half + (i * BRIDGE.span) / N;
  const y = (i: number): number => trussTopChordY(i, top);
  const t = BRIDGE.trussBeam;
  const s = new Steelwork(top);

  for (const z of [road, -road]) {
    s.beam([x(0), top + 0.1, z], [x(N), top + 0.1, z], t, t * 0.8, 'plate');
    s.beam([x(0), top, z], [x(1), y(1), z], t, t * 0.95, 'plate', 'laced');
    s.beam([x(N), top, z], [x(N - 1), y(N - 1), z], t, t * 0.95, 'plate', 'laced');
    for (let i = 1; i < N - 1; i++) s.beam([x(i), y(i), z], [x(i + 1), y(i + 1), z], t, t * 0.95, 'plate', 'laced');
    for (let i = 1; i < N; i++) s.beam([x(i), top, z], [x(i), y(i), z], t * 0.75, t * 0.7, 'laced');
    for (let p = 1; p <= N - 2; p++) {
      const rising = p + 0.5 < N / 2;
      s.beam([x(rising ? p : p + 1), top, z], [x(rising ? p + 1 : p), y(rising ? p + 1 : p), z], t * 0.62, t * 0.6, 'laced');
    }
    // Gusset plates over the joints.
    for (let i = 0; i <= N; i++) {
      const w = i === 0 || i === N ? 2.6 : 2.2;
      s.beam([x(i) - w / 2, top + 0.45, z], [x(i) + w / 2, top + 0.45, z], 1.8, t * 1.05, 'plate');
      if (i > 0 && i < N) s.beam([x(i) - 1.1, y(i) - 0.35, z], [x(i) + 1.1, y(i) - 0.35, z], 1.7, t * 1.12, 'plate');
    }
    // The deck's side girder, inside the old slab depth.
    s.beam([x(0), under + 0.95, z], [x(N), under + 0.95, z], 1.9, 0.45, 'plate');
    if (level === 'high') {
      const rail = z - Math.sign(z) * 1.1;
      for (const h of [0.75, 1.35]) s.beam([-half, top + h, rail], [half, top + h, rail], 0.14, 0.12, 'plate');
      for (let i = 0; i <= N * 3; i++) {
        const px = -half + (i * BRIDGE.span) / (N * 3);
        s.beam([px, top, rail], [px, top + 1.45, rail], 0.16, 0.16, 'plate');
      }
    }
  }
  // Overhead: struts, sway bracing, and deep portal frames where the road enters.
  for (let i = 1; i < N; i++) {
    const portal = i === 1 || i === N - 1;
    s.beam([x(i), y(i), -road], [x(i), y(i), road], portal ? 1.5 : 0.8, 0.6, 'laced');
    if (portal) {
      for (const z of [road, -road]) s.beam([x(i), y(i) - 3.2, z], [x(i), y(i) - 0.4, z - Math.sign(z) * 3], 0.45, 0.4, 'plate');
    }
  }
  for (let i = 1; i < N - 1; i++) {
    s.beam([x(i), y(i), road], [x(i + 1), y(i + 1), -road], 0.4, 0.35, 'plate');
    s.beam([x(i), y(i), -road], [x(i + 1), y(i + 1), road], 0.4, 0.35, 'plate');
  }
  // Underside, seen on the way through: a cross beam at each joint and stringers between them.
  for (let i = 0; i <= N * 2; i++) s.beam([-half + (i * half) / N, under + 0.8, -road], [-half + (i * half) / N, under + 0.8, road], 1.5, 0.5, 'plate');
  for (const z of [-4.5, -1.5, 1.5, 4.5]) s.beam([-half, under + 1.25, z], [half, under + 1.25, z], 0.9, 0.35, 'plate');
  const steel = s.build();
  if (!steel) return null;

  const k = new Concrete();
  k.box(0, top - 0.55, 0, BRIDGE.span, 0.55, BRIDGE.roadway - 0.4, 0.62);
  const W = BRIDGE.pierWidth;
  const D = BRIDGE.roadway * 1.1;
  for (const e of [1, -1]) {
    const cx = e * (half - W / 2);
    k.box(cx, -8, 0, W, 9, D, 0.8); // foot
    k.box(cx, 1, 0, W - 0.7, under - 2.1, D - 0.7, 1);
    k.box(cx, under - 1.1, 0, W, 1.1, D, 1.08); // bearing shelf
    for (const z of [road, -road]) k.box(e * (half - 1.4), under - 0.02, z, 1.6, 0.4, 1.4, 0.4);
  }
  const concrete = k.build();
  if (!concrete) return null;
  const objects: THREE.Object3D[] = [steel, concrete];
  if (level === 'high') objects.push(riprap(half, D));
  return objects;
}

/** Broken rock heaped against the piers at the waterline, where a river would otherwise dig them out. */
function riprap(half: number, depth: number): THREE.InstancedMesh {
  const rnd = mkRng(72);
  const stone = new THREE.DodecahedronGeometry(1, 0);
  const n = 90;
  const mesh = new THREE.InstancedMesh(stone, new THREE.MeshStandardMaterial({ color: 0x8b857a, roughness: 0.95, flatShading: true }), n);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler();
  const p = new THREE.Vector3();
  const s = new THREE.Vector3();
  const inner = half - BRIDGE.pierWidth;
  for (let i = 0; i < n; i++) {
    const end = i % 2 ? 1 : -1;
    const size = 0.45 + rnd() * 0.75;
    const face = i % 5;
    const away = rnd() * 1.5;
    if (face < 3) p.set(end * (inner - away), 0.5 - away * 0.7, (rnd() - 0.5) * (depth + 2));
    else p.set(end * (inner + rnd() * BRIDGE.pierWidth), 0.5 - away * 0.7, (face === 3 ? 1 : -1) * (depth / 2 + away));
    q.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6));
    m.compose(p, q, s.set(size, size * (0.6 + rnd() * 0.3), size * (0.8 + rnd() * 0.4)));
    mesh.setMatrixAt(i, m);
  }
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}
