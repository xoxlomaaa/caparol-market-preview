import colourData from './assets/caparol-colorexpress.js';

const families = new Map([
  ['all', ['Все тона', 'conic-gradient(#b27169,#dbaa70,#b7b473,#638c79,#7798ad,#9a7298,#b27169)']],
  ['white', ['Белые', '#f4f0e9']], ['grey', ['Серые', '#898b90']],
  ['beige', ['Бежевые', '#d2b798']], ['brown', ['Коричневые', '#826754']],
  ['pink', ['Розовые', '#d392a0']], ['red', ['Красные', '#a6494b']],
  ['orange', ['Оранжевые', '#cc8150']], ['yellow', ['Жёлтые', '#dbb85d']],
  ['green', ['Зелёные', '#7b906d']], ['blue', ['Синие и голубые', '#688da6']],
  ['purple', ['Фиолетовые', '#8e6e98']]
]);
const knownLight = new Set(['3D Papaya 45', '3D Jade 70', '3D Arctis 75', '3D Venato 40']);
const colourCount = new Intl.PluralRules('ru');
const key = text => text.toLowerCase().replaceAll('ß', 'ss').normalize('NFKD').replace(/[\p{M}\s-]/gu, '');

function tone([red, green, blue]) {
  const low = Math.min(red, green, blue);
  const high = Math.max(red, green, blue);
  const delta = high - low;
  const light = (high + low) / 510;
  if (light > .87 && delta < 45) return 'white';
  if (delta < 17 || delta / Math.max(high, 1) < .11) return 'grey';
  const h = high === red ? (green - blue) / delta
    : high === green ? 2 + (blue - red) / delta : 4 + (red - green) / delta;
  const hue = (60 * h + 360) % 360;
  if (hue >= 15 && hue < 65 && light > .61 && delta < 100) return 'beige';
  if (hue >= 9 && hue < 60 && light < .53 && delta < 142) return 'brown';
  if (hue < 12 || hue >= 328) return light > .57 ? 'pink' : 'red';
  if (hue < 44) return 'orange';
  if (hue < 66) return 'yellow';
  if (hue < 164) return 'green';
  if (hue < 255) return 'blue';
  return light > .68 && hue > 290 ? 'pink' : 'purple';
}

// RGB samples provide a preview grouping. Final compatibility comes from the ColorExpress recipe.
function classifyBase(name, channels) {
  const linear = channels.map(value => {
    const channel = value / 255;
    return channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
  });
  const luminance = .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
  const isSaturated = Math.max(...channels) - Math.min(...channels) >= 128;
  return knownLight.has(name) || (luminance >= .36 && !isSaturated) ? '1' : '3';
}

const catalogue = new Map(Object.entries(colourData).map(([system, rows]) => {
  const items = rows.map(([label, values]) => {
    const name = `${system === 'RAL' ? 'RAL' : '3D'} ${label}`;
    const channels = values.split(',').map(Number);
    const rgb = '#' + channels.map(channel => channel.toString(16).padStart(2, '0')).join('').toUpperCase();
    const family = tone(channels);
    return { name, rgb, system, family, base: classifyBase(name, channels), search: key(name) };
  });
  return [system, items];
}));
const colours = new Map([...catalogue.values()].flat().map(colour => [colour.name, colour]));

export const findShade = name => colours.get(name);
export const suggestedBase = shade => findShade(shade.name)?.base
  || classifyBase(shade.name, shade.rgb.slice(1).match(/../g).map(hex => Number.parseInt(hex, 16)));

