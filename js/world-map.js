(() => {
  const app = window.TarrusApp;
  const maps = {
    'world-map': {name:'Карта мира', features:app.worldGeometry},
    'ostmark-map': {name:'Карта Остмарка',parent:'world-map',features:[
      {name:'Королевство Остмарк',area:[[.18,.28],[.47,.16],[.8,.29],[.87,.57],[.59,.85],[.23,.73]],point:[.31,.43]},
      {name:'Остгард',point:[.59,.49],text:'Столица Королевства Остмарк.'}
    ]}
  };
  // The image and overlays share a fixed coordinate space, independent of display size.
  const defaultWidth=1000,defaultHeight=650;
  let dispose;
  app.disposeWorldMap=()=>{ dispose?.(); dispose=null; };
  app.renderWorldMap=(root,key)=>{
    const map=maps[key];
    root.innerHTML='<section class="map-atlas"><header><h1></h1><nav aria-label="Навигация по картам"></nav></header><div class="map-atlas-layout"><div><div class="map-atlas-actions"><button type="button" data-zoom="1.3" aria-label="Приблизить">+</button><button type="button" data-zoom="0.77" aria-label="Отдалить">−</button><button type="button" data-reset>Вписать карту</button><label>Загрузить изображение для предпросмотра<input type="file" accept="image/png,image/jpeg,image/webp"></label><button type="button" data-clear hidden>Вернуть схему</button></div><p class="map-atlas-status" role="status"></p><div class="map-atlas-viewport" tabindex="0" aria-label="Карта. Перемещение стрелками, увеличение и уменьшение клавишами плюс и минус"><div class="map-atlas-surface"><img alt="Загруженная подложка" hidden><canvas aria-hidden="true"></canvas></div></div></div><aside class="card map-atlas-info" aria-label="Объекты карты"><h2>Объекты карты</h2><div class="map-atlas-index"></div><article class="map-atlas-card" aria-live="polite"></article></aside></div></section>';
    const find=selector=>root.querySelector(selector);
    const viewport=find('.map-atlas-viewport'),surface=find('.map-atlas-surface');
    const canvas=find('.map-atlas-surface canvas'),ctx=canvas.getContext('2d'), img=find('.map-atlas-surface img');
    const status=find('.map-atlas-status'),clear=find('[data-clear]'),card=find('.map-atlas-card');
    let selected,imageUrl,scale=1,fit=1,x=0,y=0,gesture,dragged=false,alive=true;
    let width=defaultWidth,height=defaultHeight,imageRequest=0;
    const pointers=new Map();
    function node(tag,text,parent){
      const element=document.createElement(tag);
      element.textContent=text; parent.append(element); return element;
    }
    function link(text,target,parent){ const item=node('a',text,parent);item.href=target;return item; }
    find('h1').textContent=map.name;
    const nav=find('.map-atlas nav');
    if(map.parent)link('← Карта мира','#'+map.parent,nav);
    link('Справочник атласа','#atlas',nav);
    if(!map.parent){
      const hierarchy=node('details','',find('.map-atlas-info'));
      hierarchy.className='map-atlas-hierarchy';
      node('summary','Географический указатель',hierarchy);
      const countries=app.atlas.filter(item=>item.type==='Государства');
      function group(title,entries){
        const section=node('details','',hierarchy);
        node('summary',title+' · '+entries.length,section);
        const list=node('ul','',section);
        for(const entry of entries){
          const row=node('li','',list);
          node('button',entry.name,row).onclick=()=>show(map.features.find(feature=>feature.name===entry.name)??entry);
        }
      }
      for(const continent of app.atlas.filter(item=>item.type==='Материки')){
        group(continent.name,countries.filter(item=>item.continent===continent.name));
      }
      for(const type of ['Моря','Океаны','Проливы'])group(type,app.atlas.filter(item=>item.type===type));
    }
    function size(nextWidth,nextHeight){
      width=nextWidth;height=nextHeight;canvas.width=width;canvas.height=height;
      surface.style.width=width+'px';surface.style.height=height+'px';
    }
    size(defaultWidth,defaultHeight);
    const outline=f=>f.area?.map(([px,py])=>[px*width,py*height]);
    function paint(){
      ctx.clearRect(0,0,width,height);
      if(img.hidden){
        ctx.fillStyle='#183038';ctx.fillRect(0,0,width,height);
        ctx.strokeStyle='#b8a37425';ctx.lineWidth=1;
        for(let i=50;i<width;i+=50){ctx.beginPath();ctx.moveTo(i,0);ctx.lineTo(i,height);ctx.stroke();}
        for(let i=50;i<height;i+=50){ctx.beginPath();ctx.moveTo(0,i);ctx.lineTo(width,i);ctx.stroke();}
      }
      for(const f of map.features){
        const vertices=outline(f);
        if(!vertices)continue;
        ctx.beginPath();vertices.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();
        ctx.fillStyle=f===selected?'#e8b77885':f.kind==='state'?'#b79b6628':'#b79b6670';ctx.fill();
        ctx.strokeStyle=f===selected?'#ffe1a1':'#d8bd85';ctx.lineWidth=f.kind==='state'?1.5:3;ctx.stroke();
      }
    }
    function show(f){
      selected=f;paint();
      card.replaceChildren();
      node('h3',f.name,card);
      const entry=app.atlas.find(item=>item.name===f.name);
      if(f.text)node('p',f.text,card);
      if(entry){for(const line of entry.details.slice(0,2))node('p',line,card);}
      if(f.child)link('Открыть карту Остмарка','#'+f.child,card);
    }
    function apply(){
      surface.style.transform='translate('+x+'px,'+y+'px) scale('+scale+')';
      surface.style.setProperty('--marker-scale',String(1/scale));
      surface.classList.toggle('map-atlas-detail',scale/fit>=1.7);
    }
    function reset(){
      fit=Math.min(viewport.clientWidth/width,viewport.clientHeight/height)||1;
      scale=fit;x=(viewport.clientWidth-width*scale)/2;y=(viewport.clientHeight-height*scale)/2;apply();
    }
    function zoom(factor,px=viewport.clientWidth/2,py=viewport.clientHeight/2){
      const next=Math.max(fit*.7,Math.min(fit*8,scale*factor));
      x=px-(px-x)*next/scale;y=py-(py-y)*next/scale;scale=next;apply();
    }
    function inside(px,py,vertices){
      let hit=false;
      for(let i=0,j=vertices.length-1;i<vertices.length;j=i++){
        const [ax,ay]=vertices[i],[bx,by]=vertices[j];
        if((ay>py)!==(by>py)&&px<(bx-ax)*(py-ay)/(by-ay)+ax)hit=!hit;
      }
      return hit;
    }
    const markers=new Map();
    function positionMarker(f,mark){
      mark.style.left=f.point[0]*100+'%';
      mark.style.top=f.point[1]*100+'%';
    }
    for(const f of map.features){
      const mark=node('button',f.name,surface);mark.type='button';mark.className='map-atlas-marker';
      if(f.kind==='water'||(f.kind==='state'&&!f.child))mark.classList.add('map-atlas-marker-detail');
      positionMarker(f,mark);mark.onclick=()=>show(f);markers.set(f.name,mark);
      if(f.kind==='state'&&!f.child||f.kind==='water')continue;
      const item=node('button',f.name,find('.map-atlas-index'));item.type='button';item.onclick=()=>show(f);
    }
    if(!map.parent){
      async function refreshGeometry(){
        try{
          const configResponse=await fetch('./campaigns/config.json');
          if(!configResponse.ok)return;
          const config=await configResponse.json();
          const endpoint=new URL('/rest/v1/tarrus_atlas_world_geometry',config.url);
          endpoint.searchParams.set('select','name,point,area');
          const response=await fetch(endpoint,{headers:{apikey:config.publishableKey}});
          if(!response.ok)return;
          const rows=await response.json();
          if(!alive||rows.length!==map.features.length)return;
          const byName=new Map(rows.map(row=>[row.name,row]));
          const validPoint=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isFinite(n)&&n>=0&&n<=1);
          if(!map.features.every(f=>{
            const row=byName.get(f.name);
            return row&&validPoint(row.point)&&(!f.area||(row.area?.length>=3&&row.area.every(validPoint)));
          }))return;
          for(const f of map.features){
            const row=byName.get(f.name);
            f.point=row.point;f.area=row.area;
            positionMarker(f,markers.get(f.name));
          }
          paint();
        }catch{
          // Keep the bundled map available when the database cannot be reached.
        }
      }
      void refreshGeometry();
    }
    root.querySelectorAll('[data-zoom]').forEach(button=>button.onclick=()=>zoom(Number(button.dataset.zoom)));
    find('[data-reset]').onclick=reset;
    function positions(){
      const values=[...pointers.values()],a=values[0],b=values[1];
      return b?{x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.hypot(a.x-b.x,a.y-b.y)}:a;
    }
    const point=e=>{const rect=viewport.getBoundingClientRect();return {x:e.clientX-rect.left,y:e.clientY-rect.top};};
    viewport.addEventListener('pointerdown',e=>{
      if(e.target.closest('button') || e.button>0 || pointers.size>=2)return;
      if(!pointers.size)dragged=false;
      pointers.set(e.pointerId,point(e));gesture=positions();viewport.setPointerCapture(e.pointerId);
    });
    viewport.addEventListener('pointermove',e=>{
      if(!pointers.has(e.pointerId))return;
      pointers.set(e.pointerId,point(e));
      const next=positions();
      if(!dragged&&!next.d&&Math.hypot(next.x-gesture.x,next.y-gesture.y)<4)return;
      dragged=true;
      x+=next.x-gesture.x;y+=next.y-gesture.y;
      if(next.d&&gesture.d)zoom(next.d/gesture.d,next.x,next.y);else apply();
      gesture=next;
    });
    function pointerEnd(e){
      if(!pointers.has(e.pointerId))return;
      if(!dragged&&e.type==='pointerup'){
        const p=point(e);
        const areas=map.features.filter(item=>item.area&&inside((p.x-x)/scale,(p.y-y)/scale,outline(item)));
        const f=scale/fit>=1.7?areas.at(-1):areas[0];
        if(f)show(f);
      }
      pointers.delete(e.pointerId);gesture=pointers.size?positions():null;
    }
    viewport.addEventListener('pointerup',pointerEnd);
    viewport.addEventListener('pointercancel',pointerEnd);
    viewport.addEventListener('lostpointercapture',pointerEnd);
    viewport.addEventListener('wheel',e=>{
      if(!e.ctrlKey&&document.activeElement!==viewport)return;
      e.preventDefault();const p=point(e);zoom(e.deltaY<0?1.13:.88,p.x,p.y);
    },{passive:false});
    viewport.addEventListener('keydown',e=>{
      if(e.target!==viewport)return;
      const shift={ArrowLeft:[40,0],ArrowRight:[-40,0],ArrowUp:[0,40],ArrowDown:[0,-40]}[e.key];
      if(shift){x+=shift[0];y+=shift[1];apply();}
      else if(['+','='].includes(e.key))zoom(1.25);
      else if(e.key==='-')zoom(.8);
      else if(e.key==='Home')reset();
      else return;
      e.preventDefault();
    });
    function removeImage(){
      if(imageUrl)URL.revokeObjectURL(imageUrl);
      imageUrl=null;img.removeAttribute('src');img.hidden=true;clear.hidden=true;paint();
    }
    clear.onclick=()=>{imageRequest++;removeImage();size(defaultWidth,defaultHeight);paint();reset();status.textContent='Показана исходная схема.';};
    find('input[type=file]').onchange=async e=>{
      const file=e.target.files[0];e.target.value='';
      if(!file)return;
      const request=++imageRequest;
      if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>20*1024*1024){
        status.textContent='Выберите PNG, JPEG или WebP размером до 20 МБ.';return;
      }
      const url=URL.createObjectURL(file);
      const pending=new Image();pending.src=url;
      try{ await pending.decode(); }
      catch{URL.revokeObjectURL(url);if(alive&&request===imageRequest)status.textContent='Не удалось прочитать изображение.';return;}
      if(!alive||request!==imageRequest){URL.revokeObjectURL(url);return;}
      removeImage();imageUrl=url;img.src=url;img.hidden=false;clear.hidden=false;
      const ratio=defaultWidth/Math.max(pending.naturalWidth,pending.naturalHeight);
      size(Math.max(1,Math.round(pending.naturalWidth*ratio)),Math.max(1,Math.round(pending.naturalHeight*ratio)));
      paint();reset();status.textContent='Изображение открыто для предпросмотра в этой вкладке.';
    };
    const observer=new ResizeObserver(reset);observer.observe(viewport);
    dispose=()=>{alive=false;observer.disconnect();if(imageUrl)URL.revokeObjectURL(imageUrl);};
    show(map.features[0]);reset();
  };
})();
