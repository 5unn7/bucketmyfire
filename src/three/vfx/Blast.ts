import * as THREE from 'three';
import type { FrameContext } from '../render/FrameContext';
import type { SkyLights } from './SmokeColumns';
import { smokeSheets } from './smokeBake';

/** What a puff is made of. */
export const PUFF = { fire: 0, smoke: 1, dust: 2, spray: 3 } as const;
export type PuffKind = (typeof PUFF)[keyof typeof PUFF];

const MAX = 128;

/**
 * Short-lived puffs for a crash: the fireball, the dirt and water it throws up, and the smoke it trails. Cards cut from the
 * same baked puffs as the fire smoke, in one draw call. A fire puff starts white-hot, cools through orange and carries on
 * as the black smoke it leaves. Fixed pool, no allocation in flight.
 */
export class Blast {
  readonly mesh: THREE.Mesh;
  private readonly pos = new Float32Array(MAX * 3);
  private readonly vel = new Float32Array(MAX * 3);
  private readonly age = new Float32Array(MAX).fill(1); // 0 fresh → 1 gone
  private readonly life = new Float32Array(MAX);
  private readonly size = new Float32Array(MAX * 2); // start, end
  private readonly kind = new Float32Array(MAX);
  private readonly seed = new Float32Array(MAX);
  private readonly order = new Uint32Array(MAX);
  private readonly place = attr(4); // x, y, z, size
  private readonly look = attr(3); // age, kind, seed
  private readonly geometry = new THREE.InstancedBufferGeometry();
  private readonly uniforms: Record<string, THREE.IUniform>;
  private readonly ahead = new THREE.Vector3();
  private next = 0;

  constructor(frame: FrameContext, sheetSize: number) {
    const g = this.geometry;
    g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3));
    g.setIndex([0, 1, 2, 0, 2, 3]);
    g.setAttribute('aPlace', this.place);
    g.setAttribute('aLook', this.look);
    g.instanceCount = 0;
    const sheets = smokeSheets(sheetSize);
    this.uniforms = {
      ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog),
      uSunDir: frame.uSunDir,
      uSheet: { value: sheets.a },
      uWisp: { value: sheets.wisp },
      uSun: { value: new THREE.Color() },
      uSky: { value: new THREE.Color() },
      uFloor: { value: -1e4 },
    };
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, fog: true, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor }),
    );
    this.mesh.name = 'Blast';
    this.mesh.frustumCulled = false;
    this.mesh.renderOrder = 3;
  }

  puff(kind: PuffKind, x: number, y: number, z: number, vx: number, vy: number, vz: number, from: number, to: number, life: number): void {
    const i = this.next;
    this.next = (i + 1) % MAX;
    this.pos.set([x, y, z], i * 3);
    this.vel.set([vx, vy, vz], i * 3);
    this.size.set([from, to], i * 2);
    this.age[i] = 0;
    this.life[i] = life;
    this.kind[i] = kind;
    this.seed[i] = Math.random();
  }

  /** Puffs melt away as they meet the water, rather than being cut off by it. */
  set waterline(y: number | null) {
    this.uniforms.uFloor.value = y ?? -1e4;
  }

  clear(): void {
    this.age.fill(1);
    this.waterline = null;
  }

  update(dt: number, windX: number, windZ: number, camera: THREE.Camera, lights: SkyLights): void {
    camera.getWorldDirection(this.ahead);
    const { pos, vel, age, order, ahead } = this;
    const eye = camera.position;
    let live = 0;
    for (let i = 0; i < MAX; i++) {
      if (age[i] >= 1 || (age[i] += dt / this.life[i]) >= 1) continue;
      const p = i * 3;
      const kind = this.kind[i];
      const drag = Math.exp(-(kind === PUFF.spray ? 0.5 : 2.2) * dt);
      const lift = kind === PUFF.fire ? 9 : kind === PUFF.smoke ? 6 : kind === PUFF.dust ? 0.8 : -15;
      vel[p] = (vel[p] - windX) * drag + windX;
      vel[p + 1] = vel[p + 1] * drag + lift * dt;
      vel[p + 2] = (vel[p + 2] - windZ) * drag + windZ;
      for (let k = 0; k < 3; k++) pos[p + k] += vel[p + k] * dt;
      const depth = (pos[p] - eye.x) * ahead.x + (pos[p + 1] - eye.y) * ahead.y + (pos[p + 2] - eye.z) * ahead.z;
      order[live++] = (Math.min(1048575, Math.max(0, 1048575 - (depth + 200) * 200)) << 8) | i; // back to front
    }
    this.geometry.instanceCount = live;
    this.mesh.visible = live > 0;
    if (!live) return;
    const sorted = order.subarray(0, live).sort();
    for (let k = 0; k < live; k++) {
      const i = sorted[k] & 255;
      const p = i * 3;
      const grown = 1 - (1 - age[i]) ** 3; // out fast, then hangs
      this.place.setXYZW(k, pos[p], pos[p + 1], pos[p + 2], this.size[i * 2] + (this.size[i * 2 + 1] - this.size[i * 2]) * grown);
      this.look.setXYZ(k, age[i], this.kind[i], this.seed[i]);
    }
    this.place.needsUpdate = this.look.needsUpdate = true;
    (this.uniforms.uSun.value as THREE.Color).copy(lights.sun.color).multiplyScalar(lights.sun.intensity * 0.3);
    (this.uniforms.uSky.value as THREE.Color).copy(lights.sky.color).multiplyScalar(lights.sky.intensity * 0.35);
  }
}

