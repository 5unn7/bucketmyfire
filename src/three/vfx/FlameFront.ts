import * as THREE from 'three';
import { FLAMES } from '../config';
import type { FrameContext } from '../render/FrameContext';
import type { FireFieldView } from '../sim/FireSystem';
import { smokeSheets } from './smokeBake';

/**
 * Wildfire flames across the whole burning area, not just at the fire centres. Every burning cell of the fire field is
 * read for where it lies in the fire (at the edge or behind it, at the head or on a flank) and what is burning there:
 *
 *  - TREES: tall tongues standing over the canopy along the edge, tallest at the head; behind it stumps and logs, and
 *    now and then a lone tree going up.
 *  - GRASS: a thin line of low flame that follows the edge and leans with the wind; behind it, black ground and a few licks.
 *
 * Render-only: it reads the field and never touches the fire. Each piece is an upright card whose shader folds rising
 * noise through itself (domain warping) for the licking shape, and colours it by temperature: white-yellow at the root
 * through orange to dark red where it tears off. One fixed instanced pool, one draw call; the nearest cells win when
 * the pool runs out.
 */
export class FlameFront {
  readonly mesh: THREE.Mesh;
  private readonly max: number;
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly place: THREE.InstancedBufferAttribute; // x, y, z, seed
  private readonly shape: THREE.InstancedBufferAttribute; // half width, height, heat, fan
  private readonly kind: THREE.InstancedBufferAttribute; // 1 = grass, 0 = trees; and which way a piece of the grass line runs
  private readonly order: Float64Array;
  private readonly shares: Uint8Array;
  private readonly feet = new Map<number, number>(); // ground under each cell's spots, looked up once; -Infinity = water
  private readonly fronts = new Map<number, Front>();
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
    this.kind = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3);
    this.order = new Float64Array(4096);
    this.shares = new Uint8Array(4096);
    const g = this.geometry;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, 0, 0, 1, 0, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    for (const [k, a] of [['aPlace', this.place], ['aShape', this.shape], ['aGrass', this.kind]] as const) {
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
  update(dt: number, field: FireFieldView, eye: THREE.Vector3, wind: { vx: number; vz: number }, fan: (x: number, z: number) => number): void {
    this.wait -= dt;
    if (this.wait > 0) return;
    this.wait = FLAMES.refresh;
    const { nx, nz, cellSize: cs, halfX, halfZ, heat, grass, liveLo, liveHi } = field;
    let cells = 0;
    let wanted = 0;
    for (let row = 0; row < nz; row++) for (let i = row * nx + liveLo[row], end = row * nx + liveHi[row]; i <= end && cells < this.order.length; i++) {
      if (heat[i] < FLAMES.minHeat) continue;
      const x = ((i % nx) + 0.5) * cs - halfX;
      const z = (((i / nx) | 0) + 0.5) * cs - halfZ;
      this.order[cells++] = Math.min(1e9, Math.round((x - eye.x) ** 2 + (z - eye.z) ** 2)) * CELL_BITS + i; // distance first, cell in the low bits
    }
    const near = this.order.subarray(0, cells);
    near.sort();
    if (this.feet.size > 60000) this.feet.clear();
    if (this.fronts.size > 20000) this.fronts.clear();
    for (let k = 0; k < cells; k++) wanted += this.shares[k] = Math.round(FLAMES.inside + (FLAMES.perCell - FLAMES.inside) * this.settle(near[k] % CELL_BITS, field).edge);
    // Thin far cells to one or two tongues before dropping any.
    let left = this.max;
    let used = 0;
    for (; used < cells && left > 0; used++) {
      const k = used;
      const share = wanted > this.max ? Math.max(1, Math.min(this.shares[k], Math.round((left / (cells - k)) * (k < cells * 0.3 ? 2 : 1)))) : this.shares[k];
      left -= this.shares[k] = Math.min(left, share);
    }
    const speed = Math.hypot(wind.vx, wind.vz) || 1;
    // Written far to near, so near flames cover the ones behind.
    let n = 0;
    for (let k = used - 1; k >= 0; k--) {
      const i = near[k] % CELL_BITS;
      const front = this.fronts.get(i)!;
      const open = grass[i] > 127;
      const out = Math.hypot(front.x, front.z);
      const [ox, oz] = out > 0.05 ? [front.x / out, front.z / out] : [0, 0]; // towards ground that hasn't burned yet
      const head = smooth(-0.15, 0.75, (ox * wind.vx + oz * wind.vz) / speed);
      const h = Math.min(1, (open ? 0.6 : 0.3) + heat[i] * 1.1) * front.lit; // a fresh cell is still cool, but it is where the fire is fiercest
      for (let t = 0; t < this.shares[k]; t++) {
        const r = hash(i * 7 + t * 131);
        const r2 = hash(i * 13 + t * 57 + 5);
        const r3 = hash(i * 29 + t * 17 + 11);
        let px = (r - 0.5) * 1.15;
        let pz = (r2 - 0.5) * 1.15;
        let tall: number;
        let wide: number;
        if (open) {
          // Drawn out along the edge: pushed to the outer side of the cell, spaced evenly across it.
          const along = (t + 0.5) / FLAMES.perCell - 0.5 + (r - 0.5) * 0.12;
          const e = front.edge;
          px += (ox * (0.42 + (r2 - 0.5) * 0.2) - oz * along * 1.25 - px) * e;
          pz += (oz * (0.42 + (r2 - 0.5) * 0.2) + ox * along * 1.25 - pz) * e;
          const line = FLAMES.grass * (FLAMES.grassFlank + (1 - FLAMES.grassFlank) * head) * (0.7 + 0.6 * r3);
          const lick = r3 > 0.45 ? FLAMES.grass * FLAMES.grassInside * (0.6 + r3) : 0;
          tall = (lick + (line - lick) * e) * h;
          wide = FLAMES.grassWide * (0.45 + 0.55 * e) * (0.8 + 0.4 * r);
        } else {
          const spread = 0.4 + 0.75 * r3 * r3 + (t === 0 ? 0.2 : 0);
          const wall = FLAMES.crownFlank + (1 - FLAMES.crownFlank) * head;
          const inside = t === 0 && hash(i * 41 + 3) < FLAMES.torch ? 0.85 : FLAMES.crownInside;
          const stand = 1 - 0.9 * (grass[i] / 255); // a scatter of trees burns lower than a full stand
          tall = FLAMES.crown * stand * spread * (inside + (wall - inside) * front.edge) * h;
          wide = tall * (0.2 + 0.12 * r) + 1.4;
        }
        if (tall < 0.5) continue;
        const x = ((i % nx) + 0.5 + px) * cs - halfX;
        const z = (((i / nx) | 0) + 0.5 + pz) * cs - halfZ;
        // Ground height by spot within the cell, so a flame that shifts with the front stays on the ground.
        const f = i * 16 + clamp4(px) * 4 + clamp4(pz);
        let foot = this.feet.get(f);
        if (foot === undefined) this.feet.set(f, (foot = this.groundAt(x, z) ?? -Infinity));
        if (foot === -Infinity) continue;
        this.place.setXYZW(n, x, foot - 0.4, z, r3 + t * 0.37);
        this.shape.setXYZW(n, wide, tall, heat[i], fan(x, z));
        this.kind.setXYZ(n++, open ? 1 : 0, open ? -oz * front.edge : 0, open ? ox * front.edge : 0);
      }
    }
    this.mesh.visible = n > 0;
    this.geometry.instanceCount = n;
    if (n) for (const a of [this.place, this.shape, this.kind]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, n * a.itemSize);
      a.needsUpdate = true;
    }
  }

  /** Where this cell lies in the fire, eased so flames grow and die down as the front moves through. */
  private settle(i: number, { nx, nz, heat, scorch }: FireFieldView): Front {
    const cx = i % nx;
    const cz = (i / nx) | 0;
    let x = 0;
    let z = 0;
    let n = 0;
    for (let oz = -1; oz <= 1; oz++) for (let ox = -1; ox <= 1; ox++) {
      const j = i + oz * nx + ox;
      if (cx + ox < 0 || cx + ox >= nx || cz + oz < 0 || cz + oz >= nz || heat[j] > 0 || scorch[j]) continue;
      const w = ox && oz ? 0.7 : 1;
      x += ox * w;
      z += oz * w;
      n++;
    }
    let f = this.fronts.get(i);
    if (!f) this.fronts.set(i, (f = { edge: 1, lit: 0, x, z }));
    const k = Math.min(1, FLAMES.refresh / FLAMES.settle);
    f.edge += ((n > 0 ? 1 : 0) - f.edge) * k;
    f.lit += (1 - f.lit) * k;
    if (n) {
      f.x += (x - f.x) * k;
      f.z += (z - f.z) * k;
    }
    return f;
  }
}

