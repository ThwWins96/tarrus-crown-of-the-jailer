(() => {
  const storageKey = 'tarrus.theme';
  const defaultTheme = 'two-moons';
  const themes = [
    ['ash-archive', 'Пепельный архив'],
    [defaultTheme, 'Обсерватория двух лун'],
    ['mist-guide', 'Путеводитель по Туманным землям'],
    ['ember', 'Пепел и золото'],
    ['moon', 'Серебряная ночь'],
    ['verdant', 'Туманные земли'],
    ['star-atlas', 'Звёздный атлас'],
  ];

  function apply(value, persist = false) {
    const theme = themes.some(([id]) => id === value) ? value : defaultTheme;
    document.body.dataset.theme = theme;
    const forgeTheme = document.querySelector('#forge-theme');
    if (forgeTheme) forgeTheme.value = theme;
    if (persist) {
      try { localStorage.setItem(storageKey, theme); } catch {}
    }
    return theme;
  }

  let savedTheme;
  try { savedTheme = localStorage.getItem(storageKey); } catch {}
  apply(savedTheme);
  window.TarrusTheme = { themes, apply };
})();
