'use strict'
// Only lobby metadata goes into these views. The host keeps all game packs.
window.createGathering=({t,esc,icon,cmd,short,textField,submit,seg,subhead,gameArt,invitation,rulesPanel,when,botPaceField})=>{
 const admission=room=>!room||room.local?'':cmd('admission',room.closed?t('Открыть вход','Open entry'):t('Закрыть вход','Close entry'),room.closed?'enter':'lock')
 const accessNote=room=>room?.closed&&!room.local?'<small>'+t('Вход закрыт. Игроки могут вернуться со своего устройства.','Entry closed. Players can rejoin on their original device.')+'</small>':''
 const connection=(s,id)=>s.offline.includes(id)?'offline':s.reconnecting?.includes(id)?'reconnecting':'online'
 const seconds=n=>t(n+' с',n+' s')
 const levels=()=>[['easy',t('Лёгкий','Easy')],['normal',t('Обычный','Normal')],['hard',t('Сложный','Hard')]]
 const styles=()=>[['careful',t('Осторожный','Cautious')],['balanced',t('Умеренный','Balanced')],['bold',t('Смелый','Bold')]]
 function description(p){
   if(!p?.botLevel)return ''
   const {botLevel,botStyle}=TableRoom.botOptions(p)
   return ' · '+levels().find(([k])=>k===botLevel)[1]+' · '+styles().find(([k])=>k===botStyle)[1]
 }
 function botControls(p){
   const prefs=TableRoom.botOptions(p)
   const select=(key,label,options)=>'<label class="field">'+label+'<select data-bot="'+key+'" data-seat="'+esc(p.id)+'" aria-label="'+esc(p.name)+' · '+label+'">'+
     options.map(([value,text])=>'<option value="'+value+'"'+(prefs[key]===value?' selected':'')+'>'+text+'</option>').join('')+'</select></label>'
   return '<div>'+select('botLevel',t('Сложность','Difficulty'),levels())+select('botStyle',t('Стиль','Style'),styles())+'</div>'
 }
 function botFields(seats,temporary=false){
   if(!seats.length)return ''
   const title=temporary?t('Как играет замена','Stand-in settings'):t('Настроить ботов','Bot settings')
   return '<details class="bot-setup" data-bot-group="'+(temporary?'standin':'seats')+'"><summary>'+icon('bot')+title+'</summary>'+
    seats.map(p=>'<div class="bot-config">'+(temporary?'':'<strong>'+esc(p.name)+'</strong>')+botControls(p)+'</div>').join('')+'</details>'
 }
 function standInField(value=0,restore=false,preferences=null){
   const delay=value||30
   return '<div class="gc-standin field"'+(restore?' data-restore-bot':'')+'>'+
    '<label class="pt-pref"><span><strong>'+t('Временный бот при обрыве связи','Temporary bot on disconnect')+'</strong></span><input type="checkbox" role="switch" name="standIn" value="yes"'+(value?' checked':'')+'></label>'+
    '<div class="field gc-standin-options"'+(value?'':' hidden')+'><label class="field">'+t('Сколько ждать игрока','Wait before taking over')+
    '<select name="standInDelay">'+[10,30,60,120].map(n=>'<option value="'+n+'"'+(n===delay?' selected':'')+'>'+seconds(n)+'</option>').join('')+'</select></label>'+
    (preferences?botFields([{...preferences,id:'standin',name:t('Замена','Stand-in')}],true):'')+
    '<small>'+t('Отсчёт начинается после потери связи. Когда игрок вернётся, бот закончит ход и уступит место. Только в играх с ботами.','The countdown starts when a disconnect is detected. The bot finishes its current move before handing back the seat. Requires a game with bots.')+'</small></div></div>'
 }
 function standInStatus(s,id){
    const sub=s.standIns?.find(x=>x.id===id)
    if(!sub)return ''
    return '<span class="gc-standin-status" data-standin="'+esc(id)+'">'+(sub.active?
      icon('bot')+(connection(s,id)==='online'?t('Бот завершает ход','Bot finishing move'):t('Временный бот','Temporary bot')):
      t('Бот через ','Bot in ')+'<time data-standin-until="'+Number(sub.until||Date.now()+sub.remaining)+'">'+seconds(Math.ceil(sub.remaining/1000))+'</time>')+'</span>'
 }
 let ticker
 function countDown(){
   clearInterval(ticker)
   const clocks=document.querySelectorAll('[data-standin-until]')
   if(!clocks.length)return
   const update=()=>{
     let ticking=false
     for(const el of clocks){
       if(!el.isConnected)continue
       const left=Math.max(0,Math.ceil((Number(el.dataset.standinUntil)-Date.now())/1000))
       el.textContent=left?seconds(left):'…'
       if(left)ticking=true
     }
     if(!ticking)clearInterval(ticker)
   }
   ticker=setInterval(update,500)
   update()
 }
 function presence(status,extra=''){
  const state=status==='offline'||status==='reconnecting'?status:'online'
  const text=state==='offline'?t('Нет связи','Offline'):state==='reconnecting'?t('Переподключение','Reconnecting'):t('В сети','Online')
  return '<span class="gc-presence'+(state==='offline'?' away':'')+extra+'" data-connection="'+state+'">'+text+'</span>'
 }
 function identity(p,me,detail,state){
  return '<div class="gc-identity"><b><span>'+esc(p.name)+'</span>'+(me?t(' · вы',' · you'):'')+'</b>'+
   '<small class="gc-meta">'+(state?presence(state):'')+(detail?'<span>'+detail+'</span>':'')+'</small></div>'
 }
 const people=(s,room,local)=>{
  const players=s.players.map(p=>{
   const owner=p.id===(s.hostId||'p0'),state=local||p.bot?'':connection(s,p.id)
   const editable=p.bot&&room&&!room.party&&s.selected&&TableRoom.hasStrategy(room.game,room.pack)
   const detail=owner?t('Хозяин','Host'):p.bot?(editable?t('Автоход','Autoplay'):t('Бот','Bot')+description(p)):state==='online'&&s.ready.includes(p.id)?t('Готов','Ready'):''
   let control=''
   if(!owner&&room&&!room.party){
    if(!p.bot&&!local&&state!=='offline')control=room.audience.size<16?short('bench:'+p.id,t('Перевести в зрители','Move to spectators')+' · '+p.name,'device'):''
    else control=short('dropSeat:'+p.id,t('Убрать','Remove')+' · '+p.name,'close')
   }
   const options=editable?'<div class="bot-config">'+botControls(p)+'</div>':''
   return '<li class="gc-player person">'+PlaySurface.avatar(p)+identity(p,s.id===p.id,detail,state)+options+control+'</li>'
  }).join('')
  const expected=room?.expected.filter(n=>!s.players.some(p=>p.name===n))||[]
  return '<section class="panel stack"><div class="split gc-occupancy"><h3>'+t('За столом','At the table')+' · <span>'+s.players.length+' / '+s.limits.max+'</span></h3>'+admission(room)+(!room&&!s.role&&s.selected&&s.gather&&!s.restore?cmd('ready',s.ready.includes(s.id)?t('Готов','Ready'):t('Я готов','Ready up'),'check','', 'aria-pressed="'+s.ready.includes(s.id)+'"'):'')+'</div>'+accessNote(room)+'<ul class="gc-players" aria-label="'+t('Игроки за столом','Seated players')+'">'+players+'</ul>'+
    (room&&s.players.some(p=>p.bot)?botPaceField():'')+
    (room&&s.restore&&!local&&room.botOK?standInField(s.standInDelay,true,TableRoom.hasStrategy(room.game,room.pack)?room.standInBot||{}:null):s.standInDelay?'<small class="gc-cover-note">'+icon('bot')+t('Временный бот через ','Temporary bot after ')+seconds(s.standInDelay)+description(s.standInBot)+'</small>':'')+
    (expected.length?'<small>'+t('Ещё ждём · ','Still expected · ')+expected.map(esc).join(', ')+'</small>':'')+
    (room&&!s.restore?'<div class="gc-line">'+(s.selected&&s.players.length<s.limits.max&&room.botOK?cmd('addbot',t('Добавить бота','Add bot'),'bot'):'')+(local&&s.players.length<s.limits.max?cmd('addPerson',t('Добавить игрока','Add player'),'person'):'')+cmd('group',t('Сохранить компанию','Save group'),'save')+'</div>':'')+
    '</section>'
 }
 function requests(room){
   if(!room)return ''
   const missing=room.missing(),canWatch=room.audience.size<16
   const list=[...room.pending].map(([peer,p])=>{
    const seat=p.role==='player',full=seat&&room.full()
    const duplicate=seat&&room.users().some(m=>m.name===p.name)
    const role=p.role==='tv'?t('Общий экран','Shared screen'):p.role==='watch'?t('Зритель','Spectator'):t('Игрок','Player')
    // A name can suggest a seat. It can never authorize the new connection.
    const restoring=seat&&room.party&&!room.running
    const similar=restoring?missing.filter(m=>m.name.trim().toLowerCase()===p.name.trim().toLowerCase()):[]
    const match=similar.length===1?similar[0]:null
    const transfer=m=>cmd('transfer:'+peer+':'+m.id,(m===match?t('Вернуть место · ','Restore seat · '):t('Передать место · ','Transfer seat · '))+esc(m.name),'person',m===match?'primary':'')
    const others=seat?missing.filter(m=>m!==match).map(transfer).join(''):''
    const why=restoring&&missing.length?(match?t('Имя совпало. Сверьтесь с игроком перед подтверждением.','The name matches. Check with the player before confirming.'):t('Уточните у игрока, какое место он занимал.','Ask the player which seat was theirs.')):
     full?(room.party?t('Состав партии уже определён.','The player list is final.'):t('Все места за столом заняты.','The table is full.')):duplicate?t('Такое имя уже занято. Попросите гостя выбрать другое.','This name is taken. Ask the guest to use another name.'):''
    return '<div class="panel stack gc-request"><div class="split"><b>'+esc(p.name)+'</b><small>'+role+'</small></div>'+
     (why?'<small>'+why+'</small>':'')+(!canWatch?'<small>'+t('Нет мест для зрителей.','Spectator seats are full.')+'</small>':'')+
     (match?transfer(match):'')+
     (others?(match?'<details class="resume-seats"><summary>'+t('Другое место','Another seat')+'</summary><div class="stack compact">'+others+'</div></details>':
      '<div class="stack compact">'+(restoring?'':'<small>'+t('Перед передачей места сверьтесь с игроком. Он получит свои карты и роль.','Verify the player first. They will receive the cards and role for this seat.')+'</small>')+others+'</div>'):'')+
     '<div class="gc-answers">'+
     ((seat?!full&&!duplicate:canWatch)?cmd('accept:'+peer,t('Принять','Accept'),'check','primary'):'')+
     (seat&&canWatch?cmd('watch:'+peer,t('В зрители','Spectate'),'device'):'')+
     cmd('reject:'+peer,t('Отказать','Decline'),'close','danger')+'</div></div>'
   }).join('')
   return list?'<section class="stack">'+subhead('users',t('Запросы на вход','Requests to join'))+list+'</section>':''
 }
 function audience(s,room){
   if(!s.watching)return ''
   const viewers=Array.isArray(s.viewers)?s.viewers:[]
   // Connection IDs stay on the host. The public list follows the same order.
   const rows=room?[...room.audience]:viewers.map(p=>[null,p])
   return '<section class="panel stack gc-audience"><h3>'+t('Зрители и экраны','Spectators and screens')+' · '+s.watching+'</h3>'+
    rows.map(([id,p],i)=>{
     const state=viewers[i]?.status||'online'
     const role=p.role==='tv'?t('Общий экран','Shared screen'):t('Зритель','Spectator')
     const promote=room&&state==='online'&&p.role!=='tv'&&!room.full()&&!room.members.some(m=>m.name===p.name)
     const controls=room?'<span class="gc-viewer-actions">'+(promote?cmd('promote:'+id,t('За стол','Seat'),'plus'):'')+
      short('endView:'+id,t('Отключить','Disconnect')+' · '+p.name,'close')+'</span>':''
     return '<div class="gc-player gc-viewer">'+icon('device')+identity(p,viewers[i]?.self,role,state)+controls+'</div>'
    }).join('')+'</section>'
 }
 function ballot(s,room,local){
  if(s.restore||s.selected)return ''
  const list=s.choices.slice().sort((a,b)=>b.count-a.count)
  const rows=list.map(c=>{
    const count=c.min===c.max?c.min:c.min+'–'+c.max
    const vote=!local&&!s.role?cmd('vote:'+c.id,String(c.count),'heart','gc-vote','aria-label="'+esc(t('Голос за ','Vote for ')+c.title)+'" aria-pressed="'+(s.vote===c.id)+'"'):'<strong>'+(!local?c.count:'')+'</strong>'
    const label='<span class="gc-game-label"><b>'+esc(c.title)+'</b><small>'+icon('users')+count+(c.min>s.players.length?t(' · нужны боты',' · bots needed'):'')+'</small></span>'
    return '<div class="gc-game'+(s.selected===c.id?' chosen':'')+'">'+
      (room?cmd('pick:'+c.id,label+(s.selected===c.id?icon('check'):icon('arrow')),'','gc-pick','aria-label="'+esc(t('Выбрать ','Choose ')+c.title)+'"'):label)+vote+'</div>'
  }).join('')
  return '<section class="panel stack gc-ballot"><h3>'+t('Во что сыграем?','What shall we play?')+'</h3><small>'+
   (local?t('Выберите игру для вашей компании.','Choose a game for your group.'):s.role?t('Общий выбор игроков','Player votes'):
   (room?t('Сердце — ваш голос. Нажмите на название, чтобы выбрать игру для всех.','Vote with the heart. Select a title to choose it for everyone.'):t('Отдайте один голос. Игра начнётся по решению хозяина.','Cast one vote. The host starts the game.')))+'</small>'+
   '<label class="field gc-search"><input type="search" id="gc-filter" placeholder="'+t('Найти игру','Find a game')+'" aria-label="'+t('Найти игру','Find a game')+'"></label><small id="gc-empty" hidden>'+t('Ничего не найдено','No matches')+'</small><div class="gc-games">'+(rows||t('Нет подходящих игр. Измените состав.','No matches. Change the group size.'))+'</div></section>'
 }
 function recap(s,room){
   if(!s.restore||!s.recap||s.role)return ''
   const data=t(s.recap.ru,s.recap.en)
   if(!data||!Array.isArray(data.lines)||!Array.isArray(data.points))return ''
   const owner=s.players.find(p=>p.id===s.id),humans=s.players.filter(p=>!p.bot)
   const choose=room&&room.restoreSource&&!room.seats.size&&!room.audience.size&&humans.length>1
   const seats=choose?'<details class="resume-seats"><summary>'+t('Сменить место','Change seat')+'</summary>'+
    '<form id="restore-seat"><label class="field">'+t('Моё место в прошлой партии','My seat in the saved game')+
    '<select name="seat">'+humans.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===s.id?' selected':'')+'>'+esc(p.name)+'</option>').join('')+
    '</select></label>'+submit(t('Занять место','Take seat'))+'</form></details>':''
   return '<section class="panel resume-recap">'+
    '<div class="split">'+subhead('clock',t('На чём остановились','Where we left off'))+
    (Number.isFinite(s.recap.time)?'<small>'+when(s.recap.time,true)+'</small>':'')+'</div>'+
    '<div><b>'+esc(data.progress)+'</b>'+(data.points.length?'<div class="resume-points">'+data.points.map(n=>'<bdi>'+esc(n)+'</bdi>').join('')+'</div>':'')+'</div>'+
    (data.lines.length?'<ol>'+data.lines.map(line=>'<li>'+esc(line)+'</li>').join('')+'</ol>':'')+
    (data.next?'<strong>'+esc(data.next)+'</strong>':'')+
    '<div class="resume-self"><span>'+t('Ваше место · ','Your seat · ')+'<bdi>'+esc(owner?.name)+'</bdi></span>'+seats+'</div></section>'
 }
 function lobby(s,room,local,selectedTitle,playtest=false){
   const selected=!!s.selected||s.restore,n=s.players.length,missing=s.offline.length
   const wait=!local&&s.gather&&!s.restore?s.players.filter(p=>!p.bot&&p.id!==(s.hostId||'p0')&&!s.ready.includes(p.id)).length:0
   const r=s.limits,enough=n>=r.min&&n<=r.max
   const cover=selected?'<div class="hero mini"><div class="stack"><div class="hero-count">'+icon('users')+(r.min===r.max?r.min:r.min+'–'+r.max)+'</div><h2>'+selectedTitle+'</h2></div>'+gameArt(s.game,s)+'</div>':''
   const group=s.group?'<h2>'+esc(s.group)+'</h2>':''
   const watching=s.role?'<strong class="gc-watching">'+icon('device')+(s.role==='tv'?t('Общий экран','Shared screen'):t('Вы наблюдаете','Spectating'))+'</strong>':''
   const role=local||group||watching?'':'<strong>'+icon(room?'crown':'person')+(room?t('Хозяин','Host'):t('Игрок','Player'))+'</strong>'
   const exit=local?'':cmd('exit',playtest?t('В редактор','Back to editor'):room?t('Закрыть комнату','Close room'):t('Выйти из комнаты','Leave room'),playtest?'nodes':'close',room&&!playtest?'gc-exit danger':'gc-exit')
   const top=group||watching||exit?'<div class="gc-top">'+group+watching+role+exit+'</div>':''
   const action=room&&selected?'<section class="panel stack gc-start">'+
    (missing?'<small>'+(s.restore?t('Отправьте новое приглашение. Подтвердите прежнее место каждого игрока в заявке на вход.','Share the new invitation. Confirm each returning player’s seat in their join request.'):t('Подключите пропавших игроков или продолжите за одним экраном.','Reconnect the missing players or share a device.'))+'</small>'+cmd('offline',t('За одним экраном','Share one screen')):!enough?'<small>'+t('Минимум игроков — ','Players required · ')+r.min+'</small>':wait?'<small>'+t('Ожидаем готовности · ','Waiting for ready · ')+wait+'</small>':'')+
    '<div class="gc-line">'+cmd('start',s.restore?t('Продолжить','Continue'):t('Начать игру','New game'),'play','primary',missing||!enough||wait?'disabled':'')+
    (!s.restore?cmd('configure',t('Настроить','Configure'),'settings')+(room.playtest?'':cmd('unpick',t('Сменить игру','Change game'),'library')):'')+'</div></section>':''
   const poll=ballot(s,room,local)
   return top+'<div class="gc-layout"><div class="stack">'+requests(room)+cover+recap(s,room)+action+people(s,room,local)+
    (selected?rulesPanel(s.tableRules):'')+audience(s,room)+
    (!room&&selected?'<p>'+t('Ждём начала партии.','Waiting for the host.')+'</p>':'')+
    poll+'</div>'+
    (room&&!local?'<div class="stack gc-invites">'+invitation()+'</div>':'')+'</div>'
 }
 function setup({mode,tabs,nickname,group,names,groups,active,avatar,connection=''}){
   const chooser=groups.length?'<label class="field">'+t('Сохранённые компании','Saved groups')+'<select name="company"><option value="">'+t('Новая компания','New group')+'</option>'+groups.map((g,i)=>'<option value="'+i+'"'+(active===g.id?' selected':'')+'>'+esc(g.name)+' · '+g.names.length+'</option>').join('')+'</select></label>':''
   return '<div class="hero mini"><div class="stack"><h2>'+t('Вечер с друзьями','Game night')+'</h2><p>'+t('Одно приглашение на весь вечер.','One invitation for the whole evening.')+'</p></div>'+gameArt('town',{})+'</div>'+
    (tabs.length>1?seg('transport',tabs,mode):'')+
    '<form class="panel stack" id="gather">'+chooser+'<div class="fields">'+textField(t('Ваше имя','Your name'),'host',nickname)+textField(t('Компания','Group'),'group',group,40,false,t('Например, по субботам','Saturday friends'))+'</div>'+connection+
    (names.length?'<small>'+t('Участники · ','Players · ')+names.map(esc).join(', ')+'</small>':'')+
    avatar+submit(t('Создать комнату','Create room'))+'</form>'
 }
 function manage(room,s,bot,handover){
   const controls=room&&!room.local?'<div class="stack compact gc-manage"><div>'+admission(room)+(handover?cmd('handover',t('Передать ведение','Transfer hosting'),'crown'):'')+'</div>'+accessNote(room)+'</div>':''
   return requests(room)+controls+(room&&bot&&!s.standInDelay?s.offline.map(id=>cmd('replaceBot:'+id,t('Заменить ботом · ','Replace with bot · ')+esc(s.players.find(p=>p.id===id).name),'bot')).join(''):'')
 }
 return {lobby,setup,manage,audience,connection,presence,botFields,standInField,standInStatus,countDown}
}