interface Front {
  edge: number; // 1 beside ground that hasn't burned, 0 behind the front
  lit: number; // 0 just caught → 1 burning
  x: number; // towards the ground that hasn't burned
  z: number;
}

const clamp4 = (v: number): number => Math.min(3, Math.max(0, Math.floor((v + 0.6) * 3.4)));

const smooth = (a: number, b: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

const CELL_BITS = 2 ** 23; // room for the largest fire grid beside a distance in one double

function hash(n: number): number {
  const s = Math.sin(n * 12.9898 + 4.1) * 43758.5453;
  return s - Math.floor(s);
}

const VERT = /* glsl */ `
  attribute vec4 aPlace, aShape;
  attribute vec3 aGrass;
  uniform float uTime;
  uniform vec2 uWind;
  varying vec2 vP;
  varying vec3 vLook; // seed, heat, aspect
  varying vec3 vGrass; // is it grass, half width as seen from here, height
  #include <fog_pars_vertex>
  void main() {
    float seed = aPlace.w, w = aShape.x, h = aShape.y;
    // Each tongue surges and sinks on its own clock.
    h *= 0.78 + 0.3 * sin(uTime * (2.1 + fract(seed * 5.0) * 1.7) + seed * 20.0);
    float y = position.y;
    vec3 at = aPlace.xyz;
    at.xz += (uWind * mix(0.55, 0.85, aGrass.x) + vec2(sin(uTime * 9.0 + seed * 30.0), cos(uTime * 8.0 + seed * 17.0)) * 0.25 * aShape.w) * y * y * h; // leans with the wind; the rotor wash whips it
    at.y += y * h;
    vec4 mvPosition = viewMatrix * vec4(at, 1.0);
    // A tongue faces the viewer. A piece of grass line lies along the edge of the fire, and keeps a little width seen end on.
    vec3 run = (viewMatrix * vec4(aGrass.y, 0.0, aGrass.z, 0.0)).xyz;
    // (Turned to the viewer as it comes end on: a leaning card seen along its own length folds up to nothing.)
    float seen = smoothstep(0.15, 0.65, abs(run.x));
    vec3 across = mix(vec3(1.0, 0.0, 0.0), run * (run.x < 0.0 ? -seen : seen) + vec3(0.6 - 0.3 * seen, 0.0, 0.0), aGrass.x);
    mvPosition.xyz += position.x * w * across;
    gl_Position = projectionMatrix * mvPosition;
    vP = vec2(position.x, y);
    vLook = vec3(seed, aShape.z, h / w);
    vGrass = vec3(aGrass.x, w * across.x, h);
    #include <fog_vertex>
  }`;

const FRAG = /* glsl */ `
  uniform sampler2D uWisp;
  uniform float uTime;
  varying vec2 vP;
  varying vec3 vLook, vGrass;
  #include <fog_pars_fragment>
  void main() {
    float seed = vLook.x, y = vP.y;
    float t = uTime * 0.42 + seed * 3.0;
    // Grass flames are small: the same noise at a finer scale, laid along the whole piece.
    vec2 p = mix(vec2(vP.x * 0.16, y * 0.16 * vLook.z * 0.8) * clamp(vGrass.z / 20.0, 1.0, 1.5), vec2(vP.x * vGrass.y, y * vGrass.z * 0.6) * 0.075, vGrass.x) + vec2(seed * 5.1, seed * 2.7);
    // Rising noise folded through itself: big slow curls push fast fine ones sideways.
    vec2 curl = texture2D(uWisp, p * 0.7 - vec2(0.0, t * 0.55)).rg - 0.5;
    float lick = texture2D(uWisp, p * 1.5 + curl * 0.22 - vec2(0.0, t)).b;
    float fine = texture2D(uWisp, p * 3.6 + curl * 0.3 - vec2(0.0, t * 1.9)).a;
    float x = vP.x + curl.x * 1.5 * y;
    float width = pow(1.0 - y, 0.75) * 0.72 * smoothstep(-0.12, 0.22, y); // gathers in at the root, so the card's foot never shows
    float d = (1.0 - abs(x) / max(width, 0.02)) * 0.9;           // 1 on the axis, 0 at the edge
    d += (lick - 0.5) * (0.9 + 2.2 * y) + (fine - 0.5) * (0.4 + 1.1 * y) - y * 0.55;
    if (vGrass.x > 0.5) {
      // A row of licks side by side: how high the line reaches here comes from the slow noise, and it dies out at the ends.
      float reach = 0.3 + 1.5 * clamp(lick - 0.22, 0.0, 0.6) + curl.y * 0.5;
      float ends = 1.0 - smoothstep(0.55, 1.0, abs(vP.x + curl.x * 0.4));
      d = (reach * ends - y) * 1.5 + (fine - 0.5) * (0.35 + 0.8 * y) - 0.12 - 0.9 * (1.0 - smoothstep(0.0, 0.3, y + (curl.x + fine - 0.5) * 0.35));
    }
    float body = smoothstep(0.0, 0.32, d);
    if (body < 0.01) discard;
    // Temperature → colour, close to a black body: hot roots run yellow-white, cooling tips go red, then dark.
    float heat = clamp(d * 0.75 + mix(0.3 - 0.1 * smoothstep(14.0, 34.0, vGrass.z), 0.42, vGrass.x) - y * 0.55 - 0.3 * (1.0 - smoothstep(0.0, 0.25, y)) + vLook.y * 0.12, 0.0, 1.15);
    vec3 col = vec3(1.6 * heat, 0.95 * heat * heat * heat, 0.4 * pow(heat, 6.0)) * ${FLAMES.gain.toFixed(2)};
    float alpha = body * (1.0 - smoothstep(0.75, 1.0, y)) * smoothstep(0.0, mix(0.16, 0.26, vGrass.x), y);
    #ifdef USE_FOG
      float haze = smoothstep(fogNear, fogFar, vFogDepth);
      col = mix(col, fogColor, haze * 0.7);
    #endif
    gl_FragColor = vec4(col * alpha, alpha * ${FLAMES.hide.toFixed(2)});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
