'use strict'
// A table node owns a full subgame until the host confirms its final result.
// The outer graph retains its own turn, stats and inventory throughout.
;(()=>{
 const limits=p=>{
   let min=p.minPlayers??1,max=p.strategy?p.maxPlayers??12:12
   for(const n of p.nodes||[])if(n.type==='table'){
     if(n.rules==='thousand'){min=Math.max(min,3);max=Math.min(max,3);continue}
     const mafia=n.rules==='mafia'
     min=Math.max(min,mafia?Math.max(4,(n.mafiaCount==='auto'?1:n.mafiaCount??1)*2+1):2)
     max=Math.min(max,mafia?12:n.rules==='rummy'?4:['war','marriage','backgammon'].includes(n.rules)?2:6)
   }
   return {min,max}
 }
 const choices=t=>({
  rummyAce:[t('Туз в ряду','Ace in runs'),{high:t('Только старший','High only'),either:t('A–2 или K–A','Low or high')},'high'],
  rummyJokers:[t('Джокеры','Jokers'),{one:t('Один на группу','One per meld'),natural:t('Только для сброса','Discard only')},'one'],
  rummyBuy:[t('При покупке сброса','When buying a discard'),{1:t('+1 карта из колоды','+1 stock card'),2:t('+2 карты из колоды','+2 stock cards')},1],
  firstLimit:[t('Первый заход','First bout limit'),{5:t('5 карт','5 cards'),6:t('6 карт','6 cards')},5],
  throwIn:[t('Кто подкидывает','Who may throw in'),{all:t('Все игроки','Everyone'),neighbours:t('Только соседи','Neighbours only')},'all'],
  opening:[t('Первый ход','Opening lead'),{trump:t('Младший козырь','Lowest trump'),left:t('Слева от дилера','Left of dealer')},'trump'],
  warTie:[t('При споре','On a tie'),{open:t('В открытую','Face up'),down:t('С закладом','Stake a card')},'open'],
  warGoal:[t('Цель','Goal'),{collect:t('Собрать всё','Collect all'),shed:t('Сбросить всё','Shed all')},'collect'],
  goOut:[t('При 66 очках','At 66 points'),{auto:t('Автовыход','Automatic'),declare:t('Объявить вручную','Declare manually')},'auto'],
  finishRule:[t('Финиш','Finish'),{reach:t('Можно с запасом','Overshoot allowed'),exact:t('Точный бросок','Exact roll')},'reach'],
  endRule:[t('Конец партии','Game ends'),{all:t('Вся колода','One pile takes all'),limit:t('Лимит раундов','Round limit')},'limit'],
  banker:[t('Соперники','Opponents'),{yes:t('Против банкира','Vs. banker'),no:t('Каждый за себя','Free for all')},'no'],
  drawRule:[t('Добор карт','Drawing cards'),{choice:t('По желанию','Optional'),forced:t('Нет хода','Only if blocked'),until:t('До подходящей','Until playable')},'forced'],
  betting:[t('Торги','Betting'),{fixed:t('На фишки','Play chips'),off:t('Без ставок','No betting')},'off'],
  firstNight:[t('Первая ночь','First night'),{peaceful:t('Знакомство','Introductions'),active:t('С выбыванием','Full night')},'active'],
  doctorRepeat:[t('Лечить одного игрока две ночи подряд','Protect the same player twice in a row'),{no:t('Нельзя','No'),yes:t('Можно','Yes')},'yes'],
  nightVote:[t('Выбор мафии','Mafia decision'),{unanimous:t('Единогласно','Unanimous'),majority:t('Большинством','Most votes')},'majority']
 })
 const standardOptions={
  rummy:{rummyAce:'high',rummyJokers:'one',rummyBuy:1},
  thousand:{redeal:0,golden:0,bidCap:1},marriage:{goOut:'auto'},
  durak:{firstLimit:5,throwIn:'all',opening:'trump'},war:{endRule:'all',warTie:'open',warGoal:'collect'},ochko:{banker:'yes'},eights:{drawRule:'choice'},poker:{betting:'fixed'},
  mafia:{mafiaCount:'auto',firstNight:'peaceful',doctorRepeat:'no',nightVote:'unanimous'}
 }
 function valid(n){
   if(n.configurable!==undefined&&(!Array.isArray(n.configurable)||new Set(n.configurable).size!==n.configurable.length||
    n.configurable.some(key=>!optionKeys(n.rules).includes(key))))return false
   const num=(v,a,b)=>v===undefined||Number.isInteger(v)&&v>=a&&v<=b
   switch(n.rules){
    case 'backgammon':return window.Backgammon.valid(n)
    case 'thousand':return window.Thousand.valid(n)
    case 'marriage':return num(n.matchPoints,1,11)&&[undefined,'auto','declare'].includes(n.goOut)
    case 'rummy':return window.ContractRummy.valid(n)
    case 'poker':return num(n.drawLimit,0,3)&&[undefined,'off','fixed'].includes(n.betting)
    case 'war':return num(n.limit,10,500)&&[undefined,'open','down'].includes(n.warTie)&&[undefined,'collect','shed'].includes(n.warGoal)&&[undefined,'all','limit'].includes(n.endRule)
    case 'mafia':return (n.mafiaCount==='auto'||num(n.mafiaCount,1,3))&&[undefined,'peaceful','active'].includes(n.firstNight)&&
      [undefined,'yes','no'].includes(n.doctorRepeat)&&[undefined,'unanimous','majority'].includes(n.nightVote)&&(n.tie===undefined||['again','skip'].includes(n.tie))&&(n.reveal===undefined||['yes','no'].includes(n.reveal))
    case 'durak':return num(n.handSize,4,8)&&[undefined,'trump','left'].includes(n.opening)&&[undefined,5,6].includes(n.firstLimit)&&[undefined,'all','neighbours'].includes(n.throwIn)&&[undefined,24,32,36,52].includes(n.deckSize)
    case 'ochko':return num(n.threshold,15,25)&&[undefined,'yes','no'].includes(n.banker)
    case 'eights':return [undefined,'choice','forced','until'].includes(n.drawRule)&&(n.wild===undefined||['2','3','4','5','6','7','8','9','10','J','Q','K','A'].includes(n.wild))
   }
   return false
 }
 // The graph author can expose individual fields for the host to set before play.
 const optionKeys=kind=>kind==='thousand'?Object.keys(Thousand.options):({
  rummy:['rummyAce','rummyJokers','rummyBuy'],backgammon:['variant','first'],marriage:['matchPoints','goOut'],poker:['drawLimit','betting'],durak:['handSize','deckSize','firstLimit','throwIn','opening'],war:['endRule','limit','warTie','warGoal'],
  ochko:['threshold','banker'],eights:['wild','drawRule'],mafia:['mafiaCount','tie','reveal','firstNight','doctorRepeat','nightVote']
 })[kind]||[]
 function publicRules(pack,game='flow',lobby=false){
  if(game!=='flow'){
   const source={
    route:['count','dice','finishRule'],draughts:['quietLimit'],story:['storyTie'],rpg:['startHp'],
    ...(lobby?{cards:['deck','cards'],match:['deck','cards'],town:['shadows','tie','reveal','firstNight','doctorRepeat','nightVote']}:{})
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
 const mafiaConfig=n=>({tie:n.tie??'again',reveal:n.reveal??'yes',shadows:n.mafiaCount==='auto'?'balanced':String(n.mafiaCount??1),intro:n.text,firstNight:n.firstNight,doctorRepeat:n.doctorRepeat,nightVote:n.nightVote})
 function mafiaResult(s,players){
   if(s.done)s.winners=players.filter(p=>(s.roles[p.id]==='shadow')===(s.winner==='shadow')).map(p=>p.id)
   return true
 }
 const mafia={
   init(players,n){return Games.town.init(players,mafiaConfig(n))},
   can(s,id,hostId){return !s.done&&(s.phase==='talk'?id===hostId:s.live.includes(id)&&!Object.hasOwn(s.choices,id))},
   act(s,id,a,players,n,hostId){
     return Games.town.act(s,id,a,players,mafiaConfig(n),hostId)&&mafiaResult(s,players)
   },
   bot:(s,id,players)=>Games.town.bot(s,id,players),
   view(s,id,players,n){return Games.town.view(s,id,players,mafiaConfig(n))},
   render(v,u){
    const t=u.t
    return Games.town.render({...v,labels:{shadow:t('Мафия','Mafia'),scout:t('Комиссар','Detective'),doctor:t('Доктор','Doctor'),citizen:t('Мирный житель','Citizen')}},u)
   }
 }
 const engine=kind=>kind==='rummy'?window.ContractRummy:kind==='backgammon'?window.Backgammon:kind==='thousand'?window.Thousand:kind==='marriage'?window.Marriage:kind==='poker'?window.DrawPoker:kind==='mafia'?mafia:kind==='durak'?window.Durak:window.Classics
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
  valid,limits,optionKeys,publicRules,choices,standardOptions,
  init(n,players){return engine(n.rules).init(players,n)},
  can(s,id,n,hostId='p0'){return s.done?id===hostId:engine(n.rules).can(s,id,hostId)},
  canSkip(s,id,players,n){return n.rules==='mafia'&&Games.town.canSkip(s,id,players)},
  skip(s,id,players,n){
   return n.rules==='mafia'&&Games.town.skip(s,id,players,mafiaConfig(n))&&mafiaResult(s,players)
  },
  act(s,id,a,players,n,hostId='p0'){
   if(!a||typeof a!=='object'||Array.isArray(a)||s.done)return false
   return engine(n.rules).act(s,id,a,players,n,hostId)===true
  },
  bot(s,id,players,n){return engine(n.rules).bot(s,id,players,n)},
  view(s,id,players,n){return {done:!!s.done,...(s.done?{winners:s.winners.slice()}:{}),value:engine(n.rules).view(s,id,players,n)}}
 }
})()
