import { World, CommunitySite } from '../World';
import type { FireSystem } from '../sim/FireSystem';
import type { CrewZone } from '../sim/CrewTransport';
import type { BackburnPoint } from '../sim/Backburn';
import type { MissionDef, ZonePlacement, SizeClass, FirePlacement, CommunityRef } from './types';
import { WORLD3D } from '../config';

/**
 * Mission scenario resolution — the pure (number-only, no Three.js) bridge from a `MissionDef`'s
 * placement specs to concrete world-space sites against a seeded `World`. Extracted so BOTH the
 * live `Game` AND the headless campaign verifier resolve fires / structures / crew zones through
 * the SAME code — the verifier can't pass against logic the game doesn't actually run.
 */

/**
 * Fire size class → ignition disc radius (WORLD UNITS) + starting heat (0..1). Authored in units, not
 * cells, so the same PHYSICAL disc is lit on any map resolution: `fire.cellsFromU(radius)` converts to
 * this grid's cells at ignite time (round-trips to the old {1,2,3,4,6} cells at the canonical 13.125u
 * cell — pinned by the round-trip assertion in verify-campaign). 13.125u = one canonical cell.
 */
export const SIZE_CLASS: Record<SizeClass, { radius: number; heat: number }> = {
  spot: { radius: 13.125, heat: 0.2 }, // ≈1 cell
  small: { radius: 26.25, heat: 0.4 }, // ≈2 cells
  medium: { radius: 39.375, heat: 0.6 }, // ≈3 cells
  large: { radius: 52.5, heat: 0.85 }, // ≈4 cells
  mega: { radius: 78.75, heat: 1.0 }, // ≈6 cells
};

/** Tiny deterministic string→number — turns an anchor id into a stable fan-angle phase. */
function hashStr(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return h;
}

/** Resolve a community reference (town index, `'base'`, or anchor id) to a world point (fallback: a fuel site off spawn). */
export function communityPoint(world: World, which: CommunityRef): { x: number; z: number } {
  const c = world.getCommunity(which);
  if (c) return { x: c.x, z: c.z };
  const site = world.placement.fireSite(world.rng, WORLD3D.size / 2 - 60, 150);
  return site ?? { x: 0, z: 0 };
}

/** The lake whose centre is closest to (x,z) — anchors a `cluster` fire beside open water. */
function nearestLake(world: World, x: number, z: number): { x: number; z: number; r: number } | null {
  let best: { x: number; z: number; r: number } | null = null;
  let bestD = Infinity;
  for (const l of world.lakes) {
    const d = (l.x - x) * (l.x - x) + (l.z - z) * (l.z - z);
    if (d < bestD) {
      bestD = d;
      best = { x: l.x, z: l.z, r: l.r };
    }
  }
  return best;
}

/**
 * Nearest flammable, dry, IN-PROVINCE point to (x,z) within a small search — so a seeded fire catches on
 * real land. The `isInProvince` term keeps an authored `cluster`/`nearCommunity` seed off the lowered, fogged
 * off-province plateau on a true-shape (bounds-fit) map (the outline mask drops the GROUND there but leaves
 * the biome FUEL, so without this an off-province seed would ignite in the void past the radar's border).
 * No-op on square maps (`isInProvince` → true), so those stay byte-identical. Mirrors the `fireSite` guard.
 */
export function fuelPointNear(world: World, x: number, z: number): { x: number; z: number } {
  const ok = (px: number, pz: number) => world.isInProvince(px, pz) && !world.isOverWater(px, pz) && world.placement.fuelAt(px, pz) >= 0.3;
  if (ok(x, z)) return { x, z };
  for (let r = 12; r <= 90; r += 12) {
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 6) {
      const px = x + Math.cos(a) * r;
      const pz = z + Math.sin(a) * r;
      if (ok(px, pz)) return { x: px, z: pz };
    }
  }
  return { x, z };
}

