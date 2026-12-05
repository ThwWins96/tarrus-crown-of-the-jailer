(() => {
const app=TarrusApp, main=document.querySelector('#main'), nav=document.querySelector('#nav');
const worldMapEnabled=false;
const pages={history:'История',sheet:'Конструктор',mechanics:'Механики',rules:'Правила',gear:'Лорная экипировка'};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const passages=[...app.atlas.map(p=>({...p,category:p.type,region:p.continent|| (p.type==='Материки'?p.name:'')})),...app.races.map(p=>({...p,category:'Народы',region:p.continent})),...app.religions.map(p=>({...p,category:'Религии',region:p.details[0]}))];
const religions = () => app.religions.map(p=>card(p)).join('');
for(const text of app.chronicles){
 const i=text.indexOf(':');
 if(i>0){const name=text.slice(0,i);passages.push({name,category:/^(Планета|Светила|Солнце|Бледная Дева|Кровавая Искра)/.test(name)?'Мироздание':'История',details:[text.slice(i+1).trim()]});}
}
passages.push(...(app.historyExtra||[]));
window.TarrusAtlas.extend(passages,window.TarrusAtlas.catalog(passages));
for(const p of passages)p.sections=p.sections||app.historySections?.[p.name]||[];
/* Fable bridge: only known public fields are overlaid; never replace race mechanics or private records. */
const fablePreviewKey='fable-tarrus-preview-v1',fableOriginal=passages.map(p=>({details:[...p.details],sections:p.sections.map(([h,t])=>[h,t])}));
let fableRemote={format:'fable-canon-overrides-v1',articles:{}};
function readFablePreview(){try{return JSON.parse(localStorage.getItem(fablePreviewKey)||'null')}catch{return null}}
function patchFableRecord(base,patch){if(!patch||typeof patch!=='object'||Array.isArray(patch))return;const valid=(v,max=50000)=>typeof v==='string'&&v.length<=max;if(valid(patch.title,300)&&patch.title.trim())base.displayName=patch.title;if(valid(patch.summary))base.details[0]=patch.summary;
 for(const [i,t] of Object.entries(patch.details||{}))if(/^\d+$/.test(i)&&+i>0&&+i<base.details.length&&valid(t))base.details[i]=t;
 for(const [i,x] of Object.entries(patch.sections||{})){if(!/^\d+$/.test(i)||+i>=base.sections.length||!x||typeof x!=='object')continue;if(valid(x.title,1000))base.sections[i][0]=x.title;if(valid(x.text))base.sections[i][1]=x.text;}}
function applyFableOverrides(remote=fableRemote,local=readFablePreview()){const valid=d=>d&&d.format==='fable-canon-overrides-v1'&&d.articles&&typeof d.articles==='object'&&!Array.isArray(d.articles);let changed=false;for(let i=0;i<passages.length;i++){const p=passages[i],base={details:[...fableOriginal[i].details],sections:fableOriginal[i].sections.map(x=>[...x])};if(valid(remote)&&Object.prototype.hasOwnProperty.call(remote.articles,p.name))patchFableRecord(base,remote.articles[p.name]);if(valid(local)&&Object.prototype.hasOwnProperty.call(local.articles,p.name))patchFableRecord(base,local.articles[p.name]);if(p.displayName!==base.displayName){p.displayName=base.displayName;changed=true;}if(JSON.stringify(p.details)!==JSON.stringify(base.details)||JSON.stringify(p.sections)!==JSON.stringify(base.sections)){p.details=base.details;p.sections=base.sections;changed=true;}}return changed;}
applyFableOverrides();
const aliases=new Map(passages.map((p,i)=>[p.name,i]));
for(const [alias,key] of [['Таррус','Планета'],['Солнце','Солнце (Око Света)'],['Старая Вера','Старая Вера (Шёпот Корней)'],['Пепельный Склеп','Завет на Костях и Пепельный Склеп'],['Завет на Костях','Завет на Костях и Пепельный Склеп'],['Пепельный Разлом','Пепельный Разлом (400 лет назад)'],['Остмарк','Королевство Остмарк']]){
 if(aliases.has(key))aliases.set(alias,aliases.get(key));
}
for(const [form,name] of Object.entries({"Остгарда":"Остгард","Остгарду":"Остгард","Остгарде":"Остгард","Остмарка":"Королевство Остмарк","Остмарку":"Королевство Остмарк","Остмарком":"Королевство Остмарк","Тарруса":"Таррус","Вальдена":"Вальден","Вальдене":"Вальден","Аскалоном":"Аскалон","Аскалона":"Аскалон","Аскалоне":"Аскалон","Скагерры":"Скагерра","Морвейна":"Морвейн","Морвейне":"Морвейн","Бледной Девы":"Бледная Дева","Бледной Девой":"Бледная Дева","Бледную Деву":"Бледная Дева","Кровавой Искры":"Кровавая Искра","Кровавую Искру":"Кровавая Искра","Кровавой Искрой":"Кровавая Искра","Пепельного моря":"Пепельное море","Змеиного пролива":"Змеиный пролив","Змеином проливе":"Змеиный пролив","Пепельного Склепа":"Пепельный Склеп","Церкви Неугасимого Света":"Церковь Неугасимого Света","Старой Веры":"Старая Вера","Лесовиков":"Лесовики","Меченых Пеплом":"Меченые Пеплом"}))if(aliases.has(name))aliases.set(form,aliases.get(name));
const matcher=new RegExp('\\[\\[([^\\]]+)\\]\\]|('+[...aliases.keys()].sort((a,b)=>b.length-a.length).map(x=>x.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')','gu');
function linked(text){
 let out='',start=0;
 for(const m of String(text).matchAll(matcher)){
  out+=esc(text.slice(start,m.index));
  const [term,label=term]=(m[1]||m[2]).split('|');
  if(!m[1]&&m.index>0&&/[\p{L}]/u.test(text[m.index-1])){out+=esc(m[0]);start=m.index+m[0].length;continue}
  const i=aliases.get(term);
  const tail=!m[1]?text.slice(m.index+m[0].length).match(/^[а-яё]{1,5}(?![а-яё])/iu)?.[0]||'':'';
  const suffix=/^(а|я|ы|и|у|ю|е|ом|ем|ов|ев|ам|ям|ами|ями|ах|ях)$/iu.test(tail)?tail:'';
  if(tail&&!suffix){out+=esc(m[0]);start=m.index+m[0].length;continue}
  out+=i===undefined?esc(label+suffix):'<button class="wiki-link" data-wiki="'+i+'">'+esc(label+suffix)+'</button>';
  start=m.index+m[0].length+suffix.length;
 }
 return out+esc(text.slice(start));
}
const heading=(title,description='')=>'<h1>'+title+'</h1>'+(description?'<p class="muted">'+description+'</p>':'');
const raceGuide=p=>(app.raceGuide||[]).find(r=>r.name===p.name||r.name.startsWith(p.name+' ('));
const powers=p=>{
 const list=items=>'<ul>'+items.map(t=>'<li>'+linked(t)+'</li>').join('')+'</ul>';
 const traits=typeof p.traits==='string'?p.traits.split(/, (?=[А-ЯЁ][^(),]+ \()/):Array.isArray(p.traits)?p.traits.map(t=>t.name+' — '+t.desc):[];
 const guide=raceGuide(p);
 return '<div class="race-lore"><section class="folio positive"><strong>Дары и способности</strong>'+list(traits)+'</section><section class="folio negative"><strong>Уязвимости и помехи</strong>'+list(guide?.flaws?.length?guide.flaws:[guide?.relations||'В справочнике уязвимости не указаны.'])+'</section></div>';
};
const paragraphs=p=>p.details.filter(d=>typeof p.id!=='number'||!/^Черты:/.test(d)).map(d=>'<p>'+linked(d)+'</p>').join('');
const card=(p,more='')=>'<article class="card" data-atlas-tile="'+esc(p.continent||p.type||'')+'">'+(p.continent?'<div class="kicker">'+esc(p.continent)+'</div>':'')+'<h3><button class="wiki-link" data-wiki="'+aliases.get(p.name)+'">'+esc(p.name)+'</button></h3>'+paragraphs(p)+(typeof p.id==='number'?powers(p):'')+more+'</article>';
const select=(choices,chosen)=>choices.map(([value,label])=>'<option value="'+esc(value)+'"'+(String(value)===String(chosen)?' selected':'')+'>'+esc(label)+'</option>').join('');
Object.assign(app,{esc,heading,select});
function apostleEmblem(p){
 if(!p.cross)return '';
 const motifs={sword:'M32 12V52M20 29H44M26 48L32 55L38 48',scales:'M32 12V52M16 22H48M20 22L13 36H27L20 22M44 22L37 36H51L44 22',gate:'M15 51V28Q32 9 49 28V51M24 51V29M40 51V29M32 16V54',life:'M32 15V52M16 32H48M22 24Q32 12 42 24Q53 34 32 49Q11 34 22 24',eye:'M12 32Q32 12 52 32Q32 52 12 32M32 22A10 10 0 1 0 32 42A10 10 0 1 0 32 22',compass:'M32 9L39 25L55 32L39 39L32 55L25 39L9 32L25 25Z',bell:'M19 42H45L40 35V25Q40 16 32 16Q24 16 24 25V35ZM27 47Q32 53 37 47M32 12V16',oath:'M18 16H46V49H18ZM23 23H41M23 30H41M23 37H35M32 43L37 48L32 53L27 48Z',book:'M13 19Q25 15 32 24Q39 15 51 19V47Q39 43 32 51Q25 43 13 47ZM32 24V51M18 26L27 29M37 29L46 26',lamp:'M32 12V20M24 20H40L46 42H18ZM20 42H44M26 47H38M32 25L37 35H27Z',moon:'M41 15A21 21 0 1 0 45 48A17 17 0 0 1 41 15ZM32 24V43M24 33H40',flame:'M33 12Q50 31 43 43Q39 53 32 53Q18 53 18 38Q18 29 27 22Q26 35 32 38Q38 29 33 12Z'};
 const shape=motifs[p.cross.symbol]||motifs.oath;
 return '<figure class="apostle-emblem" style="--cross-accent:'+esc(p.cross.color)+'"><svg viewBox="0 0 64 64" width="88" height="88" aria-hidden="true"><circle cx="32" cy="32" r="29" fill="none" stroke="currentColor" opacity=".45"/><path d="M32 5V59M5 32H59" stroke="currentColor" opacity=".27" stroke-width="4"/><path d="'+shape+'" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg><figcaption><strong>'+esc(p.cross.name)+'</strong><small>Условный символ · '+esc(p.cross.patron)+'</small></figcaption></figure>';
}
function historyBody(p){
 const base=typeof p.id==='number'?p.details.filter(d=>!/^Черты:/.test(d)):p.details;
 const section=(name,body)=>'<section class="history-section"><h3>'+esc(name)+'</h3><p>'+linked(body)+'</p></section>';
 return '<div class="history-article-body">'+apostleEmblem(p)+(typeof p.id==='number'?'<p>'+linked(base[0]||'')+'</p>':base.map(d=>'<p>'+linked(d)+'</p>').join(''))+
 (p.sections||[]).map(([n,t])=>section(n,t)).join('')+
 (typeof p.id==='number'?'<section class="history-section"><h3>Игровые особенности</h3>'+base.slice(1).map(t=>'<p>'+linked(t)+'</p>').join('')+powers(p)+'<button type="button" data-race="'+p.id+'">Выбрать в конструкторе</button></section>':'')+'</div>';
}
/* Only entries from the public chronicles appear on the timeline. */
function mountEraTimeline(container, records, openArticle) {
 const dates = new Map([
  ['Эпоха Безымянной Пустоты', 'До появления Тарруса'],
  ['Эпоха Первого Пламени', 'Около 4,8 млрд лет назад'],
  ['Эпоха Великого Прорастания', 'После формирования океанов'],
  ['Эпоха Первозданных', 'Миллионы лет назад'],
  ['Эпоха Расколотого Неба', 'Около 80 тыс. лет назад'],
  ['Эпоха Пробуждения Смертных', 'Около 40 тыс. лет назад'],
  ['Эпоха Договоров и Тумана (Древность)', 'Древность'],
  ['Пепельный Разлом и Великий Мор (~400 лет назад)', 'Около 400 лет назад'],
  ['Столетие Железа и Инквизиции (~300–50 лет назад)', 'Около 300–50 лет назад'],
  ['Наши дни', 'Год Безмолвной Короны']
 ]);
 const eras = records.filter(p => p.category === 'История' && dates.has(p.name));
 if (!eras.length) { container.remove(); return; }

 container.innerHTML = '<h2 id="era-heading">Линия эпох</h2><p class="era-hint">Вехи расположены по порядку. Расстояния условны. Нажмите на веху, чтобы закрепить описание.</p>' +
  '<ol class="era-track">' + eras.map((p, i) => {
   const label = p.name.replace(/ \(.+\)$/, '').replace(/^Эпоха /, '');
   return '<li><button type="button" data-era="' + i + '" data-article="' + esc(p.name) + '" aria-controls="era-detail" aria-pressed="false"><span>' +
    esc(label) + '</span><small>' + esc(dates.get(p.name)) + '</small></button></li>';
  }).join('') + '</ol><div id="era-detail"><h3></h3><p></p><a>Открыть статью →</a></div>';
 const track = container.querySelector('ol');
 const buttons = [...track.querySelectorAll('button')];
 const detail = container.querySelector('#era-detail');
 const link = detail.querySelector('a');
 let pinned = 0, visible;
 function preview(i) {
  if (visible === i) return;
  if (visible !== undefined) buttons[visible].removeAttribute('data-preview');
  visible = i;
  buttons[i].setAttribute('data-preview', '');
  const p = eras[i];
  detail.querySelector('h3').textContent = p.name;
  detail.querySelector('p').textContent = p.details[0];
  link.href = '#history?' + new URLSearchParams({article:p.name});
  link.setAttribute('aria-label', 'Открыть статью «' + p.name + '»');
 }
 function pin(i) {
  buttons[pinned].setAttribute('aria-pressed', 'false');
  pinned = i;
  buttons[i].setAttribute('aria-pressed', 'true');
  preview(i);
 }
 buttons.forEach((button, i) => {
  button.onpointerenter = e => { if (e.pointerType === 'mouse') preview(i); };
  button.onfocus = () => preview(i);
  button.onclick = () => pin(i);
  button.onkeydown = e => {
   const target = {ArrowLeft:i-1, ArrowRight:i+1, Home:0, End:buttons.length-1}[e.key];
   if (target === undefined) return;
   e.preventDefault();
   buttons[Math.max(0, Math.min(buttons.length-1, target))].focus();
  };
 });
 container.onpointerleave = () => {
  if (document.activeElement !== link) preview(Number(document.activeElement?.dataset.era ?? pinned));
 };
 container.onfocusout = e => { if (!container.contains(e.relatedTarget)) preview(pinned); };
 link.onclick = e => {
  if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
  e.preventDefault();
  openArticle(eras[visible].i);
 };
 pin(0);
}


function historyPage(initialCategory='',initialArticle=''){
 const categories=['Мироздание','История','Владыки','Материки','Государства','Регионы','Поселения','Моря','Океаны','Проливы','Народы','Религии','Столпы','Ордена','Апостолы','Священные писания','Магия','Фракции','Столица','Оплот','Природный регион','Морская локация'];
 const regions=['Вальден','Скагерра','Аскалон','Морвейн'];
 const opts=(a)=>a.map(x=>[x,x]);
 const records=passages.map((p,i)=>({...p,i}));
 const norm=s=>String(s||'').toLocaleLowerCase('ru').replace(/ё/g,'е');
 const coll=new Intl.Collator('ru',{numeric:true,sensitivity:'base'});
 const short=p=>(p.details?.[0]||'').replace(/\[\[([^\]]+)\]\]/g,(_,s)=>s.split('|').pop());
 const validCategory=categories.includes(initialCategory)?initialCategory:'';
 main.innerHTML='<section class="history-intro"><div><div class="kicker">Энциклопедия Тарруса</div><h1>История</h1><a href="../Fable/atlas.html">Карта Тарруса ↗</a><p>Мир, народы, вера, магия и государства — в одном архиве. Выберите статью, чтобы открыть полный текст.</p></div><div class="history-total"><strong>'+records.length+'</strong><span>статей</span></div></section>'+
 '<section class="era-timeline" aria-labelledby="era-heading"></section>'+
 '<section class="history-shell"><aside class="history-sidebar" aria-label="Фильтры энциклопедии"><label for="history-search">Поиск по всему архиву<input id="history-search" type="search" placeholder="Название или слово" autocomplete="off"></label>'+
 '<label>Категория<select id="history-category">'+select([['','Все категории'],...categories.map(c=>[c,c+' ('+records.filter(p=>p.category===c).length+')'])],validCategory)+'</select></label><label>Материк<select id="history-region">'+select([['','Все материки'],...opts(regions)],'')+'</select></label><label>Сортировка<select id="history-sort">'+select([['category','По категориям'],['az','А — Я'],['za','Я — А'],['length','По объёму']], 'category')+'</select></label>'+
 '<button type="button" id="history-reset">Сбросить фильтры</button></aside>'+
 '<div class="history-workspace"><div class="history-results"><p id="matches" class="muted" aria-live="polite"></p><div id="history-list" class="history-list" role="list"></div></div><article class="history-reader" id="history-reader" aria-labelledby="history-title" tabindex="-1"><p class="muted">Выберите статью в каталоге.</p><h2 id="history-title">История Тарруса</h2></article></div></section>'+
 '<details class="history-observatory hero"><summary>Наблюдение за небом Тарруса</summary><section class="card sky"><canvas id="sky" width="640" height="350" role="img" aria-label="Бледная Дева и Кровавая Искра"></canvas><div class="sky-controls"><label>Дни до зимнего солнцестояния <output id="days-count"></output><input id="days" type="range" min="0" max="120" value="85"></label><small>Бледная Дева · Кровавая Искра</small></div></section></details>';
 const q=main.querySelector('#history-search'),category=main.querySelector('#history-category'),region=main.querySelector('#history-region'),sort=main.querySelector('#history-sort'),list=main.querySelector('#history-list'),reader=main.querySelector('#history-reader');
 const shell=main.querySelector('.history-shell');
 const results=main.querySelector('.history-results');
 const mobileReader=matchMedia('(max-width: 740px)');
 let selected=aliases.get(initialArticle),shown=[];
 const wordCount=p=>[...p.details,...(p.sections||[]).map(s=>s.join(' '))].join(' ').trim().split(/\s+/).length;
 function relatedArticles(p){
  const ids=new Set();
  const add=id=>{if(records[id] && id!==p.i && ids.size<3)ids.add(id)};
  if(p.category==='История'){
   const nodes=[...main.querySelectorAll('[data-era]')];
   const index=nodes.findIndex(node=>node.dataset.article===p.name);
   if(index>=0)add(aliases.get(nodes[index+1]?.dataset.article));
  }
  reader.querySelectorAll('.history-article-body [data-wiki]').forEach(b=>add(Number(b.dataset.wiki)));
  const peers=records.filter(item=>item.category===p.category);
  const index=peers.findIndex(item=>item.i===p.i);
  for(const offset of [1,-1,2,-2])add(peers[index+offset]?.i);
  if(!ids.size)return;
  const links=[...ids].map(id=>'<a data-wiki="'+id+'" href="#history?'+new URLSearchParams({article:records[id].name})+'">'+esc(records[id].name)+'</a>');
  reader.insertAdjacentHTML('beforeend','<nav class="history-related" aria-label="Статьи по теме"><h3>Читайте также</h3>'+links.join('')+'</nav>');
 }
 function display(id,scroll=false){
  const p=records[id];if(!p)return;
  selected=id;
  list.querySelectorAll('[data-history-id]').forEach(b=>b.setAttribute('aria-current',String(Number(b.dataset.historyId)===id)));
  reader.innerHTML='<button type="button" class="history-back" id="history-back">← К результатам</button><div class="kicker">'+esc(p.category)+(p.region&&p.region.length<70?' · '+esc(p.region):'')+'</div><h2 id="history-title">'+esc(p.displayName||p.name)+'</h2>'+historyBody(p);
  relatedArticles(p);
  reader.querySelector('#history-back').onclick=()=>{
   delete shell.dataset.reader;
   results.scrollIntoView({block:'start'});
   list.querySelector('[aria-current=true]')?.focus({preventScroll:true});
  };
  if(scroll&&mobileReader.matches)shell.dataset.reader='open';
  if(scroll){reader.scrollIntoView({block:'start',behavior:'auto'});reader.focus({preventScroll:true})}
 }
 function draw(){
  const term=norm(q.value).trim();
  shown=records.filter(p=>(!category.value||p.category===category.value)&&(!region.value||String(p.region||'').includes(region.value))&&(!term||term.split(/\s+/).every(t=>norm([p.name,p.displayName,p.category,p.region,...p.details,...(p.sections||[]).flat()].join(' ')).includes(t))));
  shown.sort((a,b)=>sort.value==='az'?coll.compare(a.name,b.name):sort.value==='za'?coll.compare(b.name,a.name):sort.value==='length'?wordCount(b)-wordCount(a):categories.indexOf(a.category)-categories.indexOf(b.category)||(a.category==='История'?a.i-b.i:coll.compare(a.name,b.name)));
  main.querySelector('#matches').textContent='Найдено: '+shown.length+' из '+records.length;
  let last='';
  list.innerHTML=shown.length?shown.map(p=>{let group='';if(sort.value==='category'&&last!==p.category){last=p.category;group='<h3 class="history-group">'+esc(last)+'</h3>'}return group+'<button type="button" role="listitem" class="history-entry" data-history-id="'+p.i+'" aria-current="'+String(p.i===selected)+'"><span><strong>'+esc(p.displayName||p.name)+'</strong><small>'+esc(p.category)+'</small><span class="history-preview">'+esc(short(p))+'</span></span><span aria-hidden="true">›</span></button>'}).join(''):'<p class="muted">Статьи по этому запросу не найдены. Измените фильтры или поиск.</p>';
  if(shown.some(p=>p.i===selected))display(selected);else if(shown.length)display(shown[0].i);else reader.innerHTML='<h2 id="history-title">Нет результатов</h2><p>Измените параметры поиска.</p>';
 }
 q.oninput=draw;category.onchange=region.onchange=sort.onchange=draw;
 main.querySelector('#history-reset').onclick=()=>{q.value=category.value=region.value='';sort.value='category';draw();q.focus()};
 mountEraTimeline(main.querySelector('.era-timeline'),records,id=>{
  if(!shown.some(p=>p.i===id)){q.value=category.value=region.value='';selected=id;draw()}
  display(id,true);
 });
 list.onclick=e=>{const b=e.target.closest('[data-history-id]');if(b)display(Number(b.dataset.historyId),matchMedia('(max-width: 850px)').matches)};
 reader.addEventListener('click',e=>{const b=e.target.closest('[data-wiki]');if(!b)return;const id=Number(b.dataset.wiki);if(!records[id])return;if(b.matches('a')&&(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey))return;e.preventDefault();e.stopPropagation();if(!shown.some(p=>p.i===id)){q.value=region.value=category.value='';selected=id;draw()}display(id,true)});
 const days=main.querySelector('#days'),sky=main.querySelector('#sky');
 const drawSky=()=>{main.querySelector('#days-count').textContent=days.value;app.drawSky?.(sky,Number(days.value))};days.oninput=drawSky;drawSky();draw();
 if(initialArticle&&selected===aliases.get(initialArticle)&&mobileReader.matches)shell.dataset.reader='open';
}
function referenceLayout(results, ...controls){
 const browser=document.createElement('div');
 browser.className='atlas-browser';
 const filters=document.createElement('aside');
 filters.className='atlas-filters';
 controls[0].before(browser);
 filters.append(...controls);
 browser.append(filters,results);
}
function rulesLayout(){
 const spread=main.querySelector('.grid');
 const lawHeading=spread.nextElementSibling;
 const lawCards=lawHeading.nextElementSibling;
 const sections=[...spread.children,lawHeading];
 const index=document.createElement('nav');
 index.className='rules-index';
 index.setAttribute('aria-label','Разделы правил');
 sections.forEach((section,i)=>{
  const title=section.matches('h2')?section:section.querySelector('h2');
  const button=document.createElement('button');
  button.type='button';
  button.textContent=title.textContent;
  button.onclick=()=>{title.tabIndex=-1;title.focus()};
  index.append(button);
  section.classList.add('rules-section','rules-section-'+i);
 });
 const content=document.createElement('div');
 content.className='rules-spread';
 spread.before(index);
 content.append(spread,lawHeading,lawCards);
 referenceLayout(content,index);
}
function rules(){
 main.innerHTML=heading('Правила и справочник мастера')+'<div class="grid"><article class="card"><h2>Экономика и цены</h2>'+app.economy.slice(0,9).concat(app.economy.slice(24)).map(t=>'<p>'+esc(t)+'</p>').join('')+'</article><article class="card"><h2>Генератор Остмарка</h2><button id="encounter">Случайная встреча</button> <button id="rumor">Случайный слух</button><p id="prompt" aria-live="polite">Генератор использует имена, места и конфликты из хроник и атласа.</p><h2>Сближение лун</h2><p>Бледная Дева следует 30-дневному циклу. Кровавая Искра сближается с ней к зимнему солнцестоянию.</p><a href="#history">Небо Тарруса</a></article><article class="card"><h2>Броски</h2><div class="row"><button data-roll="1d20">1d20</button><button data-roll="2d6">2d6</button></div><form id="custom-roll"><label>Формула урона<input name="formula" value="1d8" required pattern="[0-9]{1,2}[dD][0-9]{1,3}( *[+\\-] *[0-9]{1,3})?"></label><button>Бросить</button></form></article></div><h2>Закон о магии</h2><div class="grid">'+app.atlas.filter(p=>p.type==='Материки').map(p=>card({...p,details:p.details.slice(-1)})).join('')+'</div>';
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
 entries.push(...[["Кубики и модификаторы","Запись NdX означает N бросков кубика с X гранями. Добавление после знака применяется к общей сумме.","2d6+3 при результатах 2 и 5 даёт 10."],["Сложность и проверки","Сл — число, которое нужно набрать или превысить. Добавь модификатор характеристики и мастерство, если есть владение.","При Сл 13 результат 10 и бонус +3 дают успех."],["Преимущество и помеха","Брось два d20 и возьми больший результат при преимуществе или меньший при помехе. Если есть оба эффекта, брось один d20.","При значениях 4 и 15 помеха оставляет 4."],["Характеристики и покупка очков","Шесть характеристик начинаются с 8. До расовых и иных бонусов максимум 15. На создание выделено 27 очков.","Переход с 13 на 14 стоит 2 очка. Значение 14 даёт модификатор +2."],["Владение, мастерство и компетентность","Владение добавляет бонус мастерства. Компетентность удваивает этот бонус для указанного навыка.","Модификатор +2 и мастерство +2 дают +4 с владением или +6 с компетентностью."],["Спасбросок","Сделай бросок d20 и прибавь модификатор указанной характеристики. Владение спасброском добавляет мастерство.","При спасброске Телосложения с +2 и владением +2 бросок 11 даёт 15."],["Пассивная внимательность","Базовое значение равно 10 плюс полный бонус Внимательности. Помеха уменьшает пассивное значение на 5.","Внимательность +4 даёт 14, при помехе — 9."],["Инициатива и ход","В начале боя бросьте инициативу, обычно d20 + Ловкость. В свой ход персонаж может двигаться и совершать действие. Бонусное действие требует отдельного умения, а реакция — подходящего события.","При броске 12 и Ловкости +2 инициатива равна 14."],["Атака и урон","Сначала сравни итог атаки с КД цели, затем бросай урон при попадании. Натуральная 20 удваивает кубики урона. Натуральная 1 на атаке промахивается.","Атака 15 попадает по КД 15. Крит оружия с уроном 1d8+2 наносит 2d8+2."],["Класс доспеха и щит","Без брони КД обычно 10 + Ловкость. Лёгкая броня добавляет модификатор Ловкости полностью, средняя — до +2, тяжёлая — без него. Щит даёт бонус, пока поднят.","При КД 14 поднятый щит +2 даёт КД 16. Убери щит, и КД снова 14."],["Хиты и временные хиты","Урон сначала снимает временные хиты. Обычные хиты не опускаются ниже 0 и не поднимаются выше максимума.","При 12 хитах и 3 временных введи −11. Останется 4 обычных хита."],["Короткий и долгий отдых","Короткий отдых длится 8 часов, долгий — 3 дня в городе. Короткий отдых позволяет потратить кости хитов, долгий восстанавливает ресурсы листа и снимает один уровень истощения.","Колдун после короткого отдыха возвращает ячейки магии договора."],["Ячейки, круг и заговор","Ячейки расходуются при применении заклинаний соответствующего или более высокого круга. Заговоры ячеек не требуют.","После заклинания 1-го круга счётчик может измениться с 3 / 3 на 2 / 3."],["Магическая атака и Сл чар","Атака заклинанием обычно равна d20 + мастерство + модификатор магической характеристики. Сл заклинания равна 8 + эти два бонуса.","Мудрость +3 и мастерство +2 дают атаку +5 и Сл 13."],["Концентрация","Можно поддерживать только одно заклинание с концентрацией. Получив урон, сделай спасбросок Телосложения со Сл 10 или половиной урона, если она выше.","После 24 урона сложность концентрации равна 12."],["Грузоподъёмность и вес монет","Предел груза равен Силе × 15 фунтов. Каждые 50 монет добавляют 1 фунт. Лист показывает суммарный вес.","Сила 12 даёт предел 180 фунтов. 100 монет весят 2 фунта."],["Монеты и стартовый кошель","10 пфеннигов равны 1 грошу. 10 грошей равны 1 кроне. Стартовые гроши начисляет сословие.","1 крона, 3 гроша и 5 пфеннигов стоят 13,5 гроша."],["Состояния","Состояния меняют доступные действия и броски. Учитывайте их текст при разрешении хода.","Схваченный герой имеет скорость 0, поэтому не может уйти обычным движением, пока захват не закончится."]]);
 const examples={"Отравлен":"Отравленный следопыт делает бросок атаки с помехой.","Ослеплён":"Ослеплённый герой не может прочитать надпись, пока не восстановит зрение.","Оглушён":"Оглушённый воин автоматически проваливает спасбросок Ловкости.","Испуган":"Герой видит источник страха и не может добровольно шагнуть к нему.","Схвачен":"Захваченный герой не может отойти, пока не освободится.","Сбит с ног":"Герой может потратить половину скорости, чтобы встать.","Опутан":"Опутанный лучник стреляет с помехой, даже если цель близко.","Без сознания":"Потерявший сознание герой роняет предметы и не может действовать.","Невидим":"Противник, который не видит невидимого героя, атакует его с помехой."};
 for(const [name,rule] of Object.entries(app.conditions))if(!/истощ/i.test(name))entries.push([name,rule,examples[name]]);
 main.innerHTML=heading("Механики игры")+'<label>Поиск по механикам<input type="search" id="mechanics-search"></label><p id="mechanics-count" aria-live="polite"></p><div class="grid mechanics-grid">'+entries.map(([title,rule,example])=>'<article class="card"><h3>'+esc(title)+'</h3><p>'+esc(rule)+'</p><p class="example"><strong>Пример.</strong> '+esc(example)+'</p></article>') .join("")+'</div>';
 const search=main.querySelector('#mechanics-search');if(search){const cards=[...main.querySelectorAll('.mechanics-grid article')];const filter=()=>{let count=0;for(const card of cards){card.hidden=!card.textContent.toLowerCase().includes(search.value.trim().toLowerCase());if(!card.hidden)count++}main.querySelector('#mechanics-count').textContent='Найдено: '+count};search.oninput=filter;filter()}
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
const sealLore=[["Око Серебряной Девы","Лунная печать. Серебряный серп на старых путевых листах означает, что расстояние записано по ночным наблюдениям. Ученики сверяли небо над первым привалом, прежде чем переносить дугу на карту."],["Гвоздь Дальней Версты","Печать картографа. Четыре луча напоминают о сторонах света. На обороте знака писцы вырезали зарубку за каждую дорогу, которую проверили своими ногами."],["Зерно Честного Веса","Клеймо менялы. Ромб на весовой чаше означал, что путник и торговец видели один и тот же счёт. Ученики оставляли рядом с ним ровно одну медную монету, чтобы помнить цену ошибки."],["Зал трёх печатей","Зал был учебной комнатой для людей тракта. Здесь учили читать светила, сверять названия и считать сдачу. Первую строку на стене каждый ученик переписывал сам. Имена писцов стёрлись, строки сохранились."],["Надпись картографа","«Смотри на небо, сверяй дорогу и считай свою сдачу. Тогда и дальний тракт приведёт домой»."]];
const fragmentNames={world:sealLore[0][0],atlas:sealLore[1][0],rules:sealLore[2][0]};
function secretPage(){
 main.innerHTML=heading('Зал трёх печатей')+'<article class="card seal-chamber"><div class="seal-symbol" aria-hidden="true">☾ ✥ ◈</div><h2>Печать собрана</h2>'+sealLore.map(([name,text])=>'<section><h3>'+esc(name)+'</h3><p>'+esc(text)+'</p></section>').join('')+'<a class="cta" href="#history">Вернуться к хроникам</a></article>';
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
    message.textContent+=collectFragment(id)?' Найден фрагмент: '+fragmentNames[id]+'.':' Этот фрагмент уже найден.';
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

const mast=document.querySelector('.mast');
const toolbar=document.createElement('div');
toolbar.className='site-tools row';
toolbar.innerHTML='<label>Тема<select aria-label="Тема сайта">'+select(TarrusTheme.themes,document.body.dataset.theme)+'</select></label><button type="button">Кубики</button>';
mast.append(toolbar);
const themePicker=toolbar.querySelector('select');
const menuButton=document.createElement('button');
menuButton.type='button';
menuButton.className='site-menu-toggle';
menuButton.textContent='Меню';
menuButton.setAttribute('aria-controls','nav');
nav.before(menuButton);
function setMenu(open){
 mast.classList.toggle('menu-open',open);
 menuButton.setAttribute('aria-expanded',String(open));
}
setMenu(false);
menuButton.onclick=()=>setMenu(menuButton.getAttribute('aria-expanded')==='false');
mast.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&menuButton.getAttribute('aria-expanded')==='true'){
  setMenu(false);
  menuButton.focus();
 }
});
nav.addEventListener('click',e=>{
 if(e.target.closest('a'))setMenu(false);
});
themePicker.onchange=()=>{
 TarrusTheme.apply(themePicker.value,true);
 if(menuButton.offsetWidth)setMenu(true);
};
const diceDialog=document.createElement('dialog');
diceDialog.className='relic-dialog';
diceDialog.setAttribute('aria-labelledby','free-dice-title');
diceDialog.innerHTML='<form method="dialog" class="relic-close"><button aria-label="Закрыть кубики">×</button></form><h2 id="free-dice-title">Свободный бросок</h2><div class="row">'+[4,6,8,10,12,20,100].map(n=>'<button type="button" data-free-die="'+n+'">d'+n+'</button>').join('')+'</div><form class="stack" id="free-dice-form"><label>Формула броска<input name="formula" value="2d6+3" required></label><button>Бросить</button><p role="status"></p></form>';
document.body.append(diceDialog);
toolbar.querySelector('button').onclick=()=>diceDialog.showModal();
function freeRoll(formula){
 if(!/^[1-9]\d?d(?:[2-9]|[1-9]\d{1,2})(?:\s*[+-]\s*\d{1,3})?$/i.test(formula)){diceDialog.querySelector('[role=status]').textContent='Введи формулу вроде 1d20 или 2d6+3.';return}
 diceDialog.close();
 app.roll(formula,'Свободный бросок');
}
diceDialog.querySelectorAll('[data-free-die]').forEach(button=>button.onclick=()=>freeRoll('1d'+button.dataset.freeDie));
diceDialog.querySelector('#free-dice-form').onsubmit=e=>{e.preventDefault();freeRoll(e.target.elements.formula.value.trim())};
function route(){
 app.disposeWorldMap?.();
 const raw=location.hash.slice(1), [hash,query='']=raw.split('?');
 const params=new URLSearchParams(query);
 const oldCategory=hash==='races'?'Народы':['atlas','world-map','ostmark-map'].includes(hash)?'Государства':'';
 if(['world','atlas','races','world-map','ostmark-map'].includes(hash)){
  if(oldCategory)params.set('category',oldCategory);
  history.replaceState(history.state,'','#history'+(params.size?'?'+params.toString():''));
 }
 const page=hash==='seal'&&sealComplete()?'seal':Object.hasOwn(pages,hash)?hash:'history';
 document.body.dataset.page=page;
 main.oninput=main.onchange=main.onclick=main.onsubmit=null;
 nav.innerHTML=Object.entries(pages).map(([id,title])=>'<a href="#'+id+'"'+(page===id?' aria-current="page"':'')+'>'+title+'</a>').join('')+'<a href="./grimoire/">Книга заклинаний</a><a href="./campaigns/">Кампании</a>';
 if(sealComplete())nav.insertAdjacentHTML('beforeend','<a href="#seal"'+(page==='seal'?' aria-current="page"':'')+'>Зал печатей</a>');
 if(page==='sheet' && new URLSearchParams(location.search).has('character') && !app.cloudSheet?.available()){
  main.replaceChildren();
  const status=document.createElement('p'), back=document.createElement('a');
  status.textContent=app.cloudSheet?.text()??'Загрузка облачного листа…';
  back.href='./campaigns/';back.textContent='К кампаниям';
  main.append(status,back);
 }else{
  ({seal:secretPage,history:()=>historyPage(params.get('category')||oldCategory,params.get('article')||''),mechanics,rules,gear:()=>app.renderLoreGear(main),sheet:()=>app.renderSheet(main)})[page]();
 }
 const catalogResults=main.querySelector('#catalog');
 const mechanicsResults=main.querySelector('.mechanics-grid');
 if(catalogResults)referenceLayout(catalogResults,main.querySelector('.fields'),main.querySelector('#matches'));
 if(mechanicsResults)referenceLayout(mechanicsResults,main.querySelector('label'),main.querySelector('#mechanics-count'));
 if(page==='rules')rulesLayout();
 if(page==='history'){placeRelic('world');placeRelic('atlas')}else placeRelic(page);
}
const wiki=document.querySelector('#wiki');
document.querySelector('#close').onclick=()=>wiki.close();
document.addEventListener('click',e=>{
 const btn=e.target.closest('button');if(!btn)return;
 if(btn.dataset.wiki!==undefined){
  const p=passages[+btn.dataset.wiki];
  if(!p)return;
  document.querySelector('#definition').innerHTML='<h2>'+esc(p.displayName||p.name)+'</h2>'+historyBody(p);
  if(!wiki.open)wiki.showModal();
 }
 if(btn.dataset.race!==undefined){app.sheet.race=+btn.dataset.race;app.sheet.step=1;app.save();location.hash='sheet'}
 if(btn.dataset.roll)app.roll(btn.dataset.roll,btn.dataset.label||btn.textContent,Number(btn.dataset.mod)||0,btn.dataset.disadvantage==='true');
});
addEventListener('hashchange',()=>{route();window.scrollTo(0,0)});
route();
let fableRefreshTimer;
function refreshFableHistory(){if(!applyFableOverrides())return;const page=location.hash.slice(1).split('?')[0]||'history';if(page==='history'){const selected=main.querySelector('#history-title')?.textContent||'',category=main.querySelector('#history-category')?.value||'';const query=main.querySelector('#history-search')?.value||'';const scrollY=window.scrollY;historyPage(category,selected);if(query){const q=main.querySelector('#history-search');if(q){q.value=query;q.dispatchEvent(new Event('input'));}}window.scrollTo(0,scrollY);}}
addEventListener('storage',e=>{if(e.key===fablePreviewKey){clearTimeout(fableRefreshTimer);fableRefreshTimer=setTimeout(refreshFableHistory,180);}});
fetch('./data/fable-canon-overrides.json',{cache:'no-store'}).then(r=>r.ok?r.json():null).then(d=>{if(d&&d.format==='fable-canon-overrides-v1'){fableRemote=d;refreshFableHistory();}}).catch(()=>{});

})();
