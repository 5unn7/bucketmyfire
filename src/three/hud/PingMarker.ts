import { FS, FW, UI, el } from '../ui/theme';
import { ic } from '../ui/home/icons';
import type { HudState } from './types';

/** The pilot's ping, standing in the view over the place itself with how far it is; at the edge, with an arrow, when it is out of sight. */
export class PingMarker {
  readonly el = el('div', { position: 'absolute', left: '0', top: '0', display: 'none', pointerEvents: 'none', color: UI.ping, textShadow: UI.textOnWorld, textAlign: 'center', whiteSpace: 'nowrap', lineHeight: '1' });
  private readonly glyph = el('div', { width: '22px', height: '22px', margin: '0 auto 3px' });
  private readonly far = el('div', { fontSize: FS.sm, fontWeight: FW.bold, color: UI.text, fontVariantNumeric: 'tabular-nums' });
  private side: -1 | 0 | 1 | null = null;
  private shown = false;

  constructor() {
    this.el.append(this.glyph, this.far);
  }

  render(p: HudState['ping']): void {
    if (!!p !== this.shown) {
      this.shown = !!p;
      this.el.style.display = p ? '' : 'none';
    }
    if (!p) return;
    if (p.side !== this.side) {
      this.side = p.side;
      this.glyph.innerHTML = p.side ? ic('chevron-right') : ic('pin');
      this.glyph.style.transform = p.side < 0 ? 'scaleX(-1)' : '';
    }
    const words = km(p.km);
    if (this.far.textContent !== words) this.far.textContent = words;
    // The foot of the mark stands on the spot.
    this.el.style.transform = `translate(${(p.sx * window.innerWidth).toFixed(1)}px, ${(p.sy * window.innerHeight).toFixed(1)}px) translate(-50%, -100%)`;
  }
}

/** Metres in tens close in, then kilometres. */
export function km(d: number): string {
  return d < 1 ? `${Math.round(d * 100) * 10} m` : `${d.toFixed(1)} km`;
}