/** Build the explicit Structures plan from the mission spec (or a depot-only default). */
export function structurePlan(
  world: World,
  mission: MissionDef,
): { depot: boolean; groups: { community: CommunitySite; cabins?: number }[]; extraCabins: number } {
  const spec = mission.structures ?? { depot: true };
  const groups: { community: CommunitySite; cabins?: number }[] = [];
  for (const g of spec.groups ?? []) {
    const site = world.getCommunity(g.community);
    if (site) groups.push({ community: site, cabins: g.cabins });
  }
  return { depot: spec.depot ?? true, groups, extraCabins: spec.extraCabins ?? 0 };
}

/** Resolve a crew zone placement to a world point (optionally pushed `offset` units along a compass `bearingDeg`). */
function zonePoint(world: World, z: ZonePlacement): { x: number; z: number } {
  // A point zone may be real lat/lon (projected through the geo frame) or raw x/z.
  if (z.at === 'point') return z.lat != null && z.lon != null ? world.projectLatLon(z.lat, z.lon) : { x: z.x ?? 0, z: z.z ?? 0 };
  const base = z.at === 'depot' ? communityPoint(world, 'base') : communityPoint(world, z.community ?? 0);
  // km wins over raw units (scale-invariant); no offset → the community itself.
  const off = z.offsetKm != null ? z.offsetKm * world.unitsPerKm : (z.offset ?? 0);
  if (!off) return base;
  // Flank a community without inventing a second anchor: 0 = N (−Z), 90 = E (+X), matching the lake bearing convention.
  const b = (z.bearingDeg ?? 0) * (Math.PI / 180);
  return { x: base.x + Math.sin(b) * off, z: base.z - Math.cos(b) * off };
}

/** Resolve ONE crew/cargo endpoint to a world-space `CrewZone`. Shared by the opening `crewZones`
 *  resolution AND the `addZone` beat, so a mid-mission pop-up rescue lands with the same vocabulary. */
export function resolveCrewZone(world: World, z: ZonePlacement): CrewZone {
  let pt = zonePoint(world, z);
  // A zone away from the depot must always be on land: you cannot land on, or rope into, a lake.
  // Walk outward in rings until we find dry ground (or keep the original if none found nearby).
  if (z.at !== 'depot' && world.isOverWater(pt.x, pt.z)) {
    outer: for (let r = 20; r <= 200; r += 20) {
      for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
        const cx = pt.x + Math.cos(a) * r;
        const cz = pt.z + Math.sin(a) * r;
        if (!world.isOverWater(cx, cz)) { pt = { x: cx, z: cz }; break outer; }
      }
    }
  }
  return { x: pt.x, z: pt.z, role: z.role, single: z.single, label: z.label ?? z.role, hover: z.hover, lowHover: z.lowHover };
}

/** Resolve the mission's crew/cargo endpoints to world-space `CrewZone`s. */
export function crewZones(world: World, mission: MissionDef): CrewZone[] {
  return (mission.zones ?? []).map((z) => resolveCrewZone(world, z));
}

/**
 * Resolve a mission's `controlLine` to a row of world-space backburn ignition points. The line is
 * centred `offset` units from the community toward the head fire — UPWIND by default (the head runs
 * downwind onto the town, so the firebreak goes between them), or along an explicit `bearingDeg` — and
 * spans `length` units perpendicular to that axis, sampled into `points` evenly-spaced segments. Each
 * is snapped to dry fuel (`fuelPointNear`) so its backfire catches. Pure + shared by Game AND the
 * verifier, mirroring `crewZones`/`seedFires`, so the "lay the line" objective is tested against real
 * geometry. Returns [] when the mission has no control line.
 */
