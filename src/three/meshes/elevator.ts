import * as THREE from 'three';
import type { CitySolids } from '../sim/CitySolids';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { PRAIRIE } from '../config';
import type { World } from '../World';
import { BuildingKit, buildingMaterials, mkRng } from './buildingKit';

/**
 * Prairie grain elevators: the tall painted wooden "sentinels" beside every southern Saskatchewan town, with a
 * drive shed, an annex and a row of steel bins. Scenery only, like the rest of the town skyline.
 */
export function createElevator(world: World, town: { name: string; x: number; z: number }, avoid: readonly { x: number; z: number; r: number }[], drawOffset: (x: number, z: number) => number, ring: readonly [number, number] = PRAIRIE.elevatorRing, solids?: CitySolids): THREE.Group | null {
  const mats = buildingMaterials();
  const site = mats && findSite(world, town, avoid, ring);
  if (!mats || !site) return null;
  const rnd = mkRng(Math.floor(town.x * 13 + town.z * 7));
  const k = new BuildingKit();
  const wall = new THREE.Color(PRAIRIE.elevatorPaint[Math.floor(rnd() * PRAIRIE.elevatorPaint.length)]);
  const roof = new THREE.Color(0x4f4b48);
  const trim = new THREE.Color(0xd9d4c6);
  const grey = new THREE.Color(0x8f8a80);
  k.at(site.x, world.groundHeightAt(site.x, site.z) + drawOffset(site.x, site.z), site.z, site.yaw);
  k.box(0, -3, 0, 7.4, 3.4, 6.4, 'concrete', grey);
  // Main house, shoulders, then the narrow cupola that holds the head of the lift.
  k.box(0, 0.4, 0, 7, 12, 6, 'clapboard', wall);
  k.gableWalls(0, 12.4, 0, 7, 6, 1.9, 'clapboard', wall);
  k.gableRoof(0, 12.4, 0, 7, 6, 1.9, 0.25, 'seam', roof, trim);
  k.box(0, 12.6, 0, 4.4, 4.6, 2.6, 'clapboard', wall);
  k.gableWalls(0, 17.2, 0, 4.4, 2.6, 1, 'clapboard', wall);
  k.gableRoof(0, 17.2, 0, 4.4, 2.6, 1, 0.2, 'seam', roof, trim);
  for (const s of [1, -1]) k.cell([-0.5 * s, 15.2, 1.32 * s], [1 * s, 0, 0], [0, 1.1, 0], 'windowDark', trim);
  // Drive shed where the trucks tip, and a lower annex behind.
  k.box(0, 0.2, 5, 4.6, 3.4, 4, 'clapboard', wall);
  k.gableWalls(0, 3.6, 5, 4.6, 4, 1.2, 'clapboard', wall);
  k.gableRoof(0, 3.6, 5, 4.6, 4, 1.2, 0.2, 'seam', roof, trim);
  k.cell([2.32, 0.2, 6.3], [0, 0, -2.6], [0, 2.8, 0], 'bayDoor', trim);
  k.cell([-2.32, 0.2, 3.7], [0, 0, 2.6], [0, 2.8, 0], 'bayDoor', trim);
  k.box(-6.4, -2, 0, 5.4, 10.4, 5.4, 'clapboard', wall);
  k.gableWalls(-6.4, 8.4, 0, 5.4, 5.4, 1.5, 'clapboard', wall);
  k.gableRoof(-6.4, 8.4, 0, 5.4, 5.4, 1.5, 0.2, 'seam', roof, trim);
  for (let i = 0; i < 3; i++) {
    const x = 7.4 + i * 4.3;
    k.bar([x, -2, -0.6], 1, 6.2, 1.9, 'ribbed', new THREE.Color(0xbfc4c6), 16);
    k.bar([x, 4.2, -0.6], 1, 1.1, 2, 'seam', new THREE.Color(0xa9afb2), 16, 0.25);
  }
  // Main house, drive shed, annex and the row of bins: what you can hit.
  const [c, s] = [Math.cos(site.yaw), Math.sin(site.yaw)];
  for (const [x, z, along, across, tall] of [[0, 0, 3.5, 3, 17.5], [0, 5, 2.3, 2, 4.4], [-6.4, 0, 2.7, 2.7, 9.4], [11.7, -0.6, 6.3, 1.9, 5]]) {
    solids?.house(site.x + x * c + z * s, site.z - x * s + z * c, along, across, site.yaw, tall);
  }
  const g = k.build(mats);
  const sign = townSign(town.name);
  if (sign) {
    sign.position.set(site.x, world.groundHeightAt(site.x, site.z) + drawOffset(site.x, site.z), site.z);
    sign.rotation.y = site.yaw;
    g.add(sign);
  }
  g.name = 'elevator';
  g.userData.sites = [{ x: site.x, z: site.z }];
  return g;
}

/** The town's name in sign-painter's capitals, high on both long walls. */
function townSign(name: string): THREE.Mesh | null {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 96;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.fillStyle = '#ece6d6';
  c.fillRect(0, 0, 512, 96);
  c.strokeStyle = '#2b2723';
  c.lineWidth = 6;
  c.strokeRect(6, 6, 500, 84);
  c.fillStyle = '#2b2723';
  c.font = '700 56px "Arial Narrow", Arial, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(name.toUpperCase(), 256, 51, 470);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const front = new THREE.PlaneGeometry(6, 1.125).translate(0, 10.4, 3.05);
  const back = front.clone().rotateY(Math.PI);
  const both = mergeGeometries([front, back]);
  front.dispose();
  back.dispose();
  return both && new THREE.Mesh(both, new THREE.MeshStandardMaterial({ map, roughness: 0.9 }));
}

/** Level, dry ground just outside the town, clear of pads and roads. */
function findSite(world: World, town: { x: number; z: number }, avoid: readonly { x: number; z: number; r: number }[], ring: readonly [number, number]): { x: number; z: number; yaw: number } | null {
  const tries = Math.round(48 * Math.max(1, (ring[1] - ring[0]) / 90)); // a wider ring needs more looking
  for (let i = 0; i < tries; i++) {
    const a = i * 2.39996 + town.x;
    const r = ring[0] + (i / tries) * (ring[1] - ring[0]);
    const x = town.x + Math.cos(a) * r;
    const z = town.z + Math.sin(a) * r;
    if (!world.isInProvince(x, z, 20) || world.distanceToWater(x, z) < 16 || world.distanceToRoad(x, z) < 11) continue;
    if (world.slopeAt(x, z) > 0.12 || avoid.some((p) => Math.hypot(p.x - x, p.z - z) < p.r + 14)) continue;
    return { x, z, yaw: a };
  }
  return null;
}
