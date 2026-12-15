'use strict'
// Two-player Sixty-Six. The host owns the deck, the deal and the running match.
// Ranks in each six-card suit are ordered from low to high.
;(()=>{
 const suits=['♣','♦','♠','♥'],ranks=['9','J','Q','K','10','A'],points=[0,2,3,4,10,11]
 const suit=c=>Math.floor(c/6),rank=c=>c%6,value=c=>points[rank(c)]
 const other=id=>id==='p0'?'p1':'p0'
 const beats=(c,l,trump)=>suit(c)===suit(l)?rank(c)>rank(l):suit(c)===trump
 const open=s=>!s.closed&&s.stock.length>0
 const leading=s=>s.lead===null&&!s.offer&&!s.result
 const canGoOut=(s,id)=>s.goOut==='declare'&&can(s,id)&&leading(s)&&s.outWindow===id
 const bonus=(s,k)=>s.trump===k?40:20
 function deal(s,leader){
  const stock=Array.from({length:24},(_,i)=>i)
  for(let i=23;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[stock[i],stock[j]]=[stock[j],stock[i]]
  }
  const hands={p0:[],p1:[]}
  for(let i=0;i<6;i++)for(const id of [leader,other(leader)])hands[id].push(stock.pop())
  Object.assign(s,{number:s.number+1,first:leader,turn:leader,stock,hands,trump:suit(stock[0]),
   lead:null,last:null,closed:null,offer:false,swap:null,pending:null,result:null,
   outWindow:null,drawing:false,played:0,voids:{p0:0,p1:0},claim:null,
   tricks:{p0:0,p1:0},score:{p0:0,p1:0},melds:{p0:[],p1:[]}})
 }
 function init(players,n={}){
  if(players.length!==2||players[0].id!=='p0'||players[1].id!=='p1')throw Error('Two seats required')
  const target=n.matchPoints??7
  if(!Number.isInteger(target)||target<1||target>11)throw Error('Invalid match length')
  if(![undefined,'auto','declare'].includes(n.goOut))throw Error('Invalid finish mode')
  const s={target,goOut:n.goOut??'auto',number:0,match:{p0:0,p1:0},done:false,winners:[]}
  deal(s,'p0')
  return s
 }
 const can=(s,id)=>!s.done&&id===s.turn
 function follow(cards,lead,trump){
  const same=cards.filter(c=>suit(c)===suit(lead))
  if(same.length){
   const higher=same.filter(c=>beats(c,lead,trump))
   return higher.length?higher:same
  }
  const trumps=cards.filter(c=>suit(c)===trump)
  return trumps.length?trumps:cards.slice()
 }
 function legal(s,id){
  if(!can(s,id)||s.result||s.offer||s.drawing)return []
  const cards=s.hands[id]
  if(s.pending!==null)return cards.filter(c=>suit(c)===s.pending&&[2,3].includes(rank(c)))
  if(open(s)||s.lead===null)return cards.slice()
  return follow(cards,s.lead,s.trump)
 }
 const pairs=(s,id)=>can(s,id)&&leading(s)&&open(s)&&!s.drawing&&s.pending===null?
  [0,1,2,3].filter(k=>s.hands[id].includes(k*6+2)&&s.hands[id].includes(k*6+3)):[]
 const canSwap=(s,id)=>can(s,id)&&s.hands[id].includes(s.trump*6)&&
  (s.offer||open(s)&&leading(s)&&!s.drawing&&s.tricks[id]>0&&s.pending===null)

 // At most six tricks remain. Derive the possible replies from public plays
 // and this seat's cards only. Never inspect the opposing hand to offer a claim.
 const deck=Array.from({length:24},(_,i)=>i)
 const mask=cards=>cards.reduce((bits,c)=>bits|(1<<c),0)
 function guaranteedLead(s,id){
  if(!can(s,id)||!leading(s)||open(s)||s.drawing||s.pending!==null)return null
  const hand=s.hands[id]
  if(!hand.length||hand.length>6)return null
  const known=mask(hand)|s.played|(s.closed?.face!=null?1<<s.closed.face:0)|s.voids?.[other(id)]
  const possible=deck.filter(c=>!(known&(1<<c)))
  // With a closed stock or incomplete history in an old save, be conservative.
  // Lead trumps first. Every such trick forces a trump out if one is held.
  // Once all possible cards in a suit have been forced out, low cards run too.
  if(s.closed||possible.length!==hand.length){
   const first=hand.slice().sort((a,b)=>Number(suit(b)===s.trump)-Number(suit(a)===s.trump)||b-a)
   const count=[0,0,0,0],highest=[-1,-1,-1,-1]
   for(const c of possible){count[suit(c)]++;highest[suit(c)]=c}
   for(const c of first){
    const k=suit(c)
    if(k!==s.trump&&count[s.trump]>0)return null
    if(count[k]>0&&highest[k]>c)return null
    count[k]--
   }
   return first[0]
  }
  // With the stock exhausted the unseen cards are fully determined. Try all
  // legal replies, so the order of trump leads can force out smaller trumps.
  const memo=new Map()
  function solve(own,rest){
   const key=mask(own)*0x1000000+mask(rest)
   if(memo.has(key))return memo.get(key)
   const lead=own.find(c=>follow(rest,c,s.trump).every(r=>
    !beats(r,c,s.trump)&&(own.length===1||solve(own.filter(x=>x!==c),rest.filter(x=>x!==r))!==null)
   ))??null
   memo.set(key,lead)
   return lead
  }
  return solve(hand,possible)
 }
 function claim(s,id){
  let first=guaranteedLead(s,id)
  if(first===null)return false
  // Settle through the same reducer as manual play. A deal ends immediately
  // at 66, with the usual closing penalty or last-trick bonus where applicable.
  const foe=other(id)
  const next={...s,voids:{...s.voids},hands:{[id]:s.hands[id].slice(),[foe]:s.hands[foe].slice()},
   score:{...s.score},match:{...s.match},tricks:{...s.tricks}}
  while(!next.result){
   if(first===null||!act(next,id,{kind:'play',card:first}))return false
   const reply=legal(next,foe).sort((a,b)=>value(a)-value(b)||a-b)[0]
   if(!act(next,foe,{kind:'play',card:reply})||next.last.winner!==id)return false
   if(canGoOut(next,id)&&next.score[id]>=66)act(next,id,{kind:'out'})
   first=guaranteedLead(next,id)
  }
  next.claim={id,count:next.tricks[id]-s.tricks[id],points:next.score[id]-s.score[id]}
  Object.assign(s,next)
  return true
 }
 function finish(s,winner,reason){
  let award=0
  if(winner){
   const loser=other(winner)
   award=reason==='early'?2:reason==='failed'?s.closed.penalty:s.closed&&s.closed.id!==winner?2:
    !s.tricks[loser]?3:s.score[loser]<33?2:1
   s.match[winner]+=award
   if(s.match[winner]>=s.target){s.done=true;s.winners=[winner]}
  }
  s.result={winner,award,reason}
  s.turn='p0'
 }
 function act(s,id,a){
  if(!can(s,id)||!a||typeof a!=='object'||Array.isArray(a))return false
  if(s.result){
   if(a.kind!=='deal')return false
   deal(s,s.result.winner?other(s.result.winner):s.first)
   return true
  }
  const foe=other(id),hand=s.hands[id]
  if(a.kind==='out'){
   if(!canGoOut(s,id))return false
   if(s.score[id]<66)finish(s,foe,'early')
   else finish(s,id,s.pending!==null?'meld':'out')
   return true
  }
  if(a.kind==='claim')return claim(s,id)
  if(a.kind==='draw'){
   if(!s.drawing||!open(s)||!leading(s))return false
   s.outWindow=null
   hand.push(s.stock.pop())
   s.hands[foe].push(s.stock.pop())
   s.drawing=false
   return true
  }
  if(a.kind==='swap'){
   if(!canSwap(s,id))return false
   s.outWindow=null
   const i=hand.indexOf(s.trump*6)
   ;[hand[i],s.stock[0]]=[s.stock[0],hand[i]]
   s.swap={id,card:hand[i]}
   if(s.offer){s.closed.face=s.stock[0];s.offer=false;s.turn=foe}
   return true
  }
  if(s.offer){
   if(a.kind!=='pass')return false
   s.offer=false;s.turn=foe
   return true
  }
  if(a.kind==='meld'){
   if(!pairs(s,id).includes(a.suit))return false
   s.melds[id].push(a.suit)
   s.pending=a.suit
   if(s.tricks[id])s.score[id]+=bonus(s,a.suit)
   if(s.goOut==='declare')s.outWindow=id
   else if(s.score[id]>=66)finish(s,id,'meld')
   return true
  }
  if(a.kind==='close'){
   if(!leading(s)||!open(s))return false
   s.drawing=false
   s.outWindow=null
   s.closed={id,penalty:s.tricks[foe]?2:3,face:s.stock[0]}
   // Give both possible hands the same prompt so the closer cannot infer the nine.
   if(rank(s.stock[0])!==0){s.offer=true;s.turn=foe}
   return true
  }
  if(a.kind!=='play'||!legal(s,id).includes(a.card))return false
  s.outWindow=null
  const c=a.card
  hand.splice(hand.indexOf(c),1)
  if(s.lead===null){
   s.pending=null;s.lead=c;s.turn=foe
   return true
  }
  const winner=beats(c,s.lead,s.trump)?id:foe
  if(!open(s)&&suit(c)!==suit(s.lead)){
   // Under compulsory follow, an off-suit reply proves a void for the rest
   // of the deal. A non-trump discard also proves the absence of trumps.
   s.voids??={p0:0,p1:0}
   s.voids[id]|=0x3f<<(6*suit(s.lead))
   if(suit(c)!==s.trump)s.voids[id]|=0x3f<<(6*s.trump)
  }
  const lastBonus=!hand.length&&!s.closed?10:0
  const gained=value(s.lead)+value(c)+lastBonus
  s.last={cards:[s.lead,c],leader:foe,winner,gained,lastBonus}
  s.played=(s.played||0)|mask(s.last.cards)
  s.score[winner]+=gained
  s.tricks[winner]++
  if(s.tricks[winner]===1)for(const k of s.melds[winner])s.score[winner]+=bonus(s,k)
  s.lead=null;s.turn=winner
  if(s.goOut==='declare'&&hand.length)s.outWindow=winner
  if(s.score[winner]>=66&&(s.goOut!=='declare'||!hand.length))finish(s,winner,'out')
  else if(!hand.length){
   if(s.closed)finish(s,other(s.closed.id),'failed')
   else finish(s,s.score.p0===s.score.p1?null:s.score.p0>s.score.p1?'p0':'p1','last')
  }else if(open(s))s.drawing=true
  return true
 }
 function view(s,id){
  return {turn:s.turn,number:s.number,target:s.target,trump:s.trump,lead:s.lead,last:s.lead===null?s.last:null,
   goOut:s.goOut??'auto',canGoOut:canGoOut(s,id),drawing:!!s.drawing,claimCount:guaranteedLead(s,id)!==null?s.hands[id].length:0,
   face:s.stock.length?s.stock[0]:null,stockCount:s.stock.length,closed:s.closed?.id||null,
   canClose:can(s,id)&&leading(s)&&open(s),canSwap:canSwap(s,id),pairs:pairs(s,id),
   hand:s.hands[id].slice().sort((a,b)=>a-b),legal:legal(s,id),pending:s.pending,
   offer:s.offer,swap:s.swap,match:s.match,score:s.score,tricks:s.tricks,melds:s.melds,result:s.result,done:s.done}
 }
 function bot(s,id,players=[]){
  if(!can(s,id))return null
  if(s.result)return {kind:'deal'}
  if(canGoOut(s,id)&&s.score[id]>=66)return {kind:'out'}
  if(s.drawing){
   const hard=players.find(p=>p.id===id)?.botLevel==='hard'
   if(hard&&s.stock.length===2){
    const ace=s.trump*6+5
    let secured=s.score[id]
    for(let c=ace;suit(c)===s.trump&&s.hands[id].includes(c);c--)secured+=value(c)
    if(secured>=66)return {kind:'close'}
   }
   return {kind:'draw'}
  }
  if(canSwap(s,id))return {kind:'swap'}
  if(s.offer)return {kind:'pass'}
  const {botLevel:level,botStyle:style}=players.find(p=>p.id===id)||{}
  const careful=style==='careful',bold=style==='bold'
  const options=pairs(s,id)
  if(options.length)return {kind:'meld',suit:options.includes(s.trump)?s.trump:options[0]}
  const cards=legal(s,id)
  if(level!=='easy'){
   const assured=guaranteedLead(s,id)
   if(assured!==null)return {kind:'play',card:assured}
  }
  const trump=c=>suit(c)===s.trump
  const cost=c=>{
   const pair=open(s)&&[2,3].includes(rank(c))&&s.hands[id].includes(suit(c)*6+(rank(c)===2?3:2))
   return value(c)+(trump(c)?(careful?14:bold?5:8):0)+(pair&&level==='hard'?bonus(s,suit(c)):0)
  }
  const cheapest=xs=>xs.reduce((a,b)=>cost(a)<=cost(b)?a:b)
  if(level==='easy')return {kind:'play',card:careful?cheapest(cards):bold?cards.reduce((a,b)=>value(a)>value(b)?a:b):cards[0]}
  if(s.lead!==null){
   const good=cards.filter(c=>beats(c,s.lead,s.trump))
   if(level==='hard'&&good.length){
    const pending=s.tricks[id]?0:s.melds[id].reduce((sum,k)=>sum+bonus(s,k),0)
    const finishers=good.filter(c=>s.score[id]+pending+value(s.lead)+value(c)>=66)
    if(finishers.length)return {kind:'play',card:cheapest(finishers)}
   }
   if(careful&&open(s)&&value(s.lead)<=2&&good.every(trump)&&s.score[other(id)]<50)return {kind:'play',card:cheapest(cards)}
   return {kind:'play',card:cheapest(good.length?good:cards)}
  }
  const ace=s.trump*6+5
  if(open(s)&&s.tricks[id]&&cards.includes(ace)){
   // The top consecutive trumps are guaranteed tricks even if the other
   // player has only zero-point cards to follow with.
   let secured=value(ace)
   if(level==='hard')for(let c=ace-1;trump(c)&&cards.includes(c);c--)secured+=value(c)
   if(s.score[id]+secured>=66||bold&&s.score[id]>=50&&cards.filter(trump).length>1)return {kind:'close'}
  }
  if(cards.includes(ace)&&(!careful||!open(s)||s.score[id]>=55))return {kind:'play',card:ace}
  if(bold||level==='hard'&&!open(s)){
   const best=cards.reduce((a,b)=>rank(a)+(trump(a)?6:0)>=rank(b)+(trump(b)?6:0)?a:b)
   return {kind:'play',card:best}
  }
  return {kind:'play',card:cheapest(cards)}
 }

 function rulesText(t,target,mode){
  return [
   t('Наберите 66 за раздачу. В колоде 24 карты. От старшей к младшей — A (11), 10 (10), K (4), Q (3), J (2), 9 (0). Козырь сильнее любой другой масти. Из двух разных некозырных мастей выигрывает первая карта.','Reach 66 in a deal. The 24 cards rank A (11), 10 (10), K (4), Q (3), J (2), 9 (0). Trumps beat other suits. With two different non-trumps the lead wins.'),
   t('Пока колода открыта, отвечайте любой картой. Победитель взятки может закрыть колоду до добора или добрать первым и ходить снова. Перед ходом после взятки можно обменять козырную девятку на открытый козырь.','While the stock is open, play any card. The trick winner may close before drawing or draw first and lead again. After winning a trick, exchange the trump nine for the exposed trump before leading.'),
   t('До первого хода во взятке объявите короля и даму одной масти и сыграйте одного из них. Козырный марьяж даёт 40, другой — 20. Без взяток премия ждёт первой взятки. Объявления доступны только при открытой колоде.','Before leading with an open stock, declare the king and queen of one suit and play one. A trump pair scores 40, others score 20. These bonuses count only once you take a trick.'),
   t('Если колода закрыта или закончилась, отвечайте в масть, по возможности старшей картой. Нет масти — играйте козырь, нет и его — любую карту. За последнюю взятку при пустой колоде даётся ещё 10.','If the stock is closed or empty, follow suit and beat the lead when possible. Otherwise trump if void, or play any card if you cannot. The last trick with an empty stock scores 10 extra.'),
   t('Перед ходом можно закрыть колоду. Соперник ещё может обменять девятку. Если закрывший не достигнет 66, сопернику достанется 2 очка или 3, если при закрытии у него не было взяток. Если он сам первым набрал 66, получает 2.','Close before leading. Your opponent may still exchange the nine. Failing to reach 66 gives the opponent 2 match points, or 3 if they had no tricks at closing. If they reach 66 first, they get 2.'),
   mode==='declare'?t('После взятки или марьяжа нажмите «Объявить 66» до следующего действия. Преждевременный выход даёт сопернику 2 очка матча. При сборе всех оставшихся взяток выход автоматический.','Immediately after winning a trick or declaring a marriage, call 66 before taking another action. An early call gives your opponent 2 match points. Claiming all remaining tricks includes the call.'):
   t('Когда колода закрыта или закончилась и все оставшиеся взятки гарантированы, их можно забрать одной кнопкой или сыграть вручную. Раздача завершится автоматически при 66 очках.','With a closed or empty stock, claim all guaranteed remaining tricks or continue manually. The deal ends automatically at 66 points.'),
   t('Победа в раздаче приносит 1 очко матча. Если у соперника меньше 33, получите 2, если нет взяток — 3. Следующую раздачу начинает проигравший. При ничьей первым ходит тот же игрок. Цель матча — ','A won deal earns 1 match point, 2 if the opponent has under 33, or 3 if they took no tricks. The loser leads the next deal. After a draw, the same player leads. Match target · ')+target+'.'
  ]
 }
 function render(v,u){
  const {t,id,esc:e,icon,players,data}=u
  const name=k=>e(players.find(p=>p.id===k).name)
  const hints=u.hints!==false,reject=u.reject||(()=>'disabled')
  const mine=v.turn===id,ready=mine&&!v.result&&!v.offer&&!v.drawing
  const sym=c=>ranks[rank(c)]+suits[suit(c)]
  const cmd=(a,label,style='',error='')=>'<button type="button" class="btn '+(hints?style:'')+'" '+(error?reject(error):data(a))+'>'+label+'</button>'
  const invalid=()=>{
   if(v.offer)return t('Закрытие колоды ещё не подтверждено.','Closing the stock has not been confirmed.')
   if(v.pending!==null)return t('После объявления нужно сыграть короля или даму этой масти.','Lead the king or queen of the declared suit.')
   if(v.hand.some(c=>suit(c)===suit(v.lead)))return t('Нужно ответить в масть и перебить, если возможно.','Follow suit and beat the lead if you can.')
   return t('В руке нет нужной масти, поэтому нужно сыграть козырь.','When you cannot follow suit, you must play a trump if possible.')
  }
  const card=(c,owned=false)=>{
   const available=owned&&v.legal.includes(c)
   const playable=available||owned&&ready&&!hints
   const attrs=playable?' type="button" data-mcard="'+c+'" '+(available?data({kind:'play',card:c}):reject(invalid())):''
   const label=sym(c)
   const tag=playable?'button':'span'
   return '<'+tag+attrs+' class="cl-card'+(suit(c)%2?' red':'')+(hints&&owned&&ready?(available?' cl-play':' cl-blocked'):'')+'" aria-label="'+
    label+' · '+t('Очки','Points')+' '+value(c)+'">'+(window.PlaySurface?.face(ranks[rank(c)],suit(c))||label)+'</'+tag+'>'
  }
  // Both hands are even between tricks. The player leading has one fewer card until the reply.
  const count=k=>v.hand.length+(v.lead===null||k===id?0:v.turn===k?1:-1)
  const action=v.offer||v.drawing?t('Решает','Deciding'):v.lead===null?t('Ходит','Leading'):t('Отвечает','Responding')
  const seats=players.map(({id:k})=>{
   const detail=!v.result&&k===v.turn?action:''
   return {id:k,count:count(k),detail,badge:!!detail}
  })
  let status=v.result?(v.result.winner?name(v.result.winner)+' · +'+v.result.award:t('Ничья','Draw')):
   mine?(v.lead===null?t('Ваш ход','Your lead'):t('Ваш ответ','Your reply')):action+' · '+name(v.turn)
  const last=v.last?'<div class="mr-last"><span>'+t('Взятка','Last trick')+' · '+sym(v.last.cards[0])+'  '+sym(v.last.cards[1])+'</span><b>'+name(v.last.winner)+' +'+v.last.gained+'</b></div>':
   v.result?'':'<div class="mr-last" aria-hidden="true"></div>'
  const trump='<div class="mr-stack mr-trump">'+(v.face!==null&&(!v.closed||v.offer)?card(v.face):'<span class="mr-blank">'+suits[v.trump]+'</span>')+
   '<span>'+t('Козырь','Trump')+' '+suits[v.trump]+'</span></div>'
  const pile='<div class="mr-stack"><span class="cl-card '+(v.stockCount?'cl-back':'mr-blank')+'">'+icon(v.closed?'lock':'cards')+'</span><span>'+
   (v.closed?t('Закрыта','Closed'):t('Колода · ','Deck · ')+v.stockCount)+'</span></div>'
  const lead='<div class="mr-stack">'+(v.lead===null?'<span class="mr-blank">'+icon('cards')+'</span>':card(v.lead))+
   '<span>'+(v.lead===null?t('Первая карта','Lead card'):t('На столе','In play'))+'</span></div>'
  const final=v.result&&(v.done?t('Победитель матча','Match winner'):v.result.winner?t('Раздача выиграна','Deal won'):t('Новая сдача','Deal tied'))
  const reason=v.result&&({
   early:t('До 66 не хватило очков. Сопернику начислено 2 очка матча.','Early call below 66. The opponent gains 2 match points.'),
   failed:t('Закрывший колоду не набрал 66.','The closer fell short of 66.'),
   out:v.last?.lastBonus?t('Последняя взятка принесла ещё 10 очков.','The last trick added 10 points.'):t('Набрано 66 очков или больше.','Reached at least 66 points.'),
   last:t('Последняя взятка принесла ещё 10 очков.','The last trick added 10 points.'),
   meld:t('Объявление марьяжа принесло победу.','A marriage won this deal.')
  })[v.result.reason]
  const center='<div class="cl-center">'+(v.result?'<div class="mr-final"><strong>'+final+(v.result.winner?' · '+name(v.result.winner):'')+'</strong><span>'+reason+'</span></div>':
    '<div class="mr-spread">'+pile+trump+lead+'</div>')+last+'</div>'
  const special=v.closed&&!v.offer?t('Колоду закрыл игрок ','Stock closed by ')+name(v.closed):
   !v.stockCount?t('Колода закончилась.','Stock empty.'):''
  const swap=v.swap?name(v.swap.id)+t(' обменял девятку на ',' exchanged the nine for ')+sym(v.swap.card):''
  const meta=[t('Раздача ','Deal ')+v.number,special,swap].filter(Boolean).map(s=>'<span>'+s+'</span>').join('')
  const scores=PlaySurface.scores(u,[t('Взятки','Tricks'),t('Очки','Points'),t('Матч','Match')],k=>({
   values:[v.tricks[k],v.score[k]+'/66',v.match[k]+'/'+v.target],
   notes:v.melds[k].map(m=>suits[m]+' +'+bonus(v,m)+(v.tricks[k]?'':t(' после взятки',' after a trick')))
  }))
  const mat=u.table?u.table({turn:v.result?null:v.turn,seats,center,meta}):'<section class="cl-mat">'+meta+center+'</section>'
  let buttons='',declare=''
  const swapAction=()=>cmd({kind:'swap'},t('Обменять 9','Exchange 9')+suits[v.trump]+' → '+sym(v.face),'',
    v.canSwap?'':t('В руке нет козырной девятки.','You do not have the trump nine.'))
  if(v.result){
   if(!v.done)buttons=mine?cmd({kind:'deal'},t('Следующая раздача','Next deal'),'primary'):''
  }else if(v.drawing){
   if(mine){
    status=t('Ваша взятка','You won the trick')
    buttons=cmd({kind:'draw'},t('Добрать карты','Draw cards'),'primary')+
     cmd({kind:'close'},t('Закрыть колоду','Close stock'))
   }
  }else if(v.offer){
   if(mine){
    status=t('Соперник закрыл колоду','Your opponent closed the stock')
    buttons=(v.canSwap||!hints?swapAction():'')+
     cmd({kind:'pass'},hints&&v.canSwap?t('Оставить девятку','Keep nine'):t('Продолжить','Continue'))
   }else status=t('Колода закрыта. Ждём соперника','Stock closed. Waiting for your opponent')
  }else{
   if(v.pending!==null)status+=t(' · Марьяж ',' · Marriage ')+suits[v.pending]+' +'+bonus(v,v.pending)+
     (mine&&hints?t(' · Сыграйте короля или даму',' · Lead the king or queen'):'')
   else if(mine&&hints&&v.lead!==null){
    if(v.stockCount&&!v.closed)status+=t(' · Любая карта',' · Any card')
    else if(v.hand.some(c=>suit(c)===suit(v.lead)))status+=t(' · Играйте в масть',' · Follow suit')
    else if(v.hand.some(c=>suit(c)===v.trump))status+=t(' · Сыграйте козырь',' · Play a trump')
   }
   if(hints)buttons=v.pairs.map(k=>cmd({kind:'meld',suit:k},t('Объявить ','Declare ')+suits[k]+' · +'+bonus(v,k),'primary')).join('')
   else if(v.canClose&&v.pending===null&&v.pairs.length){
    declare='<details name="mr-option" class="mr-declare panel"><summary>'+icon('crown')+t('Объявить марьяж','Declare a marriage')+'</summary><div class="cl-rows">'+
      suits.map((symbol,k)=>cmd({kind:'meld',suit:k},'<i class="cl-suit'+(k%2?' red':'')+'">'+symbol+'</i> +'+bonus(v,k),'',
        v.pairs.includes(k)?'':t('Для марьяжа нужны король и дама этой масти.','A marriage requires the king and queen of this suit.'))).join('')+'</div></details>'
   }
   if(v.canSwap||!hints&&v.canClose&&v.pending===null&&v.tricks[id])buttons+=swapAction()
   if(v.claimCount){
    status=t('Все оставшиеся взятки ваши','You can win every remaining trick')
    buttons=cmd({kind:'claim'},t('Забрать все взятки','Claim all tricks')+' · '+v.claimCount,'primary')
   }
  }
  const hand=v.result?'':'<div class="cl-pocket"><div class="mr-hand" role="group" aria-label="'+t('Мои карты','My hand')+'">'+v.hand.map(c=>card(c,true)).join('')+'</div></div>'
  const close=v.canClose&&!v.drawing?'<details name="mr-option" class="mr-close panel"><summary>'+icon('lock')+t('Закрыть колоду','Close stock')+'</summary><div class="stack"><p>'+
   t('Больше брать карты нельзя. Если не наберёте 66, соперник получит ','No more draws. If you fall short of 66 your opponent scores ')+(v.tricks[other(id)]?2:3)+t(' очка.',' points.')+'</p>'+
   cmd({kind:'close'},t('Подтвердить закрытие','Confirm close'),'primary')+'</div></details>':''
  if(v.canGoOut)buttons+=cmd({kind:'out'},t('Объявить 66','Call 66'),v.score[id]>=66?'primary':'')
  const rules=rulesText(t,v.target,v.goOut)
  const label=!buttons&&!declare&&hand?'<h3 class="pt-hand-label">'+icon('cards')+t('Мои карты','My hand')+'</h3>':''
  const actions=label+buttons+declare+close
  return '<section class="mr-game cl-game">'+mat+'<div class="cl-head"><strong role="status">'+status+'</strong>'+
    (actions?'<div class="mr-actions cl-options">'+actions+'</div>':'')+'</div>'+hand+scores+
    '<details class="panel" data-draft="mr-rules"><summary>'+icon('book')+t('Правила и подсчёт очков','Rules and scoring')+'</summary><div class="stack">'+rules.map(par=>'<p>'+par+'</p>').join('')+'</div></details></section>'
 }
 window.Marriage={init,act,view,can,bot,render,rulesText}
})()
