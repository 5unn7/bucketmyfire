// Builds the three playable helicopters (public/models/helis/*.glb) from the credited masters in assets/helis/.
//
//   node scripts/build-helis.mjs
//
// The masters are good shapes with the wrong things on them: army textures the engine cannot read, a gunship's guns, and
// 40 cockpit dials nobody can see. This keeps the shapes, sorts them into the few materials the game paints
// (`meshes/heliPaint.ts`), and adds what was missing: pilots, the Bell 212's twin-engine cowling and longer nose, closed
// doors on the Black Hawk. Shade from nearby parts is worked out here, once, and stored in the vertex colours.
//
// Everything is written in the game's own frame: nose +X, up +Y, skids or wheels on y = 0, in world units. The main and tail rotor
// are written around their own hubs, whose places are stored in the scene's extras.

import { mkdirSync, statSync, writeFileSync } from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune, weld } from '@gltf-transform/functions';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import sharp from 'sharp';
import * as THREE from 'three';

const OUT = 'public/models/helis';
await MeshoptDecoder.ready;
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder });

// --- Reading a master: a list of loose pieces -------------------------------

/** Every connected piece of a node's mesh as { tris: [{p,n,uv}×3], box, size }, placed by `matrix`. */
function pieces(doc, name, matrix) {
  const node = doc.getRoot().listNodes().find((n) => n.getName() === name);
  const world = new THREE.Matrix4().multiplyMatrices(matrix, new THREE.Matrix4().fromArray(node.getWorldMatrix()));
  const turn = new THREE.Matrix3().getNormalMatrix(world);
  const prim = node.getMesh().listPrimitives()[0];
  const [P, N, U] = ['POSITION', 'NORMAL', 'TEXCOORD_0'].map((s) => prim.getAttribute(s));
  const index = prim.getIndices().getArray();
  const verts = [];
  const same = new Map();
  const parent = [];
  for (let i = 0; i < P.getCount(); i++) {
    const p = new THREE.Vector3(...P.getElement(i, [])).applyMatrix4(world);
    verts.push({ p, n: new THREE.Vector3(...N.getElement(i, [])).applyMatrix3(turn).normalize(), uv: U ? U.getElement(i, []).slice(0, 2) : [0, 0] });
    const key = p.toArray().map((v) => Math.round(v * 1200)).join();
    if (!same.has(key)) same.set(key, i);
    parent.push(same.get(key));
  }
  const find = (a) => {
    while (parent[a] !== a) a = parent[a] = parent[parent[a]];
    return a;
  };
  for (let i = 0; i < index.length; i += 3) for (const k of [1, 2]) parent[find(index[i + k])] = find(index[i]);
  const out = new Map();
  for (let i = 0; i < index.length; i += 3) {
    const root = find(index[i]);
    if (!out.has(root)) out.set(root, { tris: [], box: new THREE.Box3() });
    const piece = out.get(root);
    const tri = [0, 1, 2].map((k) => verts[index[i + k]]);
    piece.tris.push(tri);
    tri.forEach((v) => piece.box.expandByPoint(v.p));
  }
  return [...out.values()].map((q) => ({ ...q, mid: q.box.getCenter(new THREE.Vector3()), size: q.box.getSize(new THREE.Vector3()) }));
}

const trisOf = (list) => list.flatMap((p) => p.tris);

/** Triangles of a Three geometry, optionally tinted (pilots carry their own colours). */
function fromGeometry(geo, tint) {
  const g = geo.index ? geo.toNonIndexed() : geo;
  const [P, N] = [g.attributes.position, g.attributes.normal];
  const out = [];
  for (let i = 0; i < P.count; i += 3)
    out.push([0, 1, 2].map((k) => ({ p: new THREE.Vector3().fromBufferAttribute(P, i + k), n: new THREE.Vector3().fromBufferAttribute(N, i + k), uv: [0, 0], tint })));
  return out;
}

const move = (tris, f) => tris.map((t) => t.map((v) => ({ ...v, p: f(v.p.clone()) })));

