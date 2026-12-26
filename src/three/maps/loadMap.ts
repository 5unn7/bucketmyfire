import { getMap } from './registry';
import { GroundRaster, hasRaster, registerRaster } from './groundRaster';

/** Fetch a map's baked ground, if it has one, so `new World()` can stay synchronous. No-op on grown maps. */
export async function loadMapData(id?: string): Promise<void> {
  const { region } = getMap(id);
  const file = region.geo?.raster;
  if (!file || hasRaster(region.id)) return;
  const res = await fetch(`/${file}`); // root-absolute, like the map art in ui/profile.ts
  if (!res.ok || !res.body) throw new Error(`map data ${file}: HTTP ${res.status}`);
  const raw = await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  registerRaster(region.id, new GroundRaster(raw));
}
