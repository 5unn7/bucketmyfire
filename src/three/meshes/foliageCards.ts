import * as THREE from 'three';
import { TREE_CARDS } from '../config';
import { applyBark, CANOPY_APEX, COLLIDE_RADIUS, coniferTrunk, type TreeSpecies } from './trees';
import { speciesRng } from './treeSpecies';

/**
 * Card foliage: the standard way games draw real-looking trees. Each branch is a flat alpha-tested card
 * carrying a painted spray of needles or leaves, set around the trunk like the real thing, with normals bent
 * outward so the crown is lit as one soft volume. Past the LOD distance a tree becomes three crossed cards
 * carrying a picture of the whole tree.
 *
 * The pictures are painted once at load (no downloads). Trees keep the size, apex and collision radius of
 * the solid cone trees they replace, so nothing about flying near them changes.
 *
 * Atlas layout: left half = one branch (trunk end at u=0), right half = the whole tree (base at v=1).
 */
export type TreeLevel = 'low' | 'high';

const ATLAS_W = 1024;
const ATLAS_H = 512;
const atlases = new Map<string, THREE.Texture>();

type Ctx = CanvasRenderingContext2D;

/** Paint an atlas once and keep it for the life of the page. Null when there is no 2D canvas. */
function atlas(kind: 'spruce' | 'birch'): THREE.Texture | null {
  const hit = atlases.get(kind);
  if (hit) return hit;
  const canvas = document.createElement('canvas');
  canvas.width = ATLAS_W;
  canvas.height = ATLAS_H;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) return null;
  const rnd = speciesRng(kind === 'spruce' ? 0x51ce : 0xb12c);
  c.lineCap = 'round';
  if (kind === 'spruce') {
    spruceBranch(c, 8, 256, 490, 150, rnd, 1);
    spruceTree(c, 768, rnd);
  } else {
    leafCluster(c, 256, 256, 235, 1500, rnd);
    birchTree(c, 768, rnd);
  }

  // Transparent texels carry the average leaf colour, otherwise mipmaps pull a black fringe into every edge.
  const img = c.getImageData(0, 0, ATLAS_W, ATLAS_H).data;
  const sum = [0, 0, 0];
  let n = 0;
  for (let i = 0; i < img.length; i += 4) {
    if (img[i + 3] < 200) continue;
    for (let k = 0; k < 3; k++) sum[k] += img[i + k];
    n++;
  }
  for (let i = 0; i < img.length; i += 4) {
    if (img[i + 3] > 8) continue;
    for (let k = 0; k < 3; k++) img[i + k] = sum[k] / Math.max(1, n);
  }
  const tex = new THREE.DataTexture(new Uint8Array(img.buffer), ATLAS_W, ATLAS_H, THREE.RGBAFormat, THREE.UnsignedByteType);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  tex.userData.shared = true;
  atlases.set(kind, tex);
  return tex;
}

/** Greenish-white greys: the biome tint on each tree multiplies in the real colour. */
const needle = (light: number): string => `rgb(${(light * 205) | 0},${(light * 222) | 0},${(light * 160) | 0})`;

/** A flat spruce spray growing toward +x from (x, y): twigs off a stem, needles off every twig. */
function spruceBranch(c: Ctx, x: number, y: number, len: number, half: number, rnd: () => number, detail: number): void {
  const twig = (x0: number, y0: number, ang: number, l: number, bright: number): void => {
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    c.strokeStyle = 'rgb(96,78,58)';
    c.lineWidth = Math.max(1, l * 0.025);
    c.beginPath();
    c.moveTo(x0, y0);
    c.lineTo(x0 + ca * l, y0 + sa * l);
    c.stroke();
    const steps = Math.ceil((l / 2.2) * detail);
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const nl = (15 - 7 * t) * (0.7 + 0.5 * rnd());
      for (const side of [-1, 1]) {
        const a = ang + side * (0.55 + 0.5 * rnd());
        c.strokeStyle = needle(bright * (0.55 + 0.35 * t + 0.3 * rnd()));
        c.lineWidth = 2.1;
        c.beginPath();
        c.moveTo(x0 + ca * l * t, y0 + sa * l * t);
        c.lineTo(x0 + ca * l * t + Math.cos(a) * nl, y0 + sa * l * t + Math.sin(a) * nl);
        c.stroke();
      }
    }
  };
  const twigs = 17;
  for (let i = 0; i < twigs; i++) {
    const t = 0.05 + (0.9 * i) / twigs;
    const w = half * Math.pow(Math.sin(Math.PI * Math.min(1, 0.22 + t * 0.78)), 0.75) * (0.75 + 0.35 * rnd());
    for (const side of [-1, 1]) twig(x + len * t, y, side * (0.75 + 0.25 * rnd()), Math.min(w * 1.25, len * (1 - t) + 30), 0.72 + 0.3 * t);
  }
  twig(x, y, 0, len * 0.97, 1);
}

