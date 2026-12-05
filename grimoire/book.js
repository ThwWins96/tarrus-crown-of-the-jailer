'use strict';
const spells = [...TarrusApp.spellCatalog].sort((a,b) => a.name.localeCompare(b.name,'ru') || a.rank-b.rank);
const ranks = document.querySelector('#ranks');
const search = document.querySelector('#query');
const list = document.querySelector('#list');
const page = document.querySelector('#page');
const entry = document.querySelector('#entry');
const mobile = matchMedia('(max-width:700px)');
let rank = null;
let chosen = spells.find(s => s.en === 'Ash Whisper');

function node(tag,text) {
  const el = document.createElement(tag);
  el.textContent = text;
  return el;
}
function classNames(spell) {
  return spell.classes.map(([name,rule]) => rule ? name+' ('+rule+')' : name).join(', ');
}
function show(spell) {
  chosen = spell;
  entry.replaceChildren();
  const title = node('h2',spell?.name ?? 'Ничего не найдено');
  title.id = 'spell-title';
  if (!spell) {
    entry.append(title,node('p','Измените название или выберите другой круг.'));
    return;
  }
  const school = node('p',spell.school);
  school.className = 'school';
  const facts = document.createElement('dl');
  entry.append(school,title,facts);
  for (const [key,value] of spell.props) {
    if (['Время','Дистанция','Длительность','Компоненты'].includes(key)) {
      const pair = document.createElement('div');
      pair.append(node('dt',key),node('dd',value));
      facts.append(pair);
    } else {
      const paragraph = node('p',value);
      if (key === 'Описание') paragraph.className = 'illumination';
      entry.append(node('h3',key),paragraph);
    }
  }
  entry.append(node('h3','Классы'),node('p',classNames(spell)));
  if (spell.grant) entry.append(node('h3','Автоматическое получение'),node('p',spell.grant.condition+' · '+spell.grant.detail));
}
function selectSpell(spell,button) {
  list.querySelector('[aria-current]')?.removeAttribute('aria-current');
  button.setAttribute('aria-current','true');
  show(spell);
  document.body.classList.add('reading');
  page.focus({preventScroll:!mobile.matches});
}
function normalize(s) { return s.toLocaleLowerCase('ru').replaceAll('ё','е'); }
function refresh() {
  const query = normalize(search.value.trim());
  const matches = spells.filter(s => (rank===null || s.rank===rank) &&
    [s.name,s.en,...s.classes.map(c=>c[2] || '')].some(name => normalize(name).includes(query)));
  const selection = matches.includes(chosen) ? chosen : matches[0];
  list.replaceChildren();
  for (const spell of matches) {
    const button = node('button',spell.name);
    button.append(node('small',(spell.rank ? spell.rank+'-й круг' : 'Заговор')+' · '+spell.classes.map(c=>c[0]).join(', ')));
    if (spell===selection) button.setAttribute('aria-current','true');
    button.onclick = () => selectSpell(spell,button);
    list.append(button);
  }
  document.querySelector('#count').textContent = 'Найдено: '+matches.length;
  if (!matches.length) list.append(node('p','Измените название или круг.'));
  show(selection);
}
const numerals = ['Заговоры','I','II','III','IV','V','VI','VII','VIII','IX'];
for (const level of [null,...new Set(spells.map(s=>s.rank).sort((a,b)=>a-b))]) {
  const button = node('button',level===null ? 'Все' : numerals[level]);
  button.setAttribute('aria-label',level ? level+'-й круг' : button.textContent);
  button.setAttribute('aria-pressed',String(level===rank));
  button.onclick = () => {
    ranks.querySelector('[aria-pressed=true]').setAttribute('aria-pressed','false');
    button.setAttribute('aria-pressed','true');
    rank = level;
    document.body.classList.remove('reading');
    refresh();
    list.scrollTop = 0;
  };
  ranks.append(button);
}
search.oninput = refresh;
document.querySelector('#back').onclick = () => {
  document.body.classList.remove('reading');
  list.querySelector('[aria-current]')?.focus();
};
refresh();
