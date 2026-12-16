'use strict'
// A TV or observer is not a seat. Build a public payload on the host. Never
// send a player view and hide private fields with CSS on the receiving device.
;(()=>{
 const text=x=>typeof x==='string'?x:''
 const number=x=>Number.isFinite(x)?x:null
 const localized=x=>typeof x==='string'?x:{ru:text(x?.ru),en:text(x?.en)}
 const publicPlayers=players=>players.map(p=>({id:text(p.id),name:text(p.name),bot:!!p.bot,
   ...(Number.isInteger(p.avatar)&&p.avatar>=0&&p.avatar<6?{avatar:p.avatar}:{})}))
 function social(s,kind){
  return {kind,done:!!s.done,round:s.turn,phase:s.phase,live:s.live.map(text),runoff:!!s.runoff.length,
   total:Object.keys(s.choices).length,out:text(s.news?.out),news:text(s.news?.phase),
   results:s.results.map(([id,n])=>[text(id),number(n)]),winner:s.done?text(s.winner):''}
 }
 function cards(kind,s,players,pack){
  const basic=kind==='match'||kind==='cards'
  const counts=players.map((p,i)=>(basic?s.piles[i]:s.hands[p.id]).length)
  const values=dict=>players.map(p=>number(dict[p.id]))
  const v={kind,done:!!s.done,turn:basic?players[s.turn].id:s.turn,counts,faces:[]}
  if(basic){
   v.stock=s.deck.length
   v.discard=s.match?s.table.length-1:s.bin.length
   v.faces=(s.match?s.table.slice(-1):s.table).map(number)
   v.labels=v.faces.map(i=>text(pack.labels?.[i]))
   if(s.done)v.winners=players.filter((p,i)=>s.result===i).map(p=>p.id)
   return v
  }
  if(s.done)v.winners=s.winners.map(text)
  switch(kind){
   case 'durak':
    Object.assign(v,{guard:s.guard,phase:s.phase,round:s.round,trump:s.trump,stock:s.stock.length,
     discard:s.discard.length,taking:!!s.taking,pairs:s.table.map(x=>[number(x.attack),number(x.cover)])})
    if(s.done)v.loser=s.loser??null
    break
   case 'marriage':
    Object.assign(v,{deal:s.number,trump:s.trump,stock:s.stock.length,score:values(s.score),points:values(s.match),
      target:s.target,prior:s.lead===null&&!!s.last,faces:s.lead!==null?[s.lead]:(s.last?.cards||[]).map(number)})
    break
   case 'thousand':
    Object.assign(v,{deal:s.number,phase:s.phase,trump:s.trump,bid:s.phase==='ready'?null:s.bid,contract:s.contract,bidder:s.phase==='ready'?null:s.bidder,
     points:values(Thousand.displayScores(s).total),score:values(s.score),target:Thousand.displayTarget(s.target),prior:!s.trick.length&&!!s.last,
     faces:(s.trick.length?s.trick:s.last?.cards||[]).map(x=>number(x.card))})
    break
   case 'war':
    v.faces=s.face.map(text);v.round=s.round+(s.face.length===2?0:1);v.pot=s.pot.length
    break
   case 'eights':
    v.faces=[text(s.discards.at(-1))];v.suit=s.choosing?null:'CDSH'.indexOf(s.suit);v.stock=s.deck.length
    if(s.done)v.penalties=players.map(p=>Classics.penalty(s,p.id))
    break
   case 'rummy':
    // Only the upcard, laid melds and aggregate penalties are public.
    Object.assign(v,{phase:s.phase,turn:s.active,round:s.round,contract:s.contract.map(text),stock:s.stock.length,
     discard:s.discard.length,faces:s.discard.slice(-1).map(number),penalties:values(s.total),
     melds:s.melds.map(m=>({id:text(m.id),cards:m.cards.map(number)}))})
    if(s.result){v.turn=null;v.out=text(s.result.winner);v.delta=values(s.result.delta)}
    break
   case 'ochko':
    v.stock=s.deck.length;v.target=s.threshold;v.stood=s.stood.map(text)
    if(s.banker)v.banker=s.banker
    if(s.done){
     v.score=players.map(p=>Classics.points(s.hands[p.id]))
     v.special=players.map(p=>Classics.aces(s.hands[p.id])?'aces':s.banker&&Classics.pictures(s.hands[p.id])?'pictures':'')
    }
    break
   case 'poker':
    if(s.bet){v.pot=s.bet.pot;v.betting=s.bet.round}
    v.exchanged=values(s.exchanged)
    break
  }
  return v
 }
 function flow(s,players,pack){
  const node=pack.nodes.find(n=>n.id===s.node)
  if(node.type==='table'&&s.table){
   if(node.rules==='backgammon')return Backgammon.view(s.table,null)
   return node.rules==='mafia'?social(s.table,'mafia'):cards(node.rules,s.table,players,pack)
  }
  const v={kind:'flow',phase:node.type,turn:s.turn,done:!!s.done,round:s.round,title:text(node.title),
    text:text(node.text),stats:pack.stats.map(x=>text(x.name)),values:players.map(p=>s.seats[p.id].stats.map(number))}
  if(s.strategy?.winner){
   v.phase='end';v.text='';v.strategyWinner=s.strategy.winner
  }else if(s.strategy&&Strategy.pending(s)){
   v.phase=s.strategy.phase;v.text=''
   if(Strategy.simultaneous(v.phase)){v.ready=Object.keys(s.strategy.submitted).length;delete v.turn}
   else v.turn=s.strategy.offer?.to??s.turn
   v.strategyPhase=true
  }
  if(pack.presentation==='party'&&!s.done&&node.type!=='card')v.party=true
  if(pack.presentation==='party'&&node.type==='card'&&node.operation==='discard'&&!s.done){
   // A screen gets only the category, public rule and clock. The secret card
   // and the clue giver's controls never enter this projection.
   v.text=text(node.tip)
   v.prompt={seconds:number(node.seconds)||0}
   if(v.prompt.seconds&&Number.isFinite(s.promptSince)){
    const elapsed=Math.max(0,Date.now()-s.promptSince)
    v.prompt.remaining=Math.max(0,v.prompt.seconds*1000-elapsed)
   }
  }
  if(node.type==='scene'){
   v.options=node.options.map(o=>text(o.label));if(node.mode==='vote')v.total=Object.keys(s.votes).length
   if(node.mode==='host')v.turn=s.hostId??'p0'
  }
  if(node.type==='roll')v.expr=text(node.expr)
  if(pack.board.atlas){
   v.atlasBoard={w:pack.board.w,h:pack.board.h,kind:pack.board.kind,atlas:Atlas.view(s,pack.board,null,node,false)}
  }else if(pack.board.kind!=='none'){
   v.grid={w:pack.board.w,h:pack.board.h,hex:pack.board.kind==='hex'}
   v.cells=players.map(p=>number(s.seats[p.id].cell))
  }
  if(!v.prompt&&(pack.cards.length||pack.decks?.length))v.counts=players.map(p=>s.seats[p.id].hand.length)
  if(s.done&&window.standardMatch?.(pack)){
   const high=Math.max(...v.values.map(xs=>xs[0]))
   v.winners=players.filter((_,i)=>v.values[i][0]===high).map(p=>p.id)
  }
  return v
 }
 function view({state:s,game,players,pack}){
  switch(game){
   case 'town':return social(s,'town')
   case 'flow':return flow(s,players,pack)
   case 'cards':case 'match':return cards(game,s,players,pack)
   case 'route':
    // The route engine's public view copies only coordinates, never the events
    // of unvisited spaces. It does not access the second (seat) argument.
    return {kind:game,...Games.route.view(s,null,players,pack)}
   case 'draughts':return {kind:game,done:!!s.done,turn:players[s.turn].id,board:s.board.map(number),
    last:s.last.map(number),taken:s.taken.map(number),plies:s.plies,
    winners:s.done?players.filter((_,i)=>s.result===i).map(p=>p.id):[]}
   case 'story':{
    // Resolve the built-in bilingual chapter without supplying any real
    // player's identity, notes, or votes to the chapter lookup.
    const book=Games.story.view({path:s.path,notes:[],votes:{},tie:s.tie,done:s.done},'tv',[{id:'tv'}],pack)
    const page=book.history.at(-1)
    return {kind:game,done:!!s.done,chapter:s.path.length,title:localized(page.title),text:localized(page.text),
     options:book.choices.map(c=>localized(c.title)),total:Object.keys(s.votes).length,tie:!!s.tie.length}
   }
   case 'rpg':return {kind:game,done:!!s.done,round:s.round,goal:text(s.goal),cursor:s.cursor,
    heroes:[...players.map(p=>({id:p.id,hero:s.party[p.id]})),...s.extras.map(hero=>({id:hero.id,hero}))]
      .map(({id,hero})=>({id,name:text(hero.name),hp:number(hero.hp),max:number(hero.max)})),
    order:s.order.map(x=>({id:text(x.id),roll:number(x.roll.total)}))}
   default:return {kind:'unknown',done:!!s.done}
  }
 }
 const deadlines=new WeakMap()
 function promptClock(prompt,t){
  if(!Number.isFinite(prompt.seconds)||!prompt.seconds)return ''
  if(!Number.isFinite(prompt.remaining))return '<span class="au-duration">'+prompt.seconds+t(' с',' s')+'</span>'
  // Use the host's remaining time, anchored once on this device. Redrawing
  // the same snapshot must not restart the countdown.
  if(!deadlines.has(prompt))deadlines.set(prompt,Date.now()+prompt.remaining)
  return '<party-clock role="timer" data-until="'+deadlines.get(prompt)+'" data-seconds="'+prompt.seconds+'"></party-clock>'
 }
 function snapshot(s){
  const log=s.log.filter(e=>!e.only&&!e.private).slice(-4).map(e=>e.result?
    {id:text(e.id),dice:e.result.dice.map(number),total:number(e.result.total)}:
    {id:text(e.id),delta:number(e.delta),score:number(e.score)})
  return {game:s.game,players:publicPlayers(s.players),rev:s.rev,done:!!s.state.done,
   cover:text(s.pack.cover)||null,title:text(s.pack.title)||null,v:view(s),log}
 }
 const suits=['♣','♦','♠','♥']
 function card(code,kind){
  const ranks=['marriage','thousand'].includes(kind)?'9JQKTA':'23456789TJQKA'
  const durak=kind==='durak'&&Durak.face(code)
  const value=durak?durak.value:typeof code==='string'?code.slice(0,-1):ranks[code%ranks.length]?.replace('T','10')
  const k=durak?durak.suit:typeof code==='string'?'CDSH'.indexOf(code.slice(-1)):Math.floor(code/ranks.length)
  if(!/^(?:[2-9]|10|[JQKA])$/.test(value)||!suits[k])return ''
  return '<span class="au-card" role="img" aria-label="'+value+suits[k]+'">'+PlaySurface.face(value,k)+'</span>'
 }
 function table(v,{t,esc:e,icon},name){
  const meta=[]
  if(v.round)meta.push(t('Раунд ','Round ')+v.round)
  if(v.kind==='rummy')meta.push(e(ContractRummy.label(v.contract,t)))
  if(v.deal)meta.push(t('Раздача ','Deal ')+v.deal)
  if(Number.isInteger(v.trump))meta.push(t('Козырь ','Trump ')+suits[v.trump])
  if(Number.isInteger(v.suit))meta.push(t('Масть ','Suit ')+suits[v.suit])
  else if(v.kind==='eights')meta.push(t('Выбор масти','Suit pending'))
  if(v.bid)meta.push(v.contract?t('Заказ ','Contract ')+v.contract:t('Ставка ','Bid ')+v.bid)
  if(v.target)meta.push(t('Цель ','Target ')+v.target)
  if(v.pot!=null)meta.push(t('На кону ','Pot ')+v.pot)
  if(v.stock!=null)meta.push(t('Колода ','Stock ')+v.stock)
  if(v.discard!=null)meta.push(t('Сброс ','Discard ')+v.discard)
  const span=s=>'<span>'+s+'</span>'
  const labels=v.labels?.filter(Boolean).map(e).join(' · ')
  const count=v.pairs?.length||v.faces.length
  const mark=c=>e(ContractRummy.accessible(c,t))
  const pile=v.pairs?.map(([a,b])=>'<div class="au-pair">'+card(a,v.kind)+(b===null?'':card(b,v.kind))+'</div>').join('')||
    v.faces.map(c=>v.kind==='rummy'?'<span class="au-card" role="img" aria-label="'+mark(c)+'">'+ContractRummy.face(c)+'</span>':card(c,v.kind)).join('')
  const melds=v.melds?.map(m=>span(name(m.id)+' · '+m.cards.map(mark).join(' '))).join('')
  let empty=t('Ждём первую карту','Waiting for the first card')
  if(v.kind==='rummy')empty=t('Сброс пуст','Discard pile empty')
  if(v.kind==='poker')empty=v.betting?t('Торги · ','Betting · ')+v.betting+' / 2':t('Обмен карт','Card exchange')
  if(v.kind==='ochko')empty=t('Карты закрыты','Cards are face down')
  if(v.kind==='thousand')empty=({ready:t('Ждём начала торгов','Waiting to start'),bid:t('Торги','Bidding'),pass:t('Снос карт','Passing cards'),contract:t('Объявление заказа','Setting the contract')})[v.phase]||empty
  const content=pile?'<div class="au-cards'+(v.pairs?' au-pairs':'')+(count>10?' au-many':'')+'" style="--n:'+count+'">'+pile+'</div>':
   '<div class="au-deck">'+(icon('cards'))+'<strong>'+(v.done?t('Партия завершена','Game over'):empty)+'</strong></div>'
  return '<div class="au-felt"><div class="au-meta">'+meta.map(span).join('')+'</div>'+content+
   (melds?'<div class="au-meta">'+melds+'</div>':'')+
   (v.prior?'<p>'+t('Последняя взятка','Last trick')+'</p>':'')+(labels?'<p>'+labels+'</p>':'')+'</div>'
 }
 function draughts(v,t){
  const squares=v.board.map((piece,i)=>{
   const dark=((i>>3)+i%8)%2
   const c=String.fromCharCode(97+i%8)+(8-(i>>3))
   const king=Math.abs(piece)===2
   const title=c+(piece?' · '+(piece>0?t('Белые','White'):t('Чёрные','Black'))+(king?t(' · Дамка',' · King'):''):'')
   return '<div aria-label="'+title+'" class="'+(dark?'au-dark':'')+(v.last.includes(i)?' au-trace':'')+(v.taken.includes(i)?' au-taken':'')+'">'+
    (piece?'<span class="'+(piece>0?'au-white':'au-black')+'">'+(king?'♛':'')+'</span>':'')+'</div>'
  }).join('')
  return '<div class="au-checkers" role="img" aria-label="'+t('Шашки','Draughts')+'">'+squares+'</div>'
 }
 function grid(v,players,e){
  const {w,h,hex}=v.grid
  const unit=hex?2/Math.sqrt(3):1,stride=hex?unit*.75:1
  const width=w+(hex ? .5 : 0),height=unit+(h-1)*stride
  let body=''
  for(let i=0;i<w*h;i++){
   const x=i%w,y=Math.floor(i/w),at=players.filter((_,k)=>v.cells[k]===i+1)
   const left=(x+(hex&&y%2 ? .5 : 0))*100/width,top=y*stride*100/height
   body+='<div title="'+at.map(p=>e(p.name)).join(' · ')+'" class="fp-cell'+((x+y)%2?' fp-alt':'')+(at.length?' au-occupied':'')+'" style="left:'+left+'%;top:'+top+'%;width:'+100/width+'%;height:'+100*unit/height+'%"><span>'+(i+1)+'</span></div>'
  }
  return '<div class="fp-play au-map"><div class="fp-board'+(hex?' fp-hex':'')+'" style="--fp-cols:'+width+';aspect-ratio:'+width/height+';max-width:'+(width/height*47)+'vh">'+body+'</div></div>'
 }
 function render(snapshot,ui){
  const {t,esc:e,icon}=ui,{v,players,cover,log}=snapshot
  if(v.kind==='backgammon')return Backgammon.render({...v,moves:[]},{...ui,players,id:null,avatar:PlaySurface.avatar})
  const label=x=>e(typeof x==='string'?x:t(x?.ru,x?.en))
  const name=id=>'<bdi>'+e(players.find(p=>p.id===id)?.name)+'</bdi>'
  const social=v.kind==='town'||v.kind==='mafia'
  const hero=v.kind==='rpg'?v.order[v.cursor]:null
  const current=v.done||v.total!=null?null:hero?.id??v.turn
  const announce=current&&v.kind!=='route'?'<span class="turn-announce" role="status">'+t('Ходит ','To play · ')+
    (hero?e(v.heroes.find(h=>h.id===hero.id)?.name):name(current))+'</span>':''
  const win=v.winners||[]
  const progress=(n,total)=>'<div class="au-progress"><strong>'+t('Готовы','Ready')+' · '+n+' / '+total+'</strong><progress value="'+n+'" max="'+total+'"></progress></div>'
  const bar=(message,sub='')=>!message&&!sub?'':'<div class="au-announcement'+(v.done?' au-final':'')+'" role="status">'+
    icon(v.done?'flag':'clock')+'<strong>'+(message||sub)+'</strong>'+(message&&sub?'<span>'+sub+'</span>':'')+'</div>'
  let headline='',info='',content=''
  if(v.kind==='route'){
   content=window.renderRoute(v,{...ui,players,id:null,shared:false})
   if(v.done)content=PlaySurface.result(snapshot,ui,content,'',true)
  }else if(v.kind==='draughts'){
   headline=t('Ход ','Move ')+(1+Math.floor(v.plies/2));content=draughts(v,t)
  }else if(v.kind==='rpg'){
   if(v.round)info=t('Раунд ','Round ')+v.round
   content='<div class="au-scene"><div class="au-banner">'+art('rpg')+'<h2>'+t('Отряд','Party')+'</h2></div><div class="au-body">'+
    (v.goal?'<p>'+e(v.goal)+'</p>':'')+(v.order.length?'<h3>'+t('Инициатива','Initiative')+'</h3>':'')+
    (v.order.length?v.order:v.heroes).map((p,i)=>{
      const h=v.heroes.find(h=>h.id===p.id)
      return h?'<div class="au-hero'+(current===p.id?' au-now turn-current" aria-current="true':'')+'"><strong>'+e(h.name)+'</strong><span>'+h.hp+' / '+h.max+' HP</span>'+(p.roll!=null?'<b>'+icon('dice')+p.roll+'</b>':'')+'</div>':''
    }).join('')+'</div></div>'
  }else if(social||v.kind==='flow'||v.kind==='story'){
   let body='',title=''
   if(social){
    const night=v.phase==='night'
    title=night?t('Ночь','Night'):v.phase==='talk'?t('Обсуждение','Discussion'):v.runoff?t('Повторное голосование','Runoff vote'):t('Голосование','Voting')
    if(v.done)title=v.winner==='city'?t('Город победил','The city wins'):v.kind==='mafia'?t('Мафия победила','Mafia wins'):t('Тени победили','Shadows win')
    headline=t('Раунд ','Round ')+v.round
    info=t('В игре · ','Still playing · ')+v.live.length+' / '+players.length
    if(!v.done&&v.phase!=='talk')body+=progress(v.total,v.live.length,night)
    if(v.out)body+='<p>'+t('Игра завершена для ','Out of the game · ')+name(v.out)+'</p>'
    else if(v.news==='night')body+='<p>'+t('Ночью никто не выбыл.','Everyone survived the night.')+'</p>'
    else if(v.news==='vote'||v.news==='tie')body+='<p>'+t('Голоса разделились поровну.','The vote was tied.')+'</p>'
    if(v.phase==='talk'&&!v.done)body+='<p>'+t('Когда все выскажутся, хозяин откроет голосование.','The host opens the vote after everyone has spoken.')+'</p>'
    if(v.results.length)body+='<h3>'+t('Итоги голосования','Voting results')+'</h3><div class="au-results">'+v.results.map(([id,n])=>'<b>'+name(id)+' · '+n+'</b>').join('')+'</div>'
   }else if(v.kind==='flow'&&v.prompt){
    info=t('Раунд ','Round ')+v.round
    title=label(v.title)
    const waiting=v.prompt.seconds&&!Number.isFinite(v.prompt.remaining)
    body='<h3 data-expiry="'+t('Время вышло. Ждём результат.','Time is up. Waiting for the result.')+'">'+
      (waiting?t('Дождитесь сигнала.','Wait for the signal.'):t('Угадывайте вслух.','Guess aloud.'))+'</h3>'
   }else if(v.kind==='flow'&&v.party&&!v.done){
    title=label(v.title)
    info=t('Раунд ','Round ')+v.round
    body='<p>'+t('Вы наблюдаете. Когда начнётся отсчёт, угадывайте вслух.','You are watching. Guess aloud once the timer starts.')+'</p>'
   }else{
    title=label(v.title)
    headline=v.chapter?t('Глава ','Chapter ')+v.chapter:v.total!=null?t('Голосование','Voting'):''
    info=v.round?t('Раунд ','Round ')+v.round:''
    if(v.strategyPhase){
     headline=StrategyUI.phases(t)[v.phase]
     if(v.ready!=null)body+=progress(v.ready,players.length)
    }
    if(v.strategyWinner)title=t('Победа · ','Winner · ')+name(v.strategyWinner)
    if(v.text)body+='<p>'+label(v.text)+'</p>'
    if(v.expr)body+='<h3>'+icon('dice')+e(v.expr)+'</h3>'
    if(v.grid)body+=grid(v,players,e)
    if(v.atlasBoard)body+=AtlasPlay.render({board:v.atlasBoard,stats:v.stats},{...ui,players,avatar:PlaySurface.avatar})
    if(v.options?.length&&!v.done)body+='<ol>'+v.options.map(s=>'<li>'+label(s)+'</li>').join('')+'</ol>'
    if(!v.done&&v.total!=null)body+=v.tie?'<p>'+t('Решает хозяин','Host decides')+'</p>':progress(v.total,players.length)
   }
   const caption=v.kind==='flow'&&v.prompt?'<div class="au-prompt"><div><small>'+t('Категория','Category')+
    '</small><h2>'+title+'</h2></div>'+promptClock(v.prompt,t)+'</div>':'<h2>'+title+'</h2>'
   content='<div class="au-scene"><div class="au-banner">'+art(cover||v.kind)+caption+'</div>'+(body?'<div class="au-body">'+body+'</div>':'')+'</div>'
  }else if(v.faces){
   if(v.kind==='rummy'&&v.phase==='result')headline=v.out?t('Без штрафа · ','Went out · ')+name(v.out):t('Пересдача без штрафов','Redeal without penalties')
   if(v.bid)info=t('Старшая ставка · ','High bid · ')+name(v.bidder)
   content=table(v,ui,name)
  }
  if(v.done&&v.kind!=='route'){
   headline=t('Партия завершена','Game over');info=''
   if(social)headline=t('Итоги игры','Final result')
   else if(v.kind==='ochko'&&!win.length)headline=t('Все перебрали','Everyone went over')
   else if(win.length>1&&(v.kind==='war'||v.kind==='eights'||v.kind==='ochko'&&!v.banker))headline=t('Ничья','Draw')
   else if(v.kind==='durak')headline=v.loser?t('С картами остался ','Left with cards · ')+name(v.loser):t('Ничья','Draw')
   else if(win.length)headline=t(win.length>1?'Победители · ':'Победитель · ',win.length>1?'Winners · ':'Winner · ')+win.map(name).join(', ')
   else if(['match','draughts'].includes(v.kind))headline=t('Ничья','Draw')
  }
  const seats=players.map((p,i)=>{
   const detail=[],active=current===p.id
   if(social)detail.push(v.live.includes(p.id)?t('В игре','In play'):t('Выбыл','Out'))
   if(v.kind==='durak'&&!v.done&&v.guard===p.id)detail.push(v.taking?t('Забирает','Taking'):t('Отбивается','Defending'))
   if(v.kind==='draughts')detail.push((i?t('Чёрные','Black'):t('Белые','White'))+' · '+v.board.filter((c,k)=>(i?c<0:c>0)&&!v.taken.includes(k)).length)
   if(v.exchanged?.[i]!=null)detail.push(t('Обмен · ','Drew · ')+v.exchanged[i])
   if(v.stood?.includes(p.id)&&!v.done)detail.push(t('Хватит','Stood'))
   if(v.points)detail.push(t('Всего ','Total ')+v.points[i])
   if(v.penalties)detail.push(t('Штраф · ','Penalty · ')+v.penalties[i])
   if(v.delta)detail.push(t('За раунд +','Round +')+v.delta[i])
   if(v.banker===p.id)detail.push(t('Банкир','Banker'))
   else if(v.special?.[i])detail.push(v.special[i]==='aces'?t('Два туза','Two aces'):t('Пять фигур','Five pictures'))
   else if(v.score)detail.push(v.score[i]+t(' очк.',' pts'))
   if(v.values)v.values[i].forEach((value,k)=>detail.push(e(v.stats[k])+' '+value))
   if(v.cells)detail.push(t('Клетка ','Cell ')+v.cells[i])
   if(v.kind==='rpg')detail.push(e(v.heroes[i].name))
   if(snapshot.offline?.includes(p.id))detail.push(t('Нет связи','Offline'))
   const count=v.counts?'<strong aria-label="'+t('Карт','Cards')+' '+v.counts[i]+'">'+icon('cards')+v.counts[i]+'</strong>':''
   return '<div class="au-seat'+(active?' au-now turn-current" aria-current="true':'')+'">'+PlaySurface.avatar(p)+'<div>'+name(p.id)+
    (detail.length?'<small>'+detail.join(' · ')+'</small>':'')+'</div>'+count+'</div>'
  }).join('')
  const events=log?.length?'<aside class="au-log">'+log.slice(-3).reverse().map(l=>'<span>'+icon(l.dice?'dice':'plus')+name(l.id)+
   (l.dice?' · '+l.dice.slice(0,5).join(' + ')+(l.dice.length>5?'…':'')+' = '+l.total:' · '+(l.delta>0?'+':'')+l.delta+' = '+l.score)+'</span>').join('')+'</aside>':''
  const stage=v.kind==='route'?content:'<div class="au-layout"><section class="au-stage">'+bar(headline,info)+content+'</section>'+
   '<section class="au-side"><h3>'+icon('users')+t('Игроки','Players')+' · '+players.length+'</h3><div class="au-roster">'+seats+'</div></section></div>'
  return '<div class="au-view'+(social?' au-social':'')+'">'+announce+stage+events+'</div>'
 }
 window.Audience={snapshot,render}
})()
