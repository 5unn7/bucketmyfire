import type * as THREE from 'three';
import { FS, UI, div } from '../ui/theme';

/**
 * `?fps`: a line of text at the bottom edge saying how smoothly this device is running the game, for test flights on phones we
 * can't plug into. Twice a second: frames per second, the longest gap between two frames in the last five seconds, how
 * much of a frame went on the game's own work and on handing over the drawing, sharpness, and how much is drawn.
 */
export class FrameReadout {
  private readonly line = div({ position: 'fixed', left: '50%', bottom: '2px', transform: 'translateX(-50%)', font: `${FS.meta} monospace`, color: UI.textCool, whiteSpace: 'nowrap', pointerEvents: 'none', zIndex: '50' });
  private worst: number[] = [0]; // longest gap in each of the last ten half-seconds
  private gaps = 0;
  private frames = 0;
  private game = 0;
  private draw = 0;

  constructor(private readonly renderer: THREE.WebGLRenderer, parent: HTMLElement) {
    renderer.info.autoReset = false; // count every pass of a frame, not just the last
    parent.appendChild(this.line);
  }

  /** `gap` = ms since the last frame; `game` and `draw` = ms of script time each took. */
  frame(gap: number, game: number, draw: number): void {
    this.frames++;
    this.gaps += gap;
    this.game += game;
    this.draw += draw;
    this.worst[0] = Math.max(this.worst[0], gap);
    const { calls, triangles } = this.renderer.info.render;
    this.renderer.info.reset();
    if (this.gaps < 500) return;
    const n = this.frames;
    this.line.textContent = `${Math.round((n * 1000) / this.gaps)} fps · longest ${Math.round(Math.max(...this.worst))} ms · game ${(this.game / n).toFixed(1)} · draw ${(this.draw / n).toFixed(1)} · x${this.renderer.getPixelRatio()} · ${calls} / ${Math.round(triangles / 1000)}k`;
    this.worst = [0, ...this.worst.slice(0, 9)];
    this.frames = this.gaps = this.game = this.draw = 0;
  }
}
