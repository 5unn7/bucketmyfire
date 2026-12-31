/**
 * The radar / minimap instrument — the single fattest sub-system of the HUD, lifted out
 * whole. It owns its own canvas, all the pan / zoom / pinch interaction state, the live
 * burn-field overlay raster, and the per-frame draw. The HUD constructs one, appends
 * `radar.canvas` into the top-right column, sizes it from the layout controller via
 * `setLayout`, and calls `draw(state)` once per frame.
 *
 * Two modes. COLLAPSED: an ego-centric tactical scope — the heli is fixed at centre pointing
 * UP and the world rotates around it (heading-up). EXPANDED (tap to toggle): a legible NORTH-UP
 * map you DRAG to pan around, with buttons / wheel / pinch zoom right out to the whole map; the heli is
 * a moving marker and the cities read in their true orientation. A TAP on it sets the pilot's ping (or
 * clears it, on the ping itself); the X closes the map.
 */

import { FS, FW, UI, R as UI_R, el, makeCanvas } from '../ui/theme';
import { makeButton } from '../ui/components/Button';
import { makeIconButton } from '../ui/components/IconButton';
import { ic } from '../ui/home/icons';
import type { FireFieldView } from '../sim/FireSystem';
import type { HudState, MapLabels } from './types';

const RANGE_NEAR = 160; // world units to the radar edge when collapsed (zoomed-in local map)
const EXPAND_ZOOM = 0.6; // DEFAULT px per world unit in the expanded map — DRAG to pan, +/−/wheel/pinch to zoom
const WIDE_MAP = 15000; // units across, above which the radar uses the wide range
const RANGE_WIDE = 1500;
const FIT = 0.97; // zoomed right out, the whole map fills this much of the panel
const ZOOM_STEP = 1.7;
const TAP_SLOP = 10; // px a finger may wander and still be a tap
const PING_TAP = 24; // px from the ping that still count as tapping it
const ZOOM_MAX = 1.8; // most zoomed-IN (a base + its lake fill the panel)

export class Radar {
  readonly root = el('div', { position: 'relative', lineHeight: '0', pointerEvents: 'auto' });
  readonly canvas: HTMLCanvasElement;
  onPing: (at: { x: number; z: number } | null) => void = () => {};
  private ping: { x: number; z: number } | null = null; // as last drawn
  private worldX: number;
  private worldZ: number;
  private readonly tools = el('div', { display: 'none' }); // what the opened map carries over it
  private readonly hint = el('div', { fontSize: FS.sm, fontWeight: FW.medium, color: UI.text, textShadow: UI.textOnWorld }, 'Tap the map to ping a place');
  private readonly clear = makeButton({ label: 'Clear ping', size: 'sm', variant: 'secondary', title: 'Clear the ping', onClick: () => this.onPing(null) });
  private readonly ctx: CanvasRenderingContext2D;
  private readonly minimap: HTMLCanvasElement; // baked satellite terrain (world-aligned)
  private readonly labels: MapLabels; // A5: static place names drawn screen-upright on the radar
  private readonly dpr = Math.min(window.devicePixelRatio || 1, 2);
  private radarExpanded = false; // tap the radar to toggle local ↔ pannable map view
  // Expanded-map pan: a north-up readable map you DRAG to move around (the whole province won't fit at a
  // legible zoom). panX/panZ = world point shown at the radar centre; set to the heli on expand, clamped.
  private panX = 0;
  private panZ = 0;
  private dragging = false;
  private dragMoved = false; // distinguishes a pan-drag from a tap (tap toggles expand)
  private dragStartX = 0;
  private dragStartY = 0;
  private dragStartPanX = 0;
  private dragStartPanZ = 0;
  private range = RANGE_NEAR; // world units from the heli to the rim
  private expandZoom = EXPAND_ZOOM; // live px/world-unit in the expanded map (wheel / pinch / +/− buttons adjust it)
  private pointers = new Map<number, { x: number; y: number }>(); // active pointers on the radar (for pinch-zoom)
  private pinchDist0 = 1; // baseline finger spread + zoom + world-midpoint at the start of a pinch
  private pinchZoom0 = EXPAND_ZOOM;
  private pinchMidWX = 0;
  private pinchMidWZ = 0;
  private lastHeliX = 0; // last heli world pos — centres the map when you expand
  private lastHeliZ = 0;
  // Sizes — driven by setLayout() from the HUD's layout controller (event-driven, not per-frame).
  private radarBase = 128; // collapsed radar side
  private radarMax = 300; // expanded radar side (clamped to the short viewport side)
  // C5 burn overlay: the live fire field + a small offscreen raster of it (burnt = ash scar,
  // hot = warm front). Rebuilt every few frames (fire spreads slowly) and blitted under the blips
  // with the SAME heading-up affine as the satellite map, so it stays registered with the terrain.
  private burnField: FireFieldView | null = null;
  private burnCanvas: HTMLCanvasElement | null = null;
  private burnCtx: CanvasRenderingContext2D | null = null;
  private burnImg: ImageData | null = null;
  private burnStep = 1; // field cells per raster pixel
  private burnAge = 999; // frames since the raster was last rebuilt (force a build on first draw)

