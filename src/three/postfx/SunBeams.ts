import * as THREE from 'three';
import { Pass, FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js';
import { GODRAYS } from '../config';

/**
 * Sunbeams (crepuscular rays): light scattered toward the eye through the gaps in smoke, cloud and trees. The bright
 * sky around the sun is cut out at half resolution, then smeared away from the sun in a few rounds of radial blur,
 * each round reaching further than the last, so a handful of reads add up to a long smooth shaft (Mitchell's
 * light-scattering post-process with Sousa's repeated blur). Smoke and hills are dark in the cut-out, so they carve
 * the beams.
 */
export class SunBeams extends Pass {
  private readonly quad = new FullScreenQuad();
  private readonly a = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  private readonly b = this.a.clone();
  private readonly sun = { value: new THREE.Vector2() };
  private readonly aspect = { value: 1 };
  private readonly time = { value: 0 };
  private readonly rounds: number;
  private readonly cut: THREE.ShaderMaterial;
  private readonly smear: THREE.ShaderMaterial;
  private readonly add: THREE.ShaderMaterial;

  constructor(level: 'low' | 'high') {
    super();
    this.rounds = GODRAYS.passes[level];
    const make = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string): THREE.ShaderMaterial =>
      new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader, depthTest: false, depthWrite: false, toneMapped: false });
    this.cut = make({ tMap: { value: null }, uSun: this.sun, uAspect: this.aspect, uTime: this.time }, CUT);
    this.smear = make({ tMap: { value: null }, uSun: this.sun, uStep: { value: 0 } }, SMEAR);
    this.add = make({ tMap: { value: null }, tBeams: { value: null }, uStrength: { value: 0 } }, ADD);
  }

  /** Where the sun sits on screen (0..1, may lie outside) and how strong the beams are; 0 skips the pass. */
  aim(x: number, y: number, strength: number, aspect: number, time: number): void {
    this.time.value = time;
    this.sun.value.set(x, y);
    this.aspect.value = aspect;
    this.add.uniforms.uStrength.value = strength * GODRAYS.strength;
    this.enabled = strength > 0.002;
  }

  override setSize(width: number, height: number): void {
    for (const t of [this.a, this.b]) t.setSize(Math.max(1, width >> 1), Math.max(1, height >> 1));
  }

  override render(renderer: THREE.WebGLRenderer, writeBuffer: THREE.WebGLRenderTarget, readBuffer: THREE.WebGLRenderTarget): void {
    const draw = (material: THREE.ShaderMaterial, from: THREE.Texture, to: THREE.WebGLRenderTarget | null): void => {
      material.uniforms.tMap.value = from;
      this.quad.material = material;
      renderer.setRenderTarget(to);
      this.quad.render(renderer);
    };
    draw(this.cut, readBuffer.texture, this.a);
    let [from, to] = [this.a, this.b];
    for (let i = this.rounds; i > 0; i--) {
      this.smear.uniforms.uStep.value = GODRAYS.reach / GODRAYS.taps ** i; // short steps first, long ones last
      draw(this.smear, from.texture, to);
      [from, to] = [to, from];
    }
    this.add.uniforms.tBeams.value = from.texture;
    draw(this.add, readBuffer.texture, this.renderToScreen ? null : writeBuffer);
  }

  override dispose(): void {
    for (const d of [this.a, this.b, this.cut, this.smear, this.add, this.quad]) d.dispose();
  }
}

const VERT = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 1.0, 1.0);
  }`;

const CUT = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uSun;
  uniform float uAspect, uTime;
  varying vec2 vUv;
  void main() {
    vec3 c = texture2D(tMap, vUv).rgb;
    float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
    vec2 d = (vUv - uSun) * vec2(uAspect, 1.0);
    float near = exp(-dot(d, d) / ${(GODRAYS.spread ** 2).toFixed(4)});
    float keep = clamp(l - ${GODRAYS.threshold.toFixed(3)}, 0.0, ${GODRAYS.cap.toFixed(3)}) * near;
    // Haze is never even: uneven air splits the light into separate shafts that slowly shift.
    float a = atan(d.y, d.x);
    float streak = 0.5 + 0.5 * sin(a * 19.0 + uTime * 0.05 + 2.0 * sin(a * 7.0 - uTime * 0.03));
    streak = mix(streak, 0.5 + 0.5 * sin(a * 31.0 - uTime * 0.07), 0.25);
    keep *= mix(1.0, 0.25 + 1.5 * streak * streak, smoothstep(0.02, 0.2, length(d)));
    gl_FragColor = vec4(c / max(l, 1e-3) * keep, 1.0);
  }`;

const SMEAR = /* glsl */ `
  uniform sampler2D tMap;
  uniform vec2 uSun;
  uniform float uStep;
  varying vec2 vUv;
  void main() {
    vec2 hop = (uSun - vUv) * uStep, p = vUv;
    vec3 sum = vec3(0.0);
    float w = 1.0, total = 0.0;
    for (int i = 0; i < ${GODRAYS.taps}; i++) {
      vec2 inside = step(vec2(0.0), p) * step(p, vec2(1.0)); // nothing is known past the edge of the picture
      sum += texture2D(tMap, p).rgb * w * inside.x * inside.y;
      total += w;
      w *= ${GODRAYS.decay.toFixed(4)};
      p += hop;
    }
    gl_FragColor = vec4(sum / total, 1.0);
  }`;

const ADD = /* glsl */ `
  uniform sampler2D tMap, tBeams;
  uniform float uStrength;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(tMap, vUv);
    vec3 b = texture2D(tBeams, vUv).rgb * uStrength;
    b /= 1.0 + dot(c.rgb, vec3(0.2126, 0.7152, 0.0722)); // the sky is bright already; beams belong on what is dark
    gl_FragColor = vec4(c.rgb + b, c.a);
  }`;
