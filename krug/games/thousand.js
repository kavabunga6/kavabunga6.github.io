'use strict'
// Three-seat Thousand. Only the host sees the undealt talon and all three hands.
;(()=>{
 const ids=['p0','p1','p2'],suits=[0,1,2,3],prices={0:60,1:80,2:40,3:100,aces:200}
 const options={target:[1001,501],bidStep:[5,10],barrelDeals:[3,5,0],bolts:[3,0],writeOff:[1,0],reset555:[1,0],mustBeat:[0,1],firstMeld:[0,1],aceMeld:[1,0],redeal:[0,1],golden:[0,1],bidCap:[1,0,2]}
 const valid=n=>Object.entries(options).every(([key,values])=>n[key]===undefined||values.includes(n[key]))
 const next=id=>ids[(ids.indexOf(id)+1)%3]
 const map=fn=>Object.fromEntries(ids.map(id=>[id,fn(id)]))
 const zero=()=>map(()=>0)
 const suit=c=>Math.floor(c/6),rank=c=>c%6,value=c=>[0,2,3,4,10,11][rank(c)]
 const inPair=(c,k)=>k==='aces'?rank(c)===5:suit(c)===k&&(rank(c)===2||rank(c)===3)
 function pairs(hand,rules){
  const held=suits.filter(k=>hand.includes(k*6+2)&&hand.includes(k*6+3))
  if(rules.aceMeld!==0&&suits.every(k=>hand.includes(k*6+5)))held.push('aces')
  return held
 }
 const byCard=(a,b)=>a-b
 const beats=(c,best,trump)=>suit(c)===suit(best)?rank(c)>rank(best):suit(c)===trump
 const highest=s=>s.trick.reduce((a,b)=>beats(b.card,a.card,s.trump)?b:a)

 // This restriction is for the auction only. A contract after the kitty is a separate choice.
 function auctionMax(s,id){
  if(!s.rules.bidCap)return null
  const melds=pairs(s.hands[id],s.rules)
  if(!melds.length)return 120
  return s.rules.bidCap===2?120+melds.reduce((sum,k)=>sum+prices[k],0):null
 }
 function weak(cards,kitty){
  const count=r=>cards.filter(c=>rank(c)===r).length
  return cards.reduce((sum,c)=>sum+value(c),0)<(kitty?5:13)||count(0)>=(kitty?2:3)||count(1)>=(kitty?3:4)
 }
 function redealReason(s,id){
  if(!s.rules.redeal||s.turn!==id||s.done)return null
  // The forced opening bidder may not get a turn before the opponents pass.
  if((s.phase==='bid'||s.phase==='pickup'&&id===s.first&&s.bid===100)&&
     !s.raised?.includes(id)&&weak(s.hands[id],false))return 'hand'
  return s.phase==='pickup'&&weak(s.talon,true)?'kitty':null
 }
 function deal(s,first,repeat=false){
  const cards=Array.from({length:24},(_,i)=>i)
  for(let i=23;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[cards[i],cards[j]]=[cards[j],cards[i]]
  }
  const hands=map(()=>cards.splice(0,7).sort(byCard))
  Object.assign(s,{number:s.number+(repeat?0:1),redeals:repeat?(s.redeals||0)+1:0,raised:[],received:{},phase:'bid',first,turn:next(first),bidder:first,bid:100,
   passed:[],declarer:null,contract:null,hands,talon:cards,revealedTalon:[],recipient:null,trump:null,
   pending:null,trick:[],played:[],last:null,tricks:zero(),score:zero(),melds:map(()=>[]),result:null})
  s.golden=!!s.rules.golden&&s.number<=ids.length
  if(s.golden){
   s.bid=s.contract=120
   s.declarer=s.turn=first
   s.phase='pickup'
  }
 }
 function init(players,n={}){
  if(players.length!==3||players.some((p,i)=>p.id!==ids[i]))throw Error('Three seats required')
  if(!valid(n))throw Error('Invalid Thousand rules')
  const rules=Object.fromEntries(Object.entries(options).map(([k,values])=>[k,n[k]??values[0]]))
  const s={rules,target:rules.target,total:zero(),barrel:zero(),bolts:zero(),number:0,done:false,winners:[]}
  deal(s,'p0')
  return s
 }
 // The interactive table pauses after dealing. A new host can start after a handover.
 function prepare(s,hostId){
  if((s.phase==='bid'&&s.bid===100||s.golden&&s.phase==='pickup')&&s.number===1&&!s.passed.length&&!s.redeals){
   s.phase='ready'
   s.turn=hostId
  }
 }
 const can=(s,id,hostId=s.turn)=>!s.done&&id===(s.phase==='ready'||s.phase==='result'?hostId:s.turn)
 function available(s,id){
  if(!can(s,id)||s.phase!=='play'||s.trick.length||s.pending!==null)return []
  return s.tricks[id]||s.rules.firstMeld?pairs(s.hands[id],s.rules):[]
 }
 function legal(s,id){
  if(!can(s,id))return []
  const hand=s.hands[id]
  if(s.phase==='pass')return hand.slice()
  if(s.phase!=='play')return []
  if(s.pending!==null)return hand.filter(c=>inPair(c,s.pending))
  if(!s.trick.length)return hand.slice()
  const same=hand.filter(c=>suit(c)===suit(s.trick[0].card))
  const forced=same.length?same:hand.filter(c=>suit(c)===s.trump)
  if(!forced.length)return hand.slice()
  if(s.rules.mustBeat){
   const best=highest(s).card,higher=forced.filter(c=>beats(c,best,s.trump))
   if(higher.length)return higher
  }
  return forced
 }

 // Prove the sweep against every split of the outstanding cards. On a
 // fresh lead their union is determined by the deck, our hand and past
 // tricks. Never use who holds a particular card to decide the offer.
 function sweep(s,id){
  if(s.phase!=='play'||!can(s,id)||s.trick.length||s.pending!==null)return null
  const hand=s.hands[id]
  if(!hand.length||pairs(hand,s.rules).length)return null
  if(ids.some(k=>s.hands[k].length!==hand.length))return null
  // A legacy mid-deal save has no public card history. Offer the shortcut
  // again next deal rather than inspecting either opponent's hidden hand.
  if(s.played?.length!==24-3*hand.length)return null
  const outstanding=Array.from({length:24},(_,i)=>i).filter(c=>!hand.includes(c)&&!s.played.includes(c))
  const leads=[]
  // Pull trumps before leading plain suits. After i leads of a suit, any
  // player still holding it must already have followed it i times.
  for(const k of suits.slice().sort((a,b)=>(b===s.trump)-(a===s.trump))){
   const ours=hand.filter(c=>suit(c)===k).sort((a,b)=>b-a)
   const rest=outstanding.filter(c=>suit(c)===k)
   if(k===s.trump&&ours.length<hand.length&&rest.length>ours.length)return null
   const high=Math.max(...rest)
   if(ours.some((c,i)=>i<rest.length&&high>c))return null
   leads.push(...ours)
  }
  return leads
 }
 // Base credit before bolts, golden multipliers and adjustments to the running total.
 // Use this same step when explaining an existing deal from a public snapshot.
 function dealCredit(s,id,{made,writeOff}){
  if(id===s.declarer)return made?s.contract:-s.contract
  return writeOff?s.contract/2:5*Math.round(s.score[id]/5)
 }
 function settle(s,writeOff=false){
  const made=!writeOff&&s.score[s.declarer]>=s.contract,old={...s.total}
  const goal=s.target-1,ledge=goal-120
  // Saved games without the two new switches keep defender-only bolts and shared barrels.
  const legacy=s.rules.writeOff===undefined&&s.rules.reset555===undefined
  const result={made}
  const multiplier=s.golden?2:1
  if(s.golden&&made)s.goldenMade=true
  if(writeOff)result.writeOff=true
  let entrant=null
  // In a tie the declarer has priority, then the seats in play order.
  for(const id of [s.declarer,next(s.declarer),next(next(s.declarer))]){
   const own=id===s.declarer
   let delta=dealCredit(s,id,result)
   if(!writeOff&&s.rules.bolts&&!s.tricks[id]&&(!legacy||!own)){
    ;(result.bolt??=[]).push(id)
    s.bolts[id]+=multiplier
    if(s.bolts[id]>=s.rules.bolts){
     s.bolts[id]-=s.rules.bolts
     delta-=120
     ;(result.penalty??=[]).push(id)
    }
   }
   delta*=multiplier
   if(s.barrel[id]){
    if(delta<0)s.barrel[id]=0
    else if(own&&made&&s.contract>=120)s.barrel[id]=0
    else delta=--s.barrel[id]?0:-120
   }
   // Keep saved scores numeric even after repeated extreme losses.
   s.total[id]=Math.max(Number.MIN_SAFE_INTEGER,s.total[id]+delta)
   if(s.rules.reset555&&Math.abs(s.total[id])===555){
    s.total[id]=0
    ;(result.reset555??=[]).push(id)
   }
   if(s.total[id]>=goal){
    if(!s.winners.length){
     s.winners.push(id)
     s.total[id]=s.target
    }
   }else if(s.rules.barrelDeals&&s.total[id]>=ledge&&!s.barrel[id]){
    s.total[id]=ledge
    s.barrel[id]=s.rules.barrelDeals
    entrant??=id
   }
  }
  // Resolve after all seats so that eviction never depends on which seat was processed first.
  if(!legacy&&entrant)for(const id of ids){
   if(id!==entrant&&s.barrel[id]){
    s.barrel[id]=0
    s.total[id]-=120
   }
  }
  if(s.golden&&s.number===ids.length&&!s.goldenMade){
   s.total=zero();s.bolts=zero();s.barrel=zero();s.winners=[]
   result.goldenReset=true
  }
  s.result={...result,delta:map(id=>s.total[id]-old[id])}
  s.done=!!s.winners.length
  s.phase='result'
  s.turn='p0'
 }
 function play(s,id,card){
  const meld=s.pending
  if(meld!==null){
   if(meld!=='aces')s.trump=meld
   s.score[id]+=prices[meld]
   s.melds[id].push(meld)
   s.pending=null
  }
  s.hands[id].splice(s.hands[id].indexOf(card),1)
  s.trick.push({id,card,meld})
  s.played?.push(card)
  if(s.trick.length<3){s.turn=next(id);return}
  const winner=highest(s).id,points=s.trick.reduce((sum,c)=>sum+value(c.card),0)
  s.tricks[winner]++
  s.score[winner]+=points
  s.last={cards:s.trick,winner,points,meld:s.trick[0].meld}
  s.trick=[]
  s.turn=winner
  if(!s.hands[winner].length)settle(s)
 }
 function act(s,id,a,players,node,hostId){
  if(!can(s,id,hostId)||!a||typeof a!=='object'||Array.isArray(a))return false
  const bidOK=()=>Number.isSafeInteger(a.value)&&a.value%s.rules.bidStep===0
  if(a.kind==='redeal'){
   if(!redealReason(s,id))return false
   deal(s,s.first,true)
   return true
  }
  if(a.kind==='writeOff'){
   if(s.golden||!s.rules.writeOff||id!==s.declarer)return false
   if(s.phase==='contract'){
    if(a.value!==undefined&&(!bidOK()||a.value<s.bid))return false
    s.contract=a.value??s.bid
   }else if(s.phase!=='play'||s.trick.length||s.last||s.pending!==null||
            (a.value!==undefined&&a.value!==s.contract))return false
   settle(s,true)
   return true
  }
  switch(s.phase){
   case 'ready':
    if(a.kind!=='start')return false
    s.turn=s.golden?s.first:next(s.first)
    s.phase=s.golden?'pickup':'bid'
    return true
   case 'bid':
    if(a.kind==='pass')s.passed.push(id)
    else if(a.kind==='bid'&&bidOK()&&a.value>s.bid){
     const max=auctionMax(s,id)
     if(max!==null&&a.value>max)return false
     if(s.rules.redeal&&!(s.raised??=[]).includes(id))s.raised.push(id)
     s.bidder=id
     s.bid=a.value
    }else return false
    if(s.passed.length===2){
     s.declarer=s.turn=s.bidder
     s.phase='pickup'
    }else{
     do{s.turn=next(s.turn)}while(s.passed.includes(s.turn))
    }
    return true
   case 'pickup':
    if(a.kind!=='pickup'||id!==s.declarer||s.talon.length!==3)return false
    // Keep the public reveal separate from actual ownership. A resumed
    // auction waits here too, until the winning seat accepts the kitty.
    s.revealedTalon=s.talon.splice(0)
    s.hands[id].push(...s.revealedTalon)
    s.hands[id].sort(byCard)
    s.recipient=next(id)
    s.phase='pass'
    return true
   case 'pass':
    if(a.kind!=='give'||!s.hands[id].includes(a.card))return false
    s.hands[id].splice(s.hands[id].indexOf(a.card),1)
    s.received??={}
    s.received[s.recipient]=a.card
    s.hands[s.recipient].push(a.card)
    s.hands[s.recipient].sort(byCard)
    s.recipient=next(s.recipient)
    if(s.recipient===id){
     s.recipient=null
     s.talon=[];s.revealedTalon=[]
     s.phase=s.golden?'play':'contract'
    }
    return true
   case 'contract':
    if(a.kind!=='contract'||!bidOK()||a.value<s.bid)return false
    s.contract=a.value
    s.phase='play'
    return true
   case 'play':
    if(a.kind==='claim'){
     const leads=sweep(s,id)
     if(!leads)return false
     const before=s.score[id]
     for(const card of leads){
      play(s,id,card)
      for(let i=0;i<2;i++)play(s,s.turn,legal(s,s.turn)[0])
     }
     s.result.claim={id,count:leads.length,points:s.score[id]-before}
     return true
    }
    if(a.kind==='meld'&&available(s,id).includes(a.suit))s.pending=a.suit
    else if(a.kind==='play'&&legal(s,id).includes(a.card)){
     // The player still chooses the card. Only the matching legal declaration is implicit.
     if(s.pending===null&&(a.declare===true||a.autoMeld===true)){
      const meld=available(s,id).find(k=>inPair(a.card,k))
      if(a.declare===true&&meld===undefined)return false
      s.pending=meld??null
     }
     play(s,id,a.card)
    }
    else return false
    return true
   case 'result':
    if(a.kind!=='next')return false
    deal(s,next(s.first))
    return true
  }
  return false
 }
 // Keep the original format ID and winner marker in saves and on the wire.
 const displayTarget=target=>target===1001?1000:target
 function displayScores(s){
  const {total,result}=s
  const id=s.winners?.[0]
  if(!s.done||!id||s.target!==1001||total[id]!==s.target)return {total,result}
  const points=displayTarget(s.target)
  return {total:{...total,[id]:points},result:result&&{...result,
   delta:{...result.delta,[id]:result.delta[id]+points-s.target}}}
 }
 function view(s,id){
  const {number,phase,turn,first,bidder,bid,passed,declarer,recipient,contract,trump,pending,
   trick,last,score,tricks,melds,total,barrel,bolts,rules,target,done,winners,result}=s
  return {number,phase,turn,first,bidder,bid,passed,declarer,recipient,contract,trump,pending,
   trick,last,score,tricks,melds,total,barrel,bolts,rules:{aceMeld:1,...rules},target,done,winners,result,
   golden:!!s.golden,redeals:s.redeals||0,redeal:redealReason(s,id),
   maxBid:phase==='bid'&&turn===id?auctionMax(s,id):null,
   received:s.hands[id].includes(s.received?.[id])?s.received[id]:null,
   hand:s.hands[id].slice(),counts:map(k=>s.hands[k].length),talon:(bid===100||s.golden)&&id!==declarer?[]:phase==='pickup'?s.talon.slice():phase==='pass'?(s.revealedTalon?.length?s.revealedTalon:s.talon).slice():[],
   legal:legal(s,id),pairs:available(s,id),claim:sweep(s,id)?.length||0}
 }


 // Estimate tricks from our own cards only. A second marriage is less reliable
 // because we must regain the lead with both cards still in hand.
 function estimate(v){
  const cards=v.hand,aces=cards.filter(c=>rank(c)===5).length
  const marriages=pairs(cards,v.rules).map(k=>k==='aces'&&!v.rules.firstMeld?prices.aces/2:prices[k]).sort((a,b)=>b-a)
  const tens=cards.filter(c=>rank(c)===4).reduce((sum,c)=>sum+(cards.includes(c+1)?15:8),0)
  const bonus=(marriages[0]||0)+(marriages[1]||0)*0.45
  return aces*21+tens+Math.min(15,aces*6+5)+(aces||v.rules.firstMeld?bonus:bonus*0.55)
 }
 function bot(s,id,players){
  if(s.phase==='ready'||!can(s,id))return null
  const v=view(s,id),step=v.rules.bidStep
  const {botLevel:level,botStyle:style}=players?.find(p=>p.id===id)||{}
  const risk=style==='careful'?-1:style==='bold'?1:0
  const count=k=>v.hand.filter(c=>suit(c)===k).length
  const choose=(cards,weight)=>cards.reduce((a,b)=>weight(b)>weight(a)?b:a)
  const held=pairs(v.hand,v.rules)
  // With four aces, try to win the first trick without breaking the set.
  const preserve=c=>rank(c)===5&&held.includes('aces')?40:held.some(k=>inPair(c,k))?18:0
  const keep=c=>value(c)+rank(c)*0.25+preserve(c)
  // Controls in the same suit make tens safer and give us a way to announce.
  // Never count a hidden kitty or an opponent's hand in a bid.
  const goal=()=>{
   if(level==='easy')return 67+v.hand.filter(c=>rank(c)===5).length*12+held.length*22+12*risk
   if(level!=='hard')return estimate(v)+risk*12
   const aces=v.hand.filter(c=>rank(c)===5).length
   const controls=suits.reduce((n,k)=>{
    const ace=v.hand.includes(6*k+5),ten=v.hand.includes(6*k+4)
    return n+(ace?21:0)+(ten?(ace?19:count(k)>=2?10:4):0)
   },0)
   const bonuses=held.map(k=>prices[k]*(k==='aces'&&!v.rules.firstMeld ? .55 : 1)).sort((a,b)=>b-a)
   const entry=v.rules.firstMeld||aces?1:.45
   // A second marriage depends on winning the lead again.
   return Math.min(120,controls+5+aces*3)+(bonuses[0]||0)*entry+(bonuses[1]||0)*entry*.35+
    risk*14-(v.phase==='bid'?10:0)
  }
  switch(v.phase){
   case 'bid':{
    const ceiling=Math.min(v.maxBid??Infinity,goal()+(v.barrel[id]?12:0))
    return v.bid+step<=ceiling?{kind:'bid',value:v.bid+step}:{kind:'pass'}
   }
   case 'pickup':return {kind:'pickup'}
   case 'pass':{
    if(level==='easy')return {kind:'give',card:choose(v.hand,c=>-value(c))}
    const weight=c=>{
     const k=suit(c),singleton=count(k)===1
     if(level!=='hard')return -keep(c)+(singleton?2:0)
     // Avoid giving both halves of a marriage away. Keep guarded tens.
     const guarded=rank(c)===4&&v.hand.includes(c+1)
     return -keep(c)-(guarded?10:0)+(singleton?4+risk:0)-
      (held.includes(k)&&rank(c)>=4?4:0)
    }
    return {kind:'give',card:choose(v.hand,weight)}
   }
   case 'contract':{
    // Leave room for an opponent to win one valuable trick.
    const margin=level==='hard'?30:12
    let target=Math.floor((goal()-margin)/step)*step
    if(v.barrel[id])target=Math.max(120,target)
    return {kind:'contract',value:Math.max(v.bid,target)}
   }
   case 'play':{
    if(v.pairs.length)return {kind:'meld',suit:choose(v.pairs,k=>prices[k])}
    if(level==='easy'){
     const card=v.trick.length?v.legal[0]:choose(v.legal,rank)
     return {kind:'play',card}
    }
    let card
    if(!v.trick.length){
     const weight=c=>{
      const trump=suit(c)===v.trump
      let score=rank(c)*3+(trump?1+risk*3:0)-preserve(c)
      if(level==='hard'){
       // An ace played on the preceding trick makes its ten high.
       if(rank(c)===4){
        if(v.last?.cards.some(x=>x.card===c+1))score+=4
        else if(!v.hand.includes(c+1))score-=4
       }
       if(trump&&rank(c)===5)score+=5
      }
      return score
     }
     card=choose(v.legal,weight)
    }else{
     const best=highest(v),wins=v.legal.filter(c=>beats(c,best.card,v.trump))
     // Feed valuable cards to the other defender if they already hold
     // the trick. Only visible plays influence this decision.
     if(level==='hard'&&v.trick.length===2&&id!==v.declarer&&best.id!==v.declarer&&!wins.length)
      card=choose(v.legal,c=>value(c)-preserve(c)-(rank(c)===5?15:0))
     else if(!wins.length)card=choose(v.legal,c=>-keep(c))
     else if(v.trick.length===2)card=choose(wins,c=>2*value(c)-keep(c))
     else card=choose(wins,c=>rank(c))
    }
    return {kind:'play',card}
   }
   case 'result':return {kind:'next'}
  }
  return null
 }
 window.Thousand={init,prepare,inPair,pairs,dealCredit,valid,options,act,view,bot,can,displayTarget,displayScores}
})()
