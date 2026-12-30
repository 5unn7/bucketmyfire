import * as THREE from 'three';
import { calmGlint } from './heliModels';

/** A four-engined air tanker in red and white, nose along +X, about 38 units long. Its load comes out under the wing. */
export function createTanker(): { group: THREE.Group; spin(dt: number): void } {
  const group = new THREE.Group();
  group.name = 'tanker';
  const white = new THREE.MeshStandardMaterial({ color: 0xbdb9ae, roughness: 0.75, metalness: 0 });
  const red = new THREE.MeshStandardMaterial({ color: 0xa3261d, roughness: 0.75, metalness: 0 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1d2226, roughness: 0.35, metalness: 0.2 });
  const disc = new THREE.MeshStandardMaterial({ color: 0x20242a, roughness: 0.9, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide });
  for (const m of [white, red, dark]) m.onBeforeCompile = calmGlint; // no glow in the low sun
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = shadow;
    group.add(m);
    return m;
  };
  // Fuselage: a turned profile laid along X, blunt at the nose and drawn up to the tail.
  const profile = [[0, 17.2], [0.9, 16.6], [1.55, 15.2], [1.95, 13], [2.05, 9], [2.05, -4], [1.75, -9], [1.1, -14.5], [0.45, -18.5], [0, -19]].map(([r, x]) => new THREE.Vector2(r, x));
  const body = new THREE.LatheGeometry(profile.reverse(), 22).rotateZ(-Math.PI / 2);
  const at = body.attributes.position;
  for (let i = 0; i < at.count; i++) if (at.getX(i) < -4) at.setY(i, at.getY(i) + (-4 - at.getX(i)) * 0.075);
  body.computeVertexNormals();
  add(body, white);
  add(new THREE.CylinderGeometry(2.08, 2.08, 1.6, 22, 1, true).rotateZ(Math.PI / 2).translate(6.5, 0, 0), red);
  add(new THREE.BoxGeometry(11, 1.5, 2.5).translate(1.5, -2.1, 0), red); // the tank under the belly
  add(new THREE.BoxGeometry(1.5, 0.75, 2.5).translate(14.4, 0.95, 0), dark); // windscreen
  /** A tapered, swept panel from a root to a tip. */
  const panel = (root: number, tip: number, span: number, sweep: number, thick: number): THREE.BufferGeometry => {
    const s = new THREE.Shape([new THREE.Vector2(root / 2, 0), new THREE.Vector2(tip / 2 - sweep, span), new THREE.Vector2(-tip / 2 - sweep, span), new THREE.Vector2(-root / 2, 0)]);
    return new THREE.ExtrudeGeometry(s, { depth: thick, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 1 }).translate(0, 0, -thick / 2);
  };
  for (const side of [1, -1]) {
    add(panel(5.4, 2.4, 20, 0.6, 0.42).rotateX((side * Math.PI) / 2).translate(2.6, 1.5, 0), white);
    add(panel(2.5, 1.5, 2.6, 0.1, 0.46).rotateX((side * Math.PI) / 2).translate(2.0, 1.52, side * 17.3), red);
    add(panel(3.4, 1.8, 7.2, 0.8, 0.28).rotateX((side * Math.PI) / 2).translate(-16, 2, 0), white);
  }
  add(panel(5, 2.6, 7, 2.2, 0.3).translate(-15.6, 1.6, 0), red);
  const props: THREE.Mesh[] = [];
  for (const z of [-11.2, -5.6, 5.6, 11.2]) {
    add(new THREE.CapsuleGeometry(0.72, 4.2, 4, 12).rotateZ(Math.PI / 2).translate(4.4, 1.25, z), white);
    const blades = new THREE.Mesh(new THREE.BoxGeometry(0.12, 4.6, 0.3), dark);
    const cross = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.3, 4.6), dark);
    blades.add(cross);
    blades.position.set(7.4, 1.25, z);
    group.add(blades);
    props.push(blades);
    add(new THREE.CircleGeometry(2.4, 24).rotateY(Math.PI / 2).translate(7.42, 1.25, z), disc, false);
  }
  group.visible = false;
  return { group, spin: (dt) => props.forEach((p) => (p.rotation.x += dt * 31)) };
}
