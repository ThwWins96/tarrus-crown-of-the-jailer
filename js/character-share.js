(() => {
  const app = TarrusApp;
  const render = app.renderSheet;
  app.renderSheet = root => {
    render(root);
    const sheet = root.querySelector('#wizard-parchment');
    if (!sheet) return;
    const panel = document.createElement('section');
    panel.className = 'character-share';
    panel.dataset.wizardPanel = sheet.dataset.wizardPanel;
    panel.hidden = sheet.hidden;
    panel.setAttribute('aria-label', 'Передача персонажа');
    panel.innerHTML = '<div class="row"><button type="button" data-export>Скачать JSON</button><button type="button" data-share class="wizard-primary">Поделиться с мастером</button></div><p>В файл входят заметки и тайный секрет персонажа.</p><p role="status" hidden></p>';
    sheet.parentElement.prepend(panel);
    panel.querySelector('[data-export]').onclick = () => app.download();
    panel.querySelector('[data-share]').onclick = async () => {
      const name = String(app.sheet.name || 'Безымянный путник').trim() || 'Безымянный путник';
      const filename = name.replace(/[^\p{L}\p{N} _-]/gu, '').trim().slice(0, 60) || 'Персонаж';
      const file = new File([JSON.stringify(app.sheet, null, 2)], filename + '.json', {type: 'application/json'});
      try {
        if (navigator.share && navigator.canShare?.({files: [file]})) {
          await navigator.share({title: name + ' · Таррус', files: [file]});
          return;
        }
      } catch (error) {
        if (error.name === 'AbortError') return;
      }
      app.download();
      const status = panel.querySelector('[role="status"]');
      status.hidden = false;
      status.textContent = 'Прикрепите скачанный JSON к сообщению в чате с мастером.';
    };
  };
})();