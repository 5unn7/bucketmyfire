import * as THREE from 'three';
import { SHEEN } from '../config';
import type { Sheen } from './sheen';
import { makeGLTFLoader } from './gltfLoader';
import type { HelicopterMesh } from './helicopter';
import { LIVERIES, paintSheet, wearSheet } from './heliPaint';

/**
 * The selectable helicopters. Each is one small file built by `scripts/build-helis.mjs` from credited masters in
 * `assets/helis/`, already in the game's frame (nose +X, on the ground at y = 0, in world units) and sorted into the few materials made
 * here; `heliPaint.ts` draws what is on the paint. Nothing on the aircraft gives off light.
 *
 * The coded Bell in `helicopter.ts` stays as the fallback if the file does not load. To change a shape, edit the script and rerun it.
 */
export interface HeliModelSpec {
  url: string;
  /** Where the hot exhaust leaves: [toward the nose, up]. */
  exhaust: readonly [number, number];
}

const BASE = import.meta.env.BASE_URL;

export const HELI_MODELS: Record<string, HeliModelSpec> = {
  'bell-205a1': { url: `${BASE}models/helis/bell-205a1.glb`, exhaust: [0.1, 2.0] },
  'bell-212': { url: `${BASE}models/helis/bell-212.glb`, exhaust: [-0.6, 2.4] },
  'uh-60': { url: `${BASE}models/helis/uh-60.glb`, exhaust: [-0.4, 2.2] },
};

/** Put the real `heliId` in place of the stand-in. Unknown ids get the Bell 205A-1, so an old save is safe. */
export function swapInModel(heli: HelicopterMesh, heliId?: string, onReady?: () => void, sheen?: Sheen, sheetSize = 2048): void {
  const id = HELI_MODELS[heliId ?? ''] ? heliId! : 'bell-205a1';
  const spec = HELI_MODELS[id];
  const { group, rotor, tailRotor } = heli;
  heli.exhaust = spec.exhaust;

  // Hidden while the real one loads, so nobody sees the wrong aircraft for a moment.
  const standIn = group.children.slice();
  for (const c of standIn) c.visible = false;

  makeGLTFLoader().load(
    spec.url,
    (gltf) => {
      const materials = coats(id, sheetSize, sheen);
      const { rotor: hub, tail: tailHub } = gltf.scene.userData as { rotor: number[]; tail: number[] };
      const model = new THREE.Group();
      model.name = 'heliModel';
      const fan = new THREE.Group();
      fan.rotation.y = Math.PI / 2; // undoes the mount's turn below
      group.clear();
      rotor.clear();
      tailRotor.clear();

      gltf.scene.updateMatrixWorld(true);
      const meshes: THREE.Mesh[] = [];
      gltf.scene.traverse((o) => (o as THREE.Mesh).isMesh && meshes.push(o as THREE.Mesh));
      for (const m of meshes) {
        const file = m.material as THREE.MeshStandardMaterial;
        const mat = materials(file.name, file, m.parent?.name.startsWith('tail') || m.name.startsWith('tail'));
        const mesh = new THREE.Mesh(unpack(m.geometry, m.matrixWorld), mat);
        mesh.name = m.name;
        const glass = file.name.startsWith('glass');
        mesh.castShadow = !glass && file.name !== 'crew' && file.name !== 'cabin';
        mesh.receiveShadow = !glass;
        if (glass) mesh.renderOrder = 3;
        (m.name.startsWith('rotor') ? rotor : m.name.startsWith('tail') ? fan : model).add(mesh);
      }

      rotor.position.fromArray(hub);
      rotor.rotation.set(0, 0, 0);
      rotor.visible = true;
      // The caller turns the tail rotor about its own X, so the mount lays that along the hub.
      const mount = new THREE.Group();
      mount.name = 'tailRotorMount';
      mount.position.fromArray(tailHub);
      mount.rotation.y = -Math.PI / 2;
      tailRotor.position.set(0, 0, 0);
      tailRotor.rotation.set(0, 0, 0);
      tailRotor.visible = true;
      tailRotor.add(fan);
      mount.add(tailRotor);
      group.add(model, rotor, mount);

      const main = blur(rotor, 'y', LIVERIES[id].tip);
      const rear = blur(fan, 'z', LIVERIES[id].tip);
      heli.setRpm = (rpm) => {
        main(rpm);
        rear(rpm);
      };
      onReady?.();
    },
    undefined,
    (err) => {
      for (const c of standIn) c.visible = true;
      console.warn('[heli] model failed to load; using the coded helicopter.', spec.url, err);
    },
  );
}

