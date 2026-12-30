import * as THREE from 'three';
import { SKY } from '../config';
import type { FrameContext } from '../render/FrameContext';
import { mkRng } from '../meshes/buildingKit';
import { Atmosphere, SKY_H, SKY_W } from './atmosphere';

/**
 * The realistic sky: draws the scattering table from `atmosphere.ts` on a dome, with a real sun disc and a
 * drifting deck of high cloud lit by the same sunlight. The lakes read the same table for their reflections and
 * the distance fog takes its colour from it, so sky, water and far hills always agree.
 *
 * Cost: a few table rows of arithmetic per frame on the CPU, 2 texture reads per sky pixel plus 1 to 3 for cloud.
 */
export type SkyLevel = 'low' | 'high';

/** Reads the sky toward a direction. Needs `skyUniforms` bound. */
export const SKY_GLSL = /* glsl */ `
  uniform sampler2D uSkyTable;
  uniform float uSkyExposure, uSkyNight;
  uniform vec3 uSkySun;
  vec3 skyRadiance(vec3 d) {
    float up = clamp(d.y, 0.0, 1.0);
    float row = sqrt(asin(up) / 1.5707963) * ${(SKY_H - 1).toFixed(1)} + 0.5;
    vec2 flat2 = d.xz / max(length(d.xz), 1e-4);
    float az = acos(clamp(dot(flat2, uSkySun.xz / max(length(uSkySun.xz), 1e-4)), -1.0, 1.0)) / 3.14159265;
    float col = (az * ${(SKY_W - 1).toFixed(1)} + 0.5) / ${SKY_W.toFixed(1)};
    vec3 air = texture2D(uSkyTable, vec2(col, row / ${(SKY_H * 2).toFixed(1)})).rgb;
    vec3 haze = texture2D(uSkyTable, vec2(col, (row + ${SKY_H.toFixed(1)}) / ${(SKY_H * 2).toFixed(1)})).rgb;
    float g = ${SKY.hazeForward.toFixed(3)};
    float phase = 0.0795775 * (1.0 - g * g) / pow(1.0 + g * g - 2.0 * g * dot(normalize(d), uSkySun), 1.5);
    vec3 c = (air + haze * phase) * uSkyExposure;
    // Night: the last light goes blue, and a lit city puts a little of its own back near the horizon.
    vec3 dark = vec3(0.45, 0.62, 1.1) * dot(c, vec3(0.2126, 0.7152, 0.0722)) + mix(vec3(0.034, 0.036, 0.05), vec3(0.006, 0.01, 0.024), sqrt(up));
    return mix(c, dark, uSkyNight * 0.92);
  }
  // Roll bright sky off by its overall brightness, not per channel, so the glow round the sun stays gold.
  vec3 skyTone(vec3 c) { return c * ${SKY.ceiling.toFixed(3)} / (1.0 + dot(c, vec3(0.2126, 0.7152, 0.0722))); }
  vec3 skyColor(vec3 d) { return skyTone(skyRadiance(d)); }
`;

export class PhysicalSky {
  readonly mesh: THREE.Mesh;
  /** Shared by every material that reflects the sky. */
  readonly uniforms: Record<'uSkyTable' | 'uSkyExposure' | 'uSkyNight' | 'uSkySun', THREE.IUniform>;
  /** The sky's light from the sun's side and from the other, brightest channel at 1. */
  readonly glow = new THREE.Color();
  readonly shade = new THREE.Color();
  private readonly air = new Atmosphere();
  private readonly tex: THREE.DataTexture;
  private readonly half = new Uint16Array(this.air.table.length);
  private readonly fogColor = new THREE.Color();
  private readonly look = new THREE.Vector3();
  private readonly sunlight = new THREE.Color();

