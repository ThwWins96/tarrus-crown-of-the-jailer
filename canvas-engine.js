(() => {
const app = TarrusApp;
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const canvas = document.querySelector('#ash'), ctx = canvas.getContext('2d');
const motes = Array.from({length:65},()=>({x:Math.random(),y:Math.random(),size:Math.random()*2+.5}));
const pointer = {x:-1000,y:-1000};
addEventListener('pointermove',e=>{pointer.x=e.clientX;pointer.y=e.clientY});
function background(time){
  if(canvas.width!==innerWidth || canvas.height!==innerHeight){canvas.width=innerWidth;canvas.height=innerHeight}
  const w=canvas.width,h=canvas.height;
  ctx.clearRect(0,0,w,h);
  const edge=ctx.createRadialGradient(w*.5,h*.42,0,w*.5,h*.42,Math.hypot(w,h)*.6);
  edge.addColorStop(0,'#23202555');edge.addColorStop(1,'#000c');ctx.fillStyle=edge;ctx.fillRect(0,0,w,h);
  for(let i=0;i<5;i++){
    const x=w*(.5+.34*Math.sin(time/10500+i*2)),y=h*(.32+i*.13);
    const fog=ctx.createRadialGradient(x,y,0,x,y,w*.5+1);
    fog.addColorStop(0,'#85818d15');fog.addColorStop(1,'#85818d00');
    ctx.save();ctx.translate(x,y);ctx.scale(1,.38);ctx.translate(-x,-y);ctx.fillStyle=fog;ctx.fillRect(0,-h*2,w,h*5);ctx.restore();
  }
  for(const mote of motes){
    let x=mote.x*w,y=mote.y*h,dx=x-pointer.x,dy=y-pointer.y,d=Math.hypot(dx,dy);
    if(!reduced.matches && d>0&&d<115){x+=dx/d*(115-d)*.26;y+=dy/d*(115-d)*.26}
    ctx.fillStyle=mote.size>1.6?'#cb674693':'#c7b7ac45';ctx.fillRect(x,y,mote.size,mote.size);
    if(!reduced.matches)mote.y=(mote.y-.00012*mote.size+1)%1;
  }
  if(!reduced.matches)requestAnimationFrame(background);
}
requestAnimationFrame(background);
addEventListener('resize',()=>{if(reduced.matches)background(0)});
const stars=Array.from({length:165},(_,i)=>[(Math.sin(i*67.27)*.5+.5)*640,(Math.cos(i*31.72)*.5+.5)*350,i%11===0?1.3:.55]);
app.drawSky = (canvas,days) => {
  const ctx=canvas.getContext('2d'), near=Math.max(0,Math.min(1,1-days/120));
  const gradient=ctx.createLinearGradient(0,0,0,350);gradient.addColorStop(0,'#080d20');gradient.addColorStop(.53,'#1b2945');gradient.addColorStop(1,'#6b342f');ctx.fillStyle=gradient;ctx.fillRect(0,0,640,350);
  for(const [x,y,r] of stars){ctx.fillStyle=r>1?'#f3d5b0bb':'#ded9fc88';ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill()}
  for(const [x,y,r,col] of [[70,145,210,'#8db9ed32'],[475,130,225,'#a18ff430'],[330,278,193,'#f8855436']]){
    const glow=ctx.createRadialGradient(x,y,0,x,y,r);glow.addColorStop(0,col);glow.addColorStop(1,'#0000');ctx.fillStyle=glow;ctx.fillRect(0,0,640,350);
  }
  ctx.setLineDash([3,7]);ctx.strokeStyle='#dabb805f';ctx.beginPath();ctx.ellipse(329,157,251,103,-.29,0,Math.PI*2);ctx.stroke();ctx.setLineDash([]);
  ctx.strokeStyle='#b49b7e38';ctx.beginPath();ctx.ellipse(325,146,223,84,-.31,0,Math.PI*2);ctx.stroke();
  function moon(x,y,r,bright,dark,glow){
    const paint=ctx.createRadialGradient(x-r*.32,y-r*.35,r*.1,x,y,r);paint.addColorStop(0,bright);paint.addColorStop(1,dark);
    ctx.save();ctx.shadowBlur=30;ctx.shadowColor=glow;ctx.fillStyle=paint;ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();ctx.restore();
    ctx.save();ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.clip();
    for(let i=0;i<16;i++){ctx.fillStyle='#20142223';ctx.beginPath();ctx.arc(x+Math.sin(i*3.6)*r*.84,y+Math.cos(i*5.7)*r*.85,2+(i%5)*r*.037,0,Math.PI*2);ctx.fill()}
    ctx.restore();
  }
  moon(239,127,52,'#eee7dd','#8e8593','#c0b8dc');moon(510-202*near,132-20*near,23,'#e36d52','#5b1424','#e84247');
  ctx.save();ctx.font='bold 15px Georgia';ctx.fillStyle='#f6dfb4';ctx.textAlign='center';
  ctx.fillText('Бледная Дева',239,201);ctx.fillText('Кровавая Искра',510-202*near,163-20*near);
  ctx.textAlign='left';ctx.font='12px Georgia';ctx.fillStyle='#e6cba4';ctx.fillText('Наблюдение · зимнее солнцестояние',22,26);ctx.restore();
  ctx.fillStyle='#0b1022';ctx.beginPath();ctx.moveTo(0,350);ctx.lineTo(0,309);
  for(let x=0;x<=640;x+=20){const y=311+Math.sin(x*.035)*11+Math.sin(x*.13)*6;ctx.lineTo(x,y)}
  ctx.lineTo(640,350);ctx.closePath();ctx.fill();
  const seal=ctx.createRadialGradient(320,280,0,320,280,79);
  seal.addColorStop(0,'rgba(224,55,53,'+(.09+near*.5)+')');seal.addColorStop(1,'#d73b3000');ctx.fillStyle=seal;ctx.fillRect(235,195,170,155);
  ctx.strokeStyle='rgba(245,119,83,'+(.28+near*.7)+')';
  for(const radius of [25,35]){ctx.beginPath();ctx.arc(320,280,radius,0,Math.PI*2);ctx.stroke()}
  for(let i=0;i<10;i++){const angle=i*Math.PI/5;ctx.beginPath();ctx.moveTo(320+Math.cos(angle)*22,280+Math.sin(angle)*22);ctx.lineTo(320+Math.cos(angle+.12)*(25+near*39),280+Math.sin(angle+.12)*(25+near*39));ctx.lineTo(320+Math.cos(angle)*(26+near*50),280+Math.sin(angle)*(26+near*50));ctx.stroke()}
};
})();