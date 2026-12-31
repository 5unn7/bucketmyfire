import * as THREE from 'three';
import { PLUME } from '../config';
import type { FrameContext } from '../render/FrameContext';
import { smokeSheets } from './smokeBake';

/** What `Game` needs from either smoke: this one, or the simpler `SmokePlume` behind the `off` setting. */
export interface Smoke {
  readonly points: THREE.Object3D;
  emit(x: number, y: number, z: number, heat: number, grass?: number): void; // grass 0..1: thin pale smoke that lies down in the wind
  update(dt: number, windVx: number, windVz: number, camera: THREE.Camera, lights: SkyLights): void;
}

/** The scene lights smoke picks up. */
export interface SkyLights {
  sun: THREE.DirectionalLight;
  sky: THREE.HemisphereLight;
}

/**
 * Wildfire smoke columns. Each puff rides a buoyant plume: it rises fast off the fire and slows as the column draws in
 * air and widens with height (Morton-Taylor-Turner entrainment), while wind that strengthens with height bends it
 * over (Briggs plume rise). Puffs keep their place in the column's cross-section, so the side facing the sun stays
 * lit and the far side stays dark. Each is a card lit six ways (see smokeBake.ts), sorted back to front, one draw call.
 *
 * Smoke off grass uses the same puffs, thinner, paler and drawn out along the wind (`PLUME.grass`).
 *
 * Fixed pool. When many fires burn at once every column thins evenly rather than some going missing.
 */
export class SmokeColumns implements Smoke {
  readonly points: THREE.Mesh;
  private readonly max: number;
  private readonly bulk: number; // fewer puffs are drawn bigger, so a small pool still closes up into a column
  private readonly foot: Float32Array; // where the puff's column axis is now: x, y, z
  private readonly off: Float32Array; // its place in the cross-section, -1..1 each way
  private readonly baseY: Float32Array;
  private readonly age: Float32Array; // 0 fresh → 1 gone; ≥1 = free slot
  private readonly heat: Float32Array;
  private readonly grass: Float32Array;
  private readonly bulge: Float32Array;
  private readonly seed: Float32Array;
  private readonly order: Uint32Array;
  private readonly place: THREE.InstancedBufferAttribute; // x, y, z, size
  private readonly look: THREE.InstancedBufferAttribute; // age, heat, seed, rise
  private readonly side: THREE.InstancedBufferAttribute; // offset in the column (for its self-shadow), and how much of it is grass smoke
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly uniforms: Record<string, THREE.IUniform>;
  private readonly eye = new THREE.Vector3();
  private readonly ahead = new THREE.Vector3();
  private clock = 0;
  private free = 0;
  private asked = 0; // puffs requested since the last update
  private demand = 0; // smoothed requests per second

