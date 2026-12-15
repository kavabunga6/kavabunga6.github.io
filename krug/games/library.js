'use strict'
// Only the rule options of the opening table may vary in a built-in match.
// A remix may have its own scoring and branches after the same table.
// Older built-in games used the format ID in both titles. Do not edit the saved graph.
window.builtInTitle=(cover,title)=>{
 if(cover==='thousand')return title==='Тысяча · 1001'?'Тысяча':title==='Thousand · 1001'?'Thousand':title
 if(cover==='rummy'&&(title==='Рамми · 10 контрактов'||title==='Contract Rummy'))return 'Rummy'
 return title
}
window.standardMatch=(()=>{
 const warDescriptions=['Сравнивайте карты по старшинству. Шестёрка бьёт туза. При равенстве начинается спор.','Compare ranks. Six beats ace. A tie starts a war.']
 function signature(pack){
  const [first,...rest]=pack.nodes,opening={...first}
  for(const key of TableNode.optionKeys(first.rules))delete opening[key]
  delete opening.configurable
  const game={...pack,nodes:[opening,...rest]}
  if(game.title===opening.title){
   game.title=opening.title=window.builtInTitle(opening.rules,game.title)
  }
  if(opening.rules==='war'&&game.description===opening.text){
   const old=['Соберите все 36 карт. Шестёрка бьёт туза, при равенстве открывают ещё по карте.','Collect all 36 cards. Six beats ace. On a tie, turn up another card each.']
   const index=old.indexOf(game.description)
   if(index!==-1)game.description=opening.text=warDescriptions[index]
  }
  delete game.meta
  delete game.achievements
  delete game.tutorial
  if(!game.abilities?.length)delete game.abilities
  return JSON.stringify(game)
 }
 let originals
 return pack=>{
  if(!pack?.cover||pack.nodes?.[0]?.type!=='table'||pack.nodes[0].rules!==pack.cover||!TableNode.valid(pack.nodes[0]))return false
  originals??=new Set([(ru,en)=>ru,(ru,en)=>en].flatMap(localize=>[false,true].flatMap(legacy=>Object.values(window.gameExamples(localize,legacy))
   .filter(g=>g.nodes[0]?.type==='table').map(signature))))
  return originals.has(signature(pack))
 }
})()
// A fresh copy of the complete public graph is used for play, export and remix.
window.gameExamples=function gameExamples(t,legacy=false){
 const node=(i,col,row,type,title,fields={},text='')=>({id:'n'+i,x:40+270*col,y:40+165*row,type,title,text,...fields})
 const option=(label,to)=>({label,next:'n'+to})
 const role=(name,count=1,secret='')=>({name,team:'',count,secret,visibility:'owner'})
 const base=(cover,title,description,count)=>({game:'flow',version:1,title,description,cover,start:'n1',
   roles:[role(t('Игрок','Player'),count)],stats:[{name:t('Победы','Wins'),value:0}],items:[],cards:[],deal:0,
   board:{kind:'none',w:5,h:5},bots:'high',nodes:[]})
 function match(key,title,desc,options,count=2){
   // Keep exact recognition of existing saves. A changed description in a
   // user remix must not turn it back into a standard game.
   if(!legacy){
     options={...options,...window.TableNode?.standardOptions[key]}
     desc=({
       rummy:t('Контракт — это задание на раунд. В первом соберите две тройки, например три семёрки и три дамы. За карты, оставшиеся в руке, начисляют штрафные очки. После 10 раундов побеждает игрок с наименьшим штрафом.','A contract is the goal for a round. Start with two sets of three, like three sevens and three queens. Cards left in your hand cost you points. The lowest total after 10 rounds wins.'),
       war:t('Сравнивайте карты по старшинству. Шестёрка бьёт туза. При равенстве начинается спор.','Compare ranks. Six beats ace. A tie starts a war.'),
       ochko:t('Наберите 21 без перебора. Против банкира два туза или пять фигур сразу дают победу. При равном счёте выигрывает банкир.','Aim for 21 without going over. Against the banker, two aces or five face cards win outright. The banker wins ties.'),
       eights:t('Сбросьте все карты, играя в масть или по достоинству. Восьмёрка меняет масть. При доборе по выбору можно взять карту вместо хода.','Shed your hand by matching suit or rank. An eight changes the suit. Optional drawing lets you draw instead of playing.'),
       poker:t('Соберите лучшую пятёрку за один обмен. Играйте с двумя кругами торгов на фишки или без ставок.','Build the best five-card hand in one draw. Play two betting rounds with chips or skip betting.'),
       mafia:t('Горожане ищут мафию. Комиссар проверяет игроков, доктор может спасти одного человека за ночь.','Find the mafia. The detective investigates players and the doctor can protect one person per night.')
     })[key]??desc
   }
   const g=base(key,title,desc,count)
   g.nodes=[
    node(1,0,0,'table',title,{rules:key,stat:0,amount:1,next:'n2',...options,configurable:Object.keys(options)},desc),
    node(2,1,0,'check',t('Победа ведущего?','Host won?'),{source:'won',stat:0,op:'eq',key:'',amount:1,next:'n3',otherwise:'n4'}),
    node(3,2,0,'effect',t('Памятный жетон','Souvenir token'),{action:'give',audience:'turn',stat:0,key:t('Звезда стола','Table star'),amount:1,next:'n4'}),
    node(4,1,1.4,'scene',t('Конец раунда','Round over'),{mode:'host',options:[
      option(t('Подвести итоги','Show results'),5),option(t('Сыграть ещё раунд','Play another round'),1)
    ]},t('Счёт обновлён. Ведущий может продолжить серию или подвести итоги.','Scores updated. The host may start another round or end the series.')),
    node(5,2,1.4,'end',t('Итоги серии','Final scores'),{},t('Сравните число побед. При равном счёте участники делят место.','Compare wins. Tied players share a place.'))
   ]
   return g
 }
 const council=base('council',t('Маскарад','Masquerade'),t('Тайные цели, улики и голосование во дворце.','Hidden goals, clues and a palace vote.'),4)
 council.bots='off';council.minPlayers=3
 council.roles=[
  role(t('Похититель','Thief'),1,t('Ключ у вас. Убедите совет, что виноват гость в белом.','You have the key. Accuse the guest in white.')),
  role(t('Свидетель','Witness'),1,t('У похитителя на плаще серебряная пыль. Вы видели её у гостя в чёрном.','Silver dust marks the thief. You saw dust on the guest in black.')),
  role(t('Гость','Guest'),2,t('Сопоставьте показания. Выиграйте вместе со Свидетелем.','Compare the stories. Win with the witness.'))
 ]
 const thief=t('Похититель','Thief'),guests=t('Гости дворца','Palace guests')
 council.roles.forEach((r,i)=>r.team=i?guests:thief)
 const vote=(i,c,r,title,text,options)=>node(i,c,r,'scene',title,{mode:'vote',options},text)
 const clue=(i,c,r,title,key)=>node(i,c,r,'effect',title,{action:'note',audience:'all',key,stat:0,amount:1,next:'n4'})
 const end=(i,c,r,title,text)=>node(i,c,r,'end',title,{victory:'team:'+(i===8?guests:thief),winStat:0},text)
 council.nodes=[
  vote(1,0,1,t('Пропажа ключа','The missing key'),t('Откройте свои роли. Ключ исчез во время танца. До полуночи вы успеете проверить одну улику.','Check your role. The key vanished during a dance. You have time for one clue.'),[option(t('Открыть шкатулку','Open the box'),2),option(t('Проверить перчатки','Inspect the gloves'),3)]),
  clue(2,1,0,t('Шкатулка','The box'),t('Серебряная пыль со шкатулки липнет к ткани.','Silver dust from the box sticks to fabric.')),
  clue(3,1,2,t('Перчатки','The gloves'),t('У гостя в белом обе перчатки чисты.','The guest in white has spotless gloves.')),
  node(4,2,1,'scene',t('Круг показаний','Testimony'),{mode:'turn',options:[option(t('Слово следующему','Pass the floor'),5)]},t('Прочитайте открытую улику. Представьте свою версию вслух. Можно блефовать.','Read the clue. Make a case aloud. Bluffing is allowed.')),
  node(5,3,1,'turn',t('Передать ход','Next speaker'),{next:'n6'}),
  node(6,4,1,'check',t('Все высказались?','Everyone spoke?'),{source:'round',stat:0,op:'ge',key:'',amount:2,next:'n7',otherwise:'n4'}),
  vote(7,5,1,t('Последний танец','Last dance'),t('Кто унёс ключ? Голоса скрыты до решения.','Who took the key? Vote privately.'),[option(t('Гость в чёрном','Guest in black'),8),option(t('Гость в белом','Guest in white'),9)]),
  end(8,6,0,t('Ключ найден','Key recovered'),t('Звякнула пряжка чёрного плаща. Ключ пойман на лету. Свидетель и гости победили. Раскройте роли.','The key tumbled from the black cloak. The witness and guests win. Reveal your roles.')),
  end(9,6,2,t('Исчезновение','A vanishing act'),t('Пока осматривали белый плащ, гость в чёрном исчез с ключом. Похититель победил. Раскройте роли.','The guest in black slipped away. The thief wins. Reveal your roles.'))
 ]
 // Two independent supplies, two costs and a common score.
 const market=base('market',t('Ярмарка чудес','Wonder Market'),t('За три круга соберите больше монет, чем соперники. Продавайте находки и выбирайте прилавки с умом, чтобы избежать штрафа за перебор.','Collect the most coins in three rounds. Sell finds and pick your stalls carefully to avoid the penalty for going over 10.'),2)
 market.stats[0].name=t('Монеты','Coins')
 const card=(name,value,count,symbol)=>({name,value,count,symbol})
 market.decks=[
  {id:'d1',name:t('Находки','Finds'),copies:2,deal:3,face:'mint',back:'teal',cards:[
   card(t('Медный ключ','Copper key'),2,6,'key'),card(t('Лунный камень','Moonstone'),3,6,'gem'),
   card(t('Карта сокровищ','Treasure map'),5,6,'map'),card(t('Жемчуг','Pearl'),6,6,'pearl')]},
  {id:'d2',name:t('Прилавки','Stalls'),copies:1,deal:2,face:'night',back:'ruby',cards:[
   card(t('У моста','Bridge'),-1,16,'bridge'),card(t('На площади','Square'),-2,16,'tent'),card(t('У фонтана','Fountain'),-3,16,'water')]}
 ]
 const play=(id,col,title,text,deck,next)=>node(id,col,0,'card',title,{operation:'play',stat:0,deck,next},text)
 const draw=(id,col,title,deck,next)=>node(id,col,2,'effect',title,{action:'draw',audience:'turn',stat:0,key:'',amount:1,deck,next})
 market.nodes=[
  play(1,0,t('Что продать?','What will you sell?'),t('Продайте находку. Если после аренды у вас больше 10 монет, вы потеряете 5.','Sell a find. If you have more than 10 coins left after paying the stall fee, lose 5.'),'d1','n2'),
  play(2,1,t('Аренда прилавка','Stall fee'),t('Выберите прилавок. Цена вычтется из вашего запаса монет.','Choose a stall. Its cost comes out of your coins.'),'d2','n3'),
  node(3,2,0,'check',t('Больше десяти?','Over ten?'),{source:'stat',stat:0,key:'',op:'ge',amount:11,next:'n4',otherwise:'n5'}),
  node(4,3,0,'effect',t('Штраф за перебор свыше 10 монет','Penalty for exceeding 10 coins'),{action:'add',audience:'turn',stat:0,key:'',amount:-5,next:'n5',announce:true}),
  draw(5,3,t('Ещё находка','Another find'),'d1','n6'),
  draw(6,2,t('Ещё прилавок','Another stall'),'d2','n7'),
  node(7,1,2,'turn',t('Следующий торговец','Next trader'),{next:'n8'}),
  node(8,0,2,'check',t('Прошло три круга?','Three rounds played?'),{source:'round',stat:0,key:'',op:'ge',amount:4,next:'n9',otherwise:'n1'}),
  node(9,0,3,'end',t('Ярмарка закрывается','Market closed'),{victory:'score'},t('Побеждает тот, у кого больше монет. При равенстве победа общая.','Most coins wins. Tied traders share the win.'))
 ]
 const games={
  backgammon:match('backgammon',t('Нарды','Backgammon'),t('Длинные или короткие нарды на двоих. Проведите все 15 шашек в свой дом и первым снимите их с доски.','Long Narde or classic backgammon for two. Bring all 15 checkers home and be first to bear them off.'),{variant:'long',first:'roll'}),
  durak:match('durak',t('Подкидной дурак','Durak'),t('Отбивайтесь, подкидывайте и избавьтесь от всех карт. Козырь бьёт любую другую масть.','Defend, throw in and empty your hand. Trumps beat all other suits.'),{handSize:6,deckSize:36}),
  war:match('war',t('Пьяница','War'),t('Старшая карта забирает пару, но шестёрка бьёт туза. Через 60 раундов сравните колоды.','High card wins the pair, but six beats ace. Compare piles after 60 rounds.'),{limit:60}),
  ochko:match('ochko',t('Очко · 21','Twenty-one'),t('Наберите как можно ближе к 21 без перебора. Пара тузов на раздаче бьёт 21.','Get close to 21 without going over. Two opening aces beat 21.'),{threshold:21}),
  eights:match('eights',t('Восьмёрки','Crazy Eights'),t('Совместите масть или достоинство. Восьмёркой можно заказать масть.','Match the rank or suit. Play an eight to name the next suit.'),{wild:'8'}),
  rummy:match('rummy','Rummy',t('В каждом раунде новый контракт. Собирайте тройки карт одного достоинства и ряды одной масти. За оставшиеся в руке карты начисляют штрафные очки. После 10 раундов побеждает тот, у кого их меньше всего.','Each round brings a new contract. Collect sets of three cards of the same rank and runs in one suit. Cards left in your hand earn penalty points. The lowest total after 10 rounds wins.'),{rummyAce:'high',rummyJokers:'one',rummyBuy:1}),
  thousand:match('thousand',t('Тысяча','Thousand'),t('Выиграйте торги за прикуп, объявляйте марьяжи и берите взятки втроём.','Bid for the talon, declare marriages and win tricks at a table for three.'),{target:1001,bidStep:5,barrelDeals:3,bolts:3,writeOff:1,reset555:1,mustBeat:0,firstMeld:0,aceMeld:1},3),
  marriage:match('marriage',t('Марьяж · 66','Marriage · 66'),t('Берите взятки и объявляйте короля с дамой. Наберите 66 очков, чтобы выиграть раздачу.','Take tricks and declare a king and queen. Reach 66 points to win a deal.'),{matchPoints:7}),
  poker:match('poker',t('Пятикарточный покер','Five-card draw'),t('Соберите сильнейшую комбинацию за один обмен. Можно заменить до трёх карт. Игра без ставок.','Make the best hand in one draw. Exchange up to three cards. No betting.'),{drawLimit:3}),
  mafia:match('mafia',t('Мафия','Mafia'),t('Днём обсуждайте и голосуйте. Ночью мафия, доктор и комиссар тайно выбирают цели.','Debate and vote by day. At night, mafia, doctor and detective choose in secret.'),{mafiaCount:1,tie:'again',reveal:'yes'},6),
  market,council,...window.openAdventures(t)
 }
 for(const [key,g] of Object.entries(games)){
  g.cover=key
  if(g.nodes[0].type==='table')continue
  g.configurable=[]
  if(g.nodes.some(n=>n.type==='roll')){g.difficulty=0;g.configurable.push('difficulty')}
  if(g.nodes.some(n=>n.type==='scene'&&n.mode==='vote')){g.tieBreak='random';g.configurable.push('tieBreak')}
  if(g.cards.length||g.decks?.length)g.configurable.push('deal')
 }
 return games
}
