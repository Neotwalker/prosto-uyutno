/* Phone mask adapted from the MA frontend: +_ (___) ___ __-__. */
const phoneMaskPattern = '+_ (___) ___ __-__';
const phoneMaxDigits = 11;
const phoneDigits = (value = '') => String(value).replace(/\D/g, '');
function formatPhoneDigits(value) {
  const digits = phoneDigits(value).slice(0, phoneMaxDigits);
  let index = 0;
  let pending = '';
  let formatted = '';
  for (const char of phoneMaskPattern) {
    if (char === '_') {
      if (index >= digits.length) break;
      formatted += pending + digits[index++];
      pending = '';
    } else pending += char;
  }
  return formatted;
}
function phoneCaretPosition(value, count) {
  if (!count) return 0;
  for (let i = 0; i < value.length; i++) {
    if (/\d/.test(value[i]) && --count === 0) return i + 1;
  }
  return value.length;
}
function initPhoneMask(input, onInput = () => {}) {
  const applyMask = () => {
    const cursor = input.selectionStart ?? input.value.length;
    const count = phoneDigits(input.value.slice(0, cursor)).length;
    const value = formatPhoneDigits(input.value);
    input.value = value;
    if (document.activeElement === input) {
      const position = phoneCaretPosition(value, Math.min(count, phoneMaxDigits));
      input.setSelectionRange(position, position);
    }
  };
  input.addEventListener('beforeinput', (event) => {
    // Delete a digit rather than a separator when editing in the middle.
    if (!['deleteContentBackward', 'deleteContentForward'].includes(event.inputType)) return;
    const start = input.selectionStart;
    const end = input.selectionEnd;
    if (start !== end || start === null) return;
    const backward = event.inputType === 'deleteContentBackward';
    const adjacent = backward ? start - 1 : start;
    if (adjacent < 0 || adjacent >= input.value.length || /\d/.test(input.value[adjacent])) return;
    let target = adjacent;
    while (target >= 0 && target < input.value.length && !/\d/.test(input.value[target])) target += backward ? -1 : 1;
    if (target < 0 || target >= input.value.length) return;
    event.preventDefault();
    input.setRangeText('', target, target + 1, 'end');
    applyMask();
    onInput();
  });
  input.addEventListener('input', () => { applyMask(); onInput(); });
  input.addEventListener('change', () => { applyMask(); onInput(); });
  return applyMask;
}

