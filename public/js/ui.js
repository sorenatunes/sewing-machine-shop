import { PAINTS, findModel } from './catalog.js';
import { t } from './i18n.js';

// Tiny element builder. Text is always inserted as text, never as HTML.
export function h(tag, props = {}, ...children) {
  const element = document.createElement(tag);
  for (const [key, value] of Object.entries(props ?? {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) element.addEventListener(key.slice(2), value);
    else if (key === 'class') element.className = value;
    else if (key === 'style') element.style.cssText = value;
    else if (key === 'value' || key === 'checked') element[key] = value;
    else element.setAttribute(key, value === true ? '' : value);
  }
  element.append(...children.flat(Infinity).filter((child) => child !== null && child !== undefined && child !== false));
  return element;
}

export async function api(path, { method = 'GET', body } = {}) {
  const response = await fetch(`/api${path}`, {
    method,
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await response.json().catch(() => ({ error: 'server_error' }));
  if (!response.ok) throw Object.assign(new Error(data.error), { code: data.error, status: response.status });
  return data;
}

let toastTimer;
export function toast(message, isError = false) {
  const element = document.getElementById('toast');
  element.textContent = message;
  element.className = isError ? 'show error' : 'show';
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { element.className = ''; }, 4000);
}

export const showError = (error) => toast(t(`error.${error.code ?? 'server_error'}`), true);

export const colorName = (hex) => {
  const paint = PAINTS.find((p) => p.hex === hex);
  return paint ? t(`color.${paint.id}`) : `${t('config.custom')} ${hex.toUpperCase()}`;
};

export const modelName = (id) => {
  const model = findModel(id);
  return model ? `${model.name} ${model.year}` : id;
};

export const swatch = (hex, title) => h('span', { class: 'dot', style: `background:${hex}`, title });

export const extrasList = (order) => (order.extras ?? []).map((line) => h('small', { class: 'extra' },
  `+ ${line.quantity}× ${t(`acc.${line.id}`)}`));

export const statusBadge = (status) => h('span', { class: `badge badge-${status}` }, t(`status.${status}`));

export const field = (label, attributes, hint) => h('label', { class: 'field' },
  h('span', {}, label),
  h('input', attributes),
  hint ? h('small', {}, hint) : null);

export const table = (headings, rows) => h('div', { class: 'table-wrap' },
  h('table', {},
    h('thead', {}, h('tr', {}, headings.map((heading) => h('th', {}, heading)))),
    h('tbody', {}, rows)));

export const row = (cells, props = {}) => h('tr', props, cells.map((cell) => h('td', {}, cell)));
