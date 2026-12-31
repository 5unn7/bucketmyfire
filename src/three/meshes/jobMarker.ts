import * as THREE from 'three';
import { ROAM, MISSIONS } from '../config';
import { createLandingZone } from './landingZone';
import type { Stop } from '../roam/JobBoard';

const ROOF_RING = 0.68;

/** Shows the stop a job wants next: the crew landing mark for a touchdown, or a ring in the air for a gate with the one after it fainter. */
export class JobMarker {
  private readonly ring = createLandingZone();
  private readonly column = createLandingZone(false, MISSIONS.zoneSmoke, false); // over a helipad, which has its own markings
  private readonly water = createLandingZone(false, ROAM.fires.waterMark, false); // where an empty bucket can be filled
  private readonly rings: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>[];
  private readonly group = new THREE.Group();
  private shown: Stop | null = null;

  constructor(scene: THREE.Scene, private readonly groundAt: (x: number, z: number) => number) {
    const ring = new THREE.TorusGeometry(ROAM.jobs.gateRadius, 1.7, 10, 56);
    this.rings = [0.9, 0.32].map((opacity) => new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: MISSIONS.zoneSmoke, transparent: true, opacity, depthWrite: false })));
    for (const z of [this.ring, this.column, this.water]) z.setState('active');
    this.group.name = 'JobMarker';
    this.group.add(this.ring.group, this.column.group, this.water.group, ...this.rings);
    for (const o of this.group.children) o.visible = false;
    scene.add(this.group);
  }

  /** Stands on the water to fill from, or goes away. */
  showWater(at: { x: number; y: number; z: number } | null): void {
    this.water.group.visible = !!at;
    if (at) this.water.group.position.set(at.x, at.y, at.z);
  }

  update(stop: Stop | null, after: Stop | null, eye: THREE.Vector3): void {
    if (stop !== this.shown) {
      this.shown = stop;
      for (const z of [this.ring, this.column]) {
        z.group.visible = (stop?.kind === 'land' && z === (stop.pad ? this.column : this.ring)) || (stop?.kind === 'fill' && z === this.column);
        if (z.group.visible) z.group.position.set(stop!.x, stop!.y ?? this.groundAt(stop!.x, stop!.z), stop!.z);
      }
      const size = stop?.y === undefined ? 1 : ROOF_RING; // drawn to fit on the roof
      this.ring.group.scale.set(size, 1, size);
      [stop, after].forEach((s, k) => {
        const ring = this.rings[k];
        ring.visible = s?.kind === 'gate';
        if (s?.kind !== 'gate') return;
        ring.position.set(s.x, s.y!, s.z);
        ring.rotation.y = s.facing! + Math.PI / 2; // the hole faces along the course
      });
    }
    for (const z of [this.ring, this.column, this.water]) if (z.group.visible) z.setViewDistance(z.group.position.distanceTo(eye));
  }
}
