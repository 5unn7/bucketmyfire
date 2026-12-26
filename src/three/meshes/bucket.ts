import * as THREE from 'three';

/**
 * Procedural Bambi bucket for the 3D world — modeled to read as the real thing:
 * a safety-orange fabric bag hung from a hoop, suspension lines that fan UP from the
 * rim to a single control head (where the longline attaches), webbing straps down its
 * sides and a dump valve and chute at the base.
 *
 * The rope/longline is NOT drawn here: the caller owns both endpoints (heli anchor
 * + the bucket's swivel head) and renders the rope separately. The straps converge
 * at local `topAnchorY` above the body, so the caller attaches the rope THERE — it
 * lands on the swivel, not the bucket's belly. Water drops emit from the bucket's
 * world position, not the heli's. Fly smooth to bomb true.
 *
 * Built from raw Three.js geometry — zero binary assets. The body is centered on
 * its own local origin (mouth faces +Y); the swivel + straps sit above it.
 *
 * `setFill(t)` (0..1) raises the water inside and rounds the bag out: slack and folded
 * when empty, a full teardrop when loaded.
 */

export interface BucketMesh {
  group: THREE.Group; // bucket body + straps + swivel, centered on its own local origin
  topAnchorY: number; // local Y of the swivel head — attach the longline here, not the body
  setFill(t: number): void; // 0..1 — internal water level + how far the bag has rounded out
}

// --- Dimensions (world units). The heli fuselage is ~9.7 units long with a ~2.6-wide,
// ~2-tall cabin; a real slung Bambi bucket is much smaller than the aircraft. The body
// constants below are authored at a comfortable modeling size, then the whole group is
// scaled by SCALE so the finished bucket reads correctly against the heli (body ends up
// ~1.4 tall × ~1.1 wide — roughly half the cabin width). SCALE preserves every internal
// proportion (rim, straps, swivel, valve) instead of fudging each hardware constant.
const SCALE = 0.6; // uniform shrink of the assembled bucket (see TOP_ANCHOR_Y export below)
const HEIGHT = 2.4; // body height (pre-scale), centered on origin → spans y ∈ [-1.2, +1.2]
const TOP_RADIUS = 0.95; // open mouth at the top (+Y)
const RADIAL_SEGMENTS = 28; // the hoop
const FOLDS = 14; // vertical gathers in the fabric
const STRAP_COUNT = 8; // suspension straps fanning rim → swivel
const SEAMS = STRAP_COUNT; // webbing straps sewn down the bag, one under each suspension line
/** Bag radius from the valve (first) to the rim (last), evenly spaced in height. */
const SLACK = [0.32, 0.5, 0.62, 0.68, 0.72, 0.76, 0.81, 0.88, 0.95];
const FULL = [0.32, 0.72, 0.95, 1.08, 1.14, 1.14, 1.09, 1.01, 0.95];
const CABLE_RISE = 1.5; // how far above the rim the straps converge
const TOP_ANCHOR_Y = HEIGHT / 2 + CABLE_RISE; // swivel-head Y (longline attaches here)

export function createBucket(): BucketMesh {
  const group = new THREE.Group();
  group.name = 'bucket';

  const orange = new THREE.MeshStandardMaterial({
    color: 0xe85a1a, // safety-orange canvas — the iconic Bambi look
    roughness: 0.8,
    metalness: 0.0,
    side: THREE.DoubleSide, // open mouth → we see the inner wall too
  });
  const dark = new THREE.MeshStandardMaterial({
    color: 0x2b2b2f, // straps, rim, swivel, valve — charcoal webbing/hardware
    roughness: 0.6,
    metalness: 0.1,
  });

  // Body: a bag of heavy coated fabric hung from the rim hoop and gathered to the dump valve. Empty it hangs slack,
  // narrow and deeply folded; the water rounds it out into a teardrop. Both shapes are built once and blended by a
  // morph target. Webbing straps, the hem and the wet base are painted in vertex colours.
  const bodyGeo = bagGeometry(SLACK, 0.09);
  const full = bagGeometry(FULL, 0.018);
  bodyGeo.morphAttributes.position = [full.getAttribute('position')];
  bodyGeo.morphAttributes.normal = [full.getAttribute('normal')];
  const fabric = orange.clone();
  fabric.vertexColors = true;
  const body = new THREE.Mesh(bodyGeo, fabric);
  body.castShadow = true;
  group.add(body);

  // The hoop that holds the mouth open.
  const rimGeo = new THREE.TorusGeometry(TOP_RADIUS, 0.08, 6, RADIAL_SEGMENTS);
  rimGeo.rotateX(Math.PI / 2);
  const rim = new THREE.Mesh(rimGeo, dark);
  rim.position.y = HEIGHT / 2;
  rim.castShadow = true;
  group.add(rim);

  // Suspension straps: thin members fanning UP from evenly-spaced rim points to a
  // single convergence (the swivel head). This is the part that makes it read as a
  // slung bucket rather than a flowerpot.
  const swivelTop = new THREE.Vector3(0, TOP_ANCHOR_Y, 0);
  for (let i = 0; i < STRAP_COUNT; i++) {
    const a = (i / STRAP_COUNT) * Math.PI * 2;
    const foot = new THREE.Vector3(Math.cos(a) * TOP_RADIUS, HEIGHT / 2, Math.sin(a) * TOP_RADIUS);
    group.add(strap(foot, swivelTop, dark));
  }

  // Swivel head where the straps meet and the longline clips on.
  const swivel = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.12, 0.34, 8), dark);
  swivel.position.copy(swivelTop);
  swivel.castShadow = true;
  group.add(swivel);

  // Dump valve: a collar the bag is clamped to, with the short fabric chute the water leaves by.
  const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.3, 0.16, 16), dark);
  valve.position.y = -HEIGHT / 2 + 0.04;
  valve.castShadow = true;
  const chute = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.31, 0.3, 14, 1, true), orange);
  chute.position.y = -HEIGHT / 2 - 0.18;
  group.add(valve, chute);

  // Water: only its surface can be seen, through the mouth. setFill() raises it and sizes it to the bag at that height.
  const waterMat = new THREE.MeshStandardMaterial({ color: 0x2f7d96, roughness: 0.15, metalness: 0 });
  const water = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), waterMat);
  water.visible = false; // empty bucket shows no water
  group.add(water);

  function setFill(t: number): void {
    const fill = THREE.MathUtils.clamp(t, 0, 1);

    // The bag is round long before it is full: the first few hundred kilos do most of the stretching.
    const round = Math.sqrt(fill);
    body.morphTargetInfluences![0] = round;
    water.visible = fill > 0.02;
    const v = 0.06 + 0.86 * fill;
    water.position.y = (v - 0.5) * HEIGHT;
    water.scale.setScalar(THREE.MathUtils.lerp(profileAt(SLACK, v), profileAt(FULL, v), round) * 0.97);
  }

  // Start empty.
  setFill(0);

  // Shrink the whole assembly uniformly so it reads as a slung bucket against the heli.
  // The swivel-head anchor is reported in WORLD units (TOP_ANCHOR_Y * SCALE) because the
  // caller adds it to the bucket's world Y to land the longline on the swivel.
  group.scale.setScalar(SCALE);

  return { group, topAnchorY: TOP_ANCHOR_Y * SCALE, setFill };
}

