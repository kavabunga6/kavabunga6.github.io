'use strict'
;(()=>{
  // Only the seat snapshot is available to this renderer. Secrets never come from the game pack.
  const signed=n=>n>0?'+'+n:String(n)
  const colours=['#13715b','#96551c','#654d9d','#ac384c','#286496','#794a32','#41692b','#714071','#136981','#8f432a','#535282','#633f45']
  const picture=kind=>{
    const art={
      scene:'<path d="M22 18Q38 14 54 24V69Q38 59 22 63Z" fill="#ffefc2"/><path d="M86 18Q70 14 54 24V69Q70 59 86 63Z" fill="#ffd788"/><path d="M30 30l15 3M30 40l15 3M30 50l10 2M77 30l-14 3M77 40l-14 3" stroke="#99622f" stroke-width="2"/><path d="M66 19V48l5-6 5 4V17Z" fill="#cf6252"/>',
      vote:'<path d="M25 42H82V74H25Z" fill="#f3bd6c"/><path d="M25 42L34 31H74L82 42Z" fill="#ffedba"/><path d="M45 37H70" stroke="#193f46" stroke-width="4"/><path d="M36 21L65 8l12 27-29 1Z" fill="#99dfc9"/><path d="M49 24L56 28L63 16" fill="none" stroke="#145646" stroke-width="3"/><circle cx="54" cy="58" r="8" fill="#fff3cd"/>',
      roll:'<g transform="rotate(13 54 43)"><rect x="26" y="21" width="56" height="56" rx="12" fill="#d78b4b"/><rect x="26" y="15" width="56" height="56" rx="12" fill="#ffdf94"/><g fill="#203849"><circle cx="39" cy="28" r="4"/><circle cx="69" cy="28" r="4"/><circle cx="54" cy="43" r="4"/><circle cx="39" cy="58" r="4"/><circle cx="69" cy="58" r="4"/></g></g>',
      move:'<path d="M12 52L54 29L96 52L54 77Z" fill="#92d9bf"/><path d="M33 40L75 65M33 65L75 40" stroke="#236252" stroke-width="3"/><path d="M39 54Q56 24 49 19H60Q54 24 70 54Z" fill="#ffd184"/><ellipse cx="54" cy="55" rx="16" ry="5" fill="#ffda93"/><circle cx="54" cy="22" r="12" fill="#ffe4ab"/>',
      card:'<rect x="26" y="14" width="40" height="56" rx="6" transform="rotate(-16 46 42)" fill="#8bdabc"/><g transform="rotate(14 65 45)"><rect x="46" y="17" width="40" height="56" rx="6" fill="#ffebbc"/><path d="M66 29L77 45L66 61L55 45Z" fill="#c95443"/></g>',
      end:'<path d="M28 72V12" stroke="#ffe2a6" stroke-width="5"/><path d="M32 13C53 3 62 29 85 12V49C62 66 53 40 32 50Z" fill="#8ce2bf"/><path d="M40 27L50 37L67 22" fill="none" stroke="#145646" stroke-width="4"/>'
    }
    return '<svg class="fp-art" viewBox="0 0 108 86" aria-hidden="true"><circle cx="54" cy="43" r="40" fill="#ffffff0e"/><g fill="#fbda8d"><path d="M8 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM94 54l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><circle cx="99" cy="30" r="2"/><circle cx="15" cy="66" r="2"/></g>'+(art[kind]||art.scene)+'</svg>'
  }

  // Inspect the same pictures as the visible hand or pile without playing a
  // card. The dialog belongs to this snapshot and leaves with the hand.
  function inspect(button){
    const dialog=button.closest('.fp-play').querySelector('#dk-gallery')
    const group=button.closest('.dk-pile')?button:button.closest('.fp-body,details').querySelector('.dk-hand')
    const images=[...group.querySelectorAll('img.dk-photo')]
    if(!dialog||!images.length)return
    let index=0
    const find=key=>dialog.querySelector(key)
    const slide=step=>{
      index=(index+step+images.length)%images.length
      const img=images[index],face=img.closest('.dk-face')
      const name=face?['.dk-content','.dk-value','small'].map(q=>face.querySelector(q).textContent).join(' · '):button.dataset.dkGallery
      find('h2').textContent=name
      find('img').src=img.src
      find('output').textContent=(index+1)+' / '+images.length
    }
    find('nav').hidden=images.length===1
    find('[data-dk-prev]').onclick=()=>slide(-1)
    find('[data-dk-next]').onclick=()=>slide(1)
    find('[data-dk-close]').onclick=()=>dialog.close()
    dialog.onclick=e=>{
      if(e.target!==dialog)return
      const r=dialog.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
    }
    dialog.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();slide(e.key==='ArrowLeft'?-1:1)
      }
    }
    slide(0)
    dialog.showModal()
  }
  if(typeof document!=='undefined')document.addEventListener('click',e=>{
    const button=e.target.closest('.fp-play [data-dk-gallery]')
    if(button)inspect(button)
  })

  function render(v,u){
    const {t,esc:e,id,data,icon,players}=u
    const n=v.node,me=v.seats.find(s=>s.id===id)
    const name=pid=>e(players.find(p=>p.id===pid)?.name)
    const action=(type,more)=>data({step:v.step,type,...more})
    const vote=n.type==='scene'&&n.mode==='vote'
    const kind=v.done?'end':vote?'vote':n.type
    const can=v.can&&!v.done&&!v.paused
    // Only the original built-in series use this two-choice scores node.
    // A custom graph keeps its own scene text, branch labels and character sheet.
    if(v.series&&!v.paused&&(kind==='scene'||kind==='end')){
      const best=Math.max(...v.seats.map(s=>s.stats[0]))
      const rows=v.seats.map(s=>{
        const player=players.find(p=>p.id===s.id)
        const label=name(s.id)+(s.id===id&&!u.shared?t(' · вы',' · you'):'')
        return '<div class="fp-score'+(best>0&&s.stats[0]===best?' leader':'')+'">'+
          (u.avatar?.(player)||'')+'<span>'+label+'</span><b>'+e(s.stats[0])+'</b></div>'
      }).join('')
      const buttons=v.done?'':can?
        '<div class="fp-options"><button type="button" class="btn" '+action('choice',{index:0})+'>'+t('Завершить серию','End series')+'</button>'+
        '<button type="button" class="btn primary" '+action('choice',{index:1})+'>'+icon('play')+t('Ещё раунд','Another round')+'</button></div>':
        '<p role="status">'+t('Ждём решения ведущего','Waiting for the host')+'</p>'
      return '<section class="pt-series panel stack"><header><h2>'+icon('crown')+t('Счёт серии','Series scores')+'</h2><strong>'+t('Победы','Wins')+'</strong></header>'+
        '<div class="pt-series-list">'+rows+'</div>'+buttons+'</section>'
    }
    const hasBoard=v.board.kind!=='none'
    const operation=n.operation||'play'
    const exchange=operation==='pass'||operation==='swap'
    const noPartner=exchange&&v.seats.length===1
    const cardLabel={
      play:t('Розыгрыш карты','Play a card'),discard:t('Сброс карты','Discard a card'),
      pass:t('Передача карты','Pass a card'),swap:t('Обмен картами','Swap cards')
    }
    const label={scene:t('Сцена','Scene'),vote:t('Голосование','Vote'),roll:t('Проверка','Check'),move:t('Перемещение','Movement'),card:cardLabel[operation],end:t('Финал','Finale')}
    const stats=s=>'<div class="fp-stats">'+v.stats.map((label,i)=>'<div><span>'+e(label)+'</span><b>'+e(s.stats[i])+'</b></div>').join('')+'</div>'
    const stat=i=>e(v.stats[i])
    const active=n.mode==='host'?'p0':v.turn
    const actionLabel={
      scene:t('Выбирает','Choosing'),move:t('Ходит','Moving'),roll:t('Бросает кубик','Rolling'),
      card:({play:t('Играет карту','Playing a card'),discard:t('Сбрасывает','Discarding'),
        pass:t('Передаёт','Passing'),swap:t('Меняет','Trading')})[operation]
    }[kind]
    const progress=()=>{

      if(v.done)return ''
      if(v.paused)return '<div class="stack compact"><p>'+t('Пауза после серии ходов ботов. Игру может продолжить ведущий.','Paused after a run of bot turns. The host can resume play.')+'</p>'+(u.host?'<button class="btn primary" '+action('resume')+'>'+icon('play')+t('Продолжить','Resume')+'</button>':'')+'</div>'
      if(vote)return '<div class="stack compact"><div class="split"><strong>'+(v.voted?t('Голос принят','Vote received'):t('Выберите вариант','Cast your vote'))+'</strong><span>'+e(v.votes)+' / '+players.length+'</span></div><progress aria-label="'+t('Голоса','Votes')+'" max="'+players.length+'" value="'+e(v.votes)+'"></progress></div>'
      const mine=kind==='scene'?t('Ваш выбор','Your choice'):kind==='roll'?t('Ваш бросок','Your roll'):t('Ваш ход','Your turn')
      return '<div class="fp-status">'+icon(can?'play':'clock')+(can?mine:actionLabel+' · '+name(active))+'</div>'
    }
    const src=index=>Number.isInteger(index)&&index>=0&&Array.isArray(v.photos)?v.photos[index]:undefined
    const decks=v.decks?.map(d=>({...d,backPhoto:src(d.backPhoto),facePhoto:src(d.facePhoto)}))
    const deckById=id=>decks?.find(d=>d.id===id)
    const targetDeck=deckById(n.deck)
    const gallery=()=>'<dialog id="dk-gallery" aria-labelledby="dk-picture-title">'+
      '<header><h2 id="dk-picture-title"></h2><button class="btn round" type="button" aria-label="'+t('Закрыть','Close')+'" data-dk-close>'+icon('close')+'</button></header>'+
      '<img alt=""><nav><button class="btn round" type="button" aria-label="'+t('Предыдущее фото','Previous photo')+'" data-dk-prev>'+icon('arrow')+'</button>'+
      '<output></output><button class="btn round" type="button" aria-label="'+t('Следующее фото','Next photo')+'" data-dk-next>'+icon('arrow')+'</button></nav></dialog>'
    const available=playable=>playable&&targetDeck?v.hand.filter(c=>c.deck===n.deck):v.hand
    function zoom(playable){
      if(!decks||!available(playable).some(c=>src(c.photo)||deckById(c.deck).facePhoto))return ''
      const label=t('Рассмотреть фото','View photos')
      return '<button type="button" class="btn dk-inspect" aria-label="'+label+'" title="'+label+
        '" aria-haspopup="dialog" data-dk-gallery>'+icon('zoomIn')+'<span>'+label+'</span><span class="dk-short">'+t('Рассмотреть','View photos')+'</span></button>'
    }
    function cards(playable){
      if(v.decks){
        const hand=available(playable)
        if(!hand.length)return playable?'<button class="btn" '+action('card',{index:-1})+'>'+t('Нет подходящих карт · пропустить','No matching cards · skip')+'</button>':'<small>'+t('В руке нет карт.','Your hand is empty.')+'</small>'
        const tag=playable?'button':'div'
        return '<div class="fp-hand dk-hand">'+hand.map(c=>{
          const deck=deckById(c.deck)
          const photo=src(c.photo)
          return '<'+tag+' class="fp-card '+DeckKit.faceClass(deck)+'" '+(playable?action('card',{index:c.index}):'')+'>'+DeckKit.front({...c,photo},deck,e)+'</'+tag+'>'
        }).join('')+'</div>'
      }
      if(!v.hand.length)return playable?'<button class="btn" '+action('card',{index:-1})+'>'+t('Нет карт · пропустить','Empty hand · skip')+'</button>':'<small>'+t('В руке нет карт.','Your hand is empty.')+'</small>'
      const tag=playable?'button':'div'
      return '<div class="fp-hand">'+v.hand.map((c,index)=>
        '<'+tag+' class="fp-card" '+(playable?action('card',{index}):'')+'><b class="'+(c.value<0?'fp-cost':'')+'">'+e(signed(c.value))+'</b><span>'+e(c.name)+'</span></'+tag+'>'
      ).join('')+'</div>'
    }
    function cardAction(){
      if(!can)return ''
      if(n.blocked)return '<button class="btn" '+action('card',{index:-1})+'>'+t('У соседа полная рука · пропустить','Next hand full · skip')+'</button>'
      if(noPartner)return '<button class="btn" '+action('card',{index:-1})+'>'+t('Нет партнёра · пропустить','No partner · skip')+'</button>'
      if(!v.hand.length&&!targetDeck)return cards(true)
      const next=v.seats[(v.seats.indexOf(me)+1)%v.seats.length]
      let hint=t('Выберите карту. Её значение изменит показатель «','Choose a card to adjust “')+stat(n.stat)+t('».','”.')
      if(operation==='discard')hint=t('Выберите карту для открытого сброса. Очки не изменятся.','Choose a card to discard face up. Your score stays the same.')
      if(exchange){
        hint=t('Выберите карту для передачи. Получатель — ','Choose a card to pass to ')+name(next.id)+'.'
        if(operation==='swap'&&targetDeck)hint+=t(' Если у соседа есть карта из этой колоды, вы получите одну взамен.',' If they hold a card from this deck, you receive one in return.')
        else if(operation==='swap')hint+=next.hand?t(' Взамен вы получите случайную карту из руки партнёра.',' You get a random card from their hand in return.'):t(' У партнёра нет карт, поэтому обмена не будет.',' Their hand is empty, so you get no card in return.')
      }
      const prompt=targetDeck?'<div class="dk-prompt">'+DeckKit.back(targetDeck)+'<strong>'+e(targetDeck.name)+'</strong></div>':''
      if(v.decks&&operation==='play'){
        const score='<b class="dk-score">'+stat(n.stat)+' · '+e(me.stats[n.stat])+'</b>'
        return '<div class="dk-turn">'+progress()+prompt+score+zoom(true)+'</div>'+cards(true)
      }
      return prompt+'<p>'+hint+'</p>'+zoom(true)+cards(true)
    }
    function abilities(){
      if(!v.abilities?.length||!can||id!==v.turn)return ''
      const available=v.abilities.filter(a=>a.can).length
      return '<details class="fp-powers" data-draft="fp-abilities-'+e(v.step)+'" '+(v.abilities.length<=2&&kind==='roll'?'open':'')+'><summary>'+icon('shield')+
        t('Способности','Abilities')+' · '+available+' / '+v.abilities.length+'</summary><div class="stack compact"><small>'+
        t('До основного действия можно применить каждую способность один раз.','Use each ability once before your main action.')+'</small><div class="fp-abilities">'+
        v.abilities.map((a,index)=>{
          const hint=a.can?t('Осталось · ','Uses left · ')+e(a.remaining):a.remaining?t('Уже применено','Used this step'):t('Заряды исчерпаны','No uses left')
          return '<button class="btn fp-ability" '+(a.can?action('ability',{index}):'disabled')+'><b>'+e(a.name)+'</b><span>'+stat(a.stat)+' '+e(signed(a.amount))+'</span><small>'+hint+'</small></button>'
        }).join('')+'</div></div></details>'
    }
    function drawBoard(playable,turn=false){
      const {kind}=v.board,hex=kind==='hex',w=Number(v.board.w),h=Number(v.board.h)
      const unit=hex?2/Math.sqrt(3):1, stride=hex?unit*.75:1
      const width=w+(hex?0.5:0),height=unit+(h-1)*stride
      const ratio=e(width/height)
      const pct=(n,total)=>e((100*n/total).toFixed(5))+'%'
      const places=Array.from({length:w*h},(_,i)=>{
        const cell=i+1,x=i%w,y=Math.floor(i/w)
        const at=v.seats.filter(s=>s.cell===cell)
        const player=at.find(s=>s.id===id)||at[0]
        const colour=colours[v.seats.indexOf(player)]||colours[0]
        const available=playable&&v.moves.includes(cell)
        const text=t('Клетка ','Cell ')+cell+(at.length?' · '+at.map(s=>name(s.id)).join(', '):'')
        const pos='left:'+pct(x+(hex&&y%2?0.5:0),width)+';top:'+pct(y*stride,height)+';width:'+pct(1,width)+';height:'+pct(unit,height)+';--fp-pawn:'+colour
        const tag=available?'button':'div'
        return '<'+tag+' style="'+pos+'" class="fp-cell'+((x+y)%2?' fp-alt':'')+(player?' fp-taken':'')+'" title="'+text+'" aria-label="'+text+'" '+(available?action('move',{cell}):'role="img"')+'><span>'+cell+'</span></'+tag+'>'
      }).join('')
      const board='<div class="fp-board'+(hex?' fp-hex':'')+'" style="aspect-ratio:'+ratio+';max-width:'+e(width*90)+'px;--fp-cols:'+e(width)+'">'+places+'</div>'
      const positions='<div class="row fp-key">'+v.seats.map((s,i)=>'<span><i style="background:'+colours[i]+'"></i>'+name(s.id)+' · '+e(s.cell)+'</span>').join('')+'</div>'
      const select=playable?'<form class="fp-move" '+action('move')+'><label class="field">'+t('Клетка назначения','Destination')+'<select name="cell" data-draft="fp-cell-'+e(v.step)+'">'+v.moves.map(c=>'<option value="'+e(c)+'">'+t('Клетка ','Cell ')+e(c)+'</option>').join('')+'</select></label><button class="btn primary" type="submit">'+t('Перейти','Move')+'</button></form>':''
      if(!turn)return board+positions+select
      const hint=playable?'<p>'+t('Выберите подсвеченную клетку. Максимум шагов — ','Choose a highlighted cell. Maximum steps · ')+e(n.steps)+'.</p>':''
      return '<div class="fp-position" style="--board-ratio:'+ratio+'">'+board+'<div class="stack">'+hint+positions+select+'</div></div>'
    }
    function controls(){
      if(v.done||v.paused)return ''
      switch(kind){
        case 'scene':
        case 'vote':
          return can?'<div class="fp-options">'+n.options.map((label,index)=>'<button class="btn'+(n.options.length===1?' primary':'')+'" '+action('choice',{index})+'><span>'+e(label)+'</span>'+icon('arrow')+'</button>').join('')+'</div>':''
        case 'card':return cardAction()
        case 'roll':{
          const mod=n.stat>=0?' + '+stat(n.stat)+' ('+e(signed(v.seats.find(s=>s.id===v.turn).stats[n.stat]))+')':''
          return '<div class="fp-roll"><b>'+e(n.expr)+mod+'</b><strong>≥ '+e(n.amount)+'</strong></div>'+(can?'<button class="btn primary" '+action('roll')+'>'+icon('dice')+t('Бросить кубики','Roll dice')+'</button>':'')
        }
        case 'move':
          return drawBoard(can,true)
      }
      return ''
    }
    function role(r){
      const access={owner:t('Только вам','Only you'),all:t('Всем игрокам','Everyone'),host:t('Вам и ведущему','You and the host'),team:t('Вашей команде','Your team')}
      return '<details class="panel private"><summary>'+icon('lock')+t('Моя роль','My role')+'</summary><div class="stack compact"><h3>'+e(r.name)+'</h3>'+(r.team?'<b>'+t('Команда · ','Team · ')+e(r.team)+'</b>':'')+(r.secret?'<p class="fp-prose">'+e(r.secret)+'</p>':'')+'<small>'+t('Видимость · ','Visible to · ')+access[r.visibility]+'</small></div></details>'
    }
    function party(){
      return '<div class="stack">'+v.seats.map(s=>{
        const r=s.id!==id&&s.role
        return '<div class="stack compact"><b class="fp-person">'+(u.avatar?.(players.find(p=>p.id===s.id))||'')+name(s.id)+(s.id===id&&!u.shared?t(' · вы',' · you'):'')+'</b>'+
          (r?'<span>'+e(r.name)+(r.team?' · '+e(r.team):'')+'</span>'+(r.secret?'<p class="fp-prose">'+e(r.secret)+'</p>':''):'')+
          (v.deck?'<small>'+t('Карт в руке · ','Cards in hand · ')+e(s.hand)+'</small>':'')+stats(s)+'</div>'
      }).join('')+'</div>'
    }
    function scores(){
      return '<div class="stack compact"><h3>'+stat(0)+'</h3>'+v.seats.map(s=>
        '<div class="fp-score"><span>'+name(s.id)+(s.id===id&&!u.shared?t(' · вы',' · you'):'')+'</span><b>'+e(s.stats[0])+'</b></div>'
      ).join('')+'</div>'
    }
    function cardOrAbility(entry){
      switch(entry.type){
        case 'card':case 'ability':return e(entry.text)+' · '+stat(entry.stat)+' '+e(signed(entry.value))
        case 'pass':return t('Передача карты → ','Card passed → ')+name(entry.target)
        case 'swap':return t('Обмен картами ↔ ','Card swap ↔ ')+name(entry.target)
        case 'discard':return t('Сброс · ','Discard · ')+e(entry.text)+' ('+e(signed(entry.value))+')'
        case 'skip':return entry.blocked?t('У соседа полная рука, пропуск хода','Next hand full, turn skipped'):entry.solo?t('Нет партнёра, пропуск хода','No partner, turn skipped'):t('Нет карт, пропуск хода','No cards, turn skipped')
        default:return ''
      }
    }
    function recent(){
      // Keep results above the fold on a phone, including when chained effects added clues.
      const entry=v.logs.slice().reverse().find(x=>x.type!=='note')
      if(!entry)return ''
      let text=''
      if(entry.type==='roll')text=icon('dice')+name(entry.id)+t(' · бросок ',' · roll ')+e(entry.value)
      if(entry.type==='vote')text=icon('users')+t('Итог голосования · ','Vote result · ')+e(entry.text)
      const event=cardOrAbility(entry)
      if(event)text=name(entry.id)+' · '+event
      return text?'<div class="fp-recent" role="status">'+text+'</div>':''
    }
    function log(entry){
      const {id:pid,type,value,text,stat:i}=entry
      let result=cardOrAbility(entry)||e(text)
      switch(type){
        case 'roll':
          result=e(entry.dice.join(' + '))+(entry.mod?' '+e(signed(entry.mod)):'')+(i>=0?' '+e(signed(entry.bonus))+' ('+stat(i)+')':'')+' = <b>'+e(value)+'</b>'
          break
        case 'vote':result=t('Итог голосования · ','Vote result · ')+result;break
        case 'move':result=t('Переход на клетку ','Moved to cell ')+e(value);break
      }
      return '<div class="fp-entry"><small>'+(entry.private?icon('lock')+' '+t('Лично · ','Private · '):'')+t('Раунд ','Round ')+e(entry.round)+(pid?' · '+name(pid):'')+'</small><p class="fp-prose">'+result+'</p></div>'
    }
    function journal(){
      const logs=v.logs.slice().reverse()
      return '<section class="panel stack"><h3 class="inline">'+icon('book')+t('Журнал партии','Game journal')+'</h3>'+logs.slice(0,2).map(log).join('')+
        (logs.length>2?'<details data-draft="fp-history"><summary>'+t('Ранее','Earlier')+' · '+(logs.length-2)+'</summary><div class="stack">'+logs.slice(2).map(log).join('')+'</div></details>':'')+
        (v.done?'':'<form class="stack" '+action('note')+'><label class="field">'+t('Новая запись','New entry')+'<textarea rows="2" name="text" required maxlength="400" data-draft="fp-note"></textarea></label><label class="inline"><input name="private" type="checkbox" value="yes" checked data-draft="fp-secret">'+t('Только мне','Only me')+'</label><button class="btn" type="submit">'+icon('edit')+t('Записать','Add note')+'</button></form>')+'</section>'
    }
    const round=t('Раунд ','Round ')+e(v.round)+' · '+label[kind]
    const illustration=u.cover&&u.cover!=='flow'&&window.art?.(u.cover)
    const table=!v.done&&!v.paused&&players.length>1&&(kind==='vote'||kind==='scene'||kind==='card')&&u.table?.({
      compact:true,turn:vote?null:n.mode==='host'?'p0':v.turn,
      backPhoto:decks?.length&&decks.every(d=>d.backPhoto===decks[0].backPhoto)?decks[0].backPhoto:null,
      seats:v.seats.map(s=>({id:s.id,count:v.deck?s.hand:null,badge:!vote&&s.id===active,detail:!vote&&s.id===active?actionLabel:''})),
      center:'<div class="fp-focus">'+(illustration?'<div class="tc-emblem">'+illustration+'</div>':picture(kind))+
        '<b>'+round+'</b><h2>'+e(n.title)+'</h2></div>'
    })
    const title=table||'<div class="fp-hero'+(illustration?' fp-cover':'')+'"><div class="stack compact"><b>'+round+'</b><h2>'+e(n.title)+'</h2></div>'+(illustration||picture(kind))+'</div>'
    const deckTurn=kind==='card'&&v.decks&&can&&operation==='play'&&!v.paused&&!n.blocked
    const live=!v.done&&!v.series
    const sharedValue=x=>e(x.kind==='flag'?(x.value?t('Да','Yes'):t('Нет','No')):x.value)
    // The full sheet follows the choices on narrow screens. Keep the current
    // values next to the decision without exposing any role or private note.
    const compact=live&&!deckTurn&&!u.shared?'<div class="fp-glance">'+
      v.stats.map((label,i)=>'<span>'+e(label)+' <b>'+e(me.stats[i])+'</b></span>').join('')+
      (v.variables||[]).map(x=>'<span>'+icon('users')+e(x.name)+' <b>'+sharedValue(x)+'</b></span>').join('')+'</div>':''
    const scene='<section class="fp-scene'+(deckTurn?' dk-round':'')+(table?' fp-table':' panel')+'">'+title+
      '<div class="stack fp-body'+(table?' panel':'')+'">'+compact+recent()+(n.text?'<p class="fp-prose">'+e(n.text)+'</p>':'')+(deckTurn?'':progress())+abilities()+(v.series&&!v.done?scores():'')+controls()+(v.done&&(players.length>1||v.series)?scores():'')+'</div></section>'
    const inventory=v.items.length?'<div class="stack compact"><b>'+t('Инвентарь','Inventory')+'</b><div class="row">'+v.items.map(item=>'<span class="tag">'+e(item)+'</span>').join('')+'</div></div>':''
    function thumbnail(image,label){
      return image?'<button class="dk-thumbnail" type="button" aria-haspopup="dialog" data-dk-gallery="'+label+'" aria-label="'+
        t('Рассмотреть фото · ','View photo · ')+label+'">'+image+'</button>':''
    }
    const back=d=>d.backPhoto?thumbnail(DeckKit.back(d),t('Рубашка · ','Card back · ')+e(d.name)):DeckKit.back(d)
    const discard=d=>d.top?thumbnail(DeckKit.photo(src(d.top.photo)||d.facePhoto),e(d.top.name)+' · '+e(signed(d.top.value))+' · '+e(d.name)):''
    const piles=decks?decks.map(d=>'<div class="dk-pile">'+back(d)+'<div><b>'+e(d.name)+'</b>'+
      '<small class="dk-counts"><span>'+t('Осталось · ','Stock · ')+e(d.draw)+'</span><span>'+t('Сброс · ','Discard · ')+e(d.discard)+'</span></small>'+
      (d.top?'<span>'+e(d.top.name)+' · '+e(signed(d.top.value))+'</span>':'')+'</div>'+discard(d)+'</div>').join(''):
      '<div class="split"><b>'+t('Колода · ','Deck · ')+e(v.draw)+'</b><small>'+t('Сброс · ','Discard · ')+e(v.discard)+'</small></div>'+
      (v.top?'<span>'+e(v.top.name)+' · '+e(signed(v.top.value))+'</span>':'')
    const deck=v.deck?'<section class="panel stack">'+piles+
      (can&&kind==='card'&&!noPartner&&!n.blocked&&!targetDeck?'':'<details data-draft="fp-hand"><summary>'+icon('lock')+t('Мои карты · ','My hand · ')+v.hand.length+'</summary>'+zoom(false)+cards(false)+'</details>')+'</section>':''
    const resources=v.variables?.length?'<section class="panel stack fp-resources"><h3 class="inline">'+icon('users')+t('Общие ресурсы','Shared resources')+'</h3>'+
      v.variables.map(x=>'<div class="fp-score"><span>'+e(x.name)+'</span><b>'+sharedValue(x)+'</b></div>').join('')+'</section>':''
    const sheet=resources+(me.role?role(me.role):'')+'<section class="panel stack"><h3 class="inline">'+icon('shield')+t('Мой персонаж','My character')+'</h3>'+stats(me)+inventory+'</section>'+deck+
      (hasBoard&&(kind!=='move'||v.paused)?'<details class="panel" data-draft="fp-board"><summary>'+icon('grid')+t('Игровое поле','Board')+'</summary><div class="stack">'+drawBoard(false)+'</div></details>':'')+
      (v.done&&players.length===1?'':'<details class="panel" data-draft="fp-party"><summary>'+icon('users')+t('Участники · ','Players · ')+players.length+'</summary>'+party()+'</details>')
    if(v.series&&u.shared)return '<div class="fp-play fp-shared">'+scene+'</div>'
    return '<div class="fp-play'+(live?' fp-live':'')+'">'+scene+'<aside class="fp-sheet stack">'+sheet+(v.done&&!v.logs.length?'':journal())+'</aside>'+(v.photos?.length?gallery():'')+'</div>'
  }
  Games.flow.render=render
})()
