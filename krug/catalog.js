'use strict'
;(()=>{
 const copy=x=>JSON.parse(JSON.stringify(x))
 const russian=ru=>ru
 const entries=t=>[
  ...Object.entries(window.gameExamples(t)).map(([id,pack])=>({id,pack})),
  ...window.catalogSamples.map(({id,pack,en})=>({id,pack:id==='lighthouse-islands'?window.routeExample(t):copy(en?t(pack,en):pack)}))
 ]
 window.CatalogPacks=(t=russian)=>entries(t).map(x=>x.pack)
 // Duration and difficulty are editorial estimates. Player counts always come from the rules.
 const meta={
  mafia:[30,0,'мафия роли party hidden roles'],
  'lighthouse-islands':[25,0,'ходилка поле фишки кубик route board race'],
  market:[10,0,'колоды карты decks cards'],
  backgammon:[25,1,'нарды длинные короткие narde backgammon long short'],
  durak:[15,0,'дурак fool'],
  story:[20,1,'детектив расследование mystery detective'],
  vault:[45,1,'днд dnd d20 rpg'],
  thousand:[45,2,'1001 1000 тысяча 501'],
  rummy:[60,1,'рамми рами ромми шанхай шанхайский контрактный 10 контрактов джокеры contract rummy shanghai sets runs jokers'],
  council:[25,1,'детектив роли mystery party'],
  marriage:[20,1,'66 марьяж schnapsen'],
  whale:[25,0,'днд dnd d20 rpg'],
  poker:[10,1,'покер poker'],
  'night-train':[30,0,'истории storytelling'],
  spire:[30,1,'башня приключения adventure'],
  war:[10,0,'война'],
  beacon:[30,1,'экспедиция expedition'],
  observatory:[30,1,'мафия mafia роли hidden roles'],
  ochko:[10,0,'21 двадцать одно blackjack'],
  rpg:[90,2,'ролевая днд dnd d20 d&d'],
  'pier-clock':[5,0,'первая игра first game'],
  eights:[15,0,'8 восьмерки crazy eights']
 }
 // These library games have no separate catalog entry.
 const libraryMeta={town:[30,0],draughts:[20,1],match:[10,0],story:[20,1],rpg:[90,2]}
 // Match the native 480 × 224 jacket format. The three stories have their own
 // art so two adventures never look like the same game in the gallery.
 let serial=0
 function illustration(key){
  if(!['story','beacon','night-train'].includes(key))return ''
  const uid='cat'+(++serial)+'-'
  const repeat=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
  const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
  const rect=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
  const dot=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
  const group=(s,html)=>'<g transform="'+s+'">'+html+'</g>'
  const mirror=html=>html+group('translate(480 0) scale(-1 1)',html)
  let defs=''
  const color=(id,from,to)=>{
   defs+='<linearGradient id="'+uid+id+'" x2="0" y2="1"><stop stop-color="'+from+'"/><stop offset="1" stop-color="'+to+'"/></linearGradient>'
   return 'url(#'+uid+id+')'
  }
  const sky=(a,b)=>rect(0,0,480,224,color('sky',a,b))
  const sparks=repeat(55,i=>dot((i*73+21)%479,(i*i*31+29)%137,i%3*.55+.6,'#ffe9b695'))+
   [[61,94],[393,74],[134,28],[145,114],[317,47],[362,128]].map(([x,y])=>group('translate('+x+' '+y+')',path('M0-9Q0 0 7 0Q0 0 0 9Q0 0-7 0Q0 0 0-9','#fff1ac'))).join('')
  let art=''
  if(key==='beacon'){
   art=sky('#12295f','#3db6c6')+sparks+
    path('M0 164L75 102L119 147L178 118L259 155L308 118L345 138L416 95L480 135V224H0Z','#3c718f')+
    path('M75 102L69 123L79 120L98 125ZM416 95L378 118L406 112L412 118L425 109L445 114','#bbf5ff')+
    rect(0,152,480,72,color('water','#159fb0','#0b335b'))+
    repeat(24,i=>rect(i*31%460,160+i*23%64,15+i%3*12,2,'#83ecf85c',1))+
    mirror(path('M240 75L0 30V104Z','#ffed9477')+path('M240 75L0 53V80Z','#fff7a68a'))+
    path('M105 186L177 167L233 170L304 161L377 184L335 208L135 206Z','#3997be')+
    path('M105 186L168 150L209 143L287 146L313 155L377 184L272 195L170 191Z','#b9eff7')+
    path('M105 186L168 150L209 143L290 146L340 168L257 167L190 176Z','#fff')+
    path('M222 89H258L269 172H211Z','#ffeed3')+
    path('M219 110L259 95L262 114L216 130ZM214 146L264 130L267 150L212 166Z','#f15b4e')+
    path('M240 89H258L269 172H240Z','#48347544')+rect(232,150,16,22,'#1c315d',4)+
    rect(208,86,64,8,'#202553',4)+rect(221,62,38,24,'#fff5b4')+rect(238,62,4,24,'#a16a49')+
    rect(238,27,4,23,'#222450')+dot(240,27,4,'#ffb556')+path('M210 63L240 38L270 63Z','#f15b4e')+
    path('M210 63L240 38L230 63Z','#ffa85d')+dot(240,74,32,'#ffd26538')
  }else if(key==='night-train'){
   art=sky('#1c1240','#f47659')+dot(265,119,82,color('moon','#ffde90','#ff945d'))+sparks+
    path('M0 90L109 129L137 107L179 123L205 170L274 153L305 126L325 132L401 80L480 112V224H0Z','#3e2257')+
    mirror(repeat(11,i=>group('translate('+i*21+' '+(132+(i*27%35))+') scale('+(.5+i%5*.22)+')',path('M0-39L-15-6H-9L-22 18H-11L-26 44H25L12 18H22L9-6H15Z','#201737'))))+
    rect(0,171,480,53,'#19152f')+
    mirror(path('M211 162L133 224H150L221 162Z','#d68367')+path('M202 162L43 224H65L207 162Z','#754066'))+
    path('M293 94L390 134V168L289 180Z','#351939')+
    repeat(6,i=>rect(304+i*14,115+i*4,9,23-i*2,'#ffa94e',2))+
    rect(178,53,124,134,color('car','#733156','#2b1d44'),23)+rect(172,47,136,18,'#331c3f',9)+
    rect(191,73,98,36,'#ffb95d',8)+rect(236,73,8,36,'#6c2b50')+
    path('M178 120L240 145L302 120V155L240 180L178 155Z','#e65948')+
    path('M178 137L240 162L302 137V148L240 173L178 148Z','#ffce7e')+
    dot(240,134,25,'#4b2143')+dot(240,134,19,'#ff9934')+dot(240,134,14,'#fff1c4')+
    path('M226 130L116 224H364L254 130Z','#ffba4e37')+dot(240,134,38,'#ffbd5535')
  }else{
   const note=group('rotate(-10)',rect(0,-38,5,39,'#492045',2)+'<ellipse cx="-5" cy="0" rx="10" ry="7" fill="#492045"/>'+path('M0-38L23-27L20-17L0-28Z','#492045'))
   art=sky('#450d46','#fb6b56')+
    mirror(path('M190 0L42 224H278L215 0Z','#ffc1722f')+path('M0 0H142Q130 61 47 108Q95 124 105 224H0Z','#921845')+
     repeat(4,i=>path('M'+(23+i*32)+' 0Q'+(21+i*24)+' 62 32 108Q'+(40+i*18)+' 148 '+(20+i*24)+' 224H'+(3+i*21)+'Q'+(30+i*16)+' 147 24 108Q'+(11+i*23)+' 61 '+(6+i*29)+' 0Z','#d73350'))+
     path('M0 94L55 103L57 118L0 110Z','#ffbc4c'))+sparks+
    group('translate(245 110) rotate(13)',rect(-67,-79,138,169,'#f8bc6f',6))+
    group('translate(226 112) rotate(-12)',rect(-68,-81,136,162,color('sheet','#fff6da','#ffc96f'),6)+
     repeat(2,j=>group('translate(0 '+(j*64-43)+')',repeat(5,i=>rect(-55,i*7,110,1.8,'#a55650'))+
     group('translate(-31 22)',note)+group('translate(3 14)',note)+group('translate(37 28)',note))))+
    group('translate(329 164) scale(1.7) rotate(25)',dot(0,0,24,'#ffd074')+group('translate(0 11) scale(.7)',note))
  }
  return '<svg class="art" viewBox="0 0 480 224" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'+defs+'</defs>'+art+'</svg>'
 }
 const normalize=s=>s.toLowerCase().replaceAll('ё','е').replace(/[^\p{L}\p{N}]+/gu,'')
 window.createCatalog=({root,t,esc,icon,onFavorite,read,store,show,canEdit,canBot,canStartBots,play,playBots,rules,tutorial,save,edit,download,builtIn,has,share,rating,ratingBadge,cmd})=>{
  const saved=read('catalogFavorites',[])
  const favorites=new Set(Array.isArray(saved)?saved.filter(k=>typeof k==='string'):[])
  let query='',seats=0,liked=false,current='',scroll=0,items=[],locale=''
  const element=()=>root.querySelector('#catalog-body')
  const labels=()=>({
   search:t('Найти игру','Find a game'),players:t('Число игроков','Players'),any:t('Все составы','Any group'),
   favorites:t('Избранное','Favourites'),
   reset:t('Сбросить фильтры','Clear filters'),all:t('Найдено','Results'),
   difficulty:[t('Легко','Easy'),t('Средне','Medium'),t('Сложно','Hard')]
  })
  const genre=p=>{
   const rules=p.nodes?.[0]?.rules
   if(rules==='mafia'||p.game==='town')return t('Тайные роли','Hidden roles')
   if(rules==='backgammon')return t('Игра с полем','Board game')
   if(rules||p.decks?.length||['cards','match'].includes(p.game))return t('Карточная игра','Card game')
   if(p.game==='route')return t('Игра с полем','Board game')
   if(p.game==='story')return t('Расследование','Mystery')
   if(p.game==='rpg')return t('Ролевая игра','Roleplaying')
   return t('Приключение','Adventure')
  }
  function load(){
   const lang=t('ru','en')
   if(locale===lang)return
   const ids=Object.keys(meta)
   items=entries(t).map(({id,pack:p})=>{
    const {min,max}=p.game==='flow'?Games.flow.limits(p):Games[p.game]
    const [minutes,level,aliases='']=meta[id]||[]
    const summary=id==='story'?t('Во время антракта найдите пропавшую страницу партитуры. У каждого свидетеля своя версия.','Find the missing page of the score before the interval ends. Each witness has a different story.'):
     id==='night-train'?t('Разыгрывайте карты по очереди. Отвечайте на вопросы и вместе сочиняйте историю пассажиров ночного поезда.','Take turns playing cards. Answer the prompts to tell the story of a night train together.'):
     [p.description,p.intro,p.goal].find(x=>typeof x==='string'&&x.trim())||''
    const group=genre(p)
    const keywords=[id,p.title,group,aliases,...(p.nodes?.[0]?.rules&&!['mafia','backgammon'].includes(p.nodes[0].rules)||p.decks?.length||['cards','match'].includes(p.game)?['карты карточные cards']:[])].map(normalize)
    // Keep published URLs, but distinguish these adventures from the library's
    // native games when saving ratings, favourites and tutorial progress.
    const gameId=id==='story'||id==='rpg'?'catalog-'+id:id
    return {id,gameId,p,min,max,minutes,level,summary,group,keywords,order:ids.includes(id)?ids.indexOf(id):ids.length}
   }).sort((a,b)=>a.order-b.order)
   locale=lang
  }
  function art(item){
   const {id,p}=item
   if(p.game==='route')return '<img class="art" alt="" src="'+esc(routeImage(p.board))+'">'
   return illustration(id)||window.art(id==='pier-clock'?'story':p.cover||p.game)
  }
  const action=(key,kind,text,style='',attrs='')=>'<button type="button" class="btn '+style+'" data-catalog="'+esc(key)+'" '+attrs+'>'+icon(kind)+(text?'<span>'+esc(text)+'</span>':'')+'</button>'
  function toggleFavorite(id){
   if(!/^[a-z0-9_-]{1,64}$/.test(id))return false
   const next=new Set(favorites)
   if(next.has(id))next.delete(id)
   else next.add(id)
   if(!store('catalogFavorites',[...next])){
    show(t('Не удалось сохранить избранное.','Could not save your favourites.'))
    return false
   }
   if(next.has(id))favorites.add(id)
   else favorites.delete(id)
   onFavorite?.()
   const body=element()
   if(body){
    const item=items.find(v=>v.gameId===id)
    const button=item&&body.querySelector('[data-catalog="star:'+item.id+'"]')
    if(button)button.outerHTML=star(item)
    refresh()
   }
   return true
  }
  function star(item){
   const on=favorites.has(item.gameId)
   const label=(on?t('Убрать из избранного','Remove from favourites'):t('В избранное','Add to favourites'))+' · '+item.p.title
   return action('star:'+item.id,'heart','','cat-star','aria-label="'+esc(label)+'" title="'+esc(label)+'" aria-pressed="'+on+'"')
  }
  function facts(g,p,{min,max},minutes,level){
   const n=min===max?min:min+'–'+max
   const bots=max>1&&canBot(g,p)
   return '<span class="game-players" aria-label="'+t('Игроки','Players')+' · '+n+'">'+icon('users')+n+'</span>'+
    (minutes?'<span class="game-time">'+icon('clock')+minutes+t(' мин',' min')+'</span>':'')+
    (level!==undefined?'<span class="cat-level" data-level="'+level+'">'+labels().difficulty[level]+'</span>':'')+
    '<span class="game-bots">'+(bots?icon('bot')+t('Боты','Bots'):t('Без ботов','No bots'))+'</span>'
  }
  function libraryFacts({id,g,p,r}){
   load()
   const item=items.find(v=>v.gameId===id)
   const [minutes,level]=item?[item.minutes,item.level]:libraryMeta[id]||[]
   return facts(g,p,r,minutes,level)
  }
  function matchesQuery(item,text){
   // Match a phrase in the description as a whole. A single fragment in the
   // description (e.g. "our" in "your") should not change a title search.
   return normalize(item.summary).includes(normalize(text))||
    text.trim().split(/\s+/).every(token=>item.keywords.some(k=>k.includes(normalize(token))))
  }
  function matches(item){
   if(liked&&!favorites.has(item.gameId))return false
   if(seats&&(seats<item.min||seats>item.max))return false
   return matchesQuery(item,query)
  }
  function card(item){
   const {id,p,level}=item
   return '<article class="cat-tile" data-entry="'+id+'" '+(matches(item)?'':'hidden')+'>'+
    '<button type="button" class="cat-open" data-catalog="open:'+id+'">'+
    '<span class="cat-picture">'+art(item)+ratingBadge(item.gameId)+'</span>'+
    '<strong>'+esc(p.title)+'</strong><span class="cat-meta">'+facts(p.game,p,item,item.minutes,level)+'</span></button>'+star(item)+'</article>'
  }
  function tools(){
   const l=labels()
   const options=Array.from({length:12},(_,i)=>'<option value="'+(i+1)+'" '+(seats===i+1?'selected':'')+'>'+t('Игроков','Players')+' · '+(i+1)+'</option>').join('')
   return '<div class="cat-tools"><label class="section-find">'+icon('search')+'<input type="search" data-catalog="find" placeholder="'+l.search+'" aria-label="'+l.search+'" maxlength="100" value="'+esc(query)+'"></label>'+
    '<select data-catalog="seats" aria-label="'+l.players+'"><option value="0">'+l.any+'</option>'+options+'</select>'+
    action('liked','heart',l.favorites,'cat-fav','aria-label="'+l.favorites+'" title="'+l.favorites+'" aria-pressed="'+liked+'"')+'</div>'
  }
  function grid(){
   const l=labels()
   const count=items.filter(matches).length
   return '<div class="cat-board">'+
    '<div class="cat-summary"><b role="status" aria-live="polite">'+l.all+' · <span class="cat-count">'+count+'</span></b>'+
    cmd('sources',t('Другие каталоги','More catalogs'),'link','catalog-sources','aria-haspopup="dialog"')+'</div>'+
    '<section class="cat-grid">'+items.map(card).join('')+'</section>'+
    '<section class="cat-none panel section-empty" '+(count?'hidden':'')+'>'+icon('search')+'<h3>'+t('Подходящих игр нет','No matching games')+'</h3>'+
    '<p>'+t('Измените запрос или отметьте любимые игры сердцем.','Try another search or use the heart to add favourites.')+'</p>'+action('reset','undo',l.reset)+'</section></div>'
  }
  function detail(item){
   const {id,p,summary,group,level}=item
   const own=has(p)
   const editable=canEdit&&['flow','route','town'].includes(p.game)
   const builder=p.game==='flow'?t('Узлов в схеме','Graph nodes')+' · '+p.nodes.length:
    p.game==='route'?t('Клеток на поле','Board spaces')+' · '+p.board.points.length:
    p.game==='story'?t('Сцен','Scenes')+' · '+p.scenes.length:
    p.game==='cards'||p.game==='match'?t('Карт в колоде','Deck size')+' · '+p.deck:''
   return '<section class="cat-detail">'+
    '<div class="cat-panel"><div class="cat-focus">'+art(item)+star(item)+'</div><div class="cat-copy">'+
    '<span class="cat-type">'+esc(group)+'</span><h2 tabindex="-1">'+esc(p.title)+'</h2>'+
    '<div class="cat-meta">'+facts(p.game,p,item,item.minutes,level)+'</div>'+
    (summary?'<p>'+esc(summary)+'</p>':'')+'</div></div>'+
    '<div class="cat-actions">'+action('play:'+id,'play',t('Играть','Play'),'primary')+
    (canStartBots(p.game,p)?action('bots:'+id,'bot',t('С ботами','With bots'),'cat-bots'):'')+
    action('rules:'+id,'book',t('Правила','Rules'),'','aria-haspopup="dialog"')+
    action('tutorial:'+id,'play',t('Пройти обучение','Start tutorial'),'lesson-repeat','aria-haspopup="dialog"')+'</div>'+
    rating(item.gameId)+
    (builtIn(item.gameId)?'':action('save:'+id,own?'check':'plus',own?t('В библиотеке','In library'):t('Добавить в библиотеку','Add to library'),'',own?'disabled':''))+
    (share?.(id)||'')+
    '<details class="panel cat-author"><summary>'+icon('nodes')+t('Для авторов','For creators')+'</summary>'+
    (builder?'<small>'+esc(builder)+'</small>':'')+
    '<div class="cat-author-actions">'+
    (editable?action('edit:'+id,'edit',t('Изменить','Edit game')):'')+
    action('download:'+id,'down',t('Скачать JSON','Download JSON'))+'</div>'+
    '<small>'+t('В JSON есть все роли и развязки. Чтобы сохранить интригу, передайте файл только организатору.','The JSON includes all roles and endings. To avoid spoilers, share it only with the host.')+'</small></details></section>'
  }
  function render(){
   load()
   const chosen=items.find(v=>v.id===current)
   if(chosen)return detail(chosen)
   return grid()
  }
  function refresh(){
   const body=element()
   if(!body||current)return
   let count=0
   const tiles=body.querySelectorAll('[data-entry]')
   tiles.forEach((card,i)=>{
    const match=matches(items[i])
    card.hidden=!match
    if(match)count++
   })
   body.querySelector('.cat-count').textContent=count
   body.querySelector('.cat-none').hidden=!!count
  }
  function input(target){
   if(target.dataset.catalog==='find')query=target.value
   else if(target.dataset.catalog==='seats')seats=Number(target.value)
   else return
   refresh()
  }
  function back(){
   const body=element()
   if(!current||!body)return false
   const previous=current
   current=''
   body.innerHTML=render()
   const tile=body.querySelector('[data-entry="'+previous+'"]')
   const focus=tile&&!tile.hidden?tile.querySelector('.cat-open'):root.querySelector('[data-catalog="find"]')
   focus.focus({preventScroll:true})
   window.scrollTo(0,scroll)
   return true
  }
  function click(button){
   const [key,id]=button.dataset.catalog.split(':')
   const item=items.find(v=>v.id===id)
   const body=element()
   if(!body)return
   if(key==='reset'){
    query='';seats=0;liked=false
    root.querySelector('.cat-tools').outerHTML=tools()
    refresh()
    root.querySelector('[data-catalog=find]').focus()
    return
   }
   if(key==='liked'){
    liked=!liked
    button.setAttribute('aria-pressed',String(liked))
    refresh()
    return
   }
   if(!item)return
   if(key==='open'){
    current=id
    scroll=window.scrollY
    body.innerHTML=detail(item)
    window.scrollTo(0,0)
    body.querySelector('h2').focus({preventScroll:true})
   }else if(key==='star'){
    if(!toggleFavorite(item.gameId))return
    const focus=body.querySelector('[data-catalog="star:'+id+'"]')
    if(focus?.closest('[hidden]'))root.querySelector('.cat-fav')?.focus({preventScroll:true})
    else focus?.focus({preventScroll:true})
   }else if(key==='play')play(copy(item.p))
   else if(key==='bots')playBots(item)
   else if(key==='rules')rules(item,button)
   else if(key==='tutorial')tutorial(item.p,button)
   else if(key==='download')download(copy(item.p))
   else if(key==='edit'&&canEdit&&['flow','route','town'].includes(item.p.game))edit(copy(item.p))
   else if(key==='save'&&!builtIn(item.gameId)&&!has(item.p)){
    save(copy(item.p))
    if(button.isConnected&&has(item.p))body.innerHTML=detail(item)
   }
  }
  return {render,tools,click,input,back,art,toggleFavorite,libraryFacts,
   list(){load();return items},
   matching(text){load();return new Set(items.filter(item=>matchesQuery(item,text)).map(item=>item.gameId))},
   current:()=>current,
   game(id){
    load()
    const item=items.find(v=>v.gameId===id||v.id===id)
    return item?[item.p.game,null,copy(item.p)]:null
   },
   isFavorite:id=>favorites.has(id),
   playFromLibrary(id){
    load()
    const item=items.find(item=>item.id===id)
    if(item)play(copy(item.p),true)
   },
   reloadFavorites(){
    favorites.clear()
    const saved=read('catalogFavorites',[])
    if(Array.isArray(saved))for(const id of saved)if(typeof id==='string')favorites.add(id)
   },
   idFor(p,equal){
    if(!p?.title)return ''
    load()
    return items.find(item=>item.p.game===p.game&&item.p.title===p.title&&equal(item.p,p))?.gameId||''
   },
   open(id){
    load()
    current=items.some(v=>v.id===id)?id:''
    scroll=0
    return !!current
  }}
 }
})()
