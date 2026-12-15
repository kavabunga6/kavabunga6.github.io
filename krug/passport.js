'use strict'
// A local player card. Its public ID is independent from all transport/seat keys.
window.createPassport=function createPassport({t,esc,icon,read,store,prefs,show,downloadJSON,announce,refresh,canImport=()=>true}){
 const key='passport'
 const randomId=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('')
 const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 const publicId=x=>typeof x==='string'&&/^[a-f0-9]{32}$/.test(x)
 const matchId=x=>typeof x==='string'&&/^[a-f0-9]{32}(?:-\d{1,16})?$/.test(x)
 const slug=x=>typeof x==='string'&&/^[a-z0-9_-]{1,64}$/.test(x)&&!Object.hasOwn(Object.prototype,x)&&x!=='prototype'
 const awardId=x=>typeof x==='string'&&/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(x)&&!Object.hasOwn(Object.prototype,x)&&!['prototype','toJSON'].includes(x)
 const time=x=>Number.isSafeInteger(x)&&x>=0&&x<=8640000000000000
 const text=(x,n,empty=false)=>typeof x==='string'&&x.length<=n&&(empty||x.trim().length>0)&&!/[\x00-\x1f\x7f]/.test(x)
 const check=ok=>{if(!ok)throw new Error('profile')}
 const list=(items,max,map,identity)=>{
  check(Array.isArray(items)&&items.length<=max)
  const rows=items.map(map)
  if(identity)check(new Set(rows.map(identity)).size===rows.length)
  return rows
 }
 const awardKey=a=>a.gameId+':'+a.id
 const results=['win','loss','draw','end']
 // Project only bounded public properties from a host. Never persist an incoming
 // packet, arbitrary game state or an entire settings object.
 function summary(row){
  check(record(row)&&matchId(row.uid)&&time(row.at)&&text(row.title,128)&&slug(row.gameId)&&results.includes(row.result))
  const {uid,at,title,result,gameId}=row
  return {uid,at,title,result,gameId}
 }
 function medal(a){
  check(record(a)&&awardId(a.id)&&text(a.title,64)&&!/[<>]/.test(a.title)&&time(a.at)&&slug(a.gameId)&&text(a.gameTitle,128))
  const {id,title,gameId,gameTitle,at}=a
  return {id,title,gameId,gameTitle,at,...(matchId(a.uid)?{uid:a.uid}:{})}
 }
 function profile(data){
  check(data?.version===1&&publicId(data.id)&&publicId(data.authorId)&&data.id!==data.authorId)
  return {version:1,id:data.id,authorId:data.authorId,history:list(data.history,4096,summary,r=>r.uid),awards:list(data.awards,4096,medal,awardKey)}
 }
 function initial(){
  const data=read(key)
  if(data)try{
   const saved=profile(data.authorId?data:{...data,authorId:randomId()})
   if(!data.authorId)store(key,saved)
   return saved
  }catch{}
  const created={version:1,id:randomId(),authorId:randomId(),history:[],awards:[]}
  if(!data)store(key,created)
  return created
 }
 let card=initial()
 const id=()=>card.id
 const storageIssue=()=>t('Не удалось сохранить профиль. Освободите место на устройстве.','Could not save your profile. Free up some space on this device.')
 let pending=false
 function receive(packet){
  let row,awards
  try{
   check(record(packet))
   const progress=packet.result==='progress'
   row=summary(progress?{...packet,result:'end'}:packet)
   awards=list(packet.awards,32,a=>medal({id:a.id,title:a.title,gameId:row.gameId,gameTitle:row.title,at:row.at,uid:row.uid}),awardKey)
   if(progress||card.history.some(r=>r.uid===row.uid))row=null
  }catch{return false}
  awards=awards.filter(a=>!card.awards.some(old=>awardKey(old)===awardKey(a)))
  if(!row&&!awards.length)return false
  const next={...card,history:row?[row,...card.history]:card.history,awards:[...awards,...card.awards]}
  const full=next.history.length>4096||next.awards.length>4096
  if(full||!store(key,next)){
   if(!pending){
    pending=true
    setTimeout(()=>show(full?t('Достигнут лимит профиля. Новые записи не сохранены.','Profile limit reached. New entries were not saved.'):storageIssue()),0)
    setTimeout(()=>{pending=false},5000)
   }
   return false
  }
  card=next
  if(awards.length&&announce)announce(awards)
  else if(awards.length){
   const msg=awards.length===1?t('Достижение получено · ','Achievement unlocked · ')+awards[0].title:
     t('Новых достижений · ','New achievements · ')+awards.length
   setTimeout(()=>{if(!document.querySelector('#story-finale[open]'))show(msg)},0)
  }
  return true
 }
 // Hosting history is separate from results delivered to an individual.
 // "room" here is a local evening ID for grouping games, never a join code.
 function evenings(data){
  check(data?.version===1)
  const id=x=>typeof x==='string'&&/^[a-f0-9]{20,32}$/.test(x)
  const groups=list(data.groups,2048,g=>{
   check(record(g)&&id(g.id)&&text(g.name,64))
   const names=list(g.names,12,x=>{check(text(x,24));return x},x=>x)
   check(names.length)
   return {id:g.id,name:g.name,names}
  },g=>g.id)
  const rows=list(data.results,300,r=>{
   check(record(r)&&matchId(r.uid)&&(id(r.room)||matchId(r.room))&&(!r.group||id(r.group))&&text(r.name,64,true))
   check(time(r.at)&&(r.duration===null||time(r.duration))&&['win','end','bust','draw'].includes(r.result))
   check(typeof r.game==='string'&&Object.hasOwn(window.Games,r.game)&&text(r.title,100,true)&&text(r.cover,48,true))
   const people=list(r.people,12,p=>{
    check(record(p)&&text(p.name,24)&&typeof p.bot==='boolean'&&(p.profileId===undefined||publicId(p.profileId)))
    return {name:p.name,bot:p.bot,...(p.profileId?{profileId:p.profileId}:{})}
   })
   check(people.length)
   const won=list(r.won,people.length,x=>{check(Number.isInteger(x)&&x>=0&&x<people.length);return x},x=>x)
   const {uid,room,group,name,at,duration,game,title,cover,result}=r
   return {uid,room,group:group||'',name,at,duration,game,title,cover,result,people,won}
  },r=>r.uid)
  return {version:1,groups,results:rows}
 }
 function backup(raw){
  check(record(raw)&&raw.version===1&&text(raw.name,24,true)&&Number.isInteger(raw.avatar)&&raw.avatar>=0&&raw.avatar<6)
  check(record(raw.ratings))
  const catalogFavorites=list(raw.catalogFavorites,4096,x=>{check(slug(x));return x},x=>x)
  const ratings=Object.fromEntries(list(Object.entries(raw.ratings),4096,([k,v])=>{
   check(slug(k)&&Number.isInteger(v)&&v>=1&&v<=5)
   return [k,v]
  }))
  return {version:1,name:raw.name,avatar:raw.avatar,passport:profile(raw.passport),catalogFavorites,ratings,evenings:evenings(raw.evenings)}
 }
 const current=()=>backup({version:1,name:prefs.name||'',avatar:prefs.avatar??0,passport:card,
    catalogFavorites:read('catalogFavorites',[]),ratings:read('ratings',{}),evenings:read('evenings',{version:1,groups:[],results:[]})})
 function restore(data){
  const nextPrefs={...prefs,name:data.name,avatar:data.avatar}
  const writes={prefs:nextPrefs,ratings:data.ratings,catalogFavorites:data.catalogFavorites,evenings:data.evenings,passport:data.passport}
  // Make shrinking writes first to avoid transient quota exhaustion. Roll back
  // earlier writes on failure and leave the in-memory player untouched.
  const undo=[]
  try{
   const changes=Object.entries(writes).map(([k,value])=>{
    const before=localStorage.getItem('circle.'+k)
    return {k,value,before,delta:JSON.stringify(value).length-(before?.length||0)}
   }).sort((a,b)=>a.delta-b.delta)
   for(const change of changes){
    if(!store(change.k,change.value))throw Error('quota')
    undo.push(change)
   }
  }catch{
   for(const {k,before} of undo.reverse())try{
    if(before===null)localStorage.removeItem('circle.'+k)
    else localStorage.setItem('circle.'+k,before)
   }catch{}
   return false
  }
  card=data.passport
  Object.assign(prefs,nextPrefs)
  return true
 }
 const button=(key,label,glyph='',style='',attrs='')=>'<button type="button" class="btn '+style+'" data-passport="'+key+'" '+attrs+'>'+(glyph?icon(glyph):'')+label+'</button>'
 const date=at=>esc(new Date(at).toLocaleDateString(t('ru-RU','en-GB'),{year:'numeric',month:'short',day:'numeric'}))
 const nameOf=name=>esc(name||t('Игрок 1','Player 1'))
 function identity(data,name,avatar){
  const metric=(label,n)=>'<div><strong>'+n+'</strong><span>'+label+'</span></div>'
  return '<div class="pp-card"><div class="pp-person">'+PlaySurface.avatar({id:'p0',avatar})+
     '<div><bdi>'+nameOf(name)+'</bdi><small>ID&nbsp;<bdi dir="ltr">'+data.id.slice(0,16)+'<wbr>'+data.id.slice(16)+'</bdi></small></div></div>'+
     '<div class="pp-stats">'+metric(t('Партий','Games'),data.history.length)+metric(t('Побед','Wins'),data.history.filter(x=>x.result==='win').length)+metric(t('Наград','Awards'),data.awards.length)+'</div></div>'
 }
 function feed(tab,take){
  const awards=tab==='awards',items=awards?card.awards:card.history
  const label={win:t('Победа','Win'),loss:t('Поражение','Loss'),draw:t('Ничья','Draw'),end:t('Завершено','Finished')}
  return '<div class="pp-switch" role="group" aria-label="'+t('Раздел профиля','Profile section')+'">'+
   button('awards',t('Достижения','Achievements'),'spark','','aria-pressed="'+awards+'"')+
   button('history',t('Партии','Games'),'clock','','aria-pressed="'+!awards+'"')+'</div>'+
   (items.length?'<ul class="pp-feed">'+items.slice(0,take).map(x=>{
    const won=awards||x.result==='win'
    const game=builtInTitle(x.gameId,awards?x.gameTitle:x.title)
    return '<li><span class="pp-medal'+(won?' pp-gold':'')+'">'+icon(won?'crown':'dice')+'</span><div><bdi>'+esc(awards?x.title:game)+'</bdi>'+
       '<small>'+(awards?'<bdi>'+esc(game)+'</bdi>':label[x.result])+' · '+date(x.at)+'</small></div></li>'
   }).join('')+'</ul>'+(items.length>take?button('more',t('Показать ещё','Show more'),'plus'):''):
   '<div class="pp-empty"><b>'+(awards?t('Пока нет достижений','No achievements yet'):t('Пока нет завершённых партий','No completed games yet'))+
    '</b><small>'+(awards?t('В играх с достижениями награды открываются за победу или переход к определённому шагу.','In games with achievements, win or reach a particular step to unlock one.'):
    t('После игры здесь появятся ваш результат и дата партии.','Finish a game to see your result and the date here.'))+'</small></div>')
 }
 const hint=()=>t('Имя, аватар, ID, награды, результаты, компании, избранное и оценки. Игры и сохранения переносятся отдельно.',
  'Includes your name, avatar, ID, achievements, results, groups, favourites and ratings. Transfer games and saves separately.')
 const inGame=()=>t('Чтобы заменить профиль, сначала выйдите из комнаты.','Leave the room before replacing your profile.')
 function message(error){
  if(error?.code==='unsupported')return t('Для переноса откройте приложение или сайт по HTTPS.','Use the app or an HTTPS site to transfer a profile.')
  if(error?.code==='size')return t('Файл профиля слишком большой.','The profile file is too large.')
  if(error?.code==='password')return t('Введите пароль от 8 до 128 символов.','Enter a password with 8 to 128 characters.')
  if(error?.code==='unlock')return t('Неверный пароль или файл повреждён.','The password is incorrect or the file is damaged.')
  return t('Проверьте данные профиля и формат файла.','Check the profile data and file format.')
 }
 function open(){
  if(document.getElementById('passport-dialog'))return
  const d=document.createElement('dialog')
  d.id='passport-dialog'
  d.setAttribute('aria-labelledby','pp-heading')
  const find=q=>d.querySelector(q)
  const focus=k=>find('[data-passport="'+k+'"]')?.focus({preventScroll:true})
  const msg=(value,ok=false)=>{
   const el=find('.pp-status')
   el.classList.toggle('pp-ok',ok)
   el.textContent=value
   if(value)el.scrollIntoView({block:'nearest',behavior:'instant'})
  }
  let tab='awards',take=5,loaded=null,busy=false
  const close=t('Закрыть','Close')
  function render(title,content){
   d.innerHTML='<div class="pp-content"><header><h2 id="pp-heading">'+title+'</h2>'+
    button('close','','close','round','autofocus aria-label="'+close+'"')+'</header>'+
    content+'<div role="status" class="pp-status"></div></div>'
   d.scrollTop=0
  }
  function home(returnFocus){
   loaded=null
   render(t('Мой профиль','My profile'),identity(card,prefs.name,prefs.avatar)+
    '<div class="pp-list">'+feed(tab,take)+'</div>'+
    '<div class="pp-actions">'+button('export',t('Экспорт','Export'),'down')+button('import',t('Импорт','Import'),'upload')+'</div>')
   if(returnFocus)focus(returnFocus)
  }
  function transfer(writing){
   if(!GameArchive.supported())return msg(message({code:'unsupported'}))
   if(!writing&&!canImport())return msg(inGame())
   const pass=t('Пароль файла','File password')
   render(writing?t('Экспорт профиля','Export profile'):t('Импорт профиля','Import profile'),
    '<small>'+hint()+'</small><form class="stack" id="pp-form" data-action="'+(writing?'save':'load')+'" novalidate>'+
    (writing?'':'<div class="field"><label class="btn pp-file">'+icon('folder')+t('Выбрать файл','Choose file')+
       '<input type="file" id="pp-file" accept=".json,application/json" aria-describedby="pp-file-name"></label><small id="pp-file-name">'+t('Выберите файл .krug-profile.json','Select a .krug-profile.json file')+'</small></div>')+
    '<div class="field"><label for="pp-password">'+pass+'</label><input id="pp-password" type="password" maxlength="256" autocomplete="'+(writing?'new-password':'off')+'" aria-describedby="pp-pass-note" required>'+
    '<small id="pp-pass-note">'+t('От 8 до 128 символов. Пароль восстановить нельзя.','8–128 characters. Lost passwords cannot be recovered.')+'</small></div>'+
    (writing?'<label class="field">'+t('Повторите пароль','Confirm password')+'<input type="password" id="pp-repeat" maxlength="256" autocomplete="new-password" required></label>':'')+
    '<div class="pp-actions">'+button('back',t('Назад','Back'),'back')+'<button type="submit" class="btn primary">'+icon(writing?'down':'lock')+
    (writing?t('Скачать','Download'):t('Открыть','Open'))+'</button></div></form>')
   find(writing?'#pp-password':'#pp-file').focus()
  }
  function preview(data){
   loaded=data
   render(t('Заменить профиль?','Replace your profile?'),identity(data.passport,data.name,data.avatar)+
     '<p>'+t('Текущий профиль, результаты, компании, избранное и оценки на этом устройстве будут заменены данными из файла. Игры и сохранения останутся.',
      'This file will replace your current profile, results, groups, favourites and ratings on this device. Games and saved games will stay.')+'</p>'+
      '<div class="pp-actions">'+button('cancel',t('Отмена','Cancel'))+button('replace',t('Заменить','Replace'),'','danger')+'</div>')
   focus('cancel')
  }
  d.addEventListener('change',e=>{
   if(e.target.id==='pp-file')find('#pp-file-name').textContent=e.target.files[0]?.name||t('Выберите файл .krug-profile.json','Select a .krug-profile.json file')
  })
  d.addEventListener('input',()=>msg(''))
  d.addEventListener('click',e=>{
   const action=e.target.closest('[data-passport]')?.dataset.passport
   if(!action)return
   if(action==='close')return d.close()
   if(busy)return
   if(action==='back'||action==='cancel')return home(loaded||find('form')?.dataset.action==='load'?'import':'export')
   if(action==='export'||action==='import')return transfer(action==='export')
   if(action==='replace'&&loaded){
    if(!canImport())return msg(inGame())
    if(!restore(loaded))return msg(storageIssue())
    refresh()
    d.close()
    show(t('Профиль восстановлен.','Profile restored.'))
    return
   }
   if(action==='awards'||action==='history'||action==='more'){
    if(action==='more')take+=10
    else{tab=action;take=5}
    find('.pp-list').innerHTML=feed(tab,take)
    focus(find('[data-passport="'+action+'"]')?action:tab)
    msg('')
   }
  })
  d.addEventListener('submit',async e=>{
   e.preventDefault()
   if(busy)return
   const form=e.target,writing=form.dataset.action==='save'
   const password=find('#pp-password').value
   const file=find('#pp-file')?.files[0]
   if(!writing&&!file)return msg(t('Сначала выберите файл профиля.','Choose a profile file first.'))
   if(file?.size>GameArchive.maxBytes)return msg(message({code:'size'}))
   if(Array.from(password).length<8||Array.from(password).length>128)return msg(message({code:'password'}))
   if(writing&&password!==find('#pp-repeat').value)return msg(t('Пароли не совпадают.','Passwords do not match.'))
   busy=true
   for(const el of form.elements)el.disabled=true
   msg(writing?t('Шифруем профиль…','Encrypting profile…'):t('Проверяем файл…','Checking file…'),true)
   try{
    if(writing){
     const payload=await GameArchive.sealProfile(current(),password)
     if(!d.open)return
     downloadJSON('circle-'+new Date().toISOString().slice(0,10)+'.krug-profile.json',payload)
     home('export')
     msg(t('Файл профиля подготовлен.','Profile file prepared.'),true)
    }else{
     const data=backup(await GameArchive.openProfile(await file.text(),password))
     if(d.open)preview(data)
    }
   }catch(error){if(d.open)msg(message(error))}
   finally{for(const el of form.elements)el.disabled=false;busy=false}
  })
  d.addEventListener('close',()=>{loaded=null;d.remove()},{once:true})
  home()
  document.body.appendChild(d)
  d.showModal()
 }
 function earned(receipt){
   if(!receipt?.uid)return []
   return card.awards.filter(a=>a.uid===receipt.uid&&a.gameId===receipt.gameId)
 }
 function gamesPlayed(){
   const counts=new Map()
   for(const {gameId} of card.history)counts.set(gameId,(counts.get(gameId)||0)+1)
   return counts
 }
 return {id,authorId:()=>card.authorId,receive,earned,open,gamesPlayed}
}