const modal = document.querySelector('[data-modal]');
const messages = {
  assistant: ['ИИ-помощник', 'В полной версии сайта помощник сможет ответить на вопросы о мебели, материалах, комплектации и заказах. Сейчас это демонстрация интерфейса — ИИ-сервис ещё не подключён.'],
  ready: ['Стоимость готового решения', 'Каталог и цены формируются. Для уточнения состава комплекта и стоимости свяжитесь с фабрикой: +7 (991) 588-37-62.'],
  callback: ['Обсудить ваш проект', 'В будущем здесь будет форма обратного звонка. Контакт фабрики: +7 (991) 588-37-62.'],
  favorites: ['Избранное', 'В полной версии здесь будут сохранённые модели и коллекции.'],
  account: ['Личный кабинет', 'Предусмотрены отдельные сценарии для покупателей и дилеров. Авторизация пока не подключена.'],
  cart: ['Корзина', 'Корзина в демонстрационной версии не принимает заказы.'],
  dealers: ['Для бизнеса и дилеров', 'Индивидуальные решения для отелей, офисов и партнёров. В полной версии предусмотрен вход для дилеров и работа с проектами.']
};
let previousFocus = null;
let mobileMenuController = null;
if (modal) {
  const form = modal.querySelector('[data-request-form]');
  const info = modal.querySelector('[data-dialog-info]');
  form.querySelector('[data-policy-placeholder]')?.addEventListener('click', (event) => event.preventDefault());
  const phone = form.elements.phone;
  const name = form.elements.name;
  const titleNode = modal.querySelector('#dialog-title');
  const textNode = modal.querySelector('[data-dialog-text]');
  const requestTypes = new Set(['callback', 'ready', 'dealers']);
  const validatePhone = () => {
    const value = phone.value.trim();
    phone.setCustomValidity(!value || phoneDigits(value).length === phoneMaxDigits ? '' : 'Введите номер телефона полностью (11 цифр).');
  };
  const validateName = () => name.setCustomValidity(name.value && !name.value.trim() ? 'Укажите ваше имя.' : '');
  const applyPhoneMask = initPhoneMask(phone, validatePhone);
  name.addEventListener('input', validateName);
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    applyPhoneMask();
    validatePhone();
    validateName();
    if (!form.reportValidity()) return;
    // Demo only: never transmit, persist or log personal data.
    form.reset();
    modal.close();
    showToast('Форма заполнена', 'Проверка пройдена. В дизайн-концепции заявка не отправлена.', 'info');
  });
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-dialog]');
    if (!trigger || trigger.dataset.dialog === 'account' || !messages[trigger.dataset.dialog] || modal.open) return;
    const type = trigger.dataset.dialog;
    const [title, text] = messages[type];
    const collection = trigger.dataset.readyTitle;
    const isRequest = requestTypes.has(type);
    const isCallback = type === 'callback' && (trigger.dataset.requestKind === 'callback' || /звонок/i.test(trigger.textContent));
    form.reset();
    phone.setCustomValidity('');
    name.setCustomValidity('');
    form.hidden = !isRequest;
    info.hidden = isRequest;
    modal.classList.toggle('dialog--request', isRequest);
    const requestTitle = type === 'ready' ? (collection ? `Комплект: ${collection}` : 'Узнать стоимость') : type === 'dealers' ? 'Обсудить сотрудничество' : isCallback ? 'Заказать звонок' : 'Обсудить ваш проект';
    titleNode.textContent = isRequest ? requestTitle : title;
    textNode.textContent = isRequest ? (type === 'ready' ? 'Оставьте контакты и пожелания по комплектации мебели.' : type === 'dealers' ? 'Расскажите о вашей компании и интересующем формате сотрудничества.' : 'Оставьте ваши контакты для обсуждения деталей.') : text;
    const commentField = form.querySelector('[data-request-comment]');
    if (commentField) { commentField.hidden = isCallback; commentField.querySelector('textarea').disabled = isCallback; }
    if (trigger.hasAttribute('data-planner-request')) {
      titleNode.textContent = 'Обсудить расчёт';
      textNode.textContent = 'Оставьте контакты и уточните пожелания к выбранной конфигурации.';
      if (commentField) commentField.querySelector('textarea').value = trigger.dataset.plannerSummary || '';
    }
    form.querySelector('[data-request-submit]').textContent = isCallback ? 'Заказать звонок' : 'Оставить заявку';
    if (mobileMenuController?.contains(trigger)) {
      previousFocus = mobileMenuController.trigger;
      mobileMenuController.close({ immediate: true, restoreFocus: false });
    } else {
      previousFocus = trigger;
    }
    modal.showModal();
    // Keep mobile keyboards closed until the user chooses a field.
    modal.querySelector('.dialog__close').focus({ preventScroll: true });
  });
  modal.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => modal.close()));
  modal.addEventListener('click', (event) => { if (event.target === modal) modal.close(); });
  modal.addEventListener('close', () => {
    if (modal.open) return;
    form.reset();
    phone.setCustomValidity('');
    name.setCustomValidity('');
    previousFocus?.focus({ preventScroll: true });
  });
}
function initCarousel(root) {
  const slides = [...root.querySelectorAll('[data-slide]')];
  const counter = root.querySelector('[data-current]');
  const caption = root.querySelector('[data-slide-caption]');
  const labels = ['Интерьер для дома', 'Кухня и гостиная', 'Коммерческий интерьер'];
  let current = 0;
  const show = (next) => {
    current = (next + slides.length) % slides.length;
    slides.forEach((slide, index) => {
      slide.classList.toggle('hero__slide--active', index === current);
      slide.setAttribute('aria-hidden', String(index !== current));
    });
    counter.textContent = String(current + 1).padStart(2, '0');
    caption.textContent = labels[current];
  };
  root.querySelector('[data-prev]').addEventListener('click', () => show(current - 1));
  root.querySelector('[data-next]').addEventListener('click', () => show(current + 1));
  root.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault();
    show(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
}
document.querySelectorAll('[data-carousel]').forEach(initCarousel);
function initMobileMenu() {
  const trigger = document.querySelector('[data-menu]');
  const drawer = document.querySelector('[data-mobile-menu]');
  const desktopNav = document.querySelector('#main-nav');
  const navContent = desktopNav?.querySelector('.site-header__bar-inner');
  const mobileContent = drawer?.querySelector('[data-menu-content]');
  const closeButton = drawer?.querySelector('[data-menu-close]');
  if (!trigger || !drawer || !desktopNav || !navContent || !mobileContent || !closeButton) return null;

  const media = matchMedia('(max-width: 1024px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const root = document.documentElement;
  let scrollPosition = 0;
  let locked = false;
  let closing = false;
  let closeTimer = 0;
  let restoreOnClose = true;

  const setExpanded = (expanded) => {
    trigger.setAttribute('aria-expanded', String(expanded));
    trigger.setAttribute('aria-label', expanded ? 'Закрыть меню' : 'Открыть меню');
  };
  const lockScroll = () => {
    scrollPosition = window.scrollY;
    root.style.setProperty('--mobile-menu-scroll', `${-scrollPosition}px`);
    root.classList.add('mobile-menu-lock');
    locked = true;
  };
  const unlockScroll = () => {
    if (!locked) return;
    root.classList.remove('mobile-menu-lock');
    root.style.removeProperty('--mobile-menu-scroll');
    window.scrollTo({ top: scrollPosition, behavior: 'instant' });
    locked = false;
  };
  const finishClose = () => {
    clearTimeout(closeTimer);
    closing = false;
    drawer.classList.remove('mobile-menu--closing');
    if (drawer.open) drawer.close();
    setExpanded(false);
    unlockScroll();
    if (restoreOnClose && media.matches) trigger.focus({ preventScroll: true });
  };
  const close = ({ immediate = false, restoreFocus = true } = {}) => {
    if (!drawer.open && !locked) return;
    restoreOnClose = restoreFocus;
    if (immediate || reducedMotion.matches || !media.matches) {
      finishClose();
      return;
    }
    if (closing) return;
    closing = true;
    drawer.classList.add('mobile-menu--closing');
    const duration = parseFloat(getComputedStyle(drawer).getPropertyValue('--menu-motion')) || 400;
    closeTimer = window.setTimeout(finishClose, duration + 80);
  };
  const open = () => {
    if (!media.matches || drawer.open) return;
    restoreOnClose = true;
    lockScroll();
    drawer.showModal();
    setExpanded(true);
    closeButton.focus({ preventScroll: true });
  };
  const syncLayout = () => {
    if (media.matches) {
      mobileContent.append(navContent);
    } else {
      close({ immediate: true, restoreFocus: false });
      desktopNav.append(navContent);
    }
  };

  trigger.addEventListener('click', open);
  closeButton.addEventListener('click', () => close());
  drawer.addEventListener('cancel', (event) => {
    event.preventDefault();
    close();
  });
  drawer.addEventListener('click', (event) => {
    if (event.target === drawer) {
      const rect = drawer.getBoundingClientRect();
      if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) close();
      return;
    }
    if (event.target.closest('a[href]')) close({ immediate: true, restoreFocus: false });
  });
  drawer.addEventListener('animationend', (event) => {
    if (event.target === drawer && event.animationName === 'mobile-menu-out' && closing) finishClose();
  });
  drawer.addEventListener('close', () => {
    if (drawer.open) return;
    clearTimeout(closeTimer);
    closing = false;
    drawer.classList.remove('mobile-menu--closing');
    setExpanded(false);
    unlockScroll();
  });
  media.addEventListener('change', syncLayout);
  syncLayout();

  return { trigger, close, contains: (element) => drawer.contains(element) };
}

mobileMenuController = initMobileMenu();

/* Reveal the navigation when the user reverses the vertical scroll direction. */
function initScrollHeader() {
  const header = document.querySelector('.site-header');
  const top = header?.querySelector('.site-header__top');
  const bar = header?.querySelector('.site-header__bar');
  if (!header || !top || !bar) return;

  const mobile = matchMedia('(max-width: 1024px)');
  const root = document.documentElement;
  const readY = () => Math.max(0, Math.min(window.scrollY, root.scrollHeight - root.clientHeight));
  const hiddenClass = 'site-header--scroll-hidden';
  let lastY = readY();
  let threshold = 0;
  let frame = 0;
  let wasLocked = false;

  const measure = () => {
    const compact = mobile.matches;
    const topHeight = top.getBoundingClientRect().height;
    const barHeight = bar.getBoundingClientRect().height;
    if (!topHeight || (!compact && !barHeight)) return;
    threshold = compact ? 0 : topHeight;
    header.style.setProperty('--header-sticky-top', `${-threshold}px`);
    root.style.setProperty('--header-hide-distance', `${compact ? topHeight : barHeight}px`);
    header.classList.add('site-header--scroll-ready');
    if (readY() <= threshold) header.classList.remove(hiddenClass);
  };
  const update = () => {
    frame = 0;
    if (root.classList.contains('mobile-menu-lock')) {
      wasLocked = true;
      return;
    }
    const y = readY();
    if (wasLocked) {
      wasLocked = false;
      lastY = y;
      header.classList.remove(hiddenClass);
      return;
    }
    if (y <= threshold) {
      header.classList.remove(hiddenClass);
      lastY = y;
      return;
    }
    const delta = y - lastY;
    // Accumulate small trackpad movements; ignore fractional scroll jitter.
    if (Math.abs(delta) < 6) return;
    header.classList.toggle(hiddenClass, delta > 0);
    lastY = y;
  };
  const schedule = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  measure();
  if (lastY > threshold) header.classList.add(hiddenClass);
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', measure, { passive: true });
  mobile.addEventListener('change', () => {
    measure();
    lastY = readY();
    header.classList.toggle(hiddenClass, lastY > threshold);
  });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(measure);
    observer.observe(top);
    observer.observe(bar);
  }
  // The existing menu temporarily fixes the body and restores its scroll position.
  document.querySelector('[data-mobile-menu]')?.addEventListener('close', () => {
    wasLocked = false;
    lastY = readY();
    header.classList.remove(hiddenClass);
  });
}

