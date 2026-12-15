'use strict'
// Contract Rummy. Physical card ids stay distinct even for identical faces.
;(()=>{
 const contracts=[
  ['S3','S3'],['S3','R4'],['S3','S3','R4'],['S3','S3','S3'],['S3','S3','R5'],
  ['R4','R4','R4'],['S3','R7'],['S3','S3','S3','R5'],['S3','R10'],['R5','R5','R5']
 ]
 function label(contract,t){
  const n=contract.filter(k=>k==='S3').length,runs=contract.filter(k=>k[0]==='R')
  const set=['',t('Тройка','Set of 3'),t('2 тройки','2 sets of 3'),t('3 тройки','3 sets of 3')][n]
  const run=runs.length===3?t('3 ряда по ','3 runs of '):n?t('ряд из ','run of '):t('Ряд из ','Run of ')
  return [set,runs.length?run+runs[0].slice(1):''].filter(Boolean).join(' + ')
 }
 const options={rummyAce:['high','either'],rummyJokers:['one','natural'],rummyBuy:[1,2]}
 const valid=n=>!!n&&typeof n==='object'&&!Array.isArray(n)&&
  Object.entries(options).every(([k,values])=>n[k]===undefined||values.includes(n[k]))
 const size=code=>Number(code.slice(1))
 const need=contract=>contract.reduce((sum,code)=>sum+size(code),0)
 const isCard=c=>Number.isInteger(c)&&c>=0&&c<108
 const cardsOK=cards=>Array.isArray(cards)&&cards.length<=31&&new Set(cards).size===cards.length&&
  !cards.includes(undefined)&&cards.every(isCard)
 const joker=c=>c>=104
 const rank=c=>joker(c)?15:c%13+2
 const suit=c=>joker(c)?-1:Math.floor(c%52/13)
 const points=c=>joker(c)?15:rank(c)===14?11:Math.min(rank(c),10)
 const countPoints=cards=>cards.reduce((sum,c)=>sum+points(c),0)
 const wild=rules=>rules.rummyJokers!=='natural'
 const range=(n,first=0)=>Array.from({length:n},(_,i)=>i+first)
 const faces=(start,length,s)=>range(length,start).map(r=>s*13+(r===1?12:r-2))
 // A window can start at 1 for A234 or end at 14 for JQKA, never wrap K-A-2.
 const runs={}
 function windows(length,rules){
  const first=rules.rummyAce==='either'?1:2,key=first+'-'+length
  return runs[key]??=range(4).flatMap(s=>range(16-first-length,first).reverse().map(start=>faces(start,length,s)))
 }

 // Assign runs before sets (a set can choose among all copies of a rank).
 // Search windows, not permutations of physical cards. For each face the two
 // copies are interchangeable. Repeated groups only need nondecreasing window
 // indices. Even a complete run can donate a card to a later group via a joker.
 function group(cards,contract,rules={},requiredCard=null){
  if(!cardsOK(cards)||!Array.isArray(contract)||contract.length>4||
   !contracts.some(list=>list.length===contract.length&&list.every((x,i)=>x===contract[i]))||
   cards.length<need(contract)||requiredCard!==null&&!cards.includes(requiredCard))return null
  const slots=contract.map((code,i)=>({code,i})).reverse(),out=[]
  const pool=requiredCard===null?cards:[requiredCard,...cards.filter(c=>c!==requiredCard)]
  function search(left,index,from){
   if(index===slots.length)return requiredCard===null||!left.includes(requiredCard)
   const {code,i}=slots[index],last=index+1===slots.length
   const j=wild(rules)?left.find(joker):undefined
   function attempt(chosen,k){
    out[i]=chosen
    return search(left.filter(c=>!chosen.includes(c)),index+1,slots[index+1]?.code===code?k:0)
   }
   if(code==='S3'){
    for(let k=Math.max(from,2);k<=14;k++){
     const same=left.filter(c=>rank(c)===k)
     if(same.length>=3&&attempt(same.slice(0,3),k))return true
     if(same.length>=2&&j!==undefined&&attempt([same[0],same[1],j],k))return true
    }
   }else{
    const byFace=[]
    for(const c of left)if(!joker(c))byFace[c%52]??=c
    const patterns=windows(size(code),rules)
    for(let k=from;k<patterns.length;k++){
     const run=patterns[k].map(face=>byFace[face]),gap=run.indexOf(undefined)
     if(gap<0&&attempt(run,k))return true
     if(j===undefined)continue
     if(gap>=0){
      if(run.indexOf(undefined,gap+1)!==-1)continue
      run[gap]=j
      if(attempt(run,k))return true
     }else if(!last||j===requiredCard){
      for(let m=0;m<run.length;m++){
       const sub=run.slice()
       sub[m]=j
       if(attempt(sub,k))return true
      }
     }
    }
   }
   return false
  }
  return search(pool,0,0)?out:null
 }

 // A laid joker keeps its slot. An extension can only add to an end of a run.
 function matches(type,cards,rules){
  if(!cardsOK(cards)||cards.filter(joker).length>(wild(rules)?1:0))return false
  if(type==='S')return cards.length>=3&&new Set(cards.filter(c=>!joker(c)).map(rank)).size===1
  if(type!=='R'||cards.length<4||cards.length>13)return false
  return windows(cards.length,rules).some(row=>row.every((face,i)=>joker(cards[i])||cards[i]%52===face))
 }
 function extend(meld,card,rules={}){
  if(!meld||!isCard(card)||!matches(meld.type,meld.cards,rules))return null
  const cards=[...meld.cards,card]
  if(matches(meld.type,cards,rules))return {...meld,cards}
  if(meld.type==='R'){
   cards.unshift(cards.pop())
   if(matches('R',cards,rules))return {...meld,cards}
  }
  return null
 }
 function opening(s,id,a){
  const hand=s.hands[id],contract=s.contract,n=need(contract)
  if(s.opened[id]||hand.length<=n)return null
  if(a.groups!==undefined){
   if(a.cards!==undefined||!Array.isArray(a.groups)||a.groups.length!==contract.length||
    !contract.every((code,i)=>a.groups[i]?.length===size(code)&&matches(code[0],a.groups[i],s.rules)))return null
  }else if(a.cards?.length!==n)return null
  const cards=a.groups?.flat()??a.cards
  if(!cardsOK(cards)||!cards.every(c=>hand.includes(c))||hand.length===n+1&&s.taken!==null&&!cards.includes(s.taken))return null
  const groups=a.groups??group(cards,contract,s.rules)
  return groups?.map((row,i)=>({id,type:contract[i][0],cards:row.slice()}))??null
 }

 const maxTurns=324,maxRecycles=2
 const bySeat=(order,fn)=>Object.fromEntries(order.map(id=>[id,fn(id)]))
 const next=(s,id)=>s.order[(s.order.indexOf(id)+1)%s.order.length]
 const handSize=round=>round===10?15:11
 const buyLimit=round=>round===10?5:3
 const top=s=>s.discard.at(-1)??null
 function shuffled(cards){
  for(let i=cards.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[cards[i],cards[j]]=[cards[j],cards[i]]
  }
  return cards
 }
 function deal(s){
  // Only a successful exit advances the contract and rotates the dealer.
  const round=s.history.length+1,dealer=s.order[(round-1)%s.order.length],active=next(s,dealer)
  const stock=shuffled(range(108)),hands=bySeat(s.order,()=>[])
  let id=active
  for(let i=0;i<handSize(round)*s.order.length;i++){
   hands[id].push(stock.pop())
   id=next(s,id)
  }
  Object.assign(s,{round,dealer,active,turn:active,contract:contracts[round-1].slice(),phase:'draw',
   stock,hands,discard:[stock.pop()],discarder:null,taken:null,queue:[],melds:[],turns:0,recycles:0,
   buyLimit:buyLimit(round),buys:bySeat(s.order,()=>0),opened:bySeat(s.order,()=>false),result:null})
 }
 function init(players,n={}){
  if(!Array.isArray(players)||players.length<2||players.length>4)throw Error('Contract Rummy needs 2–4 seats')
  const order=Array.from(players,p=>p?.id)
  if(new Set(order).size!==order.length||order.some(id=>typeof id!=='string'||!id))throw Error('Invalid seats')
  if(!valid(n))throw Error('Invalid Contract Rummy rules')
  const rules=Object.fromEntries(Object.entries(options).map(([k,values])=>[k,n[k]??values[0]]))
  const s={order,rules,round:0,total:bySeat(order,()=>0),history:[],winners:[],done:false}
  deal(s)
  return s
 }
 function settle(s,winner,hostId){
  const delta=bySeat(s.order,id=>winner===null?0:countPoints(s.hands[id]))
  s.result={round:s.round,winner,delta}
  s.phase='result'
  s.turn=hostId
  if(winner===null)return
  for(const id of s.order)s.total[id]+=delta[id]
  s.history.push(s.result)
  if(s.round===contracts.length){
   s.done=true
   const low=Math.min(...Object.values(s.total))
   s.winners=s.order.filter(id=>s.total[id]===low)
  }
 }
 // Never shuffle a visible upcard into the stock. During a purchase the
 // upcard is already in the buyer's hand, so all buried cards can be used.
 function recycle(s,keep){
  if(s.recycles>=maxRecycles||s.discard.length<=keep)return false
  s.stock=shuffled(s.discard.splice(0,s.discard.length-keep))
  s.recycles++
  return true
 }
 function eligible(s,id){
  const available=s.stock.length+(s.recycles<maxRecycles?s.discard.length-1:0)
  return s.discard.length>0&&available>=s.rules.rummyBuy+1&&id!==s.discarder&&
   !s.opened[id]&&s.buys[id]<s.buyLimit
 }
 const can=(s,id,hostId=s.turn)=>!s.done&&s.order.includes(id)&&id===(s.phase==='result'?hostId:s.turn)
 const canBuy=(s,id)=>can(s,id)&&eligible(s,id)&&(s.phase==='buy'||s.phase==='draw'&&s.order.length===2)
 function startPlay(s,taken=null){
  s.turn=s.active
  s.phase='play'
  s.taken=taken
  s.queue=[]
 }
 function drawStock(s,buyer=null){
  const bought=buyer!==null?s.discard.pop():null
  if(buyer!==null){
   s.discarder=null
   s.hands[buyer].push(bought)
   s.buys[buyer]++
   for(let i=0;i<s.rules.rummyBuy;i++){
    if(!s.stock.length)recycle(s,0)
    s.hands[buyer].push(s.stock.pop())
   }
  }
  if(!s.stock.length)recycle(s,0)
  s.hands[s.active].push(s.stock.pop())
  startPlay(s,buyer===s.active?bought:null)
 }
 function buyers(s){
  const queue=[]
  for(let id=next(s,s.active);id!==s.active;id=next(s,id))if(eligible(s,id))queue.push(id)
  return queue
 }
 function discard(s,id,card,hostId){
  const hand=s.hands[id]
  hand.splice(hand.indexOf(card),1)
  s.discard.push(card)
  s.discarder=id
  s.taken=null
  s.turns++
  if(!hand.length)return settle(s,id,hostId)
  // Limit an otherwise endless exchange of discards, or a stock with no
  // legal finish left. A blocked deal is replayed without recording a score.
  if(s.turns>=maxTurns||!s.stock.length&&!recycle(s,1))return settle(s,null,hostId)
  s.active=s.turn=next(s,id)
  s.phase='draw'
 }
 function apply(s,id,a,players,node,hostId=s.order[0]){
  if(!can(s,id,hostId)||!a||typeof a!=='object'||Array.isArray(a))return false
  const hand=s.hands[id]
  if(s.phase==='result'){
   if(a.kind!=='next')return false
   deal(s)
  }else if(a.kind==='buy'&&canBuy(s,id))drawStock(s,id)
  else if(s.phase==='buy'){
   if(a.kind!=='pass')return false
   s.queue.shift()
   if(s.queue.length)s.turn=s.queue[0]
   else drawStock(s)
  }else if(s.phase==='draw'){
   if(a.kind==='take'&&s.discard.length){
    const card=s.discard.pop()
    hand.push(card)
    s.discarder=null
    startPlay(s,card)
   }else if(a.kind==='stock'){
    s.queue=buyers(s)
    if(s.queue.length){
     s.phase='buy'
     s.turn=s.queue[0]
    }else drawStock(s)
   }else return false
  }else if(s.phase==='play'){
   if(a.kind==='open'){
    const melds=opening(s,id,a)
    if(!melds)return false
    const used=melds.flatMap(m=>m.cards)
    s.hands[id]=hand.filter(c=>!used.includes(c))
    s.melds.push(...melds)
    s.opened[id]=true
   }else if(!isCard(a.card)||!hand.includes(a.card))return false
   else if(a.kind==='extend'){
    if(!s.opened[id]||!Number.isInteger(a.meld)||hand.length<2||
     hand.length===2&&s.taken!==null&&a.card!==s.taken)return false
    const meld=extend(s.melds[a.meld],a.card,s.rules)
    if(!meld)return false
    hand.splice(hand.indexOf(a.card),1)
    s.melds[a.meld]=meld
   }else if(a.kind==='discard'&&a.card!==s.taken)discard(s,id,a.card,hostId)
   else return false
   if(!s.hands[id].includes(s.taken))s.taken=null
  }else return false
  return true
 }
 function view(s,id){
  const {round,dealer,turn,active,phase,buyLimit,rules,opened,buys,total,turns,recycles,done}=s
  const copyResult=row=>({...row,delta:{...row.delta}})
  const history=s.history.map(copyResult)
  return {round,dealer,turn,active,phase,buyLimit,rules:{...rules},turns,recycles,done,contract:s.contract.slice(),
   top:top(s),stock:s.stock.length,discard:s.discard.length,hand:s.order.includes(id)?s.hands[id].slice():[],
   canBuy:canBuy(s,id),taken:id===s.turn?s.taken:null,opened:{...opened},buys:{...buys},total:{...total},
   seats:s.order.map(k=>({id:k,count:s.hands[k].length,opened:opened[k],buys:buys[k],total:total[k]})),
   melds:s.melds.map(m=>({...m,cards:m.cards.slice()})),
   history,result:s.result?copyResult(s.result):null,winners:s.winners.slice()}
 }

 // Check a restored table before using any hidden data. Each physical card
 // belongs to exactly one zone. Scores must reconcile with the round ledger.
 function validState(s,players,n=s?.rules){
  const list=(a,b)=>Array.isArray(a)&&a.length===b.length&&b.every((v,i)=>a[i]===v)
  const exact=(obj,keys)=>!!obj&&typeof obj==='object'&&!Array.isArray(obj)&&
   Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k))
  const integer=(value,max)=>Number.isInteger(value)&&value>=0&&value<=max
  if(!s||!Array.isArray(players)||players.length<2||players.length>4||
   !valid(n)||!exact(s.rules,Object.keys(options))||
   !Object.entries(options).every(([key,values])=>s.rules[key]===(n[key]??values[0])))return false
  const {order,round,phase,turn,active,dealer,turns}=s,result=phase==='result'
  const scored=result&&s.result?.winner!==null
  if(!list(order,Array.from(players,p=>p?.id))||order.some(id=>typeof id!=='string'||!id)||
   new Set(order).size!==order.length||!integer(round,10)||round===0||
   !list(s.contract,contracts[round-1])||s.buyLimit!==buyLimit(round)||
   !['draw','buy','play','result'].includes(phase)||!order.includes(turn)||
   dealer!==order[(round-1)%order.length]||!integer(turns,maxTurns-(result?0:1))||
   active!==order[(round+turns-(result?1:0))%order.length]||!integer(s.recycles,maxRecycles)||
   ![s.hands,s.opened,s.buys,s.total].every(obj=>exact(obj,order)))return false
  if(!Array.isArray(s.melds)||s.melds.length>order.length*s.contract.length||
   !Array.isArray(s.stock)||s.stock.length>108||!Array.isArray(s.discard)||s.discard.length>108||
   !Array.isArray(s.queue)||s.queue.length>=order.length)return false
  for(const m of s.melds)if(!exact(m,['id','type','cards'])||!order.includes(m.id)||!matches(m.type,m.cards,s.rules))return false
  const cards=[...s.stock,...s.discard,...s.melds.flatMap(m=>m.cards)]
  for(const id of order){
   const hand=s.hands[id],buys=s.buys[id],opened=s.opened[id]
   if(!cardsOK(hand)||!integer(buys,s.buyLimit)||typeof opened!=='boolean')return false
   const count=handSize(round)+buys*(1+s.rules.rummyBuy)+(phase==='play'&&id===active?1:0)
   const rows=s.melds.filter(m=>m.id===id)
   if(opened){
    if(hand.length>count-need(s.contract)||rows.length!==s.contract.length||
     !s.contract.every((code,i)=>rows[i].type===code[0]&&rows[i].cards.length>=size(code)))return false
   }else if(hand.length!==count||rows.length)return false
   if(!hand.length&&(!scored||id!==active))return false
   cards.push(...hand)
  }
  if(cards.length!==108||new Set(cards).size!==108||!cards.every(isCard))return false
  const prev=turns?order[(round+turns-1)%order.length]:null
  if(s.taken!==null&&(phase!=='play'||!s.hands[active].includes(s.taken)||s.hands[active].length<2||s.discarder!==null))return false
  if(phase==='play'){
   if(s.discarder!==null&&s.discarder!==prev)return false
  }else if(!s.discard.length||s.discarder!==prev||!result&&!s.stock.length)return false
  if(phase==='buy'){
   if(!s.queue.length||s.queue[0]!==turn||!list(s.queue,buyers(s).slice(-s.queue.length)))return false
  }else if(s.queue.length||!result&&turn!==active)return false
  if(!Array.isArray(s.history)||s.history.length!==round-(scored?0:1))return false
  const total=bySeat(order,()=>0)
  for(let i=0;i<s.history.length;i++){
   const row=s.history[i]
   if(!exact(row,['round','winner','delta'])||row.round!==i+1||
    !order.includes(row.winner)||!exact(row.delta,order))return false
   for(const id of order){
    const points=row.delta[id]
    if(!integer(points,450)||(points===0)!==(row.winner===id))return false
    total[id]+=points
   }
  }
  if(!order.every(id=>total[id]===s.total[id]))return false
  if(result){
   if(!turns||!exact(s.result,['round','winner','delta'])||!exact(s.result.delta,order)||s.result.round!==round)return false
   if(scored){
    const row=s.history.at(-1)
    if(s.result.winner!==active||row.winner!==active||
     !order.every(id=>s.result.delta[id]===row.delta[id]&&row.delta[id]===countPoints(s.hands[id])))return false
   }else{
    const exhausted=!s.stock.length&&(s.recycles===maxRecycles||s.discard.length===1)
    if(turns<maxTurns&&!exhausted||!order.every(id=>s.result.delta[id]===0))return false
   }
  }else if(s.result!==null)return false
  const low=Math.min(...Object.values(total))
  return s.done===(scored&&round===10)&&list(s.winners,s.done?order.filter(id=>total[id]===low):[])
 }

 // Keep the most complete parts of a contract. Try each initial run, then
 // fit other runs or sets to the remaining physical cards. This heuristic
 // only guides purchases and discards. Actual openings use the exact search.
 function plan(v,hand){
  const nSets=v.contract.filter(code=>code==='S3').length,nRuns=v.contract.length-nSets
  const patterns=nRuns?windows(size(v.contract.at(-1)),v.rules):[]
  const natural=hand.filter(c=>!joker(c)),jokers=wild(v.rules)?hand.filter(joker):[]
  const copies=[]
  for(const c of natural)(copies[c%52]??=[]).push(c)
  let best=null
  function match(row,used){
   const cards=[]
   for(const face of row){
    const c=copies[face]?.find(k=>!used.has(k))
    if(c!==undefined)cards.push(c)
   }
   return cards
  }
  function evaluate(first){
   const kept=new Set(),holes=[]
   let score=0
   function save(cards,n){
    const k=cards.length
    for(const c of cards)kept.add(c)
    score+=k*10+k*k/n
    if(k<n)holes.push(k/n)
   }
   for(let i=0;i<nRuns;i++){
    let run=[]
    if(i===0)run=match(first,kept)
    else for(const row of patterns){
     const choice=match(row,kept)
     if(choice.length>run.length)run=choice
    }
    save(run,first.length)
   }
   if(nSets){
    const sets=range(13).map(()=>[])
    for(const c of natural)if(!kept.has(c))sets[c%13].push(c)
    for(let i=0;i<nSets;i++){
     const set=sets.reduce((a,b)=>a.length>=b.length?a:b)
     save(set.splice(0,3),3)
    }
   }
   holes.sort((a,b)=>b-a)
   for(let i=0;i<Math.min(jokers.length,holes.length);i++){
    kept.add(jokers[i])
    score+=12+holes[i]
   }
   if(!best||score>best.score)best={kept,score}
  }
  if(nRuns)for(const row of patterns)evaluate(row)
  else evaluate(null)
  return best
 }
 function bot(s,id,players=[]){
  if(!can(s,id))return null
  const v=view(s,id),{hand,contract,top,taken,rules}=v,n=need(contract)
  const {botStyle:style,botLevel:level}=players.find(p=>p.id===id)||{}
  if(v.phase==='result')return {kind:'next'}
  const target=card=>v.melds.findIndex(m=>extend(m,card,rules))
  if(v.phase==='draw'||v.phase==='buy'){
   const offer=v.phase==='buy'
   if(v.opened[id])return {kind:target(top)>=0?'take':'stock'}
   if(v.canBuy&&hand.length<n)return {kind:'buy'}
   // Long contracts leave few playable ends. With a bigger penalty draw
   // or no wild cards, stop buying once the hand can hold the contract.
   const expensive=n>=10&&(rules.rummyBuy===2||!wild(rules))
   if(offer&&expensive)return {kind:'pass'}
   const withTop=[...hand,top]
   if(hand.length>=n&&group(withTop,contract,rules,hand.length===n?top:null))return {kind:offer?'buy':'take'}
   const gain=plan(v,withTop).score-plan(v,hand).score
   // A purchase grows the hand permanently. Be selective unless the current
   // contract would be impossible without it.
   const helpful=gain>=(style==='careful'?11:style==='bold'?8:10)
   const want=helpful||joker(top)&&wild(rules)
   if(offer)return {kind:want&&(hand.length<n+2||joker(top)||style==='bold'&&gain>11)?'buy':'pass'}
   if(v.canBuy&&!expensive&&hand.length<n+2&&want&&style!=='careful')return {kind:'buy'}
   return {kind:want&&hand.length>=n?'take':'stock'}
  }
  if(!v.opened[id]){
   const groups=hand.length>n&&group(hand,contract,rules,hand.length===n+1?taken:null)
   if(groups)return {kind:'open',groups}
  }else if(hand.length>1){
   for(const card of hand.slice().sort((a,b)=>joker(a)-joker(b)||points(b)-points(a))){
    if(hand.length===2&&taken!==null&&card!==taken)continue
    const meld=target(card)
    if(meld>=0)return {kind:'extend',meld,card}
   }
  }
  const playable=hand.filter(c=>c!==taken)
  const keep=v.opened[id]?new Set():plan(v,hand).kept
  const cost=c=>points(c)-(keep.has(c)?20:0)-(joker(c)&&wild(rules)?25:0)
  const card=level==='easy'?playable.find(c=>!keep.has(c))??playable[0]:
   playable.reduce((a,b)=>cost(a)>=cost(b)?a:b)
  return {kind:'discard',card}
 }

 window.ContractRummy={init,label,valid,validState,options,act:apply,apply,can,bot,view,contracts,rank,suit,points,
  group,extend,maxTurns,maxRecycles}
})()