export function backburnLine(world: World, mission: MissionDef, wind: { vx: number; vz: number }): BackburnPoint[] {
  const cl = mission.controlLine;
  if (!cl) return [];
  const base = communityPoint(world, cl.community);
  // km wins over raw units (scale-invariant) for both the offset and the line span.
  const offset = cl.offsetKm != null ? cl.offsetKm * world.unitsPerKm : (cl.offset ?? 110);
  const length = cl.lengthKm != null ? cl.lengthKm * world.unitsPerKm : (cl.length ?? 140);
  const n = Math.max(1, cl.points ?? 5);
  // Direction community → line centre: an explicit compass bearing, else UPWIND (toward the head).
  let dirX: number;
  let dirZ: number;
  if (cl.bearingDeg !== undefined) {
    const b = cl.bearingDeg * (Math.PI / 180);
    dirX = Math.sin(b); // 0 = N (−Z), 90 = E (+X) — matches the zone/lake bearing convention
    dirZ = -Math.cos(b);
  } else {
    const wl = Math.hypot(wind.vx, wind.vz) || 1;
    dirX = -wind.vx / wl; // upwind unit (the head is upwind; it runs downwind onto the town)
    dirZ = -wind.vz / wl;
  }
  const cx = base.x + dirX * offset;
  const cz = base.z + dirZ * offset;
  // The line runs perpendicular to the community→centre axis (it spans the town's threatened flank).
  const px = -dirZ;
  const pz = dirX;
  const pts: BackburnPoint[] = [];
  for (let i = 0; i < n; i++) {
    const t = n === 1 ? 0 : i / (n - 1) - 0.5; // −0.5 .. +0.5 across the span
    const sx = cx + px * t * length;
    const sz = cz + pz * t * length;
    const snap = fuelPointNear(world, sx, sz);
    pts.push({ x: snap.x, z: snap.z, label: `Control line ${i + 1}` });
  }
  return pts;
}

/** Seed every fire in the mission def at its resolved site + size class onto `fire`. */
export function seedFires(
  world: World,
  fire: FireSystem,
  mission: MissionDef,
  wind: { vx: number; vz: number },
  fireBound: number,
  fireBoundZ: number = fireBound, // Z half-extent for `random` fires on a rectangular world (default = square)
): void {
  for (const f of mission.fires) {
    igniteFromPlacement(world, fire, f, wind, fireBound, fireBoundZ);
  }
}

/**
 * Resolve + ignite ONE FirePlacement. Shared by `seedFires` (the opening blaze) AND the
 * `MissionDirector`'s flare-up / spot-fire / re-spread beats, so a scripted mid-mission ignition
 * lands with the exact same vocabulary and fuel-snapping as the authored opening fires.
 */
