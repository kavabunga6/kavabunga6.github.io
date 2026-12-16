'use strict'
;(()=>{
const $=q=>document.querySelector(q), root=$('#app')
const read=(k,f=null)=>{try{return JSON.parse(localStorage.getItem('circle.'+k))??f}catch{return f}}
const store=(k,obj)=>{try{localStorage.setItem('circle.'+k,JSON.stringify(obj));return true}catch{return false}}
const clone=x=>JSON.parse(JSON.stringify(x))
const gen=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),n=>n.toString(16).padStart(2,'0')).join('')
const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;')
const native=window.Native, net=window.Transport, system=matchMedia('(prefers-color-scheme: dark)')
const version='0.36.1'
const author={ru:'Николай Кондрашин',en:'Nikolay Kondrashin',heart:'https://boosty.to/kavabunga6',mail:'devkondrashin@gmail.com',handle:'kavabunga6'}
author.github='https://github.com/'+author.handle
const prefs=read('prefs',{}),t=(ru,en)=>lang()==='ru'?ru:en
const lang=()=>prefs.lang||(/^ru/i.test(navigator.language)?'ru':'en')
const tr=x=>typeof x==='string'?x:x&&t(x.ru,x.en)
const gameList=()=>({
  route:[t('Ходилка','Race game'),t('Бросайте кубики и доберитесь до финиша первым.','Roll the dice and reach the finish first.')],
  flow:[t('Своя игра','Custom game'),t('Игра из конструктора','Made in the builder')],
  town:[t('Город теней','City of Shadows'),t('Тайные роли и голосование','Secret roles and voting')],
  match:[t('В масть','Suit or Rank'),t('Сбросьте все карты первым','Be first to empty your hand')],
  draughts:[t('Русские шашки','Russian draughts'),t('Партия на доске 8 × 8','Classic 8 × 8 board')],
  story:[t('Рейс 00:17','The 00:17 Ferry'),t('Расследование с развилками','Branching mystery')],
  rpg:[t('Ролевая кампания','Roleplaying campaign'),t('Герои, броски и журнал мастера','Heroes, dice and GM log')],
  cards:[t('Свободный стол','Free table'),t('Свои правила и личные карты','Your own rules and private hands')]
})
const gameTitle=p=>builtInTitle(p?.cover,tr(p?.title))
const name=(g,p={})=>esc(gameTitle(p)||gameList()[g][0])
function theme(){
 const d=prefs.theme==='dark'||(prefs.theme!=='light'&&system.matches)
 document.documentElement.dataset.theme=d?'dark':'light'
 document.documentElement.lang=lang()
 document.title=t('Круг','Table Circle')
 $('meta[name=theme-color]').content=d?'#11111f':'#f5f5fb'
 native?.theme?.(d)
}
system.addEventListener?.('change',theme)
const key=read('identity')||gen()
store('identity',key)
function nextNumber(list,manual){
 return list.reduce((max,x)=>!!x.manual===manual&&Number.isSafeInteger(x.saveNumber)?Math.max(max,x.saveNumber):max,0)+1
}
// Keep one copy of each scanned board or illustrated game across snapshots.
// The reference stays inside the same atomic storage write. Removing a game
// from the library or deleting any one save cannot orphan the other copies.
function writeSaves(list){
 const known=new Map()
 return store('saves',list.map((row,i)=>{
   if(row.mode==='online')row={...row,players:row.players.map(({token,...player})=>player)}
   if(row.game!=='route'&&!(row.game==='flow'&&Games.flow.photoChars(row.pack)))return row
   const key=JSON.stringify(row.pack)
   if(!known.has(key)){known.set(key,i);return row}
   const {pack,...rest}=row
   return {...rest,[row.game==='route'?'routePack':'flowPack']:known.get(key)}
 }))
}
function saveList(raw=read('saves',[])){
 if(!Array.isArray(raw))return []
 for(const row of raw){
   const field=row?.game==='route'?'routePack':row?.game==='flow'?'flowPack':null
   if(!field||row.pack||!Number.isInteger(row[field]))continue
   const source=raw[row[field]]
   if(source?.game===row.game)row.pack=source.pack
   delete row[field]
 }
 const list=raw.filter(x=>Table.usable(x))
 for(const s of list)if(s.mode==='online')for(const p of s.players)delete p.token
 // Older snapshots have no serial. Number oldest first, keeping their original order and ids.
 let copy=nextNumber(list,true),auto=nextNumber(list,false)
 for(let i=list.length-1;i>=0;i--)if(!list[i].saveNumber)list[i].saveNumber=list[i].manual?copy++:auto++
 return list
}
let saves=saveList(),packs=read('packs',[]), page='home',mode='local',game='town',pack={},members=[],room=null,info={},snapshot=null,local={},host=false,waiting=false,seq=0,devices=[],ticket='',where='',address='',invite='',trouble='',method='',btime,notice,waitID,who='p0',blocked=false,autoRoom='',joinForm='',focusField='',stack=[],editing=null,saveId=null
let guestName=prefs.name||'',setupName=guestName,quantity=4,autoSeat=true,simPlayers=[],savedDrafts={},activeSlot=0
let trial=false
const canBot=(g,p)=>Games[g].bots&&(g!=='flow'||p.bots!=='off')
const canEdit=window.canEditGames
// The physical device decides whether editing is available. The size of the
// current window decides the layout, even in split view or a floating window.
const interfaceScales=['auto','90','100','120']
const selectedScale=()=>interfaceScales.includes(prefs.uiScale)?prefs.uiScale:'auto'
const mobileUI=!!native||matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>1
const tabletUI=mobileUI&&canEdit
if(mobileUI)document.documentElement.dataset.mobile=tabletUI?'tablet':'phone'
function fitInterface(){
 const doc=document.documentElement
 const width=doc.clientWidth,height=doc.clientHeight
 if(!width||!height)return
 const mode=selectedScale()
 // Use both dimensions so an ultrawide or a short split window can still
 // fit the controls. Explicit accessibility settings keep their own scale.
 const desktopScale=100+Math.round(Math.min((width-1440)/28,(height-800)/16))
 const automatic=tabletUI?Math.max(100,Math.min(118,100+Math.round((width-504)/42))):
   mobileUI?100:Math.max(100,Math.min(180,desktopScale))
 const percent=mode==='auto'?automatic:Number(mode)
 const scale=percent+'%'
 if(doc.style.getPropertyValue('--interface-scale')!==scale)doc.style.setProperty('--interface-scale',scale)
 const readout=$('#interface-size')
 if(readout)readout.textContent=t('Окно ','Window ')+width+' × '+height+' · '+scale
}
fitInterface()
let resizeFrame
window.addEventListener('resize',()=>{
 fitInterface()
 // Preserve the node, caret and draft. A column can move below the board
 // when the keyboard opens or the tablet window becomes narrower.
 cancelAnimationFrame(resizeFrame)
 const field=document.activeElement
 if(!field?.matches('textarea,select,input:not([type=hidden],[type=range],[type=file])'))return
 resizeFrame=requestAnimationFrame(()=>{
   if(field!==document.activeElement||!field.isConnected)return
   const box=field.getBoundingClientRect()
   if(box.top<0||box.bottom>innerHeight||box.left<0||box.right>innerWidth)
     field.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'})
 })
})
let studio=null,routeEditor=null,trialContext=null,onlineTrial=null,townTutorial
async function editTutorial(p,apply){
 if(!canEdit||$('#tutorial-editor[open]'))return
 const origin=page
 if(!window.openTutorialEditor&&!await window.prepareStudio())return show(t('Не удалось загрузить конструктор.','Could not load the builder.'))
 if(page!==origin||$('#tutorial-editor[open]'))return
 const plainTitle=p.title?.trim()||t('Моя игра','My game')
 window.openTutorialEditor({t,icon,esc,steps:p.tutorial?clone(p.tutorial):undefined,
   preview(steps,button){
     if(!GameGuide.validTutorial(steps))return invalid()
     // A draft preview has no completion key. It cannot consume the player's first lesson.
     lessons.open({g:p.game,title:esc(plainTitle),plainTitle,preview:true,details:{tutorial:steps}},button)
   },
   save(steps){
     if(page!==origin||steps!==undefined&&!GameGuide.validTutorial(steps))return invalid()
     apply(steps?clone(steps):undefined)
   }
 })
 const dialog=$('#tutorial-editor[open]')
 if(dialog)guardOverlay(dialog)
}
async function openRoute(index=null,demo=false,copy=null,draft=null){
 if(!canEdit)return
 const origin=page
 if(!await window.prepareStudio())return show(t('Не удалось загрузить конструктор.','Could not load the builder.'))
 if(page!==origin)return
 routeEditor??=window.createRouteEditor({root,t,esc,icon,read,store,show,clone,go,back,editTutorial,navTrigger,library:()=>packs,
  publish(p,i){
   if(i!==null&&packs[i]?.game!=='route')return false
   const issue=Games.route.problem(p,t)
   if(issue){show(issue);return false}
   editing=i
   return saveAuthored(clone(p))
  },preview:previewGame,inviteTest,editorActions})
 if(draft){
  studio??=initStudio()
  if(routeEditor.resumeCheckpoint(draft)){stack=['home','studio'];return}
  return openStudio()
 }
 if(index==='draft')return routeEditor.restore()
 const p=copy?clone(copy):index!==null?clone(packs[index]):demo?routeExample(t):routeEditor.blank()
 routeEditor.open(p,index)
}
async function openStudio(index=null,copy=null){
 if(!canEdit)return
 const origin=page
 if(!studio){
   const ready=await window.prepareStudio()
   if(page!==origin||index!==null&&index!==editing)return
   if(!ready)return show(t('Не удалось загрузить конструктор. Попробуйте ещё раз.','Could not load the builder. Please try again.'))
   if(!studio)studio=initStudio()
 }
 if(copy)return studio.fromPack(copy)
 if(index===null){studio.resetGallery();go('studio')}
 else studio.edit(index)
}
// The rail and the builder's "My games" tab count the same projects, even before the editor loads.
function studioProjects(drafts=read('designs',[])){
 const saved=packs.map((g,i)=>({g,i})).filter(({g})=>['flow','route','town'].includes(g.game))
 const board=read('routeDraft'),boardDraft=board?.game==='route'&&Array.isArray(board.board?.points)?board:null
 return {saved,boardDraft,count:saved.length+(Array.isArray(drafts)?drafts.length:0)+(boardDraft?1:0)}
}
const initStudio=()=>window.createStudio({t,esc,icon,read,store,gen,show,clone,go,back,root,editTutorial,navTrigger,studioProjects,library:()=>packs,
 publish(p,index){editing=index;return saveAuthored(clone(p))},
 preview:previewGame,inviteTest,editorActions})
function editorActions(kind){
 const route=kind==='re'
 const button=(action,label,image,style='editor-icon')=>'<button type="button" class="btn '+style+'" data-'+kind+'="'+action+'" aria-label="'+label+'" title="'+label+'">'+icon(image)+'<span>'+label+'</span></button>'
 return '<div class="editor-actions '+(route?'re-tools':'st-main-actions')+'">'+
    button(route?'preview':'test',t('Проба',route?'Playtest':'Test'),'play')+
    button('invite',t('Позвать на тест','Invite to test'),'users','')+
    button(route?'save':'publish',t('Сохранить','Save'),'save','primary editor-icon')+'</div>'
}
// Hosting a draft uses the normal online transport. Keep the editor and undo
// stacks alive locally. A reload needs only the existing draft locator.
function inviteTest(p,draft){
 if(!draft)return show(t('Не удалось сохранить черновик. Освободите место и повторите.','Could not save your draft. Free up storage and try again.'))
 if(!localGames.validPack(p))return show(t('Проверьте настройки и размер игры.','Check the game settings and file size.'))
 const previous={game,pack,editing,sampleKey,defaultRules,mode,configId,gamePath,setupName,quantity,seatLimit,autoSeat,simPlayers,serverDraft,stack:stack.slice()}
 pickGame(p.game,null,p,'',{editor:page,draft,previous})
 return true
}
const testPath=editor=>editor==='routeEdit'?'studio/board':'studio/graph'
function returnToDraft(){
 const {editor,draft,previous}=onlineTrial
 onlineTrial=null
 if(!previous){
   return loadScreen(testPath(editor),{draft}).then(()=>{
     if(page===editor)stack=['home','studio']
     else if(page==='studio')stack=['home']
   })
 }
 ;({game,pack,editing,sampleKey,defaultRules,mode,configId,gamePath,setupName,quantity,seatLimit,autoSeat,simPlayers,serverDraft,stack}=previous)
 routeBack=true
 try{go(editor,false)}finally{routeBack=false}
 const active=editor==='forge'?studio:routeEditor
 active.restoreView(draft)
 $('.editor-actions [data-re="invite"],.editor-actions [data-studio="invite"]')?.focus({preventScroll:true})
}
function previewGame(p,count,bots){
   trialContext={page,stack:stack.slice(),game,pack,mode,members,editing,who}
   // The custom Mafia form holds its own unsaved inputs and expanded rules.
   if(page==='editor')trialContext.town={form:$('#editor'),tutorial:townTutorial,scroll:window.scrollY}
   pack=clone(p);game=p.game;mode='local';host=true;trial=true
   members=Array.from({length:count},(_,i)=>({id:'p'+i,bot:!!i&&bots,name:i&&bots?playerName(i):t('Игрок ','Player ')+(i+1)}))
   setupRoom();startGame()
   if(!room.party)finishTrial()
}
function finishTrial(){
 clearTimeout(btime);host=false;room=null;members=[];snapshot=null;waiting=false;blocked=false;trial=false
 const ctx=trialContext
 trialContext=null
 clearPrivate()
 ;({stack,game,pack,mode,members,editing,who}=ctx)
 go(ctx.page,false)
 if(ctx.town){
   townTutorial=ctx.town.tutorial
   $('#editor').replaceWith(ctx.town.form)
   window.scrollTo(0,ctx.town.scroll)
   $('#editor [data-go="townTest"]').focus({preventScroll:true})
 }
}
const titles=()=>({mcp:t('Подключить ИИ','Connect AI'),mcpGame:t('Игра от ИИ','AI game preview'),features:t('Возможности Круга','Explore Table Circle'),rooms:t('Мои комнаты','My rooms'),resumeSite:t('Продолжить партию','Resume game'),archive:t('Файл партии','Game backup'),roomAuth:t('Доступ к комнате','Room access'),catalog:t('Об игре','About the game'),evenings:t('Встречи и статистика','Meetings and stats'),gather:t('Создать комнату','Create room'),group:t('Сохранить компанию','Save group'),configure:t('Настройки игры','Game settings'),addPerson:t('Добавить игрока','Add player'),seatPrompt:t('Смена телефона','Change phone'),park:t('Вернуться в комнату?','Return to room?'),studio:t('Конструктор игр','Game builder'),forge:t('Редактор игры','Game editor'),home:t('Начать игру','New game'),config:t('Новая партия','New game'),join:t('Вход в комнату','Join a room'),lobby:t('Комната','Room'),waiting:t('Подключение','Connecting'),settings:t('Настройки','Settings'),about:t('Об игре','About'),saves:t('Мои партии','Saved games'),editor:t('Своя Мафия','Custom Mafia'),menu:t('Меню партии','Game menu'),tools:t('Кубики и счётчик','Dice and counter'),exit:closingRoom()?t('Закрыть комнату?','Close room?'):!host&&snapshot?t('Выйти из комнаты?','Leave room?'):t('Выйти из партии?','Leave this game?'),gate:t('Смена игрока','Pass the device'),renameSave:t('Название копии','Name your copy'),drop:t('Удалить сохранение?','Delete save?'),forget:t('Убрать игру?','Remove game?'),permission:t('Устройства рядом','Nearby devices'),error:roomEnded?t('Комната закрыта','Room closed'):t('Нет связи','Connection lost'),cast:t('Игроки','Players'),help:t('Помощь','Help')})
function show(text){$('#feedback').textContent=text;clearTimeout(notice);notice=setTimeout(()=>$('#feedback').textContent='',3700)}
function go(next,remember=true){
 if(next==='join'){
   if(role==='tv')guestName=prefs.name||''
   role='player'
   joinDrafts={}
 }
 const returningFromInfo=next==='play'&&localTableInfo()
 if(['play','gate','lobby','waiting','error'].includes(next))browsingRoom=false
 if(page==='exit'&&next!=='exit'){afterExit=null;discardTarget=null}
 if(next!=='config')randomList=null
 if(page==='exit'&&next!=='exit')switchTo=''
 if(page==='archive'&&next!==page)portable=null
 if(!canEdit&&['studio','forge','editor','routeEdit'].includes(next))return
 if(next!==page)$('#feedback').textContent=''
 if(page==='home')homeScroll=scrollY
 if(next==='editor'&&page!==next)townTutorial=townSource().tutorial
 if(next==='menu'&&page!=='renameSave')lastCopy=null
 if(remember&&page!==next)stack.push(page)
 const returning=page==='cast'&&next==='play'
 page=next;paint()
 if(returningFromInfo)resumeLocalBots()
 if(next!=='cast'&&!returning&&next!=='exit')window.scrollTo(0,next==='home'?homeScroll:0)
 if(returning)root.querySelector('[data-go="cast"].round')?.focus({preventScroll:true})
}
function back(system=false){
 if($('#game-review[open]'))return $('#game-review').close()
 if($('#online-club[open]'))return $('#online-club').close()
 if(skipDialog.open)return skipDialog.close()
 if(disconnectDialog.open)return waitForPlayer()
 if(lessons.visible())return lessons.back()
 if(layout.editing())return layout.cancel()
 if($('#game-guide[open]'))return $('#game-guide').close()
 if($('#bot-picker[open]'))return $('#bot-picker').close()
 if($('#photo-editor[open]'))return $('#photo-editor[open]').close()
 if(closing)return
 if($('#room-chat[open]'))return $('#room-chat').close()
 const hostDialog=$('#host-switch[open],#host-offer[open]')
 if(hostDialog){hostDialog.requestClose?.();return}
 if($('#library-drawer[open]'))return $('#library-drawer').dismiss()
 if(page==='home'&&closeLibraryMenu())return
 if($('#ts-write-dialog[open]'))return $('#ts-write-dialog').close()
 const editorModal=$('#tutorial-editor[open],#card-looks[open],#workshop-dialog[open],#simulator-dialog[open],#tour-dialog[open],#fx-dialog[open]')
 if(editorModal){
   if(editorModal.requestClose)editorModal.requestClose()
   else if(editorModal.dispatchEvent(new Event('cancel',{cancelable:true})))editorModal.close()
   return
 }
 const report=$('#problem-dialog[open],#passport-dialog[open],#sources-dialog[open],#pack-update[open]')
 if(report)return report.close()
 if($('#dk-gallery[open]'))return $('#dk-gallery').close()
 if($('#story-finale[open]'))return StoryFinale.close()
 if($('#rp-results[open]'))return $('#rp-results [data-rp-close]').click()
 if(page==='configure'&&configureSource){
   game=configureSource.game;pack=configureSource.pack;defaultRules=configureSource.original;configureSource=null
 }
 if(page==='play'&&snapshot?.role)return go('exit')
 if(outfit.close())return
 if(page==='settings'&&confirmProfileExit())return
 if(closeScale())return
 if(trial&&['menu','play','gate'].includes(page))return finishTrial()
 if(onlineTrial&&page==='config')return returnToDraft()
 if(page==='routeEdit'&&routeEditor.cancel())return
 if(page==='forge'&&studio.cancel())return
 if(page==='home'&&category!=='all')return handle('allRows')
 if(page==='home'&&browsingRoom)return resumeTable()
 if(page==='home'){native?.finishApp?.();return}
 if(page==='play'||page==='gate'){go('menu');return}
 if(['lobby','waiting'].includes(page)){go('exit');return}
 if(page==='error'||page==='roomAuth'||page==='resumeSite'){leave();return}
 if(page==='menu'){
   if(system&&!onlineTrial){
     if(mode==='local')return confirmExit(true)
     return roomHome()
   }
   stack=[];go(blocked?'gate':'play',false);resumeLocalBots();return
 }
 previousPage()
}
const cmd=(act,label,ico='',css='',attrs='')=>'<button type="button" class="btn '+css+'" data-go="'+esc(act)+'" '+attrs+'>'+(ico?icon(ico):'')+label+'</button>'
const short=(act,label,i,css='')=>cmd(act,'',i,'round '+css,'aria-label="'+esc(label)+'" title="'+esc(label)+'"')
const submit=(label,cls='primary')=>'<button type="submit" class="btn '+cls+'">'+label+'</button>'
const textField=(label,k,value='',limit=24,req=true,placeholder='')=>'<label class="field">'+label+'<input autocomplete="off" name="'+esc(k)+'" maxlength="'+limit+'" '+(req?'required':'')+' placeholder="'+esc(placeholder)+'" value="'+esc(value)+'"></label>'
const seg=(tag,entries,val)=>'<div class="segment switcher '+tag+'">'+entries.map(([key,label])=>cmd(tag+':'+key,label,({system:'device',light:'sun',dark:'moon',local:'device',online:'globe',lan:'wifi',bt:'bluetooth'})[key],'','aria-pressed="'+(val===key)+'"')).join('')+'</div>'
const data=obj=>'data-act="'+esc(JSON.stringify(obj))+'"'
const baseUI=()=>({t,esc,data,icon,local,pack})
const outfit=createCardOutfit({root,prefs,store,show,t,icon})
const experience=createExperience({t,esc,icon,read,store,show,root,handle,tabletopArt})
const guideOn=()=>prefs.hints!==false
const guidedGame=k=>['backgammon','durak','match','marriage','thousand','rummy','eights','poker','draughts','ochko'].includes(k)
const guideLabel=()=>t('Подсказки ходов','Move hints')
const guideField=()=>'<label class="pt-pref"><span><strong>'+guideLabel()+'</strong><small>'+
 (page==='settings'?t('Подсвечивать доступные ходы и блокировать неподходящие карты или клетки.','Highlight legal moves and disable unavailable cards or squares.'):
  game==='draughts'||pack?.nodes?.some(n=>n.rules==='backgammon')?t('Подсвечивать шашки и клетки для хода. Ошибка не тратит ход.','Highlight movable pieces and destination squares. Invalid moves cost no turn.'):
  t('Подсвечивать доступные ходы и блокировать неподходящие карты. Ошибка не тратит ход.','Highlight legal moves and disable unplayable cards. Invalid moves cost no turn.'))+
 t(' Действует во всех играх на этом устройстве.',' Applies to all games on this device.')+
 '</small></span><input type="checkbox" role="switch" aria-label="'+guideLabel()+'" data-hints '+(guideOn()?'checked':'')+'></label>'
function autoMeldField(compact=false){
 const label=t('Автомарьяж','Auto-declare')
 const help=t('При заходе с короля или дамы из пары объявлять марьяж. С четырьмя тузами — при заходе с туза. Только на этом устройстве.','Declare when leading a king or queen from a pair, or an ace with four aces. Only on this device.')
 return '<label class="pt-pref ts-auto"><span><strong>'+label+'</strong>'+(compact?'':'<small>'+help+'</small>')+
   '</span><input type="checkbox" role="switch" aria-label="'+label+'" data-ts-auto '+(prefs.autoMeld===true?'checked':'')+'></label>'
}
function guideButton(){
 const g=snapshot.game==='flow'?snapshot.v.node?.rules:snapshot.game
 if(!guidedGame(g)||snapshot.done||snapshot.v.table?.done)return ''
 const label=guideLabel()+(guideOn()?t(' включены',' on'):t(' выключены',' off'))
 return cmd('hints','<span>'+t('Подсказки','Hints')+'</span>','spark','pt-toggle','aria-pressed="'+guideOn()+'" title="'+label+'" aria-label="'+label+'"')
}
function setHints(on){
 prefs.hints=on
 if(!store('prefs',prefs))return show(t('Настройка действует до перезагрузки.','Setting applies until reload.'))
}
// Device-local display options. A modal lives outside the replaceable turn
// markup so the host can keep moving a slider while a bot is playing.
const scaleParts={
 tableScale:{match:'.pt-wrap',icon:'grid',label:['Стол','Table'],range:35},
 cardScale:{match:'[data-fan]',icon:'cards',label:['Карты в руке','Cards in hand'],range:35},
 seatScale:{match:'.pt-person,.kd-player,.bg-person,.rp-seat,.st-person,.fp-person',icon:'users',label:['Игроки','Players'],range:25},
 scoreScale:{match:'.pt-score,.cl-total,.dk-score,.kd-count,.bg-count,.rp-seat small,.st-health,.st-stats,.fp-stats,.fp-glance:not(:empty),.fp-score',icon:'crown',label:['Счёт и показатели','Scores and stats'],range:25},
 logScale:{match:'.moves,.fp-entry,.st-journal .st-feed,.st-index [data-draft^="story-log-"] .st-prose',icon:'clock',label:['Журнал ходов','Move history'],range:25}
}
function scaleValue(key){
 const {range}=scaleParts[key],value=prefs[key]
 return Number.isFinite(value)?Math.max(100-range,Math.min(100+range,Math.round(value/5)*5)):100
}
function applyScale(){
 for(const key of Object.keys(scaleParts))root.style.setProperty('--'+key,scaleValue(key)/100)
}
applyScale()
function closeScale(){
 const dialog=$('#table-size')
 if(!dialog)return false
 dialog.close()
 dialog.remove()
 $('[data-go=sizing]')?.focus({preventScroll:true})
 return true
}
// The journal can move to the title bar on a phone. Keep its controls available
// there, and retain slider focus through a repaint if the visible parts are unchanged.
function scaleKeys(){
 return Object.keys(scaleParts).filter(key=>root.querySelector(scaleParts[key].match))
}
function sizeControl(){
 // Shared screens and spectators have a clock instead of the player toolbar.
 const toolbar=root.querySelector('.bar .inline')
 if(!toolbar){closeScale();return}
 const keys=scaleKeys()
 // The board stays visible behind a results dialog. Keep the toolbar the same height.
 if(!keys.length||root.querySelector('[data-outcome]:not(dialog)')){closeScale();return}
 if(root.querySelector('dialog[data-outcome][open]'))closeScale()
 const label=t('Масштаб','Scale')
 toolbar.insertAdjacentHTML('afterbegin',cmd('sizing','', 'zoomIn','round pt-size-button',
   'aria-haspopup="dialog" aria-label="'+label+'" title="'+label+'"'))
 const dialog=$('#table-size')
 if(dialog)syncScaleRows(dialog,keys)
}
function updateScaleRow(input){
 const value=Number(input.value),row=input.closest('.size-row')
 row.querySelector('output').value=value+'%'
 input.setAttribute('aria-valuetext',value+'%')
 for(const button of row.querySelectorAll('[data-by]')){
  const next=value+Number(button.dataset.by)
  button.disabled=next<Number(input.min)||next>Number(input.max)
 }
}
function syncScaleRows(dialog,keys){
 const signature=keys.join(' ')
 if(dialog.dataset.parts===signature)return
 const focus=dialog.querySelector('input:focus')?.id
 dialog.dataset.parts=signature
 dialog.querySelector('.size-rows').innerHTML=keys.map(key=>{
   const part=scaleParts[key],title=t(...part.label)
   const step=by=>'<button type="button" class="btn round" aria-label="'+title+(by>0?' +':' −')+'" data-by="'+by+'">'+icon(by>0?'plus':'minus')+'</button>'
   return '<div class="size-row"><label for="'+key+'">'+icon(part.icon)+title+'</label><output for="'+key+'"></output>'+
    '<div class="size-range">'+step(-5)+'<input id="'+key+'" type="range" min="'+(100-part.range)+'" max="'+(100+part.range)+
    '" step="5" value="'+scaleValue(key)+'">'+step(5)+'</div></div>'
 }).join('')
 for(const input of dialog.querySelectorAll('input'))updateScaleRow(input)
 if(focus)(dialog.querySelector('#'+focus)||dialog.querySelector('input'))?.focus({preventScroll:true})
}
function outfitButton(){
 return cmd('cardLooks',t('Оформление карт','Card style'),'cards','ex-shortcut','aria-haspopup="dialog"')
}
function openScale(){
 const button=$('[data-go=sizing]')
 if(!button||$('#table-size'))return
 const dialog=document.createElement('dialog')
 dialog.id='table-size'
 dialog.setAttribute('aria-labelledby','size-heading')
 dialog.innerHTML='<header><h2 id="size-heading">'+t('Масштаб','Scale')+'</h2>'+short('closeScale',t('Закрыть','Close'),'close')+'</header>'+
  '<div class="size-rows"></div>'+cmd('resetScale',t('Сбросить до 100%','Reset to 100%'),'undo')+layoutButton()+
  (root.querySelector('.cl-game,.du-card,.kc-card,.du-back,.cl-card')?outfitButton():'')
 syncScaleRows(dialog,scaleKeys())
 function commit(input){
  if(input){
   prefs[input.id]=Number(input.value)
   updateScaleRow(input)
  }else{
   for(const el of dialog.querySelectorAll('input')){
    el.value=100
    prefs[el.id]=100
    updateScaleRow(el)
   }
  }
  applyScale()
  if(!store('prefs',prefs))show(t('Настройка действует до перезагрузки.','Setting applies until reload.'))
 }
 dialog.addEventListener('input',e=>commit(e.target))
 dialog.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(b?.dataset.go==='closeScale')return closeScale()
   if(b?.dataset.go==='arrange')return editLayout()
   if(b?.dataset.go==='cardLooks'){closeScale();return outfit.open()}
   if(b?.dataset.go==='resetScale')commit()
   else if(b?.dataset.by){
     const el=b.parentElement.querySelector('input')
     el.value=Number(el.value)+Number(b.dataset.by)
     commit(el)
   }else if(e.target===dialog){
     const r=dialog.getBoundingClientRect()
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeScale()
   }
 })
 dialog.addEventListener('cancel',e=>{e.preventDefault();closeScale()})
 document.body.appendChild(dialog)
 dialog.style.setProperty('--size-top',Math.max(10,button.getBoundingClientRect().bottom+9)+'px')
 dialog.showModal()
}
function canPractice(){
 return host&&mode==='local'&&room?.party&&snapshot?.v&&!snapshot.v.ledger&&!snapshot.role&&!sharedScreen(snapshot)
}
function review(training=false){
 if(!snapshot||blocked||sharedScreen(snapshot)||training&&!canPractice())return
 GameReview.open(snapshot,{t,icon,esc,data,guardOverlay,resume:resumeLocalBots},training?room.party.pack:null)
}
function reviewActions(){
 return (GameReview.available(snapshot)?cmd('replay',t('Повтор ходов','Replay moves'),'clock'):'')+
   (canPractice()?cmd('practice',t('Тренировка за столом','Table practice'),'play'):'')
}
function resumeLocalBots(){
 if(host&&room?.local&&room.running&&room.party)scheduleBots(room.party)
}
const lessons=createGameLesson({t,icon,esc,read,store,resume:resumeLocalBots,onOpen:guardOverlay,onClose:releaseOverlay})
const layout=createPlayLayout({t,icon,read,store,show,root,repaint:paint,resume:resumeLocalBots})
function lessonKey(g,id,details,layoutOnly=false){
 if(!layoutOnly&&details.tutorialKey)return g+'/tutorial/'+details.tutorialKey
 const variant=details.table==='backgammon'?'/'+(details.options?.variant==='short'?'short':'long'):''
 return g+'/'+String(id).slice(0,100)+variant
}
function playContext(){
 if(!snapshot||snapshot.v?.ledger||snapshot.role||snapshot.done||snapshot.paused||snapshot.v?.table?.done||blocked)return
 const g=snapshot.game,party=host&&room?.party
 const details=snapshot.guide||(party?GameGuide.describe(g,party.pack):{})
 const id=snapshot.gameId||party?.gameId||snapshot.cover||g
 return {g,practice:canPractice()?()=>review(true):null,details,cover:snapshot.cover,title:tableTitle(),plainTitle:gameTitle(snapshot)||gameList()[g][0],
   session:snapshot.session||party?.uid,key:lessonKey(g,id,details),layoutKey:lessonKey(g,id,details,true)}
}
function layoutButton(){
 return playContext()?cmd('arrange',t('Расположение блоков','Arrange panels'),'grid'):''
}
function editLayout(){
 closeScale()
 if(page==='menu')back()
 if(page==='play'&&!lessons.visible())layout.edit()
}
function localTableInfo(){
 return room?.local&&room.running&&['settings','about','help'].includes(page)
}
function holdLocalBots(){
 return room?.local&&(localTableInfo()||page==='menu'||stack.includes('menu')||!!$('#game-review[open]')||lessons.visible()||layout.editing())
}
function vTrialLabel(){return t(trialContext?.page==='routeEdit'?'К полю':'В редактор','Back to editor')}
function tableTitle(){
 if(snapshot.cover==='thousand'&&(snapshot.v?.series&&snapshot.v.table?.value.target===501||snapshot.v?.kind==='thousand'&&snapshot.v.target===501))return t('Тысяча · 501','Thousand · 501')
 return name(snapshot.game,snapshot)
}
function playHeading(){
 const title=tableTitle()
 const shortTitle=new Map([
   ['Подкидной дурак','Дурак'],['Русские шашки','Шашки'],['Russian draughts','Draughts'],
   ['Пятикарточный покер','Покер'],['Five-card draw','Poker'],['Марьяж · 66','Марьяж'],['Marriage · 66','Marriage'],
   ['Клуб импровизации · Ночной парк','Ночной парк'],['Клуб импровизации · Ночной фестиваль','Фестиваль']
 ]).get(title)
 return shortTitle?'<b class="play-heading" title="'+title+'"><span>'+title+'</span><span>'+shortTitle+'</span></b>':'<b>'+title+'</b>'
}
// No viewer IDs or page heartbeats. Refresh the aggregate only while the menu is visible.
let countRequest=null,countTimer,onlinePlayers=null,gameStats=null
function setGameStats(response){
 const scores=data=>Object.fromEntries(libraryItems.map(g=>g.id).filter(id=>Number.isSafeInteger(data?.[id])&&data[id]>0).map(id=>[id,data[id]]))
 const next=response?.live&&response?.popular?{live:scores(response.live),popular:scores(response.popular)}:null
 if(JSON.stringify(gameStats)===JSON.stringify(next))return
 gameStats=next
 if(page==='home'&&$('.shelf'))refreshCollections(['live','popular'])
}
function drawCount(){
 const el=$('#online-count')
 if(!el)return
 const n=onlinePlayers
 el.hidden=n===null
 if(n===null){el.textContent='';return}
 const form=n%100>=11&&n%100<=14?'игроков':n%10===1?'игрок':n%10>=2&&n%10<=4?'игрока':'игроков'
 const text=n+' '+t('онлайн','online')
 if(el.textContent!==text)el.textContent=text
 el.setAttribute('aria-label',n+' '+t(form+' онлайн',n===1?'player online':'players online'))
 el.dataset.empty=String(!n)
 el.title=t('Хозяева и участники онлайн-комнат на этом сервере, без ботов и зрителей','Hosts and players in rooms on this server, excluding bots and spectators')
}
function syncCount(force=false){
 const base=page==='home'&&!document.hidden&&navigator.onLine!==false&&!embeddedTag?savedServer():''
 if(countRequest?.base===base&&!force){drawCount();return}
 clearTimeout(countTimer)
 countRequest?.cancel.abort()
 if(countRequest?.base!==base){onlinePlayers=null;setGameStats(null)}
 countRequest=null
 drawCount()
 if(!base)return
 const entry=countRequest={base,cancel:new AbortController()}
 async function update(){
   let value=null,response
   try{
     response=await net.stats(base,entry.cancel.signal)
     if(Number.isSafeInteger(response.players)&&response.players>=0&&response.players<=512)value=response.players
   }catch{}
   if(countRequest!==entry)return
   onlinePlayers=value
   setGameStats(response)
   drawCount()
   countTimer=setTimeout(update,20000)
 }
 update()
}
for(const event of ['offline','online','pageshow'])window.addEventListener(event,()=>syncCount(event==='online'))
document.addEventListener('visibilitychange',()=>syncCount())
window.addEventListener('pagehide',()=>{
 clearTimeout(countTimer);countRequest?.cancel.abort();countRequest=null;onlinePlayers=null
})
function playerButton(label){
 const joins=host&&!snapshot.paused?room?.pending.size||0:0
 const away=mode!=='local'?snapshot.offline?.length||0:0
 if(!joins&&!away)return short('cast',label,'users')
 const info=[label,joins&&t('Запросы на вход · ','Requests to join · ')+joins,
   away&&t('Участники без связи · ','Disconnected · ')+away].filter(Boolean).join('. ')
 return cmd('cast','<span aria-hidden="true">'+(joins+away)+'</span>','users','round room-alert',
   'aria-live="polite" aria-label="'+esc(info)+'" title="'+esc(info)+'"')
}
// The navigation stays mounted beside #app. Turns, form edits and changes in
// sidebar width must not recreate one another's DOM.
const narrowNav=matchMedia('(max-width:62rem), (pointer:coarse) and (max-width:75rem)')
const rail=document.createElement('aside')
rail.id='site-rail'
rail.className='club-bar'
root.before(rail)
let railKey='',railMini=read('railMini')===true
const navTrigger=()=>cmd('showNav','','menu','round nav-trigger','aria-label="'+t('Открыть меню','Open menu')+'" aria-haspopup="dialog"')
function setNavCount(action,total){
 const button=rail.querySelector('[data-nav="'+action+'"]')
 if(!button)return
 let count=button.querySelector('.nav-count')
 if(!count){
   count=document.createElement('span')
   count.className='nav-count'
   count.id='nav-count-'+action.replace(':','-')
   count.setAttribute('aria-hidden','true')
   button.setAttribute('aria-describedby',count.id)
   button.append(count)
 }
 if(count.textContent!==String(total)){
   count.textContent=String(total)
   count.classList.toggle('empty',!total)
   button.title=button.getAttribute('aria-label')+' · '+total
 }
}
function libraryCounts(){
 setNavCount('libraryHome',libraryItems.length)
 setNavCount('filter:mine',personalItems.length)
 setNavCount('filter:favorites',searchableGames.filter(item=>catalog.isFavorite(item.id)).length)
}
function navCounts(){
 if(indexedPacks!==packs)indexLibrary()
 libraryCounts()
 setNavCount('myRooms',myRooms.list().length)
 setNavCount('evenings',evenings.count())
 setNavCount('saves',saves.length)
 if(canEdit)setNavCount('studio',studio?.projectCount()??studioProjects().count)
}
function navSection(){
 if(page==='home')return personalShelf()?'filter:'+category:'libraryHome'
 if(page==='catalog')return 'libraryHome'
 if(['forge','editor','routeEdit','mcp'].includes(page)||trial||onlineTrial)return 'studio'
 if(['drop','archive','renameSave'].includes(page)||atTable.includes(page)&&room?.local&&room.running)return 'saves'
 if(['rooms','join','gather','waiting','roomAuth','resumeSite'].includes(page)||atTable.includes(page))return 'myRooms'
 if(page==='about')return 'settings'
 if(page==='config')return gamePath==='custom'||gamePath==='@file'?'filter:mine':'libraryHome'
 return page
}
function railContents(title){
 const link=(key,label,glyph,style='')=>{
   const name=esc(label)
   return '<button type="button" class="btn nav-link '+style+'" data-nav="'+key+'" '+
    (page==='home'?'data-go="'+key+'" ':'')+'aria-label="'+name+'" title="'+name+'">'+
    icon(glyph)+'<span class="nav-text">'+name+'</span></button>'
 }
 const section=links=>'<div class="nav-group">'+links+'</div>'
 return (page==='home'?navTrigger():'')+
   '<div class="rail-head"><button type="button" class="brand" aria-label="'+t('Круг — на главную','Table Circle — home')+'" title="'+t('На главную','Home')+'">'+
    '<img alt="" src="icon.svg"><span class="brand-title"><span>'+t('Круг','Table Circle')+'</span><small id="online-count" hidden></small></span></button>'+
   '<button type="button" class="btn round rail-switch" aria-controls="site-nav">'+icon('sidebar')+'</button></div>'+
   '<nav id="site-nav" class="site-nav" aria-label="'+t('Главное меню','Main menu')+'">'+
     ((browsingRoom&&page!=='home'||localTableInfo())?link('resumeTable',t('Вернуться к столу','Back to table'),'play','nav-resume'):'')+
     section(link('libraryHome',t('Библиотека','Library'),'library','nav-library')+
       link('filter:favorites',t('Избранное','Favourites'),'heart','library-favorites')+
       link('filter:mine',t('Мои игры','My games'),'dice','library-mine')+
       link('myRooms',title.rooms,'users','nav-rooms')+
       link('saves',title.saves,'folder')+link('evenings',t('Встречи','History'),'clock'))+
     section((canEdit?link('studio',title.studio,'nodes','build-link'):'')+
       link('import',t('Импорт игры','Import game'),'upload'))+
     '<div class="nav-group nav-bottom">'+link('features',t('Возможности','Features'),'spark','features-link')+
       link('help',title.help,'help','help-link')+link('heart',t('Поддержать','Support us'),'coffee')+
       '<div class="inline">'+link('settings',title.settings,'settings','nav-settings')+'</div></div>'+
   '</nav>'
}
function applyRail(){
 const toggle=rail.querySelector('.rail-switch')
 document.body.dataset.rail=railMini?'mini':'full'
 toggle.title=railMini?t('Развернуть меню','Expand menu'):t('Свернуть меню','Collapse menu')
 toggle.setAttribute('aria-label',toggle.title)
 toggle.setAttribute('aria-expanded',String(!railMini))
}
function syncRail(current){
 const key=[lang(),page==='home',browsingRoom,!!localTableInfo()].join('/')
 if(key!==railKey){
   $('#library-drawer')?.dismiss()
   railKey=key
   rail.classList.toggle('rail-home',page==='home')
   const offset=rail.scrollTop
   rail.innerHTML=railContents(titles())
   applyRail()
   rail.scrollTop=offset
 }
 const active=navSection()
 for(const b of rail.querySelectorAll('[data-nav]')){
   if(b.dataset.nav===active)b.setAttribute('aria-current','page')
   else b.removeAttribute('aria-current')
   if(b.dataset.nav==='filter:favorites')b.setAttribute('aria-pressed',String(active===b.dataset.nav))
 }
 if(current!==page||indexedPacks!==packs||['home','studio','saves','rooms','settings'].includes(page))navCounts()
}
function showNav(){
 if(!narrowNav.matches||$('#library-drawer'))return
 const nav=rail.querySelector('.site-nav')
 const dialog=document.createElement('dialog')
 dialog.id='library-drawer'
 dialog.setAttribute('aria-labelledby','nav-label')
 dialog.innerHTML='<header><strong id="nav-label">'+t('Меню','Menu')+'</strong>'+short('closeNav',t('Закрыть','Close'),'close')+'</header>'
 nav.after(dialog)
 dialog.append(nav)
 const restore=()=>{
   if(!dialog.isConnected)return
   dialog.replaceWith(nav)
   $('.nav-trigger')?.focus({preventScroll:true})
 }
 dialog.onclose=restore
 dialog.dismiss=()=>{dialog.close();restore()}
 dialog.onclick=e=>{if(e.target===dialog&&e.clientX>dialog.getBoundingClientRect().right)dialog.dismiss()}
 dialog.showModal()
}
narrowNav.addEventListener('change',()=>$('#library-drawer')?.dismiss())
rail.addEventListener('click',event=>{
 const button=event.target.closest('button')
 if(!button||closing)return
 if(button.matches('.rail-switch')){
   railMini=!railMini
   applyRail()
   store('railMini',railMini)
   return
 }
 if(button.dataset.go==='showNav')return showNav()
 $('#library-drawer')?.dismiss()
 if(button.matches('.brand'))return navigateRail('libraryHome')
 if(button.dataset.nav)navigateRail(button.dataset.nav)
})
function navigateRail(action){
 if(action==='heart')return handle(action)
 if(page==='home'&&action!=='resumeTable')return handle(action)
 const target=action==='myRooms'?'rooms':action
 if(page===target)return
 if(page==='settings'&&confirmProfileExit(()=>navigateRail(action)))return
 if(layout.editing())return show(t('Сохраните или отмените изменения раскладки.','Save or cancel the layout changes first.'))
 if(trial)finishTrial()
 if(onlineTrial){
   if(page==='config')return returnToDraft()
   return switchFromRoom(()=>navigateRail(action))
 }
 if(page==='routeEdit'&&routeEditor.cancel())return
 if(page==='forge'&&!studio.checkpoint())return show(t('Не удалось сохранить черновик. Освободите место.','Could not save your draft. Free up some space.'))
 if(page==='editor'&&$('#editor')?.dataset.changed&&!confirm(t('Выйти из редактора без сохранения изменений?','Leave the editor without saving changes?')))return
 if(page==='configure'&&configureSource){
   game=configureSource.game;pack=configureSource.pack;defaultRules=configureSource.original;configureSource=null
 }
 if(action==='resumeTable')return resumeTable()
 if(['waiting','permission','roomAuth','error','resumeSite'].includes(page))leave()
 if(!browsingRoom&&(host?room:snapshot)){
   if(mode==='local'){
     if(room?.running&&['help','settings'].includes(action))return handle(action)
     return switchFromRoom(()=>navigateRail(action))
   }
   if(['studio','saves','import'].includes(action))return switchFromRoom(()=>navigateRail(action))
   browsingRoom=true
   stack=['home']
 }
 if(['libraryHome','filter:favorites','filter:mine'].includes(action)){
   resetLibrary(action.split(':')[1])
   stack=[]
   return go('home',false)
 }
 if(page==='archive'||page==='forge'||page==='editor'||page==='routeEdit'||browsingRoom&&atTable.includes(page)){
   // A previous archive or an in-progress table is not a reusable back target.
   stack=[]
   go('home',false)
 }
 return handle(action)
}
// Keep page navigation and search outside the results. Live updates can replace
// the list without moving focus or clearing the query.
const railPages=new Set(['rooms','saves','evenings','catalog','studio','features','help','settings'])
const sectionItems={
 rooms:'.my-room',saves:'.save-entry',features:'.ft-hero,.ft-parts>section,.ft-meet',
 help:'.shell>.guide',settings:'.preferences>.panel:not(.pref-links),.pref-links>*'
}
let sectionQuery=''
function sectionHeader(title){
 const prompt={
  rooms:t('Игра или ведущий','Game or host'),
  saves:t('Игра или игрок','Game or player'),
  evenings:t('Игра, игрок, компания','Game, player or group'),
  features:t('Поиск возможностей','Search features'),
  help:t('Поиск по справке','Search help'),
  settings:t('Поиск настроек','Search settings')
 }[page]
 const action=(id,label,pic,css='',attrs='')=>cmd(id,'<span>'+label+'</span>',pic,'section-action '+css,
  'aria-label="'+label+'" title="'+label+'" '+attrs)
 let tools=prompt?'<label class="section-find">'+icon('search')+'<input id="section-search" type="search" autocomplete="off" maxlength="100" aria-label="'+prompt+'" placeholder="'+prompt+'" value="'+esc(sectionQuery)+'"></label>':''
 if(page==='studio')tools=studio.gallerySearch()+
   action('mcp',title.mcp,'spark','st-import')+action('import',t('Импорт игры','Import game'),'upload','st-import')
 if(page==='help'&&!room&&!snapshot&&!host)tools+=action('tour',t('Как начать','Quick start'),'book','primary','aria-haspopup="dialog"')
 if(page==='rooms'&&!snapshot&&!browsingRoom)tools+=action('join',t('Войти по коду','Join by code'),'link')+action('gather',t('Создать комнату','Create room'),'plus','primary')
 if(page==='saves')tools+=action('loadArchive',t('Загрузить партию','Load save'),'upload')
 if(page==='evenings')tools+=action('passport',t('Мой профиль','My profile'),'crown','','aria-haspopup="dialog"')
 return '<header class="bar section-head">'+short('back',t('Назад','Back'),'back')+
  '<h1 class="bar-title">'+(page==='evenings'?t('Встречи','History'):title[page])+'</h1>'+tools+'</header>'
}
function filterSection(){
 if(page==='evenings')return evenings.search(sectionQuery)
 if(!Object.hasOwn(sectionItems,page))return
 const terms=sectionQuery.trim().split(/\s+/).map(libraryTerm).filter(Boolean)
 const searching=!!terms.length
 const items=root.querySelectorAll(sectionItems[page])
 let visible=0
 for(const item of items){
   const label=searching?libraryTerm((item.querySelector('.my-room-info,.save-summary')||item).textContent):''
   item.hidden=!terms.every(word=>label.includes(word))
   if(!item.hidden)visible++
   if(page==='help'){
     // Show a match inside the text even when the heading doesn't mention it.
     if(searching){
       item.dataset.beforeSearch??=String(item.open)
       item.open=!item.hidden
     }else if(item.dataset.beforeSearch){
       item.open=item.dataset.beforeSearch==='true'
       delete item.dataset.beforeSearch
     }
   }
 }
 for(const group of root.querySelectorAll('.save-group')){
   const count=group.querySelectorAll('.save-entry:not([hidden])').length
   group.hidden=!count
   group.querySelector('h2 span').textContent=count
 }
 root.toggleAttribute('data-filtering',searching)
 const missing=searching&&!visible
 const feedback=root.querySelector('#section-feedback')
 if(feedback)feedback.hidden=!missing
 for(const block of root.querySelectorAll('#saved-games,#room-list,.preferences,.shell>h2'))block.hidden=missing
 for(const group of root.querySelectorAll('.shell>.ft-parts,.pref-links'))group.hidden=!group.querySelector(':scope>:not([hidden])')
}
function sectionFeedback(){
 if(!Object.hasOwn(sectionItems,page))return ''
 return '<section class="panel section-empty" id="section-feedback" role="status" hidden>'+icon('search')+
  '<h2>'+t('Ничего не найдено','No matches')+'</h2><p>'+t('Попробуйте другой запрос или сбросьте поиск.','Try another search or clear the search field.')+'</p>'+
  '<button class="btn" type="button" data-clear-section>'+t('Сбросить поиск','Clear search')+'</button></section>'
}
root.addEventListener('input',e=>{
 if(e.target.id!=='section-search')return
 sectionQuery=e.target.value
 filterSection()
})
function clearSectionSearch(field){
 field.value=''
 field.dispatchEvent(new Event('input',{bubbles:true}))
 field.focus()
}
root.addEventListener('click',e=>{
 if(e.target.closest('[data-clear-section]'))clearSectionSearch(root.querySelector('.section-find input'))
})
root.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!e.target.matches('input[type=search]')||!e.target.value||!e.target.closest('.section-head,.library-head'))return
 e.stopPropagation()
 e.preventDefault()
 clearSectionSearch(e.target)
})
const top=()=>{
 const title=titles()
 if(page==='seatPrompt'&&room?.restoreSource)title.seatPrompt=t('Подтверждение места','Confirm seat')
 if(onlineTrial||room?.playtest||snapshot?.playtest)title.config=title.lobby=t('Тест с друзьями','Online playtest')
 if(railPages.has(page))return sectionHeader(title)
 if(page==='home')return ''

 if(page==='lobby')return gathering.header({
   title:title.lobby,group:host?room.group:snapshot.group,role:host?'':snapshot.role,
   host,local:mode==='local',playtest:!!onlineTrial,chat:chat.button(),invite:host&&['lan','online'].includes(mode)
 })

 if(page==='routeEdit')return routeEditor.header()
 if(page==='forge')return studio.header()
 if(page==='play'&&snapshot?.role)return '<header class="bar">'+icon('device')+'<div class="bar-title"><b>'+tableTitle()+'</b><small>'+ (snapshot.role==='tv'?t('Общий экран','Shared screen'):t('Вы наблюдаете','Spectating'))+'</small></div><time id="gc-elapsed"></time>'+experience.screenButton(true)+short('exit',t('Выйти','Leave'),'close')+'</header>'
 if(page==='play'&&StoryFinale.applies(snapshot)){
   const label=t('Итоги','Results')
   return '<header class="bar">'+short(trial?'finishTrial':'menu',trial?vTrialLabel():title.menu,trial?'back':'menu')+
    '<div class="bar-title">'+playHeading()+'<small>'+esc(snapshot.players.find(p=>p.id===snapshot.id).name)+'</small></div><div class="inline">'+
    guideTrigger()+chat.button()+cmd('summary','<span>'+label+'</span>','crown','finale-open','aria-haspopup="dialog" aria-label="'+label+'" title="'+label+'"')+playerButton(title.cast)+'</div></header>'
 }
 if(page==='play')return '<header class="bar">'+short(trial?'finishTrial':'menu',trial?(vTrialLabel()):title.menu,trial?'back':'menu')+'<div class="bar-title">'+playHeading()+'<small>'+seatCaption(snapshot)+'</small></div><div class="inline">'+guideTrigger()+guideButton()+chat.button()+playerButton(title.cast)+short('tools',title.tools,'dice')+'</div></header>'
 return '<header class="bar">'+short('back',t('Назад','Back'),'back')+'<strong class="bar-title">'+(title[page]||'')+'</strong>'+(page==='menu'?chat.button():'')+
  (page==='config'&&randomList?.games.length>1?randomButton(true):'')+'</header>'
}
let category='all',sampleKey='',homeScroll=0,searchText='',librarySeats=0,shelfKind='all'
const personalShelf=()=>category==='favorites'||category==='mine'
function resetLibrary(kind='all'){
 category=kind;searchText='';selectedRow='';homeScroll=0;librarySeats=0;shelfKind='all'
}
const examples=()=>window.gameExamples?.(t)||{}
const rulesFor=(g,p)=>g==='flow'?{...Games.flow,...(p.nodes?Games.flow.limits(p):p.limits||{})}:Games[g]
// A portable game is a read-only source until the player explicitly saves it.
// Compare the entire pack, not only its title. Two versions may have different rules.
const embeddedTag=$('#circle-game')
const embedded=(()=>{
 if(!embeddedTag)return null
 try{
   const p=GameData.parse(embeddedTag.textContent)
   if(typeof p?.game==='string'&&Games[p.game]?.validate?.(p))return p
 }catch{}
 return null
})()
const packKey=p=>JSON.stringify(p,(_,v)=>v&&typeof v==='object'&&!Array.isArray(v)?
 Object.fromEntries(Object.keys(v).sort().map(k=>[k,v[k]])):v)
const embeddedKey=embedded&&packKey(embedded)
const sameEmbedded=p=>!!embedded&&p?.game===embedded.game&&p.title===embedded.title&&packKey(p)===embeddedKey
function openEmbedded(){
 const i=packs.findIndex(sameEmbedded)
 if(i>=0)return pickGame(embedded.game,i)
 pickGame(embedded.game,null,embedded,'@file')
}
function embeddedControls(){
 const edit=canEdit&&['flow','route','town'].includes(game)
 return '<div class="sample-controls">'+cmd('addEmbedded',t('В мои игры','Add to my games'),'save')+
  (edit?cmd('editEmbedded',t('Изменить','Edit game'),'edit'):canEdit?cmd('source',t('Скачать JSON','Download JSON'),'down'):'')+'</div>'
}
function openExample(k){
 const source=examples()[k]
 if(!source)return
 pickGame('flow',null,source,k)
}
const homeOrder=['town','durak','draughts','backgammon','story','thousand','rummy','marriage','rpg','ochko','council','cards','vault','eights','mafia','war','spire','match','whale','poker','market']
const libraryAliases={rummy:'рамми рами шанхай шанхайский контрактный contract rummy shanghai',backgammon:'нарды короткие длинные long short narde backgammon',thousand:'1000 1001 501 тысяча thousand',rpg:'d&d dnd днд',mafia:'мафия mafia',town:'мафия mafia',marriage:'марьяж marriage 66',durak:'дурак durak'}
const libraryKinds={
 deck:['night-train','market','durak','thousand','rummy','marriage','poker','cards','match','war','eights','ochko'],
 board:['lighthouse-islands','route','draughts','backgammon','vault','spire','whale','market'],
 classic:['draughts','backgammon','chess'],
 company:['observatory','night-train','town','mafia','council','route'],story:['beacon','pier-clock','night-train','catalog-story','catalog-rpg','story','rpg','vault','spire','whale']
}
const libraryTerm=x=>x.toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,'')
function inLibraryCategory({g,p,own,r,id,title},kind){
 if(kind==='all')return true
 if(kind==='mine')return own
 if(kind==='open')return g==='flow'
 if(kind==='two')return r.min<=2&&r.max>=2
 if(!own)return libraryKinds[kind].includes(id)
 if((kind==='classic'||kind==='board')&&/шахмат|\bchess\b/i.test(title))return true
 if(g!=='flow')return libraryKinds[kind].includes(g)
 const nodes=p.nodes||[]
 if(nodes.some(n=>n.type==='table'&&libraryKinds[kind].includes(n.rules)))return true
 if(kind==='classic')return false
 if(kind==='board')return !!p.partyTrack||['square','hex'].includes(p.board?.kind)
 if(kind==='deck')return !!p.cards?.length||!!p.decks?.length||nodes.some(n=>n.type==='card')
 const rolls=nodes.some(n=>n.type==='roll')
 const voting=nodes.some(n=>n.type==='scene'&&n.mode==='vote')
 if(kind==='company')return p.presentation==='party'||voting&&!rolls
 return p.presentation!=='party'&&(rolls||!voting&&nodes.some(n=>n.type==='scene'&&n.mode!=='host'))
}
function gameArt(g,p,key){
 if(g==='story'&&p?.title==='Семь минут тишины')return Games.story.orchestra().replace('class="st-exhibit"','class="art"')
 const board=p?.board||p?.v?.board
 return g==='route'?'<img class="art path-cover" alt="" src="'+routeImage(board)+'">':art(key||p?.cover||g)
}
let indexedPacks,libraryItems=[],personalItems=[],searchableGames=[],collections={},libraryNames={},popularSource='',availableGames=new Set()
const rowOffsets=new Map()
let selectedRow=''
function favoriteMark(id){
 const title=t('В избранном','In favourites')
 return '<span class="library-saved" role="img" aria-label="'+title+'" title="'+title+'"'+(catalog.isFavorite(id)?'':' hidden')+'>'+icon('heart')+'</span>'
}

function libraryItem(g,p,i,key='',extra=null){
 const r=rulesFor(g,p)
 const file=i===null
 const jump=extra?'favgame:'+extra.id:file?'embedded':key?'example:'+key:i===undefined?'game:'+g:'pack:'+i
 const own=i!==undefined
 const title=gameTitle(p)||gameList()[g][0]
 const aliases=g==='route'?'ходилка поле маршрут board race':own?'':libraryAliases[key||g]||''
 const terms=[title,...aliases.split(' ')].map(libraryTerm)
 const id=extra?.gameId||key||localGames.gameId(g,p)
 return {g,p,r,own,file,key,extra,jump,title,id,terms}
}
const catalogItem=item=>libraryItem(item.p.game,item.p,undefined,'',item)
function gameQuestion(item,attributes){
 const description=esc(t('Описание и правила','Description and rules')+' · '+item.title)
 return '<button type="button" '+attributes+' aria-label="'+description+'" title="'+description+'" aria-haspopup="dialog">'+icon('help')+'</button>'
}
function cover(item,row=''){
 const {g,p,own,file,extra,key,id,jump,title}=item
 const prefix=row&&row!==item.primary?'row:'+row+':':''
 const mark=file?'<span class="cover-owner">'+icon('folder')+t('Из файла','From file')+'</span>':
  own?'<span class="cover-owner">'+icon('person')+t('Моя игра','My game')+'</span>':''
 const live=row==='live'||!row&&category==='live'
 const rooms=live?gameStats?.live[id]:0
 const badge=rooms?'<span class="tile-live">'+t('Комнат','Rooms')+' · '+rooms+'</span>':''
 const question=gameQuestion(item,'class="library-info" data-inspect="'+esc(jump)+'"')

 return '<article class="library-tile" data-game-id="'+esc(id)+'"><button class="cover" data-go="'+esc(prefix+jump)+'"><span class="jacket">'+
  (extra?catalog.art(extra):gameArt(g,p,key))+'</span><span class="caption"><b>'+esc(title)+'</b><span class="cover-meta">'+catalog.libraryFacts(item)+'</span>'+
  '<span class="cover-marks">'+localGames.ratingBadge(id)+favoriteMark(id)+mark+badge+'</span></span></button>'+question+'</article>'
}
function groupGames(){
 collections={all:libraryItems,games:libraryItems,mine:personalItems}
 for(const kind of ['deck','classic','board','company','story','two','open']){
   const list=collections[kind]=libraryItems.filter(item=>inLibraryCategory(item,kind))
   for(const game of list)game.primary??=kind
 }
 collections.favorites=searchableGames.filter(item=>catalog.isFavorite(item.id))
 collections.bots=libraryItems.filter(({g,p})=>canStartBots(g,p))
 const standard=libraryItems
 const ranked=(list,score)=>list.filter(item=>score(item)>0).sort((a,b)=>score(b)-score(a))
 collections.live=ranked(standard,item=>gameStats?.live[item.id])
 let popular=ranked(standard,item=>gameStats?.popular[item.id])
 popularSource=t('По запускам с момента старта сервера','By plays since server start')
 if(!popular.length){
   const counts=passport.gamesPlayed()
   popular=ranked(libraryItems,item=>counts.get(item.id))
   popularSource=t('По вашим завершённым партиям','By your completed games')
 }
 if(!popular.length){
   popular=['thousand','mafia','backgammon','durak','draughts','poker','marriage','town','ochko'].map(id=>standard.find(item=>item.id===id)).filter(Boolean)
   popularSource=t('Выбор Круга','Staff picks')
 }
 collections.popular=popular
}
function emptyRow(kind){
 if(kind==='favorites')return t('Откройте «?» на карточке игры и нажмите «В избранное».','Open the ? on a game and choose “Add to favourites”.')
 if(kind==='live')return gameStats?t('Сейчас нет активных партий во встроенных онлайн-играх.','No built-in games are being played online right now.'):
  t('Статистика онлайн-партий пока недоступна.','Live game data is currently unavailable.')
 return t('Игры не найдены','No games found')
}
function rowTitle(kind){
 const hint=kind==='popular'?popularSource:''
 return '<div class="game-row-name"><h3 id="row-'+kind+'">'+libraryNames[kind]+'</h3>'+(hint?'<small>'+hint+'</small>':'')+'</div>'
}
function gameRow(kind){
 // The home preview only contains built-ins. View all also includes personal favourites.
 const games=kind==='favorites'?collections.favorites.filter(item=>!item.own):collections[kind]
 const label=libraryNames[kind]
 const empty=kind==='favorites'&&collections.favorites.length?
   t('Ваши игры в избранном доступны по кнопке «Посмотреть все».','Choose “View all” to see favourites from My games.'):emptyRow(kind)
 const arrow=(direction,glyph,title)=>'<button type="button" class="btn strip-arrow" data-slide="'+direction+'" aria-label="'+title+' · '+label+'" aria-controls="strip-'+kind+'">'+icon(glyph)+'</button>'
 const more=t('Посмотреть все','View all')
 return '<section class="game-row" data-row="'+kind+'" aria-labelledby="row-'+kind+'"><header>'+rowTitle(kind)+
   '<div class="strip-actions">'+cmd('showAll:'+kind,more,'','row-more','aria-label="'+more+' · '+label+'"')+
   (games.length>1?arrow(-1,'arrow',t('Назад','Previous'))+arrow(1,'arrow',t('Вперёд','Next')):'')+'</div></header>'+
   (games.length?'<div class="game-strip" id="strip-'+kind+'" tabindex="0" role="group" aria-labelledby="row-'+kind+'">'+
     games.map(game=>cover(game,kind)).join('')+'</div>':'<p class="strip-empty">'+empty+'</p>')+'</section>'
}
function libraryOrder(){
 const kinds=['popular','deck','live','favorites','board','company','story','classic','two']
 if(canEdit)kinds.push('open')
 // Keep empty collections reachable, after playable games, also for keyboard users.
 return kinds.filter(k=>collections[k].length).concat(kinds.filter(k=>
   (k==='live'||k==='favorites')&&!collections[k].length))
}
function libraryRows(){
 return libraryOrder().map(gameRow).join('')
}

let stripResize
function mountStrips(){
 stripResize?.disconnect()
 const strips=root.querySelectorAll('.game-strip')
 if(!strips.length)return
 const update=strip=>{
   const row=strip.closest('.game-row'),max=strip.scrollWidth-strip.clientWidth
   const [prev,next]=row.querySelectorAll('.strip-arrow')
   if(!prev)return
   row.classList.toggle('has-scroll',max>1)
   prev.disabled=strip.scrollLeft<1
   next.disabled=strip.scrollLeft>=max-1
 }
 stripResize=new ResizeObserver(entries=>entries.forEach(({target})=>update(target)))
 for(const strip of strips){
   const key=strip.parentNode.dataset.row
   strip.scrollLeft=rowOffsets.get(key)||0
   strip.onscroll=()=>{rowOffsets.set(key,strip.scrollLeft);update(strip)}
   stripResize.observe(strip)
   update(strip)
 }
}
function refreshCollections(kinds){
 groupGames()
 if(kinds.includes('favorites'))setNavCount('filter:favorites',collections.favorites.length)
 if(category!=='all'&&kinds.includes(category)){
   const hint=$('.collection-head small')
   if(hint)hint.textContent=popularSource
   return searchGames(true)
 }
 if(!$('.shelf.rows'))return
 for(const kind of kinds){
   const row=root.querySelector('[data-row="'+kind+'"]')
   if(!row)continue
   const focused=row.contains(document.activeElement)?document.activeElement.dataset.go:null
   row.outerHTML=gameRow(kind)
   if(focused){
     const target=[...root.querySelectorAll('[data-row="'+kind+'"] button')].find(b=>b.dataset.go===focused)
     ;(target||root.querySelector('[data-go="showAll:'+kind+'"]'))?.focus({preventScroll:true})
   }
 }
 const rows=$('.shelf.rows')
 const order=libraryOrder()
 for(const [index,kind] of order.entries()){
   const row=rows.querySelector('[data-row="'+kind+'"]')
   if(row&&rows.children[index]!==row)rows.insertBefore(row,rows.children[index])
 }
 mountStrips()
}
let randomList=null,lastRandom=''
function randomButton(again=false){
 const label=again?t('Другая игра','Pick another'):t('Случайная игра','Random game')
 const text=again?label:t('Случайная<span> игра</span>','Random<span> game</span>')
 return cmd('randomGame','<span>'+text+'</span>','shuffle','library-random',
  'title="'+label+'" aria-label="'+label+'"'+(again?' aria-describedby="setup-title"':''))
}
function randomGame(){
 if(page==='home'){
  // Use the shelf's own actions, including imports and catalogue favourites.
  const games=[...availableGames.values()]
  if(!games.length)return
  randomList={games,remaining:[]}
 }
 if(!randomList)return
 const {games,remaining}=randomList
 if(!remaining.length)remaining.push(...games)
 const available=remaining.length===1?remaining:remaining.filter(action=>action!==lastRandom)
 const action=available[Math.floor(Math.random()*available.length)]
 remaining.splice(remaining.indexOf(action),1)
 lastRandom=action
 handle(action)
 root.querySelector('[data-go=randomGame]')?.focus({preventScroll:true})
}
function searchGames(force=false){
 const query=libraryTerm(searchText)
 const shelf=$('.shelf'),rows=category==='all'&&!query&&!librarySeats
 root.querySelector('.club').hidden=!rows&&!browsingRoom
 const fromCatalog=query&&catalog.matching(searchText)
 const matches=item=>(!librarySeats||item.r.min<=librarySeats&&librarySeats<=item.r.max)&&
   (!query||item.terms.some(term=>term.includes(query))||fromCatalog.has(item.id))
 const list=collections[category]||[]
 const games=list.filter(item=>matches(item)&&(!personalShelf()||shelfKind==='all'||
   (shelfKind==='bots'?canStartBots(item.g,item.p):inLibraryCategory(item,shelfKind))))
 availableGames=new Set(games.map(item=>item.jump))
 const more=!!query&&!personalShelf()&&category!=='all'&&libraryItems.some(item=>!availableGames.has(item.jump)&&matches(item))
 const view=rows?'rows':category
 if(force||shelf.dataset.view!==view){
   shelf.classList.toggle('rows',rows)
   shelf.dataset.view=view
   shelf.innerHTML=rows?libraryRows():list.map(game=>cover(game)).join('')
   mountStrips()
 }
 if(!rows)for(const card of shelf.querySelectorAll('.cover')){
  card.parentElement.hidden=card.hidden=!availableGames.has(card.dataset.go)
 }
 const visible=games.length
 shelf.hidden=!visible
 root.querySelector('[data-go=randomGame]').disabled=!visible
 const feedback=$('#library-feedback')
 feedback.hidden=!!visible&&!more
 const empty=$('#library-empty')
 empty.hidden=!!visible
 const firstFavorite=category==='favorites'&&!list.length
 const firstGame=category==='mine'&&!list.length
 feedback.querySelector('h2').textContent=visible?'':firstGame?t('Здесь будут ваши игры','Your games will appear here'):
   firstFavorite?t('В избранном пока нет игр','No favourites yet'):t('Игры не найдены','No games found')
 empty.textContent=firstGame?(canEdit?t('Создайте игру в конструкторе или импортируйте файл JSON.','Create a game in the builder or import a JSON file.'):
   t('Импортируйте файл JSON или добавьте игру из другого каталога.','Import a JSON file or add a game from another catalog.')):
   more?t('Есть совпадения в других категориях','Matches found in other categories'):
   firstFavorite||!query&&!librarySeats&&category==='live'?emptyRow(category):t('Измените запрос, категорию или число игроков.','Try another search, category or player count.')
 const clear=feedback.querySelector('[data-go=clearSearch]')
 clear.hidden=firstGame
 clear.querySelector('span').textContent=firstFavorite?t('Перейти в библиотеку','Browse library'):t('Сбросить поиск и фильтры','Clear search and filters')
 $('#library-more').hidden=!more||!visible
 feedback.querySelector('[data-go=searchAll]').hidden=!more
}
// A built-in match stays on its result node so the host can start another
// round. A custom story, however, can still have scenes after a finished table.
function gameFinished(s){
 return !!(s.state.done||(s.state.table?.done||s.state.node==='n4')&&standardMatch(s.pack))
}
function hostedGames(){
 return new Set(myRooms.list().filter(r=>r.role==='host'&&r.uid).map(r=>r.uid))
}
function saveGroup(s,active){
 if(s.manual)return 'copies'
 if(gameFinished(s))return 'finished'
 return active.has(s.uid)?'active':'unfinished'
}
function unfinished(){
 const active=hostedGames()
 return saves.filter(s=>saveGroup(s,active)==='unfinished').sort((a,b)=>b.time-a.time)
}
function myRoomsPage(){
 return myRooms.page(!!snapshot||browsingRoom)+cmd('club',
  '<span><strong>'+t('Игровой клуб','Game club')+'</strong><small>'+
  t('Партии по ходам, открытые столы и турниры','Turn-based games, public tables and tournaments')+'</small></span>',
  'globe','club-entry','aria-haspopup="dialog"')
}
function updateRoomHero(){
 if(page==='home'&&browsingRoom)myRooms.redraw()
}
function roomHero(){
 if(browsingRoom){
   const playing=host?room.running:snapshot.kind==='state'
   const active=host?room:snapshot
   const title=playing||active.selected||active.restore?name(game,host?room.pack:snapshot):esc(active.group||titles().lobby)
   const waiting=host&&room.pending.size
   const notice=waiting?t('Заявки на вход · ','Join requests · ')+waiting:
     host?(native?t('Вы ведёте комнату · оставьте приложение открытым','You are hosting · keep this app open'):
       t('Вы ведёте комнату · оставьте вкладку открытой','You are hosting · keep this tab open')):t('Вы в комнате · место за вами','Still connected · your seat is yours')
   return '<div class="latest-copy"><div class="club-last">'+icon(waiting?'users':host?'crown':'person')+notice+'</div><h2>'+title+'</h2></div><div class="row room-links">'+
    cmd('resumeTable',playing?t('Вернуться в игру','Back to game'):t('Вернуться в комнату','Back to room'),'play','primary')+
    cmd('exit',host?t('Закрыть комнату','Close room'):t('Выйти из комнаты','Leave room'),'close')+'</div>'
 }

 const latest=myRooms.list()[0],recent=latest?null:unfinished()[0]||saves.find(s=>!gameFinished(s))||saves[0]
 const finished=recent&&gameFinished(recent)
 if(!latest&&!recent)return ''
 const away=latest&&myRooms.away(latest.session)
 const guest=latest&&latest.role!=='host'&&!away
 const info=latest?'<div class="club-last latest-room">'+icon('clock')+'<span>'+t('Последняя комната','Last room')+'<bdi> · '+esc(latest.room.slice(-4))+'</bdi></span></div>':
   '<div class="club-last">'+icon('clock')+t('Последняя партия','Latest game')+'<span>· '+when(recent.time)+'</span></div>'
 const heading=latest?esc(latest.group||latest.title||t('Ведущий · ','Host · ')+latest.host):name(recent.game,recent.pack)

 const detail=away?'<span class="latest-host">'+t('Ведущий вне сети','Host offline')+'</span>':latest&&(latest.group||latest.title)?'<span class="latest-host">'+t('Ведущий · ','Host · ')+esc(latest.host)+'</span>':''
 const direct=guest?cmd('rejoin:'+latest.session,t('Вернуться','Rejoin'),'enter','primary'):
  finished?cmd('replay:'+recent.uid,t('Ещё партию','Play again'),'play','primary')+
    cmd('resume:'+recent.uid,t('Итоги','Results'),'crown'):
  recent?cmd('resume:'+recent.uid,t('Продолжить','Continue'),'play','primary'):
  cmd('roomsList',t('Открыть комнаты','Open rooms'),'users','primary')
 return '<div class="latest-copy">'+info+'<h2>'+heading+'</h2>'+detail+'</div><div class="row room-links">'+direct+'</div>'
}
function defaultSeats(g,p,r){
 if(g==='route')return 2
 if(g!=='flow')return r.min
 return Math.max(r.min,Math.min(r.max,p.roles.reduce((a,role)=>a+role.count,0)))
}
function canStartBots(g,p){
 return !browsingRoom&&canBot(g,p)&&rulesFor(g,p).max>1
}
function startWithBots({g,p,key}){
 if(!canStartBots(g,p))return
 randomList=null
 prepareGame(g,null,p.game?p:null,key,null)
 mode='local'
 quantity=Math.max(2,quantity)
 create()
}
function openBotPicker(){
 if(page!=='home'||category!=='bots'||browsingRoom||$('#bot-picker'))return
 const games=collections.bots
 const filter=[searchText.trim(),librarySeats?t('Игроков','Players')+' · '+librarySeats:''].filter(Boolean).join(' · ')
 const dialog=document.createElement('dialog')
 dialog.id='bot-picker'
 dialog.setAttribute('aria-labelledby','bot-title')
 dialog.setAttribute('aria-describedby','bot-description')
 dialog.innerHTML='<header><h2 id="bot-title">'+icon('bot')+t('Игра с ботами','Play with bots')+'</h2>'+
   short('dismiss',t('Закрыть','Close'),'close')+'</header>'+
   '<p id="bot-description">'+t('Выберите игру. Партия начнётся сразу на этом устройстве со стандартными правилами.','Pick a game to start on this device with the default rules.')+'</p>'+
   (filter?'<div class="bot-filter"><b>'+esc(filter)+'</b>'+cmd('resetBots',t('Сбросить','Reset'),'undo')+'</div>':'')+
   '<div class="bot-list"></div>'
 const list=dialog.querySelector('.bot-list')
 function render(filtered){
   list.innerHTML=games.map((item,index)=>{
     const {g,p,r,title,key,extra,id}=item
     if(filtered&&!availableGames.has(item.jump))return ''
     const count=Math.max(2,defaultSeats(g,p,r))-1
     const seats=t('Вы и '+count+(count===1?' бот':count<5?' бота':' ботов'),'You and '+count+(count===1?' bot':' bots'))
     return '<div class="bot-option" data-game-id="'+esc(id)+'"><button type="button" class="btn" data-pick="'+index+'"><span class="jacket">'+
      (extra?catalog.art(extra):gameArt(g,p,key))+'</span><span><b>'+esc(title)+'</b><small>'+seats+'</small></span>'+icon('play')+'</button>'+
      gameQuestion(item,'class="btn bot-info" data-bot-info="'+index+'"')+'</div>'
   }).join('')||'<span role="status">'+t('Нет подходящих игр с ботами. Сбросьте фильтр, чтобы увидеть все игры с ботами.','No matching games with bots. Reset the filter to see all games with bots.')+'</span>'
 }
 render(!!filter)
 dialog.onclick=event=>{
   const button=event.target.closest('button')
   if(!button)return
   if(button.dataset.go==='resetBots'){
     dialog.querySelector('.bot-filter').remove()
     render(false)
     list.querySelector('button')?.focus()
     return
   }
   if(button.dataset.botInfo)return openGameGuide(games[button.dataset.botInfo],button)
   const item=games[button.dataset.pick]
   dialog.close()
   if(!item||page!=='home'||browsingRoom)return
   startWithBots(item)
 }
 dialog.onclose=()=>{
   dialog.remove()
   if(page==='home')root.querySelector('[data-go=quickBots]')?.focus({preventScroll:true})
 }
 document.body.append(dialog)
 dialog.showModal()
 guardOverlay(dialog)
}
function libraryBar(categories){
 const personal=personalShelf(),mine=category==='mine'
 const kind=personal?shelfKind:category
 const current=kind==='all'?t('Все категории','All categories'):categories[kind]
 const label=librarySeats?t('Игроков','Players')+' · '+librarySeats:current
 const filters=Object.entries(categories).filter(([id])=>!['favorites','mine'].includes(id)&&
   !(personal&&['games','popular','live'].includes(id))).map(([id,name])=>
   cmd('filter:'+id,name+icon('check'),'','','aria-pressed="'+(kind===id)+'"')).join('')
 const players=t('Число игроков','Players')
 const options=Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'"'+(librarySeats===i+1?' selected':'')+'>'+(i+1)+'</option>').join('')
 const categoryLabel=t('Категория игр','Game category')+' · '+current+(librarySeats?' · '+label:'')
 const title=personal?categories[category]:t('Библиотека','Library')
 const prompt=mine?t('Поиск в моих играх','Search my games'):category==='favorites'?t('Поиск в избранном','Search favourites'):t('Поиск игр','Search games')
 const actions=mine?
   cmd('sources','<span>'+t('<span>Другие </span>каталоги','<span>Other </span>catalogs')+'</span>','globe','','aria-haspopup="dialog" aria-label="'+t('Другие каталоги','Other catalogs')+'"')+
   cmd('import','<span>'+t('Импорт игры','Import game')+'</span>','upload','primary'):
   cmd('join',t('<span><span>Войти </span>по коду</span>','<span>Join<span> by code</span></span>'),'link','','aria-label="'+t('Войти по коду','Join by code')+'"')+
   cmd('gather',t('<span>Создать<span> комнату</span></span>','<span>Create<span> room</span></span>'),'plus','primary','aria-label="'+t('Создать комнату','Create room')+'"')
 return '<div class="library-head'+(personal?' favorites-head':'')+'">'+
  '<div class="library-title'+(personal&&selectedRow==='favorites'?' from-shelf':'')+'">'+(personal?short('allRows',t('Подборки','Collections'),'back'):'')+'<h1>'+title+'</h1></div>'+
  '<div class="library-tools">'+
   '<label class="library-search section-find">'+icon('search')+'<input type="search" id="game-search" autocomplete="off" maxlength="100" placeholder="'+t('Поиск игр','Search games')+'" aria-label="'+prompt+'" value="'+esc(searchText)+'"></label>'+
   '<details class="library-pop library-categories"><summary class="btn'+(librarySeats||kind!=='all'?' filtered':'')+'" aria-label="'+esc(categoryLabel)+'" title="'+esc(categoryLabel)+'">'+icon('filter')+'<span>'+esc(label)+'</span></summary>'+
    '<div class="library-menu"><label class="seat-filter">'+players+'<select id="library-seats" aria-label="'+players+'"><option value="0">'+t('Любое','Any')+'</option>'+options+'</select></label>'+filters+'</div></details>'+randomButton()+
  '</div>'+
  (browsingRoom?'':'<div class="room-actions'+(mine?' mine-actions':'')+'">'+actions+'</div>')+
  '</div>'
}

function closeLibraryMenu(except){
 const menu=root.querySelector('.library-pop[open]')
 if(!menu||menu.contains(except||null))return false
 menu.open=false
 if(!except)menu.querySelector('summary').focus({preventScroll:true})
 return true
}
for(const type of ['click','focusin'])document.addEventListener(type,e=>{
 if(page==='home')closeLibraryMenu(e.target)
},true)
root.addEventListener('toggle',e=>{
 const pop=e.target
 if(!pop.matches('.library-pop[open]'))return
 // Keep the summary and choices on screen on short phones and with large fonts.
 pop.querySelector('.library-menu').scrollIntoView({block:'nearest',inline:'nearest'})
},true)
function indexLibrary(){
 indexedPacks=packs
 const examplesHere=examples()
 const games=homeOrder.filter(k=>examplesHere[k]||Games[k]).map(k=>
  examplesHere[k]?libraryItem('flow',examplesHere[k],undefined,k):libraryItem(k,{}))
 const file=embedded&&!packs.some(sameEmbedded)?[libraryItem(embedded.game,embedded,null)]:[]
 // Catalog aliases may share a slug with a different native game. Use their
 // canonical IDs for favourites and keep the original slug for old links.
 const ready=new Map(games.map(game=>[game.id,game]))
 for(const item of catalog.list())if(!ready.has(item.gameId))ready.set(item.gameId,catalogItem(item))
 libraryItems=[...ready.values()]
 personalItems=[...file,...packs.map((p,i)=>libraryItem(p.game,p,i))]
 // A saved copy keeps its own setup, export and delete controls. Only the
 // cross-library favourites list merges exact copies with the original.
 const unique=new Map(ready)
 for(const item of personalItems)if(!unique.has(item.id))unique.set(item.id,item)
 searchableGames=[...unique.values()]
 groupGames()
 return file
}
function home(){
 indexLibrary()
 const classic=collections.classic.some(item=>/шахмат|\bchess\b/i.test(item.title))?t('Шашки, шахматы и нарды','Draughts, chess and backgammon'):t('Шашки и нарды','Draughts and backgammon')
 const categories=libraryNames={all:t('Все категории','All categories'),games:t('Все игры','All games')+' · '+libraryItems.length,mine:t('Мои игры','My games'),favorites:t('Избранное','Favourites'),...(!browsingRoom&&{bots:t('С ботами','With bots')}),
   popular:t('Самые популярные','Most popular'),live:t('Играют сейчас','Playing now'),
   deck:t('Карточные','Cards'),board:t('Настольные','Board games'),classic,company:t('Для компании','Party'),story:t('Сюжетные','Stories'),two:t('На двоих','For two')}
 if(canEdit)categories.open=t('Со схемой','Open graphs')
 if(!Object.hasOwn(categories,category))category='all'
 if(!Object.hasOwn(categories,shelfKind))shelfKind='all'
 const quick=category==='bots'?cmd('quickBots',t('Быстрый старт','Quick start'),'bot','quick-bots','aria-haspopup="dialog"'):''
 const backLabel=t('Подборки','Collections')
 const back=category==='all'||personalShelf()?'':'<div class="collection-head">'+cmd('allRows','<span>'+backLabel+'</span>','back','quiet','aria-label="'+backLabel+'"')+rowTitle(category)+quick+'</div>'
 return libraryBar(categories)+'<section class="club"><div class="club-content">'+roomHero()+'</div></section>'+back+
  '<section class="shelf"></section>'+
  '<div class="panel stack section-empty" id="library-feedback" hidden>'+icon(category==='favorites'?'heart':category==='mine'?'dice':'search')+'<h2></h2><p role="status"><span id="library-empty"></span><span id="library-more">'+t('Есть совпадения и в других категориях','There are more matches in other categories')+'</span></p>'+
  '<div class="library-options">'+(category==='mine'&&!personalItems.length&&canEdit&&!browsingRoom?cmd('studio',t('Открыть конструктор','Open builder'),'nodes'):'')+cmd('searchAll',t('Показать во всех категориях','Show in all categories'),'search','primary')+cmd('clearSearch','<span></span>')+'</div></div>'+
  '<div class="library-downloads">'+downloads()+'</div>'
}
const badge=k=>'<span class="glyph">'+icon(k)+'</span>'
const subhead=(i,title)=>'<h3 class="subhead">'+badge(i)+title+'</h3>'
root.addEventListener('input',e=>{if(e.target.form?.id==='editor')e.target.form.dataset.changed='true'})
let profileDraft=null
const profileChanged=()=>profileDraft!==null&&profileDraft.trim()!==(prefs.name??'')
const profileNote=()=>profileChanged()?t('Имя не сохранено','Unsaved name'):t('Для новых партий','For new games')
root.addEventListener('input',e=>{
 if(!e.target.matches('#profile [name=name]'))return
 const changed=profileChanged()
 profileDraft=e.target.value
 if(changed!==profileChanged()){
   $('#profile-note').textContent=profileNote()
   $('#profile-note').classList.toggle('unsaved',profileChanged())
   displayUpdate()
 }
})
function saveProfile(next,done){
 if(!store('prefs',{...prefs,name:next}))return show(t('Не удалось сохранить имя. Проверьте свободное место.','Could not save your name. Check free space.'))
 prefs.name=next;profileDraft=null;done();show(t('Сохранено','Saved'))
}
function confirmProfileExit(done=back){
 const open=$('#profile-dialog')
 if(open){open.close();open.remove();return true}
 if(!profileChanged()){profileDraft=null;return false}
 const dialog=document.createElement('dialog'),name=profileDraft.trim()
 dialog.id='profile-dialog'
 dialog.setAttribute('aria-labelledby','profile-title')
 dialog.setAttribute('aria-describedby','profile-description')
 dialog.innerHTML='<div class="stack"><h2 id="profile-title">'+t('Сохранить изменения?','Save changes?')+'</h2>'+
  '<p id="profile-description">'+(name?t('Имя «<bdi>'+esc(name)+'</bdi>» ещё не сохранено.','The name “<bdi>'+esc(name)+'</bdi>” hasn’t been saved yet.'):
    t('Вы удалили имя. Сохраните изменение, чтобы в новых партиях использовать имя по умолчанию.','You cleared your name. Save to use the default name in new games.'))+'</p>'+
  '<div class="profile-actions"><button type="button" class="btn primary" data-profile="save">'+t('Сохранить','Save')+'</button>'+
  '<button type="button" class="btn" data-profile="edit">'+t('Продолжить правку','Keep editing')+'</button>'+
  '<button type="button" class="btn danger" data-profile="discard">'+t('Выйти без сохранения','Leave without saving')+'</button></div></div>'
 dialog.addEventListener('cancel',e=>{e.preventDefault();back()})
 dialog.addEventListener('click',e=>{
   const action=e.target.closest('[data-profile]')?.dataset.profile
   if(!action)return
   dialog.close();dialog.remove()
   if(action==='save'){if($('#profile').reportValidity())saveProfile(name,done);return}
   if(action==='discard'){profileDraft=null;return done()}
   $('#profile-name').focus()
 })
 root.appendChild(dialog)
 dialog.showModal()
 return true
}
const problemLabel=()=>t('Сообщить о проблеме','Report a problem')
const problemButton=()=>cmd('report',problemLabel(),'flag','','aria-haspopup="dialog"')
function reportProblem(){
 const session=!!snapshot||page==='error'
 const modes={online:t('Онлайн','Online'),lan:'Wi-Fi',bt:'Bluetooth',local:t('Один экран','One device')}
 ProblemReport.open({
  t,native,version,title:problemLabel(),mail:author.mail,
  screen:titles()[page],mode:session?modes[mode]:null,
  seat:mode==='local'?'':host?t('хозяин','host'):role==='tv'?t('зритель','viewer'):t('гость','guest'),
  game:snapshot?.game,rule:snapshot?.game==='flow'?snapshot.v?.node?.rules:null
 })
}
// Read the release marker without refreshing the application or its forms.
const scriptURL=document.currentScript?.src
const buildId=scriptURL&&new URL(scriptURL).searchParams.get('build')
const updateState={checking:false,release:null,error:false}
function updateBlocked(){
 if(room||snapshot||host||stack.includes('menu'))return t('Обновить можно после выхода из комнаты.','Leave the room before updating.')
 if(profileChanged())return t('Сначала сохраните имя.','Save your name before updating.')
 if(stack.some(s=>['studio','forge','routeEdit','editor','config','gather'].includes(s)))return t('Для обновления вернитесь в библиотеку.','Return to the library to update.')
 return ''
}
function displayUpdate(){
 const button=$('#app-update')
 if(!button)return
 const {checking,release,error}=updateState
 const blocked=release&&updateBlocked()
 const notice=checking?t('Проверяем обновления…','Checking for updates…'):
  error?t('Не удалось проверить обновления.','Could not check for updates.'):
  release?t('Доступно обновление','Update available')+' · v'+release.version:
  t('Установлена последняя версия','You’re up to date')
 $('#app-update-note').textContent=notice+(blocked?' '+blocked:'')
 button.disabled=checking||!!blocked
 button.textContent=release?t('Обновить','Update'):t('Проверить','Check now')
}
async function checkUpdate(apply=false){
 if(updateState.checking)return
 const button=$('#app-update')
 const controller=new AbortController()
 const timer=setTimeout(()=>controller.abort(),6000)
 updateState.checking=true
 updateState.release=null
 updateState.error=false
 displayUpdate()
 try{
  const response=await fetch('./sw.js?check='+Date.now(),{cache:'no-store',signal:controller.signal})
  if(!response.ok)throw Error('offline')
  const marker=(await response.text()).match(/const cache='circle-(?:([a-f0-9]{12})-)?v(\d+\.\d+\.\d+)-/)
  if(!marker)throw Error('missing release')
  const [,build,next]=marker
  const newer=next.localeCompare(version,'en',{numeric:true})>0
  if(newer||next===version&&build&&buildId&&build!==buildId){
   updateState.release={version:next}
   // The user may have started a party or edited the profile during the request.
   if(apply&&button?.isConnected&&!updateBlocked()){
    const url=new URL(location.href)
    url.searchParams.set('appUpdate',build||next)
    location.replace(url)
   }
  }
 }catch{updateState.error=true}
 finally{
  clearTimeout(timer)
  updateState.checking=false
  displayUpdate()
 }
}
function mountUpdate(entering){
 const button=$('#app-update')
 if(!button)return
 button.onclick=()=>checkUpdate(!!updateState.release)
 if(entering&&!updateState.checking)checkUpdate()
 else displayUpdate()
}
function settings(){
 const draft=profileDraft??prefs.name??''
 const themeCard=(key,label)=>{
  const selected=(prefs.theme||'system')===key
  return '<button type="button" class="theme-card" data-go="theme:'+key+'" aria-pressed="'+selected+'">'+
   '<span class="theme-sample '+key+'" aria-hidden="true"><i></i><i></i><i></i><i></i></span>'+
   '<span>'+label+'</span><span class="theme-mark">'+(selected?icon('check'):'')+'</span></button>'
 }
 const link=(key,label,pic,mark='')=>cmd(key,badge(pic)+'<b>'+label+'</b>'+(mark?'<small>'+mark+'</small>':'')+icon('arrow'),'','pref-link',key==='report'?'aria-haspopup="dialog"':'')
 return '<div class="preferences"><form id="profile" class="panel stack">'+
  '<div class="pref-person">'+PlaySurface.avatar({id:'p0',avatar:prefs.avatar})+'<h2>'+t('Профиль','Profile')+'</h2></div>'+
  '<div class="field"><label for="profile-name">'+t('Имя за столом','Table name')+'</label>'+
  '<input id="profile-name" aria-describedby="profile-note" autocomplete="off" name="name" maxlength="24" placeholder="'+t('Игрок 1','Player 1')+'" value="'+esc(draft)+'">'+
  '<small id="profile-note" role="status" class="'+(profileChanged()?'unsaved':'')+'">'+profileNote()+'</small></div>'+avatarPicker()+submit(t('Сохранить имя','Save name'))+'</form>'+
  '<section class="panel stack pref-appearance">'+subhead('palette',t('Оформление','Appearance'))+
  '<div class="theme-options">'+themeCard('system',t('Система','System'))+themeCard('light',t('Светлое','Light'))+themeCard('dark',t('Тёмное','Dark'))+'</div>'+
  '<div class="pref-scale" role="group" aria-labelledby="interface-label">'+
   '<div class="subhead">'+badge('frame')+'<h3 id="interface-label">'+t('Масштаб интерфейса','Interface scale')+'</h3></div>'+
   seg('uiScale',interfaceScales.map(k=>[k,k==='auto'?t('Авто','Auto'):k+'%']),selectedScale())+
   '<small id="interface-size"></small></div>'+
  '<div class="pref-language">'+subhead('globe',t('Язык','Language'))+seg('lang',[['ru','Русский'],['en','English']],lang())+'</div></section>'+
  '<section class="panel stack pref-play">'+subhead('cards',t('За столом','At the table'))+guideField()+lessons.setting()+
   '<div class="pref-shortcuts">'+outfitButton()+cmd('effects',experience.soundIcon()+experience.fxLabel(),'','ex-shortcut','aria-haspopup="dialog"')+'</div></section>'+
  '<section class="panel pref-links">'+link('passport',t('Мой профиль','My profile'),'crown')+(webRoutes?link('mcp',titles().mcp,'spark','MCP'):'')+link('help',titles().help,'book')+link('report',problemLabel(),'flag')+link('about',titles().about,'info','v'+version)+
  (webRoutes?'<div class="pref-update"><small id="app-update-note" role="status"></small><button type="button" class="btn" aria-describedby="app-update-note" id="app-update"></button></div>':'')+'</section></div>'
}

function about(){
 return '<section class="club about-club">'+tabletopArt()+'<div class="club-content"><h1>'+t('Круг','Table Circle')+'</h1><p>'+t('Настольные игры для друзей','Tabletop games for friends')+'</p><span>v'+version+'</span></div></section>'+
 '<div class="panel stack"><div class="split">'+subhead('person',author[lang()])+short('heart',t('Поддержать разработчика','Support the developer'),'heart','heart')+'</div>'+cmd('github','@'+author.handle,'link')+cmd('mail',author.mail,'link')+'</div>'+problemButton()+cmd('help',titles().help,'book')
}
function help(){
 return [
 [t('Правила и обучение','Rules and tutorials'),t('Нажмите «?» на карточке игры в библиотеке. Откроются описание и правила. Чтобы попробовать ходы до начала партии, нажмите «Пройти обучение».','Select the question mark on a game in the library to read its description and rules. Choose “Start tutorial” to try the game before you play.')],
 [t('Один экран','One device'),t('Выберите игру и число мест. Играйте с ботами или передавайте устройство по очереди. В личном режиме перед передачей карты и роли закрываются.','Select a game and seat count. Play bots or pass the device. Private views are covered between turns.')],
 [t('Разные экраны','Separate screens'),t('В режиме «Онлайн» отправьте гостям ссылку или код комнаты. Подойдёт любая сеть с интернетом. Укажите число мест вместе с собой и подтвердите каждую заявку. Когда все собрались, можно закрыть вход. В режиме Wi-Fi гости и хозяин подключаются к общей локальной сети.','For online play, share the room link or code. Any internet connection will do. Set the number of seats including your own and review each request. You can lock the room after everyone joins. Wi-Fi mode requires a shared local network.')],
 [t('Поле по фото','Board from a photo'),t('На ПК или планшете откройте «Конструктор игр» → «Поле по фото». Загрузите скан и отметьте маршрут от старта до финиша. На клетке можно оставить одно событие, несколько на выбор случая или ни одного. После броска фишка переместится сама. Если играете с бумажными картами, прочтите карту перед передачей хода.','On a computer or tablet open Game builder → Board from a photo. Upload a scan and mark the path from start to finish. Give a space one event, several to draw at random, or none. Tokens move automatically. With a physical deck, read the card before passing the turn.')],
 [t('Комнаты и партии','Rooms and games'),
  t('В «Моих комнатах» можно вернуться в открытую онлайн-комнату. После каждого хода партия сохраняется на устройстве ведущего в разделе «Мои партии». Там можно продолжить игру даже после закрытия комнаты.','Rejoin open rooms in My rooms. Each turn is saved on the host’s device in Saved games. You can resume there even after a room closes.'),
  t('Чтобы перенести партию, нажмите стрелку вниз на её карточке. На другом устройстве откройте «Мои партии», нажмите «Загрузить партию» и выберите файл.','To transfer a game, use the download arrow on its card. On the other device, open Saved games, select Load save and choose the file.')],
 [t('Свои игры','Custom games'),canEdit?t('В библиотеке выберите «Подкидного дурака» и нажмите «Открыть схему». Меняйте узлы, проверяйте игру и сохраняйте свою копию. С помощью кнопки «Скачать JSON» можно изучить исходный файл. Чтобы поделиться игрой, выберите «Экспорт» на экране настройки партии. Для каждого стола достаточно одного экземпляра у хозяина.','Open Durak in the library and choose Open graph. Edit nodes, test the game and save your copy. Download JSON lets you inspect the source file. Use Export on the game setup screen to share. Only the host needs the pack.'):t('Создайте игру на компьютере или планшете и экспортируйте её в JSON. На телефоне нажмите «Импорт игры», откройте файл и создайте комнату. Остальным игрокам достаточно приглашения.','Build and export a JSON game on a computer or tablet. On the phone, tap Import game, choose the file and host a room. Everyone else just needs the invitation.')]]
 .map(([label,...paragraphs],i)=>'<details class="panel guide" '+(!i?'open':'')+'><summary>'+badge(['book','device','wifi','frame','folder','nodes'][i])+label+'</summary>'+
   paragraphs.map(text=>'<p class="text">'+text+'</p>').join('')+'</details>').join('')
}
// Settings are applied to a private copy of the graph before the room opens.
function ruleFields(group){
 if(!Array.isArray(group?.keys))return []
 const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>i+a)
 const labels={
  target:[t('Формат партии','Game length'),{1001:t('1000 · Полная','1000 · Full'),501:t('501 · Короткая','501 · Short')}],
  dice:[t('Граней у кубика','Sides per die'),null,Array.from({length:19},(_,i)=>i+2),6],
  count:[t('Кубиков за ход','Dice per roll'),null,[1,2],1],
  bidStep:[t('Шаг торгов','Bid increment'),{5:t('5 очков','5 points'),10:t('10 очков','10 points')}],
  barrelDeals:[t('Бочка','Barrel'),{0:t('Без бочки','No barrel'),3:t('3 раздачи','3 deals'),5:t('5 раздач','5 deals')}],
  bolts:[t('Штраф за болты','Bolt penalty'),{0:t('Без штрафа','No penalty'),3:t('−120 за 3 болта','−120 per 3 bolts')}],
  writeOff:[t('Роспись','Write-off'),{0:t('Запрещена','Off'),1:t('Разрешена','On')}],
  reset555:[t('Самосвал · ±555','Reset at ±555'),{0:t('Выключен','Off'),1:t('Включён','On')}],
  mustBeat:[t('Перебивать старшей','Play a higher card'),{0:t('По желанию','Optional'),1:t('Обязательно','Required')}],
  firstMeld:[t('Марьяж первым ходом','Marriage on first lead'),{0:t('Запрещён','Not allowed'),1:t('Разрешён','Allowed')}],
  aceMeld:[t('Четыре туза · +200','Four aces · +200'),{0:t('Выключено','Off'),1:t('Включено','On')}],
  bidCap:[t('Ограничение торгов','Bid limit'),{0:t('Без ограничений','No limit'),1:t('Без марьяжа ≤ 120','120 unless paired'),2:t('120 + марьяжи','120 + marriages')}],
  redeal:[t('Пересдача','Redeal'),{0:t('Выключена','Off'),1:t('По запросу','On request')}],
  golden:[t('Золотой кон','Golden round'),{0:t('Выключен','Off'),1:t('Первые 3 сдачи','First 3 deals')}],
  variant:[t('Вид нард','Variant'),{long:t('Длинные','Long Narde'),short:t('Короткие','Backgammon')},['long','short'],'long'],
  first:[t('Первый ход','First move'),{roll:t('По броску костей','Opening roll'),white:t('Белые','White'),black:t('Чёрные','Black')},['roll','white','black'],'roll'],
  matchPoints:[t('Очков для победы в матче','Match points to win'),null,range(1,11),7],
  deckSize:[t('Размер колоды','Deck size'),{24:t('24 · от девятки','24 · 9 to ace'),32:t('32 · от семёрки','32 · 7 to ace'),36:t('36 · от шестёрки','36 · 6 to ace'),52:t('52 · от двойки','52 · 2 to ace')},[24,32,36,52],36],
  ...Object.fromEntries(Object.entries(TableNode.choices(t)).map(([key,[label,items,fallback]])=>
    [key,[label,items,Object.keys(items).map(x=>typeof fallback==='number'?Number(x):x),fallback]])),
  handSize:[t('Карт в руке','Hand size'),null,range(4,8),6],
  limit:[t('Максимум раундов','Round limit'),null,[10,20,30,40,50,60,90,120,150,200,300,500],60],
  threshold:[t('Цель в очках','Target points'),null,range(15,25),21],
  wild:[t('Карта для заказа масти','Wild rank'),null,['2','3','4','5','6','7','8','9','10','J','Q','K','A'],'8'],
  drawLimit:[t('Карт для обмена','Maximum draw'),{0:t('Без обмена','No draw')},range(0,3),3],
  deck:[t('Карт в колоде','Deck size'),null,['36','52'],'36'],
  cards:[t('Карт на руку','Cards per player'),null,['3','4','5','6','7','8'],'5'],
  shadows:[t('Число Теней','Shadows'),{auto:t('Авто','Auto')},['auto','1','2'],'auto'],
  difficulty:[t('Сложность проверок','Roll difficulty'),{'-2':t('Легче · −2','Easy · −2'),0:t('Обычная','Normal'),2:t('Сложнее · +2','Hard · +2')},[-2,0,2],0],
  tieBreak:[t('При равенстве голосов','Tied votes'),{random:t('Жребий','Random'),host:t('Голос ведущего','Host’s vote')},['random','host'],'random'],
  deal:[group.deckName?t('Раздача · ','Deal · ')+group.deckName:t('Стартовые карты','Starting hand'),{0:t('Не раздавать','No deal')},range(0,10),0],
  quietLimit:[t('Ничья в эндшпиле','Endgame draw'),{0:t('По правилам','Standard rules')},[0,10,15,20,25],0],
  storyTie:[t('При равенстве голосов','Tied votes'),{host:t('Решает ведущий','Host decides'),random:t('Жребий','Random')},['host','random'],'host'],
  startHp:[t('Здоровье героев в начале','Starting health'),null,[6,8,10,12,15,18,20,24,30],12],
  tie:[t('При равенстве голосов','Tied votes'),{again:t('Новый тур','Vote again'),skip:t('Без выбывания','Nobody leaves')},['again','skip'],'again'],
  reveal:[t('Раскрывать роли выбывших','Reveal eliminated roles'),{yes:t('Да','Yes'),no:t('Нет','No')},['yes','no'],'yes'],
  mafiaCount:[t('Игроков за мафию','Mafia players'),{auto:t('Авто · 1–3','Auto · 1–3')},['auto',1,2,3],1]
 }
 return group.keys.filter(k=>Object.hasOwn(labels,k)).map(key=>{
   const [label,variants,range,initial]=labels[key]
   const options=range||Thousand.options[key]
   const value=group.values[key]??(group.rules==='town'?{tie:'skip',reveal:'no',firstNight:'active',doctorRepeat:'yes',nightVote:'majority'}[key]:undefined)??initial??options[0]
   const choices=options.includes(value)?options:[...options,value].sort((a,b)=>a-b)
   return {key,label,value,choices,text:x=>variants?.[x]??String(x)}
 })
}
function ruleSummary(fields){
 const info=fields.map(f=>f.key==='target'?Thousand.displayTarget(f.value):f.key==='bidStep'?t('Шаг ','Step ')+f.value:
    f.key==='barrelDeals'?(f.value?t('Бочка на ','Barrel · ')+f.text(f.value):f.text(0)):null).filter(Boolean)
 if(info.length){
  for(const f of fields)if(f.value){
   if(f.key==='bolts')info.push(t('Штраф за болты','Bolt penalty'))
   if(f.key==='writeOff'||f.key==='reset555')info.push(f.label)
   if(f.key==='mustBeat')info.push(t('Перебивать обязательно','Must beat'))
   if(f.key==='firstMeld')info.push(t('Марьяж с первого хода','First-lead marriage'))
   if(f.key==='bidCap')info.push(f.text(f.value))
   if(f.key==='redeal'||f.key==='golden')info.push(f.label)
   if(f.key==='aceMeld')info.push(t('Четыре туза +200','Four aces +200'))
  }
  return info.join(' · ')
 }
 if(fields.some(f=>f.key==='endRule'&&f.value==='all'))fields=fields.filter(f=>f.key!=='limit')
 return fields.slice(0,2).map(f=>f.label+' · '+f.text(f.value)).join('  ·  ')
}
function mafiaNote({mafiaCount,firstNight,nightVote},editing){
 const notes=[]
 if(mafiaCount==='auto')notes.push(t('До 7 игроков в мафии один человек, с 7 — двое, с 9 — трое.','Auto assigns one Mafia member, two from 7 players and three from 9.'))
 const minimum=2*mafiaCount+1
 if(firstNight==='peaceful')notes.push(t('В ночь знакомства действует только комиссар.','Only the detective investigates on the first night.'))
 else if(firstNight==='active'&&mafiaCount>=2&&(!editing||page!=='config'||mode!=='local'||quantity===minimum)){
  notes.push(t('Если за столом '+minimum+' игроков, мафия может победить уже в первую ночь. Чтобы начать с обсуждения без потерь, выберите «Знакомство».',
   'With '+minimum+' players the Mafia can win on the first night. Choose Introductions to guarantee a discussion before any eliminations.'))
 }
 if(nightVote==='unanimous'&&mafiaCount!==1)notes.push(t('Если мафиози выберут разные цели, никто не выбывает.','If the Mafia choose different targets, nobody is eliminated that night.'))
 notes.push(t('Днём выбывает тот, кто набрал больше всех голосов.','During the day, the player with the most votes is eliminated.'))
 return notes.join(' ')
}
function rulesPanel(groups,edit=false){
 if(!Array.isArray(groups)||!groups.length)return ''
 const blocks=groups.map(group=>{
  const fields=ruleFields(group)
  if(!fields.length)return ''
  const controls=fields.map(({key,label,value,choices,text})=>edit?
   '<label class="field">'+esc(label)+'<select data-rule="'+key+'" data-node="'+group.index+'"'+(group.deckIndex==null?'':' data-deal="'+group.deckIndex+'"')+'>'+choices.map(x=>
     '<option value="'+esc(x)+'"'+(x===value?' selected':'')+'>'+esc(text(x))+'</option>').join('')+'</select></label>':
   '<div class="stack compact"><small>'+esc(label)+'</small><b>'+esc(text(value))+'</b></div>').join('')
  const note=group.rules==='route'?t('При точном финише перебор оставляет фишку на месте. За один шаг до цели бросают один кубик.','With exact finish, overshooting leaves you in place. Roll one die when one step remains.'):
   group.rules==='backgammon'?t('В длинных обе стороны идут в одном направлении, бить нельзя. В коротких шашки движутся навстречу, одиночную шашку можно сбить.','In Long Narde both sides move in the same direction without hitting. In backgammon they move in opposite directions and can hit a lone checker.'):
   group.rules==='thousand'?t('Предел ставки действует только на торгах. После прикупа можно поднять заказ независимо от карт в руке.',
     'The bid limit applies only during the auction. After the kitty you may raise the contract regardless of your hand.'):
   group.rules==='war'?t('Лимит раундов действует только в короткой партии.','The round limit applies only to the short game.'):
   group.rules==='mafia'?mafiaNote(group.values,edit):
   group.rules==='rummy'?t('Две колоды с четырьмя джокерами. Можно купить сброс до трёх раз за раунд, в десятом раунде до пяти. Карты из колоды берут в дополнение к купленной.','Two decks with four jokers. Buy up to three times per round or five times in round ten. Stock cards come with each purchase.'):
   group.rules==='poker'?t('Торги идут до и после обмена. Каждый вносит одну фишку. Фишки действуют только в этой раздаче.','Bet before and after the draw. Each player antes one play chip. Chips are for this hand only.'):
   group.rules==='durak'?t('Если карт на всех не хватает, каждый получит поровну, с округлением вниз.','If the deck runs short, each hand is reduced to an equal size, rounded down.'):
   group.rules==='draughts'?t('По правилам срок зависит от числа фигур и положения дамок. Число задаёт свой лимит ходов дамками без взятий для каждой стороны.','The standard limit depends on the endgame position. A number sets a limit of non-capturing king moves per side.'):
   group.rules==='flow'&&group.keys.includes('tieBreak')?t('При равенстве можно учесть голос ведущего. Если его варианта нет среди лидеров, решает жребий.','Ties may follow the host’s vote. If it is outside the tie, a random tied option wins.'):''
  const title=groups.length===1||group.deckIndex!=null?'':group.index===-1?t('Сценарий','Scenario'):
    t('Узел ','Node ')+(group.index+1)+' · '+esc(edit?pack.nodes[group.index].title:examples()[group.rules]?.title||'')
  const live=edit&&group.rules==='mafia'?' data-mafia-note="'+group.index+'" aria-live="polite"':''
  return '<section class="stack">'+(title?'<h3>'+title+'</h3>':'')+'<div class="fields">'+controls+'</div>'+(note?'<small'+live+'>'+note+'</small>':'')+'</section>'
 }).join('')
 if(!blocks)return ''
 return '<details class="rule-settings'+(edit?'':' panel')+'"><summary>'+icon('settings')+'<span><strong>'+
   t('Правила партии','Game rules')+'</strong><small>'+esc(ruleSummary(groups.flatMap(ruleFields)))+'</small></span></summary>'+
   '<div class="stack">'+blocks+(edit?cmd('resetRules',t('Вернуть исходные правила','Reset rules')):'')+'</div></details>'
}
function changeRules(form,reset=false){
 readSetup(form)
 const original=defaultRules|| (sampleKey==='@file'?embedded:sampleKey?examples()[sampleKey]:packs[editing]||{})
 const groups=TableNode.publicRules(pack,game)
 let resize=reset
 for(const group of groups){
  const node=group.deckIndex!=null?pack.decks[group.deckIndex]:group.index<0?pack:pack.nodes[group.index]
  const source=group.deckIndex!=null?original.decks[group.deckIndex]:group.index<0?original:original.nodes[group.index]
  for(const {key,value,choices} of ruleFields(group)){
   const field=form.querySelector('[data-rule="'+key+'"][data-node="'+group.index+'"]'+(group.deckIndex==null?'':'[data-deal="'+group.deckIndex+'"]'))
   if(reset){
    if(source[key]===undefined)delete node[key]
    else node[key]=source[key]
   }else if(field&&field.value!==String(value)){
    const before=node[key]
    node[key]=choices.find(choice=>String(choice)===field.value)??value
    if(key==='mafiaCount'){
     resize=true
     const {min,max}=rulesFor(game,pack)
     if(min>max){
      if(before===undefined)delete node[key]
      else node[key]=before
      show(t('Для другого стола в этой схеме нужно меньше игроков.','Another table in this graph requires fewer seats.'))
     }
    }
   }
  }
 }
 if(resize){
  const {min,max}=rulesFor(game,pack)
  quantity=Math.max(min,Math.min(max,quantity))
  const focus=reset?'summary':'[data-rule="mafiaCount"]'
  paint()
  const panel=$('.rule-settings')
  panel.open=true
  panel.querySelector(focus)?.focus({preventScroll:true})
 }else{
  const updated=TableNode.publicRules(pack,game)
  form.querySelector('.rule-settings summary small').textContent=ruleSummary(updated.flatMap(ruleFields))
  for(const group of updated)if(group.rules==='mafia'){
   const el=form.querySelector('[data-mafia-note="'+group.index+'"]')
   if(el)el.textContent=mafiaNote(group.values,true)
  }
 }
}

function guideTrigger(){
 if(page==='play'){
   const label=t('Правила','Rules')
   return cmd('gameGuide','<span>'+label+'</span>','book','round game-guide-button play-rules','aria-haspopup="dialog" aria-label="'+label+'" title="'+label+'"')
 }
 const label=t('Об игре и правила','About & rules')
 return cmd('gameGuide','','book','round game-guide-button','aria-haspopup="dialog" aria-label="'+label+'" title="'+label+'"')
}
function guideContext(item){
 if(item&&(page==='home'||page==='catalog')){
   const {g,p,title}=item
   return {g,title:esc(title),details:GameGuide.describe(g,p),groups:TableNode.publicRules(p,g,true)}
 }
 if((page==='menu'||page==='play')&&snapshot&&!snapshot.role){
   const current=host?room?.party:null
   const details=current?GameGuide.describe(current.game,current.pack):snapshot.guide||{}
   const groups=current?TableNode.publicRules(current.pack,current.game,true):undefined
   return {g:snapshot.game,title:tableTitle(),details,groups}
 }
 if(page==='lobby'){
   const s=host?room?.snapshot(room.hostId):snapshot
   if(!s?.selected&&!s?.restore)return
   return {g:s.game,title:name(s.game,s),details:s.guide||{},groups:s.tableRules,version:s.version}
 }
 if(page==='config'||page==='configure'){
   const groups=TableNode.publicRules(pack,game,true)
   // These native settings are normally committed only on submit. Preview
   // just the public fields without persisting form values or private inputs.
   if(['cards','match','town'].includes(game)&&$('#setup')){
     const form=$('#setup')
     for(const group of groups)for(const key of group.keys){
       const field=form.elements.namedItem(key)
       if(field)group.values[key]=field.type==='checkbox'?(field.checked?'yes':'no'):field.value
     }
   }
   return {g:game,title:name(game,pack),details:GameGuide.describe(game,pack),groups}
 }
}
function openGameGuide(item,opener){
 const context=guideContext(item)
 if(!context||$('#game-guide'))return
 const origin=page
 const {g,title,details,groups}=context
 const label=t('Об игре и правила','About & rules')
 const intro=GameGuide.overview(details,t)||gameList()[g][1]
 const section=(heading,text)=>'<section><h3>'+esc(heading)+'</h3>'+GameGuide.paragraphs(text,esc)+'</section>'
 const dialog=document.createElement('dialog')
 dialog.id='game-guide'
 dialog.setAttribute('aria-labelledby','guide-heading guide-title')
 dialog.innerHTML='<header><strong id="guide-heading">'+icon('book')+label+'</strong>'+
   '<button type="button" class="btn round" aria-label="'+t('Закрыть','Close')+'" autofocus>'+icon('close')+'</button></header>'+
   '<div class="guide-body"><section><h2 id="guide-title">'+title+'</h2>'+
   (item?'<div class="cat-meta">'+catalog.libraryFacts(item)+'</div>':'')+GameGuide.paragraphs(intro,esc)+'</section>'+
   GameGuide.instructions(g,details,t).map(([h,body])=>section(h,body)).join('')+rulesPanel(groups)+'</div>'
 if(item){
   const footer=document.createElement('footer')
   footer.className='guide-actions'
   const favorite=()=>{
     const on=catalog.isFavorite(item.id)
     const label=on?t('В избранном','Saved'):t('В избранное','Add to favourites')
     return cmd('favorite:'+item.id,'<span>'+label+'</span>','heart','guide-favorite','aria-label="'+label+'" title="'+label+'" aria-pressed="'+on+'"')
   }
   footer.innerHTML=favorite()+
    (canStartBots(item.g,item.p)?cmd('playBots',t('С ботами','With bots'),'bot','cat-bots'):'')+
    cmd('setupGame',t('Играть','Play'),'play','primary')
   footer.onclick=e=>{
     const action=e.target.closest('button')
     if(!action)return
     if(action.dataset.go==='setupGame'||action.dataset.go==='playBots'){
       dialog.close()
       $('#bot-picker[open]')?.close()
       if(action.dataset.go==='playBots')return startWithBots(item)
       if(origin==='catalog')return playCatalogGame(item.p)
       return handle(item.jump)
     }
     if(!catalog.toggleFavorite(item.id))return
     if(origin==='home'){
       for(const tile of root.querySelectorAll('.library-tile')){
         if(tile.dataset.gameId===item.id)tile.querySelector('.library-saved').hidden=!catalog.isFavorite(item.id)
       }
       refreshCollections(['favorites'])
       const removed=!catalog.isFavorite(item.id)
       if(removed&&category==='favorites'&&!$('#bot-picker[open]'))return dialog.close()
     }
     action.outerHTML=favorite()
     footer.querySelector('button').focus({preventScroll:true})
   }
   dialog.append(footer)
 }
 const pregame=['config','configure'].includes(page)||page==='lobby'&&!!details.tutorial
 if(item||pregame||(page==='play'||page==='menu')&&playContext()){
   const repeat=document.createElement('button')
   repeat.type='button'
   repeat.className='btn lesson-repeat'
   repeat.innerHTML=icon('play')+t('Пройти обучение','Start tutorial')
   repeat.onclick=()=>{
     if(item)return lessons.open({...context,key:lessonKey(item.g,localGames.gameId(item.g,item.p),context.details),
       plainTitle:item.title,cover:item.p?.cover,preview:true},repeat)
     if(pregame)return lessons.open({...context,key:lessonKey(g,configId||g,details),
       plainTitle:dialog.querySelector('#guide-title').textContent,preview:true},repeat)
     dialog.close()
     lessons.open(playContext(),root.querySelector('[data-go=gameGuide]'))
   }
   dialog.querySelector('.guide-body section').after(repeat)
   const record=item&&!item.own&&page==='home'&&catalog.list().find(row=>row.gameId===item.id)
   if(record){
     const details=document.createElement('button')
     details.type='button'
     details.className='btn guide-details'
     details.dataset.go='details:'+record.id
     details.innerHTML=icon('book')+t('Подробнее','More details')
     details.onclick=()=>{
       dialog.close()
       $('#bot-picker[open]')?.close()
       if(catalog.open(record.id))go('catalog')
     }
     const reading=document.createElement('div')
     reading.className='guide-reading'
     repeat.replaceWith(reading)
     reading.append(repeat,details)
   }
 }
 const signature=JSON.stringify(context)
 dialog.sync=()=>{if(signature!==JSON.stringify(guideContext(item)))dialog.close()}
 dialog.querySelector('button').onclick=()=>dialog.close()
 dialog.onclick=event=>{
   if(event.target!==dialog)return
   const r=dialog.getBoundingClientRect()
   if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close()
 }
 dialog.onclose=()=>{
   dialog.remove()
   if(item&&page!==origin)return
   const target=item?(opener?.isConnected?opener:[...root.querySelectorAll('[data-inspect]')].find(el=>el.dataset.inspect===item.jump)||$('#game-search')):root.querySelector('[data-go=gameGuide]')
   target?.focus({preventScroll:true})
 }
 document.body.append(dialog)
 dialog.showModal()
 guardOverlay(dialog)
}
function configure(){
 const sharedHelp=isTV()&&PlayModes.privateGame(tableKind())?'<div class="pm-choice"><div class="pm-pair">'+
  PlayModes.privacyOptions(tableKind(),curtain,t,cmd)+'</div><small>'+PlayModes.hint(tableKind(),'tv',t,curtain)+'</small></div>':screenHint()
 const r=rulesFor(game,pack)
 const rules=rulesPanel(TableNode.publicRules(pack,game),true)
 return '<div class="hero mini"><div class="stack"><div class="guide-title"><h2>'+name(game,pack)+'</h2>'+guideTrigger()+'</div><p>'+esc(pack.description||gameList()[game][1])+'</p></div>'+gameArt(game,pack)+'</div>'+
 sharedHelp+'<form class="stack panel" id="setup">'+(useSheet()?'':(r.setup?r.setup(baseUI()):'')+rules)+
 '<small>'+t('Игроки увидят выбранные правила в комнате.','Players will see these rules in the lobby.')+'</small>'+submit(t('Выбрать для всех','Choose for everyone'))+'</form>'
}
let seatLimit=12,serverDraft='',onlineOrigin='',joinOnline=false,rotating=false
function relayOrigin(value){
 try{
   const u=new URL(String(value).trim())
   if(u.username||u.password||u.pathname!=='/'||u.search||u.hash)return ''
   if(u.protocol==='https:'||!native&&u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname))return u.origin
 }catch{}
 return ''
}
const installedServer=relayOrigin(window.KrugServer)
// A remote game is only a preview. The opaque link stays in the current
// fragment for reloads and is never part of a navigation or save record.
const mcpOrigin=installedServer||'https://krug-online.onrender.com'
const mcpUrl=mcpOrigin+'/mcp'
const mcpValues=()=>({url:mcpUrl,command:'codex mcp add tablecircle-web --url '+mcpUrl,
 prompt:t('Создай через tablecircle-web игру «Маяк» для четверых на 24 клетки с тремя случайными событиями. Проверь игру, проведи пробную партию и дай ссылку на неё.',
 'Use tablecircle-web to create a four-player race called Lighthouse with 24 spaces and three random events. Validate and playtest the game, then give me the link.')})
let mcpPreview=null
function mcpGuide(){
 const field=(key,label,copy)=>'<div class="mcp-field"><h3>'+label+'</h3><div class="mcp-row"><code id="mcp-'+key+'">'+esc(mcpValues()[key])+'</code>'+
    short('mcpCopy:'+key,copy,'duplicate')+'</div></div>'
 return '<section class="panel stack mcp-panel">'+subhead('spark',t('Создавайте игры вместе с ИИ','Create games with AI'))+
   '<p>'+t('В настройках ИИ добавьте удалённый сервер MCP. Выберите Streamable HTTP и вставьте адрес. Если используете Codex, выполните команду в терминале.',
    'In your AI client, add a remote MCP server. Choose Streamable HTTP and paste the address. For Codex, run the command in your terminal.')+'</p>'+
   field('url',t('Адрес сервера MCP','MCP server address'),t('Скопировать адрес','Copy address'))+
   field('command',t('Команда для Codex','Codex command'),t('Скопировать команду','Copy command'))+'</section>'+
   '<section class="panel stack mcp-panel">'+field('prompt',t('Пример запроса','Example prompt'),t('Скопировать запрос','Copy prompt'))+
   '<p>'+t('Откройте ссылку из ответа ИИ и добавьте игру в «Мои игры». Ссылка действует до часа или до перезапуска сервера. По ней видны все детали игры, включая скрытые роли.',
   'Open the link from the AI and save it to My games. The link lasts up to an hour or until the server restarts. Anyone with the link can see the whole game, including hidden roles.')+'</p></section>'
}
async function copyMcp(key){
 if(page!=='mcp'||!Object.hasOwn(mcpValues(),key))return
 const el=$('#mcp-'+key)
 try{await navigator.clipboard.writeText(el.textContent)}
 catch{
   if(!el.isConnected)return
   const selection=window.getSelection()
   selection?.selectAllChildren(el)
   try{if(!document.execCommand('copy'))throw Error();selection?.removeAllRanges()}
   catch{return show(t('Скопируйте выделенный текст вручную.','Copy the selected text manually.'))}
 }
 if(el.isConnected)show(t('Скопировано','Copied'))
}
function mcpGame(){
 const p=mcpPreview?.pack
 if(!p){
   const issue=mcpPreview?.issue
   return '<section class="panel stack mcp-panel">'+subhead(issue?'info':'clock',issue?t('Игра недоступна','Game unavailable'):t('Загружаем игру…','Loading game…'))+
    (issue?'<p role="alert">'+issue+'</p>'+(mcpPreview.retry&&location.hash.startsWith('#/mcp/')?cmd('mcpRetry',t('Попробовать ещё раз','Try again'),'link','primary'):'')+cmd('mcp',titles().mcp,'spark'):
     '<p role="status">'+t('Первый запрос после перерыва может занять минуту.','The first request after a break may take a minute.')+'</p>')+'</section>'
 }
 const r=rulesFor(p.game,p),count=r.min===r.max?r.min:r.min+'–'+r.max
 const edit=canEdit&&['flow','route','town'].includes(p.game)
 const saved=savedIndex(p)>=0
 return '<div class="hero"><div class="stack"><div class="hero-count">'+icon('users')+count+'</div><h2>'+name(p.game,p)+'</h2>'+GameGuide.paragraphs(tr(p.description)||gameList()[p.game][1],esc)+'</div>'+gameArt(p.game,p)+'</div>'+
  '<section class="panel stack mcp-panel">'+subhead(saved?'check':'clock',saved?t('В разделе «Мои игры»','In My games'):t('Временная ссылка','Temporary link'))+
  '<p>'+ (saved?t('Копия сохранена на этом устройстве.','A copy is saved on this device.'):
    t('Ссылка действует до часа или до перезапуска сервера. Сохраните игру, чтобы вернуться к ней позже.','This link lasts up to an hour or until the server restarts. Save the game to keep playing later.'))+'</p>'+
  '<div class="mcp-actions">'+(saved?'':cmd('mcpSave',t('В мои игры','Add to my games'),'save','primary'))+
  cmd('mcpPlay',t('Играть','Play'),'play',saved?'primary':'')+
  (edit?cmd('mcpEdit',t('Открыть в конструкторе','Open in builder'),'nodes'):'')+
  cmd('mcpDownload',t('Скачать JSON','Download JSON'),'down')+'</div></section>'
}
async function loadMcpGame(id){
 mcpPreview?.controller?.abort()
 const state=mcpPreview={controller:new AbortController()}
 const valid=/^[a-f0-9]{32}$/.test(id)
 if(!valid)state.issue=t('Проверьте ссылку из ответа ИИ.','Check the game link from the AI.')
 go('mcpGame',false)
 if(!valid)return
 const timer=setTimeout(()=>state.controller.abort(),90000)
 try{
   const response=await fetch(mcpOrigin+'/api/mcp/games/'+id,{signal:state.controller.signal,credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer'})
   if(response.status===410||response.status===404){
     state.issue=t('Срок ссылки истёк или игра не найдена. Попросите ИИ создать новую ссылку.','The link has expired or the game could not be found. Ask the AI for a new link.')
   }else if(!response.ok)throw Error()
   else{
     state.issue=t('Игра не прошла проверку. Попросите ИИ исправить её.','The game did not pass validation. Ask the AI to fix it.')
     const p=await GameData.response(response,512*1024)
     if(!localGames.validPack(p))throw Error()
     state.pack=p
     delete state.issue
   }
 }catch{
   if(!state.issue){
    state.issue=t('Не удалось связаться с сервером игр. Проверьте подключение и повторите попытку.','Could not reach the game server. Check your connection and try again.')
    state.retry=true
   }
 }finally{
   clearTimeout(timer)
   delete state.controller
   if(mcpPreview===state&&page==='mcpGame')paint()
 }
}
async function useMcpGame(action){
 const p=mcpPreview?.pack
 if(page!=='mcpGame'||!p)return
 const i=savedIndex(p)
 if(action==='mcpSave'){
   if(i>=0)return
   try{
    if(await installPack(clone(p),{stay:true})&&page==='mcpGame'){paint();show(t('Игра сохранена','Game saved'))}
   }catch{show(t('Не удалось сохранить игру.','Could not save this game.'))}
 }else if(action==='mcpDownload')exportPack(p,p.game)
 else if(action==='mcpPlay'){
   pickGame(p.game,i<0?null:i,p,i<0?'@mcp':'')
   stack.push('mcpGame')
 }else if(action==='mcpEdit'&&canEdit){
   if(p.game==='flow')return openStudio(null,clone(p))
   if(p.game==='route'){
     if(read('routeDraft'))return show(t('Сначала сохраните черновик поля в конструкторе.','Save your existing board draft in the builder first.'))
     return openRoute(null,false,p)
   }
   if(p.game==='town'){pack=clone(p);game='town';sampleKey='@mcp';editing=null;go('editor')}
 }
}

// Native apps offer a default in the form. A custom installation can still
// choose another relay, and the home page contacts none before the first use.
const nativeRelay=native?'https://krug-online.onrender.com':''
const savedServer=()=>installedServer||relayOrigin(read('onlineServer',''))
const myRooms=createMyRooms({t,esc,icon,cmd,read,store,net,origin:savedServer,show,roomHero,
 onCount:n=>setNavCount('myRooms',n),onRoomsChanged:updateSavedGames,onListChanged:filterSection})
let closing=false,switchTo='',browsingRoom=false,afterExit=null,discardTarget=null
const closingRoom=()=>host&&mode!=='local'&&!!room&&page!=='waiting'&&!!(ticket||mode==='bt'||address)
function rememberRoom(){
 if(mode!=='online'||trial)return
 const s=host?room:snapshot
 if(!s)return
 const p=host?room.users():s.players
 const first=p?.find(x=>x.id===(s.hostId||'p0'))
 const playing=host?room.running:s.kind==='state'
 const selected=playing||s.selected||s.restore||s.party
 const source=host?room.pack:s
 const title=selected?(gameTitle(source)||gameList()[s.game]?.[0]||''):''
 myRooms.remember({room:host?ticket:autoRoom,role:host?'host':s.role||'player',
   host:first?.name,nickname:host?first?.name:guestName,group:s.group||'',game:s.game,title,
   locked:protectedRoom,uid:host&&room.party?room.party.uid:undefined})
}
function resumeTable(){
 if(host&&room&&!room.running||!host&&snapshot?.kind==='lobby'){
   stack=[]
   return go('lobby',false)
 }
 if(!snapshot)return
 stack=[]
 go(blocked?'gate':'play',false)
}
function roomHome(){
 if(trial||onlineTrial||mode==='local'||!(host?room:snapshot))return
 browsingRoom=true
 stack=[];resetLibrary()
 go('home',false)
}
function canDiscardGame(){
 return mode==='local'&&host&&room?.local&&room.running&&room.party&&!trial&&!onlineTrial
}
function roomNavigation(){
 if(trial||onlineTrial)return ''
 const localGame=mode==='local'
 const saved=localGame&&savedTurn()
 const home=localGame?cmd('exit','<span>'+t('Сохранить и выйти','Save and exit')+'<small>'+
   (!saved?t('Проверить сохранение перед выходом','Check your save before leaving'):
    gameFinished(room.party)?t('Итоги останутся в разделе «Мои партии»','Results will be available in Saved games'):
    t('Партия сохранена на устройстве','Game saved on this device'))+'</small></span>','save'):
   cmd('roomHome','<span>'+t('На главную','Home')+'<small>'+
   t('Остаться в комнате и сохранить своё место','Stay connected and keep your seat')+'</small></span>','home')
 const discard=canDiscardGame()?cmd('discardGame','<span>'+t('Выйти без сохранения','Exit without saving')+'<small>'+
   t('Удалить автосохранение этой партии','Delete this game’s autosave')+'</small></span>','trash','discard-game','aria-haspopup="dialog"'):''
 const lobby=host?cmd('returnRoom','<span>'+(localGame?t('Выбрать другую игру','Change game'):t('Выйти из партии в комнату','Return to lobby'))+'<small>'+
   (mode==='local'?t('Оставить тот же состав игроков','Keep the same players'):
    t('Все вернутся к выбору игры. Состав и код сохранятся.','Everyone returns to game selection with the same players and code.'))+'</small></span>','users'):''
 return home||lobby?'<div class="room-navigation">'+home+discard+lobby+'</div>':''
}
function switchFromRoom(action){
 afterExit=action
 go('exit')
}
function rejoinRoom(id){
 if(!['rooms','home'].includes(page))return
 const item=myRooms.find(id)
 if(!item||item.role==='host')return myRooms.refresh()
 if(snapshot||browsingRoom){switchTo=id;return go('exit')}
 role=item.role;guestName=item.nickname;autoRoom=item.room;roomInput=RoomCode.pretty(item.room)
 onlineOrigin=item.origin;host=false;mode='online';protectedRoom=!!item.locked;incorrectPassword=false
 snapshot=null;fromInvitation=false;joinOnline=true
 launch(undefined,item)
}
let television=false,curtain=false,nearHelp=false
const isTV=()=>mode==='local'&&television&&!trial
const tableKind=()=>PlayModes.kind(game,pack)
const useSheet=()=>isTV()&&!curtain&&PlayModes.privateGame(tableKind())
function modePicker(action='mode'){
 const meetingSetup=action==='transport',current=meetingSetup?meeting.mode:mode
 return PlayModes.picker({t,icon,cmd,action,tabs:transports(),selected:nearHelp?'near':television?'tv':current,
  kind:meetingSetup?'room':tableKind(),curtain,bots:!meetingSetup&&canBot(game,pack),solo:game==='story',
  narrator:!meetingSetup&&game==='flow'&&Games.flow.narrated?.(pack)})
}
function screenHint(){
 if(isTV()&&!curtain)return '<div class="pm-hint">'+icon('info')+'<div>'+PlayModes.hint(tableKind(),'tv',t,false)+'</div></div>'
 return ''
}
function selectMode(value){
 nearHelp=value==='near'
 television=value==='tv'
 curtain=television&&tableKind()==='privateBoard'
 return television?'local':nearHelp?'online':value
}
const preferredMode=()=>savedServer()||native?'online':'local'
function transports(){
 const tabs=[['online',t('Онлайн','Online')]]
 if(native||info.relay)tabs.push(['lan','Wi-Fi'])
 if(native&&!native.isIOS)tabs.push(['bt','Bluetooth'])
 tabs.push(['local',t('Один экран','One device')])
 return tabs
}
function serverField(){
 if(installedServer)return ''
 return '<label class="field">'+t('Сайт «Круга»','Table Circle site')+
 '<input type="url" name="relay" required inputmode="url" autocapitalize="off" placeholder="https://….onrender.com" value="'+esc(serverDraft)+'"></label>'+
 '<small>'+(native?t('Для игры с друзьями оставьте этот адрес или укажите свой сервер.','Keep this address to play with friends or enter your own server.'):t('Один раз укажите адрес опубликованного сайта. Его получат приглашённые игроки.','Enter your published website once. Guests will use it to join.'))+'</small>'
}
const continuity=RoomContinuity({t,icon,leave,wake:net.wake,notify:show,
 rejoin:seat=>net.http(false,autoRoom,onlineOrigin,{returning:seat,expected:seat.session}),
 expire:()=>fail('gone')
})
const handover=createHostHandover({t,esc,icon,net,continuity,ownerKey:()=>personalKey(net.session()),notify:show,
 table:()=>host&&mode==='online'?room:null})
function chatPlayer(){
 if(mode==='local'||trial||!host&&(!snapshot?.chatReady||snapshot?.role))return ''
 const seat=host?room?.users().find(p=>p.id===room.hostId):snapshot?.players.find(p=>p.id===snapshot.id)
 return seat?.name||''
}
const chat=createTableChat({t,esc,icon,show,me:chatPlayer,send(text){
 if(!chatPlayer()||continuity.paused())return false
 if(host)return room.postChat(room.hostId,{text})
 net.send('host',{kind:'chat',text})
 return true
}})
function hostButton(){
 if(!host||mode!=='online'||!room||!crypto.subtle||!room.users().some(p=>!p.bot&&p.id!==room.hostId))return ''
 return cmd('handover',t('Передать ведение','Transfer hosting'),'crown')
}
function canBroadcast(){
 const s=room?.party
 return window.KrugClub&&host&&mode==='online'&&onlineOrigin===location.origin&&room?.running&&!room.playtest&&
  !protectedRoom&&s&&!s.state.done&&s.game===s.gameId&&['draughts','match'].includes(s.game)
}
function broadcastButton(){
 if(!canBroadcast())return ''
 const active=net.broadcasting(room.party)
 return cmd('broadcast',active?t('Остановить трансляцию','Stop broadcasting'):t('Показать стол зрителям клуба','Broadcast to club spectators'),
  'globe',active?'danger':'')
}
async function toggleBroadcast(){
 if(!canBroadcast())return
 const s=room.party,start=!net.broadcasting(s)
 if(start&&!window.confirm(t('Открыть трансляцию для всех на этом сервере? Зрители увидят доску или открытые карты без имён игроков, переписки и кода комнаты.',
  'Broadcast to everyone on this server? Spectators see the board or face-up cards without player names, chat or the room code.')))return
 const ok=await net.broadcast(s,start)
 if(page==='menu'&&room?.party===s)paint()
 if(!ok)show(t('Нет подтверждения от сервера. Проверьте трансляцию в клубе.','No confirmation from the server. Check your broadcast in the club.'))
}
function assumeHosting(data){
 const s=data.promotion
 try{
   if(!s?.attrs||!Games[s.game]||!Array.isArray(s.members)||s.members.length>12||
     !s.members.every((p,i)=>p.id==='p'+i&&typeof p.name==='string'&&p.name.length<=96)||
     !s.members.some(p=>p.id===s.attrs.hostId&&!p.bot))throw Error()
   const party=s.party?{...s.party,players:s.members,pack:s.pack,hostId:s.attrs.hostId}:null
   if(party){
     party.state.hostId=s.attrs.hostId
     if(!Table.usable(party))throw Error()
   }
   handover.reset();continuity.end()
   clearTimeout(waitID);clearTimeout(btime);waiting=false
   host=true;role='player';who=s.attrs.hostId;game=s.game;members=s.members
   pack=s.pack;defaultRules=clone(pack);seatLimit=s.attrs.seatLimit
   setupName=members.find(p=>p.id===who).name
   ticket=data.room;protectedRoom=!!data.protected
   snapshot=null;blocked=false;configureSource=null;stack=[];clearPrivate()
   setupRoom(party,s.attrs.gather,who,s.attrs.playtest)
   continuity.restore(room,s);chat.restore(room.chatLog)
   // The new host has their own library. The current pack travels with the
   // room, but library indexes cannot be reused on another device.
   for(const [id,vote] of room.votes){
     const choice=s.ballot?.find(c=>c.id===vote)
     const match=choice&&room.choices.find(c=>c.title===choice.title&&c.min===choice.min&&c.max===choice.max)
     if(match)room.votes.set(id,match.id)
     else room.votes.delete(id)
   }
   if(room.selected)room.selected='current'
   room.interrupted=true;room.protectedRoom=protectedRoom
   continuity.attach(data);myRooms.finish();myRooms.clock(data.ttlMs);myRooms.start(data.session,onlineOrigin)
   continuity.clock(data.ttlMs)
   method='hostOnline';recovering=true
   trouble=t('Принимаем комнату…','Taking over the room…')
   go('waiting',false)
   show(t('Теперь вы ведущий.','You are now the host.'))
 }catch{
   fail('failed')
 }
}
function returnAsPlayer(session){
 if(!host||!room||mode!=='online')return
 const player=room.users().find(p=>p.id===room.hostId)
 const item=myRooms.find(session)
 room.stopStandIns()
 clearTimeout(btime);clearTimeout(waitID)
 handover.reset();continuity.end()
 myRooms.finish()
 ticket=ticket||item?.room
 const previous={session,room:ticket,origin:onlineOrigin,locked:protectedRoom,role:'player',
    nickname:player.name,expires:item?.expires||Date.now()+12*3600000}
 host=false;role='player';room=null;members=[];snapshot=null;pack={}
 guestName=player.name;who=player.id;autoRoom=ticket;roomInput=RoomCode.pretty(ticket)
 blocked=waiting=closing=recovering=false;configureSource=null;stack=[];clearPrivate()
 launch(undefined,previous)
 show(t('Ведение передано. Вы остались игроком.','You’re now a player at the same table.'))
}
let protectedRoom=false,incorrectPassword=false,recovering=false
function authForm(){
 const title=host?t('Новый пароль комнаты','New room password'):t('Комната с паролем','Password protected')
 const hint=host?t('Для новой комнаты задайте пароль и передайте его друзьям. Старый пароль не сохраняется.','Set a password for the new room and share it with friends. Passwords are not saved.'):
      t('Уточните пароль у хозяина. Он передаётся отдельно от приглашения.','Ask the host for the password. It is shared separately.')
 return '<form id="roomAuth" class="panel stack">'+subhead('lock',title)+'<p>'+hint+'</p>'+continuity.field(true)+
   (incorrectPassword?'<p role="alert">'+t('Пароль не подошёл. Проверьте раскладку и регистр.','Incorrect password. Check your keyboard layout and capitalization.')+'</p>':'')+
   submit(host?t('Открыть комнату','Start room'):t('Запросить вход','Request entry'))+cmd('leave',t('Отмена','Cancel'),'','quiet')+'</form>'
}
function restoreTab(){
 const s=continuity.take(savedServer())
 if(!s||!webRoutes||location.hash.startsWith('#join=')||new URLSearchParams(location.search).has('join'))return false
 if(s.guest){
  const item=myRooms.find(s.session)
  if(!item||item.role==='host'||item.origin!==s.origin)return false
  rejoinRoom(s.session)
  return true
 }
 try{
   // Before a restored game starts, a named copy has no new autosave yet.
   const source=!s.attrs.running&&s.attrs.restoreSource
   const original=source&&saves.find(x=>x.uid===source.uid&&x.time===source.time)
   const playing=s.uid?(saves.find(x=>!x.manual&&x.uid===s.uid)||original):null
   if(!Games[s.game]||s.uid&&(!playing||playing.mode!=='online'&&!(source&&['bt','lan'].includes(playing.mode))||playing.game!==s.game))return false
   const party=playing?(source?restoredCopy(playing,s.uid):clone(playing)):null
   if(party){
     if(source){
       party.mode='online'
       party.time=source.time
       party.hostId=party.state.hostId=s.attrs.hostId
       if(party.evening)party.evening.suspended=source.time
       for(const player of party.players)delete player.token
     }
     for(const player of party.players){
       const saved=s.members.find(p=>p.id===player.id)
       if(!saved||saved.name!==player.name)return false
       if(saved.token)player.token=saved.token
     }
   }
   game=s.game;mode='online';pack=party?.pack||s.pack||{};members=party?.players||s.members
   host=true;seatLimit=s.attrs.seatLimit;onlineOrigin=s.origin;who=s.attrs.hostId||'p0'
   setupRoom(party,s.attrs.gather,who,s.attrs.playtest)
   continuity.restore(room,s);chat.restore(room.chatLog);protectedRoom=!!room.protectedRoom;room.interrupted=true
   recovering=true;method='hostOnline'
   trouble=t('Возвращаемся в комнату…','Restoring the room…')
   go('waiting',false)
   net.http(true,'',onlineOrigin,{session:s.session})
   return true
 }catch{recovering=false;leave();return false}
}
function connectStatus(event){
 if(event.type==='clock'){myRooms.clock(event.ttlMs);continuity.clock(event.ttlMs);return}
 if(event.type==='resuming'){
   ticket=event.room;protectedRoom=!!event.protected;continuity.attach(event);myRooms.start(event.session,onlineOrigin);return
 }
 if(event.type==='interrupted'||event.type==='away'){
   clearTimeout(waitID);clearTimeout(btime);waiting=false
   if(host&&room){
     room.interrupted=true;room.tick()
     if(room.party)persist()
   }
   continuity.waiting(event,host)
   return
 }
 if(event.type==='resync'){
   continuity.finishPause();clearTimeout(waitID);waiting=false
   if(host&&room){
     const changed=ticket!==event.room&&RoomCode.online(event.room)
     if(changed)ticket=event.room
     const restoring=recovering
     recovering=false
     if(restoring){
       stack=[];page=room.running&&room.party?'play':'lobby'
       if(page==='play')snapshot=room.snapshot(room.hostId)
     }
     if(Array.isArray(event.peers))room.synchronize(event.peers)
     else{room.interrupted=false;room.changed()}
     if(changed||restoring)for(const peer of [...room.seats.keys(),...room.audience.keys()])net.send(peer,{kind:'renew',room:ticket})
     if(restoring&&room.party)persist()
   }
   return
 }
}
function connectionFields(kind,min=1,max=12,compact=false){
 const help=kind==='online'?t('Друзья могут играть из разных сетей. Вы решаете, кого впустить.','Friends can join from any network. You approve each guest.'):
 kind==='bt'?t('Заранее выполните сопряжение в настройках Android.','Pair Android devices first.'):
 kind==='lan'?t('Гости сканируют QR-код в одной сети Wi-Fi. Интернет не нужен.','Guests on your Wi-Fi can scan the QR code. No internet needed.'):
 t('Передавайте устройство по очереди. Игроков можно добавить и в комнате.','Pass the device between turns. More players can join at the table.')
 if(kind==='local')return '<p>'+help+'</p>'
 const limit=Math.max(min,Math.min(max,seatLimit))
 const select='<label class="field">'+t('Мест с хозяином','Seats incl. host')+
   '<select name="limit"'+(min===max?' disabled':'')+'>'+Array.from({length:max-min+1},(_,i)=>
     '<option'+(i+min===limit?' selected':'')+'>'+(min+i)+'</option>').join('')+'</select></label>'
 if(compact)return select
 return select+'<small>'+help+'</small>'+(kind==='online'?serverField()+continuity.field():'')
}
function onlineSetup(form){
 const input=form.elements.relay
 const origin=installedServer||relayOrigin(input?.value)
 if(!origin){
   if(input){
     input.setCustomValidity(t('Введите адрес сайта с https:// без дополнительных путей.','Use an https:// website without extra paths.'))
     input.reportValidity()
   }
   return false
 }
 onlineOrigin=origin;serverDraft=origin
 if(!installedServer)store('onlineServer',origin)
 return true
}
let botDraft={}
// This preference belongs to the host device, not to the exported game or its rules.
const botPauses=[0,250,500,1000,1500,2000,3000,4000,5000]
const botPace=()=>botPauses.includes(prefs.botPace)?prefs.botPace:0
function botPaceField(){
 const selected=botPace()
 const label=ms=>ms?(ms/1000).toLocaleString(lang())+t(' с',' s'):t('Авто','Auto')
 return '<label class="ex-bot-pace"><span>'+icon('bot')+t('Время на ход бота','Bot thinking time')+'</span>'+
  '<select data-bot-pace>'+botPauses.map(ms=>'<option value="'+ms+'"'+(ms===selected?' selected':'')+'>'+label(ms)+'</option>').join('')+'</select></label>'
}

function botInControl(s){
 return s?.standIns?.some(p=>p.active&&p.id===s.id)
}
function seatCaption(s){
 if(sharedScreen(s)&&(s.done||s.v.table?.done))return t('Общий экран','Shared screen')
 if(isTV()&&!curtain)return t('Общий экран','Shared screen')
 const mine=s.players.find(p=>p.id===s.id)
 if(botInControl(s))return '<span class="gc-standin-active">'+t('Бот завершает ход','Bot finishing move')+'</span>'
 const bots=s.standIns?.filter(p=>p.active)
 if(!bots?.length)return esc(mine.name)
 const names=s.players.filter(p=>bots.some(b=>b.id===p.id)).map(p=>p.name)
 return '<span class="gc-standin-active">'+t('Временный бот · ','Temporary bot · ')+esc(names.join(', '))+'</span>'
}
function keepFields(values){
 if(values.limit)seatLimit=Number(values.limit)
 if(values.relay!==undefined)serverDraft=values.relay.trim()
}
function personalKey(session,existingOnly=false){
 if(mode!=='online')return key
 // Scope reconnection credentials to this server and room, even after a code rotation.
 const saved=read('seatKeys',[]),id=onlineOrigin+'/'+session
 const entries=Array.isArray(saved)?saved.filter(e=>e&&typeof e.id==='string'&&e.expires>Date.now()):[]
 const previous=entries.find(e=>e.id===id)
 if(existingOnly)return previous?.token
 const token=previous?.token||gen()
 store('seatKeys',[{id,token,expires:previous?.expires||Date.now()+43200000},...entries.filter(e=>e.id!==id)].slice(0,64))
 return token
}
function downloads(){
 const names={'Krug-LAN.zip':t('Сервер Wi-Fi','Wi-Fi server'),'Krug-Android-debug.apk':t('Android · тестовый APK','Android · test APK')}
 return Object.keys(names).filter(n=>window.KrugDownloads?.includes(n)).map(n=>'<a class="btn quiet" download href="/downloads/'+n+'">'+icon('down')+names[n]+'</a>').join('')
}
function config(){
 const r=rulesFor(game,pack)
 const solo=game==='story'
 const multi=mode!=='local',custom=editing!==null,sheet=useSheet()
 const count=r.min===r.max?r.min:r.min+'–'+r.max
 return '<div class="hero"><div class="stack"><div class="hero-count">'+icon('users')+count+'</div><div class="guide-title"><h2 id="setup-title">'+name(game,pack)+'</h2>'+guideTrigger()+'</div>'+GameGuide.paragraphs(['route','flow'].includes(game)&&pack.description?pack.description:gameList()[game][1],esc)+'</div>'+gameArt(game,pack)+'</div>'+
 '<div class="setup-box stack">'+(onlineTrial?'':modePicker())+
 '<form class="stack panel" id="setup">'+
 (onlineTrial?'<p>'+t('Создайте онлайн-комнату и отправьте друзьям ссылку или код. Черновик останется в редакторе.','Create an online room and send friends the link or code. Your draft stays in the editor.')+'</p>':'')+
 '<div class="fields">'+textField(t('Ваше имя','Your name'),'host',setupName)+
 (!multi?'<label class="field">'+t('Мест за столом','Seats')+'<select name="qty" '+(r.min===r.max?'disabled':'')+'>'+Array.from({length:r.max-r.min+1},(_,i)=>'<option '+(quantity===i+r.min?'selected':'')+'>'+(i+r.min)+'</option>').join('')+'</select></label>':connectionFields(mode,r.min,r.max,true))+'</div>'+
 (multi&&mode==='online'?serverField()+continuity.field():'')+
 (!multi&&!isTV()&&canBot(game,pack)?'<label class="row"><input type="checkbox" name="bots" value="yes" '+(autoSeat?'checked':'')+'>'+t('Заполнить остальные места ботами','Fill other seats with bots')+'</label>':'')+
 (!multi&&autoSeat&&TableRoom.hasStrategy(game,pack)?gathering.botFields(Array.from({length:quantity-1},(_,i)=>({...botDraft['p'+(i+1)],id:'p'+(i+1),name:playerName(i+1)}))):'')+
 (!multi&&autoSeat&&quantity>1&&canBot(game,pack)?botPaceField():'')+
 (!multi&&!autoSeat&&quantity>1?'<div class="fields">'+Array.from({length:quantity-1},(_,i)=>textField(t('Игрок ','Player ')+(i+2),'seat'+i,simPlayers[i]||t('Игрок ','Player ')+(i+2))).join('')+'</div>':'')+
 (sheet?'':r.setup?r.setup(baseUI()):'')+
 (pack.presentation==='party'?PartyWords.setup({multi,sharedTV:isTV(),quantity,t,esc}):'')+
 (sheet||solo&&!multi&&quantity===1?'':rulesPanel(TableNode.publicRules(pack,game),true))+
 (!sheet&&pack.nodes?.some(n=>n.type==='table'&&n.rules==='thousand')?autoMeldField():'')+
 (!sheet&&(guidedGame(game)||pack.nodes?.some(n=>n.type==='table'&&guidedGame(n.rules)))?guideField():'')+
 submit(nearHelp?t('Создать через интернет','Host online'):sheet?t('Открыть табло','Open scoreboard'):onlineTrial?t('Создать тестовую комнату','Create test room'):multi?t('Создать комнату','Create room'):t('Начать игру','New game'))+
 (game==='town'&&!pack.roles?.shadow?'<small>'+t('Город побеждает, когда вычислит всех Теней. Тени выигрывают при равенстве сил. В настройках можно выбрать порядок первой ночи и голосования.','The town wins by finding all shadows. Shadows win at parity. Choose how the first night and night votes work in settings.')+'</small>':'')+'</form>'+
 '</div>'+(onlineTrial?'':localGames.rating(configId,pack))+
 (sampleKey==='@file'?embeddedControls():sampleKey&&sampleKey!=='@mcp'&&canEdit?'<div class="sample-controls">'+cmd('remix',t('Открыть схему','Open graph'),'nodes')+cmd('source',t('Скачать JSON','Download JSON'),'down')+'</div>':'')+
 (custom?'<div class="actions">'+(canEdit?cmd('export',t('Экспорт','Export'),'save')+(['town','flow','route'].includes(game)?cmd('customize',t('Изменить','Edit'),'edit'):''):'')+cmd('forget',canEdit?t('Убрать','Remove'):t('Убрать из «Моих игр»','Remove from My games'),'trash','danger')+'</div>':'')
}
function when(ts,exact=false){return new Date(ts).toLocaleString(lang()==='ru'?'ru-RU':'en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',...(exact?{year:'numeric',second:'2-digit'}:{})})}
function saveNumber(s){
 return (s.manual?t('Копия','Copy'):t('Автосохранение','Autosave'))+' '+s.saveNumber
}
function saveSummary(s){
 const {progress,scores}=saveInfo(s,t)
 const title=s.pack?.cover==='thousand'&&standardMatch(s.pack)?t('Тысяча','Thousand'):name(s.game,s.pack)
 const players=s.players.map(p=>'<span><bdi>'+esc(p.name)+'</bdi>'+(Number.isFinite(scores?.[p.id])?' <b>'+(s.game==='route'?'№':'')+scores[p.id]+'</b>':'')+'</span>')
 return '<div class="save-summary"><div class="save-id"><strong>'+saveNumber(s)+'</strong><small>'+when(s.time,true)+'</small></div>'+
  '<div class="save-main">'+gameArt(s.game,s.pack)+'<div><h3>'+title+'</h3>'+
  (s.manual&&s.copyName?'<div class="copy-name"><bdi>'+esc(s.copyName)+'</bdi></div>':'')+
  '<div class="save-progress">'+esc(progress)+'</div></div></div>'+
  '<small class="save-players">'+players.join('')+'</small></div>'
}
function copyAction(s){
 const label=s.copyName?t('Переименовать','Rename'):t('Назвать','Name copy')
 return cmd('renameSave:'+s.uid,'<span>'+label+'</span>','edit','copy-action','aria-label="'+label+' · '+saveNumber(s)+'" title="'+label+'"')
}
function copyNotice(){
 const s=saves.find(x=>x.manual&&x.uid===lastCopy)
 return s?'<div class="copy-notice"><span role="status">'+(s.copyName?'<bdi>'+esc(s.copyName)+'</bdi>':'<span>'+t('Копия сохранена','Copy saved')+'</span> · '+s.saveNumber)+'</span>'+copyAction(s)+'</div>':''
}
function editCopy(){
 const s=saves.find(x=>x.uid===saveId&&x.manual)
 if(!s)return ''
 return '<form id="copy-name" class="panel stack">'+saveSummary(s)+
  textField(t('Название копии','Copy name'),'label',s.copyName||'',48,false,saveNumber(s))+
  '<div class="actions">'+cmd('back',t('Отмена','Cancel'))+submit(t('Сохранить','Save'))+'</div></form>'
}
function changeSave(list){
 if(!writeSaves(list))return show(t('Изменения не сохранены. Проверьте свободное место.','Changes not saved. Check free space.'))
 saves=list
 back()
}
let lastCopy=null
let portable=null
function archiveIssue(code){
 return ({
  unsupported:t('Для защищённой копии откройте «Круг» по HTTPS или на localhost.','Open the site over HTTPS or localhost to use encrypted saves.'),
  size:t('Эта копия слишком большая. Максимальный размер файла — 6 МБ.','This backup is too large. File limit is 6 MB.'),
  password:t('Укажите пароль длиной от 8 до 128 символов.','Use 8 to 128 characters.'),
  unlock:t('Не удалось открыть партию. Проверьте пароль и целостность файла.','Check the password and file. The save could not be opened.'),
  storage:t('Недостаточно места. Освободите место для сохранений и повторите.','Insufficient storage. Free some space and try again.'),
  mismatch:t('Пароли не совпадают.','Passwords do not match.'),
  format:t('Выберите файл партии .krug.json. Для новых игр используйте «Импорт игры».','Select a .krug.json backup. Use Import game for a new game.'),
  snapshot:t('Состояние партии не подходит для этой версии.','This game state is not supported by this version.')
 })[code]||t('Не удалось обработать файл партии.','Unable to process the save file.')
}
function chooseBackup(s){
 if(!GameArchive.supported())return show(archiveIssue('unsupported'))
 if(!s)return invalid()
 portable={save:clone(s)}
 go('archive')
}
function backupForm(){
 const writing=!!portable?.save
 const desc=writing?t('В копии будут правила, поле, ходы, карты и роли на момент открытия этого экрана. Храните файл и пароль у ведущего. Восстановить забытый пароль нельзя.','Includes rules, board, moves, cards and roles as of this screen. Keep the file and password private. Lost passwords cannot be recovered.'):
 t('Введите пароль от файла. Партия появится в списке как отдельная копия. Текущие сохранения останутся на месте.','Enter the file password. The game will be added as a new copy. Existing saves stay unchanged.')
 return '<form id="archive-box" class="stack panel">'+subhead('lock',writing?t('Скачать партию','Download save'):t('Загрузить партию','Load save'))+
    (writing?saveSummary(portable.save):'<bdi>'+esc(portable.file.name)+'</bdi>')+
    '<p>'+desc+'</p><div class="fields">'+
    '<label class="field">'+t('Пароль файла','File password')+'<input name="pass" type="password" autocomplete="'+(writing?'new-password':'current-password')+'" required placeholder="'+t('От 8 символов','At least 8 characters')+'"></label>'+
    (writing?'<label class="field">'+t('Повторите пароль','Confirm password')+'<input type="password" name="repeat" autocomplete="new-password" required></label>':'')+
    '</div><div id="archive-error" role="alert"></div><div class="archive-actions">'+cmd('back',t('Отмена','Cancel'))+submit(writing?t('Скачать файл','Download file'):t('Добавить в сохранения','Add to saves'))+'</div></form>'
}
async function processArchive(form,values){
 if(form.getAttribute('aria-busy')==='true'||!portable)return
 const task=portable,writing=!!task.save,submit=form.querySelector('button[type=submit]')
 const message=form.querySelector('#archive-error')
 message.textContent=''
 const caption=submit.textContent
 submit.disabled=true;submit.textContent=writing?t('Шифруем…','Encrypting…'):t('Открываем…','Opening…')
 form.setAttribute('aria-busy','true')
 try{
   if(writing&&values.pass!==values.repeat)throw {code:'mismatch'}
   if(writing){
     const payload=await GameArchive.seal(task.save,values.pass)
     if(!form.isConnected||task!==portable)return
     downloadJSON('circle-'+new Date(task.save.time).toISOString().slice(0,19).replaceAll(':','-')+'.krug.json',payload)
     back()
   }else{
     const s=await GameArchive.open(await task.file.text(),values.pass)
     if(!form.isConnected||task!==portable)return
     s.resultId??=/^[a-f0-9]{32}$/.test(s.uid)?s.uid:gen()
     if(s.evening){
       if(!/^[a-f0-9]{32}$/.test(s.evening.id))s.evening.id=gen()
       if(!/^[a-f0-9]{20}$/.test(s.evening.groupId))s.evening.groupId=''
     }
     s.uid=gen();s.manual=true;s.saveNumber=nextNumber(saves,true)
     if(!s.copyName)s.copyName=t('Из файла','From file')
     if(!Number.isFinite(s.time)||s.time<=0||s.time>Date.now())s.time=Date.now()
     if(!Table.usable(s))throw {code:'snapshot'}
     saveSummary(s)
     const next=[s,...saves]
     if(!writeSaves(next))throw {code:'storage'}
     saves=next;back()
     show(t('Партия добавлена в сохранения','Game added to saves'))
   }
 }catch(e){
   if(!form.isConnected||task!==portable)return
   message.textContent=archiveIssue(e?.code)
   form.elements.pass.focus();form.elements.pass.select()
 }finally{submit.disabled=false;submit.textContent=caption;form.removeAttribute('aria-busy')}
}
$('#archive-file').addEventListener('change',e=>{
 const file=e.target.files[0];e.target.value=''
 if(!file)return
 if(!GameArchive.supported())return show(archiveIssue('unsupported'))
 if(file.size>GameArchive.maxBytes)return show(archiveIssue('size'))
 portable={file}
 go('archive')
})
function saveCard(s,group){
 const action=group==='active'?cmd('roomsList',t('К комнатам','My rooms'),'users','primary'):
  cmd('resume:'+s.uid,group==='unfinished'?t('Продолжить','Continue'):group==='finished'?t('Итоги','Results'):t('Открыть','Open'),'play','primary')
 return '<article class="panel save-entry">'+saveSummary(s)+'<div class="row">'+action+(s.manual?copyAction(s):'')+
  short('archive:'+s.uid,t('Скачать партию','Download save')+' · '+saveNumber(s),'down','save-file')+
  short('drop:'+s.uid,t('Удалить','Delete')+' · '+saveNumber(s),'trash','danger')+'</div></article>'
}
function savedGroups(){
 if(!saves.length)return '<section class="panel section-empty">'+icon('folder')+'<h2>'+t('Пока нет сохранённых партий','No saved games yet')+'</h2><p>'+t('После каждого хода партия сохраняется на устройстве ведущего. Здесь также можно загрузить партию с другого устройства.','Games are saved on the host’s device after each turn. You can also load a save from another device.')+'</p>'+cmd('home',t('Выбрать игру','Choose game'),'library','primary')+'</section>'
 const active=hostedGames()
 const groups={unfinished:[],active:[],copies:[],finished:[]}
 for(const s of saves)groups[saveGroup(s,active)].push(s)
 const headings={unfinished:t('Незавершённые партии','Unfinished games'),active:t('В открытых комнатах','In open rooms'),
  copies:t('Сохранённые копии','Saved copies'),finished:t('Завершённые партии','Finished games')}
 return Object.entries(groups).filter(([,items])=>items.length).map(([key,items])=>{
  const hint=key==='unfinished'&&items.some(s=>s.mode!=='local')?'<p>'+t('При продолжении сетевой партии создаётся комната с новым кодом.','Resuming a network game creates a room with a new code.')+'</p>':''
  return '<section class="save-group" aria-labelledby="saved-'+key+'"><header><h2 id="saved-'+key+'">'+headings[key]+' <span>'+items.length+'</span></h2>'+hint+'</header>'+
   items.sort((a,b)=>b.time-a.time).map(s=>saveCard(s,key)).join('')+'</section>'
 }).join('')
}
function saved(){
 return '<div id="saved-games">'+savedGroups()+'</div>'
}
function updateSavedGames(){
 const list=$('#saved-games')
 if(!list)return
 const focus=list.contains(document.activeElement)&&document.activeElement.dataset.go
 list.innerHTML=savedGroups()
 filterSection()
 if(focus)Array.from(list.querySelectorAll('button')).find(b=>b.dataset.go===focus)?.focus({preventScroll:true})
}
function townSource(){
 return editing===null?(['@file','@mcp'].includes(sampleKey)&&game==='town'?pack:{}):packs[editing]||{}
}
function townLessonButton(){
 return cmd('townLesson',t('Обучение','Tutorial')+(townTutorial?' · '+townTutorial.length+' / 6':''),'book','','aria-haspopup="dialog"')
}
function authoredTown({title,intro,shadow,doctor,scout,citizen,tie,shadows,reveal,firstNight,doctorRepeat,nightVote}){
 return {game:'town',...(townTutorial?{tutorial:townTutorial}:{}),title:title.trim(),intro,roles:{shadow,doctor,scout,citizen},
   tie,shadows,reveal:reveal||'no',firstNight,doctorRepeat,nightVote}
}
function editor(){
 const p=townSource()
 return '<form class="panel stack" id="editor"><h2>'+t('Свои тайные роли','Custom hidden roles')+'</h2><p>'+t('Задайте мир и названия ролей. Способности каждой роли сохраняются.','Give the setting and roles your own names. Each role keeps its ability.')+'</p>'+
 textField(t('Название игры','Game title'),'title',p.title||'',58)+
 '<label class="field">'+t('Завязка первой ночи','First night introduction')+'<textarea name="intro" maxlength="300">'+esc(p.intro)+'</textarea></label><div class="fields">'+
 [['shadow',t('Выводит из игры','Eliminates'),t('Тень','Shadow')],['doctor',t('Защищает','Protects'),t('Хранитель','Guardian')],['scout',t('Проверяет','Investigates'),t('Сыщик','Detective')],['citizen',t('Участвует в голосовании','Votes'),t('Житель','Resident')]].map(([k,label,d])=>textField(label,k,p.roles?.[k]||d,35)).join('')+'</div>'+
 Games.town.setup({...baseUI(),pack:p})+townLessonButton()+cmd('townTest',t('Проба с ботами','Test with bots'),'play')+
 submit(t('Сохранить в «Мои игры»','Save to My games'))+'</form>'+cmd('import',t('Импортировать JSON','Import JSON'),'upload')
}

let roomInput='',fromInvitation=false,joinDrafts={}
function join(){
 const bt=native&&!native.isIOS?'<form id="joiningBT" class="stack panel">'+subhead('bluetooth','Bluetooth')+joinIdentity('joiningBT')+submit(t('Найти по Bluetooth','Find via Bluetooth'))+'</form>':''
 const standalone=!info.guest&&!info.relay&&!joinOnline&&!savedServer()
 const help=fromInvitation?t('Код уже введён.','The room code is filled in.'):
  t('Введите код или вставьте ссылку от ведущего.','Enter the code or paste the host’s invitation link.')
 return '<form id="joining" class="stack panel">'+subhead('link',fromInvitation?t('Приглашение в комнату','Room invitation'):t('Войти по коду','Join by code'))+
  '<p class="join-help" id="join-help">'+help+'</p>'+
  '<label class="field"'+(fromInvitation?' hidden':'')+'>'+t('Код комнаты','Room code')+
  '<input name="room" type="text" autocomplete="off" inputmode="text" autocapitalize="characters" autocorrect="off" spellcheck="false" aria-describedby="join-help" maxlength="256" class="'+(roomInput.length>19?'long-key':'')+'" required placeholder="XXXX-XXXX-XXXX-XXXX" value="'+esc(roomInput)+'"></label>'+
  (joinOnline&&!installedServer?serverField():'')+
  (standalone?'':joinIdentity('joining')+avatarPicker())+
  submit(standalone?t('Продолжить','Continue'):t('Войти в комнату','Join room'))+
  (fromInvitation?cmd('changeCode',t('Ввести другой код','Use a different code'),'','quiet'):'')+'</form>'+bt
}
function playerSite(){
 return !native&&installedServer&&/^https?:$/.test(location.protocol)?new URL('./',location.href).href:''
}
function onlineLink(raw){
 try{
   const url=new URL(raw)
   const site=url.origin+url.pathname.replace(/index\.html$/,'')
   const localSite=site===playerSite()
   const pages=nativeRelay&&site==='https://kavabunga6.github.io/krug/'
   if(url.username||url.password||(!localSite&&!pages&&url.pathname!=='/')||url.search||!relayOrigin(url.origin))return null
   const code=RoomCode.clean(new URLSearchParams(url.hash.slice(1)).get('join')||'')
   if(!RoomCode.online(code))return null
   return {origin:localSite?installedServer:pages?nativeRelay:url.origin,code}
 }catch{return null}
}
// Old QR links already contain the destination. Convert them to the same code
// as the host displays. Never navigate to an arbitrary pasted URL.
function pastedRoom(raw){
 if(!/^http:\/\//i.test(raw))return ''
 try{
  const url=new URL(raw)
  if(url.username||url.password||!['/','/index.html'].includes(url.pathname))return ''
  const code=url.searchParams.get('join')
  if(!/^\d{6}$/.test(code)&&!RoomCode.online(code))return ''
  return RoomCode.encode(url.origin,code)||(url.origin===location.origin?code:'')
 }catch{return ''}
}
root.addEventListener('input',e=>{
 const el=e.target
 if(el.name==='relay'){el.setCustomValidity('');serverDraft=el.value;return}
 if(el.name==='guest'&&joinDrafts[el.form?.id]){
   const draft=joinDrafts[el.form.id]
   if(draft.role==='tv')draft.screen=el.value
   else draft.name=el.value
 }
 if(el.form?.id!=='joining')return
 $('#feedback').textContent=''
 el.setCustomValidity('')
 if(el.name==='room'){
  const code=pastedRoom(el.value.trim())
  if(code)el.value=code
  el.classList.toggle('long-key',el.value.length>19)
  roomInput=el.value
 }else if(el.name==='guest'&&el.form.elements.role.value!=='tv')guestName=el.value
})
function enterCode(form,values){
 const el=form.elements.room
 const raw=values.room.trim(),code=RoomCode.clean(raw)
 const dest=RoomCode.decode(raw),local=info.guest||info.relay
 const invalidCode=message=>{
  el.setCustomValidity(message)
  el.reportValidity()
  el.select()
 }
 const link=onlineLink(raw)
 const onlineTicket=link?.code||code
 const localTicket=local&&!joinOnline&&(fromInvitation||info.guest||!savedServer()&&info.relay)&&RoomCode.online(code)
 if(RoomCode.online(onlineTicket)&&!localTicket){
   if(link&&installedServer&&link.origin!==installedServer)return invalidCode(t('Это приглашение с другого сервера. Откройте ссылку в браузере.','This invitation is from a different server. Open the link in your browser.'))
   if((!installedServer&&!joinOnline&&(link||!savedServer()))||!form.elements.guest){
     serverDraft=link?.origin||savedServer()||nativeRelay
     roomInput=RoomCode.pretty(onlineTicket);fromInvitation=true;joinOnline=true
     paint();$('#joining [name=guest]')?.focus();return
   }
   if(!values.guest?.trim())return invalid()
   if(!installedServer&&!form.elements.relay)onlineOrigin=savedServer()
   else if(!onlineSetup(form))return
   if(!onlineOrigin)return invalid()
   setGuest(values)
   autoRoom=onlineTicket;host=false;mode='online'
   return launch()
 }
 if(!dest&&!localTicket&&!(local&&/^\d{6}$/.test(code))){
  return invalidCode(t('Проверьте код с экрана ведущего. Его можно ввести без дефисов.','Check the host’s room code. Hyphens are optional.'))
 }
 if(local&&!values.guest?.trim())return invalid()
 if(dest){
  const origin=new URL(dest.origin).origin
  const here=origin===location.origin||info.relay&&info.urls?.some(link=>new URL(link).origin===origin)
  if(!local||!here){
   const link=dest.origin+'/?join='+dest.ticket
   if(native)return native.joinRoom?native.joinRoom(link):show(t('Обновите приложение для входа по Wi-Fi.','Update the app to join over Wi-Fi.'))
   // A top-level navigation works from a downloaded file, without a relay or
   // cross-origin requests. Keep the name out of server logs.
   return location.assign(link+(local?'#name='+encodeURIComponent(values.guest.trim()):''))
  }
 }
 setGuest(values)
 autoRoom=dest?.ticket||code
 roomInput=raw
 host=false;mode='lan'
 return launch()
}


function joinFailed(){
 fromInvitation=false
 net.stop()
 go('join',false)
 const input=$('#joining [name=room]')
 input?.select()
 show(t('Не удалось войти. Проверьте код и подключение к сети ведущего.','Could not join. Check the code and your connection to the host’s network.'))
}
function permission(){
 return '<div class="stack panel">'+subhead('bluetooth','Bluetooth')+'<p>'+t('Доступ к устройствам поблизости нужен для игры с сопряжёнными телефонами. При отказе останутся Wi-Fi и игра на одном экране. Нажмите «Продолжить», чтобы открыть системный запрос, если он необходим.','Nearby devices permission is used to play on paired phones. Wi-Fi and local play still work if you decline. Continue to open the system prompt if needed.')+'</p>'+cmd('permit',t('Продолжить','Continue'),'bluetooth','primary')+cmd('btSettings',t('Сопряжение телефонов','Pair devices'),'settings')+cmd('back',t('Отмена','Cancel'))+'</div>'
}
function waitPage(){
 if(method==='listBT')return '<div class="panel stack">'+subhead('bluetooth',t('Сопряжённые устройства','Paired devices'))+
 (devices.map((d,i)=>cmd('device:'+i,esc(d.name),'bluetooth')).join('')||'<p>'+t('Если список пуст, сначала выполните сопряжение в настройках Bluetooth.','If the list is empty, pair the devices in Bluetooth settings first.')+'</p>')+cmd('btSettings',t('Настройки Bluetooth','Bluetooth settings'),'settings')+cmd('refresh',t('Обновить','Refresh'))+'</div>'
 return '<div class="panel stack empty center">'+badge(mode==='online'?'globe':mode==='bt'?'bluetooth':'wifi')+'<p>'+esc(trouble||t('Подключение…','Connecting…'))+'</p>'+cmd('leave',t('Отмена','Cancel'))+'</div>'
}
function qr(url){
 if(!url)return ''
 const code=new QRCode(0,0); code.addData(url);code.make()
 const n=code.getModuleCount()
 let d=''
 for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(code.isDark(i,j))d+='M'+(j+4)+' '+(i+4)+'h1v1h-1Z'
 return '<svg class="qr" role="img" aria-label="QR" viewBox="0 0 '+(n+8)+' '+(n+8)+'" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="white"/><path d="'+d+'" fill="#0c2020"/></svg>'
}
function shareInviteButton(onTicket=false){
 if(!host||mode!=='online'||!RoomCode.online(ticket))return ''
 return '<button type="button" class="btn'+(onTicket?' primary':'')+'" data-share-invite>'+icon('share')+
   (onTicket?t('Поделиться','Share'):t('Поделиться приглашением','Share invitation'))+'</button>'
}
function invitation(){
 if(!host||mode==='local')return ''
 if(mode==='bt')return '<div class="panel stack"><h3>'+esc(address)+'</h3><span>'+t('Сопрягите телефоны и выберите этот стол в приложении через Bluetooth.','Pair your devices and select this Bluetooth table in the app.')+'</span></div>'
 const online=mode==='online'
 const links=online?[playerSite()||onlineOrigin+'/']:address?[address]:info.urls?.length?info.urls:[location.origin+'/']
 const i=links[activeSlot]?activeSlot:0
 const displayCode=online?RoomCode.pretty(ticket):RoomCode.encode(links[i],ticket)
 invite=links[i]+(online?'#join='+ticket:ticket?'?join='+ticket:'')
 const help=online?(protectedRoom?t('Пароль отправьте отдельно. Каждую заявку подтверждаете вы.','Send the password separately. You approve each request.'):
   t('Ссылку можно отправить в чат. Каждую заявку подтверждаете вы.','Share the link in your chat. You approve each request.')):displayCode?t('В одной сети Wi-Fi достаточно этого кода. Можно также отсканировать QR-код.','On the same Wi-Fi, enter this code or scan the QR code.'):
   t('Сетевой адрес недоступен. Проверьте подключение к Wi-Fi и создайте комнату снова.','No local network address. Check your Wi-Fi and create the room again.')
 const copy=t('Скопировать код','Copy code')
 const code=displayCode?'<div class="invite-key"><b>'+t('Код комнаты','Room code')+'</b>'+
   '<button type="button" class="btn" data-copy-room="code" aria-label="'+copy+' '+esc(displayCode)+'" title="'+copy+'">'+
   '<span class="code" data-length="'+displayCode.length+'">'+esc(displayCode)+'</span><svg class="ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><rect x="8" y="8" width="12" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v1"/></svg></button></div>':''
 return '<div class="panel stack center ticket">'+(online?continuity.badge(protectedRoom):'')+qr(invite)+code+'<span class="invite-url">'+esc(invite)+'</span>'+
   '<div class="invite-actions">'+shareInviteButton(true)+'<button type="button" class="btn" data-copy-room="link">'+icon('link')+t('Скопировать ссылку','Copy link')+'</button>'+
   (online?cmd('rotate',t('Сменить код','Change code'),'redo','',rotating?'disabled':''):links.length>1?cmd('nextIP',t('Сменить сеть','Change network'),'wifi'):'')+'</div>'+
   '<small class="invite-note"><span>'+help+'</span><span role="status"></span></small>'+
   (page==='lobby'?hostButton():'')+
   '<div class="gc-tv">'+cmd('tvInfo',t('Подключить телевизор','Connect a TV'),'device','quiet','aria-expanded="false"')+'<div hidden><p>'+t('Откройте в браузере телевизора','In the TV browser open')+'</p><bdi>'+esc(invite)+'</bdi><p>'+t('Выберите «Общий экран · ТВ» и подтвердите вход на устройстве хозяина.','Choose Shared screen · TV and approve on the host device.')+'</p></div></div></div>'
}
root.addEventListener('click',async e=>{
 const button=e.target.closest('[data-copy-room],[data-share-invite]')
 if(!button||button.disabled)return
 const panel=button.closest('.ticket'),code=button.dataset.copyRoom==='code'
 const share=button.hasAttribute('data-share-invite')
 const status=panel?.querySelector('[role=status]')
 let source=panel?.querySelector(code?'.code':':scope > span')
 if(share){
   if(!host||mode!=='online'||!RoomCode.online(ticket))return
   // Never share the host's address bar, seat, password or session.
   const url=(playerSite()||onlineOrigin+'/')+'#join='+ticket
   const text=t('Сыграем в «Круге»? Код комнаты ','Join me at Table Circle! Room code ')+RoomCode.pretty(ticket)
   const data={title:t('Приглашение в Круг','Table Circle invitation'),text,url}
   try{
     if(native?.shareInvite){native.shareInvite(url,lang());return}
     if(navigator.share&&(!navigator.canShare||navigator.canShare(data))){
       await navigator.share(data)
       return
     }
   }catch(error){if(error.name==='AbortError')return}
   if(!button.isConnected)return
   source=button.parentElement.querySelector('.invite-message')||document.createElement('span')
   source.className='invite-message'
   source.textContent=text+'\n'+url
   button.parentElement.append(source)
 }
 const value=source.textContent
 let copied=false
 try{
   await navigator.clipboard.writeText(value)
   copied=true
 }catch{
   // LAN pages often use HTTP, where the asynchronous clipboard API is absent.
   const selection=window.getSelection()
   selection?.selectAllChildren(source)
   try{copied=document.execCommand('copy')}catch{}
   if(copied)selection?.removeAllRanges()
   else if(!code){source.classList.add('manual-copy');selection?.selectAllChildren(source)}
 }
 if(share&&copied)source.remove()
 const message=copied?(share?t('Приглашение скопировано. Вставьте его в чат.','Invitation copied. Paste it in your chat.'):
   code?t('Код скопирован','Code copied'):t('Ссылка скопирована','Link copied')):
   t('Скопируйте выделенный текст вручную.','Copy the selected text manually.')
 if(!status)return show(message)
 status.textContent=message
 clearTimeout(status.restore)
 status.restore=setTimeout(()=>{status.textContent=''},2600)
})
function people(s){
 const list=s.players
 const humans=list.filter(p=>!p.bot).length
 const modeName=isTV()?t('Один ТВ','One TV'):mode==='online'?t('Онлайн','Online'):mode==='bt'?'Bluetooth':mode==='local'?t('Один экран','One device'):'Wi-Fi'
 const items=list.map((p,i)=>{
   const me=p.id===who,owner=p.id===(s.hostId||'p0'),connected=!p.bot&&mode!=='local'
   const handoff=mode==='local'&&(!isTV()||curtain)&&humans>1&&!p.bot&&!me&&page==='cast'
   const skip=page==='cast'?skipButton(p.id):''
   const role=gathering.standInStatus(s,p.id)||(owner?t('Хозяин стола','Host'):p.bot?t('Автоход','Autoplay'):t('Участник','Player'))
   const coins=s.guide?.example==='market'?s.v?.seats?.find(seat=>seat.id===p.id)?.stats?.[0]:null
   const balance=Number.isFinite(coins)?' · '+t('Монеты','Coins')+' '+coins:''
   const badge=p.bot?icon('bot'):esc(Array.from(p.name.trim())[0]?.toLocaleUpperCase())
   const avatar='<span class="seat-avatar seat-'+(i%6)+'" aria-hidden="true">'+badge+(owner?'<span>'+icon('crown')+'</span>':'')+'</span>'
   const status=connected?gathering.presence(gathering.connection(s,p.id),' seat-status'+(me?' self':'')):''
   return '<li class="person'+(skip?' is-playing':'')+'">'+avatar+'<div class="seat-label"><b>'+esc(p.name)+(connected&&me?t(' · вы',' · you'):'')+'</b><small>'+role+balance+'</small>'+status+'</div>'+
    (!connected&&me?'<span class="seat-status self">'+t('Вы','You')+'</span>':'')+
    (handoff?cmd('pass:'+p.id,t('Передать','Pass'),'arrow','seat-pass','aria-label="'+esc(t('Передать устройство · ','Pass device to ')+p.name)+'"'):'')+skip+'</li>'
 }).join('')
 return '<section class="roster"><div class="roster-head"><h3>'+t('За столом','At the table')+'<span>'+list.length+'</span></h3><span class="table-mode">'+icon(mode==='online'?'globe':mode==='bt'?'bluetooth':mode==='local'?'device':'wifi')+modeName+'</span></div><ul class="people">'+items+'</ul></section>'
}
function castDialog(){
 const existing=$('#seats'),opened=existing?.querySelector('details')?.open
 const dialog=existing||document.createElement('dialog')
 const seats=host?room.snapshot(who):snapshot
 const signature=JSON.stringify([seats.players,seats.id,seats.hostId,seats.offline,seats.reconnecting,seats.standIns?.map(p=>[p.id,p.active]),seats.viewers,seats.watching,activeSlot,mode,ticket,room?.closed,room&&[...room.pending.keys()],room&&[...room.audience.keys()],seats.rev,seats.paused])
 if(existing&&dialog.seatKey===signature)return
 dialog.seatKey=signature
 const reconnect=invitation()
 const booking=reconnect?'<details class="seat-invite" '+(opened?'open':'')+'><summary>'+(mode==='online'?icon('share')+t('Приглашение и QR-код','Invitation and QR code'):icon(mode==='bt'?'bluetooth':'wifi')+t('Повторное подключение','Reconnect to the table'))+'</summary>'+reconnect+'</details>':''
 const alternative=host&&mode!=='local'&&seats.offline?.length?cmd('offline',t('Перейти на один экран','Switch to one device')):''
 const handover=host&&mode==='online'&&seats.players.some(p=>!p.bot&&p.id!==(seats.hostId||'p0')&&gathering.connection(seats,p.id)==='online')
 const panel='<header class="roster-cover">'+gameArt(snapshot.game,snapshot)+'<div><span>'+tableTitle()+'</span><h2 id="seats-title">'+titles().cast+'</h2></div>'+short('back',t('Закрыть','Close'),'close')+'</header>'+
  '<div class="roster-body">'+gathering.manage(host?room:null,seats,host&&canBot(game,pack),handover)+people(seats)+gathering.audience(seats,host?room:null)+booking+alternative+'</div><footer>'+cmd('returnToPlay',t('Вернуться к игре','Back to game'),'play','primary')+'</footer>'
 const previous=document.activeElement?.dataset.go,scroll=existing?.querySelector('.roster-body').scrollTop||0
 dialog.innerHTML=panel
 const reconnectPanel=dialog.querySelector('.seat-invite')
 reconnectPanel?.addEventListener('toggle',()=>{
   if(!reconnectPanel.open)return
   const body=dialog.querySelector('.roster-body'),qr=reconnectPanel.querySelector('.qr')
   const top=body.getBoundingClientRect().top
   const action=reconnectPanel.querySelector('[data-share-invite]')||qr
   if(qr&&action.getBoundingClientRect().bottom>top+body.clientHeight)
     body.scrollTop+=Math.max(reconnectPanel.getBoundingClientRect().top-top,qr.getBoundingClientRect().bottom-top-body.clientHeight+10)
 })
 if(!existing){
   dialog.id='seats'
   dialog.setAttribute('aria-labelledby','seats-title')
   dialog.addEventListener('cancel',e=>{e.preventDefault();back()})
   dialog.addEventListener('click',e=>{
     if(e.target!==dialog)return
     const r=dialog.getBoundingClientRect()
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)back()
   })
   root.appendChild(dialog)
   dialog.showModal()
 }else{
   dialog.querySelector('.roster-body').scrollTop=scroll
   const focused=[...dialog.querySelectorAll('button')].find(el=>el.dataset.go===previous)
   if(focused)focused.focus({preventScroll:true})
 }
}
const passport=window.createPassport({t,esc,icon,read,store,prefs,show,downloadJSON,announce:awards=>{
 if(!room?.party||!sharedScreen(room.party))experience.announce(awards)
},
 refresh(){profileDraft=null;guestName=prefs.name||'';catalog.reloadFavorites();theme();paint()},
 canImport:()=>!room&&!snapshot&&!host})
passport.id()
const localGames=window.createLocalGames({t,esc,icon,read,store,show,gen,passport,prefs,packKey,
 catalogId:p=>catalog.idFor(p,(a,b)=>packKey(a)===packKey(b))})
const sources=window.createSources({t,esc,icon,read,store,show,packs:()=>packs,
 install:p=>installPack(p,{confirmed:true}),validate:localGames.validPack})
const features=createFeatures({t,icon,cmd,canEdit})
const gathering=createGathering({t,esc,icon,cmd,short,textField,submit,seg,subhead,gameArt,invitation,rulesPanel,when,botPaceField,guideTrigger})
const evenings=createEvenings({root,t,esc,icon,read,store,show,again:g=>newMeeting(g),title:(g,p)=>gameTitle(p)||gameList()[g]?.[0]||g})
const savedIndex=p=>packs.findIndex(q=>packKey(p)===packKey(q))
function catalogLink(id){
 if(native||!/^https?:$/.test(location.protocol))return ''
 const link=new URL(info.urls?.[0]||location.href)
 link.search='';link.hash=''
 link.searchParams.set('catalog',id)
 const url=link.href
 let code=''
 try{if(url.length<480)code=qr(url)}catch{}
 return '<details class="panel gc-link"><summary>'+icon('link')+t('Поделиться игрой','Share game')+'</summary>'+
  '<div class="ticket stack center">'+code+'<span>'+esc(url)+'</span><button type="button" class="btn" data-copy-room="link">'+icon('link')+t('Скопировать ссылку','Copy link')+'</button>'+
  '<small role="status"></small><small>'+ (info.relay||info.guest?t('Открывается в этой сети, пока работает сервер.','Available on this network while the server is running.'):t('Ссылка открывает описание игры.','The link opens the game details.'))+'</small></div></details>'
}
function playCatalogGame(p,fromLibrary=false){
 pickGame(p.game,null,p)
 if(!fromLibrary&&page==='config')stack=['home','catalog']
}
const catalog=createCatalog({onFavorite:libraryCounts,rating:localGames.rating,root,t,esc,icon,read,store,show,canEdit,share:catalogLink,
  builtIn:id=>homeOrder.includes(id),has:p=>savedIndex(p)>=0,
  canBot,canStartBots,playBots:item=>startWithBots(catalogItem(item)),rules:(item,button)=>openGameGuide(catalogItem(item),button),
  tutorial(p,button){
    const details=GameGuide.describe(p.game,p)
    lessons.open({g:p.game,title:esc(p.title),plainTitle:p.title,cover:p.cover,details,
      key:lessonKey(p.game,localGames.gameId(p.game,p),details),preview:true},button)
  },
  play:playCatalogGame,
  save(p){
    if(savedIndex(p)>=0)return true
    if(!Games[p.game]?.validate?.(p)){show(t('Не удалось добавить игру.','Could not add this game.'));return false}
    const next=[clone(p),...packs]
    if(!storePacks(next))return false
    packs=next;navCounts();show(t('Игра добавлена в «Мои игры»','Added to My games'));return true
  },
  edit:function edit(p){
    if(browsingRoom)return switchFromRoom(()=>edit(p))
    if(!canEdit)return
    if(p.game==='flow')return openStudio(null,clone(p))
    if(p.game==='route')return openRoute(null,false,p)
    if(p.game==='town'){pack=clone(p);game='town';sampleKey='';editing=null;go('editor')}
  },
  download:p=>exportPack(p,p.cover?.match?.(/^[a-z0-9_-]+$/i)?p.cover:p.game)
})
let meeting=null,role='player',arrangements=[],configureSource=null,confirmSeat=null,defaultRules=null
// A fresh join starts as a player. Keep form choices separate from the
// approved seat used when reconnecting and from the other transport's form.
function joinExplanation(kind){
 const [purpose,question,answer]=kind==='tv'?[
   t('Покажите поле и счёт всей компании. Игроки ходят со своих телефонов.','Show the board and scores to everyone. Players take turns on their phones.'),
   t('Можно показывать экран всем?','Can everyone see this screen?'),
   t('Да. Загаданные слова, карты на руках и тайные роли скрыты.','Yes. Secret words, cards in hand and hidden roles stay private.')
 ]:kind==='watch'?[
   t('Вы смотрите игру без права хода. До старта ведущий может дать вам место.','Watch without taking turns. The host can seat you before the game starts.'),
   t('Можно угадывать слова?','Can I guess the word?'),
   t('Да, вслух. Ответ скрыт. Хотите ещё и объяснять? Выберите «Игрок».','Yes, guess out loud. The answer stays hidden. Choose Player to give clues too.')
 ]:[
   t('Вы делаете ходы. На этом устройстве видны ваши карты и тайная роль.','Take your turns here. This device shows your hand and your secret role.'),
   t('Кто увидит загаданное слово?','Who sees the secret word?'),
   t('Только тот, кто объясняет. Когда вы угадываете, ответ скрыт.','Only the person giving clues. When you’re guessing, the answer stays hidden.')
 ]
 return '<p>'+purpose+'</p><div class="join-privacy"><strong>'+icon('lock')+question+'</strong><p>'+answer+'</p></div>'
}
const guestLabel=kind=>kind==='tv'?t('Название экрана','Screen name'):t('Ваше имя','Your name')
function joinIdentity(id){
 const draft=joinDrafts[id]??={role:'player',name:guestName,screen:t('Телевизор','TV')}
 const options=[['player',t('Игрок','Player')],['watch',t('Зритель','Spectator')],['tv',t('Общий экран · ТВ','Shared screen · TV')]]
 return '<div class="join-identity"><label class="field">'+t('Как будете участвовать?','How will you take part?')+
   '<select name="role" autocomplete="off" aria-describedby="'+id+'-hint">'+
   options.map(([key,label])=>'<option value="'+key+'"'+(key===draft.role?' selected':'')+'>'+label+'</option>').join('')+
   '</select></label><div class="join-hint" id="'+id+'-hint" aria-live="polite" aria-atomic="true">'+joinExplanation(draft.role)+'</div>'+
   textField('<span>'+guestLabel(draft.role)+'</span>','guest',draft.role==='tv'?draft.screen:draft.name)+'</div>'
}
function changeJoinRole(form){
 const draft=joinDrafts[form.id],{role:picker,guest}=form.elements
 draft[draft.role==='tv'?'screen':'name']=guest.value
 draft.role=picker.value
 guest.value=draft.role==='tv'?draft.screen:draft.name
 guest.closest('label').querySelector('span').textContent=guestLabel(draft.role)
 form.querySelector('.join-hint').innerHTML=joinExplanation(draft.role)
}
function setGuest(values){
 role=values.role||'player'
 guestName=values.guest.trim()
 if(role==='tv')return
 if(values.avatar!==undefined)prefs.avatar=Number(values.avatar)
 prefs.name=guestName
 store('prefs',prefs)
}
const avatarPicker=()=>'<fieldset class="gc-avatars"><legend>'+t('Аватар','Avatar')+'</legend><div>'+Array.from({length:6},(_,i)=>'<label><input type="radio" name="avatar" value="'+i+'" aria-label="'+t('Аватар ','Avatar ')+(i+1)+'" '+(prefs.avatar===i?'checked':'')+'>'+PlaySurface.avatar({id:'p'+i})+'</label>').join('')+'</div></fieldset>'
function newMeeting(group){
  if(browsingRoom)return switchFromRoom(()=>newMeeting(group))
  television=curtain=nearHelp=false
  botDraft={}
  const tabs=transports()
  seatLimit=12;serverDraft=savedServer()||nativeRelay
  meeting={active:group?.id,names:group?.names||[],group:group?.name||'',nickname:group?.names?.[0]||prefs.name||t('Игрок 1','Player 1'),tabs,mode:info.relay&&!savedServer()?'lan':'online'}
  go('gather')
}
function createMeeting(v){
  const nick=v.host.trim()
  if(!nick)return invalid()
  keepFields(v)
  if(meeting.mode==='online'&&!onlineSetup($('#gather')))return
  role='player';mode=meeting.mode;host=true;editing=null;sampleKey='';prefs.name=nick
  if(v.avatar!==undefined)prefs.avatar=Number(v.avatar)
  store('prefs',prefs)
  game='town';pack={}
  const group=v.group.trim(),names=[nick,...meeting.names.slice(1).filter(n=>n!==nick)]
  members=(mode==='local'?names:[nick]).map((name,i)=>({name,id:'p'+i,bot:false,...(!i?{avatar:prefs.avatar}:{})}))
  if(mode==='local')seatLimit=12
  setupRoom(null,true)
  room.group=group;room.expected=names;room.groupId=meeting.group===group?meeting.active:''
  if(mode==='local'){stack=[];go('lobby',false)}else launch(v.roomPass)
}
function choices(){
 const all=[...packs,...(embedded?[embedded]:[]),...CatalogPacks(t),...Object.keys(gameList()).filter(k=>!['flow','route'].includes(k)).map(game=>({game}))]
 const titles=new Map(),res=[]
 arrangements=[]
 for(const item of all){
  try{
   const game=item.game,pack=item.title?item:{},title=gameTitle(pack)||gameList()[game][0]
   const {min,max}=rulesFor(game,pack),n=titles.get(title)||0
   if(n&&arrangements.some(a=>a.game===game&&packKey(a.pack)===packKey(pack)))continue
   const id=String(arrangements.length)
   arrangements.push({game,pack});titles.set(title,n+1)
   res.push({id,title:title+(n?' · '+(n+1):''),min,max,bots:!isTV()&&!!canBot(game,pack)})
  }catch{}
 }
 return res
}
function lobby(){
 const s=host?room.snapshot(room.hostId):snapshot
 experience.lobby(s)
 if(host)room.botOK=!isTV()&&canBot(game,pack)
 return (isTV()&&s.selected?'<div class="pm-hint">'+icon('info')+'<div>'+PlayModes.hint(tableKind(),'tv',t,curtain)+'</div></div>':'')+gathering.lobby(s,host?room:null,mode==='local',s.selected||s.restore?name(game,host?pack:s):'')
}
function configureRoom(id){
 if(!host||room.party)return
 const c=room.choices.find(x=>x.id===id)
 if(id!==undefined&&(!c||!room.canVote(c)))return invalid()
 configureSource={game,pack,original:defaultRules,choice:id||room.selected}
 if(c){
   game=arrangements[id].game;pack=clone(arrangements[id].pack);defaultRules=clone(pack)
 }else pack=clone(pack)
 go('configure')
}
function saveRules(form){
 readSetup(form)
 if(game==='route'){const issue=Games.route.problem(pack,t);if(issue)return show(issue)}
 const {min,max}=rulesFor(game,pack)
 if(room.members.length>max||min>max||min>room.seatLimit||!canBot(game,pack)&&room.members.some(p=>p.bot))return invalid()
 room.selected=configureSource.choice
 room.game=game;room.pack=pack;room.ready.clear();room.version++
 configureSource=null;room.broadcast();stack=[];go('lobby',false)
}
function groupForm(){
 const names=room.users().filter(p=>!p.bot).map(p=>p.name)
 return '<form id="group" class="panel stack">'+textField(t('Название компании','Group name'),'group',room.group,40,true,t('Например, по субботам','Saturday friends'))+
  '<p>'+names.map(esc).join(', ')+'</p><small>'+t('Сохраняются только имена. В следующий раз участники подтверждают вход заново.','Only names are saved. Players join again at the next meeting.')+'</small>'+submit(t('Сохранить','Save'))+'</form>'
}
function roomAgain(){
 if(!room||!host)return
 const was=room.party
 if(was){
   if(!was.state.done){persist();if(unsaved)return}
   clearTimeout(btime);clearTimeout(waitID)
   room.members=members=was.players.map(p=>({...p}))
   room.party=null;room.running=false;room.manualPause=false;room.pausedAt=0
   snapshot=null;waiting=false;blocked=false;who=room.hostId;clearPrivate()
 }
 room.gather=!room.playtest;room.selected=room.playtest?'current':'';room.resetBallot()
 if(!room.playtest){game=room.game='town';pack=room.pack={};defaultRules={}}
 room.boardPeers.clear();room.choices=room.playtest?[]:choices()
 room.broadcast();stack=[];go('lobby',false)
}
function seatPrompt(){
 const {id,peer}=confirmSeat,p=room.users().find(p=>p.id===id)
 const label=room.running?t('Передать место','Transfer seat'):t('Вернуть место','Restore seat')
 return '<div class="panel stack">'+subhead('lock',label)+'<p>'+t('Заявка · ','Request · ')+'<bdi>'+esc(room.pending.get(peer)?.name)+'</bdi><br>'+t('Место · ','Seat · ')+'<bdi>'+esc(p?.name)+'</bdi></p><p>'+
 t('Подтвердите лично, что это тот же игрок. Он получит карты и роль этого места.','Verify in person that this is the same player. They will receive the cards and role for this seat.')+
 '</p><div class="archive-actions">'+cmd('back',t('Отмена','Cancel'))+cmd('transferOK',label,'check','primary')+'</div></div>'
}
// One deliberate action by the host, also available at the privacy gate.
const skipDialog=document.createElement('dialog')
skipDialog.id='skip-choice'
skipDialog.className='host-dialog panel'
skipDialog.setAttribute('aria-labelledby','skip-heading')
skipDialog.setAttribute('aria-describedby','skip-note')
document.body.append(skipDialog)
function skipButton(id,withName=false){
 if(room?.party?.state?.ledger)return ''
 if(!host||!room?.skipKind(id))return ''
 const name=room.party.players.find(p=>p.id===id).name
 const label=room.skipKind(id)==='strategy'?t('Пропустить действие','Skip action'):t('Пропустить ход','Skip turn')
 return cmd('skipTurn:'+id,label+(withName?' · <bdi>'+esc(name)+'</bdi>':''),'arrow','turn-skip',
   'aria-haspopup="dialog" aria-label="'+esc(label+' · '+name)+'"')
}
function askSkip(id){
 const kind=host&&room?.skipKind(id)
 if(!kind||skipDialog.open)return invalid()
 const party=room.party,rev=party.rev,seat=party.players.find(p=>p.id===id)
 const details={
  bid:t('Игрок спасует в этих торгах. Его карты останутся при нём.','The player will pass in this auction and keep their cards.'),
  extra:t('Игрок не будет подкидывать карты в этот раз.','The player will pass on adding cards this time.'),
  offer:t('Игрок откажется от обмена козырной девятки.','The player will decline the trump nine exchange.'),
  stand:t('Игрок остановится на своих очках.','The player will stand with their current total.'),
  flip:t('Игра откроет верхнюю карту игрока.','The game will flip the top card.'),
  check:t('Игрок сделает чек без дополнительной ставки.','The player will check without adding to the pot.'),
  fold:t('Чтобы не добавлять фишки, игрок сбросит карты и выйдет из этой раздачи.','The player will fold for this deal without spending more chips.'),
  exchange:t('Обмен завершится с уже выбранными картами.','The draw will finish with the cards already selected.'),
  strategy:t('Игрок пропустит только это действие. Ставка или награда не засчитается, обмен будет отклонён. Остальные действия останутся доступны.','Only this decision is skipped. No bid or reward is recorded and any trade is declined. Remaining actions stay available.'),
  abstain:t('Голос игрока в этом голосовании не учитывается.','This vote will be counted without this player.'),
  night:t('В эту ночь игрок не совершит действия.','The player will take no action tonight.'),
  roll:t('Фишка останется на месте. Бросок перейдёт дальше.','The token will stay put. The turn passes without a roll.'),
  landed:t('Результат броска и эффект клетки сохранятся.','The roll and the effect of this space will stand.'),
  round:t('Текущее задание завершится. Можно передать устройство следующему участнику.','This challenge will end. Pass the device to the next person.'),
  kitty:t('Бот завершит разбор прикупа и назначит заказ. Первый ход останется за игроком.','A bot will finish distributing the kitty and set the contract. The player keeps the first lead.'),
  bot:t('По правилам нужен ход. Бот сделает только этот ход, затем игрок продолжит сам.','A move is required. A bot will play just this turn, then hand control back.')
 }
 const note=details[kind]||t('Очередь перейдёт дальше. Игрок сохранит место за столом.','The turn will pass. The player keeps their seat.')
 const away=room.waitingFor(seat)
 skipDialog.innerHTML='<div class="stack"><h2 id="skip-heading">'+(kind==='strategy'?t('Пропустить действие?','Skip action?'):t('Пропустить ход?','Skip turn?'))+'</h2>'+
   '<div class="disconnect-player">'+PlaySurface.avatar(seat)+'<bdi>'+esc(seat.name)+'</bdi></div>'+
   '<p id="skip-note">'+note+'</p><div class="disconnect-actions">'+
   cmd('cancel',t('Отмена','Cancel'),'','','autofocus')+cmd('confirm',t('Пропустить','Skip'),'','primary')+'</div></div>'
 skipDialog.onclick=e=>{
   const action=e.target.closest('button')?.dataset.go
   if(!action)return
   skipDialog.close()
   if(action!=='confirm')return
   if(!host||room?.party!==party||away!==room.waitingFor(seat)||!room.skipTurn(id,rev)){
     show(t('Ход уже изменился. Проверьте очередь.','The turn changed. Check whose turn it is.'))
     return
   }
   if(page==='cast')back()
   show(skipNotice(seat.name,room.lastSkip?.bot))
 }
 skipDialog.showModal()
}
const skipNotice=(name,bot)=>name+(bot?t(' · ход сделал бот',' · bot played this turn'):t(' · ход пропущен',' · turn skipped'))
// The choice belongs to the host and lasts only for this absence.
const disconnectDialog=document.createElement('dialog')
disconnectDialog.id='disconnect-choice'
disconnectDialog.className='host-dialog panel'
disconnectDialog.setAttribute('aria-labelledby','disconnect-heading')
disconnectDialog.setAttribute('aria-describedby','disconnect-note')
document.body.append(disconnectDialog)
let disconnectParty=null
const waitingForSeat=new Set()
function syncDisconnectChoice(){
 const s=host&&room?.running&&!room.local?room.party:null
 if(s!==disconnectParty){waitingForSeat.clear();disconnectParty=s}
 const missing=s&&!s.state.done&&!s.state.table?.done?s.players.filter(p=>
   room.waitingFor(p)):[]
 for(const id of waitingForSeat)if(!missing.some(p=>p.id===id))waitingForSeat.delete(id)
 const player=!room?.interrupted&&!room?.handingOver&&['play','menu','cast','home'].includes(page)&&
   missing.find(p=>!waitingForSeat.has(p.id))
 const dialog=disconnectDialog
 if(dialog.open){
   if(player&&dialog.dataset.seat===player.id&&s.uid===dialog.dataset.party)return
   dialog.close()
 }
 if(!player)return
 const bot=room.canStandIn(player.id)
 const note=bot?t('Партия на паузе. Бот может играть за этого участника до его возвращения.','Game paused. A bot can play for this person until they reconnect.'):
   t('Партия на паузе. В этой игре нет ботов. Дождитесь игрока или откройте список участников.','Game paused. This game has no bots. Wait for the player or manage seats.')
 dialog.dataset.seat=player.id;dialog.dataset.party=s.uid
 dialog.innerHTML='<div class="stack"><h2 id="disconnect-heading">'+icon('wifi')+t('Игрок отключился','Player disconnected')+'</h2>'+
   '<div class="disconnect-player">'+PlaySurface.avatar(player)+'<bdi>'+esc(player.name)+'</bdi></div>'+
   '<p id="disconnect-note">'+note+'</p><div class="disconnect-actions">'+
   cmd('waitPlayer',t('Подождать','Wait'),'clock','primary','autofocus')+
   (bot?cmd('standIn:'+player.id,t('Заменить ботом','Use a bot'),'bot'):cmd('cast',t('Участники','Players'),'users'))+'</div>'+skipButton(player.id)+'</div>'
 dialog.showModal()
}
function waitForPlayer(){
 waitingForSeat.add(disconnectDialog.dataset.seat)
 disconnectDialog.close()
 syncDisconnectChoice()
}
disconnectDialog.addEventListener('cancel',e=>{e.preventDefault();waitForPlayer()})
disconnectDialog.addEventListener('click',e=>{
 const action=e.target.closest('button')?.dataset.go
 if(!action)return
 const id=disconnectDialog.dataset.seat
 if(action==='skipTurn:'+id)return askSkip(id)
 if(action==='waitPlayer')return waitForPlayer()
 if(action==='cast'){
   waitForPlayer()
   if(browsingRoom)resumeTable()
   if(page!=='cast')go('cast')
   return
 }
 disconnectDialog.close()
 if(host&&room?.party===disconnectParty&&action==='standIn:'+id)room.startStandIn(id)
 syncDisconnectChoice()
})
function pausePanel(){
 const missing=new Set([...snapshot.offline,...(snapshot.reconnecting||[])])
 const players=snapshot.players.filter(p=>missing.has(p.id)&&!snapshot.awayUntilTurn?.includes(p.id)&&!snapshot.standIns?.some(x=>x.id===p.id&&x.active))
 if(snapshot.handingOver)return '<div class="panel stack gc-pause">'+subhead('crown',t('Передача ведения','Transferring hosting'))+'<p>'+t('Ждём подтверждения нового ведущего.','Waiting for the new host to accept.')+'</p></div>'
 const names=players.map(p=>esc(p.name)).join(', ')
 const bots=host?players.filter(p=>room.canStandIn(p.id)).map(p=>cmd('standIn:'+p.id,
   t('Заменить ботом','Use a bot')+(players.length>1?' · '+esc(p.name):''),'bot','primary')).join(''):''
 return '<div class="panel stack gc-pause">'+subhead('clock',t('Партия на паузе','Game paused'))+'<p>'+
 (names?t('Ждём подключения · ','Waiting for ')+names:t('Перерыв. Хозяин продолжит игру.','Taking a break. The host can resume play.'))+'</p>'+bots+
 (host?(names?cmd('cast',t('Управлять местами','Manage seats'),'users'):cmd('pause',t('Продолжить игру','Resume game'),'play','primary')):'')+'</div>'
}
function progressFor(s,id){
 if(s?.state?.ledger||trial||s?.playtest||!s?.resultId)return {}
 const title=gameTitle(s.pack)||gameList()[s.game]?.[0]||s.game
 const receipt=localGames.receipt(s,id,evenings.resolve(s),title)
 return receipt?{receipt}:{}
}
function logResult(s){
 if(s.state.ledger||trial||s.playtest||!s.evening)return
 const series=standardMatch(s.pack)
 const e=s.evening
 if(series&&s.state.table&&!s.state.table.done&&e.finishedAt){
   e.startedAt=Date.now();e.pausedMs=0;delete e.finishedAt
 }
 if(e.finishedAt)return
 if(s.state.done||series&&s.state.table?.done)e.finishedAt=Date.now()
 if(series?s.state.table?.done:s.state.done){
   const uid=series?s.resultId+'-'+s.state.step:s.resultId
   if(evenings.record({...s,uid}))setNavCount('evenings',evenings.count())
 }
}
function toggleTV(b){
 b.nextElementSibling.hidden=!b.nextElementSibling.hidden
 b.setAttribute('aria-expanded',String(!b.nextElementSibling.hidden))
}
function meetingAction(k,v,w){
 switch(k){
 case 'evenings':return go(k)
 case 'showInvite':{
    const panel=$('.ticket')
    ;(panel.querySelector('[data-share-invite]')||panel.querySelector('button'))?.focus({preventScroll:true})
    panel.scrollIntoView({block:'center'})
    return
 }
 case 'gather':return newMeeting()
 case 'transport':{
   const vals=Object.fromEntries(new FormData($('#gather')))
   keepFields(vals);meeting.nickname=vals.host;meeting.group=vals.group;meeting.mode=selectMode(v)
   if(vals.avatar!==undefined)prefs.avatar=Number(vals.avatar)
   return paint()
 }
 case 'vote':case 'ready':{
   const msg={kind:k,choice:v,version:host?room.version:snapshot.version,ready:!snapshot?.ready?.includes(who)}
   return host?room.ballot(room.hostId,msg):net.send('host',msg)
 }
 case 'pick':return configureRoom(v)
 case 'configure':return configureRoom()
 case 'group':case 'addPerson':return go(k)
 case 'unpick':return roomAgain()
 case 'returnRoom':return room.party&&!room.party.state.done&&!snapshot?.v?.table?.done?go('park'):roomAgain()
 case 'parkOK':return roomAgain()
 case 'bench':case 'dropSeat':return room.drop(v,k==='bench')
 case 'watch':if(!room.watch(v))invalid();return
 case 'promote':if(!room.promote(v))invalid();return
 case 'endView':return room.endView(v)
 case 'standIn':if(!host||!room?.startStandIn(v))invalid();return
 case 'transfer':confirmSeat={peer:v,id:w};return go('seatPrompt')
 case 'transferOK':{
   const {peer,id}=confirmSeat
   if(!room.transfer(peer,id)){back();return invalid()}
   if(room.party)persist()
   return back()
 }
 case 'pause':
   if(!host||!room?.running||room.party.state.done)return
   room.manualPause=!room.manualPause
   room.tick();commit()
   if(page==='menu')back()
   return
 }
}

setInterval(()=>{
 const output=root.querySelector('[data-pm-clock]')
 if(!output||!Number(output.dataset.pmClock))return
 const seconds=Math.ceil((Number(output.dataset.pmClock)-Date.now())/1000)
 output.textContent=seconds>0?String(seconds):t('Время вышло','Time’s up')
 if(seconds<=0){output.dataset.pmClock='0';const button=root.querySelector('[data-go="sheet:timer"]');if(button)button.textContent=t('Ещё минута','One more minute')}
},1000)
function updateSheet(op,value){
 const s=room?.party
 if(!host||!isTV()||!s?.state.ledger||page!=='play'||s.state.done)return
 if(op==='finish'){
   s.state.done=true
   if(s.evening)s.evening.finishedAt=Date.now()
 }else if(!PlayModes.apply(s.state.ledger,op,value))return invalid()
 s.rev++
 commit()
}
function tools(){
 const v=snapshot
 return '<form class="stack panel" id="roll">'+subhead('dice',t('Бросок','Roll dice'))+'<div class="row dice-types">'+[4,6,8,10,12,20,100].map(n=>cmd('die:'+n,'D'+n)).join('')+'</div>'+
 '<label class="field">'+t('Кубики и модификатор','Dice and modifier')+'<input name="expr" data-draft="dice" value="'+esc(local.expr||'2d6+1')+'" required maxlength="20"></label>'+(isTV()&&!curtain?'':'<label class="row"><input type="checkbox" name="private" value="yes" data-draft="private" '+(local.hidden?'checked':'')+'>'+t('Только мне','Private roll')+'</label>')+submit(t('Бросить','Roll'))+'</form>'+
 '<form class="stack panel" id="score"><div class="split">'+subhead('crown',t('Ручной счётчик','Manual counter'))+'<b>'+v.score+'</b></div><p>'+
 t('Для дополнительных подсчётов. Значение видно другим игрокам и не влияет на результат партии.','Keep a separate tally. Other players can see it. It does not affect the game result.')+'</p><div class="actions"><input data-draft="amount" type="number" step="1" autocomplete="off" name="amount" value="1" aria-label="'+t('Изменение счёта','Score change')+'" min="-9999" max="9999" required>'+submit(t('Прибавить','Add'))+'</div><small>'+t('Для вычитания введите отрицательное число.','Enter a negative number to subtract.')+'</small></form>'+
 '<div class="stack compact" aria-live="polite">'+[...v.log].reverse().map((x,i)=>'<div class="output"><b>'+esc(v.players.find(p=>p.id===x.id).name)+(x.only?' · '+t('Лично','Private'):'')+'</b><span>'+(x.result?'D'+x.result.sides+' · '+x.result.dice.join(' + ')+(x.result.mod?' '+signed(x.result.mod):'')+' = '+x.result.total:t('Счётчик ','Counter ')+signed(x.delta)+' → '+x.score)+'</span>'+(!i&&x.result?experience.rollArt(x.result.dice):'')+'</div>').join('')+'</div>'
}
const signed=n=>n>0?'+'+n:String(n)
const sharedScreen=v=>mode==='local'&&(isTV()||v.players.filter(p=>!p.bot).length>1)
const finishMove=step=>({type:'table',step,move:{finish:true}})
function againRound(){
 const s=room?.party
 if(!host||who!==room?.hostId||!s?.state?.table?.done||!standardMatch(s.pack)||snapshot.v.step!==s.state.step)return invalid()
 // Run the two normal graph transitions, including awards, before broadcasting.
 const next=clone(s)
 if(!Table.apply(next,who,finishMove(s.state.step))||
    !Table.apply(next,who,{type:'choice',step:next.state.step,index:1}))return invalid()
 if(next.evening){next.evening.startedAt=Date.now();next.evening.pausedMs=0}
 room.party=next
 local={};savedDrafts={};commit()
}
// Offer a shortcut only when the first decision is actually below the fold.
function choiceShortcut(){
 if(page!=='play'||!['story','flow'].includes(snapshot?.game))return
 const prose=root.querySelector('.st-chapter>.st-story,.fp-body>.fp-prose')
 const first=root.querySelector('.st-decisions button[data-act],.fp-options button[data-act],.fp-body>button.primary[data-act]')
 const old=root.querySelector('.choice-shortcut')
 if(!prose||!first)return old?.remove()
 if(old)old.hidden=true
 const needed=first.getBoundingClientRect().bottom+scrollY>innerHeight+1&&prose.getBoundingClientRect().top<first.getBoundingClientRect().top
 if(old){
   old.hidden=!needed
   if(needed)layout.fitContent()
   return
 }
 if(!needed)return
 const skip=document.createElement('button')
 skip.type='button';skip.className='btn choice-shortcut'
 skip.innerHTML=icon('arrow')+t('К действиям','Jump to actions')
 skip.onclick=()=>{
   first.scrollIntoView({block:'center'})
   first.focus({preventScroll:true})
 }
 prose.before(skip)
 layout.fitContent()
}
window.addEventListener('resize',choiceShortcut)
function coverWord(reveal=false){
 window.PartyWords?.cover(root,snapshot?.v,reveal&&page==='play'&&mode==='local',t,icon)
}
document.addEventListener('visibilitychange',()=>{
 if(!document.hidden)return
 coverWord()
 document.querySelector('.pm-night[open]')?.close()
 if(page==='play'&&host&&privateTurns(room?.party))passTo(who)
})
window.addEventListener('pagehide',()=>coverWord())
function gatePanel(){
 const privacy=isTV()?t('Все, кроме этого игрока, отвернитесь','Everyone except this player, look away'):t('Передайте устройство игроку','Pass the device to')
 const pass='<div class="panel stack center empty">'+badge('lock')+'<p>'+privacy+'</p><h2>'+esc(snapshot.players.find(p=>p.id===who).name)+'</h2>'+
   cmd('unlock',t('Открыть мой экран','Show my screen'),'lock','primary')+skipButton(who)+'</div>'
 return snapshot.v.table?.done?PlaySurface.result(snapshot,baseUI(),'',pass,true):pass
}
function play(){
 if(blocked)return gatePanel()
 if(snapshot.paused)return pausePanel()
 if(snapshot.role)return Audience.render(snapshot,{t,esc,icon})
 const v=snapshot
 const ui={...baseUI(),pack:{},id:v.id,shared:sharedScreen(v),host:v.id===(v.hostId||'p0'),hostId:v.hostId||'p0',players:v.players,standIns:v.standIns,cover:v.cover||v.game,hints:guideOn(),rev:v.rev,autoMeld:prefs.autoMeld===true,autoMeldField,avatar:PlaySurface.avatar,
   reject:reason=>'data-reject="'+esc(reason)+'"'}
 ui.example=(v.guide||playContext()?.details)?.example
 ui.oneDevice=mode==='local'
 ui.sharedTV=isTV()&&!curtain
 if(ui.sharedTV&&v.game==='cards'&&!room.party.pack.labels)ui.openHands=room.party.state.piles
 if(v.v.ledger&&v.done)return '<div class="pm-sheet panel stack"><h2>'+t('Партия завершена','Game finished')+'</h2>'+
   v.players.map((p,i)=>'<div class="split"><b>'+esc(p.name)+'</b><strong>'+(v.v.ledger.type==='paper'?v.v.ledger.scores[i]:v.v.ledger.out.includes(p.id)?t('Выбыл','Out'):t('В игре','In play'))+'</strong></div>').join('')+
   cmd('rematch',t('Ещё партия','Play again'),'play','primary')+cmd('returnRoom',t('В комнату','Back to room'),'users')+cmd('exit',t('Выйти','Exit'))+'</div>'
 if(v.v.ledger)return PlayModes.sheet(v.v.ledger,v.players,{t,esc,icon,cmd},room.party.pack)
 ui.table=opts=>PlaySurface.table(ui,opts)
 const tableDone=v.v.table?.done
 ui.standard=!!v.v.series
 let body=Games[v.game].render(v.v,ui)
 if(v.activity)body=TableActivity.render(body,v.activity,ui)
 if(v.done||tableDone){
   let actions=''
   if(tableDone){
     if(ui.host){
       actions=(ui.standard?cmd('againRound',v.v.node.rules==='rummy'?t('Ещё партия','Play again'):t('Ещё раунд','Another round'),'play','primary'):'')+
        '<button type="button" class="btn '+(ui.standard?'':'primary')+'" '+data(finishMove(v.v.step))+'>'+
        (ui.standard?t('К счёту серии','Series scores'):t('Продолжить сценарий','Continue story'))+icon('arrow')+'</button>'
     }else actions='<p>'+t('Ждём решения ведущего','Waiting for the host')+'</p>'
   }else if(host)actions=cmd('rematch',t('Ещё партия','Play again'),'play','primary')
    if(host&&!trial)actions+=cmd('returnRoom',t('В комнату','Back to room'),'users')
   if(!tableDone||!ui.host)actions+=cmd(trial?'finishTrial':'exit',onlineTrial?t('В редактор','Back to editor'):closingRoom()?t('Закрыть комнату','Close room'):t('Выйти','Leave'))
   if(StoryFinale.applies(v)){
     ui.gameTitle=tableTitle()
     ui.earned=trial||ui.shared?[]:passport.earned(v.receipt)
     if(!trial&&ui.shared&&v.game==='flow'&&Games.flow.canShareTV(pack)){
       // Only present team-wide rewards. A shared finale must not identify a private inventory.
       const {state,players}=room.party
       ui.teamItems=(state.seats[players[0].id]?.items||[]).filter(key=>players.every(p=>state.seats[p.id].items.includes(key)))
       ui.earned=(pack.achievements||[]).filter(a=>players.every(p=>Games.flow.earned(state,pack,p.id,a,v.v.winners?.includes(p.id))))
     }
     if(trial)actions=cmd('rematch',t('Ещё партия','Play again'),'play','primary')+cmd('finishTrial',t('В редактор','Back to editor'),'nodes')
   }
   if(!trial&&GameReview.available(v))actions+=cmd('replay',t('Повтор ходов','Replay moves'),'clock')
   body=PlaySurface.result(v,ui,body,actions,sharedScreen(v))
 }
 return (trial?'<div class="trialbar"><b>'+t('Пробная партия','Playtest')+'</b>'+cmd('finishTrial',(vTrialLabel()),'nodes')+'</div>':'')+body
}
function pauseMenu(){
 const localGame=mode==='local'
 const running=host&&!gameFinished(room.party)
 const pace=running&&room.party.players.some(p=>p.bot)?botPaceField():''
 const pause=running&&(!localGame||room.manualPause)?
   cmd('pause',room.manualPause?t('Снять паузу','Resume game'):t('Пауза для всех','Pause for everyone'),'clock'):''
 const leaveButton=onlineTrial?cmd('exit',t('В редактор','Back to editor'),'nodes'):
   localGame?'':cmd('exit',closingRoom()?t('Закрыть комнату','Close room'):t('Выйти из комнаты','Leave room'),'close','danger')
 return '<div class="hero mini"><div class="stack"><div class="guide-title"><h2>'+tableTitle()+'</h2>'+guideTrigger()+'</div></div>'+
   gameArt(snapshot.game,snapshot)+'</div><div class="panel stack pause-actions">'+
   cmd('back',t('Продолжить','Continue'),'play','primary')+roomNavigation()+
   (snapshot.v.node?.rules==='thousand'?autoMeldField():'')+pace+
   reviewActions()+layoutButton()+experience.screenButton()+
   shareInviteButton()+(chatPlayer()?cmd('tools',titles().tools,'dice'):'')+
   (!localGame&&!trial?cmd('myRooms',titles().rooms,'users'):'')+hostButton()+broadcastButton()+pause+
   (host&&!trial?cmd('save',t('Сохранить копию','Save a copy'),'save')+
     cmd('archiveNow',t('Скачать партию','Download save'),'down')+copyNotice():'')+
   cmd('settings',titles().settings,'settings')+cmd('help',t('Помощь по приложению','App help'),'help')+
   problemButton()+leaveButton+'</div>'
}
function pageBody(){
 switch(page){
   case 'home':return home()
   case 'features':return features.page()
    case 'catalog':return '<div id="catalog-body">'+catalog.render()+'</div>'
    case 'evenings':return '<div id="evening-body">'+evenings.render(sectionQuery)+'</div>'
    case 'gather':return gathering.setup({...meeting,nearHelp,selection:modePicker('transport'),connection:meeting.mode==='local'?'':connectionFields(meeting.mode),groups:evenings.groups(),avatar:avatarPicker()})
    case 'configure':return configure()
    case 'group':return groupForm()
    case 'addPerson':return '<form class="panel stack" id="addPerson">'+textField(t('Имя игрока','Player name'),'player')+submit(t('Добавить','Add'))+'</form>'
    case 'seatPrompt':return seatPrompt()
    case 'park':return '<div class="panel stack"><p>'+t('Сохраним партию и вернём всех к выбору игры.','Save this game and bring everyone back to the lobby.')+'</p><div class="gc-line">'+cmd('back',t('Отмена','Cancel'))+cmd('parkOK',t('В комнату','Back to room'),'users','primary')+'</div></div>'
   case 'studio':return studio.gallery()
   case 'routeEdit':return routeEditor.body()
   case 'forge':return studio.body()
   case 'about':return about()
   case 'editor':return editor()
   case 'config':return config()
   case 'rooms':return myRoomsPage()
   case 'join':return join()
   case 'lobby':return lobby()
   case 'settings':return settings()
   case 'mcp':return mcpGuide()
   case 'mcpGame':return mcpGame()
   case 'archive':return backupForm()
   case 'saves':return saved()
   case 'renameSave':return editCopy()
   case 'permission':return permission()
   case 'resumeSite':return '<form id="resume-site" class="stack panel">'+subhead('globe',t('Вернуться за стол','Return to the table'))+'<p>'+t('Откройте новую комнату и подтвердите прежние места игроков.','Open a new room and confirm the returning players.')+'</p>'+serverField()+continuity.field(protectedRoom)+submit(t('Создать комнату','Create room'))+cmd('offline',t('Один экран','One device'),'device')+'</form>'
   case 'roomAuth':return authForm()
   case 'waiting':return waitPage()
   case 'tools':return tools()
   case 'play':return play()
   case 'help':return '<h2>'+t('Справка','Reference')+'</h2>'+help()
   case 'gate':return gatePanel()
   case 'menu':return pauseMenu()

   case 'forget':return confirmText(t('Игра исчезнет из «Моих игр». Начатые партии сохранятся.','This removes the game from My games. Saved games will remain.'),'forgetOK')
   case 'drop':{
     const s=saves.find(x=>x.uid===saveId)
     const warning=s.manual?t('Эту копию нельзя будет восстановить.','This copy cannot be recovered.'):
       t('Автосохранение будет удалено с этого устройства. Другие партии и ручные копии останутся.','This autosave will be deleted from this device. Other games and manual copies will remain.')
     return saveSummary(s)+confirmText(warning,'dropOK')
   }
   case 'error':if(roomEnded)return '<p>'+esc(trouble)+'</p>'+cmd('leave',t('В меню','Main menu'),'home','primary')+cmd('newCode',t('Ввести другой код','Enter another code'),'link')
   return '<p>'+esc(trouble)+'</p>'+(mode==='bt'?cmd('appSettings',t('Настройки приложения','App settings'),'settings')+cmd('btSettings',t('Настройки Bluetooth','Bluetooth settings')):'')+cmd('retry',t('Повторить','Try again'),'link','primary')+problemButton()+cmd('leave',onlineTrial?t('В редактор','Back to editor'):t('В меню','Main menu'))
 }
 return ''
}
function content(){
 const mark={forget:'trash',drop:'trash',error:roomEnded?'lock':'wifi'}[page]
 return mark?'<section class="panel stack center empty confirm">'+badge(mark)+pageBody()+'</section>':pageBody()
}
// Read the actual saved turn back before promising the player it can be
// resumed. An old autosave, a failed write or a cleared tab is not enough.
function savedTurn(){
 const s=room.party,rows=read('saves',[])
 if(!Array.isArray(rows))return null
 const source=room.restoreSource
 const row=rows.find(x=>x?.uid===s.uid&&!x.manual)||source&&rows.find(x=>x?.uid===source.uid&&x.time===source.time)
 if(!row||row.rev!==s.rev||!Number.isFinite(row.time)||row.game!==s.game)return null
 const pack=row.pack||rows[row.routePack??row.flowPack]?.pack
 const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
 const roster=players=>players?.map(p=>[p?.id,p?.name,!!p?.bot])
 // Choosing the host in the lobby changes no saved move.
 const state=source?{...s.state,hostId:row.state?.hostId}:s.state
 return Array.isArray(row.players)&&same(roster(row.players),roster(s.players))&&same(row.state,state)&&
  same(row.log,s.log)&&same(row.rolls,s.rolls)&&same(pack,s.pack)?row:null
}
function saveReceipt(){
 const s=room.party,row=savedTurn(),owner=s.players.find(p=>p.id===room.hostId)
 const state=row?t('Партия сохранена','Game saved'):t('Сохранение не подтверждено','Save not verified')
 const backup=GameArchive.supported()
 const holder=mode==='local'?t('На этом устройстве','On this device'):
   t('На устройстве ведущего · ','On the host’s device · ')+'<bdi>'+esc(owner?.name)+'</bdi>'
 const info=row?holder+'<br>'+when(row.time,true):changedElsewhere(s)?
  t('Автосохранение изменено или удалено в другой вкладке. Повторите запись, чтобы сохранить эту партию отдельно.','Another tab changed or removed the autosave. Retry to save this game separately.'):
  t('Последний ход может потеряться. Освободите место и повторите запись.','The last move may be lost. Free space and try saving again.')
 return '<div class="save-receipt" role="'+(row?'status':'alert')+'"><strong>'+icon(row?'check':'save')+state+'</strong>'+
  '<span>'+esc(saveInfo(s,t).progress)+'</span><small>'+info+'</small></div>'+
  (backup||!row?'<div class="archive-actions">'+(!row?cmd('retrySave',t('Повторить запись','Retry save'),'save'):'')+
   (backup?cmd('archiveNow',t('Скачать партию','Download save'),'down'):'')+'</div>':'')
}
function discardPanel(){
 return '<header>'+badge('trash')+'<h2 id="exit-heading">'+t('Выйти без сохранения?','Exit without saving?')+'</h2></header>'+
   '<div class="exit-message" id="exit-message"><h3>'+tableTitle()+'</h3><p>'+
   t('Автосохранение этой партии будет удалено. Другие партии и ручные копии останутся.','This game’s autosave will be deleted. Other games and manual copies will be kept.')+
   '</p></div><p class="exit-error" role="alert"></p><div class="room-exit-actions">'+
   cmd('back',t('Отмена','Cancel'),'','','autofocus')+cmd('discardGameOK',t('Удалить и выйти','Delete and exit'),'','danger')+'</div>'
}
function discardGame(){
 if(page!=='exit'||!discardTarget||!canDiscardGame()||discardTarget.uid!==room.party.uid)return
 // Re-read and expand shared assets before removing one autosave. Another tab
 // may have created a copy or advanced this same game during confirmation.
 let raw
 try{raw=JSON.parse(localStorage.getItem('circle.saves')??'[]')}catch{}
 const latest=saveList(raw)
 if(!Array.isArray(raw)||latest.length!==raw.length){
   $('#room-exit .exit-error').textContent=t('Не удалось проверить сохранения. Ничего не удалено.','Could not verify your saves. Nothing was deleted.')
   return
 }
 const current=latest.find(s=>!s.manual&&s.uid===discardTarget.uid)
 if(current&&(current.time!==discardTarget.time||current.mode!=='local')){
   $('#room-exit .exit-error').textContent=t('Автосохранение изменилось в другой вкладке. Оно не удалено.','Another tab changed the autosave. It was not deleted.')
   return
 }
 const next=latest.filter(s=>s!==current)
 if(current&&!writeSaves(next)){
   $('#room-exit .exit-error').textContent=t('Не удалось удалить автосохранение. Попробуйте ещё раз.','Could not delete the autosave. Please try again.')
   return
 }
 saves=next;unsaved=false
 leave()
}
function exitPanel(){
 if(discardTarget)return discardPanel()
 const end=closingRoom()
 const receipt=host&&room?.party&&!trial&&!room.party.state.done?saveReceipt():''
 const note=end?t('Все участники отключатся, а код и ссылка перестанут действовать.','Everyone will disconnect. The room code and link will stop working.')+
   (room.party&&!receipt?' '+(unsaved?t('Не удалось сохранить партию. Прогресс может быть потерян.','Save failed. Progress may be lost.'):
    t('Партия останется в сохранениях.','Your saved game will remain.')):''):
   receipt?'':host&&room?.party&&unsaved?t('Не удалось сохранить партию. Прогресс может быть потерян.','Save failed. Progress may be lost.'):
   host&&room?.party?t('Партия сохранена на этом устройстве.','The game is saved on this device.'):
   !host&&snapshot&&mode==='online'?t('Остальные продолжат играть. Пока комната открыта, вы сможете вернуться через «Мои комнаты».','Others can keep playing. Rejoin from My rooms while the room is open.'):
   mode==='local'?t('Вы вернётесь в библиотеку. Сохранённые партии останутся на этом устройстве.','Return to the library. Your saved games will stay on this device.'):
   t('Чтобы вернуться, подключитесь с того же устройства.','Rejoin from this device to return.')
 const dest=switchTo&&myRooms.find(switchTo)
 const target=dest?'<h3>'+t('Перейти в комнату','Switch to room')+' · '+esc(dest.host)+' · '+esc(dest.room.slice(-4))+'?</h3>':afterExit?'<h3>'+t('Сейчас вы в комнате','You are in a room')+'</h3><p>'+(end?t('Чтобы продолжить отдельно, нужно закрыть текущую комнату.','To continue separately, close the current room first.'):t('Чтобы продолжить отдельно, выйдите из текущей комнаты.','Leave this room to continue separately.'))+'</p>':''
 const home=!browsingRoom&&!onlineTrial&&mode!=='local'&&!dest&&(host?room:snapshot)
 const confirm=dest||afterExit?(end?t('Закрыть и перейти','Close and switch'):t('Выйти и перейти','Leave and switch')):
   end?t('Закрыть комнату','Close room'):t('Выйти','Leave')
 return '<header>'+badge(end?'lock':'enter')+'<h2 id="exit-heading">'+titles().exit+'</h2></header>'+
   (target||note||onlineTrial?'<div class="exit-message" id="exit-message">'+target+(note?'<p>'+note+'</p>':'')+
    (onlineTrial&&!dest?'<small>'+t('Вы вернётесь к своему черновику.','You will return to your draft.')+'</small>':'')+'</div>':'')+
   receipt+
   (home?cmd('roomHome','<span>'+t('На главную','Home')+'<small>'+t('Вы останетесь в комнате','You’ll stay in the room')+'</small></span>','home','exit-home'):'')+
   (afterExit&&end&&room.running?cmd('returnRoom',t('Выбрать игру в этой комнате','Choose a game in this room'),'users','primary'):'')+
   '<p class="exit-error" role="alert"></p><div class="room-exit-actions">'+
   cmd('back',t('Отмена','Cancel'),'','','autofocus')+cmd('leave',confirm,'','danger')+'</div>'
}
// Preserve the lobby behind the confirmation, but never leave a private hand
// or an editor draft on screen when the confirmation came from another page.
function renderExit(current){
 let dialog=$('#room-exit')
 if(!dialog){
   if(current!=='lobby')root.innerHTML='<main class="shell"></main>'
   dialog=document.createElement('dialog')
   dialog.id='room-exit'
   dialog.className='room-exit'
   dialog.setAttribute('aria-labelledby','exit-heading')
   dialog.oncancel=e=>{e.preventDefault();back()}
   root.querySelector('main').append(dialog)
 }
 if(closing)return
 const focused=dialog.contains(document.activeElement)?document.activeElement.dataset.go:null
 dialog.innerHTML=exitPanel()
 if(dialog.querySelector('.exit-message'))dialog.setAttribute('aria-describedby','exit-message')
 else dialog.removeAttribute('aria-describedby')
 if(!dialog.open)dialog.showModal()
 else ([...dialog.querySelectorAll('button')].find(el=>el.dataset.go===focused)||dialog.querySelector('[autofocus]')).focus({preventScroll:true})
}

async function confirmExit(direct=false){
 if(closing)return
 const dest=direct?'':switchTo
 // An explicit exit from the game menu or results is already a decision.
 // Show the recovery controls only when the current save cannot be verified.
 if(direct&&host&&room?.party&&!trial&&(!room.party.state.done||unsaved)&&!savedTurn())return go('exit')
 if(dest&&!myRooms.find(dest)){back();return show(t('Комната уже закрыта.','Room already closed.'))}
 // Recheck the successful receipt if another tab cleared storage while the
 // confirmation was open. A second press can still deliberately leave.
 if(page==='exit'&&host&&room?.party&&root.querySelector('.save-receipt[role=status]')&&!savedTurn())return paint()
 const next=afterExit
 function finish(){if(dest)onlineTrial=null;leave();if(dest)rejoinRoom(dest);else next?.()}
 if(!closingRoom()||mode!=='online')return finish()
 const source=room
 closing=true
 const controls=$('#room-exit')||root
 for(const b of controls.querySelectorAll('button'))b.disabled=true
 const button=root.querySelector(direct?'[data-go=exit]':'[data-go=leave]')
 if(button)button.textContent=t('Закрываем…','Closing…')
 const closed=await net.closeRoom()
 closing=false
 if(source!==room)return
 if(closed)return finish()
 // A result dialog covers the global notice. Offer retry in the game menu.
 if(page==='play'&&root.querySelector('dialog[open]'))go('menu')
 else paint()
 const message=t('Сервер не подтвердил закрытие. Проверьте соединение и повторите.','Close not confirmed. Check your connection and try again.')
 const alert=$('#room-exit .exit-error')
 if(alert)alert.textContent=message
 else show(message)
}
function confirmText(msg,k){return '<p>'+msg+'</p><div class="actions">'+cmd('back',t('Отмена','Cancel'))+cmd(k,t('Удалить','Delete'),'trash','danger')+'</div>'}
let watchTick,watchEpoch=0
function updateWatchClock(){
 clearInterval(watchTick)
 const clock=$('#gc-elapsed')
 if(!clock)return
 const update=()=>{
   const elapsed=Math.floor(((snapshot.elapsed||0)+(snapshot.paused||snapshot.done||snapshot.v?.done?0:Date.now()-watchEpoch))/1000)
   clock.textContent=String(Math.floor(elapsed/60)).padStart(2,'0')+':'+String(elapsed%60).padStart(2,'0')
 }
 update()
 if(!snapshot.paused&&!snapshot.done&&!snapshot.v?.done)watchTick=setInterval(update,1000)
}
function searchVote(text){
 const filter=text.toLocaleLowerCase().replaceAll('ё','е').trim()
 const list=[...root.querySelectorAll('.gc-game')]
 for(const row of list)row.hidden=!row.querySelector('b').textContent.toLocaleLowerCase().replaceAll('ё','е').includes(filter)
 if($('#gc-empty'))$('#gc-empty').hidden=!list.length||list.some(row=>!row.hidden)
}
function paint(){
 if(page==='play'&&snapshot&&!blocked)GameReview.remember(snapshot,sharedScreen(snapshot))
 if(page!=='play'){
   lessons.sync(null)
   layout.leave()
 }
 if(skipDialog.open&&(!host||!['cast','gate','play','menu','home'].includes(page)))skipDialog.close()
 $('#game-guide[open]')?.sync()
 if(page!=='home')$('#bot-picker[open]')?.close()
 if(host&&mode==='online'&&room)net.playing?.(room.running&&!room.playtest&&!room.party?.state.done?room.party?.gameId:'')
 if(root.dataset.page!==page||page==='home'||page==='config')writePath()
 if(page!=='rooms')myRooms.stop()
 if(page==='lobby'||page==='play')rememberRoom()
 const focus=document.activeElement, fkey=focus?.dataset?.draft, start=focus?.selectionStart,end=focus?.selectionEnd
 const scrolls=page==='play'?Array.from(root.querySelectorAll('[data-fan]'),el=>el.scrollLeft):[]
 if(page!=='play')closeScale()
 if(page!=='play'&&page!=='settings')outfit.close()
 const passBefore=root.dataset.page===page?root.querySelector('input[name=roomPass]')?.value:''
 const movesState=page==='play'?TableActivity.preserve():null
 const previousFinale=StoryFinale.preserve()
 const current=root.dataset.page,prevResult=root.querySelector('[data-outcome]')?.dataset.outcome
 if(current==='play'||current==='tools')for(const el of root.querySelectorAll('[data-draft]')){
   if(el.tagName==='DETAILS')savedDrafts[el.dataset.draft]=el.open
   else if(el.matches(':is(input,textarea,select)')&&el.dataset.dirty)savedDrafts[el.dataset.draft]=el.matches('[type=checkbox],[type=radio]')?el.checked:el.value
 }
 const returningToLobby=current==='exit'&&page==='lobby'&&root.classList.contains('lobby-view')
 const filter=(current===page||returningToLobby)&&$('#gc-filter')?.value,tvOpen=(current===page||returningToLobby)&&$('.gc-tv button')?.getAttribute('aria-expanded')==='true'
 const botPanels=current===page?[...root.querySelectorAll('.bot-setup[open]')].map(el=>el.dataset.botGroup):[]
 const rulesOpen=current===page&&$('.rule-settings')?.open
 const wasOpen=current===page&&$('details.private')?.open
 if(page!=='play'||(snapshot?.game!=='route'&&!snapshot?.v?.board?.atlas)||snapshot.paused){
   const leaveRoute=!snapshot||page==='home'||page==='lobby'
   RouteClips.reset(leaveRoute)
   if(leaveRoute)window.mountRoute.reset()
 }
 // An exit prompt changes the route, but the lobby behind it must keep its layout.
 if(page!=='exit')root.classList.toggle('lobby-view',page==='lobby')
 root.dataset.page=page
 if(page!=='home'){stripResize?.disconnect();syncCount()}
 if(page==='cast'){castDialog();syncDisconnectChoice();return}
 $('#seats')?.close()
 if(page==='exit')return renderExit(current)
 if(current!==page)sectionQuery=''
 root.toggleAttribute('data-section',railPages.has(page))
 root.removeAttribute('data-filtering')
 root.innerHTML=top()+'<main class="shell '+(['home','features','studio','forge','catalog','evenings','lobby'].includes(page)?'':page==='play'?'play':page==='routeEdit'?'route-edit-shell':'thin')+'">'+content()+sectionFeedback()+'</main>'
 if(sectionQuery&&page!=='evenings')filterSection()
 if(current===page&&focus?.id==='section-search'){
   $('#section-search')?.focus({preventScroll:true})
   $('#section-search')?.setSelectionRange(start,end)
 }
 syncRail(current)
 if(page!=='home'&&page!=='play'){
   const header=root.querySelector(':scope > .bar')
   const roomLinks=header?.querySelector('.gc-room-links')
   if(roomLinks)roomLinks.insertAdjacentHTML('beforebegin',navTrigger())
   else header?.insertAdjacentHTML('beforeend',navTrigger())
 }
 if(passBefore&&root.querySelector('input[name=roomPass]'))root.querySelector('input[name=roomPass]').value=passBefore
 continuity.updateClock()
 updateWatchClock()
 if(tvOpen&&$('.gc-tv'))toggleTV($('.gc-tv button'))
 if(returningToLobby)(root.querySelector('.gc-exit')||root.querySelector('[data-go="back"]'))?.focus({preventScroll:true})
 if($('#gc-filter')&&(current===page||returningToLobby)){
    if(filter){$('#gc-filter').value=filter;searchVote(filter)}
    if(focus?.id==='gc-filter'){$('#gc-filter').focus({preventScroll:true});$('#gc-filter').setSelectionRange(start,end)}
 }
 if(page==='home'){searchGames();syncCount()}
 if(page==='settings'){fitInterface();mountUpdate(current!==page)}
 if(page==='rooms'||page==='home'||page==='saves')myRooms.refresh()
 syncDisconnectChoice()
 if(!host&&(waiting||botInControl(snapshot)))markBusy()
 if(root.querySelector('#pm-pot'))PlayModes.splitPot(root.querySelector('#pm-pot'))
 if(page==='configure'&&$('.rule-settings'))$('.rule-settings').open=true

 const result=root.querySelector('[data-outcome]')
 if(page==='play'&&result?.id==='story-finale')StoryFinale.mount(snapshot,previousFinale)
 if(result&&!prevResult&&!result.matches('dialog')){
   window.scrollTo(0,0)
   result.querySelector('h1')?.focus({preventScroll:true})
 }else if(prevResult&&!result&&page==='play')window.scrollTo(0,0)
 if(page==='routeEdit')routeEditor.mount()
 window.mountPark?.(page==='play'?snapshot?.v:null,snapshot?.session,t)
 if(page==='play'&&snapshot?.game==='route'&&!snapshot.paused){
   window.mountRoute(snapshot.v,snapshot.session,t)
   if(waiting&&$('.rp-action[data-act]'))$('.rp-action[data-act]').disabled=true
 }
 if(page==='play'&&(snapshot?.v?.board?.atlas||snapshot?.v?.atlasBoard))AtlasPlay.mount(root,snapshot,{...baseUI(),id:snapshot.role?null:snapshot.id,players:snapshot.players,avatar:PlaySurface.avatar},!host&&(waiting||botInControl(snapshot)))
 if(page==='forge')studio.mount()
 for(const el of root.querySelectorAll('.bot-setup'))el.open=botPanels.includes(el.dataset.botGroup)
 if(current===page&&focus?.dataset?.bot)Array.from(root.querySelectorAll('[data-bot]')).find(el=>el.dataset.seat===focus.dataset.seat&&el.dataset.bot===focus.dataset.bot)?.focus({preventScroll:true})
 if(rulesOpen&&$('.rule-settings'))$('.rule-settings').open=true
 if(wasOpen&&$('details.private'))$('details.private').open=true
 for(const el of root.querySelectorAll('[data-draft]')){
   const k=el.dataset.draft
   if(Object.hasOwn(savedDrafts,k)){
     if(el.tagName==='DETAILS')el.open=savedDrafts[k]
     else{
       if(el.matches('[type=checkbox],[type=radio]'))el.checked=savedDrafts[k]
       else el.value=savedDrafts[k]
       el.dataset.dirty='1'
     }
   }
   if(k===fkey&&el.matches('input,textarea,select')){
     el.focus({preventScroll:true});if(start!=null)el.setSelectionRange(start,end)
   }
 }
 if(page==='play'){
   GameGuide.formatTable(root)
   TableActivity.dock();outfit.faces();PlaySurface.layoutHands(root,scrolls)
   const context=playContext()
   layout.mount(context&&{...context,key:context.layoutKey})
   TableActivity.restore(movesState)
   sizeControl();choiceShortcut()
   lessons.sync(trial||snapshot.playtest?null:context)
 }
 // This live region survives the DOM replacement. Do not repeat the same
 // announcement on each card selection or chat message.
 const speaker=document.getElementById('turn-announcement')
 if(speaker){
   const current=page==='play'&&root.querySelector('.pt-person.pt-active .pt-name')
   const prompt=page==='play'&&root.querySelector('.pt-person.pt-prompted .pt-name')
   const who=current?t('Ходит ','To play · ')+current.textContent:''
   const message=current&&current===prompt?t('Покупка сброса · ','Discard offer · ')+prompt.textContent:who+(prompt?t('. Покупка сброса · ','. Discard offer · ')+prompt.textContent:'')
   if(speaker.textContent!==message)speaker.textContent=message
 }
 PlaySurface.cardMotion(root,page==='play'?snapshot:null,current==='gate',room?.party?.uid)
 experience.after(page,snapshot,mode!=='local')
}

let unsaved=false,pendingFields=[],joinTarget='',localWrite=null
// A stale tab must not put a discarded autosave back on its next move or on pagehide.
window.addEventListener('storage',e=>{
 if(e.key!==null&&e.key!=='circle.saves')return
 saves=saveList()
 setNavCount('saves',saves.length)
 if(page==='saves')updateSavedGames()
 if(page==='home')myRooms.redraw()
})
function changedElsewhere(s){
 return mode==='local'&&localWrite?.uid===s.uid&&localWrite.time!==saves.find(x=>x.uid===s.uid)?.time
}
function persist(manual=false,retry=false){
 if(trial||!host||!room?.party)return
 const s=room.party
 if(!manual&&changedElsewhere(s)){
   if(!retry){unsaved=true;return}
   s.uid=gen()
 }
 const row={...clone(s),uid:manual?gen():s.uid,time:Date.now(),manual}
 if(row.mode==='online')for(const p of row.players)delete p.token

 row.saveNumber=(!manual&&saves.find(x=>x.uid===row.uid)?.saveNumber)||nextNumber(saves,manual)
 const next=[row,...saves.filter(x=>x.uid!==row.uid)]
 if(writeSaves(next)){
   saves=next;unsaved=false
   if(!manual&&mode==='local')localWrite={uid:row.uid,time:row.time}
   setNavCount('saves',saves.length)
   if(manual){lastCopy=row.uid;paint();root.querySelector('[data-go="save"]')?.focus({preventScroll:true})}
 }
 else {unsaved=true;show(t('Не удалось записать партию. Освободите место для сохранений.','Could not save. Free some space on this device.'))}
}
function saveAuthored(p){
 const prior=editing===null?null:packs[editing]
 const fork=prior?.meta&&prior.meta.authorId!==passport.authorId()
 p.meta=localGames.metadata(fork?null:prior)
 if(!localGames.validPack(p)){show(t('Проверьте настройки и размер игры.','Check the game settings and file size.'));return false}
 if(fork)editing=null
 return savePack(p)
}
async function installPack(p,{confirmed=false,stay=false}={}){
 if(!localGames.validPack(p))throw Error('invalid game')
 const i=p.meta?packs.findIndex(q=>q.meta?.id===p.meta.id):savedIndex(p)
 const old=packs[i]
 if(old){
   if(packKey(old)===packKey(p)){if(!confirmed&&!stay){resetLibrary('mine');pickGame(old.game,i)};return true}
   if(!p.meta||old.meta.authorId!==p.meta.authorId||p.meta.revision<=old.meta.revision){
     show(t('Игра уже установлена. Проверьте автора и номер версии.','Already installed. Check the author and version.'));return false
   }
   if(!confirmed&&!(await localGames.confirmUpdate(old,p)))return false
   if(packs[i]!==old||JSON.stringify(packs)!==JSON.stringify(read('packs',[]))){show(t('Список игр изменился. Обновите страницу.','The game list changed. Reload the page.'));return false}
 }
 const next=packs.slice()
 if(old)next[i]=p
 else next.unshift(p)
 if(!storePacks(next))return false
 packs=next
 if(!confirmed&&!stay){
   resetLibrary('mine')
   pickGame(p.game,old?i:0)
 }else if(page==='home')paint()
 else navCounts()
 return true
}
function storePacks(next){
 if(next.length>50)show(t('В «Моих играх» уже 50 игр. Уберите одну из них, чтобы добавить новую.','My games already has 50 games. Remove one to add another.'))
 else if(store('packs',next))return true
 else show(t('Не удалось сохранить игру. Проверьте свободное место на устройстве.','Could not save your game. Check available storage.'))
 return false
}
function savePack(p,keepSetup=false){
 if(!Games[p?.game]?.validate?.(p))throw Error()
 const a=packs.slice()
 if(editing===null&&sameEmbedded(p)){
   const existing=a.findIndex(sameEmbedded)
   if(existing>=0){pickGame(p.game,existing);return true}
 }
 if(editing===null)a.unshift(p)
 else a[editing]=p
 if(!storePacks(a))return false
 packs=a
 resetLibrary('mine')
 if(keepSetup){
   readSetup($('#setup'));editing=0;sampleKey='';gamePath='custom';paint()
   show(t('Игра добавлена в «Мои игры»','Added to My games'))
 }else pickGame(p.game,editing??0)
 return true
}
let configId=''
function pickGame(k,i=null,source=null,example='',playtest=null){
 if(browsingRoom){
   const target=source||(i===null?{}:packs[i])
   if(host&&room.running&&room.party.gameId===localGames.gameId(k,target))return resumeTable()
   if(!host&&snapshot.kind==='state'&&snapshot.game===k&&name(k,snapshot)===name(k,target))return resumeTable()
   if(host&&!room.party){
     const option=room.choices.find(c=>{
       const entry=arrangements[c.id]
       return entry?.game===k&&packKey(entry.pack)===packKey(target)&&room.canVote(c)
     })
     if(option){resumeTable();return configureRoom(option.id)}
   }
   return switchFromRoom(()=>pickGame(k,i,source,example,playtest))
 }
 const previous=page==='config'&&randomList?$('#setup')?.elements:null
 prepareGame(k,i,source,example,playtest)
 if(previous)setupName=previous.host.value
 serverDraft=previous?.relay?.value??(savedServer()||nativeRelay)
 mode=onlineTrial?'online':sampleKey==='@file'?'local':previous?mode:preferredMode()
 stack=['home'];go('config',false)
}
function prepareGame(k,i,source,example,playtest){
 television=curtain=nearHelp=false
 onlineTrial=playtest
 game=k;editing=i;sampleKey=example;pack=source?clone(source):i===null?{}:clone(packs[i])
 configId=localGames.gameId(k,pack)
 gamePath=i!==null?'custom':example==='@mcp'?'mcp':example|| (source?'catalog/'+configId:k)
 defaultRules=clone(pack)
 const r=rulesFor(game,pack)
 botDraft={}
 autoSeat=canBot(game,pack)
 simPlayers=[]
 quantity=defaultSeats(game,pack,r)
 setupName=prefs.name||t('Игрок 1','Player 1')
 seatLimit=r.max
}
function clearPrivate(){
 GameReview.clear()
 local={};savedDrafts={};pendingFields=[]
 root.replaceChildren()
}
function passTo(id){
 who=id;clearPrivate();snapshot=room.snapshot(id)
 blocked=true;stack=[];go('gate',false)
}
function nextSeat(s){
 let next=who
 const humans=s.players.filter(p=>!p.bot)
 if(mode!=='local'||humans.length===1||s.state.done||s.state.ledger)return next
 if(isTV()&&!curtain&&['story','rpg'].includes(s.game))return room.hostId
 if(s.game==='route')return humans.some(p=>p.id===s.state.turn)?s.state.turn:who
 if(['cards','match','draughts'].includes(s.game))next=s.players[s.state.turn].bot?who:s.players[s.state.turn].id
 const x=s.state
 if(s.game==='rpg'){
   const now=x.order[x.cursor]?.id,old=snapshot?.v?.order?.[snapshot.v.cursor]?.id
   if(now&&old!==now)return humans.some(p=>p.id===now)?now:room.hostId
   if(now&&old===now&&snapshot?.v?.round===x.round)return who
   if(now)return humans.some(p=>p.id===now)?now:room.hostId
 }
 if(s.game==='flow')return Games.flow.nextSeat(x,s.players,s.pack)||who
 if(s.game==='town'){
   next=x.phase==='talk'?room.hostId:x.live.find(id=>!(id in x.choices)&&humans.some(p=>p.id===id))||who
 }else if(s.game==='story')next=x.tie.length?room.hostId:humans.find(p=>!(p.id in x.votes))?.id||room.hostId
 return next
}
function privateTurns(s){
 if(!s||mode!=='local'||s.state.ledger||s.state.done||s.state.table?.done||isTV()&&!curtain)return false
 if(PlayModes.openBoard(s.game,s.pack))return false
 return s.players.filter(p=>!p.bot).length>1||isTV()&&curtain
}
function commit(protectSeat=false){
 const s=room.party
 room.tick();logResult(s)
 if(s.state.done||s.state.table?.done)document.querySelector('.pm-night[open]')?.close()
 const receipt=progressFor(s,room.hostId).receipt
 if(receipt)passport.receive(receipt)
 persist();room.broadcast()
 if(net.broadcasting?.(s))net.broadcast(s)
 if(page==='exit'&&!closing)paint()
 if(browsingRoom&&mode==='online'&&s.state.done)net.playing?.('')
 const next=nextSeat(s)
 if(['match','cards','draughts'].includes(game))local={}
 if((protectSeat||next!==who)&&privateTurns(s))passTo(next)
 else {
    if(next!==who){local={};savedDrafts={}}
   who=next
   snapshot=room.snapshot(who)
   if(!blocked&&page!=='play')GameReview.remember(snapshot,sharedScreen(snapshot))
   if(['play','tools','cast','gate'].includes(page))paint()
 }
 clearTimeout(btime)
 scheduleBots(s)
}
function botThinkTime(s){
 const table=s.state.table
 const turn=table?.turn??s.state.turn
 const defaultDelay=game==='route'?window.routeBotDelay(s):game==='town'?250:
   table?.phase==='pickup'?2300:table?.phase==='bid'&&table?.talon?1100:480
 const custom=botPace()
 // Never rush a token animation or clip, and leave temporary substitutions alone.
 if(!custom||!s.players.some(p=>p.bot)||room.controlled(Number.isInteger(turn)?s.players[turn]?.id:turn))return defaultDelay
 return game==='route'&&s.state.phase==='landed'?Math.max(defaultDelay,custom):custom
}
function scheduleBots(s){
 clearTimeout(btime)
 if(!s||!room.running||room.paused()||s.state.done||!s.players.some(p=>p.bot||room.controlled(p.id)))return
 btime=setTimeout(()=>{
   if(!host||room?.party!==s||room.paused()||holdLocalBots())return
   const actors=room.botPlayers()
   for(const p of actors.filter(p=>p.bot)){
     const a=Games[game].bot(s.state,p.id,actors,s.pack)
     if(a&&room.botMove(p.id,a,actors))break
   }
 },botThinkTime(s))
}
function clearSubmitted(){
 for(const k of pendingFields){
   delete savedDrafts[k]
   for(const el of root.querySelectorAll('[data-draft]'))if(el.dataset.draft===k)delete el.dataset.dirty
 }
 pendingFields=[]
}
// A remote move stays in flight until the host replies. During that gap the
// previous phase may still be visible on a slower device.
let acknowledgedRev=null
function markBusy(){
 for(const button of root.querySelectorAll('button[data-act],form[data-act] [type=submit]'))button.disabled=true
}
// Every local night action uses the same acknowledgement. Calling the
// investigator back separately during the discussion would reveal their role.
function nightReceipt(a){
 if(!host||!privateTurns(room?.party))return ''
 const nested=snapshot.v.node?.rules==='mafia'
 const view=nested?snapshot.v.table?.value:snapshot.game==='town'?snapshot.v:null
 const move=nested?a.move:a
 if(!view||view.phase!=='night'||move?.type!=='choose')return ''
 if(view.role!=='scout')return t('Решение принято. Спрячьте экран перед передачей.','Decision recorded. Cover the screen before passing it on.')
 const person=snapshot.players.find(p=>p.id===move.target)
 if(!person)return ''
 const state=room.party.state,foe=(nested?state.table:state).roles[move.target]==='shadow'
 return esc(person.name)+' · '+(foe?esc(view.labels?.shadow||(nested?t('Мафия','Mafia'):t('Тень','Shadow'))):t('На стороне города','On the town’s side'))
}
function sendAct(a,form){
 if(blocked||continuity.paused()||waiting||snapshot?.role||snapshot?.paused||botInControl(snapshot))return
 if(prefs.autoMeld===true&&snapshot?.v.node?.rules==='thousand'&&a.move?.kind==='play')a.move.autoMeld=true
 pendingFields=form?Array.from(form.querySelectorAll('[data-draft]'),el=>el.dataset.draft):[]
 if(host){
   try{
     const keepWord=isTV()&&a.type==='startPrompt'&&!!root.querySelector('.party-secret[data-reverse] h2:not([hidden])')
     const receipt=nightReceipt(a)
     if(!Table.apply(room.party,who,a))return invalid()
     if(receipt&&!room.party.state.done&&!room.party.state.table?.done){
       const dialog=document.createElement('dialog')
       dialog.className='pm-night panel'
       dialog.setAttribute('aria-labelledby','pm-read')
       dialog.innerHTML='<form method="dialog" class="stack center">'+badge('lock')+'<h2 id="pm-read">'+t('Только для вас','For your eyes only')+'</h2><p>'+receipt+'</p><button class="btn primary">'+t('Скрыть и продолжить','Hide and continue')+'</button></form>'
       document.body.append(dialog)
       dialog.onclose=()=>{dialog.remove();if(document.hidden&&page==='play'&&privateTurns(room?.party))passTo(who)}
       clearSubmitted();commit()
       dialog.showModal()
       return
     }
     if(keepWord){
       clearSubmitted();commit()
       if(!document.hidden)coverWord(true)
       return
     }
   }catch{return invalid()}
   clearSubmitted();commit()
 }else{
   const v=snapshot.v
   net.send('host',{kind:'act',session:snapshot.session,a,rev:snapshot.rev,round:v.turn,phase:v.phase,runoff:v.runoff,seq:++seq})
   if(game==='route'&&$('.rp-action'))$('.rp-action').disabled=true
   acknowledgedRev=null;waiting=true;markBusy();clearTimeout(waitID)
   if(game==='match'&&a.type==='play')PlaySurface.pendingMatch?.(root)
   waitID=setTimeout(()=>{if(waiting)fail('lost')},14000)
 }
}
function invalid(){show(t('Действие недоступно. Проверьте ввод или дождитесь своего хода.','Action unavailable. Check your input or wait for your turn.'))}
function setupRoom(s=null,gather=false,hostId=s?.hostId||s?.state?.hostId||'p0',playtest=!!onlineTrial||s?.playtest===true){
 const e=s?.evening
 const owner=members.find(p=>p.id===hostId&&!p.bot)
 if(owner)owner.profileId=passport.id()
 else hostId='p0'
 who=hostId
 chat.reset()
 room=new TableRoom({hostId,game,pack,net,onChat:chat.receive,checkpoint:handover.changed,progress:progressFor,seatLimit,party:s,members,commit,gather,playtest,selected:gather?'':'current',choices:trial||playtest?[]:choices(),
   local:mode==='local',onlineRoom:mode==='online',running:false,eveningId:e?.id||gen(),group:e?.name||'',groupId:e?.groupId||'',
   change(){
    if(room.party&&room.running){
      snapshot=room.snapshot(who)
      scheduleBots(room.party)
    }
    if(browsingRoom&&page==='home')updateRoomHero()
    syncDisconnectChoice()
    if(['lobby','cast','play','menu'].includes(page))paint()
   }})
}
function startGame(again=false,replayId){
 if(!again&&!room.party&&room.gather){
   if(!room.selected||room.missing().length||!room.local&&room.members.some(p=>!p.bot&&p.id!==room.hostId&&!room.ready.has(p.id)))return invalid()
 }
 let s=room.party
 if(!again&&s){television=s.mode==='local'&&s.sharedTV===true;curtain=television&&s.curtain===true}
 if(!s||again){
   room.stopStandIns()
   try{
     const players=(s?.players||room.members).map(p=>({...p}))
     if(players.length<rulesFor(game,pack).min||players.length>room.limits().max||new Set(players.map(x=>x.name)).size!==players.length)return invalid()
     const fresh=useSheet()?{version:1,game,players,pack,hostId:room.hostId,state:{hostId:room.hostId,ledger:PlayModes.ledger(players,tableKind())},rev:0,log:[],rolls:{}}:Table.create(game,players,pack,room.hostId)
     s={...fresh,mode,uid:gen(),evening:{id:room.eveningId,groupId:room.groupId,name:room.group,startedAt:Date.now(),pausedMs:0}}
     if(s.game==='flow'&&s.state.table&&s.pack.nodes.find(n=>n.id===s.state.node)?.rules==='thousand'&&players.some(p=>p.bot)){
       Thousand.prepare(s.state.table,room.hostId)
     }
   }catch{return invalid()}
 }
 if(isTV()){
   if(tableKind()==='privateBoard')curtain=true
   s.sharedTV=true;s.curtain=curtain
   if(!curtain&&(['story','rpg','group'].includes(tableKind())||game==='flow'&&tableKind()==='board'&&(pack.board?.atlas||pack.editorFormat==='quiz')))s.state.sharedTV=true
 }
 s.resultId??=s.uid
 if(room.playtest)s.playtest=true
 s.gameId??=replayId||localGames.gameId(s.game,defaultRules&&game===s.game?defaultRules:s.pack)
 if(s.evening?.suspended){s.evening.pausedMs+=Math.max(0,Date.now()-s.evening.suspended);delete s.evening.suspended}
 delete room.restoreSource
 room.running=true;room.local=mode==='local';room.manualPause=false;room.pausedAt=0;room.boardPeers.clear()
 s.mode=mode;s.seatLimit=room.seatLimit;if(mode==='online')s.protectedRoom=protectedRoom;room.party=s;who=room.hostId;blocked=false;waiting=false
 clearPrivate();snapshot=room.snapshot(who);stack=[];page='play'
 commit(privateTurns(s));window.scrollTo(0,0)
}
function restoredCopy(from,uid){
 const s=clone(from)
 s.resultId??=s.uid
 if(s.manual){s.manual=false;s.uid=uid||gen()}
 if(s.evening){
    if(s.state.done||s.state.table?.done)s.evening.finishedAt??=s.time
    else s.evening.suspended=s.time
 }
 delete s.copyName;delete s.saveNumber
 return s
}
function replay(id){
 const from=saves.find(s=>s.uid===id)
 if(!from||!Table.usable(from)||!gameFinished(from))return invalid()
 // Network players must opt in to a new room. Local players can start
 // immediately, with a new save, the same seats and the same rule options.
 if(from.mode!=='local')return pickGame(from.game,null,from.pack)
 const s=restoredCopy(from)
 host=true;game=s.game;mode='local';pack=s.pack;members=s.players;seatLimit=s.seatLimit||12
 defaultRules=null
 television=s.sharedTV===true;curtain=television&&s.curtain===true
 setupRoom(null,false,s.hostId)
 startGame(false,s.gameId)
}
function restore(id){
 const from=saves.find(x=>x.uid===id)
 if(!from||!Table.usable(from))return invalid()
 const s=restoredCopy(from)
 host=true;game=s.game;mode=installedServer&&!native&&!info.relay&&['lan','bt'].includes(s.mode)?'online':s.mode;pack=s.pack;members=s.players;seatLimit=s.seatLimit||12;onlineOrigin=savedServer()
 // A saved Wi-Fi or Bluetooth seat key belongs to the old room only.
 if(mode!=='local'&&!gameFinished(s))for(const p of members){delete p.token;delete p.profileId}
 television=s.mode==='local'&&s.sharedTV===true;curtain=television&&s.curtain===true
 setupRoom(s)
 room.restoreSource={uid:from.uid,time:from.time}
 if(mode==='local'||gameFinished(s)){mode='local';startGame()}
 else if(mode==='online'&&!onlineOrigin){serverDraft='';protectedRoom=!!s.protectedRoom;go('resumeSite',false)}
 else if(mode!=='online'&&!native&&!info.relay){mode='local';startGame();show(t('Сеть недоступна. Партия открыта на одном устройстве.','Network unavailable. Opened on one device.'))}
 else if(mode==='online'&&s.protectedRoom){protectedRoom=true;incorrectPassword=false;go('roomAuth',false)}
 else launch()
}
function chooseRestoredSeat(id){
 if(!host||page!=='lobby'||!room?.restoreSource||room.running||room.seats.size||room.audience.size)return invalid()
 const party=room.party
 const owner=party.players.find(p=>p.id===id&&!p.bot)
 if(!owner)return invalid()
 const previous=party.players.find(p=>p.id===room.hostId)
 delete previous.profileId
 owner.profileId=passport.id()
 who=room.hostId=party.hostId=party.state.hostId=id
 setupName=owner.name
 room.changed()
}
function launch(password,previous){
 clearTimeout(retryTimer)
 myRooms.finish()
 ticket='';address='';devices=[];activeSlot=0;trouble='';waiting=false
 rotating=false
 if(mode==='online'){
   method=host?'hostOnline':'joinOnline'
   if(!onlineOrigin)return fail('unavailable')
   if(host){protectedRoom=!!password;if(room)room.protectedRoom=protectedRoom}
   trouble=t('Подключаемся к серверу. Первый запуск после перерыва может занять около минуты.','Connecting. The first request after a break may take a minute.')
   // Only present an existing guest key to the same server and known invitation.
   const known=previous||!host&&!password&&myRooms.list().find(r=>r.locked&&r.role!=='host'&&r.origin===onlineOrigin&&r.room===autoRoom)
   const seat=known&&personalKey(known.session,true)
   const returning=seat?{session:known.session,key:seat}:undefined
   if(previous&&seat){
     myRooms.start(previous.session,onlineOrigin)
     continuity.attachGuest(previous,seat,true)
   }
   go('waiting',false);net.http(host,autoRoom,onlineOrigin,{password,returning,expected:previous?.session})
 }else if(mode==='bt'){
   method=host?'hostBT':'listBT'
   if(!native||native.isIOS)return fail('unavailable')
   go('permission')
 }else{
   method=host?'hostLAN':'joinLAN'
   go('waiting',false)
   if(host&&native)net.native('hostLAN')
   else net.http(host,autoRoom)
 }
}
function exitHost(){
 chat.reset()
 room?.stopStandIns()
 handover.reset()
 myRooms.finish(host)
 continuity.end();recovering=false;incorrectPassword=false;protectedRoom=false
 if(room&&host)for(const peer of [...room.seats.keys(),...room.audience.keys(),...room.pending.keys()])net.send(peer,{kind:'ended'})
 else if(!host&&snapshot)net.send('host',{kind:'leave'})
 clearTimeout(btime);clearTimeout(waitID)
 net.stop()
}
function leave(){
 browsingRoom=false;afterExit=null
 clearTimeout(retryTimer);retries=0
 exitHost()
 television=curtain=nearHelp=false;host=false;room=null;members=[];snapshot=null;waiting=false;blocked=false;editing=null;role='player';meeting=null;configureSource=null;arrangements=[];defaultRules=null;who='p0'
 pack={};sampleKey='';stack=[];homeScroll=0;clearPrivate()
 if(location.search.includes('join=')||location.hash.startsWith('#join='))try{history.replaceState(null,'',location.pathname)}catch{}
 if(onlineTrial)return returnToDraft()
 go('home',false)
}
let retryTimer,retries=0,roomEnded=false
function fail(code){
 if(!host&&mode==='online'&&continuity.retryGuest(code)){
   clearTimeout(waitID);waiting=false
   net.stop()
   return
 }
 chat.reset()
 handover.reset()
 myRooms.finish(code==='ended'||code==='gone'||code==='expired')
 ProblemReport.connection(code)
 roomEnded=code==='ended'||code==='gone'||code==='expired'
 continuity.end();recovering=false
 clearTimeout(retryTimer)
 if(host&&room){
   clearTimeout(btime)
   if(room.running)persist()
   room.resetTransport()
   snapshot=null
   clearPrivate()
 }
 const reasons={gone:t('Комната закрыта или код изменился. Попросите у ведущего новое приглашение.','Room closed or code changed. Ask the host for a new invitation.'),expired:t('Время возврата истекло или сервер перезапущен. Продолжите партию из сохранений.','The return window ended or the server restarted. Resume from your saves.'),away:t('Хозяин временно без связи. Попробуйте позже.','The host is reconnecting. Try again shortly.'),closed:t('Хозяин закрыл вход в комнату.','The host has locked this room.'),full:t('В комнате слишком много подключений. Попробуйте позже.','Too many connections. Please try again later.'),rate:t('Слишком много попыток. Подождите минуту.','Too many attempts. Wait a minute.'),lost:t('Связь прервана. Откройте комнату заново с того же устройства.','Connection lost. Rejoin using the same device.'),denied:t('Нет разрешения на подключение. Разрешите доступ в настройках или играйте по Wi-Fi.','Allow nearby devices in settings or use Wi-Fi instead.'),disabled:t('Включите Bluetooth в настройках.','Turn on Bluetooth in settings.'),unavailable:t('Этот способ подключения недоступен. Проверьте сеть и устройство.','Connection unavailable. Check your device and network.'),reject:t('Нет свободного места или вход отклонён.','Room full or entry declined.'),ended:t('Комната закрыта хозяином.','The host has closed this room.'),replaced:t('Ваше место открыто в другом окне.','Your seat is open in another window.')}
 trouble=reasons[code]||(mode==='online'?t('Сервер или комната недоступны. Проверьте интернет и актуальность приглашения.','Server or room unavailable. Check your connection and invitation.'):t('Не удалось подключиться. Проверьте код комнаты и подключение к сети ведущего.','Could not connect. Check the room code and the host’s Wi-Fi network.'))
 waiting=false;clearTimeout(waitID);net.stop()
 if(roomEnded){snapshot=null;stack=[];clearPrivate()}
 go('error',false)
 if(!host&&mode==='lan'&&code==='lost'&&snapshot&&retries<3){
   retryTimer=setTimeout(()=>{if(page==='error'&&!host)launch()},1500*(++retries))
 }
}
net.listen(event=>{
 const {type,id,text}=event
 if(type==='delegation'){if(host)handover.status(event.value);return}
 if(type==='offer'){if(!host)handover.receive(event.value);return}
 if(type==='promoted')return assumeHosting(event.data)
 if(type==='demoted')return returnAsPlayer(event.session)
 if(type==='presence'){if(host&&room)room.presence(event.peers,event.closing);return}
 if(type==='interrupted'||type==='rotateFailed')ProblemReport.connection(type)
 if(['clock','resuming','interrupted','away','resync'].includes(type))return connectStatus(event)
 if(type==='error'&&event.code==='password'&&mode==='online'){
   continuity.end()
   protectedRoom=true;incorrectPassword=!!event.triedPassword
   go('roomAuth',false);$('#roomAuth input')?.focus();return
 }
 if(type==='suspend'&&host&&room?.running&&!room.party.state.done){room.manualPause=true;room.tick();commit();return}
 if(type==='address'&&host&&event.address){address=event.address;activeSlot=0;if(page==='cast'&&$('#seats'))$('#seats').seatKey='';paint();return}
 if(type==='back')return back(true)
 if(type==='error'&&event.code==='failed'&&!host&&method==='joinLAN'&&page==='waiting')return joinFailed()
 if(type==='error')return fail(event.code)
 if(type==='revokeFailed')return show(t('Сервер не подтвердил отзыв доступа. Обновите код комнаты.','Access revocation was not confirmed. Rotate the room code.'))
 if(type==='rotateFailed'||type==='rotated'){
   rotating=false
   if(type==='rotateFailed')return show(t('Смена кода не подтверждена. Проверьте сеть и повторите.','Code change unconfirmed. Check your connection and retry.'))
   ticket=event.room
   rememberRoom()
   room.pending.clear()
   for(const peer of [...room.seats.keys(),...room.audience.keys()])net.send(peer,{kind:'renew',room:ticket})
   paint()
   return show(t('Новый код готов. Старая ссылка больше не работает.','New code ready. Previous invitation expired.'))
 }
 if(type==='ready'&&host){
   if(mode==='online'){myRooms.start(event.session,onlineOrigin);continuity.attach(event);protectedRoom=!!event.protected;if(room)room.protectedRoom=protectedRoom}
   if(room?.running){if(event.address)address=event.address;paint();return}
   address=event.address||'';ticket=event.room||''
   // Phone servers host one room each. The web relay allocates its own codes.
   if(native&&mode==='lan'&&!ticket)ticket=RoomCode.generate()
   stack=[];go('lobby',false);return
 }
 if(type==='devices'){devices=event.devices||[];paint();return}
 if(type==='open'&&!host){
   let token=personalKey(event.session)
   if(mode==='online'){
     myRooms.start(event.session,onlineOrigin)
     token=continuity.attachGuest(event,token)
     protectedRoom=!!event.protected
   }
   net.send('host',{kind:'join',name:guestName,token,role,avatar:prefs.avatar,...(role==='player'?{profileId:passport.id()}:{}),...(info.guest&&mode==='lan'?{room:autoRoom}:{})})
   return
 }
 if(type==='close'){
   if(host)room?.close(id)
   else if(page!=='home'||browsingRoom)fail('lost')
   return
 }
 if(type!=='data'||!text||text.length>600000)return
 let m
 try{m=JSON.parse(text)}catch{return}
 if(typeof m?.kind!=='string')return
 if(host&&native&&mode==='lan'&&m.kind==='join'&&(!ticket||m.room!==ticket))return net.send(id,{kind:'wrongRoom'})
 if(!host&&m.kind==='wrongRoom'&&info.guest&&page==='waiting')return joinFailed()
 if(host){try{room?.receive(id,m)}catch{}return}
 if(m.kind==='chat')return chat.receive(m.entry)
 if(m.kind==='chatHistory'&&chatPlayer())return chat.restore(m.entries)
 if(m.kind==='chatWait'&&chatPlayer())return chat.wait()
 if(m.kind==='renew'&&mode==='online'&&RoomCode.online(m.room)){
   autoRoom=m.room;roomInput=RoomCode.pretty(m.room)
   rememberRoom()
   return
 }
 if(m.kind==='reject'&&m.closed)return fail('closed')
 if(['ended','reject','replaced'].includes(m.kind))return fail(m.kind)
 if(m.kind==='waiting'){
   continuity.finishPause()
   trouble=m.restore?t('Хозяин восстанавливает партию. Дождитесь, пока он вернёт вам место за столом.','The host is restoring the game. Please wait for them to return your seat.'):m.full?t('Свободных мест нет. Хозяин может принять вас зрителем или освободить место.','No seats available. The host can admit you as a spectator or free up a seat.'):t('Ожидаем приглашения хозяина…','Waiting for host approval…')
   if(page==='waiting')paint();else go('waiting',false)
   return
 }
 if(m.kind==='ack'){
   if(m.seq===seq&&waiting){
     if(m.ok)clearSubmitted();else invalid()
     // Hold controls until the acknowledged host snapshot is actually on screen.
     if(m.ok&&m.rev>snapshot?.rev)acknowledgedRev=m.rev
     else{waiting=false;clearTimeout(waitID)}
   }
   return
 }
 if(!['state','lobby'].includes(m.kind)||!Games[m.game]||!Array.isArray(m.players)||(!m.role&&!m.players.some(p=>p.id===m.id)))return
 game=m.game;who=m.id;retries=0
 if(m.kind==='state'&&m.game==='flow'&&m.v){
   const board=m.v.atlasBoard||m.v.board
   if(event.atlas&&board&&typeof board==='object')board.atlas=event.atlas
   if(board?.atlas?.clip!==undefined&&!Games.route.validClip(board.atlas.clip))delete board.atlas.clip
   if(event.cardPhotos)m.v.photos=event.cardPhotos
   else if(m.v.photos&&(!Array.isArray(m.v.photos)||m.v.photos.length>144||!m.v.photos.every(Games.flow.validPhoto)))delete m.v.photos
 }
 if(m.kind==='state'&&m.game==='route'){
   const board=m.v?.board
   if(!board)return
   if(event.routeClip)m.v.clip=event.routeClip
   if(m.v.clip!==undefined&&!Games.route.validClip(m.v.clip))delete m.v.clip
   if(board.image===null){
     if(!snapshot?.v?.board?.image)return
     board.image=snapshot.v.board.image
   }else net.send('host',{kind:'routeReady',session:m.session})
 }
 if(mode==='online'){
   role=m.role||'player'
   continuity.admitGuest()
 }
 if(!host&&m.kind==='state'&&!m.role&&m.receipt)passport.receive(m.receipt)
 const start=m.kind==='state'&&(snapshot?.kind!=='state'||snapshot.session!==m.session||snapshot.role!==m.role||page==='waiting'||page==='lobby'||snapshot.done&&!m.done)
 const returned=m.standInReturn&&(start||m.standInReturn.rev!==snapshot?.standInReturn?.rev)
 const skip=!start&&m.rev!==snapshot?.rev&&m.lastSkip
 if(m.role)chat.reset()
 if(waiting&&acknowledgedRev!==null&&m.rev>=acknowledgedRev){
   waiting=false;clearTimeout(waitID);acknowledgedRev=null
 }
 snapshot=m;watchEpoch=Date.now()
 if(!start&&m.kind==='state'&&page!=='play')GameReview.remember(m,false)
 if(browsingRoom){
   if(start||m.kind==='lobby'){clearTimeout(waitID);waiting=false;local={};savedDrafts={};pendingFields=[]}
   rememberRoom()
   updateRoomHero()
   return
 }
 if(m.kind==='lobby'){
   if(page!=='lobby'){clearPrivate();stack=page==='exit'?['lobby']:[]}
   clearTimeout(waitID);waiting=false
   if(page==='lobby')paint();else if(page!=='exit')go('lobby',false)
   return
 }
 if(start){clearTimeout(waitID);waiting=false;clearPrivate();stack=[];go('play',false)}
 else if(['play','cast','tools'].includes(page)){
   if(['cards','match','draughts'].includes(game))local={}
   paint()
 }
 if(returned)show(t('Вы снова за столом. Действий бота за вас — ','Welcome back. Bot actions while away · ')+m.standInReturn.moves)
 if(skip)show(skipNotice(m.players.find(p=>p.id===skip.id)?.name||'',skip.bot))
})
function readSetup(form){
 const values=Object.fromEntries(new FormData(form))
 keepFields(values)
 if(values.host!==undefined)setupName=values.host.trim()
 if(values.qty)quantity=Number(values.qty)
 for(const [k,v] of Object.entries(values)){
   if(k.startsWith('seat'))simPlayers[Number(k.slice(4))]=v.trim()
   else if(!['host','qty','bots','limit','relay','roomPass'].includes(k))pack[k]=v
 }
 if(game==='town')pack.reveal=values.reveal==='yes'?'yes':'no'
 if(mode==='local')autoSeat=values.bots==='yes'
}
function playerName(i){return t('Бот ','Bot ')+i}
function create(){
 if(!setupName)return invalid()
 if(game==='route'){const issue=Games.route.problem(pack,t);if(issue)return show(issue)}
 if(mode==='online'&&!onlineSetup($('#setup')))return
 const r=rulesFor(game,pack)
 seatLimit=mode==='local'?12:Math.max(r.min,Math.min(seatLimit,r.max))
 prefs.name=setupName;store('prefs',prefs)
 members=[{id:'p0',name:setupName,avatar:prefs.avatar,bot:false}]
 if(mode==='local')for(let i=1;i<quantity;i++){
   const nick=autoSeat?playerName(i):simPlayers[i-1]
   if(!nick||members.some(p=>p.name===nick))return show(t('У каждого игрока должно быть своё имя.','Give each player a different name.'))
   members.push({id:'p'+i,bot:autoSeat,name:nick,...(autoSeat&&TableRoom.hasStrategy(game,pack)?TableRoom.botOptions(botDraft['p'+i]):{})})
 }
 host=true;setupRoom()
 if(mode==='local')startGame()
 else launch($('#setup')?.elements.roomPass?.value)
}
function external(k){
 const url=k==='mail'?'mailto:'+author.mail:author[k]
 if(native)native.openExternal(url)
 else if(k==='mail')location.href=url
 else window.open(url,'_blank','noopener,noreferrer')
}
function exportPack(source=packs[editing],key=game){
 const text=JSON.stringify(source,null,2),file='circle-'+key+'.json'
 const payload=new Blob([text]).size>225280?JSON.stringify(source):text
 downloadJSON(file,payload)
}
function downloadJSON(file,payload){
 if(native)return native.saveJson(file,payload)
 const a=document.createElement('a')
 a.download=file;a.href=URL.createObjectURL(new Blob([payload],{type:'application/json'}));a.click()
 setTimeout(()=>URL.revokeObjectURL(a.href),5000)
}
function handle(cmdName){
 const [k,v,w]=cmdName.split(':')
 if(browsingRoom&&['studio','featureEdit','saves','join','import','mcp'].includes(k))return switchFromRoom(()=>handle(cmdName))
 switch(k){
 case 'replay':return v?replay(v):review()
 case 'practice':return review(true)
 case 'mcp':return go('mcp')
 case 'mcpRetry':if(page==='mcpGame')return loadMcpGame(location.hash.slice(6));return
 case 'mcpCopy':return copyMcp(v)
 case 'mcpPlay':case 'mcpSave':case 'mcpEdit':case 'mcpDownload':return useMcpGame(k)
 case 'chat':return chat.open()
 case 'broadcast':return toggleBroadcast()
 case 'handover':return handover.open()
 case 'returnToPlay':case 'back':return back()
 case 'home':return leave()
 case 'exit':return page==='menu'||page==='play'?confirmExit(true):go('exit')
 case 'discardGame':{
   if(page!=='menu'||!canDiscardGame())return
   const uid=room.party.uid
   discardTarget={uid,time:localWrite?.uid===uid?localWrite.time:saves.find(s=>!s.manual&&s.uid===uid)?.time}
   return go('exit')
 }
 case 'discardGameOK':return discardGame()
 case 'newCode':leave();return handle('join')
 case 'leave':return page==='exit'?confirmExit():leave()
 case 'roomsList':case 'myRooms':return go('rooms')
 case 'club':return window.openClub({t,esc,icon,read,store,gen,guardOverlay,server:savedServer()||nativeRelay,
  packs:()=>packs,install:p=>installPack(p,{stay:true}),valid:localGames.validPack})
 case 'showNav':return showNav()
 case 'closeNav':return
 case 'libraryHome':
   if(page!=='home')return navigateRail('libraryHome')
   resetLibrary();stack=[];paint();window.scrollTo(0,0)
   return
 case 'roomHome':return roomHome()
 case 'sheet':return updateSheet(v)
 case 'peekWord':return coverWord(root.querySelector('.party-secret h2')?.hidden)
 case 'resumeTable':return resumeTable()
 case 'refreshRooms':return myRooms.refresh()
 case 'rejoin':return rejoinRoom(v)
 case 'hideRoom':if(page==='rooms'){myRooms.remove(v);myRooms.refresh()}return
 case 'heart':case 'github':case 'mail':return external(k)
 case 'tour':if(!room&&!host&&!snapshot)return experience.tour();return
 case 'effects':return experience.settings()
 case 'fullScreen':return experience.fullScreen()
 case 'summary':return StoryFinale.open()
 case 'closeSummary':return StoryFinale.close()
 case 'passport':return passport.open()
 case 'sources':return sources.open()
 case 'rate':return localGames.rate(v,Number(w))
 case 'row':return handle(cmdName.slice(('row:'+v+':').length))
 case 'showAll':{
   selectedRow=v
   category=v;searchText='';shelfKind='all';librarySeats=0
   paint()
   const back=$('[data-go=allRows]')
   back?.focus({preventScroll:true})
   $('.library-head')?.scrollIntoView({block:'start'})
   return
 }
 case 'allRows':{
   category='all';searchText='';shelfKind='all';librarySeats=0;paint()
   const control=root.querySelector('[data-go="showAll:'+selectedRow+'"]')
   control?.focus({preventScroll:true})
   ;(control?.closest('.game-row')||$('.library-head'))?.scrollIntoView({block:'nearest'})
   selectedRow=''
   return
 }
 case 'favgame':return catalog.playFromLibrary(v)

 case 'arrange':return editLayout()
 case 'gameGuide':return openGameGuide()
 case 'quickBots':return openBotPicker()
 case 'report':return reportProblem()
 case 'sizing':return openScale()
 case 'cardLooks':return outfit.open()
 case 'hints':setHints(!guideOn());paint();root.querySelector('[data-go=hints]')?.focus({preventScroll:true});return show(guideOn()?t('Подсказки включены','Move hints on'):t('Подсказки выключены','Hints off'))
 case 'randomGame':return randomGame()
 case 'searchAll':case 'clearSearch':
  if(k==='clearSearch'){
    resetLibrary(category==='mine'||category==='favorites'&&collections.favorites.length?category:'all')
  }else category='all'
  paint();$('#game-search').focus();return
 case 'filter':{
   const inRail=v==='favorites'||v==='mine'
   if(inRail)resetLibrary(v)
   else if(personalShelf())shelfKind=v
   else category=v
   paint()
   const trigger=$(inRail&&!narrowNav.matches?'.library-'+v:'.library-categories summary')
   if(inRail)window.scrollTo(0,0)
   trigger?.focus({preventScroll:true})
   trigger?.scrollIntoView({block:'nearest',inline:'nearest'})
   return
 }
 case 'example':return openExample(v)
 case 'embedded':if(embedded)openEmbedded();return
 case 'addEmbedded':if(embedded&&sampleKey==='@file')savePack(clone(embedded),true);return
 case 'editEmbedded':
   if(!canEdit||sampleKey!=='@file')return
   if(game==='route')return openRoute(null,false,pack)
   if(game==='flow')return openStudio(null,clone(pack))
   if(game==='town')go('editor')
   return
 case 'resetRules':return changeRules($('#setup'),true)
 case 'remix':if(canEdit&&sampleKey)return openStudio(null,clone(pack));return
 case 'source':if(canEdit&&sampleKey)return sampleKey==='@file'?exportPack(embedded,game):exportPack(pack,sampleKey);return
 case 'game':return pickGame(v)
 case 'pack':return pickGame(packs[v].game,Number(v))
 case 'uiScale':
   if(!interfaceScales.includes(v))return
   prefs.uiScale=v;store('prefs',prefs)
   for(const b of root.querySelectorAll('.uiScale .btn'))b.setAttribute('aria-pressed',String(b.dataset.go===cmdName))
   fitInterface()
   return
 case 'theme':case 'lang':prefs[k]=v;store('prefs',prefs);theme();paint();return
 case 'mode':
   readSetup($('#setup'))
   if(v==='tv')autoSeat=false
   mode=selectMode(v);paint();return
 case 'tvPrivacy':{
   if(page==='config')readSetup($('#setup'))
   curtain=v==='1';paint();return
 }
 case 'townTest':{
   const form=$('#editor')
   if(!canEdit||page!=='editor'||!form?.reportValidity())return
   const draft=authoredTown(Object.fromEntries(new FormData(form)))
   if(!Games.town.validate(draft))return invalid()
   return previewGame(draft,7,true)
 }
 case 'townLesson':{
   const form=$('#editor')
   if(page!=='editor'||!form)return
   return editTutorial({game:'town',title:form.elements.title.value,tutorial:townTutorial},steps=>{
     townTutorial=steps;form.dataset.changed='true'
     form.querySelector('[data-go=townLesson]').outerHTML=townLessonButton()
     queueMicrotask(()=>form.querySelector('[data-go=townLesson]')?.focus({preventScroll:true}))
   })
 }
 case 'routeNew':return openRoute()
 case 'routeDemo':return openRoute(null,true)
 case 'routeDraft':return openRoute('draft')
 case 'routeEdit':return openRoute(Number(v))
 case 'studio':return openStudio()
 case 'featureChoice':if(page==='features')features.choose(v);return
 case 'featureEdit':if(page==='features'&&canEdit)return openStudio(null,features.example());return
 case 'finishTrial':if(trial)finishTrial();return
 case 'editor':
   if(!canEdit||v&&packs[Number(v)]?.game!=='town')return
   editing=v?Number(v):null;sampleKey='';return go('editor')
 case 'customize':if(!canEdit)return;return game==='route'?openRoute(editing):game==='flow'?openStudio(editing):go('editor')
 case 'import':$('#import').click();return
 case 'export':if(canEdit)exportPack();return
 case 'forgetOK':{
   if(page!=='forget'||!Number.isInteger(editing)||!packs[editing])return
   if(JSON.stringify(packs)!==JSON.stringify(read('packs',[])))return show(t('Список игр изменился. Обновите страницу.','The game list changed. Reload the page.'))
   const next=packs.filter((_,i)=>i!==editing)
   if(!store('packs',next))return show(t('Не удалось удалить игру.','Could not remove the game.'))
   packs=next;resetLibrary('mine');return leave()
 }
 case 'drop':saveId=v;return go('drop')
 case 'dropOK':{
   if(page!=='drop')return
   // Preserve changes made in other tabs while the confirmation was open.
   const latest=saveList(),selected=latest.find(s=>s.uid===saveId)
   if(!selected||selected.time!==saves.find(s=>s.uid===saveId)?.time){
     saves=latest;back()
     return show(t('Список сохранений изменился. Проверьте его ещё раз.','Saves have changed. Check the list again.'))
   }
   return changeSave(latest.filter(s=>s.uid!==saveId))
 }
 case 'renameSave':saveId=v;go(k);return $('#copy-name input')?.select()
 case 'loadArchive':if(!GameArchive.supported())return show(archiveIssue('unsupported'));return $('#archive-file').click()
 case 'archive':return chooseBackup(saves.find(s=>s.uid===v))
 case 'archiveNow':if(host&&room?.party&&!trial)return chooseBackup({...room.party,time:Date.now(),manual:true,saveNumber:nextNumber(saves,true)});return
 case 'retrySave':if(page==='exit'&&host&&room?.party&&!trial){persist(false,true);paint()}return
 case 'save':persist(true);return
 case 'resume':return restore(v)
 case 'changeCode':delete joinDrafts.joining;fromInvitation=false;joinOnline=false;roomInput='';paint();$('#joining [name=room]')?.focus();return
 case 'join':fromInvitation=false;joinOnline=false;roomInput='';guestName=prefs.name||'';host=false;return go('join')
 case 'btSettings':return native?.openBTSettings()
 case 'appSettings':return native?.openAppSettings()
 case 'permit':case 'refresh':go('waiting',false);return net.native(method)
 case 'device':method='joinBT';joinTarget=devices[Number(v)].address;paint();return net.native(method,joinTarget)
 case 'rotate':
   if(host&&room&&mode==='online'&&!rotating){
     rotating=true
     net.rotate([...room.seats.keys(),...room.audience.keys()])
   }
   return
 case 'nextIP':activeSlot=(activeSlot+1)%info.urls.length;paint();return show(t('Код обновлён. Покажите его игрокам.','The code has changed. Share the new one.'))
 case 'retry':if(host&&mode==='online'&&protectedRoom){incorrectPassword=false;return go('roomAuth',false)}return launch()
 case 'admission':if(host&&room)room.toggleAdmission();return
 case 'accept':if(!room.accept(v))show(t('Проверьте свободные места и совпадение имён.','Check capacity and duplicate names.'));return
 case 'reject':return room.reject(v)
 case 'addbot':
   if(canBot(game,pack)&&room.members.length<room.limits().max){
     let i=room.members.length
     while(room.members.some(p=>p.name===playerName(i)))i++
     room.members.push({id:'p'+room.members.length,bot:true,name:playerName(i),...(TableRoom.hasStrategy(game,pack)?TableRoom.botOptions():{})})
     room.resetBallot();room.broadcast();paint()
   }return
 case 'start':return startGame()
 case 'againRound':return againRound()
 case 'finishBotClip':{
   const s=room?.party
   if(!host||!room?.running||s?.game!=='route'||room.paused()||s.state.phase!=='landed'||s.state.step!==Number(v))return
   room.botMove(s.state.turn,{type:'next',step:s.state.step})
   return
 }
 case 'rematch':return startGame(true)
 case 'offline':
   exitHost();mode='local';television=curtain=false;room.local=true;room.seats.clear();room.online.clear();room.audience.clear();room.pending.clear()
   if(room.party)startGame()
   else if(!room.selected||room.members.length<rulesFor(game,pack).min)paint();else startGame()
   return
 case 'pass':if(host&&room?.local&&(!isTV()||curtain)&&room.party?.players.some(p=>p.id===v&&!p.bot))return passTo(v);return
 case 'skipTurn':return askSkip(v)
 case 'watchOutcome':if(!host||!room?.local||room.paused()||!Games.town.watchOutcome(room.party))return invalid();commit();return
 case 'unlock':if(!blocked||page!=='gate')return;blocked=false;stack=[];return go('play',false)
 case 'die':local.expr='1d'+v;$('#roll').elements.expr.value=local.expr;$('#roll').elements.expr.dataset.dirty='1';return
 case 'settings':profileDraft=null;return go(k)
 case 'features':case 'about':case 'menu':case 'saves':case 'help':case 'cast':case 'tools':case 'forget':return go(k)
  default:return meetingAction(k,v,w)
 }
}
root.addEventListener('click',e=>{
 const b=e.target.closest('button')
 if(!b||b.disabled)return
 if(page==='home'&&b.dataset.inspect){
   const match=game=>game.jump===b.dataset.inspect
   const item=libraryItems.find(match)||personalItems.find(match)
   if(item)openGameGuide(item,b)
   return
 }
 if(b.dataset.slide){
   const strip=b.closest('.game-row').querySelector('.game-strip')
   const step=strip.children[1].offsetLeft-strip.children[0].offsetLeft
   strip.scrollBy({left:Number(b.dataset.slide)*Math.max(1,Math.floor(strip.clientWidth/step))*step,
    behavior:document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'})
   return
 }
 if(b.closest('[data-catalog]')){catalog.click(b.closest('[data-catalog]'));if(page==='catalog')writePath();return}
 if(b.closest('[data-evening]'))return evenings.click(b.closest('[data-evening]'))
 if(b.dataset.rm&&page==='play'&&snapshot?.v.node?.rules==='rummy'){
   ContractRummy.choose(b.dataset.rm,snapshot.v.table.value)
   paint()
   if(e.detail===0)root.querySelector('[data-rm="'+b.dataset.rm+'"]')?.focus({preventScroll:true})
   return
 }
 if(b.hasAttribute('data-ts-write')){
   const amount=$('.ts-amount input[name=value]')
   if(amount&&!amount.reportValidity())return
   const value=amount?amount.valueAsNumber:Number(b.dataset.tsWrite)
   const dialog=$('#ts-write-dialog'),confirm=dialog.querySelector('[data-act]')
   const action=JSON.parse(confirm.dataset.act)
   action.move.value=value
   confirm.dataset.act=JSON.stringify(action)
   dialog.querySelector('[data-loss]').textContent='−'+value
   dialog.querySelector('[data-share]').textContent='+'+String(value/2).replace('.',t(',','.'))
   return dialog.showModal()
 }
 if(b.closest('#ts-write-dialog')){
   $('#ts-write-dialog').close()
   if(!b.dataset.act)return
 }
 if(b.dataset.tsStep){
   const amount=b.form.elements.value
   if(b.dataset.tsStep==='1')amount.stepUp()
   else amount.stepDown()
   amount.dispatchEvent(new Event('input',{bubbles:true}))
   return
 }
 if(b.dataset.go==='tvInfo')return toggleTV(b)
 if(b.closest('.library-menu'))closeLibraryMenu()
 if(b.dataset.reject)return show(b.dataset.reject)
 if(b.dataset.studio)return studio?.action(b.dataset.studio)
 if(b.dataset.go)return handle(b.dataset.go)
 if(b.dataset.local){
   if(b.dataset.local==='kcHand')delete local.kcOpen
   if(b.dataset.local==='kcOpen')delete local.kcHand
   local[b.dataset.local]=b.dataset.value;paint();return
 }
 if(b.dataset.act){const act=JSON.parse(b.dataset.act);sendAct(window.PartyWords?PartyWords.move(b,act):act)}
})
root.addEventListener('input',e=>{if(e.target.id==='gc-filter')return searchVote(e.target.value);if(e.target.id==='game-search'){searchText=e.target.value;searchGames();return}if(e.target.dataset.draft)e.target.dataset.dirty='1'})
root.addEventListener('change',e=>{
 if(e.target.id==='library-seats'){
   librarySeats=Number(e.target.value)
   paint()
   $('.library-categories summary')?.focus({preventScroll:true})
   return
 }
 if(e.target.hasAttribute('data-bot-pace')){
   const ms=Number(e.target.value)
   if(!botPauses.includes(ms)||page!=='config'&&!host)return
   prefs.botPace=ms
   if(!store('prefs',prefs))show(t('Настройка действует до перезагрузки.','Setting applies until reload.'))
   if(host&&room?.running)scheduleBots(room.party)
   return
 }
 const {bot,seat}=e.target.dataset
 if(['botLevel','botStyle'].includes(bot)&&/^p\d+$/.test(seat)){
   const updated=previous=>TableRoom.botOptions({...previous,[bot]:e.target.value})
   if(page==='config')botDraft[seat]=updated(botDraft[seat])
   else if(page==='lobby'&&host&&room&&!room.running){
     const p=!room.party&&room.members.find(p=>p.id===seat&&p.bot)
     if(!p)return
     Object.assign(p,updated(p))
     room.broadcast()
   }
   return
 }
 if(e.target.name==='role'&&joinDrafts[e.target.form?.id])return changeJoinRole(e.target.form)
 if(e.target.form?.id==='gather'&&e.target.name==='company'){
   keepFields(Object.fromEntries(new FormData(e.target.form)))
   const g=evenings.groups()[e.target.value]
   meeting.active=g?.id;meeting.names=g?.names||[];meeting.nickname=g?.names[0]||prefs.name||t('Игрок 1','Player 1');meeting.group=g?.name||'';paint();return
 }
 if(e.target.hasAttribute('data-ts-auto')){
   prefs.autoMeld=e.target.checked
   if(page==='play')paint()
   if(!store('prefs',prefs))show(t('Настройка действует до перезагрузки.','Setting applies until reload.'))
   return
 }
 if(e.target.hasAttribute('data-auto-tutorial')){
   if(!store('autoTutorial',e.target.checked)){
     e.target.checked=!e.target.checked
     show(t('Не удалось сохранить настройку.','Could not save setting.'))
   }
   return
 }
 if(e.target.hasAttribute('data-hints'))return setHints(e.target.checked)
 if(e.target.form?.id==='setup'&&e.target.hasAttribute('data-rule'))return changeRules(e.target.form)
 if(e.target.form?.id==='setup'&&['qty','bots'].includes(e.target.name)){readSetup(e.target.form);paint()}
})
root.addEventListener('input',e=>{if(e.target.form?.id==='pm-pot')PlayModes.splitPot(e.target.form)})
root.addEventListener('submit',e=>{
 e.preventDefault()
 const form=e.target
 if(form.id==='pm-pot'){
   const scores=PlayModes.splitPot(form)
   if(scores)updateSheet('record',scores)
   return
 }
 const values=Object.fromEntries(new FormData(form))
 if(form.matches('.ts-amount')){
   const act=JSON.parse(form.dataset.act)
   const amount=form.elements.value
   if(!Number.isSafeInteger(amount.valueAsNumber))return show(t('Введите целое число очков.','Enter a whole number of points.'))
   act.move.value=amount.valueAsNumber
   return sendAct(act,form)
 }
 if(form.dataset.act)return sendAct({...JSON.parse(form.dataset.act),...values},form)
 switch(form.id){
  case 'archive-box':return processArchive(form,values)
  case 'restore-seat':return chooseRestoredSeat(values.seat)
  case 'copy-name':return changeSave(saves.map(s=>s.uid===saveId&&s.manual?{...s,copyName:values.label.trim()}:s))
  case 'profile':return saveProfile(values.name.trim(),back)
   case 'resume-site':if(onlineSetup(form))launch(values.roomPass);return
   case 'roomAuth':return launch(values.roomPass)
   case 'pm-sheet':return room.party.state.ledger?.type==='paper'?
     updateSheet('record',room.party.players.map((_,i)=>Number(values['p'+i]))):updateSheet('next',values.out)
   case 'gather':return createMeeting(values)
   case 'group':{
     const players=room.users().filter(p=>!p.bot).map(p=>p.name)
     const g=evenings.saveGroup(values.group.trim(),players,room.eveningId)
     if(!g)return
     room.group=g.name;room.groupId=g.id;room.expected=g.names;room.broadcast();back();return
   }
   case 'addPerson':{
     const name=values.player.trim()
     if(!name||room.members.some(p=>p.name===name)||room.members.length>=room.limits().max)return invalid()
     room.members.push({id:'p'+room.members.length,name,bot:false});room.resetBallot();back();return
   }
   case 'setup':if(page==='configure')return saveRules(form);readSetup(form);return create()
   case 'joining':return enterCode(form,values)
   case 'joiningBT':
     if(!values.guest?.trim())return invalid()
     setGuest(values)
     autoRoom='';host=false;mode='bt';return launch()
   case 'roll':local.expr=values.expr;local.hidden=values.private==='yes';return sendAct({...values,tool:'roll'},form)
   case 'score':return sendAct({...values,tool:'score'},form)
   case 'editor':
     if(!canEdit)return
     try{saveAuthored(authoredTown(values))}catch{invalid()}
 }
})
root.addEventListener('change',e=>{
 if(!e.target.matches('#profile [name="avatar"]'))return
 prefs.avatar=Number(e.target.value)
 if(!store('prefs',prefs))show(t('Аватар изменён до перезагрузки.','Avatar changed until reload.'))
 $('#profile .pref-person').firstElementChild.outerHTML=PlaySurface.avatar({id:'p0',avatar:prefs.avatar})
})
$('#import').addEventListener('change',async e=>{
 const file=e.target.files[0];if(!file)return
 e.target.value=''
 try{
   if(file.name.endsWith('.krug.json')){if(!GameArchive.supported())return show(archiveIssue('unsupported'));if(file.size>GameArchive.maxBytes)return show(archiveIssue('size'));portable={file};go('saves');go('archive');return}
   const obj=await GameData.file(file,2097152)
   if(obj?.format==='krug-save'){portable={file};go('saves');go('archive');return}
   if(obj?.game!=='route'&&file.size>225280&&!(obj?.game==='flow'&&Games.flow.photoChars(obj)))throw Error()
   await installPack(obj)
 }catch{show(t('Проверьте JSON. Для ходилок и игр с фото карт доступно 2 МБ, для остальных игр 220 КБ.','Check JSON. Up to 2 MB for race games or games with card photos, 220 KB otherwise.'))}
})
window.addEventListener('keydown',e=>{
 if(!['forge','routeEdit','editor','studio'].includes(page)&&!layout.editing()&&(isTV()||e.key.startsWith('Arrow')))PlayModes.remote(e,isTV())
})
window.addEventListener('keydown',e=>{if(skipDialog.open||disconnectDialog.open||$('.pm-night[open],#tutorial-editor[open],#photo-editor[open],#host-switch[open],#host-offer[open],#workshop-dialog[open],#simulator-dialog[open],#tour-dialog[open],#fx-dialog[open],#problem-dialog[open],#passport-dialog[open],#sources-dialog[open],#pack-update[open]'))return;if(page==='routeEdit'&&routeEditor.key?.(e))return;if(page==='forge'&&studio.key(e))return;if(e.key==='Escape'&&page!=='cast'){e.preventDefault();back()}})
// Public fragments work under a static subdirectory, including GitHub Pages.
// Only known screens and public game keys are navigable. A URL never runs an action.
const webRoutes=!native&&!embeddedTag&&/^https?:$/.test(location.protocol)
if(webRoutes&&new URLSearchParams(location.search).has('appUpdate')){
 const clean=new URL(location.href)
 clean.searchParams.delete('appUpdate')
 history.replaceState(history.state,'',clean)
}
const sections=['features','settings','rooms','saves','help','about','evenings','catalog','join','gather','studio','editor']
const atTable=['play','gate','menu','cast','tools','lobby','exit','park','configure','group','addPerson','seatPrompt']
const tabKey='circle.currentScreen'
let navigating=false,routeBack=false,gamePath='',lastPath=''
function screenPath(){
 if(page==='home')return category==='all'?'':'library/'+category
 if(page==='catalog')return 'catalog'+(catalog.current()?'/'+catalog.current():'')
 if(page==='config')return onlineTrial?'studio/test':'game/'+gamePath
 if(page==='forge')return 'studio/graph'
 if(page==='routeEdit')return 'studio/board'
 if(page==='gate')return 'play'
 return page
}
// Share one same-URL history entry between the picker, rules and lesson.
// A step back must never navigate the page underneath an open dialog.
function inOverlay(){
 return lessons.visible()||$('#game-guide[open],#bot-picker[open],#tutorial-editor[open],#online-club[open],#game-review[open]')
}
function guardOverlay(dialog){
 if(!webRoutes)return
 dialog?.addEventListener('close',releaseOverlay,{once:true})
 if(!inOverlay()||history.state?.overlay||!history.state?.krug)return
 try{history.pushState({...history.state,overlay:true},'',location.href)}catch{}
}
function releaseOverlay(){
 if(webRoutes&&!inOverlay()&&history.state?.overlay&&history.state.krug.path===screenPath())history.back()
}
function writePath(replace=false){
 if(!webRoutes||navigating)return
 const path=screenPath()
 if(location.hash.startsWith('#/mcp/')){
   if(page==='mcpGame'){lastPath=path;return}
   replace=true
 }
 // Keep an incoming invitation intact until the player is connected.
 const incoming=location.hash.startsWith('#join=')||new URLSearchParams(location.search).has('join')
 if(incoming&&['join','waiting','roomAuth','error'].includes(page))return
 const url=new URL(location.href)
 if(incoming||url.searchParams.has('studio')||url.searchParams.has('catalog')){
  for(const key of ['join','catalog','studio'])url.searchParams.delete(key)
  replace=true
 }
 url.hash=path?'#/'+path:''
 const prev=history.state?.krug
 if(url.href===location.href&&prev?.path===path){lastPath=path;return}
 // Turning over cards or passing the device must not accumulate history.
 const previous=lastPath.split('/')[0]
 replace=replace||history.state?.overlay||randomList&&page==='config'&&previous==='game'||onlineTrial&&page!=='config'||!prev||prev.path===path||['waiting','roomAuth','error','resumeSite'].includes(previous)||
  ['waiting','roomAuth','error'].includes(page)||page==='home'&&category==='all'&&previous!=='library'||
  page==='menu'&&prev?.path==='play'||(['play','lobby'].includes(page)&&atTable.includes(previous))
 if(routeBack&&prev?.from===path&&history.length>1){
  lastPath=path
  history.back()
  return
 }
 const from=replace?prev?.from:prev?.path
 try{history[replace?'replaceState':'pushState']({krug:{path,from}},'',url)}catch{}
 lastPath=path
}
function previousPage(){
 routeBack=true
 try{go(stack.pop()||'home',false)}finally{routeBack=false}
}
function saveScreen(){
 if(!webRoutes)return
 const path=screenPath(),state={path,time:Date.now()}
 if(onlineTrial)state.playtest={editor:onlineTrial.editor,draft:onlineTrial.draft}
 if(host&&room?.party&&!trial&&mode==='local'&&!unsaved)state.save=room.party.uid
 if(!host&&mode==='lan'&&snapshot)state.lan=autoRoom
 if(page==='config'){
  const form=$('#setup')
  state.mode=mode;state.television=isTV();state.curtain=curtain;state.nearHelp=nearHelp
  state.botDraft=botDraft
  state.fields=Object.fromEntries([...new FormData(form)].filter(([k])=>/^(host|qty|bots|limit|seat\d+)$/.test(k)))
  state.rules=[...form.querySelectorAll('select[data-rule]')].map(e=>[e.dataset.rule,e.value])
  state.expanded=!!form.querySelector('.rule-settings')?.open
  if(gamePath==='custom')state.custom=configId
 }
 if(page==='gather'){
  const form=$('#gather')
  state.gather={mode:meeting.mode,television,nearHelp,botDraft,group:form.elements.group.value,nickname:form.elements.host.value,
    active:meeting.active,names:meeting.names,limit:form.elements.limit?.value}
 }
 if(host&&room?.gather&&mode==='local'&&!room.party){
  state.lobby={television,curtain,members:room.members.map(({id,name,avatar,bot,botLevel,botStyle})=>({id,name,avatar,bot,botLevel,botStyle})),expected:room.expected,
    group:room.group,groupId:room.groupId,eveningId:room.eveningId,game:room.game,pack:room.pack,selected:room.selected}
 }
 if(page==='settings')state.profile=profileDraft
 if(page==='home')Object.assign(state,{search:searchText,librarySeats,shelfKind})
 if(page==='forge'||page==='routeEdit')state.draft=(page==='forge'?studio:routeEditor).checkpoint()
 if(page==='editor'&&editing!==null&&packs[editing])state.custom=localGames.gameId(packs[editing].game,packs[editing])
 if(page==='renameSave'||page==='drop')state.slot=saveId
 try{sessionStorage.setItem(tabKey,JSON.stringify(state))}catch{}
}
function takeScreen(){
 try{
  const value=JSON.parse(sessionStorage.getItem(tabKey))
  sessionStorage.removeItem(tabKey)
  if(value?.path===location.hash.slice(2)&&value.time>Date.now()-600000&&performance.getEntriesByType('navigation')[0]?.type==='reload')return value
 }catch{}
 return {}
}
function restoreFields(state){
 if(!state.fields)return
 const f=state.fields
 if(!onlineTrial&&transports().some(([id])=>id===state.mode))mode=state.mode
 television=mode==='local'&&state.television===true;curtain=television&&state.curtain===true;nearHelp=mode==='online'&&state.nearHelp===true
 if(typeof f.host==='string')setupName=f.host.slice(0,24)
 const {min,max}=rulesFor(game,pack)
 if(+f.qty>=min&&+f.qty<=max)quantity=+f.qty
 if(+f.limit>=min&&+f.limit<=max)seatLimit=+f.limit
 botDraft=state.botDraft||{}
 if(mode==='local'&&canBot(game,pack))autoSeat=f.bots==='yes'
 simPlayers=Array.from({length:quantity-1},(_,i)=>f['seat'+i]||'')
 paint()
 const form=$('#setup')
 if(state.rules?.length){
  form.querySelectorAll('select[data-rule]').forEach((el,i)=>{
   const [key,value]=state.rules[i]||[]
   if(el.dataset.rule===key&&[...el.options].some(o=>o.value===value))el.value=value
  })
  changeRules(form)
 }
 if(state.expanded&&$('.rule-settings'))$('.rule-settings').open=true
}
async function loadScreen(path,state={}){
 const [section,id,extra]=path.split('/')
 const localIndex=()=>packs.findIndex(p=>localGames.gameId(p.game,p)===state.custom)
 stack=['home']
 if(path==='mcp')return go('mcp',false)
 if(section==='mcp')return loadMcpGame(path.slice(4))
 if(path==='mcpGame'||path==='game/mcp'){
   if(!mcpPreview)mcpPreview={issue:t('Откройте исходную ссылку от ИИ.','Open the original game link from the AI.')}
   return go('mcpGame',false)
 }
 if(path===''||section==='library'){
  resetLibrary(id||'all')
  searchText=state.search||''
  librarySeats=state.librarySeats||0
  shelfKind=state.shelfKind||'all'
  stack=[];go('home',false);return
 }
 if(section==='game'){
  if(id==='custom'){
   const i=localIndex()
   if(i<0){resetLibrary('mine');go('home',false);show(t('Выберите свою игру.','Choose your game.'));return}
   pickGame(packs[i].game,i)
  }else if(id==='catalog'){
   const item=catalog.game(extra)
   if(!item)return loadScreen('')
   pickGame(...item)
  }
  else if(Object.hasOwn(examples(),id))openExample(id)
  else if(['town','story','rpg','match','cards','draughts'].includes(id))pickGame(id)
  else return go('home',false)
  restoreFields(state)
  return
 }
 if(section==='catalog')return id&&catalog.open(id)?go('catalog',false):loadScreen('')
 if(section==='studio'){
  if(!canEdit)return loadScreen('')
  if(id==='test'&&state.playtest?.draft){
   const {editor,draft}=state.playtest
   await loadScreen(testPath(editor),{draft})
   if(page!==editor)return
   stack=['home','studio']
   if(page==='forge')studio.action('invite')
   else if(page==='routeEdit')routeEditor.invite()
   if(page==='config')restoreFields(state)
   return
  }
  if(id==='board'&&state.draft)return openRoute(null,false,null,state.draft)
  await openStudio()
  if(id==='graph'&&state.draft&&page==='studio')studio.resumeCheckpoint(state.draft)
  return
 }
 if(path==='editor'&&canEdit){
  const i=state.custom?localIndex():-1
  return handle(i>=0?'editor:'+i:'editor')
 }
 if(path==='join')return handle('join')
 if(path==='gather'){
  newMeeting()
  const m=state.gather
  if(m&&meeting.tabs.some(([k])=>k===m.mode)){
   botDraft=m.botDraft||{}
   television=m.mode==='local'&&m.television===true;nearHelp=m.mode==='online'&&m.nearHelp===true
   Object.assign(meeting,{mode:m.mode,group:m.group,nickname:m.nickname,names:m.names,active:m.active})
   if(+m.limit>=1&&+m.limit<=12)seatLimit=+m.limit
   paint()
  }
  return
 }
 if(['renameSave','drop'].includes(path)&&state.slot&&saves.some(x=>x.uid===state.slot&&(x.manual||path==='drop'))){
  saveId=state.slot;stack.push('saves');return go(path,false)
 }
 if(['drop','archive','renameSave'].includes(path))return go('saves',false)
 if(sections.includes(path)&&path!=='editor'){
  if(path==='about')stack.push('settings')
  if(path==='settings')profileDraft=typeof state.profile==='string'?state.profile:null
  return go(path,false)
 }
 if(atTable.includes(path)||['roomAuth','waiting','resumeSite','error'].includes(path))return go('rooms',false)
 stack=[];go('home',false)
}
async function visitPath(initial=false,state={}){
 const path=location.hash.slice(2)
 if(!initial&&inOverlay()){
   back()
   guardOverlay()
   return
 }
 if(!initial&&path===lastPath&&path===screenPath())return
 if(!initial){
  // Browser Back follows the same exit and privacy rules as the in-game arrow.
  if(onlineTrial&&page==='config')return returnToDraft()
  if(host||snapshot||trial||['waiting','roomAuth','error','resumeSite'].includes(page)){
   // Keep the entry below the table intact. A second Back leaves the menu
   // for Home without ever closing a connected room or losing an unsaved turn.
   const before=page
   if(trial||onlineTrial)writePath(true)
   back(true)
   if(page===before&&path!==screenPath())writePath()
   return
  }
  if(page==='settings'&&profileChanged()){writePath(true);confirmProfileExit();return}
  if(page==='routeEdit'&&routeEditor.cancel()){writePath(true);return}
  if(page==='forge'&&studio.cancel()){writePath(true);return}
 }
 navigating=true
 try{
  if(state.lan&&(info.guest||info.relay)&&(/^\d{6}$/.test(state.lan)||RoomCode.online(state.lan)||RoomCode.decode(state.lan))){
   fromInvitation=true;joinOnline=false;roomInput=state.lan;stack=['home']
   return go('join',false)
  }
  const l=state.lobby
  if(l&&Object.hasOwn(gameList(),l.game)&&Array.isArray(l.members)&&l.members.length&&l.members.length<=12&&
    l.members.every((p,i)=>p.id==='p'+i&&typeof p.name==='string')&&
    (['town','story','rpg','match','cards','draughts'].includes(l.game)||Games[l.game].validate(l.pack))){
   game=l.game;pack=l.pack;members=l.members;mode='local';television=l.television===true;curtain=television&&l.curtain===true;host=true;seatLimit=12
   setupRoom(null,true)
   Object.assign(room,{group:l.group,groupId:l.groupId,eveningId:l.eveningId,expected:l.expected,selected:l.selected})
   stack=[];go('lobby',false)
   return
  }
  const saved=state.save&&saves.find(s=>!s.manual&&s.mode==='local'&&s.uid===state.save)
  if(saved&&Table.usable(saved)){
   restore(saved.uid)
   if(['menu','tools','settings','help','rooms','about'].includes(path)&&!blocked){
    go('menu')
    if(path!=='menu')go(path)
   }
  }else await loadScreen(path,state)
 }finally{
  navigating=false
  writePath(true)
  if(inOverlay())guardOverlay()
 }
}

window.addEventListener('pagehide',e=>{
 if(!e.persisted){
   if(host&&room?.party)persist()
   try{saveScreen()}catch{}
   if(mode==='online'&&host&&room){
     continuity.suspend(room,onlineOrigin)
     net.stop(false)
   }else{
     if(mode==='online'&&!host)continuity.suspendGuest(onlineOrigin)
     net.stop()
   }
 }
})
theme()
if(webRoutes)window.addEventListener('popstate',()=>{
 if(location.hash.startsWith('#join='))return
 visitPath()
})
const reloadState=webRoutes?takeScreen():{}
const reconnecting=restoreTab()
if(reconnecting&&canEdit&&reloadState.playtest?.draft&&['forge','routeEdit'].includes(reloadState.playtest.editor)){
 onlineTrial={editor:reloadState.playtest.editor,draft:reloadState.playtest.draft}
}
const deepLink=webRoutes&&location.hash.startsWith('#/')
if(!reconnecting&&webRoutes&&!deepLink&&!location.hash&&reloadState.search)searchText=reloadState.search
if(!reconnecting&&embedded)openEmbedded()
else if(!reconnecting&&!deepLink){
 if(webRoutes)navigating=true
 paint()
 navigating=false
 if(webRoutes&&!location.search&&!location.hash)writePath(true)
 if(embeddedTag)show(t('Не удалось открыть встроенную игру. Проверьте файл.','Could not open the included game. Check the file.'))
}
function openOnlineInvite(){
 if(embeddedTag||host||!['home','join','error'].includes(page))return false
 const online=onlineLink(location.href)
 if(!online||installedServer!==online.origin)return false
 clearTimeout(retryTimer);snapshot=null;guestName=prefs.name||''
 joinOnline=true;fromInvitation=true;roomInput=RoomCode.pretty(online.code);serverDraft=installedServer
 stack=['home'];go('join',false);return true
}
window.addEventListener('hashchange',openOnlineInvite)
if(!embeddedTag&&!reconnecting)net.info().then(x=>{
 info=x
 if(deepLink&&page==='home')return visitPath(true,reloadState)
 const params=new URLSearchParams(location.search),incoming=params.get('join')
 if(!incoming&&page==='home'){
   if(params.has('catalog')){
     const id=params.get('catalog')
     const found=catalog.open(id)
     go(found?'catalog':'home')
     if(id&&!found)show(t('Этой игры уже нет в библиотеке.','This game is no longer listed.'))
     return
   }
   if(params.has('studio')){
     if(canEdit)return openStudio()
     go('home',false)
     show(t('Конструктор доступен на компьютере и планшете.','Open the builder on a computer or tablet.'))
     return
   }
 }
 if(openOnlineInvite())return
 const valid=/^\d{6}$/.test(incoming)||RoomCode.online(incoming)||!!RoomCode.decode(incoming)
 if((info.guest||info.relay&&valid)&&page==='home'){
   roomInput=valid?incoming:''
   joinOnline=false;fromInvitation=/^\d{6}$/.test(roomInput)||RoomCode.online(roomInput)
   const name=new URLSearchParams(location.hash.slice(1)).get('name')
   if(fromInvitation&&name){
    guestName=name.trim().slice(0,24)
    history.replaceState(null,'',location.pathname+location.search)
   }
   go('join')
 }else if(page==='gather'&&info.relay&&!meeting.tabs.some(([k])=>k==='lan')){
   const form=new FormData($('#gather'))
   meeting.nickname=form.get('host');meeting.group=form.get('group')
   keepFields(Object.fromEntries(form));meeting.tabs=transports();if(!savedServer()&&meeting.mode==='online'&&!serverDraft)meeting.mode='lan'
   paint()
 }else if(page==='join'||page==='config')paint()
})
if(!embeddedTag&&'serviceWorker' in navigator&&window.isSecureContext&&!native&&location.protocol!=='file:')navigator.serviceWorker.register(canEdit?'./sw.js?editor':'./sw.js').catch(()=>{})
})()


