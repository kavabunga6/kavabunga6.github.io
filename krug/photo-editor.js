'use strict'
// A crop lives in image units. Screen pixels only enter when fitting the
// preview. Pointer and export transforms therefore survive a resize or DPR change.
;(()=>{
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
 const rotate=(x,y,c,s)=>({x:x*c-y*s,y:x*s+y*c})
 function geometry(W,H,card){
  const g={W,H}
  function update(){
   const a=(g.turn*90+g.tilt)*Math.PI/180
   g.c=Math.round(Math.cos(a)*1e10)/1e10
   g.s=Math.round(Math.sin(a)*1e10)/1e10
   const c=Math.abs(g.c),s=Math.abs(g.s)
   const w=g.w*c+g.h*s,h=g.h*c+g.w*s
   // Keep the entire selection on the photograph, even when straightening
   // it. Only explicit "fit" mode pads an uncropped card with white.
   g.scale=g.zoom*(g.mode==='fit'?1:Math.max(1,w/W,h/H))
   const rx=Math.min(W/2,w/(2*g.scale)),ry=Math.min(H/2,h/(2*g.scale))
   g.x=clamp(g.x,rx,W-rx);g.y=clamp(g.y,ry,H-ry)
  }
  function preset(mode){
   const w=g.turn%2?H:W,h=g.turn%2?W:H
   const r=mode==='card'||mode==='fit'?5/7:mode==='wide'?16/9:mode==='square'?1:w/h
   const size=(mode==='fit'?Math.max:Math.min)(w/r,h)
   Object.assign(g,{mode,ratio:mode==='free'?0:r,x:W/2,y:H/2,cx:0,cy:0,
    w:r*size,h:size,baseW:r*size,baseH:size,zoom:1})
   update()
  }
  function reset(){
   g.turn=0;g.tilt=0
   preset(card?'card':'free')
  }
  function turn(dir){
   g.turn=(g.turn+dir+4)%4
   if(g.mode==='free'||g.mode==='original'||g.mode==='square'){
    const {w,h,cx,cy,baseW,baseH}=g
    Object.assign(g,{w:h,h:w,cx:-dir*cy,cy:dir*cx,baseW:baseH,baseH:baseW,ratio:g.ratio?h/w:0})
    update()
   }else{
    const {zoom,x,y}=g
    preset(g.mode)
    Object.assign(g,{zoom,x,y})
    update()
   }
  }
  // Convert a visible point to source coordinates and back. The same
  // projection also maps saved board spaces into the new exported image.
  function source(x,y){
   const p=rotate((x-g.cx)/g.scale,(y-g.cy)/g.scale,g.c,-g.s)
   return {x:g.x+p.x,y:g.y+p.y}
  }
  function map({x,y}){
   const p=rotate(x*W-g.x,y*H-g.y,g.c,g.s)
   return {x:.5+p.x*g.scale/g.w,y:.5+p.y*g.scale/g.h}
  }
  function place(anchor,x,y){
   const p=rotate((x-g.cx)/g.scale,(y-g.cy)/g.scale,g.c,-g.s)
   g.x=anchor.x-p.x;g.y=anchor.y-p.y;update()
  }
  function zoom(value,x=g.cx,y=g.cy,anchor=source(x,y)){
   g.zoom=clamp(value,1,6)
   update();place(anchor,x,y)
  }
  function corner(fixed,sx,sy,x,y,min){
   const mw=g.baseW/2-sx*fixed.x,mh=g.baseH/2-sy*fixed.y
   let w=clamp((x-fixed.x)*sx,Math.min(min,mw),mw)
   let h=clamp((y-fixed.y)*sy,Math.min(min,mh),mh)
   if(g.ratio){
    h=clamp((w*g.ratio+h)/(1+g.ratio*g.ratio),Math.min(min,mh,mw/g.ratio),Math.min(mh,mw/g.ratio))
    w=h*g.ratio
   }
   const cx=fixed.x+sx*w/2,cy=fixed.y+sy*h/2
   const center=source(cx,cy)
   Object.assign(g,{cx,cy,w,h,...center})
   update()
  }
  function size(max){
   const k=Math.min(1/g.scale,max/Math.max(g.w,g.h))
   return {w:Math.max(1,Math.round(g.w*k)),h:Math.max(1,Math.round(g.h*k))}
  }
  reset()
  return Object.assign(g,{turnBy:turn,preset,reset,update,source,map,place,magnify:zoom,corner,size})
 }

 function draw(ctx,img,g,x,y,sx,sy){
  ctx.save()
  ctx.translate(x,y)
  ctx.scale(sx*g.scale,sy*g.scale)
  ctx.transform(g.c,g.s,-g.s,g.c,0,0)
  ctx.drawImage(img,-g.x,-g.y)
  ctx.restore()
 }
 function exportCrop(img,g,max){
  const {w,h}=g.size(max)
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d',{alpha:false})
  ctx.fillStyle='#fff';ctx.fillRect(0,0,w,h)
  ctx.imageSmoothingQuality='high'
  draw(ctx,img,g,w/2,h/2,w/g.w,h/g.h)
  return canvas
 }
 function jpegBlob(src,card){
  const prefix='data:image/jpeg;base64,'
  if((card&&!Games.flow.validPhoto(src))||src.length>200000||!src.startsWith(prefix))throw Error('type')
  return new Blob([Uint8Array.from(atob(src.slice(prefix.length)),ch=>ch.charCodeAt(0))],{type:'image/jpeg'})
 }
 function open(source,options){
  const {card,active}=options
  return DeckKit.withRaster(typeof source==='string'?jpegBlob(source,card):source,async (img,w,h)=>{
   if(active&&!active())return null
   const g=geometry(w,h,card)
   if(!await dialog(img,g,options)||active&&!active())return null
   const full=!g.turn&&!g.tilt&&g.scale===1&&Math.abs(g.w-w)<.001&&Math.abs(g.h-h)<.001
   if(full&&typeof source==='string')return null
   const canvas=full?img:exportCrop(img,g,card?640:2048)
   return options.encode(canvas,(options.points||[]).map(g.map))
  })
 }
 function dialog(img,g,{card,t,icon,title,points=[]}){
  if(document.querySelector('#photo-editor'))throw Error('busy')
  const d=document.createElement('dialog')
  d.id='photo-editor'
  d.setAttribute('aria-labelledby','pe-title')
  const find=s=>d.querySelector(s)
  const button=(key,name,glyph,hide=false)=>'<button type="button" class="btn" data-pe="'+key+'"'+
   (hide?' aria-label="'+name+'" title="'+name+'"':'')+'>'+(glyph?icon(glyph):'')+(hide?'':name)+'</button>'
  const slider=(id,key,name,left,right,min,max,step)=>
   '<div class="pe-setting"><label for="'+id+'">'+name+'<output for="'+id+'"></output></label>'+
   '<div class="pe-row">'+button(key[0],left[0],left[1],true)+
   '<input type="range" id="'+id+'" min="'+min+'" max="'+max+'" step="'+step+'">'+
   button(key[1],right[0],right[1],true)+'</div></div>'
  const modes=card?[['card',t('Карта 5 × 7','Card 5 × 7')],['fit',t('Вписать целиком','Fit image')]]:
    [['free',t('Свободно','Free')],['original',t('Исходный','Original')],['square','1 × 1'],['wide','16 × 9']]
  const help=t('Двигайте фото и тяните за углы рамки.','Drag the photo or the corners of the frame.')
  d.innerHTML='<header><h2 id="pe-title"></h2>'+button('reset',t('Сбросить','Reset'),'undo')+
    button('close',t('Закрыть','Close'),'close',true)+'</header>'+
    '<div class="pe-body"><div class="pe-preview"><canvas tabindex="0" aria-label="'+
    t('Область обрезки. Стрелки перемещают фото, плюс и минус меняют масштаб.','Crop area. Arrow keys move the image. Plus and minus adjust zoom.')+'"></canvas>'+
    '<span class="pe-size"></span></div>'+
    '<div class="pe-tools"><div class="pe-setting"><b>'+t('Формат кадра','Aspect ratio')+'</b>'+
    '<div class="pe-modes" role="group" aria-label="'+t('Формат кадра','Aspect ratio')+'">'+
    modes.map(([key,name])=>button(key,name)).join('')+'</div></div>'+
    slider('pe-zoom',['out','in'],t('Масштаб','Zoom'),[t('Отдалить','Zoom out'),'minus'],[t('Приблизить','Zoom in'),'plus'],100,600,1)+
    slider('pe-tilt',['left','right'],t('Поворот','Rotation'),[t('На 90° влево','Rotate left 90°'),'rotateLeft'],[t('На 90° вправо','Rotate right 90°'),'rotateRight'],-15,15,.1)+
    '<p role="status" id="pe-status"></p></div></div><footer>'+
    button('cancel',t('Отмена','Cancel'))+'<button type="button" class="btn primary" data-pe="apply">'+icon('check')+t('Применить','Apply')+'</button></footer>'
  find('#pe-title').textContent=title||t('Кадрирование','Crop image')
  const canvas=find('canvas'),ctx=canvas.getContext('2d')
  const zoom=find('#pe-zoom'),tilt=find('#pe-tilt'),apply=find('[data-pe=apply]')
  const status=find('#pe-status'),size=find('.pe-size')
  let k=1,width=0,height=0,frame=0,gesture=null,closed=false
  const touches=new Map()
  const corners=[[-1,-1],[1,-1],[-1,1],[1,1]]
  const box=()=>({cx:width/2+g.cx*k,cy:height/2+g.cy*k,w:g.w*k,h:g.h*k})
  const outside=p=>p.x<-.000001||p.y<-.000001||p.x>1.000001||p.y>1.000001
  function paint(){
   frame=0
   if(closed||!width||!height)return
   const {cx,cy,w,h}=box(),l=cx-w/2,top=cy-h/2
   ctx.setTransform(canvas.width/width,0,0,canvas.height/height,0,0)
   ctx.clearRect(0,0,width,height)
   ctx.fillStyle='white';ctx.fillRect(l,top,w,h)
   draw(ctx,img,g,cx,cy,k,k)
   ctx.beginPath();ctx.rect(0,0,width,height);ctx.rect(l,top,w,h)
   ctx.fillStyle='#100c24a3';ctx.fill('evenodd')
   ctx.lineWidth=1;ctx.strokeStyle='#ffffff70';ctx.beginPath()
   for(const f of [1/3,2/3]){
    ctx.moveTo(l+f*w,top);ctx.lineTo(l+f*w,top+h)
    ctx.moveTo(l,top+f*h);ctx.lineTo(l+w,top+f*h)
   }
   ctx.stroke()
   ctx.strokeStyle='#25194799';ctx.lineWidth=3;ctx.strokeRect(l,top,w,h)
   ctx.strokeStyle='white';ctx.lineWidth=1.5;ctx.strokeRect(l,top,w,h)
   ctx.lineCap='round'
   const len=Math.min(18,w*.22,h*.22)
   for(const [sx,sy] of corners){
    const x=cx+sx*w/2,y=cy+sy*h/2
    ctx.beginPath();ctx.moveTo(x-sx*len,y);ctx.lineTo(x,y);ctx.lineTo(x,y-sy*len)
    ctx.lineWidth=7;ctx.strokeStyle='#2e1a60aa';ctx.stroke()
    ctx.lineWidth=4;ctx.strokeStyle='#fff';ctx.stroke()
   }
   const marks=points.map(g.map)
   if(marks.length){
    ctx.beginPath()
    for(const p of marks)ctx.lineTo(l+p.x*w,top+p.y*h)
    ctx.lineWidth=2;ctx.strokeStyle='#ffdc78';ctx.stroke()
    for(const p of marks){
     ctx.beginPath();ctx.arc(l+p.x*w,top+p.y*h,4,0,Math.PI*2)
     ctx.fillStyle=outside(p)?'#ff7182':'#ffdc78';ctx.fill()
     ctx.strokeStyle='#281e47';ctx.stroke()
    }
   }
   const dims=g.size(card?640:2048)
   size.textContent=dims.w+' × '+dims.h+' px'
  }
  function refresh(){
   const pct=Math.round(g.zoom*100)
   zoom.value=pct;tilt.value=g.tilt
   find('output[for=pe-zoom]').textContent=pct+'%'
   let angle=g.turn*90+g.tilt
   if(angle>180)angle-=360
   find('output[for=pe-tilt]').textContent=Number(angle.toFixed(1))+'°'
   find('[data-pe=out]').disabled=pct<=100
   find('[data-pe=in]').disabled=pct>=600
   for(const [key] of modes)find('[data-pe='+key+']').setAttribute('aria-pressed',String(g.mode===key))
   const missed=points.filter(p=>outside(g.map(p))).length
   apply.disabled=missed>0
   status.classList.toggle('pe-warning',apply.disabled)
   const msg=missed?t('Клеток за рамкой · ','Spaces outside frame · ')+missed+t('. Расширьте кадр.','. Widen the crop.'):
    points.length?t('Путь поворачивается вместе с полем.','The path rotates with the board.'):help
   if(status.textContent!==msg)status.textContent=msg
   if(!frame)frame=requestAnimationFrame(paint)
  }
  function resize(){
   width=canvas.clientWidth;height=canvas.clientHeight
   const dpr=Math.min(2,window.devicePixelRatio||1)
   const w=Math.max(1,Math.round(width*dpr)),h=Math.max(1,Math.round(height*dpr))
   if(canvas.width!==w)canvas.width=w
   if(canvas.height!==h)canvas.height=h
   k=Math.max(.0001,Math.min((width-44)/g.baseW,(height-44)/g.baseH))
   refresh()
   // Resizing a canvas clears its backing store. Repaint within this
   // observer callback, before the next browser composite.
   cancelAnimationFrame(frame)
   paint()
  }
  const pointer=e=>{
   const r=canvas.getBoundingClientRect()
   return {x:(e.clientX-r.left-width/2)/k,y:(e.clientY-r.top-height/2)/k}
  }
  const handle=({x,y})=>corners.find(([a,b])=>Math.abs(x-g.cx-a*g.w/2)*k<=20&&Math.abs(y-g.cy-b*g.h/2)*k<=20)
  const middle=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,len:Math.max(.001,Math.hypot(a.x-b.x,a.y-b.y))})
  function begin(resizeAllowed){
   const [a,b]=touches.values()
   if(!a){gesture=null;canvas.style.cursor='';return}
   if(b){
    const m=middle(a,b)
    gesture={pinch:true,anchor:g.source(m.x,m.y),zoom:g.zoom,len:m.len}
    return
   }
   const h=resizeAllowed&&handle(a)
   if(h){
    const [sx,sy]=h
    gesture={sx,sy,fixed:{x:g.cx-sx*g.w/2,y:g.cy-sy*g.h/2},offset:{x:g.cx+sx*g.w/2-a.x,y:g.cy+sy*g.h/2-a.y}}
   }else{
    gesture={anchor:g.source(a.x,a.y)}
    canvas.style.cursor='grabbing'
   }
  }
  canvas.onpointerdown=e=>{
   if(e.button!==0||touches.size>=2)return
   canvas.focus({preventScroll:true})
   canvas.setPointerCapture(e.pointerId)
   touches.set(e.pointerId,pointer(e));begin(true)
  }
  canvas.onpointermove=e=>{
   const pt=pointer(e)
   if(!touches.has(e.pointerId)){
    if(!gesture){
     const h=handle(pt)
     canvas.style.cursor=h?h[0]===h[1]?'nwse-resize':'nesw-resize':'grab'
    }
    return
   }
   touches.set(e.pointerId,pt)
   if(gesture.pinch){
    const m=middle(...touches.values())
    g.magnify(gesture.zoom*m.len/gesture.len,m.x,m.y,gesture.anchor)
   }else if(gesture.fixed){
    const {sx,sy,fixed,offset}=gesture
    g.corner(fixed,sx,sy,pt.x+offset.x,pt.y+offset.y,58/k)
   }else g.place(gesture.anchor,pt.x,pt.y)
   refresh()
  }
  canvas.onlostpointercapture=canvas.onpointerup=canvas.onpointercancel=e=>{
   if(touches.delete(e.pointerId))begin(false)
  }
  canvas.addEventListener('wheel',e=>{
   e.preventDefault()
   const p=pointer(e)
   g.magnify(g.zoom*Math.exp(-e.deltaY*(e.deltaMode ? .04 : .002)),p.x,p.y)
   refresh()
  },{passive:false})
  zoom.oninput=()=>{g.magnify(Number(zoom.value)/100);refresh()}
  tilt.oninput=()=>{g.tilt=Number(tilt.value);g.update();refresh()}
  const observer=new ResizeObserver(resize)
  return new Promise(resolve=>{
   function finish(ok){
    if(closed)return
    closed=true;observer.disconnect();cancelAnimationFrame(frame)
    d.close();d.remove();resolve(ok)
   }
   d.onclose=()=>finish(false)
   d.oncancel=e=>{e.preventDefault();finish(false)}
   d.onkeydown=e=>{
    e.stopPropagation()
    if(e.target!==canvas)return
    const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}
    if(Object.hasOwn(keys,e.key)){
     const [a,b]=keys[e.key],distance=(e.shiftKey?16:3)/k
     g.place({x:g.x,y:g.y},g.cx+a*distance,g.cy+b*distance)
    }else if(['+','=','-'].includes(e.key))g.magnify(g.zoom+(e.key==='-'?-.1:.1))
    else return
    e.preventDefault();refresh()
   }
   d.onclick=e=>{
    const action=e.target.closest('button')?.dataset.pe
    if(!action)return
    if(action==='close'||action==='cancel')return finish(false)
    if(action==='apply')return finish(!apply.disabled)
    if(action==='reset')g.reset()
    else if(action==='left'||action==='right')g.turnBy(action==='left'?-1:1)
    else if(action==='in'||action==='out')g.magnify(g.zoom+(action==='in' ? .1 : -.1))
    else g.preset(action)
    resize()
   }
   document.body.append(d)
   d.showModal()
   observer.observe(canvas)
   resize()
   canvas.focus({preventScroll:true})
  })
 }
 if(typeof module!=='undefined'&&module.exports)module.exports={geometry}
 if(typeof window!=='undefined')window.PhotoEditor={
  card:(source,budget,options)=>open(source,{...options,card:true,encode:img=>DeckKit.encodePhoto(img,budget)}),
  board:(source,options)=>open(source,{...options,card:false})
 }
})()
