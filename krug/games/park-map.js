'use strict'
// Keep the local camera separate from the game snapshot. Repainting an
// unchanged turn must neither move the camera nor replay the last move.
;(()=>{
 const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n))
 let previous,release
 window.mountPark=(v,session,t)=>{
  release?.()
  release=null
  if(!v?.node?.track)return
  const root=document.querySelector('.festival-field')
  if(!root)return
  const box=root.querySelector('.party-track'),svg=box.firstElementChild
  const control=name=>root.querySelector('[data-park="'+name+'"]')
  const pct=root.querySelector('.park-percent'),dialog=root.querySelector('dialog')
  const here=Number(control('current').dataset.at)
  const spot=at=>{
   const p=svg.querySelector('[data-stop="'+at+'"]').transform.baseVal[0].matrix
   return {x:p.e,y:p.f}
  }
  const key=v.node.track.finish||20
  const same=previous&&previous.session===session&&previous.key===key&&previous.step<=v.step
  const repeat=same&&previous.step===v.step&&previous.turn===v.turn
  const view={session,key,step:v.step,turn:v.turn,zoom:same?previous.zoom:null,
   center:repeat?previous.center:spot(here)}
  previous=view
  let width,height,fit,scale,dx,dy,frame
  const axis=(size,world,offset)=>world<=size?(size-world)/2:clamp(offset,size-world,0)
  function draw(){
   scale=view.zoom*fit
   const w=700*scale,h=790*scale
   dx=axis(width,w,width/2-view.center.x*scale)
   dy=axis(height,h,height/2-view.center.y*scale)
   svg.style.width=w+'px'
   svg.style.height=h+'px'
   svg.style.transform='translate('+dx+'px,'+dy+'px)'
   const label=Math.round(view.zoom*100)+'%'
   if(pct.textContent!==label){
    pct.textContent=label
    control('out').disabled=view.zoom<=1
    control('in').disabled=view.zoom>=4
   }
  }
  const normalZoom=()=>clamp(Math.max(.97,width/700,height/790)/fit,1.22,3.5)
  function fitBox(){
   width=box.clientWidth
   height=box.clientHeight
   if(!width||!height)return
   fit=Math.min(width/700,height/790)
   view.zoom??=normalZoom()
   draw()
  }
  fitBox()
  const observer=new ResizeObserver(fitBox)
  observer.observe(box)
  const motion=svg.querySelector('animateMotion')
  const arrive=()=>{
   cancelAnimationFrame(frame)
   motion?.parentNode?.remove()
   svg.querySelector('[data-waiting]')?.remove()
   svg.querySelector('[data-arrive]')?.removeAttribute('data-arrive')
  }
  release=()=>{observer.disconnect();cancelAnimationFrame(frame)}
  if(motion){
   if(!same||repeat||document.documentElement.classList.contains('still'))arrive()
   else{
    // Follow the same curved motion as the piece, including the bonus stretch.
    const dest=spot(here)
    const bonus=svg.querySelector('[data-salute]')
    if(bonus){
     // Pause on the actual trigger, not at an arbitrary fraction of the turn.
     const pause=.36,duration=parseFloat(motion.getAttribute('dur')),total=duration+pause
     const fraction=1-bonus.getTotalLength()/svg.querySelector('[data-journey]').getTotalLength()
     const time=fraction*duration
     motion.setAttribute('calcMode','linear')
     motion.setAttribute('dur',total+'s')
     motion.setAttribute('keyPoints',[0,fraction,fraction,1].join(';'))
     motion.setAttribute('keyTimes',[0,time/total,(time+pause)/total,1].join(';'))
    }
    const follow=()=>{
     const pos=motion.parentNode.getCTM()
     const ratio=svg.getCTM().a
     view.center={x:pos.e/ratio,y:pos.f/ratio}
     draw()
     frame=requestAnimationFrame(follow)
    }
    motion.addEventListener('endEvent',()=>{arrive();view.center=dest;draw()},{once:true})
    motion.beginElement()
    follow()
   }
  }
  function focus(at){
   arrive()
   view.center=spot(at)
   view.zoom=Math.max(view.zoom,normalZoom())
   draw()
  }
  const world=(x,y)=>({x:(x-dx)/scale,y:(y-dy)/scale})
  function zoomTo(zoom,anchor,x=width/2,y=height/2){
   arrive()
   view.zoom=clamp(zoom,1,4)
   const z=view.zoom*fit
   view.center={x:anchor.x+(width/2-x)/z,y:anchor.y+(height/2-y)/z}
   draw()
  }
  function change(factor){
   zoomTo(view.zoom*factor,view.zoom===1?spot(here):world(width/2,height/2))
  }
  control('current').onclick=()=>focus(here)
  control('out').onclick=()=>change(1/1.3)
  control('in').onclick=()=>change(1.3)
  control('fit').onclick=()=>view.zoom===1?focus(here):zoomTo(1,spot(here))
  function roster(at){
   const rows=[...dialog.querySelectorAll('[data-at]')]
   const label=at==null?t('Все команды','All teams'):at==='0'?t('Старт','Start'):t('Клетка ','Space ')+at
   for(const row of rows)row.hidden=at!=null&&row.dataset.at!==at
   dialog.querySelector('h2').textContent=label+' · '+rows.filter(row=>!row.hidden).length
   dialog.showModal()
  }
  control('teams').onclick=()=>roster()
  control('close').onclick=()=>dialog.close()
  dialog.onclick=ev=>{
   const row=ev.target.closest('[data-at]')
   if(row){dialog.close();focus(row.dataset.at)}
   else if(ev.target===dialog)dialog.close()
  }
  box.onkeydown=ev=>{
   const pin=ev.target.closest('[data-pin]')
   if(pin&&(ev.key==='Enter'||ev.key===' '))roster(pin.dataset.pin)
   else if(ev.key==='+'||ev.key==='=')change(1.3)
   else if(ev.key==='-')change(1/1.3)
   else if(ev.key==='0')zoomTo(1,spot(here))
   else if(ev.key==='Home')focus(here)
   else{
    const dir={ArrowUp:[0,-72],ArrowDown:[0,72],ArrowLeft:[-72,0],ArrowRight:[72,0]}[ev.key]
    if(!dir)return
    zoomTo(view.zoom,world(width/2+dir[0],height/2+dir[1]))
   }
   ev.preventDefault()
  }
  const pointers=new Map()
  let gesture,dragged=false
  const local=e=>{
   const r=box.getBoundingClientRect()
   return {x:e.clientX-r.left,y:e.clientY-r.top}
  }
  function measure(){
   const [a,b=a]=pointers.values()
   return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,len:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
  }
  function start(){
   const m=measure()
   gesture={...m,anchor:world(m.x,m.y),zoom:view.zoom}
  }
  box.onpointerdown=e=>{
   if(e.button!==0||pointers.size>=2)return
   if(!pointers.size)dragged=false
   pointers.set(e.pointerId,local(e))
   start()
   if(pointers.size===2)dragged=true
  }
  box.onpointermove=e=>{
   if(!pointers.has(e.pointerId))return
   pointers.set(e.pointerId,local(e))
   const m=measure()
   if(!dragged&&Math.hypot(m.x-gesture.x,m.y-gesture.y)<5)return
   dragged=true
   if(!box.hasPointerCapture(e.pointerId))box.setPointerCapture(e.pointerId)
   zoomTo(gesture.zoom*m.len/gesture.len,gesture.anchor,m.x,m.y)
  }
  box.onfocusin=e=>{
   const pin=e.target.closest('[data-pin]')
   if(pin&&pin.matches(':focus-visible')){view.center=spot(pin.dataset.pin);draw()}
  }
  box.onpointerup=box.onpointercancel=e=>{
   if(pointers.delete(e.pointerId)&&pointers.size)start()
  }
  box.onlostpointercapture=e=>{if(e.target===box)box.onpointerup(e)}
  box.onpointerleave=e=>{
   if(!box.hasPointerCapture(e.pointerId))box.onpointerup(e)
  }
  box.onclick=e=>{
   const pin=e.target.closest('[data-pin]')
   if(pin&&!dragged)roster(pin.dataset.pin)
  }
  box.onwheel=e=>{
   if(!e.ctrlKey&&!e.metaKey)return
   e.preventDefault()
   const {x,y}=local(e)
   zoomTo(view.zoom*Math.exp(-e.deltaY*.006),world(x,y),x,y)
  }
 }
})()
