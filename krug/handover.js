'use strict'
// A host selects a seated player. The relay holds a private checkpoint only
// while an offer is active. A guest receives it only on accepting ownership.
window.createHostHandover=({t,esc,icon,net,continuity,ownerKey,notify,table})=>{
 let delegate=null,offer=null,deferred=false,switcher,invitation,busy=false,dirty=false,packSent,refreshTimer,epoch=0
 const button=(key,label,style='')=>'<button type="button" class="btn '+style+'" data-'+key+'>'+label+'</button>'
 function dismiss(el){
   if(el?.isConnected){el.close();el.remove()}
 }
 function dialog(id,title,html){
   const el=document.createElement('dialog')
   el.id=id;el.className='panel host-dialog'
   el.setAttribute('aria-labelledby',id+'-title')
   el.innerHTML='<div class="stack"><h2 id="'+id+'-title">'+icon('crown')+title+'</h2>'+html+'<p class="host-error" role="alert"></p></div>'
   document.body.append(el);el.showModal()
   return el
 }
 function eligible(room){
   return room.users().filter(p=>!p.bot&&p.id!==room.hostId&&room.online.has(p.id)&&!room.reconnecting.has(room.online.get(p.id)))
 }
 function frame(room,includePack){
   const state=continuity.roomState(room)
   state.members=room.users().map(({name,id,avatar,bot,profileId,token,botLevel,botStyle})=>({name,id,avatar,bot,profileId,token,botLevel,botStyle}))
   state.pack=includePack?room.pack:undefined
   if(!room.party&&room.votes.size)state.ballot=room.choices.filter(c=>[...room.votes.values()].includes(c.id))
   if(room.party){
     const {pack,players,...party}=room.party
     state.party=party
   }
   return state
 }
 function reset(){
   epoch++;busy=dirty=false;clearTimeout(refreshTimer)
   delegate=offer=packSent=null;deferred=false
   dismiss(switcher);dismiss(invitation)
 }
 function freeze(room,on){
   if(!room||!!room.handingOver===on)return
   room.handingOver=on
   room.changed()
 }
 function sync(){
   const room=table()
   if(!room||!delegate||busy||!dirty)return
   const ref=delegate.ref,stamp=epoch,selected=room.pack,to=room.online.get(delegate.seat)
   busy=true;dirty=false
   net.nominate({mode:'update',to,ref,frame:frame(room,selected!==packSent)}).then(result=>{
     if(epoch===stamp&&delegate?.ref===ref){packSent=selected;delegate=result}
   }).catch(e=>{
     if(stamp!==epoch||delegate?.ref!==ref)return
     if(e.status===413||e.status===400){
       notify(t('Резервная копия не обновлена. Назначьте ведущего заново.','Backup unavailable. Select a host again.'))
       net.nominate({mode:'cancel'}).catch(()=>{})
     }else{
       dirty=true
       refreshTimer=setTimeout(()=>{refreshTimer=null;sync()},3000)
     }
   }).finally(()=>{
     if(stamp!==epoch)return
     busy=false
     if(dirty&&!refreshTimer)sync()
   })
 }
 function changed(){
   if(!delegate&&!busy)return
   dirty=true
   if(!busy){clearTimeout(refreshTimer);refreshTimer=null;sync()}
 }
 function status(value){
   const before=delegate
   delegate=value
   if(!value){
     if(before){
       clearTimeout(refreshTimer);dirty=false;packSent=null
       freeze(table(),false)
       dismiss(switcher)
       if(!busy)notify(t('Передача ведения отменена.','Host transfer cancelled.'))
     }
     return
   }
   if(!before||before.ref!==value.ref){
     if(!busy)changed()
     freeze(table(),value.mode==='now')
     if(value.mode==='now'&&!busy)open()
   }
 }
 function waiting(room){
   const name=room.users().find(p=>p.id===delegate.seat)?.name||''
   dismiss(switcher)
   const el=switcher=dialog('host-switch',t('Ждём подтверждения','Waiting for confirmation'),
     '<p><bdi>'+esc(name)+'</bdi> · '+t('Игра продолжится, когда игрок примет ведение или вы отмените передачу.','Play resumes when the player accepts or you cancel the transfer.')+'</p>'+
     button('withdraw',t('Отменить передачу','Cancel transfer')))
   el.oncancel=e=>{e.preventDefault();el.querySelector('button').click()}
   el.querySelector('button').onclick=()=>submit(el,'cancel')
 }
 function open(){
   const room=table()
   if(!room)return
   if(delegate?.mode==='now')return waiting(room)
   const players=eligible(room)
   dismiss(switcher)
   const current=delegate&&room.users().find(p=>p.id===delegate.seat)
   const el=switcher=dialog('host-switch',t('Передать ведение','Transfer hosting'),
     (current?'<p class="host-notice">'+t('Резервный ведущий · ','Backup host · ')+'<bdi>'+esc(current.name)+'</bdi></p>':'')+
     (players.length?'<label class="field">'+t('Игрок за столом','Player at the table')+
     '<select>'+players.map(p=>'<option value="'+p.id+'" '+(current===p?'selected':'')+'>'+esc(p.name)+'</option>').join('')+'</select></label>'+
     '<p>'+t('Код, места и ход партии сохранятся.','You’ll keep your seat. The room code and game progress stay the same.')+'</p>'+
     '<p class="host-notice">'+t('Копия останется в памяти сервера до передачи или отмены. Новый ведущий получит доступ к картам и ролям всех игроков.','The server keeps a copy in memory. The new host will have access to hidden cards and roles after accepting. Choose someone you trust.')+'</p>'+
     button('immediate',t('Передать сейчас','Transfer now'),'primary')+
     '<div class="stack compact">'+button('standby',t('Назначить резервным','Set as backup'))+
     '<small>'+t('Если вы не в сети 10 секунд, он сможет принять комнату.','The backup can take over if you lose connection for 10 seconds.')+'</small></div>':
     '<p>'+t('Дождитесь подключения другого игрока.','Wait for another player to connect.')+'</p>')+
     (delegate?button('withdraw',t('Убрать резервного ведущего','Remove backup host'),'danger'):'')+
     button('dismiss',t('Назад','Back'),'quiet'))
   el.oncancel=e=>{e.preventDefault();if(!busy)dismiss(el)}
   el.onclick=e=>{
     const b=e.target.closest('button')
     if(!b)return
     if(b.hasAttribute('data-dismiss'))return dismiss(el)
     submit(el,b.hasAttribute('data-withdraw')?'cancel':b.hasAttribute('data-immediate')?'now':'backup')
   }
 }
 function disable(el,on){
   for(const node of el.querySelectorAll('button,select'))node.disabled=on
 }
 async function submit(el,mode){
   const room=table(),stamp=epoch
   if(!room)return
   const seat=el.querySelector('select')?.value,to=room.online.get(seat)
   if(mode!=='cancel'&&!eligible(room).some(p=>p.id===seat))return open()
   const selected=room.pack
   disable(el,true);busy=true;dirty=false
   if(mode==='now')freeze(room,true)
   try{
     const result=await net.nominate(mode==='cancel'?{mode}:{mode,to,key:ownerKey(),frame:frame(room,true)})
     if(epoch!==stamp||room!==table())return
     packSent=selected
     delegate=result.ref?result:null
     dismiss(el)
     if(mode==='now')waiting(room)
     else{
       freeze(room,false)
       notify(mode==='backup'?t('Резервный ведущий назначен.','Backup host assigned.'):t('Назначение отменено.','Backup host removed.'))
     }
   }catch(e){
     if(stamp!==epoch)return
     freeze(room,false)
     disable(el,false)
     el.querySelector('[role=alert]').textContent=e.status===413?t('Для копии партии не хватает места на сервере.','Not enough space for this game on the server.'):t('Сервер не подтвердил передачу. Проверьте подключение игроков.','Transfer not confirmed. Check player connections.')
   }finally{
     if(stamp===epoch){busy=false;if(dirty)sync()}
   }
 }
 function receive(value){
   const prev=offer
   offer=value
    if(prev?.ref!==value?.ref)deferred=false
   if(!value?.available){
     deferred=false
     document.querySelector('dialog.outage [data-reconsider]')?.remove()
     dismiss(invitation)
     if(value&&prev?.ref!==value.ref)notify(t('Вы резервный ведущий. Если связь с ведущим прервётся, вы сможете принять комнату.','You are the backup host. You can take over if the host disconnects.'))
     return
   }
   if(prev?.ref===value.ref&&(invitation?.isConnected||deferred))return
   dismiss(invitation)
   const away=value.mode==='backup'
   const el=invitation=dialog('host-offer',t('Принять ведение?','Take over hosting?'),
    '<p>'+(away?t('Ведущий потерял связь. Вы можете принять комнату или дождаться его возвращения.','The host is offline. Take over the room or wait for them to return.'):t('Ведущий предлагает передать вам управление комнатой. Все сохранят свои места.','The host would like you to take over. Everyone keeps their seat.'))+'</p>'+
    (away?'<small>'+esc(t('Копия на ','Snapshot at ')+new Date(value.stamp).toLocaleTimeString())+'</small>':'')+
    '<p class="host-notice">'+t('Полное состояние игры, включая скрытые карты и роли, будет храниться на вашем устройстве.','The full game, including hidden cards and roles, will be stored on your device.')+'</p>'+
    button('claim',t('Принять ведение','Accept hosting'),'primary')+
    button('decline',away?t('Ждать ведущего','Wait for host'):t('Отказаться','Decline')))
   el.oncancel=e=>{e.preventDefault();el.querySelector('[data-decline]').click()}
   el.onclick=async e=>{
     const btn=e.target.closest('button')
     if(!btn)return
     const decline=btn.hasAttribute('data-decline')
     if(decline&&away){
       deferred=true
       dismiss(el)
       const area=document.querySelector('dialog.outage .stack')
       if(area&&!area.querySelector('[data-reconsider]')){
         const button=document.createElement('button')
         button.className='btn';button.type='button';button.dataset.reconsider=''
         button.textContent=t('Принять ведение','Take over hosting')
         button.onclick=()=>{deferred=false;receive(offer)}
         area.appendChild(button)
       }
       return
     }
     disable(el,true)
     const ok=await net.claim(value.ref,decline)
     if(ok)return dismiss(el)
     disable(el,false)
     el.querySelector('[role=alert]').textContent=t('Передача не подтверждена. Проверяем состояние комнаты.','Transfer not confirmed. Checking the room.')
     net.wake()
   }
 }
 return {open,reset,receive,status,changed,eligible}
}