/** Flat-shaded input smoothed where faces meet at less than `limit` degrees. */
function smooth(tris, limit = 40) {
  const at = new Map();
  const faces = tris.map((t) => {
    const n = new THREE.Vector3().crossVectors(t[1].p.clone().sub(t[0].p), t[2].p.clone().sub(t[0].p));
    t.forEach((v) => {
      const k = v.p.toArray().map((x) => Math.round(x * 2000)).join();
      if (!at.has(k)) at.set(k, []);
      at.get(k).push(n);
    });
    return n;
  });
  const cos = Math.cos((limit * Math.PI) / 180);
  return tris.map((t, i) =>
    t.map((v) => {
      const n = new THREE.Vector3();
      const own = faces[i].clone().normalize();
      for (const f of at.get(v.p.toArray().map((x) => Math.round(x * 2000)).join())) if (f.clone().normalize().dot(own) > cos) n.add(f);
      return { ...v, n: n.normalize() };
    }),
  );
}

// --- Parts the masters lack -------------------------------------------------

/** Skin a run of rounded-box sections along X: { x, y, w, up, down, n }. */
function loft(sections, around = 28, capped = [true, true]) {
  const ring = (s) =>
    Array.from({ length: around }, (_, j) => {
      const a = (j / around) * Math.PI * 2;
      const [c, d] = [Math.cos(a), Math.sin(a)];
      return new THREE.Vector3(s.x, s.y + (d > 0 ? s.up : s.down) * Math.sign(d) * Math.abs(d) ** (2 / s.n), s.w * Math.sign(c) * Math.abs(c) ** (2 / s.n) + (s.z ?? 0));
    });
  const rings = sections.map(ring);
  const tris = [];
  const add = (...p) => tris.push(p.map((q) => ({ p: q, n: new THREE.Vector3(), uv: [0, 0] })));
  for (let i = 0; i < rings.length - 1; i++)
    for (let j = 0; j < around; j++) {
      const k = (j + 1) % around;
      // sections run nose to tail
      add(rings[i][j], rings[i][k], rings[i + 1][k]);
      add(rings[i][j], rings[i + 1][k], rings[i + 1][j]);
    }
  const cap = (s, r, front) => {
    const mid = new THREE.Vector3(s.x, s.y + (s.up - s.down) / 2, s.z ?? 0);
    for (let j = 0; j < around; j++) front ? add(mid, r[(j + 1) % around], r[j]) : add(mid, r[j], r[(j + 1) % around]);
  };
  if (capped[0]) cap(sections[0], rings[0], true);
  if (capped[1]) cap(sections.at(-1), rings.at(-1), false);
  return smooth(tris, 50);
}

/** A tapered limb from `a` to `b`. */
function limb(a, b, r0, r1, tint, seg = 8) {
  const [from, to] = [new THREE.Vector3(...a), new THREE.Vector3(...b)];
  const dir = to.clone().sub(from);
  const g = new THREE.CylinderGeometry(r1, r0, dir.length(), seg, 1);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()));
  g.translate(...from.add(to).multiplyScalar(0.5).toArray());
  return fromGeometry(g, tint);
}
const ball = (at, r, tint, sx = 1, sy = 1, sz = 1) => fromGeometry(new THREE.SphereGeometry(r, 12, 9).scale(sx, sy, sz).translate(...at), tint);

/** A pilot in a flight suit and helmet, sitting with hips at `(x, y, z)` and hands on the controls. */
function pilot(x, y, z, helmet) {
  const suit = 0x2c3a4a;
  const vest = 0x8a6a2a;
  const glove = 0x23201c;
  const at = (dx, dy, dz) => [x + dx, y + dy, z + dz];
  const out = [
    ...fromGeometry(new THREE.CapsuleGeometry(0.13, 0.26, 3, 10).scale(0.8, 1, 1.15).translate(...at(0.0, 0.29, 0)), suit),
    ...fromGeometry(new THREE.CapsuleGeometry(0.13, 0.16, 3, 10).scale(0.86, 1, 1.0).translate(...at(0.02, 0.32, 0)), vest),
    ...ball(at(0.03, 0.66, 0), 0.128, helmet, 1.08, 1.02, 0.98),
    ...ball(at(0.075, 0.645, 0), 0.108, 0x0a0c0f, 1.02, 0.72, 0.98), // visor
    ...ball(at(0.07, 0.575, 0), 0.075, 0xb88a6c, 1, 1, 0.9), // chin
    ...limb(at(0, 0.5, 0), at(0.02, 0.58, 0), 0.06, 0.06, 0xb88a6c),
  ];
  for (const s of [-1, 1]) {
    out.push(
      ...limb(at(0, 0.45, s * 0.16), at(0.12, 0.24, s * 0.21), 0.055, 0.05, suit),
      ...limb(at(0.12, 0.24, s * 0.21), at(0.33, 0.24, s * 0.12), 0.048, 0.04, suit),
      ...ball(at(0.35, 0.24, s * 0.12), 0.045, glove),
      ...limb(at(0.02, 0.06, s * 0.08), at(0.38, 0.1, s * 0.12), 0.085, 0.07, suit),
      ...limb(at(0.38, 0.1, s * 0.12), at(0.58, -0.2, s * 0.12), 0.065, 0.05, suit),
      ...ball(at(0.62, -0.21, s * 0.12), 0.055, glove, 1.5, 0.7, 0.8),
    );
  }
  return out;
}

