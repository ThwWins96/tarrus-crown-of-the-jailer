(() => {
const app = TarrusApp;
const styleOptions={archery:'Стрельба · +2 к атакам дальнобойным оружием',defense:'Оборона · +1 к КД в доспехе',dueling:'Дуэлянт · +2 к урону рукопашным оружием в одной руке',great:'Сражение двуручным оружием · переброс 1 и 2 на костях урона',protection:'Защита · реакция со щитом даёт помеху атаке по союзнику рядом',two:'Сражение двумя оружиями · добавьте модификатор к урону второй атакой'};
app.styleOptions=styleOptions;
app.fightingStyles=s=>s.className==='Воин'?Object.keys(styleOptions):s.level<2?[]:s.className==='Следопыт'?['archery','defense','dueling','two']:s.className==='Паладин'?['defense','dueling','great','protection']:[];
app.activeStyle=s=>app.fightingStyles(s).includes(s.fightingStyle)?s.fightingStyle:'';

app.stats = ['Сила','Ловкость','Телосложение','Интеллект','Мудрость','Харизма'];
app.standard = [15,14,13,12,10,8];
app.cost = [0,1,2,3,4,5,7,9];
app.skills = [
 ['Атлетика',0],['Акробатика',1],['Ловкость рук',1],['Скрытность',1],['Магия',3],['История',3],['Анализ',3],['Природа',3],['Религия',3],['Уход за животными',4],['Проницательность',4],['Медицина',4],['Внимательность',4],['Выживание',4],['Обман',5],['Запугивание',5],['Выступление',5],['Убеждение',5]
];
app.calculate = sheet => {
  const race = app.races[sheet.race], bonuses = Array(6).fill(0);
  if (race.id === 0 && !sheet.variant) bonuses.fill(1);
  else {
    const [major, minor, alternative] = race.asi;
    const first = race.id === 0 ? Number(sheet.plus) : major;
    let second = race.id === 0 ? Number(sheet.minor) : minor;
    if (alternative !== undefined && Number(sheet.minor) === alternative) second = alternative;
    if (first === second) second = (first+1)%6;
    if (first >= 0 && first < 6) bonuses[first] += 2;
    if (second >= 0 && second < 6) bonuses[second] += 1;
  }
  const featKeys=['str','dex','con','int','wis','cha'];
  const featBonus=app.featGuide?.[sheet.feat]?.statChoices?.includes(featKeys[sheet.featAttribute])?1:0;
  const totals = sheet.scores.map((n,i)=>n+bonuses[i]+(i===sheet.featAttribute?featBonus:0));
  for(const level of app.advancement.improvements(sheet)){
    const choices=sheet.levelChoices?.[level];
    if(!Array.isArray(choices))continue;
    for(const i of choices.slice(0,2))if(Number.isInteger(i)&&i>=0&&i<6&&totals[i]<20)totals[i]++;
  }
  const modifiers = totals.map(n=>Math.floor((n-10)/2));
  const proficiency = 2+Math.floor((sheet.level-1)/4);
  const armor = sheet.inventory.find(i=>i.kind==='armor' && i.worn && i.qty>0 && Number(i.wear)!==2);
  const shield = sheet.inventory.find(i=>i.kind==='shield' && i.worn && i.qty>0 && Number(i.wear)!==2);
  const dex = modifiers[1];
  const ac = (armor ? Number(armor.ac)||0 : 10+(sheet.className==='Варвар'?modifiers[2]:0)) + (armor?.armor==='heavy'?0:armor?.armor==='medium'?Math.min(2,dex):dex) + (shield?Math.max(0,(Number(shield.ac)||2)-(Number(shield.wear)===1?1:0)):0)-(Number(armor?.wear)===1?1:0)+(armor&&app.activeStyle(sheet)==='defense'?1:0);
  const baseSpeed = race.speed-(race.id!==5 && armor?.armor==='heavy' && totals[0]<Number(armor.strength)?10:0);
  const coinWeight=(sheet.coins[0]+sheet.coins[1]+sheet.coins[2])/50;
  const weight = sheet.inventory.reduce((sum,i)=>sum+(Number(i.weight)||0)*(Number(i.qty)||0),coinWeight);
  const missing = sheet.inventory.some(i=>i.qty>0 && (i.weight==null || i.weight===''));
  const funds = sheet.coins[0]+sheet.coins[1]*10+sheet.coins[2]/10;
  const die = app.hitDice[sheet.className];
  const extraHp = sheet.feat === "tough" ? 2 * sheet.level : 0;
  const baseHp = die ? extraHp + Math.max(1,die+modifiers[2])+(sheet.level-1)*Math.max(1,Math.floor(die/2)+1+modifiers[2]) : null;
  const hp=baseHp&&sheet.exhaustion>=4?Math.max(1,Math.floor(baseHp/2)):baseHp;
  const speed=sheet.exhaustion>=5?0:sheet.exhaustion>=2?Math.floor(baseSpeed/2):baseSpeed;
  return {die,featBonus,coinWeight,totals,modifiers,bonuses,proficiency,ac,speed,weight,missing,funds,hp,capacity:totals[0]*15};
};
app.conditions = {
 'Отравлен':'Помеха на атаки и проверки характеристик.',
 'Оглушён':'Недееспособность и невозможность двигаться. Автоматический провал спасбросков Силы и Ловкости. Атаки против цели с преимуществом.',
 'Ослеплён':'Провал проверок, требующих зрения. Свои атаки с помехой, входящие с преимуществом.',
 'Испуган':'Помеха на проверки и атаки, пока источник страха виден. Нельзя добровольно к нему приблизиться.',
 'Схвачен':'Скорость становится равной нулю.',
 'Сбит с ног':'Ползком или встать. Свои атаки с помехой, входящие с преимуществом в пределах 5 фт. и с помехой дальше.',
 'Опутан':'Скорость 0. Свои атаки и спасброски Ловкости с помехой, входящие атаки с преимуществом.',
 'Без сознания':'Недееспособность, падение, автоматический провал спасбросков Силы и Ловкости. Входящие атаки с преимуществом, попадания с 5 фт. критические.',
 'Невидим':'Скрыт от обычного зрения. Свои атаки с преимуществом, входящие с помехой.',
 'Истощён':'Уровни 1–6 дают накопительные эффекты: помеха на проверки, половина скорости, помеха на атаки и спасброски, половина максимума хитов, скорость 0, смерть.'
};
})();