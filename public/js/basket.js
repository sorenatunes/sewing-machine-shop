// What the visitor has picked so far. Kept in the browser tab until the order is placed.
import { ACCESSORIES, MAX_QUANTITY, findAccessory } from './catalog.js';

const read = (key) => {
  try {
    return JSON.parse(sessionStorage.getItem(key));
  } catch {
    return null;
  }
};

// The chosen machine and its colours.
export const draft = {
  load: () => read('draft'),
  save: (value) => sessionStorage.setItem('draft', JSON.stringify(value)),
  clear: () => sessionStorage.removeItem('draft'),
};

// The chosen accessories, as { id: quantity }.
export const basket = {
  load: () => Object.fromEntries(Object.entries(read('extras') ?? {}).filter(([id]) => findAccessory(id))),
  set(id, quantity) {
    const all = basket.load();
    if (quantity > 0) all[id] = Math.min(MAX_QUANTITY, quantity);
    else delete all[id];
    sessionStorage.setItem('extras', JSON.stringify(all));
    window.dispatchEvent(new Event('basket'));
  },
  count: () => Object.values(basket.load()).reduce((sum, quantity) => sum + quantity, 0),
  total: () => {
    const all = basket.load();
    return ACCESSORIES.reduce((sum, item) => sum + item.price * (all[item.id] ?? 0), 0);
  },
  clear() {
    sessionStorage.removeItem('extras');
    window.dispatchEvent(new Event('basket'));
  },
};
