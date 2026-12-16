'use strict'
;(()=>{
// Purely local test tables, shared with the stdio MCP. A yield is always
// outside the synchronous RNG and flow observer scope, including on failure.
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const seats=n=>Array.from({length:n},(_,i)=>({id:'p'+i,name:'Bot '+(i+1),bot:false}))
const now=()=>performance.now()
const maxTime=3000
// Edges describe possible transitions, not a proof that every predicate can fire.
function reachability(edges,start,ends){
  function visit(graph,roots){
    const seen=new Set(roots)
    for(const id of seen)for(const x of graph.get(id)||[])seen.add(x)
    return seen
  }
  const reverse=new Map([...edges.keys()].map(k=>[k,[]]))
  for(const [a,links] of edges)for(const b of links)reverse.get(b).push(a)
  const reachable=visit(edges,[start]),escapes=visit(reverse,ends)
  return {unreachable:[...edges.keys()].filter(k=>!reachable.has(k)),
    trapped:[...reachable].filter(k=>!escapes.has(k)),canFinish:escapes.has(start)}
}
function graph(p){
 const edges=new Map(p.nodes.map(n=>[n.id,n.type==='scene'?n.options.map(o=>o.next):
   n.type==='end'?[]:['check','roll','purchase'].includes(n.type)?[n.next,n.otherwise]:[n.next]]))
 return reachability(edges,p.start,p.nodes.filter(n=>n.type==='end'||n.type==='move'&&p.strategy?.wins?.length).map(n=>n.id))
}
function limits(p){
 const {min,max}=p.game==='flow'?Games.flow.limits(p):Games[p.game]
 const count=p.game==='flow'?p.roles.reduce((n,r)=>n+r.count,0):2
 const long=p.game==='flow'&&p.nodes.some(n=>n.type==='table'&&n.rules==='backgammon')
 return {min,max,players:Math.min(max,Math.max(min,count)),steps:long?500:200}
}
function stepFlow(s,botSeats){
  const {state:x,pack:p,players}=s
  const n=p.nodes.find(n=>n.id===x.node)
  const id=Games.flow.nextSeat(x,players,p)
  if(!id)return null
  let a
  if(x.paused)a={type:'resume',step:x.step}
  else if(n.type==='table'&&x.table.done)a={type:'table',step:x.step,move:{finish:true}}
  else if(n.type==='table'&&n.rules==='mafia'&&x.table.phase==='talk')a={type:'table',step:x.step,move:{type:'discuss'}}
  else if(n.type==='scene'&&window.standardMatch(p))a={type:'choice',step:x.step,index:0}
  else{
    // Use the ordinary move selector for a simulated human. Keep actual
    // seats, policy and graph unchanged, including packs with bots disabled.
    a=Games.flow.bot(x,id,botSeats,p.bots==='off'?{...p,bots:'high'}:p)
  }
  return a?{id,a}:null
}
function stepStory(s){
  const {state:x,pack:p,players}=s,scene=x.path.at(-1)
  if(x.tie.length)return {id:'p0',a:{type:'decide',scene,index:x.tie[0]}}
  const id=players.find(p=>!Object.hasOwn(x.votes,p.id))?.id
  if(!id)return null
  const choices=p.scenes.find(n=>n.id===scene).choices
  const indices=choices.map((_,i)=>i).filter(i=>!choices[i].requires||choices[i].requires.every(k=>x.path.includes(k)))
  return {id,a:{type:'vote',scene,index:indices[Math.floor(Math.random()*indices.length)]}}
}
function nextAction(s,botSeats){
  if(s.game==='flow')return stepFlow(s,botSeats)
  if(s.game==='story')return stepStory(s)
  if(s.game==='town'&&s.state.phase==='talk')return {id:'p0',a:{type:'discuss'}}
  for(const {id} of s.players){
    const a=Games[s.game].bot(s.state,id,s.players,s.pack)
    if(a)return {id,a}
  }
  return null
}
// Never return the action object, a hand, a role, journal text, or private clues.
function traceStep(s,id,a){
  const x=s.state,entry={step:s.rev,action:a.type}
  if(s.game==='flow')entry.node=x.node.slice(0,28)
  if(s.game==='story')entry.scene=x.path.length
  if(s.game==='route'&&a.type==='roll'){
    entry.player=id
    entry.dice=x.last.dice
    entry.space=x.last.to+1
    entry.event=x.last.event?.kind??null
  }
  return entry
}

// Whitelist public move categories. Never copy a card, voting choice, role,
// private team or text into a report. Seat labels refer to simulated people.
const moveKinds=new Set(['bid','close','contract','deal','draw','give','meld','move','next','pass','play','roll','swap','toggle',
 'take','hit','stand','flip','suit','choose','discuss','finish'])
function coverage(pack,visited){
 let keys,kind
 if(pack.game==='flow'){kind='nodes';keys=pack.nodes.map(n=>n.id)}
 else if(pack.game==='story'){kind='scenes';keys=pack.scenes.map(s=>s.id)}
 else if(pack.game==='route'){kind='spaces';keys=pack.board.points.map((_,i)=>i+1)}
 else return null
 const seen=keys.filter(k=>visited.has(k))
 return {kind,total:keys.length,visited:seen,missed:keys.filter(k=>!visited.has(k)),percent:Math.round(seen.length*100/keys.length)}
}

function* trial(pack,opts,deadline,overall){
 const {players,steps,seed,includeHistory,startStep,historyLength}=opts
 const run={ok:false,status:'error',players,seed,steps:0,trace:[]}
 const isFlow=pack.game==='flow',visited=new Map(),history=[]
 const voting=isFlow?new Set(pack.nodes.filter(n=>n.type==='scene'&&n.mode==='vote').map(n=>n.id)):null
 const mark=k=>{visited.set(k,(visited.get(k)||0)+1);overall.add(k)}
 let entered=[]
 const observe=fn=>isFlow?Games.flow.observe(n=>{entered.push(n.id);mark(n.id)},fn):fn()
 const record=entry=>{
   if(includeHistory&&entry.step>=startStep&&history.length<historyLength)history.push(entry)
 }
 let s
 function finish(status,error){
   run.ok=!['error','stuck'].includes(status)
   run.status=status
   if(error)run.error=error
   if(isFlow&&s)run.node=s.state.node
   if(isFlow&&s&&pack.achievements?.length&&status!=='error'){
     const flow=Games.flow,winners=flow.victors(s.state,s.players,pack)
     run.achievements=pack.achievements.filter(a=>s.players.some(({id})=>
       flow.earned(s.state,pack,id,a,winners.includes(id)))).map(a=>a.id)
   }
   if(pack.game==='route'&&s)run.winners=s.state.winners
   const c=coverage(pack,visited)
   if(c)run.coverage=c
   if(includeHistory){
     run.history=history
     if(history.length&&history.at(-1).step<run.steps)run.nextStep=history.at(-1).step+1
   }
   if(['step-limit','time-limit'].includes(status)){
     // Repeated visits can also be intentional. Never infer a dead end from
     // repetition alone or from waiting for a vote / individual card moves.
     run.repeats=[...visited].filter(([,n])=>n>=3).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([id,count])=>({id,count}))
   }
   return run
 }
 try{
   s=observe(()=>Table.create(pack.game,seats(players),pack))
   if(pack.game==='story')mark(s.state.path[0])
   if(pack.game==='route')mark(1)
   if(['cards','rpg'].includes(pack.game)){
     run.message='Свободный стол и ролевая кампания требуют решений ведущего.'
     return finish('requires-human')
   }
   record({step:0,action:'start',...(isFlow?{node:s.state.node,via:entered}:{})})
   const botSeats=s.players.map(p=>({...p,bot:true}))
   while(!s.state.done&&run.steps<steps){
     if(now()>=deadline)return finish('time-limit')
     const move=nextAction(s,botSeats),from=s.state.node
     entered=[]
     if(!move||!observe(()=>Table.apply(s,move.id,move.a)))return finish('stuck','Не найден допустимый ход на шаге '+(run.steps+1)+'.')
     const {id,a}=move,x=s.state,entry=traceStep(s,id,a)
     run.steps++
     run.trace.push(entry)
     if(run.trace.length>12)run.trace.shift()
     const info={...entry}
     if(isFlow){
       info.from=from
       info.seat=Number(id.slice(1))+1
       info.via=entered
       if(a.type==='table'){
         const k=a.move.finish?'finish':a.move.kind||a.move.type||a.move.move
         if(moveKinds.has(k))info.detail=k
       }
       if(a.type==='choice'&&voting.has(from))info.detail=entered.length?'tally':'vote'
       if(a.type==='roll')info.total=x.last
     }
     if(pack.game==='story'&&entry.scene>visited.size)mark(x.path.at(-1))
     if(pack.game==='route'&&a.type==='roll'){
       mark(x.last.landed+1)
       if(x.last.to!==x.last.landed)mark(x.last.to+1)
     }
     record(info)
     yield
   }
   if(!Table.usable(s))return finish('error','Движок не смог открыть сохранение после симуляции.')
   return finish(s.state.done?'finished':'step-limit')
 }catch{return finish('error','Движок остановился после '+run.steps+' шагов. Проверьте правила переходов.')}
}
function* sequence(pack,options){
 const defaults=limits(pack)
 const {players=defaults.players,steps=defaults.steps,runs=1,seed=1,includeHistory=false,startStep=0,historyLength=50}=options
 const fail=error=>({ok:false,status:'error',steps:0,trace:[],error})
 if(!integer(players,defaults.min,defaults.max))return fail('Число игроков от '+defaults.min+' до '+defaults.max+'.')
 if(!integer(steps,1,500))return fail('Укажите от 1 до 500 шагов.')
 if(!integer(seed,0,4294967295))return fail('Параметр seed — целое число от 0 до 4294967295.')
 if(!integer(runs,1,12))return fail('Укажите от 1 до 12 прогонов.')
 if(!integer(startStep,0,500)||!integer(historyLength,1,501)||typeof includeHistory!=='boolean')return fail('Проверьте параметры истории шагов.')
 const deadline=now()+maxTime,seen=new Set(),results=[]
 let first
 for(let i=0;i<runs;i++){
   // Consecutive LCG seeds have very similar first rolls. Space out the
   // seeds and report each value, so any run can be reproduced individually.
   const runSeed=(seed+Math.imul(i,0x9e3779b9))>>>0
   let state=runSeed
   const rng=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296)
   const task=trial(pack,{players,steps,seed:runSeed,includeHistory:!i&&includeHistory,startStep,historyLength},deadline,seen)
   let part
   do{
     const original=Math.random
     try{Math.random=rng;part=task.next()}finally{Math.random=original}
     if(!part.done)yield i
   }while(!part.done)
   const run=part.value
   first??=run
   const {status,node,repeats,error,achievements}=run
   results.push({seed:runSeed,steps:run.steps,status,...(node?{node}:{}),...(achievements?{achievements}:{}),...(repeats?.length?{repeats}:{}),...(error?{error}:{})})
   if(['time-limit','requires-human','error'].includes(status)||now()>=deadline)break
 }
 if(pack.game==='flow')first.graph=graph(pack)
 if(runs>1)first.batch={requested:runs,results,finished:results.filter(x=>x.status==='finished').length,coverage:coverage(pack,seen)}
 return first
}
function simulate(pack,options={}){
 const gen=sequence(pack,options)
 let step
 do{step=gen.next()}while(!step.done)
 return step.value
}