// --- Shade from nearby parts ------------------------------------------------

/** A small bounding-volume tree over triangles, answering "is anything within `reach` along this ray?". */
class Blockers {
  constructor(tris) {
    this.t = tris.map((t) => t.map((v) => v.p));
    this.root = this.build(this.t.map((_, i) => i));
  }
  build(ids) {
    const box = new THREE.Box3();
    for (const i of ids) for (const p of this.t[i]) box.expandByPoint(p);
    if (ids.length <= 6) return { box, ids };
    const s = box.getSize(new THREE.Vector3());
    const axis = s.x > s.y && s.x > s.z ? 'x' : s.y > s.z ? 'y' : 'z';
    const key = (i) => this.t[i][0][axis] + this.t[i][1][axis] + this.t[i][2][axis];
    ids.sort((a, b) => key(a) - key(b));
    const half = ids.length >> 1;
    return { box, a: this.build(ids.slice(0, half)), b: this.build(ids.slice(half)) };
  }
  hit(ray, reach, node = this.root) {
    const p = ray.intersectBox(node.box, _hit);
    if (!p || (p.distanceTo(ray.origin) > reach && !node.box.containsPoint(ray.origin))) return Infinity;
    if (node.ids) {
      let best = Infinity;
      for (const i of node.ids) {
        const q = ray.intersectTriangle(...this.t[i], false, _hit);
        if (q) best = Math.min(best, q.distanceTo(ray.origin));
      }
      return best <= reach ? best : Infinity;
    }
    return Math.min(this.hit(ray, reach, node.a), this.hit(ray, reach, node.b));
  }
}
const _hit = new THREE.Vector3();

const RAYS = Array.from({ length: 40 }, (_, i) => {
  const y = Math.sqrt(1 - (i + 0.5) / 40);
  const a = i * 2.399963;
  return new THREE.Vector3(Math.cos(a) * Math.sqrt(1 - y * y), y, Math.sin(a) * Math.sqrt(1 - y * y));
});

function shade(parts, opaque) {
  const blockers = new Blockers(opaque.flatMap((k) => parts[k] ?? []));
  const known = new Map();
  const up = new THREE.Vector3(0, 1, 0);
  const q = new THREE.Quaternion();
  const ray = new THREE.Ray();
  const REACH = 1.6;
  for (const tris of Object.values(parts))
    for (const t of tris)
      for (const v of t) {
        const key = [...v.p.toArray().map((x) => Math.round(x * 300)), ...v.n.toArray().map((x) => Math.round(x * 4))].join();
        if (!known.has(key)) {
          q.setFromUnitVectors(up, v.n);
          let open = 0;
          for (const r of RAYS) {
            ray.direction.copy(r).applyQuaternion(q);
            ray.origin.copy(v.p).addScaledVector(v.n, 0.015).addScaledVector(ray.direction, 0.01);
            const d = blockers.hit(ray, REACH);
            open += d === Infinity ? 1 : 0.55 * (d / REACH);
          }
          known.set(key, v.tint === undefined ? open / RAYS.length : 0.5 + (0.5 * open) / RAYS.length); // the crew must read through glass
        }
        v.shade = known.get(key);
      }
}

// --- Writing ----------------------------------------------------------------

