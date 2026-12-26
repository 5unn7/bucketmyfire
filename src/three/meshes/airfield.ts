import * as THREE from 'three';
import { FLIGHT, HELIPAD } from '../config';
import { BuildingKit, buildingMaterials, dataTexture, mkRng } from './buildingKit';
import { loadAlbedo, loadPBR } from './pbrTextures';

/**
 * The working base: a poured, joint-cut concrete helipad with worn paint, oil and skid marks, a gravel
 * shoulder that fades into the grass, small rim lights, a refuelling cabinet and a windsock that points with
 * the live wind. Same radius, deck height and marking layout as the plain pad (meshes/helipad.ts).
 */

const DECK_PX = 1024;
let deckTexture: THREE.Texture | null = null;
let shared: { deck: THREE.MeshStandardMaterial; side: THREE.MeshStandardMaterial; gravel: THREE.MeshStandardMaterial; lamp: THREE.MeshStandardMaterial; dark: THREE.MeshStandardMaterial; sock: THREE.MeshStandardMaterial } | null = null;

/** Paint the deck from above: canvas centre = pad centre, canvas edge = `radius`. */
function paintDeck(): THREE.Texture | null {
  if (deckTexture) return deckTexture;
  const make = (): CanvasRenderingContext2D | null => {
    const c = document.createElement('canvas');
    c.width = c.height = DECK_PX;
    return c.getContext('2d', { willReadFrequently: true });
  };
  const c = make();
  const p = make();
  if (!c || !p) return null;
  const rnd = mkRng(0xdec4);
  const M = DECK_PX / 2;
  const blot = (g: CanvasRenderingContext2D, x: number, y: number, r: number, rgb: string, a: number): void => {
    const f = g.createRadialGradient(x, y, 0, x, y, r);
    f.addColorStop(0, `rgba(${rgb},${a})`);
    f.addColorStop(1, `rgba(${rgb},0)`);
    g.fillStyle = f;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  };

  // Slabs poured one at a time, so each is its own shade, with cut joints between them.
  const n = 5;
  const q = DECK_PX / n;
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const v = 118 + rnd() * 18;
      c.fillStyle = `rgb(${v},${v - 3},${v - 10})`;
      c.fillRect(i * q, j * q, q, q);
    }
  }
  for (let i = 0; i < 260; i++) blot(c, rnd() * DECK_PX, rnd() * DECK_PX, 20 + rnd() * 90, rnd() < 0.6 ? '92,88,80' : '176,172,160', 0.09);
  for (let i = 0; i < 26000; i++) {
    const v = 60 + rnd() * 140;
    c.fillStyle = `rgba(${v},${v},${v - 6},0.28)`;
    c.fillRect(rnd() * DECK_PX, rnd() * DECK_PX, 1.6, 1.6);
  }
  c.strokeStyle = 'rgba(58,55,50,0.85)';
  c.lineWidth = 3;
  for (let i = 1; i < n; i++) {
    c.beginPath();
    c.moveTo(i * q, 0);
    c.lineTo(i * q, DECK_PX);
    c.moveTo(0, i * q);
    c.lineTo(DECK_PX, i * q);
    c.stroke();
  }
  c.lineWidth = 1.4;
  for (let i = 0; i < 9; i++) {
    let x = rnd() * DECK_PX;
    let y = rnd() * DECK_PX;
    let a = rnd() * 6.3;
    c.beginPath();
    c.moveTo(x, y);
    for (let s = 0; s < 22; s++) {
      a += (rnd() - 0.5) * 1.1;
      x += Math.cos(a) * 9;
      y += Math.sin(a) * 9;
      c.lineTo(x, y);
    }
    c.stroke();
  }

  // Markings on their own layer so they can be scuffed away without touching the concrete.
  const ring = (r: number, w: number, color: string): void => {
    p.strokeStyle = color;
    p.lineWidth = w * M;
    p.beginPath();
    p.arc(M, M, r * M, 0, 7);
    p.stroke();
  };
  const white = 'rgb(236,233,222)';
  const yellow = 'rgb(232,178,38)';
  ring(0.885, 0.035, white);
  ring(0.57, 0.1, yellow);
  p.fillStyle = white;
  const bar = 0.115 * M;
  const leg = 0.58 * M;
  const gap = 0.24 * M;
  for (const s of [-1, 1]) p.fillRect(M - leg / 2, M + s * gap - bar / 2, leg, bar);
  p.fillRect(M - bar / 2, M - gap, bar, gap * 2);
  for (let k = 0; k < 4; k++) {
    p.save();
    p.translate(M, M);
    p.rotate((k * Math.PI) / 2);
    p.fillRect(0.68 * M, -0.03 * M, 0.17 * M, 0.06 * M);
    p.restore();
  }
  p.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 15000; i++) {
    p.fillStyle = `rgba(0,0,0,${0.25 + rnd() * 0.6})`;
    const s = 1 + rnd() * 3.2;
    p.fillRect(rnd() * DECK_PX, rnd() * DECK_PX, s, s);
  }
  for (let i = 0; i < 70; i++) blot(p, M + (rnd() - 0.5) * 760, M + (rnd() - 0.5) * 760, 14 + rnd() * 46, '0,0,0', 0.5);
  for (let i = 1; i < n; i++) {
    p.fillStyle = 'rgba(0,0,0,0.8)';
    p.fillRect(i * q - 2, 0, 4, DECK_PX);
    p.fillRect(0, i * q - 2, DECK_PX, 4);
  }
  c.globalAlpha = 0.93;
  c.drawImage(p.canvas, 0, 0);
  c.globalAlpha = 1;

  // Traffic: skid scuffs around the touchdown point and a few oil drips.
  for (let i = 0; i < 46; i++) {
    c.save();
    c.translate(M + (rnd() - 0.5) * 240, M + (rnd() - 0.5) * 240);
    c.rotate((rnd() - 0.5) * 0.7);
    c.fillStyle = `rgba(34,32,30,${0.1 + rnd() * 0.22})`;
    for (const s of [-1, 1]) c.fillRect(-60 - rnd() * 50, s * 74, 90 + rnd() * 110, 4 + rnd() * 4);
    c.restore();
  }
  for (let i = 0; i < 16; i++) blot(c, M + (rnd() - 0.5) * 420, M + (rnd() - 0.5) * 420, 6 + rnd() * 24, '26,24,22', 0.55);

  deckTexture = dataTexture(new Uint8Array(c.getImageData(0, 0, DECK_PX, DECK_PX).data.buffer), DECK_PX, true);
  return deckTexture;
}

