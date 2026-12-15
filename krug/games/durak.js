'use strict'
// Individual throw-in Durak. The host resolves exactly one card or pass per input.
// Table cards are public. The stock order and other hands never enter a seat view.
;(()=>{
  const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'], suits=['♣','♦','♠','♥']
  // IDs 0–35 stay identical to earlier saves. The extra low ranks occupy 36–51.
  const rank=c=>c<36?4+c%9:c%4, suit=c=>c<36?Math.floor(c/9):Math.floor((c-36)/4)
  const face=c=>({value:ranks[rank(c)],suit:suit(c)})
  const beats=(c,x,trump)=>suit(c)===suit(x)?rank(c)>rank(x):suit(c)===trump
  const rotate=(ids,first)=>ids.slice(ids.indexOf(first)).concat(ids.slice(0,ids.indexOf(first)))
  const playersWithCards=s=>Object.keys(s.hands).filter(id=>s.hands[id].length)
  function startBout(s,attacker){
    const ids=rotate(playersWithCards(s),attacker)
    s.lead=s.turn=attacker
    s.guard=ids[1]
    // The limit counts cards led or thrown in, including those already covered.
    // In a neighbours-only bout the right to throw in never moves mid-bout.
    s.limit=Math.min(s.round===0?s.firstLimit:6,s.hands[s.guard].length)
    s.neighbour=ids[2]??null
    s.phase='lead'
    s.queue=[]
    s.taking=false
    s.round++
  }
  function init(players,n={}){
    if(players.length<2||players.length>6)throw Error('Durak needs 2–6 seats')
    const deckSize=[24,32,36,52].includes(n.deckSize)?n.deckSize:36
    const handSize=Math.min(Math.floor(deckSize/players.length),
      Number.isInteger(n.handSize)&&n.handSize>=4&&n.handSize<=8?n.handSize:6)
    const stock=Array.from({length:52},(_,i)=>i).filter(c=>rank(c)>=13-deckSize/4)
    for(let i=stock.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[stock[i],stock[j]]=[stock[j],stock[i]]
    }
    const hands=Object.fromEntries(players.map(p=>[p.id,[]]))
    for(let i=0;i<handSize;i++)for(const p of players)hands[p.id].push(stock.pop())
    // The face-up card is drawn last. With the whole deck dealt, use the dealer’s last card.
    const bottom=stock[0]??hands[players.at(-1).id].at(-1)
    const trump=suit(bottom)
    let lowest=13,first=players[0].id
    for(const p of players)for(const c of hands[p.id]){
      if(suit(c)===trump&&rank(c)<lowest){lowest=rank(c);first=p.id}
    }
    if(lowest===13)first=players[Math.floor(Math.random()*players.length)].id
    const firstLimit=n.firstLimit===6?6:5,throwIn=n.throwIn==='neighbours'?'neighbours':'all'
    const opening=n.opening==='left'?'left':'trump'
    if(opening==='left')first=players[0].id
    const s={trump,deckSize,handSize,firstLimit,throwIn,opening,stock,hands,table:[],discard:[],winners:[],done:false,round:0,last:null}
    if(!stock.length)s.shown=bottom
    startBout(s,first)
    return s
  }
  function finishBout(s){
    const order=rotate(Object.keys(s.hands),s.lead)
    const destination=s.taking?s.hands[s.guard]:s.discard
    for(const pair of s.table){
      destination.push(pair.attack)
      if(pair.cover!==null)destination.push(pair.cover)
    }
    s.last={guard:s.guard,taken:s.taking,count:s.table.length}
    s.pickups=s.taking&&!s.stock.length?(s.pickups||0)+1:0
    s.table=[]
    s.queue=[]
    // Draw leader first, then the remaining attackers clockwise, defender last.
    for(const id of [...order.filter(id=>id!==s.guard),s.guard]){
      const hand=s.hands[id]
      while(s.stock.length&&hand.length<s.handSize)hand.push(s.stock.pop())
    }
    for(const id of order)if(!s.hands[id].length&&!s.winners.includes(id))s.winners.push(id)
    const active=playersWithCards(s)
    if(active.length<2){
      s.done=true
      s.loser=active[0]||null
      s.phase='end'
      s.turn=null
      return
    }
    const next=rotate(order,s.guard).slice(s.taking?1:0).find(id=>s.hands[id].length)
    startBout(s,next)
  }
  function extras(s){
    if(s.table.length>=s.limit)return finishBout(s)
    // Primary attacker always gets the first chance after a new card.
    const order=s.throwIn==='neighbours'?[s.lead,s.neighbour]:rotate(Object.keys(s.hands),s.lead)
    s.queue=order.filter(id=>id!==s.guard&&s.hands[id]?.length)
    if(!s.queue.length)return finishBout(s)
    s.phase='extra'
    s.turn=s.queue.shift()
  }
  function can(s,id){
    return !s.done&&id===s.turn&&Object.hasOwn(s.hands,id)
  }
  function legal(s,id){
    if(!can(s,id))return []
    const hand=s.hands[id]
    if(s.phase==='lead')return hand.slice()
    if(s.phase==='defend')return hand.filter(c=>beats(c,s.table.at(-1).attack,s.trump))
    return hand.filter(c=>s.table.some(p=>rank(p.attack)===rank(c)||(p.cover!==null&&rank(p.cover)===rank(c))))
  }
  function act(s,id,a){
    if(!can(s,id)||!a||typeof a!=='object'||Array.isArray(a))return false
    if(a.kind==='pass'&&s.phase==='extra'){
      if(s.queue.length)s.turn=s.queue.shift()
      else finishBout(s)
      return true
    }
    if(a.kind==='take'&&s.phase==='defend'){
      s.taking=true
      extras(s)
      return true
    }
    if(a.kind!=='play'||!Number.isInteger(a.card)||!legal(s,id).includes(a.card))return false
    const hand=s.hands[id]
    hand.splice(hand.indexOf(a.card),1)
    if(s.phase==='defend'){
      s.table.at(-1).cover=a.card
      extras(s)
    }else{
      if(s.phase==='lead')delete s.shown
      s.table.push({attack:a.card,cover:null})
      if(s.taking)extras(s)
      else{
        s.phase='defend'
        s.turn=s.guard
      }
    }
    return true
  }
  function weight(c,trump){return rank(c)+(suit(c)===trump?13:0)}
  function bot(s,id,players=[]){
    const seat=players.find(p=>p.id===id)
    if(!can(s,id)||!seat?.bot)return null
    const cards=legal(s,id)
    if(!cards.length)return {kind:s.phase==='defend'?'take':'pass'}
    const {botLevel:level,botStyle:style}=seat
    const careful=style==='careful',bold=style==='bold',trump=c=>suit(c)===s.trump
    const hand=s.hands[id]
    // Keep an extra matching rank for a follow-up. When covering, prefer a
    // rank already on the table so opponents have fewer ways to throw in.
    const cost=c=>{
      if(level==='easy')return careful?Number(trump(c)):bold?-rank(c):0
      let n=weight(c,s.trump)
      if(s.phase==='lead'&&(level==='hard'||bold)){
        const same=hand.filter(x=>rank(c)===rank(x)&&!trump(x)).length
        if(same>1)n-=bold?6:3
      }
      if(level==='hard'&&s.phase==='defend'&&s.table.some(p=>rank(p.attack)===rank(c)||p.cover!==null&&rank(p.cover)===rank(c)))n-=3
      return n
    }
    const card=cards.sort((a,b)=>cost(a)-cost(b))[0]
    // Three or more deterministic bots can pass the same cards around forever.
    // Break the pattern by varying the lead, without ending a real game early.
    if(s.phase==='lead'&&s.pickups>=6&&cards.length>1){
      return {kind:'play',card:cards[1+Math.floor(Math.random()*(cards.length-1))]}
    }
    if(s.stock.length){
      if(s.phase==='extra'&&((!bold||s.taking)&&trump(card)||careful&&rank(card)>=10))return {kind:'pass'}
      if(s.phase==='defend'&&careful&&trump(card)&&rank(card)>=10&&s.table.length===1&&rank(s.table[0].attack)<8)return {kind:'take'}
    }
    return {kind:'play',card}
  }
  function view(s,id){
    if(!Object.hasOwn(s.hands,id))throw Error('Unknown Durak seat')
    const sort=c=>(suit(c)===s.trump?4:suit(c))*13+rank(c)
    return {
      lead:s.lead,guard:s.guard,turn:s.turn,phase:s.phase,round:s.round,limit:s.limit,
      firstLimit:s.firstLimit??6,throwIn:s.throwIn??'all',opening:s.opening??'trump',shown:s.shown??null,
      stock:s.stock.length,bottom:s.stock[0]??null,trump:s.trump,discard:s.discard.length,
      counts:Object.fromEntries(Object.entries(s.hands).map(([k,v])=>[k,v.length])),
      table:s.table.map(p=>({...p})),taking:s.taking,handSize:s.handSize,deckSize:s.deckSize??36,
      hand:s.hands[id].slice().sort((a,b)=>sort(a)-sort(b)),legal:legal(s,id),
      last:s.last?{...s.last}:null,done:s.done,loser:s.loser??null,winners:s.winners.slice()
    }
  }
  // The actual pitch depends on pane width, zoom, rotation and hand size.
  // Recheck it at activation time. A roomy hand is still a one-tap play.
  function bindPreview(hand){
    const dialog=hand.parentElement.querySelector('.du-preview')
    if(!dialog)return
    const face=dialog.querySelector('.du-card'),label=dialog.querySelector('output')
    const [prev,next,cancel,confirm]=dialog.querySelectorAll('button')
    const choices=Array.from(hand.querySelectorAll('button:enabled'))
    let index=0
    function select(i){
      index=(i+choices.length)%choices.length
      const card=choices[index]
      face.classList.toggle('red',card.classList.contains('red'))
      face.replaceChildren(card.firstElementChild.cloneNode(true))
      label.textContent=card.getAttribute('aria-label')
      delete confirm.dataset.act
      delete confirm.dataset.reject
      if(card.dataset.act)confirm.dataset.act=card.dataset.act
      else confirm.dataset.reject=card.dataset.reject
    }
    hand.onclick=event=>{
      const card=event.target.closest('button:enabled[data-act]')
      const first=hand.firstElementChild,second=first.nextElementSibling
      if(!card||!second||second.offsetLeft-first.offsetLeft>first.offsetWidth*.53)return
      event.stopPropagation()
      select(choices.indexOf(card))
      dialog.showModal()
    }
    prev.disabled=next.disabled=choices.length===1
    prev.onclick=()=>select(index-1)
    next.onclick=()=>select(index+1)
    cancel.onclick=confirm.onclick=()=>dialog.close()
    dialog.onkeydown=event=>{
      if(event.key==='Escape')event.stopPropagation()
      if((event.key==='ArrowLeft'||event.key==='ArrowRight')&&event.target!==cancel&&event.target!==confirm){
        event.preventDefault()
        select(index+(event.key==='ArrowLeft'?-1:1))
      }
    }
    dialog.onclose=()=>{
      if(dialog.open)return
      face.replaceChildren()
      label.textContent=''
      delete confirm.dataset.act
      delete confirm.dataset.reject
    }
  }
  function render(v,ui){
    const {t,esc:e,id,players,data,icon}=ui
    const name=pid=>e(players.find(p=>p.id===pid)?.name||'')
    const active=v.turn===id&&!v.done,hints=ui.hints!==false,defending=v.phase==='defend'
    const wrong=defending?t('Эта карта не бьёт карту на столе. Нужна старшая карта той же масти или козырь.','This card cannot cover the card on the table. Use a higher card of the same suit or a trump.'):
      t('Подкинуть можно только достоинство, которое уже есть на столе.','You can only add a rank already on the table.')
    const card=(c,hand=false)=>{
      const legal=v.legal.includes(c),blocked=hand&&active&&hints&&!legal
      const tag=hand?'button':'span'
      const attrs=!hand?'':!active||blocked?'disabled':legal?data({kind:'play',card:c}):ui.reject(wrong)
      const title=ranks[rank(c)]+' '+t(['трефы','бубны','пики','червы'],['clubs','diamonds','spades','hearts'])[suit(c)]
      return '<'+tag+' '+attrs+' aria-label="'+title+'" class="du-card'+(suit(c)%2?' red':'')+(blocked?' blocked':'')+'">'+(window.PlaySurface?.face(ranks[rank(c)],suit(c))||ranks[rank(c)])+'</'+tag+'>'
    }
    const pack=(cards,caption)=>'<div class="du-stack"><div class="du-deck">'+cards+'</div><span>'+caption+'</span></div>'
    const back='<span class="du-card du-back" aria-hidden="true"><i>✦</i></span>'
    const stock=pack((v.stock?card(v.bottom)+back:'<span class="du-empty">'+suits[v.trump]+'</span>'),t('Колода','Deck')+'<i> · </i><b>'+v.stock+'</b>')
    const discard=pack(v.discard?back:'<span class="du-empty">'+icon('cards')+'</span>',t('Отбой','Discard')+'<i> · </i><b>'+v.discard+'</b>')
    const pairs=v.table.map(pair=>'<div class="du-pair">'+card(pair.attack)+(pair.cover!==null?card(pair.cover):'')+'</div>').join('')
    const last=v.last?name(v.last.guard)+(v.last.taken?t(' забрал карты',' picked up'):t(' отбился',' defended')):t('Первая карта','Lead card')
    const empty='<div class="du-origin">'+icon('cards')+'<span>'+last+'</span></div>'
    // Turn and defender are independent. The badge stays put through every throw-in.
    const seats=players.map(p=>{
      const guard=!v.done&&p.id===v.guard
      const detail=guard?(v.taking?t('Берёт карты','Picking up'):t('Отбивается','Defending')):
        v.winners.includes(p.id)?t('Без карт','Out'):''
      return {id:p.id,count:v.counts[p.id],badge:guard,detail}
    })
    const center='<div class="du-felt">'+stock+'<div class="du-pairs" data-size="'+v.table.length+'">'+(pairs||empty)+'</div>'+discard+'</div>'
    const meta='<span>'+t('Раунд ','Round ')+v.round+'</span>'+'<span class="du-trump">'+t('Козырь','Trump')+' <b>'+(v.shown!=null?ranks[rank(v.shown)]:'')+suits[v.trump]+'</b></span>'
    let hint=v.done?t('Партия завершена','Game over'):''
    if(!v.done){
     if(v.winners.includes(id))hint=t('Вы без карт. Партия продолжается.','You are out. Play continues.')
     else if(v.taking)hint=name(v.guard)+t(' берёт карты.',' picks up.')
     else if(active&&hints){
      if(v.phase==='lead')hint=t('Начните с любой карты','Lead with any card')
      else if(defending)hint=v.legal.length?t('Побейте карту или заберите карты','Cover the card or pick up'):t('Побить нечем. Заберите карты.','No covering card. Pick up.')
      else hint=v.legal.length?t('Подкиньте по достоинству · ','Add a matching rank · ')+v.table.length+'/'+v.limit:t('Подходящих карт нет','No matching cards')
     }else if(active&&v.phase==='extra')hint=t('Подкинуть карты?','Throw in?')
    }
    const passLabel=v.taking||players.length>2?t('Пас','Pass'):t('Бито','Pass')
    const control=active&&v.phase!=='lead'?'<button type="button" class="btn '+(hints&&!v.legal.length?'primary':'')+'" '+
      data({kind:defending?'take':'pass'})+'>'+(defending?t('Взять карты','Pick up'):passLabel)+'</button>':''
    const felt=ui.table?ui.table({seats,turn:v.turn,center,meta}):center
    const preview=active&&v.legal.length?'<dialog class="du-preview" aria-label="'+t('Выбор карты','Choose a card')+'">'+
      '<output aria-live="polite"></output><div class="du-browser">'+
      '<button class="btn" type="button" aria-label="'+t('Предыдущая карта','Previous card')+'">'+icon('arrow')+'</button>'+
      '<span class="du-card" aria-hidden="true"></span>'+
      '<button class="btn" type="button" aria-label="'+t('Следующая карта','Next card')+'">'+icon('arrow')+'</button></div>'+
      '<button class="btn" type="button" autofocus>'+t('Отмена','Cancel')+'</button>'+
      '<button class="btn primary" type="button">'+t('Сыграть','Play')+'</button></dialog>':''
    return '<section class="du-table">'+felt+
      '<div class="du-line"><div class="du-state" role="status">'+(hint?'<span>'+hint+'</span>':'')+'</div>'+control+'</div>'+
      (v.hand.length?'<div class="du-hand" role="group" aria-label="'+t('Ваши карты','Your hand')+'">'+v.hand.map(c=>card(c,true)).join('')+'</div>':
        v.done?'':'<div class="du-hand" data-fan style="--fan-steps:1" aria-hidden="true"></div>')+preview+

      '<details class="kc-info" data-draft="du-rules"><summary>'+icon('book')+t('Как играть','How to play')+'</summary><p>'+
      t('В колоде '+v.deckSize+' карт. ','The deck has '+v.deckSize+' cards. ')+
      (v.opening==='left'?t('Первым ходит сосед слева от сдающего. Сдающий занимает последнее место. ','The last seat deals. The player to the dealer’s left leads. '):
        t('Первым ходит владелец младшего козыря, при отсутствии козырей на руках решает жребий. ','The lowest trump holder leads, or a random player if nobody holds a trump. '))+
      t('Можно зайти с любой карты. Старшая карта той же масти бьёт младшую, козырь бьёт любую другую масть.',
        'Lead any card. Cover with a higher card of the same suit or trump a plain suit.')+'</p><p>'+
      (v.throwIn==='neighbours'?t('Подкидывают только соседи отбивающегося. ','Only the two neighbours of the defender may throw in. '):t('Подкидывать могут все, кроме отбивающегося. ','Anyone except the defender may throw in. '))+
      t('Первым подкидывает тот, кто зашёл. Кладите по одной карте того достоинства, которое уже есть на столе, в том числе после решения взять. В первый заход до '+v.firstLimit+' карт вместе с первой, затем до 6. Предел также зависит от числа карт у отбивающегося в начале захода.',
        'The player who led has priority. Add one card at a time, matching any rank on the table, even after a pickup is announced. Including the lead, the first bout allows up to '+v.firstLimit+' cards and later bouts up to 6, always limited by the defender’s starting hand.')+'</p><p>'+
      t('Добирают до '+v.handSize+' карт по часовой стрелке. Начинает тот, кто ходил, последним берёт отбивавшийся. После отбоя он ходит сам, после взятия ход переходит к следующему. Игроки без карт при пустой колоде выходят. Проигрывает последний с картами. Если в конце захода карт не осталось ни у кого, это ничья.',
        'Draw back to '+v.handSize+' clockwise, starting with the leader and ending with the defender. A successful defender leads next. After a pickup the next player leads. Skip empty hands once the deck runs out. The last player with cards loses. If everyone is out at the end of a bout, the game is drawn.')+'</p></details></section>'
  }
  window.Durak={init,act,can,bot,view,render,face,bindPreview}
})()
