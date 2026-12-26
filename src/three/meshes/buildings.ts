import * as THREE from 'three';
import { BUILDINGS, SETTLEMENT3D, STRUCTURES } from '../config';
import { mkRng, type BuildingKit, type Strip } from './buildingKit';

/** The building designs, drawn with the trim-sheet kit. All stand on y = 0 with a footing that runs below it. */
export type BuildingLevel = 'low' | 'high';

const col = (hex: number, mul = 1): THREE.Color => new THREE.Color(hex).multiplyScalar(mul);
const pick = <T>(a: readonly T[], rnd: () => number): T => a[Math.floor(rnd() * a.length) % a.length];
const pane = (rnd: () => number): 'windowLit' | 'windowDark' => (rnd() < BUILDINGS.litChance ? 'windowLit' : 'windowDark');

/** Hand-notched log cabin: same footprint, wall height and ridge as the original defended cabin. */
export function logCabin(k: BuildingKit, seed: number, level: BuildingLevel): void {
  const rnd = mkRng(seed);
  const s = STRUCTURES.cabinSize;
  const vary = (): number => 1 + (rnd() - 0.5) * 2 * STRUCTURES.sizeJitter;
  const w = s * 2.2 * vary();
  const d = s * 1.8 * vary();
  const r = s * 0.075;
  const pitch = r * 1.86;
  const rows = Math.round((s * 1.15) / pitch);
  const wall = rows * pitch;
  const log = pick(BUILDINGS.logs, rnd);
  const roof = pick(BUILDINGS.roofs, rnd);
  const trim = col(pick(BUILDINGS.trims, rnd));
  const metal = rnd() < 0.5;
  const rise = s * STRUCTURES.roofRiseFactor * 1.05;

  footing(k, w, d);
  if (level === 'high') {
    k.box(0, 0, 0, w - r, wall, d - r, 'log', col(log, 0.3)); // dark chinking behind the logs
    for (let i = 0; i < rows; i++) {
      const y = r + i * pitch;
      const c = col(log, 0.8 + rnd() * 0.35);
      const over = r * 2.4 + rnd() * 0.08;
      if (i % 2) for (const e of [-1, 1]) k.bar([(e * w) / 2, y, -d / 2 - over], 2, d + 2 * over, r, 'log', c, 7);
      else for (const e of [-1, 1]) k.bar([-w / 2 - over, y, (e * d) / 2], 0, w + 2 * over, r, 'log', c, 7);
      // The other pair fills the course without the notch overhang.
      if (i % 2) for (const e of [-1, 1]) k.bar([-w / 2, y, (e * d) / 2], 0, w, r * 0.97, 'log', c, 7);
      else for (const e of [-1, 1]) k.bar([(e * w) / 2, y, -d / 2], 2, d, r * 0.97, 'log', c, 7);
    }
  } else k.box(0, 0, 0, w + r, wall, d + r, 'log', col(log));

  k.gableWalls(0, wall, 0, w + r, d + r, rise, 'ribbed', col(log, 0.85));
  k.gableRoof(0, wall, 0, w, d, rise, 0.42, metal ? 'seam' : 'shingle', col(roof), trim);

  const face = d / 2 + r;
  k.opening(0, face, 0, 0.08, 0.62, 1.32, 'door', col(pick(BUILDINGS.doors, rnd)), trim);
  for (const e of [-1, 1]) k.opening(0, face, e * w * 0.3, 0.72, 0.62, 0.6, pane(rnd), col(0xffffff), trim);
  k.opening(1, w / 2 + r, 0, 0.72, 0.66, 0.6, pane(rnd), col(0xffffff), trim);
  k.opening(3, w / 2 + r, 0, 0.72, 0.66, 0.6, pane(rnd), col(0xffffff), trim);
  k.opening(2, face, w * 0.2, 0.72, 0.62, 0.6, pane(rnd), col(0xffffff), trim);

  if (rnd() < STRUCTURES.porchChance + 0.2) porch(k, w * 0.86, d / 2 + r, wall, col(log, 0.95), col(roof), metal ? 'seam' : 'shingle');
  else k.box(0, -0.4, face + 0.24, 0.9, 0.48, 0.46, 'concrete', col(0x8d8778));

  const cx = (rnd() < 0.5 ? 1 : -1) * w * 0.26;
  if (rnd() < STRUCTURES.stovepipeChance) stovepipe(k, cx, wall + rise * 0.4, -d * 0.12, rise * 0.85);
  else chimney(k, cx, wall + rise * 0.3, -d * 0.12, rise * 0.95);

  if (rnd() < STRUCTURES.woodpileChance) woodpile(k, w / 2 + 0.75, -d * 0.1, rnd);
  if (rnd() < STRUCTURES.shedChance) shed(k, -w / 2 - 1.25, d * 0.1, col(log, 0.9), col(roof));
}

