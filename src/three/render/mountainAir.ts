import * as THREE from 'three';
import { MOUNTAIN } from '../config';

const plain = {
  fog_pars_vertex: THREE.ShaderChunk.fog_pars_vertex,
  fog_vertex: THREE.ShaderChunk.fog_vertex,
  fog_pars_fragment: THREE.ShaderChunk.fog_pars_fragment,
  fog_fragment: THREE.ShaderChunk.fog_fragment,
};

/**
 * The air between you and a mountain. Flat distance fog can't show size: it greys a summit and the valley under it alike.
 * Real haze is thickest at the valley floor and thins with height (the usual exponential-atmosphere fog), so ridges stack
 * up in paler and paler blues with their tops standing clear. That is most of what tells the eye a mountain is far away
 * and therefore huge.
 *
 * Swaps Three's shared fog snippet, so every material that takes fog agrees. Call before any of them compile; a map
 * change reloads the page, so this never causes a recompile in flight.
 */
export function useMountainAir(on: boolean): void {
  Object.assign(THREE.ShaderChunk, plain);
  if (!on) return;
  const f = (v: number): string => v.toFixed(7);
  THREE.ShaderChunk.fog_pars_vertex = /* glsl */ `
#ifdef USE_FOG
  varying float vFogDepth;
  varying float vFogY;
#endif`;
  THREE.ShaderChunk.fog_vertex = /* glsl */ `
#ifdef USE_FOG
  vFogDepth = length(mvPosition.xyz);
  vFogY = dot(viewMatrix[1].xyz, mvPosition.xyz - viewMatrix[3].xyz); // back to world height
#endif`;
  THREE.ShaderChunk.fog_pars_fragment = `${plain.fog_pars_fragment}
#ifdef USE_FOG
  varying float vFogY;
#endif`;
  THREE.ShaderChunk.fog_fragment = /* glsl */ `
#ifdef USE_FOG
  float airA = exp(-${f(MOUNTAIN.hazeThin)} * max(cameraPosition.y, 0.0));
  float airB = exp(-${f(MOUNTAIN.hazeThin)} * max(vFogY, 0.0));
  float haze = 1.0 - exp(-${f(MOUNTAIN.haze)} * vFogDepth * (airA + airB + 4.0 * sqrt(airA * airB)) / 6.0);
  // Near air adds blue to what's behind it; far air is the colour of the horizon.
  vec3 airColor = mix(fogColor * vec3(0.7, 0.86, 1.08), fogColor, smoothstep(0.35, 0.95, haze));
  gl_FragColor.rgb = mix(gl_FragColor.rgb, airColor, haze);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, smoothstep(fogNear, fogFar, vFogDepth));
#endif`;
}