/** `parts` = { material: triangles }. `rotor`/`tail` = { at, parts }. `textures` = { material: { slot: Buffer } }. */
async function write(name, parts, rotor, tail, textures = {}) {
  shade(parts, Object.keys(parts).filter((k) => !k.startsWith('glass')));
  const doc = new Document();
  const buffer = doc.createBuffer();
  const scene = doc.createScene(name);
  scene.setExtras({ rotor: rotor.at.map((v) => +v.toFixed(4)), tail: tail.at.map((v) => +v.toFixed(4)) });
  const material = new Map();
  const matOf = (key) => {
    if (material.has(key)) return material.get(key);
    const m = doc.createMaterial(key);
    for (const [slot, image] of Object.entries(textures[key] ?? {})) {
      const t = doc.createTexture(`${key}-${slot}`).setImage(image).setMimeType('image/webp');
      if (slot === 'color') m.setBaseColorTexture(t);
      if (slot === 'normal') m.setNormalTexture(t);
    }
    material.set(key, m);
    return m;
  };
  let count = 0;
  const add = (group, key, tris) => {
    if (!tris.length) return;
    count += tris.length;
    const flat = tris.flat();
    const attr = (type, size, f) => {
      const a = new Float32Array(flat.length * size);
      flat.forEach((v, i) => a.set(f(v), i * size));
      return doc.createAccessor().setType(type).setArray(a).setBuffer(buffer);
    };
    const c = new THREE.Color();
    const prim = doc.createPrimitive().setMaterial(matOf(key))
      .setAttribute('POSITION', attr('VEC3', 3, (v) => v.p.toArray()))
      .setAttribute('NORMAL', attr('VEC3', 3, (v) => v.n.toArray()))
      .setAttribute('COLOR_0', attr('VEC3', 3, (v) => {
        const s = v.shade ?? 1;
        return v.tint === undefined ? [s, s, s] : c.setHex(v.tint).multiplyScalar(s).toArray();
      }));
    if (textures[key]) prim.setAttribute('TEXCOORD_0', attr('VEC2', 2, (v) => v.uv));
    scene.addChild(doc.createNode(`${group}:${key}`).setMesh(doc.createMesh(`${group}:${key}`).addPrimitive(prim)));
  };
  for (const [k, tris] of Object.entries(parts)) add('body', k, tris);
  for (const [group, r] of [['rotor', rotor], ['tail', tail]]) for (const [k, tris] of Object.entries(r.parts)) add(group, k, move(tris, (p) => p.sub(new THREE.Vector3(...r.at))));
  await doc.transform(weld(), dedup({ propertyTypes: ['Accessor', 'Texture'] }), prune({ keepAttributes: true, keepExtras: true }), meshopt({ encoder: MeshoptEncoder, level: 'medium', quantizePosition: 14, quantizeNormal: 8 }));
  mkdirSync(OUT, { recursive: true });
  writeFileSync(`${OUT}/${name}.glb`, await io.writeBinary(doc));
  console.log(`${name}: ${count} triangles, ${Math.round(statSync(`${OUT}/${name}.glb`).size / 1024)} KB`);
}

const frame = (turn, scale, x, y) =>
  new THREE.Matrix4().makeTranslation(x, y, 0).multiply(new THREE.Matrix4().makeRotationY(turn)).multiply(new THREE.Matrix4().makeScale(scale, scale, scale));

// --- The Bells --------------------------------------------------------------