  constructor(minimap: HTMLCanvasElement, labels: MapLabels) {
    this.minimap = minimap;
    this.labels = labels;
    this.worldX = minimap.width; // the right shape until the first draw brings the size
    this.worldZ = minimap.height;

    const radar = makeCanvas(this.radarBase, this.radarBase, {
      borderRadius: UI_R.xl,
      background: UI.panel,
      border: `1px solid ${UI.stroke}`,
      boxShadow: UI.shadow,
      backdropFilter: UI.blur,
      pointerEvents: 'auto',
      cursor: 'pointer',
    });
    this.canvas = radar.canvas;
    this.ctx = radar.ctx;
    this.root.append(radar.canvas, this.tools);
    this.buildTools();
    // Interaction model. Collapsed: a tap expands. Expanded: a tap pings, a DRAG pans, the corner buttons +
    // mouse WHEEL + two-finger PINCH zoom, the X closes. A pointerdown that moves < TAP_SLOP counts as a tap.
    const ptr = (e: { clientX: number; clientY: number }) => {
      const r = this.canvas.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    this.canvas.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      try {
        this.canvas.setPointerCapture?.(e.pointerId);
      } catch {
        /* capture is best-effort — never let it abort the gesture */
      }
      const p = ptr(e);
      this.pointers.set(e.pointerId, p);
      if (this.pointers.size >= 2) {
        // Begin a pinch: cancel any single-finger pan, snapshot the spread + the world point at the midpoint.
        this.dragging = false;
        this.dragMoved = true;
        const [a, b] = [...this.pointers.values()];
        const R = this.radarMax / 2;
        this.pinchDist0 = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        this.pinchZoom0 = this.expandZoom;
        this.pinchMidWX = this.panX + ((a.x + b.x) / 2 - R) / this.expandZoom;
        this.pinchMidWZ = this.panZ + ((a.y + b.y) / 2 - R) / this.expandZoom;
        return;
      }
      this.dragging = true;
      this.dragMoved = false;
      this.dragStartX = e.clientX;
      this.dragStartY = e.clientY;
      this.dragStartPanX = this.panX;
      this.dragStartPanZ = this.panZ;
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.pointers.has(e.pointerId)) return;
      this.pointers.set(e.pointerId, ptr(e));
      if (this.radarExpanded && this.pointers.size >= 2) {
        // Pinch zoom: keep the gesture's world midpoint under the live finger midpoint.
        const [a, b] = [...this.pointers.values()];
        const R = this.radarMax / 2;
        const dist = Math.hypot(a.x - b.x, a.y - b.y) || 1;
        this.expandZoom = this.clampZoom(this.pinchZoom0 * (dist / this.pinchDist0));
        this.panX = this.pinchMidWX - ((a.x + b.x) / 2 - R) / this.expandZoom;
        this.panZ = this.pinchMidWZ - ((a.y + b.y) / 2 - R) / this.expandZoom;
        this.clampPan();
        this.dragMoved = true;
        return;
      }
      if (!this.dragging) return;
      const dx = e.clientX - this.dragStartX;
      const dy = e.clientY - this.dragStartY;
      if (Math.hypot(dx, dy) > TAP_SLOP) this.dragMoved = true;
      if (this.radarExpanded && this.dragMoved) {
        // Drag-to-pan: the world point under the finger stays put → the centre moves opposite the drag.
        this.panX = this.dragStartPanX - dx / this.expandZoom;
        this.panZ = this.dragStartPanZ - dy / this.expandZoom;
        this.clampPan();
      }
    });
    const endDrag = (e: PointerEvent) => {
      try {
        this.canvas.releasePointerCapture?.(e.pointerId);
      } catch {
        /* best-effort */
      }
      this.pointers.delete(e.pointerId);
      if (this.pointers.size >= 1) {
        // A finger lifted but others remain (e.g. one pinch finger up) — don't pan/toggle until all are up.
        this.dragging = false;
        this.dragMoved = true;
        return;
      }
      const wasTap = this.dragging && !this.dragMoved && e.type === 'pointerup';
      this.dragging = false;
      if (!wasTap) return;
      if (this.radarExpanded) this.tapMap(ptr(e));
      else this.open(true);
    };
    this.canvas.addEventListener('pointerup', endDrag);
    this.canvas.addEventListener('pointercancel', endDrag);
    // Desktop wheel zoom, toward the cursor.
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        if (!this.radarExpanded) return;
        e.preventDefault();
        const p = ptr(e);
        this.zoomAt(p.x, p.y, Math.exp(-e.deltaY * 0.0015));
      },
      { passive: false },
    );
    this.canvas.style.touchAction = 'none'; // we own drag + pinch (no browser scroll/zoom)
  }

  /** Set the collapsed + expanded radar sizes for the active breakpoint (from HUD.applyLayout),
   *  then resize the backing store. */
  setLayout(base: number, max: number): void {
    this.radarBase = base;
    this.radarMax = max;
    this.sizeRadar();
    this.expandZoom = this.clampZoom(this.expandZoom);
    this.clampPan();
  }

  /** Resize the radar canvas backing store for the current expand state (resets the
   *  context transform, so re-apply the DPR scale). Anchored top-right, so it grows
   *  down-and-left and stays in the corner. */
  private sizeRadar(): void {
    const size = this.radarExpanded ? this.radarMax : this.radarBase;
    this.canvas.width = Math.round(size * this.dpr);
    this.canvas.height = Math.round(size * this.dpr);
    this.canvas.style.borderRadius = this.radarExpanded ? UI_R.xl : UI_R.round;
    this.tools.style.display = this.radarExpanded ? '' : 'none';
    this.canvas.style.width = `${size}px`;
    this.canvas.style.height = `${size}px`;
    this.ctx.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
  }

  /** Open the map, centred on the aircraft, or fold it back into the little scope. */
  private open(on: boolean): void {
    this.radarExpanded = on;
    this.panX = this.lastHeliX;
    this.panZ = this.lastHeliZ;
    this.sizeRadar();
    this.clampPan();
  }

  /** A tap on the opened map: ping the place, or clear the ping that is already there. */
  private tapMap(p: { x: number; y: number }): void {
    const R = this.radarMax / 2;
    const at = { x: this.panX + (p.x - R) / this.expandZoom, z: this.panZ + (p.y - R) / this.expandZoom };
    if (this.ping && Math.hypot(this.ping.x - at.x, this.ping.z - at.z) * this.expandZoom < PING_TAP) this.onPing(null);
    else if (Math.abs(at.x) < this.worldX / 2 && Math.abs(at.z) < this.worldZ / 2) this.onPing(at);
  }

  /** The opened map's own controls: close, whole map, closer, further, and the ping's line in the corner. */
  private buildTools(): void {
    const middle = (factor: number) => (): void => this.zoomAt(this.radarMax / 2, this.radarMax / 2, factor);
    const tool = (icon: string, title: string, onClick: () => void): HTMLElement => {
      const b = makeIconButton({ glyph: '', size: 40, title, onClick }).el;
      b.innerHTML = ic(icon);
      const svg = b.firstElementChild as SVGElement;
      svg.style.width = svg.style.height = '20px';
      return b;
    };
    const corner = (at: Partial<CSSStyleDeclaration>, ...inside: HTMLElement[]): void => {
      const c = el('div', { position: 'absolute', display: 'flex', flexDirection: 'column', gap: '8px', lineHeight: '1.3', ...at });
      c.append(...inside);
      this.tools.appendChild(c);
    };
    corner({ top: '8px', right: '8px' }, tool('close', 'Close the map', () => this.open(false)));
    corner(
      { bottom: '8px', right: '8px' },
      tool('expand', 'Show the whole map', () => this.zoomAt(this.radarMax / 2, this.radarMax / 2, 0)),
      tool('plus', 'Zoom in', middle(ZOOM_STEP)),
      tool('minus', 'Zoom out', middle(1 / ZOOM_STEP)),
    );
    corner({ bottom: '8px', left: '10px' }, this.hint, this.clear.el);
    this.hint.style.pointerEvents = 'none';
    this.clear.el.style.background = UI.cardGlassDeep; // place names run under it
    this.clear.el.style.display = 'none';
    // Space is the water drop: it must not press the last button touched again.
    this.tools.addEventListener('click', () => (document.activeElement as HTMLElement | null)?.blur());
  }

  /** Between the whole map in the panel and a base with its lake filling it. */
  private clampZoom(z: number): number {
    return Math.max((FIT * this.radarMax) / Math.max(this.worldX, this.worldZ), Math.min(ZOOM_MAX, z));
  }

  /** Keep the panel full of map: no further than its edge, and in the middle on an axis that fits whole. */
  private clampPan(): void {
    const half = this.radarMax / 2 / this.expandZoom;
    const roomX = Math.max(0, this.worldX / 2 - half);
    const roomZ = Math.max(0, this.worldZ / 2 - half);
    this.panX = Math.max(-roomX, Math.min(roomX, this.panX));
    this.panZ = Math.max(-roomZ, Math.min(roomZ, this.panZ));
  }

  /** Zoom the expanded map by `factor` while keeping the world point under screen (sx,sy) fixed. */
  private zoomAt(sx: number, sy: number, factor: number): void {
    const R = this.radarMax / 2;
    const z1 = this.clampZoom(this.expandZoom * factor);
    if (z1 === this.expandZoom) return;
    const wx = this.panX + (sx - R) / this.expandZoom; // world point currently under (sx,sy)
    const wz = this.panZ + (sy - R) / this.expandZoom;
    this.panX = wx - (sx - R) / z1; // re-centre so it stays under (sx,sy) at the new zoom
    this.panZ = wz - (sy - R) / z1;
    this.expandZoom = z1;
    this.clampPan();
  }

  /** C5: hand the radar the live fire field (FireSystem.fieldView). The arrays are stable, so we
   *  keep the reference and re-raster it every few frames into a tiny offscreen canvas. */
  setBurnField(view: FireFieldView): void {
    this.burnField = view;
    const c = document.createElement('canvas');
    this.burnStep = Math.max(1, Math.round(Math.max(view.nx, view.nz) / 700)); // a huge field is drawn coarser
    c.width = Math.ceil(view.nx / this.burnStep);
    c.height = Math.ceil(view.nz / this.burnStep);
    const cx = c.getContext('2d');
    if (!cx) return;
    this.burnCanvas = c;
    this.burnCtx = cx;
    this.burnImg = cx.createImageData(c.width, c.height);
    this.burnAge = 999;
  }

  /** Rebuild the offscreen burn raster from the field: BURNT cells → a light ash scar (the user's
   *  "light shaded region"), actively-BURNING cells → a warm front, both translucent so the
   *  terrain reads through. Cheap (n² = 16k) and only run every few frames. */
  private rasterizeBurn(view: FireFieldView, row0: number, row1: number): void {
    if (!this.burnImg || !this.burnCtx) return;
    const { nx, nz, heat, scorch } = view;
    const step = this.burnStep;
    const wide = this.burnImg.width;
    const d = this.burnImg.data;
    let live = false;
    for (let row = row0 * step; !live && row < Math.min(nz, row1 * step); row++) live = view.liveHi[row] >= 0;
    if (!live) return; // fire has never been here, so these rows are still clear
    for (let p = row0 * wide; p < row1 * wide; p++) {
      const o = p * 4;
      const i = Math.min(nz - 1, ((p / wide) | 0) * step + (step >> 1)) * nx + Math.min(nx - 1, (p % wide) * step + (step >> 1));
      let r = 0;
      let g = 0;
      let b = 0;
      let a = 0;
      if (scorch[i] !== 0) {
        // Burned-out ground: pale ash — a light shaded scar over the terrain.
        r = 196;
        g = 188;
        b = 176;
        a = 120;
      }
      const h = heat[i];
      if (h > 0.06) {
        // Actively burning: warm front, hotter = more opaque + more orange (over the ash).
        const t = h > 1 ? 1 : h;
        r = 255;
        g = (110 + 70 * (1 - t)) | 0;
        b = 40;
        a = Math.max(a, (140 + 100 * t) | 0);
      }
      d[o] = r;
      d[o + 1] = g;
      d[o + 2] = b;
      d[o + 3] = a;
    }
    this.burnCtx.putImageData(this.burnImg, 0, 0, 0, row0, wide, row1 - row0);
  }

  /** Blit the burn raster onto the radar using the SAME world→screen affine as the satellite map (so it
   *  stays registered in either radar mode). `m` = [m00,m01,m10,m11,m0,m1]; burn pixel (0,0) is the
   *  field's world origin (−halfX,−halfZ) — per-axis now, so a rectangular field stays registered — and
   *  the blit transform is the affine pre-scaled by the (square) burn cell size. */
  private drawBurnOverlay(ctx: CanvasRenderingContext2D, m: number[]): void {
    const view = this.burnField;
    if (!view || !this.burnCanvas) return;
    if (view.heat.length > 100000) {
      // A real-distance map's field: a band of rows a frame, so no single frame pays for all of it.
      const rows = this.burnCanvas.height;
      const band = Math.ceil(rows / 30);
      const row = (this.burnAge++ % 30) * band;
      if (row < rows) this.rasterizeBurn(view, row, Math.min(rows, row + band));
    } else if (this.burnAge++ >= 6) {
      this.burnAge = 0;
      this.rasterizeBurn(view, 0, this.burnCanvas.height);
    }
    const k = view.cellSize * this.burnStep; // world units per burn-canvas pixel (square on every map)
    const [m00, m01, m10, m11, m0, m1] = m;
    const A = m00 * k;
    const B = m10 * k;
    const C = m01 * k;
    const D = m11 * k;
    // Burn pixel (0,0) maps to the field origin (−halfX,−halfZ); fold that through the world→screen affine.
    const E = m00 * -view.halfX + m01 * -view.halfZ + m0;
    const F = m10 * -view.halfX + m11 * -view.halfZ + m1;
    ctx.save();
    ctx.setTransform(this.dpr * A, this.dpr * B, this.dpr * C, this.dpr * D, this.dpr * E, this.dpr * F);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.burnCanvas, 0, 0);
    ctx.restore();
  }

  /** Per-frame radar paint. See the class doc for the two modes. */
  draw(s: HudState): void {
    const ctx = this.ctx;
    const dpr = this.dpr;
    const exp = this.radarExpanded;
    this.worldX = s.worldSizeX;
    this.worldZ = s.worldSizeZ;
    if (this.range === RANGE_NEAR && Math.max(s.worldSizeX, s.worldSizeZ) > WIDE_MAP) {
      this.range = RANGE_WIDE; // minutes between towns: look further out
      this.expandZoom = this.radarMax / (RANGE_WIDE * 3);
    }
    if (!s.ping !== !this.ping) {
      this.hint.style.display = s.ping ? 'none' : '';
      this.clear.el.style.display = s.ping ? '' : 'none';
    }
    this.ping = s.ping ?? null;
    this.lastHeliX = s.heliX; // remember the heli so expanding centres the map on it
    this.lastHeliZ = s.heliZ;
    const d = exp ? this.radarMax : this.radarBase;
    const R = d / 2;
    const reach = R - 9;
    const cos = Math.cos(s.yaw);
    const sin = Math.sin(s.yaw);
    ctx.clearRect(0, 0, d, d);
    if (exp) {
      ctx.fillStyle = UI.bg; // beside a map that is taller than it is wide
      ctx.fillRect(0, 0, d, d);
    }

    // World→screen affine: px = m00·x + m01·z + m0, py = m10·x + m11·z + m1.
    let m00: number, m01: number, m10: number, m11: number, m0: number, m1: number;
    if (exp) {
      // EXPANDED north-up map: panX/panZ is the world point shown at centre (+x east → right, +z south → down).
      const z = this.expandZoom;
      m00 = z;
      m01 = 0;
      m0 = R - z * this.panX;
      m10 = 0;
      m11 = z;
      m1 = R - z * this.panZ;
    } else {
      // COLLAPSED ego-centric heading-up: heli at centre, nose up.
      const scale = reach / this.range;
      m00 = scale * sin;
      m01 = scale * cos;
      m0 = R - scale * (sin * s.heliX + cos * s.heliZ);
      m10 = -scale * cos;
      m11 = scale * sin;
      m1 = R + scale * (cos * s.heliX - sin * s.heliZ);
    }
    const local = (wx: number, wz: number) => ({ x: m00 * wx + m01 * wz + m0, y: m10 * wx + m11 * wz + m1 });
    // Expanded: draw every blip as a glyph (clipped to the panel, no rim chevrons); collapsed: chevrons past `reach`.
    const effReach = exp ? d * 4 : reach;

    ctx.save();
    roundRectPath(ctx, 1, 1, d - 2, d - 2, exp ? 15 : R);
    ctx.clip();

    // --- Satellite terrain backdrop: blit the baked world map through the SAME affine, so map + blips
    // stay registered in either mode. ---
    // The satellite map covers the TRUE playfield rectangle (worldSizeX × worldSizeZ) over the minimap's
    // own pixel dims, so per-axis world-units-per-pixel (equal on a square map → identical to the old blit).
    const sx = s.worldSizeX;
    const sz = s.worldSizeZ;
    const kx = sx / this.minimap.width;
    const kz = sz / this.minimap.height;
    ctx.save();
    ctx.setTransform(
      dpr * m00 * kx,
      dpr * m10 * kx,
      dpr * m01 * kz,
      dpr * m11 * kz,
      dpr * (m00 * (-sx / 2) + m01 * (-sz / 2) + m0),
      dpr * (m10 * (-sx / 2) + m11 * (-sz / 2) + m1),
    );
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(this.minimap, 0, 0);
    ctx.restore(); // back to the dpr-scaled default; clip still active

    // Darken for contrast; the local scope also gets a glass-lens vignette.
    ctx.fillStyle = 'rgba(8,13,18,0.28)';
    ctx.fillRect(0, 0, d, d);
    if (!exp) {
      const g = ctx.createRadialGradient(R, R, reach * 0.55, R, R, R);
      g.addColorStop(0, 'rgba(6,10,14,0)');
      g.addColorStop(1, 'rgba(4,7,10,0.55)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, d, d);
    }

    // C5: burnt-area scar + live front, registered to the map by the same affine.
    this.drawBurnOverlay(ctx, [m00, m01, m10, m11, m0, m1]);

    // Forward field-of-view cone + range rings — only in the ego-centric local scope.
    if (!exp) {
      const cone = ctx.createRadialGradient(R, R, 2, R, R, reach);
      cone.addColorStop(0, 'rgba(103,232,255,0.14)');
      cone.addColorStop(1, 'rgba(103,232,255,0)');
      ctx.fillStyle = cone;
      ctx.beginPath();
      ctx.moveTo(R, R);
      ctx.arc(R, R, reach, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.13)';
      ctx.lineWidth = 1;
      for (const rr of [0.5]) {
        ctx.beginPath();
        ctx.arc(R, R, reach * rr, 0, Math.PI * 2);
        ctx.stroke();
      }
    }

    // Refuel bases (home + forward pads) — a green helipad "H" marker. In range: an H glyph; out of
    // range: a chevron pinned to the rim. When fuel is LOW the NEAREST base turns amber + glows and a
    // dashed needle points at it from centre, so "return to the nearest base to refuel" has a target.
    if (s.bases && s.bases.length) {
      let near = s.bases[0];
      let nearD = Infinity;
      for (const b of s.bases) {
        const d = Math.hypot(b.x - s.heliX, b.z - s.heliZ);
        if (d < nearD) {
          nearD = d;
          near = b;
        }
      }
      const low = !!s.fuelLow;
      const PAD = '#5fe0a0'; // soft green = friendly fuel/refuel pad (distinct from cyan crew LZs)
      for (const b of s.bases) {
        const p = local(b.x, b.z);
        const ox = p.x - R;
        const oy = p.y - R;
        const hot = low && b === near; // the RTB target, highlighted when low
        const col = hot ? UI.warn : PAD;
        if (Math.hypot(ox, oy) <= effReach) {
          ctx.save();
          if (hot) {
            ctx.shadowColor = UI.warn;
            ctx.shadowBlur = 9;
          }
          ctx.strokeStyle = col;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2); // pad ring
          ctx.stroke();
          ctx.beginPath(); // "H" glyph
          ctx.moveTo(p.x - 2, p.y - 2.6);
          ctx.lineTo(p.x - 2, p.y + 2.6);
          ctx.moveTo(p.x + 2, p.y - 2.6);
          ctx.lineTo(p.x + 2, p.y + 2.6);
          ctx.moveTo(p.x - 2, p.y);
          ctx.lineTo(p.x + 2, p.y);
          ctx.stroke();
          ctx.restore();
        } else {
          const a = Math.atan2(oy, ox);
          ctx.save();
          ctx.translate(R + Math.cos(a) * reach, R + Math.sin(a) * reach);
          ctx.rotate(a);
          if (hot) {
            ctx.shadowColor = UI.warn;
            ctx.shadowBlur = 8;
          }
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.moveTo(3, 0);
          ctx.lineTo(-3, -3);
          ctx.lineTo(-3, 3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }
      }
      // Low-fuel RTB needle: a dashed line from centre toward the nearest base (local scope only —
      // in the fixed full-map view the centre isn't the heli, so the needle would point from nowhere).
      if (low && !exp) {
        const p = local(near.x, near.z);
        const a = Math.atan2(p.y - R, p.x - R);
        ctx.save();
        ctx.strokeStyle = UI.warn;
        ctx.lineWidth = 1.4;
        ctx.setLineDash([3, 3]);
        ctx.beginPath();
        ctx.moveTo(R, R);
        ctx.lineTo(R + Math.cos(a) * reach * 0.92, R + Math.sin(a) * reach * 0.92);
        ctx.stroke();
        ctx.restore();
      }
    }

    // Structures to defend — small squares: intact (accent), burning (amber), lost (dim).
    for (const st of s.structures) {
      const p = local(st.x, st.z);
      if (Math.hypot(p.x - R, p.y - R) > effReach) continue; // skip off-radar
      const dead = st.health <= 0;
      const half = st.kind === 'depot' ? 4 : 3;
      const col = dead ? 'rgba(150,150,150,0.5)' : st.burning ? '#ffb24a' : UI.accent;
      ctx.fillStyle = col;
      if (st.burning && !dead) {
        ctx.shadowColor = '#ffb24a';
        ctx.shadowBlur = 7;
      }
      ctx.fillRect(p.x - half, p.y - half, half * 2, half * 2);
      ctx.shadowBlur = 0;
      if (dead) {
        // a small X over a lost structure
        ctx.strokeStyle = 'rgba(255,93,77,0.8)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(p.x - half, p.y - half);
        ctx.lineTo(p.x + half, p.y + half);
        ctx.moveTo(p.x + half, p.y - half);
        ctx.lineTo(p.x - half, p.y + half);
        ctx.stroke();
      }
    }

    // Crew landing zones (campaign): a hollow diamond. The reusable BASE is the always-marked HOME
    // pad (green, glowing, a touch larger — unmistakable); the LZs are active = cyan, done = grey.
    // With sequential targeting, exactly ONE LZ is ever cyan at a time (the guide the player follows).
    if (s.zones) {
      const HOME = '#5fe0a0'; // green = home base (matches the refuel-pad tint)
      for (const zn of s.zones) {
        const p = local(zn.x, zn.z);
        const ox = p.x - R;
        const oy = p.y - R;
        if (Math.hypot(ox, oy) > effReach) {
          // Off the local radar: the ACTIVE target still gets a chevron pinned to the rim so you
          // always know which way to fly to reach it (the hint text fades, but the pointer stays).
          // Home direction is already carried by the green refuel-base markers, and done/inactive
          // zones would just clutter the rim — so only the one lit LZ. Matches the fire/base chevrons.
          if (!zn.active) continue;
          const a = Math.atan2(oy, ox);
          ctx.save();
          ctx.translate(R + Math.cos(a) * reach, R + Math.sin(a) * reach);
          ctx.rotate(a);
          ctx.fillStyle = ctx.shadowColor = zn.water ? UI.water : UI.accent;
          ctx.shadowBlur = 8;
          ctx.beginPath();
          ctx.moveTo(3, 0);
          ctx.lineTo(-3, -3);
          ctx.lineTo(-3, 3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          ctx.shadowBlur = 0;
          continue;
        }
        const r = zn.home ? 5.5 : 4.5;
        const col = zn.home
          ? HOME
          : zn.done
            ? 'rgba(150,160,165,0.55)'
            : zn.active
              ? zn.water
                ? UI.water
                : UI.accent
              : 'rgba(103,232,255,0.4)';
        ctx.strokeStyle = col;
        ctx.lineWidth = zn.home ? 2 : 1.6;
        if (zn.home || zn.active) {
          ctx.shadowColor = col;
          ctx.shadowBlur = 8;
        }
        ctx.beginPath();
        ctx.moveTo(p.x, p.y - r);
        ctx.lineTo(p.x + r, p.y);
        ctx.lineTo(p.x, p.y + r);
        ctx.lineTo(p.x - r, p.y);
        ctx.closePath();
        ctx.stroke();
        ctx.shadowBlur = 0;
      }
    }

    // Other aircraft: a small rotor cross and tail. Nothing at the rim, since nobody has to go to them.
    for (const o of s.traffic ?? []) {
      const p = local(o.x, o.z);
      if (Math.hypot(p.x - R, p.y - R) > effReach) continue;
      const q = local(o.x + Math.cos(o.yaw), o.z - Math.sin(o.yaw));
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(q.y - p.y, q.x - p.x));
      ctx.strokeStyle = UI.text;
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (const [x0, y0, x1, y1] of [[2.2, -3.2, -4.2, 3.2], [2.2, 3.2, -4.2, -3.2], [-1, 0, -7, 0]]) {
        ctx.moveTo(x0, y0);
        ctx.lineTo(x1, y1);
      }
      ctx.stroke();
      ctx.restore();
    }

    // Fires — in range: glowing dot; out of range: chevron pinned to the rim. The NEAREST active fire
    // is the "next target" WAYPOINT: a cyan (actionable, cockpit-register) ring on it in range, or a
    // brighter cyan chevron off-radar — a clear go-here cue. One fire → it's trivially the waypoint.
    let nearestIdx = -1;
    let nearestD = Infinity;
    for (let i = 0; i < s.fires.length; i++) {
      const lp = local(s.fires[i].x, s.fires[i].z);
      const d = Math.hypot(lp.x - R, lp.y - R);
      if (d < nearestD) {
        nearestD = d;
        nearestIdx = i;
      }
    }
    const wpPulse = 0.5 + 0.5 * Math.sin(performance.now() * 0.005); // gentle "you are here / go here" pulse
    for (let i = 0; i < s.fires.length; i++) {
      const f = s.fires[i];
      const p = local(f.x, f.z);
      const ox = p.x - R;
      const oy = p.y - R;
      const dist = Math.hypot(ox, oy);
      const isWaypoint = i === nearestIdx;
      if (dist <= effReach) {
        ctx.fillStyle = 'rgba(255,42,42,0.32)'; // RED halo — a fire MARKER, distinct from the orange burn shade
        ctx.beginPath();
        ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = UI.fireMarker;
        ctx.shadowColor = UI.fireMarker;
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 2.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        if (isWaypoint) {
          ctx.save();
          ctx.strokeStyle = UI.accent; // cyan = act on this (two-register: the cockpit's one interactive hue)
          ctx.globalAlpha = 0.45 + 0.4 * wpPulse;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 8 + 1.5 * wpPulse, 0, Math.PI * 2);
          ctx.stroke();
          ctx.restore();
        }
      } else {
        const a = Math.atan2(oy, ox);
        const rx = R + Math.cos(a) * reach;
        const ry = R + Math.sin(a) * reach;
        const sc = isWaypoint ? 1.6 : 1; // the nearest off-radar fire reads bigger + cyan: "head this way"
        ctx.save();
        ctx.translate(rx, ry);
        ctx.rotate(a);
        ctx.fillStyle = isWaypoint ? UI.accent : UI.fireMarker;
        ctx.beginPath();
        ctx.moveTo(2 * sc, 0);
        ctx.lineTo(-3 * sc, -3 * sc);
        ctx.lineTo(-3 * sc, 3 * sc);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
    }

    // Living Province — town-status rings: a quiet ring marks every protected town so the province reads
    // at a glance; a THREATENED town (an active town-threat dispatch call) glows warn + pulses (defend
    // here); a DAMAGED town goes dim + slashed. Rationed: standing towns stay faint so threats pop, and
    // only a threatened town earns an off-radar rim chevron (standing towns would just clutter the rim).
    if (s.townPins) {
      for (const t of s.townPins) {
        const p = local(t.x, t.z);
        const ox = p.x - R;
        const oy = p.y - R;
        if (Math.hypot(ox, oy) > effReach) {
          if (t.status !== 'threatened') continue; // only the call that needs you gets a rim pointer
          const a = Math.atan2(oy, ox);
          ctx.save();
          ctx.translate(R + Math.cos(a) * reach, R + Math.sin(a) * reach);
          ctx.rotate(a);
          ctx.fillStyle = UI.warn;
          ctx.beginPath();
          ctx.moveTo(3, 0);
          ctx.lineTo(-3, -3);
          ctx.lineTo(-3, 3);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
          continue;
        }
        ctx.save(); // isolate every branch's stroke/shadow/alpha so nothing leaks into the next blip
        if (t.status === 'threatened') {
          ctx.strokeStyle = UI.warn;
          ctx.shadowColor = UI.warn;
          ctx.shadowBlur = 8;
          ctx.globalAlpha = 0.5 + 0.4 * wpPulse;
          ctx.lineWidth = 1.8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 7 + 1.5 * wpPulse, 0, Math.PI * 2);
          ctx.stroke();
        } else if (t.status === 'damaged') {
          ctx.strokeStyle = UI.dim;
          ctx.lineWidth = 1.4;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
          ctx.moveTo(p.x - 4, p.y + 4);
          ctx.lineTo(p.x + 4, p.y - 4); // a small slash → "hit"
          ctx.stroke();
        } else {
          ctx.strokeStyle = UI.faint; // standing: a quiet ring so your towns read without clutter
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.restore();
      }
    }

    // Place names (A5) — drawn screen-UPRIGHT (the map under them is rotated, but text
    // must read level). Communities always; lake names only on the expanded radar (they'd
    // clutter the tight local view). A dark stroke keeps them legible over any terrain.
    const north = { x: R - (cos / (Math.hypot(cos, sin) || 1)) * (reach - 4), y: R - (sin / (Math.hypot(cos, sin) || 1)) * (reach - 4) };
    const placed: { x: number; y: number; half?: number }[] = exp ? [{ x: R, y: 11, half: 5 }] : [north]; // de-collide: skip a label that overlaps an earlier one
    const drawLabel = (wx: number, wz: number, text: string, color: string, dy: number, size: number): void => {
      if (!text) return;
      const p = local(wx, wz);
      if (exp ? p.x < 0 || p.y < 0 || p.x > d || p.y > d : Math.hypot(p.x - R, p.y - R) > effReach - 6) return; // off-radar
      const ly = p.y + dy;
      ctx.font = `600 ${size}px ${UI.fontRead}`;
      const half = ctx.measureText(text).width / 2;
      if (exp) {
        // Clear of the buttons down the right side, and of the ping's line in the bottom corner.
        if (ly < 54 || ly > d - 148) p.x = Math.min(p.x, d - 54 - half);
        if (s.ping ? ly > d - 60 && p.x - half < 122 : ly > d - 34 && p.x - half < 200) return;
      } else {
        // The little scope: only whole names, and never across the aircraft.
        const chord = Math.sqrt(Math.max(0, (R - 5) ** 2 - (Math.abs(ly - R) + 5) ** 2)); // the round scope is narrower up here
        if (half > chord) return;
        p.x = Math.min(R + chord - half, Math.max(R - chord + half, p.x));
        if (Math.abs(ly - R) < 13 && Math.abs(p.x - R) < half + 8) return;
        if (placed.some((q) => Math.abs(ly - q.y) < 12)) return;
      }
      // Too close to an earlier label: names on the opened map never run into each other, however far out it is zoomed.
      for (const q of placed) if (exp ? Math.abs(p.x - q.x) < half + (q.half ?? 0) + 5 && Math.abs(ly - q.y) < 12 : Math.hypot(p.x - q.x, ly - q.y) < 13) return;
      placed.push({ x: p.x, y: ly, half });
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.strokeStyle = 'rgba(4,8,12,0.85)';
      ctx.strokeText(text, p.x, ly);
      ctx.fillStyle = color;
      ctx.fillText(text, p.x, ly);
    };
    // Communities first (priority over lake names), then lake names on the expanded map only.
    for (const c of this.labels.communities) {
      drawLabel(c.x, c.z, c.name, 'rgba(232,238,242,0.95)', exp ? -8 : -7, 9);
    }
    if (exp) {
      for (const lk of this.labels.lakes) drawLabel(lk.x, lk.z, lk.name, 'rgba(150,205,235,0.92)', 0, 8);
      // Reference places (far-north settlements + southern cities) — dimmer than the gameplay bases/towns and
      // shown only on the expanded province map, so the WHOLE of Saskatchewan reads right without cluttering the
      // tight local scope. Lowest label priority (drawn last → yields to a base/lake name it would overlap).
      for (const lm of this.labels.landmarks ?? []) {
        const city = lm.kind === 'city';
        drawLabel(lm.x, lm.z, lm.name, city ? 'rgba(224,230,238,0.82)' : 'rgba(194,205,216,0.6)', -7, city ? 9 : 8);
      }
    }

    // The pilot's ping: a pin on the spot (an arrow on the rim when it is further than the scope sees), and the line to it.
    if (s.ping) {
      const p = local(s.ping.x, s.ping.z);
      const from = local(s.heliX, s.heliZ);
      const a = Math.atan2(p.y - R, p.x - R);
      const out = Math.hypot(p.x - R, p.y - R) > effReach;
      if (out) [p.x, p.y] = [R + Math.cos(a) * (reach - 2), R + Math.sin(a) * (reach - 2)];
      ctx.save();
      ctx.strokeStyle = ctx.fillStyle = UI.ping;
      ctx.lineWidth = 1.6;
      ctx.globalAlpha = 0.8;
      ctx.setLineDash([5, 4]);
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.globalAlpha = 1;
      ctx.translate(p.x, p.y);
      ctx.strokeStyle = UI.ink;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      if (out) {
        ctx.rotate(a);
        ctx.moveTo(6, 0);
        ctx.lineTo(-5, -5.5);
        ctx.lineTo(-5, 5.5);
        ctx.closePath();
      } else {
        const k = exp ? 1 : 0.8;
        ctx.scale(k, k);
        ctx.moveTo(0, 0); // the tip is the place
        ctx.bezierCurveTo(-2, -5, -7, -8, -7, -13);
        ctx.arc(0, -13, 7, Math.PI, 0);
        ctx.bezierCurveTo(7, -8, 2, -5, 0, 0);
      }
      ctx.fill();
      ctx.stroke();
      if (!out) {
        ctx.fillStyle = UI.ink;
        ctx.beginPath();
        ctx.arc(0, -13, 2.6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }

    ctx.restore(); // unclip

    // Heli marker.
    ctx.fillStyle = '#fff';
    ctx.shadowColor = UI.accent;
    ctx.shadowBlur = 10;
    if (exp) {
      // Moving aircraft icon at the heli's map position, rotated to its heading (the map is fixed north-up).
      const hp = local(s.heliX, s.heliZ);
      ctx.save();
      ctx.translate(hp.x, hp.y);
      ctx.rotate(Math.atan2(-sin, cos)); // world forward (cos,−sin) on the north-up map
      ctx.beginPath();
      ctx.moveTo(7, 0);
      ctx.lineTo(-4.5, -4.5);
      ctx.lineTo(-1.5, 0);
      ctx.lineTo(-4.5, 4.5);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    } else {
      // Fixed at centre, pointing up.
      ctx.beginPath();
      ctx.moveTo(R, R - 6);
      ctx.lineTo(R - 4.5, R + 5);
      ctx.lineTo(R, R + 2.5);
      ctx.lineTo(R + 4.5, R + 5);
      ctx.closePath();
      ctx.fill();
    }
    ctx.shadowBlur = 0;

    // Rim (round while flying, square when opened as a map) + north marker (expanded map is north-up → N pinned top; local scope tracks heading).
    ctx.strokeStyle = 'rgba(255,255,255,0.18)';
    ctx.lineWidth = 1;
    roundRectPath(ctx, 1, 1, d - 2, d - 2, exp ? 15 : R);
    ctx.stroke();
    ctx.fillStyle = UI.text;
    ctx.font = '700 11px ' + UI.fontRead;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if (exp) {
      ctx.fillText('N', R, 11);
    } else {
      ctx.fillText('N', north.x, north.y);
    }
    // (Wind moved to the top instrument strip's wind cell — no longer drawn on the radar.)
  }
}

/** Trace a rounded-rectangle path (clip/stroke the square radar lens). */
function roundRectPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}
