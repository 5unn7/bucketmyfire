import { FS, FW, UI, el } from '../ui/theme';
import { makeButton } from '../ui/components/Button';
import { openModal } from '../ui/components/Modal';
import { sectionHeading } from '../ui/components/headers';
import { PARTS, nextCost, type Part, type Savings } from '../roam/wallet';
import { dollars, type RoamHud } from '../roam/RoamMode';
import { ROAM } from '../config';

export interface RoamHooks {
  accept(): void;
  drop(): void;
  /** Called with the panel's own close so the workshop can redraw after a sale. */
  buy(part: Part): boolean;
  savings: Savings;
  /** The other map this one opens onto, offered while set down at the right base. */
  travel?: { label: string; here(): boolean; go(): void };
}

/** Free roam's corner of the cockpit: money, the call on the radio or the job being flown, the stunt pot, and the workshop at a base. */
export class RoamPanel {
  private readonly cash = el('div', { fontSize: FS.display, fontWeight: FW.heavy, color: UI.menu, lineHeight: '1' });
  private readonly pot = el('div', { fontSize: FS.sm, fontWeight: FW.bold, color: UI.emberHi, marginTop: '5px' });
  private readonly title = el('div', { fontSize: FS.sm, fontWeight: FW.bold, color: UI.text, marginTop: '8px', lineHeight: '1.25' });
  private readonly step = el('div', { fontSize: FS.meta, color: UI.textCool, marginTop: '2px', lineHeight: '1.3' });
  private readonly bar = el('div', { height: '3px', marginTop: '6px', background: UI.track, overflow: 'hidden' });
  private readonly fill = el('div', { height: '100%', background: UI.accent, transformOrigin: 'left center' });
  private readonly row = el('div', { display: 'flex', gap: '6px', marginTop: '7px', pointerEvents: 'auto' });
  private readonly take;
  private readonly drop;
  private readonly shop;
  private readonly go;
  private readonly pop = el('div', { position: 'absolute', top: '27%', left: '0', right: '0', textAlign: 'center', pointerEvents: 'none', opacity: '0', transition: 'opacity 0.25s ease', textShadow: UI.textLift });
  private readonly popText = el('div', { fontSize: FS.title, fontWeight: FW.heavy });
  private readonly popSub = el('div', { fontSize: FS.display, fontWeight: FW.bold, color: UI.emberHi });
  private popTimer = 0;
  private open: { close(): void } | null = null;
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.code === 'KeyJ' && !e.repeat) this.hooks.accept();
  };

  constructor(host: HTMLElement, root: HTMLElement, private readonly hooks: RoamHooks) {
    this.cash.style.setProperty('font-variant-numeric', 'tabular-nums');
    this.take = makeButton({ label: 'Take it', size: 'sm', title: 'Take the job (J)', onClick: () => hooks.accept() });
    this.drop = makeButton({ label: 'Drop job', size: 'sm', variant: 'secondary', onClick: () => hooks.drop() });
    this.shop = makeButton({ label: 'Workshop', size: 'sm', onClick: () => this.workshop() });
    this.go = makeButton({ label: hooks.travel?.label ?? '', size: 'sm', variant: 'secondary', onClick: () => hooks.travel?.go() });
    this.bar.appendChild(this.fill);
    for (const b of [this.shop.el, this.go.el]) Object.assign(b.style, { padding: '0 9px', whiteSpace: 'nowrap' }); // side by side in a narrow column
    this.row.append(this.take.el, this.drop.el, this.shop.el, this.go.el);
    host.classList.add('show');
    host.replaceChildren(this.cash, this.pot, this.title, this.step, this.bar, this.row);
    this.pop.append(this.popText, this.popSub);
    root.appendChild(this.pop);
    window.addEventListener('keydown', this.onKey);
  }

  render(s: RoamHud, atBase: boolean): void {
    text(this.cash, dollars(s.cash));
    text(this.pot, s.pot > 0 ? `${s.running ?? 'Stunts'} ${dollars(s.pot)}${s.chain > 1 ? ` x${Math.min(s.chain, ROAM.stunts.comboMax)}` : ''}` : '');
    const { offer, job } = s;
    text(this.title, job?.title ?? offer?.title ?? '');
    text(this.step, job ? `${job.step}\n${job.km.toFixed(1)} km · ${clock(job.left)}` : offer ? `${offer.km.toFixed(1)} km · ${dollars(offer.pay)}` : '');
    this.step.style.whiteSpace = 'pre-line';
    this.step.style.color = job && job.left < 20 ? UI.warn : UI.textCool;
    const share = job ? job.hold : (offer?.left ?? 0);
    show(this.bar, share > 0);
    this.fill.style.transform = `scaleX(${Math.min(1, share).toFixed(3)})`;
    show(this.take.el, !!offer);
    show(this.drop.el, !!job);
    show(this.shop.el, atBase && !offer);
    show(this.go.el, atBase && !offer && !job && !!this.hooks.travel?.here());
    show(this.row, !!offer || !!job || atBase);
    if (!atBase) this.open?.close();
  }

  say(line: string, sub: string | undefined, good: boolean): void {
    this.popText.textContent = line;
    this.popText.style.color = good ? UI.text : UI.warn;
    this.popSub.textContent = sub ?? '';
    this.pop.style.opacity = '1';
    clearTimeout(this.popTimer);
    this.popTimer = window.setTimeout(() => (this.pop.style.opacity = '0'), 1500);
  }

  private workshop(): void {
    if (this.open) return;
    const m = openModal({ title: 'Workshop', width: '620px', onClose: () => (this.open = null) });
    this.open = m;
    const draw = (): void => {
      const { savings } = this.hooks;
      const rows = PARTS.map((p) => {
        const level = savings.parts[p.id];
        const cost = nextCost(savings, p.id);
        const row = el('div', { display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px', padding: '9px 0', borderTop: `1px solid ${UI.stroke}` });
        const words = el('div', {});
        words.append(el('div', { fontSize: FS.body, fontWeight: FW.bold, color: UI.text }, `${p.name}  ${level}/${ROAM.shop.cost.length}`), el('div', { fontSize: FS.sm, color: UI.textCool }, p.gain));
        const buy = makeButton({ label: cost === null ? 'Fitted' : dollars(cost), size: 'sm', onClick: () => this.hooks.buy(p.id) && draw() });
        buy.setEnabled(cost !== null && cost <= savings.cash);
        row.append(words, buy.el);
        return row;
      });
      const grid = el('div', { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', columnGap: '24px' }); // two across on a phone held sideways, so nothing scrolls
      grid.append(...rows);
      m.body.replaceChildren(sectionHeading(dollars(savings.cash), 'Parts stay fitted, even after a crash.'), grid);
    };
    draw();
  }

  dispose(): void {
    window.removeEventListener('keydown', this.onKey);
    clearTimeout(this.popTimer);
    this.open?.close();
  }
}

function text(node: HTMLElement, value: string): void {
  if (node.textContent !== value) node.textContent = value;
  show(node, value !== '');
}

function show(node: HTMLElement, on: boolean): void {
  const d = on ? '' : 'none';
  if (node.style.display !== d) node.style.display = d;
}

function clock(s: number): string {
  const t = Math.max(0, Math.ceil(s));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
}