/** Whole spruce, seen from the side: ragged drooping boughs, darker inside, gaps showing sky. */
function spruceTree(c: Ctx, cx: number, rnd: () => number): void {
  c.strokeStyle = 'rgb(88,72,56)';
  c.lineWidth = 9;
  c.beginPath();
  c.moveTo(cx, ATLAS_H);
  c.lineTo(cx, 30);
  c.stroke();
  const rows = 34;
  for (let i = 0; i < rows; i++) {
    const t = i / (rows - 1); // 0 bottom → 1 top; painted bottom up so upper boughs overlap lower ones
    const y = 455 - t * 435;
    const reach = (190 * Math.pow(1 - t, 0.8) + 7) * (0.72 + 0.4 * rnd());
    for (let k = 0; k < 7; k++) {
      const dir = -1 + (2 * k) / 6 + (rnd() - 0.5) * 0.25; // toward the viewer in the middle, sideways at the ends
      const l = reach * (0.35 + 0.65 * Math.abs(dir));
      const droop = 0.3 + 0.35 * rnd() + (1 - Math.abs(dir)) * 0.7;
      const ex = cx + dir * reach;
      const ey = y + l * droop;
      const n = Math.ceil(l / 2.4) + 5;
      for (let q = 0; q < n; q++) {
        const s = q / n;
        const px = cx + (ex - cx) * s;
        const py = y + (ey - y) * s * s;
        for (let m = 0; m < 3; m++) {
          const a = Math.PI / 2 + dir * 0.7 * (0.4 - rnd()) + (rnd() - 0.5) * 1.7;
          const nl = 6 + 7 * rnd();
          c.strokeStyle = needle((0.4 + 0.5 * s + 0.12 * t) * (0.7 + 0.5 * rnd()));
          c.lineWidth = 1.8;
          c.beginPath();
          c.moveTo(px, py);
          c.lineTo(px + Math.cos(a) * nl, py + Math.sin(a) * nl);
          c.stroke();
        }
      }
    }
  }
}

function leaf(c: Ctx, x: number, y: number, r: number, light: number, rnd: () => number): void {
  c.fillStyle = `rgb(${(light * 232) | 0},${(light * 226) | 0},${(light * 168) | 0})`;
  c.beginPath();
  c.ellipse(x, y, r, r * (0.45 + 0.4 * rnd()), rnd() * Math.PI, 0, Math.PI * 2);
  c.fill();
}

function leafCluster(c: Ctx, cx: number, cy: number, r: number, count: number, rnd: () => number): void {
  c.strokeStyle = 'rgb(120,108,92)';
  for (let i = 0; i < 9; i++) {
    const a = rnd() * Math.PI * 2;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(cx, cy);
    c.lineTo(cx + Math.cos(a) * r * 0.8, cy + Math.sin(a) * r * 0.8);
    c.stroke();
  }
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd()) * (0.8 + 0.2 * Math.sin(a * 5 + 1));
    leaf(c, cx + Math.cos(a) * d * r, cy + Math.sin(a) * d * r, 8 + 6 * rnd(), 0.5 + 0.35 * (i / count) + 0.25 * rnd(), rnd);
  }
}