async function bells() {
  const src = await io.read('assets/helis/huey.glb');
  const S = 10.5 / 12.56; // 10.5 units nose to tail: the ruler the world is built to
  const M = frame(Math.PI, S, -1.86 * S, 2.0 * S);
  const get = (n) => pieces(src, `Object_${n}`, M);

  const shell = get(22);
  const isSkid = (p) => p.box.max.y < 0.42 && p.size.y < 0.4 && (p.size.x > 2 || p.size.z > 1.5);
  const isLamp = (p) => p.box.max.y < 0.5 && !isSkid(p) && p.size.x < 0.2;
  const fit = get(24);
  const isCowl = (p) => Math.abs(p.mid.z) < 0.05 && p.box.min.y > 1.45 && p.box.max.x < 3.2 && p.box.min.x > -0.2 && p.size.x > 0.01;
  const isFrame = (p) => Math.abs(p.mid.z) > 0.85 && p.box.min.y > 0.95 && p.size.y > 0.4; // rubber round the cabin windows
  const isStab = (p) => p.size.z > 2 && p.mid.x < -1.5;
  const cabin = [...get(15), ...get(16), ...get(17), ...get(18)].filter((p) => p.size.length() > 0.12);
  const glass = get(27).filter((p) => p.size.length() > 0.25);
  const head = get(13);
  const tail = get(3).sort((a, b) => b.tris.length - a.tris.length); // hub, gearbox, then the rest

  const common = {
    paint: [...shell.filter((p) => !isSkid(p) && !isLamp(p)), ...fit.filter(isStab)],
    metal: [...shell.filter(isSkid), ...fit.filter((p) => !isCowl(p) && !isFrame(p) && !isStab(p)), tail[1]],
    rubber: fit.filter(isFrame),
    lamp: shell.filter(isLamp),
  };
  const cowl = fit.filter(isCowl);
  const pilots = [...pilot(3.94, 0.94, 0.43, 0xe9e6dc), ...pilot(3.94, 0.94, -0.43, 0xc4232c)];
  const cabinSkin = { color: await cabinTexture(src) };
  const blade = (p) => p.size.x > 3;
  const hub = [(4.765 - 1.86) * S, (1.59 + 2) * S, 0];
  const rotor = { at: hub, parts: { blade: trisOf(head.filter(blade)), hub: trisOf(head.filter((p) => !blade(p))) } };
  const tailHub = tail[0].mid.toArray();
  const fan = tail.filter((_, i) => i !== 1);
  const tailBlade = (p) => p.size.x > 0.8;
  const tailRotor = { at: tailHub, parts: { blade: trisOf(fan.filter(tailBlade)), hub: trisOf(fan.filter((p) => !tailBlade(p))) } };

  await write('bell-205a1', {
    paint: trisOf([...common.paint, ...cowl]),
    metal: trisOf(common.metal),
    rubber: trisOf(common.rubber),
    lamp: trisOf(common.lamp),
    cabin: trisOf(cabin),
    crew: pilots,
    glass: trisOf(glass),
  }, rotor, tailRotor, { cabin: cabinSkin });

  // The 212 is the same airframe with a longer nose and two engines side by side under a broad cowling.
  const nose = (p) => {
    const t = Math.max(0, (p.x - 4.3) / 0.95);
    const low = THREE.MathUtils.smoothstep(1.42 - p.y, 0, 0.35);
    p.x += 0.5 * t ** 1.25 * low;
    p.y -= 0.05 * t * t * low;
    return p;
  };
  const stretch = (list) => move(trisOf(list), nose);
  const housing = loft([
    { x: 3.62, y: 1.78, w: 0.2, up: 0.03, down: 0.12, n: 2.4 },
    { x: 3.42, y: 1.78, w: 0.4, up: 0.16, down: 0.14, n: 2.8 },
    { x: 3.05, y: 1.78, w: 0.52, up: 0.42, down: 0.16, n: 3.2 },
    { x: 2.72, y: 1.78, w: 0.58, up: 0.6, down: 0.2, n: 3.6 },
    { x: 2.3, y: 1.78, w: 0.61, up: 0.67, down: 0.22, n: 4 },
    { x: 1.5, y: 1.78, w: 0.62, up: 0.66, down: 0.24, n: 4 },
    { x: 0.8, y: 1.78, w: 0.6, up: 0.6, down: 0.26, n: 3.8 },
    { x: 0.2, y: 1.78, w: 0.54, up: 0.48, down: 0.28, n: 3.4 },
    { x: -0.25, y: 1.78, w: 0.42, up: 0.3, down: 0.28, n: 3 },
    { x: -0.7, y: 1.78, w: 0.22, up: 0.1, down: 0.2, n: 2.4 },
  ]);
  const scoops = [];
  const dark = [];
  const pipes = [];
  for (const s of [-1, 1]) {
    const mouth = { x: 2.62, y: 2.1, w: 0.13, up: 0.2, down: 0.2, n: 5, z: s * 0.66 };
    scoops.push(...loft([mouth, { ...mouth, x: 2.2, w: 0.14 }, { ...mouth, x: 1.6, w: 0.1, up: 0.17, down: 0.17, z: s * 0.62 }, { ...mouth, x: 1.2, w: 0.03, up: 0.1, down: 0.1, z: s * 0.58 }], 20, [false, true]));
    dark.push(...loft([{ ...mouth, x: 2.6, w: 0.115, up: 0.185, down: 0.185 }, { ...mouth, x: 2.59, w: 0.115, up: 0.185, down: 0.185 }], 20));
    dark.push(...loft([{ x: 1.05, y: 2.12, w: 0.012, up: 0.11, down: 0.11, n: 6, z: s * 0.598 }, { x: 0.5, y: 2.08, w: 0.012, up: 0.09, down: 0.09, n: 6, z: s * 0.572 }], 12)); // oil cooler grille
    // The two exhausts, kicked up and out over the boom.
    const run = [new THREE.Vector3(0.35, 2.12, s * 0.24), new THREE.Vector3(-0.1, 2.2, s * 0.26), new THREE.Vector3(-0.55, 2.36, s * 0.33)];
    const curve = new THREE.CatmullRomCurve3(run);
    pipes.push(...fromGeometry(new THREE.TubeGeometry(curve, 10, 0.17, 16)));
    const lip = new THREE.TorusGeometry(0.168, 0.018, 6, 18).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangent(1))).translate(...run[2].toArray());
    pipes.push(...fromGeometry(lip));
    const throat = new THREE.CircleGeometry(0.16, 16).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), curve.getTangent(1))).translate(...curve.getPoint(0.93).toArray());
    dark.push(...fromGeometry(throat));
  }
  const sorted = (list) => trisOf(list);
  await write('bell-212', {
    paint: [...stretch(common.paint), ...housing, ...scoops],
    metal: stretch(common.metal),
    steel: pipes,
    rubber: [...sorted(common.rubber), ...dark],
    lamp: stretch(common.lamp),
    cabin: stretch(cabin),
    crew: pilots.map((t) => t.map((v) => ({ ...v, tint: v.tint === 0xc4232c ? 0xe09a1f : v.tint }))),
    glass: stretch(glass),
  }, rotor, tailRotor, { cabin: cabinSkin });
}

