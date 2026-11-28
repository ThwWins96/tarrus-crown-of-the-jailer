(() => {
const app=TarrusApp;
const {stats,skills}=app;
const kinds={item:'Предмет',weapon:'Оружие',armor:'Броня',shield:'Щит',ammo:'Боеприпасы'};
const steps=['Памятка новичка','Народ','Сословие и ремесло','Класс и магия','Характеристики','Навыки и языки','Снаряжение и вес','Вера и секрет','Лист персонажа'];
const seals=['✦','☾','♜','◇','✧','♞','✶','♝'];
app.renderSheet = root => {
 const {esc,heading,select}=app,s=app.sheet;
 let continent='';
 const choices=values=>values.map(x=>[x,x]);
 const statChoices=stats.map((x,i)=>[i,x]);
 const label=(title,control)=>'<label>'+title+control+'</label>';
 const data=(key)=>' data-field="'+key+'"';
 const input=(key,title,type='text',attrs='')=>label(title,'<input type="'+type+'"'+data(key)+' value="'+esc(s[key])+'" '+attrs+'>');
 const area=(key,title)=>label(title,'<textarea'+data(key)+'>'+esc(s[key])+'</textarea>');
 const dropdown=(key,title,opts)=>label(title,'<select'+data(key)+'>'+select(opts,s[key])+'</select>');
 const field=(title,html,step)=>'<fieldset data-wizard-panel="'+step+'"><legend>'+title+'</legend>'+html+'</fieldset>';
 const fields=(...inputs)=>'<div class="fields">'+inputs.join('')+'</div>';
 const check=(title,attrs,checked)=>'<label class="check"><input type="checkbox" '+attrs+(checked?' checked':'')+'>'+title+'</label>';
 const trained=(name,index)=>Math.max(Number(s.skills[index])||0,Number(Boolean(s.race===0&&s.raceSkill===name||app.backgroundSkills[s.background]?.map(n=>n==='Расследование'?'Анализ':n).includes(name))));
 const saveTrained=i=>Boolean(s.saves[i]||app.classGuide[s.className]?.saves.includes(i));
 const bonus=n=>n>=0?'+'+n:String(n);
 const roll=(title,formula,name,mod=0)=>'<button type="button" data-roll="'+esc(formula)+'" data-label="'+esc(name)+'" data-mod="'+mod+'">'+esc(title)+'</button>';
 function emblem(index){
  return '<svg class="portrait" viewBox="0 0 80 80" role="img" aria-label="Герб"><path fill="#1a161d" stroke="#c59b5f" d="M7 7H73V45Q72 63 40 74Q8 63 7 45Z"/><path d="M14 14H66V45Q66 58 40 67Q14 58 14 45Z" fill="none" stroke="#c59b5f55"/><text x="40" y="47" text-anchor="middle" fill="#e6bd80" font-size="34">'+seals[index]+'</text></svg>';
 }
 const slotKey=(rank)=>s.className+'|'+rank;
 const remaining=(rank,total)=>Math.max(0,total-Math.min(total,Math.max(0,Math.trunc(Number(s.spentSlots[slotKey(rank)])||0))));
 const portrait=/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s.portrait)?'<img class="portrait" src="'+esc(s.portrait)+'" alt="Портрет персонажа">':emblem(Number(s.portrait)||0);
 const gear='<div class="row"><label>Каталог<select id="gear">'+select(app.equipment.map(i=>[i.id,i.name+' · '+i.price+' сг · '+i.weight.toLocaleString('ru-RU')+' фн.']),0)+'</select></label><button data-action="add">Добавить из каталога</button></div><details><summary>Создать свой предмет / оружие</summary><form id="new-item" class="stack">'+fields('<label>Название<input name="name" required></label>','<label>Тип<select name="kind">'+select(Object.entries(kinds),'item')+'</select></label>','<label>Урон<input name="damage" placeholder="1d8"></label>','<label>КБ<input name="ac" type="number" min="0"></label>','<label>Вес (фунты)<input name="weight" type="number" min="0" step="any"></label>','<label>Цена (сг)<input name="price" type="number" min="0" step="any"></label>','<label>Категория брони<select name="armor">'+select([['light','Лёгкая'],['medium','Средняя'],['heavy','Тяжёлая']],'light')+'</select></label>','<label>Требование Силы<input name="strength" type="number" min="0"></label>','<label>Тип боеприпасов<input name="ammo" placeholder="Стрелы или болты"></label>','<label>Свойства<input name="properties"></label>','<label>Описание<textarea name="description"></textarea></label>')+'<button>Добавить предмет</button></form></details><div id="items" class="stack"></div>';
 root.innerHTML='<div class="wizard">'+heading('Кузница персонажа','Корона Тюремщика · Таррус')+'<div class="row wizard-tools"><label>Сохранённый персонаж<select id="slot">'+select(Array.from({length:5},(_,i)=>[i,'Слот '+(i+1)]),app.slot)+'</select></label><p id="save-state" class="muted" aria-live="polite"></p></div><nav class="wizard-tabs" aria-label="Шаги конструктора">'+steps.map((title,i)=>'<button type="button" data-step="'+i+'">'+(i?i+'. ':'')+title+'</button>').join('')+'</nav><div class="wizard-workspace"><div class="sheet">'+
 field('Памятка новичка','<h2>Создай героя Тарруса</h2><p>Выбери народ, ремесло и класс, распредели характеристики и собери снаряжение. Справа видна сводка, а на последнем шаге появится лист для игры и печати.</p><div class="row"><button type="button" data-step="1" class="wizard-primary">Начать создание</button><a class="cta" href="#races">Энциклопедия народов</a></div>',0)+
 field('Народы четырёх материков','<h2>Выберите происхождение и народ</h2><div id="race-cards"></div>'+fields(input('name','Имя'),input('gender','Пол'),input('age','Возраст'))+'<div class="row">'+portrait+label('Встроенный герб','<select id="emblem">'+select(seals.map((_,i)=>[i,'Герб '+(i+1)]),s.portrait)+'</select>')+label('Загрузить портрет','<input id="portrait-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif">')+'</div><div id="ancestry"></div>',1)+
 field('Шаг 2А · Юридический статус','<h2>Выберите сословие Тарруса</h2><div id="estate-cards"></div><div id="estate-note"></div>',2)+field('Шаг 2Б · Жизненный опыт','<h2>Выберите предысторию</h2><div id="background-cards"></div><p id="background-note" hidden></p>',2)+
 field('Боевая роль и закон','<h2>Выберите класс и архетип</h2>'+dropdown('lawPlace','Государство',app.atlas.filter(x=>x.type==='Государства').map(x=>[x.name,x.name]))+'<div id="class-cards"></div><div id="class-law"></div>'+fields(input('level','Уровень','number','min="1" max="15"'),dropdown('hitDie','Кость хитов',[['','По классу'],...['6','8','10','12'].map(v=>[v,'d'+v])]),input('training','Владение оружием и бронёй'))+'<div id="arcane-subclass"></div><p id="proficiency"></p><p id="class-note" class="muted"></p><div id="spell-slots"></div>'+area('abilities','Способности класса и заклинания'),3)+
 field('Характеристики и порог выживания','<h2>Распределение характеристик</h2><div id="score-tools"></div><details class="folio"><summary>Как работают характеристики и покупка очков</summary><p>Модификатор равен (значение − 10) ÷ 2 с округлением вниз. При покупке вкладывайте до 27 очков в базовые значения от 8 до 15. Значения 14 и 15 стоят 7 и 9 очков соответственно. Бонусы народа и черты прибавляются после расчёта стоимости.</p></details>'+'<div id="stats" class="fields"></div>',4)+
 field('Шаг 5А · Навыки и спасброски','<div id="skills" class="table-wrap"></div>',5)+field('Шаг 5Б · Речь и письменность','<h2>Языки Тарруса и грамотность</h2><div id="language-panel"></div>',5)+field('Шаг 5В · Приземлённые черты','<h2>Особая черта</h2><div id="feat-cards"></div><div id="feat-note"></div>',5)+
 field('Снаряжение, кошель и перегруз','<div id="kit-cards"></div><div class="folio">'+fields(...['Серебряные гроши','Золотые кроны','Медные пфенниги','Рубленое серебро (унции)'].map((name,i)=>label(name,'<input type="number" min="0" step="any" data-coin="'+i+'" value="'+s.coins[i]+'">')))+'<p id="funds"></p><div id="load"></div></div><h3>Инвентарь и лавка</h3>'+gear,6)+
 field('Вера и секрет','<div id="faith-cards"></div>'+fields(input('motivation','Мировоззрение / мотивация'),input('goal','Личная цель'))+'<p id="faith-note" class="muted"></p><details><summary>Личный секрет</summary>'+area('secret','Что скрывает персонаж')+'<button data-action="secret" type="button">Случайный секрет</button></details>',7)+
 '<section data-wizard-panel="8" id="wizard-parchment" class="wizard-parchment"></section>'+
 field('Боевой блок','<p id="battle"></p>'+fields(input('hp','Текущие хиты','number','min="0"'),input('temp','Временные хиты','number','min="0"'),input('hitDice','Оставшиеся кости хитов','number','min="0" max="15"'),input('deadOk','Спасброски от смерти · успехи','number','min="0" max="3"'),input('deadFail','Спасброски от смерти · провалы','number','min="0" max="3"'),input('exhaustion','Истощение','number','min="0" max="6"'))+'<div class="fields">'+Object.entries(app.conditions).map(([name,tip])=>'<div title="'+esc(tip)+'">'+check(name,'data-condition="'+esc(name)+'"',name==='Истощён'?s.exhaustion>0:s.conditions[name])+'<details><summary>Правило</summary>'+esc(tip)+'</details></div>').join('')+'</div>',8)+
 '<footer class="wizard-controls row"><button type="button" id="wizard-back">Назад</button><span id="wizard-progress" aria-live="polite"></span><button type="button" id="wizard-next" class="wizard-primary">Далее</button></footer>'+
 field('Заметки, заклинания и способности',fields(area('slots','Заметки о ячейках'),area('notes','Связи, долги, клятвы'))+'<div class="row"><button data-action="json">Скачать JSON</button><button data-action="import">Загрузить JSON</button><button data-action="print">Печать / Сохранить в PDF</button><input type="file" id="json-file" accept=".json,application/json" hidden></div>',8)+'</div><aside id="wizard-summary" class="card wizard-summary" aria-label="Сводка персонажа"></aside></div></div>';
 const status=message=>{root.querySelector('#save-state').textContent=message};
 const save=()=>status(app.save()?'Автосохранение включено':'Хранилище недоступно. Скачайте JSON, чтобы сохранить изменения.');
 function stepTo(value,focus=false){
  s.step=Math.min(8,Math.max(0,Math.trunc(Number(value)||0)));
  for(const panel of root.querySelectorAll('[data-wizard-panel]'))panel.hidden=Number(panel.dataset.wizardPanel)!==s.step;
  for(const button of root.querySelectorAll('.wizard-tabs [data-step]')){
   if(Number(button.dataset.step)===s.step)button.setAttribute('aria-current','step');
   else button.removeAttribute('aria-current');
  }
  const back=root.querySelector('#wizard-back'),next=root.querySelector('#wizard-next');
  back.hidden=s.step===0;next.hidden=s.step===8;
  back.dataset.step=s.step-1;next.dataset.step=s.step+1;
  next.textContent=s.step===7?'Сформировать лист':'Далее';
  root.querySelector('#wizard-progress').textContent=s.step?'Шаг '+s.step+' из 8':'Памятка новичка';
  if(focus){root.querySelector('.wizard-tabs [aria-current="step"]').focus();root.querySelector('.wizard-tabs').scrollIntoView({block:'nearest'});save()}
 }
 function tile(key,value,title,body='',badge='',tone=''){
  return '<button type="button" class="folio-choice" data-pick="'+key+'" data-value="'+esc(value)+'" aria-pressed="'+(String(s[key])===String(value))+'"><span class="folio-title">'+esc(title)+badge+'</span>'+body+(tone?'<span class="folio-tag '+tone+'">'+esc(tone==='legal'?'Разрешён':tone==='blessed'?'С ограничениями':'Вне закона')+'</span>':'')+'</button>';
 }
 const brief=(text)=>'<span class="folio-copy">'+esc(text)+'</span>';
 const tag=text=>'<span class="folio-tag">'+esc(text)+'</span>';
 const tiles=(list,wide=false)=>'<div class="folio-grid'+(wide?' folio-triple':'')+'">'+list.join('')+'</div>';
 const law=(cl)=>{
  const g=app.classGuide[cl], place=app.atlas.find(p=>p.name===s.lawPlace), region=place?.continent||'Вальден';
  if(g.law==='legal')return ['legal','Открытая служба и ремесло разрешены при соблюдении местных законов.'];
  if(region==='Аскалон')return ['blessed','Магию изучают открыто под надзором. Запретные искусства преследуются.'];
  if(region==='Морвейн'&&!s.lawPlace.includes('Сент-Клер'))return [cl==='Друид Старой Веры'?'legal':'blessed','За пределами Сент-Клера чтут Старую Веру. Отношение к другим чарам зависит от местных обычаев.'];
  if(region==='Скагерра')return ['blessed','Рунное ремесло, скальдов и духов предков почитают. К чужим чарам относятся с подозрением.'];
  if(s.lawPlace.includes('Рейнмарка'))return ['blessed','Тайная магия допускается за гильдейский налог.'];
  return [g.law,g.label];
 };
 function renderFolios(d){
  const race=app.races[s.race], guide=app.classGuide[s.className]||app.classGuide.Воин;
  const meta=r=>app.raceGuide.find(x=>x.name===r.name||x.name.startsWith(r.name+' ('));
  const regions=['Вальден','Скагерра','Аскалон','Морвейн'];
  const bonusText=r=>!r.asi.length?'+1 ко всем / +2 и +1':'+2 '+stats[r.asi[0]]+' · +1 '+r.asi.slice(1).map(i=>stats[i]).join(' или ');
  const filter=regions.filter(x=>x===continent)[0]||'';
  root.querySelector('#race-cards').innerHTML='<div class="row folio-filters">'+['',...regions].map(x=>'<button type="button" data-filter="'+x+'" aria-pressed="'+(x===filter)+'">'+(x||'Все материки (13)')+'</button>').join('')+'</div>'+tiles(app.races.filter(r=>!filter||r.continent.includes(filter)||meta(r)?.continent===filter).map(r=>tile('race',r.id,meta(r)?.name||r.name,'<span class="kicker">'+esc(meta(r)?.continent||r.continent)+'</span>'+brief(meta(r)?.description||r.details[0]),tag(bonusText(r)))));
  const m=meta(race);
  const lang=race.id===0?check('Вариант +2 / +1','data-field="variant"',s.variant):'';
  const plus=race.id===0&&s.variant?dropdown('plus','Бонус +2',statChoices):'';
  const minor=(race.id===0&&s.variant)?dropdown('minor','Бонус +1',statChoices.filter(([i])=>i!==Number(s.plus))):race.asi.length===3?dropdown('minor','Бонус +1',statChoices.filter(([i])=>race.asi.slice(1).includes(i))):'';

  const list=xs=>'<ul>'+xs.filter(Boolean).map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>';
  root.querySelector('#ancestry').innerHTML='<div class="folio"><div class="kicker">Выбранный народ · '+esc(m?.continent||race.continent)+'</div><h3>'+esc(m?.name||race.name)+'</h3><p>'+esc(m?.description||race.details[0])+'</p><p>'+esc(m?.home||'')+'</p><div class="row">'+tag('Скорость '+race.speed+' фт.')+tag(m?.vision?'Тёмное зрение '+m.vision+' фт.':'Обычное зрение')+tag(race.languages)+'</div>'+fields(lang,plus,minor)+(race.id===0?fields(dropdown('raceSkill','Бонусный навык',[['','Выбрать'],...choices(skills.map(([n])=>n))]),dropdown('raceTool','Инструмент или транспорт',[['','Выбрать'],...choices(['Инструменты кузнеца','Инструменты плотника','Инструменты кожевника','Набор травника','Сухопутный транспорт','Водный транспорт'])])):'')+'<div class="folio-grid"><div class="folio positive"><strong>Дары и особенности</strong>'+list([race.traits])+'</div><div class="folio negative"><strong>Уязвимости и помехи</strong>'+list(m?.flaws||[m?.relations])+'</div></div></div>';
  root.querySelector('#estate-cards').innerHTML=tiles(app.estates.map(x=>tile('estate',x.id,x.name,brief('Грамотность: '+x.literacyLabel)+brief(x.socialText),tag(x.silver+' сг'))));
  root.querySelector('#background-cards').innerHTML=tiles(app.backgrounds.map(x=>tile('background',x,x,brief(app.backgroundNotes[x]||''))));
  root.querySelector('#class-cards').innerHTML=tiles(app.classes.map(x=>{const [tone,description]=law(x);return tile('className',x,x,brief('Кость хитов: 1к'+app.hitDice[x]+' · Навыков: '+app.classGuide[x].count),'<span class="law-dot '+tone+'" title="'+esc(description)+'" aria-label="'+esc(description)+'"></span>',tone)}),true);
  const [tone,lawText]=law(s.className in app.classGuide?s.className:'Воин');
  root.querySelector('#class-law').innerHTML='<div class="folio"><h3>'+esc(s.className)+'</h3><p class="'+tone+'">'+esc(lawText)+'</p>'+fields('<div class="folio">Спасброски: '+esc(guide.saves.map(i=>stats[i]).join(', '))+'</div>',dropdown('archetype','Планируемый архетип',[['','Выбрать'],...choices(guide.archetypes)]))+(guide.spell>=0||s.arcaneSubclass?'<div class="folio"><strong>Магические параметры и маскировка чар</strong><p>Базовая характеристика: '+esc(stats[guide.spell>=0?guide.spell:3])+'. При скрытом колдовстве — Ловкость рук или Обман.</p>'+tiles(['Заговор · Сл 11','1-й круг · Сл 13','2-й круг · Сл 14','Вербальный компонент · помеха'].map(x=>'<span class="folio">'+x+'</span>'))+'</div>':'')+'</div>';
  root.querySelector('#score-tools').innerHTML='<div class="folio"><strong>Приоритет для класса «'+esc(s.className)+'»</strong><p>'+esc(guide.primary.map(i=>stats[i]).join(' и '))+'</p><button data-action="allocate" type="button" class="wizard-primary">Распределить 27 очков под мой класс</button></div><div class="row folio-filters">'+[['point','Покупка очков (27)'],['standard','Стандартный набор'],['manual','Ручной ввод']].map(([k,v])=>tile('mode',k,v)).join('')+'</div>';
  const estate=app.estates.find(x=>x.id===s.estate);
  const known=[...new Set([race.languages,s.language].filter(Boolean))];
  root.querySelector('#language-panel').innerHTML='<p>'+esc(estate?.literacyLabel||'Грамотность зависит от сословия.')+'</p><div class="row">'+known.map(tag).join('')+'</div><p>Свободный слот можно потратить на новый язык или на чтение и письмо на известном языке.</p>'+fields(dropdown('language','Свободный язык',[['','Выбрать'],...choices(app.extraLanguages)]),dropdown('literacy','Обучение грамоте',[['','Нет'],...choices(race.languages.split(/,|\s\+\s/).map(x=>x.trim()).filter(x=>x&&!/любой/i.test(x)))]));
  root.querySelector('#feat-cards').innerHTML=tiles([tile('feat','','Без черты'),...app.feats.map(x=>{const f=app.featGuide[x.id];return tile('feat',x.id,x.name,brief('Требование: '+(f.req||'нет'))+brief(f.desc||x.desc),f.custom?tag('Авторская'):'')})]);
  const feat=app.featGuide[s.feat], featKeys=['str','dex','con','int','wis','cha'];
  root.querySelector('#feat-note').innerHTML=feat?.statChoices?.length?'<div class="folio">'+dropdown('featAttribute','Характеристика +1',[[-1,'Выбрать'],...feat.statChoices.map(k=>[featKeys.indexOf(k),stats[featKeys.indexOf(k)]])])+'</div>':'';
  root.querySelector('#kit-cards').innerHTML='<div class="folio"><strong>Стартовый набор · '+esc(s.className)+'</strong><div class="row">'+guide.kits.map((k,i)=>'<button type="button" data-kit="'+i+'" '+(s.kitApplied?'disabled':'')+'>'+esc(k.label)+'</button>').join('')+'</div>'+(s.kitApplied?'<p>Стартовый набор уже выдан.</p>':'')+'</div>';
  root.querySelector('#faith-cards').innerHTML=tiles(app.religions.map(x=>tile('faith',x.name,x.name,brief(x.details[1]||x.details[0]))));
 }
 function writeStats(){
  const race=app.races[s.race], values=app.calculate(s);
  const cost=s.scores.reduce((total,n)=>total+(app.cost[n-8]||0),0);
  const mode=s.mode==='standard'?select(app.standard.map(n=>[n,n]),0):'';
  const guide=app.classGuide[s.className];
  const controls=stats.map((name,i)=>{
   const base=s.scores[i], point=s.mode==='point';
   const adj=(delta,text,disabled)=>'<button type="button" data-adjust="'+i+'" data-delta="'+delta+'" aria-label="'+name+' '+text+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
   const input=point?'<div class="row score-adjust">'+adj(-1,'−',base<=8)+'<span>База: '+base+'<small>Цена: '+app.cost[base-8]+' очк.</small></span>'+adj(1,'+',base>=15||cost+app.cost[base-7]-app.cost[base-8]>27)+'</div>':mode?'<select aria-label="'+name+'" data-score="'+i+'">'+select(app.standard.map(n=>[n,n]),base)+'</select>':'<input aria-label="'+name+'" type="number" data-score="'+i+'" min="1" max="30" value="'+base+'">';
   return '<div class="folio score-card '+(guide?.primary.includes(i)?'priority':'')+'"><div class="score-heading"><strong>'+name+'</strong><output>'+values.totals[i]+'</output></div>'+(guide?.primary.includes(i)?'<small>Важно классу</small>':'')+input+'<div class="score-foot">База '+base+' · Народ '+bonus(values.bonuses[i])+(s.featAttribute===i&&values.featBonus?' · Черта +1':'')+' · Мод '+bonus(values.modifiers[i])+' '+roll('d20','1d20',name,values.modifiers[i])+'</div></div>';
  });
  root.querySelector('#stats').innerHTML=(s.mode==='point'?'<p class="wide point-count">Осталось '+(27-cost)+' из 27 очков.</p>':'')+'<div class="wide">'+tiles(controls,true)+'</div><div class="wide">'+tiles(['Максимум хитов · '+(values.hp??'—'),'Порог шока · '+Math.floor((values.hp||0)/2)+' урона','Отдых · 8 ч. в лагере / 3 дня в городе'].map(x=>'<div class="folio">'+x+'</div>'),true)+'</div>';
 }
 function writeSkills(){
  const d=app.calculate(s);
  const rows=(entries,save)=>entries.map(([name,i],j)=>{
   const level=save?Number(saveTrained(i)):trained(name,j);
   const b=d.modifiers[i]+d.proficiency*level;
   return '<tr><td>'+esc(name)+'</td><td>'+check('Владение',(save?'data-save':'data-skill')+'="'+(save?i:j)+'"',level>0)+'</td><td>'+(save?'—':check('Компетентность','data-expert="'+j+'"',level===2))+'</td><td>'+roll(bonus(b),'1d20',name,b)+'</td></tr>';
  }).join('');
  root.querySelector('#skills').innerHTML='<table><thead><tr><th>Проверка</th><th>Владение</th><th>Компетентность</th><th>Бонус</th></tr></thead><tbody>'+rows(skills,false)+'<tr><th colspan="4">Спасброски</th></tr>'+rows(stats.map((name,i)=>[name,i]),true)+'</tbody></table>';
 }
 function writeItems(){
  root.querySelector('#items').innerHTML=s.inventory.map((i,n)=>{
   const action=(key,title)=>'<button data-action="'+key+'" data-item="'+n+'">'+title+'</button>';
   const weapon=i.kind==='weapon';
   const d=app.calculate(s), ranged=Boolean(i.ammo), mod=d.modifiers[ranged?1:0];
   return '<article class="card"><div class="row"><strong>'+esc(i.name)+'</strong><small>'+esc(kinds[i.kind]||'Предмет')+'</small>'+action('subtract','−1')+'<output>'+esc(i.qty)+'</output>'+action('plus','+1')+action('remove','Убрать')+'</div><p>'+esc(i.description)+' '+esc(i.properties)+'</p>'+fields(label('Вес единицы (фунты)','<input type="number" min="0" step="any" data-weight="'+n+'" value="'+esc(i.weight)+'">'),['armor','shield'].includes(i.kind)?check('Надето','data-worn="'+n+'"',i.worn):'',weapon?check('Владение','data-weapon="'+n+'"',i.trained):'')+(weapon?'<div class="row">'+roll('Атака','1d20',i.name,mod+(i.trained?d.proficiency:0))+(i.damage?roll('Урон '+i.damage,i.damage,i.name,mod):'')+'</div>':'')+(ranged?'<div class="row"><span>'+esc(i.ammo)+' · '+(Number(i.rounds)||0)+'</span>'+action('fire','−1 выстрел')+action('recover','+1 подобрать')+action('refill','Пополнить колчан')+'</div>':'')+'</article>';
  }).join('');
 }
 function numbers(){
  const d=app.calculate(s);
  renderFolios(d);
  const ancestry=app.races[s.race];
  const estate=app.estates.find(x=>x.id===s.estate);
  const religion=app.religions.find(x=>x.name===s.faith);
  root.querySelector('#estate-note').innerHTML=estate?'<p><strong>Грамотность</strong> · '+esc(estate.literacyLabel)+'</p><p>'+esc(estate.weaponLaw)+'</p><p>'+esc(estate.socialText)+'</p><p>Стартовый кошель · '+estate.silver+' сг</p><button type="button" data-action="estate-grant" '+(s.estatePaid?'disabled':'')+'>Начислить '+estate.silver+' сг</button>':'';
  root.querySelector('#faith-note').textContent=religion?.details.join(' · ')||'';
  root.querySelector('#feat-note').textContent=app.feats.find(x=>x.id===s.feat)?.desc||'';
  const identity=[ancestry.name,s.className,'уровень '+s.level].join(' · ');
  const metrics=[['Хиты',d.hp??'—'],['КД',d.ac],['Шок',Math.floor((d.hp||0)/2)]];
  const metricCards='<dl class="wizard-metrics">'+metrics.map(([key,val])=>'<div><dt>'+key+'</dt><dd>'+val+'</dd></div>').join('')+'</dl>';
  const shortStats=['СИЛ','ЛОВ','ТЕЛ','ИНТ','МУД','ХАР'];
  const mini='<dl class="mini-attributes">'+shortStats.map((n,i)=>'<div><dt>'+n+'</dt><dd>'+d.totals[i]+'<small>'+bonus(d.modifiers[i])+'</small></dd></div>').join('')+'</dl>';
  const attributes='<dl class="wizard-metrics wizard-attributes">'+stats.map((name,i)=>'<div><dt>'+name+'</dt><dd>'+d.totals[i]+' <small>('+bonus(d.modifiers[i])+')</small></dd></div>').join('')+'</dl>';
  root.querySelector('#wizard-summary').innerHTML='<div class="kicker">Сводка персонажа · '+s.level+' уровень</div><h2>'+esc(s.name||'Безымянный путник')+'</h2><p>'+esc([ancestry.name,s.className].join(' · '))+'</p>'+metricCards+mini+'<dl class="ledger">'+[['Сословие',estate?.name],['Ремесло',s.background],['Вера',s.faith],['Скорость',d.speed+' фт.'],['Кошель',s.coins[1]+' зк, '+s.coins[0]+' сг, '+s.coins[2]+' мп'],['Вес',d.weight.toLocaleString('ru-RU')+' / '+d.capacity+' фн.']].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v||'—')+'</dd></div>').join('')+'</dl><button type="button" data-step="8" class="wizard-primary summary-link">Открыть полный лист персонажа</button>';
  const seal='<span class="wax-seal" aria-hidden="true">✥</span>';
  root.querySelector('#wizard-parchment').innerHTML='<div class="kicker">Лист персонажа Тарруса</div><h2>'+esc(s.name||'Без имени')+'</h2><p>'+esc(identity)+'</p>'+'<div class="parchment-seal">'+seal+portrait+'</div>'+metricCards+attributes+'<p>'+esc([estate?.name,s.background,s.faith,s.goal].filter(Boolean).join(' · '))+'</p>'+
   '<p><strong>Языки</strong> · '+esc([ancestry.languages,s.language].filter(Boolean).join(', '))+'</p>'+
   '<div class="folio-grid"><section class="folio"><h3>Навыки и спасброски</h3><ul>'+skills.map(([name,i],k)=>'<li>'+esc(name)+' <b>'+bonus(d.modifiers[i]+d.proficiency*trained(name,k))+'</b></li>').join('')+'</ul><p>'+esc(app.classGuide[s.className]?.saves.map(i=>stats[i]).join(', ')||'')+'</p></section><section class="folio"><h3>Снаряжение</h3><ul>'+s.inventory.filter(i=>i.qty>0).map(i=>'<li>'+esc(i.name)+' × '+esc(i.qty)+'</li>').join('')+'</ul><p>Вес '+d.weight.toLocaleString('ru-RU')+' / '+d.capacity+' фн.</p><h3>Дары народа</h3><p>'+esc(ancestry.traits)+'</p><h3>Черта</h3><p>'+esc(app.featGuide[s.feat]?.name||'—')+'</p><h3>Вера и цель</h3><p>'+esc([s.faith,s.goal].filter(Boolean).join(' · ')||'—')+'</p></section></div>';
  root.querySelector('#class-note').textContent=app.classNotes[s.className] || '';
  root.querySelector('#background-note').textContent=app.backgroundNotes[s.background] || '';
  const archetype={Воин:'Мистический рыцарь',Плут:'Мистический ловкач'}[s.className];
  root.querySelector('#arcane-subclass').innerHTML=archetype?check(archetype,'data-field="arcaneSubclass"',s.arcaneSubclass):'';
  root.querySelector('#proficiency').textContent='Бонус мастерства '+bonus(d.proficiency)+' · '+s.level+' × к'+d.die;
  const available=app.spellSlots(s);
  root.querySelector('#spell-slots').innerHTML=available.some(Boolean)?
   '<h3>'+(s.className==='Колдун'?'Ячейки магии договора':'Ячейки заклинаний')+'</h3>'+fields(...available.map((total,i)=>total?label('Круг '+(i+1)+' · максимум '+total,'<input type="number" min="0" max="'+total+'" value="'+remaining(i+1,total)+'" data-spell="'+(i+1)+'">'):''))
   :'<p class="muted">На этом уровне ячеек заклинаний нет.</p>';
  root.querySelector('#battle').textContent='КБ '+d.ac+' · Скорость '+(s.exhaustion>=5?0:s.exhaustion>=2?Math.floor(d.speed/2):d.speed)+' фт. · Максимум хитов '+(d.hp==null?'—':s.exhaustion>=4?Math.max(1,Math.floor(d.hp/2)):d.hp);
  root.querySelector('#funds').textContent='Капитал '+d.funds.toLocaleString('ru-RU')+' сг';
  root.querySelector('#load').innerHTML='<p class="load-caption">Вес монет: '+d.coinWeight.toLocaleString('ru-RU')+' фн. · '+(d.weight>d.capacity?'Перегруз':d.weight>d.capacity*2/3?'Предельная нагрузка':d.weight>d.capacity/3?'Тяжёлая нагрузка':'Нормальная нагрузка')+'</p><label>Нагрузка '+d.weight.toLocaleString('ru-RU')+' / '+d.capacity+' фунтов'+(d.weight>d.capacity?' · перегруз':'')+(d.missing?' · вес части предметов не указан':'')+'<progress max="'+Math.max(1,d.capacity)+'" value="'+Math.max(0,d.weight)+'"></progress></label>';

 }
 function refresh(){writeStats();writeSkills();writeItems();numbers()}
 refresh();stepTo(s.step);save();
 root.oninput=e=>{
  const t=e.target,k=t.dataset.field;
  if(t.dataset.coin!==undefined){s.coins[t.dataset.coin]=Math.max(0,Number(t.value)||0);numbers();save();return}
  if(t.dataset.weight!==undefined){s.inventory[t.dataset.weight].weight=t.value===''?null:Math.max(0,Number(t.value)||0);numbers();save();return}
  if(!k||t.type==='checkbox'||t.tagName==='SELECT'||t.type==='number')return;
  s[k]=t.value;if(k==='name'||k==='goal')numbers();save();
 };
 root.onchange=async e=>{
  const t=e.target,k=t.dataset.field;
  if(t.id==='slot'){app.switchSlot(+t.value);app.renderSheet(root);return}
  if(t.id==='emblem'){s.portrait=t.value;app.renderSheet(root);return}
  if(t.id==='portrait-file'||t.id==='json-file'){
   const file=t.files[0];if(!file)return;
   try{
    if(file.size>2_000_000)throw Error('Размер файла превышает 2 МБ');
    if(t.id==='json-file')app.sheet=app.normalize(JSON.parse(await file.text()));
    else{
     if(!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type))throw Error('Выберите PNG, JPEG, WebP или GIF');
     s.portrait=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(file)});
    }
    app.renderSheet(root);
   }catch(error){status(error.message||'Не удалось открыть файл')}
   return;
  }
  if(k){
   let v=t.type==='checkbox'?t.checked:t.value;
   if(t.type==='number'&&(v!==''||typeof s[k]==='number'))v=Math.max(+t.min||0,Math.min(t.max?+t.max:Infinity,Math.trunc(Number(v)||0)));
   if(['race','plus','minor'].includes(k))v=Number(v);
   if(k==='mode'&&v!=='manual')s.scores=v==='standard'?[...app.standard]:Array(6).fill(8);
   if(k==='featAttribute')v=Number(v);
   if(k==='archetype')s.arcaneSubclass=/^Мистический (рыцарь|ловкач)/.test(v);
   if(k==='literacy'&&v)s.language='';
   if(k==='language'&&v)s.literacy='';
   if(k==='className'&&v!==s.className){s.arcaneSubclass=false;s.hitDie='';root.querySelector('[data-field="hitDie"]').value=''}
   if(k==='race')s.minor=app.races[v].asi[1]??1;
   if(k==='plus'&&v===Number(s.minor))s.minor=(v+1)%6;
   s[k]=v;
   if(t.type==='number')t.value=v;
   if(k==='exhaustion')root.querySelector('[data-condition="Истощён"]').checked=v>0;
   refresh();save();return;
  }
  if(t.dataset.spell!==undefined){
   const rank=Number(t.dataset.spell), total=app.spellSlots(s)[rank-1]||0;
   s.spentSlots[slotKey(rank)]=total-Math.min(total,Math.max(0,Math.trunc(Number(t.value)||0)));
   t.value=remaining(rank,total);save();return;
  }
  if(t.dataset.score!==undefined){
   const i=+t.dataset.score, old=s.scores[i], next=Math.trunc(Number(t.value));
   if(s.mode==='standard'){const other=s.scores.indexOf(next);if(other>=0)s.scores[other]=old;s.scores[i]=next}
   else if(s.mode==='point'){const scores=[...s.scores];scores[i]=Math.min(15,Math.max(8,next));if(scores.reduce((sum,x)=>sum+app.cost[x-8],0)<=27)s.scores=scores}
   else s.scores[i]=Math.max(1,Math.min(30,next));
  }
  if(t.dataset.skill!==undefined)s.skills[t.dataset.skill]=t.checked?1:0;
  if(t.dataset.expert!==undefined)s.skills[t.dataset.expert]=t.checked?2:1;
  if(t.dataset.save!==undefined)s.saves[t.dataset.save]=t.checked;
  if(t.dataset.condition!==undefined){
   if(t.dataset.condition==='Истощён'){s.exhaustion=t.checked?Math.max(1,s.exhaustion):0;root.querySelector('[data-field="exhaustion"]').value=s.exhaustion}
   else s.conditions[t.dataset.condition]=t.checked;
  }
  if(t.dataset.weapon!==undefined)s.inventory[t.dataset.weapon].trained=t.checked;
  if(t.dataset.worn!==undefined){const item=s.inventory[t.dataset.worn];s.inventory.filter(i=>i.kind===item.kind).forEach(i=>i.worn=false);item.worn=t.checked}
  refresh();save();
 };
 root.onsubmit=e=>{
  if(e.target.id!=='new-item')return;
  e.preventDefault();const i=Object.fromEntries(new FormData(e.target));
  i.name=i.name.trim();if(!i.name)return;
  i.weight=i.weight===''?null:Number(i.weight);i.qty=1;i.rounds=0;
  s.inventory.push(i);e.target.reset();writeItems();numbers();save();
 };
 root.onclick=e=>{
  const adjust=e.target.closest('[data-adjust]');
  if(adjust&&s.mode==='point'){
   const i=Number(adjust.dataset.adjust), delta=Number(adjust.dataset.delta), next=s.scores[i]+delta;
   const proposed=s.scores.map((n,index)=>index===i?next:n);
   if(next>=8&&next<=15&&proposed.reduce((sum,n)=>sum+app.cost[n-8],0)<=27){s.scores=proposed;refresh();save()}
   return;
  }
  const choice=e.target.closest('[data-pick]');
  if(choice){
   const {pick,value}=choice.dataset;
   if(pick==='race'){s.race=Number(value);s.minor=app.races[s.race].asi[1]??1}
   else if(pick==='className'&&value!==s.className){s.className=value;s.archetype='';s.arcaneSubclass=false;s.hitDie='';root.querySelector('[data-field="hitDie"]').value=''}
   else if(pick==='mode'&&value!==s.mode){s.mode=value;if(value!=='manual')s.scores=value==='standard'?[...app.standard]:Array(6).fill(8)}
   else if(pick==='feat'){s.feat=value;s.featAttribute=-1}
   else if(['estate','background','faith'].includes(pick))s[pick]=value;
   refresh();save();return;
  }
  const filterBtn=e.target.closest('[data-filter]');if(filterBtn){continent=filterBtn.dataset.filter;numbers();return}
  const kitBtn=e.target.closest('[data-kit]');
  if(kitBtn&&!s.kitApplied){
   const kit=app.classGuide[s.className]?.kits[+kitBtn.dataset.kit];if(!kit)return;
   const kinds={weapon:'weapon',armor:'armor',shield:'shield',ammo:'ammo'};
   for(const it of kit.items){
    const kind=kinds[it.category]||'item', ammo=it.ammoType==='bolts'?'Болты':it.ammoType==='arrows'?'Стрелы':'';
    s.inventory.push({name:it.name,kind,qty:1,weight:it.weight,price:(it.costCopper||0)/10,description:it.note||it.props||'',armor:it.armorType,ac:it.acBase,damage:it.dmg?.match(/^[0-9]+d[0-9]+/)?.[0],ammo,rounds:ammo?20:0,worn:['armor','shield'].includes(kind)&&!s.inventory.some(x=>x.kind===kind&&x.worn)});
   }
   s.kitApplied=true;refresh();save();return;
  }
  const stepButton=e.target.closest('[data-step]');if(stepButton){stepTo(stepButton.dataset.step,true);return}
  const b=e.target.closest('[data-action]');if(!b)return;
  const i=s.inventory[b.dataset.item];
  switch(b.dataset.action){
  case 'add': {const item=app.equipment[Number(root.querySelector('#gear').value)];const saved=s.inventory.find(i=>i.id===item.id);if(saved)saved.qty++;else s.inventory.push({...item,qty:1,rounds:0});break}
  case 'plus':i.qty++;break;
  case 'subtract':i.qty=Math.max(0,i.qty-1);if(!i.qty)i.worn=false;break;
  case 'remove':s.inventory.splice(+b.dataset.item,1);break;
  case 'fire':i.rounds=Math.max(0,(i.rounds||0)-1);break;
  case 'recover':i.rounds=(i.rounds||0)+1;break;
  case 'refill':i.rounds=Math.max(i.rounds||0,20);break;
  case 'secret':s.secret=app.secretPresets[Math.floor(Math.random()*app.secretPresets.length)];root.querySelector('[data-field="secret"]').value=s.secret;save();return;
  case 'estate-grant':{const estate=app.estates.find(x=>x.id===s.estate);if(!estate||s.estatePaid)return;s.coins[0]+=estate.silver;s.estatePaid=true;root.querySelector('[data-coin="0"]').value=s.coins[0];numbers();save();return}
  case 'allocate':{const plan=[...(app.classGuide[s.className]?.plan||app.standard)];s.mode='point';s.scores=plan.reduce((sum,v)=>sum+app.cost[v-8],0)<=27?plan:[15,14,13,10,10,10];refresh();save();return}
  case 'json':app.download();return;
  case 'import':root.querySelector('#json-file').click();return;
  case 'print': {
   const d=app.calculate(s), race=app.races[s.race];
   const section=(title,lines)=>'<section class="print-section"><h2>'+title+'</h2>'+lines.map(t=>'<div>'+esc(t)+'</div>').join('')+'</section>';
   app.printSheet('<h1>'+esc(s.name||'Лист персонажа')+'</h1>'+portrait+'<p>'+esc([race.name,s.className,'уровень '+s.level,s.gender,s.age,app.estates.find(x=>x.id===s.estate)?.name,s.background,s.faith,s.motivation,s.goal].filter(Boolean).join(' · '))+'</p>'+section('Характеристики',stats.map((n,i)=>n+' '+d.totals[i]+' ('+bonus(d.modifiers[i])+')'))+section('Бой',['КБ '+d.ac+' · Скорость '+d.speed+' фт. · Мастерство '+bonus(d.proficiency),'Хиты '+(s.hp===''?'—':s.hp)+' / '+(d.hp??'—')+' · Временные '+s.temp,'Истощение '+s.exhaustion+' · Спасброски от смерти '+s.deadOk+' / '+s.deadFail,...Object.keys(s.conditions).filter(k=>s.conditions[k])])+section('Навыки и спасброски',[...skills.map(([n,i],j)=>n+' '+bonus(d.modifiers[i]+d.proficiency*trained(n,j))),...stats.map((n,i)=>n+' · спасбросок '+bonus(d.modifiers[i]+(saveTrained(i)?d.proficiency:0)))])+section('Инвентарь',s.inventory.map(i=>i.name+' × '+i.qty+(i.worn?' · надето':'')+(i.ammo?' · '+i.ammo+' '+(i.rounds||0):'')).concat(['Капитал '+d.funds+' сг','Вес '+d.weight+' / '+d.capacity+' фунтов']))+section('Способности и заметки',[race.traits,s.language,app.feats.find(x=>x.id===s.feat)?.name,s.training,s.abilities,...app.spellSlots(s).flatMap((total,i)=>total?['Круг '+(i+1)+' · осталось '+remaining(i+1,total)+' из '+total]:[]),s.slots,s.notes].filter(Boolean)));
   return;
  }}
  writeItems();numbers();save();
 };
};
})();