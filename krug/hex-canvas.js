'use strict'
// Odd-row, point-up hexes. World coordinates are measured in hex widths.
// The lattice is a repeating SVG. Only occupied, on-screen spaces need DOM.
;(()=>{
 const hexRise=Math.sqrt(3)/2,base=80
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
 const hexXY=({col,row})=>[col+(row&1)*.5,row*hexRise]
 const key=({row,col})=>col+','+row
 function nearestHex(x,y){
   const row=Math.round(y/hexRise)
   let best=Infinity,point
   for(let r=row-1;r<=row+1;r++){
     const off=(r&1)*.5,col=Math.round(x-off)
     const distance=(x-col-off)**2+(y-r*hexRise)**2
     if(distance<best){point={col,row:r};best=distance}
   }
   return point
 }
 window.createHexCanvas=function({root,t,board,tool,level,face,preview,begin,stamp,finish,pick,links,mini,background}){
   let square,rise,height,xy,nearest,overview
   let map,observer,frame,camera,drag,cursor,space=false
   const pointers=new Map()
   const width=()=>camera.px
   const zoomLabel=()=>Math.round(width()*100/base)+'%'
   const pos=(x,y)=>[map.clientWidth/2+(x-camera.x)*width(),map.clientHeight/2+(y-camera.y)*width()]
   const point=({x,y})=>nearest(camera.x+(x-map.clientWidth/2)/width(),camera.y+(y-map.clientHeight/2)/width())
   const mouse=e=>{const r=map.getBoundingClientRect();return {x:e.clientX-r.left,y:e.clientY-r.top}}
   const entries=()=>Object.entries(board().atlas.cells||{}).filter(([,c])=>(c.level||0)===level())
   const current=()=>map?.isConnected
   const at=c=>entries().find(([,v])=>v.col===c.col&&v.row===c.row)?.[0]
   function reset(){
     detach();camera=null
   }
   function detach(){
     cancelAnimationFrame(frame);frame=null
     observer?.disconnect();pointers.clear()
     cursor=drag=map=null;space=false
   }
   function fit(){
     if(!current())return
     let l=Infinity,r=-Infinity,u=Infinity,d=-Infinity
     for(const [,c] of entries()){
       const [x,y]=xy(c)
       l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);d=Math.max(d,y)
     }
     camera=r<l?{x:0,y:0,px:base}:{x:(l+r)/2,y:(u+d)/2,
      px:Math.max(.0000001,Math.min(base,(map.clientWidth-24)/(1+r-l),(map.clientHeight-24)/(height+d-u)))}
     cursor=null
     draw()
   }
   function zoom(factor,anchor,previous=anchor){
     const old=width(),min=base*.2
     const px=clamp(old*factor,old<min&&factor<=1?old:min,base*3)
     camera.x+=(previous.x-map.clientWidth/2)/old-(anchor.x-map.clientWidth/2)/px
     camera.y+=(previous.y-map.clientHeight/2)/old-(anchor.y-map.clientHeight/2)/px
     camera.px=px;cursor=null
     schedule()
   }
   function command(k){
     if(!current())return
     if(k==='fit')fit()
     else if(k==='resetZoom'){camera.px=base;draw()}
     else zoom(k==='in'?1.25:.8,{x:map.clientWidth/2,y:map.clientHeight/2})
   }
   function schedule(){
     frame??=requestAnimationFrame(()=>{frame=null;if(current())draw()})
   }
   function mark(){
     const el=map.querySelector('.hx-hover')
     el.hidden=!cursor||!!drag||tool()==='hand'||space||width()<16
     if(el.hidden)return
     const [x,y]=pos(...xy(cursor))
     el.style.left=x+'px';el.style.top=y+'px'
   }
   function draw(){
     const W=map.clientWidth,H=map.clientHeight,w=width(),h=w*height
     const [x,y]=pos(0,0),b=board()
     map.style.setProperty('--hx-w',w+'px')
     map.style.setProperty('--hx-h',h+'px')
     map.classList.toggle('hx-overview',w<16)
     const grid=map.querySelector('pattern')
     grid.setAttribute('x',(x-w/2)%w)
     grid.setAttribute('y',(y-h/2)%(2*rise*w))
     grid.setAttribute('width',w)
     grid.setAttribute('height',2*rise*w)
     grid.firstElementChild.setAttribute('d',square?'M0 0 H'+w+' V'+h*2+' H0 Z M0 '+h+' H'+w:'M0 '+h/4+' L'+w/2+' 0 '+w+' '+h/4+' V'+h*.75+' L'+w/2+' '+h+' 0 '+h*.75+' V'+h/4+' M'+w/2+' '+h+' v'+h/2)
     const bg=map.querySelector('.be-bg')
     if(bg)Object.assign(bg.style,{left:x-w/2+'px',top:y-h/2+'px',width:(square?b.w:b.w+.5)*w+'px',height:(square?b.h:.75*b.h+.25)*h+'px'})
     const cells=entries(),html=[]
     for(const [id,c] of cells){
       const [left,top]=pos(...xy(c))
       if(left<-w||left>W+w||top<-h||top>H+h)continue
       html.push('<div class="be-slot" style="left:'+left+'px;top:'+top+'px">'+face(+id)+'</div>')
     }
     const layer=map.querySelector('.hx-layer')
     const focus=layer.contains(document.activeElement)?document.activeElement.dataset.beCell:null
     layer.innerHTML=html.join('')+links(id=>{
       const c=b.atlas.cells[id]
       return c&&(c.level||0)===level()?pos(...xy(c)):null
     },w)
     const nav=map.nextElementSibling
     if(nav)drawMini(nav,cells,W,H)
     if(focus)(layer.querySelector('[data-be-cell="'+focus+'"]')||map).focus({preventScroll:true})
     const hint=map.querySelector('.hx-empty')
     hint.hidden=!!cells.length||!!drag
     const bar=map.closest('.be-work')
     bar.querySelector('[data-be=resetZoom] span').textContent=w<.8?'<1%':zoomLabel()
     bar.querySelector('[data-be=out]').disabled=w<=16
     bar.querySelector('[data-be=in]').disabled=w>=base*3
     bar.querySelector('.hx-count b').textContent=cells.length
     mark()
   }
   // The overview uses world coordinates so panning works even after leaving the map.
   function drawMini(nav,cells,W,H){
     nav.hidden=!cells.length
     if(nav.hidden)return
     const ctx=nav.getContext('2d'),w=nav.width,h=nav.height
     let l=Infinity,r=-Infinity,u=Infinity,d=-Infinity
     const dots=cells.map(([id,c])=>{
       const [x,y]=xy(c)
       l=Math.min(l,x);r=Math.max(r,x);u=Math.min(u,y);d=Math.max(d,y)
       return {x,y,id:+id,c}
     })
     const scale=Math.min((w-16)/(1+r-l),(h-16)/(height+d-u)),size=Math.max(3,scale*.9)
     const ox=(w-(r+l)*scale)/2,oy=(h-(u+d)*scale)/2
     overview={ox,oy,scale}
     ctx.clearRect(0,0,w,h)
     for(const {x,y,id,c} of dots){
       ctx.fillStyle=id===board().atlas.start?'#ffcd54':c.blocked?'#c36161':c.terrain==='water'?'#419bdd':c.terrain==='goal'?'#f5699d':'#65ad90'
       ctx.fillRect(x*scale+ox-size/2,y*scale+oy-size/2,size,size)
     }
     ctx.strokeStyle=getComputedStyle(nav).color
     ctx.lineWidth=4
     const rw=W/width()*scale,rh=H/width()*scale
     ctx.strokeRect(ox+camera.x*scale-rw/2,oy+camera.y*scale-rh/2,rw,rh)
   }
   function locate(id){
     const c=board().atlas.cells[id]
     if(!current()||!c)return
     ;[camera.x,camera.y]=xy(c)
     camera.px=Math.max(base,camera.px)
     cursor=null;draw()
   }
   function markup(){
     const b=board(),photo=background()&&Atlas.background(b.atlas.background)
     return '<div class="be-view hx-view" data-tool="'+tool()+'"><div class="be-map hx-map'+(b.kind==='hex'?' be-hex':' be-square')+(photo?' be-photo':'')+'" tabindex="0" role="group" aria-label="'+
       t('Полотно. Стрелки перемещают курсор, Enter применяет инструмент.','Canvas. Use arrow keys to move and Enter to apply your tool.')+'">'+
       (photo?'<img class="be-bg" alt="" draggable="false" src="'+b.atlas.background+'">':'')+
       '<svg class="hx-grid" width="100%" height="100%" aria-hidden="true"><defs><pattern id="hx-paper" patternUnits="userSpaceOnUse"><path fill="none" stroke="currentColor"/></pattern></defs><rect width="100%" height="100%" fill="url(#hx-paper)"/></svg>'+
       '<div class="hx-layer"></div><div class="hx-hover" hidden aria-hidden="true">'+preview()+'</div>'+
       '<span class="hx-empty" hidden>'+t('Нажмите на любую клетку, чтобы начать','Select any space to begin')+'</span></div>'+
       (mini()?'<canvas class="hx-mini" width="300" height="176" aria-hidden="true"></canvas>':'')+'</div>'
   }
   function moveCamera(dx,dy){
     camera.x=clamp(camera.x-dx/width(),-1e8,1e8)
     camera.y=clamp(camera.y-dy/width(),-1e8*rise,1e8*rise)
     schedule()
   }
   function pinch(){
     const [a,b]=pointers.values()
     return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
   }
   function stroke(p){
     const d=drag
     if(d.kind==='fill'&&d.started)return
     const c=point(p),last=d.last
     if(last&&key(c)===key(last))return
     if(!d.started){d.started=true;begin()}
     // Interpolate across rapid pointer movement so the path stays connected.
     const [x,y]=xy(last||c),[ex,ey]=xy(c)
     const steps=Math.max(1,Math.ceil(Math.hypot(ex-x,ey-y)*2))
     for(let i=1;i<=steps;i++){
       const v=nearest(x+(ex-x)*i/steps,y+(ey-y)*i/steps)
       if(!d.last||key(v)!==key(d.last)){
         d.last=v
         if(stamp(v,d.obj))d.changed=true
       }
     }
     schedule()
   }
   function down(e){
     if(e.button!==0&&e.button!==1||pointers.size>=2)return
     e.preventDefault()
     map.focus({preventScroll:true})
     map.setPointerCapture(e.pointerId)
     const p=mouse(e)
     pointers.set(e.pointerId,p)
     cursor=null
     if(pointers.size===2){
       drag.kind='pinch'
       drag.pinch=pinch()
     }else{
       const obj=e.target.closest('[data-be-obj]')?.dataset.beObj
       const kind=e.button===1||space?'hand':width()<16?'overview':tool()==='select'&&obj!=null?'object':tool()
       drag={kind,obj:kind==='object'?obj:undefined,start:p,prev:p}
       if(e.pointerType!=='touch'&&['brush','fill','erase'].includes(kind))stroke(p)
     }
     map.classList.toggle('hx-grab',drag.kind==='hand')
     mark()
   }
   function move(e){
     const p=mouse(e)
     if(!pointers.has(e.pointerId)){
       if(!drag&&e.pointerType!=='touch'){cursor=point(p);mark()}
       return
     }
     pointers.set(e.pointerId,p)
     const d=drag
     if(d.kind==='pinch'){
       if(pointers.size===2){
         const q=pinch()
         zoom(q.d/d.pinch.d,q,d.pinch);d.pinch=q
       }
       return
     }
     if(!d.moved&&Math.hypot(p.x-d.start.x,p.y-d.start.y)<4)return
     d.moved=true
     if(['hand','select','overview'].includes(d.kind)){
       map.classList.add('hx-grab')
       moveCamera(p.x-d.prev.x,p.y-d.prev.y)
     }else{
       if(!d.started&&d.kind!=='object')stroke(d.start)
       stroke(p)
     }
     d.prev=p
   }
   function up(e){
     if(!pointers.delete(e.pointerId)||pointers.size)return
     const d=drag,c=point(d.start)
     if(e.type==='pointerup'){
       if(['brush','erase','fill'].includes(d.kind))stroke(mouse(e))
       if(!d.moved&&d.kind==='overview'){
         const [x,y]=xy(c)
         camera={x,y,px:base}
       }
     }
     drag=null
     map.classList.remove('hx-grab')
     if(d.changed)return finish()
     if(e.type==='pointerup'&&!d.moved&&['select','object'].includes(d.kind))pick(+at(c)||0,c)
     if(current())draw()
   }
   function keydown(e){
     const dir={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key]
     if(drag||e.ctrlKey||e.metaKey||e.altKey)return
     if(dir){
       cursor??=nearest(camera.x,camera.y)
       cursor.col+=dir[0];cursor.row+=dir[1]
       const [x,y]=pos(...xy(cursor))
       if(tool()==='hand'||x<width()/2||y<width()/2||x>map.clientWidth-width()/2||y>map.clientHeight-width()/2){
         ;[camera.x,camera.y]=xy(cursor);draw()
       }
       map.focus({preventScroll:true});mark()
     }else if(e.key==='Home')fit()
     else if(['+','=','-'].includes(e.key))command(e.key==='-'?'out':'in')
     else if(e.key===' '&&e.target===map){space=true;map.classList.add('hx-hand');mark()}
     else if(e.key==='Enter'||e.key===' '){
       const id=+e.target.dataset.beCell,c=board().atlas.cells?.[id]||cursor||nearest(camera.x,camera.y)
       if(tool()==='select')pick(id||+at(c)||0,c)
       else if(tool()!=='hand'&&width()>=16){
         begin()
         if(stamp(c)){
           finish()
           if(current()){cursor=c;map.focus({preventScroll:true});mark()}
         }
       }
     }else return
     e.preventDefault();e.stopPropagation()
   }
   root.addEventListener('keydown',e=>{
     if(e.key!==' '||!current()||e.defaultPrevented||!map.matches(':hover')||
        e.target.closest('input,select,textarea,[contenteditable]')||e.ctrlKey||e.altKey||e.metaKey)return
     e.preventDefault();map.focus({preventScroll:true});space=true;map.classList.add('hx-hand');mark()
   })
   function mount(){
     detach()
     map=root.querySelector('.hx-map')
     if(!map)return
     square=board().kind==='square'
     rise=square?1:hexRise;height=1/rise
     xy=square?c=>[c.col,c.row]:hexXY
     nearest=square?(x,y)=>({col:Math.round(x),row:Math.round(y)}):nearestHex
     const nav=map.nextElementSibling
     if(nav)nav.addEventListener('pointerdown',e=>{
       if(!overview||drag||e.button!==0)return
       const rect=nav.getBoundingClientRect(),{ox,oy,scale}=overview
       camera.x=((e.clientX-rect.left)*nav.width/rect.width-ox)/scale
       camera.y=((e.clientY-rect.top)*nav.height/rect.height-oy)/scale
       camera.px=Math.max(camera.px,base*.5);cursor=null;draw()
     })
     if(!camera)fit()
     else draw()
     const el=map
     observer=new ResizeObserver(()=>{if(el===map&&current())schedule()})
     observer.observe(map)
     map.addEventListener('keydown',keydown)
     // Keyboard activation and assistive technologies can issue a click
     // without a pointer event. Ordinary pointer clicks are handled above.
     map.addEventListener('click',e=>{
       const id=+e.target.closest('[data-be-cell]')?.dataset.beCell
       if(e.detail||!id)return
       if(tool()==='select')pick(id,board().atlas.cells[id])
       else if(tool()!=='hand'){begin();if(stamp(board().atlas.cells[id]))finish()}
     })
     const relax=()=>{space=false;el.classList.remove('hx-hand')}
     map.addEventListener('keyup',e=>{if(e.key===' ')relax()})
     map.addEventListener('blur',relax)
     map.addEventListener('pointerdown',down)
     map.addEventListener('pointermove',move)
     for(const type of ['pointerup','pointercancel','lostpointercapture'])map.addEventListener(type,up)
     map.addEventListener('pointerleave',()=>{if(current()){cursor=null;mark()}})
     map.addEventListener('wheel',e=>{
       if(e.ctrlKey||e.metaKey)return
       e.preventDefault()
       if(drag)return
       zoom(Math.exp(clamp(-e.deltaY*(e.deltaMode ? .04 : .0018),-.4,.4)),mouse(e))
     },{passive:false})
   }
   return {markup,mount,reset,command,draw,locate}
 }
})()
