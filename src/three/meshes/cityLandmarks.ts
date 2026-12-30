import * as THREE from 'three';
import type { World } from '../World';
import type { CityData } from '../maps/cityData';
import type { CitySolids } from '../sim/CitySolids';

/**
 * The shapes everyone knows Vancouver by, which outlines and heights alone can't give: the Lions Gate suspension bridge,
 * the sails of Canada Place and the Science World dome. Their places and sizes are the real ones.
 */
export function createVancouverLandmarks(world: World, city: Pick<CityData, 'buildings' | 'decks'>, solids: CitySolids): THREE.Group {
  const group = new THREE.Group();
  group.name = 'city-landmarks';
  const { x: ox, z: oz } = world.city!; // places below are measured from the middle of the city
  const steel = new THREE.MeshStandardMaterial({ color: 0x6f9a7c, roughness: 0.6, metalness: 0.2 });
  const boxes: THREE.Matrix4[] = [];
  const box = (x: number, y: number, z: number, sx: number, sy: number, sz: number, yaw: number, roll = 0): void => {
    boxes.push(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, yaw, roll, 'YXZ')), new THREE.Vector3(sx, sy, sz)));
  };
  const deck = city.decks.filter((d) => /Lions Gate/.test(d.name)).sort((a, b) => b.pts.length - a.pts.length)[0];
  if (deck) {
    const pts = Array.from({ length: deck.pts.length / 3 }, (_, i) => new THREE.Vector3(deck.pts[i * 3], deck.pts[i * 3 + 1], deck.pts[i * 3 + 2]));
    if (pts[0].z < pts[pts.length - 1].z) pts.reverse(); // from Stanley Park north
    const run = [0];
    for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + pts[i].distanceTo(pts[i - 1]));
    const at = (s: number): THREE.Vector3 => {
      let i = 1;
      while (i < pts.length - 1 && run[i] < s) i++;
      return pts[i - 1].clone().lerp(pts[i], (s - run[i - 1]) / (run[i] - run[i - 1] || 1));
    };
    const south = run[pts.findIndex((p) => world.isOverWater(p.x, p.z))] + 6;
    const [MAIN, SIDE, TOP] = [391, 155, 92]; // 473 m between the towers, 187 m side spans, towers 111 m above the tide
    const along = at(south + MAIN).sub(at(south)).setY(0).normalize();
    const yaw = Math.atan2(-along.z, along.x);
    const right = new THREE.Vector3(-along.z, 0, along.x);
    const wide = deck.w + 1;
    const cable: number[] = [];
    const lines: THREE.Vector3[][] = [];
    for (const s of [-1, 1]) {
      const line: THREE.Vector3[] = [];
      for (let q = -SIDE; q <= MAIN + SIDE; q += 11) {
        const p = at(south + q);
        const road = p.y;
        if (q < 0 || q > MAIN) {
          const t = (q < 0 ? -q : q - MAIN) / SIDE;
          p.y = TOP + (road + 1 - TOP) * t - 9 * 4 * t * (1 - t) * 0.5;
        } else {
          const t = (2 * q) / MAIN - 1;
          p.y = road + 3 + (TOP - road - 3) * t * t;
        }
        p.addScaledVector(right, s * wide);
        line.push(p);
        if (p.y - road > 1.5) cable.push(p.x, p.y, p.z, p.x, road, p.z);
      }
      lines.push(line);
      for (const q of [0, MAIN]) {
        const p = at(south + q).addScaledVector(right, s * wide);
        const foot = Math.min(world.groundHeightAt(p.x, p.z), 0) - 2;
        box(p.x, (TOP + foot) / 2, p.z, 3.6, TOP - foot, 2.6, yaw);
        box(p.x, 1, p.z, 9, 6, 8, yaw);
        solids.box(p.x, p.z, 1.8, 1.3, yaw, foot, TOP);
      }
    }
    for (const q of [0, MAIN]) {
      const p = at(south + q);
      // Portal beams, and the crossed bracing under the road.
      for (const y of [TOP - 2, TOP - 16, p.y - 4]) box(p.x, y, p.z, 2.4, 3, wide * 2, yaw);
      for (const [lo, hi] of [[8, 28], [28, p.y - 5]]) for (const s of [-1, 1]) {
        const h = hi - lo;
        const w = wide * 2;
        const m = new THREE.Matrix4().makeRotationY(yaw).multiply(new THREE.Matrix4().makeRotationX(s * Math.atan2(h, w))).scale(new THREE.Vector3(1.2, 1.2, Math.hypot(h, w)));
        boxes.push(m.setPosition(p.x, (lo + hi) / 2, p.z));
      }
    }
    for (const line of lines) {
      const tube = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(line), 140, 0.42, 5), steel);
      tube.name = 'main-cable';
      group.add(tube);
    }
    const hang = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(cable, 3)), new THREE.LineBasicMaterial({ color: 0x55705f, transparent: true, opacity: 0.8 }));
    group.add(hang);
  }
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 4.4, 32, 12), new THREE.MeshStandardMaterial({ color: 0xb4b0a6, roughness: 0.9 }));
  mast.position.set(ox + 167, 16 + 103 + world.groundHeightAt(ox + 174, oz + 1034), oz + 1042); // holds up the Harbour Centre lookout, which the data leaves floating
  group.add(mast);
  solids.box(ox + 167, oz + 1042, 4, 4, 0, 0, mast.position.y + 16);
  const inst = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), steel, boxes.length);
  boxes.forEach((m, i) => inst.setMatrixAt(i, m));
  inst.castShadow = true;
  inst.computeBoundingSphere();
  group.add(inst);

  const [from, to] = [new THREE.Vector3(ox + 165, 11.6, oz + 715), new THREE.Vector3(ox + 362, 11.6, oz + 605)];
  group.add(sails(from, to));
  const line = Math.atan2(from.z - to.z, to.x - from.x);
  for (let s = 0; s < 5; s++) {
    const p = from.clone().lerp(to, (s + 0.5) / 5);
    solids.box(p.x, p.z, 11, 14, line, 0, 18);
    solids.box(p.x, p.z, 4, 11, line, 0, 27);
  }
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(19.5, 3), new THREE.MeshStandardMaterial({ color: 0xc9d2d8, roughness: 0.22, metalness: 0.75, flatShading: true }));
  dome.position.set(ox + 665, 24, oz + 2085);
  dome.name = 'science-world';
  solids.box(ox + 665, oz + 2085, 16, 9, 0, 0, 34);
  solids.box(ox + 665, oz + 2085, 9, 16, 0, 0, 34);
  solids.box(ox + 665, oz + 2085, 9, 9, Math.PI / 4, 0, 42);
  group.add(dome);
  return group;
}

