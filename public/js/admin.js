import { STATUSES, findTrim } from './catalog.js';
import { countryName, date, languageName, money, t } from './i18n.js';
import { api, colorName, extrasList, h, modelName, row, showError, statusBadge, swatch, table, toast } from './ui.js';

// Routes: #/admin, #/admin/orders/:id, #/admin/customers, #/admin/customers/:id
export async function adminView(user, [section = 'orders', id], rerender) {
  if (user?.role !== 'admin') {
    return h('p', { class: 'empty' }, t('error.forbidden'), ' ', h('a', { href: '#/login' }, t('nav.login')));
  }
  const [{ orders }, { customers }] = await Promise.all([api('/admin/orders'), api('/admin/customers')]);

  let body;
  if (section === 'customers' && id) body = customerDetail(customers.find((c) => c.id === Number(id)), orders);
  else if (section === 'customers') body = searchable(customers, customerTable, (c) => `${c.name} ${c.email} ${c.city} ${c.phone}`);
  else if (id) body = orderDetail(orders.find((o) => o.id === Number(id)), rerender);
  else body = searchable(orders, orderTable, (o) => `#${o.id} ${o.customer_name} ${o.customer_email} ${modelName(o.model)} ${o.extras.map((line) => t(`acc.${line.id}`)).join(' ')} ${t(`status.${o.status}`)}`);

  const active = orders.filter((o) => o.status !== 'cancelled');
  const stat = (label, value) => h('div', { class: 'stat' }, h('span', {}, label), h('strong', {}, value));

  return h('section', {},
    h('h1', {}, t('admin.title')),
    h('div', { class: 'stats' },
      stat(t('admin.orders'), String(orders.length)),
      stat(t('admin.open'), String(orders.filter((o) => o.status === 'new' || o.status === 'processing').length)),
      stat(t('admin.customers'), String(customers.length)),
      stat(t('admin.revenue'), money(active.reduce((sum, o) => sum + o.total, 0)))),
    h('div', { class: 'tabs' },
      h('a', { href: '#/admin', class: section === 'orders' ? 'active' : undefined }, t('admin.orders')),
      h('a', { href: '#/admin/customers', class: section === 'customers' ? 'active' : undefined }, t('admin.customers'))),
    body);
}

function searchable(items, renderTable, searchText) {
  const results = h('div', {});
  const show = (query) => {
    const found = items.filter((item) => searchText(item).toLowerCase().includes(query.toLowerCase()));
    results.replaceChildren(found.length ? renderTable(found) : h('p', { class: 'empty' }, t('admin.noResults')));
  };
  show('');
  return h('div', {},
    h('input', { type: 'search', class: 'search', placeholder: t('admin.search'), 'aria-label': t('admin.search'), oninput: (e) => show(e.target.value) }),
    results);
}

const orderLink = (order) => h('a', { href: `#/admin/orders/${order.id}` }, `#${order.id}`);
const customerLink = (id, name) => h('a', { href: `#/admin/customers/${id}` }, name);
const colors = (order) => [
  swatch(order.color, colorName(order.color)),
  swatch(findTrim(order.trim).hex, t(`trim.${order.trim}`)),
];

function orderTable(orders) {
  return table(
    [t('orders.number'), t('orders.date'), t('admin.customer'), t('config.model'), t('orders.colors'), t('order.quantity'), t('order.total'), t('orders.status')],
    orders.map((order) => row([
      orderLink(order),
      date(order.created_at),
      [customerLink(order.user_id, order.customer_name), h('br'), h('small', {}, order.customer_email)],
      [modelName(order.model), extrasList(order)],
      colors(order),
      String(order.quantity),
      money(order.total),
      statusBadge(order.status),
    ])));
}

function customerTable(customers) {
  return table(
    [t('auth.name'), t('auth.email'), t('order.phone'), t('order.city'), t('admin.since'), t('admin.orderCount'), t('admin.spent')],
    customers.map((c) => row([
      customerLink(c.id, c.name),
      c.email,
      c.phone || '—',
      c.city || '—',
      date(c.created_at),
      String(c.order_count),
      money(c.spent),
    ])));
}

const list = (entries) => h('dl', {}, entries.map(([term, value]) => [h('dt', {}, term), h('dd', {}, value || '—')]));

const address = (record) => (record.address
  ? [record.address, h('br'), `${record.postcode} ${record.city}`, h('br'), countryName(record.country)]
  : '');

function orderDetail(order, rerender) {
  if (!order) return h('p', { class: 'empty' }, t('error.not_found'));
  const changeStatus = async (event) => {
    try {
      await api(`/admin/orders/${order.id}`, { method: 'PATCH', body: { status: event.target.value } });
      toast(t('admin.saved'));
      rerender();
    } catch (error) {
      showError(error);
    }
  };
  return h('div', {},
    h('p', {}, h('a', { href: '#/admin' }, `← ${t('admin.back')}`)),
    h('h2', {}, `${t('orders.number')} #${order.id}`),
    h('div', { class: 'detail' },
      h('div', { class: 'panel' },
        h('h3', {}, t('admin.details')),
        list([
          [t('config.model'), modelName(order.model)],
          [t('config.color'), [swatch(order.color), ` ${colorName(order.color)}`]],
          [t('config.trim'), [swatch(findTrim(order.trim).hex), ` ${t(`trim.${order.trim}`)}`]],
          [t('order.quantity'), String(order.quantity)],
          [t('order.unitPrice'), money(order.unit_price)],
          ...order.extras.map((line) => [t(`acc.${line.id}`), `${line.quantity} × ${money(line.price)}`]),
          [t('order.total'), money(order.total)],
          [t('orders.date'), date(order.created_at)],
          [t('order.note'), order.note],
        ]),
        h('label', { class: 'field' },
          h('span', {}, t('orders.status')),
          h('select', { onchange: changeStatus },
            STATUSES.map((status) => h('option', { value: status, selected: status === order.status }, t(`status.${status}`)))))),
      h('div', { class: 'panel' },
        h('h3', {}, t('admin.orderedBy')),
        list([
          [t('admin.account'), customerLink(order.user_id, order.customer_name)],
          [t('auth.email'), order.customer_email],
          [t('admin.orderLang'), languageName(order.lang)],
        ]),
        h('h3', {}, t('order.shipping')),
        list([
          [t('auth.name'), order.name],
          [t('order.phone'), order.phone],
          [t('order.address'), address(order)],
        ]))));
}

function customerDetail(customer, orders) {
  if (!customer) return h('p', { class: 'empty' }, t('error.not_found'));
  const own = orders.filter((o) => o.user_id === customer.id);
  return h('div', {},
    h('p', {}, h('a', { href: '#/admin/customers' }, `← ${t('admin.back')}`)),
    h('h2', {}, customer.name),
    h('div', { class: 'panel' },
      list([
        [t('auth.email'), customer.email],
        [t('order.phone'), customer.phone],
        [t('order.address'), address(customer)],
        [t('admin.since'), date(customer.created_at)],
        [t('admin.spent'), money(customer.spent)],
      ])),
    h('h3', {}, t('admin.orders')),
    own.length ? orderTable(own) : h('p', { class: 'empty' }, t('admin.noResults')));
}
