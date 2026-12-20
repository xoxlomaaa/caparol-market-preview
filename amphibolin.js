import { findShade, mountShadePicker, suggestedBase } from './amphibolin-palette.js?v=2';

const buy = document.querySelector('[data-amp-buy]');
function readDiscount(element) {
  const percent = Number(element.dataset.discountPercent);
  return percent > 0 && percent <= 100 ? percent : 0;
}
const discountPrice = (kopecks, percent) => Math.round(kopecks * (100 - percent) / 100);
const discountPercent = readDiscount(buy);
const tintPrice = Math.max(0, Math.round(Number(buy.dataset.tintPrice) * 100) || 0);
const tintCharge = (selection, count = 1) => selection ? tintPrice * count : 0;
const packInputs = [...buy.querySelectorAll('[name=pack]')];
const packs = new Map(packInputs.map(input => {
  const listPrice = Math.round(Number(input.dataset.price) * 100);
  return [input.value, {
    base: input.dataset.base,
    label: input.dataset.label,
    offer: input.dataset.offer,
    article: input.dataset.article,
    listPrice,
    price: discountPrice(listPrice, discountPercent),
    litres: Number(input.value)
  }];
}));
const cartPacks = new Map(packs);
// Preserve primer lines saved by the earlier product card.
cartPacks.set('optisilan-10', {
  name: 'OptiSilan TiefGrund',
  label: '10 л',
  price: 750000
});
const selected = () => buy.querySelector('[name=pack]:checked').value;
const productArticle = document.querySelector('[data-amp-article]');
const stockLink = document.querySelector('[data-amp-stock]');
const offerUrl = new URL(stockLink.href);
const saleBadge = document.querySelector('[data-amp-sale-badge]');
saleBadge.hidden = !discountPercent;
saleBadge.textContent = `−${discountPercent}%`;
saleBadge.title = `Скидка ${discountPercent}%`;
const orderLineTotal = item => cartPacks.get(item.pack).price * item.count + tintCharge(item.shade, item.count);
const baseDefaults = {
  '1': { '3D-System': '3D Palazzo 120', RAL: 'RAL 9001' },
  '3': { '3D-System': '3D Patina 70', RAL: 'RAL 7016' }
};
const money = new Intl.NumberFormat('ru-RU', { style: 'currency', currency: 'RUB', trailingZeroDisplay: 'stripIfInteger' });
const formatPrice = kopecks => money.format(kopecks / 100);
const tintPriceNote = `+${formatPrice(tintPrice)} за ведро`;
const litres = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
const packVolume = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 3 });
const plural = new Intl.PluralRules('ru-RU');
const packLabel = count => ({ one: 'упаковка', few: 'упаковки', many: 'упаковок' })[plural.select(count)] || 'упаковки';

for (const card of document.querySelectorAll('[data-amp-recommended-promo]')) {
  const percent = readDiscount(card);
  const original = Math.round(Number(card.dataset.listPrice) * 100);
  const current = discountPrice(original, percent);
  const badge = card.querySelector('[data-amp-card-save]');
  badge.hidden = current === original;
  badge.textContent = `−${percent}%`;
  card.querySelector('[data-amp-card-original]').hidden = current === original;
  card.querySelector('[data-amp-card-list]').textContent = formatPrice(original);
  for (const data of document.querySelectorAll('[data-amp-preview-price]')) {
    if (data.dataset.ampPreviewPrice !== card.dataset.ampRecommendedPromo) continue;
    data.value = String(current / 100);
    data.textContent = formatPrice(current);
  }
}

function readLocal(key) {
  try { return JSON.parse(localStorage.getItem(key)); }
  catch { return undefined; }
}

function saveLocal(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch { return false; }
}

