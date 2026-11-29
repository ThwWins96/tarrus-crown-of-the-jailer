(() => {
  const icons = ['✦','♜','⚜','⚔','✥','✎','⚖','☾','❖'];
  const storageKey = 'tarrus.sheet.style';
  const root = document.querySelector('#main');
  let style = 'parchment';
  try {
    if (localStorage.getItem(storageKey) === 'manuscript') style = 'manuscript';
  } catch {}
  document.body.dataset.sheetStyle = style;

  function addSheetControls() {
    const tools = root.querySelector('.wizard-tools');
    if (!tools || tools.querySelector('.folio-style')) return;
    const picker = document.createElement('label');
    picker.className = 'folio-style';
    picker.innerHTML = 'Оформление листа<select><option value="parchment">Пергамент</option><option value="manuscript">Манускрипт</option></select>';
    const select = picker.querySelector('select');
    select.value = document.body.dataset.sheetStyle;
    select.addEventListener('change', () => {
      document.body.dataset.sheetStyle = select.value;
      try { localStorage.setItem(storageKey, select.value); } catch {}
    });
    tools.append(picker);
    root.querySelectorAll('.wizard-tabs [data-step]').forEach(button => {
      button.dataset.icon = icons[Number(button.dataset.step)];
    });
  }

  function addSkyControls() {
    const sky = root.querySelector('.hero .sky');
    if (!sky || sky.querySelector('.observatory-scene')) return;
    const slider = sky.querySelector('#days');
    const controls = sky.querySelector('.sky-controls');
    const scene = document.createElement('div');
    scene.className = 'observatory-scene';
    scene.setAttribute('role', 'img');
    scene.innerHTML = '<span class="observatory-moon pale" aria-hidden="true"></span><span class="observatory-moon ember" aria-hidden="true"></span>';
    sky.prepend(scene);

    function showDay() {
      const progress = 1 - Number(slider.value) / Number(slider.max);
      scene.style.setProperty('--pale-x', (34 + progress * 12) + '%');
      scene.style.setProperty('--pale-y', (32 - progress * 11) + '%');
      scene.style.setProperty('--ember-x', (83 - progress * 30) + '%');
      scene.style.setProperty('--ember-y', (34 - Math.sin(progress * Math.PI) * 15) + '%');
      scene.setAttribute('aria-label', 'Обсерватория под Бледной Девой и Кровавой Искрой. До солнцестояния: ' + slider.value + ' дн.');
    }

    const range = document.createElement('div');
    range.className = 'sky-range';
    range.setAttribute('role', 'group');
    range.setAttribute('aria-label', 'Диапазон неба');
    for (const [label, offset] of [['−1 день', -1], ['+1 день', 1]]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.onclick = () => {
        slider.value = String(Math.min(Number(slider.max), Math.max(Number(slider.min), Number(slider.value) + offset)));
        slider.dispatchEvent(new Event('input', {bubbles: true}));
      };
      range.append(button);
    }
    slider.addEventListener('input', showDay);
    controls.append(range);
    showDay();
  }

  const reader = document.createElement('dialog');
  reader.className = 'atlas-reader';
  reader.innerHTML = '<form method="dialog"><button type="submit" aria-label="Закрыть карточку">×</button></form><div class="atlas-reader-page" tabindex="-1"></div>';
  document.body.append(reader);
  const readerPage = reader.querySelector('.atlas-reader-page');
  let restoreContent;
  reader.addEventListener('close', () => {
    restoreContent?.();
    restoreContent = undefined;
  });
  reader.addEventListener('click', event => {
    if (event.target === reader) reader.close();
  });

  let catalogObserver;
  function addCardCovers() {
    catalogObserver?.disconnect();
    if (!['world','atlas','races','mechanics','rules'].includes(document.body.dataset.page)) return;
    const catalog = root.querySelector('#catalog');

    function coverCards(scope) {
      scope.querySelectorAll('article.card').forEach((card, index) => {
        const title = card.querySelector('h3,h2');
        if (!title || card.querySelector('.atlas-card-details')) return;
        const disclosure = document.createElement('div');
        disclosure.className = 'atlas-card-details';
        const cover = document.createElement('button');
        cover.type = 'button';
        cover.className = 'atlas-card-cover';
        cover.setAttribute('aria-haspopup', 'dialog');
        const art = document.createElement('span');
        art.className = 'atlas-card-art';
        art.setAttribute('aria-hidden', 'true');
        const label = document.createElement('span');
        label.textContent = title.textContent;
        const page = document.body.dataset.page;
        const tile = ({world: index % 4, mechanics: 4 + index % 3, rules: index === 2 ? 5 : 7})[page];
        if (tile !== undefined) {
          card.classList.add('chronicle-plate');
          card.style.setProperty('--plate-x', (tile % 4) * 100 / 3 + '%');
          card.style.setProperty('--plate-y', tile < 4 ? '0%' : '100%');
        }
        cover.append(art, label);
        const content = document.createElement('div');
        content.className = 'atlas-card-content';
        content.hidden = true;
        const relic = card.querySelector('.relic-trigger');
        content.append(...[...card.childNodes].filter(node => node !== relic));
        disclosure.append(cover, content);
        card.prepend(disclosure);
        cover.addEventListener('click', () => {
          if (reader.open) return;
          const dice = document.querySelector('#dice');
          const hasRolls = content.querySelector('#custom-roll');
          reader.setAttribute('aria-label', label.textContent);
          readerPage.append(content);
          if (hasRolls && dice) reader.append(dice);
          content.hidden = false;
          readerPage.scrollTop = 0;
          restoreContent = () => {
            content.hidden = true;
            disclosure.append(content);
            if (hasRolls && dice) document.body.append(dice);
          };
          reader.showModal();
          readerPage.focus({preventScroll: true});
        });
      });
    }
    coverCards(root);
    if (catalog) {
      catalogObserver = new MutationObserver(() => coverCards(catalog));
      catalogObserver.observe(catalog, {childList: true});
    }
    root.querySelectorAll('.rules-index button').forEach((button, index) => {
      button.addEventListener('click', event => {
        const cover = root.querySelector('.rules-section-' + index + ' .atlas-card-cover');
        if (cover) {
          event.stopImmediatePropagation();
          cover.click();
        }
      }, {capture: true});
    });
  }
  function decorate() {
    if (reader.open) reader.close();
    addSheetControls();
    addSkyControls();
    addCardCovers();
  }
  document.querySelector('dialog[aria-labelledby="free-dice-title"]')?.classList.add('dice-console');
  decorate();
  window.addEventListener('hashchange', decorate);
})();
