import * as THREE from 'three';
import { FIRE3D, FIREHEAD } from '../config';

/**
 * Fire-HEAD chevrons — the "where do I drop?" read. Wildfire suppression is about hitting the HEAD
 * (the hot, downwind-advancing front), not the flanks or the burned-out heel. This is a FIXED pool of
 * flat ground arrowheads (one per possible rendered fire, `FIRE3D.maxActive`) that Game positions on
 * each fire's leading edge, ROTATED to point the way the fire is running, scaled by its size class, and
 * faded by how hot it is relative to the strongest head — so the priority drop zone pops at a glance.
 *
 * One shared geometry; per-slot `MeshBasicMaterial` for independent opacity. Built once, mutated per
 * frame — zero per-frame allocation, no shader recompile (honours the mobile-60fps invariants). The
 * hot amber colour is deliberately distinct from the green predicted-impact ring (`DropMarker`).
 */
export class FireHeadMarkers {
  private readonly meshes: THREE.Mesh[] = [];
  private readonly mats: THREE.MeshBasicMaterial[] = [];

  constructor(scene: THREE.Scene) {
    const geom = chevronGeom();
    for (let i = 0; i < FIRE3D.maxActive; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: FIREHEAD.color,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        depthTest: false, // a guide mark: a hillside or tree must not cut pieces out of it
        side: THREE.DoubleSide,
      });
      const m = new THREE.Mesh(geom, mat);
      m.visible = false;
      m.frustumCulled = false; // tiny + moved each frame; skip the cull test
      m.renderOrder = 3; // draw over the terrain (and the green drop ring)
      scene.add(m);
      this.meshes.push(m);
      this.mats.push(mat);
    }
  }

  /**
   * Place head chevron `i` at world (x,z) on the ground, pointing along the unit downwind vector
   * (wx,wz), sized by the fire's size class, at `opacity`. Slots are filled compactly (0..shown-1).
   */
  show(i: number, x: number, z: number, groundY: number, wx: number, wz: number, size: number, opacity: number): void {
    const m = this.meshes[i];
    m.position.set(x, groundY + FIREHEAD.lift, z);
    m.rotation.y = Math.atan2(-wz, wx); // local +X (the chevron tip) → world (wx,wz)
    const s = FIREHEAD.sizeBase + FIREHEAD.sizePerSize * size;
    m.scale.set(s, 1, s);
    this.mats[i].opacity = opacity;
    m.visible = true;
  }

  /** Hide every slot from `n` upward (the fires that aren't heads this frame). */
  hideFrom(n: number): void {
    for (let i = n; i < this.meshes.length; i++) this.meshes[i].visible = false;
  }
}

/** Two slim chevrons in the XZ plane, pointing +X: read as a direction, never as a solid piece of something. */
function chevronGeom(): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const v: number[] = [];
  const w = 0.2; // stroke width along X
  for (const tip of [0.4, 1.0]) {
    for (const side of [-1, 1]) {
      const a = [tip, 0];
      const b = [tip - 0.62, 0.8 * side];
      v.push(a[0], 0, a[1], b[0], 0, b[1], b[0] - w, 0, b[1], a[0], 0, a[1], b[0] - w, 0, b[1], a[0] - w, 0, a[1]);
    }
  }
  g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return g;
}
