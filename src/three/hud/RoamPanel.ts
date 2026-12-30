import { FS, FW, UI, el } from '../ui/theme';
import { makeButton } from '../ui/components/Button';
import { ic } from '../ui/home/icons';
import { openModal } from '../ui/components/Modal';
import { sectionHeading } from '../ui/components/headers';
import { PARTS, nextCost, type Part, type Savings } from '../roam/wallet';
import { dollars, type RoamHud } from '../roam/RoamMode';
import { ROAM } from '../config';

export interface RoamHooks {
  accept(): void;
  decline(): void;
  drop(): void;
  /** Called with the panel's own close so the workshop can redraw after a sale. */
  buy(part: Part): boolean;
  savings: Savings;
}

/** Free roam's corner of the cockpit: money, the call on the radio or the job being flown, the stunt pot, and the workshop, open whenever the aircraft stands on the ground. */
export class RoamPanel {
  private readonly pot = el('div', { fontSize: FS.sm, fontWeight: FW.bold, color: UI.emberHi, marginTop: '5px' });
  private readonly title = el('div', { fontSize: FS.md, fontWeight: FW.bold, color: UI.text, lineHeight: '1.25' });
  private readonly step = el('div', { fontSize: FS.sm, color: UI.textCool, marginTop: '2px', lineHeight: '1.3', whiteSpace: 'pre-line' });
  private readonly head = el('div', {});
  private readonly far = el('div', {}); // how far, how long
  private readonly bar = el('div', { height: '3px', marginTop: '6px', background: UI.track, overflow: 'hidden' });
  private readonly fill = el('div', { height: '100%', background: UI.accent, transformOrigin: 'left center' });
  private readonly row = el('div', { pointerEvents: 'auto' });
  private readonly take;
  private readonly drop;
  private readonly pass;
  private readonly shop = el('button', {}); // at the end of the top bar, beside the money it spends
  private landed = false;
  private readonly pop = el('div', { position: 'absolute', top: '27%', left: '0', right: '0', textAlign: 'center', pointerEvents: 'none', opacity: '0', transition: 'opacity 0.25s ease', textShadow: UI.textLift });
  private readonly popText = el('div', { fontSize: FS.title, fontWeight: FW.heavy });
  private readonly popSub = el('div', { fontSize: FS.display, fontWeight: FW.bold, color: UI.emberHi });
  private popTimer = 0;
  private open: { close(): void } | null = null;
  private readonly onKey = (e: KeyboardEvent): void => {
    if (e.repeat) return;
    if (e.code === 'KeyY') this.hooks.accept();
    else if (e.code === 'KeyN') this.hooks.decline();
  };

  constructor(private readonly host: HTMLElement, private readonly cash: HTMLElement, root: HTMLElement, private readonly hooks: RoamHooks) {
    cash.className = 'purse';
    this.take = makeButton({ label: 'Take it', size: 'sm', title: 'Take the job (Y)', onClick: () => hooks.accept() });
    this.pass = makeButton({ label: 'Decline', size: 'sm', variant: 'secondary', title: 'Turn the job down (N)', onClick: () => hooks.decline() });
    this.drop = makeButton({ label: 'Cancel', size: 'sm', variant: 'secondary', title: 'Give up this job', onClick: () => hooks.drop() });
    this.shop.type = 'button';
    this.shop.className = 'shop-cell';
    this.shop.title = 'Workshop';
    this.shop.setAttribute('aria-label', 'Workshop');
    this.shop.setAttribute('aria-disabled', 'true');
    this.shop.innerHTML = ic('wrench');
    this.shop.addEventListener('click', () => (this.landed ? this.workshop() : this.say('Land first', 'The workshop opens on the ground', true)));
    cash.after(this.shop);
    this.bar.appendChild(this.fill);
    this.row.append(this.take.el, this.pass.el);
    host.classList.add('slim', 'job');
    this.far.className = 'far';
    this.head.className = 'head';
    this.row.className = 'choice';
    this.drop.el.style.pointerEvents = 'auto'; // the panel itself lets touches through to the sticks
    this.head.append(this.title, this.drop.el);
    host.replaceChildren(this.head, this.step, this.far, this.pot, this.bar, this.row);
    this.pop.append(this.popText, this.popSub);
    root.appendChild(this.pop);
    window.addEventListener('keydown', this.onKey);
  }

  render(s: RoamHud, landed: boolean): void {
    if (landed !== this.landed) {
      this.landed = landed;
      this.shop.classList.toggle('on', landed);
      this.shop.setAttribute('aria-disabled', String(!landed));
      if (!landed) this.open?.close();
    }
    text(this.cash, dollars(s.cash));
    text(this.pot, s.pot > 0 ? `${s.running ?? 'Stunts'} ${dollars(s.pot)}${s.chain > 1 ? ` x${Math.min(s.chain, ROAM.stunts.comboMax)}` : ''}` : '');
    const { offer, job } = s;
    text(this.title, job?.title ?? offer?.title ?? '');
    text(this.step, job?.step ?? '');
    text(this.far, job ? `${job.km === null ? '' : `${job.km.toFixed(1)} km   `}${clock(job.left)}` : offer ? `${offer.km.toFixed(1)} km   ${dollars(offer.pay)}` : '');
    this.far.style.color = job && job.left < 20 ? UI.warn : UI.text;
    const share = job ? job.hold : (offer?.left ?? 0);
    show(this.bar, share > 0);
    this.fill.style.transform = `scaleX(${Math.min(1, share).toFixed(3)})`;
    show(this.take.el, !!offer);
    show(this.drop.el, !!job);
    show(this.head, !!offer || !!job);
    show(this.row, !!offer);
    this.host.classList.toggle('show', !!offer || !!job || s.pot > 0);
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
    const onClose = (): void => {
      this.open = null;
      queueMicrotask(() => this.shop.blur()); // Space is the water drop: it must not press this button again
    };
    const m = openModal({ title: 'Workshop', width: '620px', onClose });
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
    this.shop.remove();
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
