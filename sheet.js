(() => {
const app=TarrusApp;
const {stats,skills}=app;
const kinds={item:'Предмет',weapon:'Оружие',armor:'Броня',shield:'Щит',ammo:'Боеприпасы'};
const steps=['Памятка новичка','Народ','Сословие и ремесло','Класс и магия','Характеристики','Навыки и языки','Снаряжение и вес','Вера и секрет','Лист персонажа'];
const seals=[["Корона на червлени","#781e28","M23 32l11 7 6-13 6 13 11-7-5 19H28z M28 56h24"],["Серебряный месяц","#243754","M49 22a19 19 0 1 0 9 32 21 21 0 0 1-9-32z M58 22v12m-6-6h12"],["Башня пограничья","#283c36","M27 57V35h-4V24h8v7h5v-7h8v7h5v-7h8v11h-4v22z M37 57V45q3-6 6 0v12"],["Золотой шеврон","#643820","M20 51l20-23 20 23-6 5-14-16-14 16z M40 19v7m-4-4h8"],["Дубовый лист","#304b35","M29 57c10-7 6-14 4-18-3-5 1-10 6-7-2-8 5-12 9-6 6-3 10 2 7 7 6 5 2 12-5 10 2 8-5 11-11 7 M29 57l19-21"],["Сокол на лазури","#324363","M40 33 18 23l8 15 9 4-6 8 9-2 2 10 3-10 8 2-5-8 9-4 7-15-22 10z"],["Солнце на пурпуре","#52304f","M40 20v8m0 26v8M19 41h8m26 0h8M25 26l6 6m18 18 6 6m0-30-6 6M31 50l-6 6 M40 30a11 11 0 1 0 0 22 11 11 0 0 0 0-22z"],["Ключ на черни","#292728","M40 24a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M40 44v17m0-4h10m-10-6h7"]];
app.renderSheet = root => {
 const {esc,select}=app,s=app.sheet;
 let continent='', replacingKit=false;
 const oldKitItems=new Set();
 const choices=values=>values.map(x=>[x,x]);
 const statChoices=stats.map((x,i)=>[i,x]);
 const label=(title,control)=>'<label>'+title+control+'</label>';
 const data=(key)=>' data-field="'+key+'"';
 const input=(key,title,type='text',attrs='')=>label(title,'<input type="'+type+'"'+data(key)+' value="'+esc(s[key])+'" '+attrs+'>');
 const area=(key,title)=>label(title,'<textarea'+data(key)+'>'+esc(s[key])+'</textarea>');
 const dropdown=(key,title,opts)=>label(title,'<select'+data(key)+'>'+select(opts,s[key])+'</select>');
 const backup=(label,items)=>({label,items:items.map(id=>{
  const item=app.equipment.find(entry=>entry.id===id);
  return {...item,category:item.kind,dmg:item.damage,props:item.description,ammoType:item.ammo==='Стрелы'?'arrows':item.ammo==='Болты'?'bolts':''};
 })});
 const kitOptions=()=>[...app.classGuide[s.className].kits,backup('Походный набор · копьё, нож и припасы',[7,22,3,4]),backup('Лёгкий дорожный набор · посох и припасы',[23,3,4])];
 const field=(title,html,step)=>'<fieldset data-wizard-panel="'+step+'"><legend>'+title+'</legend>'+html+'</fieldset>';
 const fields=(...inputs)=>'<div class="fields">'+inputs.join('')+'</div>';
 const check=(title,attrs,checked)=>'<label class="check"><input type="checkbox" '+attrs+(checked?' checked':'')+'>'+title+'</label>';
 const rules=app.creationRules;
 const raceRules=()=>rules.races.find(r=>r.name===app.races[s.race].name||r.name.startsWith(app.races[s.race].name+' ('));
 const backgroundRules=()=>rules.backgrounds[rules.aliases[s.background]?.[0]||s.background];
 const racialOptions=()=>({0:skills.map(([name])=>name),7:['Магия','История'],10:['Выступление','Запугивание']})[s.race]||[];
 const racialSkills=()=>new Set([...raceRules()?.skills||[],...({1:['Выживание'],9:['Скрытность'],11:['Обман']}[s.race]||[]),...(racialOptions().includes(s.raceSkill)?[s.raceSkill]:[])].map(value=>typeof value==='number'?value:skills.findIndex(([name])=>name===value||name.startsWith(value+' ('))).filter(i=>i>=0));
 const fixedSkills=()=>new Set([...racialSkills(),...(backgroundRules()?.skills||[])]);
 const pool=()=>rules.pools[s.className]||[];
 const skillLimit=()=>app.classGuide[s.className]?.count||0;
 const picked=()=>pool().filter(i=>s.skills[i]>0&&!fixedSkills().has(i)).slice(0,skillLimit());
 const featSkills=()=>s.feat==='tarrus_courtier'?['Обман','Проницательность']:s.feat==='perceptive'?['Внимательность']:[];
 const featSkill=()=>featSkills().length===1?featSkills()[0]:featSkills().includes(s.featSkill)?s.featSkill:'';
 const trained=(_,i)=>Math.min(2,classTraining(i)+Number(Boolean(featSkill())&&skills[i]?.[0]===featSkill()));
 const classTraining=(i)=>Number(fixedSkills().has(i)||picked().includes(i))+(expertiseLimit()>0&&s.skills[i]===2&&(fixedSkills().has(i)||picked().includes(i))&&skills.map(([,],k)=>k).filter(k=>s.skills[k]===2&&(fixedSkills().has(k)||picked().includes(k))).slice(0,expertiseLimit()).includes(i)?1:0);
 const nativeLanguages=()=>app.races[s.race].languages.split(/\s*,\s*|\s*\+\s*/).filter(x=>x&&!/любой/i.test(x));
 const languageLimit=()=> (raceRules()?.slots||0)+(backgroundRules()?.slots||0);
 const commander=()=>s.background==='Ветеран междоусобиц';
 const commanderLiteracy=()=>commander()&&s.estate==='naemniki'?'Вальдский':'';
 const literacyLabel=estate=>commanderLiteracy()?'Бывший командир · чтение и письмо на вальдском':estate?.literacyLabel||'Грамотность зависит от сословия.';
 const canReadCommander=language=>Boolean(commanderLiteracy())&&language.startsWith('Вальдский');
 const listedLanguages=()=>[...nativeLanguages().map(name=>canReadCommander(name)?name+' (чтение и письмо)':name),...(!nativeLanguages().some(canReadCommander)&&commanderLiteracy()?['Вальдский (чтение и письмо)']:[]),...s.languageSlots.filter(Boolean).map(value=>value.startsWith('read:')?value.slice(5)+' (чтение и письмо)':value.slice(4))];
 const languageOptions=()=>[...app.extraLanguages.filter(x=>!nativeLanguages().some(n=>x===n||x.startsWith(n+' ('))).map(x=>['say:'+x,x]),...nativeLanguages().filter(x=>!canReadCommander(x)).map(x=>['read:'+x,'Чтение и письмо · '+x])];
 const normalizePicks=()=>{
  const keep=picked(), fixed=fixedSkills();
  s.skills=Object.fromEntries(Object.entries(s.skills).filter(([i,v])=>keep.includes(+i)||(fixed.has(+i)&&expertiseLimit()>0&&v===2)));
  let expert=0;
  for(const i of Object.keys(s.skills))if(s.skills[i]===2&&++expert>expertiseLimit())s.skills[i]=1;
  const allowed=new Set(languageOptions().map(([id])=>id));
  const used=new Set();
  s.languageSlots=Array.from({length:languageLimit()},(_,i)=>{const value=s.languageSlots[i];if(!allowed.has(value)||used.has(value))return '';used.add(value);return value});
 };
 const saveTrained=i=>Boolean(app.classGuide[s.className]?.saves.includes(i)||s.className==='Плут'&&s.level>=15&&i===4);
 const bonus=n=>n>=0?'+'+n:String(n);
 const roll=(title,formula,name,mod=0,test='')=>'<button type="button" data-roll="'+esc(formula)+'" data-label="'+esc(name)+'" data-mod="'+mod+'"'+((test==='check'&&s.exhaustion>=1)||(test==='attack'&&s.exhaustion>=3)||(test==='save'&&s.exhaustion>=3)?' data-disadvantage="true"':'')+'>'+esc(title)+'</button>';
 function emblem(index){
  const [name,color,figure]=seals[index]||seals[0];
  const shield='M10 10H70V40Q68 61 40 74 12 61 10 40Z';
  return '<svg class="portrait heraldic-shield" viewBox="0 0 80 80" role="img" aria-label="'+esc(name)+'"><path d="'+shield+'" fill="'+color+'" stroke="#b8874e" stroke-width="3"/><path d="M16 16h48v24Q62 56 40 68 18 56 16 40Z" fill="none" stroke="#e7c386" stroke-opacity=".7"/><path d="'+figure+'" fill="none" stroke="#f4d899" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/></svg>';
 }
 const slotKey=(rank)=>s.className+'|'+rank;
 const remaining=(rank,total)=>Math.max(0,total-Math.min(total,Math.max(0,Math.trunc(Number(s.spentSlots[slotKey(rank)])||0))));
 const portrait=/^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/.test(s.portrait)?'<img class="portrait" src="'+esc(s.portrait)+'" alt="Портрет персонажа">':emblem(Number(s.portrait)||0);
 const gear='<div class="row"><label>Каталог<select id="gear">'+select(app.equipment.filter(item=>!item.service).map(i=>[i.id,i.name+' · '+i.price+' сг · '+i.weight.toLocaleString('ru-RU')+' фн.']),0)+'</select></label><button data-action="add">Добавить из каталога</button></div><div class="row"><label>Готовый набор<select id="gear-bundle"><option value="0">Дорожные припасы</option><option value="1">Лучник</option><option value="2">Метатель</option></select></label><button data-action="add-bundle">Добавить набор в инвентарь</button></div><details><summary>Создать свой предмет / оружие</summary><div class="gm-notice"><strong>Сначала спросите мастера.</strong> Добавляйте свой предмет или оружие только после того, как мастер одобрит его свойства, вес и цену.</div><form id="new-item" class="stack">'+fields('<label>Название<input name="name" required></label>','<label>Тип<select name="kind">'+select(Object.entries(kinds),'item')+'</select></label>','<label>Урон<input name="damage" placeholder="1d8"></label>','<label>Характеристика оружия<select name="attackAbility"><option value="">Автоматически</option><option value="strength">Сила</option><option value="dexterity">Ловкость</option><option value="finesse">Фехтовальное</option></select></label>','<label>КБ<input name="ac" type="number" min="0"></label>','<label>Вес (фунты)<input name="weight" type="number" min="0" step="any"></label>','<label>Цена (сг)<input name="price" type="number" min="0" step="any"></label>','<label>Категория брони<select name="armor">'+select([['light','Лёгкая'],['medium','Средняя'],['heavy','Тяжёлая']],'light')+'</select></label>','<label>Требование Силы<input name="strength" type="number" min="0"></label>','<label>Тип боеприпасов<input name="ammo" placeholder="Стрелы или болты"></label>','<label>Свойства<input name="properties"></label>','<label>Описание<textarea name="description"></textarea></label>')+'<button>Добавить предмет</button></form></details><div id="items" class="stack"></div>';
 root.innerHTML='<div class="wizard">'+'<section class="forge-hero"><div><h1>Кузница персонажа</h1><p>Корона Тюремщика · Таррус</p></div></section>'+'<details class="forge-settings"'+(matchMedia('(min-width: 861px)').matches?' open':'')+'><summary>Тема, слот и оформление</summary><div class="row wizard-tools"><label>Тема Кузницы<select id="forge-theme">'+select(TarrusTheme.themes,document.body.dataset.theme)+'</select></label><label>Сохранённый персонаж<select id="slot">'+select(Array.from({length:5},(_,i)=>[i,'Слот '+(i+1)]),app.slot)+'</select></label><p id="save-state" class="muted" aria-live="polite"></p></div></details><nav class="wizard-tabs" aria-label="Шаги конструктора">'+steps.map((title,i)=>'<button type="button" data-step="'+i+'">'+(i?'<span class="step-prefix">'+i+'. </span>':'')+title+'</button>').join('')+'</nav><div class="forge-mobile"><label>Этап создания<select id="forge-step">'+select(steps.map((title,i)=>[i,i?i+'. '+title:title]),s.step)+'</select></label><button type="button" id="forge-summary-toggle" aria-expanded="false" aria-controls="wizard-summary" aria-label="Сводка персонажа">Сводка</button></div><div class="wizard-workspace"><div class="sheet"><aside id="step-checklist" class="card" aria-live="polite"></aside><div id="level-toast" class="level-toast" role="status" hidden></div>'+
 field('Памятка новичка','<h2>Создай героя Тарруса</h2><p>Выбери народ, ремесло и класс, распредели характеристики и собери снаряжение. Сводка обновляется после каждого выбора. На последнем шаге проверьте героя и откройте лист для игры и печати.</p><div class="row"><button type="button" data-step="1" class="wizard-primary">Начать создание</button><a class="cta" href="#races">Энциклопедия народов</a></div>',0)+
 field('Народы четырёх материков','<h2>Выберите происхождение и народ</h2><div id="race-cards"></div><div id="ancestry"></div>',1)+
 field('Шаг 2А · Юридический статус','<h2>Выберите сословие Тарруса</h2><div id="estate-cards"></div><div id="estate-note"></div>',2)+field('Шаг 2Б · Жизненный опыт','<h2>Выберите предысторию</h2><div id="background-cards"></div><p id="background-note" hidden></p>',2)+
 field('Боевая роль и закон','<h2>Выберите класс и архетип</h2>'+dropdown('lawPlace','Государство',app.atlas.filter(x=>x.type==='Государства').map(x=>[x.name,x.name]))+'<div id="class-cards"></div><div id="fighting-style"></div><div id="class-law"></div>'+'<div id="arcane-subclass"></div><p id="proficiency"></p><p id="class-note" class="muted"></p><div id="spell-slots"></div>'+area('abilities','Способности класса и заклинания'),3)+
 field('Характеристики и порог выживания','<h2>Распределение характеристик</h2><div id="score-tools"></div><details class="folio stat-guide" open><summary>Как работают характеристики и покупка очков</summary><div class="folio-grid"><section><strong>1. Значение и модификатор</strong><p>Значение отражает возможности героя. К броску d20 прибавляется модификатор: (значение − 10) ÷ 2 с округлением вниз.</p><div class="row"><span>8–9 · −1</span><span>10–11 · 0</span><span>12–13 · +1</span><span>14–15 · +2</span><span>16–17 · +3</span></div></section><section><strong>2. Покупка очков</strong><p>Все шесть характеристик начинаются с 8. Доступно 27 очков. Повышение до 13 стоит по 1 очку за шаг. Переход к 14 и 15 стоит по 2 очка. Базовое значение ограничено 15, затем прибавляются бонусы народа и черты.</p></section></div><strong>3. За что отвечает каждая характеристика в Остмарке</strong><div class="folio-grid folio-triple"><p><b>Сила</b> — ближний бой, Атлетика и переносимый вес.</p><p><b>Ловкость</b> — стрельба, защита, инициатива, скрытность и маскировка чар.</p><p><b>Телосложение</b> — хиты, выносливость и порог шока.</p><p><b>Интеллект</b> — алхимия, расследование, знания и магия книжников.</p><p><b>Мудрость</b> — внимательность, выживание, медицина и божественная магия.</p><p><b>Харизма</b> — переговоры, обман, запугивание и магия бардов.</p></div></details>'+'<div id="stats" class="fields"></div>',4)+
 field('Шаг 5А · Навыки и спасброски','<div id="skills" class="table-wrap"></div>',5)+field('Шаг 5Б · Речь и письменность','<h2>Языки Тарруса и грамотность</h2><div id="language-panel"></div>',5)+field('Шаг 5В · Приземлённые черты','<h2>Особая черта</h2><div id="feat-cards"></div><div id="feat-note"></div>',5)+
 field('Снаряжение, кошель и перегруз','<div id="kit-cards"></div><div class="folio">'+fields(...['Серебряные гроши','Золотые кроны','Медные пфенниги'].map((name,i)=>'<div class="folio wallet-amount"><strong>'+name+'</strong><output data-wallet="'+i+'">'+s.coins[i]+'</output></div>'))+'<p id="funds"></p><div id="load"></div></div><h3>Инвентарь и лавка</h3>'+gear,6)+
 field('Вера и секрет','<div id="faith-cards"></div>'+fields(input('motivation','Мировоззрение / мотивация'),input('goal','Личная цель'))+'<p id="faith-note" class="muted"></p><details><summary>Личный секрет</summary>'+area('secret','Что скрывает персонаж')+'<button data-action="secret" type="button">Случайный секрет</button></details>',7)+
 '<section data-wizard-panel="8" id="forge-readiness" class="card" aria-labelledby="forge-readiness-title"><h2 id="forge-readiness-title">Проверка перед игрой</h2><div id="forge-review"></div></section>'+
 field('Уровень персонажа','<div id="level-progress"></div>',8)+
 field('Личность и портрет',fields(input('name','Имя'),input('gender','Пол'),input('age','Возраст'))+'<div class="row">'+portrait+label('Встроенный герб','<select id="emblem">'+select(seals.map(([name],i)=>[i,name]),s.portrait)+'</select>')+label('Загрузить портрет','<input id="portrait-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif">')+'</div>',8)+
 '<section data-wizard-panel="8" id="wizard-parchment" class="wizard-parchment"></section>'+
 '<footer class="wizard-controls row"><button type="button" id="wizard-back">Назад</button><span id="wizard-progress" aria-live="polite"></span><button type="button" id="wizard-next" class="wizard-primary">Далее</button></footer>'+
 field('Заметки, заклинания и способности',fields(area('slots','Заметки о ячейках'),area('notes','Связи, долги, клятвы'))+'<div class="row"><button data-action="json">Скачать JSON</button><button data-action="import">Загрузить JSON</button><button data-action="print">Печать / Сохранить в PDF</button><input type="file" id="json-file" accept=".json,application/json" hidden></div>',8)+'</div><aside id="wizard-summary" class="card wizard-summary" aria-label="Сводка персонажа"></aside></div></div>';
 const status=message=>{root.querySelector('#save-state').textContent=message};
 const save=()=>{const saved=app.save();status(app.cloudSheet?.text()??(saved?'Автосохранение включено':'Хранилище недоступно. Скачайте JSON, чтобы сохранить изменения.'))};
 function stepTo(value,focus=false){
  s.step=Math.min(8,Math.max(0,Math.trunc(Number(value)||0)));
  checklist();
  root.querySelector('#forge-step').value=s.step;
  root.querySelector('.wizard').dataset.forgeStep=s.step;
  for(const panel of root.querySelectorAll('[data-wizard-panel]'))panel.hidden=Number(panel.dataset.wizardPanel)!==s.step;
  for(const button of root.querySelectorAll('.wizard-tabs [data-step]')){
   if(Number(button.dataset.step)===s.step)button.setAttribute('aria-current','step');
   else button.removeAttribute('aria-current');
  }
  const back=root.querySelector('#wizard-back'),next=root.querySelector('#wizard-next');
  back.hidden=s.step===0;next.hidden=s.step===8;
  back.dataset.step=s.step-1;next.dataset.step=s.step+1;
  next.textContent=s.step===7?'Проверить и открыть лист':s.step===0?'Начать создание':'Далее';
  root.querySelector('#wizard-progress').textContent=s.step?'Шаг '+s.step+' из 8':'Памятка новичка';
  if(focus){
   const panel=root.querySelector('[data-wizard-panel="'+s.step+'"]');
   const title=panel.querySelector('h2,legend') || panel;
   title.tabIndex=-1;
   title.focus({preventScroll:true});
   title.scrollIntoView({block:'start'});
   save();
  }
 }
 let toastTimer;
 function notify(text){
  const node=root.querySelector('#level-toast');
  clearTimeout(toastTimer);node.textContent=text;node.hidden=false;
  toastTimer=setTimeout(()=>{node.hidden=true},6500);
 }
 const improvements=()=>app.advancement.improvements(s);
 const maxDice=()=>s.level;
 const expertiseLimit=()=>s.className==='Плут'?(s.level>=6?4:2):s.className==='Бард'?(s.level>=10?4:s.level>=3?2:0):0;
 const diceLeft=()=>s.hitDice===''?maxDice():Math.min(maxDice(),s.hitDice);
 const allocationRemaining=()=>27-s.scores.reduce((sum,n)=>sum+app.cost[n-8],0);
 const features=level=>app.advancement.features[s.className]?.[level];
 const slotCounts=()=>app.spellSlots(s);
 const newSlots=level=>{const old=app.spellSlots({...s,level:level-1}),current=app.spellSlots({...s,level});return current.some((n,i)=>n>(old[i]||0))};
 const reviewLevels=()=>Array.from({length:s.level-1},(_,i)=>i+2).filter(level=>features(level)||newSlots(level));
 function checklist(){
  const choices=s.languageSlots.filter(Boolean).length;
  const checks=[
   [['Открыть первый шаг',false]],
   [['Выбрать народ',Boolean(app.races[s.race])],['Выбрать навык от народа',!racialOptions().length||racialOptions().includes(s.raceSkill)]],
   [['Выбрать сословие',Boolean(s.estate)],['Выбрать предысторию',Boolean(s.background)]],
   [['Выбрать класс',Boolean(s.className)],['Выбрать архетип на текущем уровне',s.level<(app.advancement.subclass[s.className]||99)||Boolean(s.archetype)]],
   [['Распределить все 27 очков',allocationRemaining()===0]],
   [['Заполнить навыки класса',picked().length>=skillLimit()],['Заполнить языковые слоты',choices>=languageLimit()],['Выбрать компетентности',skills.filter((_,i)=>classTraining(i)===2).length>=expertiseLimit()]],
   [['Выбрать стартовый комплект или указать своё снаряжение',s.kitApplied||s.inventory.some(i=>i.qty>0)]],
   [['Выбрать веру',Boolean(s.faith)],['Указать цель или мотивацию',Boolean(s.goal.trim()||s.motivation.trim())]],
   [['Указать имя',Boolean(s.name.trim())],['Указать пол',Boolean(s.gender.trim())],['Указать возраст',Boolean(s.age.trim())],...reviewLevels().filter(level=>!s.levelNotes[level]).map(level=>['Проверить умения и заклинания за '+level+'-й уровень',Boolean(s.levelNotes[level])]),...improvements().map(level=>['Распределить два повышения характеристик за '+level+'-й уровень',s.levelChoices[level]?.filter(i=>Number.isInteger(i)&&i>=0).length===2])]
  ];
  const pending=(checks[s.step]||[]).filter(([,done])=>!done);
  const review=root.querySelector('#forge-review');
  const items=checks.slice(1).flatMap((group,i)=>group.filter(([,done])=>!done).map(([text])=>({text,step:i+1})));
  const markup=items.length?'<p>Осталось проверить: '+items.length+'. Лист доступен как черновик.</p><ul>'+items.map(({text,step})=>'<li><button type="button" data-step="'+step+'">'+esc(text)+'</button></li>').join('')+'</ul>':'<p>Пункты конструктора заполнены. Проверьте детали листа перед сессией.</p>';
  if(review.innerHTML!==markup)review.innerHTML=markup;
  root.querySelector('#step-checklist').hidden=!pending.length;
  root.querySelector('#step-checklist').innerHTML='<strong>Чек-лист шага</strong><ul>'+pending.map(([text,done])=>'<li class="'+(done?'done':'pending')+'"><span aria-hidden="true">'+(done?'✓':'○')+'</span> '+esc(text)+'<span class="check-status">'+(done?'Готово':'К заполнению')+'</span></li>').join('')+'</ul>';
 }
 function levelPanel(){
  const pendingSubclass=s.level>1&&s.level>=(app.advancement.subclass[s.className]||99)&&!s.archetype;
  const options=[[-1,'Выбрать характеристику'],...statChoices];
  const allocations=improvements().map(level=>'<section class="folio"><strong>Характеристики · '+level+'-й уровень</strong><p>Распределите два бонуса +1. Можно выбрать одну характеристику дважды. Предел — 20.</p>'+fields(...[0,1].map(i=>label('Бонус '+(i+1),'<select data-advancement="'+level+'" data-choice="'+i+'">'+select(options,s.levelChoices[level]?.[i]??-1)+'</select>')) )+'</section>').join('');
  const style=app.activeStyle(s);
  const styleInfo=style?'<p>Боевой стиль: '+esc(app.styleOptions[style])+'</p>':'';
  const history=reviewLevels().filter(level=>!s.levelNotes[level]).map(level=>({level,gain:[features(level),newSlots(level)?'Новые ячейки заклинаний':''].filter(Boolean).join(' · ')}));
  root.querySelector('#level-progress').innerHTML='<div class="row"><strong>Уровень '+s.level+' / 15</strong><button type="button" data-action="level-up" class="wizard-primary" '+(s.level>=15?'disabled':'')+'>Повысить уровень</button><button type="button" data-action="level-down" '+(s.level<=1?'disabled':'')+' >Понизить уровень</button></div>'+styleInfo+
   (pendingSubclass?'<p>Требуется выбрать архетип. <button type="button" data-step="3">К классу и магии</button></p>':'')+
   allocations+
   (history.length?'<details><summary>Новые умения и заклинания</summary><ul>'+history.map(x=>'<li>'+x.level+'-й уровень · '+esc(x.gain)+' '+'<button type="button" data-dismiss-level="'+x.level+'">Учтено</button>'+'</li>').join('')+'</ul></details>':'')+
   (s.level>1?area('abilities','Записи о новых умениях и заклинаниях'):'');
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
  root.querySelector('#ancestry').innerHTML='<div class="folio"><div class="kicker">Выбранный народ · '+esc(m?.continent||race.continent)+'</div><h3>'+esc(m?.name||race.name)+'</h3><p>'+esc(m?.description||race.details[0])+'</p><p>'+esc(m?.home||'')+'</p><div class="row">'+tag('Скорость '+race.speed+' фт.')+tag(m?.vision?'Тёмное зрение '+m.vision+' фт.':'Обычное зрение')+tag(race.languages)+'</div>'+fields(lang,plus,minor)+(racialOptions().length?fields(dropdown('raceSkill','Навык от народа',[['','Выбрать'],...choices(racialOptions())])):'')+(race.id===0?fields(dropdown('raceTool','Инструмент или транспорт',[['','Выбрать'],...choices(['Инструменты кузнеца','Инструменты плотника','Инструменты кожевника','Набор травника','Сухопутный транспорт','Водный транспорт'])])):'')+'<div class="folio-grid"><div class="folio positive"><strong>Дары и особенности</strong>'+list([race.traits])+'</div><div class="folio negative"><strong>Уязвимости и помехи</strong>'+list(m?.flaws||[m?.relations])+'</div></div></div>';
  root.querySelector('#estate-cards').innerHTML=tiles(app.estates.map(x=>tile('estate',x.id,x.name,brief('Грамотность: '+x.literacyLabel)+brief(x.socialText),tag(x.silver+' сг'))));
  root.querySelector('#background-cards').innerHTML=tiles(app.backgrounds.map(x=>tile('background',x,x,brief((x==='Ветеран междоусобиц'?'Бывший командир. У вольных людей и наёмников получает грамотность на вальдском. ':'')+(app.creationRules.aliases[x]?.[1]||app.backgroundNotes[x]||''))+brief(app.creationRules.aliases[x]?app.backgroundNotes[app.creationRules.aliases[x][0]]||'':''))));
  root.querySelector('#class-cards').innerHTML=tiles(app.classes.map(x=>{const [tone,description]=law(x);return tile('className',x,x,brief('Кость хитов: 1к'+app.hitDice[x]+' · Навыков: '+app.classGuide[x].count),'<span class="law-dot '+tone+'" title="'+esc(description)+'" aria-label="'+esc(description)+'"></span>',tone)}),true);
  const [tone,lawText]=law(s.className in app.classGuide?s.className:'Воин');
  const archetypes=guide.archetypes.filter(name=>name!=='Домен Света'||s.archetype===name);
  root.querySelector('#class-law').innerHTML='<div class="folio"><h3>'+esc(s.className)+'</h3><p class="'+tone+'">'+esc(lawText)+'</p>'+fields('<div class="folio">Спасброски: '+esc(guide.saves.map(i=>stats[i]).join(', '))+'</div>',dropdown('archetype','Планируемый архетип',[['','Выбрать'],...choices(archetypes)]))+'<p>Оружие: '+esc(classWeapons[s.className]||'Простое оружие')+'</p><p>Доспехи: '+esc(({Воин:'Все доспехи и щиты',Паладин:'Все доспехи и щиты',Следопыт:'Лёгкие, средние и щиты',Варвар:'Лёгкие, средние и щиты',Алхимик:'Лёгкие, средние и щиты','Клирик Света':'Лёгкие, средние и щиты','Друид Старой Веры':'Лёгкие, средние и неметаллические щиты',Плут:'Лёгкие',Бард:'Лёгкие',Колдун:'Лёгкие'})[s.className]||'Без владения доспехами')+'</p>'+(guide.spell>=0||s.arcaneSubclass?'<div class="folio"><strong>Магические параметры и маскировка чар</strong><p>Базовая характеристика: '+esc(stats[guide.spell>=0?guide.spell:3])+'. При скрытом колдовстве — Ловкость рук или Обман.</p>'+tiles(['Заговор · Сл 11','1-й круг · Сл 13','2-й круг · Сл 14','Вербальный компонент · помеха'].map(x=>'<span class="folio">'+x+'</span>'))+'</div>':'')+'</div>';
  root.querySelector('#score-tools').innerHTML='<div class="folio"><strong>Приоритет для класса «'+esc(s.className)+'»</strong><p>'+esc(guide.primary.map(i=>stats[i]).join(' и '))+'</p><button data-action="allocate" type="button" class="wizard-primary">Распределить 27 очков под мой класс</button></div>';
  const estate=app.estates.find(x=>x.id===s.estate);
  
  root.querySelector('#language-panel').innerHTML='<p>'+esc(literacyLabel(estate))+'</p><div class="row">'+listedLanguages().map(tag).join('')+'</div><p>Доступно слотов: '+languageLimit()+'. Один слот даёт новый язык или грамотность на известном языке.</p>'+fields(...Array.from({length:languageLimit()},(_,i)=>label('Свободный слот № '+(i+1),'<select data-language="'+i+'">'+select([['','Выбрать'],...languageOptions().filter(([v])=>v===s.languageSlots[i]||!s.languageSlots.includes(v))],s.languageSlots[i]||'')+'</select>')));
  root.querySelector('#feat-cards').innerHTML=tiles([tile('feat','','Без черты'),...app.feats.map(x=>{const f=app.featGuide[x.id];return tile('feat',x.id,x.name,brief('Требование: '+(f.req||'нет'))+brief(f.desc||x.desc),f.custom?tag('Авторская'):'')})]);
  const feat=app.featGuide[s.feat], featKeys=['str','dex','con','int','wis','cha'];
  const featOptions=featSkills();
  root.querySelector('#feat-note').innerHTML=(feat?.statChoices?.length?'<div class="folio">'+dropdown('featAttribute','Характеристика +1',[[-1,'Выбрать'],...feat.statChoices.map(k=>[featKeys.indexOf(k),stats[featKeys.indexOf(k)]])])+'</div>':'')+(featOptions.length>1?'<div class="folio">'+dropdown('featSkill','Навык от черты', [['','Выбрать'],...choices(featOptions)])+'<p>Если навык уже освоен, черта даёт компетентность. Иначе она даёт владение.</p></div>':featOptions.length?'<p>Владение или компетентность от черты: '+esc(featOptions[0])+'.</p>':'');
  const options=kitOptions();
  const draft=options[s.kitChoice];
  const legacy=s.kitApplied&&!s.kitTracked;
  const styles=app.fightingStyles(s);
  root.querySelector('#fighting-style').innerHTML=styles.length?'<div class="folio">'+dropdown('fightingStyle','Боевой стиль',[['','Выбрать'],...styles.map(id=>[id,app.styleOptions[id]])])+'</div>':'';
  root.querySelector('#kit-cards').innerHTML='<div class="folio"><strong>Стартовый набор · '+esc(s.className)+'</strong>'+ (s.kitApplied&&!replacingKit?'<p>Стартовый набор подтверждён.</p><button type="button" data-replace-kit>Заменить стартовый набор</button>':'<div class="row">'+options.map((kit,i)=>'<button type="button" data-kit="'+i+'" aria-pressed="'+(i===s.kitChoice)+'">'+esc(kit.label)+'</button>').join('')+'</div>'+(draft?'<ul>'+draft.items.map(item=>'<li>'+esc(item.name)+' · '+item.weight+' фн.</li>').join('')+'</ul>':'<p>Выберите набор для просмотра состава.</p>')+(replacingKit?(legacy?'<p>Отметьте предметы старого набора. С каждого отмеченного предмета будет снята одна единица. Если предметов уже нет, оставьте список пустым.</p>'+s.inventory.map((item,i)=>'<label class="check"><input type="checkbox" data-old-kit="'+i+'" '+(oldKitItems.has(item)?'checked':'')+'>'+esc(item.name)+' × '+item.qty+'</label>').join(''):'<p>Предметы предыдущего комплекта будут заменены.</p>')+'<button type="button" data-cancel-kit>Отмена</button>':'')+'<button type="button" class="wizard-primary" data-confirm-kit '+(draft?'':'disabled')+'>Подтвердить стартовый набор</button>')+'</div>';
  root.querySelector('#faith-cards').innerHTML=tiles(app.religions.map(x=>tile('faith',x.name,x.name,brief(x.details[1]||x.details[0]))));
 }
 function writeStats(){
  const race=app.races[s.race], values=app.calculate(s);
  const cost=s.scores.reduce((total,n)=>total+(app.cost[n-8]||0),0);

  const guide=app.classGuide[s.className];
  const controls=stats.map((name,i)=>{
   const base=s.scores[i];
   const adj=(delta,text,disabled)=>'<button type="button" data-adjust="'+i+'" data-delta="'+delta+'" aria-label="'+name+' '+text+'" '+(disabled?'disabled':'')+'>'+text+'</button>';
   const input='<div class="row score-adjust">'+adj(-1,'−',base<=8)+'<span>База: '+base+'<small>Цена: '+app.cost[base-8]+' очк.</small></span>'+adj(1,'+',base>=15||cost+app.cost[base-7]-app.cost[base-8]>27)+'</div>';
   return '<div class="folio score-card '+(guide?.primary.includes(i)?'priority':'')+'"><div class="score-heading"><strong>'+name+'</strong><output>'+values.totals[i]+'</output></div>'+(guide?.primary.includes(i)?'<small>Важно классу</small>':'')+input+'<div class="score-foot">База '+base+' · Народ '+bonus(values.bonuses[i])+(s.featAttribute===i&&values.featBonus?' · Черта +1':'')+' · Мод '+bonus(values.modifiers[i])+' '+roll('d20','1d20',name,values.modifiers[i],'check')+'</div></div>';
  });
  root.querySelector('#stats').innerHTML=(s.mode==='point'?'<p class="wide point-count">Осталось '+(27-cost)+' из 27 очков.</p>':'')+'<div class="wide">'+tiles(controls,true)+'</div><div class="wide">'+tiles(['Максимум хитов · '+(values.hp??'—'),'Порог шока · '+Math.floor((values.hp||0)/2)+' урона','Отдых · 8 ч. в лагере / 3 дня в городе'].map(x=>'<div class="folio">'+x+'</div>'),true)+'</div>';
 }
 function writeSkills(){
  const d=app.calculate(s), picks=picked(), fixed=fixedSkills(), limit=skillLimit();
  const expertise=skills.filter((_,i)=>classTraining(i)===2).length;
  const rows=skills.map(([name,i],j)=>{
   const level=trained(name,j), locked=fixed.has(j), disabled=locked||!pool().includes(j)||(!picks.includes(j)&&picks.length>=limit);
   const classLevel=classTraining(j), fromFeat=featSkill()===name;
   if(disabled&&!level)return '';
   const exp=expertiseLimit()>0&&classLevel>0&&(classLevel===2||(!fromFeat&&expertise<expertiseLimit()));
   const b=d.modifiers[i]+d.proficiency*level;
   const reason=locked?(racialSkills().has(j)?'Дано народом':'Дано предысторией'):!pool().includes(j)?'Не входит в список класса «'+s.className+'»':disabled?'Лимит навыков класса исчерпан':'';
   const expReason=!expertiseLimit()?'На текущем уровне класс не даёт компетентность':!classLevel?'Сначала нужно владение':!exp?'Все компетентности уже выбраны':'';
   const hint=text=>text?'<small class="skill-reason">'+esc(text)+'</small>':'';
   return '<tr'+(reason&&!locked?' class="skill-unavailable"':'')+'><td>'+esc(name)+'</td><td>'+check(locked?'Получено автоматически':'Владение','data-skill="'+j+'" '+(disabled?'disabled':''),classLevel>0)+hint(reason)+'</td><td>'+(expertiseLimit()?check('Компетентность','data-expert="'+j+'" '+(exp?'':'disabled'),classLevel===2):'—')+hint(fromFeat?(level===2?'Компетентность от черты':'Владение от черты'):expReason)+'</td><td>'+roll(bonus(b),'1d20',name,b,'check')+'</td></tr>';
  }).join('');
  root.querySelector('#skills').innerHTML='<p>Навыки класса '+picks.length+' / '+limit+(expertiseLimit()?' · Компетентность '+expertise+' / '+expertiseLimit():'')+'</p><table><thead><tr><th>Проверка</th><th>Владение</th><th>Компетентность</th><th>Бонус</th></tr></thead><tbody>'+rows+'</tbody></table>';
 }
 const classWeapons={Воин:'Простое и воинское оружие',Следопыт:'Простое и воинское оружие',Паладин:'Простое и воинское оружие',Варвар:'Простое и воинское оружие',Плут:'Простое оружие, ручные арбалеты, длинные мечи, рапиры, короткие мечи',Бард:'Простое оружие, ручные арбалеты, длинные мечи, рапиры, короткие мечи',Монах:'Простое оружие, короткие мечи','Друид Старой Веры':'Дубинки, кинжалы, дротики, дреколье, булавы, посохи, ятаганы, серпы, пращи, копья','Маг-отступник':'Кинжалы, дротики, пращи, посохи, лёгкие арбалеты',Чародей:'Кинжалы, дротики, пращи, посохи, лёгкие арбалеты'};
 const hasWeapon=item=>{
  const text=classWeapons[s.className]||'Простое оружие';
  if(text.includes('воинское'))return true;
  const name=item.name.toLowerCase();
  if(/кинжал|нож|копьё|посох|лёгкий арбалет|палица|булава|дротик|праща|ручной топор|короткий лук/.test(name))return text.startsWith('Простое')||text.includes('Кинжалы')&&/кинжал|дротик|праща|посох|лёгкий арбалет/.test(name)||s.className==='Друид Старой Веры'&&/кинжал|копьё|посох|булава|дротик|праща/.test(name);
  return /короткий меч|рапира|длинный меч|ручной арбалет/.test(name)&&(/^(Плут|Бард)$/.test(s.className)||s.className==='Монах'&&name.includes('короткий меч'));
 };
 function changeHp(delta){
  const max=app.calculate(s).hp;
  if(s.exhaustion>=6||!Number.isSafeInteger(delta))return;
  const absorbed=delta<0?Math.min(-delta,s.temp):0;
  s.temp-=absorbed;
  s.hp=Math.max(0,Math.min(max,(s.hp===''?max:Number(s.hp)||0)+delta+absorbed));
 }
 function twoHandDamage(item){
  if(item.damageTwo)return item.damageTwo;
  const text=[item.properties,item.description,item.dmg].filter(Boolean).join(' ');
  const dice=text.match(/универсальн[^\d]{0,25}(\d+[dдкk]\d+)/i)?.[1];
  if(dice)return dice.replace(/[дкk]/i,'d');
  const name=item.name||'';
  if(/^(длинный меч|боевой молот|боевой топор|клевец храмовника)/i.test(name))return '1d10';
  if(/^(копь[её]|боевой посох|посох|солнечный скипетр)/i.test(name))return '1d8';
  if(/универсальн/i.test(text))return ({'1d6':'1d8','1d8':'1d10'})[item.damage||item.dmg]||'';
  return '';
 }
 const rangedWeapon=item=>Boolean(item.ammo)||/\b(archery|ranged)\b|дальнобой/i.test(item.properties||'')||/(?:^|\s)(лук|арбалет|праща|дротик)(?:$|[\s(\/–—])/i.test(item.name);
 const twoHandOnly=item=>/двуручн|two-handed/i.test([item.properties,item.description,item.name].join(' '));
 const shieldRaised=()=>s.inventory.some(i=>i.kind==='shield'&&i.worn&&i.qty>0&&Number(i.wear)!==2);
 const styleAttack=item=>app.activeStyle(s)==='archery'&&rangedWeapon(item)?2:0;
 const styleDamage=item=>app.activeStyle(s)==='dueling'&&!rangedWeapon(item)&&!twoHandOnly(item)?2:0;
 function weaponButtons(item,d){
  if(item.kind!=='weapon'||item.qty<=0||Number(item.wear)>=2)return '';
  const mod=d.modifiers[weaponAbility(item,d)],wear=Number(item.wear)===1?1:0;
  const two=twoHandDamage(item), blocked=shieldRaised();
  if(blocked&&twoHandOnly(item))return '<p>Чтобы атаковать этим оружием, уберите щит.</p>';
  return '<div class="row">'+roll('Атака','1d20',item.name,mod+(hasWeapon(item)?d.proficiency:0)-wear+styleAttack(item),'attack')+(item.damage?roll(two?'Урон одной рукой':'Урон',item.damage,item.name,mod-wear+styleDamage(item)):'')+
   (two?(blocked?'<small>Для удара двумя руками уберите щит.</small>':roll('Урон двумя руками · '+two,two,item.name,mod-wear)):'')+'</div>';
 }
 function weaponAbility(item,d){
  const name=String(item.name||'').toLowerCase().replaceAll('ё','е').trim();
  const traits=[item.properties,item.description].filter(Boolean).join(' ');
  if(item.attackAbility==='strength')return 0;
  if(item.attackAbility==='dexterity')return 1;
  const finesse=item.attackAbility==='finesse'||/^(?:кинжал|нож|короткий меч|рапира|шпага|скамитар|скимитар|кнут)(?:$|[\s(\/–—])/i.test(name)||/фехтовальн|\bfinesse\b/i.test(traits);
  if(finesse)return d.modifiers[1]>=d.modifiers[0]?1:0;
  return item.ammo||/(?:^|\s)(?:лук|арбалет|праща|дротик)(?:$|[\s(\/–—])/i.test(name)?1:0;
 }
 function itemStats(item,d){
  if(Number(item.wear)===2)return 'Сломано · бонусы и атаки недоступны';
  const wear=Number(item.wear)===1?1:0;
  if(item.kind==='weapon'){
   const mod=d.modifiers[weaponAbility(item,d)];
   return 'Атака ('+(weaponAbility(item,d)?'Ловкость':'Сила')+') '+bonus(mod+(hasWeapon(item)?d.proficiency:0)-wear+styleAttack(item))+(item.damage?' · Урон '+item.damage+bonus(mod-wear+styleDamage(item)):'')+(twoHandDamage(item)?' · Двумя руками '+twoHandDamage(item)+bonus(mod-wear):'');
  }
  if(item.kind==='shield')return 'Бонус КД '+bonus((Number(item.ac)||0)-wear);
  if(item.kind==='armor'){
   const dex=d.modifiers[1], bonusDex=item.armor==='heavy'?0:item.armor==='medium'?Math.min(2,dex):dex;
   return 'КД '+((Number(item.ac)||0)+bonusDex-wear);
  }
  return '';
 }
 function writeItems(){
  root.querySelector('#items').innerHTML=s.inventory.map((i,n)=>{
   const action=(key,title)=>'<button data-action="'+key+'" data-item="'+n+'">'+title+'</button>';
   const d=app.calculate(s), ranged=Boolean(i.ammo);
   return '<article class="card'+(i.wear===2?' broken-gear':'')+'"><div class="row"><strong class="gear-name">'+esc(i.name)+'</strong><small>'+esc(kinds[i.kind]||'Предмет')+'</small>'+action('subtract','−1')+'<output>'+esc(i.qty)+'</output>'+action('plus','+1')+action('remove','Убрать')+'</div><p>'+esc(i.description)+' '+esc(i.properties)+'</p><p>'+esc(itemStats(i,d))+'</p>'+fields(label('Вес единицы (фунты)','<input type="number" min="0" step="any" data-weight="'+n+'" value="'+esc(i.weight)+'">'),['armor','shield'].includes(i.kind)?check('Надето','data-worn="'+n+'"',i.worn):'')+weaponButtons(i,d)+(ranged?'<div class="row"><span>'+esc(i.ammo)+' · '+(Number(i.rounds)||0)+'</span>'+action('fire','−1 выстрел')+action('recover','+1 подобрать')+action('refill','Пополнить колчан')+'</div>':'')+'</article>';
  }).join('');
 }
 function numbers(){
  const d=app.calculate(s);
  renderFolios(d);
  levelPanel();
  const ancestry=app.races[s.race];
  const estate=app.estates.find(x=>x.id===s.estate);
  const religion=app.religions.find(x=>x.name===s.faith);
  s.coins.forEach((amount,i)=>{root.querySelector('[data-wallet="'+i+'"]').textContent=amount});
  root.querySelector('#estate-note').innerHTML=estate?'<p><strong>Грамотность</strong> · '+esc(literacyLabel(estate))+'</p><p>'+esc(estate.weaponLaw)+'</p><p>'+esc(estate.socialText)+'</p><p>Стартовый кошель · '+estate.silver+' сг</p>':'';
  const faithNote=root.querySelector('#faith-note');
  faithNote.textContent=religion?.details.join(' · ')||'';
  if(religion){
   const loreLink=document.createElement('a');
   loreLink.href='#history?category='+encodeURIComponent('Религии')+'&article='+encodeURIComponent(religion.name);
   loreLink.textContent='Подробнее о вере';
   faithNote.append(document.createElement('br'),loreLink);
   if(religion.name==='Церковь Неугасимого Света'||religion.name==='Церковь Первоначального Завета'){
    const apostleLink=document.createElement('a');apostleLink.href='#history?category='+encodeURIComponent('Апостолы')+'&article='+encodeURIComponent('Апостольское посвящение');apostleLink.textContent='Путь к апостольскому посвящению';
    faithNote.append(document.createElement('br'),apostleLink,document.createTextNode(' — крест и благословение получают в ходе кампании, а не при выборе веры.'));
   }
  }
  const identity=[ancestry.name,s.className,'уровень '+s.level].join(' · ');
  const metrics=[['Хиты',d.hp??'—'],['КД',d.ac],['Шок',Math.floor((d.hp||0)/2)]];
  const metricCards='<dl class="wizard-metrics">'+metrics.map(([key,val])=>'<div><dt>'+key+'</dt><dd>'+val+'</dd></div>').join('')+'</dl>';
  const shortStats=['СИЛ','ЛОВ','ТЕЛ','ИНТ','МУД','ХАР'];
  const mini='<dl class="mini-attributes">'+shortStats.map((n,i)=>'<div><dt>'+n+'</dt><dd>'+d.totals[i]+'<small>'+bonus(d.modifiers[i])+'</small></dd></div>').join('')+'</dl>';
  const attributes='<dl class="wizard-metrics wizard-attributes">'+stats.map((name,i)=>'<div><dt>'+name+'</dt><dd>'+d.totals[i]+' <small>('+bonus(d.modifiers[i])+')</small></dd></div>').join('')+'</dl>';
  root.querySelector('#wizard-summary').innerHTML='<div class="kicker">Сводка персонажа · '+s.level+' уровень</div><h2>'+esc(s.name||'Безымянный путник')+'</h2><p>'+esc([ancestry.name,s.className].join(' · '))+'</p>'+metricCards+mini+'<dl class="ledger">'+[['Сословие',estate?.name],['Ремесло',s.background],['Вера',s.faith],['Скорость',d.speed+' фт.'],['Кошель',s.coins[1]+' зк, '+s.coins[0]+' сг, '+s.coins[2]+' мп'],['Вес',d.weight.toLocaleString('ru-RU')+' / '+d.capacity+' фн.']].map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+esc(v||'—')+'</dd></div>').join('')+'</dl><button type="button" data-step="8" class="wizard-primary summary-link">Открыть полный лист персонажа</button>';
  const exhaustionEffects=['Нет штрафов истощения','Помеха на проверки характеристик','Скорость вдвое меньше','Помеха на атаки и спасброски','Максимум хитов вдвое меньше','Скорость равна 0','Смерть персонажа'];
  const hpNow=s.exhaustion>=6?0:Math.min(d.hp??0,s.hp===''?d.hp??0:Number(s.hp)||0);
  const marker=(kind,count,max)=>Array.from({length:max},(_,i)=>'<button type="button" data-track="'+kind+'" data-value="'+(i+1)+'" aria-pressed="'+(i<count)+'">'+(kind==='deadFail'?'☠ ':'')+(i+1)+'</button>').join(' ');
  const box=(title,body)=>'<section class="folio"><h3>'+title+'</h3>'+body+'</section>';
  const stepButton=(action,text)=>'<button type="button" data-action="'+action+'">'+text+'</button>';
  const gearList=s.inventory.flatMap((item,i)=>{
   if(item.qty<=0)return [];
   const wear=Number(item.wear)||0, relevant=['weapon','armor','shield'].includes(item.kind);
   return ['<li class="gear-ledger'+(wear===2?' broken-gear':'')+'"><div><strong class="gear-name">'+esc(item.name)+'</strong> × '+esc(item.qty)+'<br><small>'+esc([item.worn&&wear!==2?'Надето':'',itemStats(item,d),item.weight!=null?item.weight+' фн.':''].filter(Boolean).join(' · '))+'</small>'+weaponButtons(item,d)+'</div>'+(['armor','shield'].includes(item.kind)?'<button type="button" data-equip="'+i+'" aria-pressed="'+Boolean(item.worn&&wear!==2)+'" '+(wear===2?'disabled':'')+'>'+(item.kind==='shield'?(item.worn?'Убрать щит':'Поднять щит'):(item.worn?'Снять броню':'Надеть броню'))+'</button>':'')+(relevant?'<div class="row">Износ '+[1,2].map(n=>'<button type="button" data-wear="'+i+'" data-value="'+n+'" aria-pressed="'+(n<=wear)+'">'+n+'</button>').join('')+'</div>':'')+'</li>'];
  }).join('');
  const saves=stats.map((name,i)=>'<li><span>'+(saveTrained(i)?'● ':'○ ')+esc(name)+'</span>'+roll(bonus(d.modifiers[i]+(saveTrained(i)?d.proficiency:0)),'1d20',name,d.modifiers[i]+(saveTrained(i)?d.proficiency:0),'save')+'</li>').join('');
  const skillRows=skills.map(([name,i],j)=>'<li><span>'+(trained(name,j)?'● ':'○ ')+esc(name)+'</span>'+roll(bonus(d.modifiers[i]+d.proficiency*trained(name,j)),'1d20',name,d.modifiers[i]+d.proficiency*trained(name,j),'check')+'</li>').join('');
  const cls=app.classGuide[s.className], spellIndex=cls?.spell>=0?cls.spell:s.arcaneSubclass?3:-1;
  const spell=spellIndex>=0?box('Магия и маскировка чар','<p>'+stats[spellIndex]+' · Сл спасброска '+(8+d.proficiency+d.modifiers[spellIndex])+' · Бонус атаки '+bonus(d.proficiency+d.modifiers[spellIndex])+'</p><p>Маскировка чар: заговор — Сл 11, 1-й круг — Сл 13, 2-й круг — Сл 14. При вербальном компоненте рядом со свидетелями — помеха.</p>'):'';
  const trackSlots=slotCounts().flatMap((total,i)=>{
   if(!total)return [];
   const rank=i+1,left=remaining(rank,total);
   const control=(delta,text,disabled)=>'<button type="button" data-slot-rank="'+rank+'" data-slot-change="'+delta+'" aria-label="'+(delta<0?'Потратить':'Вернуть')+' ячейку '+rank+'-го круга" '+(disabled?'disabled':'')+'>'+text+'</button>';
   return ['<div class="slot-counter"><strong>'+rank+'-й круг</strong><div class="row">'+control(-1,'−',left===0)+'<output aria-label="Осталось '+left+' из '+total+'">'+left+' / '+total+'</output>'+control(1,'+',left===total)+'</div></div>'];
  });
  const spellTracker=trackSlots.length?box(s.className==='Колдун'?'Ячейки магии договора':'Ячейки заклинаний','<div class="slot-grid">'+trackSlots.join('')+'</div><p>Долгий отдых восстанавливает все ячейки'+(s.className==='Колдун'?', а магию договора восстанавливает и короткий отдых.':'.')+'</p>'):'';
  const identityLine=[ancestry.name,s.className+(s.archetype?' («'+s.archetype+'»)':''),s.level+'-й уровень',s.gender,s.age?'Возраст: '+s.age:''].filter(Boolean).join(' · ');
  const abilityData=[ancestry.traits,app.backgroundNotes[s.background]||app.creationRules.aliases[s.background]?.[1],app.featGuide[s.feat]?.desc].filter(Boolean);
  const danger=app.raceGuide.find(r=>r.name===ancestry.name||r.name.startsWith(ancestry.name+' ('))?.flaws||[];
  const listText=items=>'<ul>'+items.map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>';
  const conditionNames=[...new Set([...Object.keys(app.conditions),...Object.keys(s.conditions)])].filter(name=>name!=='Истощён');
  const conditionList=conditionNames.map(name=>check(esc(name),'data-condition="'+esc(name)+'"',s.conditions[name]===true)).join('');
  root.querySelector('#wizard-parchment').innerHTML='<header class="parchment-header"><div class="kicker">'+esc(s.lawPlace)+' · Подорожный лист Тарруса</div><h2>'+esc(s.name||'Безымянный путник')+'</h2><p>'+esc(identityLine)+'</p><div class="row">'+[estate?.name,s.background,s.faith].filter(Boolean).map(tag).join('')+'</div><div class="parchment-seal"><span class="wax-seal">'+s.level+' ур.</span>'+portrait+'</div></header>'+
   '<div class="folio-grid">'+box('Право на оружие в городе','<p>'+esc(estate?.weaponLaw||'Выберите сословие.')+'</p>')+box('Языки и грамотность','<p>'+esc(listedLanguages().join(' · '))+'</p><small>'+esc(literacyLabel(estate))+'</small>')+'</div>'+
   '<div class="battle-grid">'+box('Класс доспеха','<output>'+d.ac+'</output>')+box('Инициатива','<output>'+bonus(d.modifiers[1]+(s.feat==='alert'?5:0))+'</output><p>Скорость '+d.speed+' фт.</p>')+box('Текущие / максимальные хиты ('+s.level+'к'+d.die+')','<div class="row hp-track">'+stepButton('hp-down','−')+'<output>'+hpNow+' / '+d.hp+'</output>'+stepButton('hp-up','+')+'</div><form id="hp-delta" aria-label="Изменить хиты"><input type="text" name="delta" aria-label="Изменение хитов со знаком" placeholder="−11 или +5" maxlength="8" autocomplete="off" required><button type="submit" aria-label="Применить изменение хитов" title="Применить">↵</button></form>'+fields(input('temp','Временные хиты','number','min="0"'))+'<div class="row">'+stepButton('short-rest','Короткий отдых · 8 ч.')+stepButton('long-rest','Долгий отдых · 3 дня')+'</div><p>Кости хитов: '+diceLeft()+' / '+maxDice()+'</p>'+(s.hitDice===0?'':stepButton('spend-hit-die','Потратить кость хитов')))+box('Порог шока','<output>'+Math.floor(d.hp/2)+'</output><p>Спасбросок Тел. Сл 15</p>')+'</div>'+
   '<div class="folio-grid folio-triple">'+box('Истощение',marker('exhaustion',s.exhaustion,6)+' '+stepButton('clear-exhaustion','Сброс')+'<p>'+esc(exhaustionEffects.slice(s.exhaustion?1:0,s.exhaustion+1).join(' · '))+'</p>')+box('Затяжные провалы смерти',marker('deadFail',s.deadFail,3)+' '+stepButton('short-rest','Отдых (сброс)')+'<p>Лечение в бою сохраняет провалы.</p>')+box('Активные тяжёлые травмы','<form id="injury-form" class="stack"><label>Запись о травме<input name="injury" maxlength="240" required></label><button type="submit">Добавить травму</button></form>'+(s.injuries.length?'<ul class="injury-list">'+s.injuries.map((text,i)=>'<li><span>'+esc(text)+'</span><button type="button" data-heal="'+i+'" aria-label="Вылечить: '+esc(text)+'">Вылечить</button></li>').join('')+'</ul>':'<p>Активных травм нет.</p>'))+'</div>'+
   '<div class="sheet-columns"><div>'+attributes+box('Спасброски','<ul class="score-ledger">'+saves+'</ul>')+box('Навыки · пассивная внимательность '+(10+d.modifiers[4]+d.proficiency*trained('',12)-(s.exhaustion>=1?5:0)),'<ul class="score-ledger">'+skillRows+'</ul>')+'</div><div>'+box('Оружие, доспехи и метки износа','<p>1 метка: −1 · 2 метки: сломано</p><ul class="gear-list">'+gearList+'</ul><p>Кошель '+esc(d.funds)+' сг · Нагрузка '+d.weight.toLocaleString('ru-RU')+' / '+d.capacity+' фн.</p>')+'<div class="folio-grid">'+box('Дары и особенности',listText(abilityData))+box('Уязвимости и помехи',listText(danger))+'</div>'+spellTracker+spell+box('Внешность, цель и тайный секрет','<p>'+esc(s.goal||s.motivation||'—')+'</p>'+stepButton('toggle-secret',s.secretHidden?'Показать секрет':'Скрыть секрет')+'<p'+(s.secretHidden?' hidden':'')+'>'+esc(s.secret||'—')+'</p>')+'</div></div>';
  root.querySelector('#wizard-parchment').insertAdjacentHTML('beforeend',box('Состояния',conditionList));
  root.querySelector('#class-note').textContent=app.classNotes[s.className] || '';
  root.querySelector('#background-note').textContent=app.backgroundNotes[s.background] || '';
  const archetype={Воин:'Мистический рыцарь',Плут:'Мистический ловкач'}[s.className];
  root.querySelector('#arcane-subclass').innerHTML=archetype?check(archetype,'data-field="arcaneSubclass"',s.arcaneSubclass):'';
  root.querySelector('#proficiency').textContent='Бонус мастерства '+bonus(d.proficiency)+' · '+s.level+' × к'+d.die;
  root.querySelector('#spell-slots').innerHTML=slotCounts().some(Boolean)?'<button type="button" data-step="8">Ячейки заклинаний на листе персонажа</button>':'';
  root.querySelector('#funds').textContent='Капитал '+d.funds.toLocaleString('ru-RU')+' сг';
  root.querySelector('#load').innerHTML='<p class="load-caption">Вес монет: '+d.coinWeight.toLocaleString('ru-RU')+' фн. · '+(d.weight>d.capacity?'Перегруз':d.weight>d.capacity*2/3?'Предельная нагрузка':d.weight>d.capacity/3?'Тяжёлая нагрузка':'Нормальная нагрузка')+'</p><label>Нагрузка '+d.weight.toLocaleString('ru-RU')+' / '+d.capacity+' фунтов'+(d.weight>d.capacity?' · перегруз':'')+(d.missing?' · вес части предметов не указан':'')+'<progress max="'+Math.max(1,d.capacity)+'" value="'+Math.max(0,d.weight)+'"></progress></label>';

 }
 function refresh(){normalizePicks();writeStats();writeSkills();writeItems();numbers();checklist()}
 refresh();stepTo(s.step);save();app.cloudSheet?.decorate(root);
 root.oninput=e=>{
  const t=e.target,k=t.dataset.field;
  if(t.dataset.weight!==undefined){s.inventory[t.dataset.weight].weight=t.value===''?null:Math.max(0,Number(t.value)||0);numbers();save();return}
  if(!k||t.type==='checkbox'||t.tagName==='SELECT'||t.type==='number')return;
  s[k]=t.value;if(k==='name'||k==='goal')numbers();checklist();save();
 };
 root.onchange=async e=>{
  if(e.target.form?.id=== 'hp-delta')return;
  const t=e.target,k=t.dataset.field;
  if(t.id==='forge-step'){stepTo(t.value,true);return}
  if(t.id==='forge-theme'){
   const siteTheme=document.querySelector('.mast select[aria-label="Тема сайта"]');
   if(siteTheme){siteTheme.value=t.value;siteTheme.dispatchEvent(new Event('change',{bubbles:true}))}
   else TarrusTheme.apply(t.value,true);
   return;
  }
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
   if(k==='className'&&v!==s.className){s.kitChoice=-1;s.fightingStyle='';s.arcaneSubclass=false;s.hitDie=''}
   if(k==='race')s.minor=app.races[v].asi[1]??1;
   if(k==='plus'&&v===Number(s.minor))s.minor=(v+1)%6;
   s[k]=v;
   if(t.type==='number')t.value=v;
   refresh();save();return;
  }
  if(t.dataset.advancement!==undefined){
   const level=Number(t.dataset.advancement), index=Number(t.dataset.choice), choice=Number(t.value);
   if(!improvements().includes(level)||![0,1].includes(index)||choice<-1||choice>=6)return;
   const oldMax=app.calculate(s).hp;
   const previous=s.levelChoices[level]||[-1,-1], next=[...previous];next[index]=-1;s.levelChoices[level]=next;
   if(choice<0||app.calculate(s).totals[choice]<20)next[index]=choice;
   else {s.levelChoices[level]=previous;notify('Эта характеристика уже достигла предела 20.')}
   if(typeof s.hp==='number'&&s.hp>0){const max=app.calculate(s).hp;s.hp=Math.max(0,Math.min(max,s.hp+max-oldMax))}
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
  if(t.dataset.language!==undefined){
   const i=Number(t.dataset.language), value=t.value;
   if(i<languageLimit()&&(!value||languageOptions().some(([v])=>v===value))&&(!value||!s.languageSlots.includes(value)||s.languageSlots[i]===value))s.languageSlots[i]=value;
  }
  if(t.dataset.skill!==undefined){const i=Number(t.dataset.skill);if(!fixedSkills().has(i)&&pool().includes(i)&&(!t.checked||picked().includes(i)||picked().length<skillLimit()))s.skills[i]=t.checked?1:0}
  if(t.dataset.expert!==undefined){const i=Number(t.dataset.expert);if(expertiseLimit()>0&&classTraining(i)>0&&(!t.checked||(skills[i]?.[0]!==featSkill()&&skills.filter((_,k)=>classTraining(k)===2).length<expertiseLimit())))s.skills[i]=t.checked?2:picked().includes(i)?1:0}
  if(t.dataset.condition!==undefined){
   if(t.dataset.condition==='Истощён'){s.exhaustion=t.checked?Math.max(1,s.exhaustion):0;root.querySelector('[data-field="exhaustion"]').value=s.exhaustion}
   else s.conditions[t.dataset.condition]=t.checked;
  }
  if(t.dataset.weapon!==undefined)s.inventory[t.dataset.weapon].trained=t.checked;
  if(t.dataset.worn!==undefined){const item=s.inventory[t.dataset.worn];s.inventory.filter(i=>i.kind===item.kind).forEach(i=>i.worn=false);item.worn=t.checked}
  refresh();save();
 };
 root.onsubmit=e=>{
  if(e.target.id==='hp-delta'){e.preventDefault();const value=e.target.elements.delta.value.trim().replace('−','-');if(!/^[+-]\d{1,6}$/.test(value)){notify('Укажи число со знаком, например −11 или +5.');return}changeHp(Number(value));numbers();save();root.querySelector('#hp-delta input').focus();return}
  if(e.target.id==='injury-form'){e.preventDefault();const value=e.target.elements.injury.value.trim().slice(0,240);if(value){s.injuries.push(value);numbers();save();root.querySelector('#injury-form input').focus()}return}
  if(e.target.id!=='new-item')return;
  e.preventDefault();const i=Object.fromEntries(new FormData(e.target));
  i.name=i.name.trim();if(!i.name)return;
  i.weight=i.weight===''?null:Number(i.weight);i.qty=1;i.rounds=0;
  s.inventory.push(i);e.target.reset();writeItems();numbers();save();
 };
 root.onclick=e=>{
  if(e.target.closest('#forge-summary-toggle')){
   const toggle=root.querySelector('#forge-summary-toggle');
   const isOpen=toggle.getAttribute('aria-expanded')==='true';
   toggle.setAttribute('aria-expanded',String(!isOpen));
   root.querySelector('.wizard').classList.toggle('forge-summary-open',!isOpen);
   return;
  }
  const slotButton=e.target.closest('[data-slot-rank]');
  if(slotButton){
   const rank=Number(slotButton.dataset.slotRank), delta=Number(slotButton.dataset.slotChange), total=slotCounts()[rank-1];
   if(total&&(delta===1||delta===-1)){
    const next=Math.max(0,Math.min(total,remaining(rank,total)+delta));
    s.spentSlots[slotKey(rank)]=total-next;
    numbers();save();
    const controls=[...root.querySelectorAll('[data-slot-rank="'+rank+'"]')];
    (controls.find(btn=>!btn.disabled&&Number(btn.dataset.slotChange)===delta)||controls.find(btn=>!btn.disabled))?.focus();
   }
   return;
  }
  const dismiss=e.target.closest('[data-dismiss-level]');
  if(dismiss){
   const level=Number(dismiss.dataset.dismissLevel);
   if(reviewLevels().includes(level)){s.levelNotes[level]=true;levelPanel();checklist();save();root.querySelector('[data-dismiss-level], [data-action="level-up"]:not([disabled])')?.focus()}
   return;
  }
  const heal=e.target.closest('[data-heal]');if(heal){const index=Number(heal.dataset.heal);if(index>=0&&index<s.injuries.length){s.injuries.splice(index,1);numbers();save()}return}
  const track=e.target.closest('[data-track]');
  if(track){const key=track.dataset.track, n=Number(track.dataset.value);s[key]=s[key]===n?n-1:n;const max=app.calculate(s).hp;if(s.hp!==''&&s.hp>max)s.hp=max;refresh();save();return}
  const equip=e.target.closest('[data-equip]');
  if(equip){const item=s.inventory[Number(equip.dataset.equip)];if(item?.qty>0&&Number(item.wear)!==2){const enable=!item.worn;for(const other of s.inventory)if(other.kind===item.kind)other.worn=false;item.worn=enable;refresh();save()}return}
  const wear=e.target.closest('[data-wear]');
  if(wear){const item=s.inventory[Number(wear.dataset.wear)], n=Number(wear.dataset.value);if(item)item.wear=item.wear===n?n-1:n;refresh();save();return}
  const adjust=e.target.closest('[data-adjust]');
  if(adjust&&s.mode==='point'){
   const i=Number(adjust.dataset.adjust), delta=Number(adjust.dataset.delta), next=s.scores[i]+delta;
   const proposed=s.scores.map((n,index)=>index===i?next:n);
   if(next>=8&&next<=15&&proposed.reduce((sum,n)=>sum+app.cost[n-8],0)<=27){s.scores=proposed;refresh();save()}
   return;
  }
  const choice=e.target.closest('[data-pick]');
  if(choice){
   const {pick,value}=choice.dataset, oldMaximum=app.calculate(s).hp;
   if(pick==='race'){if(s.race!==Number(value))s.raceSkill='';s.race=Number(value);s.minor=app.races[s.race].asi[1]??1}
   else if(pick==='className'&&value!==s.className){s.className=value;s.kitChoice=-1;s.fightingStyle='';s.archetype='';s.arcaneSubclass=false;s.hitDie=''}
 
   else if(pick==='feat'&&value!==s.feat){s.feat=value;s.featAttribute=-1;s.featSkill=''}
   else if(pick==='estate')app.selectEstate(s,value);
   else if(['background','faith'].includes(pick))s[pick]=value;
   if(['race','className','feat'].includes(pick)&&typeof s.hp==='number'&&s.hp>0){const max=app.calculate(s).hp;s.hp=Math.max(0,Math.min(max,s.hp+max-oldMaximum))}
   refresh();save();return;
  }
  const filterBtn=e.target.closest('[data-filter]');if(filterBtn){continent=filterBtn.dataset.filter;numbers();return}
  const oldKit=e.target.closest('[data-old-kit]');
  if(oldKit){const item=s.inventory[Number(oldKit.dataset.oldKit)];if(oldKit.checked)oldKitItems.add(item);else oldKitItems.delete(item);return}
  if(e.target.closest('[data-replace-kit]')||e.target.closest('[data-cancel-kit]')){
   replacingKit=Boolean(e.target.closest('[data-replace-kit]'));
   oldKitItems.clear();refresh();return;
  }
  const kitBtn=e.target.closest('[data-kit]');
  if(kitBtn&&(!s.kitApplied||replacingKit)){
   if(kitOptions()[+kitBtn.dataset.kit]){s.kitChoice=+kitBtn.dataset.kit;refresh();save();}
   return;
  }
  if(e.target.closest('[data-confirm-kit]')&&(!s.kitApplied||replacingKit)){
   const kit=kitOptions()[s.kitChoice];if(!kit)return;
   if(s.kitApplied){
    s.inventory=s.inventory.filter(item=>{
     if(s.kitTracked?!item.starterKit:!oldKitItems.has(item))return true;
     item.qty--;delete item.starterKit;
     return item.qty>0;
    });
   }
   const kinds={weapon:'weapon',armor:'armor',shield:'shield',ammo:'ammo'};
   for(const it of kit.items){
    const kind=kinds[it.category]||'item', ammo=it.ammoType==='bolts'?'Болты':it.ammoType==='arrows'?'Стрелы':'';
    s.inventory.push({starterKit:true,name:it.name,kind,qty:1,weight:it.weight,price:it.price??(it.costCopper||0)/10,description:it.note||it.props||'',armor:it.armorType,ac:it.acBase,damage:it.dmg?.match(/^[0-9]+d[0-9]+/)?.[0],damageTwo:twoHandDamage({...it,properties:it.props}),properties:it.props||'',ammo,rounds:ammo?20:0,worn:['armor','shield'].includes(kind)&&!s.inventory.some(x=>x.kind===kind&&x.worn)});
   }
   notify('Стартовый набор добавлен в инвентарь');s.kitApplied=true;s.kitTracked=true;replacingKit=false;oldKitItems.clear();refresh();save();return;
  }
  const stepButton=e.target.closest('[data-step]');if(stepButton){stepTo(stepButton.dataset.step,true);return}
  const b=e.target.closest('[data-action]');if(!b)return;
  const i=s.inventory[b.dataset.item];
  switch(b.dataset.action){
  case 'add':
  case 'add-bundle': {
   const bundles=[[3,4,22],[31,5],[27,28,29]];
   const ids=b.dataset.action==='add'?[Number(root.querySelector('#gear').value)]:bundles[Number(root.querySelector('#gear-bundle').value)];
   for(const id of ids||[]){
    const item=app.equipment.find(entry=>entry.id===id&&!entry.service);
    if(!item)continue;
    const saved=s.inventory.find(entry=>entry.id===id&&!entry.starterKit);
    if(saved)saved.qty++;
    else s.inventory.push({...item,qty:1,rounds:0});
   }
   if(b.dataset.action==='add-bundle')notify('Набор добавлен в инвентарь');
   break;
  }
  case 'plus':i.qty++;break;
  case 'subtract':i.qty=Math.max(0,i.qty-1);if(!i.qty)i.worn=false;break;
  case 'remove':s.inventory.splice(+b.dataset.item,1);break;
  case 'fire':i.rounds=Math.max(0,(i.rounds||0)-1);break;
  case 'recover':i.rounds=(i.rounds||0)+1;break;
  case 'refill':i.rounds=Math.max(i.rounds||0,20);break;
  case 'level-down':{
   if(s.level<=1)return;
   const before=app.calculate(s), oldDice=diceLeft();
   s.level--;
   s.hitDice=Math.min(maxDice(),Math.max(0,oldDice-1));
   const after=app.calculate(s);
   if(typeof s.hp==='number'&&s.hp>0)s.hp=Math.min(after.hp,Math.max(1,s.hp+after.hp-before.hp));
   const ranks=slotCounts();
   s.spentSlots=Object.fromEntries(ranks.flatMap((total,index)=>{
    const key=slotKey(index+1), spent=Math.min(total,Math.max(0,Math.trunc(Number(s.spentSlots[key])||0)));
    return spent?[[key,spent]]:[];
   }));
   refresh();save();
   notify('Уровень понижен до '+s.level+' · Хиты, кости хитов и ячейки пересчитаны');
   root.querySelector('[data-action="level-down"]:not([disabled]), [data-action="level-up"]')?.focus();
   return;
  }
  case 'level-up':{
   if(s.level>=15)return;
   const before=app.calculate(s), oldSlots=slotCounts(), oldDice=diceLeft();
   s.level++;
   s.hitDice=oldDice+1;
   const after=app.calculate(s);
   if(typeof s.hp==='number'&&s.hp>0)s.hp=Math.min(after.hp,s.hp+after.hp-before.hp);
   const gained=['Уровень '+s.level,'+'+(after.hp-before.hp)+' к максимуму хитов','+1 кость хитов'];
   if(after.proficiency>before.proficiency)gained.push('Бонус мастерства +'+after.proficiency);
   const slots=slotCounts();
   if(slots.some((n,i)=>n!==(oldSlots[i]||0))||oldSlots.length!==slots.length)gained.push('Ячейки заклинаний обновлены');
   const feature=features(s.level);if(feature)gained.push(feature);
   const reminders=[];
   if(s.level>=app.advancement.subclass[s.className]&&!s.archetype)reminders.push('выбери архетип');
   if(improvements().some(level=>s.levelChoices[level]?.filter(i=>i>=0).length!==2))reminders.push('распредели бонусы характеристик');
   if(feature||slots.some((n,i)=>n>(oldSlots[i]||0)))reminders.push('проверь новые умения и заклинания');
   notify(gained.join(' · ')+(reminders.length?' | Осталось: '+reminders.join(', '):''));
   refresh();save();return;
  }
  case 'hp-up':
  case 'hp-down':changeHp(b.dataset.action==='hp-up'?1:-1);break
  case 'spend-hit-die':{const d=app.calculate(s);if(diceLeft()===0||s.exhaustion>=6)return;const current=s.hp===''?d.hp:Number(s.hp)||0;if(current>=d.hp)return;s.hitDice=diceLeft()-1;s.hp=Math.min(d.hp,current+Math.max(1,1+Math.floor(Math.random()*d.die)+d.modifiers[2]));break}
  case 'clear-exhaustion':s.exhaustion=0;break;
  case 'short-rest':s.deadFail=0;if(s.className==='Колдун')s.spentSlots={};break;
  case 'long-rest':s.deadFail=0;s.exhaustion=Math.max(0,s.exhaustion-1);s.hp='';s.temp=0;s.hitDice='';s.spentSlots={};break;
  case 'toggle-secret':s.secretHidden=!s.secretHidden;break;
  case 'secret':s.secret=app.secretPresets[Math.floor(Math.random()*app.secretPresets.length)];root.querySelector('[data-field="secret"]').value=s.secret;save();return;
  case 'allocate':{const plan=[...(app.classGuide[s.className]?.plan||app.standard)];s.mode='point';s.scores=plan.reduce((sum,v)=>sum+app.cost[v-8],0)<=27?plan:[15,14,13,10,10,10];refresh();save();return}
  case 'json':app.download();return;
  case 'import':root.querySelector('#json-file').click();return;
  case 'print': {
   const d=app.calculate(s), race=app.races[s.race];
   const section=(title,lines)=>'<section class="print-section"><h2>'+title+'</h2>'+lines.map(t=>'<div>'+esc(t)+'</div>').join('')+'</section>';
   app.printSheet('<h1>'+esc(s.name||'Лист персонажа')+'</h1>'+portrait+'<p>'+esc([race.name,s.className,'уровень '+s.level,s.gender,s.age,app.estates.find(x=>x.id===s.estate)?.name,s.background,s.faith,s.motivation,s.goal].filter(Boolean).join(' · '))+'</p>'+section('Характеристики',stats.map((n,i)=>n+' '+d.totals[i]+' ('+bonus(d.modifiers[i])+')'))+section('Бой',['КБ '+d.ac+' · Скорость '+d.speed+' фт. · Мастерство '+bonus(d.proficiency),'Хиты '+(s.exhaustion>=6?0:Math.min(d.hp,s.hp===''?d.hp:s.hp))+' / '+(d.hp??'—')+' · Временные '+s.temp,'Истощение '+s.exhaustion+' · Спасброски от смерти '+s.deadOk+' / '+s.deadFail,...Object.keys(s.conditions).filter(k=>s.conditions[k])])+section('Навыки и спасброски',[...skills.map(([n,i],j)=>n+' '+bonus(d.modifiers[i]+d.proficiency*trained(n,j))),...stats.map((n,i)=>n+' · спасбросок '+bonus(d.modifiers[i]+(saveTrained(i)?d.proficiency:0)))])+section('Инвентарь',s.inventory.map(i=>i.name+' × '+i.qty+(i.worn?' · надето':'')+(i.ammo?' · '+i.ammo+' '+(i.rounds||0):'')).concat(['Капитал '+d.funds+' сг','Вес '+d.weight+' / '+d.capacity+' фунтов']))+section('Способности и заметки',[race.traits,...listedLanguages(),app.feats.find(x=>x.id===s.feat)?.name,s.training,s.abilities,...app.spellSlots(s).flatMap((total,i)=>total?['Круг '+(i+1)+' · осталось '+remaining(i+1,total)+' из '+total]:[]),s.slots,s.notes,...s.injuries.map(t=>'Травма: '+t)].filter(Boolean)));
   return;
  }}
  writeItems();numbers();save();
 };
};
})();
