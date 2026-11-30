(() => {
  const app = TarrusApp;
  const classes = {
    Бард:'Бард', 'Маг-отступник':'Волшебник', 'Друид Старой Веры':'Друид',
    'Клирик Света':'Жрец', Колдун:'Колдун', Паладин:'Паладин',
    Следопыт:'Следопыт', Чародей:'Чародей'
  };
  const names = [...Object.values(classes),'Мистический ловкач'].sort((a,b)=>a.localeCompare(b,'ru'));
  const sorted = [...app.spellCatalog].sort((a,b)=>a.rank-b.rank||a.name.localeCompare(b.name,'ru'));
  const rankName = rank => rank ? rank+'-й круг' : 'Заговор';
  const matchClass = (spell,name) => spell.classes.find(entry=>entry[0]===name);
  const currentClass = sheet => classes[sheet.className] || (
    sheet.arcaneSubclass && sheet.className==='Плут' ? 'Мистический ловкач' :
    sheet.arcaneSubclass && sheet.className==='Воин' ? 'Волшебник' : ''
  );
  function automatic(spell,sheet) {
    const grant=spell.grant;
    if(!grant||sheet.level<grant.level)return false;
    if(grant.number<=12)return sheet.className==='Клирик Света'&&spell.classes.some(([name,domain])=>name==='Жрец'&&(domain||grant.condition.split(' (')[0])===sheet.archetype);
    if(grant.number<=14)return /^Меченые Пеплом/.test(app.races[sheet.race]?.name||'')&&
      ((Boolean(currentClass(sheet))&&(!['Воин','Плут'].includes(sheet.className)||sheet.level>=3))||sheet.className==='Алхимик')&&
      (grant.number===13||app.spellSlots(sheet).slice(1).some(Boolean));
    if(grant.number<=16)return /^Старая Вера/.test(sheet.faith||'')&&
      (['Друид Старой Веры','Следопыт'].includes(sheet.className)||/травник|лесовик/i.test(sheet.background));
    return sheet.roadScribe&&(['Бард','Маг-отступник'].includes(sheet.className)||
      sheet.className==='Плут'&&sheet.arcaneSubclass&&sheet.level>=3);
  }
  function availability(spell, sheet) {
    if(automatic(spell,sheet))return '';
    const name=currentClass(sheet), rule=matchClass(spell,name);
    if (!rule) return 'В книге нет этого заклинания для выбранного класса.';
    if (['Воин','Плут'].includes(sheet.className) && sheet.level<3) return 'Доступно с 3-го уровня и нужным архетипом.';
    if (rule[1].startsWith('Домен ') && !rule[1].split(' и ').includes(sheet.archetype)) return 'Требуется '+rule[1]+'.';
    if (rule[1]==='через боевой стиль' && sheet.level<2) return 'Требуется подходящий боевой стиль, доступный со 2-го уровня.';
    const ranks=app.spellSlots(sheet);
    const maxRank=ranks.reduce((max,count,i)=>count ? i+1 : max,0);
    if(spell.rank>maxRank) return 'На текущем уровне этот круг недоступен.';
    return '';
  }
  const labelFor=(spell,group)=>matchClass(spell,group)?.[2]||spell.name;
  const byId=new Map(sorted.map(spell=>[spell.en,spell]));
  const known={
    Бард:[4,5,6,7,8,9,10,11,12,14,15,15,16,18,19],
    Чародей:[2,3,4,5,6,7,8,9,10,11,12,12,13,13,14],
    Колдун:[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13],
    Следопыт:[0,2,3,3,4,4,5,5,6,6,7,7,8,8,9],
    Воин:[0,0,3,4,4,4,5,6,6,7,8,8,9,10,10],
    Плут:[0,0,3,4,4,4,5,6,6,7,8,8,9,10,10]
  };
  function limits(sheet) {
    const name=sheet.className, level=sheet.level, caster=currentClass(sheet);
    if (!caster || (['Воин','Плут'].includes(name)&&level<3)) return [0,0];
    const stat=['Маг-отступник','Воин','Плут'].includes(name)?3:['Клирик Света','Друид Старой Веры','Следопыт'].includes(name)?4:5;
    const mod=app.calculate(sheet).modifiers[stat];
    const ranks=app.spellSlots(sheet);
    const prepared=name==='Паладин'?Math.floor(level/2):level;
    const spells=ranks.some(Boolean)?known[name]?.[level-1]??Math.max(1,prepared+mod):0;
    const cantrips=name==='Следопыт'?0:name==='Паладин'?Number(level>=2):
      (['Чародей','Клирик Света','Маг-отступник'].includes(name)?3:2)+Number(name==='Чародей'||name==='Плут')+
      Number(level>=4&&!['Воин','Плут'].includes(name))+Number(level>=10);
    return [cantrips,spells];
  }
  function selection(sheet) {
    const caps=limits(sheet), counts=[0,0], active=sorted.filter(spell=>automatic(spell,sheet));
    for (const id of sheet.selectedSpells) {
      const spell=sorted.find(entry=>entry.baseId===id&&matchClass(entry,currentClass(sheet)))||byId.get(id);
      if (!spell || automatic(spell,sheet) || availability(spell,sheet)) continue;
      const kind=Number(spell.rank>0);
      if(counts[kind]<caps[kind]) { counts[kind]++;active.push(spell); }
    }
    return {caps,counts,active};
  }
  const selected=()=>selection(app.sheet).active;
  function counters({caps,counts}) {
    return 'Заговоры: '+counts[0]+' / '+caps[0]+' · Заклинания: '+counts[1]+' / '+caps[1];
  }
  const main = document.querySelector('#main');
  const node=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if (text) el.textContent=text;
    if (cls) el.className=cls;
    return el;
  };
  const dialog=node('dialog',null,'spellbook');
  dialog.setAttribute('aria-labelledby','spellbook-title');
  const header=node('header');
  const heading=node('h2','Книга заклинаний');
  heading.id='spellbook-title';
  const close=node('button','Закрыть');
  close.type='button';
  close.onclick=()=>dialog.close();
  header.append(heading,close);
  const filters=node('div',null,'spellbook-filters');
  function filterControl(text,control) {
    const label=node('label',text);
    label.append(control);
    filters.append(label);
  }
  const search=node('input');
  search.type='search';
  search.placeholder='Например, Пепельный шёпот';
  const group=node('select');
  group.append(new Option('Все классы',''),...names.map(name=>new Option(name,name)));
  const rank=node('select');
  rank.append(new Option('Все круги',''),...Array.from({length:6},(_,i)=>new Option(rankName(i),i)));
  filterControl('Поиск заклинания',search);
  filterControl('Класс',group);
  filterControl('Круг',rank);
  const source=node('select');
  source.setAttribute('aria-label','Источник заклинаний');
  source.append(new Option('Все заклинания',''),new Option('Авторские Тарруса','custom'),new Option('Базовые','basic'));
  filterControl('Источник',source);
  const message=node('p',null,'spellbook-note');
  const list=node('div',null,'spellbook-list');
  const foot=node('p',null,'spellbook-note');
  foot.append('Для базовых заклинаний приведены краткие памятки. Подробности см. в правилах кампании и ',Object.assign(node('a','SRD 5.1'),{href:'https://www.dndbeyond.com/srd',target:'_blank',rel:'noopener'}),'.');
  dialog.append(header,filters,message,node('p','Сл заклинания = 8 + мастерство + модификатор магической характеристики заклинателя. Кубики урона и лечения бросают отдельно.','spellbook-note'),list,foot);
  document.body.append(dialog);
  let editing=false;
  function draw(openCards=new Set(),keepScroll=false) {
    const scroll=list.scrollTop;
    const usage=editing?selection(app.sheet):null;
    const query=search.value.trim().toLowerCase().replaceAll('ё','е');
    const spells=sorted.filter(spell=>(!editing||!availability(spell,app.sheet))&&(!group.value||matchClass(spell,group.value)||(editing&&automatic(spell,app.sheet)))&&
      (rank.value===''||spell.rank===+rank.value)&&
      (!source.value||spell.custom===(source.value==='custom'))&&
      [spell.name,spell.en,...spell.classes.map(c=>c[2]||'')].join(' ').toLowerCase().replaceAll('ё','е').includes(query));
    message.textContent=spells.length?'Найдено: '+spells.length:'Заклинания с такими фильтрами не найдены.';
    if(usage) message.textContent+=' · '+counters(usage);
    list.replaceChildren(...spells.map(spell=>{
      const card=node('details',null,'spell-entry');
      card.dataset.spell=spell.en;
      card.open=openCards.has(spell.en);
      const title=node('summary',labelFor(spell,group.value));
      title.append(node('small',rankName(spell.rank)+(spell.custom?' · Таррус':'')));
      const body=node('div',null,'spell-entry-body');
      body.append(node('p',(spell.baseId||spell.en)+(spell.school?' · '+spell.school:'')));
      const rule=matchClass(spell,group.value);
      if (rule?.[1]) body.append(node('p','Условие: '+rule[1]+'.'));
      if (!group.value) body.append(node('p',spell.classes.map(([name,note])=>name+(note?' ('+note+')':'')).join(', ')));
      for(const [label,value] of spell.props) {
        const p=node('p');
        p.append(node('strong',label+' '),value);
        body.append(p);
      }
      if (spell.grant) body.append(node('p','Автоматически: '+spell.grant.condition+' · '+spell.grant.detail+'.'));
      if (editing && automatic(spell,app.sheet)) title.append(node('small','Даровано · вне лимита'));
      if (editing && !automatic(spell,app.sheet)) {
        const button=node('button');
        button.type='button';
        const marker=node('small');
        title.append(marker);
        const ids=app.sheet.selectedSpells;
        const picked=ids.includes(spell.baseId||spell.en), active=usage.active.includes(spell);
        const kind=Number(spell.rank>0);
        const full=usage.counts[kind]>=usage.caps[kind];
        marker.textContent=active?'В листе':picked?'Сверх лимита':'';
        button.textContent=picked?'Убрать из листа':full?'Лимит достигнут':'Добавить в лист';
        button.disabled=!picked&&full;
        button.setAttribute('aria-pressed',String(picked));
        button.onclick=()=>{
          if (availability(spell,app.sheet)) return;
          const ids=app.sheet.selectedSpells;
          const current=selection(app.sheet);
          if(!ids.includes(spell.baseId||spell.en)&&current.counts[kind]>=current.caps[kind])return;
          app.sheet.selectedSpells=ids.includes(spell.baseId||spell.en)?ids.filter(id=>id!==(spell.baseId||spell.en)):[...ids,spell.baseId||spell.en];
          app.save();
          const opened=new Set([...list.querySelectorAll('details[open]')].map(card=>card.dataset.spell));
          draw(opened,true);
          [...list.querySelectorAll('details')].find(card=>card.dataset.spell===spell.en)?.querySelector('summary').focus({preventScroll:true});
          sync();
        };
        body.append(button);
      }
      card.append(title,body);
      return card;
    }));
    list.scrollTop=keepScroll?scroll:0;
  }
  search.oninput=()=>draw();
  group.onchange=rank.onchange=source.onchange=()=>draw();
  function open(forCharacter) {
    editing=forCharacter;
    search.value=rank.value=source.value='';
    group.value=editing?currentClass(app.sheet):'';
    group.disabled=editing;
    draw();
    dialog.showModal();
    search.focus();
  }
  function launch(label,edit) {
    const button=node('button',label);
    button.type='button';
    button.onclick=()=>open(edit);
    return button;
  }

  function sync() {
    const statsPanel=main.querySelector('[data-wizard-panel="4"]');
    if (statsPanel) {
      let panel=statsPanel.querySelector('.spellbook-picker');
      if (!panel) {
        panel=node('section',null,'folio spellbook-picker');
        statsPanel.append(panel);
      }
      const sheet=app.sheet;
      if (!Array.isArray(sheet.selectedSpells)) sheet.selectedSpells=[];
      const className=currentClass(sheet);
      const signature=JSON.stringify([sheet.className,sheet.level,sheet.arcaneSubclass,sheet.archetype,sheet.race,sheet.faith,sheet.background,sheet.roadScribe,limits(sheet),sheet.selectedSpells]);
      if(panel.dataset.signature!==signature) {
        panel.dataset.signature=signature;
        panel.replaceChildren(node('h3','Заклинания'));
        const eligibleScribe=['Бард','Маг-отступник'].includes(sheet.className)||sheet.className==='Плут'&&sheet.arcaneSubclass;
        if(eligibleScribe) {
          const affiliation=node('label','Дорожный писец или член Вольной Ганзы (подтверждено мастером)','check');
          const input=node('input');
          input.type='checkbox';
          input.checked=sheet.roadScribe;
          input.onchange=()=>{sheet.roadScribe=input.checked;app.save();sync()};
          affiliation.prepend(input);
          panel.append(affiliation);
        }
        const grants=selected().filter(spell=>automatic(spell,sheet));
        if(grants.length)panel.append(node('p','Даровано сверх лимита: '+grants.map(spell=>spell.name).join(', ')));
        if (className || grants.length) {
          panel.append(launch(className?'Выбрать заклинания · '+className:'Посмотреть дарованные заклинания',true),
            node('p',counters(selection(sheet))+'. Откройте карточку, чтобы прочитать эффект и добавить заклинание.'));
          if (sheet.className==='Воин') panel.append(node('p','Список Волшебника. Ограничения школ и исключения архетипа согласуйте с мастером.'));
          if(!known[sheet.className])panel.append(node('p','Лимит подготовленных заклинаний учитывает уровень и модификатор магической характеристики.'));
          if(sheet.className==='Паладин')panel.append(node('p','Искра Соларии требует подходящего боевого стиля.'));
        } else {
          panel.append(node('p','В приложенной книге нет списка для текущего класса или архетипа.'),
            launch('Открыть общий справочник',false));
        }
      }
      const folio=main.querySelector('#wizard-parchment');
      const column=folio?.querySelector('.sheet-columns > :last-child');
      if (column) {
        const spells=selected();
        let block=column.querySelector('.spellbook-selected');
        if(!spells.length) block?.remove();
        else if (!block || block.dataset.signature!==signature) {
          if(!block) {
            block=node('section',null,'folio spellbook-selected');
            column.append(block);
          }
          block.dataset.signature=signature;
          block.replaceChildren(node('h3','Заклинания персонажа'),...spells.map(spell=>{
            const row=node('details');
            row.append(node('summary',labelFor(spell,className)+' · '+rankName(spell.rank)+(automatic(spell,sheet)?' · даровано':'')));
            for (const [key,value] of spell.props) row.append(node('p',key+' · '+value));
            return row;
          }));
        }
      }
    } else if (document.body.dataset.page==='rules' && !main.querySelector('.spellbook-reference')) {
      const panel=node('div',null,'spellbook-reference');
      panel.append(launch('Открыть книгу заклинаний',false));
      main.querySelector('h1')?.after(panel);
    }
  }
  new MutationObserver(sync).observe(main,{childList:true,subtree:true});
  sync();
})();