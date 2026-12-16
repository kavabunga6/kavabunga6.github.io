'use strict'
// Presentation follows the seat's rendered state. It never advances the game
// or reads a full deck, another hand, an invitation or a private roll.
window.createExperience=function({t,esc,icon,read,store,show,root,handle,tabletopArt}){
 const options=read('experience',{})
 const prefs={volume:Number.isInteger(options.volume)?Math.max(0,Math.min(100,options.volume)):32,
   audio:options.audio===true,motion:options.motion!==false,
   vibrate:options.vibrate===true,awake:options.awake!==false}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const motion=()=>prefs.motion&&!reduced.matches
 const setMotion=()=>{document.documentElement.classList.toggle('still',!motion())}
 setMotion()
 reduced.addEventListener?.('change',setMotion)
 const save=()=>{if(!store('experience',prefs))show(t('Настройка действует до перезагрузки.','This setting lasts until you reload.'))}
 let ctx,output,noise
 const available=window.AudioContext||window.webkitAudioContext
 function unlock(){
   if(!prefs.audio||!prefs.volume||!available)return
   try{
     if(!ctx){
       ctx=new available()
       output=ctx.createGain()
       output.connect(ctx.destination)
       noise=ctx.createBuffer(1,Math.floor(ctx.sampleRate*.25),ctx.sampleRate)
       const samples=noise.getChannelData(0)
       let seed=4271
       for(let i=0;i<samples.length;i++){
         seed=(seed*16807)%2147483647
         samples[i]=seed/1073741824-1
       }
     }
     if(ctx.state==='suspended')ctx.resume().catch(()=>{})
   }catch{}
 }
 for(const type of ['pointerdown','keydown','click'])document.addEventListener(type,unlock,{capture:true,passive:true})
 function tone(start,freq,length,gain,kind='sine',end=freq){
   const env=ctx.createGain(),source=kind==='noise'?ctx.createBufferSource():ctx.createOscillator()
   if(kind==='noise'){
     source.buffer=noise
     const filter=ctx.createBiquadFilter();filter.type='bandpass';filter.frequency.value=freq;filter.Q.value=.85
     source.connect(filter);filter.connect(env)
   }else{
     source.type=kind
     source.frequency.setValueAtTime(freq,start)
     source.frequency.exponentialRampToValueAtTime(end,start+length)
     source.connect(env)
   }
   env.connect(output)
   env.gain.setValueAtTime(.0001,start)
   env.gain.exponentialRampToValueAtTime(gain,start+.005)
   env.gain.exponentialRampToValueAtTime(.0001,start+length)
   source.onended=()=>{source.disconnect();env.disconnect()}
   source.start(start);source.stop(start+length+.01)
 }
 function sound(which){
   if(!prefs.audio||!prefs.volume||!ctx||!output||document.hidden||ctx.state==='closed')return
   try{
     const now=ctx.currentTime+.012
     output.gain.setTargetAtTime(prefs.volume/100,ctx.currentTime,.008)
     if(which==='deal'||which==='card'){
       for(let i=0;i<(which==='deal'?4:1);i++){
         tone(now+i*.068,2600+i*210,.115,.25,'noise')
         tone(now+i*.068+.02,570,.055,.09,'triangle',180)
       }
     }else if(which==='dice'){
       for(const [i,d] of [0,.056,.132,.227,.365].entries()){
         tone(now+d,930+i*50,.07,.17-i*.02,'triangle',240)
         tone(now+d,3200,.048,.22-i*.02,'noise')
       }
     }else if(which==='move'){
       tone(now,540,.12,.19,'triangle',190);tone(now+.015,1570,.06,.12,'noise')
     }else{
       const notes=which==='join'?[740,988]:which==='start'?[392,494,587]:
         which==='win'?[523,659,784,1047]:which==='award'?[784,1047,1319]:which==='turn'?[659,880]:[440,330]
       notes.forEach((f,i)=>tone(now+i*.096,f,i===notes.length-1?.46:.24,.125))
     }
   }catch{}
 }
 const native=window.Native
 const haptics=!!native?.tap||!!(navigator.maxTouchPoints&&navigator.vibrate)
 function tap(){
   if(!haptics||!prefs.vibrate||document.hidden)return
   try{if(native?.tap)native.tap();else navigator.vibrate(45)}catch{}
 }
 // Match membership, not connection count. Repaints, viewers, bots and
 // reconnects to an existing seat must not sound like a new participant.
 let seats=null,session=null,activeSeat=null
 function lobby(s){
   const next=new Set(s.players.filter(p=>!p.bot).map(p=>p.id))
   if(seats&&!s.role&&[...next].some(id=>id!==s.id&&!seats.has(id)))sound('join')
   seats=next
   session=null
   activeSeat=null
 }
 function alerts(s){
   const v=s.v,table=v.table?.value||v
   const started=session!==s.session
   const wasInLobby=!!seats
   seats=null
   session=s.session
   if(s.done||v.done||v.table?.done||s.paused||s.role)return
   // Mafia uses a round number and simultaneous choices. Only the classic
   // board engines use a numeric turn as an index into the player list.
   const social=s.game==='town'||v.node?.rules==='mafia'
   const turn=['draughts','cards','match'].includes(s.game)?s.players[table.turn]?.id:table.turn
   const actionable=social?table.options?.length>0:turn===s.id&&v.can!==false
   const mine=actionable&&!s.standIns?.some(p=>p.active&&p.id===s.id)
   if(started){
     if(s.players.length>1&&(wasInLobby||s.rev===0))sound('start')
   }else if(mine&&activeSeat!==s.id){
     sound('turn')
     tap()
   }
   activeSeat=mine?s.id:null
 }
 const canStayAwake=!!(native?.keepAwake||navigator.wakeLock?.request)
 let inGame=false,away=false,awake=native?.keepAwake?null:false,lock=null,requesting=false
 function keepAwake(){
   const wanted=inGame&&prefs.awake&&!away&&!document.hidden
   if(!canStayAwake||awake===wanted)return
   awake=wanted
   if(native?.keepAwake){native.keepAwake(awake);return}
   if(!awake){
     const old=lock
     lock=null
     old?.release().catch(()=>{})
     return
   }
   if(requesting)return
   requesting=true
   // A screen request can outlive the game, e.g. while a permission dialog is open.
   navigator.wakeLock.request('screen').then(token=>{
     if(!awake||document.hidden)return token.release()
     lock=token
     token.addEventListener('release',()=>{if(token===lock)lock=null},{once:true})
   }).catch(()=>{
     if(awake)show(t('Устройство не разрешило удерживать экран включённым.','This device could not keep the screen awake.'))
   }).finally(()=>{requesting=false})
 }
 document.addEventListener('visibilitychange',keepAwake)
 window.addEventListener('pagehide',()=>{away=true;keepAwake()})
 window.addEventListener('pageshow',()=>{away=false;keepAwake()})
 const html=document.documentElement
 const canExpand=!!(native?.fullScreen||document.fullscreenEnabled&&html.requestFullscreen||
   document.webkitFullscreenEnabled&&html.webkitRequestFullscreen)
 let expanded=false
 const isExpanded=()=>native?.fullScreen?expanded:!!(document.fullscreenElement||document.webkitFullscreenElement)
 const screenLabel=()=>isExpanded()?t('Выйти из полного экрана','Exit fullscreen'):t('На весь экран','Fullscreen')
 function screenButton(compact=false){
   if(!canExpand)return ''
   const label=screenLabel()
   return '<button class="btn ex-screen'+(compact?' round':'')+'" type="button" data-go="fullScreen" title="'+label+'" aria-label="'+label+'">'+
    '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5m6 0h5v5M4 15v5h5m6 0h5v-5"/></svg>'+
    (compact?'':'<span>'+label+'</span>')+'</button>'
 }
 function screenChanged(){
   if(!isExpanded())expanded=false
   for(const b of document.querySelectorAll('.ex-screen')){
     b.title=screenLabel()
     b.setAttribute('aria-label',b.title)
     const label=b.querySelector('span')
     if(label)label.textContent=b.title
   }
 }
 async function fullScreen(){
   if(!canExpand)return
   const next=!isExpanded()
   try{
     if(native?.fullScreen)native.fullScreen(next)
     else if(next)await (html.requestFullscreen||html.webkitRequestFullscreen).call(html)
     else await (document.exitFullscreen||document.webkitExitFullscreen).call(document)
     expanded=next
     screenChanged()
   }catch{show(t('Полноэкранный режим недоступен.','Fullscreen is unavailable.'))}
 }
 for(const event of ['fullscreenchange','webkitfullscreenchange'])document.addEventListener(event,screenChanged)
 const fxLabel=()=>t('Звук и экран','Sound and display')
 function dialog(id,title){
   if(document.getElementById(id))return
   const d=document.createElement('dialog')
   d.id=id;d.className='ex-dialog'
   d.setAttribute('aria-labelledby',id+'-heading')
   d.innerHTML='<header><h2 id="'+id+'-heading">'+title+'</h2><button class="btn round" type="button" aria-label="'+t('Закрыть','Close')+'" data-ex="close">'+icon('close')+'</button></header><div class="ex-content"></div>'
   d.addEventListener('click',event=>{if(event.target.closest('[data-ex=close]'))d.close()})
   d.addEventListener('close',()=>d.remove(),{once:true})
   document.body.appendChild(d)
   return d
 }
 const button=(key,title,pic,style='')=>'<button type="button" class="btn '+style+'" data-ex="'+key+'">'+(pic?icon(pic):'')+'<span>'+title+'</span></button>'
 const soundIcon=()=>'<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM16 8a6 6 0 0 1 0 8M19 5a10 10 0 0 1 0 14"/></svg>'
 function settings(){
   const d=dialog('fx-dialog',fxLabel())
   if(!d)return
   const toggle=(key,title,note,checked)=>'<label class="pt-pref"><span><strong>'+title+'</strong><small>'+note+'</small></span><input type="checkbox" role="switch" name="'+key+'" '+(checked?'checked':'')+'></label>'
   d.querySelector('.ex-content').innerHTML=toggle('audio',t('Игровые звуки','Game sounds'),available?
     t('Новый игрок, начало партии, ваш ход и действия на столе.','New players, game start, your turn and table actions.'):t('На этом устройстве звук недоступен.','Audio is unavailable on this device.'),prefs.audio)+
    '<div class="ex-volume"><label for="ex-volume">'+t('Громкость','Volume')+'</label><output for="ex-volume">'+prefs.volume+'%</output>'+
    '<input id="ex-volume" type="range" min="0" max="100" step="1" value="'+prefs.volume+'"></div>'+
    '<div class="ex-samples">'+button('deal',t('Карты','Cards'),'cards')+button('dice',t('Кубик','Dice'),'dice')+button('award',t('Награда','Award'),'crown')+'</div>'+
    '<small class="ex-note">'+t('Громкость записей автора настраивается отдельно.','The volume of game clips is separate.')+'</small>'+
    '<div class="ex-options">'+
    (haptics?toggle('vibrate',t('Вибрация','Vibration'),t('Короткий сигнал, когда наступает ваш ход.','A short pulse when it’s your turn.'),prefs.vibrate):'')+
    toggle('motion',t('Анимации','Animations'),reduced.matches?t('Отключены в настройках устройства.','Reduced motion is on for this device.'):
      t('Раздача карт, броски и движение фишек.','Dealing cards, rolling dice and moving pieces.'),motion())+
    (canStayAwake?toggle('awake',t('Не гасить экран','Keep screen awake'),t('Пока идёт партия и игра открыта на экране.','While the game is in progress and visible.'),prefs.awake):'')+
    '</div>'
   const audio=d.querySelector('[name=audio]'),animate=d.querySelector('[name=motion]'),range=d.querySelector('input[type=range]')
   const update=()=>{
     range.disabled=!available||!prefs.audio
     for(const b of d.querySelectorAll('.ex-samples button'))b.disabled=range.disabled||!prefs.volume
     if(output)output.gain.setTargetAtTime(prefs.audio?prefs.volume/100:0,ctx.currentTime,.008)
     d.querySelector('output').textContent=prefs.volume+'%'
     setMotion()
   }
   audio.disabled=!available
   animate.disabled=reduced.matches
   update()
   d.addEventListener('input',e=>{
     if(e.target===range)prefs.volume=Number(range.value)
     else if(e.target===animate)prefs.motion=animate.checked
     else if(e.target===audio)prefs.audio=audio.checked
     else if(e.target.name==='vibrate'){prefs.vibrate=e.target.checked;tap()}
     else if(e.target.name==='awake'){prefs.awake=e.target.checked;keepAwake()}
     update();save()
   })
   d.addEventListener('change',e=>{if(e.target===audio||e.target===range){unlock();sound('move')}})
   d.querySelector('.ex-samples').addEventListener('click',e=>{
     const b=e.target.closest('button')
     if(!b)return
     sound(b.dataset.ex)
     if(motion())b.querySelector('svg')?.animate([{rotate:'0deg'},{rotate:'-19deg',scale:'1.2'},{rotate:'0deg'}],{duration:280})
   })
   d.showModal()
 }
 function tour(){
   const d=dialog('tour-dialog',t('Как начать','Quick start'))
   if(!d)return
   const body=d.querySelector('.ex-content')
   const paths=[
    ['dice',t('Сыграть сейчас','Play now'),t('На одном экране или с ботами','Share a screen or play bots'),
     t('Выберите игру в библиотеке. Для первой партии в «Дурака» оставьте два места и включите ботов. Карты для хода будут подсвечены.','Choose a game in the library. For a first game of Durak, keep two seats and turn bots on. Playable cards will be highlighted.'),
     t('Открыть «Дурака»','Open Durak'),'example:durak'],
    ['users',t('Собрать друзей','Invite friends'),t('Создать комнату и выбрать игру','Create a room and pick a game'),
     t('Выберите способ подключения, введите имя и создайте комнату. Отправьте друзьям приглашение, подтвердите их заявки и выберите игру.','Choose a connection, enter your name and create a room. Send an invite, approve requests and pick a game.'),
     t('Создать комнату','Create room'),'gather'],
    ['link',t('Присоединиться','Join friends'),t('По ссылке или коду ведущего','Use the host’s link or code'),
     t('Откройте ссылку ведущего или введите код комнаты. Выберите роль, укажите имя и дождитесь подтверждения. Для общего экрана выберите режим ТВ.','Open the host’s link or enter the room code. Select a role, enter your name and wait for approval. Choose TV for a shared display.'),
     t('Войти по коду','Join by code'),'join']
   ]
   if(window.canEditGames)paths.push(['nodes',t('Создать игру','Create a game'),t('Пошаговый мастер или своя схема','Guided setup or an original graph'),
    t('Откройте мастер, выберите тип игры и заполните шаги. В конструкторе можно проверить ветки, запустить пробную партию и сохранить результат в библиотеку.','Open the wizard, choose a game type and follow the steps. In the builder you can test branches, play a trial and save your game to the library.'),
    t('Открыть конструктор','Open builder'),'studio'])
   function list(){
     body.innerHTML='<div class="ex-choices">'+paths.map(([pic,title,desc],i)=>'<button type="button" class="ex-choice" data-path="'+i+'">'+icon(pic)+'<span><b>'+title+'</b><small>'+desc+'</small></span>'+icon('arrow')+'</button>').join('')+'</div>'+
       button('dismiss',t('Готово','Done'),'','quiet')
   }
   let selected=0
   function step(){
     const [pic,title,,desc,label]=paths[selected]
     body.innerHTML='<div class="ex-art">'+tabletopArt()+'</div><h3 tabindex="-1">'+title+'</h3><p>'+desc+'</p><div class="ex-next">'+
      button('back',t('Назад','Back'),'back')+button('start',label,pic,'primary')+'</div>'
     body.querySelector('h3').focus()
   }
   d.addEventListener('click',e=>{
     const b=e.target.closest('button')
     if(!b)return
     if(b.dataset.path!==undefined){selected=Number(b.dataset.path);step();return}
     if(b.dataset.ex==='back'){list();body.querySelectorAll('[data-path]')[selected].focus();return}
     if(!['dismiss','start'].includes(b.dataset.ex))return
     d.close()
     if(b.dataset.ex==='start')handle(paths[selected][5])
   })
   list();d.showModal()
 }
 // Keep the live region even when a scene repaint removes its inline slot.
 const toast=document.getElementById('earned-toast')
 let toastTimer
 function announce(awards){
   if(!awards.length)return
   setTimeout(()=>{
     if(root.dataset.page==='gate'||document.querySelector('#story-finale[open]'))return
     if(!toast)return
     clearTimeout(toastTimer)
     const slot=root.querySelector(matchMedia('(min-width:920px)').matches?'.fp-live .fp-sheet':'.fp-live .fp-body')
     if(slot)slot.prepend(toast)
     else if(toast.parentNode!==document.body)document.body.append(toast)
     const first=awards[0],more=awards.length-1
     toast.innerHTML=icon('crown')+'<div><small>'+t('Достижение получено','Achievement unlocked')+'</small><b>'+esc(first.title)+(more?' +'+more:'')+'</b></div>'
     toast.hidden=false
     if(motion())toast.animate([{opacity:0,translate:'0 -12px'},{opacity:1,translate:'0 0'}],{duration:230,easing:'ease-out'})
     sound('award')
     toastTimer=setTimeout(()=>{
       toast.hidden=true
       toast.replaceChildren()
       if(toast.parentNode!==document.body)document.body.append(toast)
     },3600)
   },0)
 }

 let previous
 function animate(el,frames,duration=320,delay=0){
   if(!el?.animate||!motion()||document.hidden)return
   el.animate(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.22,.74,.27,1)'})
 }
 function jump(from,to,piece){
   if(!motion()||!from||!to||!piece)return
   const a=from.getBoundingClientRect(),b=to.getBoundingClientRect()
   const x=a.left-b.left+(a.width-b.width)/2,y=a.top-b.top+(a.height-b.height)/2
   if(!Number.isFinite(x+y))return
   animate(piece,[{translate:x+'px '+y+'px',scale:'1'},
     {translate:x*.45+'px '+(y*.45-14)+'px',scale:'1.09',offset:.43},
     {translate:'0px 0px',scale:'1'}],250)
 }
 // Moves use absolute indices 0..23. The human-facing labels depend on the
 // viewer and label 24 is a real point, even when move.to === 24 means off.
 function jumpChecker(before,after){
   if(!motion()||!before||after.rev!==before.rev+1||before.variant!==after.variant)return
   const {from,to}=after.last
   if(!Number.isInteger(to)||to<0||to>=24)return
   const side=before.turn==='p0'?1:-1
   const dest=after.board[to]*side
   // Undo restores a previous last move. Require the actual stack changes
   // before animating, and never move the badge representing a tall pile.
   if(dest!==Math.max(0,before.board[to]*side)+1||dest>5)return
   const checker=root.querySelector('.bg-point[data-bg-index="'+to+'"] .bg-disc:last-child')
   if(!checker||checker.classList.contains('bg-onyx')!==(side<0))return
   if(from===-1){
     if(before.bar[before.turn]===after.bar[before.turn]+1)
       jump(root.querySelector('.bg-bar[data-bg-bar="'+before.turn+'"] .bg-disc'),checker,checker)
     return
   }
   if(!Number.isInteger(from)||from<0||from>=24||before.board[from]*side<=0||
      before.board[from]-after.board[from]!==side)return
   const pile=root.querySelector('.bg-point[data-bg-index="'+from+'"] .bg-pile')
   if(!pile)return
   // The old HTML is already gone. Measure the previous top checker at
   // the current zoom and orientation, including an otherwise empty source.
   const origin=document.createElement('i')
   origin.className='bg-disc'
   origin.style.setProperty('--j',Math.min(4,Math.abs(before.board[from])-1))
   origin.style.visibility='hidden'
   pile.append(origin)
   try{jump(origin,checker,checker)}finally{origin.remove()}
 }
 function rollArt(dice){
   if(!Array.isArray(dice))return ''
   return '<div class="ex-roll" aria-hidden="true">'+dice.slice(0,8).map(n=>'<b>'+esc(n)+'</b>').join('')+'</div>'
 }
 function after(page,s,network){
   const newRound=previous?.finish&&page==='play'&&s?.v&&!s.done&&!s.v.table?.done
   if((page==='gate'||newRound||page==='home'||page==='lobby')&&toast&&!toast.hidden){
     clearTimeout(toastTimer)
     toast.hidden=true
     toast.replaceChildren()
     document.body.append(toast)
   }
   inGame=!!(native?.keepAwake&&network&&page==='lobby')||!!(s?.v&&!s.done&&!s.v.done&&!s.v.table?.done&&!s.paused&&
     ['play','gate','tools','menu','cast'].includes(page))
   keepAwake()
   if(page==='home'){
     seats=session=activeSeat=null
     if(expanded&&isExpanded())fullScreen()
   }
   if(inGame&&['play','gate','tools'].includes(page))alerts(s)
   if(!s?.v||s.paused||s.role||!['play','tools'].includes(page)){
     if(['home','lobby','exit','gate'].includes(page))previous=null
     return
   }
   const v=s.v,table=v.table?.value||v,kind=v.node?.rules||s.game
   const key=[s.session,s.id,s.game,kind].join('/')
   const prior=previous?.key===key?previous:null
   const dice=table.kind==='backgammon'?table.rolled?.length:v.phase
   const record=s.log?.at(-1)
   const result=record?.result?JSON.stringify(record):''
   const hand=root.querySelector('[data-fan]')
   const handKeys=hand?[...hand.children].map(c=>c.getAttribute('aria-label')||c.getAttribute('title')||c.textContent.slice(0,80)):[]
   const lastRoll=v.logs?.findLast?.(x=>x.type==='roll')
   const roll=lastRoll?JSON.stringify([lastRoll.round,lastRoll.id,lastRoll.value,lastRoll.dice]):''
   const finish=!!(s.done||v.table?.done)
   previous={key,rev:s.rev,dice,result,handKeys,roll,finish,step:v.step,move:table.rev,
     position:table.kind==='backgammon'||kind==='draughts'?table:null}
   if(page==='tools'){
     if(prior&&result&&s.rev!==prior.rev){
       root.querySelectorAll('.ex-roll b').forEach((el,i)=>spin(el,i))
       sound('dice')
     }
     if(prior)previous.handKeys=prior.handKeys
     return
   }
   if(prior&&s.rev===prior.rev&&finish===prior.finish)return
   if(finish){
     if(prior&&!prior.finish)sound(root.querySelector('[data-outcome="win"]')?'win':'end')
     return
   }
   let effect=''
   if(handKeys.length){
     const newCards=[]
     const rest=prior?.handKeys.slice()||[]
     handKeys.forEach((card,i)=>{
       const pos=rest.indexOf(card)
       if(pos>=0)rest.splice(pos,1)
       else newCards.push(i)
     })
     if(newCards.length){
       const step=Math.min(48,310/newCards.length)
       newCards.forEach((i,j)=>{
         const el=hand.children[i]
         // Keep the fan's transform and pointer hit boxes intact.
         const face=el.querySelector('.pt-face,.dk-face,img,svg')||el
         animate(face,[{opacity:.12,translate:'-14px -26px',rotate:'-11deg'},
          {opacity:1,translate:'0 0',rotate:'0deg'}],260,step*j)
       })
       effect=newCards.length>1?'deal':'card'
     }else if(rest.length)effect='card'
   }
   if(prior?.position?.board&&kind==='draughts'&&table.last?.length>=2){
     const [a,b]=table.last.slice(-2)
     if(prior.position.board[a]&&!prior.position.board[b]&&!table.board[a]&&table.board[b]){
       const from=root.querySelector('.kd-square[data-square="'+a+'"]')
       const to=root.querySelector('.kd-square[data-square="'+b+'"]')
       jump(from,to,to?.querySelector('.kd-piece'));effect='move'
     }
   }
   if(table.kind==='backgammon'){
     if(dice&&!prior?.dice){
       root.querySelectorAll('.bg-dice .bg-die').forEach(spin)
       effect='dice'
     }else if(prior&&table.rev!==prior.move&&table.last?.from!==undefined){
       jumpChecker(prior.position,table);effect='move'
     }
   }
   if(prior&&s.game==='route'&&v.last&&v.phase!=='roll'&&v.step!==prior.step){
     root.querySelectorAll('.rp-dice .rp-die').forEach(spin)
     effect='dice'
   }
   if(prior&&roll&&roll!==prior.roll){
     animate(root.querySelector('.fp-recent,.fp-entry'),[{translate:'0 -6px',opacity:.25},{translate:'0 0',opacity:1}])
     effect='dice'
   }
   if(effect)sound(effect)
 }
 function spin(el,i){
   animate(el,[{rotate:'-170deg',translate:'0 -9px',scale:'.84'},
    {rotate:'12deg',translate:'0 1px',scale:'1.08',offset:.58},
    {rotate:'-6deg',translate:'0 -5px',scale:'1',offset:.78},
    {rotate:'0deg',translate:'0 0',scale:'1'}],450,i*38)
 }
 return {settings,fxLabel,soundIcon,tour,announce,after,rollArt,lobby,screenButton,fullScreen}
}
