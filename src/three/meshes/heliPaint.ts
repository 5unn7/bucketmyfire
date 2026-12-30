import * as THREE from 'three';

/**
 * The paint on the three helicopters. Each livery is drawn at load on one canvas, as flat views of the aircraft in world units
 * (right side, left side, top), and projected onto the body from those directions. So a stripe is a stripe whatever the
 * triangles do, lettering reads the right way round on both sides, and no texture has to be downloaded.
 */

const X0 = -6.6; // the views run from here…
const LONG = 13.2; // …this far along the aircraft
const TALL = 3.4; // and this far up from the skids, or across it
const ROWS = 3;

type Pt = readonly [number, number];

/** A pen for one view: x runs toward the nose, y up (or out to the right, seen from above), in world units. */
class Pen {
  constructor(readonly c: CanvasRenderingContext2D, private readonly k: number, private readonly flip: boolean, private readonly row: number, private readonly low: number) {}

  private use(): CanvasRenderingContext2D {
    const { c, k } = this;
    const top = this.row * TALL * k;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.beginPath();
    c.rect(0, top, LONG * k, TALL * k);
    c.restore();
    c.save();
    c.clip();
    const s = this.flip ? -1 : 1;
    c.setTransform(k * s, 0, 0, -k, this.flip ? (X0 + LONG) * k : -X0 * k, top + (this.low + TALL) * k);
    return c;
  }

  private trace(pts: readonly Pt[], curved: boolean, close: boolean): CanvasRenderingContext2D {
    const c = this.use();
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    if (curved) {
      for (let i = 1; i < pts.length - 1; i++) {
        const [a, b] = [pts[i], pts[i + 1]];
        const last = i === pts.length - 2;
        c.quadraticCurveTo(a[0], a[1], last ? b[0] : (a[0] + b[0]) / 2, last ? b[1] : (a[1] + b[1]) / 2);
      }
    } else for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
    if (close) c.closePath();
    return c;
  }

  fill(color: string, pts: readonly Pt[]): void {
    const c = this.trace(pts, false, true);
    c.fillStyle = color;
    c.fill();
  }

  all(color: string): void {
    const c = this.use();
    c.fillStyle = color;
    c.fillRect(-20, -20, 40, 40);
  }

  /** Everything above (or below) a smooth line. */
  beyond(color: string, line: readonly Pt[], up: boolean): void {
    const c = this.trace(line, true, false);
    const far = up ? 20 : -20;
    c.lineTo(line[line.length - 1][0], far);
    c.lineTo(line[0][0], far);
    c.closePath();
    c.fillStyle = color;
    c.fill();
  }

  line(color: string, width: number, pts: readonly Pt[], curved = false): void {
    const c = this.trace(pts, curved, false);
    c.lineCap = 'butt';
    c.lineJoin = 'round';
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }

  private box(x: number, y: number, w: number, h: number, r: number): CanvasRenderingContext2D {
    const c = this.use();
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    return c;
  }

  rect(color: string, x: number, y: number, w: number, h: number, r = 0): void {
    const c = this.box(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
  }

  /** A shut seam: a dark gap with a lit lip under it. */
  seam(pts: readonly Pt[]): void {
    this.line('rgba(255,255,255,0.16)', 0.018, pts.map(([x, y]) => [x, y - 0.014] as const));
    this.line('rgba(8,8,10,0.55)', 0.014, pts);
  }

  door(x: number, y: number, w: number, h: number, r: number): void {
    let c = this.box(x, y - 0.012, w, h, r);
    c.strokeStyle = 'rgba(255,255,255,0.15)';
    c.lineWidth = 0.02;
    c.stroke();
    c = this.box(x, y, w, h, r);
    c.strokeStyle = 'rgba(6,6,8,0.7)';
    c.lineWidth = 0.02;
    c.stroke();
  }

  rivets(pts: readonly Pt[], gap = 0.075): void {
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b] = [pts[i], pts[i + 1]];
      const n = Math.max(1, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / gap));
      for (const [color, dy] of [['rgba(255,255,255,0.2)', 0.004], ['rgba(0,0,0,0.3)', -0.005]] as const) {
        const c = this.use();
        c.fillStyle = color;
        for (let j = 0; j <= n; j++) c.fillRect(a[0] + ((b[0] - a[0]) * j) / n - 0.007, a[1] + ((b[1] - a[1]) * j) / n + dy - 0.006, 0.014, 0.012);
      }
    }
  }


  /** A soft stain: soot, oil or belly dirt. */
  stain(color: string, x: number, y: number, rx: number, ry: number): void {
    const c = this.use();
    c.translate(x, y);
    c.scale(rx, ry);
    const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
    g.addColorStop(0, color);
    g.addColorStop(1, color.replace(/[\d.]+\)$/, '0)'));
    c.fillStyle = g;
    c.fillRect(-1, -1, 2, 2);
  }

  text(color: string, words: string, x: number, y: number, height: number, tilt = 0, space = 0): void {
    const c = this.use();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale((this.flip ? -1 : 1) * height * 0.01, -height * 0.01);
    c.font = '800 138px "Barlow Condensed", "Arial Narrow", "Roboto Condensed", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    (c as { letterSpacing?: string }).letterSpacing = `${space}px`;
    c.fillStyle = color;
    c.fillText(words, 0, 6);
  }

  image(img: CanvasImageSource, x: number, y: number, w: number, h: number): void {
    const c = this.use();
    c.translate(x, y);
    c.scale(this.flip ? -1 : 1, -1);
    c.drawImage(img, -w / 2, -h / 2, w, h);
  }
}