  constructor(frame: FrameContext, level: 'low' | 'high') {
    const n = (this.max = PLUME.max[level]);
    this.bulk = Math.sqrt(PLUME.max.high / n) * 0.35 + 0.65;
    this.foot = new Float32Array(n * 3);
    this.off = new Float32Array(n * 3);
    this.baseY = new Float32Array(n);
    this.age = new Float32Array(n).fill(1);
    this.heat = new Float32Array(n);
    this.grass = new Float32Array(n);
    this.bulge = new Float32Array(n);
    this.seed = new Float32Array(n);
    this.order = new Uint32Array(n);
    const attr = (size: number): THREE.InstancedBufferAttribute => {
      const a = new THREE.InstancedBufferAttribute(new Float32Array(n * size), size);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.place = attr(4);
    this.look = attr(4);
    this.side = attr(4);
    const g = this.geometry;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aPlace', this.place);
    g.setAttribute('aLook', this.look);
    g.setAttribute('aSide', this.side);
    g.instanceCount = 0;

    const sheets = smokeSheets(level === 'high' ? 80 : 56);
    this.uniforms = {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uTime: frame.uTime,
      uSunDir: frame.uSunDir,
      uWind: frame.uWind,
      uSheetA: { value: sheets.a },
      uSheetB: { value: sheets.b },
      uWisp: { value: sheets.wisp },
      uSunLight: { value: new THREE.Color() },
      uSkyLight: { value: new THREE.Color() },
      uGroundLight: { value: new THREE.Color() },
      uSoot: { value: new THREE.Color(PLUME.soot) },
      uAsh: { value: new THREE.Color(PLUME.ash) },
      uStraw: { value: new THREE.Color(PLUME.grass.color) },
      uFire: { value: new THREE.Color(PLUME.fireGlow).multiplyScalar(PLUME.fireGlowGain) },
    };
    const material = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      depthWrite: false,
      fog: true,
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    this.points = new THREE.Mesh(g, material);
    this.points.name = 'SmokeColumns';
    this.points.frustumCulled = false; // the shader places the cards
    this.points.renderOrder = 2; // over the flames it rises from
  }

  emit(x: number, y: number, z: number, heat: number, grass = 0): void {
    this.asked++;
    // Share the pool: keep each request with the chance that holds the live count just under the cap.
    if (Math.random() * this.demand * PLUME.life > this.max * 0.94) return;
    let i = this.free;
    for (let k = 0; k < 24 && this.age[i] < 1; k++) i = (i + 1) % this.max;
    if (this.age[i] < 1) return;
    this.free = (i + 1) % this.max;
    const h = Math.min(1, Math.max(0, heat));
    const a = Math.random() * Math.PI * 2;
    const r = Math.sqrt(Math.random());
    this.off.set([Math.cos(a) * r, Math.random() * 2 - 1, Math.sin(a) * r], i * 3);
    const spread = PLUME.seat * (0.4 + h) * (1 + (PLUME.grass.seat - 1) * grass);
    this.foot.set([x + (Math.random() - 0.5) * spread, y - 3 * h * (1 - grass), z + (Math.random() - 0.5) * spread], i * 3);
    this.baseY[i] = y;
    this.age[i] = 0;
    this.heat[i] = h;
    this.grass[i] = grass;
    // Each fire boils up to its own beat.
    const beat = Math.sin((this.clock / PLUME.billowSec) * Math.PI * 2 + Math.floor(x / 60) * 2.1 + Math.floor(z / 60) * 1.3);
    this.bulge[i] = 1 + PLUME.billow * (1 - grass) * beat;
    this.seed[i] = Math.random();
  }

  update(dt: number, windVx: number, windVz: number, camera: THREE.Camera, lights: SkyLights): void {
    if (!(dt > 0)) return;
    this.clock += dt;
    const rate = this.asked / dt;
    this.demand += (rate - this.demand) * Math.min(1, dt * (rate > this.demand ? 6 : 0.7));
    this.asked = 0;

    camera.getWorldPosition(this.eye);
    camera.getWorldDirection(this.ahead);
    const { foot, age, heat, order } = this;
    let live = 0;
    for (let i = 0; i < this.max; i++) {
      if (age[i] >= 1) continue;
      const h = heat[i];
      const g = this.grass[i];
      const like = (share: number): number => 1 + (share - 1) * g;
      age[i] += dt / (PLUME.life * like(PLUME.grass.life) * (0.6 + 0.4 * h) * (0.85 + 0.3 * this.seed[i]));
      if (age[i] >= 1) continue;
      const p = i * 3;
      const rise = foot[p + 1] - this.baseY[i];
      const wind = PLUME.wind * like(PLUME.grass.wind) * Math.min(PLUME.shearMax, 0.35 + 0.5 * g + rise / PLUME.shearHeight);
      foot[p] += windVx * wind * dt;
      foot[p + 1] += (PLUME.rise * like(PLUME.grass.rise) * (0.55 + 0.75 * h) * (0.75 + 0.25 * this.bulge[i]) * dt) / Math.cbrt(1 + rise / PLUME.slowHeight);
      foot[p + 2] += windVz * wind * dt;
      // Depth in the high bits, slot in the low: one native integer sort gives back-to-front order.
      const depth = (foot[p] - this.eye.x) * this.ahead.x + (foot[p + 1] - this.eye.y) * this.ahead.y + (foot[p + 2] - this.eye.z) * this.ahead.z;
      order[live++] = (Math.min(1048575, Math.max(0, 1048575 - (depth + 200) * 200)) << 12) | i;
    }
    const sorted = order.subarray(0, live).sort();
    for (let k = 0; k < live; k++) {
      const i = sorted[k] & 4095;
      const p = i * 3;
      const rise = foot[p + 1] - this.baseY[i];
      const g = this.grass[i];
      const drawn = age[i] * PLUME.seat * 1.1 * g; // grass smoke widens with time instead: it hardly climbs
      const radius = (PLUME.seat * (0.3 + 0.35 * heat[i])) * (1 + (PLUME.grass.seat - 1) * g) + drawn + rise * PLUME.entrain * (1 + (PLUME.grass.entrain - 1) * g); // the column widens as it climbs
      const turn = rise * PLUME.twist * (1 - g);
      const [c, s] = [Math.cos(turn), Math.sin(turn)];
      const [ox, oy, oz] = [this.off[p] * c - this.off[p + 2] * s, this.off[p + 1], this.off[p] * s + this.off[p + 2] * c];
      this.place.setXYZW(k, foot[p] + ox * radius, foot[p + 1] + oy * radius * 0.4, foot[p + 2] + oz * radius, (radius * (0.66 + 0.32 * this.seed[i]) + 5 - 2 * age[i]) * this.bulk * this.bulge[i]);
      this.look.setXYZW(k, age[i], heat[i], this.seed[i], rise);
      this.side.setXYZW(k, ox, oy, oz, g);
    }
    this.geometry.instanceCount = live;
    this.points.visible = live > 0;
    if (!live) return;
    for (const a of [this.place, this.look, this.side]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, live * a.itemSize);
      a.needsUpdate = true;
    }
    const lit = (key: string, color: THREE.Color, gain: number): void => void (this.uniforms[key].value as THREE.Color).copy(color).multiplyScalar(gain);
    lit('uSunLight', lights.sun.color, lights.sun.intensity * PLUME.sunGain);
    lit('uSkyLight', lights.sky.color, lights.sky.intensity * PLUME.skyGain);
    lit('uGroundLight', lights.sky.groundColor, lights.sky.intensity * PLUME.skyGain);
  }
}

