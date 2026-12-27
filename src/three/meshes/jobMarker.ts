import * as THREE from 'three';
import { ROAM, MISSIONS } from '../config';
import { createLandingZone } from './landingZone';
import type { Stop } from '../roam/JobBoard';

/** Shows the stop a job wants next: the crew landing mark for a touchdown, or a ring in the air for a gate with the one after it fainter. */
export class JobMarker {
  private readonly zone = createLandingZone();
  private readonly rings: THREE.Mesh<THREE.TorusGeometry, THREE.MeshBasicMaterial>[];
  private readonly group = new THREE.Group();
  private shown: Stop | null = null;

  constructor(scene: THREE.Scene, private readonly groundAt: (x: number, z: number) => number) {
    const ring = new THREE.TorusGeometry(ROAM.jobs.gateRadius, 1.7, 10, 56);
    this.rings = [0.9, 0.32].map((opacity) => new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: MISSIONS.zoneSmoke, transparent: true, opacity, depthWrite: false })));
    this.zone.setState('active');
    this.group.name = 'JobMarker';
    this.group.add(this.zone.group, ...this.rings);
    for (const o of this.group.children) o.visible = false;
    scene.add(this.group);
  }

  update(stop: Stop | null, after: Stop | null, eye: THREE.Vector3): void {
    if (stop !== this.shown) {
      this.shown = stop;
      this.zone.group.visible = stop?.kind === 'land';
      if (stop?.kind === 'land') this.zone.group.position.set(stop.x, stop.y ?? this.groundAt(stop.x, stop.z), stop.z);
      [stop, after].forEach((s, k) => {
        const ring = this.rings[k];
        ring.visible = s?.kind === 'gate';
        if (s?.kind !== 'gate') return;
        ring.position.set(s.x, s.y!, s.z);
        ring.rotation.y = s.facing! + Math.PI / 2; // the hole faces along the course
      });
    }
    if (this.zone.group.visible) this.zone.setViewDistance(this.zone.group.position.distanceTo(eye));
  }
}
