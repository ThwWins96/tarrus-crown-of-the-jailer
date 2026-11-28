(() => {
const app=TarrusApp;
const {stats,skills}=app;
const kinds={item:'Предмет',weapon:'Оружие',armor:'Броня',shield:'Щит',ammo:'Боеприпасы'};
const steps=['Памятка новичка','Народ','Сословие и ремесло','Класс и магия','Характеристики','Навыки и языки','Снаряжение и вес','Вера и секрет','Лист персонажа'];
const seals=['✦','☾','♜','◇','✧','♞','✶','♝'];
app.renderSheet = root => {
 const {esc,heading,select}=app,s=app.sheet;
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
 field('Народ и портрет',fields(input('name','Имя'),input('gender','Пол'),input('age','Возраст'),dropdown('race','Народ',app.races.map(r=>[r.id,r.name])))+'<div class="row">'+portrait+label('Встроенный герб','<select id="emblem">'+select(seals.map((_,i)=>[i,'Герб '+(i+1)]),s.portrait)+'</select>')+label('Загрузить портрет','<input id="portrait-file" type="file" accept="image/png,image/jpeg,image/webp,image/gif">')+'</div><div id="ancestry"></div>',1)+
 field('Сословие и ремесло',fields(dropdown('estate','Сословие',[['','Выбрать'],...app.estates.map(x=>[x.id,x.name])]),dropdown('background','Предыстория',[['','Выбрать'],...choices(app.backgrounds)]))+'<div id="estate-note"></div><p id="background-note" class="muted"></p>',2)+
 field('Класс и уровень',fields(dropdown('className','Класс',choices(app.classes)),input('level','Уровень','number','min="1" max="15"'),dropdown('hitDie','Кость хитов',[['','По классу'],...['6','8','10','12'].map(v=>[v,'d'+v])]),input('training','Владение оружием и бронёй'))+'<div id="arcane-subclass"></div><p id="proficiency"></p><p id="class-note" class="muted"></p><div id="spell-slots"></div>'+area('abilities','Способности класса и заклинания'),3)+
 field('Характеристики',fields(dropdown('mode','Способ распределения',[['standard','Стандартный набор'],['point','Покупка за 27 очков'],['manual','Ручной ввод']]))+'<div id="stats" class="fields"></div>',4)+
 field('Навыки и спасброски',fields(dropdown('language','Дополнительный язык',[['','Выбрать'],...choices(app.extraLanguages)]),dropdown('feat','Черта',[['','Без черты'],...app.feats.map(f=>[f.id,f.name])]))+'<p id="feat-note" class="muted"></p><div id="skills" class="table-wrap"></div>',5)+
 field('Инвентарь и кошелёк',gear+fields(...['Серебряные гроши','Золотые кроны','Медные пфенниги','Рубленое серебро (унции)'].map((name,i)=>label(name,'<input type="number" min="0" step="any" data-coin="'+i+'" value="'+s.coins[i]+'">')))+'<p id="funds"></p><div id="load"></div>',6)+
 field('Вера и секрет',fields(dropdown('faith','Вера',[['','Выбрать'],...choices(app.religions.map(x=>x.name))]),input('motivation','Мировоззрение / мотивация'),input('goal','Личная цель'))+'<p id="faith-note" class="muted"></p><details><summary>Личный секрет</summary>'+area('secret','Что скрывает персонаж')+'<button data-action="secret" type="button">Случайный секрет</button></details>',7)+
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
 function writeStats(){
  const race=app.races[s.race], values=app.calculate(s);
  const cost=s.scores.reduce((total,n)=>total+(app.cost[n-8]||0),0);
  const mode=s.mode==='standard'?select(app.standard.map(n=>[n,n]),0):'';
  const lang=race.id===0?check('Вариант +2 / +1','data-field="variant"',s.variant):'';
  const plus=race.id===0&&s.variant?dropdown('plus','Бонус +2',statChoices):'';
  const minor=(race.id===0&&s.variant)?dropdown('minor','Бонус +1',statChoices.filter(([i])=>i!==Number(s.plus))):race.asi.length===3?dropdown('minor','Бонус +1',statChoices.filter(([i])=>race.asi.slice(1).includes(i))):'';
  root.querySelector('#stats').innerHTML=lang+plus+minor+(s.mode==='point'?'<p class="wide">Осталось '+(27-cost)+' из 27 очков.</p>':'')+stats.map((name,i)=>label(name,(mode?'<select data-score="'+i+'">'+select(app.standard.map(n=>[n,n]),s.scores[i])+'</select>':'<input type="number" data-score="'+i+'" min="'+(s.mode==='point'?8:1)+'" max="'+(s.mode==='point'?15:30)+'" value="'+s.scores[i]+'">')+'<span class="number">'+values.totals[i]+' ('+bonus(values.modifiers[i])+')</span> '+roll('d20','1d20',name,values.modifiers[i]))).join('');
 }
 function writeSkills(){
  const d=app.calculate(s);
  const rows=(entries,save)=>entries.map(([name,i],j)=>{
   const level=save?(s.saves[i]?1:0):Number(s.skills[j])||0;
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
  const ancestry=app.races[s.race];
  const estate=app.estates.find(x=>x.id===s.estate);
  const religion=app.religions.find(x=>x.name===s.faith);
  root.querySelector('#estate-note').innerHTML=estate?'<p><strong>Грамотность</strong> · '+esc(estate.literacyLabel)+'</p><p>'+esc(estate.weaponLaw)+'</p><p>'+esc(estate.socialText)+'</p><p>Стартовый кошель · '+estate.silver+' сг</p>':'';
  root.querySelector('#faith-note').textContent=religion?.details.join(' · ')||'';
  root.querySelector('#feat-note').textContent=app.feats.find(x=>x.id===s.feat)?.desc||'';
  const identity=[ancestry.name,s.className,'уровень '+s.level].join(' · ');
  const metrics=[['КБ',d.ac],['Макс. ХП',d.hp??'—'],['Скорость',d.speed+' фт.'],['Мастерство',bonus(d.proficiency)]];
  const metricCards='<dl class="wizard-metrics">'+metrics.map(([key,val])=>'<div><dt>'+key+'</dt><dd>'+val+'</dd></div>').join('')+'</dl>';
  const attributes='<dl class="wizard-metrics wizard-attributes">'+stats.map((name,i)=>'<div><dt>'+name+'</dt><dd>'+d.totals[i]+' <small>('+bonus(d.modifiers[i])+')</small></dd></div>').join('')+'</dl>';
  root.querySelector('#wizard-summary').innerHTML='<div class="kicker">Сводка персонажа</div><h2>'+esc(s.name||'Без имени')+'</h2><p>'+esc(identity)+'</p>'+metricCards+'<p class="muted">Нагрузка '+d.weight.toLocaleString('ru-RU')+' / '+d.capacity+' фн.</p>';
  root.querySelector('#wizard-parchment').innerHTML='<div class="kicker">Лист персонажа Тарруса</div><h2>'+esc(s.name||'Без имени')+'</h2><p>'+esc(identity)+'</p>'+portrait+metricCards+attributes+'<p>'+esc([estate?.name,s.background,s.faith,s.goal].filter(Boolean).join(' · '))+'</p>'+
   '<p><strong>Языки</strong> · '+esc([ancestry.languages,s.language].filter(Boolean).join(', '))+'</p>'+
   '<p><strong>Снаряжение</strong> · '+esc(s.inventory.filter(i=>i.qty>0).map(i=>i.name+' × '+i.qty).join(', ')||'Пока пусто')+'</p>';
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
  root.querySelector('#load').innerHTML='<label>Нагрузка '+d.weight.toLocaleString('ru-RU')+' / '+d.capacity+' фунтов'+(d.weight>d.capacity?' · перегруз':'')+(d.missing?' · вес части предметов не указан':'')+'<progress max="'+Math.max(1,d.capacity)+'" value="'+Math.max(0,d.weight)+'"></progress></label>';
  const race=app.races[s.race];
  root.querySelector('#ancestry').innerHTML='<p><strong>'+esc(race.name)+'</strong> · '+esc(race.languages)+'</p><p>'+esc(race.traits)+'</p>';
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
  case 'json':app.download();return;
  case 'import':root.querySelector('#json-file').click();return;
  case 'print': {
   const d=app.calculate(s), race=app.races[s.race];
   const section=(title,lines)=>'<section class="print-section"><h2>'+title+'</h2>'+lines.map(t=>'<div>'+esc(t)+'</div>').join('')+'</section>';
   app.printSheet('<h1>'+esc(s.name||'Лист персонажа')+'</h1>'+portrait+'<p>'+esc([race.name,s.className,'уровень '+s.level,s.gender,s.age,app.estates.find(x=>x.id===s.estate)?.name,s.background,s.faith,s.motivation,s.goal].filter(Boolean).join(' · '))+'</p>'+section('Характеристики',stats.map((n,i)=>n+' '+d.totals[i]+' ('+bonus(d.modifiers[i])+')'))+section('Бой',['КБ '+d.ac+' · Скорость '+d.speed+' фт. · Мастерство '+bonus(d.proficiency),'Хиты '+(s.hp===''?'—':s.hp)+' / '+(d.hp??'—')+' · Временные '+s.temp,'Истощение '+s.exhaustion+' · Спасброски от смерти '+s.deadOk+' / '+s.deadFail,...Object.keys(s.conditions).filter(k=>s.conditions[k])])+section('Навыки и спасброски',[...skills.map(([n,i],j)=>n+' '+bonus(d.modifiers[i]+d.proficiency*(Number(s.skills[j])||0))),...stats.map((n,i)=>n+' · спасбросок '+bonus(d.modifiers[i]+(s.saves[i]?d.proficiency:0)))])+section('Инвентарь',s.inventory.map(i=>i.name+' × '+i.qty+(i.worn?' · надето':'')+(i.ammo?' · '+i.ammo+' '+(i.rounds||0):'')).concat(['Капитал '+d.funds+' сг','Вес '+d.weight+' / '+d.capacity+' фунтов']))+section('Способности и заметки',[race.traits,s.language,app.feats.find(x=>x.id===s.feat)?.name,s.training,s.abilities,...app.spellSlots(s).flatMap((total,i)=>total?['Круг '+(i+1)+' · осталось '+remaining(i+1,total)+' из '+total]:[]),s.slots,s.notes].filter(Boolean)));
   return;
  }}
  writeItems();numbers();save();
 };
};
})();