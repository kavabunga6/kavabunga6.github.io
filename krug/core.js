'use strict'
window.Games=Object.create(null)
// Tutorial steps are public. Only text, fixed lesson assets and a small
// multiple-choice question are allowed in the part shared with other seats.
window.validTutorial=function(steps){
 const shape=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).every(k=>keys.includes(k))
 const text=(s,n)=>typeof s==='string'&&s.length<=n&&!!s.trim()&&!/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(s)
 const examples=['durak','draughts','backgammon','thousand-pass','thousand-declare','thousand-trick']
 function quiz(q){
   if(!shape(q,['question','answers','correct','explanation'])||!text(q.question,140)||!text(q.explanation,200))return false
   const a=q.answers
   return Array.isArray(a)&&a.length>=2&&a.length<=4&&Array.from(a).every(s=>text(s,60))&&
     new Set(a.map(s=>s.trim().toLowerCase())).size===a.length&&Number.isInteger(q.correct)&&q.correct>=0&&q.correct<a.length
 }
 return Array.isArray(steps)&&steps.length>0&&steps.length<=6&&Array.from(steps).every(s=>
   shape(s,['title','text','tip','example','quiz'])&&text(s.title,64)&&text(s.text,500)&&
   (s.tip===undefined||text(s.tip,180))&&(s.example===undefined||examples.includes(s.example))&&
   (s.quiz===undefined||quiz(s.quiz)))
}
window.rollDice=function rollDice(expr){
  const m=/^(\d{1,2})?[dд](\d{1,3})([+-]\d{1,4})?$/i.exec(String(expr).replace(/\s/g,''))
  if(!m)return null
  const n=Number(m[1]||1),sides=Number(m[2]),mod=Number(m[3]||0)
  if(n<1||n>40||sides<2||sides>100)return null
  const dice=Array.from({length:n},()=>1+Math.floor(Math.random()*sides))
  return {dice,sides,mod,total:dice.reduce((a,b)=>a+b,mod)}
}
window.Table={
  create(game,players,pack={},hostId='p0'){
    const rules=Games[game]
    if(!rules||players.length<rules.min||players.length>rules.max||players.some((p,i)=>p.id!=='p'+i||!p.name||p.bot&&!rules.bots))throw Error('players')
    if(!players.some(p=>p.id===hostId))throw Error('host')
    // A flow may run host-only effects before its first interactive node.
    const state=rules.init(players,pack,hostId)
    state.hostId=hostId
    return {version:1,game,players,pack,hostId,state,rev:0,log:[],rolls:{}}
  },
  snapshot(s,id,onSharedDevice=false){
    if(!s.players.some(p=>p.id===id))throw Error('player')
    if(s.state.ledger){
      if(s.mode!=='local'||!s.sharedTV||s.curtain||!window.PlayModes?.valid(s.state.ledger,s.players))throw Error('Invalid shared score sheet')
      return {game:s.game,hostId:s.state.hostId,players:s.players.map(({id,name,avatar})=>({id,name,avatar})),id,rev:s.rev,
        v:{ledger:s.state.ledger},done:!!s.state.done,log:s.log.filter(e=>!e.only),score:s.rolls[id]||0,cover:s.pack.cover,title:s.pack.title}
    }
    return {game:s.game,hostId:s.state.hostId??'p0',players:s.players.map(({id,name,bot,avatar})=>({id,name,bot,...(avatar===undefined?{}:{avatar})})),id,rev:s.rev,
      v:Games[s.game].view(s.state,id,s.players,s.pack,onSharedDevice),done:!!s.state.done,
      ...(window.TableActivity?{activity:TableActivity.view(s,id)}:{}),
      log:s.log.filter(e=>!e.only||e.only===id).slice(-12),
      cover:typeof s.pack.cover==='string'?s.pack.cover:null,title:s.pack.title||null,score:s.rolls[id]||0}
  },
  apply(s,id,a,actors=s.players){
    const seat=s.players.find(p=>p.id===id)
    if(!seat||s.state.done||!a||typeof a!=='object'||Array.isArray(a))return false
    if(a.tool==='roll'||a.tool==='score'){
      const e={id}
      if(a.tool==='roll'){
        e.result=rollDice(a.expr)
        if(!e.result)return false
      }else{
        const inc=Number(a.amount)
        if(!Number.isInteger(inc)||!inc||Math.abs(inc)>9999)return false
        e.delta=inc
        e.score=(s.rolls[id]||0)+inc
        s.rolls[id]=e.score
      }
      if(a.private==='yes'&&e.result)e.only=id
      s.log.push(e);s.log=s.log.slice(-100)
    } else {
      if(s.state.ledger)return false
      const copy=JSON.parse(JSON.stringify(s.state))
      if(Games[s.game].act(copy,id,a,actors,s.pack)!==true)return false
      window.TableActivity?.record(s,copy,id,a,!seat.bot&&actors!==s.players&&actors.some(p=>p.id===id&&p.bot))
      s.state=copy
    }
    s.rev++
    return true
  },
  usable(s){
    try{
      if(!(s&&s.version===1&&Games[s.game]&&s.players.length>=Games[s.game].min&&s.players.length<=Games[s.game].max&&s.players.every((p,i)=>p.id==='p'+i&&typeof p.name==='string')&&Number.isSafeInteger(s.rev)))return false
      if(s.pack?.tutorial!==undefined&&!window.validTutorial(s.pack.tutorial))return false
      if(s.game==='flow'&&!s.state.ledger){
        const node=s.pack.nodes.find(n=>n.id===s.state.node)
        if(node?.rules==='rummy'&&!ContractRummy.validState(s.state.table,s.players,node))return false
      }
      const owner=s.state.hostId??'p0'
      if(s.hostId!==undefined&&s.hostId!==owner||!s.players.some(p=>p.id===owner))return false
      return s.players.every(p=>!!this.snapshot(s,p.id).v)
    }catch{return false}
  }
}
