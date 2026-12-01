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
  const p=reduce?1:Math.min(1,(time-start)/560), angle=(1-p)**2*7, color=natural===20?'#e7b86e':natural===1?'#db785f':'#b0a9bb';
  ctx.clearRect(0,0,112,112);
  ctx.save();ctx.translate(56,56);ctx.rotate(angle);ctx.scale(.72+.28*p,.72+.28*p);
  const rim=Array.from({length:6},(_,i)=>[39*Math.cos(i*Math.PI/3-Math.PI/2),39*Math.sin(i*Math.PI/3-Math.PI/2)]);
  const face=[[-18,12],[0,-18],[18,12]];
  const polygon=(points,fill,edge)=>{
   ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
   ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle=edge;ctx.stroke();
  };
  const edge=natural===1?'#db785f':natural===20?'#ffda8a':'#c5a26c';
  const shades=['#2e4563','#263955','#172740','#0d192d','#1a2d48','#3b5473'];
  ctx.lineWidth=1.2;
  ctx.shadowColor='#000a';ctx.shadowBlur=12;ctx.shadowOffsetY=5;
  polygon(rim,'#1d2d47',edge);
  ctx.shadowBlur=0;ctx.shadowOffsetY=0;
  rim.forEach((point,i)=>polygon([point,rim[(i+1)%6],face[Math.floor(((i+2)%6)/2)]],shades[i],'#c5a26c9c'));
  const metal=ctx.createLinearGradient(-18,-18,18,12);
  metal.addColorStop(0,'#526b8d');metal.addColorStop(1,'#15243d');
  polygon(face,metal,edge);
  ctx.rotate(-angle);ctx.fillStyle='#fff0d2';ctx.font='bold 22px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';
  ctx.fillText(p===1?(natural||total):1+Math.floor(Math.random()*faces),0,4);
  if(natural===20||natural===1)for(let i=0;i<12;i++){const a=i*Math.PI/6,r=38+p*14;ctx.fillStyle=color;ctx.fillRect(Math.cos(a)*r,Math.sin(a)*r,natural===20?3:1,natural===20?3:6)}
  ctx.restore();if(p<1)frame=requestAnimationFrame(paint);
 }
 frame=requestAnimationFrame(paint);
};
})();