initScrollHeader();


function initCollectionCard(card) {
  const toggle = card.querySelector('[data-collection-toggle]');
  const panel = card.querySelector('[data-collection-panel]');
  const image = card.querySelector('[data-collection-image]');
  if (!toggle || !panel || !image) return;

  const setOpen = (open) => {
    card.classList.toggle('collection-card--open', open);
    toggle.setAttribute('aria-expanded', String(open));
    panel.setAttribute('aria-hidden', String(!open));
  };
  const isOpen = () => toggle.getAttribute('aria-expanded') === 'true';
  card.classList.add('collection-card--enhanced');
  setOpen(false);

  card.addEventListener('pointerenter', (event) => {
    if (event.pointerType === 'mouse') setOpen(true);
  });
  card.addEventListener('pointerleave', (event) => {
    if (event.pointerType === 'mouse') setOpen(false);
  });
  toggle.addEventListener('click', () => setOpen(!isOpen()));
  image.addEventListener('click', () => setOpen(!isOpen()));
  card.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && isOpen()) {
      event.stopPropagation();
      setOpen(false);
    }
  });
}

document.querySelectorAll('[data-collection]').forEach(initCollectionCard);

/* Play a single timed reveal as each section or card enters the viewport. */
function initReveals() {
  if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('motion-reveal');
      observer.unobserve(entry.target);
    });
  }, { threshold: 0 });

  document.querySelectorAll('[data-reveal]').forEach((element) => observer.observe(element));
}

initReveals();