/** Five fabric peaks in a row, each a tent stretched between four low corners and two masts. */
function sails(from: THREE.Vector3, to: THREE.Vector3): THREE.Mesh {
  const along = to.clone().sub(from);
  const length = along.length();
  along.normalize();
  const side = new THREE.Vector3(-along.z, 0, along.x);
  const pos: number[] = [];
  const index: number[] = [];
  const [COUNT, WIDE, HIGH, R] = [5, 19, 24, 12];
  const bay = length / COUNT;
  for (let s = 0; s < COUNT; s++) {
    const base = pos.length / 3;
    for (let j = 0; j <= R; j++) for (let i = 0; i <= R; i++) {
      const u = (i / R) * 2 - 1;
      const v = (j / R) * 2 - 1;
      // Two masts, one each side of the roof: the cloth hangs between them and flares down to the edges.
      const mast = Math.max(Math.exp(-3.4 * Math.hypot(u, (v - 0.42) * 0.9)), Math.exp(-3.4 * Math.hypot(u, (v + 0.42) * 0.9)));
      const y = HIGH * mast + 3.5 * (1 - u * u) * (1 - v * v);
      const p = from.clone().addScaledVector(along, (s + 0.5 + u * 0.5) * bay).addScaledVector(side, v * WIDE);
      pos.push(p.x, p.y + y, p.z);
      if (i && j) {
        const q = base + j * (R + 1) + i;
        index.push(q - R - 2, q - 1, q - R - 1, q - R - 1, q - 1, q);
      }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(index);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xc9c8c2, roughness: 0.75, side: THREE.DoubleSide }));
  mesh.name = 'canada-place';
  mesh.castShadow = true;
  return mesh;
}