function birchTree(c: Ctx, cx: number, rnd: () => number): void {
  c.strokeStyle = 'rgb(214,208,196)';
  c.lineWidth = 11;
  c.beginPath();
  c.moveTo(cx, ATLAS_H);
  c.lineTo(cx + 6, 120);
  c.stroke();
  for (let k = 0; k < 36; k++) {
    // Clumps fill an upright egg-shaped crown, lower and inner ones darker.
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd());
    const px = cx + Math.cos(a) * d * 130;
    const py = 200 + Math.sin(a) * d * 150;
    const base = 0.46 + 0.4 * (1 - (py - 50) / 260);
    for (let i = 0; i < 95; i++) {
      const b = rnd() * Math.PI * 2;
      const e = Math.sqrt(rnd()) * 42;
      leaf(c, px + Math.cos(b) * e, py + Math.sin(b) * e, 4 + 3 * rnd(), base + 0.28 * rnd() - 0.12 * Math.sin(b), rnd);
    }
  }
}

// --- Geometry ---------------------------------------------------------------------------

class CardBuilder {
  private readonly pos: number[] = [];
  private readonly nrm: number[] = [];
  private readonly uv: number[] = [];
  private readonly col: number[] = [];
  private readonly idx: number[] = [];

  /** `focus` = height the outward normals radiate from, `shades` = brightness at the (u0, u1) ends. */
  quad(corners: THREE.Vector3[], uvs: [number, number][], focus: number, shades: number[]): void {
    const o = this.pos.length / 3;
    corners.forEach((p, i) => {
      this.pos.push(p.x, p.y, p.z);
      const n = new THREE.Vector3(p.x, (p.y - focus) * 0.55 + 0.45, p.z).normalize();
      this.nrm.push(n.x, n.y, n.z);
      this.uv.push(uvs[i][0], uvs[i][1]);
      this.col.push(shades[i], shades[i], shades[i]);
    });
    this.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }

  /** Upright cards crossed on the trunk axis, carrying the whole-tree picture. */
  crossed(count: number, halfW: number, height: number, shade: number, turn = 0): void {
    for (let i = 0; i < count; i++) {
      const a = turn + (i * Math.PI) / count;
      const x = Math.cos(a) * halfW;
      const z = Math.sin(a) * halfW;
      this.quad(
        [new THREE.Vector3(-x, 0, -z), new THREE.Vector3(x, 0, z), new THREE.Vector3(x, height, z), new THREE.Vector3(-x, height, -z)],
        [[0.5, 1], [1, 1], [1, 0], [0.5, 0]],
        height * 0.35,
        [shade * 0.6, shade * 0.6, shade * 1.1, shade * 1.1],
      );
    }
  }

  build(): THREE.BufferGeometry {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    return g;
  }
}

function spruceCrown(level: TreeLevel): THREE.BufferGeometry {
  const { tiers, perTier } = TREE_CARDS[level];
  const rnd = speciesRng(0x77a1);
  const b = new CardBuilder();
  b.crossed(2, TREE_CARDS.spruceRadius * 0.95, CANOPY_APEX, 0.62, 0.4); // darker core, seen through the gaps
  const out = new THREE.Vector3();
  const side = new THREE.Vector3();
  for (let t = 0; t < tiers; t++) {
    const f = t / (tiers - 1);
    const y = 1.05 + f * (CANOPY_APEX - 1.55);
    const len = TREE_CARDS.spruceRadius * Math.pow(1 - f, 0.8) + 0.24;
    const n = Math.max(3, Math.round(perTier * (1 - 0.35 * f)));
    for (let k = 0; k < n; k++) {
      const a = t * 2.4 + (k / n) * Math.PI * 2 + (rnd() - 0.5) * 0.5;
      const l = len * (0.82 + 0.32 * rnd());
      const droop = 0.22 + 0.3 * (1 - f) + 0.15 * rnd();
      const roll = (rnd() - 0.5) * 1.1; // tilt each card so none is ever edge-on from every side
      out.set(Math.cos(a), -droop, Math.sin(a));
      side.set(-Math.sin(a) * Math.cos(roll), Math.sin(roll), Math.cos(a) * Math.cos(roll)).multiplyScalar(Math.max(0.24, l * 0.48));
      const root = new THREE.Vector3(0, y + 0.12, 0);
      const tip = root.clone().addScaledVector(out, l);
      const lift = 0.7 + 0.45 * f;
      b.quad(
        [root.clone().sub(side), root.clone().add(side), tip.clone().add(side), tip.clone().sub(side)],
        [[0, 0.17], [0, 0.83], [0.5, 0.83], [0.5, 0.17]],
        y - 0.5,
        [0.42 * lift, 0.42 * lift, 1.12 * lift, 1.12 * lift],
      );
    }
  }
  return b.build();
}