const VERT = /* glsl */ `
  attribute vec4 aPlace, aLook;
  attribute vec4 aSide;
  uniform float uTime;
  uniform vec2 uWind;
  uniform vec3 uSunDir;
  varying vec2 vUv, vCell;
  varying vec4 vLook;
  varying vec3 vSun, vUp;
  varying float vShade, vNear, vGrass;
  #include <fog_pars_vertex>
  void main() {
    vLook = aLook;
    float seed = aLook.z;
    // Slow roll, half each way.
    float turn = seed * 6.283 + uTime * (fract(seed * 7.0) - 0.5) * 0.22;
    float c = cos(turn), s = sin(turn);
    vec3 centre = aPlace.xyz;
    vec4 mvPosition = viewMatrix * vec4(centre, 1.0);
    vec2 reach = mat2(c, s, -s, c) * position.xy * aPlace.w;
    vec2 down = (viewMatrix * vec4(uWind.x, 0.0, uWind.y, 0.0)).xy; // the wind as seen from here
    vGrass = aSide.w;
    reach += down * dot(reach, down) * ${PLUME.grass.streak.toFixed(2)} * vGrass / max(1.0, dot(down, down));
    mvPosition.xy += reach;
    gl_Position = projectionMatrix * mvPosition;
    vUv = position.xy * 0.5 + 0.5;
    vCell = vec2(floor(fract(seed * 13.0) * 2.0), floor(fract(seed * 29.0) * 2.0));
    // Light directions in the card's own frame (x right, y up, z toward the viewer), un-rolled.
    vec3 sun = (viewMatrix * vec4(uSunDir, 0.0)).xyz;
    vec3 up = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz;
    mat2 back = mat2(c, -s, s, c);
    vSun = vec3(back * sun.xy, sun.z);
    vUp = vec3(back * up.xy, up.z);
    // The column shades itself: puffs on the far side from the sun sit in its shadow.
    vShade = 0.34 + 0.66 * smoothstep(-0.75, 0.7, dot(aSide.xyz, normalize(uSunDir + vec3(0.0, 0.25, 0.0))));
    vNear = smoothstep(3.0, 14.0 + aPlace.w * 0.7, -mvPosition.z); // a puff you fly into thins out instead of filling the view
    #include <fog_vertex>
  }`;

