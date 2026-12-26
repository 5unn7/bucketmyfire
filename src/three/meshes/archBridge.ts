import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { BRIDGE } from '../config';
import type { FxLevel } from '../render/fxSettings';
import { dataTexture, mkRng, normalFromPaint } from './buildingKit';
import { archUnderside } from './bridges';

/**
 * An open-spandrel concrete deck arch, the 1930s kind Saskatoon is known for: two arch ribs spring from the banks,
 * arcaded walls carry the road above them, and nothing but a balustrade and four lamps stands over the deck.
 * The underside is `archUnderside`, the same curve `BridgeCollider` tests, so what you see is what you can hit.
 *
 * Local frame: +X across the river, +Z along the flow, y = 0 at the water. The lower walls run on into the bank.
 * One textured concrete draw call plus the lamp globes; `off` drops the texture and the fine railing.
 */

const TEX = 256;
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

type Tone = number | readonly [number, number, number];

class Concrete {
  private readonly parts: THREE.BufferGeometry[] = [];

  box(x: number, y: number, z: number, w: number, h: number, d: number, tone: Tone = 1): void {
    const g = new THREE.BoxGeometry(w, h, d, Math.ceil(w / 14), Math.ceil(h / 4), 1).toNonIndexed();
    g.translate(x, y + h / 2, z);
    this.add(g, tone);
  }

  /** A flat outline in the river's cross-section, `depth` thick and centred on `z`. */
  slab(shape: THREE.Shape, z: number, depth: number, tone: Tone = 1): void {
    const g = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 6 });
    g.translate(0, 0, z - depth / 2);
    this.add(g, tone);
  }

  /** Texture laid on in world units by facing; damp and dark toward the waterline. */
  private add(g: THREE.BufferGeometry, tone: Tone): void {
    const { position: p, normal: n, uv } = g.attributes;
    const col = new Float32Array(p.count * 3);
    const [r, gr, b] = typeof tone === 'number' ? [tone, tone * 0.985, tone * 0.95] : tone;
    for (let i = 0; i < p.count; i++) {
      const across = Math.abs(n.getX(i)) > 0.7 ? p.getZ(i) : p.getX(i);
      const up = Math.abs(n.getY(i)) > 0.7 ? p.getZ(i) : -p.getY(i); // image rows run downward
      uv.setXY(i, across / POUR, up / POUR);
      const damp = 0.6 + 0.4 * Math.min(1, Math.max(0, p.getY(i) / 7));
      col.set([r * damp, gr * damp, b * damp], i * 3);
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.parts.push(g);
  }

  build(textured: boolean): THREE.Mesh | null {
    const g = mergeGeometries(this.parts);
    this.parts.forEach((p) => p.dispose());
    if (!g) return null;
    const t = textured ? concreteTextures() : null;
    const skin = t ? { map: t.map, normalMap: t.normal, color: 0xcfc8b8 } : { color: 0x9c9688 };
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ ...skin, vertexColors: true, roughness: 0.93 }));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

const ASPHALT: Tone = [0.3, 0.3, 0.31];
const PAINT: Tone = [1.1, 0.85, 0.3];
const IRON: Tone = [0.12, 0.13, 0.13];
const SLAB = 0.7; // road slab thickness, part of BRIDGE.deckThickness
const RIB_Z = 2.05; // each arch rib's distance from the centreline
const RIB = 1.25; // rib thickness along the flow
const BAY = 3.6; // spacing of the arcade's columns
const PIER = 27.6; // centre of the heavy pier standing over each arch foot

