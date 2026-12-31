import * as THREE from 'three';
import type { FireFieldView } from '../sim/FireSystem';

/**
 * The bridge that turns the engine-agnostic fire CELL FIELD into something shaders can read: one
 * fixed-size `DataTexture` (n×n, RGBA-uint8) repacked from `FireSystem.fieldView()` each frame.
 *
 *   - R = live HEAT (0..1 → 0..255): the actively-burning region. Terrain glows orange here.
 *   - G = SCORCH (0/255): the lasting burn scar. Terrain chars to charcoal here.
 *   - B = GRASS: 0 where trees burned, 255 where grass did. They leave different ground behind.
 *   - A = REACHED (0/255): fire is or has been here.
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
  private blank = false; // the window held no fire or scar last time, and the graphics card knows it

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
    const row0 = Math.round((z + view.halfZ) / view.cellSize) - (nz >> 1);
    const col0 = Math.round((x + view.halfX) / view.cellSize) - (nx >> 1);
    let empty = true;
    for (let row = Math.max(0, row0); empty && row < Math.min(view.nz, row0 + nz); row++) {
      empty = view.liveHi[row] < Math.max(col0, view.liveLo[row]) || view.liveLo[row] >= col0 + nx;
    }
    if (empty && this.blank) return;
    this.blank = empty;
    this.min.set(col0 * view.cellSize - view.halfX, row0 * view.cellSize - view.halfZ);
    const d = new Uint32Array(this.data.buffer);
    d.fill(0);
    for (let row = Math.max(0, row0); row < Math.min(view.nz, row0 + nz); row++) {
      const from = Math.max(col0, view.liveLo[row]);
      const to = Math.min(col0 + nx - 1, view.liveHi[row]);
      for (let col = from, o = (row - row0) * nx + from - col0; col <= to; col++, o++) {
        const i = row * view.nx + col;
        const h = view.heat[i];
        const scorched = view.scorch[i] !== 0;
        if (h > 0 || scorched) d[o] = ((h >= 1 ? 255 : (h * 255) | 0) | (scorched ? 0xff00 : 0) | (view.grass[i] << 16) | 0xff000000) >>> 0;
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
      d[o + 2] = view.grass[i];
      d[o + 3] = h > 0 || scorch[i] !== 0 ? 255 : 0;
    }
    this.texture.needsUpdate = true;
  }
}
