import type { World } from '../World';
import { FIRE3D } from '../config';

/**
 * Terrain-aware placement (Track A3). Decides WHERE things belong on the generated
 * world by reading the biome/elevation/slope fields — so fires start and creep through
 * flammable dry forest (where the fuel and trees are), not bare rock, meadow, or water.
 *
 * Trees themselves are already placed by biome density-rejection (A2, in `trees.ts`),
 * which folds in slope via the rock biome — so this module focuses on the new A3
 * behavior: fuel-biased fire siting. Pure logic over the `World` fields; owns no scene.
 */
export class Placement {
  constructor(private readonly world: World) {}

  /**
   * Flammable "fuel" at (x, z) in 0..1 — high in dense forest, low in open meadow,
   * ~0 on bare rock and water. Reuses the biome tree density (forest is fueled by its
   * trees), so fire naturally follows the forest the player can see.
   *
   * Off-province land (bounds-fit maps) is the lowered, fogged void past the real border:
   * unburnable, so no fire can establish, spread, or drift its centroid out there. The outline
   * mask already drops the GROUND there; this completes the intent for FUEL, matching the
   * `isInProvince` guards `fireSite`/`fuelPointNear` already use — so a fire disc whose rim spills
   * past the border can't catch the void. No-op on square maps (`isInProvince` → true).
   */
  fuelAt(x: number, z: number): number {
    if (this.world.isOverWater(x, z)) return 0;
    if (!this.world.isInProvince(x, z)) return 0;
    // A baked town has no forest in its streets, but grass, yards and fences still carry fire to the houses.
    return Math.max(this.world.biomes.sample(x, z).treeDensity, this.world.builtAt(x, z) * FIRE3D.townFuel);
  }

  /**
   * Pick a fire start position biased toward dry forest: rejection-sample candidates
   * and accept one with probability equal to its fuel. `rng` keeps it deterministic;
   * `minFromOrigin` keeps the first fires off the player's spawn. Returns null if no
   * fueled spot is found in the attempt budget (caller can retry or skip).
   *
   * `bound` is the X half-extent; `boundZ` (default = bound) the Z half-extent — so a true-shape
   * rectangular world keeps random fires inside the actual playfield, not in the void off its narrow
   * axis. Square maps pass one value → boundZ === bound → the rng stream + sites are byte-identical.
   */
  fireSite(rng: () => number, bound: number, minFromOrigin = 0, boundZ: number = bound, provinceMargin = 0): { x: number; z: number } | null {
    const zone = this.world.fireZone(); // a map wider than a sortie burns around home, not anywhere
    const cx = zone?.x ?? 0;
    const cz = zone?.z ?? 0;
    for (let i = 0; i < 80; i++) {
      const x = cx + (rng() * 2 - 1) * (zone?.r ?? bound);
      const z = cz + (rng() * 2 - 1) * (zone?.r ?? boundZ);
      if (minFromOrigin > 0 && Math.hypot(x - cx, z - cz) < minFromOrigin) continue;
      // On a true-shape (bounds-fit) map keep fires inside the province — the off-province band is lowered +
      // fogged, so a fire there reads as burning in the void. `provinceMargin` (≈ the fire's disc radius)
      // keeps the seed far enough in that the rendered centroid doesn't drift past the rim. No-op on square
      // maps (isInProvince → true).
      if (!this.world.isInProvince(x, z, provinceMargin)) continue;
      if (this.world.builtAt(x, z) > 0.3) continue; // wildfires start in the bush, not on somebody's street
      const fuel = this.fuelAt(x, z);
      if (fuel <= 0) continue;
      if (rng() < fuel) return { x, z }; // accept in proportion to flammability
    }
    return null;
  }
}