/** Clapboard or metal-sided northern house. `w`/`d` = footprint, `wall` = eave height. */
export function townHouse(k: BuildingKit, w: number, d: number, wall: number, rnd: () => number, level: BuildingLevel): void {
  if (d > w) [w, d] = [d, w]; // ridge along the long side
  const siding: Strip = rnd() < 0.75 ? 'clapboard' : 'ribbed';
  const paint = col(pick(BUILDINGS.sidings, rnd));
  const trim = col(pick(BUILDINGS.trims, rnd));
  const roof = col(pick(BUILDINGS.roofs, rnd));
  const top: Strip = rnd() < 0.55 ? 'shingle' : 'seam';
  const rise = Math.max(0.7, d * 0.34);
  const frame = level === 'high' ? trim : null;
  footing(k, w, d);
  k.box(0, 0, 0, w, wall, d, siding, paint);
  k.gableWalls(0, wall, 0, w, d, rise, siding, paint);
  k.gableRoof(0, wall, 0, w, d, rise, 0.3, top, roof, trim);
  if (level === 'high') for (const x of [-1, 1]) for (const z of [-1, 1]) k.box((x * w) / 2, 0, (z * d) / 2, 0.12, wall, 0.12, 'concrete', trim);

  const doorX = (rnd() < 0.5 ? -1 : 1) * w * 0.12;
  k.opening(0, d / 2, doorX, 0.06, 0.52, Math.min(1.15, wall * 0.8), 'door', col(pick(BUILDINGS.doors, rnd)), frame);
  k.box(doorX, -0.5, d / 2 + 0.3, 0.9, 0.56, 0.6, 'concrete', col(0x918c80));
  const floors = wall > 2.2 ? 2 : 1;
  for (let f = 0; f < floors; f++) {
    const y = 0.55 + f * (wall / floors);
    const h = 0.55;
    if (y + h > wall - 0.05) break;
    for (const e of [-1, 1]) {
      const x = e * w * 0.34;
      if (f > 0 || Math.abs(x - doorX) > 0.65) k.opening(0, d / 2, x, y, 0.55, h, pane(rnd), col(0xffffff), frame);
      k.opening(2, d / 2, e * w * 0.27, y, 0.55, h, pane(rnd), col(0xffffff), frame);
    }
    k.opening(1, w / 2, 0, y, 0.6, h, pane(rnd), col(0xffffff), frame);
    k.opening(3, w / 2, 0, y, 0.6, h, pane(rnd), col(0xffffff), frame);
  }
  if (rnd() < 0.6) chimney(k, w * 0.24, wall + rise * 0.35, -d * 0.1, rise * 0.95);
  else stovepipe(k, -w * 0.24, wall + rise * 0.4, d * 0.1, rise * 0.9);
}

