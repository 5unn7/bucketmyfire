import * as THREE from 'three';

/**
 * Building kit: real-looking buildings from ONE painted trim sheet.
 *
 * A trim sheet is the standard way games texture architecture: horizontal strips (log, clapboard, shingle,
 * brick…) that repeat sideways, so every wall, roof and post in the world shares one texture and one material.
 * `BuildingKit` assembles faces that point at a strip, then merges everything into two meshes: the body, and
 * the glass (its own material, so windows can reflect the sky and some can be lit from inside).
 *
 * The sheet is painted once at load; its normal map is derived from the paint (dark grooves = deep).
 */

const SHEET = 1024;
const ROW_PX = 128;
const PAD_PX = 5; // keeps mipmaps from bleeding a neighbouring strip in

/** Strips, top to bottom. `u`/`v` = world units one repeat covers. Greys: each face's colour multiplies in. */
const ROWS = {
  log: { row: 0, u: 4, v: 0.5 },
  clapboard: { row: 1, u: 5, v: 1.1 },
  ribbed: { row: 2, u: 6, v: 1.6 },
  shingle: { row: 3, u: 4, v: 1.0 },
  seam: { row: 4, u: 5, v: 1.6 },
  concrete: { row: 5, u: 5, v: 1.2 },
  brick: { row: 6, u: 1.9, v: 0.54 },
} as const;
export type Strip = keyof typeof ROWS;

/** One-off cells in the bottom strip: [x, width] in eighths of the sheet. */
const CELLS = { windowDark: [0, 1], windowLit: [1, 1], door: [2, 1], steelDoor: [3, 1], bayDoor: [4, 2], plank: [6, 2] } as const;
export type Cell = keyof typeof CELLS;

let sheet: { map: THREE.Texture; normal: THREE.Texture } | null = null;

