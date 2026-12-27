import * as THREE from 'three';

/** Crates in a cargo net, hung from the longline for a supply run. Centred on its own origin like the bucket; the net gathers at `topAnchorY`. */
export function createCargoNet(): { group: THREE.Group; topAnchorY: number } {
  const group = new THREE.Group();
  group.name = 'cargo-net';
  const topAnchorY = 2;
  const box = new THREE.BoxGeometry(1, 1, 1);
  const crate = (color: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, turn: number): void => {
    const m = new THREE.Mesh(box, new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
    m.position.set(x, y, z);
    m.scale.set(sx, sy, sz);
    m.rotation.y = turn;
    m.castShadow = true;
    group.add(m);
  };
  crate(0x6d5638, 0, -0.62, 0, 1.75, 0.14, 1.75, 0); // pallet
  crate(0x9a7b4f, -0.4, -0.2, 0.05, 0.8, 0.7, 1.4, 0.04);
  crate(0xb7ab92, 0.42, -0.24, -0.36, 0.78, 0.62, 0.7, -0.06);
  crate(0x4d6272, 0.42, -0.27, 0.42, 0.7, 0.56, 0.66, 0.1);
  crate(0x8a4b32, -0.1, 0.35, 0, 0.9, 0.42, 0.8, 0.3);
  // The net: ropes from under the pallet, over the load and up to the hook, tied across by rings.
  const line: number[] = [];
  const at = (k: number, r: number, y: number): [number, number, number] => {
    const a = (k / 12) * Math.PI * 2;
    const sq = 1 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a))); // a square load, not a round one
    return [Math.cos(a) * r * sq, y, Math.sin(a) * r * sq];
  };
  const rings: [number, number][] = [[0.9, -0.7], [0.94, -0.3], [0.88, 0.12], [0.62, 0.62], [0.05, topAnchorY]];
  for (let k = 0; k < 12; k++) {
    for (let i = 1; i < rings.length; i++) line.push(...at(k, ...rings[i - 1]), ...at(k, ...rings[i]));
    for (let i = 0; i < rings.length - 1; i++) line.push(...at(k, ...rings[i]), ...at(k + 1, ...rings[i]));
  }
  const net = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(line, 3)), new THREE.LineBasicMaterial({ color: 0x23251f }));
  group.add(net);
  group.visible = false;
  return { group, topAnchorY };
}

/** A covered stretcher clamped outside the cabin above the skid, the way small rescue helicopters carry one. Nose along +X. */
export function createStretcher(): THREE.Group {
  const group = new THREE.Group();
  group.name = 'stretcher';
  const steel = new THREE.MeshStandardMaterial({ color: 0x8b9096, roughness: 0.5, metalness: 0.4 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    group.add(m);
    return m;
  };
  const bar = new THREE.CylinderGeometry(0.035, 0.035, 1.8, 6).rotateZ(Math.PI / 2);
  for (const z of [-0.28, 0.28]) add(bar, steel, 0, 0, z);
  const cross = new THREE.CylinderGeometry(0.03, 0.03, 0.9, 6).rotateX(Math.PI / 2);
  for (const x of [-0.6, 0.6]) add(cross, steel, x, -0.03, 0.2);
  const blanket = new THREE.CapsuleGeometry(0.24, 1.05, 4, 10).rotateZ(Math.PI / 2).scale(1, 0.62, 1);
  add(blanket, new THREE.MeshStandardMaterial({ color: 0xc4532f, roughness: 0.95 }), -0.12, 0.13, 0);
  add(new THREE.SphereGeometry(0.13, 10, 8), new THREE.MeshStandardMaterial({ color: 0xe8e4da, roughness: 0.7 }), 0.72, 0.15, 0); // helmet
  const strap = new THREE.BoxGeometry(0.07, 0.34, 0.53);
  for (const x of [-0.5, 0.25]) add(strap, new THREE.MeshStandardMaterial({ color: 0x1f2123, roughness: 0.8 }), x, 0.13, 0);
  group.visible = false;
  return group;
}