/** Low-rise main-street block: storeys of windows, shopfront, parapet and rooftop plant. */
export function townBlock(k: BuildingKit, w: number, d: number, height: number, rnd: () => number, level: BuildingLevel): void {
  const storey = 1.3;
  const floors = Math.max(2, Math.round(height / storey));
  const h = floors * storey;
  const brick = rnd() < 0.6;
  const wall = col(pick(brick ? BUILDINGS.bricks : BUILDINGS.stucco, rnd));
  const trim = col(pick(BUILDINGS.trims, rnd));
  const strip: Strip = brick ? 'brick' : 'concrete';
  footing(k, w, d);
  k.box(0, 0, 0, w, h, d, strip, wall, 'concrete');
  // Parapet: four low walls around a recessed roof, with a pale coping.
  for (const [x, z, bw, bd] of [[0, d / 2, w + 0.12, 0.16], [0, -d / 2, w + 0.12, 0.16], [w / 2, 0, 0.16, d], [-w / 2, 0, 0.16, d]]) {
    k.box(x, h - 0.12, z, bw, 0.5, bd, strip, wall);
    k.box(x, h + 0.38, z, bw + 0.08, 0.07, bd + 0.08, 'concrete', trim);
  }
  k.box(0, h, 0, w - 0.2, 0.04, d - 0.2, 'concrete', col(0x55534f));
  for (let side = 0; side < 4; side++) {
    const len = side % 2 ? d : w;
    const off = side % 2 ? w / 2 : d / 2;
    const bays = Math.max(2, Math.floor(len / 0.95));
    for (let f = 0; f < floors; f++) {
      for (let b = 0; b < bays; b++) {
        const a = -len / 2 + (len * (b + 0.5)) / bays;
        if (f === 0 && side === 0) {
          const door = b === bays >> 1;
          k.opening(side, off, a, door ? 0.04 : 0.3, door ? 0.6 : (len / bays) * 0.82, door ? 1 : 0.74, door ? 'steelDoor' : pane(rnd), door ? col(0x5b6670) : col(0xffffff), level === 'high' ? trim : null);
        } else k.opening(side, off, a, f * storey + 0.42, 0.5, 0.64, pane(rnd), col(0xffffff), level === 'high' && side === 0 ? trim : null);
      }
    }
  }
  // Shop awning + sign band on the street side.
  k.face([-w / 2, 1.12, d / 2 + 0.55], [w, 0, 0], [0, 0.22, -0.55], 'seam', col(pick(BUILDINGS.awnings, rnd)));
  const units = 1 + Math.floor(rnd() * 3);
  for (let i = 0; i < units; i++) {
    const s = 0.5 + rnd() * 0.5;
    k.box((rnd() - 0.5) * w * 0.6, h + 0.04, (rnd() - 0.5) * d * 0.6, s, 0.35 + rnd() * 0.4, s, 'ribbed', col(0xb4b8ba));
  }
}

/** The lakeside air base: steel hangar with sliding doors, office end, and a fuel tank on a concrete apron. */
export function airBase(k: BuildingKit, level: BuildingLevel): void {
  const s = STRUCTURES.depotSize;
  const rnd = mkRng(41);
  const w = s * 2.2;
  const d = s * 1.6;
  const wall = s * 0.72;
  const rise = s * 0.26;
  const skin = col(BUILDINGS.hangar);
  const accent = col(BUILDINGS.hangarAccent);
  const trim = col(0xe4e2da);
  footing(k, w, d);
  k.box(0, 0, 0, w, wall, d, 'ribbed', skin);
  k.gableWalls(0, wall, 0, w, d, rise, 'ribbed', skin);
  k.gableRoof(0, wall, 0, w, d, rise, 0.3, 'seam', accent, trim);
  for (const z of [-1, 1]) k.face([(-z * (w + 0.04)) / 2, wall - 0.42, z * (d / 2 + 0.02)], [z * (w + 0.04), 0, 0], [0, 0.26, 0], 'concrete', accent);
  for (const x of [-1, 1]) k.face([x * (w / 2 + 0.02), wall - 0.42, (x * d) / 2], [0, 0, -x * d], [0, 0.26, 0], 'concrete', accent);

  for (const z of [0, 2]) for (const e of [-1, 1]) k.opening(z, d / 2, e * 1.22 - 0.9, 0.04, 2.3, 1.95, 'bayDoor', col(0xc9ccca), level === 'high' ? trim : null);
  for (const z of [0, 2]) {
    k.opening(z, d / 2, (z ? -1 : 1) * w * 0.36, 0.06, 0.66, 1.4, 'steelDoor', accent, trim);
  }
  for (const side of [1, 3]) for (const a of [-1.7, 0, 1.7]) k.opening(side, w / 2, a, 0.95, 0.95, 0.75, side === 1 ? 'windowLit' : pane(rnd), col(0xffffff), trim);
  for (const x of [-2.2, 0, 2.2]) {
    k.bar([x, wall + rise, 0], 1, 0.42, 0.2, 'seam', col(0xc2c5c4), 10);
    k.bar([x, wall + rise + 0.42, 0], 1, 0.16, 0.32, 'seam', col(0xb0b3b2), 10, 0.08);
  }

  // Fuel: a horizontal tank on saddles beside the hangar, where the old roof-high marker disc stood.
  const x = s * 1.78;
  k.box(x, -1.6, 0, 2.5, 1.68, 4.6, 'concrete', col(0xa9a69c));
  for (const z of [-1, 1]) k.box(x, 0.08, z * 1.1, 1.3, 0.42, 0.24, 'concrete', col(0x8e8b83));
  k.bar([x, 1.12, -1.7], 2, 3.4, 0.68, 'seam', col(0xe9e7e0), 18);
  k.bar([x, 1.12, -0.16], 2, 0.32, 0.695, 'concrete', accent, 18);
  k.box(x + 0.35, 0.08, 2.02, 0.5, 0.95, 0.36, 'ribbed', accent);
  if (level === 'high') for (const px of [-1.12, 1.12]) for (const z of [-2.1, 2.1]) k.bar([x + px, 0, z], 1, 0.72, 0.09, 'concrete', col(0xe0b21f), 8);
}

