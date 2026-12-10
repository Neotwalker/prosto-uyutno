const modal = document.querySelector('[data-modal]');
const messages = {
  callback: ['Обсудить ваш проект', 'В будущем здесь будет форма обратного звонка. Контакт фабрики: +7 (991) 588-37-62.'],
  about: ['Мебельная фабрика', 'PROSTO&UYUTNO — российский производитель корпусной мебели для дома и бизнеса. Раздел о производстве предусмотрен в полной версии сайта.'],
  projects: ['Наши проекты', 'Интерьеры частных домов, апартаментов, отелей и офисов. В полной версии предусмотрена отдельная галерея проектов.'],
  contacts: ['Контакты', 'Офис: Москва, ул. Бажова, 17 с1. Телефон: +7 (991) 588-37-62. Контакты приведены по ТЗ.'],
  planner: ['Собрать свой проект', 'Планируется интеграция с BPlanner: выбор модулей, размеров, цвета фасадов и фурнитуры. На этапе концепции расчёт и передача заказов не подключены.'],
  favorites: ['Избранное', 'В полной версии здесь будут сохранённые модели и коллекции.'],
  account: ['Личный кабинет', 'Предусмотрены отдельные сценарии для покупателей и дилеров. Авторизация пока не подключена.'],
  cart: ['Корзина', 'Корзина в демонстрационной версии не принимает заказы.'],
  dealers: ['Для бизнеса и дилеров', 'Индивидуальные решения для отелей, офисов и партнёров. В полной версии предусмотрен вход для дилеров и работа с проектами.']
};
let previousFocus = null;
if (modal) {
  document.addEventListener('click', (event) => {
    const trigger = event.target.closest('[data-dialog]');
    if (!trigger || !messages[trigger.dataset.dialog]) return;
    const [title, text] = messages[trigger.dataset.dialog];
    modal.querySelector('#dialog-title').textContent = title;
    modal.querySelector('[data-dialog-text]').textContent = text;
    previousFocus = trigger;
    modal.showModal();
  });
  modal.querySelectorAll('[data-close]').forEach((button) => button.addEventListener('click', () => modal.close()));
  modal.addEventListener('click', (event) => { if (event.target === modal) modal.close(); });
  modal.addEventListener('close', () => previousFocus?.focus());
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
const menu = document.querySelector('[data-menu]');
const nav = document.querySelector('#main-nav');
if (menu && nav) {
  const setOpen = (open) => {
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
    nav.classList.toggle('site-header__bar--open', open);
  };
  menu.addEventListener('click', () => setOpen(menu.getAttribute('aria-expanded') !== 'true'));
  nav.addEventListener('click', (event) => { if (event.target.closest('a')) setOpen(false); });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') { setOpen(false); menu.focus(); }
  });
}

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
