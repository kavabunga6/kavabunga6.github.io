'use strict'
// Called only after a legal move. Store small, language-independent public
// facts, never a copy of the action, hand, vote, or any of the draw piles.
;(()=>{
 const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'],suits='♣♦♠♥'
 const seat=x=>typeof x==='string'&&/^p(?:[0-9]|1[01])$/.test(x)
 const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max
 const card=(rank,suit)=>13*suit+ranks.indexOf(rank)
 const standard=x=>typeof x==='string'&&/^(?:[2-9JQKA]|10)[CDSH]$/.test(x)?card(x.slice(0,-1),'CDSH'.indexOf(x.at(-1))):-1
 const marriage=x=>int(x,23)?card(['9','J','Q','K','10','A'][x%6],Math.floor(x/6)):-1
 const durak=x=>{const c=Durak.face(x);return card(c.value,c.suit)}
 const face=n=>int(n,51)?ranks[n%13]+suits[Math.floor(n/13)]:''
 const square=i=>'abcdefgh'[i%8]+(8-(i>>3))
 const pieces=s=>s.board.filter(Boolean).length-s.taken.length
 function record(rule,before,after,id,move,push){
   if(!seat(id)||!move||!before||!after)return
   const log=(kind,fields={},by=id)=>{if(by===''||seat(by))push({id:by,kind:'card.'+kind,...fields})}
   const played=(kind,n)=>{if(int(n,51))log(kind,{card:n})}
   switch(rule){
    case 'durak':{
     const closed=before.table.length>0&&!after.table.length
     if(move.kind==='play'&&int(move.card,51)){
       const n=durak(move.card)
       if(before.phase==='defend')log('cover',{card:n,over:durak(before.table.at(-1).attack)})
       else if(before.phase==='extra')played('extra',n)
       else log('lead',{card:n,target:before.guard})
     }else if(move.kind==='pass')log('pass')
     else if(move.kind==='take'&&!closed)log('taking')
     if(closed){
       const count=before.table.reduce((sum,p)=>sum+(p.cover===null?1:2),move.kind==='play'?1:0)
       log(after.last.taken?'collect':'clear',{count},before.guard)
     }
     break
    }
    case 'marriage':
     if(move.kind==='play'){
       played('play',marriage(after.lead??after.last.cards[1]))
       if(before.lead!==null)log('trick',{points:after.last.gained},after.last.winner)
     }else if(move.kind==='swap')played('swap',marriage(after.swap.card))
     else if(move.kind==='pass')log('noSwap')
     else if(move.kind==='deal')log('deal',{number:after.number})
     else if(move.kind==='close')log('close')
     else if(move.kind==='draw')log('draw')
     else if(move.kind==='claim'&&after.claim)log('claim',{count:after.claim.count,points:after.claim.points})
     else if(move.kind==='meld')log('meld',{suit:after.pending,points:after.pending===after.trump?40:20})
     break
    case 'poker':
     // Toggling a discard is private. Only the committed exchange count is public.
     if(move.kind==='draw')log('exchange',{count:after.exchanged[id]})
     else if(before.bet?.round){
       if(move.kind==='check'||move.kind==='fold')log(move.kind)
       else log(move.kind==='call'?'call':before.bet.target?'raise':'bet',{count:after.bet.pot-before.bet.pot})
       if(after.bet.deal!==before.bet.deal)log('redeal',{count:after.bet.pot},'')
     }
     break
    case 'ochko':
     if(move.move==='hit')log('draw')
     if(move.move==='stand')log('stand')
     break
    case 'rummy':{
     // Store only the visible face, without a deck or joker copy number.
     const visible=(kind,c)=>{if(int(c,107))log(kind,{card:c>=104?52:c%52})}
     if(move.kind==='stock')log(after.phase==='buy'?'chooseDraw':'draw')
     else if(move.kind==='take'||move.kind==='buy')visible(move.kind==='take'?'pickup':'buy',before.discard.at(-1))
     else if(move.kind==='pass')log('skipBuy')
     else if(move.kind==='open')log('contract',{count:after.melds.slice(before.melds.length).reduce((n,m)=>n+m.cards.length,0)})
     else if(move.kind==='extend')visible('extend',after.melds[move.meld].cards.find(c=>!before.melds[move.meld].cards.includes(c)))
     else if(move.kind==='discard')visible('drop',after.discard.at(-1))
     else if(move.kind==='next')log('deal',{number:after.round},'')
     if((before.phase==='buy'||move.kind==='buy')&&after.phase==='play')log('draw',{},after.turn)
     if(after.result&&!before.result)log('roundEnd',{number:after.round},after.result.winner||'')
     break
    }
    case 'eights':
     if(move.move==='play')played('play',standard(after.discards.at(-1)))
     else if(move.move==='suit')log('suit',{suit:'CDSH'.indexOf(after.suit)})
     else if(move.move==='draw')log('draw',after.last.count>1?{count:after.last.count}:{})
     else if(move.move==='pass')log('pass')
     break
    case 'war':
     if(move.move==='flip'){
       if(after.last.down)log('closedTie',{card:standard(after.face.at(-1))})
       else played(after.last.move==='tie'?'tie':'flip',standard(after.face.at(-1)))
       if(after.last.move==='won')log('collect',{count:after.last.count},after.last.id)
     }
     break
    case 'cards':case 'match':
     if(move.type==='play')played('play',after.table.at(-1))
     else if(move.type==='take'||move.type==='sweep')played(move.type==='take'?'take':'sweep',before.table.find(n=>!after.table.includes(n)))
     else if(move.type==='give'){
       const to=after.piles.findIndex((hand,i)=>hand.length>before.piles[i].length)
       if(to>=0)log('give',{target:'p'+to})
     }else if(move.type==='draw')log(after.piles[before.turn].length>before.piles[before.turn].length?'draw':'pass')
     else if(move.type==='discard')log('discard')
     else if(move.type==='pass')log('pass')
     else if(move.type==='recycle')log('recycle')
     else if(move.type==='finish')log('finish')
     break
    case 'mafia':case 'town':{
     // Never attribute the phase transition to the last player to vote.
     if(move.type==='discuss')log('discuss')
     else if(after.done||after.phase!==before.phase||after.runoff.length!==before.runoff.length){
       const {phase,out}=after.news
       const publicResult=seat(out)?{target:out}:{}
       if(before.phase==='vote'){
         publicResult.day=before.turn
         publicResult.tally=after.results.filter(([candidate,count])=>seat(candidate)&&int(count,12))
         if(before.runoff.length)publicResult.second=true
       }
       log(phase==='tie'?'runoff':phase==='night'?'morning':'vote',publicResult,'')
     }
     break
    }
    case 'backgammon':
     if(move.kind==='roll')log('roll',{one:after.rolled[0],two:after.rolled[1]})
     else if(move.kind==='pass')log('pass')
     else if(move.kind==='undo')log('undo')
     else if(move.kind==='move'){
       const {from,to,die}=after.last,foe=id==='p0'?'p1':'p0'
       const point=i=>Backgammon.numberAt(after.variant,id,i)
       log('step',{from:point(from),to:point(to),die,hit:after.bar[foe]>before.bar[foe]})
     }
     break
    case 'draughts':
     if(move.type==='acceptDraw')log('acceptDraw')
     else if(before.offer===1-before.turn&&after.offer!==before.offer)log('declineDraw')
     if(move.type==='move'){
       const [from,to]=after.last.slice(-2)
       log('square',{from,to,capture:pieces(before)>pieces(after),king:Math.abs(after.board[to])>Math.abs(before.board[from])})
       if(after.offer===before.turn)log('offerDraw')
     }
   }
 }
 function text(e,t,name){
   const target=()=>seat(e.target)?name(e.target):''
   const rummyFace=()=>e.card===52?t('джокер','joker'):face(e.card)
   switch(e.kind){
     case 'card.lead':return t('Ходит ','Leads with ')+face(e.card)+t(' · отбивается ',' · defending · ')+target()
     case 'card.cover':return t('Бьёт ','Covers ')+face(e.over)+' → '+face(e.card)
     case 'card.extra':return t('Подкидывает ','Adds ')+face(e.card)
     case 'card.taking':return t('Берёт, можно подкинуть','Taking the cards, others may add')
     case 'card.collect':return t('Забирает карты · ','Collects cards · ')+e.count
     case 'card.clear':return t('Отбой · карт ','Cleared the table · ')+e.count
     case 'card.pass':return t('Пас','Passes')
     case 'card.play':return t('Играет ','Plays ')+face(e.card)
     case 'card.claim':return t('Забирает взятки · ','Claims tricks · ')+e.count+' · +'+e.points
     case 'card.trick':return t('Берёт взятку · +','Takes the trick · +')+e.points
     case 'card.swap':return t('Меняет девятку на ','Trades the nine for ')+face(e.card)
     case 'card.noSwap':return t('Без обмена девятки','Skips the exchange')
     case 'card.deal':return t('Новая раздача · ','New deal · ')+e.number
     case 'card.close':return t('Закрывает колоду','Closes the stock')
     case 'card.meld':return t('Объявляет марьяж ','Declares a marriage ')+suits[e.suit]+' · '+e.points
     case 'card.fold':return t('Пас','Folds')
     case 'card.check':return t('Чек','Checks')
     case 'card.raise':return t('Повышает · +','Raises · +')+e.count
     case 'card.call':return t('Уравнивает · +','Calls · +')+e.count
     case 'card.bet':return t('Ставит · ','Bets · ')+e.count
     case 'card.redeal':return t('Пересдача · банк ','Redeal · pot ')+e.count
     case 'card.exchange':return e.count?t('Меняет карты · ','Exchanges cards · ')+e.count:t('Без обмена','Stands pat')
     case 'card.draw':return e.count>1?t('Добирает карты · ','Draws cards · ')+e.count:t('Берёт карту из колоды','Draws a card')
     case 'card.chooseDraw':return t('Выбирает колоду','Chooses the stock')
     case 'card.pickup':return t('Берёт из сброса · ','Takes from discard · ')+rummyFace()
     case 'card.buy':return t('Покупает карту · ','Buys · ')+rummyFace()
     case 'card.skipBuy':return t('Пропускает покупку','Passes on buying')
     case 'card.contract':return t('Выкладывает контракт · ','Lays down contract · ')+e.count+t(' карт',' cards')
     case 'card.extend':return t('Докладывает карту · ','Adds to a meld · ')+rummyFace()
     case 'card.drop':return t('Сбрасывает карту · ','Discards · ')+rummyFace()
     case 'card.roundEnd':return (e.id?t('Закрывает раунд · ','Goes out · round '):t('Конец раунда · ','Round over · '))+e.number
     case 'card.stand':return t('Останавливается','Stands')
     case 'card.suit':return t('Выбирает масть ','Chooses ')+suits[e.suit]
     case 'card.flip':return t('Открывает ','Flips ')+face(e.card)
     case 'card.tie':return t('Открывает ','Flips ')+face(e.card)+t(' · спор',' · tie')
     case 'card.closedTie':return t('Открывает ','Flips ')+face(e.card)+t(' · спор, по одной в закрытую',' · tie, one face down each')
     case 'card.take':return t('Берёт со стола ','Takes from the table · ')+face(e.card)
     case 'card.sweep':return t('Убирает со стола ','Clears from the table · ')+face(e.card)
     case 'card.give':return t('Передаёт карту · ','Gives a card to ')+target()
     case 'card.discard':return t('Сбрасывает карту','Discards a card')
     case 'card.recycle':return t('Перемешивает сброс','Shuffles the discard pile')
     case 'card.finish':return t('Завершает партию','Ends the game')
     case 'card.discuss':return t('Открывает голосование','Opens the vote')
     case 'card.runoff':case 'card.vote':{
       const result=e.kind==='card.runoff'?t('Повторное голосование','Runoff vote'):
         e.target?t('Выбывает ','Out · ')+target():t('Никто не выбыл','Nobody was eliminated')
       if(!Array.isArray(e.tally))return result
       const totals=e.tally.map(([candidate,count])=>name(candidate)+' — '+count).join(', ')
       return t('День ','Day ')+e.day+(e.second?t(', второй тур',', runoff'):'')+' · '+
         (totals||t('Все воздержались','Everyone abstained'))+' · '+result
     }
     case 'card.morning':return e.target?t('Ночью выбывает ','Out overnight · ')+target():t('Ночь без потерь','Everyone survived the night')
     case 'card.roll':return t('Бросок · ','Rolls ')+e.one+' + '+e.two
     case 'card.undo':return t('Отменяет последний ход','Undoes the last move')
     case 'card.step':return (e.from===-1?t('Бар','Bar'):e.from)+' → '+(e.to||t('Снято','Off'))+' · '+e.die+(e.hit?t(' · бьёт шашку',' · hit'):'')
     case 'card.offerDraw':return t('Предлагает ничью','Offers a draw')
     case 'card.acceptDraw':return t('Принимает ничью','Accepts the draw')
     case 'card.declineDraw':return t('Отклоняет ничью','Declines the draw')
     case 'card.square':return square(e.from)+(e.capture?' × ':' → ')+square(e.to)+(e.king?t(' · дамка',' · king'):'')
     default:return ''
   }
 }
 window.CardActivity={record,text}
})()
