'use strict'
// Five-card draw. Only the active seat sees its prospective discards.
;(()=>{
  const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'],suits=['♣','♦','♠','♥']
  const rank=c=>c%13+2,suit=c=>Math.floor(c/13)
  function init(players,n={}){
    if(players.length<2||players.length>6)throw Error('Five-card draw needs 2–6 seats')
    const drawLimit=Number.isInteger(n.drawLimit)&&n.drawLimit>=0&&n.drawLimit<=3?n.drawLimit:3
    const order=players.map(p=>p.id),hands=Object.fromEntries(order.map(id=>[id,[]]))
    const stock=Array.from({length:52},(_,i)=>i)
    for(let i=stock.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[stock[i],stock[j]]=[stock[j],stock[i]]
    }
    for(let i=0;i<5;i++)for(const id of order)hands[id].push(stock.pop())
    const s={hands,order,turn:order[0],stock,discard:[],drawLimit,picks:[],exchanged:{},winners:[],done:false}
    if(n.betting==='fixed'){
      s.bet={pot:players.length,folded:[],deal:1}
      begin(s,1,order[0])
    }
    return s
  }
  // Score in tie-break order. Group sizes take precedence over rank.
  function score(hand){
    const cards=hand.map(rank)
    const times=n=>cards.filter(x=>x===n).length
    const high=[...new Set(cards)].sort((a,b)=>times(b)-times(a)||b-a)
    const flush=hand.every(c=>suit(c)===suit(hand[0]))
    const straight=high.length===5&&(high[0]-high[4]===4||high[0]===14&&high[1]===5)
    if(straight)return [flush?8:4,high[0]===14&&high[1]===5?5:high[0]]
    if(flush)return [5,...high]
    const first=times(high[0]),second=times(high[1])
    if(first===4)return [7,...high]
    if(first===3)return [second===2?6:3,...high]
    if(first===2)return [second===2?2:1,...high]
    return [0,...high]
  }
  function compare(a,b){
    for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]-b[i]
    return 0
  }
  const categories=t=>t(['Старшая карта','Пара','Две пары','Тройка','Стрит','Флеш','Фулл-хаус','Каре','Стрит-флеш'],
    ['High card','One pair','Two pair','Three of a kind','Straight','Flush','Full house','Four of a kind','Straight flush'])
  // Use only public hands at showdown. The first different element of score()
  // is exactly the criterion the engine used, even for an ace-low straight.
  function showdown(v,t){
    if(!v.done||!v.seats)return null
    const folded=v.seats.filter(p=>p.folded)
    const playing=v.seats.filter(p=>!p.folded)
    const foldedDetails=Object.fromEntries(folded.map(p=>[p.id,{label:t('Пас','Folded')}]))
    if(playing.length===1&&v.bet)return {order:[playing[0].id,...folded.map(p=>p.id)],
      details:{...foldedDetails,[playing[0].id]:{label:t('Банк · ','Pot · ')+v.bet.pot}},
      reason:t('Все соперники сбросили карты. Вскрытия нет.','All opponents folded. No showdown.')}
    if(!playing.length||!playing.every(p=>p.hand?.length===5))return null
    const hands=playing.map(p=>({id:p.id,value:score(p.hand)})).sort((a,b)=>compare(b.value,a.value))
    const best=hands[0].value,second=hands.find(h=>compare(h.value,best))?.value
    const labels=categories(t)
    const singular=t(['двойка','тройка','четвёрка','пятёрка','шестёрка','семёрка','восьмёрка','девятка','десятка','валет','дама','король','туз'],
      ['two','three','four','five','six','seven','eight','nine','ten','jack','queen','king','ace'])
    const groups=t(['двоек','троек','четвёрок','пятёрок','шестёрок','семёрок','восьмёрок','девяток','десяток','валетов','дам','королей','тузов'],
      ['twos','threes','fours','fives','sixes','sevens','eights','nines','tens','jacks','queens','kings','aces'])
    const lower=['двойки','тройки','четвёрки','пятёрки','шестёрки','семёрки','восьмёрки','девятки','десятки','валета','дамы','короля','туза']
    const plural=t([...lower.slice(0,9),'валеты','дамы','короли','тузы'],groups)
    const name=([kind,a,b])=>{
      const high=singular[a-2]
      switch(kind){
        case 0:return labels[0]+' · '+high
        case 1:return t('Пара ','Pair of ')+groups[a-2]
        case 2:return labels[2]+' · '+plural[a-2]+t(' и ',' and ')+plural[b-2]
        case 3:return t('Тройка ','Three ')+groups[a-2]
        case 6:return labels[6]+' · '+t('тройка '+groups[a-2]+' и пара '+groups[b-2],groups[a-2]+' over '+groups[b-2])
        case 7:return t('Каре ','Four ')+groups[a-2]
        case 8:if(a===14)return t('Роял-флеш','Royal flush')
      }
      return labels[kind]+t(' · старшая карта — ',' · high card ')+high
    }
    const difference=other=>best.findIndex((value,i)=>value!==other[i])
    function criterion(i){
      const kind=best[0]
      if(i<1)return ''
      if(kind===0||kind===5)return t(['Старшая карта','Вторая карта','Третья карта','Четвёртая карта','Пятая карта'],
        ['High card','Second card','Third card','Fourth card','Fifth card'])[i-1]
      if(kind===2&&i<=2)return i===1?t('Старшая пара','Higher pair'):t('Младшая пара','Lower pair')
      if(kind===6)return i===1?t('Тройка','Three of a kind'):t('Пара','Pair')
      if(i===1)return [4,8].includes(kind)?t('Старшая карта','High card'):labels[kind]
      if(kind===2||kind===7)return t('Кикер','Kicker')
      return t(['Первый кикер','Второй кикер','Третий кикер'],['First kicker','Second kicker','Third kicker'])[i-2]
    }
    const details=foldedDetails
    for(const {id,value} of hands){
      // Compare every losing hand with first place, not the player before it.
      // The winner's own line uses the closest challenger.
      const top=!compare(value,best),other=top?second:value
      const i=other?difference(other):-1
      const extra=i>1&&!(best[0]===2&&i===2)&&best[0]!==6
      const versus=!top&&second&&i!==difference(second)
      const note=extra?criterion(i)+' · '+singular[value[i]-2]+(versus?t(' против '+lower[best[i]-2],' vs '+singular[best[i]-2]):''):''
      details[id]={label:name(value),note}
    }
    const tie=v.winners.length>1?t('У лидеров равные комбинации. Масти не дают преимущества.','The leading hands are equal in rank. Suits do not break a tie.'):''
    let reason=''
    if(second){
      const i=difference(second)
      if(i===0){
        const weaker=['старшей карты','пары','двух пар','тройки','стрита','флеша','фулл-хауса','каре']
        const title=best[0]===8&&best[1]===14?t('Роял-флеш','Royal flush'):labels[best[0]]
        reason=title+t(' сильнее '+weaker[second[0]],' beats '+labels[second[0]].toLowerCase())+'.'
      }else{
        const card=singular[best[i]-2],other=singular[second[i]-2]
        const key=criterion(i).toLowerCase()
        const article=word=>/^[ae]/.test(word)?'an ':'a '
        const lead=best[0]===0&&i===1?'':t('Решает '+key+'. ','The '+key+' breaks the tie. ')
        const comparison=t(card+' старше '+lower[second[i]-2],article(card)+card+' beats '+article(other)+other)
        reason=lead+comparison[0].toUpperCase()+comparison.slice(1)+'.'
      }
    }
    for(const id of v.winners)if(v.payout)details[id].note=[details[id].note,t('Банк · +','Pot · +')+v.payout[id]].filter(Boolean).join(' · ')
    return {order:[...hands,...folded].map(h=>h.id),details,reason:[tie,reason].filter(Boolean).join(' ')}
  }
  // Fixed-limit California draw. Every seat has enough play chips to call
  // the cap. The chips belong to this hand only, so no side pots are needed.
  const playing=s=>s.order.filter(k=>!s.bet?.folded.includes(k))
  function begin(s,round,start){
    const live=playing(s),b=s.bet
    b.round=round
    b.target=0
    b.paid=Object.fromEntries(live.map(k=>[k,0]))
    b.waiting=live.slice()
    s.turn=live.includes(start)?start:live[0]
  }
  function following(s,id,options){
    const i=s.order.indexOf(id)
    return [...s.order.slice(i+1),...s.order.slice(0,i)].find(k=>options.includes(k))
  }
  function wager(s,id,kind){
    const b=s.bet,owed=b.target-b.paid[id],unit=b.round
    if(kind==='fold'&&owed)b.folded.push(id)
    else if(kind==='raise'&&b.target<5*unit){
      if(!b.target&&unit===1)b.opener=id
      b.target+=unit
      b.waiting=playing(s)
    }else if(kind!==(owed?'call':'check'))return false
    if(kind!=='fold'){
      b.pot+=b.target-b.paid[id]
      b.paid[id]=b.target
    }
    b.waiting=b.waiting.filter(k=>k!==id)
    const live=playing(s)
    if(live.length===1)return finish(s)
    if(b.waiting.length)s.turn=following(s,id,b.waiting)
    else if(unit===2)return finish(s)
    else if(!b.target){
      // A checked opening round rolls the pot forward. Rotate the dealer.
      const fresh=init([...s.order.slice(1),s.order[0]].map(id=>({id})),{betting:'fixed',drawLimit:s.drawLimit})
      fresh.bet.pot+=b.pot
      fresh.bet.deal=b.deal+1
      Object.assign(s,fresh)
    }else if(!s.drawLimit)begin(s,2,b.opener)
    else begin(s,0,live[0])
    return true
  }
  function finish(s){
    s.turn=null
    s.done=true
    let best=null
    for(const seat of playing(s)){
      const value=score(s.hands[seat]),diff=best?compare(value,best):1
      if(diff>0){best=value;s.winners=[seat]}
      else if(diff===0)s.winners.push(seat)
    }
    if(s.bet){
      const size=s.winners.length
      s.payout=Object.fromEntries(s.winners.map((id,i)=>[id,Math.floor(s.bet.pot/size)+(i<s.bet.pot%size?1:0)]))
    }
    return true
  }
  function can(s,id){
    return !s.done&&id===s.turn&&Object.hasOwn(s.hands,id)
  }
  function act(s,id,a){
    if(!can(s,id)||!a||typeof a!=='object'||Array.isArray(a))return false
    if(s.bet?.round)return wager(s,id,a.kind)
    const hand=s.hands[id]
    if(a.kind==='toggle'){
      if(!Number.isInteger(a.card)||!hand.includes(a.card))return false
      const i=s.picks.indexOf(a.card)
      if(i!==-1)s.picks.splice(i,1)
      else if(s.picks.length<s.drawLimit)s.picks.push(a.card)
      else return false
      return true
    }
    if(a.kind!=='draw')return false
    for(const c of s.picks){
      hand[hand.indexOf(c)]=s.stock.pop()
      s.discard.push(c)
    }
    s.exchanged[id]=s.picks.length
    s.picks=[]
    s.turn=playing(s).find(k=>s.exchanged[k]===undefined)??null
    if(s.turn===null){
      if(!s.bet)return finish(s)
      begin(s,2,s.bet.opener)
    }
    return true
  }
  function view(s,id){
    if(!Object.hasOwn(s.hands,id))throw Error('Unknown poker seat')
    const hand=s.hands[id].slice(),picks=can(s,id)?s.picks.slice():[]
    const show=s.done&&playing(s).length>1
    const seats=s.order.map(k=>s.bet?.folded.includes(k)?{id:k,folded:true,exchanged:s.exchanged[k]}:
      show?{id:k,hand:s.hands[k].slice()}:{id:k,exchanged:s.exchanged[k]})
    const b=s.bet
    if(b)return {turn:s.turn,done:s.done,hand,picks,drawLimit:s.drawLimit,seats,winners:s.winners.slice(),
      bet:{round:b.round,pot:b.pot,deal:b.deal,target:b.target,paid:{...b.paid}},payout:s.payout&&{...s.payout}}
    return {turn:s.turn,done:s.done,hand,picks,drawLimit:s.drawLimit,seats,winners:s.winners.slice()}
  }
  function bot(s,id,players=[]){
    const seat=players.find(p=>p.id===id)
    if(!can(s,id)||!seat?.bot)return null
    const hand=s.hands[id],type=score(hand)[0]
    if(s.bet?.round){
      const b=s.bet,owed=b.target-b.paid[id],bold=seat.botStyle==='bold'
      if(!b.target&&b.round===1&&b.waiting.length===1)return {kind:'raise'}
      if(b.target<5*b.round&&type>=(bold?1:2)+(b.target?1:0))return {kind:'raise'}
      if(!owed)return {kind:'check'}
      return {kind:!type&&!bold&&(b.round===2||owed>1)?'fold':'call'}
    }
    if(type>=4||s.picks.length===s.drawLimit)return {kind:'draw'}
    const {botLevel:level,botStyle:style}=seat
    const bold=style==='bold',careful=style==='careful'
    // Preserve made groups and four-card flush/straight draws. Otherwise keep high cards.
    const low=hand.slice().sort((a,b)=>rank(a)-rank(b))
    let discards=low.filter(c=>hand.filter(x=>rank(c)===rank(x)).length===1)
    if(level==='easy')discards=discards.slice(0,careful?1:bold?3:2)
    else if(careful)discards=discards.filter(c=>rank(c)<12).slice(0,2)
    if(level==='hard'&&(type===0||bold&&type===1)){
      // Count straight/flush completions among all 47 unknown cards. Never
      // inspect the actual stock or cards already held by other players.
      let best=0,candidate
      for(const remove of low){
        const kept=hand.filter(c=>c!==remove)
        if(new Set(kept.map(rank)).size!==4)continue
        let outs=0
        for(let c=0;c<52;c++)if(!hand.includes(c)&&score([...kept,c])[0]>=4)outs++
        if(outs>best){best=outs;candidate=remove}
      }
      if(best>=(bold?4:8))discards=[candidate]
      else if(!bold&&type===0)discards=discards.filter(c=>rank(c)<13)
    }else if(type===0&&level!=='easy'){
      const other=low.find(c=>new Set(hand.filter(x=>x!==c).map(suit)).size===1)
      const gap=low.find(c=>{
        const left=low.filter(x=>x!==c).map(rank)
        return left[3]-left[0]<=(bold?4:3)||left[3]===14&&left[2]<=(bold?5:4)
      })
      if(other!==undefined||gap!==undefined)discards.splice(0,5,other??gap)
    }
    const card=discards.find(c=>!s.picks.includes(c))
    return card===undefined?{kind:'draw'}:{kind:'toggle',card}
  }

  function render(v,ui){
    const {id,players,esc:e,t,icon,data}=ui
    const hints=ui.hints!==false,reject=ui.reject||(()=>'disabled')
    const name=k=>e(players.find(p=>p.id===k)?.name||'')+(k===id?t(' (вы)',' (you)'):'')
    const labels=categories(t)
    const combination=hand=>{
      const [type,high]=score(hand)
      if(type===8&&high===14)return t('Роял-флеш','Royal flush')
      return labels[type]+(type===0?' · '+ranks[high-2]:'')
    }
    const active=v.turn===id&&!v.done,count=v.picks.length
    const card=(c,play)=>{
      const s=suit(c),r=ranks[rank(c)-2],face=r+suits[s]
      const title=r+' '+t(['трефы','бубны','пики','червы'],['clubs','diamonds','spades','hearts'])[s]
      const tag=play?'button':'span',picked=v.picks.includes(c)
      const attrs=play?' type="button" aria-pressed="'+picked+'" '+
        (picked||count<v.drawLimit?data({kind:'toggle',card:c}):hints?'disabled':
          reject(v.drawLimit?t('Сначала снимите отметку с другой карты.','Deselect another card first.'):
            t('Эта раздача без обмена.','No exchange is allowed in this deal.'))):''
      return '<'+tag+' class="cl-card'+(s%2?' red':'')+'"'+attrs+' aria-label="'+title+'">'+
        (window.PlaySurface?.face(r,s)||face)+(picked?'<i aria-hidden="true">'+icon('check')+'</i>':'')+'</'+tag+'>'
    }
    const row=(hand,play=false)=>'<div class="pk-hand">'+hand.map(c=>card(c,play)).join('')+'</div>'
    let board='',control='',hand=''
    const b=v.bet,betting=!!b?.round
    if(v.done){
      const summary=showdown(v,t)
      const champions=v.winners.map(name).join(', ')
      board='<div class="cl-head"><strong role="status">'+
        (v.winners.length>1?t('Делят победу · ','Tie · '):t('Победитель · ','Winner · '))+champions+
        '</strong><span>'+summary.details[v.winners[0]].label+'</span></div>'
      hand='<div class="pk-results">'+v.seats.map(p=>{
        const won=v.winners.includes(p.id)
        return '<div class="cl-seat'+(won?' active':'')+'"><span>'+name(p.id)+'</span><b>'+
          (won?icon('crown'):'')+summary.details[p.id].label+'</b>'+(p.hand?row(p.hand):'')+'</div>'
      }).join('')+'</div>'
    }else{
      const header=betting?(active?t('Ваш ход','Your turn'):name(v.turn)):active?t('Ваш ход','Your turn'):name(v.turn)+(v.drawLimit?t(' решает, что обменять',' is deciding what to draw'):t(' подтверждает карты',' is confirming the hand'))
      if(active&&betting){
        const owed=b.target-b.paid[id],canRaise=b.target<5*b.round
        const action=(kind,title,primary=false)=>'<button type="button" class="btn'+(primary?' primary':'')+'" '+data({kind})+'>'+title+'</button>'
        control='<div class="pk-bets">'+(owed?action('fold',t('Пас','Fold')):'')+
         (owed?action('call',t('Колл · ','Call · ')+owed,true):action('check',t('Чек','Check'),true))+
         (canRaise?action('raise',(b.target?t('Рейз','Raise'):t('Поставить','Bet'))+' · '+(owed+b.round)):'')+'</div>'
      }else if(active)control='<button type="button" class="btn'+(hints?' primary':'')+'" '+data({kind:'draw'})+'>'+
        (count?t('Обменять ','Exchange ')+count+t(count===1?' карту':' карты',count===1?' card':' cards'):t('Оставить все карты','Keep all cards'))+'</button>'
      const seats=v.seats.map(p=>{
        const detail=p.folded?t('Пас','Folded'):betting?(b.paid[p.id]?t('Внесено · ','In · ')+b.paid[p.id]:p.id===v.turn?t('Ходит','Acting'):''):p.id===v.turn?(v.drawLimit?t('На обмене','Drawing'):t('Ходит','Playing')):
          p.exchanged===undefined?'':p.exchanged?t('Обмен · ','Drew · ')+p.exchanged:t('Без обмена','Kept all')
        return {id:p.id,count:p.folded?0:5,detail,badge:!!detail}
      })
      const exchanged=v.seats.reduce((n,p)=>n+(p.exchanged||0),0)
      const pile=(caption,empty)=>'<div class="cl-pile"><span class="cl-card '+(empty?'pk-empty':'cl-back')+'">'+
        icon('cards')+'</span><span>'+caption+'</span></div>'
      const center=betting?'<div class="pk-pot"><span>'+t('Банк','Pot')+'</span><strong>'+b.pot+'</strong><span>'+(b.target?t('Ставка · ','Bet · ')+b.target:t('Ставок нет','No bet'))+'</span></div>':'<div class="cl-center"><div class="cl-spread">'+
        pile(t('Колода · ','Deck · ')+(52-v.seats.length*5-exchanged),false)+
        pile(t('Сброс · ','Discard · ')+exchanged,!exchanged)+'</div></div>'
      const meta=betting?t('Торги · ','Betting · ')+b.round+' / 2'+(b.deal>1?t(' · Сдача ',' · Deal ')+b.deal:''):v.drawLimit===0?t('Без обмена','No draw'):v.drawLimit===1?t('Обмен одной карты','One-card draw'):
        t('Обмен до ','Draw up to ')+v.drawLimit+t(' карт',' cards')
      board='<div class="cl-head"><strong role="status">'+header+'</strong>'+control+'</div>'+
        (ui.table?ui.table({turn:v.turn,seats,center,meta}):'<div class="cl-mat">'+meta+center+'</div>')
      hand='<div class="cl-pocket"><h3>'+icon('cards')+t('Мои карты','My hand')+(hints?'<span class="pk-combo">'+combination(v.hand)+'</span>':'')+'</h3>'+
        row(v.hand,active&&!betting&&(v.drawLimit>0||!hints))+'</div>'
    }
    const rules=(b?t('Каждому по пять карт из колоды в 52 карты. Анте — одна фишка. В первом круге ставка и каждое повышение стоят одну фишку, во втором — две. Можно повысить до четырёх раз за круг. Кнопки показывают, сколько фишек вы добавите. Чек — пропустить без ставки, колл — уравнять, рейз — повысить, пас — выйти из раздачи. Если сначала все сказали чек, пересдаём с новым анте и сохраняем банк. После обмена торги начинает открывший их игрок. Последний оставшийся забирает банк без вскрытия. При равенстве банк делится, остаток — по порядку раздачи. Фишки действуют одну партию. ','Five cards each from a 52-card deck. Ante one chip. Bets and raises cost one chip before the draw, two after it. Up to four raises per round. Buttons show the amount to add. Check to pass, call to match, raise to increase or fold to leave. If everyone checks the opening round, ante again and redeal with the same pot. The opener starts the second round. The last player standing wins without showing. Split tied pots with odd chips in deal order. Chips are for this hand only. '):t('Игра без ставок. Каждому достаётся пять карт из колоды в 52 карты. ',
      'No betting. Each player receives five cards from a 52-card deck. '))+
      (v.drawLimit?t('За один ход можно заменить от 0 до '+v.drawLimit+' карт. ',
        'On your only turn, exchange between 0 and '+v.drawLimit+' cards. '):'')+
      t('На вскрытии карты открывают оставшиеся в игре. При одинаковых комбинациях сравниваются их достоинства, затем оставшиеся карты по старшинству. Масти равны. При полном равенстве победа общая. Туз в стрите бывает младшим перед двойкой или старшим после короля.',
        'Remaining hands are compared at showdown. Compare ranks within the combination, then remaining cards from highest to lowest. Suits are equal. Identical hands share the win. An ace can count low before a two or high after a king in a straight.')
    return '<section class="cl-game pk-game">'+board+hand+'<details class="panel" data-draft="poker-rules"><summary>'+
      icon('book')+t('Правила и комбинации','Rules and hand rankings')+'</summary><p>'+rules+'</p><p>'+
      t('От слабой к сильной','Weakest to strongest')+' · '+labels.join(' → ')+'.</p></details></section>'
  }
  window.DrawPoker={init,act,can,bot,view,render,showdown}
})()