export interface Sheet {
  /** Both sides; anything drawn here is mirrored, lettering is not. */
  sides: (f: (p: Pen) => void) => void;
  top: Pen;
}

export interface Livery {
  paint: (s: Sheet) => void;
  logo: { at: Pt; height: number };
  belly: number;
  /** Rotor blades and tail blades: base colour, and the warning band near the tip. */
  blade: number;
  tip: number;
  gloss: number; // roughness of the paint
}

// --- Shared drawing ---------------------------------------------------------

/** Panel seams and rivet rows of the Bell fuselage: cabin frames, door outlines, tail boom joints. */
function bellSeams({ sides, top }: Sheet): void {
  sides((p) => {
    p.door(3.62, 0.5, 0.68, 1.12, 0.09); // cockpit door
    p.door(3.14, 0.47, 0.4, 1.17, 0.06); // hinged post
    p.door(1.62, 0.47, 1.5, 1.19, 0.07); // sliding door
    p.line('rgba(10,10,12,0.8)', 0.03, [[0.75, 1.02], [1.6, 1.02]]); // its rail
    p.rect('#17181b', 1.7, 0.86, 0.12, 0.035, 0.01);
    p.rect('#17181b', 3.7, 0.86, 0.1, 0.03, 0.01);
    for (const x of [1.42, 0.8, 0.2, -0.7, -1.6, -2.5, -3.4, -4.3]) {
      p.seam([[x, 0.2], [x, 2.05]]);
      p.rivets([[x + 0.045, 0.3], [x + 0.045, 2.0]]);
      p.rivets([[x - 0.045, 0.3], [x - 0.045, 2.0]]);
    }
    p.rivets([[1.3, 1.24], [-4.4, 1.62]]);
    p.rivets([[4.2, 0.4], [1.5, 0.34]]);
    p.rivets([[4.9, 0.98], [4.45, 0.7], [4.3, 0.42]]);
    p.door(0.28, 0.86, 0.42, 0.28, 0.03); // baggage and battery hatches
    p.stain('rgba(20,16,14,0.32)', 0.2, 0.5, 1.8, 0.25);
  });
  for (const x of [3.6, 2.9, 1.42, 0.8, 0.2, -0.7, -1.6, -2.5, -3.4, -4.3]) {
    top.seam([[x, -1.7], [x, 1.7]]);
    top.rivets([[x + 0.045, -1.2], [x + 0.045, 1.2]]);
  }
  for (const z of [-0.62, 0.62]) top.rivets([[3.9, z], [1.0, z]]);
}

const WALK = '#24262a'; // grip strip where the crew stand on the roof

// --- The three liveries -----------------------------------------------------

const RED = '#b3161f';
const GOLD = '#f2a51c';
const CREAM = '#e9e5da';
const INK = '#121317';