const api={simulate,graph,reachability,limits}
if(typeof module!=='undefined'&&module.exports){module.exports=api;return}
window.GameSimulator={...api,open,suggest:s=>nextAction(s,s.players.map(p=>({...p,bot:true})))}

// The editor opens this only for a cloned graph. Never join a room, dispatch
// app events, award XP or write to storage. Other game types use the MCP API.
function open(pack,{t,esc,icon,onNode}){
 if(document.getElementById('simulator-dialog'))return
 const d=document.createElement('dialog')
 d.id='simulator-dialog'
 d.setAttribute('aria-labelledby','sim-title')
 const q=s=>d.querySelector(s)
 const labels={
   finished:t('Финиш','Finished'),'time-limit':t('Истекло время','Timed out'),'step-limit':t('Лимит шагов','Step limit'),
   stuck:t('Нет хода','No legal move'),error:t('Ошибка движка','Engine error'),
   bid:t('Торги','Bid'),close:t('Закрытие','Close'),contract:t('Заказ','Contract'),deal:t('Раздача','Deal'),
   draw:t('Набор карт','Draw'),give:t('Передача','Give'),meld:t('Марьяж','Meld'),next:t('Далее','Next'),
   pass:t('Пас','Pass'),play:t('Розыгрыш','Play'),swap:t('Обмен','Swap'),toggle:t('Выбор карты','Pick card'),
   take:t('Взять карты','Take cards'),hit:t('Ещё карту','Hit'),stand:t('Хватит','Stand'),flip:t('Открыть карту','Flip'),
   suit:t('Заказ масти','Pick suit'),choose:t('Решение','Decision'),discuss:t('Обсуждение','Discussion'),
   finish:t('Итог стола','Table result'),vote:t('Голосование','Vote'),tally:t('Итог голосования','Vote result'),
   start:t('Старт','Start'),table:t('Игра за столом','Table move'),choice:t('Выбор','Choice'),
   roll:t('Бросок','Roll'),card:t('Карта','Card'),move:t('Перемещение','Move'),resume:t('Продолжение','Resume')
 }
 const close=t('Закрыть','Close')
 d.innerHTML='<header><div><h2 id="sim-title">'+t('Прогон ботами','Bot test')+'</h2><small>'+esc(pack.title)+'</small></div>'+
   '<button class="btn round" type="button" aria-label="'+close+'" data-sim="close">'+icon('close')+'</button></header>'+
   '<div class="sim-body stack"></div>'
 d.addEventListener('keydown',e=>e.stopPropagation())
 d.addEventListener('close',()=>d.remove(),{once:true})
 d.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(b?.dataset.sim==='close')d.close()
   if(b?.dataset.jump&&onNode){d.close();onNode(b.dataset.jump)}
 })
 document.body.appendChild(d)
 const error=Games.flow.error(pack,t)
 if(error){
   q('.sim-body').innerHTML='<div class="sim-warning" role="alert">'+esc(error)+'</div>'
   d.showModal()
   return
 }
 const bounds=limits(pack),nodes=new Map(pack.nodes.map(n=>[n.id,n]))
 const field=(k,label,val,min,max)=>'<label class="field">'+label+'<input type="number" inputmode="numeric" name="'+k+'" min="'+min+'" max="'+max+'" required value="'+val+'"></label>'
 const start=t('Запустить','Run test')
 q('.sim-body').innerHTML='<form class="sim-form" novalidate>'+
    field('players',t('Игроки','Players'),bounds.players,bounds.min,bounds.max)+
    field('runs',t('Партии','Games'),5,1,12)+field('steps',t('Шаги','Steps'),500,1,500)+
    field('seed',t('Код повтора','Seed'),1,0,4294967295)+
    '<button class="btn primary" type="submit">'+icon('play')+start+'</button></form>'+
    '<small>'+t('Шаги задают лимит на партию. Для повтора укажите тот же код и настройки. Сохранения и опыт не изменятся.','Steps limit each game. Repeat it with the same seed and settings. Saves and XP stay unchanged.')+'</small>'+
    '<div class="sim-status" role="status" hidden></div><div class="sim-report stack" hidden></div>'
 const form=q('.sim-form'),status=q('.sim-status'),report=q('.sim-report')
 const jump=id=>{
   const n=nodes.get(id),label=esc(n?.title||id)
   return onNode?'<button type="button" class="sim-node" data-jump="'+esc(id)+'" title="'+esc(t('Открыть узел ','Open node ')+id)+'">'+label+'</button>':label
 }
 const detail=(list,caption,warning=false)=>!list.length?'':'<details class="sim-group'+(warning?' sim-warning':'')+'"><summary>'+caption+' · '+list.length+'</summary>'+
    '<div class="sim-links">'+list.map(jump).join('')+'</div></details>'
 function awards(results){
   if(!pack.achievements?.length)return ''
   const rows=pack.achievements.map(a=>({a,ids:results.flatMap((r,i)=>r.achievements?.includes(a.id)?[i+1]:[])}))
   return '<details class="sim-group"><summary>'+t('Достижения в тесте','Test achievements')+' · '+rows.filter(x=>x.ids.length).length+' / '+rows.length+'</summary>'+
     rows.map(({a,ids})=>'<div class="sim-award"><b>'+esc(a.title)+'</b><small>'+(ids.length?t('Партии № ','Games ')+ids.join(', '):t('Не получено','Not earned'))+'</small></div>').join('')+'</details>'
 }
 function summary(run){
   const b=run.batch,results=b?.results||[run],finished=b?.finished??Number(run.status==='finished')
   const c=b?.coverage||run.coverage,g=run.graph
   const other=c.missed.filter(k=>!g.unreachable.includes(k)&&!g.trapped.includes(k))
   const repeated=[...new Set(results.flatMap(r=>(r.repeats||[]).map(x=>x.id)))]
   const trouble=results.find(r=>r.status==='error'||r.status==='stuck')
   const timeout=results.some(r=>r.status==='time-limit')||results.length<(b?.requested||1)
   const hitLimit=results.some(r=>r.status==='step-limit')
   const text=timeout?t('За 3 секунды прогон не завершился. Попробуйте меньше партий.','The 3-second test limit was reached. Try fewer games.'):
     trouble?t('Ход не выполнен. Проверьте узел в конце журнала партии.','Move failed. Check the last node in the game log.'):
     hitLimit?t('Достигнут лимит шагов. Посмотрите последние ходы или увеличьте лимит.','Step limit reached. Check the last moves or raise the limit.'):''
   report.innerHTML='<section class="sim-stats"><div><small>'+t('Дошли до финала','Reached an ending')+'</small><b>'+finished+' / '+(b?.requested||1)+'</b></div>'+
     '<div><small>'+t('Посещено узлов','Nodes visited')+'</small><b>'+c.visited.length+' / '+c.total+'</b></div>'+
     '<div><small>'+t('Покрытие','Coverage')+'</small><b>'+c.percent+'%</b></div></section>'+
     (text?'<p class="sim-warning">'+text+'</p>':'')+
     detail(g.trapped,t('Нет пути к финалу','No route to an ending'),true)+
     detail(g.unreachable,t('Недостижимы от старта','Unreachable from start'),true)+
     detail(repeated,t('Часто повторяются','Repeated visits'),true)+
     detail(other,t('Не проверены в этом прогоне','Not visited in this test'))+awards(results)+
     '<section class="stack sim-log"><h3>'+t('Пошаговый журнал','Step by step')+'</h3>'+
     '<select aria-label="'+t('Просмотр партии','View game')+'">'+results.map((r,i)=>
       '<option value="'+i+'">№ '+(i+1)+' · '+labels[r.status]+'</option>').join('')+'</select>'+
     '<div class="sim-timeline"></div></section>'
   report.hidden=false
   const choice=q('.sim-log select')
   choice.addEventListener('change',()=>{
     const r=results[Number(choice.value)]
     if(!choice.value||choice.value==='0'){log(run);return}
     play({...read(),runs:1,seed:r.seed},log)
   })
   log(run)
 }
 function log(run,offset=0){
   const steps=run.history||[],count=20,total=steps.length
   const line=x=>{
     const action=labels[x.detail||x.action]||esc(x.action)
     const path=x.via?.length?x.via:[x.node]
     return '<li><span>'+x.step+'</span><b>'+action+(x.total!==undefined?' · '+x.total:'')+(x.seat?'<small>'+t('Игрок ','Player ')+x.seat+'</small>':'')+'</b>'+
       '<div>'+path.map(jump).join('<span aria-hidden="true"> → </span>')+'</div></li>'
   }
   const target=q('.sim-timeline')
   target.innerHTML='<small>'+t('Шагов ','Steps ')+run.steps+' · '+t('Код повтора ','Seed ')+run.seed+'</small><ol start="'+offset+'">'+steps.slice(offset,offset+count).map(line).join('')+'</ol>'+
     (total>count?'<div class="sim-pages"><button class="btn" type="button" '+(!offset?'disabled':'')+'>'+t('Назад','Back')+'</button>'+
     '<small>'+(offset+1)+'–'+Math.min(total,offset+count)+' / '+total+'</small>'+
     '<button class="btn" type="button" '+(offset+count>=total?'disabled':'')+'>'+t('Далее','Next')+'</button></div>':'')
   target.querySelectorAll('.sim-pages button').forEach((el,i)=>el.onclick=()=>{
     log(run,offset+(i?count:-count))
     q('.sim-log select').focus({preventScroll:true})
     q('.sim-log').scrollIntoView({block:'start'})
   })
 }

 let token=0
 const read=()=>Object.fromEntries([...new FormData(form)].map(([key,v])=>[key,Number(v)]))
 function message(text='',warning=false){
   status.hidden=!text
   status.classList.toggle('sim-warning',warning)
   status.textContent=text
 }
 function play(options,done){
   const id=++token
   const gen=sequence(pack,{...options,includeHistory:true,historyLength:501})
   message(t('Боты за столом…','Testing…'))
   if(done===log)q('.sim-timeline').textContent=t('Повтор партии…','Replaying game…')
   const step=()=>{
     if(id!==token||!d.open)return
     const until=now()+10
     let result
     do{result=gen.next()}while(!result.done&&now()<until)
     if(!result.done){setTimeout(step,0);return}
     message()
     done(result.value)
   }
   setTimeout(step,0)
 }
 function reset(){
   token++
   report.hidden=true
   message()
   for(const input of form.querySelectorAll('input'))input.removeAttribute('aria-invalid')
 }
 function run(){
   reset()
   const invalid=form.querySelector('input:invalid')
   if(invalid){
     invalid.setAttribute('aria-invalid','true')
     invalid.focus()
     message(t('Введите целое число от ','Enter a whole number from ')+invalid.min+t(' до ',' to ')+invalid.max+'.',true)
     return
   }
   play(read(),summary)
 }
 form.addEventListener('input',reset)
 form.addEventListener('submit',e=>{e.preventDefault();run()})
 d.showModal()
 run()
}
})()
