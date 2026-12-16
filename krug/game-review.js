'use strict'
// A short, per-seat replay kept in memory. Never store an authoritative room,
// connection data, a pack, or a previous player's view on a shared device.
;(()=>{
 let session='',frames=[],length=0
 const key=s=>JSON.stringify([s.session,s.game,s.id])
 function clear(){
   session='';frames=[];length=0
   document.getElementById('game-review')?.close()
 }
 function remember(s,shared){
   if(!s?.session||!s.v||s.role||shared||s.v.ledger){clear();return}
   if(session!==key(s)||frames.at(-1)?.rev>s.rev){clear();session=key(s)}
   if(s.paused||frames.at(-1)?.rev===s.rev)return
   const {game,id,players,hostId,cover,rev,v,done}=s
   const json=JSON.stringify({game,id,players,hostId,cover,rev,v,done})
   if(json.length>3000000)return
   frames.push({rev,json});length+=json.length
   while(frames.length>150||length>6000000)length-=frames.shift().json.length
 }
 const available=s=>s&&key(s)===session&&frames.length>1
 const makeButton=(k,text,style='')=>'<button type="button" class="btn '+style+'" data-review="'+k+'">'+text+'</button>'
 function open(s,env,training){
   if(document.getElementById('game-review')||(!training&&!available(s)))return
   const {t,esc:e,icon}=env
   const history=training?[]:frames.slice()
   let index=0,local={},timer=null,model,advice,current,ui,rummy
   const dialog=document.createElement('dialog')
   dialog.id='game-review'
   dialog.setAttribute('aria-labelledby','gr-title')
   const title=training?t('Тренировка за столом','Table practice'):t('Повтор ходов','Move replay')
   const back=makeButton('prev',icon('back')+t('Назад','Back'))
   dialog.innerHTML='<header><div><h2 id="gr-title">'+title+'</h2><small>'+
     (training?t('Учебная партия. Ваши ходы здесь не влияют на игру и счёт.','Practice only. Your actual game and score stay unchanged.'):
      t('Что было видно вам на этом устройстве. До 150 последних ходов.','What you saw on this device. Up to 150 recent moves.'))+
     '</small></div><button type="button" class="btn round" aria-label="'+t('Закрыть','Close')+'" data-review="close">'+icon('close')+'</button></header>'+
     '<div class="gr-tools">'+back+(training?makeButton('reset',t('Сначала','Restart'))+makeButton('demo',t('Показать ход','Show a move'),'primary'):
       '<input type="range" min="0" max="'+(history.length-1)+'" step="1" value="0" aria-label="'+t('Позиция в партии','Position in game')+'">'+
       makeButton('auto',t('Смотреть','Play'),'primary')+makeButton('next',t('Далее','Next')+icon('arrow')))+
     '</div><div class="gr-notice" role="status"></div><div class="gr-scroll"><div class="gr-board play"'+(training?'':' inert')+'></div></div>'
   const board=dialog.querySelector('.gr-board'),status=dialog.querySelector('.gr-notice')
   const btn=k=>dialog.querySelector('[data-review="'+k+'"]'),slider=dialog.querySelector('input[type=range]')
   function stop(){clearInterval(timer);timer=null;if(btn('auto'))btn('auto').textContent=t('Смотреть','Play')}
   function reset(){
     const players=s.players.map(({id,avatar},i)=>({id,avatar,name:t('Игрок ','Player ')+(i+1),bot:false}))
     model=Table.create(s.game,players,structuredClone(training))
     history.length=0;local={};index=0
     render()
   }
   function nextPlayer(){
     if(model.state.done)return current?.id||'p0'
     try{advice=GameSimulator.suggest(model)}catch{advice=null}
     if(advice)return advice.id
     const {state:x,players,game,pack}=model
     if(game==='flow')return Games.flow.nextSeat(x,players,pack)||'p0'
     if(game==='rpg')return x.order[x.cursor]?.id||'p0'
     return typeof x.turn==='string'?x.turn:players[x.turn]?.id||'p0'
   }
   function message(v){
     const n=v.node
     if(current.done)return t('Тренировка завершена. Повторите любой ход или начните заново.','Practice finished. Go back or start over.')
     if(v.board?.atlas?.tile)return t('Сначала поверните тайл, затем выберите подходящее место и подтвердите.','Rotate the tile, select a matching space and confirm.')
     if(n?.type==='move')return t('Выберите подсвеченную клетку. Сверьте стоимость со своим запасом хода.','Select a highlighted space and check its cost against your allowance.')
     if(n?.type==='roll'||v.phase==='roll')return t('Бросьте кубик и посмотрите, как изменится положение.','Roll the die and see what changes.')
     if(n?.type==='card')return t('Выберите доступную карту и проверьте, как изменится рука.','Pick a legal card and see how your hand changes.')
     if(n?.type==='scene')return t('Прочитайте задание и выберите вариант. Можно вернуться и проверить другой ответ.','Read the prompt and choose an option. Go back to try a different answer.')
     if(v.table?.value?.phase==='bid')return t('Выберите ставку или пас. Кнопка «Показать ход» разыграет один пример.','Bid or pass. Show a move plays one example.')
     if(n?.rules==='mafia'||s.game==='town')return t('Посмотрите роль и выполните действие текущего этапа.','Check the role and complete the current action.')
     return t('Сделайте ход за этого игрока или посмотрите пример. Ход можно отменить.','Play as this seat or watch a sample move. You can undo it.')
   }
   function render(){
     if(training){
       advice=null
       current=Table.snapshot(model,nextPlayer())
       btn('demo').disabled=!advice||current.done
       btn('prev').disabled=!history.length
       status.textContent=current.players.find(p=>p.id===current.id).name+' · '+message(current.v)
     }else{
       current=JSON.parse(history[index].json)
       btn('prev').disabled=index===0;btn('next').disabled=index===history.length-1
       slider.value=index
       status.textContent=(index+1)+' / '+history.length+' · '+(current.v.node?.title||title)+' · '+t('Ход ','Move ')+current.rev
     }
     const v=current
     ui={...env,local,players:v.players,id:v.id,host:v.id===v.hostId,hostId:v.hostId,rev:v.rev,pack:{},shared:false,oneDevice:false,
       standIns:[],hints:true,standard:!!v.v.series,avatar:PlaySurface.avatar,autoMeldField:()=>'',cover:v.cover||v.game,
       reject:reason=>'data-reject="'+e(reason)+'"'}
     ui.table=opts=>PlaySurface.table(ui,opts)
     board.innerHTML=Games[v.game].render(v.v,ui)
     if(training&&v.v.board?.atlas)AtlasPlay.mount(board,v,ui)
     if(!training){
       // The preview has no interactive targets, including nested forms.
       for(const el of board.querySelectorAll('button,input,textarea,select'))el.disabled=true
       for(const el of board.querySelectorAll('details'))if(el.querySelector('.at-game'))el.open=true
     }else{
       for(const el of board.querySelectorAll('[data-go],form:not([data-act]) button,[data-ts-write]'))el.disabled=true
       if(v.v.table?.done&&!v.done)board.insertAdjacentHTML('beforeend',makeButton('demo',t('Перейти к итогам','Finish round'),'primary'))
     }
     for(const el of board.querySelectorAll('[id]'))el.removeAttribute('id')
     requestAnimationFrame(()=>{if(dialog.open)PlaySurface.layoutHands(board,[])})
   }
   function attempt(id,action){
     if(!training||model.state.done)return
     const before=JSON.stringify({state:model.state,rev:model.rev,log:model.log,rolls:model.rolls})
     if(!Table.apply(model,id,action)){
       status.textContent=t('Такой ход сейчас недоступен. Попробуйте другое действие.','That move is unavailable. Try another action.');return
     }
     history.push(before)
     while(history.length>30||history.length>1&&history.reduce((a,x)=>a+x.length,0)>3000000)history.shift()
     local={};render()
   }
   function advance(){
     if(index<history.length-1){index++;render()}
     if(index===history.length-1)stop()
   }
   if(slider)slider.oninput=()=>{stop();index=Number(slider.value);render()}
   dialog.addEventListener('click',ev=>{
     const b=ev.target.closest('button')
     if(!b||b.disabled)return
     const k=b.dataset.review
     if(k==='close')return dialog.close()
     if(k==='auto'){
       if(timer)return stop()
       if(index===history.length-1){index=0;render()}
       btn('auto').textContent=t('Пауза','Pause')
       timer=setInterval(advance,1450);return
     }
     stop()
     if(k==='next')return advance()
     if(k==='prev'){
       if(training){if(!history.length)return;Object.assign(model,JSON.parse(history.pop()));local={}}
       else index=Math.max(0,index-1)
       return render()
     }
     if(!training)return
     if(k==='reset')return reset()
     if(k==='demo'&&advice)return attempt(advice.id,advice.a)
     if(b.dataset.reject){status.textContent=b.dataset.reject;return}
     if(b.dataset.local){local[b.dataset.local]=b.dataset.value;return render()}
     if(b.dataset.rm){ContractRummy.choose(b.dataset.rm,current.v.table.value);return render()}
     if(b.dataset.tsStep){const field=b.form.elements.value;b.dataset.tsStep==='1'?field.stepUp():field.stepDown();return}
     if(b.dataset.act)return attempt(current.id,JSON.parse(b.dataset.act))
   })
   dialog.addEventListener('submit',ev=>{
     ev.preventDefault()
     const form=ev.target
     if(!training||!form.dataset.act)return
     const act=JSON.parse(form.dataset.act)
     if(form.matches('.ts-amount'))act.move.value=form.elements.value.valueAsNumber
     else Object.assign(act,Object.fromEntries(new FormData(form)))
     attempt(current.id,act)
   })
   dialog.addEventListener('close',()=>{stop();dialog.remove();if(rummy)ContractRummy.selection(rummy);env.resume()},{once:true})
   if(s.v.node?.rules==='rummy')rummy=ContractRummy.selection()
   document.body.append(dialog)
   dialog.showModal();env.guardOverlay(dialog)
   if(training)reset();else render()
 }
 window.GameReview={remember,available,open,clear}
})()