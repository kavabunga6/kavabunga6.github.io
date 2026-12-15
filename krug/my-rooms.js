'use strict'
// A local address book, never a public directory. The relay can verify only
// the pairs we supply. A saved game remains independent of the room it ran in.
window.createMyRooms=({t,esc,icon,cmd,read,store,net,origin,show,roomHero,unfinishedGames,onCount})=>{
 const key='myRooms',limit=24,life=12*3600000,valid=id=>/^[a-f0-9]{32}$/.test(id)
 let current=null,last='',deadline=0,controller,timer,checking=false
 const rendered=new WeakMap()
 const states=new Map()
 function load(){
  const raw=read(key,[])
  const rows=Array.isArray(raw)?raw.filter(r=>r&&typeof r.origin==='string'&&valid(r.session)&&
   RoomCode.online(r.room)&&Number.isFinite(r.time)&&r.expires>Date.now()&&r.expires<=Date.now()+life+60000&&
   ['host','player','watch','tv'].includes(r.role)&&typeof r.nickname==='string'&&typeof r.host==='string').slice(0,limit):[]
  if(Array.isArray(raw)&&raw.length!==rows.length)store(key,rows)
  return rows
 }
 const list=()=>load().filter(r=>r.origin===origin()).sort((a,b)=>b.time-a.time)
 const find=id=>list().find(r=>r.session===id)
 function remove(id,code){
  const rows=load(),saved=rows.filter(r=>r.session!==id||code&&r.room!==code)
  if(rows.length!==saved.length)store(key,saved)
  states.delete(id)
 }
 function reset(){current=null;last='';deadline=0}
 function clock(ms){if(Number.isFinite(ms))deadline=Date.now()+Math.min(life,ms)}
 function start(session,server){
  if(!valid(session)||!server)return
  current={session,origin:server,expires:deadline||Date.now()+life}
  last=''
 }
 function remember({room,role,nickname,host,group,game,title,locked,uid}){
  if(!current||!RoomCode.online(room)||!host||!nickname)return
  const record={...current,room,role,nickname,host,group,game,title,locked,uid}
  const fingerprint=JSON.stringify(record)
  if(fingerprint===last)return
  last=fingerprint
  const next=[{...record,time:Date.now()},...load().filter(r=>r.session!==current.session)]
  if(!store(key,next.slice(0,limit)))show(t('Не удалось запомнить комнату на устройстве.','Could not save this room on this device.'))
  states.set(current.session,'open')
 }
 function finish(closed=false){
  if(closed&&current)remove(current.session)
  reset()
 }
 function roomRow(r){
  const status=states.get(r.session)
  const active=current?.session===r.session,mine=r.role==='host'
  const state=active?t('Текущая комната','Current room'):status==='away'?t('Ведущий вне сети','Host offline'):status==='open'?t('Открыта','Open'):
   checking?t('Проверяем…','Checking…'):t('Нет связи','Unverified')
  const owner=t('Ведущий · ','Host · ')+r.host
  const label=r.group||r.title||owner
  const line=[label===owner?(mine?t('Вы ведёте игру','You are hosting'):t('Вы · ','You · ')+r.nickname):owner,r.group&&r.title,r.role==='tv'?t('Общий экран','Shared screen'):r.role==='watch'?t('Зритель','Spectator'):''].filter(Boolean)
  const action=active?cmd('resumeTable',t('К игре','Back to game'),'play','primary'):mine?'<small>'+t('Откройте вкладку ведущего','Use the host tab')+'</small>':
    cmd('rejoin:'+r.session,t('Вернуться','Rejoin'),'enter','primary',status==='away'||!status&&checking?'disabled':'')
  return '<article class="my-room panel" data-state="'+(status||'unknown')+'">'+
   '<div class="my-room-info"><div class="my-room-meta"><span>'+state+'</span>'+
   (r.locked?icon('lock'):'')+'<bdi>···· '+r.room.slice(-4)+'</bdi></div>'+
   '<h3><bdi>'+esc(label)+'</bdi></h3><small>'+line.map(x=>'<bdi>'+esc(x)+'</bdi>').join(' · ')+'</small></div>'+
   '<div class="my-room-actions">'+action+(mine||active?'':cmd('hideRoom:'+r.session,'','close','round',
     'title="'+t('Убрать из списка','Hide room')+'" aria-label="'+esc(t('Убрать из списка','Hide room')+' · '+label+' · '+r.room.slice(-4))+'"'))+'</div></article>'
 }
 function content(){
  const rows=list()
  return rows.length?rows.map(roomRow).join(''):
    '<div class="my-empty panel">'+icon('users')+'<div><h3>'+t('Открытых комнат пока нет','No open rooms yet')+'</h3>'+
    '<p>'+t('Здесь появятся комнаты, в которые вы вошли с этого устройства.','Rooms you join on this device will appear here.')+'</p></div></div>'
 }
 function page(playing){
  return '<div class="my-rooms stack"><section class="stack" aria-labelledby="open-rooms"><div class="my-rooms-heading"><h2 id="open-rooms">'+
   t('Открытые комнаты','Open rooms')+'</h2>'+cmd('refreshRooms','','clock','round','title="'+t('Обновить','Refresh')+'" aria-label="'+t('Обновить','Refresh')+'"')+'</div>'+
   '<div id="room-list" class="stack">'+content()+'</div><small id="room-issue" role="status"></small>'+
   (playing?(!list().some(r=>r.session===current?.session)?cmd('resumeTable',t('К игре','Back to game'),'play','primary'):'')+'</section></div>':
   '<div class="my-rooms-create">'+cmd('gather',t('Создать комнату','Create room'),'plus')+cmd('join',t('Войти по коду','Join by code'),'link')+'</div></section>'+
   '<section class="stack" aria-labelledby="my-unfinished">'+savedSection()+'</section></div>')
 }
 function savedSection(){
  const games=unfinishedGames()
  return '<div class="my-rooms-heading"><h2 id="my-unfinished">'+t('Незавершённые партии','Unfinished games')+'</h2></div>'+
   (games?'<small>'+t('Партии сохранены на этом устройстве. Для сетевой партии будет создана комната с новым кодом.','Saved on this device. Resuming a network game creates a room with a new code.')+'</small>'+games:
    '<p>'+t('Нет незавершённых автосохранений.','No unfinished autosaves.')+'</p>')+
   cmd('saves',t('Все сохранения','All saves'),'folder')
 }
 function redraw(error=false){
  const home=document.querySelector('[data-page=home] .club-content')
  const area=home||document.getElementById('room-list')
  if(!area)return
  const focus=area.contains(document.activeElement)?document.activeElement.dataset.go:null
  const html=home?roomHero():content()
  if(rendered.get(area)!==html){
   area.innerHTML=html
   rendered.set(area,html)
   if(focus)Array.from(area.querySelectorAll('button')).find(b=>b.dataset.go===focus)?.focus({preventScroll:true})
  }
  if(home){onCount?.(list().length);return}
  area.setAttribute('aria-busy',String(checking))
  const refresh=document.querySelector('[data-go=refreshRooms]')
  if(refresh)refresh.disabled=checking
  document.getElementById('room-issue').textContent=error?t('Не удалось проверить комнаты. Попробуйте обновить список позже.','Could not check the rooms. Try refreshing later.'):''
 }
 function stop(){
  clearTimeout(timer)
  controller?.abort()
  controller=null
  checking=false
 }
 async function refresh(){
  stop()
  const area=document.querySelector('#room-list,[data-page=home] .club-content')
  if(!area)return
  const entries=list()
  if(!entries.length||document.hidden){redraw();return}
  checking=true
  const task=controller=new AbortController()
  redraw()
  let error=false
  try{
   const result=await net.rooms(origin(),entries.map(({session,room})=>({session,room})),task.signal)
   if(controller!==task)return
   const values=result?.statuses
   if(!Array.isArray(values)||values.length!==entries.length||values.some(v=>!['open','away','closed'].includes(v)))throw Error()
   entries.forEach(({session,room},i)=>{
    if(values[i]==='closed')remove(session,room)
    else states.set(session,values[i])
   })
   const unfinished=document.querySelector('[aria-labelledby=my-unfinished]')
   if(unfinished&&entries.some((r,i)=>r.uid&&values[i]==='closed')){
    unfinished.innerHTML=savedSection()
   }
  }catch{
   if(controller!==task)return
   error=true
   states.clear()
  }finally{
   if(controller===task){
    controller=null;checking=false
    redraw(error)
    if(list().length)timer=setTimeout(refresh,30000)
   }
  }
 }
 function watch(){
  if(document.querySelector('#room-list,[data-page=home] .club-content'))refresh()
 }
 document.addEventListener('visibilitychange',watch)
 window.addEventListener('online',watch)
 window.addEventListener('storage',e=>{if(e.key==='circle.'+key)watch()})
 return {list,find,start,remember,finish,clock,page,refresh,redraw,stop,remove,away:id=>states.get(id)==='away'}
}
