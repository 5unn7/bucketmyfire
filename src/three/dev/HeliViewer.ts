import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { createHelicopter, type HelicopterMesh } from '../meshes/helicopter';
import { HELIS } from '../ui/profile';
import { resolveHeliClass } from '../config';
import { FrameContext } from '../render/FrameContext';
import { createSkyDome } from '../sky/SkyDome';
import { applyAtmosphere, SKY_PRESETS, SUN_DISTANCE } from '../sky/TimeOfDay';
import { signalFirstFrame } from '../splashSignal';

/**
 * Helicopter viewer — the `?heliview` route, reached from the `?dev` hub. A turntable showroom for the three
 * selectable airframes: each ship is built through the SAME `createHelicopter` the game uses
 * (paint, crew, spinning rotors), and a
 * side panel shows the catalog spec bars + the real `HELI_CLASSES` numbers. READ-ONLY — tune the numbers in
 * the Config panel (also on the hub). Lazy-loaded from main.ts so none of it ships in a player's bundle.
 */

const SPIN_MAIN = 6; // main-rotor spin (rad/s) — slow enough to read the airframe, fast enough to feel alive
const SPIN_TAIL = 13;

export class HeliViewer {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly frame = new FrameContext();
  private readonly sun = new THREE.DirectionalLight();
  private readonly hemi = new THREE.HemisphereLight();
  private heli: HelicopterMesh | null = null;
  private heliId: string;
  private prevTime = 0;
  private readonly stats: HTMLElement;
  private readonly tabs: HTMLButtonElement[] = [];

  constructor(private readonly container: HTMLElement) {
    this.heliId = HELIS[0].id;

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setSize(container.clientWidth, container.clientHeight);
    this.renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(45, container.clientWidth / container.clientHeight, 0.1, 2000);
    this.camera.position.set(15, 9, 19);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0, 3, 0);
    this.controls.minDistance = 8;
    this.controls.maxDistance = 90;
    this.controls.maxPolarAngle = Math.PI * 0.52; // don't drop under the pad
    this.controls.autoRotate = true; // gentle turntable; any drag pauses it via the user-interaction default
    this.controls.autoRotateSpeed = 0.8;

    // Lights + sky — the golden-hour preset + the same atmosphere helper the game uses.
    this.scene.add(this.hemi, this.sun, this.sun.target);
    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    const sc = this.sun.shadow.camera;
    sc.near = 0.5;
    sc.far = 140;
    sc.left = sc.bottom = -35;
    sc.right = sc.top = 35;
    const sky = SKY_PRESETS.golden;
    this.sun.position.copy(sky.sunDir).multiplyScalar(SUN_DISTANCE);
    applyAtmosphere(this.scene, this.sun, this.hemi, sky);
    this.scene.add(createSkyDome(this.frame, sky));

    this.buildPad();
    this.stats = this.buildUI();
    this.loadHeli(this.heliId);

