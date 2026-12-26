import * as THREE from 'three';
import { BRIDGE } from '../config';
import type { FxLevel } from '../render/fxSettings';
import type { RoadRuntime } from '../World';
import { createArchBridge } from './archBridge';

/**
 * Concrete arch bridges over the authored rivers: scenery plus a skill gate. The dare: descend into the river
 * valley and thread the helicopter UNDER the arch. Clip the arch, the deck or a bank foot and you STRIKE.
 *
 *   1. WHERE each bridge sits is resolved by `World.resolveBridgeSites` and read back via `world.bridgeSites()`;
 *      both Game and the editor build from that one list. World also raises the banks to meet the deck.
 *   2. `createBridge(site)` builds the mesh (meshes/archBridge.ts) once at load and poses it at the site.
 *   3. `BridgeCollider` is pure-number collision: `strike()` (did the airframe hit something solid?) and
 *      `pass()` (is it cleanly under the arch, and on which side?). No THREE, no scene.
 * Dimensions come from the `BRIDGE` config, shared by mesh, collider and terrain.
 */

// --- Placement -----------------------------------------------------------------

/** Where a bridge sits: its label + the river point + flow tangent (unit `a*`) + the local water surface.
 *  Produced by `World.resolveBridgeSites` and consumed by `createBridge` / `BridgeCollider`. */
export interface BridgeSite {
  name: string; // labels the clean-pass radio call
  x: number;
  z: number;
  surfaceY: number; // river water level here: everything is measured up from this
  ax: number; // unit flow tangent (the axis you thread along, under the deck)
  az: number;
}

/** Underside of the arch above the water, `v` across from mid-river: a parabola between the two feet. */
export function archUnderside(v: number): number {
  return BRIDGE.deckClearance - (BRIDGE.deckClearance - BRIDGE.springY) * (v / BRIDGE.archHalf) ** 2;
}

/** The gravel track leading off each end of a bridge, bending away until it fades out in the bush. */
export function approachTracks(site: BridgeSite): RoadRuntime[] {
  const t = BRIDGE.track;
  return [1, -1].map((side) => ({
    name: site.name,
    width: t.width,
    pts: Array.from({ length: 25 }, (_, i) => {
      const f = i / 24;
      const v = side * (BRIDGE.span / 2 - 0.6 + t.length * f);
      const u = side * t.bend * f * f * (1.5 - f * 0.5);
      return { x: site.x + site.ax * u + site.az * v, z: site.z + site.az * u - site.ax * v };
    }),
  }));
}

/** Height of the road over a bridge at (x, z), or null off the decks. Roads draped on the ground ride this instead. */
export function deckTopAt(sites: readonly BridgeSite[], x: number, z: number): number | null {
  for (const s of sites) {
    const dx = x - s.x;
    const dz = z - s.z;
    const along = Math.abs(dx * s.ax + dz * s.az); // with the river: the width of the deck
    const across = Math.abs(dx * s.az - dz * s.ax); // bank to bank
    if (along <= BRIDGE.roadway / 2 + BRIDGE.deckRideMargin && across <= BRIDGE.span / 2 + BRIDGE.deckRideMargin) return s.surfaceY + BRIDGE.deckClearance + BRIDGE.deckThickness;
  }
  return null;
}

// --- Collision (pure numbers: no THREE, no scene) ------------------------------

/**
 * Static airframe-vs-bridge collision over one bridge's LOCAL frame: `u` runs along the flow (the way you thread
 * it), `v` runs across the river, `y` is height above the water. A couple of comparisons per query.
 */
export class BridgeCollider {
  constructor(private readonly site: BridgeSite) {}

  private local(px: number, py: number, pz: number): { u: number; v: number; y: number } {
    const { x, z, ax, az, surfaceY } = this.site;
    const dx = px - x;
    const dz = pz - z;
    return { u: dx * ax + dz * az, v: dx * az - dz * ax, y: py - surfaceY };
  }

  /**
   * Did the airframe (belly at `py`, rotor `heliTopRise` above, disc radius `heliReach`) hit the bridge? Solid from
   * the arch's underside up to the railing, across the whole deck; the arcade openings count as solid too. The
   * underside is tested at the rotor's outer edge, where the arch is lowest.
   */
  strike(px: number, py: number, pz: number): boolean {
    const { u, v, y } = this.local(px, py, pz);
    const reach = BRIDGE.heliReach;
    if (Math.abs(u) > BRIDGE.roadway / 2 + reach || Math.abs(v) > BRIDGE.span / 2 + reach) return false;
    if (y > BRIDGE.deckClearance + BRIDGE.deckThickness + BRIDGE.railHeight) return false;
    return y + BRIDGE.heliTopRise >= archUnderside(Math.abs(v) + reach);
  }

  /**
   * Is the airframe cleanly UNDER the arch? `u` is returned too so the caller can tell which side it entered and
   * left from: a clean pass is an entry on one side and an exit on the other without ever striking.
   */
  pass(px: number, py: number, pz: number): { under: boolean; u: number } {
    const { u, v, y } = this.local(px, py, pz);
    const under =
      Math.abs(u) <= BRIDGE.roadway / 2 &&
      y + BRIDGE.heliTopRise < archUnderside(Math.abs(v) + BRIDGE.heliReach) &&
      y > -4; // above the water, not somehow below the bed
    return { under, u };
  }
}

// --- Mesh ----------------------------------------------------------------------

export interface Bridge {
  group: THREE.Group;
  collider: BridgeCollider;
  name: string; // the site label (for the clean-pass radio call / QA)
  /** A flyable approach point upstream of the bridge (QA convenience: teleport here to find it). */
  fly: { x: number; y: number; z: number };
}

/** Build one bridge at a resolved site. Geometry is generated once; `Game` adds `group` and never rebuilds it. */
export function createBridge(site: BridgeSite, level: FxLevel = 'off'): Bridge {
  const group = new THREE.Group();
  group.name = `bridge:${site.name}`;
  group.add(...createArchBridge(level));

  // Pose the whole structure at the site: local +X across the river, local +Z along the flow.
  group.position.set(site.x, site.surfaceY, site.z);
  group.rotation.y = Math.atan2(site.ax, site.az);

  const fly = {
    x: site.x - site.ax * 70,
    y: site.surfaceY + BRIDGE.deckClearance * 0.45,
    z: site.z - site.az * 70,
  };
  return { group, collider: new BridgeCollider(site), name: site.name, fly };
}
