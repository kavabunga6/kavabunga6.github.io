'use strict'
// A public board. Only the server determines the dice, events and destinations.
;(()=>{
 const colors=['#ffaf45','#71e2ce','#c1a6ff','#ff94a0','#9ecdff','#e7ed78','#f999dd','#7cec94','#ddc797','#74deff','#ff9874','#d2d7f0']
 const pawn='<svg class="rp-pawn" aria-hidden="true" viewBox="0 0 24 28"><ellipse cx="12" cy="24" rx="11" ry="3" fill="#17112d" opacity=".22"/><path d="M7.5 12q-1 6-4 9c-2 2 0 4 8.5 4s10.5-2 8.5-4q-3-3-4-9a7 7 0 1 0-9 0Z" fill="var(--pawn)" stroke="#332545" stroke-width="1.5"/><path d="M8 13q4 2 8 0l1 2q-5 2-10 0M3 22q9 2 18 0c-1 4-17 4-18 0" fill="#371132" opacity=".25"/><circle cx="10" cy="6" r="2" fill="#fff" opacity=".8"/></svg>'
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
 const plus=n=>n>0?'+'+n:String(n)
 function die(value,sides){
  if(sides!==6)return '<span class="rp-die">'+value+'</span>'
  const pips=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][value-1]
  return '<span class="rp-die" aria-label="'+value+'">'+pips.map(i=>'<i style="grid-area:'+Math.ceil(i/3)+'/'+((i-1)%3+1)+'"></i>').join('')+'</span>'
 }
 function turnPanel(v,u){
  const {t,esc:e,id,players,shared,data,icon}=u
  const p=players.find(p=>p.id===v.turn),name=id=>e(players.find(p=>p.id===id)?.name)
  const auto=p.bot||u.standIns?.some(s=>s.id===v.turn&&s.active)
  const mine=(shared||id===v.turn)&&!auto,rolling=v.phase==='roll',last=v.last
  const moment=v.done?t('Финиш','Finish'):rolling?t('Бросок','Roll'):t('Результат хода','Roll result')
  const count=v.count+'d'+v.dice,total=last?.dice.reduce((a,b)=>a+b,0)
  const path=last?.over?t('Перебор · клетка ','Overshot · space ')+(last.from+1):
   last?[last.from+1,last.landed+1,...(last.landed===last.to?[]:[last.to+1])].join(' → '):''
  let message='',button=''
  if(rolling){
   const left=v.board.points.length-1-v.positions[v.turn]
   if(v.finishRule==='exact'&&left<=v.count*v.dice)message+='<p class="rp-note">'+
    t('До финиша нужно ровно ','Exact roll needed · ')+left+'</p>'
   if(v.skipped.length)message+='<p class="rp-note">'+t('Пропуск хода · ','Skipped · ')+v.skipped.map(name).join(', ')+'</p>'
   if(last)message+='<p class="rp-note">'+t('Прошлый ход · ','Last turn · ')+name(last.id)+'<br>'+t('Выпало ','Roll ')+total+' · '+path+'</p>'
  }else if(last){
   const event=last.event
   message='<div class="rp-roll"><div class="rp-dice" aria-hidden="true">'+last.dice.map(x=>die(x,v.dice)).join('')+'</div><div><strong>'+t('Выпало ','Roll ')+total+'</strong><span>'+(last.over?'':t('Клетки ','Spaces '))+path+'</span></div></div>'
   if(last.over)message+='<p class="rp-note">'+t('Фишка остаётся на месте. Нужно ровно ','Stay in place. Exact roll needed · ')+(v.board.points.length-1-last.from)+'.</p>'
   else if(event){
    const summary={skip:t('Пропуск следующего хода','Skip the next turn'),again:t('Ещё один бросок','Roll again'),score:t('Очки · ','Points · ')+plus(event.amount),
     move:t('Перемещение · ','Move · ')+plus(last.to-last.landed),text:t('Клетка ','Space ')+(last.landed+1)}
    message+='<div class="rp-event"><strong>'+summary[event.kind]+'</strong>'+(event.text?'<p>'+e(event.text)+'</p>':'')+'</div>'
   }else if(!v.done)message+='<p class="rp-note">'+t('Если на поле есть задание, выполните его за столом.','Follow any instructions on your physical board.')+'</p>'
  }
  if(!v.done){
   const roll=t(v.count===1?'Бросить кубик':'Бросить кубики',v.count===1?'Roll die':'Roll dice')
   const again=v.nextTurn===v.turn||last?.event?.kind==='again'||players.length===1
   const next=again?t('Следующий бросок','Next roll'):t('Передать ход','End turn')
   const canSkip=!rolling&&auto&&v.clip&&(u.host||shared)
   button=canSkip?'<button type="button" class="btn primary rp-action" data-go="finishBotClip:'+v.step+'">'+t('Продолжить','Continue')+icon('arrow')+'</button>':
    '<button type="button" class="btn '+(mine?'primary rp-action" '+data({type:rolling?'roll':'next',step:v.step}):'rp-wait" disabled')+'>'+
    (rolling?icon('dice')+roll:next+icon('arrow'))+'</button>'
  }
  if(v.done)button='<button type="button" class="btn primary rp-action" data-rp-open aria-haspopup="dialog" aria-controls="rp-results">'+icon('flag')+t('Итоги партии','Game results')+'</button>'
  const details=message+(v.hostOnly?'<small>'+t('Только у ведущего','Host device only')+'</small>':'')+(v.hasClips?RouteClips.controls(v.clip,u):'')
  return '<section class="panel rp-turn" aria-live="polite" aria-atomic="true">'+
   (v.done?'':'<span class="turn-announce">'+t('Ходит ','To play · ')+name(v.turn)+'</span>')+
   '<div class="rp-who" style="--pawn:'+colors[players.indexOf(p)]+'">'+pawn+'<small>'+moment+'</small><b>'+count+'</b></div>'+
   (details?'<div class="rp-details">'+details+'</div>':'')+button+'</section>'
 }
 function results({v,players,id},ui,actions,shared,state,prize,heading,title){
  const {t,esc:e,icon}=ui
  const sorted=players.slice().sort((a,b)=>v.positions[b.id]-v.positions[a.id])
  let rank=0
  const rows=sorted.map((p,i)=>{
   const at=v.positions[p.id],win=v.winners.includes(p.id)
   if(!i||at!==v.positions[sorted[i-1].id])rank=i+1
   const me=p.id===id&&!shared?'<span class="rp-self">'+t(' · вы',' · you')+'</span>':''
   return '<tr'+(win?' class="rp-winner"':'')+'><td>'+rank+'</td><th scope="row"><div>'+PlaySurface.avatar(p)+
    '<span><bdi>'+e(p.name)+'</bdi>'+me+'</span></div></th><td>'+e(at+1)+'</td>'+
    (v.rolls?'<td>'+e(v.rolls[p.id])+'</td>':'')+'<td>'+e(v.scores[p.id])+'</td></tr>'
  }).join('')
  const close=t('К полю','View board')
  const board='<button type="button" class="btn" data-rp-close>'+icon('grid')+close+'</button>'
  const labels=[t('Место','Rank'),t('Игрок','Player'),t('Клетка','Space'),...(v.rolls?[t('Броски','Rolls')]:[]),t('Очки','Points')]
  return '<dialog id="rp-results" aria-labelledby="rp-heading" aria-describedby="rp-champion" data-outcome="'+state+'">'+
   '<header class="pt-final">'+prize+'<div><h1 id="rp-heading" tabindex="-1" autofocus>'+heading+'</h1><span id="rp-champion">'+title+'</span></div>'+
    '<button type="button" class="btn round" data-rp-close title="'+close+'" aria-label="'+close+'">'+icon('close')+'</button></header>'+
   '<div class="rp-summary" tabindex="0"><p class="pm-route">'+icon('flag')+t('Побеждает тот, кто первым дошёл до финиша. Очки — дополнительный результат.','First to the finish wins. Points are a separate tally.')+'</p>'+
   '<table aria-label="'+t('Итоги партии','Game results')+'"><thead><tr>'+labels.map((l,i)=>'<th scope="col"'+(i?'':' aria-label="'+l+'"')+'>'+(i?l:'#')+'</th>').join('')+
   '</tr></thead><tbody>'+rows+'</tbody></table></div><footer class="pt-final-actions">'+
   (ui.host?'':board)+actions+'</footer></dialog>'
 }
 window.routeResults=results
 window.renderRoute=(v,u)=>{
  const {t,esc:e,icon,players}=u,{points}=v.board
  const length=points.length,groups=new Map(),scored=Object.values(v.scores).some(n=>n!==0)
  const rows=players.map((p,i)=>{
   const at=v.positions[p.id],active=v.turn===p.id,name=e(p.name),style='style="--pawn:'+colors[i]+'"'
   const progress=at===0?t('Старт','Start'):at===length-1?t('Финиш','Finish'):t('Клетка ','Space ')+(at+1)
   const position=scored?'<span class="rp-full">'+progress+'</span><span class="rp-number">'+t('№','#')+(at+1)+'</span>':progress
   const status=[position,scored?v.scores[p.id]+t(' очк.',' pts'):'',v.skips[p.id]?t('Пропуск','Skip'):''].filter(Boolean).join(' · ')
   if(!groups.has(at))groups.set(at,[])
   groups.get(at).push('<span class="rp-piece'+(active?' is-active':'')+'" data-piece="'+i+'" '+style+' title="'+name+'">'+pawn+'<bdi>'+name+'</bdi></span>')
   return '<button type="button" class="rp-seat'+(active&&!v.done?' is-active turn-current" aria-current="true':'')+'" data-seat="'+i+'" '+style+' title="'+t('Показать фишку','Find piece')+' · '+name+'">'+pawn+'<span><bdi>'+name+'</bdi><small>'+status+'</small></span></button>'
  }).join('')
  const tokens=Array.from(groups,([at,pieces])=>'<div class="rp-group" data-space="'+at+'" style="--cols:'+Math.ceil(pieces.length/4)+';--wide:'+(pieces.length===4?2:Math.min(3,pieces.length))+'">'+pieces.join('')+'</div>').join('')
  const line=points.map(({x,y})=>1000*x+','+1000*y).join(' ')
  const dots=points.map(({x,y},i)=>'<span class="rp-dot'+(i===0?' rp-start':i===length-1?' rp-end':'')+'" style="left:'+(100*x)+'%;top:'+(100*y)+'%">'+(i===length-1?icon('flag'):i+1)+'</span>').join('')
  const tool=(key,label,glyph)=>'<button type="button" data-map="'+key+'" title="'+label+'" aria-label="'+label+'">'+icon(glyph)+'</button>'
  const tools=tool('path',t('Показать или скрыть маршрут','Show or hide route'),'nodes')+
   tool('labels',t('Показать или скрыть подписи фишек','Show or hide player labels'),'users')+tool('out',t('Отдалить','Zoom out'),'minus')+
   tool('fit',t('Всё поле','Fit board'),'frame')+tool('in',t('Приблизить','Zoom in'),'plus')
  return '<div class="rp-game"><section class="rp-field" style="--aspect:'+(v.board.w/v.board.h)+'">'+
   '<div class="rp-viewport" tabindex="0" role="region" aria-label="'+t('Игровое поле','Game board')+'"><div class="rp-plane">'+
    '<div class="rp-sheet" aria-hidden="true"><img draggable="false" alt="" src="'+e(window.routeImage(v.board))+'">'+
     '<svg class="rp-route" viewBox="0 0 1000 1000" preserveAspectRatio="none"><polyline points="'+line+'"/><polyline points="'+line+'"/></svg>'+dots+'</div>'+
    '<svg class="rp-wires" aria-hidden="true"></svg>'+tokens+'</div></div>'+
   '<div class="rp-tools"><strong>'+icon('flag')+t('Финиш · ','Finish · ')+length+'</strong><div>'+tools+'</div></div></section>'+
   turnPanel(v,u)+'<section class="panel rp-roster" aria-label="'+t('Игроки','Players')+'"><h3>'+t('Игроки','Players')+'<small>'+players.length+'</small></h3><div>'+rows+'</div></section></div>'
 }
 // The image, path, pins and animation use the same normalized coordinates.
 // Group labels on a shared space and find room around occupied cells.
 function place(groups,points,width,height,wires){
  const used=[]
  const rects=groups.map(el=>({el,w:el.offsetWidth,h:el.offsetHeight,at:points[+el.dataset.space]}))
  rects.sort((a,b)=>b.w*b.h-a.w*a.h)
  let lines=''
  for(const {el,w,h,at} of rects){
   const a=at.x,b=at.y
   let best=Infinity,left=0,top=0
   function tryAt(l,t){
    const x=clamp(l,3,width-w-3),y=clamp(t,3,height-h-3)
    const dx=Math.abs(a-x-w/2)-w/2,dy=Math.abs(b-y-h/2)-h/2
    let cost=Math.hypot(Math.max(dx,0),Math.max(dy,0))+.2*Math.abs(a-x-w/2)
    if(dx<8&&dy<8)cost+=1600
    for(const r of used)if(x<r.x+r.w+3&&x+w+3>r.x&&y<r.y+r.h+3&&y+h+3>r.y)cost+=10000
    if(cost>=best)return
    for(const p of points)if(p.x>=x-7&&p.x<=x+w+7&&p.y>=y-7&&p.y<=y+h+7)cost+=12
    if(cost<best){best=cost;left=x;top=y}
   }
   for(const k of [.5,.1,.9]){
    tryAt(a-w*k,b-h-14);tryAt(a-w*k,b+14)
    tryAt(a-w-14,b-h*k);tryAt(a+14,b-h*k)
    if(width<520){tryAt(a-w*k,4);tryAt(a-w*k,height-h-4)}
   }
   if(best>=10000)for(let y=3;y<=height-h;y+=Math.min(h+4,20))for(let x=3;x<=width-w;x+=Math.min(w+4,32))tryAt(x,y)
   used.push({x:left,y:top,w,h})
   el.style.transform='translate('+left+'px,'+top+'px)'
   const x2=clamp(a,left+8,left+w-8),y2=clamp(b,top+8,top+h-8)
   const active=el.querySelector('.is-active')||el.firstElementChild
   const c=active.style.getPropertyValue('--pawn')
   const path='<path d="M'+a+' '+b+'L'+x2+' '+y2+'"'
   lines+='<g>'+path+' stroke="#211938" stroke-width="4"/>'+path+' stroke="'+c+'" stroke-width="2"/></g><circle cx="'+a+'" cy="'+b+'" r="7" stroke="#211938" stroke-width="2" fill="'+c+'"/>'
  }
  wires.innerHTML=lines
 }
 // Keep the landing cue in sync with the first leg of the token animation.
 function travel(last){
  const first=last.landed-last.from
  const hops=first+(last.landed===last.to?0:2+Math.abs(last.landed-last.to))
  const duration=Math.min(1750,hops*195+130)
  return {duration,delay:hops?Math.round(duration*first/hops):0}
 }
 window.routeBotDelay=s=>{
   if(s.state.phase!=='landed')return 850
   const last=s.state.last,key=!last.over&&s.pack.board.points[last.landed].clip
   const c=key&&s.pack.clips?.[key]
   return c?Math.max(2400,travel(last).delay+1000*RouteClips.duration(c)+250):2400
 }
 const reduce=()=>document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches
 let lastView=null,observer
 window.mountRoute=(v,session,t)=>{
  const game=document.querySelector('.rp-game')
  if(!game)return
  observer?.disconnect()
  const $=q=>game.querySelector(q),all=q=>[...game.querySelectorAll(q)]
  const box=$('.rp-viewport'),plane=$('.rp-plane'),sheet=$('.rp-sheet'),groups=all('.rp-group'),dots=all('.rp-dot')
  const {board,positions,turn,last}=v,here=positions[turn]
  const pointsKey=JSON.stringify(board.points)
  const same=lastView&&lastView.session===session&&lastView.image===board.image&&lastView.points===pointsKey&&v.step>=lastView.step
  const changed=same&&v.step>lastView.step
  const landed=changed&&last&&v.phase!=='roll'
  const moving=landed&&!last.over&&!reduce()&&[last.from,last.landed,last.to].every(i=>Number.isInteger(i)&&i>=0&&i<board.points.length)
  const view={session,zoom:same?lastView.zoom:1,hide:same&&lastView.hide,compact:same&&lastView.compact,step:v.step,image:board.image,points:pointsKey}
  if(changed&&v.phase==='roll'&&lastView.revealed)game.scrollIntoView({block:'start',behavior:'instant'})
  // Bind playback to a single actual roll, never initial load, restore or repaint.
  const cue=landed&&v.step===lastView.step+1
  const timing=moving?travel(last):{delay:0}
  RouteClips.mount(document.getElementById('app'),v,session,t,cue?timing:null)
  const dialog=document.getElementById('rp-results'),reopen=$('[data-rp-open]')
  let openResults
  if(dialog){
   const scroll=dialog.querySelector('.rp-summary'),clip=$('.clip-widget'),toggle=$('.clip-auto')
   if(same&&!changed){
    view.dismissed=lastView.dismissed;view.focus=lastView.focus;view.scroll=lastView.scroll
   }
   function open(){
    if(!game.isConnected||dialog.open)return
    view.dismissed=false
    if(clip)scroll.prepend(clip)
    const button=view.focus
    dialog.showModal()
    if(button)dialog.querySelector('[data-go="'+button+'"]')?.focus({preventScroll:true})
    scroll.scrollTop=view.scroll||0
   }
   function close(){
    view.dismissed=true
    view.focus=null
    if(clip)toggle.before(clip)
    dialog.close()
    reopen.focus({preventScroll:true})
   }
   dialog.addEventListener('cancel',e=>{e.preventDefault();close()})
   dialog.onclick=e=>{
    if(e.target.closest('[data-rp-close]'))return close()
    if(e.target!==dialog)return
    const r=dialog.getBoundingClientRect()
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
   }
   scroll.onscroll=()=>view.scroll=scroll.scrollTop
   dialog.addEventListener('focusin',e=>view.focus=e.target.dataset.go)
   reopen.onclick=open
   openResults=open
  }
  lastView=view
  const focus=index=>{
   const point=board.points[index]
   box.scrollLeft=sheet.offsetLeft+point.x*sheet.offsetWidth-box.clientWidth/2
   box.scrollTop=sheet.offsetTop+point.y*sheet.offsetHeight-box.clientHeight/2
  }
  function toggle(){
   game.classList.toggle('rp-hide',!!view.hide)
   game.classList.toggle('rp-compact',!!view.compact)
   $('[data-map=path]').setAttribute('aria-pressed',String(!view.hide))
   $('[data-map=labels]').setAttribute('aria-pressed',String(!view.compact))
  }
  // Use normalized map coordinates so a rotation or a split-screen resize
  // keeps the area selected by the player, even while the pawn is moving.
  let points=[],viewportWidth=0,viewportHeight=0
  function center(){
   return [(box.scrollLeft+viewportWidth/2-sheet.offsetLeft)/sheet.offsetWidth,
    (box.scrollTop+viewportHeight/2-sheet.offsetTop)/sheet.offsetHeight]
  }
  function pan([x,y]){
   box.scrollLeft=sheet.offsetLeft+x*sheet.offsetWidth-box.clientWidth/2
   box.scrollTop=sheet.offsetTop+y*sheet.offsetHeight-box.clientHeight/2
  }
  function fit(){
   const width=box.clientWidth,height=box.clientHeight
   if(!width||!height)return
   const factor=Math.min((width-20)/board.w,(height-20)/board.h)*view.zoom
   const w=board.w*factor,h=board.h*factor
   const W=Math.max(width,w+20),H=Math.max(height,h+20),x=(W-w)/2
   let y=(H-h)/2
   if(width<520&&view.zoom===1){
    const largest=groups.reduce((a,b)=>a.childElementCount>b.childElementCount?a:b)
    if(largest.childElementCount>1){
     const below=board.points[+largest.dataset.space].y>.5
     const reserve=Math.min(H-h-10,largest.offsetHeight+6)
     if(reserve>y)y=below?H-h-reserve:reserve
    }
   }
   Object.assign(plane.style,{width:W+'px',height:H+'px'})
   Object.assign(sheet.style,{left:x+'px',top:y+'px',width:w+'px',height:h+'px'})
   points=board.points.map(p=>({x:x+p.x*w,y:y+p.y*h}))
   const gap=(a,b)=>b?Math.hypot(a.x-b.x,a.y-b.y):Infinity
   dots.forEach((dot,i)=>{
    const step=Math.min(gap(points[i],points[i-1]),gap(points[i],points[i+1]))
    const size=clamp(Math.round(step*.66),6,width>500?28:20)
    dot.style.setProperty('--diameter',size+'px')
    dot.classList.toggle('rp-tiny',size<16)
   })
   place(groups,points,W,H,$('.rp-wires'))
   $('[data-map=out]').disabled=view.zoom<=1
   $('[data-map=in]').disabled=view.zoom>=8
   box.classList.toggle('rp-zoom',view.zoom>1)
   viewportWidth=box.clientWidth;viewportHeight=box.clientHeight
  }
  let stop=()=>{}
  function showResult(){
   const reveal=$('.rp-turn')
   if(v.done){if(!view.dismissed)openResults?.();return}
   if(!game.isConnected||!$('.rp-action')||reveal.getBoundingClientRect().bottom<=innerHeight)return
   view.revealed=true
   reveal.scrollIntoView({block:'nearest',behavior:reduce()?'instant':'smooth'})
  }
  function move(){
   const piece=$('.rp-piece.is-active')
   const track=[last.from]
   const walk=end=>{while(track.at(-1)!==end)track.push(track.at(-1)+Math.sign(end-track.at(-1)))}
   walk(last.landed)
   if(last.landed!==last.to){track.push(last.landed,last.landed);walk(last.to)}
   const duration=timing.duration
   const ghost=piece.cloneNode(true)
   ghost.classList.add('rp-moving');ghost.setAttribute('aria-hidden','true')
   plane.appendChild(ghost)
   const w=ghost.offsetWidth,h=ghost.offsetHeight,start=performance.now()
   piece.style.visibility='hidden'
   let frame
   function finish(){
    ghost.remove();piece.style.visibility=''
    showResult()
   }
   stop=()=>{cancelAnimationFrame(frame);ghost.remove();piece.style.visibility='';stop=()=>{};if(v.done)showResult()}
   function tick(now){
    if(!game.isConnected||now>=start+duration){finish();frame=0;return}
    const step=clamp((now-start)/duration,0,.999)*(track.length-1),i=Math.floor(step),t=step-i
    const a=points[track[i]],b=points[track[i+1]]
    const x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t-9*Math.sin(t*Math.PI)
    ghost.style.transform='translate('+clamp(x-w/2,0,plane.clientWidth-w)+'px,'+clamp(y-h,0,plane.clientHeight-h)+'px)'
    if(view.zoom>1){box.scrollLeft=x-box.clientWidth/2;box.scrollTop=y-box.clientHeight/2}
    frame=requestAnimationFrame(tick)
   }
   frame=requestAnimationFrame(tick)
   box.addEventListener('pointerdown',()=>stop(),{once:true})
  }
  let first=true
  function layout(){
   if(!game.isConnected){observer?.unobserve(box);return}
   // The title can wrap at larger text sizes. Keep the action inside the
   // remaining viewport without changing the map when an event arrives.
   game.style.setProperty('--rp-offset',Math.ceil(game.getBoundingClientRect().top+scrollY)+8+'px')
   if(!box.clientWidth||!box.clientHeight)return
   if(box.clientWidth===viewportWidth&&box.clientHeight===viewportHeight)return
   const anchor=!first&&view.zoom>1?center():null
   fit()
   if(anchor)pan(anchor)
   else focus(here)
   // Follow the active player inside a crowded roster without moving the board.
   const active=$('.rp-seat.is-active'),list=active?.parentElement
   if(list){
    list.scrollTop=active.offsetTop-(list.clientHeight-active.offsetHeight)/2
    list.scrollLeft=active.offsetLeft-(list.clientWidth-active.offsetWidth)/2
   }
   if(first&&moving)move()
   else if(first&&(landed||v.done))showResult()
   first=false
  }
  toggle();layout()
  observer=new ResizeObserver((_,watcher)=>game.isConnected?layout():watcher.disconnect());observer.observe(box)
  const bar=document.querySelector('#app>.bar')
  if(bar)observer.observe(bar)
  document.fonts?.ready.then(()=>{if(game.isConnected)fit()})
  for(const btn of all('[data-map]'))btn.onclick=()=>{
   stop()
   const action=btn.dataset.map
   if(action==='path'){view.hide=!view.hide;toggle();return}
   if(action==='labels'){view.compact=!view.compact;toggle();return}
   const anchor=center(),zoom=view.zoom
   view.zoom=action==='fit'?1:clamp(zoom*(action==='in'?1.6:1/1.6),1,8)
   fit()
   if(zoom===1)focus(here)
   else pan(anchor)
  }
  for(const seat of all('[data-seat]'))seat.onclick=()=>{
   stop()
   const piece=$('[data-piece="'+seat.dataset.seat+'"]'),group=piece.closest('.rp-group')
   view.compact=false;toggle();view.zoom=Math.max(view.zoom,1.8);fit();focus(+group.dataset.space)
   if(!reduce())piece.animate([{scale:'1'},{scale:'1.2'},{scale:'1'}],{duration:420})
   box.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  let drag
  box.addEventListener('pointerdown',ev=>{
   if(view.zoom<=1||ev.pointerType==='touch'||ev.button!==0)return
   drag=[ev.clientX+box.scrollLeft,ev.clientY+box.scrollTop]
   box.setPointerCapture(ev.pointerId)
  })
  box.addEventListener('pointermove',ev=>{
   if(drag){box.scrollLeft=drag[0]-ev.clientX;box.scrollTop=drag[1]-ev.clientY}
  })
  box.addEventListener('lostpointercapture',()=>drag=null)
 }
 window.mountRoute.reset=()=>{lastView=null;observer?.disconnect();observer=null}
})()
