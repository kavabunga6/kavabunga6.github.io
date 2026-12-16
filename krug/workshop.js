'use strict'
// Guided setup produces ordinary flow packs. The card editor works on a private
// copy of one deck and hands a single change back to the studio's undo stack.
window.createWorkshop=function({t,esc,icon,show,create,apply}){
 const button=(key,title,i='',cls='',attrs='')=>'<button type="button" class="btn '+cls+'" data-wk="'+key+'" '+attrs+'>'+(i?icon(i):'')+esc(title)+'</button>'
 const tool=(key,title,i,disabled=false)=>button(key,'',i,'wk-icon','aria-label="'+esc(title)+'" title="'+esc(title)+'"'+(disabled?' disabled':''))
 const pair=items=>'<div class="wk-pair">'+items+'</div>'
 const field=(k,label,content)=>'<label class="field"><span>'+esc(label)+'</span>'+content+'</label>'
 const input=(k,label,value,max=40)=>field(k,label,'<input data-wk-field="'+k+'" value="'+esc(value)+'" maxlength="'+max+'" required>')
 const number=(k,label,value,min,max)=>field(k,label,'<input data-wk-field="'+k+'" value="'+esc(value)+'" type="number" step="1" min="'+min+'" max="'+max+'" required>')
 const area=(k,label,value)=>field(k,label,'<textarea rows="3" data-wk-field="'+k+'" maxlength="500" required>'+esc(value)+'</textarea>')
 const select=(k,label,value,options)=>field(k,label,'<select data-wk-field="'+k+'">'+Object.entries(options)
  .map(([v,s])=>'<option value="'+esc(v)+'"'+(String(value)===v?' selected':'')+'>'+esc(s)+'</option>').join('')+'</select>')
 const readField=el=>el.type==='number'?el.valueAsNumber:el.value
 const symbols=()=>DeckKit.symbols(t)
 const pressed=yes=>'aria-pressed="'+!!yes+'"'
 const back=()=>t('Назад','Back')
 function modal(title,kind){
  const d=document.createElement('dialog')
  d.id='workshop-dialog'
  d.className='wk-'+kind
  d.setAttribute('aria-labelledby','wk-title')
  d.innerHTML='<header><h2 id="wk-title">'+esc(title)+'</h2>'+tool('close',t('Закрыть','Close'),'close')+'</header>'+
   '<div class="wk-body"></div><footer><div class="wk-error" role="status"></div><div class="wk-actions"></div></footer>'
  const $=q=>d.querySelector(q),body=$('.wk-body'),actions=$('.wk-actions')
  const error=text=>$('.wk-error').textContent=text||''
  const close=()=>{d.close();d.remove()}
  const confirm=document.createElement('dialog')
  confirm.className='wk-confirm'
  confirm.setAttribute('aria-labelledby','wk-confirm-title')
  function ask(question,label,yes){
   if(confirm.open)return
   confirm.innerHTML='<h3 id="wk-confirm-title">'+esc(question)+'</h3>'+pair(button('no',t('Отмена','Cancel'),'','','autofocus')+button('yes',label,'','danger'))
   d.append(confirm)
   confirm.showModal()
   confirm.onclick=e=>{
    const action=e.target.closest('button')?.dataset.wk
    if(!action)return
    e.stopPropagation()
    confirm.close()
    if(action==='yes')yes()
   }
  }
  const exit=()=>api.dirty?ask(t('Закрыть без сохранения изменений?','Discard your changes?'),t('Закрыть','Discard'),close):close()
  const api={d,$,body,actions,error,close,ask,dirty:false,
   start(){document.body.append(d);d.showModal()},
   validate(){
    for(const el of d.querySelectorAll('[data-wk-field]')){
     if(!el.checkValidity()||el.required&&!el.value.trim()){
      el.focus()
      error(el.type==='number'?t('Введите целое число от ','Enter a whole number from ')+el.min+t(' до ',' to ')+el.max:t('Заполните поле.','Fill in the field.'))
      return false
     }
    }
    return true
   }}
  d.addEventListener('cancel',e=>{if(e.target===d){e.preventDefault();exit()}})
  d.addEventListener('close',()=>d.remove(),{once:true})
  d.addEventListener('click',e=>{
   const cmd=e.target.closest('[data-wk]')?.dataset.wk
   if(!cmd)return
   error('')
   if(cmd==='close')return exit()
   api.action(...cmd.split(':'))
  })
  d.addEventListener('input',e=>{
   const k=e.target.dataset.wkField
   if(!k)return
   error('')
   api.dirty=true
   api.change(k,readField(e.target))
  })
  return api
 }
 function genres(){
  return {
   board:['grid',t('Игра с полем','Board game'),t('Карта, фишки и движение по клеткам.','A map, pieces and movement across spaces.')],
   quiz:['help',t('Викторина','Quiz'),t('Вопросы, варианты ответа и очки.','Questions, possible answers and points.')],
   story:['book',t('История','Story'),t('Команда выбирает путь. Ошибку можно исправить броском.','Choose a path together. A lucky roll can save a wrong turn.')],
   cards:['cards',t('Карты','Cards'),t('Соберите колоду. Игроки разыгрывают карты за очки.','Build a deck. Players take turns playing cards for points.')],
   dice:['dice',t('Кубики','Dice'),t('Удачный бросок приносит очко. Задайте цель гонки.','A good roll scores a point. Set the winning score.')],
   roles:['lock',t('Тайные роли','Hidden roles'),t('Команды, личные цели и голосование.','Teams, secret goals and a vote.')]
  }
 }
 function starter(kind){
   if(kind==='quiz')return Quiz.build({title:t('Моя викторина','My quiz'),questions:[
     {question:t('Какую планету называют Красной?','Which planet is called the Red Planet?'),
      answers:[t('Венера','Venus'),t('Марс','Mars'),t('Юпитер','Jupiter')],correct:1,
      explanation:t('Красноватый оттенок Марсу придают оксиды железа в пыли.','Iron oxides in the dust give Mars its reddish colour.')}
   ]},t)
   if(kind==='roles')return {...flowPacks(t).council,editorFormat:'roles'}
   const v=defaults(kind)
   if(kind!=='story')v.intro=directions(v)
   return build(v)
 }
 function defaults(kind){
  const names={story:t('След в снегу','Tracks in the Snow'),cards:t('Сад самоцветов','Gem Garden'),dice:t('Ловцы звёзд','Star Catchers'),board:t('Тропа к маяку','To the Lighthouse')}
  const story=kind==='story'
  return {kind,title:names[kind],players:story?1:2,bots:'high',deck:'gems',deal:3,goal:kind==='cards'?15:3,
   board:'square',size:4,threshold:4,mode:'vote',first:t('Идти налево','Go left'),second:t('Идти направо','Go right'),correct:'right',
   intro:story?t('У развилки два следа. Слева следы лисы, справа отпечатки сапог. Куда свернул почтальон?','Two trails cross in the snow. Fox prints go left, boot prints go right. Where did the postman go?'):'',
   success:story?t('Вы догнали почтальона и вернули письмо!','You catch up with the postman and recover the letter!'):t('Цель достигнута!','Goal reached!'),
   failure:t('Метель замела следы. Поиски придётся начать заново.','A blizzard covers the tracks. Try again tomorrow.'),
   reward:'win',award:t('Первый успех','First success')}
 }
 function build(v){
  const p=flowPacks(t).blank
  p.editorFormat=v.kind
  const story=v.kind==='story',cards=v.kind==='cards',board=v.kind==='board'
  const node=(i,x,y,type,title,props,text='')=>({id:'n'+i,x:40+x*275,y:40+y*180,type,title,text,...props})
  const check=(i,x,y,title,source,amount,next,otherwise)=>node(i,x,y,'check',title,{source,stat:0,op:'ge',key:'',amount,next,otherwise})
  const roll=(i,x,y,next,otherwise,amount=4)=>node(i,x,y,'roll',t('Бросок','Roll'),{expr:'1d6',amount,stat:-1,next,otherwise},
    t('Нужно выбросить не меньше ','Roll at least ')+amount+'.')
  const pass=(i,x,y,next)=>node(i,x,y,'turn',t('Передать ход','Pass the turn'),{next})
  const ending=(i,x,y)=>node(i,x,y,'end',t('Победа','Victory'),{victory:story?'all':'turn'},v.success.trim())
  p.title=v.title.trim()
  p.minPlayers=p.roles[0].count=Number(v.players)
  p.bots=v.bots
  p.description=story?t('Выберите путь вместе. Ошибку можно исправить броском кубика.','Choose a path together. A lucky roll can save a wrong turn.'):directions(v)
  const intro=node(1,0,1,'scene',t('Начало','Opening'),{mode:'turn',options:[{label:t('Начать','Start'),next:'n2'}]},v.intro.trim())
  const milestone=story?'n2':'n3'
  if(story){
   const path=right=>v.correct===(right?'right':'left')?'n3':'n2'
   intro.mode=v.mode
   intro.options=[{label:v.first.trim(),next:path(false)},{label:v.second.trim(),next:path(true)}]
   p.nodes=[intro,roll(2,1,2,'n3','n4'),ending(3,2,0),node(4,2,2,'end',t('Неудача','Setback'),{victory:'none'},v.failure.trim())]
  }else if(cards){
   const gems=v.deck==='gems'
   const types=gems?['gem','pearl','sun','moon'].map((symbol,i)=>({symbol,name:symbols()[symbol],count:16,value:i+1})):DeckKit.preset(Number(v.deck.slice(1)),t)
   const copies=gems?1:Math.ceil(12*v.deal/types.length)
   p.decks=[{id:'d1',name:gems?t('Сокровища','Treasures'):t('Классика','Classic'),deal:v.deal,copies,cards:types,face:'mint',back:'teal'}]
   p.nodes=[intro,node(2,1,1,'card',t('Разыграйте карту','Play a card'),{operation:'play',stat:0,deck:'d1',next:'n3'},t('Цель · ','Goal · ')+v.goal),
    check(3,2,1,t('Цель достигнута?','Target reached?'),'stat',v.goal,'n4','n5'),ending(4,3,0),
    node(5,3,2,'effect',t('Добрать карту','Draw a card'),{action:'draw',stat:0,amount:1,deck:'d1',audience:'turn',key:'',next:'n6'}),pass(6,1,2,'n2')]
  }else if(board){
   const infinite=v.board==='hex'||v.board==='squareInfinite',last=v.size*v.size
   p.board=infinite?{kind:v.board==='hex'?'hex':'square',w:5,h:5,atlas:{mode:'infinite',cells:{}}}:{kind:v.board,w:v.size,h:v.size}
   const move=(i,y,steps)=>node(i,2,y,'move',steps===1?t('Один шаг','One step'):t('До двух шагов','Up to two steps'),{steps,next:'n5'},infinite?t('Доберитесь до финиша.','Reach the finish.'):t('Финиш на клетке ','Reach space ')+last)
   const goal=check(5,3,1,t('Финиш?','At the finish?'),infinite?'goal':'cell',infinite?1:last,'n6','n7')
   if(infinite)goal.op='eq'
   p.nodes=[intro,roll(2,1,1,'n3','n4'),move(3,0,2),move(4,2,1),goal,ending(6,4,0),pass(7,4,2,'n2')]
  }else{
   p.nodes=[intro,roll(2,1,1,'n3','n5',v.threshold),node(3,2,0,'effect',t('Прибавить очко','Add one point'),{action:'add',stat:0,audience:'turn',amount:1,key:'',next:'n4'}),
    check(4,3,0,t('Цель достигнута?','Target reached?'),'stat',v.goal,'n6','n5'),pass(5,3,2,'n2'),ending(6,4,0)]
  }
  if(v.reward!=='none')p.achievements=[{id:'first-award',title:v.award.trim(),trigger:v.reward,...(v.reward==='node'?{node:milestone}:{})}]
  return p
 }
 function directions(v){
  const points=t(v.goal%10===1&&v.goal!==11?' очко.':v.goal%10>=2&&v.goal%10<=4&&(v.goal<10||v.goal>=20)?' очка.':' очков.',v.goal===1?' point.':' points.')
  switch(v.kind){
   case 'cards':return t('Разыгрывайте по карте за ход и добирайте новую. Значение карты прибавляется к счёту. Для победы наберите хотя бы ','Play one card and draw another each turn. Add its value to your score. Win by reaching ')+v.goal+points
   case 'board':return (v.board!=='square'?t('Доберитесь до финиша','Reach the finish'):t('Цель — клетка ','Finish on space ')+(v.size*v.size))+t('. При броске 4–6 можно сделать до двух шагов, при 1–3 только один.','. Move up to two steps on a roll of 4–6 or one step on 1–3.')
   case 'dice':return t('Бросайте кубик по очереди. Результат от ','Take turns rolling. Score a point for a roll of ')+v.threshold+t(' даёт одно очко. Для победы наберите ',' or higher. Win by scoring ')+v.goal+points
  }
 }
 function wizard(){
  const m=modal(t('Пошаговый мастер','Guided setup'),'wizard')
  const steps=[t('Формат','Format'),t('Правила','Rules'),t('Сюжет и награда','Story and award'),t('Проверка','Review')]
  const cache={},types=genres()
  let step=0,v=defaults('board')
  cache.board=v
  const direct=()=>['quiz','roles'].includes(v.kind)
  function settings(){
   const base=input('title',t('Название игры','Game title'),v.title,64)+pair(
    number('players',t('Минимум игроков','Minimum players'),v.players,1,12)+
    select('bots',t('Боты','Bots'),v.bots,{high:t('По стратегии','Strategic'),random:t('Случайные ходы','Random moves'),off:t('Без ботов','No bots')}))
   const goal=()=>number('goal',t('Очков для победы','Points to win'),v.goal,1,99)
   if(v.kind==='story')return base+pair(
     input('first',t('Первый вариант','First choice'),v.first,64)+input('second',t('Второй вариант','Second choice'),v.second,64))+
    pair(select('correct',t('Верный вариант','Correct choice'),v.correct,{left:t('Первый','First'),right:t('Второй','Second')})+
     select('mode',t('Кто решает','Who decides'),v.mode,{vote:t('Голосование','Vote'),host:t('Ведущий','Host'),turn:t('Первый игрок','First player')}))+
    '<small>'+t('Верный ответ приносит победу всем. При ошибке команду спасёт бросок 4–6.','A correct answer wins for everyone. After a mistake, rolling 4–6 saves the team.')+'</small>'
   if(v.kind==='cards')return base+select('deck',t('Первая колода','First deck'),v.deck,{gems:t('Самоцветы · 4 вида карт','Gems · 4 card types'),
     ...Object.fromEntries(DeckKit.sizes.map(n=>['d'+n,t('Классика · ','Classic · ')+n]))})+
     pair(number('deal',t('Карт на руку','Starting hand'),v.deal,1,5)+goal())+
     '<small>'+t('Игра подберёт число комплектов для 12 игроков. Состав и фото можно изменить в разделе «Карты».','Enough sets for 12 players will be added. Edit cards and photos in Cards.')+'</small>'
   if(v.kind==='dice')return base+pair(number('threshold',t('Успех на d6 от','Minimum roll on d6'),v.threshold,2,6)+goal())
   const layout=select('board',t('Вид поля','Layout'),v.board,{square:t('Квадраты','Squares'),squareInfinite:t('Квадраты ∞','Squares ∞'),hex:t('Гексы ∞','Hexagons ∞')})
   return base+(v.board!=='square'?layout+'<small>'+t('В конструкторе нарисуйте путь и отметьте финиш. Первая клетка станет стартом.','Draw your path and mark the finish in the editor. Your first space is the start.')+'</small>':
     pair(layout+number('size',t('Клеток в ряду','Spaces per side'),v.size,3,10)))
  }
  function narrative(){
   const milestone={story:t('Переход к броску','Reach the roll'),cards:t('Разыграна карта','First card played'),dice:t('Первое очко','First point'),board:t('Двойной шаг','Double move')}[v.kind]
   return area('intro',t('Что увидят игроки в начале','Opening text'),v.intro)+
    input('success',t('Текст победы','Victory text'),v.success,500)+
    (v.kind==='story'?input('failure',t('Текст неудачи','Setback text'),v.failure,500):'')+
    pair(select('reward',t('Когда дать награду','Award trigger'),v.reward,{win:t('Победа','Victory'),node:milestone,none:t('Стандартная','Default')})+
    input('award',t('Название награды','Award name'),v.award,64))+
    '<small>'+t('Стандартная награда открывается за первую победу. За победу награду получат победители. За шаг сюжета её получат все участники.','The default unlocks on your first victory. Victory rewards go to the winners. Milestone rewards go to all players.')+'</small>'
  }
  function review(){
   const p=build(v)
   const linked=n=>n.options?n.options.map(o=>o.next):[n.next,n.otherwise].filter(Boolean)
   return '<div class="wk-review"><h3>'+esc(p.title)+'</h3><small>'+t('Игроков от ','Minimum players · ')+v.players+' · '+
    t('Узлов ','Nodes · ')+p.nodes.length+'</small><p>'+esc(p.nodes[0].text)+'</p></div><ol class="wk-links">'+p.nodes.map(n=>
     '<li><b>'+esc(n.title)+'</b><small>'+(linked(n).length?t('Далее · ','Next · ')+linked(n).map(x=>x.slice(1)).join(' / '):
      t('Финал','Ending'))+'</small></li>').join('')+'</ol><small>'+
    t('Мастер сохранит черновик. Откройте «Пробу», чтобы сыграть, или выберите любой узел на схеме для правок.','A draft will be saved. Choose Test to play or select a node in the graph to edit it.')+'</small>'
  }
  function reward(){
   const el=m.$('[data-wk-field="award"]')
   if(el){
    el.disabled=v.reward==='none'
    el.required=!el.disabled
   }
  }
  function render(){
   const options=Object.entries(types).map(([k,[i,label,about]])=>
    '<button data-wk="type:'+k+'" '+pressed(k===v.kind)+'><span>'+icon(i)+'</span><b>'+label+'</b><small>'+about+'</small></button>').join('')
   const content=[()=>'<div class="wk-genres">'+options+'</div>',settings,narrative,review]
   m.body.innerHTML='<div class="wk-progress">'+steps.map((s,i)=>'<span class="'+(i<=step?'done':'')+'"></span>').join('')+'</div>'+
    '<h3 tabindex="-1">'+(step+1)+' / 4 · '+steps[step]+'</h3>'+content[step]()
   m.actions.innerHTML=step?button('prev',back(),'back'):''
   m.actions.innerHTML+=step===3?button('create',t('В конструктор','Open editor'),'nodes','primary'):button('next',direct()?t('Открыть редактор','Open editor'):t('Далее','Next'),'arrow','primary')
   reward()
   m.body.scrollTop=0
   m.$('.wk-body h3').focus({preventScroll:true})
  }
  m.change=(key,value)=>{
   v[key]=value
   if(key==='board'){render();m.$('[data-wk-field="board"]').focus()}
   if(key==='intro')v.custom=true
   if(key==='reward')reward()
  }
  m.action=(cmd,key)=>{
   if(cmd==='type'){
    v=cache[key]??=defaults(key)
    for(const b of m.body.querySelectorAll('button'))b.setAttribute('aria-pressed',String(b.dataset.wk==='type:'+key))
    m.$('[data-wk="next"]').innerHTML=icon('arrow')+(direct()?t('Открыть редактор','Open editor'):t('Далее','Next'))
    return
   }
   if(cmd==='prev'){step--;return render()}
   if(!m.validate())return
   if(step===1&&v.kind==='story'&&v.first.trim()===v.second.trim())return m.error(t('Варианты ответа должны различаться.','The choices must be different.'))
   if(step===2&&v.reward!=='none'&&/[<>]/.test(v.award))return m.error(t('Уберите угловые скобки из названия награды.','Remove angle brackets from the award name.'))
   if(cmd==='next'){
    if(direct()){m.close();return create(starter(v.kind))}
    if(step===1&&v.kind!=='story'&&!v.custom)v.intro=directions(v)
    step++
    return render()
   }
   if(cmd==='create'){
    const p=build(v)
    // The painter opens a blank draft. Validate the graph independently.
    const msg=Games.flow.error(p.board.atlas?.mode==='infinite'?{...p,board:{...p.board,atlas:{mode:'infinite',cells:{1:{row:0,col:0},2:{row:0,col:1,terrain:'goal'}}}}}:p,t)
    if(msg)return m.error(msg)
    m.close()
    create(p)
   }
  }
  render()
  m.start()
 }
 function visual(list,index,start,players){
  const m=modal(t('Визуальный редактор','Visual editor'),'visual')
  const source=list[index],deck={...source,cards:source.cards.map(c=>({...c}))},cards=deck.cards
  const rest=list.filter((_,i)=>i!==index)
  const total=d=>d.cards.reduce((s,c)=>s+c.count,0)*d.copies
  const other=rest.reduce((s,d)=>s+total(d),0)
  const room=1700000-Games.flow.photoChars({decks:rest})
  const cardName=()=>t('Карта ','Card ')+(cards.length+1)
  const max=t('В колоде до 80 видов карт.','Use up to 80 card types.')
  let current=start,tab='card',busy=false
  const item=()=>cards[current]
  const tabs={card:t('Карта','Card'),deck:t('Колода','Deck'),bulk:t('Группой','Batch')}
  m.body.innerHTML='<section class="wk-shelf"><div class="wk-tools">'+
   [tool('add',t('Добавить карту','Add card'),'plus'),tool('copy',t('Копировать карту','Duplicate card'),'duplicate'),
    tool('left',t('Сдвинуть влево','Move left'),'back'),tool('right',t('Сдвинуть вправо','Move right'),'arrow'),
    tool('remove',t('Удалить карту','Delete card'),'trash')].join('')+
   '</div><div class="wk-grid"></div></section><section class="wk-controls"><div class="wk-tabs">'+
   Object.entries(tabs).map(([k,label])=>button('tab:'+k,label)).join('')+'</div><div class="wk-preview"></div><div class="wk-form"></div></section>'
  m.actions.innerHTML='<small class="wk-count"></small>'+button('close',t('Отмена','Cancel'))+button('apply',t('Применить','Apply'),'check','primary')
  const $=m.$,grid=$('.wk-grid'),form=$('.wk-form')
  const face=c=>'<span class="fp-card '+DeckKit.faceClass(deck)+'">'+DeckKit.front(c,deck,esc)+'</span>'
  const tile=(c,i)=>'<button data-wk="pick:'+i+'" '+pressed(i===current)+' aria-label="'+esc((i+1)+' · '+c.name+' × '+c.count)+'">'+
   face(c)+'<small>'+(i+1)+' · ×'+esc(c.count)+'</small></button>'
  const photoTitle=k=>k==='backPhoto'?t('Фото рубашки','Back photo'):k==='facePhoto'?t('Общее фото','Shared face photo'):t('Фото карты','Card photo')
  const upload=(k,title,has,multi=false)=>'<div class="wk-upload">'+button('upload:'+k,title,'upload')+
   '<input hidden data-wk-photo="'+k+'" type="file" accept="image/jpeg,image/png,image/webp"'+(multi?' multiple':'')+'>'+
   (has?tool('editPhoto:'+k,t('Редактировать · ','Edit · ')+photoTitle(k),'edit')+
    tool('clear:'+k,t('Убрать · ','Remove · ')+photoTitle(k),'trash'):'')+'</div>'
  function draw(all=false){
   const sum=total(deck)
   const warning=sum<deck.deal*players
   $('.wk-count').textContent=t('Виды · ','Types · ')+cards.length+'/80 · '+t('Карт · ','Cards · ')+(Number.isFinite(sum)?sum:'—')+
    (warning?t(' · Мало для раздачи',' · Not enough to deal'):'')
   $('.wk-count').classList.toggle('danger',warning||sum+other>2000)
   if(all)grid.innerHTML=cards.map(tile).join('')
   else grid.children[current].outerHTML=tile(item(),current)
   $('.wk-preview').innerHTML=DeckKit.back(deck)+face(item())
   for(const [cmd,disabled] of Object.entries({left:!current,right:current===cards.length-1,remove:cards.length===1,add:cards.length>=80,copy:cards.length>=80}))
    $('[data-wk="'+cmd+'"]').disabled=disabled
  }
  function editor(){
   for(const b of $('.wk-tabs').children)b.setAttribute('aria-pressed',String(b.dataset.wk==='tab:'+tab))
   const c=item()
   if(tab==='card')form.innerHTML=input('name',t('Название карты','Card name'),c.name)+
    pair(number('value',t('Очки','Points'),c.value,-99,99)+number('count',t('Копии','Copies'),c.count,1,40))+
    select('symbol',t('Знак','Symbol'),c.symbol||'',symbols())+
    upload('photo',c.photo?t('Заменить фото карты','Replace card photo'):t('Фото этой карты','Photo for this card'),c.photo)+
    '<small>'+t('Фото карты заменяет знак и общий фон.','A card photo replaces the symbol and the shared background.')+'</small>'
   if(tab==='deck')form.innerHTML=input('name',t('Название колоды','Deck name'),deck.name)+
    pair(number('copies',t('Комплекты','Sets'),deck.copies,1,8)+number('deal',t('На руку','Hand size'),deck.deal,0,10))+
    pair(select('face',t('Фон','Face'),deck.face,{paper:t('Бумага','Paper'),mint:t('Мята','Mint'),night:t('Ночь','Night'),ivory:t('Пергамент','Ivory')})+
     select('back',t('Рубашка','Back'),deck.back,{violet:t('Аметист','Violet'),ruby:t('Рубин','Ruby'),teal:t('Бирюза','Teal'),gold:t('Янтарь','Gold')}))+
    upload('facePhoto',photoTitle('facePhoto'),deck.facePhoto)+upload('backPhoto',photoTitle('backPhoto'),deck.backPhoto)
   if(tab==='bulk')form.innerHTML='<label class="field">'+t('Новые карты по одной на строку','New cards, one per line')+
    '<textarea id="wk-lines" maxlength="4000" rows="3" placeholder="'+t('Ключ\nЗеркало','Key\nMirror')+'"></textarea></label>'+
    pair(number('value',t('Очки','Points'),1,-99,99)+number('count',t('Копии','Copies'),1,1,40))+
    button('lines',t('Добавить список','Add list'),'plus')+button('counts',t('Изменить тираж всех карт','Set copies for all cards'),'duplicate')+
    upload('multiple',t('Фото с карты №','Photos from card #')+(current+1),false,true)+
    '<small>'+t('Фото заменят изображения по порядку имён файлов, начиная с выбранной карты.','Replaces photos starting at the selected card, ordered by filename.')+'</small>'
  }
  function refresh(focus=false){
   draw(true)
   editor()
   if(focus){
    const target=grid.children[current]
    target.focus({preventScroll:true})
    target.scrollIntoView({block:'nearest'})
   }
  }
  function pick(i){
   if(!m.validate())return
   if(tab==='bulk'&&$('#wk-lines').value.trim())return m.error(t('Добавьте список или очистите его.','Add the list or clear it first.'))
   grid.children[current].setAttribute('aria-pressed','false')
   current=i
   tab=tab==='deck'?'card':tab
   draw()
   editor()
   grid.children[i].focus({preventScroll:true})
  }
  function commit(){
   const p=flowPacks(t).blank
   p.decks=[deck]
   const issue=Games.flow.error(p,t)
   if(issue)return m.error(issue)
   if(total(deck)+other>2000)return m.error(t('Уменьшите тираж. Всего можно до 2 000 карт.','Reduce the count to at most 2,000 cards across decks.'))
   if(Games.flow.photoChars(p)>room)return m.error(t('Для фото не хватает места.','Not enough room for photos.'))
   m.close()
   apply(deck,index,current)
  }
  m.change=(key,value)=>{
   if(tab==='bulk')return
   const target=tab==='deck'?deck:item()
   if(key==='symbol'&&!value)delete target.symbol
   else target[key]=value
   draw(tab==='deck'&&key!=='name')
  }
  m.action=(cmd,key)=>{
   if(busy)return
   if(cmd==='pick')return pick(Number(key))
   if(!m.validate())return
   if(tab==='bulk'&&$('#wk-lines').value.trim()&&cmd!=='lines')return m.error(t('Сначала добавьте список или очистите его.','Add the list or clear it first.'))
   if(cmd==='tab'){tab=key;return editor()}
   if(cmd==='apply')return commit()
   if(cmd==='upload')return $('[data-wk-photo="'+key+'"]').click()
   if(cmd==='editPhoto')return importPhotos(key,[(key==='photo'?item():deck)[key]],true)
   const changed=()=>{m.dirty=true;refresh(true)}
   if(cmd==='clear'){
    delete (key==='photo'?item():deck)[key]
    return changed()
   }
   if(cmd==='remove'&&cards.length>1)return m.ask(t('Удалить карту «','Delete “')+item().name+t('» со всеми копиями?','” and all copies?'),t('Удалить','Delete'),()=>{
    cards.splice(current,1);current=Math.min(current,cards.length-1);changed()
   })
   if(cmd==='left'||cmd==='right'){
    const dest=current+(cmd==='left'?-1:1)
    if(!cards[dest])return
    cards.splice(dest,0,cards.splice(current,1)[0])
    current=dest
    return changed()
   }
   if(cmd==='counts'){
    const n=$('[data-wk-field=count]').valueAsNumber
    return m.ask(t('Копий каждого вида будет ','Set copies of each card to ')+n+'?',t('Изменить','Change'),()=>{
     for(const c of cards)c.count=n
     changed()
    })
   }
   if(cmd==='lines'){
    const names=$('#wk-lines').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean)
    if(!names.length||names.some(n=>n.length>40))return m.error(t('Введите названия до 40 знаков каждое.','Enter names up to 40 characters each.'))
    if(names.length+cards.length>80)return m.error(max)
    const value=$('[data-wk-field=value]').valueAsNumber,count=$('[data-wk-field=count]').valueAsNumber
    current=cards.length
    cards.push(...names.map(name=>({name,value,count})))
   }else if(cmd==='copy'||cmd==='add'){
    if(cards.length>=80)return m.error(max)
    const next=cmd==='copy'?{...item()}:{name:cardName(),value:1,count:1}
    if(cmd==='copy')next.name=(next.name.slice(0,30)+t(' · копия',' · copy'))
    current=cmd==='copy'?current+1:cards.length
    cards.splice(current,0,next)
   }else return
   tab='card'
   changed()
   $('[data-wk-field=name]').select()
  }
  m.d.addEventListener('change',e=>{
   const field=e.target.dataset.wkPhoto
   if(!field||busy)return
   const files=[...e.target.files].sort((a,b)=>a.name.localeCompare(b.name,undefined,{numeric:true}))
   e.target.value=''
   importPhotos(field,files)
  })
  async function importPhotos(field,files,edit=false){
   if(!files[0]||busy)return
   const many=field==='multiple',attr=many?'photo':field
   const targets=attr==='photo'?cards.slice(current,current+files.length):[deck]
   if(targets.length!==files.length)return m.error(t('С выбранной карты помещается фото · ','Photo slots from this card · ')+targets.length)
   const controls=[...m.body.querySelectorAll('input:not(:disabled),button:not(:disabled),select,textarea')]
   let free=room-Games.flow.photoChars({decks:[deck]})+targets.reduce((n,x)=>n+(x[attr]?.length||0),0)
   // Reserve space for the remaining cards, just like the studio's list editor.
   const reserve=cards.filter(c=>!c.photo).length+Number(!deck.facePhoto)+Number(!deck.backPhoto)-targets.filter(c=>!c[attr]).length
   const result=[]
   busy=true
   controls.forEach(b=>b.disabled=true)
   $('[data-wk="apply"]').disabled=true
   try{
    for(const file of files){
     m.error(t('Обработка фото · ','Processing · ')+(result.length+1)+' / '+files.length)
     const budget=Math.floor(free/(files.length-result.length+reserve))
     const photo=files.length===1?await PhotoEditor.card(file,budget,{t,icon,title:photoTitle(attr)}):await DeckKit.readPhoto(file,budget)
     if(!m.d.open)return
     if(!photo||edit&&photo===file)return m.error('')
     result.push(photo)
     free-=photo.length
    }
    targets.forEach((c,i)=>c[attr]=result[i])
    m.dirty=true
    m.error('')
    refresh()
   }catch(err){
    m.error(err.message==='fit'?t('Не хватает места для фото.','Not enough room for photos.'):
     t('Выберите JPG, PNG или WebP до 16 МБ и 32 мегапикселей.','Use JPG, PNG or WebP up to 16 MB and 32 megapixels.'))
   }finally{
    controls.forEach(b=>b.disabled=false)
    $('[data-wk="apply"]').disabled=false
    busy=false
    if(m.d.open)$('[data-wk="'+(edit?'editPhoto:':'upload:')+field+'"]')?.focus({preventScroll:true})
   }
  }
  m.body.addEventListener('input',e=>{if(e.target.id==='wk-lines')m.dirty=true})
  refresh()
  m.start()
  grid.children[current]?.scrollIntoView({block:'nearest'})
 }
 return {wizard,visual,starter,genres,directions}
}