/* Ready solutions: native touch scrolling, mouse drag, keyboard and arrow controls. */
function initReadyCarousel(root) {
  const track = root.querySelector('[data-ready-track]');
  const cards = [...root.querySelectorAll('[data-ready-card]')];
  const controls = root.querySelector('[data-ready-controls]');
  const prev = root.querySelector('[data-ready-prev]');
  const next = root.querySelector('[data-ready-next]');
  const counter = root.querySelector('[data-ready-counter]');
  if (!track || !cards.length || !controls || !prev || !next || !counter) return;

  const format = (n) => String(n).padStart(2, '0');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const maxScroll = () => Math.max(0, track.scrollWidth - track.clientWidth);
  const clampScroll = (value) => Math.max(0, Math.min(value, maxScroll()));
  const snapPoints = () => {
    const first = cards[0].getBoundingClientRect().left;
    const points = cards.map(card => clampScroll(card.getBoundingClientRect().left - first));
    return points.filter((point, index) => !index || point - points[index - 1] > 1);
  };
  const nearestIndex = (points, position) => points.reduce((best, point, index) =>
    Math.abs(point - position) < Math.abs(points[best] - position) ? index : best, 0);
  let frame = 0;
  let target = null;
  let animationFrame = 0;
  let drag = null;
  let suppressClick = false;

  const sync = () => {
    const rect = track.getBoundingClientRect();
    const visible = cards.map((card, index) => {
      const box = card.getBoundingClientRect();
      const overlap = Math.min(box.right, rect.right) - Math.max(box.left, rect.left);
      return overlap > box.width / 2 ? index + 1 : 0;
    }).filter(Boolean);
    const first = visible[0] || 1;
    const last = visible[visible.length - 1] || first;
    const label = `${format(first)}${first !== last ? '–' + format(last) : ''} / ${format(cards.length)}`;
    if (counter.textContent !== label) counter.textContent = label;
    const position = target ?? track.scrollLeft;
    prev.disabled = position <= 1;
    next.disabled = position >= maxScroll() - 1;
  };
  const schedule = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => { frame = 0; sync(); });
  };
  const settlingClass = 'ready-carousel__track--settling';
  const stopAnimation = () => {
    cancelAnimationFrame(animationFrame);
    animationFrame = 0;
    target = null;
    track.classList.remove(settlingClass);
    schedule();
  };
  const goTo = (position) => {
    cancelAnimationFrame(animationFrame);
    const from = track.scrollLeft;
    const destination = clampScroll(position);
    target = destination;
    // Keep snap disabled until the controlled animation reaches its destination.
    // Re-enabling it on pointerup would make the browser jump to a snap point.
    track.classList.add(settlingClass);
    const finish = () => {
      track.scrollTo({ left: destination, behavior: 'instant' });
      stopAnimation();
      sync();
    };
    if (reducedMotion.matches || Math.abs(destination - from) <= 1) {
      finish();
      return;
    }
    const duration = 420;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min(1, Math.max(0, (now - start) / duration));
      if (progress === 1) { finish(); return; }
      const eased = 1 - Math.pow(1 - progress, 3);
      track.scrollTo({ left: from + (destination - from) * eased, behavior: 'instant' });
      animationFrame = requestAnimationFrame(tick);
    };
    sync();
    animationFrame = requestAnimationFrame(tick);
  };
  const move = (direction) => {
    const points = snapPoints();
    const index = nearestIndex(points, target ?? track.scrollLeft);
    goTo(points[Math.max(0, Math.min(index + direction, points.length - 1))]);
  };
  const resetTarget = () => {
    stopAnimation();
  };
  prev.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('scroll', schedule, { passive: true });
  track.addEventListener('wheel', resetTarget, { passive: true });
  track.addEventListener('keydown', (event) => {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
    event.preventDefault();
    if (event.key === 'Home' || event.key === 'End') {
      goTo(event.key === 'Home' ? 0 : maxScroll());
    } else move(event.key === 'ArrowRight' ? 1 : -1);
  });

  // Mouse only: touch and trackpad keep their native scrolling behavior.
  const interactive = 'button, a, input, select, textarea, [contenteditable], [role="button"]';
  track.addEventListener('pointerdown', (event) => {
    suppressClick = false;
    if (event.pointerType !== 'mouse') { resetTarget(); return; }
    if (event.button !== 0 || !event.isPrimary || event.target.closest(interactive) || !maxScroll()) return;
    drag = { id: event.pointerId, x: event.clientX, y: event.clientY, start: track.scrollLeft, active: false };
  });
  window.addEventListener('pointermove', (event) => {
    if (!drag || drag.id !== event.pointerId) return;
    if (!(event.buttons & 1)) { finishDrag(event); return; }
    const dx = event.clientX - drag.x;
    if (!drag.active) {
      if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(event.clientY - drag.y)) return;
      track.classList.add('ready-carousel__track--dragging');
      resetTarget();
      drag.start = track.scrollLeft;
      drag.active = true;
      track.setPointerCapture(event.pointerId);
      window.getSelection()?.removeAllRanges();
    }
    event.preventDefault();
    track.scrollTo({ left: clampScroll(drag.start - dx), behavior: 'instant' });
    schedule();
  });
  function finishDrag(event, cancelled = false) {
    if (!drag || (event && drag.id !== event.pointerId)) return;
    const state = drag;
    drag = null;
    if (!state.active) return;
    const position = track.scrollLeft;
    const points = snapPoints();
    let index = nearestIndex(points, position);
    const displacement = position - state.start;
    const startIndex = nearestIndex(points, state.start);
    // A deliberate short swipe advances one card instead of snapping back.
    if (!cancelled && Math.abs(displacement) >= 48 && index === startIndex) {
      index = Math.max(0, Math.min(startIndex + Math.sign(displacement), points.length - 1));
    }
    suppressClick = true;
    // Transfer snap ownership to goTo before removing the dragging state.
    goTo(points[index]);
    track.classList.remove('ready-carousel__track--dragging');
    if (track.hasPointerCapture(state.id)) track.releasePointerCapture(state.id);
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', event => finishDrag(event, true));
  track.addEventListener('lostpointercapture', event => finishDrag(event, true));
  window.addEventListener('blur', () => finishDrag(null, true));
  track.addEventListener('dragstart', event => { if (event.target.closest('img')) event.preventDefault(); });
  track.addEventListener('click', event => {
    if (!suppressClick || !event.detail) return;
    suppressClick = false;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  if ('ResizeObserver' in window) new ResizeObserver(resetTarget).observe(track);
  else window.addEventListener('resize', resetTarget);
  controls.hidden = false;
  sync();
}

document.querySelectorAll('[data-ready-carousel]').forEach(initReadyCarousel);

/* Dismiss visible tooltips without affecting modal keyboard handling. */
const tooltipTriggers = document.querySelectorAll('[data-tooltip]');
tooltipTriggers.forEach((trigger) => {
  const reset = () => trigger.removeAttribute('data-tooltip-dismissed');
  trigger.addEventListener('pointerenter', reset);
  trigger.addEventListener('pointerleave', reset);
  trigger.addEventListener('blur', reset);
  trigger.addEventListener('click', () => trigger.setAttribute('data-tooltip-dismissed', ''));
});
document.addEventListener('keydown', (event) => {
  if (event.key !== 'Escape') return;
  tooltipTriggers.forEach((trigger) => {
    if (trigger.matches(':hover, :focus-visible')) trigger.setAttribute('data-tooltip-dismissed', '');
  });
});

/* Illustrative furniture configuration; no prices or production data are generated. */
function initPlannerPreview(root) {
  const type = root.querySelector('[data-planner-type]');
  const width = root.querySelector('[data-planner-width]');
  const hardware = root.querySelector('[data-planner-hardware]');
  const brand = root.querySelector('[data-planner-brand]');
  const filling = root.querySelector('[data-planner-filling]');
  const widthValue = root.querySelector('[data-planner-width-value]');
  const dimension = root.querySelector('[data-planner-dimension]');
  const widthGroup = root.querySelector('[data-planner-width-group]');
  const kitchen = root.querySelector('[data-planner-kitchen]');
  const storage = root.querySelector('[data-planner-storage]');
  const request = root.querySelector('[data-planner-request]');
  if (!type || !width || !hardware || !brand || !filling || !widthValue || !dimension || !widthGroup || !kitchen || !storage || !request) return;
  const finishNames = { light: 'Светлый', wood: 'Древесный', graphite: 'Графит' };
  const update = () => {
    const finish = root.querySelector('input[name="planner-finish"]:checked')?.value || 'light';
    const size = Number(width.value);
    const display = `${size.toLocaleString('ru-RU')} мм`;
    widthValue.textContent = display;
    dimension.textContent = display;
    width.setAttribute('aria-valuetext', display);
    widthGroup.style.transform = `translate(250px, 0) scaleX(${.7 + (size - 1800) / 1800 * .3}) translate(-250px, 0)`;
    root.classList.toggle('planner-preview--storage', type.value === 'storage');
    kitchen.setAttribute('aria-hidden', String(type.value !== 'kitchen'));
    storage.setAttribute('aria-hidden', String(type.value !== 'storage'));
    ['mixed', 'shelves', 'drawers'].forEach(mode => root.classList.toggle(`planner-preview--fill-${mode}`, filling.value === mode));
    root.classList.toggle('planner-preview--wood', finish === 'wood');
    root.classList.toggle('planner-preview--graphite', finish === 'graphite');
    root.classList.toggle('planner-preview--plain', hardware.value === 'plain');
    request.dataset.plannerSummary = `Предварительная конфигурация:\nТип: ${type.selectedOptions[0].textContent}\nШирина: ${display}\nОттенок фасада: ${finishNames[finish]}\nФурнитура: ${brand.selectedOptions[0].textContent}\nНаполнение: ${filling.selectedOptions[0].textContent}\nРучки фасадов: ${hardware.selectedOptions[0].textContent}`;
  };
  root.addEventListener('input', update);
  root.addEventListener('change', update);
  update();
}

document.querySelectorAll('[data-planner-preview]').forEach(initPlannerPreview);


/* Shared toast component. Native popover keeps notifications above open dialogs. */
let toastStack = null;
function showToast(title, message, type = 'info') {
  const allowed = ['info', 'success', 'warning', 'error'];
  if (!allowed.includes(type)) type = 'info';
  if (!toastStack) {
    toastStack = document.createElement('div');
    toastStack.className = 'toast-stack';
    toastStack.setAttribute('role', 'region');
    toastStack.setAttribute('aria-label', 'Уведомления');
    if (typeof toastStack.showPopover === 'function') toastStack.setAttribute('popover', 'manual');
  }
  const activeDialog = document.querySelector('dialog:modal');
  const hasPopover = typeof toastStack.showPopover === 'function';
  const parent = activeDialog && hasPopover ? activeDialog : document.body;
  if (toastStack.parentElement !== parent) {
    if (hasPopover && toastStack.matches(':popover-open')) toastStack.hidePopover();
    parent.append(toastStack);
  }
  const previous = [...toastStack.children].find(el => el.dataset.message === title + '\n' + message && !el.classList.contains('toast--closing'));
  if (previous) { previous.remove(); }
  while (toastStack.children.length >= 3) toastStack.firstElementChild.remove();
  const item = document.createElement('div');
  item.className = `toast toast--${type}`;
  item.dataset.message = title + '\n' + message;
  const symbols = { info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/>', success: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>', warning: '<path d="M12 3 2 21h20L12 3Z"/><path d="M12 9v5m0 3h.01"/>', error: '<circle cx="12" cy="12" r="9"/><path d="m9 9 6 6m0-6-6 6"/>' };
  item.innerHTML = `<svg class="icon toast__icon" viewBox="0 0 24 24" aria-hidden="true">${symbols[type]}</svg><div class="toast__content"><p class="toast__title"></p><p class="toast__message"></p></div><button type="button" class="icon-button toast__close" aria-label="Закрыть уведомление"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>`;
  const content = item.querySelector('.toast__content');
  content.setAttribute('role', type === 'error' ? 'alert' : 'status');
  content.setAttribute('aria-atomic', 'true');
  toastStack.append(item);
  if (hasPopover && !toastStack.matches(':popover-open')) toastStack.showPopover();
  item.querySelector('.toast__title').textContent = title;
  item.querySelector('.toast__message').textContent = message;
  let timer;
  const dismiss = () => {
    clearTimeout(timer);
    if (!item.isConnected || item.classList.contains('toast--closing')) return;
    item.classList.add('toast--closing');
    const remove = () => {
      item.remove();
      if (!toastStack.children.length && hasPopover && toastStack.matches(':popover-open')) toastStack.hidePopover();
    };
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) remove();
    else { item.addEventListener('animationend', remove, { once: true }); setTimeout(remove, 400); }
  };
  const resume = () => { clearTimeout(timer); timer = setTimeout(dismiss, 6500); };
  item.addEventListener('pointerenter', () => clearTimeout(timer));
  item.addEventListener('pointerleave', () => { if (!item.contains(document.activeElement)) resume(); });
  item.addEventListener('focusin', () => clearTimeout(timer));
  item.addEventListener('focusout', event => { if (!item.contains(event.relatedTarget) && !item.matches(':hover')) resume(); });
  item.querySelector('.toast__close').addEventListener('click', dismiss);
  resume();
}

/* Authentication is shared by all pages; no credentials are sent or stored in the concept. */
function initAuthDialog() {
  const auth = document.createElement('dialog');
  auth.className = 'dialog dialog--request auth-dialog';
  auth.id = 'auth-dialog';
  auth.setAttribute('aria-labelledby', 'auth-dialog-title');
  auth.innerHTML = `
    <div class="dialog__inner">
      <button type="button" class="icon-button dialog__close" aria-label="Закрыть" data-auth-close><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button>
      <p class="eyebrow"><span class="eyebrow__line"></span> PROSTO&UYUTNO</p>
      <div class="auth-dialog__heading">
        <h2 class="dialog__title" id="auth-dialog-title">Личный кабинет</h2>
        <p class="dialog__text" data-auth-description>Войдите по номеру телефона.</p>
      </div>
      <div class="auth-dialog__tabs" role="group" aria-label="Вход или регистрация">
        <button class="auth-dialog__tab" type="button" data-auth-mode="login" aria-pressed="true">Вход</button>
        <button class="auth-dialog__tab" type="button" data-auth-mode="register" aria-pressed="false">Регистрация</button>
      </div>
      <form class="request-form auth-dialog__form" data-auth-form method="post" action="#">
        <div class="auth-dialog__slot" data-auth-slot="roles" aria-hidden="true" inert><div class="auth-dialog__slot-inner">
        <fieldset class="auth-dialog__roles" data-auth-roles disabled>
          <legend class="request-form__label">Тип аккаунта</legend>
          <div class="auth-dialog__role-options">
            <label class="auth-dialog__role"><input type="radio" name="role" value="buyer" checked><span>Покупатель</span></label>
            <label class="auth-dialog__role"><input type="radio" name="role" value="dealer"><span>Дилер</span></label>
          </div>
        </fieldset>
        </div></div>
        <label class="request-form__field auth-dialog__phone"><span class="request-form__label">Телефон <span aria-hidden="true">*</span></span><input class="request-form__input" type="tel" name="phone" autocomplete="tel" inputmode="tel" placeholder="+7 (___) ___ __-__" maxlength="18" required></label>
        <div class="auth-dialog__slot" data-auth-slot="inn" aria-hidden="true" inert><div class="auth-dialog__slot-inner">
        <label class="request-form__field" data-auth-inn><span class="request-form__label">ИНН <span aria-hidden="true">*</span></span><input class="request-form__input" type="text" name="inn" inputmode="numeric" autocomplete="off" placeholder="10 или 12 цифр" maxlength="12" pattern="[0-9]{10}|[0-9]{12}" disabled></label>
        </div></div>
        <div class="request-form__consent"><input class="request-form__checkbox" type="checkbox" id="auth-consent" name="consent" value="yes" required aria-describedby="auth-policy"><div class="request-form__consent-copy"><label for="auth-consent">Даю согласие на обработку персональных данных.</label><a class="request-form__policy" id="auth-policy" href="#" data-policy-placeholder>Политика обработки персональных данных</a></div></div>
        <button class="button button--primary request-form__submit" type="submit">Получить код <svg class="icon" aria-hidden="true"><use href="#i-arrow"/></svg></button>
      </form>
    </div>`;
  document.body.append(auth);
  const form = auth.querySelector('[data-auth-form]');
  const phone = form.elements.phone, inn = form.elements.inn;
  const roles = auth.querySelector('[data-auth-roles]');
  const roleSlot = auth.querySelector('[data-auth-slot=roles]');
  const innSlot = auth.querySelector('[data-auth-slot=inn]');
  const heading = auth.querySelector('.auth-dialog__heading');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let headingMotion = null;
  const close = auth.querySelector('[data-auth-close]');
  const title = auth.querySelector('#auth-dialog-title');
  const description = auth.querySelector('[data-auth-description]');
  let mode = 'login', focusBefore = null;
  const validatePhone = () => phone.setCustomValidity(!phone.value || phoneDigits(phone.value).length === phoneMaxDigits ? '' : 'Введите номер телефона полностью (11 цифр).');
  const applyMask = initPhoneMask(phone, validatePhone);
  const validateInn = () => {
    inn.value = phoneDigits(inn.value).slice(0, 12);
    inn.setCustomValidity(!inn.value || /^(?:[0-9]{10}|[0-9]{12})$/.test(inn.value) ? '' : 'Введите ИНН из 10 или 12 цифр.');
  };
  const setSlot = (slot, expanded) => {
    slot.classList.toggle('auth-dialog__slot--expanded', expanded);
    slot.inert = !expanded;
    slot.setAttribute('aria-hidden', String(!expanded));
  };
  function update() {
    // Measure the rendered height before interrupting an active animation.
    const animate = auth.open && !reducedMotion.matches && typeof heading.animate === 'function';
    const from = animate ? heading.getBoundingClientRect().height : 0;
    headingMotion?.cancel();
    headingMotion = null;
    const registering = mode === 'register';
    const dealer = registering && form.elements.role.value === 'dealer';
    setSlot(roleSlot, registering);
    roles.disabled = !registering;
    setSlot(innSlot, dealer);
    inn.disabled = !dealer;
    inn.required = dealer;
    if (!dealer) inn.setCustomValidity('');
    else validateInn();
    const nextTitle = dealer ? 'Регистрация дилера' : registering ? 'Регистрация' : 'Личный кабинет';
    const changed = title.textContent !== nextTitle;
    title.textContent = nextTitle;
    description.textContent = dealer ? 'Укажите телефон и ИНН вашей компании.' : registering ? 'Создайте аккаунт по номеру телефона.' : 'Войдите по номеру телефона.';
    auth.querySelectorAll('[data-auth-mode]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.authMode === mode)));
    if (animate) {
      const to = heading.getBoundingClientRect().height;
      if (Math.abs(to - from) > .5 || changed) {
        const options = { duration: 420, easing: 'cubic-bezier(.45, 0, .25, 1)' };
        headingMotion = heading.animate([{ height: `${from}px`, opacity: changed ? .75 : 1 }, { height: `${to}px`, opacity: 1 }], options);
        headingMotion.onfinish = () => { headingMotion = null; };
      }
    }
  }
  function open(kind, trigger) {
    if (auth.open) return;
    focusBefore = trigger || document.activeElement;
    if (mobileMenuController?.contains(trigger)) {
      focusBefore = mobileMenuController.trigger;
      mobileMenuController.close({ immediate: true, restoreFocus: false });
    }
    form.reset(); phone.setCustomValidity(''); inn.setCustomValidity('');
    mode = kind === 'login' ? 'login' : 'register';
    form.elements.role.value = kind === 'dealer' ? 'dealer' : 'buyer';
    update(); auth.showModal(); close.focus({ preventScroll: true });
  }
  document.querySelectorAll('[data-dialog="account"]').forEach(button => { button.setAttribute('aria-haspopup', 'dialog'); button.setAttribute('aria-controls', auth.id); });
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-auth-open], [data-dialog="account"]');
    if (!trigger) return;
    event.preventDefault();
    open(trigger.dataset.authOpen || 'login', trigger);
  });
  auth.querySelectorAll('[data-auth-mode]').forEach(button => button.addEventListener('click', () => { mode = button.dataset.authMode; update(); }));
  roles.addEventListener('change', update);
  inn.addEventListener('input', validateInn);
  form.querySelector('[data-policy-placeholder]').addEventListener('click', event => event.preventDefault());
  form.addEventListener('submit', event => {
    event.preventDefault(); applyMask(); validatePhone(); if (!inn.disabled) validateInn();
    if (!form.reportValidity()) return;
    // Do not simulate a successful authentication or actual SMS dispatch.
    if (typeof HTMLElement.prototype.showPopover !== 'function') auth.close();
    showToast('SMS-сервис не подключён', 'Данные проверены. Код не отправлен, вход и регистрация не выполнены.', 'info');
  });
  close.addEventListener('click', () => auth.close());
  auth.addEventListener('click', event => { if (event.target === auth) { const r = auth.getBoundingClientRect(); if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) auth.close(); } });
  auth.addEventListener('close', () => {
    if (auth.open) return;
    headingMotion?.cancel();
    headingMotion = null;
    if (toastStack && auth.contains(toastStack)) {
      if (toastStack.matches(':popover-open')) toastStack.hidePopover();
      toastStack.replaceChildren(); document.body.append(toastStack);
    }
    form.reset(); phone.setCustomValidity(''); inn.setCustomValidity('');
    focusBefore?.focus({ preventScroll: true });
  });
  window.addEventListener('resize', () => { headingMotion?.cancel(); headingMotion = null; }, { passive: true });
  reducedMotion.addEventListener('change', () => { headingMotion?.cancel(); headingMotion = null; });
  // Compatibility with the previously published registration URL.
  if (location.hash === '#dealer-registration') {
    history.replaceState(null, '', location.pathname + location.search + '#dealer-partners');
    open('dealer', document.querySelector('[data-auth-open="dealer"]'));
  } else if (location.hash === '#auth-login') {
    history.replaceState(null, '', location.pathname + location.search);
    open('login', document.querySelector('[data-dialog="account"]'));
  }
}
initAuthDialog();