const bell205: Livery = {
  belly: 0x15161a,
  blade: 0x16171a,
  tip: 0xe8b21d,
  gloss: 0.34,
  logo: { at: [2.35, 0.76], height: 0.42 },
  paint: (s) => {
    s.sides((p) => {
      p.all(RED);
      p.beyond(GOLD, [[4.6, 1.72], [3.4, 1.6], [1.6, 1.62], [0.4, 1.62], [-2, 1.62], [-5.4, 1.86]], true);
      p.beyond(CREAM, [[4.6, 1.8], [3.2, 1.7], [1.6, 1.73], [0.2, 1.74], [-2, 1.72], [-5.4, 1.94]], true);
      p.fill(CREAM, [[3.3, 1.78], [-0.3, 1.78], [-0.3, 2.6], [3.3, 2.6]]);
      p.line(RED, 0.09, [[3.2, 1.97], [-0.3, 1.97]]);
      p.beyond(INK, [[5.4, 0.56], [4.4, 0.36], [2, 0.36], [0.6, 0.5], [-1, 0.9], [-5.4, 1.5]], false);
      p.line(CREAM, 0.035, [[5.4, 0.6], [4.4, 0.4], [2, 0.4], [0.6, 0.54], [-1, 0.94], [-5.4, 1.54]], true);
      // the fin
      p.fill(RED, [[-4.1, 1.95], [-5.5, 1.95], [-5.9, 2.35], [-4.4, 2.35]]);
      p.fill(CREAM, [[-4.2, 2.2], [-6, 2.2], [-6, 3.4], [-4.2, 3.4]]);
      p.fill(GOLD, [[-4.2, 2.2], [-6, 2.2], [-6, 2.3], [-4.2, 2.3]]);
      p.fill(RED, [[-4.2, 2.86], [-6, 2.86], [-6, 3.4], [-4.2, 3.4]]);
    });
    s.top.all(CREAM);
    for (const z of [-1, 1]) {
      s.top.fill(GOLD, [[4.8, z * 0.78], [1.2, z * 0.95], [1.2, z * 1.7], [4.8, z * 1.7]]);
      s.top.fill(RED, [[-2.9, z * 0.24], [-1.4, z * 0.24], [-1.4, z * 1.7], [-2.9, z * 1.7]]); // the elevator
      s.top.fill(CREAM, [[-2.9, z * 0.86], [-1.4, z * 0.86], [-1.4, z * 0.98], [-2.9, z * 0.98]]);
      s.top.rect(WALK, 1.0, z > 0 ? 0.44 : -0.72, 2.0, 0.28, 0.04);
    }
    s.top.fill(RED, [[6.6, -1.7], [4.55, -1.7], [4.55, 1.7], [6.6, 1.7]]);
    s.top.fill(INK, [[4.98, -0.5], [4.4, -0.62], [4.4, 0.62], [4.98, 0.5]]); // no glare into the windscreen
    bellSeams(s);
    s.sides((p) => {
      p.stain('rgba(12,10,10,0.6)', -0.6, 1.9, 1.5, 0.22);
      p.text(CREAM, 'BMF 05', -0.62, 1.3, 0.25, -0.07, 6);
      p.text(INK, '05', -4.93, 2.58, 0.26);
      p.text('#ffe9a8', 'DANGER', -4.35, 1.72, 0.07);
      p.text(CREAM, 'FIRE', 1.02, 0.86, 0.17);
    });
    s.top.stain('rgba(12,10,10,0.7)', -0.7, 0, 1.7, 0.32);
  },
};

const AMBER = '#d98a12';

