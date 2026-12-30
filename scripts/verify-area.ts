/*
 * Surveyed-map check: loads the baked ground a real-distance map ships (public/maps/*.bin) into Node and proves the
 * map is playable, without a browser: every base and town on dry land with water to scoop, dispatch fires on fuel and
 * in reach, roads and houses where the land is, and the same answers every time. Run: npm run verify:area
 */
import './nodeMaps';
import { World } from '../src/three/World';
import { BRIDGE, FLIGHT, MAPGEO } from '../src/three/config';
import { getRegion, regionIds } from '../src/three/maps/registry';

let failed = 0;
const check = (ok: boolean, what: string): void => {
  console.log(`${ok ? '  ok  ' : ' FAIL '} ${what}`);
  if (!ok) failed++;
};

/** Sixty dispatch-style fire sites, drawn from a fixed stream. */
function fireSites(w: World): { x: number; z: number }[] {
  let a = 7;
  const rng = (): number => (a = (a * 16807) % 2147483647) / 2147483647;
  return Array.from({ length: 60 }, () => w.placement.fireSite(rng, w.sizeX / 2, 0, w.sizeZ / 2)).filter((f) => f !== null);
}

const seeds = [4242, 1337];
for (const id of regionIds().filter((r) => getRegion(r).geo?.raster)) {
  const digests = seeds.map((seed) => {
    const w = new World(seed, { regionId: id });
    console.log(`${id} seed ${seed}: ${w.sizeX.toFixed(0)} x ${w.sizeZ.toFixed(0)} u, ${w.lakes.length} lakes, ${w.roads.length} roads`);
    const km = getRegion(id).geo!.mapKm!;
    check(Math.abs(Math.max(w.sizeX, w.sizeZ) / MAPGEO.realUnitsPerKm - km) < 0.01, `is ${km} km across`);
    const inside = (x: number, z: number): boolean => w.isInProvince(x, z);
    for (const c of w.communities) {
      const water = w.distanceToWater(c.x, c.z);
      check(inside(c.x, c.z) && !w.isOverWater(c.x, c.z), `${c.name}: on dry land (${water.toFixed(0)} u from water)`);
      check(w.slopeAt(c.x, c.z) < 0.35, `${c.name}: level enough to land`);
      if (c.kind === 'base') check(w.isScoopWaterWithin(c.x, c.z, 900), `${c.name}: scoop water within 900 u`);
    }
    const wet = w.lakes.filter((l) => w.isOverWater(l.x, l.z) && w.waterLevelAt(l.x, l.z)! > w.groundHeightAt(l.x, l.z));
    check(wet.length === w.lakes.length, `lake centres are water (${wet.length}/${w.lakes.length})`);
    const fires = fireSites(w);
    const good = fires.filter((f) => inside(f.x, f.z) && w.placement.fuelAt(f.x, f.z) > 0.05 && !w.isOverWater(f.x, f.z));
    check(fires.length === 60 && good.length === 60, `fires start on fuel inside the map (${good.length}/${fires.length})`);
    const reach = Math.max(...fires.map((f) => Math.min(...w.communities.map((c) => Math.hypot(c.x - f.x, c.z - f.z))))) / FLIGHT.maxSpeed;
    check(reach < 90, `furthest fire is ${reach.toFixed(0)} s from a town or base`);
    for (const b of w.bridgeSites()) {
      const across = (v: number): { x: number; z: number } => ({ x: b.x + b.az * v, z: b.z - b.ax * v });
      const deck = b.surfaceY + BRIDGE.deckClearance + BRIDGE.deckThickness;
      const step = Math.max(...[1, -1].map((s) => Math.abs(w.groundHeightAt(across((s * BRIDGE.span) / 2 + s * 4).x, across((s * BRIDGE.span) / 2 + s * 4).z) - deck)));
      const open = [-14, 0, 14].every((v) => w.groundHeightAt(across(v).x, across(v).z) < b.surfaceY + 3);
      const road = Math.min(...[-30, 0, 30].map((v) => -w.distanceToRoad(across(v).x, across(v).z)));
      check(w.isOverWater(b.x, b.z) && open && step < 1 && road > -1.5, `${b.name} (${b.x.toFixed(0)}, ${b.z.toFixed(0)}): water under it, banks meet the deck (${step.toFixed(2)} u), road on it`);
    }
    const out: number[] = [];
    for (let i = 0; i < 24; i++) {
      for (let j = 0; j < 24; j++) {
        const x = (i / 23 - 0.5) * w.sizeX * 1.4; // past the border too: the land goes on
        const z = (j / 23 - 0.5) * w.sizeZ * 1.4;
        out.push(w.groundHeightAt(x, z), w.waterLevelAt(x, z) ?? -9999, w.flightFloorAt(x, z), w.slopeAt(x, z));
      }
    }
    check(out.every(Number.isFinite), 'ground is defined everywhere, past the border as well');
    return JSON.stringify([out, fires]);
  });
  const again = new World(seeds[0], { regionId: id });
  check(JSON.stringify(fireSites(again)) === JSON.stringify(JSON.parse(digests[0])[1]), 'the same seed gives the same map');
}
console.log(failed ? `\n${failed} check(s) failed` : '\nall good');
process.exit(failed ? 1 : 0);