export function igniteFromPlacement(
  world: World,
  fire: FireSystem,
  f: FirePlacement,
  wind: { vx: number; vz: number },
  fireBound: number,
  fireBoundZ: number = fireBound, // Z half-extent for `random` fires on a rectangular world (default = square)
): void {
  {
    const cls = SIZE_CLASS[f.size];
    const radiusCells = fire.cellsFromU(cls.radius); // world-u size class → this grid's cells
    if (f.at === 'point') {
      // A point may be authored as real lat/lon (projected through the world geo frame) or raw x/z.
      const p = f.lat != null && f.lon != null ? world.projectLatLon(f.lat, f.lon) : { x: f.x ?? 0, z: f.z ?? 0 };
      fire.igniteAt(p.x, p.z, radiusCells, cls.heat);
    } else if (f.at === 'nearCommunity') {
      const base = communityPoint(world, f.community);
      const count = f.count ?? 1;
      // A numeric phase that's consistent whether `community` is an index or 'base' (vs the old
      // `toString().length`, where 'base' (4) fanned the ring quite differently from index 0/1).
      const phase = f.community === 'base' ? -1 : typeof f.community === 'number' ? f.community : hashStr(f.community);
      // km wins over raw units (scale-invariant); default 60u.
      const off = f.offsetKm != null ? f.offsetKm * world.unitsPerKm : (f.offset ?? 60);
      for (let i = 0; i < count; i++) {
        // Fan multiple fires around the community at the offset radius (deterministic angles).
        const ang = (i / count) * Math.PI * 2 + phase;
        const target = fuelPointNear(world, base.x + Math.cos(ang) * off, base.z + Math.sin(ang) * off);
        fire.igniteAt(target.x, target.z, radiusCells, cls.heat);
      }
    } else if (f.at === 'line') {
      // A continuous fire FRONT. Default axis is ⟂ to the wind, so the line's head spreads
      // downwind toward the player like a real ridge-line fire (and feeds one cohesive column).
      const wl = Math.hypot(wind.vx, wind.vz) || 1;
      const wux = wind.vx / wl; // unit downwind
      const wuz = wind.vz / wl;
      let cx: number;
      let cz: number;
      if (f.community !== undefined) {
        const base = communityPoint(world, f.community);
        const off = f.offsetKm != null ? f.offsetKm * world.unitsPerKm : (f.offset ?? 90);
        cx = base.x - wux * off; // `offset` units UPWIND of the community so the head runs onto it
        cz = base.z - wuz * off;
      } else {
        cx = f.x ?? 0;
        cz = f.z ?? 0;
      }
      const c = fuelPointNear(world, cx, cz); // snap to dry fuel so the front catches
      let dirX: number;
      let dirZ: number;
      if (f.angle !== undefined) {
        dirX = Math.cos(f.angle);
        dirZ = Math.sin(f.angle);
      } else {
        dirX = -wuz; // perpendicular to the downwind vector → front faces downwind
        dirZ = wux;
        if (Math.hypot(dirX, dirZ) < 1e-3) {
          dirX = 1;
          dirZ = 0;
        }
      }
      const lineLen = f.lengthKm != null ? f.lengthKm * world.unitsPerKm : (f.length ?? 90);
      fire.igniteLine(c.x, c.z, dirX, dirZ, lineLen, radiusCells, cls.heat);
    } else if (f.at === 'cluster') {
      // An AUTHORED fire complex: a deterministic centre with `count` heads fanned within `spread`,
      // so it reads as ONE growing blaze (not scattered dots). Centre = anchor + bearing·distance.
      const bearing = f.bearing ?? 0;
      const distance = f.distanceKm != null ? f.distanceKm * world.unitsPerKm : (f.distance ?? 0);
      let cx: number;
      let cz: number;
      if (f.anchor === 'origin') {
        cx = Math.cos(bearing) * distance;
        cz = Math.sin(bearing) * distance;
      } else if (f.anchor === 'lake') {
        // Intended centre off the origin, then snap into the bush just past the nearest lake's rim
        // (toward that centre) so the blaze sits on land WITH open water right beside it to scoop.
        const ix = Math.cos(bearing) * distance;
        const iz = Math.sin(bearing) * distance;
        const lake = nearestLake(world, ix, iz);
        if (lake) {
          let dx = ix - lake.x;
          let dz = iz - lake.z;
          const dl = Math.hypot(dx, dz) || 1;
          dx /= dl;
          dz /= dl;
          cx = lake.x + dx * (lake.r + 35);
          cz = lake.z + dz * (lake.r + 35);
        } else {
          cx = ix;
          cz = iz;
        }
      } else {
        const base = communityPoint(world, f.anchor.community);
        cx = base.x + Math.cos(bearing) * distance;
        cz = base.z + Math.sin(bearing) * distance;
      }
      const count = f.count ?? 1;
      const spread = f.spreadKm != null ? f.spreadKm * world.unitsPerKm : (f.spread ?? 45);
      for (let i = 0; i < count; i++) {
        // Deterministic fan (mirrors `nearCommunity`); `bearing` phases it so specs differ.
        const ang = (i / count) * Math.PI * 2 + bearing;
        const off = count > 1 ? spread : 0;
        const target = fuelPointNear(world, cx + Math.cos(ang) * off, cz + Math.sin(ang) * off);
        fire.igniteAt(target.x, target.z, radiusCells, cls.heat);
      }
    } else {
      // random: fuel-biased sites, off the player's spawn. The province margin (≈ the fire's disc radius +
      // a cell) keeps a random spot far enough inside a true-shape map that its rendered centroid never
      // drifts onto the lowered/fogged off-province band (no-op on square maps).
      const min = f.minFromOrigin ?? 120;
      for (let i = 0; i < f.count; i++) {
        const site = world.placement.fireSite(world.rng, fireBound, min, fireBoundZ, cls.radius + 15);
        if (site) fire.igniteAt(site.x, site.z, radiusCells, cls.heat);
      }
    }
  }
}
