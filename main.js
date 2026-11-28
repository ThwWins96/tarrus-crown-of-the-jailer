(() => {
const app=TarrusApp, main=document.querySelector('#main'), nav=document.querySelector('#nav');
const pages={world:'Хроники и космология',atlas:'Атлас',races:'Народы',sheet:'Конструктор',rules:'Правила'};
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
function route(){
 const hash=location.hash.slice(1), page=Object.hasOwn(pages,hash)?hash:'world';
 main.oninput=main.onchange=main.onclick=main.onsubmit=null;
 nav.innerHTML=Object.entries(pages).map(([id,title])=>'<a href="#'+id+'"'+(page===id?' aria-current="page"':'')+'>'+title+'</a>').join('');
 ({world,atlas:()=>catalog(false),races:()=>catalog(true),rules,sheet:()=>app.renderSheet(main)})[page]();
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