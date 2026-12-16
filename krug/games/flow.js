'use strict'
// Only the host interprets the graph. Every network view is assembled from an
// allowlist, never by deleting known secrets from the host state or the pack.
;(()=>{
  const pick=list=>list[Math.floor(Math.random()*list.length)]
  function shuffle(list){
    for(let i=list.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1))
      ;[list[i],list[j]]=[list[j],list[i]]
    }
    return list
  }
  const int=(x,min,max)=>Number.isInteger(x)&&x>=min&&x<=max
  const label=(x,max=80)=>typeof x==='string'&&x.trim().length>0&&x.length<=max
  const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
  const list=(a,max,test)=>Array.isArray(a)&&a.length<=max&&a.every(x=>test(x))

  const str=(s,max)=>typeof s==='string'&&s.length<=max
  const autoTypes=['turn','check','effect','purchase']
  const comparable=x=>['ge','eq','lt'].includes(x.op)&&int(x.amount,-999,999)
  const compare=(value,x)=>x.op==='ge'?value>=x.amount:x.op==='lt'?value<x.amount:value===x.amount
  const flagValue=x=>x===1||x===0
  const globalEffect=n=>n.action==='variableAdd'||n.action==='variableSet'
  let onVisit
  // Synchronous, scoped coverage for the authoring simulator only.
  function observe(listener,run){
    const previous=onVisit
    onVisit=listener
    try{return run()}finally{onVisit=previous}
  }
  const ru=s=>s
  const maxHand=120
  const photoPrefix='data:image/jpeg;base64,'
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  // Read only the bounded JPEG headers. The same check runs in the browser,
  // in the renderer for remote images, and in the authoring VM without atob.
  const validPhoto=image=>jpeg(image,30000,640)
  function jpeg(image,max,side){
    if(!str(image,max)||!image.startsWith(photoPrefix))return false
    const data=image.slice(photoPrefix.length)
    if(data.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return false
    const pad=data.endsWith('==')?2:data.endsWith('=')?1:0
    if(pad&&(alphabet.indexOf(data[data.length-1-pad])&(pad===2?15:3)))return false
    const length=data.length/4*3-pad
    const byte=i=>{
      if(i<0||i>=length)return NaN
      // Each byte spans two adjacent 6-bit base64 digits.
      const j=Math.floor(i*4/3),pair=alphabet.indexOf(data[j])*64+alphabet.indexOf(data[j+1])
      return (pair>>>(4-2*(i%3)))&255
    }
    const word=i=>byte(i)*256+byte(i+1)
    if(word(0)!==0xffd8||word(length-2)!==0xffd9)return false
    let frame=false
    for(let i=2;i+4<length;){
      if(byte(i++)!==255)return false
      while(byte(i)===255)i++
      const marker=byte(i++),size=word(i)
      if(!int(size,2,length-i-2))return false
      if(marker===0xc0||marker===0xc1||marker===0xc2){
        if(frame||byte(i+2)!==8||!int(word(i+3),1,side)||!int(word(i+5),1,side)||
           !int(byte(i+7),1,4)||size!==8+3*byte(i+7))return false
        frame=true
      }else if(marker===0xda){
        return frame&&int(byte(i+2),1,4)&&size===6+2*byte(i+2)&&i+size<length-2
      }else if(![0xc4,0xdb,0xdd,0xfe].includes(marker)&&!int(marker,0xe0,0xef))return false
      i+=size
    }
    return false
  }
  const deckPhotos=d=>[d?.backPhoto,d?.facePhoto,...(Array.isArray(d?.cards)?d.cards.map(c=>c?.photo):[])]
  function photoChars(p){
    let chars=p?.board?.atlas?JSON.stringify(p.board.atlas).length:0
    if(!Array.isArray(p?.decks))return chars
    for(const d of p.decks)for(const image of deckPhotos(d))if(typeof image==='string')chars+=image.length
    return chars
  }
  const validCard=x=>record(x)&&label(x.name,40)&&int(x.value,-99,99)&&int(x.count,1,40)
  const validDeck=d=>record(d)&&typeof d.id==='string'&&/^d[1-9]\d{0,7}$/.test(d.id)&&label(d.name,40)&&
    int(d.copies,1,8)&&int(d.deal,0,10)&&list(d.cards,80,c=>validCard(c)&&(c.symbol===undefined||typeof c.symbol==='string'&&
      ['key','gem','map','pearl','bridge','tent','water','coin','heart','star','sun','moon'].includes(c.symbol)))&&d.cards.length>0&&
    ['paper','night','ivory','mint'].includes(d.face)&&['violet','ruby','teal','gold'].includes(d.back)

  // Keep the accepted dice syntax in sync with rollDice, without consuming
  // any randomness during document validation or editor redraws.
  function validDice(expr){
    if(!str(expr,40))return false
    const m=/^(\d{1,2})?[dд](\d{1,3})([+-]\d{1,4})?$/i.exec(expr.replace(/\s/g,''))
    return !!m&&int(Number(m[1]||1),1,40)&&int(Number(m[2]),2,100)
  }

  function error(p,t=ru){
    if(!record(p)||p.game!=='flow'||p.version!==1)return t('Неизвестный формат игры.','Unknown game format.')
    if(p.tutorial!==undefined&&!window.validTutorial(p.tutorial))return t('Проверьте шаги обучения и варианты ответов.','Check the tutorial steps and answers.')
    if(p.difficulty!==undefined&&![-2,0,2].includes(p.difficulty)||p.tieBreak!==undefined&&!['random','host'].includes(p.tieBreak)||
       p.configurable!==undefined&&(!list(p.configurable,3,k=>['difficulty','tieBreak','deal'].includes(k))||new Set(p.configurable).size!==p.configurable.length))
      return t('Проверьте правила партии.','Check game rules.')
    if(p.minPlayers!==undefined&&!int(p.minPlayers,1,12))return t('Число игроков от 1 до 12.','Choose 1–12 players.')
    if(!label(p.title,64)||!str(p.description,500))return t('Укажите название до 64 знаков и описание до 500 знаков.','Enter a title up to 64 characters and a description up to 500 characters.')
    if(p.partyTrack!==undefined){
      const route=p.partyTrack,keys=['jump','retry','bonus']
      if(p.presentation!=='party'||!record(route)||![undefined,20,30].includes(route.finish)||
         !keys.every(k=>list(route[k],29,x=>int(x,1,(route.finish??20)-1))))
        return t('Проверьте маршрут и номера клеток.','Check the track and its spaces.')
      const stops=keys.flatMap(k=>route[k])
      if(new Set(stops).size!==stops.length)return t('Два события на одной клетке.','Two events on one space.')
    }
    if(!list(p.roles,12,r=>record(r)&&label(r.name,40)&&str(r.team,40)&&str(r.secret,400)&&int(r.count,1,12)&&['owner','team','all','host'].includes(r.visibility)))
      return t('Проверьте роли, их названия, тираж и видимость.','Check roles, names, copies and visibility.')
    if(!list(p.stats,8,x=>record(x)&&label(x.name,40)&&int(x.value,-999,999))||!p.stats.length)
      return t('Добавьте от 1 до 8 характеристик со значениями от −999 до 999.','Add 1–8 stats with values from −999 to 999.')
    if(p.variables!==undefined&&(!list(p.variables,16,x=>record(x)&&label(x.name,40)&&
      typeof x.visible==='boolean'&&(x.kind==='number'?int(x.value,-999,999):x.kind==='flag'&&flagValue(x.value)))||
      new Set(p.variables.map(x=>x.name.trim().toLowerCase())).size!==p.variables.length))
      return t('Проверьте общие переменные. До 16 разных названий, начальное значение от −999 до 999, для флага 0 или 1.','Check shared variables. Use up to 16 unique names, initial values from −999 to 999 or 0/1 for flags.')
    if(!list(p.items,20,x=>label(x,40)))return t('Проверьте названия предметов. До 20 предметов по 40 знаков.','Check item names. Use up to 20 items of 40 characters each.')
    if(!list(p.cards,60,validCard)||!int(p.deal,0,10))
      return t('Проверьте колоду. У каждой карты должно быть имя, значение от −99 до 99 и от 1 до 40 копий.','Check the deck. Each card needs a name, value from −99 to 99 and 1–40 copies.')
    if(p.decks!==undefined){
      if(p.cards.length||p.deal)return t('Для нескольких колод задайте карты и раздачу внутри каждой колоды.','Set cards and starting hand sizes on each deck.')
      if(!list(p.decks,8,record)||!p.decks.length)return t('Добавьте от 1 до 8 колод.','Add 1–8 decks.')
      if(new Set(p.decks.map(d=>d.id)).size!==p.decks.length)return t('Идентификаторы колод повторяются.','Duplicate deck IDs.')
      let total=0
      for(const [i,d] of p.decks.entries()){
        if(!validDeck(d))return t('Колода ','Deck ')+(i+1)+t(' · Проверьте название, оформление, состав (1–80 карт), число комплектов (1–8) и раздачу (0–10).',' · Check the name, style, card types (1–80), copies (1–8) and initial hand size (0–10).')
        if(deckPhotos(d).some(image=>image!==undefined&&!validPhoto(image)))
          return t('Колода ','Deck ')+(i+1)+t(' · Загрузите фото заново через редактор карт. Допустим JPEG до 640 × 640 пикселей.',' · Reload photos in the card editor. Use JPEG up to 640 × 640 pixels.')
        total+=d.cards.reduce((sum,c)=>sum+c.count*d.copies,0)
      }
      if(photoChars(p)>1700000)return t('Фотографии занимают слишком много места. Удалите часть снимков или уменьшите их размер.','Card photos exceed the limit. Remove some photos or reduce their size.')
      if(total>2000)return t('Во всех колодах вместе должно быть не больше 2 000 карт с учётом копий.','Use up to 2,000 cards across all decks, including copies.')
    }
    if(!record(p.board)||!['none','square','hex'].includes(p.board.kind)||!int(p.board.w,2,10)||!int(p.board.h,2,10))
      return t('Укажите вид поля и размеры от 2 до 10.','Choose a board layout and dimensions from 2 to 10.')
    if(p.board.atlas!==undefined){
      if(!window.Atlas||p.board.kind==='none')return t('Включите поле 3.0.','Enable board 3.0.')
      const problem=Atlas.error(p,t)
      if(problem)return problem
    }
    if(!['off','random','high'].includes(p.bots))return t('Укажите режим ботов.','Choose a bot mode.')
    if(!list(p.nodes,150,n=>record(n)&&typeof n.id==='string'&&/^n\d+$/.test(n.id))||!p.nodes.length)
      return t('Добавьте от 1 до 150 узлов с идентификаторами вида n1.','Use 1–150 nodes with IDs such as n1.')
    if(p.strategy!==undefined){
      const problem=Strategy.error(p,t)
      if(problem)return problem
    }
    const nodes=new Map(p.nodes.map(n=>[n.id,n]))
    if(nodes.size!==p.nodes.length)return t('Идентификаторы узлов повторяются.','Duplicate node IDs.')
    if(!nodes.has(p.start))return t('Выберите начальный узел.','Choose the starting node.')
    const stat=i=>int(i,0,p.stats.length-1)
    const variable=i=>int(i,0,(p.variables?.length||0)-1)
    const variableTest=x=>variable(x.variable)&&comparable(x)&&
      (p.variables[x.variable].kind==='number'||x.op==='eq'&&flagValue(x.amount))
    const condition=x=>record(x)&&(
      x.trigger==='node'&&nodes.has(x.node)||x.trigger==='win'||
      x.trigger==='stat'&&stat(x.stat)&&comparable(x)||x.trigger==='variable'&&variableTest(x)||
      x.trigger==='item'&&label(x.key,40))
    if(p.achievements!==undefined){
      const ids=new Set()
      if(!list(p.achievements,32,a=>{
        if(!record(a)||typeof a.id!=='string'||!/^[a-zA-Z0-9][a-zA-Z0-9_-]{0,47}$/.test(a.id)||
           Object.hasOwn(Object.prototype,a.id)||['prototype','toJSON'].includes(a.id)||ids.has(a.id))return false
        ids.add(a.id)
        if(!label(a.title,64)||/[<>\u0000-\u001f\u007f]/.test(a.title))return false
        if(a.trigger==='all')return list(a.conditions,8,condition)&&a.conditions.length>=2
        return a.trigger==='win'?a.node===undefined:a.trigger==='node'&&nodes.has(a.node)
      }))
        return t('Проверьте достижения. Нужны уникальный ID, название до 64 знаков и условие получения. Для набора укажите 2–8 условий. Максимум 32 достижения.','Check achievements. Use a unique ID, a name of up to 64 characters and a valid trigger. A set needs 2–8 conditions. Limit 32.')
    }
    if(p.abilities!==undefined&&!list(p.abilities,10,a=>record(a)&&label(a.name,40)&&stat(a.stat)&&int(a.amount,-99,99)&&int(a.uses,1,9)))
      return t('Проверьте способности. Укажите название, характеристику, изменение от −99 до 99 и от 1 до 9 применений.','Check abilities. Enter a name, stat, change from −99 to 99 and 1–9 uses.')
    const at=(n,ru,en)=>t('Узел ','Node ')+(p.nodes.indexOf(n)+1)+' · '+t(ru,en)
    for(const n of p.nodes){
      if(!label(n.title,64)||!str(n.text,2000)||!int(n.x,0,10000)||!int(n.y,0,10000))
        return at(n,'Проверьте название, текст и координаты.','Check the title, text and position.')
      if(p.presentation==='party'&&((n.seconds!==undefined&&!int(n.seconds,5,600))||
         (n.tip!==undefined&&!str(n.tip,400))))
        return at(n,'Проверьте время и подсказку карточки.','Check the card timer and hint.')
      if(n.timeoutChoice!==undefined){
        const scene=responseScene(n,p)
        if(!n.seconds||!Array.isArray(scene?.options)||!int(n.timeoutChoice,0,scene.options.length-1)||
            nodes.get(scene.options[n.timeoutChoice]?.next)?.type!=='turn')
          return at(n,'Для таймера выберите ответ, который сразу передаёт ход.','Choose a timeout answer that passes the turn directly.')
      }
      const hexTarget=n.type==='check'&&n.source==='cell'&&p.board.atlas?.mode==='infinite'
      const amount=hexTarget?int(n.amount,1,2147483647):int(n.amount,-999,999)
      const missing=()=>at(n,'Выберите узел для каждого перехода.','Select a destination for every link.')
      if(n.deck!==undefined&&(n.type==='card'||n.type==='effect'&&n.action==='draw'||n.type==='check'&&n.source==='hand')&&
         !p.decks?.some(d=>d.id===n.deck))
        return at(n,'Выберите существующую колоду.','Choose an existing deck.')
      if(!['scene','end'].includes(n.type)&&!nodes.has(n.next))return missing()
      if(['roll','check','purchase'].includes(n.type)&&!nodes.has(n.otherwise))return missing()
      switch(n.type){
        case 'scene':
          if(!['turn','host','vote'].includes(n.mode)||!list(n.options,6,o=>record(o)&&label(o.label,64))||!n.options.length)
            return at(n,'Добавьте от 1 до 6 подписанных вариантов и укажите, кто выбирает.','Add 1–6 labelled options and choose who decides.')
          if(n.options.some(o=>!nodes.has(o.next)))return missing()
          break
        case 'roll':
          if(!validDice(n.expr)||!(n.stat===-1||stat(n.stat))||!amount)
            return at(n,'Проверьте бросок, характеристику и порог. Пример броска — 2d6+3.','Check the dice, stat and threshold. Example roll — 2d6+3.')
          break
        case 'check':
          if(n.source==='variable'){
            if(!variableTest(n))return at(n,'Выберите общую переменную и условие.','Choose a shared variable and condition.')
            break
          }
          if(!['stat','roll','hand','item','cell','goal','role','round','won'].includes(n.source)||!['ge','eq','lt'].includes(n.op)||
             !amount||!stat(n.stat)||!str(n.key,40))
            return at(n,'Проверьте условие, характеристику и значение.','Check the condition, stat and value.')
          if(hexTarget&&n.op==='eq'&&!Object.hasOwn(p.board.atlas.cells,n.amount))
            return at(n,'На поле нет клетки №'+n.amount+'. Выберите существующую клетку.','Space '+n.amount+' is missing. Choose an existing space.')
          if(n.source==='goal'&&(p.board.kind==='none'||n.op!=='eq'||!flagValue(n.amount)))
            return at(n,'Для проверки финиша включите поле и выберите равенство 1 или 0.','Enable the board and compare the goal flag to 1 or 0.')
          if(n.source==='goal'&&n.amount===1&&!p.strategy?.wins?.length&&p.board.atlas?.mode==='infinite'&&!Object.values(p.board.atlas.cells).some(c=>c.terrain==='goal'&&!c.blocked))
            return at(n,'Нарисуйте хотя бы одну доступную клетку кистью «Финиш» или измените условие победы в схеме.','Paint at least one passable Finish space or change the victory condition in the graph.')
          if(['item','role'].includes(n.source)&&!label(n.key,40))
            return at(n,'Введите название предмета или роли.','Enter an item or role name.')
          break
        case 'effect':
          if(globalEffect(n)){
            if(!variable(n.variable)||!amount||p.variables[n.variable].kind==='flag'&&(n.action!=='variableSet'||!flagValue(n.amount)))
              return at(n,'Выберите общую переменную. Флаг можно только включить или выключить.','Choose a shared variable. Flags can only be turned on or off.')
            break
          }
          if(!['add','set','give','take','draw','note'].includes(n.action)||!['turn','all','team','host'].includes(n.audience)||
             !stat(n.stat)||!amount||!str(n.key,400))
            return at(n,'Проверьте действие, получателей и значение.','Check the effect, recipients and value.')
          if(n.action==='draw'&&!int(n.amount,1,10))return at(n,'За раз можно взять от 1 до 10 карт.','Draw 1–10 cards at a time.')
          if(['give','take'].includes(n.action)&&!label(n.key,40))return at(n,'Введите название предмета до 40 знаков.','Enter an item name of up to 40 characters.')
          if(n.action==='note'&&!label(n.key,400))return at(n,'Заполните текст записи в журнале.','Write the journal entry.')
          break
        case 'purchase':
          if(!(n.source==='stat'?stat(n.stat):n.source==='variable'&&variable(n.variable)&&p.variables[n.variable].kind==='number')||
             !int(n.amount,1,999)||!(n.key===''||label(n.key,40)))
            return at(n,'Выберите счёт, цену 1–999 и предмет до 40 знаков. Для простой оплаты оставьте предмет пустым.','Choose a balance, a price of 1–999 and an item up to 40 characters. Leave the item blank for a payment.')
          break
        case 'move':
          if(p.board.kind==='none')return at(n,'Включите поле для перемещения.','Enable a board for movement.')
          if(!int(n.steps,1,10))return at(n,'Укажите от 1 до 10 шагов.','Choose 1–10 steps.')
          break
        case 'card':
          if(![undefined,'play','discard','pass','swap'].includes(n.operation))
            return at(n,'Выберите действие с картой.','Select a card action.')
          if(!stat(n.stat))return at(n,'Выберите характеристику для начисления очков.','Select a stat for card points.')
          break
        case 'table':
          if(!window.TableNode?.valid(n)||!stat(n.stat)||!amount)return at(n,'Проверьте правила, награду и шкалу.','Check rules, reward and stat.')
          break
        case 'turn':break
        case 'end':
          if(n.winStat!==undefined&&!stat(n.winStat))
            return at(n,'Выберите счётчик побед.','Choose a win counter.')
          if(n.victory!==undefined&&!['none','all','turn','score'].includes(n.victory)&&
             !(n.victory==='table'&&p.nodes.some(x=>x.type==='table'))&&
             !p.roles.some(r=>r.team.trim()&&n.victory==='team:'+r.team.trim()))
            return at(n,'Выберите, кто побеждает в финале.','Choose who wins at this ending.')
          break
        default:return at(n,'Неизвестный тип узла.','Unknown node type.')
      }
    }
    if(p.board.atlas&&(!p.strategy?.wins?.length&&p.nodes.some(n=>n.type==='check'&&n.source==='goal'&&n.amount===1)||
       p.strategy?.wins?.some(w=>w.kind==='goal')&&(p.strategy.winMode==='all'||p.strategy.wins.length===1))){
      const stranded=Atlas.audit(p.board).stranded
      if(stranded.length)return t('Нет пути к финишу со старта ','No path to a finish from start ')+stranded.join(', ')+'.'
    }
    if(!p.strategy?.wins?.length&&p.achievements?.some(a=>a.trigger==='win'||a.trigger==='all'&&a.conditions.some(c=>c.trigger==='win'))&&!p.nodes.some(n=>n.type==='end'&&victoryMode(p,n)!=='none'))
      return t('В разделе «Достижения» выберите победителей хотя бы для одного финала.','In Achievements, choose winners for at least one ending.')
    if(p.nodes.some(n=>n.type==='table')||p.strategy||p.minPlayers!==undefined){
      const {min,max}=TableNode.limits(p)
      if(min>max)return t('Для этих игр требуется разное число участников. Измените набор узлов.','These games need different player counts. Change the table nodes.')
    }
    // A loop is safe only when it passes through an explicit player action.
    // Check both outputs even if a given condition is currently always true.
    const path=new Set(),checked=new Set()
    function cyclic(n){
      if(checked.has(n)||!autoTypes.includes(n.type))return false
      if(path.has(n))return true
      path.add(n)
      if(cyclic(nodes.get(n.next))||(['check','purchase'].includes(n.type)&&cyclic(nodes.get(n.otherwise))))return true
      path.delete(n)
      checked.add(n)
      return false
    }
    for(const n of p.nodes){
      if(cyclic(n))return at(n,'Цикл из автоматических узлов. Добавьте действие игрока или измените связь.','Automatic loop. Add a player action or change a link.')
    }
    return ''
  }
  const validate=p=>!error(p)

  // One shared decision is safe only when the graph has no hidden
  // objectives, private deliveries or hands. In the cooperative adventures
  // role hints are optional and have no effect on a character's actions.
  function canShareTV(p,openTurns=false){
    if(p?.strategy?.phases?.some(Strategy.simultaneous))return false
    if(p?.board?.atlas?.fog||Object.values(p?.board?.atlas?.cells||{}).some(c=>c.hidden)||p?.board?.atlas?.deck?.some(c=>c.hidden))return false
    if(!p?.nodes?.length||p.presentation==='party'||p.cards?.length||p.decks?.length)return false
    if(p.nodes.some(n=>n.type==='table'||n.type==='card'||n.source==='role'||n.source==='hand'||
      !openTurns&&n.type==='end'&&n.victory&&!['none','all'].includes(n.victory)||
      n.type==='purchase'&&n.key||
      n.type==='effect'&&(n.audience==='team'||['note','give','take'].includes(n.action)&&n.audience!=='all')))return false
    const privateRoles=p.roles?.some(r=>r.visibility!=='all'&&(r.secret||p.roles.length>1))
    return !privateRoles||['spire','whale','vault'].includes(p.cover)&&
      p.roles.every(r=>r.team&&r.team===p.roles[0].team)
  }
  function narrated(p){
    return !!p?.nodes?.some(n=>n.type==='scene')&&p.presentation!=='party'&&
      p.nodes.every(n=>n.type==='scene'?n.mode==='turn':['end','roll','effect','check','purchase'].includes(n.type))
  }

  const node=(s,p)=>p.nodes.find(n=>n.id===s.node)
  // An unmarked narrative ending is neutral. A standalone table can keep its
  // own outcome after a remix. Branches with different endings opt in explicitly.
  function victoryMode(p,n){
    return n.victory??(p.nodes.some(x=>x.type==='table')&&p.nodes.filter(x=>x.type==='end').length===1?'table':'none')
  }
  function tableVictors(table,rules){
    if(!table?.done)return []
    const ids=table.winners
    if(rules==='durak')return table.loser==null?[]:ids.slice()
    if(rules==='ochko'&&table.banker)return ids.slice()
    return rules==='mafia'||ids.length===1?ids.slice():[]
  }
  function victors(s,players,p){
    if(!s.done)return []
    if(s.strategy?.winner)return [s.strategy.winner]
    const n=node(s,p)
    if(n?.type!=='end')return []
    if(window.standardMatch?.(p)){
      const best=Math.max(...players.map(pl=>s.seats[pl.id].stats[0]))
      const leaders=players.filter(pl=>s.seats[pl.id].stats[0]===best)
      return leaders.length===1?[leaders[0].id]:[]
    }
    const mode=victoryMode(p,n)
    if(mode.startsWith('team:'))return players.filter(pl=>team(s,p,pl.id)===mode.slice(5)).map(pl=>pl.id)
    switch(mode){
      case 'score':{
        const best=Math.max(...players.map(pl=>s.seats[pl.id].stats[0]))
        return players.filter(pl=>s.seats[pl.id].stats[0]===best).map(pl=>pl.id)
      }
      case 'all':return players.map(pl=>pl.id)
      case 'turn':return wordTeam(s,s.turn)?.ids.slice()||[s.turn]
      case 'table':return s.lastVictors?.slice()||[]
      default:return []
    }
  }
  const role=(s,p,id)=>p.roles[s.seats[id].role]
  const team=(s,p,id)=>role(s,p,id)?.team.trim()||''
  const sameTeam=(s,p,a,b)=>a===b||!!team(s,p,a)&&team(s,p,a)===team(s,p,b)
  // Share the score, never the hand. A team's reader changes once per round.
  const wordTeam=(s,id)=>s.wordTeams?.find(group=>group.ids.includes(id))
  const wordSetup=(s,n,p)=>p.presentation==='party'&&s.step===0&&n.type==='scene'&&n.mode==='host'&&
    p.nodes.some(x=>x.type==='card'&&x.seconds&&responseScene(x,p))&&
    !p.nodes.some(x=>x.type==='table'||x.type==='scene'&&x.mode==='vote')
  function setWordTeams(s,players,names){
    if(!Array.isArray(names)||names.length!==players.length||!names.every(name=>typeof name==='string'&&name.length<=24&&!/[\x00-\x1f\u202a-\u202e\u2066-\u2069]/.test(name)))return false
    const groups=new Map()
    players.forEach(({id,name},i)=>{
      const label=names[i].trim(),key=label?label.toLowerCase():i
      if(!groups.has(key))groups.set(key,{name:label||name,ids:[]})
      groups.get(key).ids.push(id)
    })
    if(names.some(name=>name.trim()))s.wordTeams=[...groups.values()]
    return true
  }
  // Legacy saves use a numeric card index and a single pair of piles. In a
  // multi-deck game each card carries its origin as [deck index, card index].
  const definition=(p,ref)=>p.decks?p.decks[ref[0]].cards[ref[1]]:p.cards[ref]
  // Allocate image indices per recipient from their own hand and public piles
  // only. Repeated copies of the same photo cost one entry in this snapshot.
  function photoRef(photos,key,image){
    if(!photos||image===undefined)return {}
    if(!photos.has(image))photos.set(image,photos.size)
    return {[key]:photos.get(image)}
  }
  function card(p,ref,index,photos){
    if(ref===undefined)return null
    const {name,value,symbol,photo}=definition(p,ref)
    if(!p.decks)return {name,value}
    return {name,value,...(symbol?{symbol}:{}),deck:p.decks[ref[0]].id,...(index===undefined?{}:{index}),
      ...photoRef(photos,'photo',photo)}
  }
  const matches=(p,n,ref)=>n.deck===undefined||p.decks[ref[0]].id===n.deck
  const choices=(p,n,hand)=>hand.map((_,i)=>i).filter(i=>matches(p,n,hand[i]))
  function draw(pile,seat){
    if(!pile.draw.length){
      if(!pile.discard.length)return false
      pile.draw=shuffle(pile.discard)
      pile.discard=[]
    }
    seat.hand.push(pile.draw.pop())
    return true
  }
  function deal(s,ids,count,deck=0){
    const pile=s.decks?s.decks[deck]:s
    for(let i=0;i<count;i++)for(const id of ids){
      const seat=s.seats[id]
      if(s.decks&&seat.hand.length>=maxHand)continue
      if(!draw(pile,seat))return
    }
  }
  function log(s,event,to){
    // Separate buffers prevent a private note from evicting other players'
    // history and keep internal sequence counters out of the network view.
    const notes=event.type==='note'
    const targets=to?to.map(id=>s.seats[id].notes):[notes?s.notes:s.events]
    const entry={seq:++s.seq,round:s.round,private:!!to,...event}
    for(const entries of targets){
      entries.push(entry)
      if(entries.length>(notes?40:60))entries.shift()
    }
  }
  function effect(s,n,p){
    if(globalEffect(n)){
      s.variables[n.variable]=n.action==='variableSet'?n.amount:s.variables[n.variable]+n.amount
      return
    }
    const ids=Object.keys(s.seats).filter(id=>n.audience==='all'||
        (n.audience==='team'&&sameTeam(s,p,id,s.turn))||id===(n.audience==='host'?(s.hostId??'p0'):s.turn))
    if(n.action==='note'){
      log(s,{type:'note',id:'',text:n.key,audience:n.audience},n.audience==='all'?null:ids)
      return
    }
    if(n.action==='draw')return deal(s,ids,n.amount,n.deck===undefined?0:p.decks.findIndex(d=>d.id===n.deck))
    for(const id of ids){
      const me=s.seats[id]
      if(n.action==='add')me.stats[n.stat]+=n.amount
      if(n.action==='add'&&n.announce===true&&n.audience==='turn')
        log(s,{type:'change',id,text:n.title,stat:n.stat,value:n.amount,total:me.stats[n.stat]})
      if(n.action==='set')me.stats[n.stat]=n.amount
      if(s.wordTeams&&n.audience==='turn'&&['add','set'].includes(n.action)){
        for(const member of wordTeam(s,id).ids)s.seats[member].stats[n.stat]=me.stats[n.stat]
      }
      if(n.action==='give'&&!me.items.includes(n.key))me.items.push(n.key)
      if(n.action==='take')me.items=me.items.filter(x=>x!==n.key)
    }
  }
  function test(s,n,p){
    const me=s.seats[s.turn]
    if(n.source==='variable')return compare(s.variables[n.variable],n)
    if(n.source==='goal')return Number(Atlas.isGoal(s,p.board,me.cell))===n.amount
    if(n.source==='won')return s.lastWinners?.includes(s.turn)===true
    if(n.source==='item')return me.items.includes(n.key)
    if(n.source==='role')return role(s,p,s.turn)?.name===n.key
    const count=n.source==='hand'&&n.deck!==undefined?choices(p,n,me.hand).length:
      {roll:s.last,stat:me.stats[n.stat],hand:me.hand.length,cell:me.cell,round:s.round}[n.source]
    return compare(count,n)
  }
  function purchase(s,n){
    const me=s.seats[s.turn],shared=n.source==='variable'
    const account=shared?s.variables:me.stats,index=shared?n.variable:n.stat
    if(account[index]<n.amount||n.key&&me.items.includes(n.key))return false
    account[index]-=n.amount
    if(n.key)me.items.push(n.key)
    return true
  }
  function qualifies(s,seat,a,won){
    return a.conditions.every(c=>{
      switch(c.trigger){
        case 'win':return won
        case 'node':return s.visited?.[c.node]===true
        case 'item':return seat.items.includes(c.key)
        case 'stat':return compare(seat.stats[c.stat],c)
        case 'variable':return compare(s.variables[c.variable],c)
        default:return false
      }
    })
  }
  function earned(s,p,id,a,won){
    const seat=s.seats?.[id]
    if(a.trigger==='win')return !!won
    if(a.trigger==='node')return s.earnedNodes?.includes(a.id)===true
    return a.trigger==='all'&&!!seat&&(seat.earned?.includes(a.id)||qualifies(s,seat,a,won))
  }
  // Capture short-lived matches between automatic effects, including an item
  // that gets consumed before the next scene. Wins use the actual table outcome.
  function capture(s,p){
    if(!s.visited)return
    for(const a of p.achievements){
      if(a.trigger!=='all'||a.conditions.some(c=>c.trigger==='win'))continue
      for(const seat of Object.values(s.seats)){
        if(!seat.earned?.includes(a.id)&&qualifies(s,seat,a,false)){
          seat.earned??=[]
          seat.earned.push(a.id)
        }
      }
    }
  }
  function enter(s,p,players,next){
    const playedRound=s.round
    // Every chain is bounded by the validated acyclic automatic subgraph.
    // The guard also protects against a corrupted local save after a reload.
    for(let i=0;i<p.nodes.length;i++){
      s.node=next
      if(s.visited)s.visited[next]=true
      for(const award of p.achievements||[]){
        if(award.trigger!=='node'||award.node!==next)continue
        s.earnedNodes??=[]
        if(!s.earnedNodes.includes(award.id))s.earnedNodes.push(award.id)
      }
      const n=node(s,p)
      onVisit?.(n)
      capture(s,p)
      if(s.strategy&&Strategy.won(s,p))return
      if(n.type==='table'){s.table=TableNode.init(n,players);return}
      if(p.presentation==='party'){
        // Judged cards wait for the reader. A series of words then shares
        // the same clock until a handoff, a new roll or the end of the game.
        if(n.type==='turn'||n.type==='roll'||n.type==='end')delete s.promptSince
        if(n.type==='card'&&n.seconds&&!responseScene(n,p))s.promptSince??=Date.now()
        // A spoken answer may be judged just after the bell. If that answer
        // would deal another prompt on the same expired clock, do not show it.
        if(n.timeoutChoice!==undefined&&s.promptSince!=null&&Date.now()-s.promptSince>=n.seconds*1000){
          const hand=s.seats[s.turn].hand
          if(hand.length===1&&matches(p,n,hand[0])){
            returnPrompt(s,hand)
            next=responseScene(n,p).options[n.timeoutChoice].next
            continue
          }
        }
      }
      if(n.type==='turn'){
        const teams=s.wordTeams
        const idx=teams?(teams.indexOf(wordTeam(s,s.turn))+1)%teams.length:
          (players.findIndex(x=>x.id===s.turn)+1)%players.length
        if(!idx)s.round++
        s.turn=teams?teams[idx].ids[(s.round-1)%teams[idx].ids.length]:players[idx].id
      }else if(n.type==='effect')effect(s,n,p)
      else if(!autoTypes.includes(n.type)){
        s.done=n.type==='end'
        if(n.type==='move'&&s.strategy)Strategy.begin(s,p)
        if(s.done){
          // A turn node can advance the internal round to test a limit.
          // Report the round of the last action, keeping checks unchanged.
          if(s.round!==playedRound&&p.presentation!=='party')s.finalRound=playedRound
          if(n.winStat!==undefined&&n.victory?.startsWith('team:')){
            for(const id of victors(s,players,p))s.seats[id].stats[n.winStat]++
          }
        }
        return
      }
      const passed=n.type==='check'?test(s,n,p):n.type==='purchase'?purchase(s,n):true
      next=passed?n.next:n.otherwise
    }
    throw Error('automatic loop')
  }
  function init(players,p,hostId='p0'){
    if(!validate(p)||(p.bots==='off'&&players.some(x=>x.bot)))throw Error('flow')
    if(p.nodes.some(n=>n.type==='table')||p.strategy||p.minPlayers!==undefined){
      const {min,max}=TableNode.limits(p)
      if(players.length<min||players.length>max)throw Error('players')
    }
    const roles=p.roles.flatMap((r,i)=>Array(r.count).fill(i)).slice(0,players.length)
    while(roles.length<players.length)roles.push(p.roles.length-1)
    shuffle(roles)
    const s={node:p.start,turn:'p0',hostId,round:1,step:0,last:0,botSteps:0,paused:false,votes:{},
      seats:{},seq:0,events:[],notes:[],done:false,earnedNodes:[]}
    if(p.variables?.length)s.variables=p.variables.map(x=>x.value)
    if(p.achievements?.some(a=>a.trigger==='all'))s.visited={}
    players.forEach(({id},i)=>{
      s.seats[id]={role:roles[i],stats:p.stats.map(x=>x.value),items:p.items.slice(),cell:1,hand:[],notes:[]}
    })
    if(p.board.atlas)Atlas.init(s,p.board,players)
    if(p.strategy)Strategy.init(s,p,players)
    const ids=players.map(x=>x.id)
    if(p.decks){
      s.decks=p.decks.map((d,i)=>({
        draw:shuffle(d.cards.flatMap((c,j)=>Array(c.count*d.copies).fill([i,j]))),discard:[]
      }))
      p.decks.forEach((d,i)=>deal(s,ids,d.deal,i))
    }else{
      s.draw=shuffle(p.cards.flatMap((c,i)=>Array(c.count).fill(i)))
      s.discard=[]
      deal(s,ids,p.deal)
    }
    enter(s,p,players,p.start)
    return s
  }
  // 1-based cells in row-major order. Odd hex rows shift right by half a cell.
  function moves(s,p,n){
    const {w,h,kind}=p.board
    const xy=cell=>{
      const y=Math.floor((cell-1)/w),x=(cell-1)%w
      return [kind==='hex'?x-Math.floor(y/2):x,y]
    }
    const [x,y]=xy(s.seats[s.turn].cell),cells=[]
    for(let i=1;i<=w*h;i++){
      const [a,b]=xy(i),dx=a-x,dy=b-y
      const dist=kind==='hex'?Math.max(Math.abs(dx),Math.abs(dy),Math.abs(dx+dy)):Math.abs(dx)+Math.abs(dy)
      if(dist>0&&dist<=n.steps)cells.push(i)
    }
    return cells
  }
  function can(s,id,n){
    if(s.done||s.paused||!Object.hasOwn(s.seats,id))return false
    if(s.strategy&&Strategy.pending(s))return Strategy.can(s,id)
    if(n.type==='table')return TableNode.can(s.table,id,n,s.hostId)
    if(n.type==='scene'){
      if(n.mode==='vote')return s.sharedTV?s.turn===id:!Object.hasOwn(s.votes,id)
      if(n.mode==='host')return id===(s.hostId??'p0')
    }
    return s.turn===id
  }
  function nextSeat(s,players,p){
    if(s.paused)return s.hostId??'p0'
    const n=node(s,p)
    return players.find(x=>!x.bot&&can(s,x.id,n))?.id||null
  }
  function sameVote(s,a,p){
    if(s.strategy&&Strategy.simultaneous(s.strategy.phase))return !s.done&&!s.paused&&a?.type==='strategy'&&a.step===s.step&&a.tool===undefined
    const n=node(s,p)
    if(n.type==='table'&&n.rules==='mafia')return !s.done&&!s.paused&&!s.table.done&&a?.type==='table'&&a.step===s.step&&a.tool===undefined&&a.move?.type==='choose'
    return !s.done&&!s.paused&&!s.sharedTV&&a?.type==='choice'&&a.step===s.step&&a.tool===undefined&&n.type==='scene'&&n.mode==='vote'
  }
  function choose(s,id,n,index,players,p,abstain=false){
    if(!abstain&&!int(index,0,n.options.length-1))return false
    const voting=n.mode==='vote'&&!s.sharedTV
    let tie
    if(voting){
      // Only a host-side skip can abstain. A player action must name an option.
      s.votes[id]=abstain?-1:index
      const cast=Object.values(s.votes)
      if(cast.length<players.length)return true
      const counts=n.options.map((_,i)=>cast.filter(x=>x===i).length)
      const tied=counts.map((_,i)=>i).filter(i=>counts[i]===Math.max(...counts))
      const hostVote=s.votes[s.hostId??'p0']
      const byHost=p.tieBreak==='host'&&tied.includes(hostVote)
      if(tied.length>1)tie=byHost?'host':'random'
      index=byHost?hostVote:pick(tied)
      s.votes={}
    }
    const option=n.options[index]
    log(s,{type:voting?'vote':'choice',id:voting?'':id,text:option.label,...(tie?{tie}:{})})
    return option.next
  }
  function transfer(s,n,players,p){
    if(n.operation!=='pass'&&n.operation!=='swap')return null
    if(players.length===1)return {solo:true}
    const target=players[(players.findIndex(x=>x.id===s.turn)+1)%players.length].id
    const other=s.seats[target].hand
    const returns=n.operation==='swap'?choices(p,n,other):[]
    const blocked=!!s.decks&&other.length>=maxHand&&!returns.length
    return {target,other,returns,blocked}
  }
  function playCard(s,id,index,n,players,p){
    const hand=s.seats[id].hand,trade=transfer(s,n,players,p)
    if(!hand.some(ref=>matches(p,n,ref))||trade?.solo||trade?.blocked){
      if(index!==-1&&!(trade?.solo&&!p.decks&&int(index,0,hand.length-1)))return false
      log(s,{type:'skip',id,solo:!!trade?.solo,...(trade?.blocked?{blocked:true}:{})})
      return true
    }
    if(!int(index,0,hand.length-1)||!matches(p,n,hand[index]))return false
    const [ref]=hand.splice(index,1)
    if(trade){
      const {target,other,returns}=trade
      // Draw the return card before depositing ours so it cannot come back.
      if(returns.length)hand.push(other.splice(pick(returns),1)[0])
      other.push(ref)
      log(s,{type:returns.length?'swap':'pass',id,target})
    }else{
      const pile=s.decks?s.decks[ref[0]]:s,c=card(p,ref)
      pile.discard.push(ref)
      const event={id,text:c.name,value:c.value,...(p.decks?{deck:c.deck}:{})}
      if(n.operation==='discard')log(s,{type:'discard',...event})
      else{
        s.seats[id].stats[n.stat]+=c.value
        log(s,{type:'card',...event,stat:n.stat})
      }
    }
    return true
  }
  function ability(s,id,n,players,a,index){
    const used=s.seats[id].abilities?.[index]
    const remaining=a.uses-(used?.count||0)
    const available=remaining>0&&used?.step!==s.step&&s.turn===id&&can(s,id,n)&&players.some(x=>x.id===id&&!x.bot)
    return {name:a.name,stat:a.stat,amount:a.amount,remaining,can:available}
  }
  // A party card can be discarded and judged in one tap or in two steps.
  function responseScene(n,p){
    if(p.presentation!=='party'||n.type!=='card'||n.operation!=='discard')return
    const response=p.nodes.find(x=>x.id===n.next)
    if(response?.type==='scene'&&response.mode==='turn')return response
  }
  function awaitingStart(s,n,p){
    return s.promptSince==null&&n.seconds&&responseScene(n,p)
  }
  function returnPrompt(s,hand){
    const ref=hand.pop()
    const pile=s.decks?s.decks[ref[0]]:s
    pile.draw.unshift(ref)
  }
  // Find a single unambiguous handoff without running any skipped actions.
  // Never pick a story branch, resolve a table or decide for the whole group.
  function skipTarget(s,id,players,p){
    const n=node(s,p)
    if(!n||n.type==='table'||!can(s,id,n)||!players.some(x=>x.id===id&&!x.bot))return null
    if(s.strategy&&Strategy.pending(s))return n
    if(n.type==='scene'&&n.mode==='vote'){
      if(s.sharedTV)return null
      const votes=Object.values(s.votes)
      // Don't let an empty ballot turn into a random story choice.
      return votes.length+1<players.length||votes.some(x=>x>=0)?n:null
    }
    if(n.type==='scene'&&n.mode==='host'||players.length===1&&p.presentation!=='party')return null
    const nodes=new Map(p.nodes.map(x=>[x.id,x])),pending=new Set([n.id])
    let turn=null
    for(const key of pending){
      const part=nodes.get(key)
      if(part.type==='turn'){
        if(turn)return null
        turn=part
      }else if(part.type==='scene'){
        if(part.mode==='turn')for(const option of part.options)pending.add(option.next)
      }else if(part.type!=='table'&&part.type!=='end'){
        pending.add(part.next)
        if(['check','purchase','roll'].includes(part.type))pending.add(part.otherwise)
      }
    }
    return turn
  }
  function canSkip(s,id,players,p){return !!skipTarget(s,id,players,p)}
  function strategicAction(s,id,a,players,p,skip=false){
    const status=Strategy.act(s,p,id,a,skip)
    if(!status)return false
    s.botSteps=players.find(x=>x.id===id).bot?s.botSteps+1:0
    if(status!=='pending'){
      s.step++
      if(!s.done&&!s.strategy.phase)enter(s,p,players,node(s,p).next)
    }
    if(s.botSteps>=24&&!s.done&&!nextSeat(s,players,p))s.paused=true
    return true
  }
  function skip(s,id,players,p){
    const target=skipTarget(s,id,players,p)
    if(!target)return false
    const vote=target.type==='scene'
    log(s,{type:'skip',id,manual:true,vote})
    if(s.strategy&&Strategy.pending(s))return strategicAction(s,id,{op:'pass'},players,p,true)
    if(s.strategy)s.strategy.phase=''
    if(p.board.atlas)s.atlas.justPlaced=false
    s.botSteps=0
    let next=target.id
    if(vote){
      next=choose(s,id,target,null,players,p,true)
      if(next===true)return true // Other players are still voting at this step.
    }else if(p.presentation==='party'){
      // An unjudged word must not appear in the public discard pile or log.
      const n=node(s,p),hand=s.seats[id].hand
      if(responseScene(n,p)&&hand.length===1&&matches(p,n,hand[0])){
        returnPrompt(s,hand)
      }
      // Some packs end every turn by clearing an encore flag. Only carry out
      // a mandatory flag reset, never score, draw or apply a missed challenge.
      const incoming=p.nodes.filter(x=>x.next===next||x.otherwise===next||
        x.type==='scene'&&x.options.some(o=>o.next===next))
      const reset=incoming[0]
      if(incoming.length===1&&reset.type==='effect'&&reset.action==='variableSet'&&reset.amount===0&&
        p.variables[reset.variable].kind==='flag')effect(s,reset,p)
    }
    s.step++
    enter(s,p,players,next)
    return true
  }
  function act(s,id,a,players,p){
    if(s.done||!Object.hasOwn(s.seats,id)||a.step!==s.step)return false
    if(a.type==='note'){
      if(s.sharedTV&&a.private==='yes')return false
      if(!label(a.text,400)||![undefined,'yes','no'].includes(a.private))return false
      log(s,{type:'note',id,text:a.text.trim()},a.private==='yes'?[id]:null)
      return true
    }
    if(s.paused){
      if(a.type!=='resume'||id!==(s.hostId??'p0'))return false
      s.botSteps=0
      s.paused=false
      return true
    }
    const n=node(s,p),me=s.seats[id]
    if(a.type==='ability'){
      if(n.type==='table'||s.strategy&&Strategy.pending(s))return false
      if(!p.abilities||!int(a.index,0,p.abilities.length-1))return false
      const spec=p.abilities[a.index],option=ability(s,id,n,players,spec,a.index)
      if(!option.can)return false
      me.abilities??=[]
      me.abilities[a.index]={count:spec.uses-option.remaining+1,step:s.step}
      me.stats[spec.stat]+=spec.amount
      capture(s,p)
      log(s,{type:'ability',id,text:spec.name,stat:spec.stat,value:spec.amount})
      if(s.strategy)Strategy.won(s,p)
      return true
    }
    if(!can(s,id,n))return false
    if(s.strategy&&Strategy.pending(s))return a.type==='strategy'&&strategicAction(s,id,a,players,p)
    if(awaitingStart(s,n,p)){
      if(a.type!=='startPrompt')return false
      s.promptSince=Date.now()
      s.step++
      s.promptStep=s.step
      return true
    }
    if(a.type!==(n.type==='scene'?'choice':n.type))return false
    const previousPosition=p.presentation==='party'?me.stats[0]:null
    // The value printed on a card is not the award. Capture the change after
    // the judgement, including penalties, bonuses and the finish-line cap.
    const judgement=previousPosition!==null&&n.type==='scene'&&s.events.at(-1)?.type==='discard'&&
      s.events.at(-1).id===id?s.events.at(-1):null
    let next=n.next
    if(n.type==='table'){
      if(s.table.done){
        if(a.move?.finish!==true)return false
        // The standard series checks whether the host won and grants their
        // souvenir. Custom graphs retain the turn from before the subgame.
        if(window.standardMatch?.(p))s.turn=id
        s.lastWinners=s.table.winners.slice()
        s.lastVictors=tableVictors(s.table,n.rules)
        for(const who of s.lastWinners)s.seats[who].stats[n.stat]+=n.amount
        delete s.table
      }else{
        const phase=s.table.phase,runoff=!!s.table.runoff?.length
        if(!TableNode.act(s.table,id,a.move,players,n,s.hostId))return false
        const partial=n.rules==='mafia'&&phase===s.table.phase&&runoff===!!s.table.runoff.length&&!s.table.done
        if(!partial)s.step++
        next=true
      }
    }else if(n.type==='scene'){
      if(wordSetup(s,n,p)){
        if(!int(a.index,0,n.options.length-1))return false
        if(a.wordTeams!==undefined&&!setWordTeams(s,players,a.wordTeams))return false
        if(a.reverseWords===true)s.reverseWords=true
      }
      next=choose(s,id,n,a.index,players,p)
      if(next===false)return false
    }else if(n.type==='move'){
      const cell=typeof a.cell==='string'&&/^[1-9]\d{0,9}$/.test(a.cell)?Number(a.cell):a.cell
      if(p.board.atlas){
        const result=Atlas.act(s,p,id,n,{...a,cell},log)
        if(!result)return false
        if(result==='placed'){s.step++;return true}
        if(s.strategy){
          Strategy.advance(s,p)
          if(s.done||s.strategy.phase){s.step++;s.botSteps=0;return true}
        }
      }else{
        if(!moves(s,p,n).includes(cell))return false
        me.cell=cell
        log(s,{type:'move',id,value:cell})
      }
    }else if(n.type==='roll'){
      const {dice,mod,total}=rollDice(n.expr)
      const bonus=n.stat===-1?0:me.stats[n.stat]
      s.last=total+bonus
      log(s,{type:'roll',id,value:s.last,dice,mod,stat:n.stat,bonus,target:n.amount+(p.difficulty??0)})
      if(s.last<n.amount+(p.difficulty??0))next=n.otherwise
    }else if(n.type==='card'){
      if(a.answer!==undefined){
        const scene=responseScene(n,p)
        if(!scene||!int(a.answer,0,scene.options.length-1)||!int(a.index,0,me.hand.length-1))return false
      }
      if(!playCard(s,id,a.index,n,players,p))return false
    }else return false
    s.botSteps=players.find(x=>x.id===id).bot?s.botSteps+1:0
    // A partial vote leaves step unchanged for simultaneous remote replies.
    if(next!==true){
      s.step++
      enter(s,p,players,next)
      if(judgement)judgement.award=me.stats[0]-previousPosition
      if(p.partyTrack&&previousPosition!==me.stats[0])s.trackMove={id,step:s.step,from:previousPosition}
      if(n.type==='card'&&a.answer!==undefined)
        return act(s,id,{type:'choice',step:s.step,index:a.answer},players,p)
    }
    if(s.botSteps>=24&&!s.done&&!nextSeat(s,players,p))s.paused=true
    return true
  }
  // For a custom board, a higher cell number is only a convention. An
  // explicit goal immediately after a move can make an earlier cell better.
  function botPick(options,value,seat,p,n,me){
    const {botLevel,botStyle}=seat
    if(botLevel==='easy'||botLevel!=='hard'&&p.bots!=='high'&&(!botStyle||botStyle==='balanced'))return pick(options)
    const play=n.type==='card'&&(!n.operation||n.operation==='play')
    const check=botLevel==='hard'&&p.nodes.find(x=>x.id===n.next&&x.type==='check')
    if(check&&(play&&check.source==='stat'&&check.stat===n.stat||n.type==='move'&&check.source==='cell')){
      const wins=id=>p.nodes.some(x=>x.id===id&&x.type==='end'&&['turn','all'].includes(x.victory))
      const success=wins(check.next)
      if(success!==wins(check.otherwise)){
        const finish=options.filter(i=>compare((play?me.stats[n.stat]:0)+value(i),check)===success)
        if(finish.length)options=finish
      }
    }
    const saveBest=botStyle==='careful'||n.type==='card'&&!play
    return options.reduce((a,b)=>(saveBest?value(b)<value(a):value(b)>value(a))?b:a)
  }
  function bot(s,id,players,p){
    const n=node(s,p),me=s.seats[id],seat=players.find(x=>x.id===id&&x.bot)
    if(p.bots==='off'||!can(s,id,n)||!seat)return null
    if(s.strategy&&Strategy.pending(s))return Strategy.bot(s,p,id)
    const a={type:n.type,step:s.step}
    if(n.type==='table'){
      const move=TableNode.bot(s.table,id,players,n)
      return move?{...a,move}:null
    }
    if(n.type==='scene')return {...a,type:'choice',index:Math.floor(Math.random()*n.options.length)}
    if(n.type==='card'){
      if(awaitingStart(s,n,p))return {...a,type:'startPrompt'}
      const indices=choices(p,n,me.hand),trade=transfer(s,n,players,p)
      if(!indices.length||trade?.solo||trade?.blocked)return {...a,index:-1}
      return {...a,index:botPick(indices,i=>definition(p,me.hand[i]).value,seat,p,n,me)}
    }
    if(n.type==='move'){
      if(p.board.atlas)return {...a,...Atlas.bot(s,p.board,id,n)}
      const cells=moves(s,p,n)
      return {...a,cell:botPick(cells,i=>i,seat,p,n,me)}
    }
    return a
  }

  function deckView(s,p,photos){
    const counts=pile=>({draw:pile.draw.length,discard:pile.discard.length,top:card(p,pile.discard.at(-1),undefined,photos)})
    if(!p.decks)return {deck:p.cards.length>0,...counts(s)}
    const decks=p.decks.map(({id,name,face,back,facePhoto,backPhoto},i)=>({id,name,face,back,
      ...photoRef(photos,'facePhoto',facePhoto),...photoRef(photos,'backPhoto',backPhoto),...counts(s.decks[i])}))
    return {deck:true,decks,draw:decks.reduce((sum,d)=>sum+d.draw,0),
      discard:decks.reduce((sum,d)=>sum+d.discard,0),top:decks.length===1?decks[0].top:null}
  }
  function view(s,id,players,p){
    const n=node(s,p),me=s.seats[id],active=can(s,id,n)
    const shown=s.strategy?.winner?{type:'end',title:p.title,text:''}:{type:n.type,title:n.title,text:n.text}
    if(p.presentation==='party'){
      shown.party=true
      if(wordSetup(s,n,p))shown.wordSetup=true
      if(s.reverseWords)shown.reverseWords=true
      if(s.wordTeams)shown.wordTeams=s.wordTeams.map(({name,ids})=>({name,ids:ids.slice()}))
      if(p.partyTrack){
        const {jump,retry,bonus}=p.partyTrack
        shown.track={jump,retry,bonus}
        if(p.partyTrack.finish)shown.track.finish=p.partyTrack.finish
        if(s.trackMove?.step===s.step&&s.trackMove.id===s.turn)shown.from=s.trackMove.from
      }
      if(n.type==='card'){
        const scene=responseScene(n,p)
        if(scene&&active)shown.answers=scene.options.map(o=>o.label)
        if(scene&&active&&n.timeoutChoice!==undefined)shown.timeoutChoice=n.timeoutChoice
        if(s.promptStep===s.step)shown.firstPrompt=true
        if(n.tip)shown.tip=n.tip
        if(n.seconds){
          shown.seconds=n.seconds
          if(scene&&s.promptSince==null)shown.awaitingStart=true
          const elapsed=s.promptSince==null?0:Math.max(0,Date.now()-s.promptSince)
          shown.remaining=Math.max(0,n.seconds*1000-elapsed)
        }
      }
    }
    const series=window.standardMatch?.(p)?{series:true}:{}
    if(n.type==='table'&&!s.paused&&!s.strategy?.winner)return {...series,step:s.step,node:{...shown,rules:n.rules},table:TableNode.view(s.table,id,players,n)}
    if(n.type==='scene'){
      shown.mode=n.mode
      if(n.mode==='vote'){
        if(s.sharedTV)shown.common=true
        else shown.tieBreak=p.tieBreak||'random'
      }
      shown.options=n.options.map(o=>o.label)
    }
    if(n.type==='move')shown.steps=n.steps
    if(n.type==='card'){
      shown.operation=n.operation||'play'
      if(n.deck!==undefined)shown.deck=n.deck
      if(active&&transfer(s,n,players,p)?.blocked)shown.blocked=true
    }
    if(n.type==='card'||n.type==='roll')shown.stat=n.stat
    if(n.type==='roll'){
      shown.expr=n.expr
      shown.amount=n.amount+(p.difficulty??0)
      shown.text=n.text.replaceAll('{{target}}',String(shown.amount))
    }
    const seats=players.map(pl=>{
      const seat=s.seats[pl.id],r=role(s,p,pl.id)
      const out={id:pl.id,stats:seat.stats.slice(),cell:seat.cell,hand:seat.hand.length}
      if(p.board.atlas&&pl.id!==id&&!Atlas.visible(s,p.board,id,seat.cell))out.cell=0
      if(r&&!s.sharedTV&&(pl.id===id||r.visibility==='all'||(r.visibility==='host'&&id===(s.hostId??'p0'))||
         (r.visibility==='team'&&sameTeam(s,p,id,pl.id)))){
        out.role={name:r.name,team:r.team,secret:r.secret,visibility:r.visibility}
      }
      return out
    })
    const {w,h,kind}=p.board
    const photos=new Map(),decks=deckView(s,p,photos)
    const hand=s.sharedTV?[]:me.hand.map((ref,i)=>card(p,ref,i,photos))
    return {step:s.step,turn:s.turn,round:s.finalRound??s.round,done:s.done,...series,paused:s.paused,node:shown,
      ...(s.strategy?{strategy:Strategy.view(s,p,id,active)}:{}),
      ...(players.length>1&&narrated(p)?{narrated:true}:{}),
      ...(s.sharedTV?{sharedTV:true,sharedItems:me.items.filter(item=>players.every(pl=>s.seats[pl.id].items.includes(item)))}:{}),
      ...(p.variables?.length?{variables:p.variables.flatMap(({name,kind,visible},i)=>visible?[{name,kind,value:s.variables[i]}]:[])}:{}),
      ...(s.done&&!series.series?{winners:victors(s,players,p),resultStats:resultStats(s,p,n)}:{}),
      abilities:(p.abilities||[]).map((a,i)=>ability(s,id,n,players,a,i)),
      stats:p.stats.map(x=>x.name),seats,items:s.sharedTV?[]:me.items.slice(),hand,
      board:{w,h,kind,...(p.board.atlas?{atlas:Atlas.view(s,p.board,id,n,active&&(!s.strategy||!Strategy.pending(s)))}:{})},moves:active&&n.type==='move'&&!p.board.atlas?moves(s,p,n):[],
      ...decks,...(photos.size?{photos:[...photos.keys()]}:{}),
      logs:[...s.events,...s.notes,...(s.sharedTV?[]:me.notes)].sort((a,b)=>a.seq-b.seq).map(({seq,...entry})=>entry),
      votes:Object.keys(s.votes).length,voted:Object.hasOwn(s.votes,id),...(s.votes[id]===-1?{abstained:true}:{}),can:active}
  }
  // Use only public actions for the route-specific part of the recap.
  // A test on an unvisited branch must not give away its conditions.
  function resultStats(s,p,n){
    if(n.winStat!==undefined&&n.victory?.startsWith('team:'))return [n.winStat]
    if(n.victory==='score'||p.presentation==='party')return [0]
    const rolled=s.events.filter(e=>e.type==='roll'&&e.stat>=0).map(e=>e.stat)
    const totals=p.stats.flatMap((x,i)=>p.nodes.some(n=>n.type==='check'&&n.source==='stat'&&n.stat===i)||
      !rolled.length&&Object.values(s.seats).some(seat=>seat.stats[i]!==x.value)?[i]:[])
    return [...new Set([...totals,...rolled])]
  }
  window.Games.flow={min:1,max:12,bots:true,validate,error,validPhoto,validBackground:image=>jpeg(image,200000,2048),photoChars,init,act,view,bot,nextSeat,sameVote,canSkip,skip,victoryMode,tableVictors,victors,earned,observe,canShareTV,narrated}
})()
