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
  function finishPoints(s){
    // A natural pair outranks a normal hand. If everybody busts there is no winner.
    const score=cards=>aces(cards)?s.threshold+1:points(cards)>s.threshold?-1:points(cards)
    results(s,id=>score(s.hands[id]))
    if(score(s.hands[s.winners[0]])<0)s.winners=[]
  }
  const autoStand=(s,id)=>aces(s.hands[id])||points(s.hands[id])>=s.threshold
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
    const count=type==='war'?18:type==='ochko'?2:ids.length===2?7:5
    const hands=Object.fromEntries(ids.map(id=>[id,deck.splice(0,count)]))
    const s={type,ids,hands,deck,turn:ids[0],done:false,winners:[],last:null}
    if(type==='war')Object.assign(s,{round:0,limit:n.limit??60,pot:[],face:[]})
    if(type==='ochko'){
      s.threshold=n.threshold??21
      s.stood=[]
      ready(s)
    }
    if(type==='eights'){
      s.wild=n.wild??'8'
      const first=deck.findIndex(c=>rank(c)!==s.wild)
      s.discards=deck.splice(first,1)
      Object.assign(s,{suit:suit(top(s)),choosing:false,passes:0})
    }
    return s
  }
  function can(s,id){return !s.done&&id===s.turn}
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
    if(winner)s.hands[winner].push(...s.pot.splice(0))
    s.turn=l
    if(s.round>=s.limit||s.ids.some(k=>!s.hands[k].length))results(s,k=>s.hands[k].length)
    return true
  }
  function hitOrStand(s,id,move){
    if(move==='hit'&&s.deck.length&&!autoStand(s,id))s.hands[id].push(s.deck.pop())
    else if(move!=='stand')return false
    s.last={move,id}
    if(move==='stand'||autoStand(s,id)||!s.deck.length){
      s.stood.push(id)
      ready(s)
    }
    return true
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
      if(rank(a.card)===s.wild){s.choosing=true;return true}
    }else{
      if(legal(s,id).length)return false
      if(!s.deck.length&&s.discards.length===1){
        if(a.move!=='pass')return false
        if(++s.passes===s.ids.length)results(s,k=>-s.hands[k].length)
      }else{
        if(a.move!=='draw')return false
        if(!s.deck.length)s.deck=shuffle(s.discards.splice(0,s.discards.length-1))
        hand.push(s.deck.pop())
        s.passes=0
        if(legal(s,id).length){s.last={move:'again',id};return true}
      }
      s.last={move:a.move,id}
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
        const safe=ranks.slice(4).filter(r=>(values[r]||Number(r))<=gap).length*4-
          cards.filter(c=>points([c])<=gap).length
        const minimum=careful?0.55:bold?0.33:0.45
        return {move:safe/(36-cards.length)>=minimum?'hit':'stand'}
      }
      const stop=(level==='easy'?7:5)+(careful?2:bold?-2:0)
      return {move:gap>stop?'hit':'stand'}
    }
    const count=k=>cards.filter(c=>rank(c)!==s.wild&&suit(c)===k).length
    if(s.choosing)return {move:'suit',suit:level==='easy'?suit(cards[0]):[...suits].sort((a,b)=>count(b)-count(a))[0]}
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
    if(s.type==='war')return {...base,round:s.round,limit:s.limit,face:s.face.slice(),pot:s.pot.length}
    const hand=s.hands[id].slice()
    if(s.type==='ochko'){
      for(const row of base.seats){
        row.stood=s.stood.includes(row.id)
        if(s.done||id===row.id){
          row.pair=aces(s.hands[row.id])
          row.points=points(s.hands[row.id])
        }
      }
      return {...base,threshold:s.threshold,hand,deck:s.deck.length}
    }
    const allowed=play&&!s.choosing?legal(s,id):[]
    return {...base,wild:s.wild,card:top(s),suit:s.suit,deck:s.deck.length,hand,allowed,
      choosing:play&&s.choosing,draw:play&&!s.choosing&&!allowed.length?mustDraw(s):null}
  }


  function render(v,ui){
    const {id,t,esc:e,icon,players,data}=ui
    const hints=ui.hints!==false,reject=ui.reject||(()=>'disabled')
    const name=k=>e(players.find(p=>p.id===k)?.name)
    const mark={S:'♠',H:'♥',C:'♣',D:'♦'}
    const labels={S:t('Пики','Spades'),H:t('Червы','Hearts'),C:t('Трефы','Clubs'),D:t('Бубны','Diamonds')}
    const color=s=>['H','D'].includes(s)?' red':''
    const btn=(move,text,css='',payload={},error='')=>'<button type="button" class="btn '+css+'" '+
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
    const total=row=>row.pair?t('Два туза','Two aces'):row.points+' / '+v.threshold
    let table='',rules='',actions='',note='',hand=''
    const last=v.last
    const choosing=v.type==='eights'&&last?.move==='play'&&rank(v.card)===v.wild&&!v.done
    const picked=v.can?t('Ваш ход','Your turn'):name(v.turn)+(choosing?t(' выбирает масть',' is choosing a suit'):
      war?t(' открывает карту',' is turning over a card'):t(' ходит',' is playing'))
    const win=v.winners.length>1?t('Ничья','Tie'):v.winners.length?t('Победитель · ','Winner · ')+name(v.winners[0]):t('Все перебрали','Everyone went over')
    let status=v.done?win:picked
    const deck=()=>'<div class="cl-pile">'+tile()+'<span>'+t('Колода · ','Deck · ')+v.deck+'</span></div>'
    const row=(body)=>'<div class="cl-rows">'+body+'</div>'
    if(war){
      table='<div class="cl-spread">'+v.seats.map((seat,i)=>'<div class="cl-pile">'+tile(v.face[i])+'<span>'+name(seat.id)+'</span></div>').join('')+'</div>'
      if(last?.move==='won')note=name(last.id)+t(' забирает карты · ',' collects · ')+last.count
      else if(last?.move==='tie')note=v.done?t('Спор остался нерешённым','The pot is unresolved'):t('Спор! Карты остаются на кону.','Tie! The pot carries over.')
      else if(hints)note=t('Шестёрка бьёт туза.','Six beats ace.')
      if(v.can)actions=btn('flip',t('Открыть карту','Flip a card'),hints?'primary':'')
      rules=t('По 18 карт каждому. Сравните верхние карты, старшая забирает обе вниз своей стопки. Шестёрка побеждает туза. При равенстве карты остаются на кону. Если у одного игрока закончились карты, другой забирает кон. После последнего раунда побеждает самая большая стопка.','Each starts with 18 cards. The higher card wins both for the bottom of its pile. Six beats ace. Ties stay in the pot for the next pair. If one player runs out, the other takes the pot. The larger pile wins at the round limit.')
    }else if(ochko){
      const bust=!mine.pair&&mine.points>v.threshold
      table='<div class="cl-spread">'+deck()+'<div class="cl-total"><small>'+t('Ваши очки','Your score')+'</small><b>'+total(mine)+'</b></div></div>'
      note=bust?t('Перебор','Bust'):!mine.pair&&mine.points===v.threshold?t('Ровно ','Exactly ')+v.threshold:''
      status+=t(' · Цель ',' · Target ')+v.threshold
      if(v.can){
        const hit=!mine.pair&&mine.points<v.threshold
        actions=row((hit||!hints?btn('hit',t('Взять карту','Hit'),hints?'primary':'',{},
          hit?'':t('Больше брать нельзя.','You cannot take another card.')):'')+btn('stand',t('Хватит','Stand')))
      }
      rules=t('Цель — подойти как можно ближе к ','Get as close as possible to ')+v.threshold+t(' без перебора. В колоде 36 карт. Валет даёт 2, дама 3, король 4, туз 11. Два туза на старте сильнее любой суммы. После добора при достижении цели или переборе ход заканчивается.',' without going over. A 36-card deck. Jack is 2, queen 3, king 4 and ace 11. Two aces on the deal beat any total. Hitting or passing the target ends your turn after a draw.')
    }else{
      table='<div class="cl-spread">'+deck()+'<div class="cl-pile">'+tile(v.card)+'<span>'+labels[v.suit]+' '+mark[v.suit]+'</span></div></div>'
      if(v.choosing){
        status=t('Выберите масть','Choose a suit')
        actions=row(suits.map(s=>btn('suit','<i class="cl-suit'+color(s)+'">'+mark[s]+'</i>'+labels[s],'',{suit:s})).join(''))
      }else if(v.can&&(v.draw||!hints)){
        const label=!hints&&!v.deck?t('Взять или пропустить','Draw or pass'):
          v.draw==='pass'?t('Пропустить ход','Pass'):t('Взять карту','Draw a card')
        actions=btn(v.draw,label,hints?'primary':'',{},v.draw?'':t('У вас есть ход. Брать карту нельзя.','You have a matching card. You cannot draw.'))
      }
      if(hints&&v.can&&last?.move==='again')note=t('Новая карта подходит. Сыграйте её.','Your new card matches. Play it.')
      rules=t('Первым избавьтесь от всех карт. Кладите карту той же масти или достоинства. Карта ','Empty your hand first. Match the suit or rank. Any ')+e(v.wild)+t(' позволяет выбрать масть. Нет хода — возьмите карту. Если она подходит, сыграйте её, иначе ход перейдёт дальше. Когда колода кончается, сброшенные карты перемешиваются. Если все пропустили ход, побеждает тот, у кого меньше карт.',' can change the suit. If stuck, draw one and play it if possible, otherwise the turn passes. Reshuffle discards when needed. If everyone passes, the player with the fewest cards wins.')
    }
    if(!war&&v.hand.length){
      const mode=c=>ochko||!v.can?'face':!hints||v.allowed.includes(c)?'play':v.choosing?'face':'blocked'
      hand='<div class="cl-pocket"><h3>'+icon('cards')+t('Мои карты','My hand')+'</h3><div class="cl-hand">'+
        v.hand.map(c=>tile(c,mode(c))).join('')+'</div></div>'
    }
    const seats=v.seats.map(p=>{
      let detail=''
      if(v.done)detail=ochko?total(p):''
      else if(p.stood)detail=t('Хватит','Stood')
      else if(p.id===v.turn)detail=war?t('Открывает','Flipping'):ochko?t('Решает','Deciding'):
        choosing?t('Выбор масти','Choosing suit'):t('Ходит','Playing')
      return {id:p.id,count:p.count,detail,badge:!!detail&&!v.done}
    })
    const meta=war?t('Раунд ','Round ')+Math.min(v.limit,v.round+(v.face.length===2?0:1))+' / '+v.limit+t(' · На кону ',' · In play ')+v.pot:
      ochko?'':v.wild==='8'?t('Восьмёрка меняет масть','Eights change suit'):e(v.wild)+t(' меняет масть',' changes suit')
    const center='<div class="cl-center">'+table+(note?'<div class="cl-note">'+note+'</div>':'')+'</div>'
    const board=ui.table?ui.table({turn:v.done?null:v.turn,seats,center,meta}):'<div class="cl-mat">'+meta+center+'</div>'
    return '<section class="cl-game"><div class="cl-head"><strong role="status">'+status+'</strong>'+actions+'</div>'+board+hand+
      '<details class="panel" data-draft="classic-rules"><summary>'+icon('book')+t('Правила стола','Table rules')+'</summary><p>'+rules+'</p></details></section>'
  }
  window.Classics={init,act,can,view,bot,render}
})()

