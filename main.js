(() => {
const app=TarrusApp, main=document.querySelector('#main'), nav=document.querySelector('#nav');
const pages={world:'Хроники и космология',atlas:'Атлас',races:'Народы',sheet:'Конструктор',mechanics:'Механики',rules:'Правила'};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const passages=[...app.atlas,...app.races,...app.religions];
const religions = () => app.religions.map(p=>card(p)).join('');
for(const text of app.chronicles){
 const i=text.indexOf(':');
 if(i>0)passages.push({name:text.slice(0,i),details:[text.slice(i+1).trim()]});
}
const aliases=new Map(passages.map((p,i)=>[p.name,i]));
for(const [alias,key] of [['Остгард','Королевство Остмарк'],['Пепельный Склеп','Завет на Костях и Пепельный Склеп'],['Завет на Костях','Завет на Костях и Пепельный Склеп'],['Пепельный Разлом','Пепельный Разлом (400 лет назад)'],['Остмарк','Королевство Остмарк']]){
 if(aliases.has(key))aliases.set(alias,aliases.get(key));
}
const matcher=new RegExp('\\[\\[([^\\]]+)\\]\\]|('+[...aliases.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gu');
function linked(text){
 let out='',start=0;
 for(const m of String(text).matchAll(matcher)){
  out+=esc(text.slice(start,m.index));
  const [term,label=term]=(m[1]||m[2]).split('|');
  const i=aliases.get(term);
  out+=i===undefined?esc(label):'<button class="wiki-link" data-wiki="'+i+'">'+esc(label)+'</button>';
  start=m.index+m[0].length;
 }
 return out+esc(text.slice(start));
}
const heading=(title,description='')=>'<h1>'+title+'</h1>'+(description?'<p class="muted">'+description+'</p>':'');
const raceGuide=p=>app.raceGuide.find(r=>r.name===p.name||r.name.startsWith(p.name+' ('));
const powers=p=>{
 const list=items=>'<ul>'+items.map(t=>'<li>'+linked(t)+'</li>').join('')+'</ul>';
 const traits=typeof p.traits==='string'?p.traits.split(/, (?=[А-ЯЁ][^(),]+ \()/):Array.isArray(p.traits)?p.traits.map(t=>t.name+' — '+t.desc):[];
 const guide=raceGuide(p);
 return '<div class="race-lore"><section class="folio positive"><strong>Дары и способности</strong>'+list(traits)+'</section><section class="folio negative"><strong>Уязвимости и помехи</strong>'+list(guide?.flaws?.length?guide.flaws:[guide?.relations||'В справочнике уязвимости не указаны.'])+'</section></div>';
};
const paragraphs=p=>p.details.filter(d=>typeof p.id!=='number'||!/^Черты:/.test(d)).map(d=>'<p>'+linked(d)+'</p>').join('');
const card=(p,more='')=>'<article class="card">'+(p.continent?'<div class="kicker">'+esc(p.continent)+'</div>':'')+'<h3><button class="wiki-link" data-wiki="'+aliases.get(p.name)+'">'+esc(p.name)+'</button></h3>'+paragraphs(p)+(typeof p.id==='number'?powers(p):'')+more+'</article>';
const select=(choices,chosen)=>choices.map(([value,label])=>'<option value="'+esc(value)+'"'+(String(value)===String(chosen)?' selected':'')+'>'+esc(label)+'</option>').join('');
Object.assign(app,{esc,heading,select});
function world(){
 main.innerHTML='<section class="hero"><div><div class="kicker">Хроники Тарруса</div><h1>Корона<br>Тюремщика</h1><p>'+linked('После смерти короля Казимира Остмарком управляет совет регентов. В небе над Таррусом Бледная Дева и Кровавая Искра сближаются к зимнему солнцестоянию.')+'</p><div class="row"><a class="cta" href="#atlas">Открыть атлас</a><a class="cta" href="#sheet">Создать персонажа</a></div></div><section class="card sky"><canvas id="sky" width="640" height="350" role="img" aria-label="Бледная Дева, Кровавая Искра и печать Пепельного Склепа"></canvas><div class="sky-controls"><div class="kicker">Небо Тарруса</div><label>Дни до Зимнего Солнцестояния <output id="days-count"></output><input id="days" type="range" min="0" max="120" value="85"></label><small>Бледная Дева · Кровавая Искра</small></div></section></section><h2>Хроники и космология</h2><section class="grid">'+passages.slice(app.atlas.length+app.races.length+app.religions.length).map(p=>card(p)).join('')+'</section><h2>Вера и закон о магии</h2><div class="grid">'+religions()+app.atlas.filter(p=>p.type==='Материки').map(p=>card({...p,details:p.details.filter(d=>d.startsWith('Законы:'))})).join('')+'</div>';
 const days=document.querySelector('#days');
 const draw=()=>{document.querySelector('#days-count').textContent=days.value;app.drawSky(document.querySelector('#sky'),Number(days.value))};days.oninput=draw;draw();
}
function catalog(races){
 const types=races?['Вальден','Скагерра','Аскалон','Морвейн']:['Материки','Моря','Океаны','Проливы','Государства'];
 main.innerHTML=heading(races?'Народы Тарруса':'Атлас Тарруса',races?'13 народов Тарруса':'4 материка · 4 моря · 3 океана · 2 пролива · 21 государство и земля')+'<div class="fields"><label>Поиск<input id="query" type="search"></label><label>Фильтр<select id="filter">'+select([['','Все'],...types.map(t=>[t,t])],'')+'</select></label></div><p id="matches" class="muted" aria-live="polite"></p><div id="catalog" class="grid"></div>';
 const query=document.querySelector('#query'), filter=document.querySelector('#filter');
 const draw=()=>{
 const coast={'Вальден':[0,1,2,3],'Скагерра':[4,5,6],'Аскалон':[7,8,9],'Морвейн':[1,10,11,12]};
 const list=(races?app.races:app.atlas).filter(p=>(!filter.value||(races?coast[filter.value].includes(p.id):p.type===filter.value))&&[p.name,p.continent,...p.details].join(' ').toLowerCase().includes(query.value.trim().toLowerCase()));
 document.querySelector('#matches').textContent='Найдено: '+list.length;
 document.querySelector('#catalog').innerHTML=list.map(p=>card(p,races?'<button data-race="'+p.id+'">Выбрать этот народ в конструкторе</button>':'')).join('');
 };
 query.oninput=draw;filter.onchange=draw;draw();
}
function rules(){
 main.innerHTML=heading('Правила и справочник мастера')+'<div class="grid"><article class="card"><h2>Экономика и цены</h2>'+app.economy.slice(0,9).concat(app.economy.slice(24)).map(t=>'<p>'+esc(t)+'</p>').join('')+'</article><article class="card"><h2>Генератор Остмарка</h2><button id="encounter">Случайная встреча</button> <button id="rumor">Случайный слух</button><p id="prompt" aria-live="polite">Генератор использует имена, места и конфликты из хроник и атласа.</p><h2>Сближение лун</h2><p>Бледная Дева следует 28-дневному циклу. Кровавая Искра сближается с ней к зимнему солнцестоянию.</p><a href="#world">Небо Тарруса</a></article><article class="card"><h2>Броски</h2><div class="row"><button data-roll="1d20">1d20</button><button data-roll="2d6">2d6</button></div><form id="custom-roll"><label>Формула урона<input name="formula" value="1d8" required pattern="[0-9]{1,2}[dD][0-9]{1,3}( *[+\\-] *[0-9]{1,3})?"></label><button>Бросить</button></form></article></div><h2>Закон о магии</h2><div class="grid">'+app.atlas.filter(p=>p.type==='Материки').map(p=>card({...p,details:p.details.slice(-1)})).join('')+'</div>';
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 document.querySelector('#encounter').onclick=()=>{document.querySelector('#prompt').textContent=pick(['Герцог Вольфганг Малькорн','Кардинал-Инквизитор Аврелий','Канцлер Генрих фон Вальд','Принц Алдрик','Купец Мартин с обозом','Стражники у ворот Брокенбурга'])};
 document.querySelector('#rumor').onclick=()=>{document.querySelector('#prompt').textContent=pick(['На тракте к Остгарду видели обоз с железом и строевым лесом.','В Рейнхавене снова спорят о гильдейском налоге на магию.','Старые мореходы сверяют приливы по Бледной Деве.','На северных рынках меняют товары на серебро по весу.'])};
 document.querySelector('#custom-roll').onsubmit=e=>{e.preventDefault();app.roll(e.target.elements.formula.value,'Урон')};
}
function mechanics(){
 const entries=[
 [
  "Истощение",
  "Штрафы накапливаются. На 1-м уровне истощения — помеха на проверки характеристик, на 2-м скорость делится пополам, на 3-м появляется помеха на атаки и спасброски. На 4-м максимум хитов делится пополам, на 5-м скорость становится 0, на 6-м персонаж погибает. Долгий отдых снимает один уровень.",
  "У героя со скоростью 30 фт. на 2-м уровне истощения остаётся 15 фт. движения, а проверки характеристик он по-прежнему делает с помехой."
 ],
 [
  "Затяжные провалы смерти",
  "Отмечайте провал спасброска от смерти в листе. Лечение сохраняет отметки, короткий или долгий отдых их сбрасывает. Три провала означают гибель персонажа.",
  "Персонаж получил один провал и восстановил хиты после лечения. Если он снова падает до 0 до отдыха, первая отметка остаётся."
 ],
 [
  "Кость хитов",
  "Класс определяет размер кости, уровень — их максимум. Во время отдыха можно потратить кость и восстановить результат броска плюс модификатор Телосложения, минимум 1 хит. Хиты ограничены максимумом. Долгий отдых восстанавливает кости в этом листе.",
  "Воин с 1к10 и Телосложением +2 выбросил 5. Он восстанавливает до 7 хитов и отмечает кость потраченной."
 ],
 [
  "Шок и тяжёлые травмы",
  "Порог шока равен половине максимума хитов с округлением вниз. Если один удар достигает этого порога, совершите спасбросок Телосложения Сл 15. При провале внесите согласованную с мастером травму в лист.",
  "При максимуме 11 хитов порог равен 5. Удар на 5 требует спасброска, а два отдельных удара на 3 и 2 каждый проверяются отдельно и порога не достигают."
 ],
 [
  "Языки и грамотность",
  "Родные языки приходят от народа. Дополнительные слоты дают народ или предыстория. Один слот можно потратить на новый язык или на чтение и письмо на уже известном языке. Сословие может давать грамотность сразу.",
  "Неграмотный наёмник говорит на вальдском. Со свободным слотом он может взять нордский для разговора или научиться читать по-вальдски."
 ],
 [
  "Право на оружие",
  "Городские правила зависят от сословия и местных законов. Лист показывает условия выбранного сословия. Стража вправе проверить грамоту или потребовать опечатать ножны. Вне обычных городских правил последнее слово за мастером.",
  "У ворот Остгарда вольный наёмник предъявляет подорожную грамоту, чтобы сохранить оружие при себе. Без грамоты стража может опечатать ножны."
 ],
 [
  "Маскировка чар",
  "При скрытом колдовстве на виду у свидетелей проверьте Ловкость рук или Обман. Сл 11 для заговора, 13 для 1-го круга и 14 для 2-го. Если свидетели могут услышать вербальный компонент, бросок идёт с помехой. Для старших кругов условия определяет мастер.",
  "Бард скрывает заклинание 1-го круга на людной площади. Он бросает Обман против Сл 13. Если прохожие слышат вербальный компонент, он бросает два d20 и берёт меньший."
 ],
 [
  "Износ снаряжения",
  "Одна метка износа даёт −1 к атаке и урону оружием или −1 к КД от доспеха либо щита. Две метки означают поломку. Сломанное оружие не используется для атак, сломанный доспех или щит исключается из расчёта КД.",
  "Меч с атакой +4 и уроном 1к8+2 после одной метки показывает +3 и 1к8+1. После второй метки его название перечёркивается, а атака недоступна."
 ],
 [
  "Повышение уровня",
  "Новый персонаж начинает с 1-го уровня. На листе можно повысить уровень до 15-го. Лист пересчитывает хиты, кости, мастерство и ячейки. Если нужно выбрать архетип, распределить характеристики или учесть умение, задача появится в чек-листе.",
  "Воин переходит с 3-го на 4-й уровень. Он получает хиты и ещё одну кость хитов, затем распределяет два бонуса по +1 к характеристикам."
 ]
];
 main.innerHTML=heading("Механики игры")+'<div class="grid mechanics-grid">'+entries.map(([title,rule,example])=>'<article class="card"><h3>'+esc(title)+'</h3><p>'+esc(rule)+'</p><p class="example"><strong>Пример.</strong> '+esc(example)+'</p></article>').join("")+'</div>';
}

const relics={
 world:['☾','Лунная печать','.sky-controls','Расставь светила: дневное, серебристое, багровое.',['Кровавая Искра','Солнце','Бледная Дева'],[1,2,0]],
 atlas:['✥','Путь картографа','#matches','Отметь по порядку столицу Остмарка, её королевство и пролив, соединяющий воды Вальдена и Аскалона.',['Королевство Остмарк','Змеиный пролив','Остгард','Волчий пролив'],[2,0,1]],
 rules:['◈','Счёт менялы','.grid .card','Набери ровно 113 медных пфеннигов. Крона стоит 100 медных, грош — 10. Монеты можно выбирать несколько раз.',['Крона · 100','Грош · 10','Пфенниг · 1'],113]
};
const sealKey='tarrus.seal.v1';
const fragments=new Set();
try {
 const saved=JSON.parse(localStorage.getItem(sealKey));
 if(Array.isArray(saved))for(const id of saved)if(Object.hasOwn(relics,id))fragments.add(id);
} catch {}
const sealComplete=()=>fragments.size===Object.keys(relics).length;
function collectFragment(id){
 const found=fragments.has(id);
 fragments.add(id);
 if(!found)try{localStorage.setItem(sealKey,JSON.stringify([...fragments]))}catch{}
 return !found;
}
function secretPage(){
 main.innerHTML=heading('Зал трёх печатей')+'<article class="card seal-chamber"><div class="seal-symbol" aria-hidden="true">☾ ✥ ◈</div><h2>Печать собрана</h2><p>Под тремя знаками проступила строка старого картографа:</p><blockquote>«Смотри на небо, сверяй дорогу и считай свою сдачу. Тогда и дальний тракт приведёт домой».</blockquote><p>Ты нашёл все три пасхалки Тарруса.</p><a class="cta" href="#world">Вернуться к хроникам</a></article>';
}
const relicDialog=document.createElement('dialog');
relicDialog.className='relic-dialog';
relicDialog.setAttribute('aria-labelledby','relic-title');
document.body.append(relicDialog);
function playRelic(id){
 const [,title,,prompt,options,target]=relics[id];
 const sequence=Array.isArray(target);
 let progress=0;
 relicDialog.innerHTML='<form method="dialog" class="relic-close"><button aria-label="Закрыть мини-игру">×</button></form><h2 id="relic-title">'+esc(title)+'</h2><p>'+esc(prompt)+'</p><div class="row">'+options.map((name,i)=>'<button type="button" data-relic-choice="'+i+'">'+esc(name)+'</button>').join('')+'</div><p class="relic-message" aria-live="polite"></p><button type="button" data-relic-reset>Начать заново</button><p class="relic-count" aria-live="polite"></p><button type="button" data-relic-secret hidden>Открыть тайный зал</button>';
 const choices=[...relicDialog.querySelectorAll('[data-relic-choice]')];
 const message=relicDialog.querySelector('.relic-message');
 const reset=relicDialog.querySelector('[data-relic-reset]');
 const count=relicDialog.querySelector('.relic-count');
 const secret=relicDialog.querySelector('[data-relic-secret]');
 const updateCount=()=>{count.textContent='Фрагменты печати: '+fragments.size+' / 3';secret.hidden=!sealComplete()};
 updateCount();
 secret.onclick=()=>{relicDialog.close();location.hash='seal'};
 reset.onclick=()=>{progress=0;choices.forEach(button=>button.disabled=false);message.textContent='Загадка сброшена.';choices[0].focus()};
 choices.forEach((button,i)=>{button.onclick=()=>{
  if(sequence&&i!==target[progress]){
   progress=0;
   message.textContent='Порядок сбился. Попробуй ещё раз с первого знака.';
   return;
  }
  progress+=sequence?1:[100,10,1][i];
  const goal=sequence?target.length:target;
  if(progress>=goal){
   message.textContent=progress>goal?'Перебор: '+progress+' мп. Начни заново.':sequence?'Печать открылась!':'Точный счёт! 113 мп.';
   if(progress===goal){
    message.textContent+=collectFragment(id)?' Найден фрагмент печати.':' Этот фрагмент уже найден.';
    updateCount();
   }
   choices.forEach(b=>b.disabled=true);
   (sealComplete()?secret:reset).focus();
  }else message.textContent=(sequence?'Верно: ':'На столе: ')+progress+' / '+goal+(sequence?'':' мп.');
 }});
}
function placeRelic(page){
 if(!Object.hasOwn(relics,page))return;
 const game=relics[page],badge=document.createElement('button');
 badge.type='button';badge.className='relic-trigger';badge.textContent=game[0];
 badge.setAttribute('aria-label','Осмотреть знак: '+game[1]);
 badge.onclick=()=>{playRelic(page);relicDialog.showModal()};
 const anchor=main.querySelector(game[2]);
 if(page==="atlas"&&anchor)anchor.after(badge);
 else (anchor||main).append(badge);
}

function route(){
 const hash=location.hash.slice(1), page=hash==='seal'&&sealComplete()?'seal':Object.hasOwn(pages,hash)?hash:'world';
 main.oninput=main.onchange=main.onclick=main.onsubmit=null;
 nav.innerHTML=Object.entries(pages).map(([id,title])=>'<a href="#'+id+'"'+(page===id?' aria-current="page"':'')+'>'+title+'</a>').join('');
 if(sealComplete())nav.insertAdjacentHTML('beforeend','<a href="#seal"'+(page==='seal'?' aria-current="page"':'')+'>Зал печатей</a>');
 ({seal:secretPage,world,atlas:()=>catalog(false),races:()=>catalog(true),mechanics,rules,sheet:()=>app.renderSheet(main)})[page]();
 placeRelic(page);
}
const wiki=document.querySelector('#wiki');
document.querySelector('#close').onclick=()=>wiki.close();
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.wiki!==undefined){
  const p=passages[+btn.dataset.wiki];
  document.querySelector('#definition').innerHTML='<h2>'+esc(p.name)+'</h2>'+paragraphs(p)+(typeof p.id==='number'?powers(p):'');
  if(!wiki.open)wiki.showModal();
 }
 if(btn.dataset.race!==undefined){app.sheet.race=+btn.dataset.race;app.sheet.step=1;app.save();location.hash='sheet'}
 if(btn.dataset.roll)app.roll(btn.dataset.roll,btn.dataset.label||btn.textContent,Number(btn.dataset.mod)||0,btn.dataset.disadvantage==='true');
});
addEventListener('hashchange',()=>{route();window.scrollTo(0,0)});
route();
})();