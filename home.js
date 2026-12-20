const documentRoot = document.documentElement;
documentRoot.toggleAttribute('data-touch-input', matchMedia('(pointer: coarse)').matches);
document.addEventListener('pointerdown', event => {
  documentRoot.toggleAttribute('data-touch-input', event.pointerType === 'touch' || event.pointerType === 'pen');
}, { capture: true, passive: true });
document.addEventListener('keydown', event => {
  if (event.key === 'Tab' || event.key.startsWith('Arrow')) documentRoot.removeAttribute('data-touch-input');
}, true);

function initShowcase(gallery) {
  const controls = gallery.querySelector('[data-controls]');
  const stage = gallery.querySelector('[data-stage]');
  const slideStatus = gallery.querySelector('[data-slide-status]');
  const slides = Array.from(gallery.querySelectorAll('[data-slide]'));
  const topics = Array.from(controls.querySelectorAll('[data-select]'));
  const compactShowcase = matchMedia('(max-width: 700px)');
  let slideIndex = 0;
  let requestId = 0;
  const resources = new Map();
  slides[0].classList.add('loaded');
  function prepareSlide(index) {
    if (resources.has(index)) return resources.get(index);
    const slide = slides[index];
    slide.classList.add('loaded');
    const images = [...slide.querySelectorAll('[data-src]')];
    for (const img of images) {
      if (img.dataset.srcset) {
        img.sizes = img.dataset.sizes;
        img.srcset = img.dataset.srcset;
      }
      img.src = img.dataset.src;
    }
    const ready = Promise.allSettled(images.map(img => img.decode()));
    resources.set(index, ready);
    return ready;
  }
  topics.forEach((button,i) => {
    for (const type of ['pointerenter','focus','touchstart']) {
      button.addEventListener(type, () => prepareSlide(i), {passive:true,once:true});
    }
  });
  // Keep the text and buttons on a common baseline, including after a font swap.
  const captions = slides.map(slide=>slide.querySelector('.hero__copy p'));
  function alignCaptions() {
    gallery.style.removeProperty('--caption-height');
    gallery.style.setProperty('--caption-height',Math.max(...captions.map(c=>c.getBoundingClientRect().height))+'px');
  }
  new ResizeObserver(alignCaptions).observe(gallery);
  document.fonts.ready.then(alignCaptions);
  function selectTopic(index) {
    topics.forEach((topic, position) => topic.setAttribute('aria-pressed', String(position === index)));
  }
  async function showSlide(index) {
    const ticket = ++requestId;
    const useCompactLayout = compactShowcase.matches;
    slideIndex = (index + slides.length) % slides.length;
    if (useCompactLayout) {
      selectTopic(slideIndex);
      stage.setAttribute('aria-busy', 'true');
      slideStatus.textContent = 'Загружается слайд «' + topics[slideIndex].textContent + '».';
    }
    const images = await prepareSlide(slideIndex);
    if (ticket !== requestId) return;
    stage.removeAttribute('aria-busy');
    if (images.some(image => image.status === 'rejected')) {
      resources.delete(slideIndex);
      slideIndex = slides.findIndex(slide => !slide.inert);
      selectTopic(slideIndex);
      slideStatus.textContent = 'Не удалось загрузить слайд. Попробуйте ещё раз.';
      return;
    }
    slides.forEach((slide, position) => {
      const active = position === slideIndex;
      slide.inert = !active;
      slide.setAttribute('aria-hidden', String(!active));
    });
    selectTopic(slideIndex);
    slideStatus.textContent = 'Слайд ' + (slideIndex + 1) + ' из ' + slides.length + '. ' + topics[slideIndex].textContent;
  }
  controls.hidden = false;
  controls.addEventListener('click', event => {
    const choice = event.target.closest('[data-select]');
    if (choice) showSlide(Number(choice.dataset.select));
  });
  controls.addEventListener('keydown', event => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) return;
    event.preventDefault();
    showSlide(slideIndex + step);
    topics[slideIndex].focus({ preventScroll: true });
  });
  let swipeStart = null;
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType === 'touch' && event.isPrimary) {
      swipeStart = { x: event.clientX, y: event.clientY };
    }
  });
  stage.addEventListener('pointerup', event => {
    if (!swipeStart || event.pointerType !== 'touch' || !event.isPrimary) return;
    const dx = event.clientX - swipeStart.x;
    const dy = event.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.5) showSlide(slideIndex + (dx < 0 ? 1 : -1));
  });
  stage.addEventListener('pointercancel', () => { swipeStart = null; });
}

const gallery = document.querySelector('[data-showcase]');
if (gallery) initShowcase(gallery);

const reviewsToggle = document.querySelector('[data-reviews-toggle]');
if (reviewsToggle) {
  const extraReviews = document.getElementById(reviewsToggle.getAttribute('aria-controls'));
  const mobileReviews = matchMedia('(max-width: 700px)');
  function syncReviewFocus() {
    extraReviews.inert = mobileReviews.matches && reviewsToggle.getAttribute('aria-expanded') === 'false';
  }

  reviewsToggle.addEventListener('click', () => {
    const expanded = reviewsToggle.getAttribute('aria-expanded') === 'true';
    reviewsToggle.setAttribute('aria-expanded', String(!expanded));
    reviewsToggle.textContent = expanded ? 'Все отзывы' : 'Свернуть отзывы';
    syncReviewFocus();
  });
  mobileReviews.addEventListener('change', syncReviewFocus);
  syncReviewFocus();
  reviewsToggle.hidden = false;
}

