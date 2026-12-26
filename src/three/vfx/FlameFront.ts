import * as THREE from 'three';
import { FLAMES } from '../config';
import type { FrameContext } from '../render/FrameContext';
import type { FireFieldView } from '../sim/FireSystem';
import { smokeSheets } from './smokeBake';

/**
 * Wildfire flames across the whole burning area, not just at the fire centres: every burning cell of the fire field
 * grows a handful of flame tongues, so the front is a ragged, continuous wall that follows the burn. Render-only; it
 * reads the field and never touches the fire.
 *
 * Each tongue is an upright card whose shader folds rising noise through itself (domain warping) for the licking
 * shape, and colours it by temperature: white-yellow at the root through orange to dark red where it tears off. One
 * fixed instanced pool, one draw call; the nearest cells win when the pool runs out.
 */
export class FlameFront {
  readonly mesh: THREE.Mesh;
  private readonly max: number;
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly place: THREE.InstancedBufferAttribute; // x, y, z, seed
  private readonly shape: THREE.InstancedBufferAttribute; // width, height, heat, fan
  private readonly order: Float64Array;
  private readonly shares: Uint8Array;
  private readonly feet = new Map<number, number>(); // ground under each tongue, looked up once; -Infinity = water
  private wait = 0;

  constructor(
    frame: FrameContext,
    level: 'low' | 'high',
    /** Height to stand a flame at, or null over water. */
    private readonly groundAt: (x: number, z: number) => number | null,
  ) {
    const n = (this.max = FLAMES.max[level]);
    this.place = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.shape = new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4);
    this.order = new Float64Array(4096);
    this.shares = new Uint8Array(4096);
    const g = this.geometry;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, a] of [['aPlace', this.place], ['aShape', this.shape]] as const) {
      a.setUsage(THREE.DynamicDrawUsage);
      g.setAttribute(k, a);
    }
    g.instanceCount = 0;
    const material = new THREE.ShaderMaterial({
      uniforms: {
        ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
        uTime: frame.uTime,
        uWind: frame.uWind,
        uWisp: { value: smokeSheets(level === 'high' ? 80 : 56).wisp },
      },
      transparent: true,
      depthWrite: false,
      fog: true,
      // Premultiplied: the flame adds its light and hides only a little of what is behind it.
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: VERT,
      fragmentShader: FRAG,
    });
    this.mesh = new THREE.Mesh(g, material);
    this.mesh.name = 'FlameFront';
    this.mesh.frustumCulled = false; // the shader places the cards
    this.mesh.renderOrder = 1;
  }

  /** `fan(x, z)` = 0..1 rotor wash whipping the flames there. */
  update(dt: number, field: FireFieldView, eye: THREE.Vector3, fan: (x: number, z: number) => number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = FLAMES.refresh;
    const { nx, nz, cellSize: cs, halfX, halfZ, heat, liveLo, liveHi } = field;
    let cells = 0;
    let wanted = 0;
    for (let row = 0; row < nz; row++) for (let i = row * nx + liveLo[row], end = row * nx + liveHi[row]; i <= end && cells < this.order.length; i++) {
      if (heat[i] < FLAMES.minHeat) continue;
      const x = ((i % nx) + 0.5) * cs - halfX;
      const z = (((i / nx) | 0) + 0.5) * cs - halfZ;
      this.order[cells++] = Math.round((x - eye.x) ** 2 + (z - eye.z) ** 2) * CELL_BITS + i; // distance first, cell in the low bits
      wanted += FLAMES.perCell;
    }
    const near = this.order.subarray(0, cells);
    near.sort();
    if (this.feet.size > 60000) this.feet.clear();
    // Thin far cells to one or two tongues before dropping any.
    let left = this.max;
    let used = 0;
    for (; used < cells && left > 0; used++) {
      const k = used;
      const share = wanted > this.max ? Math.max(1, Math.min(FLAMES.perCell, Math.round((left / (cells - k)) * (k < cells * 0.3 ? 2 : 1)))) : FLAMES.perCell;
      left -= this.shares[k] = Math.min(left, share);
    }
    // Written far to near, so near flames cover the ones behind.
    let n = 0;
    for (let k = used - 1; k >= 0; k--) {
      const i = near[k] % CELL_BITS;
      const h = heat[i];
      for (let t = 0; t < this.shares[k]; t++) {
        const r = hash(i * 7 + t * 131);
        const r2 = hash(i * 13 + t * 57 + 5);
        const r3 = hash(i * 29 + t * 17 + 11);
        const x = ((i % nx) + 0.5 + (r - 0.5) * 1.15) * cs - halfX;
        const z = (((i / nx) | 0) + 0.5 + (r2 - 0.5) * 1.15) * cs - halfZ;
        const f = i * FLAMES.perCell + t;
        let foot = this.feet.get(f);
        if (foot === undefined) this.feet.set(f, (foot = this.groundAt(x, z) ?? -Infinity));
        if (foot === -Infinity) continue;
        const tall = FLAMES.height * (0.25 + 0.75 * h) * (0.45 + 0.9 * r3 * r3);
        this.place.setXYZW(n, x, foot - 0.4, z, r3 + t * 0.37);
        this.shape.setXYZW(n++, tall * (0.24 + 0.14 * r) + 1.2, tall, h, fan(x, z));
      }
    }
    this.mesh.visible = n > 0;
    this.geometry.instanceCount = n;
    if (nz && n) for (const a of [this.place, this.shape]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * 4);
      a.needsUpdate = true;
    }
  }
}

