(() => {
const app = TarrusApp, key = 'tarrus.characters.v1';
const blank = () => ({step:0,injury:'',injuries:[],levelChoices:{},levelNotes:{},secretHidden:false,languageSlots:[],archetype:'',raceSkill:'',raceTool:'',featAttribute:-1,featSkill:'',literacy:'',lawPlace:'Королевство Остмарк',estateCredit:0,kitApplied:false,kitTracked:false,kitChoice:-1,fightingStyle:'',estate:'',faith:'',secret:'',goal:'',feat:'',language:'',name:'',gender:'',age:'',race:0,background:'',motivation:'',portrait:'0',className:'Воин',arcaneSubclass:false,roadScribe:false,selectedSpells:[],spentSlots:{},level:1,hitDie:'',hp:'',temp:0,hitDice:'',deadOk:0,deadFail:0,exhaustion:0,mode:'point',scores:[8,8,8,8,8,8],variant:false,plus:0,minor:1,skills:{},saves:{},conditions:{},inventory:[],coins:[0,0,0],notes:'',abilities:'',slots:'',training:''});
app.selectEstate = (sheet,id) => {
  const estate=app.estates.find(entry=>entry.id===id);
  if(!estate||sheet.estate===id&&sheet.estateCredit===estate.silver)return;
  sheet.coins[0]=Math.max(0,sheet.coins[0]-sheet.estateCredit)+estate.silver;
  sheet.estate=id;
  sheet.estateCredit=estate.silver;
};
app.normalize = value => {
  if (!value || typeof value !== 'object' || !Array.isArray(value.scores) || value.scores.length !== 6 || !value.scores.every(Number.isFinite)) throw Error('Некорректный лист персонажа');
  const sheet = blank();
  for (const key of Object.keys(sheet)) {
    const field = value[key], fallback = sheet[key];
    if (typeof field === typeof fallback && field !== null && Array.isArray(field) === Array.isArray(fallback)) sheet[key] = field;
  }
  for (const key of ['hp','hitDice']) if (Number.isFinite(value[key])) sheet[key] = Math.max(0,Math.trunc(value[key]));
  sheet.race = app.races[sheet.race]?.id ?? 0;
  if(!app.classes.includes(sheet.className))sheet.className='Воин';
  sheet.level=Math.max(1,Math.min(15,Math.trunc(sheet.level)||1)); sheet.mode='point'; sheet.hitDie='';
  const scores=sheet.scores.map(n=>Math.max(8,Math.min(15,Math.trunc(n))));
  const costs=[0,1,2,3,4,5,7,9];
  sheet.scores=scores.reduce((sum,n)=>sum+costs[n-8],0)<=27?scores:Array(6).fill(8);
  if(!sheet.languageSlots.length)sheet.languageSlots=[sheet.language?'say:'+sheet.language:'',sheet.literacy?'read:'+sheet.literacy:''].filter(Boolean);
  if(!Array.isArray(value.injuries)&&sheet.injury.trim())sheet.injuries=[sheet.injury.trim()];
  sheet.injuries=sheet.injuries.filter(x=>typeof x==='string'&&x.trim()).map(x=>x.trim().slice(0,240));
  sheet.injury='';
  sheet.deadFail=Math.max(0,Math.min(3,Math.trunc(sheet.deadFail)));
  sheet.exhaustion=Math.max(0,Math.min(6,Math.trunc(sheet.exhaustion)));
  sheet.inventory = sheet.inventory.filter(item => item && typeof item.name === 'string').map(item => {
    const preset = app.equipment.find(entry => entry.id === item.id);
    return preset && (item.weight == null || item.weight === '') ? {...item,weight:preset.weight} : item;
  });
  sheet.coins = [0,1,2].map(i => Math.max(0, Number(sheet.coins[i]) || 0));
  const estate=app.estates.find(entry=>entry.id===sheet.estate);
  sheet.estateCredit=estate&&(value.estatePaid===true||Number(value.estateCredit)>0)?estate.silver:0;
  if(estate&&!sheet.estateCredit)app.selectEstate(sheet,estate.id);
  sheet.selectedSpells = [...new Set(sheet.selectedSpells.filter(id => typeof id === 'string' && id.length <= 100))].slice(0, 250);
  return sheet;
};
let saved = {};
try { saved = JSON.parse(localStorage.getItem(key)) || {}; } catch {}
const load = id => { try { return app.normalize(saved.slots?.[id]); } catch { return blank(); } };
app.slot = [0,1,2,3,4].includes(saved.active) ? saved.active : 0;
app.sheet = load(app.slot);
app.save = () => {
  saved.slots ||= {};
  saved.active = app.slot;
  saved.slots[app.slot] = app.sheet;
  try { localStorage.setItem(key, JSON.stringify(saved)); return true; } catch { return false; }
};
app.switchSlot = id => { app.save(); app.slot = id; app.sheet = load(id); app.save(); };
app.download = () => {
  const url = URL.createObjectURL(new Blob([JSON.stringify(app.sheet,null,2)], {type:'application/json'}));
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = 'tarrus-character.json'; anchor.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
};
})();