/** Quantized file geometry as plain floats in the aircraft's own frame, which is what the paint is projected from. */
function unpack(geo: THREE.BufferGeometry, place: THREE.Matrix4): THREE.BufferGeometry {
  const out = new THREE.BufferGeometry();
  out.setIndex(geo.index);
  for (const [name, a] of Object.entries(geo.attributes)) {
    const size = name === 'uv' ? 2 : 3;
    const flat = new Float32Array(a.count * size);
    for (let i = 0; i < a.count; i++) for (let j = 0; j < size; j++) flat[i * size + j] = a.getComponent(i, j);
    out.setAttribute(name, new THREE.BufferAttribute(flat, size));
  }
  return out.applyMatrix4(place);
}

/** The materials of one aircraft, made as its file asks for them. */
function coats(id: string, sheetSize: number, sheen?: Sheen) {
  const livery = LIVERIES[id];
  const sheet = paintSheet(id, sheetSize, `${BASE}brand/icon_white.svg`);
  const made = new Map<string, THREE.MeshStandardMaterial>();
  const plain = (color: number, roughness: number, metalness: number): THREE.MeshStandardMaterial =>
    new THREE.MeshStandardMaterial({ color, roughness, metalness, vertexColors: true });

  const make = (name: string, file: THREE.MeshStandardMaterial): THREE.MeshStandardMaterial => {
    let shine = 0;
    let m: THREE.MeshStandardMaterial;
    switch (name) {
      case 'paint':
      case 'paintCut': {
        m = plain(0xffffff, livery.gloss, 0.1);
        m.side = THREE.DoubleSide;
        m.shadowSide = THREE.FrontSide;
        if (file.map) {
          m.map = file.map;
          m.map.colorSpace = THREE.NoColorSpace;
          m.normalMap = file.normalMap;
        }
        m.onBeforeCompile = calmGlint;
        wearSheet(m, sheet, livery.belly, name === 'paintCut' ? 'cut' : 'solid');
        shine = SHEEN.paint;
        break;
      }
      case 'glass':
      case 'glassCut':
        m = new THREE.MeshStandardMaterial({ color: 0x10181d, roughness: 0.08, metalness: 0.2, transparent: true, opacity: 0.3, depthWrite: false });
        m.onBeforeCompile = calmGlint;
        if (name === 'glassCut') {
          m.map = file.map;
          wearSheet(m, sheet, livery.belly, 'glass');
        }
        shine = SHEEN.glass;
        break;
      case 'cabin':
        m = plain(0xd8d8d0, 0.85, 0);
        m.map = file.map;
        m.side = THREE.DoubleSide;
        break;
      case 'crew':
        m = plain(0xffffff, 0.65, 0);
        break;
      case 'lamp':
        m = plain(0xdfe6ea, 0.12, 0.6);
        break;
      case 'steel':
        m = plain(0x8a8178, 0.42, 0.85);
        break;
      case 'metal':
        m = plain(0x2c2f34, 0.5, 0.45);
        break;
      case 'hub':
        m = plain(0x565b62, 0.42, 0.7);
        break;
      default:
        m = plain(0x0e0f11, 0.8, 0); // rubber
    }
    if (!shine) m.onBeforeCompile = calmGlint;
    else sheen?.(m, shine);
    m.name = name;
    return m;
  };

  return (name: string, file: THREE.MeshStandardMaterial, tail?: boolean): THREE.MeshStandardMaterial => {
    if (name === 'blade') return bladeCoat(livery.blade, livery.tip, !!tail);
    if (!made.has(name)) made.set(name, make(name, file));
    return made.get(name)!;
  };
}

/** Blades: matt, with a warning band near the tip. They thin out as they speed up and the blur takes over. */
function bladeCoat(color: number, tip: number, tail: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.2, vertexColors: true, transparent: true, side: THREE.DoubleSide });
  const U = { uTip: { value: new THREE.Color(tip) }, uReach: { value: 1 } };
  m.userData.reach = U.uReach;
  m.defines = { ...m.defines, ...(tail ? { HELI_TAIL: '' } : {}) };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, U);
    shader.vertexShader = `varying float vOut;
uniform float uReach;
${shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      #ifdef HELI_TAIL
        vOut = length(position.xy) / uReach;
      #else
        vOut = length(position.xz) / uReach;
      #endif`,
    )}`;
    shader.fragmentShader = `varying float vOut;