function birchCrown(level: TreeLevel, apex: number): THREE.BufferGeometry {
  const rnd = speciesRng(0x3b1d);
  const b = new CardBuilder();
  const count = TREE_CARDS[level].leafCards;
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  const n = new THREE.Vector3();
  for (let i = 0; i < count; i++) {
    // Even spread over an egg-shaped crown (golden-angle spiral).
    const h = 1 - (2 * (i + 0.5)) / count;
    const ring = Math.sqrt(1 - h * h);
    const a = i * 2.39996;
    const p = new THREE.Vector3(Math.cos(a) * ring * 0.95 * (1 - 0.3 * h), apex * 0.6 + h * apex * 0.31, Math.sin(a) * ring * 0.95 * (1 - 0.3 * h));
    n.set(rnd() - 0.5, rnd() - 0.3, rnd() - 0.5).normalize();
    u.crossVectors(n, Math.abs(n.y) < 0.9 ? THREE.Object3D.DEFAULT_UP : new THREE.Vector3(1, 0, 0)).normalize();
    v.crossVectors(n, u);
    const s = 0.7 + 0.3 * rnd();
    u.multiplyScalar(s);
    v.multiplyScalar(s);
    const lo = 0.62 + 0.2 * h;
    b.quad(
      [p.clone().sub(u).sub(v), p.clone().add(u).sub(v), p.clone().add(u).add(v), p.clone().sub(u).add(v)],
      [[0, 1], [0.5, 1], [0.5, 0], [0, 0]],
      apex * 0.55,
      [lo, lo, lo + 0.3, lo + 0.3],
    );
  }
  return b.build();
}

function cardMaterial(map: THREE.Texture, level: TreeLevel, color: number): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({
    map,
    color,
    vertexColors: true,
    roughness: 0.85,
    alphaTest: 0.42,
    side: THREE.DoubleSide,
    alphaToCoverage: level === 'high', // smooth needle edges wherever the frame is multisampled
  });
  m.userData.cards = true; // applyFoliageSway adds the card lighting for these
  return m;
}

/** Card spruce with the cone tree's exact size and collision, or undefined to keep the cones. */
export function spruceSpecies(level: TreeLevel): TreeSpecies | undefined {
  const map = atlas('spruce');
  if (!map) return undefined;
  const lod = new CardBuilder();
  lod.crossed(3, TREE_CARDS.spruceRadius * 1.02, CANOPY_APEX, 0.95);
  const trunk = coniferTrunk();
  applyBark(trunk.mat);
  return {
    trunkGeo: trunk.geo,
    trunkMat: trunk.mat,
    foliageGeo: spruceCrown(level),
    foliageLodGeo: lod.build(),
    foliageMat: cardMaterial(map, level, TREE_CARDS.spruceColor),
    apex: CANOPY_APEX,
    collideRadius: COLLIDE_RADIUS,
    lodDist: TREE_CARDS[level].lodDist,
  };
}

/** Swap the crown of the solid birch for leaf cards; trunk and size stay. */
export function leafyBirch(base: TreeSpecies, level: TreeLevel): TreeSpecies {
  const map = atlas('birch');
  if (!map) return base;
  const lod = new CardBuilder();
  lod.crossed(3, base.apex * 0.5, base.apex, 0.95);
  base.foliageGeo.dispose();
  base.foliageLodGeo.dispose();
  base.foliageMat.dispose();
  return { ...base, lodDist: TREE_CARDS[level].lodDist, foliageGeo: birchCrown(level, base.apex), foliageLodGeo: lod.build(), foliageMat: cardMaterial(map, level, TREE_CARDS.birchColor) };
}
