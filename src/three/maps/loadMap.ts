import { CityData, registerCity } from './cityData';
import { getMap } from './registry';
import { GroundRaster, hasRaster, registerRaster } from './groundRaster';

/** Fetch a map's baked ground, if it has one, so `new World()` can stay synchronous. No-op on grown maps. */
export async function loadMapData(id?: string): Promise<void> {
  const { region } = getMap(id);
  const file = region.geo?.raster;
  if (!file || hasRaster(region.id)) return;
  const city = region.geo?.city;
  const [ground, streets, buildings] = await Promise.all([unzipped(file), city && unzipped(city.ground), city && unzipped(city.buildings)]);
  const raster = new GroundRaster(ground);
  if (streets) raster.attach(new GroundRaster(streets));
  if (buildings) registerCity(region.id, new CityData(buildings));
  registerRaster(region.id, raster);
}

async function unzipped(file: string): Promise<ArrayBuffer> {
  const res = await fetch(`/${file}`); // root-absolute, like the map art in ui/profile.ts
  if (!res.ok || !res.body) throw new Error(`map data ${file}: HTTP ${res.status}`);
  return new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
