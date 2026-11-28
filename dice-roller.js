(() => {
const app=TarrusApp, records=[];
const canvas=document.querySelector('#die'), ctx=canvas.getContext('2d');
let frame;
document.querySelector('#hide-roll').onclick=()=>{document.querySelector('#dice').hidden=true};
app.roll = (formula,label,modifier=0,disadvantage=false) => {
 const match=/^(\d{1,2})d(\d{1,3})(?:\s*([+-])\s*(\d{1,3}))?$/i.exec(formula.trim());
 if(!match||+match[1]<1||+match[2]<2)return;
 const faces=+match[2], dice=Array.from({length:disadvantage&&faces===20&&+match[1]===1?2:+match[1]},()=>1+Math.floor(Math.random()*faces));
 const bonus=modifier+(match[3]==='-'?-1:1)*Number(match[4]||0);
 const low=disadvantage&&faces===20&&+match[1]===1;
 const total=low?Math.min(...dice)+bonus:dice.reduce((a,b)=>a+b,bonus), natural=low?Math.min(...dice):dice.length===1&&faces===20?dice[0]:0;
 const line=label+' · '+dice.join(low?' / ':' + ')+(bonus?(bonus>0?' + ':' − ')+Math.abs(bonus):'')+' = '+total;
 const aside=document.querySelector('#dice');aside.hidden=false;document.querySelector('#result').textContent=line;
 records.unshift(line);records.length=Math.min(records.length,20);
 document.querySelector('#log').replaceChildren(...records.slice(1).map(text=>Object.assign(document.createElement('div'),{textContent:text})));
 const start=performance.now(), reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
 cancelAnimationFrame(frame);
 function paint(time){
  const p=reduce?1:Math.min(1,(time-start)/560), angle=(1-p)*5, color=natural===20?'#e7b86e':natural===1?'#db785f':'#b0a9bb';
  ctx.clearRect(0,0,112,112);ctx.save();ctx.translate(56,56);ctx.rotate(angle);ctx.fillStyle='#29202b';ctx.strokeStyle=color;ctx.lineWidth=2;
  ctx.beginPath();for(let i=0;i<6;i++){const a=i*Math.PI/3-Math.PI/2;ctx.lineTo(Math.cos(a)*39,Math.sin(a)*39)}ctx.closePath();ctx.fill();ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,-39);ctx.lineTo(-19,20);ctx.lineTo(19,20);ctx.closePath();ctx.stroke();
  ctx.rotate(-angle);ctx.fillStyle='#faf0dc';ctx.font='bold 20px monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(p===1?(natural||total):1+Math.floor(Math.random()*faces),0,4);
  if(natural===20||natural===1)for(let i=0;i<12;i++){const a=i*Math.PI/6,r=38+p*14;ctx.fillStyle=color;ctx.fillRect(Math.cos(a)*r,Math.sin(a)*r,natural===20?3:1,natural===20?3:6)}
  ctx.restore();if(p<1)frame=requestAnimationFrame(paint);
 }
 frame=requestAnimationFrame(paint);
};
})();