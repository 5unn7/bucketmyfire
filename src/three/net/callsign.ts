import * as THREE from 'three';
import { UI } from '../ui/theme';

const LABEL_WORLD_H = 4.2; // sprite world height (units); width follows the rendered text's aspect

/**
 * Build a billboarded callsign label: a faint frosted glass pill (the HUD chip fill) with the pilot's
 * name in the cockpit's cool accent. Drawn to a canvas → CanvasTexture → camera-facing Sprite, rendered
 * on top (depthTest off) so a peer is always easy to identify. Colours come from the shared theme; only
 * the geometry/typography are local (like a mesh's dimensions).
 */
export function makeCallsign(name: string, longest = 16): { sprite: THREE.Sprite; texture: THREE.CanvasTexture } {
  const text = (name || 'Pilot').trim().slice(0, longest) || 'Pilot';
  const fontPx = 48;
  const padX = 30;
  const font = `600 ${fontPx}px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`;

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d')!;
  ctx.font = font;
  const textW = Math.ceil(ctx.measureText(text).width);
  // Resizing the canvas resets the 2D context, so size first, THEN re-set every draw state.
  canvas.width = textW + padX * 2;
  canvas.height = Math.round(fontPx * 1.7);

  ctx.font = font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = canvas.width;
  const h = canvas.height;
  const r = h / 2;
  // Glass pill: frosted fill + a faint cool rim (matches the in-flight HUD chip).
  ctx.beginPath();
  ctx.moveTo(r, 0);
  ctx.arcTo(w, 0, w, h, r);
  ctx.arcTo(w, h, 0, h, r);
  ctx.arcTo(0, h, 0, 0, r);
  ctx.arcTo(0, 0, w, 0, r);
  ctx.closePath();
  ctx.fillStyle = UI.panel; // 'rgba(14,20,27,0.38)' — HUD frosted chip fill
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = UI.accentSoft; // soft cyan rim
  ctx.stroke();
  // Name in the interactive cool accent.
  ctx.fillStyle = UI.accent;
  ctx.fillText(text, w / 2, h / 2 + fontPx * 0.04);

  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter; // no mipmaps on a non-pow2 label → stays crisp, no console warn
  texture.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.SpriteMaterial({ map: texture, transparent: true, depthTest: false, depthWrite: false });
  const sprite = new THREE.Sprite(material);
  sprite.renderOrder = 12; // draw over the world so it's never hidden behind a hill
  sprite.scale.set(LABEL_WORLD_H * (w / h), LABEL_WORLD_H, 1);
  return { sprite, texture };
}
