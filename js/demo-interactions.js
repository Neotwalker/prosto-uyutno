/* Interactive homepage prototype. No AI, ordering, network or personal data persistence. */
const modal = document.querySelector('[data-modal]');
const info = modal?.querySelector('[data-dialog-info]');
const main = document.querySelector('#main');
if (modal && info && main) {
  const icon = name => '<svg class="icon" aria-hidden="true"><use href="#i-' + name + '"/></svg>';
  const items = [...document.querySelectorAll('[data-ready-card]')].map((card, index) => {
    const title = card.querySelector('.ready-card__title')?.textContent.trim();
    const image = card.querySelector('.ready-card__visual img');
    return { id: String(index + 1), title, image: image?.getAttribute('src'), card };
  }).filter(item => item.title && item.image);
  const state = { favorites: new Set(), cart: new Set() };
  const labels = { favorites: 'Избранное', cart: 'Корзина' };
  const iconNames = { favorites: 'heart', cart: 'bag' };
  const toast = document.createElement('div');
  toast.className = 'demo-notification';
  toast.setAttribute('role', 'status');
  document.body.append(toast);
  let timer;
  function notify(message) {
    clearTimeout(timer);
    toast.textContent = message;
    toast.classList.add('demo-notification--visible');
    timer = setTimeout(() => toast.classList.remove('demo-notification--visible'), 2600);
  }
  const launcher = document.createElement('button');
  launcher.type = 'button';
  launcher.className = 'demo-float';
  launcher.dataset.dialog = 'assistant';
  launcher.setAttribute('aria-label', 'Открыть ИИ-помощник');
  launcher.setAttribute('aria-haspopup', 'dialog');
  launcher.innerHTML = icon('assistant') + '<span class="demo-float__label">ИИ-помощник</span>';
  document.body.append(launcher);
  const original = document.createElement('div');
  original.dataset.demoOriginal = '';
  original.append(...info.childNodes);
  const body = document.createElement('div');
  body.dataset.demoBody = '';
  body.className = 'demo-panel';
  body.hidden = true;
  info.append(original, body);
  function buttonLabel(kind, selected, title) {
    if (kind === 'favorites') return (selected ? 'Убрать из избранного: ' : 'Добавить в избранное: ') + title;
    return (selected ? 'Убрать из корзины: ' : 'Добавить в корзину: ') + title;
  }
  function sync() {
    for (const kind of Object.keys(state)) {
      document.querySelectorAll('.site-header__actions [data-dialog="' + kind + '"]').forEach(button => {
        let count = button.querySelector('.demo-count');
        if (!count) {
          count = document.createElement('span');
          count.className = 'demo-count';
          count.setAttribute('aria-hidden', 'true');
          button.append(count);
        }
        count.hidden = !state[kind].size;
        count.textContent = String(state[kind].size);
        button.setAttribute('aria-label', labels[kind] + (state[kind].size ? ': ' + state[kind].size : ''));
      });
      for (const item of items) {
        const button = item.card.querySelector('[data-demo-toggle="' + kind + '"]');
        if (!button) continue;
        const selected = state[kind].has(item.id);
        button.setAttribute('aria-pressed', String(selected));
        button.setAttribute('aria-label', buttonLabel(kind, selected, item.title));
        button.title = buttonLabel(kind, selected, item.title);
      }
    }
  }
  function toggle(kind, id) {
    const selected = state[kind].has(id);
    if (selected) state[kind].delete(id); else state[kind].add(id);
    sync();
    return selected;
  }
  for (const item of items) {
    const actions = document.createElement('div');
    actions.className = 'demo-card-actions';
    for (const kind of Object.keys(state)) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'demo-card-action';
      button.dataset.demoToggle = kind;
      button.innerHTML = icon(iconNames[kind]);
      button.addEventListener('click', () => {
        const removed = toggle(kind, item.id);
        notify(kind === 'cart' ? (removed ? 'Удалено из корзины' : 'Добавлено в корзину') : (removed ? 'Удалено из избранного' : 'Добавлено в избранное'));
      });
      actions.append(button);
    }
    item.card.querySelector('.ready-card__visual').append(actions);
  }
  sync();
  function note(text) {
    const p = document.createElement('p');
    p.className = 'demo-panel__note';
    p.textContent = text;
    return p;
  }
  function browseLink(text, href) {
    const a = document.createElement('a');
    a.className = 'button button--primary';
    a.href = href;
    a.textContent = text + ' ';
    a.insertAdjacentHTML('beforeend', icon('arrow'));
    a.addEventListener('click', event => {
      const target = document.getElementById(href.slice(1));
      if (!target) { modal.close(); return; }
      event.preventDefault();
      modal.addEventListener('close', () => {
        if (modal.open) return;
        if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
        if (location.hash !== href) history.pushState(null, '', href);
        target.focus({ preventScroll: true });
        target.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      }, { once: true });
      modal.close();
    });
    return a;
  }
  function renderList(kind) {
    body.replaceChildren();
    const chosen = items.filter(item => state[kind].has(item.id));
    if (!chosen.length) {
      const empty = document.createElement('div');
      empty.className = 'demo-empty';
      empty.innerHTML = icon(iconNames[kind]) + '<strong>' + (kind === 'cart' ? 'В корзине пока ничего нет' : 'У вас пока нет сохранённых решений') + '</strong>';
      empty.append(note('Выберите понравившийся комплект в разделе готовых решений.'));
      body.append(empty, browseLink('Смотреть готовые решения', '#ready-solutions'));
    } else {
      const list = document.createElement('ul');
      list.className = 'demo-items';
      for (const item of chosen) {
        const row = document.createElement('li');
        row.className = 'demo-item';
        const img = document.createElement('img');
        img.src = item.image;
        img.alt = '';
        img.loading = 'lazy';
        const copy = document.createElement('div');
        const title = document.createElement('strong');
        title.textContent = item.title;
        const details = document.createElement('small');
        details.textContent = kind === 'cart' ? 'Стоимость по запросу' : 'Готовое решение';
        copy.append(title, details);
        const remove = document.createElement('button');
        remove.type = 'button';
        remove.className = 'icon-button demo-item__remove';
        remove.setAttribute('aria-label', 'Удалить: ' + item.title);
        remove.innerHTML = icon('close');
        remove.addEventListener('click', () => { toggle(kind, item.id); renderList(kind); (body.querySelector('.demo-item__remove') || body.querySelector('a'))?.focus(); });
        row.append(img, copy, remove);
        list.append(row);
      }
      body.append(list, browseLink('Продолжить выбор', '#ready-solutions'));
    }
    body.append(note('Демонстрация интерфейса. Выбор сохраняется только до обновления страницы; цены и оформление заказа не подключены.'));
  }
  const replies = [
    { question: 'Мебель по моим размерам', match: /размер|проект|заказ|индивидуальн|ширин|высот/i, answer: 'Можно выбрать тип мебели, размеры, цвет фасадов и фурнитуру в демонстрационном проектировщике на главной странице. Итоговый расчёт уточняет фабрика.' },
    { question: 'Готовые коллекции', match: /готов|коллекц|комплект|каталог|модел/i, answer: 'На главной представлены примеры готовых решений для кухни, гостиной, спальни, ванной и систем хранения. Состав комплекта можно обсудить с фабрикой.' },
    { question: 'Стоимость мебели', match: /цен|стоим|сколько|бюджет|расч[её]т/i, answer: 'Стоимость зависит от размеров, материалов, фурнитуры и комплектации. Актуальные цены не подключены; уточнить их можно по телефону +7 (991) 588-37-62.' },
    { question: 'Условия для дилеров', match: /дилер|партн[её]р|опт|бизнес|отел|офис/i, answer: 'Фабрика предлагает сотрудничество мебельным магазинам и комплектацию коммерческих объектов. Подробности и условия обсуждаются индивидуально.' }
  ];
  function renderAssistant() {
    body.replaceChildren();
    const chat = document.createElement('div');
    chat.className = 'demo-chat';
    chat.setAttribute('role', 'log');
    chat.setAttribute('aria-live', 'polite');
    chat.setAttribute('aria-label', 'Демонстрационный диалог');
    function message(text, user = false) {
      const p = document.createElement('p');
      p.className = 'demo-chat__message' + (user ? ' demo-chat__message--user' : '');
      p.textContent = text;
      chat.append(p);
      chat.scrollTop = chat.scrollHeight;
    }
    function ask(question) {
      const value = question.trim();
      if (!value) return;
      message(value, true);
      const reply = replies.find(entry => entry.question === value) || replies.find(entry => entry.match.test(value));
      message(reply?.answer || 'Это демонстрационный помощник с заранее подготовленными ответами. Попробуйте выбрать один из вопросов ниже или свяжитесь с фабрикой.');
    }
    message('Здравствуйте! Подскажу, где посмотреть готовые коллекции, как собрать свой проект и с кем обсудить стоимость мебели.');
    const suggestions = document.createElement('div');
    suggestions.className = 'demo-chat__questions';
    for (const reply of replies) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'demo-chat__question';
      b.textContent = reply.question;
      b.addEventListener('click', () => ask(reply.question));
      suggestions.append(b);
    }
    const form = document.createElement('form');
    form.className = 'demo-chat__form';
    const input = document.createElement('input');
    input.type = 'text';
    input.className = 'demo-chat__input';
    input.placeholder = 'Ваш вопрос';
    input.setAttribute('aria-label', 'Ваш вопрос');
    input.maxLength = 200;
    input.autocomplete = 'off';
    const submit = document.createElement('button');
    submit.type = 'submit';
    submit.className = 'demo-chat__send';
    submit.setAttribute('aria-label', 'Отправить вопрос');
    submit.innerHTML = icon('arrow');
    form.append(input, submit);
    form.addEventListener('submit', event => { event.preventDefault(); ask(input.value); input.value = ''; input.focus(); });
    body.append(chat, suggestions, form, browseLink('Открыть проектировщик', '#planner-configurator'), note('Демо: ответы подготовлены заранее. Реальный ИИ не подключён, сообщения не отправляются. Не вводите личные данные.'));
  }
  const demoTypes = new Set(['assistant', 'favorites', 'cart']);
  document.addEventListener('click', event => {
    const trigger = event.target.closest('[data-dialog]');
    if (!trigger || !modal.open) return;
    const type = trigger.dataset.dialog;
    if (!demoTypes.has(type)) {
      modal.classList.remove('dialog--demo');
      body.hidden = true;
      original.hidden = false;
      body.replaceChildren();
      return;
    }
    modal.classList.add('dialog--demo');
    original.hidden = true;
    body.hidden = false;
    const description = modal.querySelector('[data-dialog-text]');
    description.textContent = type === 'assistant' ? 'Демонстрационный помощник по выбору мебели.' : type === 'cart' ? 'Выбранные готовые решения.' : 'Сохранённые готовые решения.';
    if (type === 'assistant') renderAssistant(); else renderList(type);
  });
  modal.addEventListener('close', () => {
    if (modal.open) return;
    modal.classList.remove('dialog--demo');
    body.hidden = true;
    original.hidden = false;
    body.replaceChildren();
  });
}
