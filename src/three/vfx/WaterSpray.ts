import * as THREE from 'three';
import { SPRAY } from '../config';

/**
 * The water-drop spray (B4 first VFX / C2 drop splash). When the bucket releases, this
 * pours a cloud of droplets from its mouth that fall under gravity and die on impact
 * with the surface below. It is ONE pooled `THREE.Points` added to the scene once: a
 * fixed-size ring buffer of `SPRAY.max` particles, recycled on emit — so there are no
 * per-frame allocations and no scene-graph churn. Each particle is a few threads of
 * water drawn in the fragment shader (no texture); where one lands, some turn into mist that spreads and hangs.
 *
 * Engine-touching by nature (it owns a Points mesh), so it lives outside `sim/`; the
 * gameplay layer just calls `emit()` while dropping and `update()` every frame.
 */
export class WaterSpray {
  readonly points: THREE.Points;

  private readonly positions: Float32Array; // x,y,z per particle
  private readonly velocities: Float32Array; // vx,vy,vz per particle
  private readonly life: Float32Array; // remaining seconds (≤0 = dead)
  private readonly aLife: Float32Array; // 0..1 normalized life → shader (size + alpha)
  private readonly aSize: Float32Array; // per-particle base size jitter
  private readonly aMist: Float32Array; // 0 = falling water, 1 = the mist it throws up where it lands
  private readonly mistAttr: THREE.BufferAttribute;
  private readonly light = { value: new THREE.Color(0.5, 0.5, 0.5) }; // daylight on the water, from the live sun and sky
  private cursor = 0; // ring-buffer write head

  private readonly posAttr: THREE.BufferAttribute;
  private readonly lifeAttr: THREE.BufferAttribute;
  private readonly sizeAttr: THREE.BufferAttribute;

  constructor() {
    const n = SPRAY.max;
    this.positions = new Float32Array(n * 3);
    this.velocities = new Float32Array(n * 3);
    this.life = new Float32Array(n);
    this.aLife = new Float32Array(n);
    this.aSize = new Float32Array(n);
    this.aMist = new Float32Array(n);
    // Park every particle dead and far below so it never shows until emitted.
    for (let i = 0; i < n; i++) this.positions[i * 3 + 1] = -9999;

    const geom = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage);
    this.lifeAttr = new THREE.BufferAttribute(this.aLife, 1).setUsage(THREE.DynamicDrawUsage);
    this.sizeAttr = new THREE.BufferAttribute(this.aSize, 1).setUsage(THREE.DynamicDrawUsage);
    this.mistAttr = new THREE.BufferAttribute(this.aMist, 1).setUsage(THREE.DynamicDrawUsage);
    geom.setAttribute('position', this.posAttr);
    geom.setAttribute('aMist', this.mistAttr);
    geom.setAttribute('aLife', this.lifeAttr);
    geom.setAttribute('aSize', this.sizeAttr);