function materials(): NonNullable<typeof shared> | null {
  if (shared) return shared;
  const map = paintDeck();
  if (!map) return null;
  const pbr = loadPBR(HELIPAD.concrete, HELIPAD.concreteRepeat, 8);
  const scale = new THREE.Vector2(0.5, 0.5);
  shared = {
    deck: new THREE.MeshStandardMaterial({ map, normalMap: pbr.normalMap, normalScale: scale, roughness: 0.88 }),
    side: new THREE.MeshStandardMaterial({ color: 0xb5b1a8, map: pbr.map, normalMap: pbr.normalMap, normalScale: scale, roughness: 0.95 }),
    gravel: new THREE.MeshStandardMaterial({ map: loadAlbedo('rock_ground', 8), color: 0xcfc6b8, vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, roughness: 1 }),
    lamp: new THREE.MeshStandardMaterial({ color: 0x0c1f15, emissive: 0x2be07a, emissiveIntensity: 1.7, roughness: 0.3 }),
    dark: new THREE.MeshStandardMaterial({ color: 0x2b2d30, roughness: 0.6, metalness: 0.4 }),
    sock: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }),
  };
  for (const m of Object.values(shared)) m.userData.shared = true;
  return shared;
}

/** `wind` = the live world wind (x, z). Null when the browser has no 2D canvas. */
export function createRealPad(radius: number, wind: { readonly value: THREE.Vector2 }): THREE.Group | null {
  const m = materials();
  if (!m) return null;
  const top = FLIGHT.landClearance;
  const g = new THREE.Group();
  g.name = 'helipad';

  const deck = new THREE.Mesh(new THREE.CircleGeometry(radius, 72), m.deck);
  deck.rotation.x = -Math.PI / 2;
  deck.position.y = top;
  deck.receiveShadow = true;
  const chamfer = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius + 0.1, 0.1, 72, 1, true), m.side);
  chamfer.position.y = top - 0.05;
  const side = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.1, radius + 0.1, top + 0.6, 72, 1, true), m.side);
  side.position.y = (top - 0.1 - 0.6) / 2;
  for (const s of [chamfer, side]) s.receiveShadow = true;
  g.add(deck, chamfer, side, gravelShoulder(radius, m.gravel));

  // Low rim lights, set just outside the paint.
  const n = 12;
  const base = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.17, 0.09, 10), m.dark, n);
  const lens = new THREE.InstancedMesh(new THREE.SphereGeometry(0.1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), m.lamp, n);
  const at = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.5) / n) * Math.PI * 2;
    const x = Math.cos(a) * (radius - 0.32);
    const z = Math.sin(a) * (radius - 0.32);
    base.setMatrixAt(i, at.makeTranslation(x, top + 0.045, z));
    lens.setMatrixAt(i, at.makeTranslation(x, top + 0.085, z));
  }
  g.add(base, lens);

  // Refuelling cabinet and extinguisher just off the slab, kept low and clear of the rotor.
  const mats = buildingMaterials();
  if (mats) {
    const k = new BuildingKit();
    k.at(-(radius + 1.5) * 0.72, 0, (radius + 1.5) * 0.72, -Math.PI / 4);
    k.box(0, -0.5, 0, 2.1, 0.6, 1.1, 'concrete', new THREE.Color(0x9d9a92));
    k.box(-0.3, 0.1, 0, 1.0, 0.72, 0.6, 'ribbed', new THREE.Color(0xd9d7cf));
    k.box(0.62, 0.1, 0, 0.42, 0.58, 0.42, 'concrete', new THREE.Color(0xb3281d));
    k.at(0, 0, 0);
    k.bar([POLE.x, -1.5, POLE.z], 1, POLE.h + 1.5, 0.07, 'seam', new THREE.Color(0xe8e6df), 8, 0.045);
    g.add(k.build(mats));
  }
  g.add(windsock(m.sock, wind));
  return g;
}

