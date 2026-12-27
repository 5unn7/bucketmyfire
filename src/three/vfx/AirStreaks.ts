import * as THREE from 'three';
import { AIR } from '../config';

/**
 * Specks of dust and mist hanging in the air, drawn as short streaks as they rush past. High over the forest nothing
 * near the camera moves, so without them full speed looks like standing still. The specks stay put in the world: one
 * fixed box of them wraps around the camera in the vertex shader, so the CPU only writes three uniforms a frame.
 */
export class AirStreaks {
  readonly mesh: THREE.LineSegments;
  private readonly uniforms = {
    uEye: { value: new THREE.Vector3() },
    uRush: { value: new THREE.Vector3() }, // how far a speck smears, world units
    uLight: { value: new THREE.Color() },
    uSeen: { value: 0 },
  };

  constructor(level: 'low' | 'high') {
    const n = AIR.specks[level];
    const at = new Float32Array(n * 2 * 3);
    const end = new Float32Array(n * 2);
    for (let i = 0; i < n; i++) {
      // Golden-ratio steps fill the box evenly without clumps or a random source.
      const spot = [(i * 0.8191725) % 1, (i * 0.6710436) % 1, (i * 0.5497005) % 1];
      at.set(spot, i * 6);
      at.set(spot, i * 6 + 3);
      end[i * 2 + 1] = 1;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(at, 3));
    g.setAttribute('aEnd', new THREE.BufferAttribute(end, 1));
    this.mesh = new THREE.LineSegments(
      g,
      new THREE.ShaderMaterial({ uniforms: this.uniforms, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false }),
    );
    this.mesh.name = 'AirStreaks';
    this.mesh.frustumCulled = false; // it follows the camera
    this.mesh.renderOrder = 3;
  }

  /** `vx, vy, vz` = the helicopter's velocity, `speed01` its airspeed over the top speed. */
  update(eye: THREE.Vector3, vx: number, vy: number, vz: number, speed01: number, light: THREE.Color): void {
    const { uEye, uRush, uLight, uSeen } = this.uniforms;
    uSeen.value = THREE.MathUtils.smoothstep(speed01, AIR.speckSpeed[0], AIR.speckSpeed[1]) * AIR.speckOpacity;
    uEye.value.copy(eye);
    uRush.value.set(vx, vy, vz).multiplyScalar(AIR.speckSmear);
    uLight.value.copy(light);
  }
}

const VERT = /* glsl */ `
  attribute float aEnd;
  uniform vec3 uEye;
  uniform vec3 uRush;
  uniform float uSeen;
  varying float vSeen;
  const float BOX = ${AIR.speckBox.toFixed(1)};
  void main() {
    vec3 off = mod(position * BOX - uEye, BOX) - BOX * 0.5;
    float far = length(off) / (BOX * 0.5);
    vSeen = uSeen * (1.0 - smoothstep(0.55, 1.0, far)) * smoothstep(0.06, 0.2, far) * (1.0 - aEnd);
    vec4 mvPosition = viewMatrix * vec4(uEye + off + uRush * aEnd, 1.0);
    gl_Position = projectionMatrix * mvPosition;
  }`;

const FRAG = /* glsl */ `
  uniform vec3 uLight;
  varying float vSeen;
  void main() {
    gl_FragColor = vec4(uLight, vSeen);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`;