    window.addEventListener('resize', this.onResize);
    this.renderer.setAnimationLoop(this.tick);
    signalFirstFrame(); // hand the static splash off to the viewer
  }

  /** A dark helipad disc with a hi-vis ring over a ground plane, so the airframe reads against a stage. */
  private buildPad(): void {
    const ground = new THREE.Mesh(new THREE.CircleGeometry(60, 64), new THREE.MeshStandardMaterial({ color: 0x2a2e25, roughness: 1 }));
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(7.5, 7.5, 0.25, 56), new THREE.MeshStandardMaterial({ color: 0x23262b, roughness: 0.9 }));
    pad.position.y = 0.12;
    pad.receiveShadow = true;
    this.scene.add(pad);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(6.4, 0.13, 8, 72), new THREE.MeshStandardMaterial({ color: 0xffd21a, emissive: 0x4a3600, roughness: 0.6 }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.26;
    this.scene.add(ring);
  }

  /** Build (or rebuild) the airframe for `id` through the real game path: procedural fallback + glTF swap. */
  private loadHeli(id: string): void {
    if (this.heli) {
      this.scene.remove(this.heli.group);
      disposeObject(this.heli.group);
    }
    this.heliId = id;

    const heli = createHelicopter(id);
    heli.group.position.set(0, 0.25, 0);
    this.scene.add(heli.group);
    this.heli = heli;
    this.renderStats();
    this.tabs.forEach((t) => (t.style.background = t.dataset.id === id ? '#c12a1b' : 'rgba(255,255,255,0.06)'));
  }

  // --- UI ----------------------------------------------------------------------

  private buildUI(): HTMLElement {
    // Back to the hub.
    const back = el('button', '← Tools', {
      position: 'fixed', top: '14px', left: '14px', zIndex: '20',
      padding: '8px 14px', font: '600 13px system-ui, sans-serif', letterSpacing: '0.5px',
      color: '#dfe9f5', background: 'rgba(12,16,20,0.8)', border: '1px solid rgba(255,255,255,0.14)',
      borderRadius: '8px', cursor: 'pointer', backdropFilter: 'blur(6px)',
    });
    back.addEventListener('click', () => (location.search = '?dev'));
    this.container.appendChild(back);

    // Stats / switcher panel (right side).
    const panel = el('div', '', {
      position: 'fixed', top: '14px', right: '14px', width: '300px', zIndex: '20',
      padding: '16px', color: '#e8eef4', font: '13px system-ui, sans-serif', lineHeight: '1.5',
      background: 'rgba(12,16,20,0.82)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: '12px',
      backdropFilter: 'blur(8px)', boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
    });

    // Airframe switch buttons.
    const tabRow = el('div', '', { display: 'flex', gap: '6px', marginBottom: '14px' });
    for (const h of HELIS) {
      const b = el('button', h.name.replace('Bell ', '').replace('UH-60 Black Hawk', 'UH-60'), {
        flex: '1', padding: '8px 4px', font: '600 12px system-ui, sans-serif',
        color: '#fff', background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(255,255,255,0.12)',
        borderRadius: '8px', cursor: 'pointer',
      }) as HTMLButtonElement;
      b.dataset.id = h.id;
      b.addEventListener('click', () => this.loadHeli(h.id));
      tabRow.appendChild(b);
      this.tabs.push(b);
    }
    panel.appendChild(tabRow);

    const body = el('div', '', {});
    panel.appendChild(body);
    this.container.appendChild(panel);
    return body;
  }

  /** Render the selected airframe's name, blurb, catalog spec bars, and real HELI_CLASSES numbers. */
  private renderStats(): void {
    const item = HELIS.find((h) => h.id === this.heliId);
    const cls = resolveHeliClass(this.heliId);
    if (!item) return;
    this.stats.replaceChildren();

    this.stats.appendChild(el('div', item.name, { font: '700 18px system-ui, sans-serif', color: '#fff' }));
    this.stats.appendChild(el('div', item.tagline, { color: '#9fb2c4', fontSize: '12px', marginBottom: '10px' }));
    this.stats.appendChild(el('div', item.blurb, { color: '#c4d0db', fontSize: '12px', marginBottom: '14px' }));

    // Catalog spec bars (0..1) — the at-a-glance read.
    for (const s of item.specs ?? []) this.stats.appendChild(bar(s.label, s.value));

    // Real class numbers (the source of truth — HELI_CLASSES).
    const grid = el('div', '', { display: 'grid', gridTemplateColumns: '1fr auto', gap: '3px 10px', marginTop: '14px', fontSize: '12px' });
    const stat = (label: string, value: string): void => {
      grid.appendChild(el('div', label, { color: '#9fb2c4' }));
      grid.appendChild(el('div', value, { color: '#fff', fontWeight: '600', textAlign: 'right' }));
    };
    stat('Bucket', `${cls.capacity} L`);
    stat('Fill rate', `${cls.fillRate} L/s`);
    stat('Top speed', `${cls.speedMul.toFixed(2)}×`);
    stat('Engine power', `${cls.powerMul.toFixed(2)}×`);
    stat('Climb', `${cls.climbMul.toFixed(2)}×`);
    stat('Yaw rate', `${cls.yawMul.toFixed(2)}×`);
    stat('Toughness', `${cls.toughness.toFixed(2)}×`);
    this.stats.appendChild(grid);
  }

  // --- loop --------------------------------------------------------------------

  private tick = (time: number): void => {
    const dt = this.prevTime ? Math.min((time - this.prevTime) / 1000, 0.1) : 0.016;
    this.prevTime = time;
    if (this.heli) {
      this.heli.rotor.rotation.y += dt * SPIN_MAIN;
      this.heli.tailRotor.rotation.x += dt * SPIN_TAIL;
    }
    this.controls.update();
    this.frame.update(dt, 1, 0.4, this.sun.position, this.controls.target);
    this.renderer.render(this.scene, this.camera);
  };

  private onResize = (): void => {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  };
}

// --- DOM + dispose helpers ----------------------------------------------------

/** Minimal styled-element helper (self-contained — the dev tools don't pull the player theme). */
function el(tag: string, text: string, style: Partial<CSSStyleDeclaration>): HTMLElement {
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  Object.assign(e.style, style);
  return e;
}

/** A labelled 0..1 meter bar (the catalog spec read). */
function bar(label: string, value: number): HTMLElement {
  const wrap = el('div', '', { margin: '4px 0' });
  const head = el('div', '', { display: 'flex', justifyContent: 'space-between', fontSize: '11px', color: '#9fb2c4', marginBottom: '2px' });
  head.appendChild(el('span', label, {}));
  head.appendChild(el('span', `${Math.round(value * 100)}`, {}));
  const track = el('div', '', { height: '5px', borderRadius: '3px', background: 'rgba(255,255,255,0.1)', overflow: 'hidden' });
  track.appendChild(el('div', '', { width: `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`, height: '100%', background: 'linear-gradient(90deg,#ff8a1e,#c12a1b)' }));
  wrap.append(head, track);
  return wrap;
}

/** Recursively dispose an object's geometries/materials so airframe switches don't leak GPU memory. */
function disposeObject(o: THREE.Object3D): void {
  o.traverse((c) => {
    const m = c as THREE.Mesh;
    if (m.geometry) m.geometry.dispose();
    const mat = m.material as THREE.Material | THREE.Material[] | undefined;
    if (Array.isArray(mat)) mat.forEach((x) => !x.userData.shared && x.dispose());
    else if (mat && !mat.userData.shared) mat.dispose();
  });
}

/** Boot the helicopter viewer into the container (called from main.ts for the `?heliview` route). */
export function bootHeliViewer(container: HTMLElement): HeliViewer {
  return new HeliViewer(container);
}
