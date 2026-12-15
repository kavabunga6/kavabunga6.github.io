'use strict'
// Seat details use public information. Card backs are decorative.
;(()=>{
 const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>'
 const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>'
 const mirror=shape=>shape+'<g transform="translate(64) scale(-1 1)">'+shape+'</g>'
 const schemes=[
  ['#ffd07a','#71409b','#a579ee'],['#80dad2','#b84430','#ff8d44'],
  ['#ffa49e','#374468','#fff4d7'],['#bcb2ff','#454280','#eeecef'],
  ['#9fd8fa','#734044','#bc7053'],['#ffd994','#105363','#299892'],
  ['#99dfad','#674132','#ed975b'],['#f5a2c2','#682e4d','#e15968'],
  ['#a8c0ff','#164a67','#4bb1be'],['#f0a074','#393450','#e1b688'],
  ['#88cdc7','#6a4480','#d3a3f6'],['#dac3ff','#46406a','#6e62a3']
 ]
 function avatar(p){
  const n=Number.isInteger(p?.avatar)&&p.avatar>=0&&p.avatar<6?p.avatar:Number(String(p?.id).slice(1))||0
  const [bg,shade,fur]=schemes[n%schemes.length],kind=n%6,ink='#232036',milk='#fff2d6'
  const ears=[
   path('M12 30L12 10Q13 7 28 20Z',shade)+path('M15 22L15 14L23 20Z','#ffaec2'),
   path('M13 28L7 9Q13 6 30 21Z',shade)+path('M15 21L11 12L25 20Z','#ffd995'),
   circle(16,21,10,shade)+circle(16,21,6,ink),
   path('M19 30C4 -5 26 -6 28 24Z',fur)+path('M21 25Q13 -6 25 22Z','#ef9d9a'),
   circle(15,21,10,shade)+circle(15,21,6,'#efaa75'),
   path('M12 31L8 13L28 21Z',shade)
  ]
  const cheeks=[
   path('M32 44L30 54Q19 54 14 43Q21 39 32 44Z',milk),
   path('M10 36Q20 34 32 46V56Q18 54 10 36Z',milk),
   path('M14 37Q16 27 25 30Q31 33 24 41Q14 46 14 37Z',shade),
   path('M22 46Q21 39 32 42V53Q24 53 22 46Z',milk),
   circle(29,45,7,milk),
   circle(23,36,11,milk)+circle(23,36,8,'#f8bc60')
  ]
  return '<svg class="pt-avatar" aria-hidden="true" viewBox="0 0 64 64">'+circle(32,32,32,bg)+
   circle(31,35,27,'#ffffff28')+mirror(ears[kind])+path('M8 64Q11 46 32 46Q53 46 56 64Z',shade)+
   path('M10 36C10 10 54 10 54 36Q54 54 32 55Q10 54 10 36Z',fur)+
   mirror(cheeks[kind])+mirror(circle(23,36,kind===5?5.7:3.1,ink)+circle(22,35,1,'#fff'))+
   (kind===5?path('M28 42L32 49L36 42L32 39Z','#bc5c22'):path('M28 43Q28 40 36 42Q37 44 32 46Q28 45 28 43Z',ink)+
    '<path d="M32 45Q28 50 26 46M32 45Q36 50 38 46" fill="none" stroke="#382136" stroke-width="1.5" stroke-linecap="round"/>')+
   (p?.bot?'':path('M22 14L20 6L27 10L32 3L37 10L44 6L42 15Q32 12 22 15Z','#ffe489')+circle(32,10,2,'#d96637'))+'</svg>'
 }
 function table(ui,{seats,turn,center,meta='',compact=false,backPhoto,seatChoice,publicSeats=false}){
  const {players,t,esc,id,icon}=ui
  function spot(row){
   const p=players.find(p=>p.id===row.id)
   if(!p)return ''
   const me=!publicSeats&&p.id===id,active=row.active??(turn===p.id)
   const count=Number.isInteger(row.count)?row.count:null
   const cards=count>0&&!me&&!row.faceUp?'<span class="pt-fan" aria-hidden="true">'+
    Array.from({length:Math.min(count,5)},(_,i)=>'<i style="--pt-i:'+(i-(Math.min(count,5)-1)/2)+'"></i>').join('')+'</span>':''
   const tally=count===null?'':'<span class="pt-tally" aria-label="'+t('Карт','Cards')+' '+count+'">'+icon('cards')+count+'</span>'
   const text=esc(p.name),label=text+(me?t(' · вы',' · you'):'')
   const choice=seatChoice?.(p.id),tag=choice?'button':'div'
   const action=choice?' type="button" '+choice.action+' aria-label="'+esc(choice.verb)+' · '+label+'"':''
   return '<'+tag+action+' data-chair="'+esc(p.id)+'" class="pt-person'+(me?' pt-me':'')+(row.badge?' pt-tagged':'')+(active?' pt-active':'')+(row.prompted?' pt-prompted':'')+'"'+(active?' aria-current="true"':'')+'>'+
    cards+avatar(p)+'<span class="pt-label"><span class="pt-name" title="'+text+'">'+label+'</span>'+
    (row.detail?'<span class="pt-detail'+(row.badge?' pt-badge':'')+'">'+row.detail+'</span>':'')+'</span>'+tally+
    (choice?icon('arrow'):'')+'</'+tag+'>'
  }
  const i=publicSeats?0:seats.findIndex(s=>s.id===id)
  const order=i<0?seats:[...seats.slice(i+1),...seats.slice(0,i)]
  const sides=order.length<3?0:Math.floor((order.length-1)/2)
  const wide=order.length>4&&order.length%2!==0
  const left=wide?sides-1:sides
  const right=order.length-left
  const strip=(where,list)=>'<div class="pt-'+where+'">'+list.map(spot).join('')+'</div>'
  // Never identify which decks another player's hand contains.
  const wrap=backPhoto&&Games.flow.validPhoto(backPhoto)?
    '<div class="pt-wrap pt-photo-back" style="--pt-back:url('+backPhoto+')">':'<div class="pt-wrap">'
  return wrap+'<div class="pt'+(compact?' pt-compact':'')+(left?' pt-many':'')+(order.length>=6?' pt-crowd':'')+'">'+
   '<div class="pt-felt" aria-hidden="true"><div class="pt-stitch"></div></div>'+
   strip('top',order.slice(left,right))+
   '<div class="pt-middle">'+strip('west',order.slice(0,left).reverse())+'<div class="pt-center">'+
    (meta?'<div class="pt-meta">'+meta+'</div>':'')+'<div class="pt-content">'+center+'</div></div>'+
    strip('east',order.slice(right))+'</div>'+strip('bottom',i<0?[]:[seats[i]])+'</div></div>'
 }
  // Everything on a card scales together, including the suit marks at both corners.
  const shapes=[
    'M0 -1C-14 -14 14 -14 0 -1C10 -10 14 9 2 5L4 10H-4L-2 5C-14 9 -10 -10 0 -1Z',
    'M0 -11L8 0L0 11L-8 0Z',
    'M0 -11C-3 -7 -10 -3 -10 2Q-8 10 -1 5L-4 10H4L1 5Q8 10 10 2C10 -3 3 -7 0 -11Z',
    'M0 10C-2 7 -10 2 -10 -4Q-9 -13 0 -7Q9 -13 10 -4C10 2 2 7 0 10Z'
  ]
  function face(val,k){
    if(!/^(?:[2-9]|10|[JQKA])$/.test(val)||!shapes[k])return ''
    const pip=(x,y,s=1)=>'<path d="'+shapes[k]+'" transform="translate('+x+' '+y+') scale('+s+')" fill="currentColor"/>'
    const corner='<text x="13" y="24" font-size="'+(val==='10'?19:23)+'" text-anchor="middle" fill="currentColor" font-weight="760">'+val+'</text>'+pip(13,36,.74)
    let middle
    if(val==='A')middle=pip(50,70,2.38)
    else if(/^[JQK]$/.test(val)){
      const hat=val==='J'?'M28 54L39 35L52 48L64 32L73 50Z':val==='K'?'M28 53L24 30L41 40L50 22L59 40L76 30L72 53Z':'M29 52Q22 26 40 38Q50 10 60 38Q78 26 71 52Z'
      const court='<path d="M25 67L36 42H63L76 67L63 76L40 75Z" fill="currentColor"/><path d="M42 43H60V56L53 64L43 59Z" fill="#ffe1b3"/>'+
       '<path d="'+hat+'" fill="#e6a543" stroke="#ad651a" stroke-width="1"/><path d="M30 46H70M40 68L29 62M61 67L71 60" fill="none" stroke="#fff1b1" stroke-width="3"/>'+
       '<path d="M48 54H51" stroke="#332638" stroke-width="3" stroke-linecap="round"/>'+pip(50,39,.45)
      middle='<rect x="22" y="17" width="56" height="106" rx="8" fill="#f3d09c" opacity=".38"/>'+court+'<g transform="rotate(180 50 70)">'+court+'</g>'+pip(50,70,.63)
    }else if(Number(val)<6){
      const n=Number(val)
      middle=(n<4?[pip(50,33),pip(50,107)]:[pip(32,33),pip(68,33),pip(32,107),pip(68,107)]).join('')+(n%2?pip(50,70):'')
    }else{
      const n=Number(val),ys=n>=9?[24,55,85,116]:[27,70,113]
      const extras={6:[],7:[48],8:[48,92],9:[70],10:[39,101]}
      middle=ys.map(y=>pip(32,y,.93)+pip(68,y,.93)).join('')+extras[n].map(y=>pip(50,y,.93)).join('')
    }
    return '<svg class="pt-face kc-face '+(k%2?'red':'black')+'" data-card-key="'+val+'CDSH'[k]+'" viewBox="0 0 100 140" aria-hidden="true">'+
      '<g class="pt-pips">'+middle+'</g>'+corner+'<g transform="rotate(180 50 70)">'+corner+'</g></svg>'
  }
 // Rows use each game's public scores. The last column is the running total.
 function scores({players,id,t,esc},headings,row,summary=false){
  const title=t('Счёт','Scores')
  const labels=[t('Игрок','Player'),...headings]
  const rows=players.map(p=>{
   const {values,notes=[]}=row(p.id)
   const mine=p.id===id,name=esc(p.name)
   const label=name+(mine?t(' · вы',' · you'):'')
   return '<tr'+(mine?' class="pt-self"':'')+'><th scope="row"><div class="pt-player" title="'+label+'">'+
    (summary?'':avatar(p))+'<span>'+name+'</span>'+
    (notes.length?'<small title="'+esc(notes.join(' · '))+'">'+esc(notes.join(' · '))+'</small>':'')+'</div></th>'+
    values.map(n=>'<td>'+esc(String(n))+'</td>').join('')+'</tr>'
  })
  const table='<table class="pt-score" aria-label="'+title+'"><thead><tr>'+
   labels.map(s=>'<th scope="col">'+esc(s)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table>'
  return summary?table:'<div class="pt-ledger">'+table+'</div>'
 }
 window.PlaySurface={avatar,table,face,scores}
})()

// Render a result from the viewer's public snapshot, including on the pass screen.
;(()=>{
 function emblem(state){
  const spark='<path d="M33 24l3 9 9 3-9 3-3 9-3-9-9-3 9-3zM145 58l3 8 8 3-8 3-3 8-3-8-8-3 8-3z" fill="#ffec96"/>'+
   '<path d="M26 69l7-3m20 23 5-6m74-64 4-8m18 27 9-4" stroke="#adf8d4" stroke-width="4"/><path d="m47 12 6 6m74 68 6 6" stroke="#ffa574" stroke-width="5"/>'
  const cup='<path d="M68 29H49Q49 58 79 58M112 29H131Q131 58 101 58" stroke="#ffb63d" stroke-width="6" fill="none"/>'+
   '<path d="M86 56h8l2 19 10 5v5H74v-5l10-5z" fill="#f3a332"/><path d="M62 19h56q-1 48-28 48T62 19" fill="#ffcc47"/>'+
   '<path d="M90 19h28q-1 48-28 48z" fill="#ffaa30"/><rect x="58" y="16" width="64" height="8" rx="4" fill="#ffdf77"/>'+
   '<path d="M90 29l4.7 9 10 1.5-7.5 7 2 10L90 52l-9.2 4.5 2-10-7.5-7L85 38z" fill="#fff9cd"/>'+
   '<path d="M70 29q0 12 4 18" stroke="#fff1a7" stroke-width="4" stroke-linecap="round"/>'+
   '<rect x="68" y="80" width="44" height="13" rx="4" fill="#503159"/><rect x="67" y="79" width="46" height="5" rx="2.5" fill="#ffda60"/>'+
   '<rect x="80" y="86" width="20" height="4" rx="2" fill="#ffba46"/>'
  const flag='<path d="M69 30q12-19 31-5t28-2v38q-12 10-28 0t-31 6" fill="#ece7ff"/><path d="M69 30q12-19 31-5v36q-16-10-31 6z" fill="#b9a2ff"/>'+
   '<path d="M66 20v69" stroke="#ffca69" stroke-width="6" stroke-linecap="round"/><circle cx="66" cy="18" r="6" fill="#ffe09f"/>'
  const even='<circle cx="90" cy="54" r="37" fill="#6c53bb" stroke="#ffd076" stroke-width="5"/><path d="M75 46h30M75 62h30" fill="none" stroke="#fff2c6" stroke-width="7" stroke-linecap="round"/>'
  return '<svg class="pt-prize" width="180" height="106" viewBox="0 0 180 106" aria-hidden="true">'+spark+
   (state==='win'?cup:state==='draw'?even:flag)+'</svg>'
 }
 function result(snapshot,ui,body,actions,shared){
  const {v,game,players,id}=snapshot,{t,esc}=ui
  const x=v.table?.value||v,kind=v.node?.rules||game,team=kind==='town'||kind==='mafia'
  const poker=kind==='poker'&&x.done&&window.DrawPoker?.showdown(x,t)
  const series=v.series&&snapshot.done,score=pid=>v.seats.find(s=>s.id===pid).stats[0]
  let winners=v.table?.winners||x.winners||[],draw=false
  if(series){
   const best=Math.max(...players.map(p=>score(p.id)))
   winners=players.filter(p=>score(p.id)===best).map(p=>p.id)
  }else if(kind==='town'){
   winners=players.filter(p=>(x.revealed[p.id]==='shadow')===(x.winner==='shadow')).map(p=>p.id)
  }else if((kind==='draughts'||kind==='match')&&x.result!=null){
   draw=x.result===-1
   if(!draw)winners=[players[x.result].id]
  }
  const bust=kind==='ochko'&&!winners.length
  if(kind==='durak')draw=x.loser==null
  else if(!team&&(kind!=='flow'||series)&&winners.length>1&&!(kind==='ochko'&&x.banker))draw=true
  const won=winners.includes(id)
  const state=bust?'bust':draw&&(shared||won||!winners.length)?'draw':
    winners.length?(won||shared?'win':'loss'):'end'
  const heading={
   win:shared?t('Победа','Victory'):t('Вы победили!','You won!'),
   draw:t('Ничья','Draw'),loss:t('Вы проиграли','You lost'),
   bust:t('Все перебрали','Everyone went over'),
   end:game==='story'?t('Конец истории','Story complete'):game==='flow'?t('Сценарий завершён','Scenario complete'):t('Партия завершена','Game over')
  }[state]
  const title=game==='route'?t('На финише · ','At the finish · ')+'<bdi>'+esc(players.find(p=>p.id===winners[0])?.name)+'</bdi>':
    series?t('Серия завершена','Series complete'):state==='end'?'':t('Партия завершена','Game over')
  if(window.StoryFinale?.applies(snapshot))return StoryFinale.render(snapshot,ui,body,actions,shared,state,emblem(state),heading,winners,draw)
  if(game==='route')return body+window.routeResults(snapshot,ui,actions,shared,state,emblem(state),heading,title)
  if(team)return Games.town.outcome(snapshot,ui,body,actions,shared,state,heading,winners)
  const detail=pid=>{
   if(kind==='rummy')return t('Штрафы · ','Penalties · ')+x.total[pid]
   if(poker){
    const {label,note}=poker.details[pid]
    return esc(label)+(note?'<span class="pk-break">'+esc(note)+'</span>':'')
   }
   const counts=(Array.isArray(x.counts)?x.counts[players.findIndex(p=>p.id===pid)]:x.counts?.[pid])??x.seats?.find(s=>s.id===pid)?.count
   if(kind==='durak')return counts?t('Осталось карт · ','Cards left · ')+counts:t('Без карт','Out of cards')
   if(series)return t('Победы · ','Wins · ')+score(pid)
   if(kind==='backgammon'){
    const off=t('Снято · ','Off · ')+x.off[pid]+'/15'
    if(!x.points||!winners.includes(pid))return off
    return Backgammon.outcome(x.points,t)+'<br>'+off+(v.series?t(' · В серии +1 победа',' · +1 series win'):'')
   }
   if(kind==='thousand')return t('Очки · ','Points · ')+Thousand.displayScores(x).total[pid]
   if(kind==='marriage')return t('Очки · ','Points · ')+x.match[pid]
   if(kind==='ochko')return Classics.showdown(x,x.seats.find(s=>s.id===pid),t,esc)
   if(kind==='eights')return t('Штраф · ','Penalty · ')+x.seats.find(s=>s.id===pid).penalty
   if(team)return x.revealed[pid]==='shadow'?esc(kind==='mafia'?t('Мафия','Mafia'):x.labels.shadow||t('Тени','Shadows')):t('Город','Town')
   return Number.isInteger(counts)?t('Карт · ','Cards · ')+counts:''
  }
  const rows=state==='end'||series?'':players.slice().sort((a,b)=>Number(winners.includes(b.id))-Number(winners.includes(a.id))||
    (poker?poker.order.indexOf(a.id)-poker.order.indexOf(b.id):kind==='rummy'?x.total[a.id]-x.total[b.id]:kind==='thousand'?x.total[b.id]-x.total[a.id]:0)).map(p=>{
   const top=winners.includes(p.id),sub=detail(p.id)
   const status=bust?t('Перебор','Bust'):draw&&(top||!winners.length)?t('Ничья','Tie'):
    top?t('Победа','Winner'):t('Поражение','Loss')
   return '<div class="pt-standing'+(top&&!draw?' first':'')+'">'+PlaySurface.avatar(p)+'<div><strong>'+esc(p.name)+
    (p.id===id&&!shared?t(' · вы',' · you'):'')+'</strong>'+(sub?'<small>'+sub+'</small>':'')+'</div><b>'+status+'</b></div>'
  }).join('')
  const standings=rows?'<div class="pt-standings">'+rows+'</div>':''
  const summary='<section class="pt-finish" data-outcome="'+state+'"><div class="pt-final" role="status">'+
    emblem(state)+(title?'<span>'+title+'</span>':'')+'<h1 tabindex="-1">'+heading+'</h1></div>'+
    (poker?'<div class="pk-summary">'+standings+'<p class="pk-decision">'+esc(poker.reason)+'</p></div>':standings)+
    '<div class="pt-final-actions">'+actions+'</div></section>'
  const review=body?'<details class="pt-review" data-draft="pt-review-'+(v.step??'last')+'"><summary>'+ui.icon('cards')+
    t('Стол в конце партии','Final table')+'</summary>'+body+'</details>':''
  const inline=game==='story'||(game==='flow'&&!v.table)
  return '<div class="pt-conclusion'+(inline?' pt-inline':'')+'">'+summary+(inline?body:review)+'</div>'
 }
 window.PlaySurface.result=result
})()

// Fan positions are dimensionless. CSS computes the card width and overlap
// against the current hand container even inside a previously closed panel.
PlaySurface.layoutHands=function(root,scrolls){
 const hands=root.querySelectorAll('.du-hand,.cl-hand,.mr-hand,.cl-pocket .pk-hand,.kc-hand,.fp-hand')
 hands.forEach((hand,index)=>{
  const count=hand.childElementCount
  if(!count)return
  hand.dataset.fan=''
  hand.style.setProperty('--fan-steps',Math.max(1,count-1))
  const spread=Math.min(1,(count-1)/5)*(hand.classList.contains('fp-hand') ? .28 : 1)
  for(const [i,card] of Array.from(hand.children).entries()){
   const x=count===1?0:2*i/(count-1)-1
   card.style.setProperty('--fan-bend',(x*x*spread).toFixed(4))
   card.style.setProperty('--fan-angle',(x*spread*7).toFixed(2)+'deg')
  }
  if(scrolls[index])hand.scrollLeft=scrolls[index]
  if(hand.classList.contains('du-hand'))Durak.bindPreview(hand)
  const picked=hand.querySelector('.kc-card.picked')
  if(picked){
   // Keep the entire selection inside the scrollable fan, including its outline.
   const card=picked.getBoundingClientRect(),area=hand.getBoundingClientRect()
   const left=card.left-area.left-6,right=card.right-area.right+6
   hand.scrollLeft+=Math.min(0,left)+Math.max(0,right)
  }
 })
}

// Show the guest's choice immediately. The next host view replaces this
// pending face, including when a stale move is refused or the room pauses.
PlaySurface.pendingMatch=function(root){
 const top=root.querySelector('.kc-center.match .kc-tablecards .kc-card')
 const selected=root.querySelector('.kc-hand .kc-card.picked')
 if(!top||!selected)return
 top.setAttribute('aria-busy','true')
 top.setAttribute('aria-label',selected.getAttribute('aria-label'))
 top.replaceChildren(selected.firstElementChild.cloneNode(true))
 for(const button of selected.parentElement.children)button.disabled=true
 const pending=top.closest('.kc-center').dataset.sending
 const zone=top.closest('.kc-room')
 selected.style.visibility='hidden'
 for(const el of zone.querySelectorAll('.pt-me .pt-tally,.pt-meta,.kc-hand-title strong')){
  el.setAttribute('aria-busy','true')
  el.setAttribute('aria-label',pending)
  el.textContent='…'
 }
 for(const button of zone.querySelectorAll('.kc-actions button'))button.disabled=true
 const prompt=root.querySelector('.kc-room .kc-prompt')
 if(prompt)prompt.textContent=top.closest('.kc-center').dataset.sending
}

// Compare only the visible side of the table. Private hand data never enters a spectator's animation.
PlaySurface.cardMotion=(()=>{
 let last=null
 const active=new Set(),shown=new Set()
 const clear=()=>{for(const el of active)el.remove();active.clear()}
 const center=el=>{
  const r=el?.getBoundingClientRect()
  return r?.width&&r.height?{x:r.left+r.width/2,y:r.top+r.height/2,w:r.width}:null
 }
 function fly(face,from,to,focus,delay=0){
  if(!from||!to||!face&&!focus)return
  const large=focus&&face
  const width=large?Math.min(155,innerWidth*.275,innerHeight*.19):Math.min(100,to.w,innerWidth*.2)
  const el=document.createElement('span')
  el.className='pt-flight'+(face?'':' cl-card cl-back')
  if(large)el.dataset.delivery=''
  el.setAttribute('aria-hidden','true')
  el.style.setProperty('--flight-width',width+'px')
  if(face)el.append(face.cloneNode(true))
  document.body.append(el)
  active.add(el)
  const at=(p,scale,angle,offset,opacity=1)=>({offset,opacity,
   transform:'translate3d('+p.x+'px,'+p.y+'px,0) translate(-50%,-50%) rotate('+angle+'deg) scale('+scale+')'})
  const stop=large?{x:focus.x,y:Math.max(width*.76,Math.min(innerHeight-width*.76,focus.y))}:null
  const frames=[at(from,.45,-12,0,.4)]
  if(large)frames.push(at(stop,1,0,.22),at(stop,1,0,.68))
  frames.push(at(to,Math.min(1,to.w/width),0,.92),at(to,Math.min(1,to.w/width),0,1,0))
  const a=el.animate(frames,{duration:large?1680:face?420:650,delay,easing:'ease-in-out',fill:'both'})
  a.onfinish=a.oncancel=()=>{el.remove();active.delete(el)}
 }
 return (root,snapshot,unlocked=false,session='')=>{
  const hand=snapshot&&root.querySelector('[data-fan]')
  const table=snapshot&&root.querySelector('.pt')
  if(!table||!Element.prototype.animate||document.documentElement.classList.contains('still')||matchMedia('(prefers-reduced-motion: reduce)').matches){
   last=null;clear();return
  }
  const game=snapshot.v?.table?.value
  const chair=id=>root.querySelector('[data-chair="'+CSS.escape(id)+'"]')
  // Two decks can have identical faces. Follow physical copies without
  // changing their face keys, which are also used by personal card skins.
  const faces=el=>new Map(Array.from(el?.querySelectorAll('svg.pt-face[data-card-key], [data-piece] svg.rm-joker')||[],f=>[f.closest('[data-piece]')?.dataset.piece??f.dataset.cardKey,f]))
  const cards=faces(hand),middle=faces(table.querySelector('.pt-content'))
  const key=[snapshot.session||session,snapshot.id,snapshot.game,snapshot.v?.node?.id,game?.number,game?.redeals].join('/')
  const before=last
  last={key,rev:snapshot.rev,cards:new Set(cards.keys()),middle:new Set(middle.keys()),upcard:game?.contract&&center(table.querySelector('.rm-pile [data-piece]')),positions:new Map(Array.from(cards,([k,f])=>[k,center(f)])),turn:game?.turn,recipient:game?.recipient,phase:game?.phase}
  const first=!before||before.key!==key||snapshot.rev<before.rev
  if(first)clear()
  else if(before.rev===snapshot.rev)return
  const area=()=>center(table.querySelector('.pt-content'))||center(table)
  // On a shared phone the recipient sees their first private frame only after unlocking.
  if(first&&!unlocked)return
  const incoming=Array.from(cards).filter(([k])=>first||!before.cards.has(k))
  const got=incoming.find(([,face])=>face.closest('.ts-received'))
  if(got&&!shown.has(key)){
   if(shown.size>=48)shown.delete(shown.values().next().value)
   shown.add(key)
   const face=got[1],sender=face.closest('.ts-received').dataset.from
   fly(face,center(chair(sender))||area(),center(face),area())
   return
  }
  if(first)return
  // Other seats see a back travelling between the players, never the received face.
  if(before.phase==='pass'&&before.recipient&&before.recipient!==snapshot.id&&before.recipient!==game?.recipient){
   fly(null,center(chair(before.turn)),center(chair(before.recipient)),true)
   return
  }
  if(incoming.length>0&&incoming.length<=3&&before.cards.size){
   const stock=center(table.querySelector('.cl-back,.du-back,.mr-stack,.kc-back'))||area()
   incoming.forEach(([k,face],i)=>fly(face,before.middle.has(k)&&before.upcard||stock,center(face),null,85*i))
  }
  const entered=Array.from(middle).filter(([k])=>!before.middle.has(k))
  if(entered.length===1){
   const [key,face]=entered[0]
   const from=before.cards.has(key)
   // Taking the top discard uncovers a stationary card underneath it.
   if(face.closest('.rm-pile')&&before.phase!=='play')return
   const start=from?before.positions?.get(key):center(chair(before.turn))
   if(start)fly(face,start,center(face))
  }
 }
})()