export function mountShadePicker(host, { choose, changeBase, pageSize = 8 }) {
  const template = document.querySelector('#amp-palette-template');
  host.replaceChildren(template.content.cloneNode(true));
  const search = host.querySelector('[data-colour-search]');
  const toneFilters = host.querySelector('[data-colour-family]');
  const bases = [...host.querySelectorAll('[data-colour-base]')];
  const systems = [...host.querySelectorAll('[data-colour-system]')];
  const grid = host.querySelector('[data-colour-grid]');
  const empty = host.querySelector('[data-colour-empty]');
  const previous = host.querySelector('[data-colour-prev]');
  const next = host.querySelector('[data-colour-next]');
  const pagination = host.querySelector('[data-colour-page]');
  const sheetBody = host.closest('.amp-colour-dialog-body');
  const mobile = matchMedia('(max-width: 850px), (pointer: coarse) and (max-width: 1024px) and (max-height: 500px)');
  const more = document.createElement('button');
  more.type = 'button';
  more.className = 'amp-colour-more';
  more.textContent = 'Ещё оттенки';
  let base = '1';
  let system = '3D-System';
  let family = 'all';
  let page = 0;
  let active;
  let matches = [];
  let shown = 0;
  const observer = new IntersectionObserver(([entry]) => {
    if (entry.isIntersecting && document.activeElement !== more) appendMobileBatch();
  }, { root: sheetBody || grid, rootMargin: sheetBody ? '0px 0px 100px 0px' : '0px 80px 0px 0px' });

  for (const [value, [label, colour]] of families) {
    const filter = document.createElement('button');
    filter.type = 'button';
    filter.dataset.tone = value;
    filter.setAttribute('aria-label', label);
    filter.title = label;
    filter.style.setProperty('--tone-filter', colour);
    filter.addEventListener('click', () => { family = value; resetPage(); });
    toneFilters.append(filter);
  }

  function hits() {
    const query = key(search.value.trim());
    return catalogue.get(system).filter(item => (
      item.base === base && item.search.includes(query) && (family === 'all' || item.family === family)
    ));
  }

  function appendColours(items) {
    const fragment = document.createDocumentFragment();
    for (const item of items) {
      const button = document.createElement('button');
      const sample = document.createElement('span');
      const label = document.createElement('span');
      button.type = 'button';
      button.className = 'amp-colour-item';
      button.dataset.colourName = item.name;
      button.title = item.name;
      button.setAttribute('aria-label', item.name);
      button.setAttribute('aria-pressed', String(item.name === active));
      sample.className = 'amp-colour-sample';
      sample.setAttribute('aria-hidden', 'true');
      sample.style.setProperty('--colour-sample', item.rgb);
      label.textContent = item.name.slice(item.name.indexOf(' ') + 1);
      button.append(sample, label);
      fragment.append(button);
    }
    const first = fragment.firstElementChild;
    grid.append(fragment);
    return first;
  }

  function appendMobileBatch({ focus = false } = {}) {
    if (!mobile.matches || shown >= matches.length) return;
    observer.unobserve(more);
    more.remove();
    const end = Math.min(shown + pageSize * 2, matches.length);
    const first = appendColours(matches.slice(shown, end));
    shown = end;
    if (shown < matches.length) {
      grid.append(more);
      observer.observe(more);
    }
    if (focus) first?.focus({ preventScroll: true });
  }

  function render() {
    matches = hits();
    observer.unobserve(more);
    grid.replaceChildren();
    const pages = Math.max(1, Math.ceil(matches.length / pageSize));
    page = Math.min(page, pages - 1);
    if (mobile.matches) {
      host.dataset.mobileScroll = sheetBody ? 'sheet' : 'inline';
      shown = 0;
      appendMobileBatch();
      if (sheetBody) sheetBody.scrollTop = 0;
      else grid.scrollLeft = 0;
    } else {
      delete host.dataset.mobileScroll;
      appendColours(matches.slice(page * pageSize, (page + 1) * pageSize));
    }
    bases.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.colourBase === base)));
    systems.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.colourSystem === system)));
    for (const filter of toneFilters.children) filter.setAttribute('aria-pressed', String(filter.dataset.tone === family));
    empty.hidden = matches.length > 0;
    if (!matches.length) {
      empty.textContent = `В базе ${base} таких оттенков нет. Измените поиск или переключите базу.`;
      grid.append(empty);
    }
    previous.disabled = page === 0;
    next.disabled = page + 1 >= pages;
    const word = { one: 'цвет', few: 'цвета', many: 'цветов' }[colourCount.select(matches.length)] || 'цветов';
    pagination.textContent = matches.length ? `${page + 1} из ${pages} · ${matches.length} ${word}` : '0 цветов';
  }

  function resetPage() { page = 0; render(); }
  grid.addEventListener('click', event => {
    const button = event.target.closest('[data-colour-name]');
    if (!button) return;
    grid.querySelector('[data-colour-name][aria-pressed="true"]')?.setAttribute('aria-pressed', 'false');
    active = button.dataset.colourName;
    button.setAttribute('aria-pressed', 'true');
    choose(colours.get(active));
  });
  more.addEventListener('click', () => appendMobileBatch({ focus: true }));
  mobile.addEventListener('change', render);
  search.addEventListener('input', resetPage);
  search.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    grid.querySelector('button')?.focus();
  });
  previous.addEventListener('click', () => { page -= 1; render(); });
  next.addEventListener('click', () => { page += 1; render(); });
  for (const button of bases) button.addEventListener('click', () => {
    if (button.dataset.colourBase !== base) changeBase(button.dataset.colourBase);
  });
  for (const button of systems) button.addEventListener('click', () => { system = button.dataset.colourSystem; resetPage(); });
  render();

  return {
    get system() { return system; },
    show(nextBase, name, { keepFilters = false } = {}) {
      base = nextBase;
      const item = findShade(name);
      active = item?.base === base ? name : undefined;
      if (!keepFilters) {
        system = active ? item.system : system;
        search.value = '';
        family = 'all';
      }
      const index = active ? hits().indexOf(item) : -1;
      page = index < 0 ? 0 : Math.floor(index / pageSize);
      render();
    }
  };
}
