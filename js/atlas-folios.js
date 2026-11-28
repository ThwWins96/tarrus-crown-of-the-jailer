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
    if (!sky || sky.querySelector('.sky-chart-toggle')) return;
    const slider = sky.querySelector('#days');
    const controls = sky.querySelector('.sky-controls');
    const scene = document.createElement('div');
    scene.className = 'observatory-scene';
    scene.setAttribute('role', 'img');
    scene.setAttribute('aria-label', 'Обсерватория Тарруса над морем под двумя лунами');
    sky.prepend(scene);

    const toggle = document.createElement('button');
    toggle.type = 'button';
    toggle.className = 'sky-chart-toggle';
    toggle.setAttribute('aria-controls', 'sky');
    toggle.setAttribute('aria-pressed', 'false');
    toggle.textContent = 'Карта орбит';
    toggle.onclick = () => {
      const active = sky.classList.toggle('show-orbits');
      toggle.setAttribute('aria-pressed', String(active));
      toggle.textContent = active ? 'Обсерватория' : 'Карта орбит';
    };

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
        sky.classList.add('show-orbits');
        toggle.setAttribute('aria-pressed', 'true');
        toggle.textContent = 'Обсерватория';
      };
      range.append(button);
    }
    slider.addEventListener('input', () => {
      sky.classList.add('show-orbits');
      toggle.setAttribute('aria-pressed', 'true');
      toggle.textContent = 'Обсерватория';
    });
    controls.append(range, toggle);
  }

  function decorate() {
    addSheetControls();
    addSkyControls();
  }
  decorate();
  window.addEventListener('hashchange', decorate);
})();
