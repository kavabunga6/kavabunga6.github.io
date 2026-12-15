'use strict'
// A local activity log, separate from resumable saves. Only store the public
// result, display names and optional public player IDs. Never persist snapshots in a second place.
window.createEvenings=function createEvenings({root,t,esc,icon,read,store,show,again,title}){
 const key='evenings',limit=300
 let groupId='',tab='people',take=8,confirming='',query=''
 const clean=(str,size)=>typeof str==='string'?str.trim().slice(0,size):''
 const namesOf=names=>[...new Set((Array.isArray(names)?names:[]).map(x=>clean(x,24)).filter(Boolean))].slice(0,12)
 const generatedId=()=>Array.from(crypto.getRandomValues(new Uint8Array(10)),n=>n.toString(16).padStart(2,'0')).join('')
 function data(){
   const value=read(key)
   if(value?.version!==1||!Array.isArray(value.results)||!Array.isArray(value.groups))return {version:1,groups:[],results:[]}
   return {...value,results:value.results.filter(r=>r?.room)}
 }
 function write(value){
   if(store(key,value))return true
   show(t('Не удалось записать историю. Освободите место на устройстве.','Could not save history. Free up some space on this device.'))
   return false
 }
 function groups(){return data().groups}
 function saveGroup(input,people,roomId){
   const name=clean(input,64),names=namesOf(people)
   if(!name||!names.length){
     show(t('Укажите название компании и хотя бы одного игрока.','Enter a group name and at least one player.'))
     return null
   }
   const db=data(),prior=db.groups.find(g=>g.name.toLowerCase()===name.toLowerCase())
   const group={id:prior?.id||generatedId(),name,names}
   db.groups=[group,...db.groups.filter(g=>g.id!==group.id)]
   if(roomId)for(const r of db.results)if(r.room===roomId){r.group=group.id;r.name=name}
   return write(db)?group:null
 }
 function outcome(kind,s,players){
   let winners=[]
   if(kind==='town'&&['city','shadow'].includes(s.winner))
     winners=players.filter(p=>s.roles?.[p.id]&&(s.roles[p.id]==='shadow')===(s.winner==='shadow')).map(p=>p.id)
   if(kind==='draughts'||kind==='match'){
     if(s.result===-1)return {result:'draw',won:[]}
     if(players[s.result])winners=[players[s.result].id]
   }
   if(['backgammon','durak','mafia','poker','rummy','marriage','thousand','war','eights','ochko','route'].includes(kind)&&Array.isArray(s.winners)){
     winners=s.winners
     if(kind==='durak'&&s.loser==null)return {result:'draw',won:[]}
     if(kind==='ochko'&&!winners.length)return {result:'bust',won:[]}
   }
   const won=players.flatMap((p,i)=>winners.includes(p.id)?[i]:[])
   if(won.length>1&&!['durak','town','mafia'].includes(kind)&&!(kind==='ochko'&&s.banker))return {result:'draw',won:[]}
   return {result:won.length?'win':'end',won}
 }
 function resolve(party){
   if(!party?.state||!party.players?.length)return null
   const {game,pack={},players,state}=party
   if(game==='flow'&&window.standardMatch?.(pack)){
     if(!state.table?.done)return null
     return outcome(pack.nodes[0].rules,state.table,players)
   }
   if(!state.done)return null
   if(game==='flow'&&Array.isArray(pack.nodes)&&window.Games?.flow?.victors){
     const ids=Games.flow.victors(state,players,pack)
     const won=players.flatMap((p,i)=>ids.includes(p.id)?[i]:[])
     return {result:won.length?'win':'end',won}
   }
   return outcome(game,state,players)
 }
 function record(party){
   if(!party?.uid)return false
   const resolved=resolve(party)
   if(!resolved)return false
   const {game,pack={},players,evening:e={}}=party
   const isSeries=game==='flow'&&window.standardMatch?.(pack)
   const db=data()
   if(db.results.some(x=>x.uid===party.uid))return false
   const at=Date.now(),start=e.startedAt
   const duration=Number.isFinite(start)&&start>0&&start<=at
    ?Math.max(0,at-start-(Number.isFinite(e.pausedMs)?Math.max(0,e.pausedMs):0)):null
   const group=db.groups.find(g=>g.id===e.groupId)||(!e.groupId&&db.groups.find(g=>g.name===e.name))
   const kind=isSeries?pack.nodes[0].rules:game
   const item={
     uid:party.uid,room:e.id||party.uid,group:group?.id||'',name:group?.name||clean(e.name,64),
     at,duration,game,title:pack.title?clean(title(game,pack),100):'',cover:clean(pack.cover,48)||kind,
     people:players.map(p=>({name:clean(p.name,24),bot:!!p.bot,
       ...(!p.bot&&typeof p.profileId==='string'&&/^[0-9a-f]{32}$/.test(p.profileId)?{profileId:p.profileId}:{})})),
     ...resolved
   }
   db.results.unshift(item)
   if(db.results.length>limit)db.results.length=limit
   return write(db)
 }
 function summary(results){
   const rooms=new Map(),people=new Map(),games=new Map()
   let total=0,known=0
   for(const r of results){
     if(!rooms.has(r.room))rooms.set(r.room,{name:r.name,id:r.group,names:new Set(),at:r.at,rounds:[]})
     const meeting=rooms.get(r.room)
     meeting.rounds.push(r)
     const label=title(r.game,r)
     const gameKey=JSON.stringify([r.game,label])
     if(!games.has(gameKey))games.set(gameKey,{name:label,count:0,ms:0,known:0,cover:r.cover})
     const game=games.get(gameKey)
     game.count++
     if(r.duration!==null){known++;total+=r.duration;game.ms+=r.duration;game.known++}
     r.people.forEach((p,i)=>{
       if(p.bot)return
       meeting.names.add(p.name)
       const id=p.profileId||'name:'+p.name
       if(!people.has(id))people.set(id,{name:p.name,plays:0,ranked:0,wins:0})
       const person=people.get(id)
       if(r.result!=='end')person.ranked++
       person.plays++
       if(r.won.includes(i))person.wins++
     })
   }
   return {total:known?total:null,rooms:[...rooms.values()],people:[...people.values()].sort((a,b)=>b.wins-a.wins||b.plays-a.plays),
     games:[...games.values()].sort((a,b)=>b.count-a.count)}
 }
 const duration=ms=>{
   if(ms===null)return '—'
   const n=Math.floor(ms/60000)
   if(n<1)return t('&lt;&nbsp;1&nbsp;мин','&lt;&nbsp;1&nbsp;min')
   return (n>=60?Math.floor(n/60)+t('&nbsp;ч','&nbsp;h'):'')+(n%60?(n>=60?' ':'')+(n%60)+t('&nbsp;мин','&nbsp;min'):'')
 }
 const bdi=x=>'<bdi>'+esc(x)+'</bdi>'
 const date=ms=>esc(new Date(ms).toLocaleString(t('ru-RU','en-GB'),{year:'numeric',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}))
 const button=(key,label,glyph='',style='',attrs='')=>'<button type="button" class="btn '+style+'" data-evening="'+key+'" '+attrs+'>'+(glyph?icon(glyph):'')+label+'</button>'
 const player=p=>bdi(p.name)+(p.bot?t(' (бот)',' (bot)'):'')
 const thumbnail=cover=>'<div class="ev-picture" aria-hidden="true">'+window.art(cover)+'</div>'
 function row(r){
   const label=title(r.game,r)
   const result=r.result==='win'?'<span class="ev-win"><span class="ev-read">'+t('Победили ','Winners ' )+'</span>'+icon('crown')+r.won.map(i=>player(r.people[i])).join(', ')+'</span>':
     r.result==='draw'?t('Ничья','Draw'):r.result==='bust'?t('Все перебрали','Everyone went over'):t('Завершено','Completed')
   return '<div class="ev-round">'+thumbnail(r.cover)+'<div class="ev-round-info"><div class="ev-title"><strong>'+bdi(label)+'</strong><small>'+duration(r.duration)+'</small></div>'+
     '<div class="ev-outcome">'+result+'</div><small>'+r.people.map(player).join(' · ')+'</small></div></div>'
 }
 function meeting(m,i){
   return '<details class="panel ev-meeting" data-entry="'+esc(m.rounds[0].uid)+'"'+(!i?' open':'')+'><summary><span><b>'+bdi(m.name||t('Встреча','Game night'))+
    '</b><small>'+date(m.at)+'</small></span><span class="tag">'+icon('dice')+'<span class="ev-read">'+t('Партий ','Games ' )+'</span>'+m.rounds.length+'</span></summary>'+
    m.rounds.map(row).join('')+(m.names.size?button('again:'+i,t('Собраться снова','Play together again'),'users','ev-repeat'):'')+'</details>'
 }
 function ranking(s){
   const people=tab==='people'
   const entries=people?s.people:s.games
   const header=people?[t('Игрок','Player'),t('Партий','Played'),t('Побед','Wins')]:[t('Игра','Game'),t('Партий','Played'),t('Время','Time')]
   return '<section class="panel ev-stats'+(people?'':' ev-games')+'"><div class="ev-switch">'+
    button('people',t('Игроки','Players'),'users','','aria-pressed="'+people+'"')+
    button('games',t('Игры','Games'),'dice','','aria-pressed="'+!people+'"')+'</div>'+
    '<table><thead><tr>'+header.map(x=>'<th scope="col">'+x+'</th>').join('')+'</tr></thead><tbody>'+
    entries.map((x,i)=>'<tr><th scope="row"><span>'+(people?'<span class="ev-rank">'+(i+1)+'</span>':thumbnail(x.cover))+bdi(x.name)+'</span></th><td data-label="'+header[1]+'">'+
      (people?x.plays:x.count)+'</td><td data-label="'+header[2]+'">'+(people?(x.wins?'<strong>'+x.wins+'</strong>':'0')+(x.ranked?' · '+Math.round(x.wins*100/x.ranked)+'%':''):duration(x.known?x.ms:null))+'</td></tr>').join('')+
    '</tbody></table><small>'+(people?t('Процент побед учитывает ничьи. Партии без соревнования в расчёт не входят. Игроков без профиля различаем по имени, ботов не показываем.','Win rates include draws and exclude unranked games. Players without profiles are grouped by name. Bots are hidden.'):
     t('Для серий учитываем каждый завершённый раунд. Время указано без пауз.','Each finished round in a series counts as a game. Time excludes pauses.'))+'</small></section>'
 }
 function footer(label,hasResults){
   if(query)return ''
   if(confirming){
     const del=confirming==='forget'
     return '<section class="panel ev-confirm" role="group" aria-labelledby="ev-question"><p id="ev-question">'+
       (del?t('Удалить состав компании «','Remove the roster for “')+bdi(label)+t('»? История встреч сохранится.','”? Past results will remain.'):
         (label?t('Удалить историю встреч компании «','Clear game history for “')+bdi(label)+t('»?','”?'):t('Удалить историю встреч всех компаний?','Clear game history for all groups?'))+
         t(' Составы компаний и сохранения партий останутся.',' Group rosters and game saves will remain.'))+'</p><div class="ev-actions">'+
       button('cancel',t('Отмена','Cancel'))+button('confirm',t('Удалить','Delete'),'trash','danger')+'</div></section>'
   }
   return '<div class="ev-actions">'+
    (hasResults?button('clear',t('Очистить историю','Clear history'),'trash','danger'):'')+
    (label?button('forget',t('Удалить компанию','Remove group'),'users','danger'):'')+'</div>'
 }
 const normalize=value=>value.trim().toLowerCase().replaceAll('ё','е').replace(/\s+/g,' ')
 function setQuery(value){
   const next=normalize(value)
   if(query===next)return
   query=next
   take=8
   confirming=''
 }
 function current(){
   const db=data(),group=db.groups.find(g=>g.id===groupId)
   if(!group&&groupId){groupId='';confirming=''}
   const words=query.split(' ')
   const results=db.results.filter(r=>{
     if(group&&r.group!==group.id)return false
     if(!query)return true
     const text=normalize([title(r.game,r),r.name,...r.people.map(p=>p.name)].join(' '))
     return words.every(word=>text.includes(word))
   })
   return {s:summary(results),group,results,db}
 }
 function render(value=query){
   setQuery(value)
   const {s,group,results,db}=current()
   const metric=(label,value)=>'<div><strong>'+value+'</strong><span>'+label+'</span></div>'
   const filter=db.groups.length?'<div class="ev-filter"><select id="ev-filter" aria-label="'+t('Компания','Group')+'"><option value="">'+t('Все компании','All groups')+'</option>'+
    db.groups.map(g=>'<option value="'+esc(g.id)+'"'+(g.id===groupId?' selected':'')+'>'+esc(g.name)+'</option>').join('')+'</select>'+
    (group?button('start',t('Создать комнату','Create room'),'play','primary'):'')+'</div>':''
   const lead=group?'<div class="ev-roster">'+icon('users')+'<span>'+group.names.map(bdi).join(' · ')+'</span></div>':''
   const cap=db.results.length>=limit?'<small>'+t('Здесь последние 300 завершённых партий.','Showing the last 300 completed games.')+'</small>':''
   if(!results.length&&query)return '<div class="ev-page">'+filter+lead+
    '<div class="panel section-empty" role="status" aria-live="polite">'+icon('search')+'<h2>'+t('Встречи не найдены','No meetings found')+'</h2><p>'+
    t('Попробуйте другое название игры, имя игрока или название компании.','Try another game, player or group name.')+'</p>'+
    '<button type="button" class="btn" data-clear-section>'+t('Сбросить поиск','Clear search')+'</button></div></div>'
   if(!results.length)return '<div class="ev-page">'+filter+lead+
    '<div class="panel ev-empty section-empty">'+icon('clock')+'<h2>'+t('Пока нет завершённых партий','No completed games yet')+'</h2><p>'+
     t('Здесь появится статистика встреч, которые вы проведёте. Ваши результаты и достижения за другими столами доступны в профиле.',
       'Stats for games you host will appear here. Your profile also shows results and achievements earned at other tables.')+'</p></div>'+
      (group?footer(group.name,false):'')+'</div>'
   return '<div class="ev-page">'+filter+lead+'<div class="ev-totals">'+metric(t('Встреч','Meetings'),s.rooms.length)+metric(t('Партий','Games'),results.length)+
    metric(t('За игрой','Time played'),duration(s.total))+'</div><div class="ev-grid"><div class="ev-feed">'+s.rooms.slice(0,take).map(meeting).join('')+
    (take<s.rooms.length?button('more',t('Ещё встречи','Show more meetings')):'')+cap+'</div>'+ranking(s)+'</div>'+footer(group?.name,true)+'</div>'
 }
 function refresh(focus){
   const body=root.querySelector('#evening-body')
   if(!body)return
   const previous=new Map(Array.from(body.querySelectorAll('.ev-meeting'),item=>[item.dataset.entry,item.open]))
   body.innerHTML=render()
   for(const item of body.querySelectorAll('.ev-meeting'))if(previous.has(item.dataset.entry))item.open=previous.get(item.dataset.entry)
   if(focus)body.querySelector(focus)?.focus({preventScroll:true})
 }
 function search(value){
   setQuery(value)
   refresh()
 }
 root.addEventListener('change',e=>{
   if(e.target.id!=='ev-filter')return
   groupId=e.target.value;take=8;confirming=''
   refresh('#ev-filter')
 })
 function click(button){
   const action=button.dataset.evening
   if(query&&['clear','forget','confirm'].includes(action))return
   const {group,s,db}=current()
   let focus=''
   if(action==='start'&&group)return again(group)
   if(action.startsWith('again:')){
     const room=s.rooms[Number(action.slice(6))]
     if(room?.names.size)return again({id:room.id,name:room.name,names:[...room.names]})
     return
   }
   if(action==='people'||action==='games'){tab=action;focus='[data-evening="'+tab+'"]'}
   if(action==='more')take+=8
   if(action==='clear'||action==='forget'){
     confirming=action
     return refresh('[data-evening="cancel"]')
   }
   if(action==='confirm'&&confirming){
     if(confirming==='forget'){
       if(!group)return
       db.groups=db.groups.filter(g=>g.id!==group.id)
       for(const r of db.results)if(r.group===group.id)r.group=''
     }else db.results=group?db.results.filter(r=>r.group!==group.id):[]
     if(!write(db))return
   }
   if(action==='cancel')focus='[data-evening="'+confirming+'"]'
   confirming=''
   refresh(focus)
 }
 const count=()=>new Set(data().results.map(r=>r.room)).size
 return {render,search,record,resolve,groups,saveGroup,click,count}
}
