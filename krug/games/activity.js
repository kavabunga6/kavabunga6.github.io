'use strict'
// Public facts only. Never copy a move, a private hand, or a full state into the journal.
;(()=>{
 const supported=new Set(['thousand','durak','marriage','war','eights','rummy','poker','ochko','backgammon','cards','match','draughts','mafia','town'])
 const limit=60
 const ruleOf=(game,pack,s)=>game==='flow'&&s.table?pack.nodes.find(n=>n.id===s.node)?.rules:game
 const active=(game,state)=>game==='flow'?state.table:state
 function opening(s){
  const events=[{id:'',kind:'deal',n:s.number}]
  if(s.phase!=='ready')events.push({id:s.first,kind:s.golden?'golden':'auto'})
  return events
 }
 function history(rule,s){
  if(Array.isArray(s.activity))return s.activity.slice(-limit)
  if(rule!=='thousand')return [{id:'',kind:'start'}]
  // Old saves have no action log. Only reconstruct facts still known to every seat.
  const list=opening(s)
  if(s.phase==='bid'&&s.bid===100)for(const id of s.passed)list.push({id,kind:'pass'})
  else if(s.phase!=='bid'&&s.phase!=='ready'){
   list.push({id:s.declarer,kind:'won',n:s.bid})
   if(s.phase!=='pickup')list.push({id:s.declarer,kind:'pickup'})
   if(s.contract)list.push({id:s.declarer,kind:'contract',n:s.contract})
  }else if(s.bid>100)list.push({id:s.bidder,kind:'bid',n:s.bid})
  return list
 }
 function thousand(before,after,id,move,push){
  if(move.kind==='redeal'){
   push({id,kind:'redeal'})
   opening(after).forEach(push)
   return
  }
  if(move.kind==='writeOff')push({id,kind:'writeOff',n:after.contract})
  else switch(before.phase){
   case 'ready':push({id:after.first,kind:after.golden?'golden':'auto'});break
   case 'bid':
    push(move.kind==='pass'?{id,kind:'pass'}:{id,kind:'bid',n:after.bid})
    if(after.phase==='pickup')push({id:after.declarer,kind:'won',n:after.bid})
    break
   case 'pickup':push({id,kind:'pickup'});break
   case 'pass':push({id,kind:'give',target:before.recipient});break
   case 'contract':push({id,kind:'contract',n:after.contract});break
   case 'play':
    if(move.kind==='claim'){
     const {count,points}=after.result.claim
     push({id,kind:'card.claim',count,points})
     push({id:after.declarer,kind:after.result.made?'made':'missed',n:after.contract})
    }else if(move.kind==='meld')push({id,kind:'meld',n:after.pending})
    else{
     if(!before.trick.length&&before.pending==null&&after.trick[0]?.meld!=null)push({id,kind:'meld',n:after.trick[0].meld})
     push({id,kind:'play',n:move.card})
     if(!after.trick.length)push({id:after.last.winner,kind:'trick',n:after.last.points})
     if(after.result)push({id:after.declarer,kind:after.result.made?'made':'missed',n:after.contract})
    }
    break
   case 'result':opening(after).forEach(push);break
  }
  for(const seat of after.result?.bolt||[])push({id:seat,kind:after.result.penalty?.includes(seat)?'penalty':'bolt'})
  for(const seat of after.result?.reset555||[])push({id:seat,kind:'reset555'})
 }
 function record(party,next,id,action,standIn=false){
  const {game,state,pack}=party,rule=ruleOf(game,pack,state)
  if(!supported.has(rule))return
  const flow=game==='flow'
  if(flow&&(action.type!=='table'||state.table.done||!next.table))return
  const before=active(game,state),after=active(game,next),move=flow?action.move:action
  const events=history(rule,before),push=event=>events.push(standIn&&event.id===id?{...event,standIn:true}:event)
  if(rule==='thousand')thousand(before,after,id,move,push)
  else CardActivity.record(rule,before,after,id,move,push)
  after.activity=events.slice(-limit)
 }
 function view({game,state,pack},id=state.hostId||'p0'){
  const rule=ruleOf(game,pack,state)
  if(!supported.has(rule)||state.paused)return
  const table=active(game,state),events=history(rule,table)
  return rule==='backgammon'?events.map(event=>Backgammon.orientStep(event,table.variant,id)):events
 }
 const suits='♣♦♠♥',ranks=['9','J','Q','K','10','A']
 function text(e,t,name){
  switch(e.kind){
   case 'start':return t('Партия началась','Game started')
   case 'abstain':return t('Ход пропущен ведущим','Turn skipped by host')
   case 'deal':return t('Раздача ','Deal ')+e.n+t(' · по 7 карт',' · 7 cards each')
   case 'golden':return t('Золотой кон · заказ 120, очки ×2','Golden round · 120 contract, double points')
   case 'redeal':return t('Пересдача без штрафа','Redeal without penalty')
   case 'auto':return t('Ставка 100 · автоматически','Opening bid 100 · automatic')
   case 'bid':return t('Ставка ','Bids ')+e.n
   case 'pass':return t('Пас','Passes')
   case 'won':return t('Выигрывает торги · ','Wins the auction · ')+e.n
   case 'pickup':return t('Забирает прикуп · 3 карты','Takes the kitty · 3 cards')
   case 'give':return t('Передаёт карту → ','Passes a card → ')+name(e.target)
   case 'contract':return t('Заказ ','Contract ')+e.n
   case 'meld':return e.n==='aces'?t('Тузовый марьяж · +200','Ace marriage · +200'):t('Объявляет марьяж ','Declares a marriage ')+suits[e.n]+' · +'+[60,80,40,100][e.n]
   case 'play':return t('Играет ','Plays ')+ranks[e.n%6]+suits[Math.floor(e.n/6)]
   case 'trick':return t('Берёт взятку · +','Takes the trick · +')+e.n
   case 'made':return t('Выполняет заказ · ','Makes the contract · ')+e.n
   case 'writeOff':return t('Роспись · −','Write-off · −')+e.n
   case 'bolt':return t('Без взяток · болт','No tricks · bolt')
   case 'penalty':return t('Третий болт · −120','Third bolt · −120')
   case 'reset555':return t('Самосвал · счёт обнулён','±555 · score reset')
   case 'missed':return t('Не выполняет заказ · ','Misses the contract · ')+e.n
   default:return CardActivity.text(e,t,name)
  }
 }
 const tiny=typeof matchMedia==='function'?matchMedia('(max-width:479.98px) and (max-height:780px)'):null
 const compact=typeof matchMedia==='function'?matchMedia('(min-width:480px) and (max-width:1099.98px)'):null
 // Keep one live score table. With no sidebar it follows the player's hand.
 function dockScores(pane,slot){
  if(slot.closest('[data-panels]'))return
  const area=slot.parentElement
  const scores=area.querySelector('.pt-ledger')
  if(!scores)return
  if(wide.matches&&pane.open){
   if(scores.parentElement!==slot)slot.prepend(scores)
  }else if(scores.parentElement===slot){
   const game=area.querySelector('.cl-game')
   const after=game.querySelector('.cl-pocket')||game.querySelector('.pt-wrap')
   after.after(scores)
  }
  const title=pane.querySelector('summary').title
  const label=scores.querySelector('table').getAttribute('aria-label')
  slot.setAttribute('aria-label',scores.parentElement===slot?label+' · '+title:title)
 }
 function dock(){
  const pane=document.querySelector('.moves'),slot=document.querySelector('.with-moves>aside')
  const bar=document.querySelector('#app[data-page=play]>.bar>.inline')
  if(!pane||!slot||!bar||slot.closest('[data-panels]'))return
  const title=bar.parentElement.querySelector('.bar-title')
  if(tiny.matches&&title)title.append(pane)
  else if(compact.matches){
   // A rotation reuses the scale button. A full repaint inserts it after docking.
   const scale=bar.querySelector('.pt-size-button')
   if(scale)scale.after(pane)
   else bar.prepend(pane)
  }
  else if(pane.parentElement!==slot)slot.append(pane)
  slot.hidden=pane.parentElement!==slot
  dockScores(pane,slot)
 }
 const wide=typeof matchMedia==='function'?matchMedia('(min-width: 1100px)'):null
 function render(body,events,{players,id,t,icon,esc,avatar,sharedTV}){
  if(!events?.length)return body
  const title=t('Журнал ходов','Move history'),system=t('Стол','Table')
  const name=k=>players.find(p=>p.id===k)?.name||system
  const rows=events.slice(-limit).reverse().filter(e=>e&&typeof e.kind==='string').map(e=>{
   const player=players.find(p=>p.id===e.id)
   const by=player?name(e.id)+(e.standIn?t(' · бот',' · bot'):e.id===id&&!sharedTV?t(' · вы',' · you'):''):system
   const detail=text(e,t,name)
   const step=e.kind==='card.step'&&player?' data-bg-from="'+Number(e.from)+'" data-bg-to="'+Number(e.to)+'" data-bg-side="'+esc(player.id)+'" tabindex="-1"':''
   return detail?{by,detail,player,step} : null
  }).filter(Boolean)
  if(!rows.length)return body
  const latest=rows[0],desktop=wide.matches
  // Only moves in the seat's public journal may be highlighted.
  const rival=rows.findIndex(r=>r.player&&r.player.id!==id)
  const list=rows.map(({by,detail,player,step},i)=>'<li'+(i===rival?' class="moves-rival"':'')+step+'>'+(player?avatar(player):'<span class="moves-system">'+icon('flag')+'</span>')+
    '<div><bdi>'+esc(by)+'</bdi><span>'+esc(detail)+'</span></div></li>').join('')
  return '<div class="with-moves"><aside aria-label="'+title+'"><details class="moves" data-draft="moves-'+(desktop?'wide':'small')+'"'+(desktop?' open':'')+'>'+
    '<summary title="'+title+'" aria-label="'+title+'">'+icon('clock')+'<b>'+title+'</b><span class="moves-short">'+t('Журнал','Log')+'</span>'+
    '<span class="moves-latest'+(rival===0?' moves-rival':'')+'">'+esc(latest.by)+' · '+esc(latest.detail)+'</span>'+icon('arrow')+'</summary>'+
    '<ol tabindex="0" aria-label="'+title+'">'+list+'</ol></details></aside><div class="moves-board">'+body+'</div></div>'
 }
 // Keep a reader's place when the next bot acts, but follow new events at the top.
 function preserve(){
  const ol=document.querySelector('.moves ol')
  if(!ol)return
  const item=[...ol.children].find(r=>r.getBoundingClientRect().bottom>ol.getBoundingClientRect().top)
  return {top:ol.scrollTop,position:item&&ol.scrollTop>1?{end:ol.children.length-[...ol.children].indexOf(item),offset:item.offsetTop-ol.scrollTop}:null,
   focus:document.activeElement===ol?'ol':document.activeElement===ol.previousElementSibling?'summary':''}
 }
 function restore(saved){
  if(!saved)return
  const ol=document.querySelector('.moves ol')
  if(!ol)return
  const pos=saved.position,row=pos&&ol.children[ol.children.length-pos.end]
  ol.scrollTop=row?row.offsetTop-pos.offset:saved.top
  if(saved.focus)ol.parentElement.querySelector(saved.focus)?.focus({preventScroll:true})
 }
 if(wide&&typeof document!=='undefined'){
  compact.addEventListener?.('change',dock)
  tiny.addEventListener?.('change',dock)
  wide.addEventListener?.('change',()=>{
   const pane=document.querySelector('.moves')
   if(pane){
    pane.open=wide.matches
    pane.dataset.draft='moves-'+(wide.matches?'wide':'small')
    // A wide window can jump straight to a tall phone without crossing
    // either compact media query. Move the scores back under the hand.
    dock()
   }
  })
  document.addEventListener('toggle',e=>{
   const pane=e.target
   if(!pane.matches?.('.moves')||!wide.matches)return
   const slot=pane.closest('.with-moves>aside')
   if(slot)dockScores(pane,slot)
  },true)
  document.addEventListener('click',e=>{
   const pane=document.querySelector('.moves[open]')
   if(!wide.matches&&pane&&!pane.inert&&!pane.contains(e.target))pane.open=false
  },true)
  document.addEventListener('keydown',e=>{
   const pane=document.querySelector('.moves[open]')
   if(!wide.matches&&pane&&!pane.inert&&e.key==='Escape'&&!document.querySelector('dialog[open]')){
    e.preventDefault();e.stopPropagation();pane.open=false;pane.querySelector('summary').focus()
   }
  },true)
 }
 window.TableActivity={record,view,text,render,preserve,dock,restore}
})()
