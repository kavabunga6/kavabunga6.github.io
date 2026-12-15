'use strict'
// A short conversation belongs to a room, never to a game pack or a saved game.
window.createTableChat=({t,esc,icon,show,me,send})=>{
 const reactions=['👍','👏','😂','😮','❤️','🤔']
 const labels=()=>[t('Согласен','Agree'),t('Браво','Bravo'),t('Смешно','Funny'),t('Ого','Wow'),t('Нравится','Love'),t('Думаю','Thinking')]
 const title=()=>t('Чат комнаты','Room chat')
 const valid=e=>e&&Number.isSafeInteger(e.seq)&&typeof e.name==='string'&&typeof e.text==='string'&&e.text.length<=240&&Number.isFinite(e.time)
 let log=[],draft='',dialog=null,unread=0,sentAt=[],pending=''
 // Keep the live card next to the conversation. On a narrow screen, mirror
 // only what is visible on this seat's card, never anything from the pack.
 function followTurn(d){
   const app=document.getElementById('app')
   if(!app?.querySelector('.party-play'))return false
   d.classList.add('chat-turn')
   const strip=document.createElement('div')
   strip.className='chat-prompt'
   strip.innerHTML='<strong></strong><time role="timer"></time>'
   d.querySelector('header').after(strip)
   const title=strip.querySelector('strong'),time=strip.querySelector('time')
   const compact=matchMedia('(max-width:1099.98px)')
   function update(){
     const panel=app.querySelector('.party-play')
     if(!panel){d.close();return}
     const card=panel.querySelector('.party-paper')
     const clock=card?.querySelector('party-clock,.party-duration')
     const word=card?.querySelector('[data-prompt-word]')?.textContent
     const prompt=card?.querySelector('.party-category strong')?.textContent
     strip.hidden=!compact.matches||!prompt
     const label=strip.hidden?'':word||prompt
     if(title.textContent!==label)title.textContent=label
     if(time.textContent!==(clock?.textContent||''))time.textContent=clock?.textContent||''
     time.toggleAttribute('urgent',!!clock?.hasAttribute('urgent'))
   }
   const observer=new MutationObserver(update)
   observer.observe(app,{childList:true,subtree:true})
   compact.addEventListener?.('change',update)
   function escape(e){
     if(e.key==='Escape'&&!document.querySelector('dialog:modal')){
       e.preventDefault();e.stopPropagation();d.close()
     }
   }
   document.addEventListener('keydown',escape,true)
   d.addEventListener('close',()=>{
     observer.disconnect()
     compact.removeEventListener?.('change',update)
     document.removeEventListener('keydown',escape,true)
   },{once:true})
   update()
   return true
 }
 const picture='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 18H4a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2h-9l-6 4zM7 9h10M7 13h6"/></svg>'
 function button(){
  if(!me())return ''
  const name=title()+(unread?' · '+unread:'')
  return '<button type="button" class="btn round chat-button" aria-label="'+name+'" title="'+name+'" aria-haspopup="dialog" data-go="chat">'+picture+(unread?'<b aria-hidden="true">'+(unread>9?'9+':unread)+'</b>':'')+'</button>'
 }
 function mark(){
   const b=document.querySelector('.chat-button')
   if(b)b.outerHTML=button()
 }
 function redraw(follow=false){
   if(!dialog)return
   const feed=dialog.querySelector('.chat-log'),atEnd=feed.scrollHeight-feed.clientHeight-feed.scrollTop<35
   const first=feed.firstElementChild,offset=first&&Number(first.dataset.seq)<log[0]?.seq?first.offsetHeight+12:0
   feed.innerHTML=log.map(e=>{
     const own=e.name===me(),time=new Date(e.time).toLocaleTimeString(t('ru-RU','en-GB'),{hour:'2-digit',minute:'2-digit'})
     return '<li data-seq="'+e.seq+'" class="'+(own?'mine':'')+'"><div><bdi>'+esc(own?t('Вы','You'):e.name)+'</bdi><time>'+esc(time)+'</time></div><p'+(reactions.includes(e.text)?' class="reaction"':'')+' dir="auto">'+esc(e.text)+'</p></li>'
   }).join('')||'<li class="chat-empty">'+t('Пока тихо. Отправьте сообщение или реакцию.','Send the first message or reaction.')+'</li>'
   if(atEnd||follow)feed.scrollTop=feed.scrollHeight
   else if(offset)feed.scrollTop-=offset
 }
 function restore(entries){
   if(!Array.isArray(entries))return
   log=entries.slice(-32).filter(valid)
   redraw()
 }
 function receive(entry){
   if(!me()||!valid(entry)||entry.seq<=(log.at(-1)?.seq||0))return
   log=[...log.slice(-31),entry]
   const mine=entry.name===me()
   if(mine&&entry.text===pending)pending=''
   if(!dialog&&!mine){
     unread++;mark()
     if(reactions.includes(entry.text))show(entry.name+'  '+entry.text)
   }
   redraw(mine)
 }
 function wait(){
   if(pending&&!draft){draft=pending;if(dialog)dialog.querySelector('input').value=draft}
   pending=''
   const text=t('Слишком быстро. Попробуйте через несколько секунд.','Please wait a few seconds before sending again.')
   if(dialog)dialog.querySelector('[role=status]').textContent=text
   else show(text)
 }
 function reset(){
   dialog?.close();dialog?.remove();dialog=null
   draft=pending='';log=[];sentAt=[];unread=0
 }
 function open(){
   if(!me()||dialog)return
   unread=0;mark()
   const d=dialog=document.createElement('dialog')
   d.id='room-chat'
   d.setAttribute('aria-labelledby','chat-title')
   const prompt=t('Сообщение','Message')
   d.innerHTML='<header><h2 id="chat-title">'+title()+'</h2><button type="button" class="btn round" aria-label="'+t('Закрыть','Close')+'" data-dismiss>'+icon('close')+'</button></header>'+
     '<small>'+t('Только для игроков. Хранятся последние 32 сообщения до закрытия комнаты.','Players only. The last 32 messages stay until the room closes.')+'</small>'+
     '<ol class="chat-log" tabindex="0" aria-label="'+title()+'" aria-live="polite" aria-relevant="additions"></ol>'+
     '<div class="chat-quick">'+reactions.map((e,i)=>'<button type="button" class="btn" data-reaction="'+i+'" title="'+labels()[i]+'" aria-label="'+labels()[i]+'">'+e+'</button>').join('')+'</div>'+
     '<form><input autocomplete="off" maxlength="240" enterkeyhint="send" placeholder="'+prompt+'" aria-label="'+prompt+'"><button class="btn primary round" type="submit" aria-label="'+t('Отправить','Send')+'">'+icon('arrow')+'</button></form><small role="status"></small>'
   const field=d.querySelector('input')
   field.value=draft
   field.oninput=()=>{draft=field.value;d.querySelector('[role=status]').textContent=''}
   function post(text,typed){
     if(!text||!me())return
     const now=Date.now()
     sentAt=sentAt.filter(at=>at>now-5000)
     if(sentAt.length>=5)return wait()
     if(typed)pending=text
     if(!send(text))return wait()
     sentAt.push(now)
     d.querySelector('[role=status]').textContent=''
     if(typed){field.value=draft='';field.focus()}
   }
   d.querySelector('[data-dismiss]').onclick=()=>d.close()
   d.querySelector('form').onsubmit=e=>{e.preventDefault();post(field.value.trim(),true)}
   d.querySelector('.chat-quick').onclick=e=>{
     const b=e.target.closest('button')
     if(b)post(reactions[b.dataset.reaction],false)
   }
   d.onclose=()=>{
     d.remove()
     if(dialog===d){dialog=null;document.querySelector('.chat-button')?.focus({preventScroll:true})}
   }
   document.body.append(d)
   if(followTurn(d))d.show()
   else d.showModal()
   redraw(true)
   if(matchMedia('(pointer:fine)').matches)field.focus()
 }
 return {button,reset,open,restore,receive,wait}
}
