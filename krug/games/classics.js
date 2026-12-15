'use strict'
// A table is a self-contained node. Only the host holds the deck or opponents' hands.
;(()=>{
  const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A']
  const suits=['S','H','D','C']
  const values={J:2,Q:3,K:4,A:11}
  const rank=c=>c.slice(0,-1),suit=c=>c.slice(-1)
  const shuffle=cards=>{
    for(let i=cards.length-1;i>0;i--){
      const k=Math.floor(Math.random()*(i+1))
      ;[cards[i],cards[k]]=[cards[k],cards[i]]
    }
    return cards
  }
  const next=s=>s.ids[(s.ids.indexOf(s.turn)+1)%s.ids.length]
  const top=s=>s.discards[s.discards.length-1]
  const fits=(s,c)=>rank(c)===s.wild||rank(c)===rank(top(s))||suit(c)===s.suit
  const legal=(s,id)=>s.hands[id].filter(c=>fits(s,c))
  function results(s,score){
    const scores=s.ids.map(id=>score(id)),best=Math.max(...scores)
    s.done=true
    s.winners=s.ids.filter((id,i)=>scores[i]===best)
  }
  function points(cards){
    return cards.reduce((sum,c)=>sum+(values[rank(c)]||Number(rank(c))),0)
  }
  const aces=cards=>cards.length===2&&cards.every(c=>rank(c)==='A')
  const pictures=cards=>cards.length===5&&cards.every(c=>['J','Q','K'].includes(rank(c)))
  const special=(s,cards)=>aces(cards)||(s.banker&&pictures(cards))
  function finishPoints(s){
    // A natural pair outranks a normal hand. If everybody busts there is no winner.
    const score=cards=>aces(cards)?s.threshold+1:points(cards)>s.threshold?-1:points(cards)
    results(s,id=>score(s.hands[id]))
    if(score(s.hands[s.winners[0]])<0)s.winners=[]
  }
  const autoStand=(s,id)=>special(s,s.hands[id])||points(s.hands[id])>=s.threshold||
    (s.banker===id&&points(s.hands[id])===17)
  function ready(s){
    while(s.stood.includes(s.turn)){
      if(s.stood.length===s.ids.length||!s.deck.length){finishPoints(s);return}
      s.turn=next(s)
    }
  }
  function init(players,n){
    const type=n.rules,ids=players.map(p=>p.id)
    if(ids.length<2||ids.length>(type==='war'?2:6)||!['war','ochko','eights'].includes(type))throw Error('classic table')
    const deck=shuffle(ranks.slice(type==='eights'?0:4).flatMap(r=>suits.map(s=>r+s)))
    const bank=type==='ochko'&&n.banker==='yes'
    const count=type==='war'?18:type==='ochko'?(bank?1:2):ids.length===2?7:5
    const hands=Object.fromEntries(ids.map(id=>[id,deck.splice(0,count)]))
    const s={type,ids,hands,deck,turn:ids[0],done:false,winners:[],last:null}
    if(type==='war'){
      Object.assign(s,{round:0,limit:n.endRule==='all'?0:n.limit??60,pot:[],face:[]})
      s.warGoal=n.warGoal==='shed'?'shed':'collect'
      s.warTie=n.warTie==='down'?'down':'open'
      if(!s.limit)s.cycle={key:warKey(s),distance:0,span:1}
    }
    if(type==='ochko'){
      s.threshold=n.threshold??21
      s.stood=[]
      if(bank)Object.assign(s,{banker:ids[ids.length-1],duels:{}})
      ready(s)
    }
    if(type==='eights'){
      s.wild=n.wild??'8'
      s.freeDraw=n.drawRule==='choice'
      s.untilDraw=n.drawRule==='until'
      const first=s.freeDraw?0:deck.findIndex(c=>rank(c)!==s.wild)
      s.discards=deck.splice(first,1)
      Object.assign(s,{suit:suit(top(s)),choosing:false,passes:0})
      if(rank(top(s))===s.wild){
        s.choosing=true
        s.turn=ids[ids.length-1]
      }
    }
    return s
  }
  function can(s,id){return !s.done&&id===s.turn}
  // Suits never affect a comparison. With fixed collection order the same
  // two rank sequences, right after a capture, imply an infinite cycle.
  function warKey(s){return s.ids.map(id=>s.hands[id].map(rank).join('')).join('/')}
  function repeatWar(s){
    // Brent's algorithm keeps only one checkpoint in a saved game.
    const key=warKey(s),c=s.cycle
    if(key===c.key){s.done=true;s.repetition=true;s.winners=s.ids.slice()}
    else if(++c.distance===c.span){c.distance=0;c.span*=2;c.key=key}
  }
  function flip(s,id){
    const pile=s.hands[id]
    if(!pile.length)return false
    const card=pile.shift()
    if(s.face.length===2)s.face=[]
    s.face.push(card)
    s.pot.push(card)
    if(s.face.length===1){
      s.turn=next(s)
      s.last={move:'first',id}
      return true
    }
    s.round++
    const [a,b]=s.face.map(rank)
    const [l,r]=s.ids
    const duel=a==='6'&&b==='A'?1:a==='A'&&b==='6'?-1:ranks.indexOf(a)-ranks.indexOf(b)
    let winner=duel===0?null:duel>0?l:r
    if(!winner&&(!s.hands[l].length||!s.hands[r].length)){
      if(s.hands[l].length!==s.hands[r].length)winner=s.hands[l].length?l:r
    }
    s.last={move:winner?'won':'tie',id:winner,count:s.pot.length}
    // In a closed dispute both players stake a hidden card, preserving
    // at least one card per seat for the next comparison.
    if(!winner&&s.warTie==='down'&&s.hands[l].length>=2&&s.hands[r].length>=2){
      s.pot.push(s.hands[l].shift(),s.hands[r].shift())
      s.last.down=true
      s.last.count=s.pot.length
    }
    // In a full game the winner's card goes first. A fixed seat order
    // artificially favours one side and produces many more loops.
    if(winner&&!s.limit){
      const own=winner===l?0:1
      for(let i=s.pot.length-2;i>=0;i-=2)s.hands[winner].push(s.pot[i+own],s.pot[i+1-own])
      s.pot=[]
    }else if(winner)s.hands[winner].push(...s.pot.splice(0))
    s.turn=l
    if(s.ids.some(k=>!s.hands[k].length)||(s.limit&&s.round>=s.limit&&winner))results(s,k=>(s.warGoal==='shed'?-1:1)*s.hands[k].length)
    else if(winner&&s.cycle)repeatWar(s)
    return true
  }
  // A single, stake-free circle of Ochko (Rozaliev 11b). Each player
  // faces the same banker, who retains only the original card between duels.
  function bankTurn(s,id){
    const bank=s.banker,player=id===bank?s.stood[s.stood.length-1]:id
    const cards=s.hands[player],house=s.hands[bank]
    const instant=special(s,cards)||points(cards)===s.threshold
    if(id!==bank){
      s.stood.push(player)
      if(!instant&&points(cards)<s.threshold&&s.deck.length){s.turn=bank;return}
    }
    const bankPlayed=id===bank
    const won=instant||!!(bankPlayed&&!special(s,house)&&
      (points(house)>s.threshold||points(cards)>points(house)))
    s.duels[player]={won,bankPoints:bankPlayed?points(house):null,
      ...(bankPlayed?{bankCards:house.slice()}:{}),
      bankPair:bankPlayed&&aces(house),bankPictures:bankPlayed&&pictures(house)}
    s.last.duel={player,banker:bank,winner:won?player:bank}
    if(s.stood.length===s.ids.length-1){
      s.stood.push(bank)
      s.winners=s.ids.filter(k=>s.duels[k]?.won)
      if(!s.winners.length)s.winners=[bank]
      s.done=true
    }else{
      s.deck.unshift(...house.splice(1))
      s.turn=s.ids[s.stood.length]
    }
  }
  function hitOrStand(s,id,move){
    if(move==='hit'&&s.deck.length&&!autoStand(s,id))s.hands[id].push(s.deck.pop())
    else if(move!=='stand')return false
    s.last={move,id}
    if(move==='stand'||autoStand(s,id)||!s.deck.length){
      if(s.banker){bankTurn(s,id);return true}
      s.stood.push(id)
      ready(s)
    }
    return true
  }
  function penalty(s,id){
    return s.hands[id].reduce((cost,c)=>{
      const r=rank(c)
      return cost+(r===s.wild?50:r==='A'?1:['K','Q','J'].includes(r)?10:Number(r))
    },0)
  }
  function playEight(s,id,a){
    const hand=s.hands[id]
    if(s.choosing){
      if(a.move!=='suit'||!suits.includes(a.suit))return false
      s.suit=a.suit
      s.choosing=false
      s.last={move:'suit',id}
    }else if(a.move==='play'){
      const i=hand.indexOf(a.card)
      if(i<0||!fits(s,a.card))return false
      s.discards.push(...hand.splice(i,1))
      s.suit=suit(a.card)
      s.last={move:'play',id}
      s.passes=0
      if(!hand.length){s.winners=[id];s.done=true;return true}
      if(rank(a.card)===s.wild){
        s.wildRun=(s.wildRun||0)+1
        s.choosing=true
        return true
      }
      s.wildRun=0
    }else{
      const match=legal(s,id).length>0
      if(mustDraw(s)==='pass'){
        if(match)return false
        if(a.move!=='pass')return false
        if(++s.passes===s.ids.length)results(s,k=>-penalty(s,k))
      }else{
        if(a.move!=='draw'||(match&&!s.freeDraw))return false
        // Draw to a match in one action. No intermediate positions need
        // to expose the new cards to another seat or a shared display.
        const before=hand.length
        do{
          if(!s.deck.length)s.deck=shuffle(s.discards.splice(0,s.discards.length-1))
          hand.push(s.deck.pop())
        }while(s.untilDraw&&!fits(s,hand.at(-1))&&mustDraw(s)==='draw')
        s.passes=0
        const again=!s.freeDraw&&fits(s,hand.at(-1))
        s.last={move:again?'again':'draw',id,count:hand.length-before}
        if(again)return true
      }
      if(a.move==='pass')s.last={move:a.move,id}
    }
    s.turn=next(s)
    return true
  }
  function act(s,id,a){
    if(!can(s,id)||!a||typeof a!=='object'||Array.isArray(a))return false
    if(s.type==='war')return a.move==='flip'&&flip(s,id)
    if(s.type==='ochko')return hitOrStand(s,id,a.move)
    return playEight(s,id,a)
  }
  const mustDraw=s=>s.deck.length||s.discards.length>1?'draw':'pass'
  function bot(s,id,players=[]){
    if(!can(s,id))return null
    if(s.type==='war')return {move:'flip'}
    const {botLevel:level,botStyle:style}=players.find(p=>p.id===id)||{}
    const careful=style==='careful',bold=style==='bold'
    const cards=s.hands[id]
    if(s.type==='ochko'){
      if(!s.deck.length||autoStand(s,id))return {move:'stand'}
      const gap=s.threshold-points(cards)
      if(level==='hard'){
        // Estimate the risk from the standard 36 cards minus our own hand.
        // The stock order and the opponents' cards are unknown.
        const safeRank=r=>(values[r]||Number(r))<=gap||special(s,[...cards,r+'S'])
        const safe=ranks.slice(4).filter(safeRank).length*4-cards.filter(c=>safeRank(rank(c))).length
        const minimum=careful?0.55:bold?0.33:0.45
        return {move:safe/(36-cards.length)>=minimum?'hit':'stand'}
      }
      const stop=(level==='easy'?7:5)+(careful?2:bold?-2:0)
      return {move:gap>stop?'hit':'stand'}
    }
    const count=k=>cards.filter(c=>rank(c)!==s.wild&&suit(c)===k).length
    if(s.choosing){
      // When only wilds circulate, the same favourite suit can force the
      // next player to draw forever. Try every suit over successive laps.
      if(s.wildRun>s.ids.length)return {move:'suit',suit:suits[Math.floor((s.wildRun-1)/s.ids.length)%suits.length]}
      return {move:'suit',suit:level==='easy'?suit(cards[0]):[...suits].sort((a,b)=>count(b)-count(a))[0]}
    }
    const moves=legal(s,id)
    if(!moves.length)return {move:mustDraw(s)}
    const priority=c=>{
      if(rank(c)===s.wild){
        if(careful)return -1
        if(bold&&count(s.suit)<Math.max(...suits.map(count)))return cards.length+1
        return level==='easy'?0:-1
      }
      if(level==='easy')return 0
      const same=count(suit(c))+(careful&&suit(c)===s.suit?1:0)
      if(level!=='hard')return same
      // Prefer a card that leaves alternative plays by both suit and rank.
      const links=cards.filter(x=>x!==c&&rank(x)===rank(c)).length
      return same+links
    }
    return {move:'play',card:moves.sort((a,b)=>priority(b)-priority(a))[0]}
  }
  function view(s,id){
    const play=can(s,id)
    const base={type:s.type,done:s.done,turn:s.turn,can:play,winners:s.winners.slice(),last:s.last&&{...s.last},
      seats:s.ids.map(k=>({id:k,count:s.hands[k].length}))}
    if(s.type==='war')return {...base,round:s.round,limit:s.limit,face:s.face.slice(),pot:s.pot.length,repetition:!!s.repetition,
      warGoal:s.warGoal||'collect',warTie:s.warTie||'open'}
    const hand=s.hands[id].slice()
    if(s.type==='ochko'){
      if(base.last?.duel)base.last.duel={...base.last.duel}
      for(const row of base.seats){
        row.stood=s.stood.includes(row.id)
        if(s.banker){
          row.banker=s.banker===row.id
          if(s.duels[row.id])row.won=s.duels[row.id].won
          if(s.done&&s.duels[row.id]){
            row.duel={...s.duels[row.id]}
            if(row.duel.bankCards)row.duel.bankCards=row.duel.bankCards.slice()
          }
        }
        if(s.done)row.cards=s.hands[row.id].slice()
        if(s.done||id===row.id){
          row.pair=aces(s.hands[row.id])
          row.points=points(s.hands[row.id])
          if(s.banker)row.pictures=pictures(s.hands[row.id])
        }
      }
      return {...base,threshold:s.threshold,hand,deck:s.deck.length,banker:s.banker||null,
        hit:play&&s.deck.length>0&&!autoStand(s,id)}
    }
    const allowed=play&&!s.choosing?legal(s,id):[]
    if(s.done)for(const row of base.seats)row.penalty=penalty(s,row.id)
    return {...base,wild:s.wild,card:top(s),suit:s.suit,deck:s.deck.length,hand,allowed,
      choosing:play&&s.choosing,picking:!!s.choosing,freeDraw:!!s.freeDraw,untilDraw:!!s.untilDraw,
      draw:play&&!s.choosing&&(!allowed.length||s.freeDraw&&mustDraw(s)==='draw')?mustDraw(s):null}
  }


  // The banker starts over for each opponent. One final sum is meaningful
  // only at a two-seat table. A larger table shows the bank hand per duel.
  function showdown(v,seat,t,esc){
    const multiple=v.banker&&v.seats.length>2
    const suits={S:'♠',H:'♥',C:'♣',D:'♦'}
    const cards=hand=>hand?.length?'<span class="cl-values">'+hand.map(c=>
      '<span'+(['H','D'].includes(suit(c))?' class="cl-red"':'')+'>'+esc(rank(c))+suits[suit(c)]+'</span>').join(' ')+'</span>':''
    const banker=t('Банкир','Banker')
    const score=(n,pair,pictures)=>pair?t('Два туза','Two aces'):pictures?t('Пять фигур','Five pictures'):Number(n)
    if(multiple&&seat.banker){
      const wins=v.seats.filter(p=>p.duel&&!p.duel.won).length
      return banker+t(' · Победы ',' · Wins ')+wins+'/'+(v.seats.length-1)
    }
    const own=(seat.banker?banker:t('Очки','Points'))+' · '+score(seat.points,seat.pair,seat.pictures)+cards(seat.cards)
    const bank=seat.duel
    if(!multiple||bank?.bankPoints==null)return own
    return own+'<span class="cl-duel">'+banker+' · '+score(bank.bankPoints,bank.bankPair,bank.bankPictures)+cards(bank.bankCards)+'</span>'
  }
  function render(v,ui){
    const {id,t,esc:e,icon,players,data}=ui
    const hints=ui.hints!==false,reject=ui.reject||(()=>'disabled')
    const name=k=>e(players.find(p=>p.id===k)?.name)
    const mark={S:'♠',H:'♥',C:'♣',D:'♦'}
    const labels={S:t('Пики','Spades'),H:t('Червы','Hearts'),C:t('Трефы','Clubs'),D:t('Бубны','Diamonds')}
    const color=s=>['H','D'].includes(s)?' red':''
    const btn=(move,text,css='',payload={},error='',label='')=>'<button type="button" class="btn '+css+'" '+
      (label?'aria-label="'+e(label)+'" ':'')+
      (error?reject(error):data({move,...payload}))+'>'+text+'</button>'
    const tile=(c,mode='face')=>{
      if(!c)return '<span class="cl-card cl-back" aria-hidden="true">'+icon('cards')+'</span>'
      const s=suit(c),r=rank(c),tag=mode==='play'?'button':'span'
      const error=v.choosing?t('Сначала нужно назвать масть.','Choose a suit first.'):
        t('Не совпадает ни масть, ни достоинство.','Neither the suit nor the rank matches.')
      const attrs=mode==='play'?'type="button" '+(v.allowed.includes(c)?data({move:'play',card:c}):reject(error)):''
      return '<'+tag+' class="cl-card cl-'+(hints?mode:'face')+color(s)+'" '+attrs+
        ' aria-label="'+e(r)+' · '+labels[s]+'">'+(window.PlaySurface?.face(r,"CDSH".indexOf(s))||e(r)+mark[s])+'</'+tag+'>'
    }
    const mine=v.seats.find(x=>x.id===id)
    const war=v.type==='war',ochko=v.type==='ochko'
    const total=row=>row.pair?t('Два туза','Two aces'):row.pictures?t('Пять фигур','Five pictures'):row.points+' / '+v.threshold
    let table='',rules='',actions='',note='',hand=''
    const last=v.last
    const choosing=v.type==='eights'&&(v.picking??(last?.move==='play'&&rank(v.card)===v.wild&&!v.done))
    const picked=v.can?t('Ваш ход','Your turn'):name(v.turn)+(choosing?t(' выбирает масть',' is choosing a suit'):
      war?t(' открывает карту',' is turning over a card'):t(' ходит',' is playing'))
    const win=v.winners.length>1?(v.banker?t('Обыграли банкира · ','Beat the banker · ')+v.winners.length:t('Ничья','Tie')):
      v.winners.length?t('Победитель · ','Winner · ')+name(v.winners[0]):t('Все перебрали','Everyone went over')
    let status=v.done?win:picked
    const deck=()=>{
      const pile=tile()+'<span>'+t('Колода · ','Deck · ')+v.deck+'</span>'
      if(!v.can||v.done||!(ochko?v.hit:v.draw==='draw'))return '<div class="cl-pile">'+pile+'</div>'
      const label=v.untilDraw?t('Добрать до подходящей карты','Draw until playable'):t('Взять карту из колоды','Draw from the deck')
      return '<button type="button" class="cl-pile cl-draw" aria-label="'+label+'" title="'+label+'" '+data({move:ochko?'hit':'draw'})+'>'+pile+'</button>'
    }
    const row=(body)=>'<div class="cl-rows">'+body+'</div>'
    if(war){
      table='<div class="cl-spread">'+v.seats.map((seat,i)=>'<div class="cl-pile">'+tile(v.face[i])+'<span>'+name(seat.id)+'</span></div>').join('')+'</div>'
      if(v.repetition)note=t('Порядок карт повторился. Ничья.','The same card order recurred. Draw.')
      else if(last?.move==='won')note=name(last.id)+t(' забирает карты · ',' collects · ')+last.count
      else if(last?.move==='tie')note=v.done?t('Спор остался нерешённым','The pot is unresolved'):
        last.down?t('Спор! По карте в закрытую. Откройте следующую.','Tie! One card each face down. Flip the next card.'):t('Спор! Карты остаются на кону.','Tie! The pot carries over.')
      else if(hints)note=v.warGoal==='shed'?t('Цель — остаться без карт.','Try to empty your pile.'):t('Шестёрка бьёт туза.','Six beats ace.')
      if(v.can)actions=btn('flip',t('Открыть карту','Flip a card'),hints?'primary':'')
      rules=t('По 18 карт каждому. Откройте верхние карты. Старшая забирает кон вниз стопки. Шестёрка бьёт только туза. ',
        'Each starts with 18 cards. Flip the top cards. The higher card takes the pot to the bottom of its pile. A six beats only an ace. ')+
        (v.warTie==='down'?t('При равенстве игра кладёт по одной карте в закрытую, затем откройте ещё по карте. Если у кого-то осталась одна карта, спор сразу идёт в открытую. ',
          'On a tie, one card per player goes face down. Flip the next card each. If either player has just one card left, skip the face-down pair. '):
          t('При равенстве откройте ещё по карте. ','On a tie, flip another pair. '))+
        (v.warGoal==='shed'?t('Выигрывает тот, кто первым избавится от всех карт. При лимите раундов выигрывает меньшая стопка.',
          'Win by losing all your cards first. At the round limit the smaller pile wins.'):
          t('Выигрывает тот, кто соберёт все карты. При лимите раундов выигрывает большая стопка.',
          'Win by collecting all the cards. At the round limit the larger pile wins.'))+
        t(' При одновременном окончании карт — ничья.',' If both run out together it is a draw.')+
        (v.limit?t(' Лимит раундов — ',' Round limit is ')+v.limit+t('. Завершите начатый спор и сравните размеры стопок.','. Resolve a final tie before comparing pile sizes.'):
          t(' Если расклад зациклился, партия завершается вничью.',' A repeating cycle ends in a draw.'))
    }else if(ochko){
      const bust=!mine.pair&&!mine.pictures&&mine.points>v.threshold
      table='<div class="cl-spread">'+deck()+'<div class="cl-total"><small>'+t('Ваши очки','Your score')+'</small><b>'+total(mine)+'</b></div></div>'
      note=bust?t('Перебор','Bust'):!mine.pair&&mine.points===v.threshold?t('Ровно ','Exactly ')+v.threshold:''
      if(v.banker&&!v.done){
        if(mine.won!==undefined)note=mine.won?t('Вы обыграли банкира','You beat the banker'):t('Выиграл банкир','Banker won')
        else if(v.banker===v.turn){
          const other=v.seats.find(p=>p.stood&&p.won===undefined)
          if(other)note=t('Против банкира · ','Facing the banker · ')+name(other.id)
        }else if(last?.duel)note=t('Выиграл · ','Winner · ')+name(last.duel.winner)
      }
      if(v.can){
        const hit=v.hit??(!mine.pair&&mine.points<v.threshold)
        actions=row((hit||!hints?btn('hit',t('Взять карту','Hit'),hints?'primary':'',{},
          hit?'':t('Больше брать нельзя.','You cannot take another card.')):'')+btn('stand',t('Хватит','Stand')))
      }
      rules=t('Цель — подойти как можно ближе к ','Get as close as possible to ')+v.threshold+
        t(' без перебора. В колоде 36 карт. Валет даёт 2, дама 3, король 4, туз 11. Остальные карты дают свой номинал.',
          ' without going over. In a 36-card deck jacks count 2, queens 3, kings 4 and aces 11. Other cards count face value.')+
        (v.banker?t(' Играем один круг без ставок. Всем по одной карте. По очереди играйте против банкира. Точное попадание в цель, два первых туза или пять фигур сразу дают победу. Перебор сразу проигрывает. Если вы остановились раньше, добирает банкир. На 17 он останавливается. При равенстве выигрывает банкир. Перед следующим соперником он сохраняет только первую карту. Победу получают все, кто обыграл банкира. Банкир побеждает, если обыграл всех.',
          ' Play one round without stakes. Each starts with one card. Face the banker in turn. Hitting the target, two opening aces or a hand of five pictures wins immediately. Going over loses. If you stand below target the banker plays next, stopping on exactly 17 and winning ties. The banker keeps only the first card for each new opponent. Each player beating the banker wins. The banker wins by beating everyone.'):
        t(' По две карты каждому. Победит наибольшая сумма без перебора. Два туза на старте сильнее любой суммы.',' Deal two cards each. The highest total within target wins. Two opening aces beat any total.'))
    }else{
      table='<div class="cl-spread">'+deck()+'<div class="cl-pile">'+tile(v.card)+'<span>'+(choosing?t('Выбор масти','Suit pending'):labels[v.suit]+' '+mark[v.suit])+'</span></div></div>'
      if(v.choosing){
        status=t('Выберите масть','Choose a suit')
        actions=row(suits.map(s=>btn('suit','<i class="cl-suit'+color(s)+'">'+mark[s]+'</i><span>'+labels[s]+'</span>','',{suit:s},'',labels[s])).join(''))
      }else if(v.can&&(v.draw||!hints)){
        const label=!hints&&!v.deck?t('Взять или пропустить','Draw or pass'):
          v.draw==='pass'?t('Пропустить ход','Pass'):v.untilDraw?t('Добрать до хода','Draw until playable'):t('Взять карту','Draw a card')
        actions=btn(v.draw,label,hints&&!v.allowed.length?'primary':'',{},v.draw?'':t('У вас есть ход. Брать карту нельзя.','You have a matching card. You cannot draw.'))
      }
      if(hints&&v.can&&last?.move==='again')note=last.count>1?t('Взято карт · ','Cards drawn · ')+last.count+t('. Сыграйте подходящую.','. Play the match.'):t('Новая карта подходит. Сыграйте её.','Your new card matches. Play it.')
      rules=t('Колода из 52 карт. Вдвоём получите по 7 карт, иначе по 5. Первым избавьтесь от всех карт. Совместите масть или достоинство. Особая карта ',
        'Use 52 cards. Deal 7 each for two players or 5 each otherwise. Empty your hand first. Match the suit or rank. The wild rank ')+e(v.wild)+
        t(' подходит всегда и позволяет назвать масть.',' can always be played to name a suit.')+
        (v.untilDraw?t(' Если нечем ходить, доберите до первой подходящей карты и сыграйте её. Если карт больше нет, ход переходит дальше.',
          ' When stuck, draw until you find a playable card and play it. If no cards are left to draw, pass.'):
        v.freeDraw?t(' Если раздача началась с особой карты, масть выбирает сдающий. Вместо хода можно взять одну карту. Ход перейдёт дальше.',
          ' If the opening card is wild, the dealer names a suit. You may draw one card instead of playing. This ends your turn.'):
          t(' Нет хода — возьмите одну карту. Если она подходит, сыграйте её, иначе ход перейдёт дальше.',' If stuck, draw one and play it if possible, otherwise the turn passes.'))+
        t(' Последняя карта отмечается автоматически. В пустую колоду вернутся перемешанные сбросы, кроме верхней карты. Если ходов и добора нет у всех, выигрывает наименьший штраф. Особая карта стоит 50, фигуры 10, туз 1, остальные по номиналу.',
          ' The last card is flagged automatically. When the stock runs out, reshuffle all but the top discard. If nobody can draw or play, lowest penalty wins. Wild cards count 50, pictures 10, aces 1 and others face value.')
    }
    if(ochko&&v.done){
      hand='<section class="panel cl-showdown"><h3>'+t('Карты игроков','Player hands')+'</h3>'+
        v.seats.map(p=>'<div><strong>'+name(p.id)+'</strong><div>'+showdown(v,p,t,e)+'</div></div>').join('')+'</section>'
    }else if(!war&&v.hand.length){
      const mode=c=>ochko||!v.can?'face':!hints||v.allowed.includes(c)?'play':v.choosing?'face':'blocked'
      hand='<div class="cl-pocket"><h3 class="pt-hand-label">'+icon('cards')+t('Мои карты','My hand')+'</h3><div class="cl-hand" role="group" aria-label="'+t('Мои карты','My hand')+'">'+
        v.hand.map(c=>tile(c,mode(c))).join('')+'</div></div>'
    }
    const seats=v.seats.map(p=>{
      let detail=''
      if(v.done)detail=ochko?p.banker&&v.seats.length>2?t('Банкир','Banker'):total(p):!war?t('Штраф · ','Penalty · ')+p.penalty:''
      else if(p.banker)detail=t('Банкир','Banker')
      else if(p.won!==undefined)detail=p.won?t('Победа','Won'):t('Проигрыш','Lost')
      else if(p.stood)detail=t('Хватит','Stood')
      else if(v.type==='eights'&&p.count===1&&!(choosing&&p.id===v.turn))detail=t('Последняя','Last card')
      else if(p.id===v.turn)detail=war?t('Открывает','Flipping'):ochko?t('Решает','Deciding'):
        choosing?t('Выбор масти','Choosing suit'):t('Ходит','Playing')
      return {id:p.id,count:v.done&&ochko?null:p.count,detail,badge:!!detail&&!v.done}
    })
    const meta=war?'<span>'+t('Раунд ','Round ')+(v.round+(v.face.length===2?0:1))+(v.limit?' / '+v.limit:'')+'</span><span class="cl-stake">'+t('На кону ','In play ')+v.pot+'</span>':
      ochko?'':choosing?t('Выберите масть','Choose a suit'):v.wild==='8'?t('Восьмёрка меняет масть','Eights change suit'):e(v.wild)+t(' меняет масть',' changes suit')
    const center='<div class="cl-center">'+table+(note?'<div class="cl-note">'+note+'</div>':'')+'</div>'
    const board=ui.table?ui.table({turn:v.done?null:v.turn,seats,center,meta}):'<div class="cl-mat">'+meta+center+'</div>'
    return '<section class="cl-game cl-classic"><div class="cl-head"><strong role="status">'+status+'</strong>'+actions+'</div>'+board+hand+
      '<details class="panel" data-draft="classic-rules"><summary>'+icon('book')+t('Правила стола','Table rules')+'</summary><p>'+rules+'</p></details></section>'
  }
  window.Classics={init,act,can,view,bot,render,penalty,points,aces,pictures,showdown}
})()

