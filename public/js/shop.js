// Pieces of the shop that appear on more than one page.
import { ACCESSORIES, MAX_QUANTITY, PAINTS, TRIMS } from './catalog.js';
import { basket } from './basket.js';
import { money, t } from './i18n.js';
import { h, toast } from './ui.js';
import { accessoryPicture, prefersStill } from './viewer.js';

// Draws 3D pictures one at a time, after the page has appeared.
export function picture(alt, take) {
  const image = h('img', { alt, width: 560, height: 420 });
  setTimeout(() => {
    const url = take();
    if (url) image.src = url;
    else image.remove();
  }, 60);
  return image;
}

// Plus and minus buttons for one accessory.
export function stepper(id, onChange = () => {}) {
  const element = h('div', { class: 'stepper' });
  const set = (quantity) => {
    basket.set(id, quantity);
    draw();
    onChange();
  };
  const draw = () => {
    const quantity = basket.load()[id] ?? 0;
    if (!quantity) {
      element.replaceChildren(h('button', {
        type: 'button',
        class: 'ghost',
        onclick: () => {
          set(1);
          toast(t('acc.added', { name: t(`acc.${id}`) }));
        },
      }, `+ ${t('acc.add')}`));
      return;
    }
    element.replaceChildren(
      h('button', { type: 'button', class: 'round', 'aria-label': t('acc.less'), onclick: () => set(quantity - 1) }, '−'),
      h('strong', {}, String(quantity)),
      h('button', { type: 'button', class: 'round', 'aria-label': t('acc.more'), disabled: quantity >= MAX_QUANTITY, onclick: () => set(quantity + 1) }, '+'),
    );
  };
  draw();
  return element;
}

export const accessoryGrid = () => h('div', { class: 'products' }, ACCESSORIES.map((item) => h('article', { class: 'product' },
  picture(t(`acc.${item.id}`), () => accessoryPicture(item.id)),
  h('div', { class: 'product-body' },
    h('h3', {}, t(`acc.${item.id}`)),
    h('p', {}, t(`acc.${item.id}.text`)),
    h('div', { class: 'product-foot' },
      h('span', { class: 'price' }, money(item.price)),
      stepper(item.id))))));

// Round colour buttons for paint and decoration. Call select() to mark the current ones.
export function colourChoice({ onPaint, onTrim }) {
  const round = (hex, label, value, onclick) => h('button', {
    type: 'button', class: 'swatch', style: `background:${hex}`, title: label, 'aria-label': label, 'data-value': value, onclick,
  });
  const paints = PAINTS.map((p) => round(p.hex, t(`color.${p.id}`), p.hex, () => onPaint(p.hex)));
  const trims = TRIMS.map((item) => round(item.hex, t(`trim.${item.id}`), item.id, () => onTrim(item.id)));
  const select = ({ color, trim }) => {
    for (const button of paints) button.setAttribute('aria-pressed', String(button.dataset.value === color));
    for (const button of trims) button.setAttribute('aria-pressed', String(button.dataset.value === trim));
  };
  return { paints, trims, select };
}

export function sewButton(getView) {
  let sewing = !prefersStill;
  const label = () => (sewing ? `❚❚ ${t('sew.stop')}` : `▶ ${t('sew.start')}`);
  const button = h('button', {
    type: 'button',
    class: 'ghost small',
    onclick: () => {
      sewing = !sewing;
      const view = getView();
      if (view) view.sewing = sewing;
      button.textContent = label();
    },
  }, label());
  return { button, sewing: () => sewing };
}
