'use strict'
// Both game settings panels use the same entry point and step counter.
window.editorTutorialButton=function(attr,steps,t,icon){
 const count=Array.isArray(steps)?steps.length:0
 return '<button type="button" class="btn editor-tutorial" '+attr+' aria-haspopup="dialog">'+icon('book')+
   '<span class="editor-tutorial-copy"><span>'+t('Обучение','Tutorial')+'</span><span class="editor-tutorial-steps">'+
   t('Шаги','Steps')+' <b data-tutorial-count>'+count+'</b> / 6</span></span>'+icon('arrow')+'</button>'
}
// A local draft is separate from both the library and any active campaign.
window.createStudio=function({root,t,esc,icon,read,store,gen,show,clone,go,back,library,publish,preview,inviteTest,editorActions,editTutorial,navTrigger,studioProjects}){
 const $=q=>root.querySelector(q),button=(k,label,i='',cls='',extra='')=>'<button type="button" class="btn '+cls+'" data-studio="'+esc(k)+'" '+extra+'>'+(i?icon(i):'')+esc(label)+'</button>'
 const tool=(k,label,i,disabled=false)=>button(k,'',i,'st-tool','aria-label="'+esc(label)+'" title="'+esc(label)+'"'+(disabled?' disabled':''))
 const row=html=>'<div class="st-row">'+html+'</div>', hint=s=>'<small>'+esc(s)+'</small>'
 const types=()=>({
  scene:[t('Сцена','Scene'),'book',t('Текст, выбор или голосование','Text, choice or vote')],
  roll:[t('Бросок','Roll'),'dice',t('Кубики и проверка порога','Roll against a target')],
  check:[t('Условие','Condition'),'nodes',t('Два пути по результату проверки','Branch based on game state')],
  effect:[t('Эффект','Effect'),'settings',t('Очки, предметы, карты и записи','Scores, items, cards and notes')],
  purchase:[t('Покупка','Purchase'),'down',t('Оплата и выдача предмета','Pay for an item or service')],
  table:[t('Настольная игра','Table game'),'cards',t('Партия по встроенным правилам','Play a built-in game')],
  card:[t('Розыгрыш карты','Play a card'),'cards',t('Из руки на общий стол','From a hand to the table')],
  move:[t('Перемещение','Move'),'grid',t('Ход фишкой на поле','Move a pawn on the board')],
  turn:[t('Смена хода','Next turn'),'users',t('Ход следующего игрока','Pass to the next player')],
  end:[t('Финал','Ending'),'flag',t('Итог партии и очки','Outcome and scores')]
 })
 const sections=()=>({
  graph:[t('Схема','Graph'),'nodes'],game:[t('Игра','Game'),'settings'],
  roles:[t('Роли','Roles'),'lock'],heroes:[t('Герои','Heroes'),'users'],
  cards:[t('Карты','Cards'),'cards'],board:[t('Поле','Board'),'grid'],...(p?.strategy||p?.board&&p.board.kind!=='none'?{strategy:[t('Стратегия','Strategy'),'crown']}:{}),bots:[t('Боты','Bots'),'bot'],
  variables:[t('Переменные','Variables'),'globe'],achievements:[t('Достижения','Achievements'),'crown']
 })
 let drafts=read('designs',[]),p,uid,source,sel,tab,toolbox,link,insert,removing,history=[],future=[],batch='',drag,camera,list=false,ok=true
 let testSeats=1,testBots=true,inspectTimer
 // Only games started in a focused editor opt in. Older graphs and mixed
 // adventure templates keep the original workspace, including all resources.
 const focuses={board:['board','strategy','game','graph'],cards:['cards','game','graph'],story:['scenes','game','graph'],
   roles:['roles','scenes','game','graph'],dice:['dice','game','graph','cards'],quiz:['quiz','game']}
 let format='',expanded=false,questions=null,questionIndex=0
 function templatePack(key){
   if(['story','dice','quiz'].includes(key))return workshop.starter(key)
   const games=flowPacks(t)
   if(key==='strategy')return Strategy.example(t)
   if(key==='hex'||key==='squareInfinite'){
     const pack=games.race
     pack.title=t('Моя карта','My map')
     pack.description=t('Бросайте кубик по очереди. Побеждает тот, кто первым остановится на финише.','Take turns rolling the die. The first player to land on a finish wins.')
     pack.editorFormat='board'
     if(key==='squareInfinite')pack.board.kind='square'
     pack.board.atlas={mode:'infinite',cells:{}}
     const [roll,long,short,goal,,win,pass]=pack.nodes
     roll.text=t('На 5 или 6 пройдите до трёх клеток, иначе до двух. Остановитесь на финише, чтобы победить.','On 5 or 6 move up to three spaces, otherwise up to two. Land on the finish to win.')
     long.text=t('Выберите клетку в пределах трёх шагов.','Choose a space within three steps.')
     short.text=t('Выберите клетку в пределах двух шагов.','Choose a space within two steps.')
     Object.assign(goal,{source:'goal',amount:1,title:t('Финиш?','At the finish?')})
     win.text=t('Ваша фишка первой добралась до финиша!','Your piece reached the finish first!')
     pass.next=pack.start
     pack.nodes=pack.nodes.slice(0,7)
     return pack
   }
   if(!Object.hasOwn(games,key))return null
   const pack=games[key]
   if(key==='race')window.createBoardEditor?.race?.(pack)
   const kind={race:'board',cards:'cards',council:'roles'}[key]
   if(kind)pack.editorFormat=kind
   return pack
 }
 function formatTabs(){
   const all=sections()
   if(!format||expanded)return all
   const extra={scenes:[t('Сюжет','Story'),'book'],quiz:[t('Вопросы','Questions'),'help'],dice:[t('Броски','Rolls'),'dice']}
   const available=focuses[format].filter(k=>{
     if(k==='strategy')return !!all.strategy
     if(k==='dice')return p.nodes.map(n=>n.type).join(',')==='scene,roll,effect,check,turn,end'&&p.nodes[1].expr==='1d6'&&p.nodes[2].amount===1
     if(k==='scenes')return p.nodes.some(n=>['scene','end'].includes(n.type))
     return true
   })
   return Object.fromEntries(available.map(k=>[k,extra[k]||all[k]]))
 }
 const selected=()=>p.nodes.find(n=>n.id===sel)
 const painter=window.createBoardEditor({root,t,esc,icon,show,preview,pack:()=>p,before,
   save(){write();check()},finish(){batch=''}})
 const strategyEditor=window.createStrategyEditor?.({root,t,esc,icon,show,pack:()=>p,before,save(){write();check()},refresh:()=>changed()})
 const workshop=window.createWorkshop?.({t,esc,icon,show,create:pack=>{resetGallery();open(pack);write();check()},
   apply:(deck,index,card)=>{before();materialize();p.decks[index]=deck;chooseDeck(index,card);changed()}})
 const total=()=>p.roles.reduce((a,r)=>a+Number(r.count),0)
 const samePack=(x,y)=>JSON.stringify(x)===JSON.stringify(y)
 // The diagram belongs to the game settings preview. Use fresh paint IDs.
 let sceneNumber=0
 function studioArt(){
  const id='st-ink-'+(++sceneNumber)
  const motifs=Array.from({length:43},(_,i)=>{
    const x=(83*i+7)%466,y=(47*i*i+79*i+37)%234
    return '<circle cx="'+x+'" cy="'+y+'" r="'+(i%3===0?1.9:1)+'" fill="#ede6ff" opacity="'+(.25+i%5*.1)+'"/>'
  }).join('')
  const connections='M20 124h162M219 121h46q19 0 19-19V71q0-18 18-18h110M260 121h28q14 0 14 14v29q0 17 17 17h116'
  return '<svg class="st-illustration" aria-hidden="true" viewBox="0 0 470 240" fill="none">'+
    '<defs><linearGradient id="'+id+'" x1="0" x2="0.5" y1="0" y2="1"><stop stop-color="#fff8d3"/><stop offset="1" stop-color="#ffbf52"/></linearGradient>'+
    '<linearGradient id="'+id+'-panel" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#8378f5"/><stop offset="1" stop-color="#5a3fca"/></linearGradient></defs>'+motifs+
    '<g stroke-linecap="round"><path d="'+connections+'" stroke="#bcaeff" stroke-width="9" opacity=".18"/><path d="'+connections+'" stroke="#d7ccff" stroke-width="3"/>'+
    '<g fill="#e1d8ff"><path d="M66 70q0-13 13-13-13 0-13-13 0 13-13 13 13 0 13 13M218 226q0-11 11-11-11 0-11-11 0 11-11 11 11 0 11 11"/><circle cx="20" cy="124" r="6"/><circle cx="265" cy="121" r="6"/></g>'+
    '<path d="M436 111q0-15 15-15-15 0-15-15 0 15-15 15 15 0 15 15M62 205q0-10 10-10-10 0-10-10 0 10-10 10 10 0 10 10" fill="#ffda86"/>'+
    '<g transform="translate(156 119) rotate(-12)">'+
    '<rect x="-68" y="-62" width="136" height="136" rx="33" fill="#34207f"/>'+
    '<rect x="-68" y="-70" width="136" height="136" rx="33" fill="url(#'+id+'-panel)" stroke="#b4a9ff" stroke-width="2"/>'+
    '<g transform="translate(0 1) rotate(24)"><rect x="-41" y="-39" width="82" height="82" rx="19" fill="#a95427"/>'+
    '<rect x="-41" y="-44" width="82" height="82" rx="19" fill="url(#'+id+')" stroke="#ffecb6" stroke-width="2"/>'+
    '<g fill="#61317e"><circle cx="-21" cy="-24" r="7"/><circle cx="21" cy="-24" r="7"/><circle cx="0" cy="-3" r="7"/><circle cx="-21" cy="18" r="7"/><circle cx="21" cy="18" r="7"/></g></g></g>'+
    '<g transform="translate(361 56) rotate(10)"><rect x="-48" y="-31" width="96" height="72" rx="20" fill="#35538f"/>'+
    '<rect x="-48" y="-37" width="96" height="72" rx="20" fill="#91f0dc" stroke="#d2fff5" stroke-width="2"/>'+
    '<path d="M-17 1l12 12 23-26" stroke="#225967" stroke-width="8" stroke-linejoin="round"/></g>'+
    '<g transform="translate(379 181) rotate(-7)"><rect x="-48" y="-30" width="96" height="72" rx="20" fill="#9f356a"/>'+
    '<rect x="-48" y="-36" width="96" height="72" rx="20" fill="#ff99a6" stroke="#ffcad8" stroke-width="2"/>'+
    '<path d="M0-15C-10-29-35-16-16 5L0 21 16 5C35-16 10-29 0-15" fill="#932c59"/></g></g></svg>'
 }
 // Opening the builder starts on the user's own work when there is any.
 // Back from an editor keeps the selected shelf and its search.
 let shelf='',findText=''
 function resetGallery(){shelf='';findText='';removing=null}
 const normalize=s=>s.trim().toLowerCase().replaceAll('ё','е')
 const found=label=>!findText||normalize(findText).split(/\s+/).every(word=>normalize(label).includes(word))
 const plural=new Intl.PluralRules('ru')
 const nodeCount=n=>n+t({one:' узел',few:' узла',many:' узлов'}[plural.select(n)],n===1?' node':' nodes')
 const questionCount=n=>n+t({one:' вопрос',few:' вопроса',many:' вопросов'}[plural.select(n)],n===1?' question':' questions')
 function gameRow(key,game,title,description,controls=''){
   const kind=game.editorFormat
   const [mark,label]=typeof kind==='string'&&Object.hasOwn(focuses,kind)?workshop.genres()[kind]:[controls?'edit':'nodes','']
   const info=kind==='quiz'&&Quiz.read(game)?questionCount(game.nodes.length/5):nodeCount(game.nodes.length)
   return entry(stKey(key),mark,title,label?description+' · '+label:description,info,controls)
 }
 function entry(attr,mark,title,description,meta='',controls=''){
   const label=[title,description,meta].join(' ')
   return '<div class="st-entry" data-find="'+esc(label)+'"'+(found(label)?'':' hidden')+'>'+
    '<button type="button" class="st-open" '+attr+'><span class="st-mark">'+icon(mark)+'</span>'+
    '<span class="st-copy"><b>'+esc(title)+'</b>'+hint(description)+'</span>'+
    (meta?'<span class="st-meta">'+esc(meta)+'</span>':'')+icon('arrow')+'</button>'+controls+'</div>'
 }
 const stKey=key=>'data-studio="'+esc(key)+'"'
 function projectRows(saved,boardDraft){
   const work=drafts.map(d=>{
    const title=d.p.title||t('Без названия','Untitled')
    const controls=removing===d.uid?
     button('discard:'+d.uid,t('Удалить','Delete'),'','danger')+tool('keep',t('Отмена','Cancel'),'close'):
     tool('remove:'+d.uid,t('Удалить черновик','Delete draft')+' · '+title,'trash')
    return gameRow('resume:'+d.uid,d.p,title,t('Черновик','Draft'),'<div class="st-draft">'+controls+'</div>')
   })
   if(boardDraft)work.push(entry('data-go="routeDraft"','grid',boardDraft.title||t('Без названия','Untitled'),t('Черновик поля','Board draft')))
   for(const {g,i} of saved){
    if(g.game==='route')work.push(entry('data-go="routeEdit:'+i+'"','grid',g.title,t('Поле с маршрутом','Board with a route')))
    if(g.game==='town')work.push(entry('data-go="editor:'+i+'"','moon',g.title,t('Своя Мафия','Custom Mafia')))
    if(g.game==='flow')work.push(gameRow('edit:'+i,g,g.title,t('Игра со схемой','Game with a graph')))
   }
   return work.join('')
 }
 function templateRows(){
   const valley=Strategy.example(t)
   const packs=flowPacks(t)
   return [
    ['quest','book',t('Приключение со схемой','Adventure graph'),t('Развилки, роли, карты и поле','Branches, roles, cards and a board')],
    ['cards','cards',t('Карточная игра','Card game'),t('Розыгрыш карт и подсчёт очков','Play cards and score points')],
    ['strategy','grid',t('Стратегия на поле','Board strategy'),t('Ресурсы, торги, территории и постройки','Resources, bidding, territory and buildings')],
    ['race','dice',t('Гонка на поле','Board race'),t('Броски кубика и движение фишек','Roll dice and move pieces')],
    ['council','users',t('Игра со скрытыми ролями','Hidden roles'),t('Обсуждение и голосование','Discussion and voting')]
   ].map(([key,mark,kind,info])=>entry(stKey('new:'+key),mark,kind,(key==='strategy'?valley:packs[key]).title+' · '+info,nodeCount((key==='strategy'?valley:packs[key]).nodes.length))).join('')
 }
 function exampleRows(){
   const example=entry('data-go="routeDemo"','grid',t('Острова маяков','Lighthouse Islands'),
     t('Поле по фото с маршрутом и событиями на клетках.','A board made from a photo with a route and landing events.'))
   return example+Object.entries(window.gameExamples?.(t)||{}).map(([key,game])=>{
    const mark=key==='mafia'?'moon':key==='backgammon'?'grid':game.decks?.length||game.nodes.some(n=>n.type==='table'||n.type==='card')?'cards':'book'
    return entry(stKey('example:'+key),mark,game.title,game.description,nodeCount(game.nodes.length))
   }).join('')
 }
 function gallerySearch(){
  const prompt=t('Поиск во вкладке','Search this tab')
  return '<label class="section-find">'+icon('search')+'<input id="st-find" type="search" autocomplete="off" maxlength="80" aria-controls="st-entries" aria-label="'+prompt+'" placeholder="'+prompt+'" value="'+esc(findText)+'"></label>'
 }
 const gallery=()=>{
  const {saved,boardDraft,count}=studioProjects(drafts)
  if(!shelf)shelf=count?'mine':'templates'
  const shelves={mine:t('Проекты','Projects'),templates:t('Шаблоны','Templates'),examples:t('Примеры','Examples')}
  const tabs=Object.entries(shelves).map(([key,label])=>button('shelf:'+key,label,'','quiet st-switch',
   'aria-pressed="'+(shelf===key)+'" aria-controls="st-entries"')).join('')
  const entries=shelf==='mine'?projectRows(saved,boardDraft):shelf==='templates'?templateRows():exampleRows()
  const step=(attr,i,title,text)=>'<button type="button" class="st-path" '+attr+'>'+icon(i)+'<span class="st-copy"><b>'+title+'</b>'+hint(text)+'</span>'+icon('arrow')+'</button>'
  const build=t('Создать игру','Create game')
  return '<div class="st-gallery">'+
   '<section class="st-start"><div class="st-guide"><h2>'+t('Выберите формат','Choose a format')+'</h2>'+
    '<div class="st-formats">'+Object.entries(workshop.genres()).map(([kind,[i,label,about]])=>
      '<button class="st-format" type="button" data-studio="format:'+kind+'" title="'+esc(about)+'">'+icon(i)+'<span>'+esc(label)+'</span></button>').join('')+'</div>'+
    '<p>'+t('Или настройте правила с пошаговым мастером.','Or set the rules with guided setup.')+'</p>'+
    '<div class="st-call">'+button(workshop?'wizard':'new:blank',build,'plus','primary',workshop?'aria-haspopup="dialog"':'')+'</div></div>'+
   '<div class="st-paths">'+
    step('data-go="routeNew"','grid',t('Поле по фото','Board from a photo'),t('Загрузите поле и отметьте маршрут','Upload a board and trace the route'))+
    step('data-go="editor"','moon',t('Своя Мафия','Custom Mafia'),t('Настройте роли и голосование','Set up roles and voting'))+
    step(stKey('new:blank'),'nodes',t('С чистого листа','Start from scratch'),t('Все инструменты и схема игры','All tools and the game graph'))+
   '</div></section>'+
   '<section class="st-browser"><div class="st-shelf-bar"><nav aria-label="'+t('Разделы конструктора','Builder sections')+'">'+tabs+'</nav></div>'+
    (shelf==='examples'?'<p class="st-caption">'+t('Откройте копию игры и изучите её схему. Правила можно менять в узле «Настольная игра».','Open a copy to explore the graph. Use the Table game node to change the rules.')+'</p>':'')+
    '<div id="st-entries" role="group" aria-label="'+shelves[shelf]+'">'+entries+'</div>'+
    '<div class="panel section-empty st-nothing" role="status">'+
    (entries?icon('search')+'<h2>'+t('Ничего не найдено','No matches')+'</h2><p>'+t('Попробуйте другой запрос или выберите другую вкладку.','Try another search or switch tabs.')+'</p>'+
     '<button type="button" class="btn" data-clear-section>'+t('Сбросить поиск','Clear search')+'</button>':
     icon('folder')+'<h2>'+t('У вас пока нет проектов','No projects yet')+'</h2><p>'+t('Здесь появятся черновики и доступные для редактирования игры из раздела «Мои игры».','Your drafts and editable titles from My games will appear here.')+'</p>')+
    '</div></section></div>'
 }
 root.addEventListener('input',e=>{
   if(e.target.id!=='st-find')return
   findText=e.target.value
   for(const row of root.querySelectorAll('.st-entry'))row.hidden=!found(row.dataset.find)
 })
 // Strings are immutable. Share the photo data between undo steps instead of
 // re-encoding the entire photo collection on every edit.
 const draftCopy=()=>p.decks?{...clone({...p,decks:undefined}),decks:p.decks.map(d=>({...d,cards:d.cards.map(c=>({...c}))}))}:clone(p)
 const write=()=>{
   const entries=[{uid,p:draftCopy(),source},...drafts.filter(d=>d.uid!==uid)]
   drafts=entries
   ok=store('designs',entries)
   if(!ok)show(t('Черновик только в памяти. Освободите место.','Draft in memory only. Free up storage.'))
 }
 let preset=''
 function open(pack,origin=null,id=gen(),template='',position=null){
  painter.reset()
  p=clone(pack);chooseDeck();p.abilities??=[];for(const node of p.nodes)if(node.type==='card')node.operation??='play';source=origin;uid=id;sel=p.start;tab='graph';link=null;insert=null;toolbox='';history=[];future=[];batch='';camera=null;list=false;ok=true
  preset=template
  questions=Quiz.read(p)?.questions||null
  format=typeof p.editorFormat==='string'&&Object.hasOwn(focuses,p.editorFormat)&&(p.editorFormat!=='quiz'||questions)?p.editorFormat:''
  expanded=!!position?.expanded&&format!=='quiz'
  questionIndex=0
  if(format)tab=Object.keys(formatTabs())[0]
  if(position){
   sel=p.nodes[position.node].id;tab=position.tab;list=position.list
   if(!Object.hasOwn(formatTabs(),tab))tab=Object.keys(formatTabs())[0]
   if(questions&&Number.isInteger(position.question))questionIndex=Math.min(questions.length-1,Math.max(0,position.question))
   chooseDeck(position.deck,position.card)
   if(position.camera){
    const [x,y,z,width,height]=position.camera
    camera={x,y,z,width,height}
   }
  }
  testSeats=Math.max(1,Math.min(12,total()));testBots=p.bots!=='off'
  go('forge')
  restoreView(position)
 }
 function restoreView(position){
  if(position){
   const pane=$('.st-inspect'),rows=$('.st-list')
   if(pane)pane.scrollTop=position.panel
   if(rows)rows.scrollTop=position.rows
   window.scrollTo(0,position.scroll)
  }
 }
 function checkpoint(){
  if(root.dataset.page!=='forge'||!p||!ok)return null
  const saved=drafts.some(d=>d.uid===uid)
  const libraryId=/^[a-f0-9]{32}$/.test(source?.meta?.id)?source.meta.id:null
  const project=saved?uid:preset||(libraryId?'library:'+libraryId:uid)
  // An untouched template is reproducible. Other unsaved imports need a
  // draft of their own. Retain any projects added in another tab.
  if(!saved&&project===uid){
   const current=read('designs',[])
   if(!Array.isArray(current)||current.some(d=>d.uid===uid))return null
   const entries=[{uid,p:draftCopy(),source},...current]
   if(!store('designs',entries))return null
   drafts=entries
  }
  return {project,tab,node:p.nodes.indexOf(selected()),list,deck:deckIndex,card:spot,expanded,question:questionIndex,
   camera:camera&&[camera.x,camera.y,camera.z,camera.width,camera.height],
   scroll:window.scrollY,panel:$('.st-inspect')?.scrollTop||0,rows:$('.st-list')?.scrollTop||0}
 }
 function resumeCheckpoint(pos){
  if(!pos||typeof pos.project!=='string'||typeof pos.tab!=='string'||!Object.hasOwn(sections(),pos.tab)&&!['scenes','dice','quiz','strategy'].includes(pos.tab)||
    typeof pos.list!=='boolean'||![pos.node,pos.deck,pos.card].every(i=>Number.isSafeInteger(i)&&i>=0)||
    ![pos.scroll,pos.panel,pos.rows].every(n=>Number.isFinite(n)&&n>=0))return false
  const c=pos.camera
  if(c!==null&&(!Array.isArray(c)||c.length!==5||!c.every(Number.isFinite)||c[2]<.08||c[2]>1.7||c[3]<=0||c[4]<=0))return false
  const template=/^(new|example):[a-z0-9_-]+$/i.test(pos.project)
  let doc
  if(template){
   const [kind,key]=pos.project.split(':')
   if(kind==='new')doc={p:templatePack(key)}
   else{
     const packs=window.gameExamples(t)
     if(!Object.hasOwn(packs,key))return false
     doc={p:packs[key]}
   }
  }else if(/^library:[a-f0-9]{32}$/.test(pos.project)){
   const source=library().find(g=>g.meta?.id===pos.project.slice(8))
   doc={p:source,source}
  }else if(/^[a-f0-9]{32}$/.test(pos.project))doc=drafts.find(d=>d.uid===pos.project)
  // An unfinished graph can have validation errors and still be editable.
  const pack=doc?.p
  const known=types()
  if(pack?.game!=='flow'||!Array.isArray(pack.nodes)||!pack.nodes[pos.node]||
    !pack.nodes.every(n=>n&&Object.hasOwn(known,n.type))||!pack.nodes.some(n=>n.id===pack.start)||
    ![pack.roles,pack.cards,pack.stats,pack.items].every(Array.isArray))return false
  open(pack,doc.source,doc.uid,template?pos.project:'',pos)
  return true
 }
 function edit(i){
  const g=library()[i],d=drafts.find(v=>samePack(v.source,g))
  if(g?.game==='flow')open(d?d.p:g,g,d?.uid)
 }
 function snapshot(){return {p:draftCopy(),sel,tab,deckIndex,spot,expanded,questionIndex}}
 function before(id=''){
  if(!id||batch!==id){
   history.push(snapshot());if(history.length>60)history.shift()
   future=[]
  }
  batch=id
 }
 function restore(from,to){
  if(!from.length)return
  to.push(snapshot())
  const s=from.pop()
  expanded=s.expanded;questionIndex=s.questionIndex;questions=Quiz.read(s.p)?.questions||null
  p=s.p;chooseDeck(s.deckIndex,s.spot);tab=s.tab;sel=s.sel;toolbox='';link=null;batch='';write();redraw(true)
 }
 function header(){
  return '<header class="st-top"><button class="btn round" data-go="back" aria-label="'+t('Назад','Back')+'">'+icon('back')+'</button><div class="st-name"><b>'+esc(p.title||t('Без названия','Untitled'))+'</b><small></small></div>'+
  row(tool('undo',t('Отменить','Undo'),'undo',!history.length)+tool('redo',t('Повторить','Redo'),'redo',!future.length)+navTrigger())+
  editorActions('studio')+'</header>'
 }
 function nav(){
  const all=formatTabs()
  const mode=!format||questions?'':button('expanded',expanded?t('По формату','Focused'):t('Все разделы','All sections'),'settings','st-mode','aria-pressed="'+expanded+'"')
  return '<nav class="st-nav'+(format?' st-focused':'')+'">'+Object.entries(all).map(([k,[label,i]])=>button('tab:'+k,label,i,'','aria-pressed="'+(k===tab)+'"')).join('')+
   '<select aria-label="'+t('Раздел конструктора','Editor section')+'" id="st-section">'+Object.entries(all).map(([k,[label]])=>'<option value="'+k+'" '+(tab===k?'selected':'')+'>'+label+'</option>').join('')+'</select>'+
   mode+'<button class="btn st-state" data-studio="issues"></button></nav>'
 }
 function body(){
  if(!Object.hasOwn(formatTabs(),tab))expanded=true
  const items=new Set([...p.items,...p.nodes.filter(n=>n.type==='purchase'||n.type==='effect'&&n.action==='give').map(n=>n.key)])
  const test=toolbox==='test'&&tab!=='graph'?'<section class="panel stack st-try">'+inspector()+'</section>':''
  return nav()+'<div id="st-errors" role="status" hidden></div>'+test+
    (tab==='quiz'?quizPanel():tab==='scenes'?scenePanel():tab==='dice'?dicePanel():tab==='graph'?graph():resources())+
    '<datalist id="st-items">'+[...items].filter(Boolean).map(name=>'<option value="'+esc(name)+'"></option>').join('')+'</datalist>'
 }
 const pathOf=(path,obj=p)=>path.split('.').reduce((value,k)=>value[k],obj)
 const nodePath=()=> 'nodes.'+p.nodes.indexOf(selected())+'.'
 const nodeTitle=n=>n.title||types()[n.type][0]
 function field(path,label,spec=40,fallback=''){
   const value=pathOf(path,path.startsWith('decks.')?{decks:decks()}:p)??fallback,attrs=' data-bind="'+path+'" '
   let control
   if(typeof spec==='number'){
     control=spec>90?'<textarea rows="'+(spec>500?4:3)+'" maxlength="'+spec+'"'+attrs+'>'+esc(value)+'</textarea>':
      '<input type="text" maxlength="'+spec+'" value="'+esc(value)+'"'+attrs+'>'
   }else if(Array.isArray(spec)){
     control='<input type="number" step="1" min="'+spec[0]+'" max="'+spec[1]+'" value="'+esc(value)+'"'+attrs+'>'
   }else{
     control='<select '+attrs+'>'+Object.entries(spec).map(([id,title])=>'<option value="'+esc(id)+'" '+(String(value)===id?'selected':'')+'>'+esc(title)+'</option>').join('')+'</select>'
   }
   return '<label class="field">'+esc(label)+control+'</label>'
 }
 const pair=s=>'<div class="st-pair">'+s+'</div>'
 const group=(title,desc,inside)=>'<section class="stack panel"><div class="st-resource-heading">'+icon(sections()[tab][1])+'<h3>'+esc(title)+'</h3></div>'+
   hint(desc)+(tab==='game'?'<div class="stack st-resource-body">'+inside+'</div>':inside)+'</section>'
 const trash=(k,i)=>tool('drop:'+k+':'+i,t('Удалить','Remove'),'trash')
 const countLabel=()=>t('Количество','Count')
 const cap={roles:12,stats:8,items:20,abilities:10}
 const add=(k,label)=>button('add:'+k,label,'plus','',''+(p[k].length>=cap[k]?'disabled':''))
 const line=(head,inside)=>'<div class="stack st-line"><div class="split">'+head+'</div>'+inside+'</div>'
 // Old single-deck games become named decks only when the author edits them.
 let deckIndex=0,cardPage=0,spot=0,removeDeck=false
 const perPage=8
 const deckName=i=>t('Колода ','Deck ')+(i+1)
 const decks=()=>p.decks??(p.cards.length?[{id:'d1',name:deckName(0),cards:p.cards,copies:1,deal:p.deal,face:'paper',back:'violet'}]:[])
 function materialize(){
  if(!p.decks){p.decks=decks();p.cards=[];p.deal=0}
 }
 function chooseDeck(i=0,card=0){
  deckIndex=Math.max(0,Math.min(i,decks().length-1))
  spot=Math.max(0,Math.min(card,(decks()[deckIndex]?.cards.length||1)-1))
  cardPage=Math.floor(spot/perPage);removeDeck=false
 }
 const cardTotal=d=>d.cards.reduce((sum,c)=>sum+Number(c.count),0)*Number(d.copies)
 function deckTab(d,i){
  return '<button class="dk-tab" type="button" data-studio="dkSelect:'+i+'" aria-pressed="'+(i===deckIndex)+'">'+DeckKit.back(d)+
   '<span><b>'+esc(d.name||deckName(i))+'</b><small>'+t('Карт · ','Cards · ')+cardTotal(d)+'</small></span></button>'
 }
 const deckUses=id=>p.nodes.filter(n=>n.deck===id&&(n.type==='card'||n.action==='draw'||n.source==='hand'))
 function deckField(k,n){
  const list=decks()
  if(!list.length)return ''
  if(!p.decks)return hint(t('Используется единственная колода.','Uses the only deck.'))
  const draw=n.action==='draw',options=Object.fromEntries(list.map((d,i)=>[d.id,(i+1)+' · '+d.name]))
  return field(k+'deck',draw?t('Откуда добрать','Draw from'):t('Колода','Deck'),
   {'':draw?t('Первая колода','First deck'):t('Все колоды','All decks'),...options})
 }
 const photoBudget=1700000
 function photoControl(key,title,src){
  const many=key==='batch',single=Number.isInteger(key),thumb=src?DeckKit.photo(src):''
  const label=many?title:(thumb?t('Заменить фото','Replace photo'):t('Загрузить фото','Upload photo'))+' · '+title
  const text=many?title:single?'':thumb?t('Заменить','Replace'):t('Добавить','Upload')
  const edit=t('Редактировать фото','Edit photo')+' · '+title
  const clear=t('Убрать фото','Remove photo')+' · '+title
  return '<div class="dk-pick">'+
    '<input type="file" data-photo="'+key+'" hidden accept="image/jpeg,image/png,image/webp"'+(many?' multiple':'')+'>'+
    '<button type="button" class="btn dk-upload" data-studio="dkPick:'+key+'" aria-label="'+esc(label)+'" title="'+esc(label)+'">'+
     (thumb||icon('upload'))+esc(text)+'</button>'+
    (thumb?tool('dkEdit:'+key,edit,'edit')+tool('dkClear:'+key,clear,'close'):'')+'</div>'
 }
 const photoStatus=()=>'<small class="dk-photo-status" role="status" hidden></small>'
 function photoSettings(d){
  const back=t('Фото рубашки','Back photo'),face=t('Фото лицевой стороны','Default face photo')
  return '<div class="dk-photos">'+
    '<div class="field"><span>'+face+'</span>'+photoControl('facePhoto',face,d.facePhoto)+'</div>'+
    '<div class="field"><span>'+back+'</span>'+photoControl('backPhoto',back,d.backPhoto)+'</div>'+
    photoStatus()+'</div>'+
   hint(t('У всех карт одна рубашка. Для лицевой стороны можно выбрать общее фото и заменить его на отдельных картах. Подойдут JPG, PNG и WebP до 16 МБ.',
          'A card’s own photo overrides the default. Remove it to use the default again. Choose JPG, PNG or WebP up to 16 MB.'))
 }
 async function importPhotos(input,edit=false){
  if(!input||input.disabled)return
  const key=input.dataset.photo,bulk=key==='batch',start=bulk?0:Number(key)
  const d=decks()[deckIndex],cards=Number.isInteger(start)
  const files=edit?[cards?d.cards[start].photo:d[key]]:Array.from(input.files)
  input.value=''
  if(!files[0])return
  const title=cards?t('Фото карты','Card photo')+' · '+(start+1):
   key==='backPhoto'?t('Фото рубашки','Back photo'):t('Общее фото','Shared face photo')
  const trigger='[data-studio="'+(edit?'dkEdit:':'dkPick:')+key+'"]'
  const status=input.closest('.dk-entry,.dk-photos,.dk-batch').querySelector('.dk-photo-status')
  const report=(msg,error=true)=>{
    status.hidden=false;status.classList.toggle('danger',error);status.textContent=msg
  }
  if(cards&&files.length>d.cards.length-start)return report(t('Слишком много фото. Карт в колоде · ','Too many photos. Cards in this deck · ')+d.cards.length)
  if(bulk)files.sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))
  const old=cards?d.cards.slice(start,start+files.length).map(c=>c.photo):[d[key]]
  let free=photoBudget-Games.flow.photoChars(p)+old.reduce((sum,s)=>sum+(s?.length||0),0)
  const noSpace=t('Мало места для фото. Уберите часть снимков или выберите меньшие файлы.','Not enough room for photos. Remove some photos or choose smaller files.')
  // Keep enough room for the rest of this deck when photos are added singly.
  const unfilled=d.cards.filter(c=>!c.photo).length+Number(!d.backPhoto)+Number(!d.facePhoto)-old.filter(s=>!s).length
  const result=[],controls=root.querySelectorAll('.dk-pick button,.dk-pick input')
  controls.forEach(el=>el.disabled=true)
  try{
   // Decode one file at a time. Commit the whole batch as a single undo step
   // and discard it if the author changes decks or closes the editor.
   for(const file of files){
    const budget=Math.min(30000,Math.floor(free/(files.length-result.length+unfilled)))
    if(budget<1024)return report(noSpace)
    report(t('Обработка фото · ','Processing photo · ')+(result.length+1)+' / '+files.length,false)
    const src=files.length===1?await PhotoEditor.card(file,budget,{t,icon,title}):await DeckKit.readPhoto(file,budget)
    if(!input.isConnected)return
    if(!src||edit&&src===file){status.hidden=true;return}
    if(src.length>budget)return report(noSpace)
    free-=src.length
    result.push(src)
   }
  }catch(err){
   const msg=err.message==='size'?t('До 16 МБ и 32 мегапикселей на фото.','Each photo must be under 16 MB and 32 megapixels.'):
    err.message==='fit'?noSpace:t('Не удалось прочитать фото. Выберите JPG, PNG или WebP.','Cannot read the photo. Choose JPG, PNG or WebP.')
   return report((files[result.length].name||title)+' · '+msg)
  }finally{
   controls.forEach(el=>el.disabled=false)
   if(input.isConnected)$(trigger)?.focus({preventScroll:true})
  }
  before();materialize()
  const target=p.decks[deckIndex]
  if(cards){
   result.forEach((src,i)=>target.cards[start+i].photo=src)
   chooseDeck(deckIndex,start)
  }else target[key]=result[0]
  changed()
  $(trigger)?.focus({preventScroll:true})
  if(bulk&&ok)show(t('Загружено фото · ','Photos added · ')+result.length)
 }
 function deckPanel(){
  const list=decks(),d=list[deckIndex]
  const presets=DeckKit.sizes.map(size=>'<option value="'+size+'">'+size+' · '+
    ({24:t('от девятки','9 to ace'),32:t('от семёрки','7 to ace'),36:t('от шестёрки','6 to ace'),52:t('от двойки','2 to ace'),54:t('с джокерами','with jokers')})[size]+'</option>').join('')
  const tabs='<div class="dk-tabs">'+list.map(deckTab).join('')+'</div>'
  const actions=list.length===8?hint(t('Добавлены все 8 колод.','All 8 decks are in use.')):
   '<div class="dk-new"><select id="dk-preset" aria-label="'+t('Состав новой колоды','New deck composition')+'"><option value="0">'+t('Свой состав','Custom cards')+'</option>'+presets+'</select>'+
    button('dkAdd',t('Добавить колоду','Add deck'),'plus',!d?'primary':'')+'</div>'
  const top=group(t('Колоды','Decks'),t('У каждой колоды своя раздача, рубашка и сброс. Можно собрать до 8 колод и 2 000 карт в сумме.','Each deck has its own deal, back and discard pile. Add up to 8 decks and 2,000 cards in total.'),(d?tabs:'')+actions)
  if(!d)return top
  const k='decks.'+deckIndex+'.'
  const head='<div class="split"><h3>'+deckName(deckIndex)+'</h3>'+row(
    tool('dkClone',t('Дублировать колоду','Duplicate deck'),'duplicate',list.length===8)+tool('dkRemove',t('Удалить колоду','Remove deck'),'trash'))+'</div>'
  const uses=deckUses(d.id)
  const removal=removeDeck?'<div class="stack compact output">'+(uses.length?
   hint(t('Сначала смените колоду в узлах ','Change the deck first on nodes ')+uses.map(pos).join(', '))+button('dkKeep',t('Понятно','Got it')):
   hint(t('Удалить колоду со всеми картами?','Remove this deck and all its cards?'))+pair(button('dkKeep',t('Отмена','Cancel'))+button('dkConfirm',t('Удалить','Delete'),'trash','danger')))+'</div>':''
  const settings=field(k+'name',t('Название колоды','Deck name'))+
   pair(field(k+'copies',t('Комплектов в колоде','Sets in this deck'),[1,8])+field(k+'deal',t('Карт каждому на старте','Cards per player at start'),[0,10]))+
   pair(field(k+'face',t('Лицевая сторона','Card face'),{paper:t('Бумага','Paper'),mint:t('Мята','Mint'),night:t('Ночь','Midnight'),ivory:t('Пергамент','Parchment')})+
    field(k+'back',t('Рубашка','Card back'),{violet:t('Аметист','Amethyst'),ruby:t('Рубин','Ruby'),teal:t('Бирюза','Turquoise'),gold:t('Янтарь','Amber')}))
  const pages=Math.ceil(d.cards.length/perPage),start=cardPage*perPage
  const page=pages<2?'':row(tool('dkPage:'+(cardPage-1),t('Предыдущие карты','Previous cards'),'back',!cardPage)+
    '<span class="dk-pages">'+(cardPage+1)+' / '+pages+'</span>'+tool('dkPage:'+(cardPage+1),t('Следующие карты','Next cards'),'arrow',cardPage===pages-1))
  const items=d.cards.slice(start,start+perPage).map((_,j)=>{
   const i=start+j,path=k+'cards.'+i+'.'
   const name=t('Карта ','Card ')+(i+1)
   return '<div class="dk-entry" data-card-row="'+i+'">'+field(path+'name',name)+field(path+'symbol',t('Знак','Symbol'),DeckKit.symbols(t))+
    field(path+'value',t('Значение','Value'),[-99,99])+field(path+'count',t('Копий','Copies'),[1,40])+
    '<div class="field dk-single"><span>'+t('Фото','Photo')+'</span>'+photoControl(i,name,d.cards[i].photo)+'</div>'+
    tool('dkDrop:'+i,t('Удалить карту ','Remove card ')+(i+1),'trash',d.cards.length===1)+photoStatus()+'</div>'
  }).join('')
  return top+'<section class="stack panel dk-settings">'+head+
   (workshop?button('visual',t('Визуальный редактор','Visual editor'),'cards','primary'):'')+removal+settings+photoSettings(d)+'</section>'+
   '<section class="stack panel dk-contents"><div class="split"><h3>'+t('Состав','Cards')+'</h3>'+page+'</div>'+
    '<div class="dk-batch">'+photoControl('batch',t('Загрузить несколько фото','Upload multiple card photos'))+
     hint(t('Фото распределятся с первой карты по именам файлов и заменят прежние снимки. Например, 1.jpg, 2.jpg, 10.jpg.',
            'Photos replace images starting at card 1, sorted by filename. For example, 1.jpg, 2.jpg, 10.jpg.'))+photoStatus()+'</div>'+
    hint(t('Копии каждой карты умножаются на число комплектов. При розыгрыше значение карты прибавляется к выбранной шкале.','Each card’s copies are multiplied by the number of sets. Playing a card adds its value to a stat.'))+items+
    button('dkCard',t('Добавить карту','Add card'),'plus','',''+(d.cards.length>=80?'disabled':''))+'</section>'
 }
 function deckPreview(){
  const list=decks(),d=list[deckIndex]
  if(!d)return '<div class="dk-empty">'+art('cards')+'</div><h3>'+t('Соберите первую колоду','Build your first deck')+'</h3>'+
   hint(t('Добавьте свои карты или начните с готового набора. Любую карту можно переименовать и изменить её ценность.','Start with your own cards or a preset. Change any card’s name or value.'))
  const c=d.cards[spot]||d.cards[0],sum=list.reduce((s,d)=>s+cardTotal(d),0)
  return '<h3>'+esc(d.name||deckName(deckIndex))+'</h3>'+
    '<div class="dk-look">'+DeckKit.back(d)+'<div class="'+DeckKit.faceClass(d)+'">'+DeckKit.front(c,d,esc)+'</div></div>'+
    '<div class="dk-total"><span>'+t('В колоде','In deck')+'<b>'+cardTotal(d)+'</b></span><span>'+t('На старте','Per player')+'<b>'+esc(d.deal)+'</b></span><span>'+t('Во всей игре','Game total')+'<b>'+sum+'</b></span></div>'+
    (sum>2000?'<b class="danger" role="alert">'+t('Уменьшите тираж до 2 000 карт.','Reduce the total to 2,000 cards.')+'</b>':'')+
    hint(t('Выберите поле карты, чтобы увидеть её здесь. Для добора используйте узел «Эффект», для игры из руки — «Розыгрыш карты».','Focus a card field to preview it here. Draw with an Effect node and play from your hand with Play a card.'))+
    (p.nodes.some(n=>n.type==='table')?hint(t('Встроенные настольные игры используют собственные комплекты. Эти колоды работают в узлах схемы.','Built-in table games have their own sets. These decks are used by graph nodes.')):'')
 }
 function refreshDeck(){
  const sample=$('#st-example'),tabs=$('.dk-tabs')
  if(sample)sample.innerHTML=deckPreview()+button('tab:graph',t('К схеме','Back to graph'),'nodes')
  if(tabs)tabs.innerHTML=decks().map(deckTab).join('')
 }
 function deckAction(k,i,key){
  const list=decks(),d=list[deckIndex]
  if(k==='dkPick')return $('[data-photo="'+key+'"]')?.click()
  if(k==='dkEdit')return importPhotos($('[data-photo="'+key+'"]'),true)
  if(k==='dkClear'){
   before()
   if(Number.isInteger(i))delete d.cards[i].photo
   else delete d[key]
   changed()
   return $('[data-studio="dkPick:'+key+'"]')?.focus({preventScroll:true})
  }
  if(k==='dkSelect'){chooseDeck(i);return redraw()}
  if(k==='dkPage'){chooseDeck(deckIndex,i*perPage);return redraw()}
  if(k==='dkRemove'||k==='dkKeep'){removeDeck=k==='dkRemove';return redraw()}
  const newCard=i=>({name:t('Карта ','Card ')+(i+1),count:1,value:1})
  if(k==='dkAdd'||k==='dkClone'){
   if(list.length>=8)return
   if(k==='dkClone'&&Games.flow.photoChars(p)+Games.flow.photoChars({decks:[d]})>photoBudget)
    return show(t('Для копии колоды мало места. Уберите часть фото.','Not enough room to duplicate this deck. Remove some photos first.'))
   const size=Number($('#dk-preset').value),j=list.length
   let id=1
   while(list.some(d=>d.id==='d'+id))id++
   const next=k==='dkClone'?{...clone(d),name:d.name.slice(0,32)+t(' · копия',' · copy')}:
    {name:size?t('Классика · ','Classic · ')+size:deckName(j),copies:1,deal:j?0:Math.min(10,p.deal||0),
     face:['paper','night','mint','ivory'][j%4],back:['violet','ruby','teal','gold'][j%4],
     cards:size?DeckKit.preset(size,t):[newCard(0)]}
   before();materialize();p.decks.push({...next,id:'d'+id});chooseDeck(j);changed()
   const el=$('[data-bind="decks.'+j+'.name"]')
   el?.focus();el?.select()
  }else if(k==='dkConfirm'&&removeDeck&&!deckUses(d.id).length){
   before();materialize();p.decks.splice(deckIndex,1)
   if(!p.decks.length)delete p.decks
   chooseDeck(deckIndex);changed()
  }else if(k==='dkCard'&&d.cards.length<80){
   before();materialize()
   const n=d.cards.length
   d.cards.push(newCard(n));chooseDeck(deckIndex,n);changed()
   const el=$('[data-bind="decks.'+deckIndex+'.cards.'+n+'.name"]')
   el?.focus();el?.select()
  }else if(k==='dkDrop'&&d.cards.length>1){
   before();materialize();d.cards.splice(i,1);chooseDeck(deckIndex,i);changed()
  }
 }
 const awards=()=>p.achievements||[]
 const awardLimit=32
 const itemField=(path,label)=>field(path,label).replace('<input ','<input list="st-items" ')
 const variables=()=>p.variables||[]
 const conditions=()=>awards().flatMap(a=>a.trigger==='all'?a.conditions:[])
 const references=()=>[...p.nodes,...conditions()]
 const needsNumber=x=>x.type==='purchase'||x.action==='variableAdd'
 const usesVariable=x=>x.source==='variable'||x.trigger==='variable'||['variableSet','variableAdd'].includes(x.action)
 function selectVariable(x){
   if(!usesVariable(x)){delete x.variable;return}
   if(!variableRef(x)||needsNumber(x)&&variableRef(x).kind!=='number')x.variable=needsNumber(x)?numbered():0
   if(variableRef(x)?.kind==='flag'){
    x.amount=x.amount===0?0:1
    if(x.type!=='effect')x.op='eq'
   }
 }
 const flags=()=>({0:t('Выключен','Off'),1:t('Включён','On')})
 const variableRef=x=>variables()[x.variable]
 const numbered=()=>variables().findIndex(x=>x.kind==='number')
 const statField=(k,label=t('Характеристика','Stat'))=>field(k+'stat',label,Object.fromEntries(p.stats.map((s,i)=>[i,s.name])))
 const variableField=(k,cash=false)=>{
   const opts=Object.fromEntries(variables().flatMap((v,i)=>!cash||v.kind==='number'?[[i,v.name]]:[]))
   if(!Object.keys(opts).length)return button('tab:variables',t('Создать переменную','Set up variables'),'globe')
   return field(k+'variable',t('Общая переменная','Shared variable'),opts)
 }
 function compareFields(k,x){
   if(x.source==='variable'||x.trigger==='variable'){
     if(!variableRef(x))return ''
     if(variableRef(x).kind==='flag')return field(k+'amount',t('Состояние флага','Flag state'),flags())
   }
   return pair(field(k+'op',t('Сравнение','Compare'),{ge:'≥',eq:'=',lt:'<'})+field(k+'amount',t('Значение','Value'),[-999,999]))
 }
 const awardTriggers=()=>({node:t('Вход в узел','Reach a node'),win:t('Победа','Win')})
 const conditionTriggers=()=>({...awardTriggers(),stat:t('Характеристика','Stat'),item:t('Есть предмет','Has item'),variable:t('Общая переменная','Shared variable')})
 function conditionFields(a,i){
   return hint(t('Все условия должны выполниться у одного игрока. Посещения запоминаются, предметы и значения проверяются в момент получения.','All conditions must hold for one player. Node visits persist. Items and values are checked at the moment of unlocking.'))+
   a.conditions.map((c,j)=>{
     const k='achievements.'+i+'.conditions.'+j+'.'
     const trigger=field(k+'trigger',t('Что проверить','Check'),conditionTriggers())
     const target=c.trigger==='node'?field(k+'node',t('Узел','Node'),destinations()):c.trigger==='item'?itemField(k+'key',t('Предмет','Item')):
       c.trigger==='stat'?statField(k):c.trigger==='variable'?variableField(k):''
     const fields=c.trigger==='win'||c.trigger==='variable'&&!variables().length?trigger+target:pair(trigger+target)
     return '<section class="stack st-condition"><div class="split"><b>'+t('Условие ','Condition ')+(j+1)+'</b>'+
      (a.conditions.length>2?tool('removeCondition:'+i+':'+j,t('Убрать условие','Remove condition'),'trash'):'')+'</div>'+
      fields+(['stat','variable'].includes(c.trigger)?compareFields(k,c):'')+'</section>'
   }).join('')+(a.conditions.length<8?button('condition:'+i,t('Добавить условие','Add condition'),'plus'):'')
 }
 function describeCondition(c){
   if(c.trigger==='node')return t('Дойти до узла ','Reach node ')+destinations()[c.node]
   if(c.trigger==='win')return t('Выиграть партию','Win the game')
   if(c.trigger==='item')return t('Иметь предмет · ','Have item · ')+c.key
   const x=c.trigger==='stat'?p.stats[c.stat]:variableRef(c)
   if(!x)return t('Выберите переменную','Select a variable')
   return x.name+' '+({ge:'≥',eq:'=',lt:'<'})[c.op]+' '+(x.kind==='flag'?flags()[c.amount]:c.amount)
 }
 function winnersField(n,label){
   const modes={none:t('Без победителя','No winner'),all:t('Все игроки','All players'),turn:t('Активный игрок','Active player')}
   modes.score=t('Больше всех · ','Highest · ')+(p.stats[0]?.name||t('Очки','Points'))
   for(const role of p.roles){
     const team=role.team.trim()
     if(team)modes['team:'+team]=t('Команда · ','Team · ')+team
   }
   if(n.victory?.startsWith('team:')&&!modes[n.victory])modes[n.victory]=t('Выберите другую команду','Choose another team')
   if(p.nodes.some(x=>x.type==='table'))modes.table=t('Победители последнего стола','Last table winners')
   return field('nodes.'+p.nodes.indexOf(n)+'.victory',label,modes,Games.flow.victoryMode(p,n))
 }
 function achievementsPanel(){
   const ends=p.nodes.filter(n=>n.type==='end'),builtIn=window.standardMatch?.(p)
   const conditions=group(t('Достижения','Achievements')+' · '+awards().length+' / '+awardLimit,
    t('За вход в узел достижение получают все участники. За победу — только победители.','Everyone earns a node achievement when the group reaches it. Only winners earn a win achievement.'),
    awards().map((a,i)=>{
      const k='achievements.'+i+'.'
      return line('<b>'+t('Достижение ','Achievement ')+(i+1)+'</b>'+trash('achievements',i),
       pair(field(k+'title',t('Название','Name'),64)+field(k+'trigger',t('Условие','Trigger'),{...awardTriggers(),all:t('Все условия','All conditions')}))+
       (a.trigger==='node'?field(k+'node',t('Узел на схеме','Graph node'),destinations()):a.trigger==='all'?conditionFields(a,i):''))
    }).join('')+button('award',t('Добавить достижение','Add achievement'),'plus','',awards().length>=awardLimit?'disabled':''))
   return conditions+group(t('Кто побеждает','Who wins'),
    builtIn?t('Победителей определяют правила стола. При ничьей достижение за победу не выдаётся.','Table rules determine the winners. A tie does not earn a win achievement.'):
    ends.length?t('Выберите исход каждой ветки. Для поражения или ничьей оставьте «Без победителя».','Set the outcome for each ending. Leave losses and draws as “No winner”.'):
    t('Добавьте «Финал» на схему, чтобы выбрать победителей.','Add an Ending to the graph to choose winners.'),
    builtIn?'':ends.map(n=>winnersField(n,pos(n)+' · '+nodeTitle(n))).join(''))
 }
 // Editing a question rewrites only the generated nodes. Common settings,
 // authored tutorials and library provenance stay on the original pack.
 function syncQuiz(){
   p.nodes=Quiz.draft({...p,questions},Quiz.language(p)).nodes
   sel=p.start
 }
 function quizPanel(){
   const q=questions[questionIndex],limit=questions.length>=30
   const label=t('Вопрос ','Question ')+(questionIndex+1)
   const tools=row(
     tool('q:up',t('Переместить выше','Move up'),'arrow',!questionIndex)+
     tool('q:down',t('Переместить ниже','Move down'),'arrow',questionIndex===questions.length-1)+
     tool('q:copy',t('Дублировать вопрос','Duplicate question'),'duplicate',limit)+
     tool('q:remove',t('Удалить вопрос','Delete question'),'trash',questions.length===1))
   const list=questions.map((v,i)=>'<button type="button" class="st-choice" data-studio="q:select:'+i+'" aria-pressed="'+(i===questionIndex)+'">'+
    '<b>'+(i+1)+'</b><span>'+esc(v.question||t('Новый вопрос','New question'))+'</span></button>').join('')
   const answers=q.answers.map((value,i)=>{
     const title=t('Вариант ','Answer ')+(i+1)
     return '<div class="q-answer"><label title="'+t('Правильный ответ','Correct answer')+'">'+
       '<input type="radio" name="correct" data-q="correct" value="'+i+'" aria-label="'+t('Верный вариант ','Correct answer ')+(i+1)+'"'+(q.correct===i?' checked':'')+'></label>'+
       '<input type="text" data-q="answer:'+i+'" aria-label="'+title+'" placeholder="'+title+'" maxlength="64" value="'+esc(value)+'">'+
       tool('q:drop:'+i,t('Убрать вариант ','Remove answer ')+(i+1),'close',q.answers.length<=2)+'</div>'
   }).join('')
   return '<div class="st-author"><aside class="panel stack">'+
     field('title',t('Название викторины','Quiz title'),64)+
     '<div class="split"><h3>'+t('Вопросы','Questions')+'</h3><small>'+questions.length+' / 30</small></div>'+
     '<div class="st-choices">'+list+'</div>'+button('q:add',t('Добавить вопрос','Add question'),'plus','primary',limit?'disabled':'')+
     hint(t('Игроки отвечают по очереди. Побеждает тот, кто набрал больше очков.','Players take turns. The highest score wins.'))+'</aside>'+
     '<section class="panel stack q-card"><div class="split"><h3>'+label+'</h3>'+tools+'</div>'+
     '<label class="field">'+t('Текст вопроса','Question text')+'<textarea data-q="question" maxlength="500" rows="2">'+esc(q.question)+'</textarea></label>'+
     '<div class="stack compact" role="group" aria-labelledby="q-label"><b id="q-label">'+t('Варианты ответа','Answers')+'</b>'+
     hint(t('Отметьте один правильный ответ кружком слева.','Select the correct answer using the circle on the left.'))+answers+
     (q.answers.length<6?button('q:answer',t('Добавить вариант','Add answer'),'plus'):'')+'</div>'+
     '<label class="field">'+t('Очки за верный ответ','Points for a correct answer')+'<input type="number" step="1" min="1" max="99" data-q="points" value="'+esc(q.points??'')+'"></label>'+
     '<label class="field">'+t('Пояснение после ответа (необязательно)','Explanation after answering (optional)')+'<textarea data-q="explanation" maxlength="500" rows="2">'+esc(q.explanation)+'</textarea></label>'+
     '</section></div>'
 }
 function questionAction(k,i){
   const q=questions[questionIndex]
   if(k==='select'){
     questionIndex=Number(i);redraw()
     $('[data-studio="q:select:'+i+'"]').focus({preventScroll:true})
     return
   }
   before()
   let focus='question'
   if(k==='add'||k==='copy'){
     const item=k==='add'?{question:'',answers:['',''],correct:-1,points:1,explanation:''}:clone(q)
     questionIndex=k==='add'?questions.length:questionIndex+1
     questions.splice(questionIndex,0,item)
   }
   if(k==='remove'){
     questions.splice(questionIndex,1)
     questionIndex=Math.min(questionIndex,questions.length-1)
   }
   if(k==='up'||k==='down'){
     const next=questionIndex+(k==='up'?-1:1)
     questions.splice(next,0,...questions.splice(questionIndex,1))
     questionIndex=next
   }
   if(k==='answer'){focus='answer:'+q.answers.length;q.answers.push('')}
   if(k==='drop'){
     q.answers.splice(Number(i),1)
     if(q.correct===Number(i))q.correct=-1
     else if(q.correct>Number(i))q.correct--
     focus='answer:'+Math.min(i,q.answers.length-1)
   }
   syncQuiz();changed()
   const el=$('[data-q="'+focus+'"]')
   el.focus();if(k==='copy')el.select()
 }
 function editQuestion(el){
   const q=questions[questionIndex],[key,i]=el.dataset.q.split(':')
   before(el.dataset.q)
   if(key==='answer')q.answers[i]=el.value
   if(key==='correct')q.correct=Number(el.value)
   if(key==='points')q.points=el.value===''?null:el.valueAsNumber
   if(key==='explanation')q.explanation=el.value
   if(key==='question'){
     q.question=el.value
     $('.st-choice[aria-pressed=true] span').textContent=q.question||t('Новый вопрос','New question')
   }
   syncQuiz();write();check()
 }
 function scenePanel(){
   const scenes=p.nodes.filter(n=>['scene','end'].includes(n.type))
   if(!scenes.includes(selected()))sel=scenes[0].id
   const n=selected(),k=nodePath(),end=n.type==='end'
   const list=scenes.map(x=>'<button type="button" class="st-choice" data-studio="scene:'+x.id+'" aria-pressed="'+(n===x)+'">'+
     icon(x.type==='end'?'flag':'book')+'<span>'+esc(nodeTitle(x))+'</span></button>').join('')
   const branches=end?winnersField(n,t('Кто побеждает','Who wins')):
     field(k+'mode',t('Кто выбирает путь','Who decides'),{turn:t('Активный игрок','Active player'),host:t('Ведущий','Host'),vote:t('Голосование всех','Everyone votes')})+
     n.options.map((o,i)=>line('<b>'+t('Выбор ','Choice ')+(i+1)+'</b>'+tool('removeOption:'+i,t('Убрать выбор','Remove choice'),'trash',n.options.length<2),
       pair(field(k+'options.'+i+'.label',t('Текст кнопки','Button label'),64)+field(k+'options.'+i+'.next',t('Куда ведёт','Destination'),destinations()))+
       button('sceneAfter:'+i,t('Вставить сцену','Insert a scene'),'plus'))).join('')+
     (n.options.length<6?button('option',t('Добавить выбор','Add choice'),'plus'):'')
   return '<div class="st-author"><aside class="panel stack"><h3>'+t('Сцены и финалы','Scenes and endings')+'</h3>'+
     '<div class="st-choices">'+list+'</div>'+button('newEnding',t('Добавить финал','Add ending'),'flag')+
     hint(t('Выберите, куда ведёт каждый ответ. Броски и другие действия можно изменить в разделе «Схема».','Set where each choice leads. Edit rolls and other actions in Graph.'))+'</aside>'+
     '<section class="panel stack"><div class="split"><h3>'+types()[n.type][0]+'</h3>'+tool('delete',t('Удалить','Delete'),'trash',p.start===sel||scenes.length<2)+'</div>'+
     field(k+'title',end?t('Название финала','Ending title'):t('Название сцены','Scene title'),64)+
     field(k+'text',t('Текст для игроков','Text for players'),2000)+branches+'</section></div>'
 }
 function diceRules(){
   return workshop.directions({kind:'dice',threshold:p.nodes[1].amount,goal:p.nodes[3].amount})
 }
 function dicePanel(){
   return '<div class="st-resource"><article class="stack"><section class="panel stack"><h3>'+t('Гонка на кубиках','Dice race')+'</h3>'+
     field('title',t('Название игры','Game title'),64)+pair(
      field('nodes.1.amount',t('Успех на d6 от','Minimum roll on d6'),[2,6])+
      field('nodes.3.amount',t('Очков для победы','Points to win'),[1,99]))+
     field('nodes.0.text',t('Перед первым броском','Before the first roll'),2000)+
     field('nodes.5.text',t('Текст победы','Victory text'),2000)+'</section></article>'+
     '<aside class="panel stack"><h3>'+t('Правила партии','Game rules')+'</h3><p id="dice-preview">'+esc(diceRules())+'</p></aside></div>'
 }
 function resources(){
  if(tab==='strategy')return strategyEditor.render()
  const game=tab==='game',heroes=tab==='heroes',roles=tab==='roles',cards=tab==='cards',board=tab==='board'
  const val=t('Значение','Value'),name=t('Название','Name')
  let form=''
  if(game&&!questions)form=group(t('Об игре','About the game'),t('Эту информацию увидят перед началом партии.','Shown before starting a game.'),
    field('title',t('Название игры','Game title'),64)+field('description',t('Описание и цель','Description and goal'),500)+
    window.editorTutorialButton('data-studio="tutorial"',p.tutorial,t,icon)+
    field('start',t('Начальный узел','Start node'),destinations())+
    field('minPlayers',t('Минимум игроков','Minimum players'),[1,12],1)+
    (p.strategy?field('maxPlayers',t('Максимум игроков','Maximum players'),[1,12],12):'')+
    (source?button('copy',t('Сохранить как новую игру','Save as a new game'),'duplicate'):''))+
    group(t('Правила партии','Game rules'),t('Эти настройки действуют на весь сценарий. Правила встроенных игр задаются в узлах «Настольная игра».','These settings apply across the scenario. Set built-in games separately in their table nodes.'),scenarioRules())
  if(game&&questions)form=group(t('О викторине','About the quiz'),t('Правила и число участников за столом.','Rules and players at the table.'),
    field('title',t('Название викторины','Quiz title'),64)+field('description',t('Описание и цель','Description and goal'),500)+
    field('minPlayers',t('Минимум игроков','Minimum players'),[1,12],1)+window.editorTutorialButton('data-studio="tutorial"',p.tutorial,t,icon)+
    (source?button('copy',t('Сохранить как новую игру','Save as a new game'),'duplicate'):''))
  if(roles)form=group(t('Раздача ролей','Role assignment'),t('Роли раздаются случайно. Если мест больше, последняя роль повторяется. Для союзников укажите одинаковую команду.','Roles are shuffled. Extra seats repeat the last role. Give allies the same team.'),
    p.roles.map((r,i)=>{
     const k='roles.'+i+'.'
     return line('<b>'+t('Роль ','Role ')+(i+1)+'</b>'+(p.roles.length>1?trash('roles',i):''),
       pair(field(k+'name',name)+field(k+'count',countLabel(),[1,12]))+pair(field(k+'team',t('Команда','Team'))+field(k+'visibility',t('Кто видит роль','Role visibility'),{owner:t('Владелец','Owner'),team:t('Команда','Team'),host:t('И ведущий','Also host'),all:t('Все','Everyone')}))+
       field(k+'secret',t('Тайная цель или подсказка','Secret goal or clue'),400))
    }).join('')+add('roles',t('Добавить роль','Add role')))
  if(heroes)form=group(t('Лист героя','Character sheet'),t('Первая шкала ведёт счёт. Для личного кошелька добавьте шкалу «Монеты» и выберите её в узле «Покупка».','The first stat tracks score. For a personal wallet, add a Coins stat and select it in a Purchase node.'),
   p.stats.map((s,i)=>line('<b>'+ (i===0?t('Счёт','Score'):t('Характеристика ','Stat ')+(i+1))+'</b>'+(i?trash('stats',i):''),pair(field('stats.'+i+'.name',name)+field('stats.'+i+'.value',t('Начальное значение','Initial value'),[-999,999])))).join('')+add('stats',t('Добавить шкалу','Add stat')))+
   group(t('Инвентарь','Inventory'),t('Стартовые предметы каждого героя. Эффект может выдать или забрать предмет по его названию.','Each hero starts with these items. Give or take items by name.'),
    p.items.map((s,i)=>line('<b>'+t('Предмет ','Item ')+(i+1)+'</b>'+trash('items',i),field('items.'+i,name))).join('')+add('items',t('Добавить предмет','Add item')))
  if(heroes)form+=group(t('Способности','Abilities'),t('Каждый герой может активировать способность в свой ход один раз за действие, пока есть заряды.','Each hero may use an ability once per action on their turn while charges last.'),
    p.abilities.map((a,i)=>{
      const k='abilities.'+i+'.'
      return line('<b>'+t('Способность ','Ability ')+(i+1)+'</b>'+trash('abilities',i),
        field(k+'name',name)+field(k+'stat',t('Характеристика','Stat'),Object.fromEntries(p.stats.map((s,i)=>[i,s.name])))+
        pair(field(k+'amount',t('Изменение','Change'),[-99,99])+field(k+'uses',t('Заряды','Charges'),[1,9])))
    }).join('')+add('abilities',t('Добавить способность','Add ability')))
  if(cards)form=deckPanel()
  if(tab==='achievements')form=achievementsPanel()
  if(tab==='variables')form=group(t('Общие переменные','Shared variables'),
    t('Число хранит общую кассу или счётчик. Флаг запоминает событие, например открытие ворот. Изменяйте их через «Эффект», проверяйте через «Условие».','Use a number for pooled funds or a counter. A flag can remember whether a gate was opened. Update either with Effect and check with Condition.'),
    variables().map((x,i)=>{
     const k='variables.'+i+'.'
     return line('<b>'+t('Переменная ','Variable ')+(i+1)+'</b>'+trash('variables',i),
       pair(field(k+'name',name)+field(k+'kind',t('Тип','Type'),{number:t('Число','Number'),flag:t('Флаг','Flag')}))+
       pair(field(k+'value',t('Начальное значение','Initial value'),x.kind==='flag'?flags():[-999,999])+
        field(k+'visible',t('Видимость в игре','In-game visibility'),{true:t('Видна всем','Public'),false:t('Скрыта','Hidden')})))
    }).join('')+button('variable',t('Добавить переменную','Add variable'),'plus','',variables().length>=16?'disabled':''))
  if(board)return painter.render()
  if(tab==='bots')form=group(t('Игроки-боты','Bot players'),t('Боты голосуют, выбирают действия, бросают кубики и ходят по полю. При запуске можно оставить места людям.','Bots vote, choose, roll dice and move. You can still reserve seats for people.'),
    field('bots',t('Поведение','Behavior'),{off:t('Только люди','Humans only'),random:t('Случайный выбор','Random'),high:t('Предпочитать старшие карты','Prefer high cards')}))
  return '<div class="st-resource"><article class="stack">'+form+'</article><aside class="panel stack" id="st-example">'+sample()+'</aside></div>'
 }
 function sample(){
  if(questions)return '<h3>'+esc(p.title)+'</h3>'+hint(questionCount(questions.length))+'<p>'+esc(p.description)+'</p>'+
   button('tab:quiz',t('К вопросам','Back to questions'),'help')+button('advancedQuiz',t('Создать копию со схемой','Create graph copy'),'nodes')+
   hint(t('В копии будут доступны все инструменты. Исходная викторина сохранится в редакторе вопросов.','The copy opens with all tools. Your original stays in the quiz editor.'))
  let s=''
  if(tab==='variables'){
   s='<h3>'+t('Ресурсы стола','Shared resources')+'</h3>'+variables().map(v=>'<div class="output"><b>'+esc(v.name)+' · '+esc(v.kind==='flag'?flags()[v.value]:v.value)+'</b>'+
    hint(v.visible?t('Видна всем','Public'):t('Скрыта от игроков','Hidden from players'))+'</div>').join('')+
    hint(t('Для покупки за общие деньги добавьте узел «Покупка» и выберите «Общая касса». Личные деньги и стартовые предметы настраиваются в «Героях».','Choose Shared funds in a Purchase node to spend pooled money. Set up personal balances and starting items under Heroes.'))+
    button('tab:heroes',t('Перейти к героям','Go to heroes'),'users')
  }else if(tab==='achievements'){
   s='<h3>'+t('Как получить','How to earn')+'</h3>'+
    (awards().length?awards().map(a=>'<div class="output st-award">'+icon('crown')+'<div><b>'+esc(a.title||t('Без названия','Untitled'))+'</b>'+
      (a.trigger==='all'?a.conditions.map(c=>hint(describeCondition(c))).join(''):hint(describeCondition(a)))+'</div></div>').join(''):
      hint(t('Например, добавьте «Тайный ход» за вход в скрытую ветку или «Спасатели» за общую победу.','Try “Secret passage” for finding a hidden branch or “Rescuers” for a shared victory.')))
  }else if(tab==='cards'){
   s=deckPreview()
  }else if(tab==='roles'){
   s='<h3>'+t('Мест по ролям · ','Role slots · ')+total()+'</h3>'+p.roles.map(r=>'<div class="output"><b>'+esc(r.name)+' × '+esc(r.count)+'</b>'+hint(r.team||t('Без команды','No team'))+'</div>').join('')
  }else if(tab==='heroes'){
   s='<h3>'+t('Новый герой','New hero')+'</h3>'+p.stats.map(r=>'<div class="split"><span>'+esc(r.name)+'</span><b>'+esc(r.value)+'</b></div>').join('')+row(p.items.map(x=>'<span class="tag">'+esc(x)+'</span>').join(''))
  }else s='<div class="st-resource-art">'+studioArt()+'</div><h2>'+esc(p.title)+'</h2><p>'+esc(p.description)+'</p>'+hint(t('Узлов на схеме · ','Nodes · ')+p.nodes.length)
  return s+button('tab:graph',t('К схеме','Back to graph'),'nodes')
 }

 // All references go through these output descriptors, including scene choices.
 function outputs(n){
   if(n.type==='end')return []
   if(n.type==='scene')return n.options.map((o,i)=>({ref:o,key:'next',path:'options.'+i+'.next',label:o.label}))
   if(n.type==='purchase')return [{ref:n,key:'next',path:'next',label:t('Оплачено','Paid')},{ref:n,key:'otherwise',path:'otherwise',label:t('Отказ','Declined')}]
   const two=['roll','check'].includes(n.type)
   const arr=[{ref:n,key:'next',path:'next',label:two?t('Да','Yes'):t('Далее','Next')}]
   if(two)arr.push({ref:n,key:'otherwise',path:'otherwise',label:t('Нет','No')})
   return arr
 }
 function destinations(){
   return Object.fromEntries(p.nodes.map((n,i)=>[n.id,(i+1)+' · '+nodeTitle(n)]))
 }
 const find=id=>p.nodes.find(n=>n.id===id)
 const dest=o=>find(o.ref[o.key])
 const pos=n=>p.nodes.indexOf(n)+1
 function graph(){
  return '<section class="st-layout"><div class="st-graph"><div class="st-tools">'+
   row(button('palette',t('Узел','Node'),'plus','primary','aria-label="'+t('Добавить узел','Add node')+'"')+tool('layout',t('Расставить узлы','Arrange nodes'),'nodes')+tool('list',list?t('Схема','Graph'):t('Список узлов','Node list'),list?'grid':'menu'))+
   (list?'':row(tool('minus',t('Отдалить','Zoom out'),'minus')+tool('fit',t('Вся схема','Fit graph'),'frame')+tool('plus',t('Приблизить','Zoom in'),'plus')))+'</div>'+
   (link?'<div class="st-linking">'+hint(t('Выберите узел назначения','Select a destination'))+tool('cancel',t('Отмена','Cancel'),'close')+'</div>':'')+
   (list?'<div class="st-list" id="st-list">'+p.nodes.map(n=>button('select:'+n.id,pos(n)+' · '+nodeTitle(n),types()[n.type][1],'','aria-pressed="'+(n.id===sel)+'"')).join('')+'</div>':
    '<div id="st-canvas"><div id="st-world"><svg id="st-wires" aria-hidden="true"></svg>'+p.nodes.map(nodeCard).join('')+'</div></div>')+
   '<div class="st-foot"><span>'+icon('nodes')+t('Узлы','Nodes')+' · '+p.nodes.length+'</span><span class="st-pan">'+t('Тяните фон, чтобы перемещаться','Drag the background to pan')+'</span><span id="st-percent"></span></div></div><aside class="stack st-inspect">'+inspector()+'</aside></section>'
 }
 const actions=()=>({add:t('Прибавить','Add'),set:t('Задать значение','Set value'),variableAdd:t('Изменить общее число','Add to shared number'),variableSet:t('Задать число или флаг','Set shared number or flag'),draw:t('Добрать карты','Draw cards'),give:t('Выдать предмет','Give item'),take:t('Забрать предмет','Take item'),note:t('Запись в журнал','Journal entry')})
 const sources=()=>({stat:t('Характеристика','Stat'),variable:t('Общая переменная','Shared variable'),roll:t('Последний бросок','Last roll'),won:t('Победил за столом','Won at table'),hand:t('Карт в руке','Hand size'),item:t('Есть предмет','Has item'),cell:t('Номер клетки','Cell number'),goal:t('Фишка на финише','Piece on a finish'),role:t('Роль игрока','Player role'),round:t('Раунд','Round')})
 const games=()=>({rummy:'Rummy',backgammon:t('Нарды','Backgammon'),durak:t('Подкидной дурак','Durak'),ochko:t('Очко · 21','Twenty-One'),war:t('Пьяница','War'),eights:t('Восьмёрки','Crazy Eights'),marriage:t('Марьяж · 66','Marriage · 66'),thousand:t('Тысяча','Thousand'),poker:t('Пятикарточный покер','Five-card draw'),mafia:t('Мафия','Mafia')})
 const numericSelects=new Set(['stat','variable','amount','value','deckSize','firstLimit','rummyBuy','target','bidStep','barrelDeals','bolts','writeOff','reset555','mustBeat','firstMeld','aceMeld','bidCap','redeal','golden','difficulty'])
 const scenarioKeys=['difficulty','tieBreak','deal']
 function scenarioRules(){
   return ruleControls('',p,scenarioKeys,{
     difficulty:[t('Сложность проверок','Check difficulty'),{'-2':t('Легче (−2)','Easier (−2)'),0:t('Обычная','Normal'),2:t('Сложнее (+2)','Harder (+2)')},0,
       t('Сложность меняет порог всех проверок с броском кубиков.','Difficulty changes the target for every dice check.')],
     tieBreak:[t('При равенстве голосов','Tied votes'),{random:t('Жребий','Draw lots'),host:t('Ведущий','Host vote')},'random',
       t('Голос ведущего решает, если он выбрал один из лидирующих вариантов. Иначе решает жребий.','The host’s vote breaks a tie if they chose one of the tied options. Otherwise the game draws lots.')],
     deal:[p.decks?t('Раздача из каждой колоды','Deal from each deck'):t('Карт каждому на старте','Initial hand size'),[0,10],0]
   })
 }
 function tableRules(k,n){
   const target=n.target??1001
   const options={
    variant:[t('Вид нард','Variant'),{long:t('Длинные','Long Narde'),short:t('Короткие','Backgammon')},'long',
      n.variant==='short'?t('Шашки движутся навстречу. Сбитые возвращаются с бара.','Checkers move in opposing directions. Hit checkers must re-enter from the bar.'):
        t('Обе стороны идут в одном направлении. Занятые соперником пункты закрыты.','Both sides move in the same direction. Opposing checkers block a point.')],
    first:[t('Первый ход','First move'),{roll:t('По броску костей','Opening roll'),white:t('Белые','White'),black:t('Чёрные','Black')},'roll'],
    matchPoints:[t('Очков для победы в матче','Match points to win'),[1,11],7],
    drawLimit:[t('Карт на обмен','Draw limit'),[0,3],3],
    limit:[t('Лимит раундов','Round limit'),[10,500],60],
    threshold:[t('Цель в очках','Score target'),[15,25],21],
    mafiaCount:[t('Игроков за мафию','Mafia players'),{auto:t('Авто · 1–3','Auto · 1–3'),1:'1',2:'2',3:'3'},1],
    tie:[t('При равенстве голосов','Tied votes'),{again:t('Второй тур','Runoff'),skip:t('Без выбывания','No elimination')},'again'],
    reveal:[t('Раскрывать роли выбывших','Reveal eliminated players’ roles'),{yes:t('Да','Yes'),no:t('Нет','No')},'yes'],
    deckSize:[t('Размер колоды','Deck size'),{24:t('24 · от девятки','24 · 9 to ace'),32:t('32 · от семёрки','32 · 7 to ace'),36:t('36 · от шестёрки','36 · 6 to ace'),52:t('52 · от двойки','52 · 2 to ace')},36],
    ...TableNode.choices(t),
    handSize:[t('Карт в руке','Hand size'),[4,8],6],
    wild:[t('Карта смены масти','Wild rank'),Object.fromEntries(['A','2','3','4','5','6','7','8','9','10','J','Q','K'].map(x=>[x,x])),'8'],
    target:[t('Формат партии','Game length'),{501:t('501 · Короткая','501 · Short'),1001:t('1000 · Полная','1000 · Full')},1001,
      t('Для победы нужно набрать '+(target-1)+' очков.','Reach '+(target-1)+' points to win.')],
    bidStep:[t('Шаг торгов','Bid increment'),{5:t('5 очков','5 points'),10:t('10 очков','10 points')},5],
    bidCap:[t('Ограничение торгов','Bid limit'),{0:t('Без ограничений','No limit'),1:t('Без марьяжа ≤ 120','120 unless paired'),2:t('120 + марьяжи','120 + marriages')},1],
    redeal:[t('Пересдача','Redeal'),{0:t('Выключена','Off'),1:t('По запросу','On request')},0],
    golden:[t('Золотой кон','Golden round'),{0:t('Выключен','Off'),1:t('Первые 3 сдачи','First 3 deals')},0],
    barrelDeals:[t('Раздач на бочке','Deals on the barrel'),{0:t('Без бочки','No barrel'),3:t('3 раздачи','3 deals'),5:t('5 раздач','5 deals')},3],
    bolts:[t('Штраф за болты','Bolt penalty'),{0:t('Без штрафа','No penalty'),3:t('−120 за 3 болта','−120 per 3 bolts')},3,
      t('Каждый игрок без взяток получает болт, в том числе заказчик.','Anyone taking no tricks earns a bolt, including the declarer.')],
    writeOff:[t('Роспись','Write-off'),{0:t('Запрещена','Off'),1:t('Разрешена','On')},1,
      t('До первого хода заказчик может списать заказ. Соперники получают по половине.','Before the first lead the declarer can forfeit the contract. Each opponent receives half.')],
    reset555:[t('Самосвал · ±555','Reset at ±555'),{0:t('Выключен','Off'),1:t('Включён','On')},1,
      t('При точном попадании на 555 или −555 счёт обнуляется.','An exact total of 555 or −555 resets the score to zero.')],
    mustBeat:[t('Перебивать старшей картой','Play a higher card when possible'),{0:t('По желанию','Optional'),1:t('Обязательно','Required')},0],
    firstMeld:[t('Марьяж первым ходом','Marriage on the first lead'),{0:t('Запрещён','Not allowed'),1:t('Разрешён','Allowed')},0],
    aceMeld:[t('Четыре туза · +200','Four aces · +200'),{0:t('Выключено','Off'),1:t('Включено','On')},1,
      t('Объявите четыре туза перед ходом с туза. Козырь не меняется. Нужна взятка, если марьяж первым ходом запрещён.','Declare four aces before leading an ace. Trump stays the same. You need a trick unless first-lead marriages are allowed.')]
   }
   return ruleControls(k,n,TableNode.optionKeys(n.rules),options)
 }
 function ruleControls(k,n,keys,options){
   const fields=keys.map(key=>{
     if(key==='deal'&&n===p&&p.decks)return button('tab:cards',t('Настроить раздачу по колодам','Set each deck’s deal'),'cards')
     const [label,spec,fallback,help]=options[key]
     return field(k+key,label,spec,fallback)+(help?hint(help):'')
   }).join('')
   const permissions=keys.map(key=>'<label><input type="checkbox" data-configurable="'+esc(key)+'"'+
     (n.configurable?.includes(key)?' checked':'')+'><span>'+esc(options[key][0])+'</span></label>').join('')
   return '<div class="stack'+(k?' st-line':'')+'">'+fields+'</div>'+
     '<div class="st-permissions" role="group" aria-labelledby="st-permission-title"><b id="st-permission-title">'+
     t('Разрешить ведущему менять перед партией','Let the host change these settings before play')+'</b>'+
     permissions+hint(k?t('Для остальных правил сохранятся ваши значения.','Unchecked settings keep your values.'):
       t('В меню партии сложность появится только для сценариев с бросками, правило ничьей — с голосованием, раздача — с картами.','The setup menu shows difficulty only for scenarios with dice checks, tie rules for votes and starting hand size for cards.'))+'</div>'
 }
 function setPermission(el){
   const n=tab==='game'?p:selected(),key=el.dataset.configurable
   if(n!==p&&n?.type!=='table')return
   const keys=n===p?scenarioKeys:TableNode.optionKeys(n.rules)
   if(!keys.includes(key))return
   before()
   const enabled=keys.filter(k=>k===key?el.checked:n.configurable?.includes(k))
   if(enabled.length)n.configurable=enabled
   else delete n.configurable
   write();check()
 }
 const playerLimits=()=>Games.flow.limits?.(p)||{min:1,max:12}
 function seatLabel(){
   const {min,max}=playerLimits()
   const seats=min===max?min:min+'–'+max
   return min<=max?t('Игроки · ','Players · ')+seats:t('Игры в этой схеме требуют разного числа игроков.','These games need incompatible player counts.')
 }
 const clampSeats=count=>{
   const {min,max}=playerLimits()
   return Math.min(max,Math.max(min,count||min))
 }
 function seatOptions(){
   const {min,max}=playerLimits()
   testSeats=clampSeats(testSeats)
   return Array.from({length:max-min+1},(_,i)=>'<option '+(testSeats===i+min?'selected':'')+'>'+(i+min)+'</option>').join('')
 }
 function caption(n){
   if(n.type==='table'){
    if(n.rules==='backgammon')return n.variant==='short'?t('Короткие нарды','Backgammon'):t('Длинные нарды','Long Narde')
    const title=games()[n.rules]
    if(title?.toLowerCase()!==n.title.toLowerCase())return n.rules==='thousand'&&n.target===501?t('Тысяча · 501','Thousand · 501'):title
    const hint={
      durak:t('Колода','Deck')+' · '+(n.deckSize??36)+' · '+t('На руку','Hand')+' · '+(n.handSize??6),
      marriage:t('Цель матча','Match target')+' · '+(n.matchPoints??7),
      thousand:t('До ','Play to ')+((n.target??1001)-1)+t(' очков',' points'),
      rummy:t('10 раундов · покупка +','10 rounds · buy +')+(n.rummyBuy??1),
      poker:t('Карт на обмен','Draw limit')+' · '+(n.drawLimit??3),
      eights:t('Смена масти','Wild card')+' · '+(n.wild??'8'),
      ochko:t('Цель','Target')+' · '+(n.threshold??21),
      war:n.endRule==='all'?(n.warGoal==='shed'?t('Избавиться от карт','Shed all cards'):t('Собрать все карты','Collect all cards')):t('Лимит раундов','Round limit')+' · '+(n.limit??60),
      mafia:t('Игроков за мафию','Mafia players')+' · '+(n.mafiaCount==='auto'?t('Авто','Auto'):n.mafiaCount??1)
    }
    return hint[n.rules]
   }
   if(n.type==='scene')return (n.mode==='vote'?t('Голосование','Vote'):n.mode==='host'?t('Ведущий','Host'):t('Выбор','Choice'))+' · '+n.options.length
   if(n.type==='roll')return n.expr+' ≥ '+(n.amount==null?'…':n.amount+(p.difficulty??0))
   if(n.type==='purchase')return (n.key||t('Оплата','Payment'))+' · '+n.amount
   if(n.type==='check'&&n.source==='variable')return describeCondition({...n,trigger:'variable'})
   if(n.type==='effect'&&['variableAdd','variableSet'].includes(n.action)){
    const ref=variableRef(n)
    if(ref?.kind==='flag')return ref.name+' · '+flags()[n.amount]
    return (ref?.name||'…')+(n.action==='variableSet'?' = ':n.amount<0?' − ':' + ')+(n.action==='variableAdd'?Math.abs(n.amount):n.amount)
   }
   if(n.deck&&p.decks?.some(d=>d.id===n.deck))return (n.type==='card'?t('Карта','Card'):n.type==='effect'?t('Добор','Draw'):t('В руке','Hand'))+' · '+p.decks.find(d=>d.id===n.deck).name
   if(n.type==='check'&&n.source==='won')return sources().won
   if(n.type==='check'&&n.source==='goal')return sources().goal+' · '+(n.amount?t('Да','Yes'):t('Нет','No'))
   if(n.type==='check')return sources()[n.source]+(['item','role'].includes(n.source)?' · '+n.key:' '+({eq:'=',ge:'≥',lt:'<'})[n.op]+' '+n.amount)
   if(n.type==='effect')return actions()[n.action]+(['add','set','draw'].includes(n.action)?' · '+n.amount:'')
   if(n.type==='move')return t('Шагов · ','Steps · ')+n.steps
   if(n.type==='card')return ({discard:t('Сброс','Discard'),pass:t('Передача','Pass'),swap:t('Обмен','Swap')})[n.operation]||p.stats[n.stat]?.name
   return n.type==='end'?t('Итоги партии','Show results'):t('Следующий игрок','Next player')
 }
 function nodeCard(n){
   const [label,i]=types()[n.type],id=n.id
   return '<div class="st-node" data-id="'+id+'" data-kind="'+n.type+'" style="left:'+n.x+'px;top:'+n.y+'px">'+
    '<button type="button" class="st-tile" data-studio="select:'+id+'" aria-pressed="'+(id===sel)+'"><span>'+icon(i)+label+'<small'+(p.start===id?' class="st-begin"':'')+'>'+(p.start===id?t('Старт','Start'):pos(n))+'</small></span><b>'+esc(nodeTitle(n))+'</b><small>'+esc(caption(n))+'</small></button>'+
    (n.type!=='end'?'<button type="button" aria-label="'+t('Соединить','Connect')+'" title="'+t('Соединить','Connect')+'" class="st-port" data-studio="port:'+id+'">'+icon('link')+'</button>':'')+'</div>'
 }
 function destinationsUI(n,o,i){
   const k=nodePath()+o.path,choices=destinations()
   if(!dest(o))choices['']=t('Выберите узел','Select a node')
   return '<div class="st-output" data-branch="'+(i%2)+'">'+field(k,n.type==='scene'?t('Переход','Go to'):o.label,choices)+
     tool('wire:'+i,t('Указать на схеме','Pick on graph'),'link')+tool('insert:'+i,t('Вставить узел','Insert node'),'plus')+'</div>'
 }
 function inspector(){
  const n=selected(),k=nodePath(),s=types(),[label,i,help]=s[n.type]
  const close=tool('cancel',t('Закрыть','Close'),'close')
  const focusLabel=t('Показать узел в центре схемы','Center node on graph')
  const heading=(name,tools)=>'<div class="split st-inspect-head" data-kind="'+n.type+'"><h3>'+(toolbox?esc(name):
    '<button type="button" class="st-node-focus" data-studio="focus" title="'+focusLabel+'" aria-label="'+esc(name)+' · '+focusLabel+'">'+icon(i)+esc(name)+'</button>')+'</h3>'+tools+'</div>'
  if(toolbox==='palette')return heading(t('Добавить узел','Add node'),close)+hint(insert!==null?t('Новый узел встанет на выбранный переход.','Inserts the node into this link.'):t('Выберите действие. Затем настройте переход к нему.','Choose an action and connect it.'))+
     '<div class="st-palette">'+Object.entries(s).map(([type,[title,ic,desc]])=>'<button type="button" data-studio="node:'+type+'" data-kind="'+type+'">'+icon(ic)+'<span><b>'+title+'</b>'+hint(desc)+'</span></button>').join('')+'</div>'
  if(toolbox==='ports')return heading(t('Какой переход?','Which link?'),close)+outputs(n).map((o,i)=>button('wire:'+i,o.label,'link')).join('')
  if(toolbox==='test')return heading(t('Пробная партия','Playtest'),close)+hint(t('Сыграйте на одном устройстве. Результат пробы не сохраняется.','Try your game on one device. The result is not saved.'))+
   '<label class="field">'+t('Число игроков','Players')+'<select id="st-seats">'+seatOptions()+'</select></label>'+
   (p.bots!=='off'?'<label class="row"><input type="checkbox" id="st-bots" '+(testBots?'checked':'')+'>'+t('Остальные места займут боты','Fill seats with bots')+'</label>':'')+button('run',t('Начать пробу','Start playtest'),'play','primary')+
   (window.GameSimulator&&!questions?button('simulate',t('Прогон ботами','Bot test'),'bot'):'')
  const statOptions=Object.fromEntries(p.stats.map((s,i)=>[i,s.name]))
  const stat=()=>field(k+'stat',t('Характеристика','Stat'),statOptions)
  const amount=()=>field(k+'amount',t('Значение','Value'),n.source==='cell'&&p.board.atlas?.mode==='infinite'?[1,2147483647]:[-999,999])
  let props=''
  if(n.type==='end'&&!window.standardMatch?.(p))props=winnersField(n,t('Кто побеждает','Who wins'))
  if(n.type==='scene')props=field(k+'mode',t('Кто решает','Decision by'),{turn:t('Активный игрок','Active player'),host:t('Ведущий','Host'),vote:t('Голосование всех','Everyone votes')})
  if(n.type==='roll')props=pair(field(k+'expr',t('Формула','Formula'))+field(k+'amount',t('Порог','Target'),[-999,999]))+
    field(k+'stat',t('Прибавить к броску','Add to roll'),{'-1':t('Без бонуса','No bonus'),...statOptions})+hint(t('Успех, если итог не ниже порога. Пример формулы — 2d6+3.','Success at or above target. Try 2d6+3.'))
  if(n.type==='roll'&&p.difficulty)props+=hint(p.difficulty<0?
    t('При выбранной сложности порог в игре на 2 ниже.','The selected difficulty lowers the in-game target by 2.'):
    t('При выбранной сложности порог в игре на 2 выше.','The selected difficulty raises the in-game target by 2.'))
  if(n.type==='purchase')props=field(k+'source',t('Откуда списать','Pay from'),{stat:t('Личный кошелёк','Personal wallet'),variable:t('Общая касса','Shared funds')})+
    (n.source==='stat'?statField(k,t('Шкала игрока','Player balance')):variableField(k,true))+
    field(k+'amount',t('Цена','Price'),[1,999])+itemField(k+'key',t('Предмет (необязательно)','Item (optional)'))+
    hint(t('Если денег мало или предмет уже есть у активного игрока, сработает «Отказ» без списания. Для оплаты услуги оставьте предмет пустым.','Insufficient funds or an item already owned by the active player follow Declined without a charge. Leave the item blank for a service.'))
  if(n.type==='effect'){
   props=field(k+'action',t('Действие','Action'),actions())
   if(['variableAdd','variableSet'].includes(n.action))props+=variableField(k,n.action==='variableAdd')+
    (variableRef(n)?.kind==='flag'?field(k+'amount',t('Состояние флага','Flag state'),flags()):amount())
   else props+=field(k+'audience',t('Для кого','Apply to'),{turn:t('Активный игрок','Active player'),team:t('Его команда','Their team'),host:t('Ведущий','Host'),all:t('Все игроки','Everyone')})+
    (n.action==='draw'?deckField(k,n)+field(k+'amount',t('Число карт','Cards'),[1,10]):n.action==='note'?field(k+'key',t('Текст записи','Entry'),400):['give','take'].includes(n.action)?itemField(k+'key',t('Предмет','Item')):stat()+amount())
  }
  if(n.type==='check'){
   props=field(k+'source',t('Что проверить','Check'),sources())+(n.source==='stat'?stat():'')
   if(n.source==='hand')props+=deckField(k,n)
   if(n.source==='variable')props+=variableField(k)+compareFields(k,n)
   else if(n.source==='item')props+=itemField(k+'key',t('Название предмета','Item name'))
   else if(n.source==='role')props+=field(k+'key',t('Название роли','Role name'))
   else if(n.source==='won')props+=hint(t('Выберите, куда перейти, если активный игрок выиграл в последней настольной игре.','Choose the next step if the active player won the last table game.'))
   else if(n.source==='goal')props+=field(k+'amount',t('Фишка на финише','Piece on a finish'),{0:t('Нет','No'),1:t('Да','Yes')})+hint(t('Нарисуйте финиш кистью на поле. Подойдёт любая клетка с этим рисунком.','Paint a finish on the board. Any space with this artwork counts.'))
   else props+=pair(field(k+'op',t('Сравнение','Compare'),{ge:'≥',eq:'=',lt:'<'})+amount())
  }
  if(n.type==='table'){
    props=field(k+'rules',t('Игра','Game'),games())+'<small id="st-limits">'+esc(seatLabel())+'</small>'
    props+=tableRules(k,n)
    props+=pair(stat()+field(k+'amount',t('Награда','Reward'),[-999,999]))+
      hint(t('Игра идёт по встроенным правилам. После финала победители получат награду, и партия перейдёт к следующему узлу.','The built-in game runs until it ends. Winners receive the reward and play continues at the next node.'))
  }
  if(n.type==='move')props=field(k+'steps',t('Максимум шагов','Step limit'),[1,10])+button('tab:board',t('Настроить поле','Edit board'),'grid')
  if(n.type==='card')props=field(k+'operation',t('Действие с картой','Card action'),{play:t('Разыграть','Play'),discard:t('Сбросить','Discard'),pass:t('Передать соседу','Pass to next'),swap:t('Обменяться вслепую','Blind exchange')})+deckField(k,n)+(n.operation==='play'?stat():'')+button('tab:cards',t('Настроить колоды','Edit decks'),'cards')
  const scene=n.type==='scene'
  return heading(pos(n)+' · '+label,row(tool('duplicate',t('Дублировать','Duplicate'),'duplicate')+tool('delete',t('Удалить узел','Delete node'),'trash',p.nodes.length===1)))+
   hint(help)+field(k+'title',t('Название','Title'),64)+(['turn','check','effect','purchase'].includes(n.type)?'':field(k+'text',t('Текст для игроков','Text for players'),2000))+props+
   outputs(n).map((o,j)=>'<div class="stack st-line">'+(scene?'<div class="split"><b>'+t('Вариант ','Option ')+(j+1)+'</b>'+(n.options.length>1?tool('removeOption:'+j,t('Убрать вариант','Remove option'),'trash'):'')+'</div>'+field(k+'options.'+j+'.label',t('Текст кнопки','Button label'),64):'')+destinationsUI(n,o,j)+'</div>').join('')+
   (scene&&n.options.length<6?button('option',t('Добавить вариант','Add choice'),'plus'):'')+
   button('award:node',t('Достижение за этот шаг','Achievement for this step'),'crown','',awards().length>=awardLimit?'disabled':'')+
   (n.id!==p.start?button('start',t('Начать отсюда','Set as start'),'flag'):hint(t('Начальный узел игры','Starting node')))
 }
 const W=212,H=110
 function draw(){
  const canvas=$('#st-canvas')
  if(!canvas)return
  camera.width=canvas.clientWidth;camera.height=canvas.clientHeight
  const {x,y,z}=camera
  const world=$('#st-world')
  world.style.transform='translate('+x+'px,'+y+'px) scale('+z+')'
  canvas.style.backgroundPosition=x+'px '+y+'px'
  const spacing=Math.max(16,20*z);canvas.style.backgroundSize=spacing+'px '+spacing+'px'
  $('#st-percent').textContent=Math.round(z*100)+'%'
  if(drag?.moved&&!drag.el)return
  const paths=[]
  for(const n of p.nodes)outputs(n).forEach((o,index)=>{
    const target=dest(o)
    if(!target)return
    const color=n.id===sel?index%2+1:0
    const d=route(n,target,index)
    const stroke=['var(--st-wire)','var(--accent)','var(--gold)'][color]
    const tx=target.x-1,ty=target.y+H/2
    // A fixed-size open arrowhead stays horizontal regardless of slope or zoom.
    paths.push({color,html:'<g stroke="'+stroke+'" stroke-width="'+(color?2.5:2)+'" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="'+(color?1:.72)+'">'+
      '<title>'+esc(o.label)+'</title><path d="'+d+'"/><path d="M'+(tx-7)+' '+(ty-5)+' l7 5 -7 5"/></g>'})
  })
  $('#st-wires').innerHTML=paths.sort((a,b)=>a.color-b.color).map(x=>x.html).join('')
 }
 // The last segment always has enough room for the arrow. Pick a clear row
 // between cards for a return path or a jump over another node.
 function route(n,target,index){
   const x=n.x+W,y=n.y+H/2,tx=target.x-1,ty=target.y+H/2,gap=tx-x
   const points=[[x,y]]
   const blocks=(x1,y1,x2,y2)=>p.nodes.some(o=>
     Math.max(x1,x2)>o.x-9&&Math.min(x1,x2)<o.x+W+14&&Math.max(y1,y2)>o.y-10&&Math.min(y1,y2)<o.y+H+10)
   const left=x+29,right=tx-26
   if(gap>=43&&(!blocks(left,y,left,ty)&&!blocks(left,ty,right,ty))){
     points.push([left,y],[left,ty])
   }else if(gap>=43&&!blocks(left,y,right,y)&&!blocks(right,y,right,ty)){
     points.push([right,y],[right,ty])
   }else{
     const offset=H/2+21+(ty===y?(index%3)*6:0)
     const rows=[y+offset,y-offset,ty+offset,ty-offset]
     if(ty===y)rows.reverse()
     // Keep the repeat loop outside the branches that lead to it.
     const outer=tx<x&&ty<y&&target.id===p.start&&!blocks(left,y,left,y+offset)&&!blocks(left,y+offset,right,y+offset)&&!blocks(right,y+offset,right,ty)
     const via=outer?y+offset:rows.sort((a,b)=>Math.abs(a-y)+Math.abs(a-ty)-Math.abs(b-y)-Math.abs(b-ty)).find(v=>!blocks(left,v,right,v))??rows[0]
     points.push([left,y],[left,via],[right,via],[right,ty])
   }
   points.push([tx,ty])
   const pts=points.filter(([x,y],i)=>!i||x!==points[i-1][0]||y!==points[i-1][1])
   let d='M'+x+' '+y
   for(let i=1;i<pts.length-1;i++){
    const [a,b]=pts[i],[px,py]=pts[i-1],[nx,ny]=pts[i+1]
    const r=Math.min(9,Math.hypot(a-px,b-py)/2,Math.hypot(nx-a,ny-b)/2)
    d+=' L'+(a+Math.sign(px-a)*r)+' '+(b+Math.sign(py-b)*r)+' Q'+a+' '+b+' '+(a+Math.sign(nx-a)*r)+' '+(b+Math.sign(ny-b)*r)
   }
   return d+' L'+tx+' '+ty
 }
 // Track the working area itself. Toolbar wrapping, a split pane or the
 // on-screen keyboard can change its size independently of window width.
 let graphObserver
 function reframe(c){
   if(!c.isConnected||!c.clientWidth||!c.clientHeight)return
   if(!camera)return center()
   const w=c.clientWidth,h=c.clientHeight,{width,height,z,x,y}=camera
   if(w===width&&h===height)return
   clearTimeout(inspectTimer)
   if(camera.auto)return center(camera.auto==='fit')
   // Keep the work point under the centre. If the selection was on screen,
   // keep its entire tile and connection handle within the smaller viewport.
   const n=selected()
   const visible=x+n.x*z<width&&x+(n.x+W)*z>0&&y+n.y*z<height&&y+(n.y+H)*z>0
   const target=camera.target??z
   const next=visible?Math.max(.08,Math.min(target,w/(W+40),(h-20)/H)):target
   camera={target,z:next,x:w/2+(x-width/2)*next/z,y:h/2+(y-height/2)*next/z}
   if(visible)keepSelection(camera,n,c)
   draw()
 }
 function keepSelection(next,n,c){
   const keep=(offset,pos,size,limit)=>{
     const margin=Math.min(20*next.z,(limit-size*next.z)/2)
     const start=pos*next.z
     return Math.max(margin-start,Math.min(offset,limit-margin-size*next.z-start))
   }
   next.x=keep(next.x,n.x,W,c.clientWidth)
   next.y=keep(next.y,n.y,H,c.clientHeight)
 }
 function center(fit=false){
   const c=$('#st-canvas')
   if(!c)return
   const x=p.nodes.map(n=>n.x),y=p.nodes.map(n=>n.y),a=Math.min(...x),b=Math.min(...y)
   const w=Math.max(...x)+W-a,h=Math.max(...y)+H-b
   const z=Math.max(.08,Math.min(1,(c.clientWidth-70)/w,(c.clientHeight-70)/h))
   if(fit||z>=.75)camera={x:(c.clientWidth-w*z)/2-a*z,y:(c.clientHeight-h*z)/2-b*z,z}
   else{
    const n=selected(),scale=Math.max(.08,Math.min(1,(c.clientWidth-46)/W,(c.clientHeight-20)/H))
    camera={x:(c.clientWidth<520?20:40)-n.x*scale,y:c.clientHeight/2-(n.y+H/2)*scale,z:scale}
    if(n.x>200)camera.x=c.clientWidth/2-(n.x+W/2)*scale
   }
   camera.auto=fit?'fit':'start'
   draw()
 }
 function focusNode(){
  clearTimeout(inspectTimer)
  if(list){list=false;redraw()}
  const c=$('#st-canvas'),n=selected()
  const z=Math.min(Math.max(1.2,camera.z),(c.clientWidth-40)/W,(c.clientHeight-40)/H)
  camera={x:c.clientWidth/2-(n.x+W/2)*z,y:c.clientHeight/2-(n.y+H/2)*z,z}
  draw()
  c.scrollIntoView({block:'nearest'})
 }
 function zoom(factor,x,y){
  const c=$('#st-canvas')
  if(!c)return
  const prev=camera.z,z=Math.max(.08,Math.min(1.7,prev*factor))
  const cx=x??c.clientWidth/2,cy=y??c.clientHeight/2
  const next={x:cx+(camera.x-cx)*z/prev,y:cy+(camera.y-cy)*z/prev,z}
  // Button zoom may pan just enough to keep the selection and its port in view.
  // Leave pointer zoom and selections already panned offscreen alone.
  if(x==null&&y==null){
    const n=selected(),left=camera.x+n.x*prev,top=camera.y+n.y*prev
    if(left<c.clientWidth&&left+W*prev>0&&top<c.clientHeight&&top+H*prev>0){
      keepSelection(next,n,c)
    }
  }
  camera=next
  draw()
 }
 function layout(){
  const queue=[[find(p.start),0]],seen=new Set(),rows={}
  while(queue.length||seen.size<p.nodes.length){
   const [n,col]=queue.shift()||[p.nodes.find(n=>!seen.has(n)),0]
   if(!n||seen.has(n.id))continue
   seen.add(n.id)
   const c=col%34
   rows[c]??=0
   n.x=40+270*c;n.y=40+165*(rows[c]++%60)
   for(const o of outputs(n))if(dest(o))queue.push([dest(o),col+1])
  }
 }


 function issue(){
   if(!expanded&&format==='dice'&&formatTabs().dice&&(!(p.nodes[1].amount>=2&&p.nodes[1].amount<=6)||!(p.nodes[3].amount>=1&&p.nodes[3].amount<=99)))
     return t('Укажите порог от 2 до 6 и цель от 1 до 99 очков.','Set a target roll of 2–6 and a winning score of 1–99.')
   const msg=Games.flow.error(p,t)
   if(msg)return msg
   const bytes=new Blob([JSON.stringify(p)]).size
   if(Games.flow.photoChars(p))return bytes>2097152?t('Игра больше 2 МБ. Уберите часть фото или сократите тексты.','Game exceeds 2 MB. Remove some photos or shorten the texts.'):''
   return bytes>225280?t('Игра больше 220 КБ. Сократите тексты.','Game exceeds 220 KB. Shorten the texts.'):''
 }
 function unreachable(){
   const seen=new Set(),pending=[find(p.start)]
   while(pending.length){
    const n=pending.pop()
    if(!n||seen.has(n.id))continue
    seen.add(n.id)
    outputs(n).forEach(o=>pending.push(dest(o)))
   }
   return p.nodes.filter(n=>!seen.has(n.id))
 }
 function check(showNow=false){
   const quizProblem=questions&&Quiz.issue({...p,questions},t)
   const msg=quizProblem?.message||issue(),lost=unreachable(),state=$('.st-state'),errors=$('#st-errors')
   const emptyCanvas=p.board.atlas?.mode==='infinite'&&!Object.keys(p.board.atlas.cells||{}).length
   const missingGoal=!emptyCanvas&&!p.strategy?.wins?.length&&p.board.atlas?.mode==='infinite'&&p.nodes.some(n=>n.source==='goal'&&n.amount===1)&&
     !Object.values(p.board.atlas.cells).some(c=>c.terrain==='goal'&&!c.blocked)
   state.classList.toggle('danger',!!msg&&!emptyCanvas&&!missingGoal)
   state.classList.toggle('review',!msg&&!!lost.length)
   errors.classList.toggle('danger',!!msg)
   state.innerHTML=icon(msg||lost.length?'info':'check')+(emptyCanvas?t('Нарисуйте поле','Paint the board'):missingGoal?t('Поставьте финиш','Add a finish'):msg?t('Ошибка','Error'):lost.length?t('Проверить','Review'):t('Готово','Ready'))
   errors.textContent=msg||(questions?t('Все вопросы заполнены. Можно начать пробу.','All questions are complete. Ready to test.'):lost.length?t('Нет пути от старта к узлам ','Unreachable from start · ')+lost.map(n=>pos(n)).join(', '):t('Схема проверена. Все узлы доступны.','Graph checked. Every node is reachable.'))
   if(questions){
     const issue=quizProblem
     if(issue&&showNow){
       const target=issue.index!=null?'quiz':issue.field==='title'?tab:'game'
       if(tab!==target||target==='quiz'&&issue.index!=null&&questionIndex!==issue.index){
         tab=target;questionIndex=issue.index??questionIndex;toolbox='';redraw()
         return check(true)
       }
     }
     for(const el of root.querySelectorAll('.st-author [aria-invalid],.st-resource [aria-invalid]'))el.removeAttribute('aria-invalid')
     if(issue&&(issue.index==null||issue.index===questionIndex)){
       const el=$('[data-q="'+issue.field+'"],[data-bind="'+issue.field+'"]')
       if(showNow||!errors.hidden)el?.setAttribute('aria-invalid','true')
       if(showNow)el?.focus({preventScroll:true})
     }
   }
   if(showNow){errors.hidden=false;errors.scrollIntoView({block:'nearest'})}
   else if(!msg)errors.hidden=true
   $('.st-name b').textContent=p.title||t('Без названия','Untitled')
   $('.st-name small').textContent=!ok?t('Не записан','Not saved'):drafts.some(x=>x.uid===uid)?t('Черновик сохранён','Draft saved'):t('Конструктор игр','Game builder')
   $('[data-studio="undo"]').disabled=!history.length
   $('[data-studio="redo"]').disabled=!future.length
   return !msg
 }
 function mount(){
   painter.mount()
   if(tab==='strategy')strategyEditor?.mount?.()
   graphObserver?.disconnect()
   const c=$('#st-canvas')
   if(c){
    graphObserver??=new ResizeObserver(entries=>{
     for(const {target} of entries)if(target.isConnected)reframe(target)
    })
    graphObserver.observe(c)
    if(camera&&camera.width===c.clientWidth&&camera.height===c.clientHeight)draw()
    else reframe(c)
   }
   check()
   const choice=$('.st-choice[aria-pressed=true]')
   if(choice)choice.parentElement.scrollTop=choice.offsetTop-choice.parentElement.offsetTop-choice.parentElement.clientHeight/2+choice.offsetHeight/2
 }
 function redraw(focus=false,inspect=false){
   const sy=$('.st-inspect')?.scrollTop||0,ls=$('.st-list')?.scrollTop||0
   $('.st-top').outerHTML=header()
   $('main').innerHTML=body()
   if(focus)camera=null
   mount()
   const el=$('.st-inspect')
   if(el){
    el.scrollTop=inspect?0:sy
    if(inspect&&el.getBoundingClientRect().top>window.innerHeight*.55)el.scrollIntoView({block:'start'})
   }
   if($('.st-list'))$('.st-list').scrollTop=ls
 }
 function changed(focus=false,inspect=false){
   write();redraw(focus,inspect)
 }
 function cancel(){
  if(!toolbox&&!link)return false
  toolbox='';link=null;redraw()
  return true
 }
 function connect(id){
   const o=outputs(selected())[link.index]
   before();o.ref[o.key]=id;link=null;toolbox='';changed()
 }
 function freshId(){
  let i=1
  while(find('n'+i))i++
  return 'n'+i
 }
 function createNode(type,duplicate=false){
  if(p.nodes.length>=150)return show(t('До 150 узлов на игру','Up to 150 nodes per game'))
  before()
  const current=selected(),o=duplicate?null:outputs(current)[insert],next=o?.ref[o.key]||p.nodes.find(n=>n.type==='end')?.id||p.start,id=freshId()
  const defaults={
   scene:{mode:'turn',options:[{label:t('Далее','Continue'),next}]},
   roll:{expr:'1d6',amount:4,stat:-1,next,otherwise:next},
   check:{source:'stat',stat:0,op:'ge',key:'',amount:1,next,otherwise:next},
   effect:{action:'add',audience:'turn',stat:0,amount:1,key:'',next},
   purchase:{source:'stat',stat:0,key:'',amount:1,next,otherwise:next},
   turn:{next},table:{rules:'durak',stat:0,amount:1,next},card:{operation:'play',stat:0,next},move:{steps:1,next},end:{}
  }
  if(type==='move'&&p.board.kind==='none')p.board.kind='square'
  let x=current.x+270,y=current.y
  if(x>9950){x=current.x;y+=165}
  if(o&&dest(o)?.x===x&&dest(o)?.y===y&&p.nodes.every(n=>n.x<9700)){
    for(const n of p.nodes)if(n.x>=x)n.x+=270
  }
  for(let tries=0;tries<300&&p.nodes.some(n=>Math.abs(n.x-x)<W+43&&Math.abs(n.y-y)<H+16);tries++){
    y+=165
    if(y>9900){x=(x+270)%9800;y=40}
  }
  const n=duplicate?{...clone(current),id,x,y,title:(current.title+t(' · копия',' · copy')).slice(0,64)}:{id,type,x,y,title:types()[type][0],text:'',...defaults[type]}
  if(o)o.ref[o.key]=id
  p.nodes.push(n);sel=id;toolbox='';link=null;changed(true,true)
 }
 function action(code){
   if(document.querySelector('#tutorial-editor[open]'))return
   const [k,v,j]=code.split(':'),i=Number(v)
   if(k==='shelf'){
     if(v===shelf)return
     resetGallery();shelf=v
     $('#st-find').value=''
     $('main').innerHTML=gallery()
     $('[data-studio="shelf:'+v+'"]').focus({preventScroll:true})
     return
   }
   if(k==='wizard')return workshop.wizard()
   if(k==='visual')return workshop.visual(decks(),deckIndex,spot,Math.max(total(),p.minPlayers||1))
   if(k==='simulate')return window.GameSimulator.open(clone(p),{t,esc,icon,onNode(id){
    if(!find(id))return
    sel=id;toolbox='';link=null;tab='graph';redraw(false,true);focusNode()
   }})
   if(k==='format')return action('new:'+({roles:'council',board:'hex'}[v]||v))
   if(k==='new')return open(templatePack(v),null,gen(),code)
   if(k==='example')return open(window.gameExamples(t)[v],null,gen(),code)
   if(k==='edit')return edit(i)
   if(k==='resume'){
     const d=drafts.find(d=>d.uid===v)
     return open(d.p,d.source,d.uid)
   }
   if(['discard','keep','remove'].includes(k)){
    const target=v||removing
    removing=k==='remove'?v:null
    if(k==='discard'){
     const next=drafts.filter(d=>d.uid!==v)
     if(!store('designs',next)){removing=v;return show(t('Не удалось удалить черновик.','Could not delete the draft.'))}
     drafts=next
    }
    $('main').innerHTML=gallery()
    const focus=k==='discard'?'shelf:mine':k==='remove'?'keep':'remove:'+target
    Array.from(root.querySelectorAll('[data-studio]')).find(el=>el.dataset.studio===focus)?.focus({preventScroll:true})
    return
   }
   const n=selected()
   batch=''
   if(k==='q')return questionAction(v,j)
   if(k==='scene'){sel=v;toolbox='';redraw();return $('[data-studio="scene:'+v+'"]').focus({preventScroll:true})}
   if(k==='sceneAfter'||k==='newEnding'){
     insert=k==='sceneAfter'?i:null;createNode(k==='sceneAfter'?'scene':'end')
     const input=$('[data-bind="'+nodePath()+'title"]')
     input?.focus();input?.select()
     return
   }
   if(k==='expanded'){
     expanded=!expanded;link=null;toolbox=''
     if(!Object.hasOwn(formatTabs(),tab))tab=Object.keys(formatTabs())[0]
     redraw();$('.st-mode').focus({preventScroll:true});return
   }
   if(k==='advancedQuiz'){
     if(!check())return check(true)
     write()
     if(!ok)return
     const copy=clone(p)
     delete copy.meta;delete copy.editorFormat;delete copy.quizLanguage
     const suffix=t(' · копия',' · copy')
     copy.title=copy.title.slice(0,64-suffix.length)+suffix
     resetGallery();open(copy);write();check()
     return
   }
   if(k.startsWith('dk'))return deckAction(k,i,v)
   if(k==='undo')return restore(history,future)
   if(k==='redo')return restore(future,history)
   if(k==='tutorial')return editTutorial(p,steps=>{
     if(samePack(steps,p.tutorial))return
     before()
     if(steps)p.tutorial=steps
     else delete p.tutorial
     // Keep the dialog opener mounted for focus restoration.
     $('[data-studio=tutorial] [data-tutorial-count]').textContent=steps?.length??0
     write();check()
   })
   if(k==='issues')return check(true)
   if(k==='test'||k==='publish'||k==='copy'||k==='run'||k==='invite'){
    if(!check())return check(true)
    if(k==='invite'){
      if(!ok)write()
      return inviteTest(p,checkpoint())
    }
    if(k==='test'){
      if(!testSeats)testSeats=Math.max(1,Math.min(12,total()))
      link=null;if(!format||expanded)tab='graph'
      toolbox='test';redraw(false,true)
      if(tab!=='graph'){$('#st-seats')?.focus();window.scrollTo(0,0)}
      return
    }
    if(k==='run'){
      testSeats=clampSeats(Number($('#st-seats').value));testBots=!!$('#st-bots')?.checked;toolbox=''
      return preview(p,testSeats,testBots)
    }
    const idx=source&&k!=='copy'?library().findIndex(g=>samePack(g,source)):-1
    const saved={...p}
    if(k==='copy')delete saved.meta
    if(publish(saved,idx<0?null:idx)){
      drafts=drafts.filter(d=>d.uid!==uid);store('designs',drafts)
      show(t('Игра сохранена в «Мои игры»','Saved to My games'))
    }
    return
   }
   if(k==='cancel')return cancel()
   if(k==='tab'){if(v==='cards')chooseDeck(n.deck?p.decks?.findIndex(d=>d.id===n.deck):deckIndex);tab=v;toolbox='';link=null;redraw();window.scrollTo(0,0);return}
   if(k==='list'){list=!list;return redraw(true)}
   if(k==='focus')return focusNode()
   if(k==='fit')return center(true)
   if(k==='minus'||k==='plus')return zoom(k==='plus'?1.22:1/1.22)
   if(k==='select'){
     if(link)return connect(v)
     sel=v;toolbox=''
     if(list)return redraw(false,true)
     // Keep the tile mounted between clicks so the browser can detect a double-click.
     for(const tile of root.querySelectorAll('.st-tile'))tile.setAttribute('aria-pressed',tile.parentElement.dataset.id===sel)
     const panel=$('.st-inspect')
     panel.innerHTML=inspector()
     panel.scrollTop=0
     draw()
     // On stacked layouts, moving to the form immediately steals the second click.
     if(panel.getBoundingClientRect().top>window.innerHeight*.55){
       clearTimeout(inspectTimer)
       inspectTimer=setTimeout(()=>{if(panel.isConnected)panel.scrollIntoView({block:'start'})},450)
     }
     return
   }
   if(k==='port'){
    if(link)return connect(v)
    sel=v
    if(outputs(selected()).length>1){toolbox='ports';return redraw(false,true)}
    return action('wire:0')
   }
   if(k==='wire'){
     toolbox='';link={index:i};redraw()
     $('.st-graph').scrollIntoView({block:'nearest'});return
   }
   if(k==='palette'||k==='insert'){
     insert=k==='insert'?i:outputs(n).length===1?0:null
     toolbox='palette';link=null;return redraw(false,true)
   }
   if(k==='node')return createNode(v)
   if(k==='duplicate')return createNode(n.type,true)
   if(k==='layout'){before();layout();changed(true);return center(true)}
   if(k==='variable'&&variables().length<16){
     before()
     p.variables??=[]
     const base=t('Общая касса','Shared funds')
     let name=base,no=2
     while(variables().some(x=>x.name===name))name=base+' '+no++
     p.variables.push({name,kind:'number',value:0,visible:true})
     for(const x of references())if(usesVariable(x)&&!variableRef(x))selectVariable(x)
     changed()
     const input=$('[data-bind="variables.'+(variables().length-1)+'.name"]')
     input.focus();input.select()
     return
   }
   if(k==='condition'||k==='removeCondition'){
     const set=p.achievements[i].conditions
     before()
     if(k==='condition'&&set.length<8)set.push({trigger:'node',node:sel})
     if(k==='removeCondition'&&set.length>2)set.splice(Number(j),1)
     changed()
     if(k==='condition')$('[data-bind="achievements.'+i+'.conditions.'+(set.length-1)+'.trigger"]')?.focus()
     return
   }
   if(k==='award'&&awards().length<awardLimit){
     before()
     const title=t('Достижение ','Achievement ')+(awards().length+1)
     const win=v!=='node'&&p.nodes.some(x=>x.type==='end'&&Games.flow.victoryMode(p,x)!=='none')
     p.achievements??=[]
     p.achievements.push({id:'a'+gen(),title,...(win?{trigger:'win'}:{trigger:'node',node:sel})})
     tab='achievements';link=null;toolbox='';changed()
     const el=$('[data-bind="achievements.'+(awards().length-1)+'.title"]')
     el.focus();el.select()
     return
   }
   if(k==='add'&&p[v].length<cap[v]){
     before()
     const no=p[v].length+1
     p[v].push({abilities:{name:t('Удача ','Luck ')+no,stat:0,amount:1,uses:1},roles:{name:t('Роль ','Role ')+no,team:'',count:1,secret:'',visibility:'owner'},items:t('Предмет ','Item ')+no,stats:{name:t('Шкала ','Stat ')+no,value:0}}[v])
     if(v==='roles')testSeats=Math.min(12,total())
     changed()
     const el=$('[data-bind="'+v+'.'+(no-1)+(v==='items'?'':'.name')+'"]')
     el?.focus();el?.select()
     return
   }
   if(k==='drop'){
     if(v==='variables'&&references().some(x=>usesVariable(x)&&x.variable===Number(j)))
       return show(t('Сначала замените переменную в узлах или достижениях.','Change the variable in nodes or achievements first.'))
     if(v==='stats'&&conditions().some(c=>c.stat===Number(j)))return show(t('Сначала замените шкалу в достижениях.','Change the stat in achievements first.'))
     if(v==='stats'&&p.strategy?.wins?.some(w=>w.kind==='stat'&&w.index===Number(j)))return show(t('Сначала замените шкалу в целях победы.','Change the stat in the victory goals first.'))
     if(v==='stats'&&painter.references().some(c=>c.stat===Number(j)))return show(t('Сначала замените шкалу на поле.','Change the stat on the board first.'))
     before()
     if(v==='variables')for(const x of references())if(x.variable>Number(j))x.variable--
     if(v==='stats'){
      if(p.abilities.some(a=>a.stat===Number(j)))return show(t('Сначала замените шкалу в способностях','Update the ability stat first'))
      const used=p.nodes.filter(n=>n.stat===Number(j))
      if(used.length)return show(t('Сначала замените шкалу в узлах ','Change this stat first in nodes ')+used.map(pos).join(', '))
      for(const node of [...references(),...p.abilities,...painter.references()])if(node.stat>Number(j))node.stat--
      for(const w of p.strategy?.wins||[])if(w.kind==='stat'&&w.index>Number(j))w.index--
     }
     p[v].splice(Number(j),1)
     if(v==='variables'&&!p.variables.length)delete p.variables
     if(v==='roles')testSeats=Math.max(1,Math.min(12,total()))
     return changed()
   }
   before()
   if(k==='start')p.start=sel
   if(k==='option'&&n.options.length<6)n.options.push({label:t('Вариант ','Option ')+(n.options.length+1),next:n.options[0].next})
   if(k==='removeOption'&&n.options.length>1)n.options.splice(i,1)
   if(k==='delete'&&p.nodes.length>1){
    const target=outputs(n).map(dest).find(x=>x&&x!==n)
    p.nodes.splice(p.nodes.indexOf(n),1)
    const linked=a=>a.node===sel||a.trigger==='all'&&a.conditions.some(c=>c.node===sel)
    if(awards().some(linked)){
      p.achievements=p.achievements.filter(a=>!linked(a))
      show(t('Узел и его достижения удалены. Можно отменить действие.','Node and linked achievements removed. You can undo this action.'))
    }
    if(n.type==='table'&&!p.nodes.some(x=>x.type==='table'))
      for(const end of p.nodes)if(end.victory==='table')end.victory='none'
    for(const m of p.nodes)for(const o of outputs(m))if(o.ref[o.key]===sel)o.ref[o.key]=target?.id||''
    if(p.start===sel)p.start=target?.id||p.nodes[0].id
    sel=target?.id||p.start
    return changed(true,true)
   }
   changed()
   if(k==='option'){
     const el=$('[data-bind="'+nodePath()+'options.'+(n.options.length-1)+'.label"]')
     el?.focus();el?.select()
   }
 }
 root.addEventListener('focusin',e=>{
   const line=e.target.closest('[data-card-row]')
   if(line&&Number(line.dataset.cardRow)!==spot){spot=Number(line.dataset.cardRow);refreshDeck()}
 })
 root.addEventListener('focusout',e=>{if(e.target.dataset.bind||e.target.dataset.q)batch=''})
 function change(el){
   if(el.dataset.q)return editQuestion(el)
   const path=el.dataset.bind
   if(!path)return
   if(path.startsWith('board.'))return painter.resize(path.slice(6),el.value)
   if(path.endsWith('.rules')&&pathOf(path)===el.value)return
   before(path)
   const oldRules=tab==='dice'?diceRules():''
   if(path.startsWith('decks.'))materialize()
   const keys=path.split('.'),key=keys.pop(),obj=keys.reduce((a,k)=>a[k],p)
   obj[key]=el.type==='number'||numericSelects.has(key)||key==='mafiaCount'&&el.value!=='auto'?el.value===''?null:Number(el.value):el.value
   if(questions&&path==='minPlayers')p.roles[0].count=p.minPlayers
   if(tab==='scenes'&&key==='title'){
     $('.st-choice[aria-pressed=true] span').textContent=nodeTitle(selected())
     for(const opt of root.querySelectorAll('option[value="'+sel+'"]'))opt.textContent=pos(selected())+' · '+nodeTitle(selected())
   }
   if(tab==='dice'&&key==='amount'){
     const rules=diceRules()
     if(p.description===oldRules)p.description=rules
     if(p.nodes[0].text===oldRules){
       p.nodes[0].text=rules
       $('[data-bind="nodes.0.text"]').value=rules
     }
     p.nodes[1].text=t('Нужно выбросить не меньше ','Roll at least ')+p.nodes[1].amount+'.'
     $('#dice-preview').textContent=rules
   }
   if(path.startsWith('roles.'))testSeats=Math.max(1,Math.min(12,total()))
   if(path==='bots')testBots=p.bots!=='off'
   if(el.tagName==='SELECT'){
     if(key==='visible')obj.visible=el.value==='true'
     if(key==='kind'&&path.startsWith('variables.')){
       const refs=references().filter(x=>usesVariable(x)&&variableRef(x)===obj)
       if(obj.kind==='flag'&&refs.some(needsNumber)){
         obj.kind='number';el.value='number'
         return show(t('Покупке и прибавлению нужно число. Сначала замените переменную в узлах.','Payments and additions require a number. Change the variable on those nodes first.'))
       }
       if(obj.kind==='flag')obj.value=0
       for(const x of references())if(usesVariable(x)&&(!variableRef(x)||variableRef(x)===obj))selectVariable(x)
     }
     if(key==='trigger'){
       const nested=path.includes('.conditions.'),oldNode=obj.node
       for(const prop of ['conditions','stat','amount','op','key','node','variable'])delete obj[prop]
       if(obj.trigger==='node')obj.node=sel
       if(obj.trigger==='all')obj.conditions=[{trigger:'node',node:oldNode||sel},oldNode?{trigger:'stat',stat:0,amount:1,op:'ge'}:{trigger:'win'}]
       if(nested){
        if(obj.trigger==='stat'||obj.trigger==='variable')Object.assign(obj,{op:'ge',amount:1})
        if(obj.trigger==='stat')obj.stat=0
        if(obj.trigger==='variable')selectVariable(obj)
        if(obj.trigger==='item')obj.key=p.items[0]||''
       }
     }
     if((key==='deck'||key==='symbol')&&el.value==='')delete obj[key]
     if(key==='symbol'){write();check();refreshDeck();return}
     if(key==='rules'&&obj.type==='table'){
       delete obj.configurable
       for(const [option,value] of Object.entries(TableNode.standardOptions[obj.rules]||{}))obj[option]??=value
     }
     if(key==='action'||key==='source'){
       delete obj.deck
       obj.stat??=0
       obj.amount??=1
       if(obj.type==='check')obj.op??='ge'
       if(obj.type==='check'&&obj.source==='goal'){obj.op='eq';obj.amount=1}
       if(obj.type==='effect')obj.audience??='turn'
       selectVariable(obj)
     }
     if(key==='variable')selectVariable(obj)
     if(key==='action'){
      obj.key=''
      if(obj.action==='draw')obj.amount=1
     }
     if(key==='source'&&obj.type!=='purchase')obj.key=''
     changed();return
   }
   write();check()
   if($('#st-limits'))$('#st-limits').textContent=seatLabel()
   if(tab==='cards')refreshDeck()
   else if($('#st-example'))$('#st-example').innerHTML=sample()
   if(tab==='graph'){
    const n=selected(),tile=$('.st-node[data-id="'+n.id+'"] .st-tile')
    if(tile){
     tile.querySelector('b').textContent=nodeTitle(n)
     tile.lastElementChild.textContent=caption(n)
    }
    if(key==='title'){
     const item=$('#st-list [data-studio="select:'+n.id+'"]')
     if(item)item.lastChild.textContent=pos(n)+' · '+nodeTitle(n)
     for(const opt of root.querySelectorAll('option[value="'+n.id+'"]'))opt.textContent=pos(n)+' · '+nodeTitle(n)
    }
   }
 }
 root.addEventListener('input',e=>{if(e.target.tagName!=='SELECT')change(e.target)})
 root.addEventListener('change',e=>{
   if(e.target.dataset.photo)return importPhotos(e.target)
   if(e.target.id==='st-section')action('tab:'+e.target.value)
   else if(e.target.dataset.configurable)setPermission(e.target)
   else if(e.target.tagName==='SELECT')change(e.target)
 })
 root.addEventListener('dblclick',e=>{
   const tile=e.target.closest('.st-tile')
   if(tile&&tile.parentElement.dataset.id===sel&&!link)focusNode()
 })
 root.addEventListener('wheel',e=>{
   const c=e.target.closest('#st-canvas')
   if(!c||!e.ctrlKey&&!e.metaKey)return
   const r=c.getBoundingClientRect();e.preventDefault()
   zoom(e.deltaY<0?1.12:1/1.12,e.clientX-r.left,e.clientY-r.top)
 },{passive:false})
 // Touch and mouse share coordinates. A click chooses a tile, dragging moves it.
 root.addEventListener('pointerdown',e=>{
   clearTimeout(inspectTimer)
   const canvas=e.target.closest('#st-canvas')
   if(!canvas||e.button!==0||drag||e.target.closest('.st-port'))return
   const el=e.target.closest('.st-node'),obj=el?find(el.dataset.id):camera
   drag={el,obj,id:e.pointerId,x:e.clientX,y:e.clientY,a:obj.x,b:obj.y,canvas,moved:false}
 })
 root.addEventListener('pointermove',e=>{
   if(!drag||drag.id!==e.pointerId)return
   const d=drag,dx=e.clientX-d.x,dy=e.clientY-d.y
   if(!d.moved){
    if(Math.hypot(dx,dy)<5)return
    if(d.el)before()
    d.moved=true;d.canvas.setPointerCapture(e.pointerId)
   }
   if(d.el){
    const limit=v=>Math.min(10000,Math.max(0,Math.round(v)))
    d.obj.x=limit(d.a+dx/camera.z);d.obj.y=limit(d.b+dy/camera.z)
    d.el.style.left=d.obj.x+'px';d.el.style.top=d.obj.y+'px'
   }else{camera.auto=null;camera.x=d.a+dx;camera.y=d.b+dy}
   draw()
 })
 function endDrag(e){
  if(!drag||drag.id!==e.pointerId)return
  const d=drag;drag=null
  if(d.moved&&d.el&&root.dataset.page==='forge'){
   // Keep enough room for connection handles and arrowheads.
   if(p.nodes.some(n=>n!==d.obj&&Math.abs(n.x-d.obj.x)<W+43&&Math.abs(n.y-d.obj.y)<H+16)){
     d.obj.x=d.a;d.obj.y=d.b;d.el.style.left=d.a+'px';d.el.style.top=d.b+'px'
     draw();show(t('Оставьте между узлами место для стрелки','Leave space between nodes for the link'))
   }
   write();check()
  }
 }
 window.addEventListener('pointerup',endDrag)
 window.addEventListener('pointercancel',endDrag)
 function key(e){
   if(e.defaultPrevented||e.target.closest?.('#tutorial-editor')||document.querySelector('#tutorial-editor[open]'))return false
   if(e.target.matches('input,textarea,select')||!(e.ctrlKey||e.metaKey))return false
   if(['KeyZ','KeyY'].includes(e.code)){
    e.preventDefault();action(e.shiftKey||e.code==='KeyY'?'redo':'undo');return true
   }
   return false
 }
 return {gallery,gallerySearch,projectCount:()=>studioProjects(drafts).count,resetGallery,edit,fromPack:pack=>open(pack),checkpoint,resumeCheckpoint,restoreView,action,key,cancel,header,body,mount}
}