const search = document.querySelector('.search');
const query = search.querySelector('[name="q"]');
const list = search.querySelector('.results');
const terms = [
  ...Array.from(document.querySelectorAll('.product'), product => ({
    link: product.querySelector('h3 a'),
    img: product.querySelector('img'),
    text: product.querySelector('p').textContent
  })),
  ...Array.from(document.querySelectorAll('#catalog nav a'), link => ({ link, text: '' }))
];
const amphibolinLink = document.createElement('a');
amphibolinLink.href = './amphibolin.html';
amphibolinLink.textContent = 'Caparol Amphibolin';
let current = -1;
function hideMatches() {
  current = -1;
  list.hidden = true;
  query.setAttribute('aria-expanded', 'false');
  query.removeAttribute('aria-activedescendant');
}
function showMatches() {
  hideMatches();
  list.replaceChildren();
  const q = query.value.trim().toLowerCase().replace(/^(caparol|капарол)\s*/, '')
    .replace(/капасилан|капа силан/,'capasilan').replace(/индеко/,'indeko')
    .replace(/самтекс|замтекс/,'samtex').replace(/премиум\s*клин/,'premiumclean');
  const matches = terms.filter(({ link, text }) => (link.textContent + ' ' + text).toLowerCase().includes(q));
  if (q && 'amphibolin амфиболин'.includes(q)) {
    const img = document.createElement('img');
    img.src = 'assets/product-amphibolin-thumb.webp';
    img.alt = '';
    matches.unshift({ link: amphibolinLink, img });
  }
  matches.slice(0, 4).forEach(({link, img}, index) => {
    const option = link.cloneNode(true);
    option.setAttribute('role', 'option');
    option.id = 'suggestion-' + index;
    option.tabIndex = -1;
    if (img) {
      const photo = img.cloneNode();
      photo.width = photo.height = 42;
      option.prepend(photo);
    }
    list.append(option);
  });
  if (matches.length) {
    list.hidden = false;
    query.setAttribute('aria-expanded', 'true');
  }
}
query.addEventListener('focus', showMatches);
query.addEventListener('input', showMatches);
query.addEventListener('click', () => { if (list.hidden) showMatches(); });
query.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !list.hidden) {
    event.preventDefault();
    hideMatches();
  }
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  if (list.hidden) showMatches();
  const size = list.children.length;
  if (!size) return;
  current = current < 0 && step < 0 ? size - 1 : (current + step + size) % size;
  Array.from(list.children).forEach((option, i) => option.setAttribute('aria-selected', String(i === current)));
  query.setAttribute('aria-activedescendant', list.children[current].id);
});
list.addEventListener('mousedown', event => event.preventDefault());
document.addEventListener('pointerdown', event => { if (!search.contains(event.target)) hideMatches(); });
search.addEventListener('focusout', event => {
  if (!search.contains(event.relatedTarget)) hideMatches();
});
search.addEventListener('submit', event => {
  if (current >= 0) {
    event.preventDefault();
    list.children[current].click();
  } else if (!query.value.trim()) {
    event.preventDefault();
    query.focus();
    showMatches();
    return;
  }
  hideMatches();
});
const headerIcons = document.querySelectorAll('.masthead :is(.burger,.mobile-controls .icon-link,.basket)');
for (const control of headerIcons) {
  control.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.button === 0) control.setAttribute('data-header-pressed', '');
  });
  const release = event => {
    if (event.isPrimary) control.removeAttribute('data-header-pressed');
  };
  control.addEventListener('pointerup', release);
  control.addEventListener('pointercancel', release);
  control.addEventListener('pointerleave', release);
  control.addEventListener('lostpointercapture', release);
}

const menuDrawer = document.getElementById('menu');
if (menuDrawer) {
  matchMedia('(max-width: 850px)').addEventListener('change', event => {
    if (!event.matches && menuDrawer.open) menuDrawer.close();
  });
}

const messengerDialog = document.getElementById('messenger');
if (messengerDialog) {
  const messageInput = messengerDialog.querySelector('#messenger-text');
  const messagePreview = messengerDialog.querySelector('#messenger-preview');
  const previewText = messagePreview.querySelector('[data-messenger-message]');
  function updateMessagePreview() {
    previewText.textContent = messageInput.value.trim() || 'Сообщение можно дописать в чате.';
  }
  messageInput.addEventListener('input', () => {
    if (!messagePreview.hidden) updateMessagePreview();
  });
  messengerDialog.querySelector('[data-messenger-preview]').addEventListener('click', event => {
    event.preventDefault();
    updateMessagePreview();
    messagePreview.hidden = false;
    messagePreview.scrollIntoView({ block: 'nearest' });
  });
  messengerDialog.addEventListener('close', () => {
    messagePreview.hidden = true;
  });
}

document.addEventListener('click', async event => {
  if (event.defaultPrevented) return;
  const trigger = event.target.closest('[data-open]');
  if (trigger) {
    const dialog = document.getElementById(trigger.dataset.open);
    if (typeof dialog?.showModal === 'function') {
      event.preventDefault();
      if (menuDrawer?.open && menuDrawer.contains(trigger) && dialog !== menuDrawer) {
        menuDrawer.setAttribute('data-dialog-handoff', '');
        menuDrawer.close();
        await Promise.allSettled(menuDrawer.getAnimations().map(animation => animation.finished));
        menuDrawer.removeAttribute('data-dialog-handoff');
        if (document.querySelector('dialog[open]')) return;
      }
      if (!dialog.open) dialog.showModal();
    }
    return;
  }
  const dialog = event.target.closest('dialog');
  if (!dialog?.open) return;
  const box = dialog.getBoundingClientRect();
  const outside = event.clientX < box.left || event.clientX > box.right || event.clientY < box.top || event.clientY > box.bottom;
  if ((event.target === dialog && outside) || event.target.closest('a[href^="#"]')) dialog.close();
});