/* Native gallery fallback: retained for blocked CDN requests and slow connections. */
let fancyboxReady = false;
function initProjectGallery(root) {
  const links = [...root.querySelectorAll('[data-work-image]')];
  if (!links.length || typeof HTMLDialogElement === 'undefined' || !HTMLDialogElement.prototype.showModal) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'dialog project-gallery-dialog';
  dialog.id = 'project-gallery-dialog';
  dialog.setAttribute('aria-labelledby', 'project-gallery-dialog-title');
  dialog.innerHTML = `<div class="dialog__inner"><header class="project-gallery-dialog__header"><h2 id="project-gallery-dialog-title" class="project-gallery-dialog__title"></h2><button class="icon-button" type="button" data-gallery-close aria-label="Закрыть галерею"><svg class="icon" aria-hidden="true"><use href="#i-close"/></svg></button></header><img class="project-gallery-dialog__image" alt=""><div class="project-gallery-dialog__controls"><span class="project-gallery-dialog__counter" aria-live="polite"></span><div class="project-gallery-dialog__arrows"><button class="ready-carousel__arrow" type="button" data-gallery-prev aria-label="Предыдущий проект"><svg class="icon" aria-hidden="true"><use href="#i-left"/></svg></button><button class="ready-carousel__arrow" type="button" data-gallery-next aria-label="Следующий проект"><svg class="icon" aria-hidden="true"><use href="#i-right"/></svg></button></div></div></div>`;
  document.body.append(dialog);
  const title = dialog.querySelector('h2');
  const image = dialog.querySelector('img');
  const counter = dialog.querySelector('.project-gallery-dialog__counter');
  const close = dialog.querySelector('[data-gallery-close]');
  let current = 0, trigger = null;
  function show(index) {
    current = (index + links.length) % links.length;
    const link = links[current];
    const source = link.querySelector('img');
    title.textContent = link.dataset.workTitle;
    image.alt = source.alt;
    image.src = source.currentSrc || source.src;
    counter.textContent = `${String(current + 1).padStart(2, '0')} / ${String(links.length).padStart(2, '0')}`;
  }
  links.forEach((link, index) => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-controls', dialog.id);
    link.addEventListener('click', event => {
      if (fancyboxReady || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey || event.button !== 0) return;
      event.preventDefault();
      if (dialog.open) return;
      trigger = link;
      show(index);
      dialog.showModal();
      close.focus({ preventScroll: true });
    });
  });
  dialog.querySelector('[data-gallery-prev]').addEventListener('click', () => show(current - 1));
  dialog.querySelector('[data-gallery-next]').addEventListener('click', () => show(current + 1));
  dialog.addEventListener('keydown', event => {
    if (!['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
    event.preventDefault(); show(current + (event.key === 'ArrowRight' ? 1 : -1));
  });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) dialog.close();
  });
  dialog.addEventListener('close', () => { if (!dialog.open) trigger?.focus({ preventScroll: true }); });
}
document.querySelectorAll('.project-works').forEach(initProjectGallery);

