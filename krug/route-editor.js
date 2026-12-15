'use strict'
// A board is stored in image-relative coordinates, independent of the current
// zoom, screen orientation and device pixel ratio. Only the editor decodes scans.
window.createRouteEditor=function({root,t,esc,icon,read,store,show,clone,go,back,publish,preview,inviteTest,editorActions,editTutorial,navTrigger,library=()=>read('packs',[])}){
 const $=q=>root.querySelector(q)
 let p,index,sel,tab,insert,zoom,drag,dirty,written,recovered,pending,batch
 let undo=[],redo=[],observer,fileToken=0,draftTimer,processing,sourceKey
 const pts=()=>p.board.points
 const limit=(v,min,max)=>Math.min(max,Math.max(min,v))
 const coord=x=>Math.round(limit(x,0,1)*100000)/100000
 const blankEvent=()=>({kind:'text',text:'',amount:0})
 const withAmount=k=>k==='move'||k==='score'
 const active=()=>root.dataset.page==='routeEdit'
 const title=()=>p.title.trim()||t('Игра без названия','Untitled game')
 const btn=(key,text,i,cls='',attrs='')=>'<button type="button" class="btn '+cls+'" data-re="'+key+'" '+attrs+'>'+
   (i?icon(i):'')+(text?'<span>'+esc(text)+'</span>':'')+'</button>'
 const tool=(key,text,i)=>btn(key,'',i,'re-tool','aria-label="'+esc(text)+'" title="'+esc(text)+'"')
 const label=(title,field)=>'<label class="field">'+esc(title)+field+'</label>'
 const select=(key,value,list)=>'<select data-re-field="'+key+'">'+list.map(([id,text])=>'<option value="'+esc(id)+'"'+(id===value?' selected':'')+'>'+esc(text)+'</option>').join('')+'</select>'
 const textarea=(key,value,n,placeholder)=>'<textarea rows="3" maxlength="'+n+'" data-re-field="'+key+'" placeholder="'+esc(placeholder)+'">'+esc(value)+'</textarea>'
 const small=x=>'<small>'+esc(x)+'</small>'
 const disabled=(key,value)=>{const el=$('[data-re="'+key+'"]');if(el)el.disabled=!!value}

 const blank=()=>({game:'route',version:1,title:t('Моя ходилка','My race game'),description:'',dice:6,count:1,
   board:{image:'demo',w:1440,h:900,points:[]}})
 // A library index may move and there is only one route draft slot. Check
 // the content before restoring either, without putting the scan in history.
 function packKey(pack){
   const data=JSON.stringify(pack)
   let a=2166136261,b=5381
   for(let i=0;i<data.length;i++){
     a=Math.imul(a^data.charCodeAt(i),16777619)
     b=Math.imul(b,33)^data.charCodeAt(i)
   }
   return (a>>>0).toString(36)+'-'+(b>>>0).toString(36)
 }
 function open(pack,source=null,position=null){
   clearTimeout(draftTimer)
   processing?.abort();processing=null
   fileToken++;p=pack;index=source
   sourceKey=index===null?null:packKey(pack)
   undo=[];redo=[];zoom=1;sel=pts().length?0:-1;tab=sel<0?'game':'cell'
   insert=dirty=written=recovered=pending=false;drag=null;batch=''
   if(position){
     sel=position.sel;tab=position.tab;zoom=position.zoom
     recovered=position.kind==='draft'
     if(recovered)sourceKey=index===null?null:position.source
   }
   go('routeEdit')
   restoreView(position)
 }
 function restoreView(position){
   if(position){
     const view=$('#re-view'),[x,y,w,h]=position.view
     if(view.clientWidth===w&&view.clientHeight===h)view.scrollTo(x,y)
     $('#re-inspector').scrollTop=position.scroll
   }
 }
 function snapshot(){
   // Avoid re-encoding a 200 kB string on every drag and keystroke.
   return {pack:{...p,board:{...p.board,points:clone(pts())}},sel,tab}
 }
 function before(field=''){
   if(!field||batch!==field){
     undo.push(snapshot())
     if(undo.length>60)undo.shift()
   }
   batch=field;redo=[]
 }
 function persist(){
   clearTimeout(draftTimer);draftTimer=0
   if(!dirty||written)return
   written=store('routeDraft',p)
   if(active())updateStatus()
 }
 function changed(textOnly=false){
   dirty=true;written=false
   clearTimeout(draftTimer)
   if(textOnly){updateStatus();draftTimer=setTimeout(persist,320)}
   else persist()
   if(!textOnly)refresh()
 }
 function rewind(stack,next){
   if(!stack.length||pending)return
   next.push(snapshot())
   const last=stack.pop()
   const imageChanged=last.pack.board.image!==p.board.image
   p=last.pack;sel=last.sel;tab=last.tab
   batch='';insert=false
   changed()
   if(imageChanged)replaceImage()
   reveal()
 }
 function ask(message,label,done){
   const d=document.createElement('dialog')
   d.className='panel re-dialog'
   d.setAttribute('aria-labelledby','re-question')
   d.innerHTML='<div class="stack"><h3 id="re-question">'+esc(message)+'</h3><div class="actions">'+
     btn('cancel',t('Отмена','Cancel'))+btn('accept',label,null,'primary')+'</div></div>'
   d.onclick=e=>{
     const k=e.target.closest('button')?.dataset.re
     if(!k)return
     d.close()
     if(k==='accept')done()
   }
   d.onclose=()=>d.remove()
   root.append(d);d.showModal()
 }
 function cancel(){
   const dialog=$('.re-dialog[open]')
   if(dialog){dialog.close();return true}
   if(insert){insert=false;refresh();return true}
   persist()
   if(dirty&&!written){
     ask(t('Не удалось записать черновик. Выйти без сохранения?','The draft could not be saved. Leave without saving?'),t('Выйти','Leave'),()=>{dirty=false;back()})
     return true
   }
   processing?.abort();processing=null
   fileToken++;observer?.disconnect()
   return false
 }

 function header(){
   return '<header class="re-top"><button type="button" class="btn re-tool" data-go="back" aria-label="'+t('Назад','Back')+'">'+icon('back')+'</button>'+
     '<div class="re-title"><b id="re-name">'+esc(title())+'</b><small id="re-state"></small></div>'+
     '<div class="re-tools">'+tool('undo',t('Отменить','Undo'),'undo')+tool('redo',t('Повторить','Redo'),'redo')+navTrigger()+'</div>'+
     editorActions('re')+'</header>'
 }
 function body(){
   return '<div class="re-grid">'+
     '<section class="re-panel re-work"><div class="re-toolbar">'+
       '<div class="re-tools">'+btn('upload',t('Загрузить поле','Upload board'),'upload','re-upload',
         'aria-label="'+t('Загрузить поле','Upload board')+'" title="'+t('Выберите JPG, PNG или WebP','Choose a JPG, PNG or WebP file')+'"')+
       tool('crop',t('Редактировать фото поля','Edit board photo'),'crop')+
       btn('example',t('Пример','Example'),'grid','re-example',
         'aria-label="'+t('Открыть пример','Open example')+'" title="'+t('Открыть пример','Open example')+'"')+'</div>'+
       '<div class="re-tools">'+tool('minus',t('Отдалить','Zoom out'),'minus')+tool('fit',t('Всё поле','Fit board'),'frame')+tool('plus',t('Приблизить','Zoom in'),'plus')+'</div>'+
       '<input type="file" id="re-file" hidden accept="image/png,image/jpeg,image/webp,.jpeg,.jpg,.png,.webp"></div>'+
       '<div id="re-view"><div id="re-space"><div id="re-map" aria-label="'+t('Разметка поля','Board layout')+'">'+
       '<img draggable="false" alt="" src="'+esc(window.routeImage(p.board))+'"><div id="re-overlay"></div></div></div>'+
       '<div id="re-drop" hidden>'+icon('upload')+t('Отпустите файл, чтобы загрузить поле','Drop to upload a board')+'</div></div>'+
       '<footer class="re-foot"><strong id="re-count"></strong><span id="re-help"></span><span id="re-zoom"></span></footer></section>'+
     '<aside class="re-panel re-side">'+
       '<div class="re-tabs">'+btn('tab-cell',t('Клетка','Space'),'flag')+btn('tab-game',t('Игра','Game'),'settings')+'</div>'+
       '<div id="re-inspector"></div></aside></div>'
 }
 function gamePanel(){
   const dice=Array.from({length:19},(_,i)=>[i+2,'d'+(i+2)])
   const draft=!dirty&&!recovered&&index===null&&pts().length===0?read('routeDraft'):null
   return (draft?.game==='route'&&Array.isArray(draft.board?.points)?
     '<div class="re-note">'+small(t('Есть черновик','Draft available')+' · '+draft.title)+btn('restore',t('Продолжить черновик','Resume draft'),'clock')+'</div>':'')+
     label(t('Название игры','Game title'),'<input type="text" autocomplete="off" maxlength="64" data-re-field="title" value="'+esc(p.title)+'">')+
     window.editorTutorialButton('data-re="tutorial"',p.tutorial,t,icon)+
     '<div class="re-fields">'+label(t('Кубиков','Dice'),select('count',p.count,[[1,'1'],[2,'2']]))+
       label(t('Граней','Sides'),select('dice',p.dice,dice))+'</div>'+
     label(t('Финиш','Finish'),select('finishRule',p.finishRule??'reach',[
       ['reach',t('Дойти или пройти дальше','Reach or pass')],['exact',t('Точный бросок','Exact roll')]]))+
     small(p.finishRule==='exact'?t('При переборе фишка остаётся на месте. За один шаг до финиша бросают один кубик. Сдвиг до финиша даёт победу.','On an overshoot the token stays put. Roll one die for the last step. A move event to the finish also wins.'):
       t('Побеждает тот, кто первым дойдёт до финиша или пройдёт дальше.','The first player to reach or pass the finish wins.'))+
     label(t('Описание','Description'),textarea('description',p.description,600,t('Правила и цель игры','Rules and objective')))+
     small(t('Первая точка — старт, последняя — финиш.','The first space is the start, the last is the finish.'))+
     '<div class="re-line">'+small(p.board.image==='demo'?t('Фон из примера','Example board'):p.board.w+' × '+p.board.h+' px')+
       (pts().length?btn('clear',t('Очистить путь','Clear path'),'trash','danger'):'')+'</div>'
 }
 function eventCard(ev,i,random){
   const choices=[['text',t('Текст','Message')],['move',t('Сдвиг фишки','Move token')],['skip',t('Пропуск хода','Skip a turn')],
     ['again',t('Ещё ход','Extra turn')],['score',t('Очки','Points')]]
   const amount=withAmount(ev.kind),msg=ev.kind==='text'
   return '<section class="re-event">'+
    (random?'<div class="re-line"><b>'+t('Вариант ','Option ')+(i+1)+'</b>'+tool('remove:'+i,t('Удалить вариант','Delete option'),'trash')+'</div>':'')+
    label(t('Действие','Action'),select('kind:'+i,ev.kind,choices))+
    (amount?label(ev.kind==='move'?t('Сдвиг в клетках','Move by spaces'):t('Изменение очков','Change in points'),
      '<input type="number" step="1" min="-99" max="99" data-re-field="amount:'+i+'" value="'+esc(ev.amount)+'">')+
      small(ev.kind==='move'?t('От −99 до −1 назад, от 1 до 99 вперёд. Событие на новой клетке не запускается.','Use −99 to −1 for backward, 1 to 99 for forward. The destination event will not run.'):
        t('От −99 до −1 для штрафа, от 1 до 99 для награды.','Use −99 to −1 for a penalty, 1 to 99 for a reward.')):'')+
    label(msg?t('Текст для игроков','Message for players'):t('Подпись (необязательно)','Note (optional)'),
     textarea('text:'+i,ev.text,240,msg?t('Например, возьмите карту из колоды','For example, draw a physical card'):t('Что произошло на клетке?','What happened here?')))+
    '</section>'
 }
 function mediaPanel(pt){
   if(sel===0&&!pt.clip)return ''
   const clip=p.clips?.[pt.clip]
   const wired=Object.entries(p.clips||{}).filter(([id])=>pts().some(q=>q.clip===id))
   const reused=()=>!wired.length?'':label(t('С другой клетки','Reuse a clip'),
     select('clip','',[['',t('Выберите клетку','Choose a space')],...wired.map(([id,c])=>
       [id,t('Клетка ','Space ')+(pts().findIndex(q=>q.clip===id)+1)+' · '+RouteClips.label(c,t)])]))
   const pick=(action,name,ico)=>btn('clip-'+action,name,ico,'',pending?'disabled':'')
   return '<section class="re-media"><b>'+t('Звук и видео','Audio and video')+'</b>'+
     (clip?RouteClips.controls(clip,{t,icon},true)+
       label(t('Где воспроизводить','Play on'),select('playback',pt.playback||'all',[
         ['all',t('У всех','All devices')],['host',t('Только у ведущего','Host device only')]]))+
       (pt.playback==='host'?small(t('Клип останется на устройстве ведущего. Телефоны гостей его не получат.','The clip stays on the host device. Guests do not receive it.')):'')+
       (clip.frames?(clip.pcm||clip.adpcm?pick('silence',t('Убрать звук','Remove sound'),'audio'):
          pick('track',t('Добавить звук','Add sound'),'audio')+
          small(t('Выберите WAV или MP3. Звук обрежется по длине видео.','Choose WAV or MP3. Audio will be trimmed to the clip.'))):'')+
       (!sel?small(t('На старте клип не играет.','Clips do not play on the starting space.')):''):
       '<div class="clip-choices">'+pick('audio',t('Звук','Audio'),'audio')+pick('video',t('Видео','Video'),'video')+'</div>'+
       small(t('До 1 минуты. WAV или MP3 до 32 МиБ, MP4 или WebM до 64 МиБ. Используйте файлы из проверенных источников.','Up to 1 minute. WAV or MP3 up to 32 MiB, MP4 or WebM up to 64 MiB. Use trusted files.'))+
       reused())+
     '<div role="status" id="clip-status" hidden></div>'+btn('abortMedia',t('Отменить обработку','Cancel import'),'close','','hidden')+'</section>'
 }
 function pruneClips(){
   if(!p.clips)return
   const ids=new Set(pts().map(q=>q.clip))
   const kept=Object.entries(p.clips).filter(([id])=>ids.has(id))
   if(kept.length)p.clips=Object.fromEntries(kept)
   else delete p.clips
 }
 function clipMessage(message){
   const el=$('#clip-status')
   if(!el)return show(message)
   el.textContent=message;el.hidden=false
   el.scrollIntoView({block:'nearest'})
 }
 function setClip(c){
   if(c&&!Games.route.validClip(c))return clipMessage(t('Этот клип не подходит.','This clip is not supported.'))
   const target=pts()[sel]
   if(!target)return
   const refs=new Set(pts().filter(q=>q!==target).map(q=>q.clip))
   // Copy on write. Editing a soundtrack must not affect other spaces or undo.
   const clips=Object.fromEntries(Object.entries(p.clips||{}).filter(([key])=>refs.has(key)))
   let key
   if(c){
     key=Object.keys(clips).find(id=>RouteClips.sameClip(clips[id],c))
     if(!key){
       do{key='c'+Array.from(crypto.getRandomValues(new Uint8Array(8)),n=>n.toString(16).padStart(2,'0')).join('')}while(Object.hasOwn(clips,key))
       clips[key]=c
     }
   }
   if(!Games.route.validClips(clips))return clipMessage(t('Достигнут лимит клипов. Возьмите более короткий файл или выберите клип с другой клетки.','Choose a shorter clip or reuse one already in this game.'))
   before()
   p.clips=clips
   if(key)target.clip=key
   else {delete target.clip;delete target.playback}
   pruneClips()
   changed()
   $('.re-media')?.scrollIntoView({block:'nearest'})
 }
 function clipError(code){
   return ({
     size:t('Проверьте размер файла. Звук до 32 МиБ, видео до 64 МиБ.','Check file size. Audio up to 32 MiB, video up to 64 MiB.'),
     duration:t('Выберите запись длиной до 1 минуты.','Choose a clip up to 1 minute long.'),
     dimensions:t('Выберите видео с разрешением до 1920 × 1080 или 1080 × 1920.','Choose a video up to 1920 × 1080 or 1080 × 1920.'),
     format:t('Нужен WAV PCM 16 бит, MP3, MP4 (H.264) или WebM (VP8, VP9).','Use 16-bit PCM WAV, MP3, MP4 (H.264) or WebM (VP8, VP9).'),
     timeout:t('Обработка заняла слишком много времени. Выберите другой ролик.','Processing timed out. Choose a different video.')
   })[code]||t('Не удалось прочитать файл. Выберите другой.','Unable to open the file. Choose another one.')
 }
 async function loadClip(file,kind){
   if(!file||pending||!pts()[sel])return
   const token=++fileToken,target=pts()[sel]
   const controller=processing=new AbortController()
   pending=true;updateStatus()
   RouteClips.stop()
   const current=()=>active()&&fileToken===token&&target===pts()[sel]&&!controller.signal.aborted
   const cancel=$('[data-re=abortMedia]')
   if(cancel)cancel.hidden=false
   clipMessage(t('Подготовка клипа…','Preparing clip…'))
   let noTrack=false
   try{
     const progress=n=>{
       if(n<0){noTrack=true;return}
       if(current()&&$('#clip-status'))$('#clip-status').textContent=n===100?t('Подготовка звука…','Processing audio…'):t('Подготовка видео · ','Processing video · ')+n+'%'
     }
     let c=kind==='video'?await ClipImport.video(file,progress,controller.signal):await ClipImport.audio(file)
     if(!current())return
     if(kind==='track'){
       const base=p.clips?.[target.clip]
       if(!base?.frames)return
       const samples=Math.round(RouteClips.duration(base)*12000)
       c={...base,pcm:btoa(atob(c.pcm).slice(0,samples))}
     }
     setClip(RouteClips.compact(c))
     if(noTrack&&target.clip)clipMessage(t('Дорожка не прочиталась. Добавьте звук из WAV или MP3.','Unable to read soundtrack. Add a WAV or MP3.'))
   }catch(e){
     if(current())clipMessage(clipError(e.code))
   }finally{
     if(active()&&fileToken===token){pending=false;processing=null;if(cancel)cancel.hidden=true;updateStatus()}
   }
 }
 function cellPanel(){
   const pt=pts()[sel],n=pts().length
   if(!pt)return '<div class="re-start">'+icon('nodes')+'<h3>'+t('Проложите путь','Draw a route')+'</h3>'+
     small(t('Нажмите на поле, чтобы отметить старт. Добавляйте следующие клетки по порядку. Последняя станет финишем.','Tap the board to place the start. Add spaces in sequence. The last becomes the finish.'))+'</div>'
   const end=sel===n-1,start=sel===0,events=pt.events
   const mode=events.length===0?'none':events.length===1?'fixed':'random'
   const options=[['none',t('Без события','No event')],['fixed',t('Одно событие','Single event')],['random',t('Случайное событие','Random event')]]
   return '<div class="re-line"><h3>'+t('Клетка ','Space ')+(sel+1)+' <small>/ '+n+'</small></h3>'+
      '<div class="re-tools">'+tool('prev',t('Назад на клетку','Previous space'),'back')+tool('next',t('Вперёд на клетку','Next space'),'arrow')+'</div></div>'+
     '<div class="re-edits">'+btn('insert',insert?t('Отмена вставки','Cancel insert'):t('Вставить после','Insert after'),insert?'close':'plus','','aria-pressed="'+insert+'"')+
        tool('delete',t('Удалить клетку','Delete space'),'trash')+'</div>'+
     (start||end?'<div class="re-note"><b>'+icon('flag')+(start?t('Старт','Start'):t('Финиш','Finish'))+'</b>'+
       small(start?t('Отсюда начинают все фишки. Добавьте следующую клетку нажатием на поле.','All tokens start here. Tap the board to add another space.'):
        t('Пока это последняя клетка, попадание сюда завершает игру. Добавьте следующую клетку, чтобы настроить событие на этой.','The last space ends the game. Add another space to set up an event here.'))+
       (events.length?small(t('События этой клетки временно отключены.','This space’s events are temporarily disabled.')):'')+'</div>':'')+
     ((start||end)&&!events.length?'':label(t('При попадании','On landing'),select('mode',mode,options))+
      (mode==='none'?small(t('Фишка останется здесь. Можно взять настоящую карту и прочитать её за столом.','The token stops here. Players can draw and read a physical card.')):
       (mode==='random'?small(t('Сработает один из вариантов с равной вероятностью.','One option will be chosen at random with equal probability.')):'')+
       events.map((ev,i)=>eventCard(ev,i,mode==='random')).join('')+
       (mode==='random'&&events.length<6?btn('add',t('Добавить вариант','Add option'),'plus'):'')))+mediaPanel(pt)
 }
 function updateStatus(){
   if(!$('#re-state'))return
   $('#re-name').textContent=title()
   const state=$('#re-state')
   state.textContent=pending?t('Обработка файла…','Processing file…'):
    !dirty?t('Редактор маршрута','Route editor'):
    written?t('Черновик сохранён','Draft saved'):
    draftTimer?t('Изменения…','Editing…'):t('Не удалось записать черновик','Draft could not be saved')
   state.classList.toggle('re-error',dirty&&!written&&!draftTimer)
   for(const el of root.querySelectorAll('[data-re^="clip-"],[data-re-field="clip"],[data-re-field="playback"]'))el.disabled=!!pending
   disabled('undo',!undo.length||pending)
   disabled('redo',!redo.length||pending)
   $('[data-re="crop"]').hidden=p.board.image==='demo'
   for(const action of ['preview','invite','save','example','upload','crop','tutorial'])disabled(action,pending)
   if(dirty)$('[data-re="restore"]')?.parentNode.remove()
 }
 function paintPanel(scroll=0){
   const el=$('#re-inspector')
   RouteClips.stop()
   el.innerHTML=tab==='game'?gamePanel():cellPanel()
   if(tab==='cell')RouteClips.bind(el.querySelector('.clip-widget'),p.clips?.[pts()[sel]?.clip],t)
   for(const name of ['game','cell'])$('[data-re="tab-'+name+'"]').setAttribute('aria-pressed',String(tab===name))
   disabled('prev',sel<=0);disabled('next',sel>=pts().length-1)
   disabled('insert',pts().length>=200)
   el.scrollTop=scroll
 }
 // Keep ordinary markers comfortably sized on roomy maps. On a dense route,
 // allow them to shrink with the board and grow back when the author zooms in.
 function sizeHandles(){
   const points=pts(),map=$('#re-map')
   const w=map.clientWidth,h=map.clientHeight
   let nearest=64
   for(let i=1;i<points.length;i++){
     const a=points[i]
     for(let j=0;j<i;j++){
       const b=points[j],dx=(a.x-b.x)*w
       if(Math.abs(dx)>=nearest)continue
       nearest=Math.min(nearest,Math.hypot(dx,(a.y-b.y)*h))
     }
   }
   map.style.setProperty('--re-spacing',Math.max(14,Math.floor(nearest)-3)+'px')
   map.classList.toggle('re-dense',nearest<26)
 }
 function paintMap(){
   const points=pts()
   $('#re-overlay').innerHTML='<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+
     points.map(pt=>pt.x*1000+','+pt.y*1000).join(' ')+'"/></svg>'+
    points.map((pt,i)=>{
      const state=i===0?'start':i===points.length-1?'finish':pt.events.length?'event':'plain'
      const key={start:t('Старт','Start'),finish:t('Финиш','Finish'),event:t('Событие','Event'),plain:t('Клетка','Space')}[state]
      const text=key+' '+(i+1)+(pt.clip?t(' · с клипом',' · with clip'):'')
      return '<button type="button" class="re-dot '+state+(pt.clip?' has-clip':'')+'" data-re-point="'+i+'" style="left:'+pt.x*100+'%;top:'+pt.y*100+'%" aria-label="'+
       esc(text)+'" title="'+esc(text)+'" aria-pressed="'+(i===sel)+'" tabindex="'+(i===sel?0:-1)+'">'+(i+1)+'</button>'
    }).join('')
   $('#re-count').textContent=t('Клеток · ','Spaces · ')+points.length
   $('#re-help').textContent=insert?t('Нажмите на поле для вставки после клетки ','Tap to insert after space ')+(sel+1):
     !points.length?t('Нажмите на поле, чтобы отметить старт','Tap the board to place the start'):
     t('Нажмите для добавления, тяните для перемещения','Tap to add, drag to move')
   $('#re-view').classList.toggle('re-inserting',insert)
   sizeHandles()
 }
 function refresh(scroll=0){
   paintMap();paintPanel(scroll);updateStatus()
 }
 function selectPoint(i){
   if(i<0||i>=pts().length)return
   batch='';sel=i;insert=false;tab='cell'
   refresh()
 }
 function reveal(){
   const el=$('[data-re-point="'+sel+'"]')
   if(!el)return
   const view=$('#re-view'),a=el.getBoundingClientRect(),b=view.getBoundingClientRect()
   if(a.left<b.left||a.right>b.right||a.top<b.top||a.bottom>b.bottom){
     view.scrollLeft+=a.left+a.width/2-b.left-b.width/2
     view.scrollTop+=a.top+a.height/2-b.top-b.height/2
   }
 }
 function layout(z=zoom,center=false){
   const view=$('#re-view'),map=$('#re-map')
   if(!map||!view.clientWidth||!view.clientHeight)return
   const centerPoint=pts()[sel]||{x:.5,y:.5}
   const r=map.getBoundingClientRect(),b=view.getBoundingClientRect()
   const anchor=center&&sel>=0?centerPoint:r.width&&r.height?{
    x:limit((b.left+b.width/2-r.left)/r.width,0,1),y:limit((b.top+b.height/2-r.top)/r.height,0,1)}:{x:.5,y:.5}
   zoom=limit(z,1,6)
   // Reserve a margin for the outermost handles even when x or y is exactly 0 or 1.
   const scale=Math.min((view.clientWidth-48)/p.board.w,(view.clientHeight-48)/p.board.h)*zoom
   map.style.width=Math.max(1,p.board.w*scale)+'px'
   map.style.height=Math.max(1,p.board.h*scale)+'px'
   sizeHandles()
   const after=map.getBoundingClientRect()
   view.scrollLeft+=after.left+after.width*anchor.x-b.left-b.width/2
   view.scrollTop+=after.top+after.height*anchor.y-b.top-b.height/2
   $('#re-zoom').textContent=Math.round(zoom*100)+'%'
   disabled('minus',zoom<=1);disabled('plus',zoom>=6)
 }
 function replaceImage(){
   $('#re-map img').src=window.routeImage(p.board)
   layout(1)
 }
 function eventPoint(e){
   const r=$('#re-map').getBoundingClientRect()
   return {x:coord((e.clientX-r.left)/r.width),y:coord((e.clientY-r.top)/r.height)}
 }
 function addPoint(e){
   if(pts().length>=200)return show(t('На поле уже 200 клеток.','The board already has 200 spaces.'))
   before();sel=insert?sel+1:pts().length;insert=false;tab='cell'
   pts().splice(sel,0,{...eventPoint(e),events:[]})
   changed()
 }
 function begin(e){
   if(!e.isPrimary||e.button!==0||pending)return
   const view=$('#re-view'),point=e.target.closest('[data-re-point]')
   if(!point&&!e.target.closest('#re-map'))return
   e.preventDefault()
   drag={x:e.clientX,y:e.clientY,id:e.pointerId,i:point?Number(point.dataset.rePoint):-1,left:view.scrollLeft,top:view.scrollTop}
   if(point){
     drag.start={...pts()[drag.i]}
     drag.current=point
   }
   view.setPointerCapture(e.pointerId)
 }
 function moving(e){
   if(!drag||drag.id!==e.pointerId)return
   const dx=e.clientX-drag.x,dy=e.clientY-drag.y
   if(!drag.moved&&Math.hypot(dx,dy)<5)return
   const view=$('#re-view')
   drag.moved=true
   if(drag.i<0){
     view.scrollLeft=drag.left-dx;view.scrollTop=drag.top-dy
     return
   }
   const r=$('#re-map').getBoundingClientRect()
   drag.at={x:coord(drag.start.x+dx/r.width),y:coord(drag.start.y+dy/r.height)}
   drag.current.style.left=drag.at.x*100+'%'
   drag.current.style.top=drag.at.y*100+'%'
   drag.current.classList.add('re-moving')
   const line=$('#re-overlay polyline').points.getItem(drag.i)
   line.x=drag.at.x*1000;line.y=drag.at.y*1000
 }
 function end(e){
   if(!drag||drag.id!==e.pointerId)return
   const d=drag;drag=null
   if(e.type!=='pointerup'){paintMap();return}
   if(d.i<0){if(!d.moved)addPoint(e);return}
   if(!d.at)return selectPoint(d.i)
   before();sel=d.i;tab='cell';insert=false
   Object.assign(pts()[sel],d.at)
   changed()
 }
 async function compress(img,positions){
     const width=img.naturalWidth||img.width,height=img.naturalHeight||img.height
     const factor=Math.min(1,2048/Math.max(width,height))
     const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
     ctx.imageSmoothingEnabled=true
     for(let scale=factor;scale>factor*.15;scale*=.78){
       const w=canvas.width=Math.max(1,Math.round(width*scale))
       const h=canvas.height=Math.max(1,Math.round(height*scale))
       ctx.imageSmoothingQuality='high'
       ctx.fillStyle='white';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h)
       for(const quality of [.91,.79,.64]){
         const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',quality))
         if(!blob||blob.type!=='image/jpeg')throw Error()
         if(blob.size>149980)continue
         const image=canvas.toDataURL('image/jpeg',quality)
         if(image.length<=200000)return {image,w,h,positions}
       }
     }
     throw Error()
 }
 async function loadFile(file,edit=false){
   if(!file||pending)return
   const token=++fileToken
   pending=true;updateStatus()
   try{
     const result=await PhotoEditor.board(file,{t,icon,title:t('Фото поля','Board photo'),
       active:()=>active()&&token===fileToken,points:edit?pts():[],encode:compress})
     if(!result||!active()||token!==fileToken)return
     before()
     const {positions,...image}=result
     Object.assign(p.board,image)
     if(edit)positions.forEach(({x,y},i)=>Object.assign(pts()[i],{x:coord(x),y:coord(y)}))
     else tab='cell'
     insert=false
     changed();replaceImage()
     if(!edit&&pts().length)show(t('Поле заменено, путь сохранён. Его можно очистить на вкладке «Игра».','Board replaced. To clear the existing path, open the Game tab.'))
   }catch(err){
     if(active()&&token===fileToken)show(err.message==='size'?t('Выберите поле до 16 МиБ и 32 Мп. Длинная сторона до 16 384 пикселей.','Choose a board up to 16 MiB, 32 MP and 16,384 px per side.'):t('Файл не открылся. Выберите изображение JPG, PNG или WebP.','Cannot open file. Choose a JPG, PNG or WebP image.'))
   }finally{
     if(active()&&token===fileToken){pending=false;updateStatus()}
   }
 }
 function step(delta){
   const next=sel+delta
   if(next<0||next>=pts().length)return
   selectPoint(next);reveal()
 }
 function removePoint(){
   if(!pts()[sel])return
   before();pts().splice(sel,1);pruneClips()
   sel=Math.min(sel,pts().length-1);insert=false
   changed()
 }
 function run(action){
   const error=Games.route.problem(p,t)
   if(error){
     let target=''
     if(!p.title.trim()){tab='game';target='title'}
     else if(pts().length<2)tab='cell'
     else{
       const issue=error.match(/^(?:Клетка|Space) (\d+) · .*?(\d+)\.$/u)
       if(issue){
         sel=Number(issue[1])-1;tab='cell'
         const i=Number(issue[2])-1
         target=(withAmount(pts()[sel].events[i].kind)?'amount:':'text:')+i
       }
     }
     insert=false;refresh();reveal()
     if(target)$('[data-re-field="'+target+'"]')?.focus()
     return show(error)
   }
   const ready={...p,title:p.title.trim(),description:p.description.trim()}
   persist()
   if(action==='invite'){
     if(inviteTest(ready,checkpoint()))observer?.disconnect()
   }else if(action==='preview'){
     observer?.disconnect();batch='';preview(ready,2,true)
   }else if(publish(ready,index)){
     observer?.disconnect()
     if((written||recovered)&&packKey(read('routeDraft'))===packKey(p))store('routeDraft',null)
     dirty=false
   }
 }
 function validDraft(draft){
   // Drafts can contain incomplete labels or values, but never arbitrary image sources.
   return draft?.game==='route'&&typeof draft.title==='string'&&Array.isArray(draft.board?.points)&&draft.board.points.length<=200&&
     draft.board.points.every(pt=>pt&&Array.isArray(pt.events)&&pt.events.length<=6&&pt.events.every(e=>typeof e?.text==='string'))&&
     Games.route.validate({...draft,title:'draft',board:{...draft.board,points:Array.from({length:Math.max(2,draft.board.points.length)},(_,i)=>({x:0,y:0,...draft.board.points[i],events:[]}))}})
 }
 function restore(){
   const draft=read('routeDraft')
   if(!validDraft(draft))return show(t('Черновик повреждён.','The draft is invalid.'))
   open(draft,null);recovered=true;refresh()
 }
 function checkpoint(){
   if(!active()||!p)return null
   persist()
   if(dirty&&!written)return null
   const key=packKey(p)
   let kind='draft'
   if(!dirty&&!recovered){
     if(index!==null)kind='library'
     else if(key===packKey(blank()))kind='blank'
     else if(key===packKey(window.routeExample(t)))kind='example'
   }
   if(kind==='draft'){
     const saved=read('routeDraft')
     if(saved!==null){
       if(packKey(saved)!==key)return null
     }else if(dirty||recovered||!store('routeDraft',p))return null
   }
   const view=$('#re-view')
   return {kind,key,source:sourceKey,sel,tab,zoom,scroll:$('#re-inspector').scrollTop,
    view:[view.scrollLeft,view.scrollTop,view.clientWidth,view.clientHeight]}
 }
 function resumeCheckpoint(pos){
   if(!pos||!['game','cell'].includes(pos.tab)||!Number.isInteger(pos.sel)||
     !Array.isArray(pos.view)||pos.view.length!==4||!pos.view.every(Number.isFinite)||
     typeof pos.key!=='string'||(pos.source!==null&&typeof pos.source!=='string')||
     (pos.kind==='blank'||pos.kind==='example')&&pos.source!==null||
     !Number.isFinite(pos.zoom)||pos.zoom<1||pos.zoom>6||!Number.isFinite(pos.scroll)||pos.scroll<0)return false
   const packs=library()
   const i=pos.source?packs.findIndex(g=>g?.game==='route'&&packKey(g)===pos.source):-1
   let pack
   switch(pos.kind){
     case 'blank':pack=blank();break
     case 'example':pack=window.routeExample(t);break
     case 'library':if(i<0)return false;pack=clone(packs[i]);break
     case 'draft':pack=read('routeDraft');break
     default:return false
   }
   if(!validDraft(pack)||packKey(pack)!==pos.key||pos.sel< -1||pos.sel>=pack.board.points.length)return false
   // If the original was deleted or replaced, keep the draft as a new game.
   open(pack,i<0?null:i,pos)
   return true
 }
 function action(k){
   if(document.querySelector('#tutorial-editor[open]'))return
   if(k==='abortMedia'&&processing){
     processing.abort();processing=null;pending=false;fileToken++
     return refresh($('#re-inspector').scrollTop)
   }
   if(pending)return
   switch(k){
     case 'clip-remove':return setClip(null)
     case 'clip-silence':{const {pcm,adpcm,...silent}=p.clips[pts()[sel].clip];return setClip(silent)}
     case 'clip-video':case 'clip-audio':case 'clip-track':{
       const input=document.createElement('input')
       input.type='file'
       input.accept=k==='clip-video'?'video/mp4,video/webm,.mp4,.webm':'audio/wav,audio/x-wav,audio/wave,audio/vnd.wave,audio/mpeg,audio/mp3,audio/x-mp3,audio/x-mpeg,.wav,.mp3'
       const target=pts()[sel]
       input.onchange=()=>{if(active()&&target===pts()[sel])loadClip(input.files[0],k.slice(5))}
       input.click()
       return
     }
     case 'upload':$('#re-file').click();return
     case 'crop':if(p.board.image!=='demo')loadFile(p.board.image,true);return
     case 'example':{
       const load=()=>open(window.routeExample(t),null)
       if(dirty||pts().length||p.board.image!=='demo')ask(t('Открыть пример вместо текущей игры?','Open the example in place of this game?'),t('Открыть','Open'),load)
       else load()
       return
     }
     case 'restore':return restore()
     case 'tutorial':return editTutorial(p,steps=>{
       if(JSON.stringify(steps)===JSON.stringify(p.tutorial))return
       before()
       if(steps)p.tutorial=steps
       else delete p.tutorial
       // Flush the complete edit without rebuilding the scrollable inspector.
       $('[data-re=tutorial] [data-tutorial-count]').textContent=steps?.length??0
       changed(true);persist()
     })
     case 'invite':case 'preview':case 'save':return run(k)
     case 'tab-game':case 'tab-cell':batch='';tab=k.substring(4);insert=false;return refresh()
     case 'undo':return rewind(undo,redo)
     case 'redo':return rewind(redo,undo)
     case 'plus':return layout(zoom*1.35,true)
     case 'minus':return layout(zoom/1.35,true)
     case 'fit':return layout(1)
     case 'next':return step(1)
     case 'prev':return step(-1)
     case 'delete':return removePoint()
     case 'insert':insert=!insert;return refresh()
     case 'clear':return ask(t('Удалить все клетки и их события?','Remove all spaces and events?'),t('Очистить','Clear'),()=>{
       before();p.board.points=[];pruneClips();sel=-1;tab='cell';insert=false;changed()
     })
     case 'add':{
       const events=pts()[sel].events
       if(events.length>=6)return
       before();events.push(blankEvent());changed()
       $('[data-re-field="kind:'+(events.length-1)+'"]')?.focus()
       return
     }
   }
   if(k.startsWith('remove:')){
     const scroll=$('#re-inspector').scrollTop
     before()
     pts()[sel].events.splice(Number(k.substring(7)),1)
     changed()
     $('#re-inspector').scrollTop=scroll
   }
 }
 function click(e){
   const target=e.target.closest('button')
   if(!target||target.disabled)return
   if(target.dataset.re)return action(target.dataset.re)
   if(target.hasAttribute('data-re-point')&&e.detail===0)selectPoint(Number(target.dataset.rePoint))
 }
 function value(e){
   const field=e.target.dataset.reField
   if(!field)return
   const picker=e.target.tagName==='SELECT'
   if((e.type==='change')!==picker)return
   const [key,id]=field.split(':'),v=e.target.value
   const scroll=$('#re-inspector').scrollTop
   const events=pts()[sel]?.events,ev=events?.[id]
   if(key==='clip')return v&&p.clips?.[v]&&setClip(p.clips[v])
   before(picker?'':field)
   switch(key){
     case 'title':case 'description':case 'finishRule':p[key]=v;break
     case 'playback':pts()[sel].playback=v;break
     case 'dice':case 'count':p[key]=Number(v);break
     case 'mode':{
       if(v==='none')events.length=0
       else if(v==='fixed')events.splice(0,events.length,events[0]||blankEvent())
       else while(events.length<2)events.push(blankEvent())
       break
     }
     case 'kind':ev.kind=v;ev.amount=withAmount(v)?ev.amount||1:0;break
     case 'amount':ev.amount=Number(v);break
     case 'text':ev.text=v;break
   }
   changed(!picker)
   if(picker){
     $('#re-inspector').scrollTop=scroll
     $('[data-re-field="'+field+'"]')?.focus({preventScroll:true})
   }
 }
 function key(e){
   if(e.defaultPrevented||e.target.closest?.('#tutorial-editor')||document.querySelector('#tutorial-editor[open]'))return false
   if(!active()||$('.re-dialog[open]')||e.isComposing)return false
   if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='s'){
     e.preventDefault();action('save');return true
   }
   if(e.target.matches?.('input,textarea,select'))return false
   if((e.ctrlKey||e.metaKey)&&['z','y'].includes(e.key.toLowerCase())){
     e.preventDefault();action(e.shiftKey||e.key.toLowerCase()==='y'?'redo':'undo');return true
   }
   if(e.target.hasAttribute?.('data-re-point')){
     if(['Delete','Backspace'].includes(e.key)){e.preventDefault();removePoint();return true}
     if(['ArrowRight','ArrowLeft','ArrowUp','ArrowDown'].includes(e.key)){
       e.preventDefault();step(e.key==='ArrowRight'||e.key==='ArrowDown'?1:-1)
       $('[data-re-point="'+sel+'"]')?.focus({preventScroll:true})
       return true
     }
   }
   return false
 }
 function mount(){
   const view=$('#re-view'),grid=$('.re-grid'),file=$('#re-file')
   $('.re-top').onclick=grid.onclick=click
   grid.oninput=grid.onchange=value
   file.onchange=()=>{const f=file.files[0];file.value='';loadFile(f)}
   view.onpointerdown=begin;view.onpointermove=moving
   view.onpointerup=view.onpointercancel=view.onlostpointercapture=end
   view.ondragover=e=>{e.preventDefault();$('#re-drop').hidden=false}
   view.ondragleave=e=>{if(!view.contains(e.relatedTarget))$('#re-drop').hidden=true}
   view.ondrop=e=>{e.preventDefault();$('#re-drop').hidden=true;loadFile(e.dataTransfer?.files[0])}
   refresh()
   observer?.disconnect()
   // Anchor resize to the selected cell. The old viewport centre measured
   // after a rotation belongs to the new pane and otherwise drifts each time.
   let width=view.clientWidth,height=view.clientHeight
   observer=new ResizeObserver(()=>{
     if(!view.isConnected||view.clientWidth===width&&view.clientHeight===height)return
     width=view.clientWidth;height=view.clientHeight
     layout(zoom,true)
   })
   observer.observe(view);layout(zoom,true)
 }
 window.addEventListener('pagehide',persist)
 return {blank,open,restore,checkpoint,resumeCheckpoint,restoreView,header,body,mount,cancel,key,invite:()=>action('invite')}
}