/** The cabin's own texture, with the ambulance-orange walls turned the grey-green of a working aircraft. */
async function cabinTexture(src) {
  const mat = src.getRoot().listMaterials().find((m) => m.getName() === 'DefaultWhite_interior.png');
  const image = mat.getExtension('KHR_materials_pbrSpecularGlossiness').getDiffuseTexture().getImage();
  const { data, info } = await sharp(image).resize(1024, 1024).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 3) {
    const [r, g, b] = [data[i], data[i + 1], data[i + 2]];
    if (r - b < 40) continue;
    const l = 0.4 * r + 0.5 * g + 0.1 * b;
    [data[i], data[i + 1], data[i + 2]] = [l * 0.95, l * 0.98, l * 0.9];
  }
  return sharp(data, { raw: info }).webp({ quality: 80 }).toBuffer();
}

// --- The Black Hawk ---------------------------------------------------------

async function hawk() {
  const DIR = 'assets/helis/blackhawk';
  const src = await io.read(`${DIR}/scene.gltf`);
  const S = 12 / 15.04;
  const M = frame(Math.PI / 2, S, 0.79 * S, 0.04 * S);
  const get = (n) => pieces(src, `Object_${n}`, M);
  const doors = get(6);
  const slider = doors.filter((p) => p.mid.x < 1.6);
  const side = doors.filter((p) => p.tris.length > 130 && p.size.x < 0.4 && p.size.y > 0.6 && p.mid.x > 3.5);
  // Both cabin doors slide forward to shut, and the gunners' windows close; the guns and their belts stay behind.
  const shut = (list, d) => move(trisOf(list), (p) => p.setX(p.x + d));
  const shell = get(8);
  const wheel = (p) => p.tris.length < 100 && ((Math.abs(p.size.x - p.size.y) < 0.03 && p.size.y > 0.25 && p.box.max.y < 0.5));
  const gear = (p) => p.box.max.y < 0.85 && !wheel(p) && p.tris.length < 200;
  const body = shell.filter((p) => !wheel(p) && !gear(p));
  const head = get(10);
  const blade = (p) => p.size.x > 2 && p.size.z > 2;
  const fan = get(4);
  const fanBox = fan.reduce((b, p) => b.union(p.box), new THREE.Box3());
  const paint = [...trisOf(body), ...shut(slider, DOOR), ...shut(side, SIDE)];
  // Triangles that may hold a window go into their own part, so only they pay for being cut.
  const inside = (t, [x, y, w, h]) => {
    const u = t.map((v) => (v.uv[0] - Math.floor(v.uv[0])) * 1024);
    const q = t.map((v) => (v.uv[1] - Math.floor(v.uv[1])) * 1024);
    return Math.max(...u) > x && Math.min(...u) < x + w && Math.max(...q) > y && Math.min(...q) < y + h;
  };
  const near = (t) => [...WINDOWS, WINDSCREEN].some((r) => inside(t, r));
  const cut = paint.filter(near);
  // Seats, a dash and a rear wall: the source is hollow, and its windows are now real ones.
  const block = (x, y, z, w, h, d, lean = 0) => fromGeometry(new THREE.BoxGeometry(w, h, d).rotateZ(lean).translate(x, y, z));
  const furniture = [...block(3.72, 1.2, 0, 0.05, 1.3, 1.6), ...block(5.12, 1.0, 0, 0.3, 0.34, 1.3, -0.25), ...block(4.8, 0.88, 0, 0.7, 0.2, 0.22)];
  for (const z of [-0.4, 0.4]) furniture.push(...block(4.16, 1.26, z, 0.12, 0.76, 0.42, 0.12), ...block(4.42, 0.9, z, 0.5, 0.12, 0.44));
  const normal = await sharp(`${DIR}/textures/UH60M_normal.png`).webp({ quality: 88 }).toBuffer();
  const color = await hawkGrime(`${DIR}/textures/UH60M_diffuse.png`);
  const skin = { normal, color };
  await write('uh-60', {
    paint: paint.filter((t) => !near(t)),
    paintCut: cut,
    glassCut: cut.map((t) => t.map((v) => ({ ...v }))),
    metal: trisOf(shell.filter(gear)),
    rubber: [...trisOf(shell.filter(wheel)), ...furniture],
    crew: [...pilot(4.32, 0.92, 0.4, 0xe9e6dc), ...pilot(4.32, 0.92, -0.4, 0xd7b31c)],
  }, { at: [(2.297 + 0.79) * S, (3.78 + 0.04) * S, 0], parts: { blade: trisOf(head.filter(blade)), hub: trisOf(head.filter((p) => !blade(p))) } },
  { at: fanBox.getCenter(new THREE.Vector3()).toArray(), parts: { blade: trisOf(fan) } }, { paint: skin, paintCut: skin, glassCut: { color } });
}
const DOOR = 1.5;
const SIDE = -0.45;