function parseShade(value) {
  const { name, rgb } = value || {};
  const official = findShade(name);
  if (official) return { name: official.name, rgb: official.rgb };
  if (typeof name !== 'string' || typeof rgb !== 'string') return null;
  if (!/^3D \p{L}{1,24}(?: \d{1,3})?$/u.test(name) || !/^#[\da-f]{6}$/i.test(rgb)) return null;
  return { name, rgb: rgb.toUpperCase() };
}

const shadeKey = 'caparol-market-amphibolin-shade';
const baseKey = 'caparol-market-amphibolin-base';
const packKey = 'caparol-market-amphibolin-pack';
const returnUrl = new URL(window.location.href);
const returnParams = returnUrl.searchParams;
const returnedShade = parseShade({ name: returnParams.get('shade'), rgb: returnParams.get('rgb') });
let shade = returnedShade || parseShade(readLocal(shadeKey));
const savedBase = readLocal(baseKey);
let base = shade ? suggestedBase(shade) : (Object.hasOwn(baseDefaults, savedBase) ? savedBase : '1');
const rememberedPack = returnedShade ? returnParams.get('pack') : readLocal(packKey);
const restoredPack = packInputs.find(input => input.value === rememberedPack);
if (restoredPack) restoredPack.checked = true;
const returnedQuantity = Number(returnParams.get('qty'));
if (returnedShade && saveLocal(shadeKey, returnedShade)) {
  for (const key of ['shade', 'rgb', 'pack', 'qty']) returnParams.delete(key);
  history.replaceState(history.state, '', returnUrl);
}

const tabs = [...document.querySelectorAll('.amp-section-links [role=tab]')];
function selectTab(tab) {
  for (const candidate of tabs) {
    const active = candidate === tab;
    candidate.setAttribute('aria-selected', String(active));
    candidate.tabIndex = active ? 0 : -1;
    document.getElementById(candidate.getAttribute('aria-controls')).hidden = !active;
  }
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => {
    const next = { ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    selectTab(tabs[next]);
    tabs[next].focus();
  });
}

const calculator = document.querySelector('[data-amp-calculator]');
const calc = selector => calculator.querySelector(selector);
const number = id => {
  const field = calc(`#paint-${id}`);
  return field.validity.valid ? field.valueAsNumber : NaN;
};
const coverage = calc('[data-amp-coverage]');
const coverageArea = calc('[data-amp-coverage-area]');
const coveragePacks = calc('[data-amp-coverage-packs]');
const coveragePackSet = calc('[data-amp-pack-set]');
const coveragePackTotal = calc('[data-amp-pack-total]');
const coverageHint = calc('[data-amp-coverage-hint]');
const coverageBuy = calc('[data-amp-coverage-buy]');
const coverageOrderStatus = calc('[data-amp-coverage-order-status]');
const coverageTotals = calc('[data-amp-coverage-totals]');
const coveragePaintLabel = calc('[data-amp-coverage-paint-label]');
const coveragePaintTotal = calc('[data-amp-coverage-paint-total]');
const coverageTintRate = calc('[data-amp-coverage-tint-rate]');
const coverageTintTotal = calc('[data-amp-coverage-tint-total]');
const coverageOrderTotal = calc('[data-amp-coverage-order-total]');
coveragePaintLabel.textContent = discountPercent ? 'Краска со скидкой' : 'Краска';

function coveragePackMix(needed) {
  const sizes = [...packs].filter(([, pack]) => pack.base === base).sort(([, a], [, b]) => b.litres - a.litres);
  const smallest = sizes.at(-1)[1].litres;
  const requiredUnits = Math.max(1, Math.ceil(Number((needed / smallest).toFixed(10))));
  if (!Number.isSafeInteger(requiredUnits)) return null;

  // Each stocked size is an integer multiple of the next smaller one for this base.
  let remaining = requiredUnits;
  const items = [];
  for (const [id, pack] of sizes) {
    const units = Math.round(pack.litres / smallest);
    const count = Math.floor(remaining / units);
    if (count === 0) continue;
    items.push({ pack: id, count });
    remaining -= count * units;
  }
  return { items, volume: requiredUnits * smallest };
}

function updateCoverage() {
  const dimensions = calc('[name=paint-mode]:checked').value === 'dimensions';
  const interior = calc('[name=paint-place]:checked').value === 'inside';
  calc('[data-calc-area]').hidden = dimensions;
  calc('[data-calc-room]').hidden = !dimensions || !interior;
  calc('[data-calc-facade]').hidden = !dimensions || interior;
  calc('[data-calc-wall]').hidden = !dimensions;
  coverageHint.textContent = interior
    ? 'По гладким стенам ориентир — 120 мл/м² на слой. Схема зависит от основания и укрывистости. При расчёте по размерам учитываются стены одинаковых комнат.'
    : 'По гладкому фасаду ориентир — 120 мл/м² на слой. Для рельефа уточните расход по выкраске. Если грунт наносится другим составом, его объём считается отдельно.';

  let squareMetres = number('area');
  if (dimensions) {
    const wallLength = interior ? 2 * (number('length') + number('width')) * number('rooms') : number('facade-length');
    squareMetres = wallLength * number('height') - number('openings');
  }
  const layers = Number(calc('[name=layers]:checked').value);
  const reserve = calc('#paint-reserve').checked ? 1.1 : 1;
  const needed = squareMetres * layers * number('rate') * reserve / 1000;
  const mix = Number.isFinite(needed) && needed > 0 ? coveragePackMix(needed) : null;
  coveragePackSet.hidden = !mix;
  coverageOrderStatus.textContent = '';
  if (!mix) {
    coverageTotals.hidden = true;
    coverageBuy.disabled = true;
    coverageArea.textContent = 'Проверьте размеры, проёмы и расход';
    coverage.textContent = '—';
    coveragePacks.replaceChildren();
    return;
  }
  coverageArea.textContent = `${litres.format(squareMetres)} м² · ${layers} ${layers === 1 ? 'слой' : 'слоя'}${reserve > 1 ? ' · запас 10%' : ''}`;
  coverage.textContent = `≈ ${litres.format(needed)} л`;
  coveragePackTotal.textContent = `${packVolume.format(mix.volume)} л`;
  coveragePacks.replaceChildren(...mix.items.map(({ count, pack }) => {
    const line = document.createElement('li');
    line.textContent = `${packVolume.format(count)} × ${packs.get(pack).label}`;
    return line;
  }));
  const amount = mix.items.reduce((sum, item) => sum + orderLineTotal({ ...item, shade }), 0);
  const canOrder = Number.isSafeInteger(amount);
  coverageTotals.hidden = !canOrder;
  coverageBuy.disabled = !canOrder;
  if (!canOrder) {
    coverageOrderStatus.textContent = 'Объём комплекта слишком большой. Уменьшите его в расчёте.';
    return;
  }
  const packCount = mix.items.reduce((count, pack) => count + pack.count, 0);
  const tintTotal = tintCharge(shade, packCount);
  coveragePaintTotal.textContent = formatPrice(amount - tintTotal);
  coverageTintRate.hidden = !tintTotal;
  coverageTintRate.textContent = tintTotal ? `${packVolume.format(packCount)} × ${formatPrice(tintPrice)}` : '';
  coverageTintTotal.textContent = formatPrice(tintTotal);
  coverageOrderTotal.textContent = formatPrice(amount);
  return mix;
}

const price = buy.querySelector('[data-amp-price]');
const originalPrice = buy.querySelector('[data-amp-price-original]');
const listPrice = originalPrice.querySelector('[data-amp-price-list]');
const paintSubtotal = buy.querySelector('[data-amp-paint-subtotal]');
const purchaseTintSubtotal = buy.querySelector('[data-amp-tint-subtotal]');
const quantityOutput = buy.querySelector('[data-amp-quantity]');
const decrement = buy.querySelector('[data-amp-step="-1"]');
const increment = buy.querySelector('[data-amp-step="1"]');
let quantity = returnedShade && Number.isSafeInteger(returnedQuantity) && returnedQuantity >= 1 && returnedQuantity <= 99
  ? returnedQuantity : 1;

const shadeName = buy.querySelector('[data-amp-shade]');
const shadeSwatch = buy.querySelector('[data-amp-swatch]');
const buyTintPlaceholder = buy.querySelector('[data-amp-tint-placeholder]');
const buyTintLabel = buy.querySelector('[data-amp-tint-label]');
const buyTintName = buy.querySelector('[data-amp-tint-name]');
const buyTintRate = buy.querySelector('[data-amp-tint-rate]');
buyTintRate.textContent = `${formatPrice(tintPrice)} / ведро`;
const baseNote = buy.querySelector('[data-amp-base-note]');
const baseInputs = [...document.querySelectorAll('[name=paint-base],[name=coverage-base]')];
const colourDialog = document.querySelector('#amp-colour-dialog');
const mobileColourScreen = matchMedia('(max-width: 850px), (pointer: coarse) and (max-width: 1024px) and (max-height: 500px)');
const reduceColourMotion = matchMedia('(prefers-reduced-motion: reduce)');
const colourTrigger = buy.querySelector('[data-amp-colour-open]');
const coverageColourTrigger = calc('[data-amp-coverage-colour]');
const coverageShade = calc('[data-amp-coverage-shade]');
const coverageSwatch = calc('[data-amp-coverage-swatch]');
const coverageColourAction = calc('[data-amp-coverage-colour-action]');
const draftName = colourDialog.querySelector('[data-amp-draft-name]');
const draftNote = colourDialog.querySelector('[data-amp-draft-note]');
const draftSwatch = colourDialog.querySelector('[data-amp-draft-swatch]');
const draftTintFee = colourDialog.querySelector('[data-amp-draft-tint-fee]');
draftTintFee.textContent = `Колеровка ${tintPriceNote}`;
const confirmShade = colourDialog.querySelector('[data-amp-confirm-shade]');
const clearShade = colourDialog.querySelector('[data-amp-clear-shade]');
let draftBase;
let draftShade;
let returnPoint;
let colourSwipe;
let colourSwipeAnimation;

const orderPalette = mountShadePicker(colourDialog.querySelector('[data-amp-order-palette]'), {
  pageSize: 12,
  changeBase(nextBase) {
    draftBase = nextBase;
    draftShade = null;
    orderPalette.show(draftBase, null, { keepFilters: true });
    renderDraftShade();
  },
  choose(selection) {
    draftShade = selection;
    renderDraftShade();
  }
});

function renderDraftShade() {
  draftName.textContent = draftShade?.name || 'Выберите оттенок';
  draftSwatch.style.setProperty('--amp-swatch', draftShade?.rgb || null);
  draftNote.textContent = `База ${draftBase} · предварительный подбор`;
  draftTintFee.hidden = !tintCharge(draftShade);
  clearShade.hidden = !draftShade && !shade;
  confirmShade.disabled = !draftShade;
}

function openColourDialog(event) {
  if (colourDialog.open) return;
  returnPoint = mobileColourScreen.matches
    ? { x: window.scrollX, y: window.scrollY, trigger: event.currentTarget }
    : null;
  draftBase = base;
  draftShade = shade;
  orderPalette.show(draftBase, draftShade?.name);
  renderDraftShade();
  colourDialog.showModal();
  colourDialog.querySelector('.amp-colour-dialog-body').scrollTop = 0;
}

colourTrigger.addEventListener('click', openColourDialog);
coverageColourTrigger.addEventListener('click', openColourDialog);

function resetColourSwipe() {
  colourSwipe = null;
  colourSwipeAnimation?.cancel();
  colourSwipeAnimation = null;
  colourDialog.removeAttribute('data-swipe-drag');
  colourDialog.style.removeProperty('--amp-colour-shift');
}

function finishColourSwipe(dismiss) {
  const offset = colourSwipe.offset;
  colourSwipe = null;
  if (!offset || reduceColourMotion.matches) {
    if (dismiss) colourDialog.close();
    resetColourSwipe();
    return;
  }
  const distance = dismiss ? colourDialog.clientWidth : 0;
  const animation = colourDialog.animate([
    { transform: `translateX(${offset}px)` },
    { transform: `translateX(${distance}px)` }
  ], { duration: dismiss ? 120 : 160, easing: 'cubic-bezier(.22,.72,.24,1)', fill: 'both' });
  colourSwipeAnimation = animation;
  animation.onfinish = () => {
    if (colourSwipeAnimation !== animation) return;
    if (dismiss) colourDialog.close();
    resetColourSwipe();
  };
}

colourDialog.addEventListener('pointerdown', event => {
  if (!mobileColourScreen.matches || event.pointerType !== 'touch' || !event.isPrimary || colourSwipeAnimation) return;
  if (event.target.closest('input,textarea,select,[contenteditable]')) return;
  colourSwipe = { id: event.pointerId, x: event.clientX, y: event.clientY, started: event.timeStamp, offset: 0 };
}, { passive: true });

colourDialog.addEventListener('pointermove', event => {
  if (event.pointerId !== colourSwipe?.id) return;
  const right = event.clientX - colourSwipe.x;
  const vertical = Math.abs(event.clientY - colourSwipe.y);
  if (!colourSwipe.dragging) {
    if (Math.max(Math.abs(right), vertical) < 12) return;
    if (right <= vertical * 1.4) {
      colourSwipe = null;
      return;
    }
    colourSwipe.dragging = true;
    colourDialog.setAttribute('data-swipe-drag', '');
    if (event.isTrusted) colourDialog.setPointerCapture(event.pointerId);
  }
  colourSwipe.offset = Math.max(0, right);
  colourDialog.style.setProperty('--amp-colour-shift', `${colourSwipe.offset}px`);
}, { passive: true });

colourDialog.addEventListener('pointerup', event => {
  if (event.pointerId !== colourSwipe?.id) return;
  if (!colourSwipe.dragging) {
    colourSwipe = null;
    return;
  }
  const farEnough = colourSwipe.offset >= Math.min(112, colourDialog.clientWidth * .28);
  const quickSwipe = colourSwipe.offset >= 58 && event.timeStamp - colourSwipe.started < 190;
  finishColourSwipe(farEnough || quickSwipe);
}, { passive: true });

colourDialog.addEventListener('pointercancel', event => {
  if (event.pointerId === colourSwipe?.id) finishColourSwipe(false);
});
mobileColourScreen.addEventListener('change', resetColourSwipe);
colourDialog.addEventListener('close', () => {
  if (colourDialog.open) return;
  resetColourSwipe();
  if (!returnPoint) return;
  const { x, y, trigger } = returnPoint;
  returnPoint = null;
  trigger.focus({ preventScroll: true });
  if (window.scrollX !== x || window.scrollY !== y) window.scrollTo({ left: x, top: y, behavior: 'instant' });
});

confirmShade.addEventListener('click', () => {
  if (!draftShade) return;
  applyShade(draftShade);
  colourDialog.close();
});

function renderShade() {
  shadeName.textContent = shade?.name || 'Выбрать цвет';
  shadeSwatch.style.setProperty('--amp-swatch', shade?.rgb || null);
  colourTrigger.setAttribute('aria-label', shade ? `Изменить оттенок ${shade.name}` : 'Выбрать цвет');
  const hasTintFee = tintCharge(shade) > 0;
  buyTintPlaceholder.hidden = hasTintFee;
  buyTintLabel.hidden = !hasTintFee;
  buyTintName.textContent = hasTintFee ? ` · ${shade.name}` : '';
  buyTintRate.hidden = !hasTintFee;
  coverageShade.textContent = shade?.name || 'Без колеровки';
  coverageSwatch.style.setProperty('--amp-swatch', shade?.rgb || null);
  coverageColourAction.textContent = shade ? 'Изменить' : 'Выбрать оттенок';
  coverageColourTrigger.setAttribute('aria-label', shade ? `${shade.name}. Изменить оттенок комплекта` : 'Без колеровки. Выбрать оттенок для комплекта');
}

clearShade.addEventListener('click', () => {
  shade = null;
  saveLocal(shadeKey, null);
  renderShade();
  updatePurchasePrice();
  updateCoverage();
  updateStudioPalette();
  studioFeedback.textContent = '';
  colourDialog.close();
});

const colorSection = document.querySelector('#amp-color');
const studioHost = colorSection.querySelector('[data-amp-studio-host]');
const studioFeedback = colorSection.querySelector('[data-amp-studio-feedback]');
const studioStatus = studioHost.querySelector('[data-amp-studio-status]');
const studioRetry = studioHost.querySelector('[data-amp-studio-retry]');
let paintStudioShade;
let studioPalette;
let studioProduct;
let studioLoading;
let studioStyles;

function updateStudioPalette(options) {
  if (!paintStudioShade) return;
  const selection = shade || findShade(baseDefaults[base][studioPalette.system]);
  studioProduct.textContent = `Caparol Amphibolin · База ${base}`;
  paintStudioShade(selection);
  studioPalette.show(base, selection.name, options);
}

function setBase(value, { keepFilters = true } = {}) {
  const oldLitres = packs.get(selected()).litres;
  base = value;
  for (const input of baseInputs) input.checked = input.value === base;
  const availablePacks = [];
  for (const input of packInputs) {
    const available = input.dataset.base === base;
    input.disabled = !available;
    input.closest('label').hidden = !available;
    if (available) availablePacks.push(input);
  }
  const nearest = availablePacks.reduce((best, input) => (
    Math.abs(Number(input.value) - oldLitres) < Math.abs(Number(best.value) - oldLitres) ? input : best
  ));
  nearest.checked = true;

  const clearedShade = shade && suggestedBase(shade) !== base;
  if (clearedShade) {
    shade = null;
    saveLocal(shadeKey, null);
  }
  saveLocal(baseKey, base);
  baseNote.textContent = base === '1'
    ? 'Белая база для белых и светлых оттенков.'
    : 'Прозрачная база для тёмных и насыщенных оттенков.';
  studioFeedback.textContent = clearedShade ? `Выберите оттенок для базы ${base}.` : '';
  renderShade();
  updateSelection();
  updateStudioPalette({ keepFilters });
}

for (const input of baseInputs) input.addEventListener('change', () => setBase(input.value));

function applyShade(selection) {
  const next = parseShade(selection);
  if (!next) return;
  shade = next;
  saveLocal(shadeKey, shade);
  const preferredBase = suggestedBase(shade);
  if (preferredBase !== base) setBase(preferredBase, { keepFilters: false });
  else {
    renderShade();
    updatePurchasePrice();
    updateCoverage();
    updateStudioPalette();
  }
  studioFeedback.textContent = `${shade.name} · База ${base}. Оттенок выбран.`;
}

function loadStudioStyles() {
  if (studioStyles) return studioStyles;
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = new URL('./studio.css?v=4', import.meta.url);
  studioStyles = new Promise((resolve, reject) => {
    stylesheet.addEventListener('load', resolve, { once: true });
    stylesheet.addEventListener('error', () => {
      stylesheet.remove();
      studioStyles = null;
      reject(new Error('Studio styles unavailable'));
    }, { once: true });
    document.getElementById('amp-styles').before(stylesheet);
  });
  return studioStyles;
}

function loadStudio() {
  if (paintStudioShade || studioLoading) return;

  studioStatus.textContent = 'Загружается примерочная…';
  studioRetry.hidden = true;
  // The homepage and all product cards use the same palette and room controls.
  studioLoading = Promise.all([fetch('./index.html'), import('./studio.js?v=4'), loadStudioStyles()]).then(async ([response, { mountStudio }]) => {
    if (!response.ok) throw new Error('Studio markup unavailable');
    const page = new DOMParser().parseFromString(await response.text(), 'text/html');
    const source = page.querySelector('[data-studio]');
    if (!source) throw new Error('Studio section unavailable');
    const studio = document.importNode(source, true);
    studio.querySelector('.section__heading').remove();
    studio.id = 'amp-embedded-studio';
    studio.setAttribute('aria-labelledby', 'amp-color-title');
    const originalPalette = studio.querySelector('.tones');
    originalPalette.hidden = true;
    const picker = document.createElement('div');
    picker.className = 'amp-palette';
    originalPalette.after(picker);
    const paintPreview = mountStudio(studio, {
      showFinishes: false,
      onApply: applyShade,
      copyText: selection => `Caparol Amphibolin · ${selection.name} · База ${base}`
    });
    const previewPalette = mountShadePicker(picker, {
      changeBase: setBase,
      choose(selection) {
        paintPreview(selection);
        studioFeedback.textContent = `${selection.name} · рекомендуемая база ${selection.base}.`;
      }
    });
    studioProduct = studio.querySelector('.studio-name p');
    paintStudioShade = paintPreview;
    studioPalette = previewPalette;
    studioHost.replaceChildren(studio);
    updateStudioPalette();
  }).catch(() => {
    studioStatus.textContent = 'Не удалось загрузить примерочную.';
    studioRetry.hidden = false;
  }).finally(() => { studioLoading = null; });
}

for (const link of document.querySelectorAll('[data-amp-studio]')) link.addEventListener('click', loadStudio);
studioRetry.addEventListener('click', loadStudio);
const studioObserver = new IntersectionObserver(([entry]) => {
  if (!entry.isIntersecting) return;
  studioObserver.disconnect();
  loadStudio();
}, { rootMargin: '180px' });
studioObserver.observe(colorSection);

function updatePurchasePrice() {
  const id = selected();
  const pack = packs.get(id);
  const total = orderLineTotal({ pack: id, count: quantity, shade });
  const tintTotal = tintCharge(shade, quantity);
  price.textContent = formatPrice(total);
  originalPrice.hidden = pack.price === pack.listPrice;
  listPrice.textContent = formatPrice(pack.listPrice * quantity + tintTotal);
  paintSubtotal.textContent = formatPrice(total - tintTotal);
  purchaseTintSubtotal.textContent = formatPrice(tintTotal);
}

function updateQuantity() {
  quantityOutput.textContent = quantity;
  decrement.disabled = quantity === 1;
  increment.disabled = quantity === 99;
  updatePurchasePrice();
}

for (const button of [decrement, increment]) {
  button.addEventListener('click', () => {
    quantity += Number(button.dataset.ampStep);
    updateQuantity();
  });
}

function updateSelection() {
  const packId = selected();
  const pack = packs.get(packId);
  productArticle.textContent = pack.article ? `Арт. ${pack.article}` : `Код товара ${pack.offer}`;
  offerUrl.searchParams.set('oid', pack.offer);
  stockLink.href = offerUrl.href;
  saveLocal(packKey, packId);
  updatePurchasePrice();
  updateCoverage();
}

buy.addEventListener('change', updateSelection);
calculator.addEventListener('input', event => {
  if (event.target.name !== 'coverage-base') updateCoverage();
});
window.addEventListener('pageshow', updateSelection);

const photo = document.querySelector('#amp-photo');
const views = [...document.querySelectorAll('[data-amp-view]')];
const galleryStatus = document.querySelector('[data-amp-gallery-status]');
const packSlide = photo.firstElementChild;
const previousPhoto = document.querySelector('[data-amp-gallery-prev]');
const nextPhoto = document.querySelector('[data-amp-gallery-next]');
const reduceGalleryMotion = matchMedia('(prefers-reduced-motion: reduce)');
let activeSlide = packSlide;
const photoSlides = new Map([['pack', activeSlide]]);
let fadingSlide;
let galleryFade;
let photoIndex = 0;
let requestedPhoto = 0;
let photoRequest = 0;

function updatePhotoControls() {
  previousPhoto.setAttribute('aria-disabled', String(requestedPhoto === 0));
  nextPhoto.setAttribute('aria-disabled', String(requestedPhoto === views.length - 1));
  views.forEach((view, index) => view.setAttribute('aria-pressed', String(index === requestedPhoto)));
}

function showGallerySlide(slide, animate) {
  if (slide === activeSlide) return;
  galleryFade?.cancel();
  if (fadingSlide) fadingSlide.hidden = true;

  const outgoing = activeSlide;
  const swapPack = outgoing === packSlide || slide === packSlide;
  outgoing.setAttribute('aria-hidden', 'true');
  photo.append(slide);
  slide.hidden = false;
  slide.removeAttribute('aria-hidden');
  activeSlide = slide;

  if (!animate || reduceGalleryMotion.matches) {
    outgoing.hidden = true;
    fadingSlide = null;
    galleryFade = null;
    return;
  }
  if (swapPack) outgoing.hidden = true;
  fadingSlide = swapPack ? null : outgoing;
  const fade = slide.animate([{ opacity: swapPack ? .94 : 0 }, { opacity: 1 }], { duration: 220, easing: 'cubic-bezier(.23,1,.32,1)' });
  galleryFade = fade;
  fade.onfinish = () => {
    if (galleryFade !== fade) return;
    outgoing.hidden = true;
    fadingSlide = null;
    galleryFade = null;
  };
}

async function showPhoto(index, animate) {
  if (index < 0 || index >= views.length || index === requestedPhoto) return;
  const request = ++photoRequest;
  requestedPhoto = index;
  updatePhotoControls();
  const button = views[index];
  const { ampView, picture } = button.dataset;
  const description = button.getAttribute('aria-label');
  let slide = photoSlides.get(ampView);
  if (!slide) {
    photo.setAttribute('aria-busy', 'true');
    slide = new Image();
    slide.className = 'amp-gallery-slide amp-gallery-photo';
    slide.src = picture;
    slide.alt = description;
    try { await slide.decode(); }
    catch {
      if (request === photoRequest) {
        photo.removeAttribute('aria-busy');
        galleryStatus.textContent = 'Фото не загрузилось. Выберите его ещё раз.';
        requestedPhoto = photoIndex;
        updatePhotoControls();
      }
      return;
    }
    if (request !== photoRequest) return;
    photoSlides.set(ampView, slide);
  }
  photo.removeAttribute('aria-busy');
  photo.dataset.view = ampView;
  showGallerySlide(slide, animate);
  galleryStatus.textContent = description;
  photoIndex = index;
}

for (const [index, button] of views.entries()) button.addEventListener('click', event => showPhoto(index, event.detail > 0));
previousPhoto.addEventListener('click', event => showPhoto(requestedPhoto - 1, event.detail > 0));
nextPhoto.addEventListener('click', event => showPhoto(requestedPhoto + 1, event.detail > 0));
let galleryTouch;
photo.addEventListener('pointerdown', event => {
  if (event.pointerType === 'touch' && event.isPrimary) {
    galleryTouch = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }
}, { passive: true });
photo.addEventListener('pointerup', event => {
  if (event.pointerId !== galleryTouch?.id) return;
  const horizontal = event.clientX - galleryTouch.x;
  const vertical = event.clientY - galleryTouch.y;
  galleryTouch = null;
  if (Math.abs(horizontal) >= 44 && Math.abs(horizontal) > Math.abs(vertical) * 1.4) {
    showPhoto(requestedPhoto + (horizontal < 0 ? 1 : -1), true);
  }
}, { passive: true });
photo.addEventListener('pointercancel', event => {
  if (event.pointerId === galleryTouch?.id) galleryTouch = null;
});
document.querySelector('.amp-gallery-strip').addEventListener('keydown', event => {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
  event.preventDefault();
  showPhoto(requestedPhoto + (event.key === 'ArrowLeft' ? -1 : 1), false);
});

const cart = document.querySelector('#preview-cart');
const list = cart.querySelector('[data-amp-cart-lines]');
const empty = cart.querySelector('[data-amp-cart-empty]');
const total = cart.querySelector('[data-amp-cart-total]');
const cartTintTotal = cart.querySelector('[data-amp-cart-tint-total]');
const countBadge = document.querySelector('[data-amp-cart-count]');
const cartButton = document.querySelector('.amp-cart-trigger');
const storageKey = 'caparol-market-amphibolin-cart';
const lineKey = (pack, tint, tintBase) => `${tintBase || ''}|${pack}|${tint?.name || ''}`;

function readBasket() {
  const saved = readLocal(storageKey);
  if (saved === undefined) return undefined;
  // Earlier cards stored a count per pack without a colour.
  const lines = Array.isArray(saved) ? saved : Object.entries(saved || {}).map(([pack, count]) => ({ pack, count }));
  const result = new Map();
  for (const line of lines) {
    const pack = cartPacks.get(line?.pack);
    if (!pack || !Number.isSafeInteger(line.count) || line.count < 1) continue;
    const tint = pack.base ? parseShade(line.shade) : null;
    if (pack.base && line.shade && !tint) continue;
    const tintBase = line.base && pack.base === line.base ? line.base : null;
    result.set(lineKey(line.pack, tint, tintBase), { pack: line.pack, count: line.count, shade: tint, base: tintBase });
  }
  return result;
}

let basket = readBasket() || new Map();
let basketInMemory = false;

function refreshBasket() {
  if (!basketInMemory) basket = readBasket() || basket;
}

function renderBasket() {
  list.replaceChildren();
  let subtotal = 0;
  let tintSubtotal = 0;
  let items = 0;
  for (const [key, item] of basket) {
    const { count, shade: tint } = item;
    const pack = cartPacks.get(item.pack);
    const lineTotal = orderLineTotal(item);
    const lineTint = tintCharge(tint, count);
    subtotal += lineTotal;
    tintSubtotal += lineTint;
    items += count;
    const line = document.createElement('li');
    const mainRow = document.createElement('div');
    const actionsRow = document.createElement('div');
    const detail = document.createElement('div');
    const label = document.createElement('strong');
    const amount = document.createElement('span');
    const amountPrice = document.createElement('small');
    const remove = document.createElement('button');
    label.textContent = `${pack.name || 'Amphibolin'}, ${pack.label}`;
    const description = [label.textContent];
    detail.append(label);
    if (tint) {
      const shadeInfo = document.createElement('small');
      const swatch = document.createElement('span');
      shadeInfo.className = 'amp-shade amp-muted';
      swatch.className = 'amp-swatch';
      swatch.style.setProperty('--amp-swatch', tint.rgb);
      shadeInfo.append(swatch, tint.name);
      detail.append(shadeInfo);
    }
    amount.textContent = formatPrice(lineTotal);
    amountPrice.className = 'amp-muted';
    amountPrice.textContent = `${count} × ${formatPrice(pack.price)}`;
    remove.type = 'button';
    remove.dataset.ampRemove = key;
    remove.textContent = 'Убрать';
    if (pack.base) {
      const baseInfo = document.createElement('small');
      baseInfo.className = 'amp-muted';
      baseInfo.textContent = item.base ? `База ${item.base}` : 'База не указана';
      detail.append(baseInfo);
      description.push(baseInfo.textContent);
    }
    if (lineTint) {
      const tintInfo = document.createElement('small');
      tintInfo.className = 'amp-cart-tint-line amp-muted';
      tintInfo.textContent = `Колеровка · ${count} × ${formatPrice(tintPrice)}`;
      detail.append(tintInfo);
    }
    if (tint) description.push(tint.name);
    remove.setAttribute('aria-label', `Убрать ${description.join(', ')}`);
    mainRow.className = 'amp-cart-line-row';
    mainRow.append(detail, amount);
    actionsRow.className = 'amp-cart-line-row';
    actionsRow.append(amountPrice, remove);
    line.append(mainRow, actionsRow);
    list.append(line);
  }
  empty.hidden = items > 0;
  cartTintTotal.hidden = !tintSubtotal;
  cartTintTotal.textContent = tintSubtotal ? `В том числе колеровка ${formatPrice(tintSubtotal)}` : '';
  total.hidden = items === 0;
  total.textContent = `Итого ${formatPrice(subtotal)}`;
  countBadge.hidden = items === 0;
  countBadge.textContent = items;
  cartButton.setAttribute('aria-label', items ? `Корзина, ${items} ${packLabel(items)}` : 'Корзина');
}

function updateBasket() {
  basketInMemory = !saveLocal(storageKey, [...basket.values()]);
  renderBasket();
}

function addBasketItems(items) {
  if (cart.open) return true;
  refreshBasket();
  const next = new Map(basket);
  for (const { pack, count } of items) {
    const key = lineKey(pack, shade, base);
    const combined = (next.get(key)?.count || 0) + count;
    next.set(key, { pack, count: combined, shade, base });
  }
  const subtotal = [...next.values()].reduce((sum, item) => sum + orderLineTotal(item), 0);
  if (!Number.isSafeInteger(subtotal)) return false;
  basket = next;
  updateBasket();
  cart.showModal();
  return true;
}

buy.addEventListener('submit', event => {
  event.preventDefault();
  addBasketItems([{ pack: selected(), count: quantity }]);
});

coverageBuy.addEventListener('click', () => {
  const mix = updateCoverage();
  if (mix && !addBasketItems(mix.items)) {
    coverageOrderStatus.textContent = 'Объём комплекта слишком большой. Уменьшите его в расчёте.';
  }
});

list.addEventListener('click', event => {
  const button = event.target.closest('[data-amp-remove]');
  if (!button) return;
  refreshBasket();
  basket.delete(button.dataset.ampRemove);
  updateBasket();
  (list.querySelector('button') || cart.querySelector('[data-amp-cart-continue]')).focus();
});

function restoreBasket() {
  refreshBasket();
  renderBasket();
}

window.addEventListener('pageshow', restoreBasket);
window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) restoreBasket();
});

