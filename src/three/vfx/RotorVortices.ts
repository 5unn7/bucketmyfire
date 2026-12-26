import * as THREE from 'three';
import { AIR } from '../config';

/**
 * Rotor-tip vortices: when the rotor pulls hard, the pressure drop in the vortex off each side of the disc condenses
 * the damp air into a white thread. Each side leaves one ribbon, twisted by the passing blades, that sinks with the
 * downwash, widens and thins away. Two fixed ribbons, one draw call, no work while the air is clear.
 */
export class RotorVortices {
  readonly mesh: THREE.Mesh;
  private readonly count: number; // points on each ribbon, newest first
  private readonly at: Float32Array; // x, y, z per point
  private readonly dense: Float32Array; // how much vapour it was born with
  private readonly position: THREE.BufferAttribute;
  private readonly look: THREE.BufferAttribute; // across, along (world), opacity
  private readonly uniforms: Record<string, THREE.IUniform>;
  private wait = 0;
  private turn = 0;
  private travelled = 0;
  private live = 1; // seconds until the last visible point has gone; starts up so the shader compiles at load, not mid-turn
  private readonly tip = new THREE.Vector3();
  private readonly along = new THREE.Vector3();
  private readonly side = new THREE.Vector3();
  private readonly here = new THREE.Vector3();

  constructor(level: 'low' | 'high') {
    const n = (this.count = AIR.trailPoints[level]);
    this.at = new Float32Array(n * 2 * 3);
    this.dense = new Float32Array(n * 2);
    this.position = new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.look = new THREE.BufferAttribute(new Float32Array(n * 4 * 3), 3).setUsage(THREE.DynamicDrawUsage);
    const index: number[] = [];
    for (let s = 0; s < 2; s++) {
      for (let i = 0; i < n - 1; i++) {
        const v = (s * n + i) * 2;
        index.push(v, v + 1, v + 2, v + 1, v + 3, v + 2);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', this.position);
    g.setAttribute('aLook', this.look);
    g.setIndex(index);
    this.uniforms = { ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog), uLight: { value: new THREE.Color() } };
    this.mesh = new THREE.Mesh(
      g,
      new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, side: THREE.DoubleSide, fog: true }),
    );
    this.mesh.name = 'RotorVortices';
    this.mesh.frustumCulled = false; // it moves every frame
    this.mesh.renderOrder = 3;
  }

  /** `hub` = the rotor head in the world, `craft` the aircraft's pose, `load` 0..1 how hard the rotor is pulling. */
  update(dt: number, hub: THREE.Vector3, radius: number, craft: THREE.Quaternion, load: number, windX: number, windZ: number, eye: THREE.Vector3, light: THREE.Color): void {
    const { count: n, at, dense } = this;
    const life = n * AIR.trailStep;
    this.live = load > 0.01 ? life : this.live - dt;
    this.mesh.visible = this.live > 0;
    if (!this.mesh.visible) return;
    this.turn += AIR.coilRate * dt;
    this.wait -= dt;
    if (this.wait <= 0) {
      this.wait = AIR.trailStep;
      this.travelled++;
      for (let s = 0; s < 2; s++) {
        at.copyWithin((s * n + 1) * 3, s * n * 3, (s * n + n - 1) * 3);
        dense.copyWithin(s * n + 1, s * n, s * n + n - 1);
      }
    }
    for (let s = 0; s < 2; s++) {
      const way = s ? 1 : -1;
      const a = this.turn * way;
      this.tip.set(Math.sin(a) * AIR.coilSize, Math.cos(a) * AIR.coilSize, way * radius * 0.97).applyQuaternion(craft).add(hub);
      this.tip.toArray(at, s * n * 3);
      dense[s * n] = load;
      for (let i = 1; i < n; i++) {
        const p = (s * n + i) * 3;
        at[p] += windX * dt;
        at[p + 1] -= AIR.trailSink * dt;
        at[p + 2] += windZ * dt;
      }
      for (let i = 0; i < n; i++) {
        const k = s * n + i;
        const next = s * n + Math.min(n - 1, i + 1);
        const prev = s * n + Math.max(0, i - 1);
        this.along.fromArray(at, prev * 3).sub(this.here.fromArray(at, next * 3));
        this.here.fromArray(at, k * 3);
        this.side.copy(eye).sub(this.here).cross(this.along).normalize();
        const age = (i + (i ? 1 - this.wait / AIR.trailStep : 0)) / n;
        const half = AIR.trailWidth[0] + (AIR.trailWidth[1] - AIR.trailWidth[0]) * Math.sqrt(age);
        const alpha = dense[k] * AIR.trailOpacity * (1 - age) * (1 - age) * Math.min(1, 0.35 + age * 8);
        for (const e of [-1, 1]) {
          const v = k * 2 + (e > 0 ? 1 : 0);
          this.position.setXYZ(v, this.here.x + this.side.x * half * e, this.here.y + this.side.y * half * e, this.here.z + this.side.z * half * e);
          this.look.setXYZ(v, e, this.travelled - i, alpha);
        }
      }
    }
    (this.uniforms.uLight.value as THREE.Color).copy(light);
    this.position.needsUpdate = this.look.needsUpdate = true;
  }
}

const VERT = /* glsl */ `
  attribute vec3 aLook;
  varying vec3 vLook;
  #include <fog_pars_vertex>
  void main() {
    vLook = aLook;
    vec4 mvPosition = viewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    #include <fog_vertex>
  }`;

const FRAG = /* glsl */ `
  uniform vec3 uLight;
  varying vec3 vLook;
  #include <fog_pars_fragment>
  void main() {
    float r = vLook.x * vLook.x;
    float thread = exp(-r * 4.5) - 0.0111; // dense core, gone at the ribbon's edge
    float strand = 0.8 + 0.2 * sin(vLook.y * 1.7 + vLook.x * 2.5);
    gl_FragColor = vec4(uLight, max(0.0, thread) * strand * vLook.z);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
    #include <fog_fragment>
  }`;