export function mkRng(seed: number): () => number {
  let a = (seed | 0) + 0x6d2b79f5;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Ctx = CanvasRenderingContext2D;
const grey = (v: number, a = 1): string => `rgba(${v | 0},${v | 0},${v | 0},${a})`;

/** Streaks along x that wrap at the sheet edge (strips repeat sideways). */
function streaks(c: Ctx, y: number, h: number, n: number, lo: number, hi: number, rnd: () => number, alpha = 0.35): void {
  for (let i = 0; i < n; i++) {
    const x = rnd() * SHEET;
    const l = 40 + rnd() * 260;
    c.fillStyle = grey(lo + (hi - lo) * rnd(), alpha * rnd());
    const yy = y + rnd() * h;
    c.fillRect(x, yy, l, 1 + rnd());
    c.fillRect(x - SHEET, yy, l, 1 + rnd());
  }
}

function speckle(c: Ctx, y: number, h: number, n: number, lo: number, hi: number, rnd: () => number): void {
  for (let i = 0; i < n; i++) {
    c.fillStyle = grey(lo + (hi - lo) * rnd(), 0.45);
    const s = 1 + rnd() * 2.5;
    c.fillRect(rnd() * SHEET, y + rnd() * h, s, s);
  }
}

function paintSheet(c: Ctx): void {
  const rnd = mkRng(0x7a11);
  const top = (r: Strip): number => ROWS[r].row * ROW_PX;
  let y = top('log');
  c.fillStyle = grey(190);
  c.fillRect(0, y, SHEET, ROW_PX);
  streaks(c, y, ROW_PX, 900, 70, 250, rnd, 0.6);
  for (let i = 0; i < 26; i++) {
    // knots + drying checks
    const x = rnd() * SHEET;
    const yy = y + 12 + rnd() * 100;
    c.fillStyle = grey(75, 0.8);
    c.beginPath();
    c.ellipse(x, yy, 7 + rnd() * 6, 4 + rnd() * 3, 0, 0, 7);
    c.fill();
    c.fillRect(rnd() * SHEET, y + rnd() * ROW_PX, 60 + rnd() * 180, 2);
  }

  y = top('clapboard');
  for (let b = 0; b < 8; b++) {
    const g = c.createLinearGradient(0, y + b * 16, 0, y + b * 16 + 16);
    g.addColorStop(0, grey(196));
    g.addColorStop(0.78, grey(240));
    g.addColorStop(0.8, grey(105));
    g.addColorStop(1, grey(80));
    c.fillStyle = g;
    c.fillRect(0, y + b * 16, SHEET, 16);
    for (let k = 0; k < 3; k++) {
      c.fillStyle = grey(120);
      c.fillRect(rnd() * SHEET, y + b * 16, 2, 13);
    }
  }
  streaks(c, y, ROW_PX, 260, 120, 255, rnd, 0.3);

  for (const r of ['ribbed', 'seam'] as const) {
    y = top(r);
    c.fillStyle = grey(212);
    c.fillRect(0, y, SHEET, ROW_PX);
    const pitch = r === 'ribbed' ? 32 : 64;
    for (let x = 0; x < SHEET; x += pitch) {
      const w = r === 'ribbed' ? 10 : 7;
      c.fillStyle = grey(110);
      c.fillRect(x, y, 2, ROW_PX);
      c.fillStyle = grey(250);
      c.fillRect(x + 2, y, w - 4, ROW_PX);
      c.fillStyle = grey(110);
      c.fillRect(x + w - 2, y, 2, ROW_PX);
    }
    for (let i = 0; i < 150; i++) {
      // run-off stains
      c.fillStyle = `rgba(120,88,62,${0.12 * rnd()})`;
      c.fillRect(rnd() * SHEET, y, 2 + rnd() * 9, ROW_PX);
    }
    speckle(c, y, ROW_PX, 500, 120, 250, rnd);
  }

  y = top('shingle');
  c.fillStyle = grey(70);
  c.fillRect(0, y, SHEET, ROW_PX);
  for (let r = 0; r < 8; r++) {
    for (let k = 0; k < 32; k++) {
      const v = 135 + rnd() * 105;
      const x = k * 32 + (r % 2) * 16;
      const g = c.createLinearGradient(0, y + r * 16, 0, y + r * 16 + 15);
      g.addColorStop(0, grey(v * 0.72));
      g.addColorStop(1, grey(v));
      c.fillStyle = g;
      c.fillRect(x, y + r * 16, 30, 14);
      if (x + 30 > SHEET) c.fillRect(x - SHEET, y + r * 16, 30, 14);
    }
  }
  speckle(c, y, ROW_PX, 2600, 60, 235, rnd);

  y = top('concrete');
  c.fillStyle = grey(196);
  c.fillRect(0, y, SHEET, ROW_PX);
  speckle(c, y, ROW_PX, 3500, 130, 240, rnd);
  for (let i = 0; i < 60; i++) {
    c.fillStyle = grey(95, 0.1 * rnd());
    c.fillRect(rnd() * SHEET, y, 6 + rnd() * 26, ROW_PX);
  }

  y = top('brick');
  c.fillStyle = grey(150);
  c.fillRect(0, y, SHEET, ROW_PX);
  for (let r = 0; r < 8; r++) {
    for (let k = 0; k < 16; k++) {
      const x = k * 64 + (r % 2) * 32;
      c.fillStyle = grey(170 + rnd() * 75);
      c.fillRect(x, y + r * 16, 61, 13);
      if (x + 61 > SHEET) c.fillRect(x - SHEET, y + r * 16, 61, 13);
    }
  }
  speckle(c, y, ROW_PX, 1600, 100, 245, rnd);

  // --- Cells ---
  y = 7 * ROW_PX;
  const cx = (n: Cell): number => CELLS[n][0] * ROW_PX;
  for (const lit of [false, true]) {
    const x = cx(lit ? 'windowLit' : 'windowDark');
    const g = c.createLinearGradient(x, y, x, y + ROW_PX);
    if (lit) {
      g.addColorStop(0, 'rgb(255,214,140)');
      g.addColorStop(1, 'rgb(206,128,58)');
    } else {
      g.addColorStop(0, 'rgb(52,62,72)');
      g.addColorStop(1, 'rgb(17,20,24)');
    }
    c.fillStyle = g;
    c.fillRect(x, y, ROW_PX, ROW_PX);
    // Curtains, then the mullions.
    c.fillStyle = lit ? 'rgba(150,84,40,0.75)' : 'rgba(96,98,96,0.35)';
    c.fillRect(x, y, 26, ROW_PX);
    c.fillRect(x + ROW_PX - 26, y, 26, ROW_PX);
    c.fillStyle = lit ? 'rgb(96,66,42)' : 'rgb(150,148,140)';
    c.fillRect(x + 60, y, 8, ROW_PX);
    c.fillRect(x, y + 58, ROW_PX, 8);
  }
  let x = cx('door');
  c.fillStyle = grey(205);
  c.fillRect(x, y, ROW_PX, ROW_PX);
  for (const [px, py] of [[14, 10], [70, 10], [14, 70], [70, 70]]) {
    c.fillStyle = grey(110);
    c.fillRect(x + px, y + py, 44, 48);
    c.fillStyle = grey(225);
    c.fillRect(x + px + 5, y + py + 5, 34, 38);
  }
  c.fillStyle = 'rgb(225,190,90)';
  c.fillRect(x + 112, y + 60, 8, 8);
  x = cx('steelDoor');
  c.fillStyle = grey(210);
  c.fillRect(x, y, ROW_PX, ROW_PX);
  c.fillStyle = 'rgb(30,36,42)';
  c.fillRect(x + 36, y + 16, 56, 34);
  c.fillStyle = grey(60);
  c.fillRect(x + 104, y + 64, 14, 6);
  x = cx('bayDoor');
  for (let r = 0; r < 5; r++) {
    c.fillStyle = grey(212 - 8 * (r % 2));
    c.fillRect(x, y + r * 25.6, 2 * ROW_PX, 25);
    c.fillStyle = grey(95);
    c.fillRect(x, y + r * 25.6 + 23, 2 * ROW_PX, 3);
    if (r === 1)
      for (let k = 0; k < 4; k++) {
        c.fillStyle = 'rgb(36,44,52)';
        c.fillRect(x + 12 + k * 62, y + 30, 46, 15);
      }
  }
  x = cx('plank');
  for (let r = 0; r < 4; r++) {
    c.fillStyle = grey(165 + rnd() * 65);
    c.fillRect(x, y + r * 32, 2 * ROW_PX, 30);
    c.fillStyle = grey(70);
    c.fillRect(x, y + r * 32 + 30, 2 * ROW_PX, 2);
    for (let k = 0; k < 40; k++) {
      c.fillStyle = grey(90 + rnd() * 140, 0.3);
      c.fillRect(x + rnd() * 220, y + r * 32 + rnd() * 29, 20 + rnd() * 16, 1.5);
    }
  }
}

function sheetTextures(): { map: THREE.Texture; normal: THREE.Texture } | null {
  if (sheet) return sheet;
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = SHEET;
  const c = canvas.getContext('2d', { willReadFrequently: true });
  if (!c) return null;
  paintSheet(c);
  const img = c.getImageData(0, 0, SHEET, SHEET).data;
  sheet = { map: dataTexture(new Uint8Array(img.buffer), SHEET, true), normal: normalFromPaint(img, SHEET, 1.6) };
  return sheet;
}

export function dataTexture(data: Uint8Array, size: number, srgb: boolean): THREE.DataTexture {
  const t = new THREE.DataTexture(data, size, size, THREE.RGBAFormat, THREE.UnsignedByteType);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = 8;
  t.needsUpdate = true;
  t.userData.shared = true;
  return t;
}

/** Relief from the paint itself: bright = proud, dark = groove. Row 0 is v = 0, so +v runs down the image. */
export function normalFromPaint(img: Uint8ClampedArray, size: number, strength: number): THREE.DataTexture {
  const out = new Uint8Array(size * size * 4);
  const lum = (x: number, y: number): number => {
    const i = (Math.min(size - 1, Math.max(0, y)) * size + ((x + size) % size)) * 4;
    return (img[i] * 0.3 + img[i + 1] * 0.59 + img[i + 2] * 0.11) / 255;
  };
  for (let y = 0, i = 0; y < size; y++) {
    for (let x = 0; x < size; x++, i += 4) {
      const dx = (lum(x - 1, y) - lum(x + 1, y)) * strength;
      const dy = (lum(x, y - 1) - lum(x, y + 1)) * strength;
      const k = 127.5 / Math.hypot(dx, dy, 1);
      out[i] = 127.5 + dx * k;
      out[i + 1] = 127.5 + dy * k;
      out[i + 2] = 127.5 + k;
      out[i + 3] = 255;
    }
  }
  return dataTexture(out, size, false);
}

export interface BuildingMaterials {
  body: THREE.MeshStandardMaterial;
  glass: THREE.MeshStandardMaterial;
}

/** A fresh pair (defended buildings char on their own) over the shared textures. Null without a 2D canvas. */
export function buildingMaterials(): BuildingMaterials | null {
  const t = sheetTextures();
  if (!t) return null;
  return {
    body: new THREE.MeshStandardMaterial({ map: t.map, normalMap: t.normal, vertexColors: true, roughness: 0.86, metalness: 0 }),
    glass: new THREE.MeshStandardMaterial({ map: t.map, emissiveMap: t.map, emissive: 0xffffff, emissiveIntensity: 0.55, roughness: 0.14, metalness: 0.1 }),
  };
}

type V3 = readonly [number, number, number];

class Buffer {
  readonly pos: number[] = [];
  readonly nrm: number[] = [];
  readonly uv: number[] = [];
  readonly col: number[] = [];
  readonly idx: number[] = [];

  build(material: THREE.Material): THREE.Mesh | null {
    if (!this.idx.length) return null;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nrm, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.setIndex(this.idx);
    const m = new THREE.Mesh(g, material);
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  }
}

export class BuildingKit {
  private readonly body = new Buffer();
  private readonly glass = new Buffer();
  private ox = 0;
  private oy = 0;
  private oz = 0;
  private cos = 1;
  private sin = 0;
  private k = 1;

  /** Everything added next is placed at (x, y, z), turned by `yaw` and enlarged by `scale`. */
  at(x: number, y: number, z: number, yaw = 0, scale = 1): this {
    this.k = scale;
    this.ox = x;
    this.oy = y;
    this.oz = z;
    this.cos = Math.cos(yaw);
    this.sin = Math.sin(yaw);
    return this;
  }

  /** Corners counter-clockwise seen from outside, starting bottom-left. */
  private quad(p: readonly [V3, V3, V3, V3], uv: readonly [number, number][], color: THREE.Color, buf = this.body, normals?: readonly V3[]): void {
    const o = buf.pos.length / 3;
    const [a, b, , d] = p;
    const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const c = p[2];
    // Diagonal × edge stays valid when the quad has collapsed to a triangle.
    const e2 = [c[0] - a[0] + d[0] - a[0], c[1] - a[1] + d[1] - a[1], c[2] - a[2] + d[2] - a[2]];
    const n = [e1[1] * e2[2] - e1[2] * e2[1], e1[2] * e2[0] - e1[0] * e2[2], e1[0] * e2[1] - e1[1] * e2[0]];
    const l = Math.hypot(n[0], n[1], n[2]) || 1;
    for (let i = 0; i < 4; i++) {
      const x = p[i][0] * this.k;
      const y = p[i][1] * this.k;
      const z = p[i][2] * this.k;
      const [nx, ny, nz] = normals ? normals[i] : [n[0] / l, n[1] / l, n[2] / l];
      buf.pos.push(this.ox + x * this.cos + z * this.sin, this.oy + y, this.oz - x * this.sin + z * this.cos);
      buf.nrm.push(nx * this.cos + nz * this.sin, ny, -nx * this.sin + nz * this.cos);
      buf.uv.push(uv[i][0], uv[i][1]);
      buf.col.push(color.r, color.g, color.b);
    }
    buf.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }

  /**
   * A flat face from `a` (bottom-left) along `right` and `up`, tiled with a strip. The top edge may be inset
   * at either end (`l`, `r` as fractions of the width), which makes gables and hips.
   */
  face(a: V3, right: V3, up: V3, strip: Strip, color: THREE.Color, l = 0, r = 0): void {
    const s = ROWS[strip];
    const w = Math.hypot(...right);
    const h = Math.hypot(...up);
    const v0 = (s.row * ROW_PX + PAD_PX) / SHEET;
    const v1 = ((s.row + 1) * ROW_PX - PAD_PX) / SHEET;
    const shift = (Math.abs(a[0] * 0.37 + a[1] * 0.71 + a[2] * 0.53) * 1.7) % 1; // neighbouring walls don't line up
    const point = (u: number, v: number): V3 => [a[0] + right[0] * u + up[0] * v, a[1] + right[1] * u + up[1] * v, a[2] + right[2] * u + up[2] * v];
    for (let y = 0; y < h - 1e-4; y += s.v) {
      const t0 = y / h;
      const t1 = Math.min(1, (y + s.v) / h);
      const cut = v1 - (v1 - v0) * (((t1 - t0) * h) / s.v); // image rows run downward: wall bottom = strip bottom
      const [l0, l1, r0, r1] = [l * t0, l * t1, 1 - r * t0, 1 - r * t1];
      const u = (f: number): number => shift + (f * w) / s.u;
      this.quad([point(l0, t0), point(r0, t0), point(r1, t1), point(l1, t1)], [[u(l0), v1], [u(r0), v1], [u(r1), cut], [u(l1), cut]], color);
    }
  }

  /** One picture (window, door…) filling the whole face. */
  cell(a: V3, right: V3, up: V3, cell: Cell, color: THREE.Color): void {
    const [x, n] = CELLS[cell];
    const u0 = (x * ROW_PX + 2) / SHEET;
    const u1 = ((x + n) * ROW_PX - 2) / SHEET;
    const v0 = (7 * ROW_PX + 2) / SHEET;
    const v1 = 1 - 2 / SHEET;
    const p = (u: number, v: number): V3 => [a[0] + right[0] * u + up[0] * v, a[1] + right[1] * u + up[1] * v, a[2] + right[2] * u + up[2] * v];
    this.quad([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], [[u0, v1], [u1, v1], [u1, v0], [u0, v0]], color, cell.startsWith('window') ? this.glass : this.body);
  }

  /** Box centred on (x, z) with its underside at `y`. */
  box(x: number, y: number, z: number, w: number, h: number, d: number, strip: Strip, color: THREE.Color, top: Strip = strip): void {
    const X = w / 2;
    const Z = d / 2;
    this.face([x - X, y, z + Z], [w, 0, 0], [0, h, 0], strip, color);
    this.face([x + X, y, z - Z], [-w, 0, 0], [0, h, 0], strip, color);
    this.face([x + X, y, z + Z], [0, 0, -d], [0, h, 0], strip, color);
    this.face([x - X, y, z - Z], [0, 0, d], [0, h, 0], strip, color);
    this.face([x - X, y + h, z + Z], [w, 0, 0], [0, 0, -d], top, color);
    this.face([x - X, y, z - Z], [w, 0, 0], [0, 0, d], strip, color);
  }

  /** Round bar from `a` along x, y or z. */
  bar(a: V3, axis: 0 | 1 | 2, len: number, r: number, strip: Strip, color: THREE.Color, sides = 8, r2 = r): void {
    const s = ROWS[strip];
    const v0 = (s.row * ROW_PX + PAD_PX) / SHEET;
    const v1 = ((s.row + 1) * ROW_PX - PAD_PX) / SHEET;
    const shift = (Math.abs(a[1] * 3.7 + a[0] + a[2] * 1.9) * 0.61) % 1;
    const at = (ang: number, end: number, rad: number): V3 => {
      const c = Math.cos(ang) * rad;
      const q = Math.sin(ang) * rad;
      const e = end * len;
      return axis === 0 ? [a[0] + e, a[1] + c, a[2] + q] : axis === 1 ? [a[0] + q, a[1] + e, a[2] + c] : [a[0] + c, a[1] + q, a[2] + e];
    };
    const nrm = (ang: number): V3 => {
      const c = Math.cos(ang);
      const q = Math.sin(ang);
      return axis === 0 ? [0, c, q] : axis === 1 ? [q, 0, c] : [c, q, 0];
    };
    for (let i = 0; i < sides; i++) {
      const p = (i / sides) * Math.PI * 2;
      const n = ((i + 1) / sides) * Math.PI * 2;
      const va = v0 + ((v1 - v0) * i) / sides;
      const vb = v0 + ((v1 - v0) * (i + 1)) / sides;
      const u = len / s.u;
      this.quad([at(p, 0, r), at(n, 0, r), at(n, 1, r2), at(p, 1, r2)], [[shift, va], [shift, vb], [shift + u, vb], [shift + u, va]], color, this.body, [nrm(p), nrm(n), nrm(n), nrm(p)]);
      for (const end of [0, 1]) {
        // End caps as a fan of slim triangles.
        const c0 = at(0, end, 0);
        const [f, g] = end ? [at(p, end, r2), at(n, end, r2)] : [at(n, end, r), at(p, end, r)];
        this.quad([c0, f, g, g], [[shift, va], [shift + 0.02, va], [shift + 0.02, vb], [shift + 0.02, vb]], color);
      }
    }
  }

  /** Gable roof, ridge along x, centred on (x, z): two real slabs with thickness, soffit and fascia. */
  gableRoof(x: number, y: number, z: number, w: number, d: number, rise: number, overhang: number, strip: Strip, color: THREE.Color, trim: THREE.Color): void {
    const W = w / 2 + overhang;
    const pitch = rise / (d / 2);
    const Z = d / 2 + overhang;
    const low = y - overhang * pitch;
    const run = rise + overhang * pitch;
    const t = 0.13;
    for (const s of [1, -1]) {
      const R: V3 = [2 * W * s, 0, 0];
      this.face([x - W * s, low + t, z + Z * s], R, [0, run, -Z * s], strip, color);
      this.face([x + W * s, low, z + Z * s], [-2 * W * s, 0, 0], [0, run, -Z * s], 'clapboard', trim); // soffit
      this.face([x - W * s, low, z + Z * s], R, [0, t, 0], 'concrete', trim); // eave fascia
      for (const e of [1, -1]) {
        // Barge boards down both gable edges.
        const a: V3 = [x + W * e, low, z + Z * s];
        if (e === s) this.face(a, [0, run, -Z * s], [0, t, 0], 'concrete', trim);
        else this.face([x + W * e, low + run, z], [0, -run, Z * s], [0, t, 0], 'concrete', trim);
      }
    }
    this.box(x, y + rise + t - 0.04, z, 2 * W, 0.08, 0.2, 'concrete', color);
  }

  /** The two triangular walls under a gable roof. */
  gableWalls(x: number, y: number, z: number, w: number, d: number, rise: number, strip: Strip, color: THREE.Color): void {
    this.face([x + w / 2, y, z + d / 2], [0, 0, -d], [0, rise, 0], strip, color, 0.5, 0.5);
    this.face([x - w / 2, y, z - d / 2], [0, 0, d], [0, rise, 0], strip, color, 0.5, 0.5);
  }

  /**
   * Framed opening on a wall. `side`: 0 = +z, 1 = +x, 2 = -z, 3 = -x; `off` = the wall plane's distance from
   * the centre, `along` = position along the wall, `y` = sill height.
   */
  opening(side: number, off: number, along: number, y: number, w: number, h: number, cell: Cell, color: THREE.Color, trim: THREE.Color | null): void {
    const [n, r] = ([[[0, 1], [1, 0]], [[1, 0], [0, -1]], [[0, -1], [-1, 0]], [[-1, 0], [0, 1]]] as const)[side];
    const at = (a: number, yy: number, o: number): V3 => [n[0] * o + r[0] * a, yy, n[1] * o + r[1] * a];
    const proud = trim ? 0.03 : 0.02;
    this.cell(at(along - w / 2, y, off + proud), [r[0] * w, 0, r[1] * w], [0, h, 0], cell, color);
    if (!trim) return;
    const f = 0.085; // frame width; the frame stands further out than the pane, so the pane reads recessed
    const bar = (a: number, yy: number, bw: number, bh: number, depth: number): void => {
      const p = at(a, yy, off + depth / 2);
      const across = n[0] !== 0;
      this.box(p[0], yy, p[2], across ? depth : bw, bh, across ? bw : depth, 'concrete', trim);
    };
    bar(along - w / 2 - f / 2, y, f, h, 0.09);
    bar(along + w / 2 + f / 2, y, f, h, 0.09);
    bar(along, y + h, w + 2 * f, f, 0.11);
    if (cell.startsWith('window')) bar(along, y - f, w + 3 * f, f, 0.16); // sill
  }

  /** Merge everything into a group: at most two draw calls. */
  build(m: BuildingMaterials): THREE.Group {
    const g = new THREE.Group();
    const body = this.body.build(m.body);
    const glass = this.glass.build(m.glass);
    if (body) g.add(body);
    if (glass) {
      glass.castShadow = false;
      g.add(glass);
    }
    return g;
  }
}
