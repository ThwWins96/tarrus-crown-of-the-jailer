/* The same public gazetteer is loaded by Fable and the players' encyclopedia. */
(() => {
  const capitals = [
    ['Кронбург','Империя Вестгард'], ['Остгард','Королевство Остмарк'], ['Солария','Священный Престол Соларии'],
    ['Рейнхавен','Вольная Лига Рейнмарка'], ['Белозерск','Великое Княжество Бранден'], ['Мон-Валуа','Герцогство Валуа-дель-Мар'],
    ['Дракарсхольм','Конунгство Хальвдан'], ['Каз-Дурн','Подгорный Союз Каз-Дурна'], ['Чёрный Предел','Ярлство Свартхейм'],
    ['Нордхавен','Торговая Марка Нордхавен'], ['Нов-Валгард','Княжество Валгард'], ['Златой Кадир','Султанат Аль-Кадир'],
    ['Кара-Орду','Ханство Тархан-Орда'], ['Миралья','Серебряная Республика Миралья'], ['Соляной Каср','Эмират Захара'],
    ['Порт-Крюк','Вольный Берег Корсаров'], ['Дун-Эрин','Королевство Эринмор'], ['Грейвхолд','Герцогство Грейвмир'],
    ['Порт-Сент-Клер','Колониальная Марка Сент-Клер'], ['Круг Семи Дубов','Союз Племён Древней Чащи'], ['Серый Причал','Владычество Туманных Островов']
  ];
  const regions = {
    'Вальден':['Седые Хребты','Рейнвальд','Чернолесье','Восточные топи'],
    'Скагерра':['Железные Хребты','Свартмарк','Валга','Хальвданские шхеры'],
    'Аскалон':['Дикое Поле','Берег Пепельного Шрама','Соляные и Серные Пустоши','Шах-Руд'],
    'Морвейн':['Вересковые Нагорья','Древняя Чаща','Великие Топи Грейвмира','Серая Струя']
  };
  const waters = [['Пепельное море','Остров Пепельного Маяка'],['Студёное (Железное) море','Остров Ржавого Креста'],
    ['Море Туманов','Рифы Чёрных Зубов'],['Полуденное (Солёное) море'],['Седой океан','Остров Слёз'],
    ['Ледяной океан'],['Немой океан'],['Змеиный пролив','Башня Святого Себастьяна'],['Волчий пролив','Острог Волчий Клык']];
  const colors = {'Столица':'#892c49','Оплот':'#af601b','Природный регион':'#397149','Морская локация':'#276e96','Особое место':'#754493','Материк':'#536746','Водоём':'#386984','Не уточнено':'#777777'};
  const positions = {"Кронбург":[0.488,0.32682],"Остгард":[0.784,0.41741],"Солария":[0.66533,0.36412],"Рейнхавен":[0.5,0.44583],"Белозерск":[0.72,0.30906],"Мон-Валуа":[0.38533,0.50977],"Дракарсхольм":[0.412,0.1421],"Каз-Дурн":[0.53067,0.1119],"Чёрный Предел":[0.768,0.13144],"Нордхавен":[0.47467,0.20604],"Нов-Валгард":[0.82533,0.19183],"Златой Кадир":[0.63467,0.7087],"Кара-Орду":[0.532,0.71403],"Миралья":[0.33067,0.68561],"Соляной Каср":[0.44667,0.83837],"Порт-Крюк":[0.4,0.74423],"Дун-Эрин":[0.108,0.2913],"Грейвхолд":[0.08,0.47069],"Порт-Сент-Клер":[0.09867,0.54885],"Круг Семи Дубов":[0.05867,0.36945],"Серый Причал":[0.168,0.63588],"Седые Хребты":[0.41733,0.31083],"Рейнвальд":[0.552,0.48845],"Чернолесье":[0.75333,0.36767],"Восточные топи":[0.76133,0.50799],"Железные Хребты":[0.61067,0.09591],"Свартмарк":[0.676,0.09414],"Валга":[0.752,0.21137],"Хальвданские шхеры":[0.35733,0.21314],"Дикое Поле":[0.59867,0.67318],"Берег Пепельного Шрама":[0.856,0.62522],"Соляные и Серные Пустоши":[0.364,0.77798],"Шах-Руд":[0.81067,0.77975],"Вересковые Нагорья":[0.05333,0.24689],"Древняя Чаща":[0.07467,0.49734],"Великие Топи Грейвмира":[0.06267,0.68561],"Серая Струя":[0.13333,0.34458],"Остров Пепельного Маяка":[0.71333,0.58259],"Остров Ржавого Креста":[0.63067,0.28064],"Рифы Чёрных Зубов":[0.19733,0.54352],"Остров Слёз":[0.20133,0.49023],"Башня Святого Себастьяна":[0.37067,0.61634],"Острог Волчий Клык":[0.796,0.23446]};
  const uncertain=new Set(["Кара-Орду","Грейвхолд","Порт-Сент-Клер","Порт-Крюк","Башня Святого Себастьяна","Острог Волчий Клык"]);
  function catalog(articles) {
    const by = new Map(articles.map(p=>[p.name,p]));
    const rows = [];
    function add(name,type,parent='',continent='',state='',summary='') {
      rows.push({point:positions[name],uncertain:uncertain.has(name),name,type,parent,continent,state,summary:by.get(name)?.details[0] || summary});
    }
    for(const [name,state] of capitals) {
      const p=by.get(state), detail=p.details[0];
      add(name,detail.startsWith('Столица')?'Столица':'Оплот',state,p.region||p.continent,state,detail+' · '+state);
    }
    for(const [continent,names] of Object.entries(regions)) {
      add(continent,'Материк','',continent);
      for(const name of names)add(name,'Природный регион',continent,continent,'',name+' · '+continent);
    }
    for(const [parent,name] of waters) {
      add(parent,'Водоём');
      if(name)add(name,'Морская локация',parent,'','',name+' · '+parent);
    }
    return rows;
  }
  function extend(articles, rows) {
    const existing=new Set(articles.map(p=>p.name));
    for(const r of rows)if(!existing.has(r.name))articles.push({name:r.name,category:r.type,region:r.continent,details:[r.summary],sections:[['География','[['+r.parent+']]']]});
  }
  function migrate(world,model) {
    if(world.id!=='tarrus-canon-v1'||world.atlasVersion>=1)return world;
    const entities=[...world.entities], folders=[...world.folders];
    for(const row of window.TarrusAtlas.rows) {
      let index=entities.findIndex(e=>e.tarrusKey===row.name);
      if(index<0)index=entities.findIndex(e=>!e.tarrusKey&&e.kind==='Локация'&&e.name===row.name);
      if(index<0) {
        const folder='tar-atlas-places';
        if(!folders.some(f=>f.id===folder))folders.push({id:folder,name:'География атласа',parent:''});
        const e=model.entity('Локация',row.name,folder,'tar-place-'+encodeURIComponent(row.name));
        e.tarrusKey=row.name;e.summary=row.summary;
        e.blocks=[{...model.block('text','[['+row.parent+']]'),tarrusSource:'section:0'}];
        index=entities.push(e)-1;
      }
      const current=entities[index];
      const canPlace=window.FableTarrus.isCanonicalImage(world.map) && row.point && !current.pin;
      entities[index]={...current,atlasKey:row.name,...(canPlace?{pin:{x:row.point[0],y:row.point[1]}}:{})};
    }
    const maps=[...(world.atlasMaps||[])];
    if(!maps.some(m=>/остмарк/i.test(m.name)))maps.push({id:"tar-ostmark-draft",name:"Остмарк · черновик",parent:"",anchor:entities.find(e=>e.tarrusKey==="Королевство Остмарк")?.id||"",image:"",description:"Подробная карта ожидает согласования.",secret:true});
    return {...world,folders,entities,atlasMaps:maps,atlasVersion:1,territories:world.territories||[]};
  }
  const api=window.TarrusAtlas={catalog,extend,migrate,colors};
  if(window.FABLE_TARRUS_SEED){
    const articles=window.FABLE_TARRUS_SEED.articles;
    api.rows=catalog(articles);
    extend(articles,api.rows);
  }
})();
