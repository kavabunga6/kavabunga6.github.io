'use strict'
// A local game may be passed from hand to hand or watched by the whole group.
// Network spectators are a separate, read-only view (audience.js).
window.PlayModes=(()=>{
 const table=p=>p.nodes?.find(n=>n.type==='table')?.rules
 const publicTurns=p=>(p?.board?.atlas||p?.editorFormat==='quiz')&&Games.flow.canShareTV(p,true)&&
   !p.nodes.some(n=>n.mode==='vote')&&!p.roles.some(r=>r.visibility!=='all'&&(r.secret||p.roles.length>1))
 const openBoard=(game,p)=>['draughts','route'].includes(game)||game==='flow'&&publicTurns(p)||game==='flow'&&
   !p.strategy&&['war','backgammon'].includes(table(p))&&p.nodes.every(n=>n.type!=='table'||['war','backgammon'].includes(n.rules))&&
   !p.nodes.some(n=>n.type==='card'||n.mode==='vote'||n.type==='message')
 function kind(game,p={}){
   if(!game)return 'room'
   if(game==='flow'&&p.strategy&&!publicTurns(p))return 'privateBoard'
   if(game==='town'||game==='flow'&&table(p)==='mafia')return 'night'
   if(game==='flow'&&p.presentation==='party')return 'words'
   if(openBoard(game,p))return 'board'
   if(game==='cards'&&!p.labels)return 'openCards'
   if(game==='story'||game==='rpg')return game
   if(game==='flow'&&!table(p)&&Games.flow.canShareTV?.(p))return 'group'
   return 'paper'
 }
 const privateGame=k=>k==='paper'||k==='night'
 function hint(kind,mode,t,curtain){
   if(mode==='tv'){
     if(curtain&&privateGame(kind))return t('Игра идёт по обычным правилам. Перед каждым ходом все, кроме названного игрока, отворачиваются. На открытом экране его секреты будут видны.','Play by the regular rules. Everyone except the named player must look away before each turn. The revealed screen is visible to anyone watching.')
     switch(kind){
       case 'privateBoard':return t('Перед ходом экран закроется. Пока игрок делает выбор или ставку, остальные отворачиваются. На личных телефонах можно отвечать одновременно.','The screen hides between turns. Look away while another player chooses or bids. Use separate phones to act simultaneously.')
       case 'room':return t('Все смотрят на общий экран. Перед стартом проверьте, потребуются ли настоящие карты или роли.','Everyone watches the same display. Check whether physical cards or roles are needed before starting.')
       case 'night':return t('Раздайте роли на бумаге. Ведущий проводит ночь и голосование вслух. На ТВ будут только этапы и состав игроков.','Deal physical roles. A moderator runs the night and voting aloud. The TV only shows public phases and players.')
       case 'paper':return t('Нужны настоящие карты или задания. Раздайте их сами. На ТВ записывайте очки после каждого раунда.','Use physical cards or prompts. Deal them yourselves. Record each round’s scores on the TV.')
       case 'words':return t('В прямой игре объясняет один, в обратной — вся компания. Перед показом слова угадывающие отворачиваются.','One player gives clues in regular play, everyone else in reverse play. Guessers look away before each reveal.')
       case 'openCards':return t('Открытая игра. Все видят руки друг друга. Для тайной раздачи выберите телефоны.','Open play. All hands are visible. Use phones for hidden hands.')
       case 'rpg':return t('Ведущий управляет отрядом. Броски и журнал общие. Личные записи и инвентарь недоступны.','The GM runs the party. Rolls and the journal are public. Private notes and inventory are unavailable.')
       case 'story':return t('Все улики открыты. Обсудите варианты и выберите один ответ за всю компанию.','All clues are public. Discuss the options and choose one answer together.')
       case 'group':return t('Обсуждайте решения вслух. Выбор общий, личные заметки выключены.','Discuss decisions aloud. Choices are shared and private notes are off.')
       default:return t('Вся позиция открыта. Передавайте управление по очереди, поле остаётся на экране.','The board stays visible. Take turns using the controls.')
     }
   }
   if(mode==='local')return kind==='board'?t('Делайте ходы по очереди. Игровое поле остаётся открытым.','Take turns. The game board stays visible.'):
     t('Передавайте телефон по очереди. Если у игроков есть секреты, открывайте экран только у себя в руках.','Pass the phone around. If the game has secrets, reveal the screen only when you hold it.')
   if(mode==='near')return t('Откройте комнату в приложении Android или на компьютере с сервером Wi-Fi. Подключитесь к одной сети. На этом сайте можно создать комнату через интернет.','Host from the Android app or a computer running the Wi-Fi server. Join the same network. This site can host an internet room.')
   const main=mode==='online'?t('У каждого свой экран. Отправьте друзьям ссылку или код комнаты.','Everyone has their own screen. Share the room link or code.'):
     mode==='bt'?t('Сопрягите устройства Android. Интернет не нужен.','Pair your Android devices. No internet required.'):
       t('Подключитесь к одной сети Wi-Fi. Гости сканируют QR-код ведущего. Интернет не нужен.','Join the same Wi-Fi. Guests scan the host’s QR code. No internet required.')
   if(mode!=='online')return main
   return main+(kind==='words'?t(' Для жестов и рисунков подключите видеозвонок.',' Use a video call for gestures and drawings.'):
     ['night','group','story','rpg'].includes(kind)?t(' Для обсуждений используйте чат или голосовой звонок.',' Use chat or a voice call for discussion.'):'')
 }
 function privacyOptions(k,curtain,t,cmd){
   return [k==='night'?t('Роли на бумаге','Paper roles'):t('Свои карты','Physical cards'),t('Смотреть по очереди','Take turns viewing')].map((s,i)=>cmd('tvPrivacy:'+i,s,'','','aria-pressed="'+(!!i===curtain)+'"')).join('')
 }
 function picker({t,icon,cmd,action,tabs,selected,kind:k,curtain,bots,solo,narrator}){
   const has=id=>tabs.some(x=>x[0]===id)
   const near=selected==='bt'?'bt':has('lan')?'lan':'near'
   const active=selected==='near'?'near':selected
   const opts=[
     ['online','globe',t('Удалённо','Remote'),t('По коду','Room code')],
     [near,'wifi',t('Рядом','Nearby'),has('bt')?'Wi-Fi / Bluetooth':'Wi-Fi'],
     ['local','phone',t('Один телефон','One phone'),bots?t('Или с ботами','Or play bots'):solo?t('Можно одному','Solo available'):t('По очереди','Take turns')],
     ['tv','device',t('Один ТВ','One TV'),k==='privateBoard'?t('По очереди','Take turns'):privateGame(k)?t('Два варианта','Two options'):t('Вместе','Together')]
   ]
   const button=(id,label,ico='',css='')=>cmd(action+':'+id,label,ico,css,'aria-pressed="'+(active===id)+'"')
   return '<section class="pm-choice"><h3>'+t('Как будете играть?','How will you play?')+'</h3>'+
     '<div class="pm-modes '+action+'" role="group" aria-label="'+t('Режим игры','Play mode')+'">'+
     opts.map(([id,ico,title,caption])=>button(id,icon(ico)+'<b>'+title+'</b><small>'+caption+'</small>')).join('')+'</div>'+
     (has('bt')&&['lan','bt'].includes(active)?'<div class="pm-pair">'+button('lan','Wi-Fi','wifi')+button('bt','Bluetooth','bluetooth')+'</div>':'')+
     (active==='tv'&&privateGame(k)?'<div class="pm-pair">'+
       privacyOptions(k,curtain,t,cmd)+'</div>':'')+
     '<div class="pm-hint" aria-live="polite">'+icon(active==='tv'&&privateGame(k)?'lock':'info')+'<div>'+hint(k,active,t,curtain)+
     (narrator?' '+t('Обсуждайте вместе. Первый игрок подтверждает решения за всех.','Discuss the choices. The first player confirms decisions for the group.'):'')+
     '</div></div></section>'
 }
 // With physical cards the screen is a score sheet or a public moderator.
 // It never deals a second, fictitious set of cards or knows anyone's role.
 const phases=['night','talk','vote']
 function ledger(players,k){
   return {type:k,phase:'night',round:1,out:[],scores:players.map(()=>0),history:[],until:0}
 }
 function valid(x,players){
   const ints=a=>Array.isArray(a)&&a.length===players.length&&a.every(Number.isSafeInteger)
   const ids=a=>Array.isArray(a)&&a.length<=players.length&&a.every(id=>players.some(p=>p.id===id))
   return !!x&&privateGame(x.type)&&ints(x.scores)&&phases.includes(x.phase)&&Number.isSafeInteger(x.round)&&x.round>=1&&
     ids(x.out)&&Number.isSafeInteger(x.until)&&Array.isArray(x.history)&&x.history.length<=100&&x.history.every(h=>ints(h.scores)&&ids(h.out)&&phases.includes(h.phase)&&Number.isSafeInteger(h.round))
 }
 function apply(x,op,v){
   if(op==='undo'){
     if(!x.history.length)return false
     Object.assign(x,x.history.pop(),{until:0})
     return true
   }
   if(op==='timer'){x.until=x.until>Date.now()?0:Date.now()+60000;return true}
   const previous={phase:x.phase,round:x.round,scores:x.scores,out:x.out}
   if(op==='next'&&x.type==='night'){
     if(v&&!x.out.includes(v))x.out=x.out.concat(v)
     x.phase=phases[(phases.indexOf(x.phase)+1)%3]
     if(x.phase==='night')x.round++
     x.until=0
   }else if(op==='record'&&x.type==='paper'){
     if(v.length!==x.scores.length||v.some(n=>!Number.isInteger(n)||Math.abs(n)>99999))return false
     x.scores=x.scores.map((n,i)=>n+v[i]);x.round++
   }else return false
   x.history.push(previous);if(x.history.length>100)x.history.shift()
   return true
 }
 function splitPot(form){
   const data=new FormData(form),bets=data.getAll('bet').map(Number),wins=data.getAll('win').map(Number)
   const total=bets.reduce((a,b)=>a+b,0)
   form.querySelector('output').value=String(total)
   const ready=total>0&&wins.length>0&&form.checkValidity()
   form.querySelector('button').disabled=!ready
   if(!ready)return null
   return bets.map((n,i)=>wins.includes(i)?Math.floor(total/wins.length)+Number(wins.indexOf(i)<total%wins.length)-n:-n)
 }
 function sheet(x,players,{t,esc,icon,cmd},p){
   const night=x.type==='night',phase=x.phase,rest=phase==='talk'
   const phaseName={night:t('Ночь','Night'),talk:t('Обсуждение','Discussion'),vote:t('Голосование','Vote')}
   const header=night?phaseName[phase]:t('Запись очков','Keep score')
   const text=night?(rest?t('Обсудите подозрения вслух. Начните голосование, когда все выскажутся.','Discuss your suspicions. Vote after everyone has spoken.'):
     phase==='night'?t('Закройте глаза. Ведущий по очереди будит роли и объявляет утром только общий итог.','Close your eyes. The moderator wakes each role in turn and announces only the public result at dawn.'):
       t('Проголосуйте вслух. Отметьте только итог, чтобы сохранить тайну голосов.','Vote in person. Record only the outcome to keep the votes private.')):
       (table(p)==='rummy'?t('Введите штрафы за оставшиеся карты. В конце десяти раундов выигрывает наименьшая сумма.','Enter penalties for leftover cards. Lowest total after ten rounds wins.'):
       t('Играйте настоящими картами. В конце раунда впишите, сколько прибавить или вычесть у каждого.','Play with physical cards. Enter each player’s gain or loss for this round.'))
   const banking=!night&&table(p)==='poker'
   const pot=banking?'<details class="pm-pot" data-draft="pm-pot"><summary>'+icon('cards')+t('Ставки и банк','Bets and pot')+'</summary>'+
     '<form id="pm-pot" class="stack"><p>'+t('Укажите, сколько фишек каждый поставил за всю раздачу. Отметьте победителей, чтобы разделить банк. Лишняя фишка достанется первому из них по порядку за столом.','Enter total chips bet this hand. Check the winners to split the pot. Odd chips go to winners in seat order.')+'</p>'+
     '<div class="pm-seats">'+players.map((pl,i)=>'<div class="pm-seat"><b>'+esc(pl.name)+'</b><input type="number" step="1" name="bet" data-draft="pm-'+x.round+'-'+i+'" aria-label="'+t('Ставка · ','Bet · ')+esc(pl.name)+'" min="0" max="9999" placeholder="0">'+
       '<label><input type="checkbox" name="win" value="'+i+'" data-draft="pm-win-'+x.round+'-'+i+'">'+t('Победа','Won')+'</label></div>').join('')+'</div>'+
     '<strong>'+t('Банк · ','Pot · ')+'<output id="pm-total">0</output></strong><button class="btn primary" type="submit" disabled>'+t('Разделить банк и записать раунд','Split pot and record hand')+'</button></form></details>':''
   const clock=x.until>Date.now()?Math.ceil((x.until-Date.now())/1000):0
   return '<section class="pm-sheet panel stack"><div class="pm-lead"><small>'+t('Раунд ','Round ')+x.round+'</small><h2>'+header+'</h2><p>'+text+'</p></div>'+pot+
     '<form id="pm-sheet" class="stack"><div class="pm-seats">'+players.map((pl,i)=>'<label class="pm-seat"><b>'+esc(pl.name)+'</b><strong>'+
       (night?(x.out.includes(pl.id)?t('Выбыл','Out'):t('В игре','In play')):x.scores[i])+'</strong>'+
       (night?'':'<input type="number" step="1" name="p'+i+'" aria-label="'+esc(pl.name)+'" min="-99999" max="99999" placeholder="± 0">')+'</label>').join('')+'</div>'+
     (night&&!rest?'<label class="field">'+t('Кто выбыл?','Who is out?')+'<select name="out"><option value="">'+t('Никто','Nobody')+'</option>'+
       players.filter(pl=>!x.out.includes(pl.id)).map(pl=>'<option value="'+esc(pl.id)+'">'+esc(pl.name)+'</option>').join('')+'</select></label>':'')+
     (night&&rest?cmd('sheet:timer',clock?t('Остановить','Stop'):t('Минута на обсуждение','Discuss for one minute'),'clock')+
       '<output data-pm-clock="'+x.until+'">'+(clock||'')+'</output>':'')+
     '<button type="submit" class="btn primary">'+(night?phaseName[phases[(phases.indexOf(phase)+1)%3]]:t('Записать раунд','Record round'))+icon('arrow')+'</button></form>'+
     '<div class="pm-pair">'+cmd('sheet:undo',t('Отменить шаг','Undo'),'back','',x.history.length?'':'disabled')+
     cmd('sheet:finish',t('Завершить партию','Finish game'),'flag')+'</div>'+
     (!night&&x.history.length?'<details><summary>'+t('Записи по раундам','Score history')+'</summary>'+x.history.map((h,i)=>{
       const totals=x.history[i+1]?.scores||x.scores
       return '<p>'+h.round+' · '+players.map((pl,j)=>esc(pl.name)+' '+(totals[j]-h.scores[j])).join(' · ')+'</p>'
     }).join('')+'</details>':'')+'</section>'
 }
 // TV browsers map the remote's directional pad to arrow keys. Preserve native
 // list, text and board controls and keep modal focus inside the current dialog.
 let navigating=null
 function remote(e,tv=false){
   if(e.defaultPrevented||e.metaKey||e.ctrlKey||e.altKey||!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Enter'].includes(e.key))return
   const current=document.activeElement,scope=document.querySelector('dialog[open]:modal')||document.getElementById('app')
   if(!scope||current.closest('[role=grid],[contenteditable=true]'))return
   if(current.matches('select,input:not([type=checkbox]):not([type=radio]),textarea')){
     if(!tv)return
     if(current.matches('select')){
       // Up and down select a value. Either horizontal arrow leaves the list.
       if(!['ArrowLeft','ArrowRight'].includes(e.key))return
     }else{
       if(current!==navigating){
         if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();navigating=current}
         return
       }
       if(e.key==='Enter'){e.preventDefault();navigating=null;current.select?.();return}
     }
   }
   if(e.key==='Enter'&&current.matches('input[type=checkbox],input[type=radio]')){
     e.preventDefault();current.click();return
   }
   const items=Array.from(scope.querySelectorAll('button,a[href],select,textarea,input,summary,[tabindex="0"]')).filter(el=>
     el.tabIndex>=0&&!el.disabled&&!el.closest('[inert],[hidden]')&&el.offsetWidth&&el.offsetHeight&&getComputedStyle(el).visibility!=='hidden')
   const move=el=>{if(el){e.preventDefault();navigating=el;el.focus({preventScroll:true});el.scrollIntoView({block:'nearest',inline:'nearest'})}}
   if(!items.includes(current)){
     const preferred=['.pm-modes [aria-pressed=true]','[data-go=unlock]','.pm-sheet select','.pm-sheet button.primary','.fp-options button','.fp-body button.primary','.party-secret button','.party-options button','.st-decisions button','.rp-action','.bg-roll','.kd-square.legal','button[data-act]','.primary']
     return move(preferred.map(s=>items.find(el=>el.matches(s))).find(Boolean)||items[0])
   }
   if(e.key==='Enter')return
   const horiz=e.key==='ArrowRight'||e.key==='ArrowLeft',sign=['ArrowRight','ArrowDown'].includes(e.key)?1:-1
   const point=el=>{const r=el.getBoundingClientRect();return horiz?[r.x+r.width/2,r.y+r.height/2]:[r.y+r.height/2,r.x+r.width/2]}
   const [a,b]=point(current)
   let nearest=null,best=Infinity
   for(const el of items){
     const [x,y]=point(el),delta=(x-a)*sign
     if(delta<2)continue
     const cost=delta+Math.abs(y-b)*3
     if(cost<best){nearest=el;best=cost}
   }
   if(current.matches('select'))nearest=items[items.indexOf(current)+sign]||nearest
   if(tv&&e.key==='ArrowLeft'&&current.closest('.fp-sheet')){
     nearest=items.find(el=>el.matches('.fp-options button,.fp-body button.primary'))||nearest
   }
   move(nearest)
 }
 return {kind,privateGame,openBoard,picker,privacyOptions,hint,ledger,valid,apply,sheet,splitPot,remote}
})()