    const material = new THREE.ShaderMaterial({
      uniforms: { uColor: { value: new THREE.Color(SPRAY.color) }, uLight: this.light },
      transparent: true,
      depthWrite: false, // droplets don't occlude each other or write depth
      vertexShader: /* glsl */ `
        attribute float aLife;
        attribute float aSize;
        attribute float aMist;
        varying float vLife;
        varying float vMist;
        varying float vSeed;
        void main() {
          vLife = aLife;
          vMist = aMist;
          vSeed = fract(aSize * 91.7);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          // Both open out as they age: falling water breaks up into a wider, thinner sheet, and mist spreads.
          float grow = mix(1.6 - 0.9 * aLife, 2.1 - 1.4 * aLife, aMist);
          gl_PointSize = aSize * grow * (340.0 / max(-mv.z, 1.0));
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform vec3 uLight;
        varying float vLife;
        varying float vMist;
        varying float vSeed;
        void main() {
          vec2 d = gl_PointCoord - vec2(0.5);
          float a;
          if (vMist > 0.5) {
            a = smoothstep(0.5, 0.0, length(d)) * 0.13 * vLife;
          } else {
            // A handful of thin threads per sprite, each its own length, so the drop reads as strings of water.
            float x = gl_PointCoord.x * 7.0 + vSeed * 13.0;
            float h = fract(sin(floor(x) * 127.1 + vSeed * 311.7) * 43758.5);
            float thread = smoothstep(0.5, 0.08, abs(fract(x) - 0.5));
            float reach = smoothstep(0.5 * (0.45 + 0.55 * h), 0.05, abs(d.y + (h - 0.5) * 0.25));
            float body = smoothstep(0.5, 0.0, length(vec2(d.x * 1.9, d.y)));
            a = body * (0.035 + thread * reach * h * h * 0.8) * smoothstep(0.0, 0.35, vLife);
          }
          if (a < 0.004) discard;
          gl_FragColor = vec4(uColor * uLight, a);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });

    this.points = new THREE.Points(geom, material);
    this.points.name = 'WaterSpray';
    this.points.renderOrder = 2; // the lakes are see-through too: draw after them, or a drop over water vanishes
    this.points.frustumCulled = false; // particles span a moving volume; skip the cull test
  }

  /**
   * Spawn a burst of droplets from world (x, y, z), inheriting some horizontal heli
   * velocity so the column smears in the direction of travel. Recycles the oldest
   * slots via the ring buffer. `up` throws it upwards instead, `big` makes bigger drops, `last` longer-lived ones.
   */
  emit(x: number, y: number, z: number, heliVx: number, heliVz: number, count: number = SPRAY.perEmit, up = 0, big = 1, last = 1): void {
    for (let k = 0; k < count; k++) {
      const i = this.cursor;
      this.cursor = (this.cursor + 1) % SPRAY.max;
      const p = i * 3;
      this.positions[p] = x + (Math.random() - 0.5) * 1.2;
      this.positions[p + 1] = y;
      this.positions[p + 2] = z + (Math.random() - 0.5) * 1.2;
      this.velocities[p] = heliVx * SPRAY.inherit + (Math.random() - 0.5) * SPRAY.spread;
      this.velocities[p + 1] = up || -SPRAY.speedDown * (0.6 + Math.random() * 0.6);
      this.velocities[p + 2] = heliVz * SPRAY.inherit + (Math.random() - 0.5) * SPRAY.spread;
      this.life[i] = last * SPRAY.life * (0.8 + Math.random() * 0.4);
      this.aSize[i] = big * SPRAY.size * (0.7 + Math.random() * 0.6);
      this.aMist[i] = 0;
    }
  }

  setColor(c: THREE.Color): void {
    ((this.points.material as THREE.ShaderMaterial).uniforms.uColor.value as THREE.Color).copy(c);
  }

  /** For something that burns: the same brightness day and night. */
  setFlat(level: number): void {
    this.light.value.setScalar(level);
  }

  /** Light the water like everything else in the scene, so it is white at noon and dim at dusk instead of glowing. */
  setLight(sun: THREE.DirectionalLight, sky: THREE.HemisphereLight): void {
    const s = sun.intensity * 0.8; // backlit drops scatter most of it on
    const k = sky.intensity;
    this.light.value.setRGB((sun.color.r * s + sky.color.r * k) / Math.PI, (sun.color.g * s + sky.color.g * k) / Math.PI, (sun.color.b * s + sky.color.b * k) / Math.PI);
  }

  /**
   * Integrate gravity, age droplets, and kill any that fall to the surface (so the
   * splash lands on the ground/water instead of sinking through). `surfaceAt` returns
   * the water level over a lake, else the ground height. `onImpact` (optional) fires
   * once per killed droplet at its landing XZ — used to ripple lake hits.
   */
  update(
    dt: number,
    surfaceAt: (x: number, z: number) => number,
    onImpact?: (x: number, z: number) => void,
  ): void {
    if (!Number.isFinite(dt) || dt <= 0) return;
    let anyAlive = false;
    for (let i = 0; i < SPRAY.max; i++) {
      let rem = this.life[i];
      if (rem <= 0) {
        this.aLife[i] = 0;
        continue;
      }
      const p = i * 3;
      if (this.aMist[i]) {
        const slow = Math.exp(-2.2 * dt); // mist hangs: it loses its push and barely settles
        this.velocities[p] *= slow;
        this.velocities[p + 1] = this.velocities[p + 1] * slow - 0.6 * dt;
        this.velocities[p + 2] *= slow;
      } else {
        // Falling water meets the air: it stops speeding up and spreads, rather than dropping like a solid.
        this.velocities[p + 1] -= (SPRAY.gravity + this.velocities[p + 1] * SPRAY.airDrag) * dt;
      }
      this.positions[p] += this.velocities[p] * dt;
      this.positions[p + 1] += this.velocities[p + 1] * dt;
      this.positions[p + 2] += this.velocities[p + 2] * dt;

      rem -= dt;
      const hitSurface = this.positions[p + 1] <= surfaceAt(this.positions[p], this.positions[p + 2]);
      if (hitSurface || rem <= 0) {
        if (onImpact && hitSurface) onImpact(this.positions[p], this.positions[p + 2]);
        if (hitSurface && !this.aMist[i] && Math.random() < SPRAY.mistChance) {
          const a = Math.random() * Math.PI * 2;
          const v = 2 + Math.random() * 5;
          this.positions[p + 1] = surfaceAt(this.positions[p], this.positions[p + 2]) + 0.4;
          this.velocities[p] = this.velocities[p] * 0.3 + Math.cos(a) * v;
          this.velocities[p + 1] = 1.5 + Math.random() * 3;
          this.velocities[p + 2] = this.velocities[p + 2] * 0.3 + Math.sin(a) * v;
          this.aMist[i] = 1;
          this.life[i] = SPRAY.life * (0.8 + Math.random() * 0.6);
          this.aSize[i] = SPRAY.mistSize * (0.7 + Math.random() * 0.6);
          this.aLife[i] = 1;
          anyAlive = true;
          continue;
        }
        this.life[i] = 0;
        this.aLife[i] = 0;
        this.positions[p + 1] = -9999; // park it out of view
        continue;
      }
      this.life[i] = rem;
      this.aLife[i] = Math.min(1, rem / SPRAY.life);
      anyAlive = true;
    }

    // Push buffers to the GPU only while particles live (and once more on the frame
    // they all die, to hide them); idle frames upload nothing.
    if (anyAlive || this.points.visible) {
      this.posAttr.needsUpdate = true;
      this.lifeAttr.needsUpdate = true;
      this.sizeAttr.needsUpdate = true;
      this.mistAttr.needsUpdate = true;
    }
    this.points.visible = anyAlive;
  }
}
