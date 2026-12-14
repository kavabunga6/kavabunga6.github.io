'use strict'
// A table node owns a full subgame until the host confirms its final result.
// The outer graph retains its own turn, stats and inventory throughout.
;(()=>{
 const limits=p=>{
   let min=p.minPlayers??1,max=12
   for(const n of p.nodes||[])if(n.type==='table'){
     if(n.rules==='thousand'){min=Math.max(min,3);max=Math.min(max,3);continue}
     const mafia=n.rules==='mafia'
     min=Math.max(min,mafia?Math.max(4,(n.mafiaCount??1)*2+1):2)
     max=Math.min(max,mafia?12:['war','marriage','backgammon'].includes(n.rules)?2:6)
   }
   return {min,max}
 }
 function valid(n){
   if(n.configurable!==undefined&&(!Array.isArray(n.configurable)||new Set(n.configurable).size!==n.configurable.length||
    n.configurable.some(key=>!optionKeys(n.rules).includes(key))))return false
   const num=(v,a,b)=>v===undefined||Number.isInteger(v)&&v>=a&&v<=b
   switch(n.rules){
    case 'backgammon':return window.Backgammon.valid(n)
    case 'thousand':return window.Thousand.valid(n)
    case 'marriage':return num(n.matchPoints,1,11)
    case 'poker':return num(n.drawLimit,0,3)
    case 'war':return num(n.limit,10,500)
    case 'mafia':return num(n.mafiaCount,1,3)&&(n.tie===undefined||['again','skip'].includes(n.tie))&&(n.reveal===undefined||['yes','no'].includes(n.reveal))
    case 'durak':return num(n.handSize,4,8)&&[undefined,24,32,36,52].includes(n.deckSize)
    case 'ochko':return num(n.threshold,15,25)
    case 'eights':return n.wild===undefined||['2','3','4','5','6','7','8','9','10','J','Q','K','A'].includes(n.wild)
   }
   return false
 }
 // The graph author can expose individual fields for the host to set before play.
 const optionKeys=kind=>kind==='thousand'?Object.keys(Thousand.options):({
  backgammon:['variant','first'],marriage:['matchPoints'],poker:['drawLimit'],durak:['handSize','deckSize'],war:['limit'],
  ochko:['threshold'],eights:['wild'],mafia:['mafiaCount','tie','reveal']
 })[kind]||[]
 function publicRules(pack,game='flow',lobby=false){
  if(game!=='flow'){
   const source={
    route:['count','dice'],draughts:['quietLimit'],story:['storyTie'],rpg:['startHp'],
    ...(lobby?{cards:['deck','cards'],match:['deck','cards'],town:['shadows','tie','reveal']}:{})
   }
   if(!Object.hasOwn(source,game))return []
   const keys=source[game],values={}
   for(const key of keys)if(['string','number'].includes(typeof pack[key]))values[key]=pack[key]
   return [{index:-1,rules:game,keys,values}]
  }
  const groups=[]
  const allowed={difficulty:pack.nodes.some(n=>n.type==='roll'),tieBreak:pack.nodes.some(n=>n.type==='scene'&&n.mode==='vote'),deal:!!pack.cards.length}
  function add(index,rules,obj,keys){
   if(!keys.length)return
   const values=Object.fromEntries(keys.map(k=>[k,obj[k]]))
   groups.push({index,rules,keys,values})
  }
  add(-1,'flow',pack,Object.keys(allowed).filter(k=>allowed[k]&&pack.configurable?.includes(k)))
  if(pack.decks&&pack.configurable?.includes('deal'))pack.decks.forEach((d,deckIndex)=>{
   groups.push({index:-1,rules:'flow',keys:['deal'],values:{deal:d.deal},deckIndex,deckName:d.name})
  })
  pack.nodes.forEach((n,i)=>{
   if(n.type==='table'&&valid(n))add(i,n.rules,n,optionKeys(n.rules).filter(k=>n.configurable?.includes(k)))
  })
  return groups
 }
 const mafiaConfig=n=>({tie:n.tie??'again',reveal:n.reveal??'yes',shadows:String(n.mafiaCount??1),intro:n.text})
 const mafia={
   init(players,n){return Games.town.init(players,mafiaConfig(n))},
   can(s,id,hostId){return !s.done&&(s.phase==='talk'?id===hostId:s.live.includes(id)&&!Object.hasOwn(s.choices,id))},
   act(s,id,a,players,n,hostId){
     if(!Games.town.act(s,id,a,players,mafiaConfig(n),hostId))return false
     if(s.done)s.winners=players.filter(p=>(s.roles[p.id]==='shadow')===(s.winner==='shadow')).map(p=>p.id)
     return true
   },
   bot:(s,id,players)=>Games.town.bot(s,id,players),
   view(s,id,players,n){return Games.town.view(s,id,players,mafiaConfig(n))},
   render(v,u){
    const t=u.t
    return Games.town.render({...v,labels:{shadow:t('Мафия','Mafia'),scout:t('Комиссар','Detective'),doctor:t('Доктор','Doctor'),citizen:t('Мирный житель','Citizen')}},u)
   }
 }
 const engine=kind=>kind==='backgammon'?window.Backgammon:kind==='thousand'?window.Thousand:kind==='marriage'?window.Marriage:kind==='poker'?window.DrawPoker:kind==='mafia'?mafia:kind==='durak'?window.Durak:window.Classics
 const renderRegular=Games.flow.render
 Games.flow.limits=limits
 Games.flow.render=(v,u)=>{
  if(v.node.type!=='table'||v.paused)return renderRegular(v,u)
  const {t,esc:e,data}=u,result=v.table
  const send=move=>data({type:'table',step:v.step,move})
  const board=engine(v.node.rules).render(result.value,{...u,data:send})
  const note=v.node.text&&v.node.rules!=='mafia'&&!u.standard?'<details class="table-hint panel" data-draft="intro-'+v.step+'"><summary>'+u.icon('book')+e(v.node.title)+'</summary><p>'+e(v.node.text)+'</p></details>':''
  return '<div class="table-round stack">'+board+note+'</div>'
 }
 window.TableNode={
  valid,limits,optionKeys,publicRules,
  init(n,players){return engine(n.rules).init(players,n)},
  can(s,id,n,hostId='p0'){return s.done?id===hostId:engine(n.rules).can(s,id,hostId)},
  act(s,id,a,players,n,hostId='p0'){
   if(!a||typeof a!=='object'||Array.isArray(a)||s.done)return false
   return engine(n.rules).act(s,id,a,players,n,hostId)===true
  },
  bot(s,id,players,n){return engine(n.rules).bot(s,id,players,n)},
  view(s,id,players,n){return {done:!!s.done,...(s.done?{winners:s.winners.slice()}:{}),value:engine(n.rules).view(s,id,players,n)}}
 }
})()
