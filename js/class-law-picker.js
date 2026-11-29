(() => {
  const renderSheet = TarrusApp.renderSheet;
  TarrusApp.renderSheet = root => {
    renderSheet(root);
    const select = root.querySelector('select[data-field="lawPlace"]');
    if (!select) return;
    const label = select.closest('label');
    label.firstChild.textContent = 'Государство для проверки законов';
    const panel = document.createElement('div');
    panel.className = 'class-law-picker';
    label.before(panel);
    panel.append(label);
    panel.insertAdjacentHTML('beforeend', '<p id="class-law-help">Выберите государство, чтобы узнать, как там относятся к классу и его магии. Сам класс выбирается отдельно.</p><ul class="class-law-key"><li><span class="law-dot legal"></span>Разрешено</li><li><span class="law-dot blessed"></span>С условиями или под надзором</li><li><span class="law-dot outlaw"></span>Запрещено</li></ul>');
    select.setAttribute('aria-describedby', 'class-law-help');
  };
})();
