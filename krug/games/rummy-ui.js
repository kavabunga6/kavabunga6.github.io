'use strict'
// Selection and sorting stay on this device. Moves contain only physical card ids.
;(()=>{
 const game=window.ContractRummy
 const ranks=['','','2','3','4','5','6','7','8','9','10','J','Q','K','A']
 const mark=c=>game.rank(c)===15?'★':ranks[game.rank(c)]+'♣♦♠♥'[game.suit(c)]
 function face(card){
  if(game.rank(card)!==15)return PlaySurface.face(ranks[game.rank(card)],game.suit(card))
  return '<svg class="pt-face rm-joker" viewBox="0 0 100 140" aria-hidden="true"><g fill="#6437b0"><path d="M12 5l3 7 8 1-6 6 1 8-6-4-7 4 2-8-6-6 8-1zM88 135l-3-7-8-1 6-6-1-8 6 4 7-4-2 8 6 6-8 1z"/><path d="M26 75Q22 45 12 49Q32 41 41 57L50 31 60 57Q74 41 88 49Q77 48 74 75Z"/><rect x="26" y="78" rx="4" width="48" height="9"/><text x="50" y="106" font-size="15" font-weight="800" text-anchor="middle">JOKER</text></g><g fill="#f3a528"><circle cx="50" cy="31" r="6"/><circle cx="12" cy="49" r="6"/><circle cx="88" cy="49" r="6"/><path d="M50 52l7 10-7 10-7-10z"/></g></svg>'
 }
 const {label}=game
 let key='',selected=[],bySuit=false,noMatch=false
 const size=v=>v.contract.reduce((n,x)=>n+Number(x.slice(1)),0)
 function choose(action,v){
  noMatch=false
  if(action==='sort')bySuit=!bySuit
  else if(action==='clear')selected=[]
  else if(action==='find'){
   const extra=v.hand.length-size(v)
   const result=extra>0&&game.group(v.hand,v.contract,v.rules,extra===1?v.taken:null)
   noMatch=!result
   if(result)selected=result.flat()
  }else{
   const card=Number(action)
   if(!v.hand.includes(card))return
   if(selected.includes(card))selected=selected.filter(c=>c!==card)
   else if(v.opened[v.turn])selected=[card]
   else selected.push(card)
  }
 }
 function render(v,u){
  const {id,t,esc:e,data}=u
  const name=pid=>e(u.players.find(p=>p.id===pid)?.name||'')
  const sig=[id,v.round,v.phase,v.turn,v.turns,...v.hand].join(':')
  if(sig!==key){key=sig;selected=[];noMatch=false}
  const mine=v.turn===id,play=mine&&v.phase==='play',draw=mine&&v.phase==='draw',result=v.phase==='result'
  const opened=v.opened[id],len=selected.length,one=len===1?selected[0]:null,n=size(v)
  const action=(move,enabled)=>enabled?data(move):'disabled'
  const btn=(title,attr,style='')=>'<button type="button" class="btn '+style+'" '+attr+'>'+title+'</button>'
  const round=t('Раунд ','Round ')+v.round+' / 10'
  const seats=v.seats.map(p=>{
   const prompted=v.phase==='buy'&&p.id===v.turn
   return {id:p.id,count:result?null:p.count,prompted,
    detail:prompted?t('Покупка','Buying'):(p.opened&&!result?'✓ ':'')+'<span class="rm-penalty">'+t('Штраф ','Penalty ')+'</span>'+p.total}
  })
  const tip=t('Меньше штрафных очков — лучше.','The lowest penalty total wins.')
  const score=s=>'<div class="rm-score"><header><b>'+t('Игрок','Player')+'</b><span>'+t('Раунд','Round')+'</span><span>'+t('Всего','Total')+'</span></header>'+s.map(p=>'<div><b>'+name(p.id)+'</b><span>+'+v.result.delta[p.id]+'</span><strong>'+p.total+'</strong></div>').join('')+'</div>'
  const archive='<details class="panel rm-log" data-draft="rm-rounds"><summary>'+u.icon('book')+t('Контракты и штрафы','Contracts and penalties')+'</summary>'+
   '<p>'+tip+' '+t('За карты в руке от 2 до 9 начисляют их номинал. За 10, валета, даму или короля дают 10, за туза 11, за джокера 15.','Cards 2–9 count at face value. Tens and face cards cost 10, aces 11 and jokers 15.')+'</p>'+
   '<p>'+t('Сдаёт ','Dealer · ')+name(v.dealer)+'</p><ol>'+game.contracts.map((list,i)=>{
    const row=v.history[i]
    return '<li'+(i===v.round-1?' aria-current="step"':'')+'>'+label(list,t)+(row?'<small>'+v.seats.map(p=>name(p.id)+' +'+row.delta[p.id]).join(' · ')+'</small>':'')+'</li>'
   }).join('')+'</ol></details>'
  const table=(center,meta)=>u.table({turn:result?null:v.turn,seats,center,meta,compact:true})
  if(result){
   const redeal=v.result.winner===null
   const outcome=redeal?t('Никто не вышел. Повторяем раунд без штрафов.','Nobody went out. Replay this round without penalties.'):t('Без штрафа · ','Went out · ')+name(v.result.winner)
   const next=v.done?'':u.host?btn((redeal?t('Пересдать','Redeal'):t('Следующий раунд','Next round'))+u.icon('arrow'),data({kind:'next'}),'primary'):'<p>'+t('Ведущий начнёт следующий раунд.','Waiting for the host to start the next round.')+'</p>'
   return '<div class="rm-game">'+table('<div class="rm-result"><strong>'+outcome+'</strong>'+(redeal?'':score([...v.seats].sort((a,b)=>a.total-b.total)))+'<small>'+tip+'</small></div>',round)+next+archive+'</div>'
  }
  const accessible=c=>game.accessible(c,t)
  const pile=(kind,title,count,card)=>{
   const back=kind==='stock',enabled=draw&&(back||card!==null)
   const image=back?u.icon('cards'):card===null?'':face(card)
   const info=title+' · '+count,short=back?title:t('Сброс','Discard')
   return '<button type="button" class="rm-pile" '+action({kind},enabled)+' aria-label="'+info+(!back&&card!==null?' · '+accessible(card):'')+'">'+
     '<span '+(!back&&card!==null?'data-piece="'+card+'" ':'')+'class="cl-card'+(back?' cl-back':card===null?' rm-empty':'')+'">'+image+'</span><span>'+short+' · '+count+'</span></button>'
  }
  const center='<div class="rm-piles">'+pile('stock',t('Колода','Stock'),v.stock,null)+pile('take',t('Сброс','Discard pile'),v.discard,v.top)+'</div>'
  const meta='<span>'+round+'</span><strong class="rm-goal">'+(opened?'✓ ':'')+label(v.contract,t)+'</strong>'
  const canExtend=play&&opened&&len===1&&v.hand.length>1&&(v.hand.length!==2||v.taken===null||one===v.taken)
  let possible=false
  const melds=v.melds.map((m,i)=>{
   const allowed=canExtend&&game.extend(m,one,v.rules)
   if(allowed)possible=true
   return '<button class="rm-meld" type="button" '+action({kind:'extend',meld:i,card:one},allowed)+'><small>'+name(m.id)+(allowed?' +':'')+'</small><span>'+
    m.cards.map(c=>'<b class="'+(game.rank(c)===15?'wild':game.suit(c)%2?'red':'')+'">'+mark(c)+'</b>').join('')+'</span></button>'
  }).join('')
  let status='',controls=''
  const buy=btn(t('Купить','Buy')+(draw?' · '+mark(v.top)+' + '+(v.rules.rummyBuy+1)+t(' из колоды',' from stock'):'')+' ('+(v.buys[id]+1)+'/'+v.buyLimit+')',data({kind:'buy'}),draw?'':'primary')
  const count=v.rules.rummyBuy
  if(!mine&&v.phase==='buy')status=name(v.turn)+t(' решает, купить ли сброс.',' is deciding whether to buy the discard.')
  else if(!mine)status=opened?t('Контракт выложен','Contract laid down'):t('Карт для контракта · ','Cards for the contract · ')+n
  else if(draw){
   status=v.top===null?t('Возьмите карту из колоды.','Draw a stock card.'):t('Возьмите карту из колоды или сброса.','Draw from the stock or discard pile.')
   if(v.canBuy){
    status=t('Возьмите одну карту или купите сброс.','Draw one card or buy the discard.')
    controls=buy
   }
  }else if(v.phase==='buy'){
   status=t('Купить ','Buy ')+(game.rank(v.top)===15?t('джокера','a joker'):accessible(v.top))+' + '+count+t(' из колоды вне очереди?',' from stock out of turn?')
   controls=btn(t('Пропустить','Pass'),data({kind:'pass'}))+buy
  }else if(play){
   const canOpen=!opened&&len===n&&v.hand.length>n&&(v.hand.length!==n+1||v.taken===null||selected.includes(v.taken))&&game.group(selected,v.contract,v.rules)
   const canDiscard=one!==null&&one!==v.taken
   status=noMatch?(v.hand.length<=n?t('Мало карт. При случае купите сброс.','Too few cards. Buy a discard next time.'):t('Контракта пока нет. Сбросьте карту.','No contract yet. Discard a card.')):
    possible?t('Нажмите на подсвеченную группу.','Tap a highlighted meld.'):
    one!==null&&one===v.taken?t('Эту карту нельзя вернуть сразу.','You can’t discard that card yet.'):
    canOpen?t('Контракт собран. Выложите выбранные карты.','Complete contract. Lay down the selected cards.'):
    opened?t('Выберите карту для добавления или сброса.','Choose a card to lay off or discard.'):
    len>1?t('Выбрано ','Selected ')+len+' / '+n+(len>=n?t(' · Проверьте группы',' · Check the melds'):''):
    t('Сбросьте одну карту или выложите контракт.','Discard one card or lay down the contract.')
   if(!opened)controls=btn(len?t('Снять','Clear'):t('Подобрать','Auto-select'),'data-rm="'+(len?'clear':'find')+'"')+
    btn(t('Выложить','Lay down'),action({kind:'open',cards:selected},canOpen),'primary')
   controls+=btn(t('Сбросить','Discard')+(canDiscard?' '+mark(one):''),action({kind:'discard',card:one},canDiscard),canDiscard?'primary':'')
  }
  const byRank=(a,b)=>game.rank(a)-game.rank(b),suit=(a,b)=>game.suit(a)-game.suit(b)
  const cards=[...v.hand].sort((a,b)=>bySuit?suit(a,b)||byRank(a,b):byRank(a,b)||suit(a,b))
  const hand='<div class="rm-hdr"><strong>'+t('Мои карты','My cards')+' · '+cards.length+'</strong>'+
    btn(bySuit?t('По масти','By suit'):t('По рангу','By rank'),'data-rm="sort" aria-label="'+t('Изменить сортировку карт','Change card order')+'"','rm-sort')+'</div>'+
    '<div class="cl-hand rm-hand" role="group" aria-label="'+t('Мои карты','My cards')+'">'+cards.map(c=>
     '<button type="button" class="cl-card" data-piece="'+c+'" data-rm="'+c+'" '+(play?'':'disabled')+' aria-label="'+accessible(c)+'" aria-pressed="'+selected.includes(c)+'">'+face(c)+'</button>').join('')+'</div>'
  const summary='<div class="rm-totals"><span>'+t('Покупки','Buys')+' <b>'+v.buys[id]+'/'+v.buyLimit+'</b></span><span>'+t('Штраф в руке','Hand penalty')+' <b>'+v.hand.reduce((sum,c)=>sum+game.points(c),0)+'</b></span></div>'
  return '<div class="rm-game">'+table(center,meta)+
   '<div class="rm-turn"><div role="status">'+status+'</div>'+(controls?'<div class="rm-actions">'+controls+'</div>':summary)+'</div>'+hand+
   (melds?'<div class="rm-melds">'+melds+'</div>':'')+archive+'</div>'
 }
 function selection(previous){
   const snapshot={key,selected:[...selected],bySuit,noMatch}
   if(previous)({key,selected,bySuit,noMatch}=previous)
   return snapshot
 }
 Object.assign(game,{render,choose,face,selection,accessible:(c,t)=>game.rank(c)===15?t('Джокер','Joker'):mark(c)})
})()