const POLE = { x: -11.5, z: -6.5, h: 4.6 }; // well outside a landing rotor disc

/** Gravel ring hugging the slab, fading to nothing at a ragged outer edge. */
function gravelShoulder(radius: number, material: THREE.Material): THREE.Mesh {
  const seg = 96;
  const rnd = mkRng(77);
  const pos: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const ragged = Array.from({ length: seg }, () => rnd());
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI * 2;
    const edge = 1.5 + ragged[i % seg] * 1.0;
    for (const [r, alpha] of [[0, 1], [edge * 0.55, 0.95], [edge + 0.5, 0]]) {
      const x = Math.cos(a) * (radius + r);
      const z = Math.sin(a) * (radius + r);
      pos.push(x, 0.05, z);
      uv.push(x * 0.22, z * 0.22);
      col.push(1, 1, 1, alpha);
    }
    if (i < seg) for (const k of [0, 1]) idx.push(i * 3 + k, i * 3 + 3 + k, i * 3 + 1 + k, i * 3 + 1 + k, i * 3 + 3 + k, i * 3 + 4 + k);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mesh = new THREE.Mesh(g, material);
  mesh.receiveShadow = true;
  return mesh;
}

/** Orange and white sock. It swings to the live wind and droops when the air is still. */
function windsock(material: THREE.Material, wind: { readonly value: THREE.Vector2 }): THREE.Object3D {
  const geo = new THREE.CylinderGeometry(0.16, 0.36, 2.1, 14, 10, true);
  geo.rotateZ(-Math.PI / 2); // mouth at the pole, tail along +x
  geo.translate(1.05, 0, 0);
  const pos = geo.getAttribute('position');
  const col = new Float32Array(pos.count * 3);
  const orange = new THREE.Color(0xf0641e);
  const white = new THREE.Color(0xeeebe2);
  for (let i = 0; i < pos.count; i++) (Math.floor(pos.getX(i) / 0.421) % 2 ? white : orange).toArray(col, i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, material);
  mesh.castShadow = true;
  const arm = new THREE.Group();
  arm.position.set(POLE.x, POLE.h - 0.2, POLE.z);
  arm.add(mesh);
  mesh.onBeforeRender = () => {
    const { x, y } = wind.value;
    arm.rotation.set(0, Math.atan2(-y, x), -1.15 * (1 - Math.min(1, Math.hypot(x, y) * 1.4)), 'YXZ');
  };
  return arm;
}

/** Plank jetty with driven piles, bumpers and fuel drums. Shore end at the origin, running along +x. */
export function createRealDock(length: number): THREE.Group | null {
  const mats = buildingMaterials();
  if (!mats) return null;
  const k = new BuildingKit();
  const rnd = mkRng(9);
  const deck = 0.62; // above the waves
  const w = 3.2;
  const wood = (v: number): THREE.Color => new THREE.Color(0x9a8468).multiplyScalar(v);
  for (const z of [-1.15, 0, 1.15]) k.box(length / 2, deck - 0.34, z, length, 0.24, 0.18, 'log', wood(0.55));
  const n = Math.round(length / 0.44);
  for (let i = 0; i < n; i++) k.box((i + 0.5) * 0.44, deck - 0.1 + rnd() * 0.02, (rnd() - 0.5) * 0.08, 0.4, 0.1, w, 'log', wood(0.72 + rnd() * 0.45));
  for (let x = 0.8; x < length; x += 3.4) {
    for (const s of [-1, 1]) {
      k.bar([x, -5.5, s * (w / 2 + 0.08)], 1, 5.5 + deck + 0.55 + rnd() * 0.25, 0.17, 'log', wood(0.5 + rnd() * 0.15), 9);
      k.bar([x, deck - 0.14, s * (w / 2 + 0.3)], 1, 0.3, 0.16, 'concrete', new THREE.Color(0x232323), 8);
    }
  }
  for (const [x, z, hex] of [[1.3, -1, 0xb3281d], [2.05, -1.05, 0x2f5d86], [1.7, -0.35, 0xb3281d]]) k.bar([x, deck, z], 1, 0.92, 0.33, 'ribbed', new THREE.Color(hex), 14);
  const g = k.build(mats);
  g.name = 'dock';
  return g;
}