function mountReviewExamples() {
  const examples = [
    ['Марина', 5, 'Красили спальню в тёплый белый. Вечером при лампах цвет получился мягче, чем на веере. Хорошо, что сначала сделали выкрас.'],
    ['Алексей', 4, 'Брал для прихожей. На старой краске остались места, которые пришлось дополнительно зачистить. После подготовки цвет лёг ровно.'],
    ['Наталья', 5, 'На кухне закрасили серую стену бежевым. Второй слой выровнял тон, и при боковом свете полос от валика не видно.'],
    ['Денис', 4, 'Красил давно оштукатуренный гараж. На гладких участках расход предсказуемый, а на шероховатых краски ушло больше, чем прикидывал.'],
    ['Ирина', 5, 'Брали для коридора, где стены часто задевают сумками. Покрытие получилось ровное, оттенок спокойный даже при ярком верхнем свете.'],
    ['Юрий', 5, 'Освежили фасад со двора. Я заранее сделал маленький участок у водостока и посмотрел на него в солнечную и пасмурную погоду.'],
    ['Екатерина', 4, 'Для гостиной выбирали между двумя близкими серыми. На стене разница оказалась заметнее. В следующий раз сразу возьму образцы обоих.'],
    ['Павел', 5, 'Купил маленькую фасовку для откосов. Валиком было удобно подойти к углам, кистью докрасил только рядом с рамами.'],
    ['Анна', 5, 'Красили стены в детской. На небольшой пробе оттенок казался ярким, на всей стене получился спокойнее. Результат устроил.'],
    ['Владимир', 4, 'На лоджии пришлось дольше заняться стыками и шпаклёвкой. После подготовки материал лёг одинаково на основной стене и в углах.'],
    ['Светлана', 5, 'Обновили стену у обеденного стола. При дневном свете она почти белая, под тёплой лампой виден выбранный оттенок.'],
    ['Михаил', 4, 'На рельефной стене пригодился валик с ворсом подлиннее. С коротким первое время оставались светлые точки в углублениях.'],
    ['Ольга', 5, 'Покрасили сначала одну стену в кабинете. Понравилось, как она выглядит в рассеянном свете. Потом взяли ту же фасовку на остальную комнату.'],
    ['Роман', 3, 'Планировал закрыть тёмный цвет за один вечер. На пробе он всё ещё просвечивал, поэтому разбил работу на два дня.'],
    ['Дарья', 5, 'Выбирали краску для входной зоны. Выкрас смотрели рядом с дверью и напольной плиткой, так оказалось проще подобрать оттенок.'],
    ['Илья', 4, 'Взял краску на часть фасада. Участки старой штукатурки впитывали по-разному, поэтому сначала подготовил стену и только потом оценил расход.'],
    ['Вера', 5, 'Красили стены в коридоре и откосы в один цвет. На дневном свету переходов по оттенку между ними не заметила.']
  ];
  const toggle = document.querySelector('.amp-reviews-more');
  const panel = document.getElementById(toggle.getAttribute('aria-controls'));
  const list = panel.querySelector('[data-amp-review-examples]');
  const template = document.getElementById('amp-review-example-template');

  toggle.addEventListener('click', () => {
    const expanded = panel.hidden;
    if (expanded && !list.firstElementChild) {
      const cards = document.createDocumentFragment();
      for (const [author, score, comment] of examples) {
        const card = template.content.cloneNode(true);
        card.querySelector('h4').textContent = author;
        card.querySelector('[data-amp-example-rating]').textContent = score;
        card.querySelector('p').textContent = comment;
        cards.append(card);
      }
      list.append(cards);
    }
    panel.hidden = !expanded;
    toggle.setAttribute('aria-expanded', String(expanded));
    toggle.textContent = expanded ? 'Свернуть отзывы' : 'Ещё отзывы';
  });
  toggle.hidden = false;
}