/* Fancybox 6 — progressive enhancement for all grouped media links.
   Trial use on the design concept only; obtain a production license before launch. */
function initFancybox() {
  const selector = '[data-fancybox]';
  if (!document.querySelector(selector)) return;

  const base = 'https://cdn.jsdelivr.net/npm/@fancyapps/ui@6.1.15/dist/fancybox/';
  const stylesheet = document.createElement('link');
  stylesheet.rel = 'stylesheet';
  stylesheet.href = base + 'fancybox.css';
  const script = document.createElement('script');
  script.src = base + 'fancybox.umd.js';
  script.async = true;

  const load = (element) => new Promise((resolve, reject) => {
    element.addEventListener('load', resolve, { once: true });
    element.addEventListener('error', reject, { once: true });
    document.head.append(element);
  });

  Promise.all([load(stylesheet), load(script)]).then(() => {
    if (typeof window.Fancybox?.bind !== 'function') throw new Error('Fancybox unavailable');
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.Fancybox.bind(selector, {
      theme: 'dark',
      zoomEffect: !reducedMotion,
      showClass: reducedMotion ? false : 'f-fadeIn',
      hideClass: reducedMotion ? false : 'f-fadeOut',
      mainStyle: {
        '--f-button-border-radius': '2px',
        '--f-thumb-border-radius': '2px',
        '--f-thumb-width': '82px',
        '--f-thumb-height': '64px'
      },
      l10n: {
        CLOSE: 'Закрыть',
        NEXT: 'Следующее изображение',
        PREV: 'Предыдущее изображение',
        MODAL: 'Чтобы закрыть окно, нажмите Escape',
        ERROR: 'Не удалось загрузить изображение. Попробуйте ещё раз.',
        ELEMENT_NOT_FOUND: 'Элемент не найден',
        IFRAME_ERROR: 'Не удалось загрузить страницу',
        NO_CAPTION: 'Без подписи',
        GOTO: 'Перейти к изображению №%d',
        DOWNLOAD: 'Скачать',
        TOGGLE_FULLSCREEN: 'Полноэкранный режим',
        TOGGLE_EXPAND: 'Полный размер',
        TOGGLE_THUMBS: 'Миниатюры',
        TOGGLE_AUTOPLAY: 'Слайд-шоу',
        TOGGLE_SIDEBAR: 'Боковая панель'
      },
      Carousel: {
        Thumbs: { type: 'classic' },
        Toolbar: {
          display: {
            left: ['counter'],
            middle: [],
            right: ['toggleFull', 'thumbs', 'close']
          }
        }
      }
    });
    fancyboxReady = true;
    document.querySelectorAll(selector).forEach(link => {
      link.setAttribute('aria-haspopup', 'dialog');
      link.removeAttribute('aria-controls');
    });
  }).catch(() => {
    // The existing native viewer keeps working when the external assets fail.
    stylesheet.remove();
    script.remove();
  });
}
/* On the homepage, keep the gallery CDN out of the initial render path.
   The native viewer remains available before the optional gallery loads. */
const deferredGallery = document.querySelector('.hero') && document.querySelector('.project-works');
if (deferredGallery && 'IntersectionObserver' in window) {
  const galleryObserver = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    galleryObserver.disconnect();
    initFancybox();
  }, { rootMargin: '600px 0px' });
  galleryObserver.observe(deferredGallery);
} else {
  initFancybox();
}

/* Shared footer document actions: legal files have not yet been provided. */
document.querySelectorAll('[data-footer-policy]').forEach(control => {
  control.addEventListener('click', event => {
    event.preventDefault();
    showToast('Политика конфиденциальности', 'Документ пока недоступен.', 'info');
  });
});

document.querySelectorAll('[data-social-placeholder]').forEach(link => link.addEventListener('click', event => { event.preventDefault(); showToast('ВКонтакте', 'Ссылка на страницу фабрики пока не добавлена.', 'info'); }));
