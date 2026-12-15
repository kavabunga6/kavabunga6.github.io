'use strict'
// One game of long narde or backgammon. Absolute points run from the white
// head (0) to the end of White's home (23). A move uses exactly one die.
;(()=>{
 const BAR=-1,OFF=24,white='p0',black='p1'
 const other=id=>id===white?black:white
 const sign=id=>id===white?1:-1
 // Conversion in either direction between a board index and progress (0..23).
 const point=(variant,id,i)=>id===white?i:variant==='short'?23-i:(i+12)%24
 const numberAt=(variant,id,i)=>i===BAR?BAR:i===OFF?0:24-point(variant,id,i)
 // Saved steps use the moving player's numbers. Map through the absolute
 // board index so old games and live games face the reader of the journal.
 function orientStep(event,variant,viewer){
  if(event?.kind!=='card.step'||viewer===event.id)return event
  const orient=n=>n===BAR||n===0?n:numberAt(variant,viewer,point(variant,event.id,24-n))
  return {...event,from:orient(event.from),to:orient(event.to)}
 }
 const can=(s,id)=>!s.done&&id===s.turn
 const valid=n=>[undefined,'long','short'].includes(n?.variant)&&[undefined,'roll','white','black'].includes(n?.first)
 const roll=sides=>1+Math.floor(Math.random()*sides)
 function setDice(s,a,b){
  s.rolled=[a,b]
  s.dice=a===b?[a,a,a,a]:[a,b]
 }
 function init(players,n={}){
  if(players.length!==2||players[0].id!==white||players[1].id!==black)throw Error('Two seats required')
  if(!valid(n))throw Error('Invalid backgammon settings')
  const board=Array(24).fill(0)
  const s={variant:n.variant??'long',board,turn:n.first==='black'?black:white,round:1,
   off:{p0:0,p1:0},bar:{p0:0,p1:0},heads:0,rolled:[],dice:[],history:[],last:null,rev:0,
   drawn:(n.first??'roll')==='roll',done:false,winners:[]}
  if(s.variant==='long'){
   board[0]=15
   board[12]=-15
  }else{
   for(const [i,count] of [[0,2],[11,5],[16,3],[18,5]]){
    board[i]=count
    board[23-i]=-count
   }
  }
  if(s.drawn){
   // A tied opening roll is repeated, so sample a uniform ordered pair of
   // distinct numbers directly. White rolled the first die, Black the second.
   const a=roll(6),k=roll(5),b=k>=a?k+1:k
   s.turn=a>b?white:black
   setDice(s,a,b)
  }
  return s
 }
 // A six-point prime is illegal even transiently if all 15 opposing stones
 // are behind it. Examine the opponent's route in travel order, not ours.
 function sealsAll(board,id){
  let consecutive=0
  for(let i=23;i>=0;i--){
   const own=board[point('long',other(id),i)]*sign(id)
   if(own<0)return false
   consecutive=own?consecutive+1:0
   if(consecutive===6)return true
  }
  return false
 }
 function headLimit(s){
  // The opening roll always contains two different dice. A preset starter
  // is a house option: keep the same two-checker exception on their first roll.
  const firstRoll=s.round===2||(!s.drawn&&s.round===1)
  return firstRoll&&s.rolled[0]===s.rolled[1]&&[3,4,6].includes(s.rolled[0])?2:1
 }
 function* branches(s){
  const {board,turn:id,variant,dice}=s,foe=other(id),side=sign(id)
  const long=variant==='long',onBar=s.bar[id]>0,limit=headLimit(s)
  let earliest=24
  for(let i=onBar?BAR:0;i<=(onBar?BAR:23);i++){
   const from=onBar?BAR:point(variant,id,i)
   if(!onBar&&board[from]*side<=0)continue
   earliest=Math.min(earliest,i)
   if(long&&i===0&&s.heads>=limit)continue
   for(let j=0;j<dice.length;j++){
    const die=dice[j]
    if(j&&die===dice[0])continue
    const dest=i+die,to=dest>=24?OFF:point(variant,id,dest)
    if(to===OFF){
     if(earliest<18||dest>24&&earliest!==i)continue
    }else if(board[to]*side<(long?0:-1))continue
    const next=board.slice()
    if(!onBar)next[from]-=side
    const hit=to!==OFF&&next[to]===-side
    if(to!==OFF)next[to]=hit?side:next[to]+side
    if(long&&to!==OFF&&!board[to]&&!s.off[foe]&&sealsAll(next,id))continue
    const rest=dice.slice()
    rest.splice(j,1)
    const bar=onBar||hit?{...s.bar}:s.bar
    if(onBar)bar[id]--
    if(hit)bar[foe]++
    const off=to===OFF?{...s.off,[id]:s.off[id]+1}:s.off
    yield {move:{kind:'move',from,to,die},next:{...s,board:next,dice:rest,bar,off,heads:s.heads+Number(long&&i===0)}}
   }
  }
 }
 // The host looks ahead at most four dice. A locally valid first move may
 // prevent a longer sequence and must then be rejected.
 function longest(s){
  let best=0
  if(s.dice.length)for(const {next} of branches(s)){
   best=Math.max(best,1+longest(next))
   if(best===s.dice.length)break
  }
  return best
 }
 function legal(s,feedback){
  if(s.done||!s.dice.length)return []
  if(s.dice.length>4||!s.dice.every(x=>Number.isInteger(x)&&x>=1&&x<=6))throw Error('Invalid dice')
  let best=0,steps=[],possible=0
  for(const branch of branches(s)){
   possible++
   const size=1+longest(branch.next)
   if(size>best){best=size;steps=[]}
   if(size===best)steps.push(branch)
  }
  if(best===1&&steps.length){
   const high=Math.max(...steps.map(b=>b.move.die))
   if(feedback&&steps.some(b=>b.move.die!==high))feedback.higher=high
   steps=steps.filter(b=>b.move.die===high)
  }else if(feedback&&steps.length<possible)feedback.required=best
  return steps
 }
 function advance(s){
  s.turn=other(s.turn)
  s.round++
  s.heads=0
  s.history=[]
  s.rolled=[]
  s.dice=[]
 }
 function act(s,id,a){
  if(!can(s,id)||!a||typeof a!=='object'||Array.isArray(a))return false
  if(a.kind==='roll'){
   if(s.rolled.length)return false
   setDice(s,roll(6),roll(6))
   s.last=null
  }else if(a.kind==='pass'){
   if(!s.rolled.length||legal(s).length)return false
   s.last={pass:true}
   advance(s)
  }else if(a.kind==='undo'){
   if(!s.history.length)return false
   Object.assign(s,s.history.pop())
  }else if(a.kind==='move'){
   const branch=legal(s).find(({move:m})=>m.from===a.from&&m.to===a.to&&m.die===a.die)
   if(!branch)return false
   const {board,bar,off,heads,dice,last}=s
   s.history.push({board,bar,off,heads,dice,last})
   Object.assign(s,branch.next)
   s.last=branch.move
   if(s.off[id]===15){
    s.done=true
    s.winners=[id]
    s.history=[]
   }else if(!longest(s))advance(s)
  }else return false
  s.rev++
  return true
 }
 function position(s,id,style){
  const side=sign(id),long=s.variant==='long'
  let score=0,run=0
  for(let i=0;i<24;i++){
   const here=point(s.variant,id,i),count=s.board[here]*side
   // Connected blocking points matter in both variants. A single checker
   // is protected in long narde, but vulnerable in short backgammon.
   if(count>=(long?1:2))score+=Math.min(++run,5)
   else run=0
   if(long||count!==1)continue
   for(let die=1;die<=6&&i+die<24;die++){
    if(s.board[point(s.variant,id,i+die)]*side<0){
     score-=style==='careful'?8:style==='bold'?2:5
     break
    }
   }
  }
  return score
 }
 function bot(s,id,players=[]){
  if(!can(s,id))return null
  if(!s.rolled.length)return {kind:'roll'}
  const {botLevel:level,botStyle:style}=players.find(p=>p.id===id)||{}
  const careful=style==='careful',bold=style==='bold',side=sign(id)
  function value(state,m){
   if(m.to===OFF)return 24
   const dest=state.board[m.to]*side,src=state.board[m.from]*side
   if(level==='easy'){
    if(s.variant==='long')return careful?Number(dest===0):bold?m.die:0
    // Even the simplest bot makes pairs. Otherwise two aggressive players
    // can keep sending isolated checkers back to the bar indefinitely.
    return (dest===1?2:0)+(bold&&dest===-1?3:0)+(careful&&src===1?1:0)
   }
   // Hit exposed stones, secure pairs, free the head and bring stragglers home.
   let score=m.from===BAR?12:(24-point(s.variant,id,m.from))*.1
   if(s.variant==='short'){
    if(dest===-1)score+=bold?20:careful?8:14
    if(dest===1)score+=careful?12:6
    if(src===1)score+=3
    if(src===2)score-=careful?7:4
   }else{
    if(src>1&&dest===0)score+=careful?4:2
    if(careful&&src===1&&dest>0)score-=3
    if(bold)score+=m.die
   }
   return score
  }
  let best=-Infinity,action={kind:'pass'}
  for(const {move,next} of legal(s)){
   let score=value(s,move)
   if(level==='hard'){
    // Evaluate the final pair of dice together. Earlier moves in a double
    // use the current position to keep the search bounded on phones.
    const replies=next.dice.length===1&&next.off[id]<15?legal(next):[]
    if(replies.length)score+=Math.max(...replies.map(b=>value(next,b.move)+position(b.next,id,style)))
    else score+=position(next,id,style)
   }
   if(score>best){best=score;action=move}
  }
  return action
 }
 const counts=x=>({p0:Number(x.p0),p1:Number(x.p1)})
 function gamePoints(s){
  const winner=s.winners[0],loser=other(winner)
  if(s.off[loser])return 1
  // A checker in the winner's home, or on the bar, makes a backgammon.
  // In long narde a shutout always scores two.
  if(s.variant==='short'){
   if(s.bar[loser])return 3
   for(let p=18;p<24;p++)if(s.board[point('short',winner,p)]*sign(loser)>0)return 3
  }
  return 2
 }
 function view(s,id){
  const mine=can(s,id),feedback={}
  const moves=mine?legal(s,feedback).map(x=>x.move):[]
  return {kind:'backgammon',variant:s.variant,turn:s.turn,board:s.board.slice(),bar:counts(s.bar),off:counts(s.off),
   round:s.round,rev:s.rev,rolled:s.rolled.slice(),dice:s.dice.slice(),opening:s.drawn&&s.round===1,
   last:s.last?.pass?{skipped:true}:s.last?{from:s.last.from,to:s.last.to,die:s.last.die}:null,
   ...(id==null?{}:{moves,...feedback,undo:mine&&s.history.length>0,
    headUsed:mine&&s.variant==='long'&&s.heads>=headLimit(s)}),done:s.done,winners:s.winners.slice(),
   ...(s.done&&s.winners.length?{points:gamePoints(s)}:{})}
 }
 const dots=['','4','08','048','0268','02468','023568']
 function dieFace(num,spent,dark,t){
  return '<span class="bg-die'+(spent?' bg-used':'')+(dark?' bg-onyx':'')+'" role="img" aria-label="'+
   (spent?t('Сыграно · ','Used · '):t('Кость · ','Die · '))+Number(num)+'">'+
   Array.from(dots[Number(num)]||'',n=>'<i style="grid-area:'+(1+Math.floor(n/3))+'/'+(1+n%3)+'"></i>').join('')+'</span>'
 }
 function rulesText(t,short){
  return [
   short?t('Вы ведёте шашки от пункта 24 к пункту 1. Соперник идёт навстречу. Две его шашки закрывают пункт, а одиночную можно сбить на бар.','Move from point 24 towards point 1. Your opponent moves in the opposite direction. Two opposing checkers block a point. Landing on a single one sends it to the bar.'):
    t('Оба игрока идут против часовой стрелки. Нумерация начинается у вашего дома. С головы на пункте 24 берите одну шашку за ход. При первом броске 3–3, 4–4 или 6–6 можно взять две.','Both players move counterclockwise. Numbers count down towards your home. Move one checker per turn from the head on point 24. On your first roll of 3–3, 4–4 or 6–6 you may take two.'),
   short?t('Пока на баре есть шашки, возвращайте их в дом соперника. Единица ведёт на пункт 24, шестёрка на пункт 19.','Enter all checkers from the bar before moving others. A one enters on point 24, a six on point 19.'):
    t('Пункт с чужой шашкой закрыт. Нельзя даже на один шаг запереть все 15 шашек соперника за шестью пунктами подряд.','Even one opposing checker blocks a point. You cannot trap all 15 of your opponent’s checkers behind six consecutive occupied points, even temporarily.'),
   t('Сыграйте обе кости, если возможно. Если можно сыграть любую, но лишь одну, используйте большую. Дубль даёт четыре шага. После последнего шага ход переходит сопернику.','Play both dice if possible. If either die can be used but both cannot, play the larger. Doubles give four moves. The turn passes automatically after the last move.'),
   t('Соберите все шашки в доме на пунктах 1–6. Снимайте их по значению кости. Если оно выше номера самой дальней шашки, снимайте самую дальнюю. Можно вместо снятия сделать обычный ход в доме. Кто первым снимет 15 шашек, победит.','Bring every checker home to points 1–6. Bear off from the point matching the die, or from the farthest occupied point if the roll exceeds it. You may instead make a legal move within home. First to bear off all 15 wins.'),
   t('Играем одну партию без куба удвоения. Если соперник снял хотя бы одну шашку, победа приносит 1 очко (оин). Если ни одной — 2 очка (марс).','One game without doubling. If the opponent has borne off any checkers, earn 1 point. If none, earn 2 points (gammon).')+
    (short?t(' Если при этом у соперника осталась шашка на баре или в вашем доме, это кокс и 3 очка.',' If they also have a checker on the bar or in your home, earn 3 points (backgammon).'):'')
  ]
 }
 function outcome(points,t){
  return [null,t('Оин · 1 очко','Single · 1 point'),t('Марс · 2 очка','Gammon · 2 points'),t('Кокс · 3 очка','Backgammon · 3 points')][points]
 }
 function render(v,u){
  const {t,players,id,esc:e,icon}=u,side=id===black?black:white,short=v.variant==='short'
  const active=!v.done&&id===v.turn,hints=u.hints!==false,onBar=v.bar[side]>0
  const name=k=>e(players.find(p=>p.id===k)?.name||'')
  const color=k=>k===white?t('Белые','White'):t('Чёрные','Black')
  const number=i=>i===BAR?t('Бар','Bar'):i===OFF?t('Снято','Off'):numberAt(v.variant,side,Number(i))
  const title=short?t('Короткие нарды','Backgammon'):t('Длинные нарды','Long narde')
  const sources=new Set(v.moves.map(m=>m.from))
  // Keep selection local and tie it to the last accepted action.
  const key=i=>Number(v.rev)+'-'+i
  const selected=onBar&&sources.has(BAR)?BAR:[...sources].find(i=>key(i)===u.local?.bgSource)
  const actions=v.moves.filter(m=>m.from===selected)
  const barLabel=t('На баре','On the bar')
  const disc=k=>'<i aria-hidden="true" class="bg-disc'+(k===black?' bg-onyx':'')+'"></i>'
  const seats=players.map(p=>{
   const k=p.id,now=!v.done&&v.turn===k
   const home=v.board.reduce((sum,n,i)=>sum+(n*sign(k)>0&&point(v.variant,k,i)>=18?Math.abs(n):0),0)
   return '<div class="bg-seat'+(now?' bg-now turn-current" aria-current="true':'')+'">'+
    (u.avatar?.(p)||'')+'<div class="bg-person"><strong title="'+name(k)+'">'+name(k)+(id===k?t(' · вы',' · you'):'')+'</strong>'+
    '<small>'+disc(k)+'<span class="bg-color">'+color(k)+'</span></small></div>'+
    '<div class="bg-count"><small>'+t('В доме','Home')+'</small><b>'+home+'</b></div>'+
    '<div class="bg-count" data-bg-off="'+k+'"><small>'+t('Снято','Off')+'</small><b>'+Number(v.off[k])+'/15</b></div></div>'
  }).join('')
  function invalid(i){
   if(!active||!v.rolled.length||!v.moves.length)return 'disabled'
   const occupied=v.board[i]*sign(side)
   if(v.headUsed&&number(i)===24&&occupied>0)return u.reject?.(hints?
    t('С головы уже ходили. Выберите подсвеченную шашку.','Already moved from the head. Pick a highlighted checker.'):
    t('С головы уже ходили. Выберите другую шашку.','Already moved from the head. Pick a different checker.'))||'disabled'
   if(hints)return 'disabled'
   const msg=onBar?t('Сначала верните шашку с бара.','Enter from the bar first.'):
    occupied<(short?-1:0)?t('Пункт закрыт соперником.','Your opponent blocks this point.'):
    occupied>0?t('У этой шашки нет доступного хода.','This checker cannot move.'):
    selected===undefined?t('Выберите свою шашку.','Choose one of your checkers.'):
    t('Сюда нельзя пойти на оставшиеся кости.','The remaining dice do not allow that move.')
   return u.reject?.(msg)||'disabled'
  }
  function pointAction(i){
   const target=actions.find(m=>m.to===i),focus=selected===i,source=sources.has(i)
   const attr=target?u.data(target):source?'data-local="bgSource" data-value="'+(focus?'':key(i))+'" aria-pressed="'+focus+'"':invalid(i)
   return {target,focus,source,attr}
  }
  function cell(i){
   const n=number(i),value=v.board[i],nStones=Math.abs(value),count=Math.min(5,nStones)
   const {target,focus,source,attr}=pointAction(i)
   const recent=i===v.last?.to||i===v.last?.from
   const label=[t('Пункт ','Point ')+n,value?color(value>0?white:black)+' · '+nStones:'',
    focus?t('Выбрано','Selected'):hints&&target?t('Сюда на ','Move here with ')+Number(target.die):''].filter(Boolean).join(' · ')
   const flags=[n%2?'bg-amber':'',focus?'bg-picked':hints&&target?'bg-target':hints&&source?'bg-source':'',
    recent?'bg-recent':'',n<=6?'bg-home':''].filter(Boolean).join(' ')
   let stack=''
   for(let j=0;j<count;j++)stack+='<i class="bg-disc'+(value<0?' bg-onyx':'')+'" style="--j:'+j+'">'+(nStones>5&&j===4?nStones:'')+'</i>'
   return '<button type="button" class="bg-point '+flags+'" data-bg-index="'+i+'" data-point="'+n+'" aria-label="'+e(label)+'" '+attr+'>'+
    '<span class="bg-num">'+n+'</span><span class="bg-pile">'+stack+'</span>'+
    (hints&&target?'<span class="bg-to">'+Number(target.die)+'</span>':'')+'</button>'
  }
  const row=bottom=>'<div class="bg-row'+(bottom?' bg-bottom':'')+'">'+Array.from({length:12},(_,i)=>
    cell(point(v.variant,side,bottom?12+i:11-i))).join('')+'</div>'
  const bar=k=>'<span class="bg-bar'+(onBar&&k===side&&active?' bg-enter':'')+'" data-bg-bar="'+k+'" aria-label="'+barLabel+' · '+color(k)+' · '+Number(v.bar[k])+'">'+
    disc(k)+'<span>'+t('Бар','Bar')+'</span><b>'+Number(v.bar[k])+'</b></span>'
  const left=v.dice.slice(),all=v.rolled[0]&&v.rolled[0]===v.rolled[1]?Array(4).fill(v.rolled[0]):v.rolled
  const dice=all.map((n,j)=>{
   const i=left.indexOf(n)
   if(i>=0)left.splice(i,1)
   return dieFace(n,i<0,v.opening?j===1:v.turn===black,t)
  }).join('')
  const prior=v.last?.skipped?t('Нет хода','No move'):v.last?number(v.last.from)+' → '+number(v.last.to):''
  const center='<div class="bg-rail">'+(short?bar(white):'<span>24 → 1</span>')+
   '<span class="bg-dice">'+(dice||prior||icon('dice'))+'</span>'+
   (short?bar(black):'<span>'+t('Дом','Home')+' 6–1</span>')+'</div>'
  let status='',buttons=''
  const cmd=(m,label,cls)=>'<button type="button" class="btn '+cls+'" '+u.data(m)+'>'+label+'</button>'
  if(v.done){
   status=(outcome(v.points,t)||t('Победитель','Winner'))+' · '+name(v.winners[0])
  }
  else if(active&&!v.rolled.length){
   buttons=cmd({kind:'roll'},icon('dice')+t('Бросить кости','Roll dice'),'primary bg-roll')
  }else if(active&&!v.moves.length){
   status=t('Нет доступных ходов','No legal moves')
   buttons=cmd({kind:'pass'},t('Пропустить ход','Pass turn'),'primary bg-pass')
  }else if(active){
   const off=actions.filter(m=>m.to===OFF)
   status=onBar?t('Верните шашку с бара','Enter a checker from the bar'):
    selected===undefined?t('Выберите шашку','Choose a checker'):
    off.length===actions.length?t('Снимите шашку','Bear off a checker'):t('Выберите пункт','Choose a destination')
   if(v.undo)buttons+=cmd({kind:'undo'},icon('undo')+t('Отмена','Undo'),'bg-undo')
   buttons+=off.map(m=>cmd(m,t('Снять · ','Bear off · ')+Number(m.die),'primary bg-off')).join('')
  }
  const summary=title+' · '+t('Ход ','Turn ')+Number(v.round)
  const constraint=v.higher?t('Обязательна старшая кость · ','Play the higher die · ')+v.higher:
    v.required?t('Обязательных шагов · ','Required moves · ')+v.required:''
  const info=v.opening?[t('Жребий','Opening roll'),color(white)+' '+Number(v.rolled[0]),color(black)+' '+Number(v.rolled[1])].join(' · '):
   active&&hints?constraint:''
  const rules=rulesText(t,short)
  // The number pad and the board dispatch the same move, including a bar entry.
  // Without hints, keep all 24 points equally available for a manual choice.
  function touchPicker(){
   if(!active||!v.moves.length||!v.rolled.length)return ''
   const choosing=selected===undefined
   const prompt=choosing?t('Откуда?','From?'):onBar?t('Куда с бара?','From the bar to…'):
    t('Куда с пункта ','From point ')+number(selected)+t('?',' to…')
   const cancel=choosing||onBar?'':'<button type="button" class="btn" data-local="bgSource" data-value="">'+t('Изменить','Change')+'</button>'
   const keys=[]
   for(let n=24;n>=1;n--){
    const i=point(v.variant,side,24-n)
    if(hints&&!(choosing?sources.has(i):actions.some(m=>m.to===i)))continue
    const {attr}=pointAction(i)
    keys.push('<button type="button" class="btn" data-bg-number="'+n+'" aria-label="'+t('Пункт ','Point ')+n+'" '+attr+'>'+n+'</button>')
   }
   if(!keys.length&&!cancel)return ''
   return '<details class="bg-touch" data-draft="bg-touch"><summary>'+icon('grid')+t('Ход по номеру','Move by number')+'</summary>'+
    '<div class="bg-touch-step"><strong>'+(keys.length?prompt:t('Пункт ','Point ')+number(selected))+'</strong>'+cancel+'</div>'+
    (keys.length?'<div class="bg-touch-keys" role="group" aria-label="'+prompt+'">'+keys.join('')+'</div>':'')+'</details>'
  }
  const picker=touchPicker()
  const controls=buttons?'<div class="bg-buttons">'+buttons+'</div>':picker?
   '<div class="bg-buttons bg-undo-pending"><button type="button" class="btn" disabled>'+icon('undo')+t('Отмена','Undo')+'</button></div>':''
  return '<section class="bg-game" aria-label="'+title+'"><div class="bg-seats">'+seats+'</div>'+
   '<div class="bg-board">'+row(false)+center+row(true)+'</div>'+
   '<div class="bg-actions"><div role="status">'+
   (v.done?'':'<span class="turn-announce">'+t('Ходит ','To play · ')+name(v.turn)+'</span>')+
   '<small>'+summary+'</small>'+(status?'<strong>'+status+'</strong>':'')+
   (info?'<small>'+info+'</small>':'')+'</div>'+controls+'</div>'+picker+
   (!v.done?'<small class="bg-rotate">'+icon('device')+t('Поверните телефон — доска шире','Rotate your phone for a wider board')+'</small>':'')+
   '<details class="panel" data-draft="bg-rules"><summary>'+icon('book')+t('Как играть','How to play')+'</summary>'+
   '<div class="stack">'+rules.map(r=>'<p>'+r+'</p>').join('')+'</div></details></section>'
 }
 // Journal preview follows a pointer, or arrow keys inside the history list.
 // Highlight the public points only. Never change selection or submit a move.
 if(typeof document!=='undefined'){
  const entry='.moves li[data-bg-from]'
  function preview(row){
   const game=document.querySelector('.bg-game')
   if(!game)return
   for(const node of game.querySelectorAll('[data-bg-trace]'))delete node.dataset.bgTrace
   if(!row)return
   const {bgFrom,bgTo,bgSide}=row.dataset
   const side=bgSide===black?black:white
   const mark=(query,kind)=>{
    const node=game.querySelector(query)
    if(node)node.dataset.bgTrace=kind
   }
   mark(bgFrom==='-1'?'[data-bg-bar="'+side+'"]':'[data-point="'+Number(bgFrom)+'"]','from')
   mark(bgTo==='0'?'[data-bg-off="'+side+'"]':'[data-point="'+Number(bgTo)+'"]','to')
  }
  for(const name of ['pointerover','pointerout','focusin','focusout'])document.addEventListener(name,event=>{
   const row=event.target.closest?.(entry)
   if(!row||row.contains(event.relatedTarget))return
   preview(name==='pointerover'||name==='focusin'?row:null)
  })
  document.addEventListener('keydown',event=>{
   if(!['ArrowDown','ArrowUp'].includes(event.key))return
   const list=event.target.closest?.('.moves ol')
   if(!list)return
   const rows=Array.from(list.querySelectorAll('li[data-bg-from]'))
   const next=rows[rows.indexOf(event.target)+(event.key==='ArrowDown'?1:-1)]
   if(next){event.preventDefault();next.focus()}
  })
 }
 window.Backgammon={valid,init,act,can,bot,view,render,rulesText,outcome,numberAt,orientStep}
})()
