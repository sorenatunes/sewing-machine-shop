// The long front page: banner, a section for each machine, accessories and promotions.
import { MODELS, findTrim } from './catalog.js';
import { draft } from './basket.js';
import { money, t } from './i18n.js';
import { h } from './ui.js';
import { accessoryGrid, colourChoice, picture, sewButton } from './shop.js';
import { createView, machinePicture } from './viewer.js';

const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
const jump = (id, label, style = 'button') => h('button', { type: 'button', class: style, onclick: () => scrollTo(id) }, label);

const hero = () => h('section', { class: 'hero' },
  h('div', { class: 'wrap' },
    h('div', {},
      h('p', { class: 'ribbon' }, t('hero.kicker')),
      h('h1', {}, t('home.title')),
      h('p', { class: 'lead' }, t('home.lead')),
      h('p', { class: 'actions' },
        jump('machine-amalia', t('hero.machines'), 'button gold'),
        jump('accessories', t('hero.accessories'), 'button outline'))),
    h('div', { class: 'hero-picture' },
      picture('Wilhelmina 1910', () => machinePicture('wilhelmina', '#151515')))));

const usps = () => h('ul', { class: 'usps' },
  ['colour', 'view', 'invoice', 'track'].map((key) => h('li', {}, t(`usp.${key}`))));

// One section for one machine, with its own live 3D model.
function showcase(model, index, { go, canOrder }) {
  const saved = draft.load();
  const choice = saved?.model === model.id
    ? { color: saved.color, trim: saved.trim }
    : { color: model.defaultColor, trim: 'gold' };
  let view = null;

  const stage = h('div', { class: 'stage' });
  const sew = sewButton(() => view);
  const colours = colourChoice({
    onPaint: (color) => change({ color }),
    onTrim: (trim) => change({ trim }),
  });
  function change(changes) {
    Object.assign(choice, changes);
    colours.select(choice);
    view?.setColors(choice.color, findTrim(choice.trim).hex);
  }
  colours.select(choice);

  // Take the colours along to the next page.
  const keep = () => {
    const current = draft.load();
    draft.save({ quantity: 1, details: current?.details, model: model.id, ...choice });
  };

  // The 3D model is only built when the visitor gets near it.
  const near = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting || !stage.isConnected) return;
    near.disconnect();
    view = createView(stage, {
      model: model.id, color: choice.color, trim: findTrim(choice.trim).hex, zoom: false, spin: 'sway', sewing: sew.sewing(),
    });
    if (!view) stage.append(h('p', { class: 'empty' }, t('config.noWebgl')));
  }, { rootMargin: '300px' });
  near.observe(stage);

  const facts = [
    ['fact.drive', t(`model.${model.id}.drive`)],
    ['fact.power', t(model.id === 'marlene' ? 'power.yes' : 'power.no')],
    ['fact.included', t(`model.${model.id}.included`)],
    ['fact.colour', t('fact.colourValue')],
  ];

  return h('section', { class: `showcase band${index % 2 ? ' reverse' : ' alt'}`, id: `machine-${model.id}` },
    h('div', { class: 'wrap' },
      h('div', { class: 'showcase-view' },
        stage,
        h('div', { class: 'view-bar' }, sew.button, h('small', {}, t('view.drag')))),
      h('div', {},
        h('p', { class: 'kind' }, t(`model.${model.id}.kind`)),
        h('h2', {}, `${model.name} ${model.year}`),
        h('p', {}, t(`model.${model.id}.text`)),
        h('p', {}, t(`model.${model.id}.story`)),
        h('dl', { class: 'facts' }, facts.map(([key, value]) => [h('dt', {}, t(key)), h('dd', {}, value)])),
        h('div', { class: 'swatches' }, colours.paints),
        h('div', { class: 'swatches trims' }, colours.trims),
        h('p', { class: 'price' }, money(model.price)),
        h('p', { class: 'actions' },
          h('button', { type: 'button', class: 'button', onclick: () => { keep(); go(`#/configure/${model.id}`); } }, t('home.configure')),
          canOrder && h('button', { type: 'button', class: 'button ghost', onclick: () => { keep(); go('#/order'); } }, t('config.order'))))));
}

const promo = (kind, button, target) => h('section', { class: `promo promo-${kind}` },
  h('div', { class: 'wrap' },
    h('h2', {}, t(`ad.${kind}.title`)),
    h('p', {}, t(`ad.${kind}.text`)),
    jump(target, button, 'button gold')));

export function homeView(context) {
  return [
    hero(),
    usps(),
    ...MODELS.map((model, index) => showcase(model, index, context)),
    promo('gift', t('ad.gift.button'), 'accessories'),
    h('section', { class: 'band', id: 'accessories' },
      h('div', { class: 'wrap' },
        h('h2', { class: 'center' }, t('acc.title')),
        h('p', { class: 'center muted' }, t('acc.lead')),
        accessoryGrid())),
    h('section', { class: 'band alt' },
      h('div', { class: 'wrap' },
        h('h2', { class: 'center' }, t('how.title')),
        h('ol', { class: 'steps' }, [1, 2, 3, 4].map((n) => h('li', {}, h('h3', {}, t(`how.${n}`)), h('p', {}, t(`how.${n}.text`))))))),
    promo('start', t('hero.accessories'), 'accessories'),
    h('section', { class: 'band' },
      h('div', { class: 'wrap faq' },
        h('h2', { class: 'center' }, t('faq.title')),
        [1, 2, 3, 4, 5].map((n) => h('details', {}, h('summary', {}, t(`faq.${n}.q`)), h('p', {}, t(`faq.${n}.a`)))))),
    promo('end', t('ad.end.button'), 'machine-amalia'),
  ];
}