/** Radius of a bag profile at height `v` (0 valve, 1 rim), smoothly between its entries. */
function profileAt(profile: readonly number[], v: number): number {
  const t = THREE.MathUtils.clamp(v, 0, 1) * (profile.length - 1);
  const i = Math.min(profile.length - 2, Math.floor(t));
  const f = t - i;
  const at = (k: number): number => profile[THREE.MathUtils.clamp(k, 0, profile.length - 1)];
  const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
  return b + 0.5 * f * (c - a + f * (2 * a - 5 * b + 4 * c - d + f * (3 * (b - c) + d - a)));
}

/** The fabric bag, open at the top, with folds `depth` deep. Every bag has the same vertex layout, so they can morph. */
function bagGeometry(profile: readonly number[], depth: number): THREE.BufferGeometry {
  const g = new THREE.CylinderGeometry(1, 1, HEIGHT, SEAMS * 12, 18, true);
  const pos = g.getAttribute('position');
  const color = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const v = pos.getY(i) / HEIGHT + 0.5;
    const a = Math.atan2(pos.getZ(i), pos.getX(i));
    const free = Math.pow(Math.sin(Math.PI * (0.08 + 0.92 * v)), 0.7) || 0; // held round at the hoop, gathered at the valve
    const fold = Math.cos(a * FOLDS + Math.sin(v * 4 + a * 2) * 0.5);
    const seam = Math.abs(Math.sin((a * SEAMS) / 2)) < 0.14; // sewn-on webbing
    const r = profileAt(profile, v) * (1 + depth * fold * free) - (seam ? depth * 0.35 : 0);
    pos.setXYZ(i, Math.cos(a) * r, pos.getY(i), Math.sin(a) * r);
    const hem = v > 0.93 || v < 0.07;
    const shade = (0.84 + 0.16 * fold * free) * (0.7 + 0.3 * Math.min(1, v * 3)); // darker in the folds and where it stays wet
    if (seam || hem) new THREE.Color(0.1, 0.13, 0.2).toArray(color, i * 3);
    else color.fill(shade, i * 3, i * 3 + 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(color, 3));
  g.computeVertexNormals();
  // computeVertexNormals leaves a crease where the sheet closes on itself: share the normals across it.
  const n = g.getAttribute('normal');
  const row = SEAMS * 12 + 1;
  for (let i = 0; i < n.count; i += row) {
    const s = new THREE.Vector3(n.getX(i) + n.getX(i + row - 1), n.getY(i) + n.getY(i + row - 1), n.getZ(i) + n.getZ(i + row - 1)).normalize();
    n.setXYZ(i, s.x, s.y, s.z);
    n.setXYZ(i + row - 1, s.x, s.y, s.z);
  }
  return g;
}

/** The helicopter's cargo hook: a short beam on the belly with the hook the longline clips to at its origin. */
export function createCargoHook(): THREE.Group {
  const steel = new THREE.MeshStandardMaterial({ color: 0x55585c, roughness: 0.5, metalness: 0.6 });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.1, 0.16), steel);
  beam.position.y = 0.2;
  const hook = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.03, 6, 14), steel);
  hook.position.y = 0.08;
  const g = new THREE.Group();
  g.name = 'cargoHook';
  g.add(beam, hook);
  return g;
}

/** A thin strap (capsule-ish cylinder) spanning two points, oriented along them. */
function strap(from: THREE.Vector3, to: THREE.Vector3, mat: THREE.Material): THREE.Mesh {
  const dir = new THREE.Vector3().subVectors(to, from);
  const len = dir.length();
  const geo = new THREE.CylinderGeometry(0.022, 0.022, len, 5);
  const mesh = new THREE.Mesh(geo, mat);
  // Cylinder is built along +Y; rotate it onto `dir`, then sit it at the midpoint.
  mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
  mesh.position.copy(from).addScaledVector(dir, 0.5);
  mesh.castShadow = true;
  return mesh;
}
