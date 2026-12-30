interface P {
  x: number;
  z: number;
}

const BEND = 0.06; // radians: a corner sharper than this gets a curve
const REACH = 46; // the curve starts at most this far before the corner
const TURN = 0.09; // radians between points along it

/**
 * Map data gives a road as straight runs that meet at a point. Real roads are laid on curves, so every corner is
 * rounded by a quadratic arc that starts and ends on the runs it joins. `fixed` keeps the corners that must stay put
 * (junctions, bridges, city streets). Pure numbers.
 */
export function roundCorners(pts: readonly P[], fixed: (p: P) => boolean): P[] {
  if (pts.length < 3) return pts.slice();
  const out: P[] = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const [a, b, c] = [pts[i - 1], pts[i], pts[i + 1]];
    const [ux, uz, vx, vz] = [b.x - a.x, b.z - a.z, c.x - b.x, c.z - b.z];
    const [u, v] = [Math.hypot(ux, uz), Math.hypot(vx, vz)];
    const turn = Math.abs(Math.atan2(ux * vz - uz * vx, ux * vx + uz * vz));
    if (turn < BEND || u < 1 || v < 1 || fixed(b)) {
      out.push(b);
      continue;
    }
    const cut = Math.min(REACH, u * 0.48, v * 0.48);
    const [p, q] = [{ x: b.x - (ux / u) * cut, z: b.z - (uz / u) * cut }, { x: b.x + (vx / v) * cut, z: b.z + (vz / v) * cut }];
    const n = Math.max(2, Math.ceil(turn / TURN));
    for (let k = 0; k <= n; k++) {
      const t = k / n;
      const [f, g, h] = [(1 - t) * (1 - t), 2 * t * (1 - t), t * t];
      out.push({ x: p.x * f + b.x * g + q.x * h, z: p.z * f + b.z * g + q.z * h });
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}