const bell212: Livery = {
  belly: 0x15161a,
  blade: 0x16171a,
  tip: 0xe9e5da,
  gloss: 0.34,
  logo: { at: [2.35, 0.76], height: 0.42 },
  paint: (s) => {
    s.sides((p) => {
      p.all(AMBER);
      p.beyond(CREAM, [[4.4, 1.6], [3.4, 1.55], [1.4, 1.56], [0.2, 1.7], [-1.5, 2.1], [-3, 2.6]], true);
      p.line('#c8391b', 0.06, [[4.4, 1.55], [3.4, 1.5], [1.4, 1.51], [0.2, 1.65], [-1.5, 2.05], [-3, 2.55]], true);
      p.fill(CREAM, [[4.42, 1.0], [4.32, 1.0], [4.2, 1.7], [4.32, 1.8]]);
      p.beyond(INK, [[5.9, 0.62], [4.6, 0.52], [2.4, 0.5], [0.4, 0.62], [-1.6, 1.16], [-5.4, 1.62]], false);
      p.line(CREAM, 0.04, [[5.9, 0.67], [4.6, 0.57], [2.4, 0.55], [0.4, 0.67], [-1.6, 1.21], [-5.4, 1.67]], true);
      p.fill(CREAM, [[-4.0, 2.12], [-6, 2.12], [-6, 3.4], [-4.0, 3.4]]);
      p.fill('#c8391b', [[-4.0, 2.42], [-6, 2.18], [-6, 2.36], [-4.0, 2.6]]);
      p.fill(INK, [[-4.0, 2.72], [-6, 2.5], [-6, 2.62], [-4.0, 2.84]]);
    });
    s.top.all(CREAM);
    s.top.fill(AMBER, [[6.6, -1.7], [4.5, -1.7], [4.5, 1.7], [6.6, 1.7]]);
    s.top.fill(INK, [[5.3, -0.42], [4.4, -0.62], [4.4, 0.62], [5.3, 0.42]]);
    s.top.fill(AMBER, [[-0.9, -1.7], [-6.6, -1.7], [-6.6, 1.7], [-0.9, 1.7]]);
    for (const z of [-1, 1]) {
      s.top.fill(INK, [[-2.9, z * 1.0], [-1.4, z * 1.0], [-1.4, z * 1.7], [-2.9, z * 1.7]]);
      s.top.fill(CREAM, [[-2.9, z * 0.9], [-1.4, z * 0.9], [-1.4, z * 1.0], [-2.9, z * 1.0]]);
      s.top.rect(WALK, 1.0, z > 0 ? 0.68 : -0.92, 2.2, 0.24, 0.04);
    }
    bellSeams(s);
    s.sides((p) => {
      p.door(2.72, 1.72, 0.55, 0.42, 0.05); // cowling panels
      p.door(0.45, 1.72, 0.62, 0.34, 0.05);
      p.rivets([[3.3, 1.68], [-0.4, 1.68]]);
      p.stain('rgba(12,10,10,0.6)', -0.8, 2.0, 1.4, 0.22);
      p.text(INK, 'BMF 12', -0.62, 1.32, 0.26, -0.07, 6);
      p.text('#ffe9a8', 'DANGER', -4.35, 1.75, 0.07);
      p.text(INK, 'FIRE', 1.02, 0.86, 0.17);
    });
    s.top.stain('rgba(12,10,10,0.7)', -1.4, 0, 1.7, 0.5);
  },
};

const OLIVE = '#5a663f';
const OLIVE_DARK = '#2c3423';
const YELLOW = '#e2ab12';

const hawk: Livery = {
  belly: 0x171a13,
  blade: 0x15161a,
  tip: 0xe2ab12,
  gloss: 0.42,
  logo: { at: [-0.35, 1.2], height: 0.6 },
  paint: (s) => {
    s.sides((p) => {
      p.all(OLIVE);
      p.beyond(OLIVE_DARK, [[6, 1.5], [4.4, 2.1], [3.6, 2.14], [0.6, 2.12], [-1, 2.02], [-4, 2.4]], true);
      p.line(YELLOW, 0.075, [[5.95, 1.22], [5.1, 1.72], [4.4, 2.08], [3.6, 2.12], [0.6, 2.1], [-1, 1.98], [-3, 1.9], [-5.6, 1.72]], true);
      p.fill(YELLOW, [[-4.6, 2.5], [-6.6, 2.5], [-6.6, 2.62], [-4.6, 2.62]]);
      p.fill(OLIVE_DARK, [[-4.6, 2.62], [-6.6, 2.62], [-6.6, 3.4], [-4.6, 3.4]]);
      p.stain('rgba(8,8,8,0.55)', -0.6, 2.2, 1.6, 0.26);
      p.stain('rgba(60,46,26,0.35)', 0.5, 0.55, 4, 0.22);
      p.text(CREAM, 'BMF 60', -2.7, 1.27, 0.26, -0.05, 6);
      p.text(CREAM, '60', -5.22, 2.22, 0.26);
      p.text(CREAM, 'FIRE', -0.35, 0.78, 0.15);
    });
    s.top.all(OLIVE_DARK);
    s.top.fill(OLIVE, [[-1.2, -1.7], [-6.6, -1.7], [-6.6, 1.7], [-1.2, 1.7]]);
    for (const z of [-1, 1]) s.top.fill(YELLOW, [[-6.6, z * 1.5], [-4.2, z * 1.5], [-4.2, z * 1.6], [-6.6, z * 1.6]]);
    s.top.fill(OLIVE, [[6.6, -1.7], [4.4, -1.7], [4.4, 1.7], [6.6, 1.7]]);
  },
};

export const LIVERIES: Record<string, Livery> = { 'bell-205a1': bell205, 'bell-212': bell212, 'uh-60': hawk };

const drawn = new Map<string, THREE.CanvasTexture>();

/**
 * The sheet for one aircraft, `size` pixels wide. Drawn once and kept, so a retry or another pilot in the same type costs nothing.
 * The brand mark is stamped on both sides once its file has loaded.
 */
