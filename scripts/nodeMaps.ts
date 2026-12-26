/** Loads the baked ground of every map that has one, so `new World()` works in Node the way it does in the browser. */
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';
import { GroundRaster, registerRaster } from '../src/three/maps/groundRaster';
import { getRegion, regionIds } from '../src/three/maps/registry';

for (const id of regionIds()) {
  const file = getRegion(id).geo?.raster;
  const path = file && fileURLToPath(new URL(`../public/${file}`, import.meta.url));
  if (!path || !existsSync(path)) continue;
  const raw = gunzipSync(readFileSync(path));
  registerRaster(id, new GroundRaster(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)));
}