const FRAG = /* glsl */ `
  uniform sampler2D uSheetA, uSheetB, uWisp;
  uniform float uTime;
  uniform vec3 uSunLight, uSkyLight, uGroundLight, uSoot, uAsh, uFire, uStraw;
  varying vec2 vUv, vCell;
  varying vec4 vLook;
  varying vec3 vSun, vUp;
  varying float vShade, vNear, vGrass;
  #include <fog_pars_fragment>

  float sixWay(vec3 a, vec3 b, vec3 d) { // a: right, top, back. b: left, bottom, front
    vec3 w = d * d;
    return w.x * (d.x > 0.0 ? a.x : b.x) + w.y * (d.y > 0.0 ? a.y : b.y) + w.z * (d.z > 0.0 ? b.z : a.z);
  }

  void main() {
    float age = vLook.x, heat = vLook.y, seed = vLook.z, rise = vLook.w;
    vec2 uv = (vCell + clamp(vUv, 0.01, 0.99)) * 0.5;
    vec4 a = texture2D(uSheetA, uv);
    if (a.a < 0.01) discard;
    vec3 b = texture2D(uSheetB, uv).rgb;
    // Wisps eat in from the edges, more as the smoke ages and thins.
    vec2 q = vUv * 0.42 + vec2(seed * 7.3, seed * 3.1);
    float wisp = texture2D(uWisp, q - vec2(0.0, uTime * 0.012)).r * 0.6 + texture2D(uWisp, q * 2.3 + uTime * 0.017).g * 0.4;
    float cover = smoothstep(0.06 + age * 0.18, 1.25 + age * 0.3, a.a * (0.6 + wisp * 0.95));
    float alpha = cover * mix(${PLUME.opacity.toFixed(2)}, 0.25, smoothstep(0.15, 0.95, age)) * smoothstep(0.0, 0.03, age) * (1.0 - smoothstep(0.7, 1.0, age)) * vNear;
    alpha *= mix(mix(0.6, 1.0, heat), ${PLUME.grass.opacity.toFixed(2)} * (0.45 + 0.9 * wisp), vGrass);
    if (alpha < 0.004) discard;

    // Black, oily smoke off a hot fire; paler ash as it climbs and mixes with air.
    vec3 albedo = mix(uSoot, uAsh, clamp(smoothstep(4.0, 130.0, rise) + (1.0 - heat) * 0.35 + (seed - 0.5) * 0.12, 0.0, 1.0));
    albedo = mix(albedo, uStraw * (0.78 + 0.22 * smoothstep(0.0, 0.25, age)), vGrass);
    float crease = 0.72 + 0.5 * wisp;
    vec3 light = uSunLight * sixWay(a.rgb, b, vSun) * mix(vShade, 0.85, vGrass)
               + mix(uGroundLight, uSkyLight, 0.7) * (0.35 + 0.65 * sixWay(a.rgb, b, vUp));
    vec3 col = albedo * light * crease;
    // Lit from below by the fire, only close above it.
    float glow = exp(-rise / ${PLUME.fireGlowHeight.toFixed(1)}) * heat;
    glow *= 1.0 - 0.6 * vGrass;
    col += uFire * glow * pow(sixWay(a.rgb, b, -vUp), 1.5) * (0.8 + 0.2 * sin(uTime * 7.0 + seed * 40.0));
    gl_FragColor = vec4(col, alpha);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