  constructor(frame: FrameContext, sunDir: THREE.Vector3, level: SkyLevel, smoke: number = SKY.smoke) {
    this.air.smoke = smoke;
    this.tex = new THREE.DataTexture(this.half, SKY_W, SKY_H * 2, THREE.RGBAFormat, THREE.HalfFloatType);
    this.tex.minFilter = this.tex.magFilter = THREE.LinearFilter;
    this.uniforms = { uSkyTable: { value: this.tex }, uSkyExposure: { value: 1 }, uSkyNight: { value: 0 }, uSkySun: frame.uSunDir };
    this.air.solve(litElevation(sunDir));
    this.publish();

    const material = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      defines: level === 'high' ? { CLOUD_SHADE: '' } : {},
      uniforms: {
        ...this.uniforms,
        uTime: frame.uTime,
        uSunlight: { value: this.sunlight },
        uFogColor: { value: this.fogColor },
        uCloud: { value: cloudTile() },
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = position;
          gl_Position = (projectionMatrix * modelViewMatrix * vec4(position, 1.0)).xyww; // on the far plane
        }`,
      fragmentShader: /* glsl */ `
        varying vec3 vDir;
        uniform float uTime;
        uniform vec3 uSunlight, uFogColor;
        uniform sampler2D uCloud;
        ${SKY_GLSL}
        float cloudAt(vec2 p) {
          vec2 c = texture2D(uCloud, p).rg;
          float broad = texture2D(uCloud, p * 0.23 + 0.37).r;
          return smoothstep(${SKY.cloudCover[0].toFixed(3)}, ${SKY.cloudCover[1].toFixed(3)}, broad * 0.55 + c.r * 0.33 + c.g * 0.12);
        }
        void main() {
          vec3 d = normalize(vDir);
          vec3 light = skyRadiance(d);
          float toSun = dot(d, uSkySun);

          // The sun itself: a disc that dims toward its rim, reddened by the air it shines through.
          float rim = clamp((toSun - ${Math.cos(SKY.sunRadius).toFixed(7)}) / ${(1 - Math.cos(SKY.sunRadius)).toFixed(9)}, 0.0, 1.0);
          float disc = sqrt(rim) * smoothstep(-0.01, 0.01, d.y);

          vec3 col = skyTone(light);
          if (d.y > 0.015) {
            // High broken cloud on a flat deck, squeezed together toward the horizon by perspective.
            vec2 p = d.xz / (d.y + 0.09) * ${SKY.cloudScale.toFixed(4)} + uTime * vec2(${SKY.cloudDrift[0]}, ${SKY.cloudDrift[1]});
            float cover = cloudAt(p);
            float shade = cover * 0.45;
            #ifdef CLOUD_SHADE
              shade = cloudAt(p + uSkySun.xz / max(length(uSkySun.xz), 1e-4) * ${SKY.cloudShadeReach.toFixed(4)}) * 0.75;
            #endif
            float silver = pow(max(toSun, 0.0), 24.0) * (1.0 - cover);
            vec3 lit = uSunlight * (0.62 + 1.1 * silver) * mix(1.0, 0.32, shade) * (1.0 - 0.975 * uSkyNight);
            vec3 fill = skyColor(normalize(vec3(d.x, d.y + 0.5, d.z))) * 0.5;
            vec3 cloud = skyTone((lit + fill) * ${SKY.cloudBright.toFixed(3)});
            float a = cover * ${SKY.cloudOpacity.toFixed(3)} * smoothstep(0.015, 0.2, d.y);
            col = mix(col, cloud, a);
            disc *= 1.0 - a * 0.85;
          }
          col += uSunlight * disc * ${SKY.sunBright.toFixed(2)};

          // Meet the far hills in the colour they fade to.
          col = mix(col, uFogColor, smoothstep(0.035, -0.012, d.y));
          gl_FragColor = vec4(col, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(new THREE.SphereGeometry(1500, 48, 24), material);
    this.mesh.name = 'skyDome';
    this.mesh.renderOrder = 1000; // last of the solid things: only the pixels nothing covers are worked out
    this.mesh.frustumCulled = false;
  }

  /** Per frame: keep the table following the sun, and tint the fog to the horizon the camera faces. */
  update(sunDir: THREE.Vector3, camera: THREE.Camera, scene: THREE.Scene): void {
    if (this.air.step(SKY.rowsPerFrame, litElevation(sunDir))) this.publish();
    camera.getWorldDirection(this.look);
    const turn = Math.atan2(this.look.z, this.look.x) - Math.atan2(sunDir.z, sunDir.x);
    this.air.horizon(Math.acos(Math.cos(turn)), this.fogColor);
    // Below the horizon the solver has no light left to scatter: hold its last sunset and let it sink into night.
    const set = THREE.MathUtils.smoothstep(-sunDir.y, -0.06, 0.045);
    const left = 1 - set * (1 - SKY.night);
    this.uniforms.uSkyExposure.value = this.air.exposure * left;
    this.uniforms.uSkyNight.value = set;
    if (set > 0) this.fogColor.multiplyScalar(left).lerp(NIGHT_AIR, set * 0.92);
    if (scene.fog) scene.fog.color.copy(this.fogColor);
    if (scene.background instanceof THREE.Color) scene.background.copy(this.fogColor);
  }

  private publish(): void {
    const { table, sunlight } = this.air;
    for (let i = 0; i < table.length; i++) this.half[i] = THREE.DataUtils.toHalfFloat(table[i]);
    this.tex.needsUpdate = true;
    this.uniforms.uSkyExposure.value = this.air.exposure;
    // Brightest channel to 1: the scene's own sun light already carries the dimming.
    const top = Math.max(sunlight[0], sunlight[1], sunlight[2], 1e-3);
    this.air.wash(0, this.glow);
    this.air.wash(Math.PI, this.shade);
    this.sunlight.setRGB(sunlight[0] / top, sunlight[1] / top, sunlight[2] / top);
  }
}

/**
 * The sky is lit as if the sun stood a little lower than it is drawn. The game keeps its sun high enough to throw
 * usable shadows at dusk; this gives that hour the colour it should have.
 */
const NIGHT_AIR = new THREE.Color(0x2b2f3c);

function litElevation(sunDir: THREE.Vector3): number {
  return Math.max(0.01, Math.asin(Math.min(1, Math.max(-1, sunDir.y))) - SKY.sunDrop);
}

let clouds: THREE.DataTexture | null = null;

/** Seamless cloud noise, painted once: R = billows, G = fine wisps. */
function cloudTile(): THREE.DataTexture {
  if (clouds) return clouds;
  const n = 256;
  const data = new Uint8Array(n * n * 4);
  const rnd = mkRng(4177);
  const lattice = (size: number): Float32Array => Float32Array.from({ length: size * size }, rnd);
  const read = (l: Float32Array, size: number, x: number, y: number): number => {
    const x0 = Math.floor(x), y0 = Math.floor(y);
    let fx = x - x0, fy = y - y0;
    fx = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
    fy = fy * fy * fy * (fy * (fy * 6 - 15) + 10);
    const w = (v: number): number => ((v % size) + size) % size;
    const a = l[w(y0) * size + w(x0)], b = l[w(y0) * size + w(x0 + 1)];
    const c = l[w(y0 + 1) * size + w(x0)], d = l[w(y0 + 1) * size + w(x0 + 1)];
    return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
  };
  const sizes = [4, 8, 16, 32, 64];
  const grids = sizes.map(lattice);
  const warp = lattice(6);
  for (let j = 0, i = 0; j < n; j++) {
    for (let k = 0; k < n; k++, i += 4) {
      const u = k / n, v = j / n;
      const bend = (read(warp, 6, u * 6, v * 6) - 0.5) * 0.16; // curl the edges a little
      let billow = 0, wisp = 0, amp = 0.5;
      sizes.forEach((s, o) => {
        const q = read(grids[o], s, (u + bend) * s, (v - bend) * s);
        billow += q * amp;
        if (o > 1) wisp += (1 - Math.abs(q * 2 - 1)) * amp * 4;
        amp *= 0.55;
      });
      data[i] = Math.min(255, Math.max(0, (billow - 0.25) * 420));
      data[i + 1] = Math.min(255, wisp * 230);
      data[i + 3] = 255;
    }
  }
  clouds = new THREE.DataTexture(data, n, n, THREE.RGBAFormat);
  clouds.wrapS = clouds.wrapT = THREE.RepeatWrapping;
  clouds.magFilter = THREE.LinearFilter;
  clouds.minFilter = THREE.LinearMipmapLinearFilter;
  clouds.generateMipmaps = true;
  clouds.userData.shared = true; // survives the in-place mission switch
  clouds.needsUpdate = true;
  return clouds;
}
