import * as THREE from 'three';
import { SHEEN } from '../config';
import { SKY_GLSL, type PhysicalSky } from '../sky/PhysicalSky';

export type Sheen = (material: THREE.MeshStandardMaterial, strength: number) => void;

/**
 * Image-based lighting for the helicopter from the sky that is actually overhead: a clear top coat mirrors the same
 * scattering table the dome is drawn from, so the paint and canopy follow the time of day. It carries the sky only,
 * never the sun's disc, because a hard sun glint on the roof blooms into something that looks like fire.
 *
 * `high` also breaks the mirrored horizon with a ragged treeline.
 */
export function createSheen(sky: PhysicalSky, fog: THREE.Color, sunColor: THREE.Color, level: 'low' | 'high'): Sheen {
  const ground = new THREE.Color(SHEEN.ground);
  return (material, strength) => {
    const before = material.onBeforeCompile;
    material.onBeforeCompile = (shader, renderer) => {
      before.call(material, shader, renderer);
      Object.assign(shader.uniforms, sky.uniforms, {
        uSheen: { value: strength },
        uSheenGround: { value: ground },
        uSheenFog: { value: fog },
        uSheenSun: { value: sunColor },
      });
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', `#include <common>\n${SKY_GLSL}\nuniform float uSheen; uniform vec3 uSheenGround, uSheenFog, uSheenSun;`)
        .replace(
          '#include <lights_fragment_end>',
          /* glsl */ `#include <lights_fragment_end>
          {
            vec3 toEye = inverseTransformDirection(geometryViewDir, viewMatrix);
            vec3 facing = inverseTransformDirection(normal, viewMatrix);
            vec3 r = reflect(-toEye, facing);
            float line = 0.0;
            ${level === 'high' ? 'float az = atan(r.z, r.x); line = 0.035 + 0.02 * sin(az * 23.0) + 0.015 * sin(az * 57.0 + 1.3);' : ''}
            vec3 above = skyColor(normalize(vec3(r.x, max(r.y, 0.03), r.z)));
            vec3 below = mix(uSheenGround * uSheenSun, uSheenFog, 0.45 * smoothstep(-0.35, 0.0, r.y));
            vec3 mirror = mix(below, above, smoothstep(line - 0.05, line + 0.05, r.y));
            mirror /= max(1.0, dot(mirror, vec3(0.2126, 0.7152, 0.0722)) / ${SHEEN.brightest.toFixed(3)});
            float glance = pow(1.0 - clamp(dot(facing, toEye), 0.0, 1.0), 5.0);
            float share = (${SHEEN.facing.toFixed(3)} + ${(1 - SHEEN.facing).toFixed(3)} * glance) * uSheen;
            reflectedLight.indirectSpecular += mirror * share;
            diffuseColor.a = min(1.0, diffuseColor.a + share * 0.6); // glass turns solid where it mirrors
          }`,
        );
    };
    material.customProgramCacheKey = () => `sheen-${level}-${material.type}-${before.toString().length}`;
  };
}