/** The army skin reduced to what is worth keeping: grilles, seams and dirt, as light and dark around white. No lettering. */
async function hawkGrime(file) {
  const { data, info } = await sharp(file).removeAlpha().greyscale().raw().toBuffer({ resolveWithObject: true });
  const W = info.width;
  const out = Buffer.alloc(data.length * 4);
  const lum = Uint8Array.from(data, (v) => Math.min(255, (v / 36) * 128)); // plain army green becomes one half
  const each = ([x, y, w, h], f) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) f(j * W + i);
  };
  for (const r of [[405, 70, 245, 110], [860, 130, 85, 70], [860, 710, 85, 40]]) each(r, (i) => (lum[i] = 128));
  const open = new Uint8Array(data.length);
  for (const r of WINDOWS) each(r, (i) => (open[i] = data[i] < 8 ? 1 : 0));
  each(WINDSCREEN, (i) => (open[i] = 1));
  for (let i = 0; i < data.length; i++) out.set([lum[i], lum[i], lum[i], open[i] ? 0 : 255], i * 4);
  return sharp(out, { raw: { width: W, height: info.height, channels: 4 } }).webp({ quality: 80, alphaQuality: 100, exact: true }).toBuffer();
}
// Where the army skin painted its windows, in its own pixels: [left, top, width, height].
const WINDOWS = [[100, 445, 80, 72], [376, 454, 44, 56], [785, 604, 42, 52]];
const WINDSCREEN = [180, 155, 119, 94];

const only = process.argv[2];
if (!only || only === 'bells') await bells();
if (!only || only === 'hawk') await hawk();
