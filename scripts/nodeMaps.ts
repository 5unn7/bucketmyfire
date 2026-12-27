/** Loads the baked ground of every map that has one, so `new World()` works in Node the way it does in the browser. */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { GroundRaster, registerRaster } from '../src/three/maps/groundRaster';
import { CityData, registerCity } from '../src/three/maps/cityData';
import { getRegion, regionIds } from '../src/three/maps/registry';

const unpack = (file: string | undefined): ArrayBuffer | null => {
  const path = file && fileURLToPath(new URL(`../public/${file}`, import.meta.url));
  if (!path || !existsSync(path)) return null;
  const raw = gunzipSync(readFileSync(path));
  return raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
};
for (const id of regionIds()) {
  const geo = getRegion(id).geo;
  const ground = unpack(geo?.raster);
  if (!ground) continue;
  const raster = new GroundRaster(ground);
  const [streets, buildings] = [unpack(geo?.city?.ground), unpack(geo?.city?.buildings)];
  if (streets) raster.attach(new GroundRaster(streets));
  if (buildings) registerCity(id, new CityData(buildings));
  registerRaster(id, raster);
}
