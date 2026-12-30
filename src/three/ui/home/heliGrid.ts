/**
 * Pick the helicopter you fly, everywhere: the choice is saved on the profile and every mission and mode boots with it.
 * Locked ones say what opens them, and can be bought with points right on the card.
 */
import { HELIS, availablePoints, buyHeli, defaultHeli, heliCost, isHeliUnlocked, loadProfile, missionsCleared, saveHeli, type CatalogItem } from '../profile';
import { ic } from './icons';

/** The helicopter the next flight will use. */
export function currentHeli(): CatalogItem {
  const id = loadProfile()?.heliId ?? defaultHeli();
  return HELIS.find((h) => h.id === id) ?? HELIS[0];
}

function card(h: CatalogItem, cleared: number, wallet: number, picked: string): string {
  const art = `<span class="hc-art">${h.imageUrl ? `<img class="img" src="${h.imageUrl}" alt="">` : `<span class="hc-mark">${ic('heli')}</span>`}</span><span class="hc-name">${h.name}</span>`;
  if (isHeliUnlocked(h, cleared)) {
    const on = h.id === picked;
    return `<button type="button" class="helicard${on ? ' sel' : ''}" aria-pressed="${on}" data-heli="${h.id}">${art}<span class="hc-sub">${on ? 'Flying' : 'Tap to fly'}</span>${on ? `<span class="hc-flag">${ic('check')}</span>` : ''}</button>`;
  }
  const left = (h.unlockAfter ?? 0) - cleared;
  const cost = heliCost(h);
  const buy = cost > 0 && wallet >= cost;
  return (
    `<div class="helicard ${buy ? 'buyable' : 'locked'}">${art}<span class="hc-sub">${left} more mission${left === 1 ? '' : 's'}</span>` +
    (buy
      ? `<button type="button" class="btn ember sm block hc-buy" data-buy="${h.id}">${cost.toLocaleString('en-US')} pts</button>`
      : `<span class="hc-flag">${ic('lock')}</span>`) +
    `</div>`
  );
}

/** Draw the picker into `host` and keep it live. `onPick` runs after every change. */
export function mountHeliGrid(host: HTMLElement, onPick: () => void): void {
  const paint = (): void => {
    const cleared = missionsCleared();
    const wallet = availablePoints();
    host.innerHTML = HELIS.map((h) => card(h, cleared, wallet, currentHeli().id)).join('');
  };
  host.classList.add('heligrid');
  host.addEventListener('click', (e) => {
    const t = e.target as HTMLElement;
    const buyId = t.closest<HTMLElement>('[data-buy]')?.dataset.buy;
    const id = buyId ?? t.closest<HTMLElement>('[data-heli]')?.dataset.heli;
    const heli = HELIS.find((h) => h.id === id);
    if (!heli || (buyId && !buyHeli(heli).ok)) return;
    saveHeli(heli.id);
    paint();
    onPick();
  });
  paint();
}
