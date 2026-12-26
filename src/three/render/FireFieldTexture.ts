import * as THREE from 'three';
import type { FireFieldView } from '../sim/FireSystem';

/**
 * The bridge that turns the engine-agnostic fire CELL FIELD into something shaders can read: one
 * fixed-size `DataTexture` (n×n, RGBA-uint8) repacked from `FireSystem.fieldView()` each frame.
 *
 *   - R = live HEAT (0..1 → 0..255): the actively-burning region. Terrain glows orange here.
 *   - G = SCORCH (0/255): the lasting burn scar. Terrain chars to charcoal here.
 *
 * The terrain material samples this in world space (`uv = (worldXZ - worldMin) / worldSize`, both
 * vec2 now so a RECTANGULAR map maps per-axis) so the whole burning AREA reads continuously — the
 * ground itself carries the fire and its scar, filling the gaps between the handful of flame
 * billboards. ONE shared texture, allocated once; per frame we only memcpy the field into `data`
 * and flag `needsUpdate` (no realloc, no shader recompile) — honoring the mobile-60fps invariant.
 * The texture grid maps 1:1 onto the sim's `cz*nx+cx` indexing (DataTexture is `flipY=false`), so
 * cell i lands at texel (cx,cz) with no flip.
 */
export class FireFieldTexture {
  readonly texture: THREE.DataTexture;
  /** World-space mapping for the sampler: uv = (worldXZ - worldMin) / worldSize — per-axis (rect maps). */
  readonly worldMinX: number;
  readonly worldMinZ: number;
  readonly worldSizeX: number;
  readonly worldSizeZ: number;

  /** Live corner of the window for the ground shader. Moves only on a windowed texture. */
  readonly min: THREE.Vector2;

  private readonly data: Uint8Array;

  constructor(private readonly nx: number, private readonly nz: number, minX: number, minZ: number, sizeX: number, sizeZ: number) {
    // `min`/`size` describe the GRID's exact world extent (nx·cellSize, origin −halfX), so cell cx
    // maps to texel cx with no drift — on a square map this is the old (−size/2, size) mapping.
    this.worldMinX = minX;
    this.worldMinZ = minZ;
    this.worldSizeX = sizeX;
    this.worldSizeZ = sizeZ;
    this.min = new THREE.Vector2(minX, minZ);
    this.data = new Uint8Array(nx * nz * 4);
    this.texture = new THREE.DataTexture(this.data, nx, nz, THREE.RGBAFormat, THREE.UnsignedByteType);
    // Linear filtering softens the ~13u cell grid into smooth burn edges (no blocky char/glow);
    // no mipmaps (the texture is sampled at a stable world scale) and clamp at the world rim.
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.magFilter = THREE.LinearFilter;
    this.texture.wrapS = this.texture.wrapT = THREE.ClampToEdgeWrapping;
    this.texture.needsUpdate = true;
  }

  /**
   * `pack` for a field too big to upload whole: copies the part around (x, z) and moves `min` with it. The window
   * is far wider than the fog lets anyone see scorched ground, and snaps to whole cells so nothing swims.
   */
  packAround(view: FireFieldView, x: number, z: number): void {
    const { nx, nz } = this;
    const cx = Math.round((x + view.halfX) / view.cellSize) - (nx >> 1);
    const cz = Math.round((z + view.halfZ) / view.cellSize) - (nz >> 1);
    this.min.set(cx * view.cellSize - view.halfX, cz * view.cellSize - view.halfZ);
    const d = new Uint32Array(this.data.buffer);
    for (let j = 0, o = 0; j < nz; j++) {
      const row = cz + j;
      if (row < 0 || row >= view.nz) {
        d.fill(0, o, o + nx);
        o += nx;
        continue;
      }
      for (let k = 0; k < nx; k++, o++) {
        const col = cx + k;
        const i = row * view.nx + col;
        const h = col < 0 || col >= view.nx ? 0 : view.heat[i];
        const burnt = col >= 0 && col < view.nx && view.scorch[i] !== 0;
        d[o] = (h <= 0 ? 0 : h >= 1 ? 255 : (h * 255) | 0) | (burnt ? 0xff00 : 0);
      }
    }
    this.texture.needsUpdate = true;
  }

  /** Repack the live field into the texture. O(cells) memcpy — call once per frame after the sim. */
  pack(view: FireFieldView): void {
    const heat = view.heat;
    const scorch = view.scorch;
    const d = this.data;
    const N = heat.length;
    for (let i = 0; i < N; i++) {
      const h = heat[i];
      const o = i * 4;
      d[o] = h <= 0 ? 0 : h >= 1 ? 255 : (h * 255) | 0; // R = heat
      d[o + 1] = scorch[i] !== 0 ? 255 : 0; // G = scorch
      d[o + 2] = 0;
      d[o + 3] = 255;
    }
    this.texture.needsUpdate = true;
  }
}
