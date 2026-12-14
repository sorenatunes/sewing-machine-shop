import { ACCESSORIES, COUNTRIES, MAX_QUANTITY, MODELS, findModel, findTrim, isHexColor } from './catalog.js';
import { LANGUAGES, countryName, date, getLanguage, money, setLanguage, t } from './i18n.js';
import { api, colorName, extrasList, field, h, modelName, row, showError, statusBadge, swatch, table, toast } from './ui.js';
import { adminView } from './admin.js';
import { basket, draft } from './basket.js';
import { homeView } from './home.js';
import { accessoryGrid, colourChoice, picture, sewButton, stepper } from './shop.js';
import { createView, disposeViews, machinePicture } from './viewer.js';

const main = document.getElementById('main');
let user = null;

const canOrder = () => user?.role !== 'admin';

const go = (hash) => {
  if (location.hash === hash) render();
  else location.hash = hash;
};

// ---------- layout ----------

function renderHeader() {
  const link = (hash, label, extra) => h('a', { href: hash, class: location.hash === hash ? 'active' : undefined }, label, extra);
  const count = basket.count();
  document.getElementById('header').replaceChildren(
    h('a', { href: '#/', class: 'brand' }, h('img', { src: '/favicon.svg', alt: '' }), 'AC/DC'),
    h('nav', {},
      link('#/', t('nav.collection')),
      link('#/accessories', t('nav.accessories')),
      canOrder() && link('#/order', t('nav.order'), count > 0 && h('span', { class: 'count' }, String(count))),
      user?.role === 'customer' && link('#/my-orders', t('nav.myOrders')),
      user?.role === 'admin' && link('#/admin', t('nav.admin'))),
    h('div', { class: 'header-right' },
      h('div', { class: 'languages', role: 'group', 'aria-label': t('nav.language') },
        LANGUAGES.map((code) => h('button', {
          class: code === getLanguage() ? 'active' : undefined,
          'aria-pressed': String(code === getLanguage()),
          onclick: () => { setLanguage(code); render(); },
        }, code.toUpperCase()))),
      user
        ? [h('span', { class: 'who' }, user.name), h('button', { class: 'ghost', onclick: logout }, t('nav.logout'))]
        : link('#/login', t('nav.login'))),
  );
}

function renderFooter() {
  const column = (title, links) => h('div', {}, h('h3', {}, title), links.map(([href, label]) => h('a', { href }, label)));
  const account = user
    ? [[user.role === 'admin' ? '#/admin' : '#/my-orders', t(user.role === 'admin' ? 'nav.admin' : 'nav.myOrders')]]
    : [['#/login', t('nav.login')], ['#/register', t('auth.registerTitle')]];
  document.getElementById('footer').replaceChildren(h('div', { class: 'wrap footer-columns' },
    h('div', {}, h('p', { class: 'brand' }, 'AC/DC'), h('p', {}, t('footer.text'))),
    column(t('footer.shop'), [
      ['#/', t('nav.collection')],
      ['#/accessories', t('nav.accessories')],
      ...(canOrder() ? [['#/order', t('nav.order')]] : []),
    ]),
    column(t('footer.account'), account)));
}

async function logout() {
  await api('/logout', { method: 'POST' }).catch(showError);
  user = null;
  draft.clear();
  basket.clear();
  go('#/');
}

// ---------- views ----------

const accessoriesView = () => h('section', {},
  h('h1', { class: 'center' }, t('acc.title')),
  h('p', { class: 'center muted' }, t('acc.lead')),
  accessoryGrid());

function configureView(id) {
  const model = findModel(id) ?? MODELS[0];
  const saved = draft.load();
  const choice = saved?.model === model.id
    ? saved
    : { model: model.id, color: model.defaultColor, trim: 'gold', quantity: 1, details: saved?.details };

  const stage = h('div', { class: 'stage' });
  const colorLabel = h('strong', {});
  const trimLabel = h('strong', {});
  const picker = h('input', { type: 'color', value: choice.color, oninput: (e) => update({ color: e.target.value }) });
  const colours = colourChoice({ onPaint: (color) => update({ color }), onTrim: (trim) => update({ trim }) });
  let view = null;
  const sew = sewButton(() => view);

  function update(changes) {
    Object.assign(choice, changes);
    if (!isHexColor(choice.color)) choice.color = model.defaultColor;
    draft.save(choice);
    view?.setColors(choice.color, findTrim(choice.trim).hex);
    picker.value = choice.color;
    colorLabel.textContent = colorName(choice.color);
    trimLabel.textContent = t(`trim.${choice.trim}`);
    colours.select(choice);
  }

  view = createView(stage, { model: model.id, color: choice.color, trim: findTrim(choice.trim).hex, sewing: sew.sewing() });
  if (!view) stage.append(h('p', { class: 'empty' }, t('config.noWebgl')));
  update({});

  return h('section', { class: 'configurator' },
    h('div', {},
      stage,
      h('div', { class: 'view-bar' },
        view && sew.button,
        h('small', {}, t('config.hint')),
        view && h('label', {},
          h('input', { type: 'checkbox', checked: view.autoRotate, onchange: (e) => { view.autoRotate = e.target.checked; } }),
          ` ${t('config.spin')}`))),
    h('div', { class: 'panel' },
      h('div', { class: 'tabs', 'aria-label': t('config.model') }, MODELS.map((m) => h('a', {
        href: `#/configure/${m.id}`, class: m.id === model.id ? 'active' : undefined,
      }, m.name))),
      h('p', { class: 'kind' }, t(`model.${model.id}.kind`)),
      h('h1', {}, `${model.name} ${model.year}`),
      h('p', {}, t(`model.${model.id}.text`)),
      h('h3', {}, `${t('config.color')}: `, colorLabel),
      h('div', { class: 'swatches' }, colours.paints),
      h('label', { class: 'custom-color' }, picker, t('config.custom')),
      h('h3', {}, `${t('config.trim')}: `, trimLabel),
      h('div', { class: 'swatches' }, colours.trims),
      h('p', { class: 'price' }, money(model.price)),
      canOrder()
        ? h('button', { class: 'button', onclick: () => go('#/order') }, t('config.order'))
        : h('p', { class: 'empty' }, t('config.adminNote'))));
}

