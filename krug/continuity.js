'use strict'
// A short-lived tab checkpoint. The server verifies ownership separately with
// a rotating HttpOnly cookie. No password, relay authorization or invitation in this record.
window.RoomContinuity=({t,icon,leave,wake,notify})=>{
 const storageKey='circle.meetingTab'
 let id='',guest=false,until=0,alerted=false,timer,dialog=null,deadline=0
 function clear(){
   try{sessionStorage.removeItem(storageKey)}catch{}
 }
 function attach(event){
   guest=false
   id=event.remembered===true?event.session:''
 }
 function attachGuest(event){
   guest=true
   id=event.session
 }
 function checkpoint(origin,state){
   try{sessionStorage.setItem(storageKey,JSON.stringify({session:id,time:Date.now(),origin,...state}))}catch{clear()}
 }
 function suspendGuest(origin){
   // The existing room list supplies the invitation and seat on rejoin.
   if(guest&&id)checkpoint(origin,{guest:true})
 }
 function suspend(room,origin=location.origin){
   if(!room||!id||guest)return
   const party=room.party
   const fields=['seatLimit','selected','gather','group','groupId','eveningId','protectedRoom','manualPause','pausedAt','running','expected','closed','version']
   const state={game:room.game,pack:party?null:room.pack,uid:party?.uid,
      members:room.users().map(({name,id,avatar,bot,token})=>({name,id,avatar,bot,token})),
      attrs:Object.fromEntries(fields.map(k=>[k,room[k]]))}
   for(const name of ['seats','audience','pending','acked','votes','ready'])state[name]=[...room[name]]
   if(room.returnViewers?.size)state.returnViewers=[...room.returnViewers]
   checkpoint(origin,state)
 }
 function take(origin=location.origin){
   try{
     const raw=sessionStorage.getItem(storageKey)
     clear()
     if(!raw||performance.getEntriesByType('navigation')[0]?.type!=='reload')return null
     const state=JSON.parse(raw)
     // Older checkpoints came from same-origin web hosts only.
     if(state.origin===undefined)state.origin=location.origin
     if(!origin||state.origin!==origin||typeof state.session!=='string'||!/^[a-f0-9]{32}$/.test(state.session)||
        !Number.isFinite(state.time)||state.time<=Date.now()-600000||state.time>Date.now())return null
     if(state.guest===true)return {guest:true,session:state.session,origin}
     if(!Array.isArray(state.members)||!state.attrs)return null
     return state
   }catch{return null}
 }
 function restore(room,s){
   Object.assign(room,s.attrs)
   for(const name of ['seats','audience','pending','acked','votes'])room[name]=new Map(s[name])
   room.returnViewers=new Map(s.returnViewers||[])
   room.ready=new Set(s.ready)
   room.online=new Map([...room.seats].map(([peer,player])=>[player,peer]))
   if(room.running&&!room.pausedAt)room.pausedAt=s.time
 }
 function finishPause(){
   clearInterval(timer)
   if(dialog){dialog.close();dialog.remove();dialog=null}
 }
 function end(){
   finishPause();clear();id='';guest=false;until=0;alerted=false
 }
 function updateClock(){
   const label=document.querySelector('[data-room-ttl]')
   if(!label||!until)return
   const minutes=Math.max(0,Math.ceil((until-Date.now())/60000))
   const text=t('До закрытия · ','Closes in · ')+(minutes>=60?Math.floor(minutes/60)+t(' ч ',' h '):'')+(minutes%60||minutes<60?(minutes%60)+t(' мин',' min'):'')
   label.textContent=text
 }
 function clock(ttl){
   until=Date.now()+ttl;updateClock()
   if(!alerted&&ttl<=15*60000){
      alerted=true
      notify(t('До закрытия комнаты осталось меньше 15 минут. Сохраните партию.','Room closes within 15 minutes. Save your game.'))
   }
 }
 function waiting(event,hosting){
   deadline=event.until||Date.now()+600000
   const away=event.type==='away'
   if(!dialog){
     dialog=document.createElement('dialog')
     dialog.className='panel outage'
     dialog.setAttribute('aria-labelledby','outage-title')
     dialog.innerHTML='<div class="stack"><h2 id="outage-title"></h2><p></p><strong></strong><div class="outage-actions">'+
       '<button type="button" class="btn primary">'+t('Проверить связь','Check connection')+'</button>'+
       '<button type="button" class="btn">'+t('Выйти','Leave')+'</button></div></div>'
     dialog.addEventListener('cancel',e=>e.preventDefault())
     const buttons=dialog.querySelectorAll('button')
     buttons[0].onclick=wake
     buttons[1].onclick=()=>{finishPause();leave()}
     document.body.append(dialog)
     dialog.showModal()
   }
   dialog.querySelector('h2').textContent=away?t('Ждём хозяина','Waiting for host'):t('Восстанавливаем связь','Reconnecting')
   dialog.querySelector('p').textContent=away?t('Партия на паузе. Когда хозяин вернётся, игра продолжится автоматически.','The game is paused. It will resume when the host returns.'):
     hosting?t('Оставьте вкладку открытой. Подключение возобновится автоматически.','Keep this tab open. We will reconnect automatically.'):
     t('Проверьте интернет. Если связь не вернётся, откройте приглашение снова.','Check your connection. If needed, reopen the invitation.')
   const tick=()=>{
     const s=Math.max(0,Math.ceil((deadline-Date.now())/1000))
     dialog.querySelector('strong').textContent=(s?(away||hosting?t('До закрытия комнаты · ','Time to rejoin · '):t('До повторного входа · ','Connection window · '))+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):t('Проверяем доступность…','Checking availability…'))
   }
   clearInterval(timer);tick();timer=setInterval(tick,1000)
 }
 function field(required=false){
  return '<label class="field room-password">'+(required?t('Пароль комнаты','Room password'):t('Пароль комнаты · по желанию','Room password · optional'))+
    '<input type="password" minlength="8" maxlength="96" name="roomPass" autocomplete="'+(required?'current-password':'new-password')+'" autocapitalize="off" spellcheck="false" placeholder="'+t('От 8 символов','At least 8 characters')+'" '+(required?'required':'')+'>'+
    (required?'':'<small>'+t('Пароль не входит в ссылку. Передайте его отдельно.','The link does not include the password. Share it separately.')+'</small>')+'</label>'
 }
 function badge(lock){
   return '<div class="room-meta"><span>'+icon(lock?'lock':'globe')+(lock?t('С паролем','Password protected'):t('Онлайн','Online'))+'</span><span data-room-ttl></span></div>'
 }
 return {field,badge,attach,attachGuest,suspend,suspendGuest,take,restore,end,waiting,finishPause,clock,updateClock,paused:()=>!!dialog}
}