// --- Parts ------------------------------------------------------------------------------

function footing(k: BuildingKit, w: number, d: number): void {
  k.box(0, -SETTLEMENT3D.sink - 0.9, 0, w + 0.16, SETTLEMENT3D.sink + 1.0, d + 0.16, 'concrete', col(0x86827a));
}

function porch(k: BuildingKit, w: number, z: number, wall: number, wood: THREE.Color, roof: THREE.Color, strip: Strip): void {
  const deep = 1.15;
  k.box(0, -0.7, z + deep / 2, w, 0.78, deep, 'clapboard', wood);
  k.cell([-w / 2, 0.085, z + deep], [w, 0, 0], [0, 0, -deep], 'plank', wood);
  const eave = wall * 0.82;
  for (const x of [-1, -0.34, 0.34, 1]) k.box(x * (w / 2 - 0.1), 0.08, z + deep - 0.1, 0.12, eave - 0.08, 0.12, 'log', wood);
  for (const e of [-1, 1]) k.box(e * w * 0.33, 0.52, z + deep - 0.1, w * 0.3, 0.07, 0.07, 'log', wood); // rail
  k.face([-w / 2 - 0.15, eave, z + deep + 0.22], [w + 0.3, 0, 0], [0, wall * 0.2, -deep - 0.3], strip, roof);
  k.face([w / 2 + 0.15, eave - 0.06, z + deep + 0.22], [-w - 0.3, 0, 0], [0, wall * 0.2, -deep - 0.3], 'clapboard', wood);
  k.face([-w / 2 - 0.15, eave - 0.06, z + deep + 0.22], [w + 0.3, 0, 0], [0, 0.08, 0], 'concrete', wood);
}

function chimney(k: BuildingKit, x: number, y: number, z: number, h: number): void {
  k.box(x, y, z, 0.46, h, 0.46, 'brick', col(0x8a5a48));
  k.box(x, y + h, z, 0.58, 0.1, 0.58, 'concrete', col(0x8f8b84));
  k.bar([x, y + h + 0.1, z], 1, 0.16, 0.11, 'concrete', col(0x5a4038), 8);
}

function stovepipe(k: BuildingKit, x: number, y: number, z: number, h: number): void {
  k.bar([x, y, z], 1, h, 0.09, 'seam', col(0x8b8e90), 8);
  k.bar([x, y + h, z], 1, 0.12, 0.19, 'seam', col(0x707375), 8, 0.03);
}

function woodpile(k: BuildingKit, x: number, z: number, rnd: () => number): void {
  const r = 0.13;
  for (let row = 0; row < 4; row++) {
    for (let i = 0; i < 7 - row; i++) k.bar([x - 0.4, r + row * r * 1.75, z - 0.8 + (i + row * 0.5) * r * 2.05], 0, 0.75 + rnd() * 0.12, r, 'log', col(0xb08a5c, 0.75 + rnd() * 0.45), 6);
  }
}

function shed(k: BuildingKit, x: number, z: number, wall: THREE.Color, roof: THREE.Color): void {
  k.box(x, -0.7, z, 1.5, 1.95, 1.4, 'ribbed', wall);
  k.face([x - 0.9, 1.2, z + 0.85], [1.8, 0, 0], [0, 0.42, -1.75], 'seam', roof);
  k.face([x + 0.9, 1.14, z + 0.85], [-1.8, 0, 0], [0, 0.42, -1.75], 'clapboard', wall);
  k.face([x + 0.75, 1.24, z + 0.7], [0, 0, -1.4], [0, 0.34, 0], 'ribbed', wall, 1, 0);
  k.face([x - 0.75, 1.24, z - 0.7], [0, 0, 1.4], [0, 0.34, 0], 'ribbed', wall, 0, 1);
  k.face([x + 0.75, 1.24, z - 0.7], [-1.5, 0, 0], [0, 0.34, 0], 'ribbed', wall);
  k.cell([x - 0.35, 0.02, z + 0.72], [0.7, 0, 0], [0, 1.1, 0], 'door', roof);
}