function orderView() {
  if (!canOrder()) return h('p', { class: 'empty' }, t('config.adminNote'));
  const choice = draft.load();
  const model = choice && findModel(choice.model);

  const total = h('strong', {});
  const lines = h('div', { class: 'extra-lines' });
  const refresh = () => {
    if (model) total.textContent = money(model.price * choice.quantity + basket.total());
    const chosen = basket.load();
    lines.replaceChildren(...ACCESSORIES.filter((item) => chosen[item.id]).map((item) => h('div', { class: 'extra-line' },
      h('span', {}, t(`acc.${item.id}`)),
      stepper(item.id, refresh),
      h('span', {}, money(item.price * chosen[item.id])))));
  };
  refresh();

  if (!model) {
    return h('section', { class: 'narrow center' },
      h('h1', {}, t('order.title')),
      h('p', {}, t('order.empty')),
      basket.count() > 0 && [h('p', { class: 'muted' }, t('order.savedExtras')), lines],
      h('p', {}, h('a', { class: 'button', href: '#/' }, t('order.browse'))));
  }

  const trim = findTrim(choice.trim);
  const summary = h('aside', { class: 'panel summary' },
    picture(model.name, () => machinePicture(model.id, choice.color, trim.hex)),
    h('h2', {}, `${model.name} ${model.year}`),
    h('p', {}, swatch(choice.color), ` ${colorName(choice.color)}`),
    h('p', {}, swatch(trim.hex), ` ${t(`trim.${trim.id}`)}`),
    h('p', {}, `${t('order.unitPrice')}: ${money(model.price)}`),
    h('p', {}, h('a', { href: `#/configure/${model.id}` }, t('order.change'))),
    h('h3', {}, t('acc.title')),
    lines,
    h('p', {}, h('a', { href: '#/accessories' }, `+ ${t('order.addExtras')}`)),
    h('p', { class: 'price' }, `${t('order.total')}: `, total));

  if (!user) {
    return h('section', { class: 'split' },
      h('div', {},
        h('h1', {}, t('order.title')),
        h('p', {}, t('auth.loginToOrder')),
        h('p', { class: 'actions' },
          h('a', { class: 'button', href: '#/login' }, t('nav.login')),
          h('a', { class: 'button ghost', href: '#/register' }, t('auth.registerTitle')))),
      summary);
  }

  const details = { name: user.name, phone: user.phone, address: user.address, postcode: user.postcode, city: user.city, country: user.country, note: '', ...choice.details };
  const remember = () => draft.save({ ...choice, details });
  const input = (name, label, attributes = {}) => field(label, {
    name, value: details[name], required: true, maxlength: 100, ...attributes,
    oninput: (e) => { details[name] = e.target.value; remember(); },
  });

  const submit = async (event) => {
    event.preventDefault();
    const button = event.submitter;
    button.disabled = true;
    try {
      const { id } = await api('/orders', {
        method: 'POST',
        body: {
          ...details, model: model.id, color: choice.color, trim: choice.trim, quantity: choice.quantity, extras: basket.load(), lang: getLanguage(),
        },
      });
      Object.assign(user, { phone: details.phone, address: details.address, postcode: details.postcode, city: details.city, country: details.country });
      draft.clear();
      basket.clear();
      toast(t('order.placed', { id }));
      go('#/my-orders');
    } catch (error) {
      button.disabled = false;
      showError(error);
    }
  };

  return h('section', { class: 'split' },
    h('form', { onsubmit: submit },
      h('h1', {}, t('order.title')),
      h('h3', {}, t('order.shipping')),
      input('name', t('auth.name'), { autocomplete: 'name' }),
      input('phone', t('order.phone'), { type: 'tel', autocomplete: 'tel', maxlength: 40 }),
      input('address', t('order.address'), { autocomplete: 'street-address', maxlength: 200 }),
      h('div', { class: 'two' },
        input('postcode', t('order.postcode'), { autocomplete: 'postal-code', maxlength: 20 }),
        input('city', t('order.city'), { autocomplete: 'address-level2' })),
      h('label', { class: 'field' },
        h('span', {}, t('order.country')),
        h('select', { name: 'country', onchange: (e) => { details.country = e.target.value; remember(); } },
          COUNTRIES.map((code) => h('option', { value: code, selected: code === details.country }, countryName(code))))),
      input('quantity', t('order.quantity'), {
        type: 'number', min: 1, max: MAX_QUANTITY, value: choice.quantity,
        oninput: (e) => {
          choice.quantity = Math.min(MAX_QUANTITY, Math.max(1, Math.trunc(Number(e.target.value)) || 1));
          refresh();
          remember();
        },
      }),
      h('label', { class: 'field' },
        h('span', {}, t('order.note')),
        h('textarea', { name: 'note', rows: 3, maxlength: 500, value: details.note, oninput: (e) => { details.note = e.target.value; remember(); } })),
      h('p', { class: 'muted' }, t('order.invoice')),
      h('button', { class: 'button', type: 'submit' }, t('order.place'))),
    summary);
}