uniform vec3 uTip;
${shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      #ifdef HELI_TAIL
        float band = step(0.8, vOut) + step(0.5, vOut) * step(vOut, 0.65);
      #else
        float band = step(0.93, vOut) * step(vOut, 0.985);
      #endif
      diffuseColor.rgb = mix(diffuseColor.rgb, uTip, band);`,
    )}`;
    calmGlint(shader);
  };
  return m;
}

const SMEAR = 1.1; // radians of air a blade smears across at full speed

/**
 * The turning disc: each blade drags a fading smear behind it, as a camera sees it, under blades that go faint. Returns
 * the call that sets it for a rotor speed of 0..1. The disc is lit like everything else and is left out of the wreck.
 */
function blur(hub: THREE.Object3D, axis: 'y' | 'z', tip: number): (rpm: number) => void {
  const blades = hub.children.filter((c) => c.name.includes('blade')) as THREE.Mesh[];
  if (!blades.length) return () => undefined;
  const coat = blades[0].material as THREE.MeshStandardMaterial;
  let reach = 0;
  const angles: number[] = [];
  const pos = blades[0].geometry.getAttribute('position');
  const across = (i: number): number => (axis === 'y' ? -pos.getZ(i) : pos.getY(i));
  for (let i = 0; i < pos.count; i++) reach = Math.max(reach, Math.hypot(pos.getX(i), across(i)));
  for (let i = 0; i < pos.count; i++) {
    if (Math.hypot(pos.getX(i), across(i)) < reach * 0.9) continue;
    const a = Math.atan2(across(i), pos.getX(i));
    if (!angles.some((b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b))) < 0.5)) angles.push(a);
  }
  (coat.userData.reach as { value: number }).value = reach;
  const mat = new THREE.MeshLambertMaterial({ color: 0x1c1e22, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide });
  const U = { uTip: { value: new THREE.Color(tip) }, uReach: { value: reach }, uBlades: { value: angles.length }, uFirst: { value: angles[0] } };
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, U);
    shader.vertexShader = `varying vec2 vDisc;
${shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n  vDisc = position.xy;')}`;
    shader.fragmentShader = `varying vec2 vDisc;
uniform vec3 uTip;
uniform float uReach, uBlades, uFirst;
${shader.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
      float r = length(vDisc) / uReach;
      float step1 = 6.2831853 / uBlades;
      float behind = mod(uFirst - atan(vDisc.y, vDisc.x), step1);
      float smear = pow(1.0 - clamp(behind / min(step1, ${SMEAR.toFixed(2)}), 0.0, 1.0), 1.6);
      float edge = smoothstep(0.1, 0.24, r) * (1.0 - smoothstep(0.985, 1.0, r));
      diffuseColor.rgb = mix(diffuseColor.rgb, uTip, smoothstep(0.92, 0.94, r) * 0.35 * smear);
      diffuseColor.a *= edge * (0.07 + 0.42 * smear);`,
    )}`;
  };
  const disc = new THREE.Mesh(new THREE.RingGeometry(reach * 0.1, reach, 48, 1), mat);
  disc.name = 'rotorBlur';
  disc.userData.ghost = true;
  if (axis === 'y') {
    disc.rotation.x = -Math.PI / 2;
  }
  disc.renderOrder = 4;
  disc.visible = false;
  hub.add(disc);
  return (rpm) => {
    const fast = THREE.MathUtils.smoothstep(rpm, 0.25, 0.8);
    disc.visible = fast > 0.01;
    mat.opacity = fast;
    coat.opacity = 1 - 0.55 * fast;
  };
}

/**
 * Keep the whole airframe below the level the bloom picks up. With a low sun ahead, the roof and blades glance back
 * light far brighter than white, and the bloom turned that into a helicopter on fire.
 */
export function calmGlint(shader: { fragmentShader: string }): void {
  shader.fragmentShader = shader.fragmentShader.replace(
    '#include <opaque_fragment>',
    'outgoingLight /= max(1.0, dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)) / 0.6);\n#include <opaque_fragment>',
  );
}