export function createArchBridge(level: FxLevel): THREE.Object3D[] {
  const half = BRIDGE.span / 2;
  const foot = BRIDGE.archHalf;
  const top = BRIDGE.deckClearance + BRIDGE.deckThickness;
  const under = top - SLAB;
  const edge = BRIDGE.roadway / 2;
  const crown = BRIDGE.deckThickness - SLAB; // rib depth at mid-river, thickening toward the feet
  const ribTop = (x: number): number => archUnderside(x) + crown * (1 + 0.9 * (x / foot) ** 2);
  const c = new Concrete();

  // Arch ribs, standing slightly proud of the walls above them.
  const rib = new THREE.Shape();
  const N = level === 'off' ? 24 : 48;
  const at = (i: number): number => -foot + (2 * foot * i) / N;
  rib.moveTo(at(0), archUnderside(at(0)));
  for (let i = 1; i <= N; i++) rib.lineTo(at(i), archUnderside(at(i)));
  for (let i = N; i >= 0; i--) rib.lineTo(at(i), Math.min(under, ribTop(at(i))));
  for (const s of [1, -1]) c.slab(rib, s * RIB_Z, RIB, 1.04);

  // Arcaded walls: arched openings between slim columns, shrinking to solid wall at the crown.
  const wall = new THREE.Shape();
  wall.moveTo(-half, 2);
  wall.lineTo(-foot, 2);
  for (let i = 0; i <= N; i++) wall.lineTo(at(i), ribTop(at(i)) - 0.3 > under ? under : ribTop(at(i)) - 0.3);
  wall.lineTo(foot, 2);
  wall.lineTo(half, 2);
  wall.lineTo(half, under);
  wall.lineTo(-half, under);
  const w = BAY - 0.85; // clear width of an opening
  const spring = under - 0.55 - w / 2;
  const columns: number[] = [];
  for (const s of [1, -1]) {
    for (let k = 0.5; k * BAY < half - 1; k++) {
      const x = s * k * BAY;
      columns.push(x + (s * BAY) / 2);
      if (Math.abs(Math.abs(x) - PIER) < 1.5 + w / 2) continue;
      const [l, r] = [x - w / 2, x + w / 2];
      const low = (e: number): number => (Math.abs(e) < foot ? ribTop(e) + 0.25 : 3);
      if (Math.max(low(l), low(r)) > spring - 0.2) continue;
      const hole = new THREE.Path();
      hole.moveTo(l, low(l));
      hole.lineTo(r, low(r));
      hole.lineTo(r, spring);
      hole.absarc(x, spring, w / 2, 0, Math.PI, false);
      hole.lineTo(l, low(l));
      wall.holes.push(hole);
    }
  }
  for (const s of [1, -1]) c.slab(wall, s * RIB_Z, RIB - 0.35, 0.94);

  // Cross beams tie the two sides together under the road, and struts tie the ribs.
  for (const x of columns) {
    if (Math.abs(x) > half - 1) continue;
    c.box(x, under - 0.6, 0, 0.45, 0.6, RIB_Z * 2, 0.8);
    if (Math.abs(x) < foot - 2 && Math.abs(x) > 5) c.box(x, ribTop(x) - 0.9, 0, 0.7, 0.7, RIB_Z * 2, 0.85);
  }

  // Heavy piers over the arch feet, carried up past the road as lamp plinths.
  for (const s of [1, -1]) {
    c.box(s * PIER, -3, 0, 3.4, 9, BRIDGE.roadway - 0.2, 0.9);
    c.box(s * PIER, 6, 0, 2.6, under - 6, BRIDGE.roadway - 0.7, 1);
    for (const e of [1, -1]) {
      c.box(s * PIER, under - 1.2, e * (edge - 0.1), 2, 1.2, 0.9, 1.05);
      c.box(s * PIER, under, e * (edge + 0.1), 1.7, SLAB + 1.45, 0.8, 1.06);
      c.box(s * PIER, top + 1.45, e * (edge + 0.1), 1.95, 0.18, 1.05, 1.1);
    }
  }

  // Road: slab with a moulded edge, kerbs, asphalt and a broken centre line.
  c.box(0, under, 0, BRIDGE.span, SLAB - 0.06, BRIDGE.roadway, 0.96);
  c.box(0, top - 0.06, 0, BRIDGE.span, 0.07, BRIDGE.roadway - 1.3, ASPHALT);
  for (let x = -half + 2; x < half - 2; x += 4) c.box(x, top + 0.005, 0, 1.8, 0.02, 0.14, PAINT);
  for (const s of [1, -1]) {
    c.box(0, top - 0.32, s * (edge + 0.12), BRIDGE.span, 0.32, 0.36, 1.08);
    c.box(0, top - 0.06, s * (edge - 0.42), BRIDGE.span, 0.24, 0.5, 1);
    if (level !== 'off') for (let x = -half + 0.9; x < half; x += BAY / 2) c.box(x, under - 0.4, s * (edge - 0.28), 0.28, 0.42, 0.6, 0.9);
    railing(c, s * edge, top, level);
  }
  const concrete = c.build(level !== 'off');
  if (!concrete) return [];
  return level === 'off' ? [concrete] : [concrete, lamps(edge, top)];
}

/** Concrete balustrade: posts, a base and a top rail, with turned balusters between them on `high`. */
function railing(c: Concrete, z: number, top: number, level: FxLevel): void {
  const half = BRIDGE.span / 2;
  const h = BRIDGE.railHeight;
  if (level === 'off') return c.box(0, top, z, BRIDGE.span, h, 0.22, 1.02);
  c.box(0, top + 0.1, z, BRIDGE.span, 0.16, 0.26, 1.02);
  c.box(0, top + h - 0.2, z, BRIDGE.span, 0.2, 0.34, 1.1);
  const step = level === 'high' ? 0.45 : 0.9;
  for (let i = 0; i <= Math.round(BRIDGE.span / 0.9 / 4); i++) c.box(-half + i * 3.6, top, z, 0.4, h + 0.06, 0.4, 1.06);
  for (let x = -half + step; x < half; x += step) c.box(x, top + 0.2, z, 0.16, h - 0.35, 0.14, 0.98);
}

/** Four low globes on the pier plinths, warm at any hour. */
function lamps(edge: number, top: number): THREE.Mesh {
  const parts: THREE.BufferGeometry[] = [];
  const paint = (g: THREE.BufferGeometry, tone: readonly number[]): void => {
    const col = new Float32Array(g.attributes.position.count * 3);
    for (let i = 0; i < col.length; i++) col[i] = tone[i % 3];
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    parts.push(g);
  };
  for (const s of [1, -1]) for (const e of [1, -1]) {
    const [x, z] = [s * PIER, e * (edge + 0.1)];
    paint(new THREE.CylinderGeometry(0.07, 0.12, 1.5, 8).translate(x, top + 2.35, z), IRON as readonly number[]);
    paint(new THREE.SphereGeometry(0.3, 12, 8).translate(x, top + 3.3, z), [1.0, 0.82, 0.5]);
  }
  const mesh = new THREE.Mesh(mergeGeometries(parts), new THREE.MeshBasicMaterial({ vertexColors: true }));
  parts.forEach((p) => p.dispose());
  return mesh;
}