async function myOrdersView() {
  if (!user) return authView('login');
  const { orders } = await api('/orders');
  return h('section', {},
    h('h1', {}, t('nav.myOrders')),
    orders.length === 0
      ? h('p', { class: 'empty' }, t('orders.none'))
      : table(
        [t('orders.number'), t('orders.date'), t('config.model'), t('orders.colors'), t('order.quantity'), t('order.total'), t('orders.status')],
        orders.map((order) => row([
          `#${order.id}`,
          date(order.created_at),
          [modelName(order.model), extrasList(order)],
          [swatch(order.color, colorName(order.color)), swatch(findTrim(order.trim).hex, t(`trim.${order.trim}`))],
          String(order.quantity),
          money(order.total),
          statusBadge(order.status),
        ]))));
}

function authView(mode) {
  const registering = mode === 'register';
  const submit = async (event) => {
    event.preventDefault();
    const body = Object.fromEntries(new FormData(event.target));
    try {
      await api(registering ? '/register' : '/login', { method: 'POST', body });
      ({ user } = await api('/me'));
      renderFooter();
      if (user.role === 'admin') go('#/admin');
      else go(draft.load() ? '#/order' : '#/');
    } catch (error) {
      showError(error);
    }
  };
  return h('section', { class: 'narrow' },
    h('h1', {}, t(registering ? 'auth.registerTitle' : 'auth.loginTitle')),
    h('form', { onsubmit: submit },
      registering && field(t('auth.name'), { name: 'name', required: true, maxlength: 100, autocomplete: 'name' }),
      field(t('auth.email'), { name: 'email', type: 'email', required: true, maxlength: 200, autocomplete: 'email' }),
      field(t('auth.password'), {
        name: 'password', type: 'password', required: true, minlength: registering ? 8 : undefined, maxlength: 200,
        autocomplete: registering ? 'new-password' : 'current-password',
      }, registering ? t('auth.passwordHint') : null),
      h('button', { class: 'button', type: 'submit' }, t(registering ? 'auth.registerTitle' : 'nav.login'))),
    h('p', {},
      `${t(registering ? 'auth.haveAccount' : 'auth.noAccount')} `,
      h('a', { href: registering ? '#/login' : '#/register' }, t(registering ? 'nav.login' : 'auth.registerTitle'))));
}

// ---------- router ----------

let renderCount = 0;
async function render() {
  const current = ++renderCount;
  const [page = '', ...rest] = location.hash.replace(/^#\/?/, '').split('/');
  disposeViews();
  renderHeader();
  renderFooter();
  let content;
  try {
    if (page === 'configure') content = configureView(rest[0]);
    else if (page === 'accessories') content = accessoriesView();
    else if (page === 'order') content = orderView();
    else if (page === 'my-orders') content = await myOrdersView();
    else if (page === 'login' || page === 'register') content = authView(page);
    else if (page === 'admin') content = await adminView(user, rest, render);
    else content = homeView({ go, canOrder: canOrder() });
  } catch (error) {
    showError(error);
    content = h('p', { class: 'empty' }, t(`error.${error.code ?? 'server_error'}`));
  }
  if (current !== renderCount) return; // a newer navigation won
  // The front page runs edge to edge; the other pages sit in a centred column.
  main.replaceChildren(...(page === '' ? content : [h('div', { class: 'page' }, content)]));
}

window.addEventListener('hashchange', () => { window.scrollTo(0, 0); render(); });
window.addEventListener('basket', renderHeader);
setLanguage(getLanguage());
({ user } = await api('/me').catch(() => ({ user: null })));
render();