function mountProductReviews() {
  const key = 'caparol-market-amphibolin-review';
  const dialog = document.querySelector('#amp-review-dialog');
  const form = dialog.querySelector('[data-amp-review-form]');
  const { author, comment, rating } = form.elements;
  const trigger = document.querySelector('[data-open="amp-review-dialog"]');
  const ownReview = document.querySelector('[data-amp-own-review]');
  const ownName = ownReview.querySelector('[data-amp-own-name]');
  const ownRating = ownReview.querySelector('[data-amp-own-rating]');
  const ownText = ownReview.querySelector('[data-amp-own-text]');
  const feedback = document.querySelector('[data-amp-review-feedback]');
  const error = form.querySelector('[data-amp-review-error]');

  function readReview() {
    const saved = readLocal(key);
    if (typeof saved?.author !== 'string' || typeof saved.comment !== 'string') return null;
    if (!saved.author.trim() || saved.author.length > 60 || !saved.comment.trim() || saved.comment.length > 1000) return null;
    if (!Number.isInteger(saved.rating) || saved.rating < 1 || saved.rating > 5) return null;
    return saved;
  }

  function renderReview() {
    const saved = readReview();
    ownReview.hidden = !saved;
    trigger.textContent = saved ? 'Изменить отзыв' : 'Оставить отзыв';
    ownName.textContent = saved?.author || '';
    ownRating.textContent = saved?.rating || '';
    ownText.textContent = saved?.comment || '';
  }

  trigger.addEventListener('click', () => {
    const saved = readReview();
    form.reset();
    author.value = saved?.author || '';
    comment.value = saved?.comment || '';
    if (saved) rating.value = String(saved.rating);
    author.setCustomValidity('');
    comment.setCustomValidity('');
    error.textContent = '';
  });

  for (const field of [author, comment]) field.addEventListener('input', () => field.setCustomValidity(''));

  form.addEventListener('submit', event => {
    event.preventDefault();
    const review = { author: author.value.trim(), comment: comment.value.trim(), rating: Number(rating.value) };
    if (!review.author) author.setCustomValidity('Введите имя.');
    if (!review.comment) comment.setCustomValidity('Расскажите о своём опыте.');
    if (!form.reportValidity()) return;
    if (!saveLocal(key, review)) {
      error.textContent = 'Не удалось сохранить отзыв в браузере.';
      return;
    }
    renderReview();
    dialog.close();
    feedback.textContent = 'Ваш отзыв сохранён.';
  });

  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) renderReview();
  });
  window.addEventListener('pageshow', renderReview);
  renderReview();
}

setBase(base);
updateQuantity();
renderBasket();
mountProductReviews();
mountReviewExamples();