export function paintSheet(id: string, size: number, logoUrl: string): THREE.CanvasTexture {
  const kept = drawn.get(`${id}:${size}`);
  if (kept) return kept;
  const livery = LIVERIES[id];
  const canvas = document.createElement('canvas');
  const k = size / LONG;
  canvas.width = size;
  canvas.height = Math.ceil(ROWS * TALL * k);
  const c = canvas.getContext('2d')!;
  c.save();
  const pens = [new Pen(c, k, false, 0, 0), new Pen(c, k, true, 1, 0)];
  livery.paint({
    sides: (f) => pens.forEach(f),
    top: new Pen(c, k, false, 2, -TALL / 2),
  });
  const tex = new THREE.CanvasTexture(canvas);
  tex.userData.shared = true;
  drawn.set(`${id}:${size}`, tex);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  const img = new Image();
  img.onload = () => {
    const { at, height } = livery.logo;
    for (const p of pens) p.image(img, at[0], at[1], height * 0.81, height);
    tex.needsUpdate = true;
  };
  img.src = logoUrl;
  return tex;
}

/** The sampler that goes with the sheet. Gradients come from the position, so no line shows where two views meet. */
const SAMPLE = /* glsl */ `
uniform sampler2D uSheet;
uniform vec3 uBelly;
varying vec3 vAir;
varying vec3 vFace;
vec3 sheetAt(float row, vec2 q, vec2 dx, vec2 dy) {
  vec2 k = vec2(1.0 / ${LONG.toFixed(2)}, 1.0 / ${(TALL * ROWS).toFixed(2)});
  return textureGrad(uSheet, vec2(q.x * k.x, 1.0 - (row * ${TALL.toFixed(2)} + ${TALL.toFixed(2)} - q.y) * k.y), dx * k, dy * k).rgb;
}
vec3 livery() {
  vec3 p = vAir, a = dFdx(vAir), b = dFdy(vAir), n = normalize(vFace);
  float side = n.z < 0.0 ? 1.0 : 0.0;
  if (n.y < -0.72) return uBelly;
  bool ledge = p.x > -1.2 && p.x < 4.2 && p.y < 1.5; // stringers and sills on the flanks keep the flank's colour
  if (n.y > 0.72 && !ledge) return sheetAt(2.0, vec2(p.x - (${X0.toFixed(2)}), clamp(p.z + ${(TALL / 2).toFixed(2)}, 0.02, ${(TALL - 0.02).toFixed(2)})), vec2(a.x, a.z), vec2(b.x, b.z));
  float x = side > 0.5 ? ${(X0 + LONG).toFixed(2)} - p.x : p.x - (${X0.toFixed(2)});
  float s = side > 0.5 ? -1.0 : 1.0;
  return sheetAt(side, vec2(x, clamp(p.y, 0.02, ${(TALL - 0.02).toFixed(2)})), vec2(a.x * s, a.y), vec2(b.x * s, b.y));
}
`;

export type PaintPart = 'solid' | 'cut' | 'glass';

/** Make `material` wear the sheet. Where the map is clear there is a window: `cut` leaves it out, `glass` draws only it. */
export function wearSheet(material: THREE.MeshStandardMaterial, sheet: THREE.Texture, belly: number, part: PaintPart): void {
  const before = material.onBeforeCompile;
  material.defines = { ...material.defines, [`HELI_${part.toUpperCase()}`]: '' };
  const U = { uSheet: { value: sheet }, uBelly: { value: new THREE.Color(belly) } };
  material.onBeforeCompile = (shader, renderer) => {
    before.call(material, shader, renderer);
    Object.assign(shader.uniforms, U);
    shader.vertexShader = `varying vec3 vAir;\nvarying vec3 vFace;\n${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vAir = position; vFace = normal;')}`;
    shader.fragmentShader =
      SAMPLE +
      shader.fragmentShader.replace(
        '#include <color_fragment>',
        /* glsl */ `#include <color_fragment>
  #ifdef HELI_GLASS
    if (texture2D(map, vMapUv).a > 0.5) discard;
    diffuseColor = vec4(diffuse, opacity);
  #else
    #ifdef HELI_CUT
      if (texture2D(map, vMapUv).a < 0.5) discard;
    #endif
    #ifdef USE_MAP
      diffuseColor.rgb *= 2.0; // the dirt map is neutral at one half
      diffuseColor.a = opacity;
    #endif
    diffuseColor.rgb *= gl_FrontFacing ? livery() : vec3(0.06, 0.065, 0.06);
  #endif`,
      );
  };
}