const CELL_BITS = 2 ** 22; // room for the largest fire grid beside a distance in one double

function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return s - Math.floor(s);
}

const VERT = /* glsl */ `
  attribute vec4 aPlace, aShape;
  uniform float uTime;
  uniform vec2 uWind;
  varying vec2 vP;
  varying vec3 vLook; // seed, heat, aspect
  #include <fog_pars_vertex>
  void main() {
    float seed = aPlace.w, w = aShape.x, h = aShape.y;
    // Each tongue surges and sinks on its own clock.
    h *= 0.78 + 0.3 * sin(uTime * (2.1 + fract(seed * 5.0) * 1.7) + seed * 20.0);
    float y = position.y;
    vec3 at = aPlace.xyz;
    at.xz += (uWind * 0.55 + vec2(sin(uTime * 9.0 + seed * 30.0), cos(uTime * 8.0 + seed * 17.0)) * 0.25 * aShape.w) * y * y * h; // leans with the wind; the rotor wash whips it
    at.y += y * h;
    vec4 mvPosition = viewMatrix * vec4(at, 1.0);
    mvPosition.x += position.x * w;
    gl_Position = projectionMatrix * mvPosition;
    vP = vec2(position.x, y);
    vLook = vec3(seed, aShape.z, h / w);
    #include <fog_vertex>
  }`;

const FRAG = /* glsl */ `
  uniform sampler2D uWisp;
  uniform float uTime;
  varying vec2 vP;
  varying vec3 vLook;
  #include <fog_pars_fragment>
  void main() {
    float seed = vLook.x, y = vP.y;
    float t = uTime * 0.42 + seed * 3.0;
    vec2 p = vec2(vP.x * 0.16, y * 0.16 * vLook.z * 0.8) + vec2(seed * 5.1, seed * 2.7);
    // Rising noise folded through itself: big slow curls push fast fine ones sideways.
    vec2 curl = texture2D(uWisp, p * 0.7 - vec2(0.0, t * 0.55)).rg - 0.5;
    float lick = texture2D(uWisp, p * 1.5 + curl * 0.22 - vec2(0.0, t)).b;
    float fine = texture2D(uWisp, p * 3.6 + curl * 0.3 - vec2(0.0, t * 1.9)).a;
    float x = vP.x + curl.x * 1.5 * y;
    float width = pow(1.0 - y, 0.75) * 0.72 * smoothstep(-0.12, 0.22, y); // gathers in at the root, so the card's foot never shows
    float d = (1.0 - abs(x) / max(width, 0.02)) * 0.9;           // 1 on the axis, 0 at the edge
    d += (lick - 0.5) * (0.9 + 2.2 * y) + (fine - 0.5) * (0.4 + 1.1 * y) - y * 0.55;
    float body = smoothstep(0.0, 0.32, d);
    if (body < 0.01) discard;
    // Temperature → colour, close to a black body: hot roots run yellow-white, cooling tips go red, then dark.
    float heat = clamp(d * 0.75 + 0.36 - y * 0.55 - 0.3 * (1.0 - smoothstep(0.0, 0.25, y)) + vLook.y * 0.12, 0.0, 1.15);
    vec3 col = vec3(1.6 * heat, 0.95 * heat * heat * heat, 0.4 * pow(heat, 6.0)) * ${FLAMES.gain.toFixed(2)};
    float alpha = body * (1.0 - smoothstep(0.75, 1.0, y)) * smoothstep(0.0, 0.14, y + (lick - 0.5) * 0.12);
    #ifdef USE_FOG
      float haze = smoothstep(fogNear, fogFar, vFogDepth);
      col = mix(col, fogColor, haze * 0.7);
    #endif
    gl_FragColor = vec4(col * alpha, alpha * ${FLAMES.hide.toFixed(2)});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