function attr(size: number): THREE.InstancedBufferAttribute {
  return new THREE.InstancedBufferAttribute(new Float32Array(MAX * size), size).setUsage(THREE.DynamicDrawUsage) as THREE.InstancedBufferAttribute;
}

const VERT = /* glsl */ `
  attribute vec4 aPlace;
  attribute vec3 aLook;
  uniform vec3 uSunDir;
  varying vec2 vUv, vCell;
  varying vec3 vLook, vSun;
  varying float vNear, vHeight;
  uniform float uFloor;
  #include <fog_pars_vertex>
  void main() {
    vLook = aLook;
    float turn = aLook.z * 6.283 + (aLook.z - 0.5) * aLook.x * 2.4;
    float c = cos(turn), s = sin(turn);
    vec4 mvPosition = viewMatrix * vec4(aPlace.xyz, 1.0);
    vec2 off = mat2(c, s, -s, c) * position.xy * aPlace.w;
    mvPosition.xy += off;
    vHeight = aPlace.y + viewMatrix[1][0] * off.x + viewMatrix[1][1] * off.y - uFloor;
    gl_Position = projectionMatrix * mvPosition;
    vUv = position.xy * 0.5 + 0.5;
    vCell = vec2(floor(fract(aLook.z * 13.0) * 2.0), floor(fract(aLook.z * 29.0) * 2.0));
    vec3 sun = (viewMatrix * vec4(uSunDir, 0.0)).xyz;
    vSun = vec3(mat2(c, -s, s, c) * sun.xy, sun.z);
    vNear = smoothstep(1.5, 9.0, -mvPosition.z);
    #include <fog_vertex>
  }`;

const FRAG = /* glsl */ `
  uniform sampler2D uSheet, uWisp;
  uniform vec3 uSun, uSky;
  varying vec2 vUv, vCell;
  varying vec3 vLook, vSun;
  varying float vNear, vHeight;
  #include <fog_pars_fragment>
  void main() {
    float age = vLook.x, kind = vLook.y, seed = vLook.z;
    vec4 a = texture2D(uSheet, (vCell + clamp(vUv, 0.01, 0.99)) * 0.5);
    if (a.a < 0.01) discard;
    float wisp = texture2D(uWisp, vUv * 0.5 + vec2(seed * 7.3, seed * 3.1 - age * 0.25)).r;
    float cover = kind < 1.5
      ? smoothstep(0.05 + age * 0.3, 0.7 + age * 0.55, a.a * (0.55 + wisp * 0.9))
      : a.a * a.a * smoothstep(age * 0.7, 0.5 + age * 0.7, 0.15 + wisp); // dust and spray tear into wisps
    float lit = 0.45 + 0.55 * clamp(dot(vec3(vUv * 2.0 - 1.0, 0.7), vSun), 0.0, 1.0);
    vec3 tint = kind < 1.5 ? vec3(0.055, 0.05, 0.047) : kind < 2.5 ? vec3(0.4, 0.31, 0.21) : vec3(0.85, 0.92, 0.97);
    vec3 col = tint * (uSun * lit + uSky) * (0.7 + 0.6 * wisp);
    cover *= smoothstep(0.0, 1.8, vHeight);
    float alpha = cover * vNear * smoothstep(0.0, 0.02, age) * (1.0 - smoothstep(kind < 1.5 ? 0.55 : 0.25, 1.0, age)) * (kind < 1.5 ? 0.92 : kind < 2.5 ? 0.5 : 0.6);
    vec3 glow = vec3(0.0);
    if (kind < 0.5) {
      // Hottest in the thick of it; cools from yellow-white through orange to nothing, leaving soot.
      float heat = clamp((a.a * 0.75 + wisp * 0.75) * 1.25 - age * 2.6, 0.0, 1.0);
      glow = (vec3(1.7, 0.45, 0.05) * smoothstep(0.02, 0.5, heat) + vec3(0.5, 0.95, 0.45) * smoothstep(0.45, 1.0, heat)) * cover * vNear * smoothstep(0.0, 0.02, age);
      col *= 1.0 - heat;
      alpha = max(alpha, heat * cover * vNear * smoothstep(0.0, 0.02, age)); // flame hides flame, or a stack of them burns out to white
    }
    if (alpha < 0.004) discard;
    gl_FragColor = vec4(col, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
    gl_FragColor = vec4(gl_FragColor.rgb * alpha + glow, alpha);
  }`;
