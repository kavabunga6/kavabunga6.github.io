'use strict'
// A same-origin, explicit opt-in surface. No contact with a club until opened.
// The club uses its own key, separate from the local passport and room tokens.
window.openClub=({t,esc,icon,read,store,gen,guardOverlay,server,packs,install,valid})=>{
 if(document.querySelector('#online-club'))return
 const dlg=document.createElement('dialog')
 dlg.id='online-club'
 dlg.setAttribute('aria-labelledby','oc-title')
 const title=t('Игровой клуб','Game club')
 const close=t('Закрыть','Close')
 const reload=t('Обновить','Refresh')
 const btn=(action,text,cls='',attrs='')=>'<button type="button" class="btn '+cls+'" data-oc="'+esc(action)+'" '+attrs+'>'+text+'</button>'
 const round=(act,label,glyph)=>btn(act,icon(glyph),'round','aria-label="'+label+'" title="'+label+'"')
 const small=s=>'<small>'+s+'</small>'
 const section=(label,content)=>'<section class="stack"><h3>'+label+'</h3>'+content+'</section>'
 const item=(heading,desc,acts='',cls='')=>'<article class="oc-row '+cls+'"><div class="stack compact"><strong>'+heading+'</strong>'+small(desc)+'</div>'+
  (acts?'<div class="oc-actions">'+acts+'</div>':'')+'</article>'
 const heading=(label,action='')=>'<div class="oc-heading"><h3>'+label+'</h3>'+action+'</div>'
 const input=(name,label,attrs='')=>'<label class="field">'+label+'<input autocomplete="off" name="'+name+'" required '+attrs+'></label>'
 const select=(name,label,rows)=>'<label class="field">'+label+'<select name="'+name+'">'+
  rows.map(([v,label])=>'<option value="'+esc(v)+'">'+esc(label)+'</option>').join('')+'</select></label>'
 const check=(name,label,required=false)=>'<label class="oc-check"><input type="checkbox" name="'+name+'" '+(required?'required':'')+'><span>'+label+'</span></label>'
 const form=(name,body,label)=>'<form class="stack oc-form" data-form="'+name+'">'+body+'<button class="btn primary" type="submit">'+label+'</button></form>'
 const tabs={tables:t('Столы','Tables'),tours:t('Турниры','Tournaments'),catalog:t('Игры','Games'),top:t('Рейтинг','Ranking'),profile:t('Профиль','Profile')}
 const games={draughts:t('Русские шашки','Russian draughts'),match:t('В масть','Suit or Rank')}
 const errors={
  offline:t('Клуб на этом сервере не включён.','The club is disabled on this server.'),
  rate:t('Слишком много запросов. Повторите через минуту.','Too many requests. Retry in a minute.'),
  origin:t('Откройте клуб на его основном сайте.','Open the club on its own website.'),
  name:t('Введите имя длиной до 24 знаков без скобок < и >.','Enter up to 24 characters without < or >.'),
  taken:t('Это имя уже занято. Выберите другое.','This name is taken. Please choose another.'),
  key:t('Ключ не подходит для этого клуба.','This key does not match a profile in this club.'),
  size:t('Для каталога нужна игра до 512 КБ.','Club games are limited to 512 KB.'),
  pack:t('Проверьте игру в редакторе и повторите публикацию.','Review the game in the editor and try publishing again.'),
  duplicate:t('Сначала снимите предыдущую публикацию с этим названием.','Remove the earlier publication with this title first.'),
  seat:t('Доступ закрыт. Обновите список столов.','Access is closed. Refresh the table list.'),
  stale:t('Позиция или состав участников изменились. Обновите данные.','The position or roster changed. Please refresh.'),
  move:t('Сейчас этот ход невозможен. Обновите стол.','That move is unavailable. Refresh the table.'),
  missing:t('Запись удалена. Обновите список.','This item is gone. Refresh the list.'),
  capacity:t('Достигнут лимит клуба. Закройте лишние столы или снимите старые публикации.','Club limit reached. Close unused tables or remove old publications.'),
  storage:t('Сервер не смог сохранить или прочитать данные. Проверьте стол перед повтором.','The server could not save or read data. Check your table before retrying.'),
  library:t('Не удалось установить игру. Проверьте свободное место и версию игры в разделе «Мои игры».','Could not install. Check your storage space and the version in My games.'),
  network:t('Нет связи с клубом. Обновите данные после подключения.','Connection lost. Refresh after reconnecting.')
 }
 const keyName='clubAccess'
 let key=read(keyName,''),lobby,tab='tables',game,setup=false,local={},busy=false,timer,task,notice='',confirmed=''
 if(!/^[a-f0-9]{64}$/.test(key))key=''
 dlg.innerHTML='<header><h2 id="oc-title">'+title+'</h2>'+round('refresh',reload,'clock')+round('close',close,'close')+'</header>'+
  '<div class="oc-scroll"><nav aria-label="'+title+'"></nav><div class="oc-status" role="status"></div><div class="oc-body stack" tabindex="-1"></div></div>'
 const $=s=>dlg.querySelector(s)
 const body=$('.oc-body'),status=$('.oc-status'),nav=$('nav'),scroller=$('.oc-scroll')
 const onSite=!!server&&server===location.origin
 function message(text='',error=false){
  status.textContent=text
  status.classList.toggle('oc-error',error)
  if(text)status.scrollIntoView({block:'nearest'})
 }
 function saveKey(value){
  key=value
  if(!store(keyName,value))notice=t('Скопируйте ключ в профиле. Устройство не смогло его сохранить.','Copy the key from your profile. This device could not save it.')
 }
 function unavailable(){
  const url=server?server+'/#/rooms':''
  return '<h3>'+t('Откройте онлайн-сервер «Круга»','Open the Table Circle online server')+'</h3><p>'+
   t('Клуб работает на сайте организатора. Откройте «Мои комнаты» и выберите «Игровой клуб». Профиль и партии привязаны к этому сайту.',
     'The club runs on the organiser’s site. Go to My rooms and choose Game club. Profiles and games belong to that site.')+'</p>'+
   (!onSite&&url?'<a class="btn primary" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(server)+'</a>':'')+
   small(t('Для локальной проверки запустите npm run online и откройте http://localhost:8788.','For local testing, run npm run online and open http://localhost:8788.'))
 }
 const person=s=>'<bdi>'+esc(s||t('Удалённый профиль','Deleted profile'))+'</bdi>'
 const line=r=>r.names.map(person).join(' · ')
 const rating=r=>r.rated?t('Рейтинговая','Ranked'):t('Без рейтинга','Casual')
 const spectators=r=>r.watch?t('Со зрителями','Spectators allowed'):t('Без зрителей','No spectators')
 const label=r=>r.result===-1?t('Ничья','Draw'):r.result!==null?t('Победитель · ','Winner · ')+person(r.names[r.result]):
  r.turn===null?t('Ждём соперника','Waiting for an opponent'):r.turn===r.seat?t('Ваш ход','Your turn'):t('Ходит ','To play · ')+person(r.names[r.turn])
 const joinTitle=t('Занять место','Join')
 const guest=()=>btn('profile',t('Войти','Sign in'))
 const cancel=()=>btn('cancel',t('Отмена','Cancel'))
 const confirm=(act,text)=>confirmed===act?cancel()+btn('yes:'+act,t('Подтвердить','Confirm'),'danger'):btn('ask:'+act,text,'danger')
 function tableRow(r){
  const mine=r.seat>=0,open=r.turn===null&&r.result===null,move=mine&&r.turn===r.seat
  const details=[line(r),rating(r),spectators(r)]
  if(r.tour)details.push(t('Турнир','Tournament'))
  const action=open?mine?confirm('leave:'+r.id,t('Снять стол','Cancel table')):lobby.me?btn('join:'+r.id,joinTitle,'primary'):guest():
   btn('table:'+r.id,mine?t('Открыть','Open'):t('Смотреть','Watch'),move?'primary':'')
  return item(games[r.game]+' · '+label(r),details.join(' · '),action,move?'oc-turn':'')
 }
 function tables(){
  const mine=lobby.tables.filter(r=>r.seat>=0)
  const active=mine.filter(r=>r.result===null).sort((a,b)=>Number(b.turn===b.seat)-Number(a.turn===a.seat))
  const history=mine.filter(r=>r.result!==null)
  const open=lobby.tables.filter(r=>r.seat<0&&r.turn===null)
  const watch=lobby.tables.filter(r=>r.seat<0&&r.turn!==null)
  return heading(t('Партии по ходам','Turn-based games'),btn(lobby.me?'setup':'profile',lobby.me?t('Создать стол','Create table'):t('Войти в клуб','Sign in'),'primary'))+
   small(t('Сделайте ход и возвращайтесь, когда удобно. Клуб сохраняет позицию после каждого хода.',
    'Take a turn and return when convenient. The club saves every move.'))+
   (active.length?section(t('Мои столы','My tables'),active.map(tableRow).join('')):'')+
   section(t('Свободное место','Open seat'),open.map(tableRow).join('')||small(t('Пока нет свободных мест.','No seats available yet.')))+
   (watch.length?section(t('Сейчас играют','In progress'),watch.map(tableRow).join('')):'')+
   (lobby.live?.length?section(t('Трансляции из комнат','Live broadcasts'),lobby.live.map(r=>
    item(games[r.game],t('В эфире · ','Live · ')+r.count+t(' игроков',' players'),btn('live:'+r.id,t('Смотреть','Watch')))).join('')):'')+
   (history.length?'<details><summary>'+t('Завершённые партии','Finished games')+' · '+history.length+'</summary><div class="stack">'+history.map(tableRow).join('')+'</div></details>':'')
 }
 function newTable(){
  const tour=tab==='tours'
  return heading(tour?t('Новый турнир','New tournament'):t('Новый стол','New table'),btn('back',t('Назад','Back')))+
   form('open','<div class="oc-pair">'+select('game',t('Игра','Game'),Object.entries(games))+
    select('watch',t('Зрители','Spectators'),[['no',t('Закрыто','Closed')],['yes',t('Разрешить','Allow')]])+'</div>'+
    (tour?'':check('rated',t('Учитывать результат в рейтинге','Count the result toward ratings')))+
    small(tour?t('Все четыре участника сыграют друг с другом. Результаты влияют на рейтинг. Доступ зрителей действует весь турнир.',
      'All four entrants play each other. Results affect ratings. Spectator access applies to the whole tournament.'):
     t('Любой участник клуба сможет занять второе место. Зрители видят только открытые карты или доску.','Any club member can take the second seat. Spectators see the board or face-up cards only.')),
    tour?t('Открыть запись','Open registration'):t('Открыть стол для всех','List public table'))
 }
 function tours(){
  const cards=lobby.tours.map(r=>{
   const state=r.done?t('Завершён','Finished'):r.started?t('Идёт игра','In progress'):r.scores.length+' / 4'
   const gamesHere=lobby.tables.filter(g=>g.tour===r.id)
   const action=r.started?'':r.seat<0?lobby.me?btn('joinTour:'+r.id,joinTitle,'primary'):guest():
    confirm('leave:'+r.id,r.owner?t('Отменить турнир','Cancel tournament'):t('Выйти','Leave'))
   return '<section class="oc-box stack">'+heading(games[r.game]+' · '+state,action)+small(spectators(r)+' · '+t('Организатор','Host')+' · '+person(r.scores.find(s=>!s.seat).name))+
    r.scores.map(s=>'<div class="oc-score"><span>'+(r.done&&s.points===r.scores[0].points?icon('flag'):'')+person(s.name)+'</span><strong>'+
     (r.started?s.points+t(' очк. · ',' pts · ')+s.played+' / 3':'')+'</strong></div>').join('')+
    (gamesHere.length?'<details><summary>'+t('Доступные партии','Available games')+' · '+gamesHere.length+'</summary><div class="stack">'+gamesHere.map(tableRow).join('')+'</div></details>':'')+'</section>'
  })
  return heading(t('Круговой турнир','Round robin'),btn(lobby.me?'setup':'profile',lobby.me?t('Создать турнир','New tournament'):t('Войти','Sign in'),'primary'))+
   small(t('После записи четвёртого участника откроются шесть рейтинговых партий. Победа приносит 1 очко, ничья — ½. При равенстве очков место делится.',
    'The fourth entry starts six ranked games. A win is worth 1 point, a draw ½. Tied players share a place.'))+
   (cards.join('')||small(t('Пока нет турниров.','No tournaments yet.')))
 }
 function catalog(){
  const list=packs().map((p,i)=>[i,p.title]).filter(([i,title])=>typeof title==='string'&&valid(packs()[i]))
  const submit=!lobby.me?guest():list.length?form('publish',
   select('pack',t('Выберите игру из раздела «Мои игры»','Choose a game from My games'),list)+small(t('Весь файл до 512 КБ, включая роли и развязки, станет доступен для скачивания. Локальная подпись автора удаляется.',
    'The entire game file up to 512 KB, including hidden roles and endings, will be downloadable. Local author metadata is removed.'))+
   check('consent',t('У меня есть право поделиться игрой. В файле нет личных данных.','I can share this game. The file contains no personal data.'),true),
   t('Опубликовать','Publish')):small(t('Сначала создайте или импортируйте игру.','Create or import a game first.'))
  return heading(t('Игры сообщества','Community games'))+small(t('Добавьте игру в «Мои игры», чтобы играть в комнате или на этом устройстве.','Add a game to My games to play in a room or on this device.'))+
   '<details><summary>'+t('Поделиться игрой','Share a game')+'</summary>'+submit+'</details>'+
   (lobby.catalog.map(p=>item(esc(p.title),person(p.author)+' · '+p.min+'–'+p.max+t(' игроков',' players'),
    btn('get:'+p.id,t('В «Мои игры»','Add to My games'))+(p.mine?confirm('remove:'+p.id,t('Снять','Unlist')):''))).join('')||
    small(t('Ещё нет опубликованных игр.','No games published yet.')))
 }
 function top(){
  return small(t('Стартовый рейтинг Эло — 1200 в каждой игре. Учитываются рейтинговые партии и турниры, включая сдачу. Показаны первые 50 игроков.',
   'Elo starts at 1200 per game. Ranked games and tournaments count, including resignations. Top 50 players shown.'))+
   Object.entries(lobby.top).map(([k,rows])=>section(games[k],rows.map((r,i)=>item((i+1)+'. '+person(r.name),
    t('Партий','Played')+' · '+r.played+' · '+t('Побед','Wins')+' · '+r.wins,'<strong>'+r.elo+'</strong>',r.name===lobby.me?.name?'oc-turn':'')).join('')||
    small(t('Пока нет результатов.','No results yet.')))).join('')
 }
 function profile(){
  if(!lobby.me)return heading(t('Профиль клуба','Club profile'))+small(t('Профиль нужен только для игры и публикации. Этот сервер хранит псевдоним, партии и результаты. Другие увидят псевдоним, рейтинг, состав столов и турнирные очки.','A profile is needed to play or publish. This server stores your alias, games and results. Others see your alias, rating, table rosters and tournament scores.'))+
   form('create',input('name',t('Псевдоним','Alias'),'maxlength="24"')+check('accept',t('Сохранить профиль на сервере и ключ на этом устройстве','Save the profile on this server and the key on this device'),true),t('Создать профиль','Create profile'))+
   section(t('Уже есть профиль?','Already a member?'),form('login',input('key',t('Секретный ключ','Secret key'),'type="password" maxlength="64" pattern="[0-9a-f]{64}"'),t('Войти по ключу','Sign in with key')))
  return heading(person(lobby.me.name),confirm('logout',t('Выйти','Sign out')))+
   small(t('Ключ даёт полный доступ. Сохраните его перед выходом, чтобы войти с другого устройства. Восстановить потерянный ключ нельзя.',
    'This key grants full access. Save it before signing out to use another device. Lost keys cannot be recovered.'))+
   '<div class="oc-key"><input type="password" autocomplete="off" readonly aria-label="'+t('Секретный ключ','Secret key')+'" value="'+esc(key)+'">'+
   btn('reveal',t('Показать','Show'))+btn('copy',t('Копировать','Copy'))+'</div>'+
   Object.entries(games).map(([k,name])=>item(name,t('Рейтинговых партий','Ranked games')+' · '+lobby.me[k].played,'<strong>'+lobby.me[k].elo+'</strong>')).join('')+
   '<details><summary>'+t('Удаление профиля','Delete profile')+'</summary><div class="stack">'+small(t('Псевдоним, ключ и публикации будут удалены. Активные партии закончатся сдачей, результаты останутся без вашего имени.',
    'This removes your alias, access key and publications. Active games end in resignation. Results remain without your name.'))+'<div class="oc-actions">'+confirm('erase',t('Удалить профиль','Delete profile'))+'</div></div></details>'
 }
 function board(){
  const r=game,viewer=r.seat<0
  const players=r.names.map((name,i)=>({name:name||t('Удалённый профиль','Deleted profile'),id:'p'+i}))
  const ui={id:viewer?null:'p'+r.seat,t,esc,icon,players,local,sharedTV:viewer,
   data:obj=>'data-act="'+esc(JSON.stringify(obj))+'"'}
  const surface=Games[r.game].render(r.board,ui)
  const names=r.game==='match'?players.map((p,i)=>person(p.name)+' · '+r.board.counts[i]).join(' / '):line(r)
  return heading(games[r.game],btn('back',t('К списку','Back')))+
   '<div class="oc-banner stack compact"><strong>'+label(r)+(r.resigned?t(' · сдача',' · resignation'):'')+'</strong>'+
   small(names+' · '+(r.live?t('В эфире','Live'):rating(r))+' · '+(viewer?t('Вы зритель','Spectating'):spectators(r)))+'</div>'+
   '<div class="oc-play'+(viewer?' oc-viewer':'')+'">'+surface+'</div>'+
   '<div class="oc-actions">'+(r.owner&&r.watch&&!r.tour?btn('hide',t('Закрыть для зрителей','Disable spectators')):'')+
   (!viewer&&r.result===null?confirm('concede',t('Сдаться','Resign')):'')+'</div>'
 }
 function render(reset=false){
  const focus=document.activeElement,wasInside=body.contains(focus)||nav.contains(focus)
  const opened=reset?[]:[...body.querySelectorAll('details')].map(e=>e.open)
  const hasLobby=!!lobby&&!game&&!setup
  const turns=lobby?.tables.filter(r=>r.seat>=0&&r.seat===r.turn).length
  const navHTML=hasLobby?Object.entries(tabs).map(([k,label])=>btn(k,label+(k==='tables'&&turns?' · '+turns:''),'','aria-pressed="'+(k===tab)+'"')).join(''):''
  if(nav.innerHTML!==navHTML)nav.innerHTML=navHTML
  nav.hidden=!hasLobby
  const views={tables,tours,catalog,top,profile}
  body.innerHTML=!lobby?unavailable():game?board():setup?newTable():views[tab]()
  if(!reset)body.querySelectorAll('details').forEach((el,i)=>el.open=!!opened[i])
  if(wasInside){
   const b=[...dlg.querySelectorAll('button')].find(el=>
    !el.disabled&&(focus.dataset.oc&&focus.dataset.oc===el.dataset.oc||
    focus.dataset.local&&focus.dataset.local===el.dataset.local&&focus.dataset.value===el.dataset.value||
    focus.dataset.square&&focus.dataset.square===el.dataset.square))
   ;(b||body).focus({preventScroll:true})
  }
  if(reset)scroller.scrollTop=0
  message(notice)
  notice=''
 }
 async function api(op,args={},token=key){
  const controller=task=new AbortController()
  const timeout=setTimeout(()=>controller.abort(),12000)
  try{
   const res=await fetch('/api/club/'+op,{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',referrerPolicy:'no-referrer',
    headers:{'Content-Type':'application/json',...(token?{Authorization:'Bearer '+token}:{})},body:JSON.stringify(args),signal:controller.signal})
   const data=await GameData.response(res,1024*1024)
   if(!res.ok)throw Error(data.error||'network')
   if(!dlg.open)throw Error('closed')
   return data
  }finally{clearTimeout(timeout)}
 }
 function schedule(){
  clearTimeout(timer)
  if(!dlg.open||!lobby||setup||confirmed||game&&game.result!==null||!game&&!['tables','tours'].includes(tab))return
  timer=setTimeout(()=>{
   if(document.hidden||busy||body.querySelector('details[open]')&&!game)return schedule()
   run('poll')
  },game?4500:12000)
 }
 function update(data){
  game=null;setup=false;local={};lobby=data
 }
 async function live(id){
  const data=await api('live',{id},'')
  const names=Array.from({length:data.count},(_,i)=>t('Игрок ','Player ')+(i+1))
  return {...data,live:true,names,seat:-1,result:null,turn:data.board.turn}
 }
 async function run(act,values={}){
  if(act==='close')return dlg.close()
  if(busy)return
  if(!onSite)return render()
  if(act==='copy'||act==='reveal'){
   const field=$('.oc-key input')
   if(act==='reveal'){
    field.type=field.type==='text'?'password':'text'
    $('[data-oc="reveal"]').textContent=field.type==='text'?t('Скрыть','Hide'):t('Показать','Show')
   }else{
    try{await navigator.clipboard.writeText(key);message(t('Ключ скопирован','Key copied'))}
    catch{field.type='text';field.select();message(t('Скопируйте выделенный ключ.','Copy the selected key.'))}
   }
   return
  }
  clearTimeout(timer)
  let reset=false
  if(act.startsWith('yes:')){
   if(confirmed!==act.slice(4))return
   act=confirmed
  }
  confirmed=''
  const [op,id]=act.split(':')
  busy=true
  dlg.setAttribute('aria-busy','true')
  try{
   if(op==='ask')confirmed=act.slice(4)
   else if(op==='cancel')confirmed=''
   else if(Object.hasOwn(tabs,op)){tab=op;setup=false;reset=true}
   else if(op==='setup'){setup=true;reset=true}
   else if(op==='back'){
    if(game)update(await api('lobby'))
    setup=false;reset=true
   }else if(op==='poll'||op==='refresh'){
    const next=game?.live?await live(game.id):game?await api('table',{id:game.id}):await api('lobby')
    if(op==='poll'&&JSON.stringify(game||lobby)===JSON.stringify(next))return
    if(game){if(game.rev!==next.rev)local={};game=next}
    else update(next)
   }else if(op==='login'||op==='create'){
    const token=op==='create'?gen()+gen():values.key.trim()
    update(await api(op==='create'?'create':'lobby',op==='create'?{name:values.name}:{},token))
    saveKey(token)
    tab=op==='create'?'profile':'tables'
    reset=true
   }else if(op==='logout'||op==='erase'){
    const next=op==='erase'?await api('erase'):await api('lobby',{},'')
    saveKey('')
    update(next);tab='profile';reset=true
   }else if(op==='open'){
    update(await api('open',{game:values.game,watch:values.watch==='yes',tournament:tab==='tours',rated:!!values.rated}))
    reset=true
   }else if(op==='table'||op==='join'||op==='live'){
    game=op==='live'?await live(id):await api(op,{id})
    local={};reset=true
   }else if(op==='joinTour'||op==='leave'||op==='remove'){
    update(await api(op==='joinTour'?'join':op,{id}))
   }else if(op==='hide'||op==='move'||op==='concede'){
    game=await api(op==='hide'?'watch':op,{id:game.id,rev:game.rev,...(op==='hide'?{watch:false}:op==='move'?{action:values}:{})})
    local={}
   }else if(op==='publish'){
    const {meta,...pack}=packs()[Number(values.pack)]
    update(await api('publish',{pack}))
    notice=t('Игра опубликована.','Game published.')
    reset=true
   }else if(op==='get'){
    const {pack}=await api('get',{id})
    if(!valid(pack)||pack.meta!==undefined||!await install(pack))throw Error('library')
    notice=t('Игра добавлена в «Мои игры».','Added to My games.')
   }
   render(reset)
  }catch(e){
   if(!dlg.open)return
   if(e.message==='key'&&key&&op!=='login'){
    saveKey('')
    try{update(await api('lobby'));tab='profile';render(true)}catch{dlg.close();return}
   }else if(game&&['seat','missing'].includes(e.message)){
    game=null;local={}
    try{update(await api('lobby'));render(true)}catch{dlg.close();return}
   }else if(!lobby)render()
   message(Object.hasOwn(errors,e.message)?errors[e.message]:errors.network,true)
  }finally{
   busy=false
   dlg.removeAttribute('aria-busy')
   schedule()
  }
 }
 dlg.addEventListener('keydown',e=>e.stopPropagation())
 dlg.addEventListener('click',e=>{
  const b=e.target.closest('button')
  if(!b)return
  if(b.dataset.oc)return run(b.dataset.oc)
  if(!game||busy||b.disabled)return
  if(b.dataset.local){
   local[b.dataset.local]=b.dataset.value
   render()
  }else if(b.dataset.act)run('move',JSON.parse(b.dataset.act))
 })
 dlg.addEventListener('submit',e=>{
  e.preventDefault()
  run(e.target.dataset.form,Object.fromEntries(new FormData(e.target)))
 })
 const changed=e=>{if(e.key===null||e.key==='circle.'+keyName)dlg.close()}
 window.addEventListener('storage',changed)
 dlg.onclose=()=>{
  clearTimeout(timer)
  task?.abort()
  window.removeEventListener('storage',changed)
  dlg.remove()
 }
 document.body.append(dlg)
 dlg.showModal()
 guardOverlay(dlg)
 if(!onSite){$('[data-oc="refresh"]').hidden=true;render()}
 else {message(t('Загружаем клуб…','Loading club…'));run('refresh')}
}
