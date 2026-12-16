'use strict'
// Only the public description, the opening table's rule options and broad
// interaction types belong in a lobby. Never copy a node, role or deck.
window.GameGuide=(()=>{
 function describe(game,p){
   const info={}
   if(p.tutorial!==undefined&&window.validTutorial(p.tutorial)){
     info.tutorial=p.tutorial
     // Only changed instructions trigger a new introduction. This local
     // fingerprint is shared by the library preview, lobby and first turn.
     const value=JSON.stringify([p.meta?.id||p.title,p.tutorial])
     let key=2166136261
     for(let i=0;i<value.length;i++)key=Math.imul(key^value.charCodeAt(i),16777619)
     info.tutorialKey=(key>>>0).toString(36)
   }
   if(typeof p.description==='string')info.description=p.description.slice(0,2000)
   if(game==='route')info.options={finishRule:p.finishRule}
   if(game==='town')info.options={firstNight:p.firstNight,nightVote:p.nightVote,doctorRepeat:p.doctorRepeat}
   if(game!=='flow')return info
   const first=p.nodes.find(n=>n.id===p.start)
   if(first?.type==='table'){
     info.table=first.rules
     info.options=Object.fromEntries(TableNode.optionKeys(first.rules)
       .filter(k=>['number','string'].includes(typeof first[k])).map(k=>[k,first[k]]))
   }else if(p.presentation==='party'){
     const timed=p.nodes.find(n=>n.type==='card'&&n.seconds)
     if(timed)info.seconds=timed.seconds
     // The party view is also available on unrelated custom decks.
     const decks=p.decks?.map(d=>d.name).join('|')
     const improv=decks==='Без слов|Быстрый скетч|Шумовая студия|Три подсказки|Только вопросы|Немое кино со звуком'
     const relay=decks==='Разминка|Смекалка|Высший пилотаж'
     info.party=improv&&info.seconds===45?'improv':relay&&info.seconds===60?'relay':'cards'
     if(info.party==='improv'&&p.partyTrack)info.finish=p.partyTrack.finish||20
   }else{
     const names={
       market:['Ярмарка чудес','Wonder Market'],council:['Маскарад','Masquerade'],
       vault:['Казна приливов','The Tidal Vault'],spire:['Башня ветров','The Tower of Winds'],whale:['Звёздный кит','Star Whale']
     }
     if(Object.hasOwn(names,p.cover)&&names[p.cover].includes(p.title))info.example=p.cover
     info.vote=p.nodes.some(n=>n.type==='scene'&&n.mode==='vote')
     info.roll=p.nodes.some(n=>n.type==='roll')
     info.board=p.nodes.some(n=>n.type==='move')
     info.cards=p.nodes.some(n=>n.type==='card')
   }
   return info
 }
 function instructions(game,info,t){
   const steps=[]
   const add=(heading,text)=>steps.push([heading,text])
   const how=t('Как играть','How to play'),goal=t('Как победить','How to win'),turn=t('В свой ход','On your turn')
   const o=info.options||{}
   switch(info.table||game){
    case 'rummy':{
      const two=Number(o.rummyBuy)===2
      add(t('Раздача','The deal'),t('За столом 2–4 игрока. В игре 108 карт — две колоды по 52 карты и четыре джокера. Каждый получает 11 карт, в десятом раунде — 15.\nОдну карту открывают для сброса. Первым ходит сосед слева от сдающего. В каждом новом раунде сдаёт следующий игрок.',
        'For 2–4 players. The 108 cards come from two 52-card decks and four jokers. Each player gets 11 cards, or 15 in round ten.\nOne card starts the discard pile face up. The player to the dealer’s left goes first. The deal passes to the next player each round.'))
      add(t('Тройки и ряды','Sets and runs'),t('Тройка — три карты одного достоинства, например 7♣, 7♥ и 7♠. Масти могут повторяться.\nРяд — карты одной масти подряд, например 5♥, 6♥, 7♥ и 8♥. ',
        'A set starts with three cards of one rank, such as 7♣, 7♥ and 7♠. Suits may repeat.\nA run uses consecutive ranks in one suit, such as 5♥, 6♥, 7♥ and 8♥. ')+
        (o.rummyAce==='either'?t('Туз идёт перед двойкой или после короля. Ряд K–A–2 запрещён.','An ace may go before a two or after a king. K–A–2 is never allowed.'):t('Туз идёт только после короля.','An ace can only follow a king.'))+
        (o.rummyJokers==='natural'?t('\nДжокеров можно только сбрасывать.','\nJokers can only be discarded.'):t('\nВ каждой тройке или ряду один джокер может заменить любую карту. Забирать выложенного джокера нельзя.','\nOne joker per set or run may stand in for any card. A joker on the table stays in place.')))
      add(turn,t('Возьмите одну карту. «Колода» даёт закрытую карту, «Сброс» — верхнюю открытую. У вас первая возможность забрать сброс.\nПосле добора можно выкладывать карты. Завершите ход сбросом одной карты. Взятую из сброса карту нельзя сразу вернуть.',
        'Draw one card. “Stock” gives you a face-down card. “Discard pile” gives you the top face-up card. You have first claim on the discard.\nAfter drawing you may play cards. End your turn by discarding one card. You can’t put a discard straight back.'))
      add(t('Как выложить контракт','Laying down a contract'),t('Контракт — общее для всех задание раунда. Выберите все нужные карты сразу или нажмите «Подобрать», затем «Выложить». Соблюдайте точные размеры групп. Каждая карта входит только в одну группу.\nТолько после этого можно докладывать карты к своим и чужим группам. Выберите карту и нажмите на группу. К тройке подойдёт карта того же достоинства, к ряду — продолжение с любого конца. Оставьте карту для сброса.',
        'Everyone has the same contract each round. Select the whole contract or tap “Auto-select”, then “Lay down”. Each group must be the exact size listed. Use each card once.\nOnly then may you add cards to your own groups or anyone else’s. Choose a card and tap a group. Match the rank of a set or extend either end of a run. Keep one card to discard.'))
      add(t('Покупка сброса','Buying a discard'),t('Когда игрок выбирает колоду, остальные по очереди могут нажать «Купить» или «Пропустить». Первый согласившийся забирает верхнюю карту сброса и ',
        'When a player chooses the stock, others may tap “Buy” or “Pass” in turn order. The first buyer takes the top discard and ')+
        (two?t('две закрытые карты из колоды.','two face-down cards from the stock.'):t('одну закрытую карту из колоды.','one face-down card from the stock.'))+
        t(' Ход остаётся за тем, кто выбрал колоду.\nВдвоём можно купить сброс в свой ход. Сверх покупки вы получите обычную карту из колоды.\nСвой сброс покупать нельзя. Покупки доступны до выкладки своего контракта, до трёх раз за раунд и до пяти в десятом.',
          ' The active player still draws and takes their turn.\nWith two players, you may buy on your turn. You still get your regular draw from the stock.\nYou can’t buy your own discard. Buy only before laying down your contract, up to three times per round or five in the tenth.'))
      add(t('Когда нужна покупка','When you need to buy'),t('В раундах 6, 8 и 9 контракт требует 12, 14 и 13 карт соответственно. Нужна ещё одна для сброса. Обычный добор даёт всего 12 карт на руках. ',
        'Rounds 6, 8 and 9 require 12, 14 and 13 cards respectively, plus one to discard. A regular draw only brings your hand to 12. ')+
        (two?t('Одной покупки хватит для нужного числа карт в каждом из этих раундов.','One buy in each of these rounds gives you enough cards.'):
         t('В раунде 8 нужны как минимум две покупки, в раундах 6 и 9 — хотя бы одна.','Buy at least twice in round 8 and at least once in rounds 6 and 9.')))
      add(goal,t('Первый, кто сбросит последнюю карту, выигрывает раунд и получает ноль. Остальные получают штраф за каждую карту в руке.\nКарты 2–9 стоят по номиналу, от десятки до короля — по 10, туз — 11, джокер — 15.\nПосле десяти раундов побеждает игрок с наименьшей суммой очков. При равенстве минимума победа общая.',
        'The first player to discard their last card wins the round and scores zero. Everyone else takes penalties for the cards left in hand.\nCards 2–9 cost face value, tens through kings cost 10 each, aces 11 and jokers 15.\nThe lowest total after ten rounds wins. Tied players with the lowest score share the win.'))
      add(t('Если закончилась колода','If the stock runs out'),t('Верхняя карта остаётся открытой, остальной сброс перемешивается. За раунд это возможно дважды. Если колоду больше не пополнить или сыграно '+ContractRummy.maxTurns+' хода без победителя, сдающий повторяет тот же раунд. Штрафы за незавершённую раздачу не начисляются.',
        'The top discard stays face up. The rest can be shuffled into a new stock twice per round. If the stock cannot be refilled or nobody goes out in '+ContractRummy.maxTurns+' turns, the dealer repeats the same round. No penalties apply for the blocked deal.'))
      const list=ContractRummy.contracts.map((codes,i)=>(i+1)+'. '+ContractRummy.label(codes,t))
      add(t('Контракты по раундам','Contracts by round'),list.join('\n'))
      break
    }
    case 'thousand':{
      const lines=Thousand.rulesText(t,o.target??1001,o)
      for(let i=0;i<lines.length;i+=2)add(lines[i],lines[i+1])
      break
    }
    case 'backgammon':
      Backgammon.rulesText(t,o.variant==='short').forEach((line,i)=>add([
       o.variant==='short'?t('Короткие нарды','Backgammon'):t('Длинные нарды','Long Narde'),
       t('Ограничения','Restrictions'),t('Кости','Dice'),t('Снятие шашек','Bearing off'),t('Очки','Scoring')][i],line))
      break
    case 'marriage':
      Marriage.rulesText(t,o.matchPoints??7,o.goOut).forEach((line,i)=>add([
       t('Цель','Goal'),t('Взятки','Tricks'),t('Марьяж','Marriage'),t('Конец колоды','End of the stock'),
       t('Закрытие колоды','Closing the stock'),t('Конец раздачи','End of the deal'),t('Очки матча','Match points')][i],line))
      break
    case 'durak':
      add(t('Первый ход','Opening move'),o.opening==='left'?t('Сдаёт последний игрок. Слева от него сидит тот, кто заходит первым. Можно зайти с любой карты.','The last seat deals. The player on the dealer’s left leads any card.'):t('Игрок с младшим козырем заходит с любой карты. Если на руках нет козырей, первого игрока выбирает жребий.','The lowest trump holder leads any card. If nobody has a trump, the first player is chosen at random.'))
      add(t('Как отбиться','Defending'),t('Накройте каждую карту старшей той же масти или побейте некозырную карту козырем. Можно забрать все карты со стола и пропустить следующий ход.','Cover each card with a higher one of the same suit or trump a plain suit. You may instead pick up the table and skip your next turn.'))
      add(t('Как подкинуть','Throwing in'),(o.throwIn==='neighbours'?t('Подкидывают только соседи отбивающегося. ','Only the defender’s neighbours may throw in. '):t('Подкидывают все, кроме отбивающегося. ','Anyone but the defender may throw in. '))+t('Подкиньте карту того же достоинства, что и любая карта на столе. После отбоя ходит тот, кто отбился.','Add only ranks already on the table. A successful defender leads next.'))
      add(goal,t('Когда колода опустеет, избавьтесь от всех карт. Последний игрок с картами проигрывает.','Once the deck is empty, get rid of your cards. The last player holding cards loses.'))
      break
    case 'war':
      add(how,t('У каждого по 18 карт. Откройте по одной карте.\nУ кого карта старше, тот забирает обе и кладёт их под низ своей стопки. Шестёрка бьёт туза.\n','Each starts with 18 cards. The higher card takes the pot to the bottom of its pile. A six beats an ace. ')+
        (o.warTie==='down'?t('Карты равны? Игра отложит по одной карте рубашкой вверх. Откройте следующую. Если карта последняя, покажите её сразу.','On a tie, each stakes a card face down, then flips the next one. A last card is always played face up.'):
          t('При равенстве открывайте ещё по карте.','On a tie, reveal another card each.')))
      add(goal,(o.warGoal==='shed'?t('Первым избавьтесь от карт. ','Empty your hand first. '):t('Соберите всю колоду. ','Collect every card. '))+
        (o.endRule==='all'?t('Если в споре карты кончились у обоих, объявляется ничья.','If both players run out during a tie, the game is drawn.'):
          o.warGoal==='shed'?t('При лимите раундов выигрывает меньшая стопка.','The smaller pile wins at the round limit.'):t('При лимите раундов выигрывает большая стопка.','The larger pile wins at the round limit.')))
      break
    case 'ochko':
      add(turn,t('Решите, взять ещё карту или остановиться.\nВалет даёт 2 очка, дама — 3, король — 4, туз — 11. Остальные карты стоят столько, сколько на них написано.','Draw one card at a time or stand. Jacks score 2, queens 3, kings 4, aces 11. Number cards score face value.'))
      add(goal,t('Подойдите как можно ближе к '+(o.threshold??21)+' без перебора. Два первых туза дают победу. ','Get as close to '+(o.threshold??21)+' as possible without going over. Two opening aces win. ')+(o.banker==='yes'?t('Играйте против банкира. Точное попадание или пять фигур сразу дают победу. При равенстве выигрывает банкир.','Play against the banker. Hit the target or collect five face cards to win outright. Ties go to the banker.'):t('Сравните суммы всех игроков.','Compare all players’ totals.')))
      break
    case 'eights':
      add(turn,t('Сыграйте карту той же масти или того же достоинства, что и верхняя карта на столе.\nМожно сменить масть. Для этого сыграйте особую карту — ','Match suit or rank. A wild card always fits and lets you choose a new suit. The wild rank is ')+(o.wild??'8')+'.')
      add(goal,(o.drawRule==='until'?t('Если ходить нечем, доберите до первой подходящей карты и сыграйте её. ','If stuck, draw until you can play and play the match. '):o.drawRule==='choice'?t('Вместо хода можно взять одну карту. ','You may draw one instead of playing. '):t('Если ходить нечем, возьмите карту. Сыграйте её, если подходит. ','If stuck, draw one and play it if possible. '))+t('Первым избавьтесь от всех карт.','Be first to empty your hand.'))
      break
    case 'poker':
      add(how,t('У вас пять карт. ','You get five cards. ')+(o.drawLimit===0?t('В этой партии карты менять нельзя.','There is no draw.'):t('Один раз за сдачу можно заменить '+(o.drawLimit===1?'одну карту':o.drawLimit===2?'до двух карт':'до трёх карт')+'.','Once per deal you may replace up to '+(o.drawLimit??3)+' cards.')))
      add(t('Ставки','Betting'),o.betting==='fixed'?t('В начале сдачи каждый автоматически кладёт в банк одну фишку.\nВ первом круге ставка равна одной фишке, во втором — двум. За круг ставку можно повысить до четырёх раз.\nЕсли в первом круге никто не сделает ставку, карты раздадут заново. Фишки останутся в банке.','Everyone antes one chip automatically. Bet one chip in the first round and two in the second, with four raises per round. If everyone checks the opening round, redeal and carry the pot over.'):t('В этой партии фишки не нужны. Побеждает игрок с самой сильной комбинацией.','No betting. Compare hands to find the winner.'))
      add(t('Комбинации по возрастанию','Hands from low to high'),t('Старшая карта → пара → две пары → тройка → стрит → флеш → фулл-хаус → каре → стрит-флеш. При равенстве сравнивают достоинства карт, масти равны.','High card → pair → two pair → three of a kind → straight → flush → full house → four of a kind → straight flush. Break ties by card rank. Suits are equal.'))
      break
    case 'mafia':case 'town':
      add(t('Ночью','At night'),info.table==='mafia'?
        t('На вашем устройстве роль видна сразу. На общем откройте её под замком и скройте перед передачей устройства.\nМафия выбирает, кто выбывает. Доктор может спасти одного игрока. Комиссар узнаёт, связан ли выбранный игрок с мафией.','On your own device the role is already visible. On a shared screen, open it privately and hide it before passing the device. The Mafia picks a target, the Doctor protects one player and the Detective checks someone’s allegiance.')+
        (o.firstNight==='peaceful'?t(' В первую ночь действует только Комиссар.',' Only the Detective acts on the first night.'):''):
        t('На своём экране вы сразу увидите роль. На общем откройте её под замком и сверните перед передачей устройства.\nТени решают, кто выбывает. Хранитель может спасти одного игрока. Сыщик узнаёт, на чьей стороне выбранный игрок.','On your device your role is visible. On a shared device, open it privately and close it afterwards. Shadows pick a target, the Guardian protects one player and the Detective checks someone’s allegiance.')+(o.firstNight==='peaceful'?t(' В первую ночь действует только Сыщик.',' Only the Detective acts on the first night.'):''))
      add(t('Днём','By day'),t('Обсудите, кого вы подозреваете и почему. Выбывает игрок с наибольшим числом голосов. Например, при счёте 2–1–1 выбывает игрок с двумя голосами.\nВ журнале видны итоги голосования. Кто за кого голосовал, останется в тайне.','Compare past vote totals in the log. Bots comment on public events. The highest tally wins the vote. In a 2–1–1 split the player with two votes is eliminated. Individual ballots stay private.'))
      add(goal,info.table==='mafia'?
        t('Мирным жителям нужно вычислить всю мафию.\nЕсли мафиози останется столько же, сколько мирных жителей, победит мафия.','Find all the Mafia members to win. The Mafia wins if it equals the town in number.'):
        t('Жители победят, если найдут всех Теней.\nТени победят, если их останется столько же, сколько жителей.','Find all the Shadows to win. The Shadows win if they equal the town in number.'))
      break
    case 'draughts':
      add(turn,t('Белые начинают. Ходите по диагонали вперёд на одну клетку. На последнем ряду шашка сразу становится дамкой и может двигаться вдоль всей диагонали.','White starts. Move one square diagonally forward. Reaching the far rank immediately crowns a king that can slide along the diagonal.'))
      add(t('Взятие','Captures'),t('Бить обязательно, в том числе назад. Если есть выбор, выберите направление и продолжайте той же шашкой, пока есть взятия.','Captures are compulsory, even backwards. Choose a direction and continue with the same piece as long as it can capture.'))
      add(goal,t('Заберите все шашки соперника или лишите его возможности ходить.','Capture all opposing pieces or leave your opponent with no legal move.'))
      break
    case 'match':
      add(turn,t('Положите карту той же масти или достоинства, что и открытая. Если подходящей нет, возьмите одну из колоды и передайте ход.','Match the top card by suit or rank. If nothing fits, draw one and pass the turn.'))
      add(goal,t('Первым сбросьте все карты. Если никто не может взять карту или сходить, все пасуют и партия заканчивается вничью.','Empty your hand first. If everyone passes because nobody can draw or play, the game is drawn.'))
      break
    case 'cards':
      add(t('До раздачи','Before the deal'),t('Договоритесь о цели, старшинстве карт и подсчёте очков. Правила определяете вы.','Agree on the goal, card ranks and scoring. You set the rules.'))
      add(turn,t('Берите карты, выкладывайте их на стол и передавайте друг другу. Передавайте ход вручную. Хозяин завершает партию.','Draw, play, pick up or pass cards. Pass turns manually. The host ends the game.'))
      break
    case 'story':
      add(how,t('В одиночку выбирайте следующий шаг сами. В компании обсудите варианты и проголосуйте. Журнал хранит текст глав и ваши решения.','Choose the next step yourself when playing solo. In a group, discuss the options and vote. The journal keeps each chapter and your decisions.'))
      add(t('Улики','Clues'),t('Во вкладке «Улики» закрепите две находки, чтобы сравнить их. Личную улику увидите только вы, пока не поделитесь ею с игроками.','Pin two clues on the Clues tab to compare them. Private clues stay on your screen until you choose to share them.'))
      add(t('Финал','Ending'),t('Сопоставляйте улики и помните о своих решениях. Пройдите вместе до одной из концовок.','Compare clues, remember your choices and reach one of the endings together.'))
      break
    case 'rpg':
      add(how,t('Ведущий описывает сцену. Участники играют за героев и рассказывают, что хотят сделать. Обсудите цель приключения до первого хода.','The GM sets the scene. Each player takes a hero and describes their actions. Agree on the adventure goal before starting.'))
      add(t('Проверки','Checks'),t('Выберите сложность и прибавьте бонус к броску d20. При преимуществе берите больший из двух бросков, при помехе — меньший. Для успеха достаточно сравняться со сложностью. Отмечайте изменения здоровья и записывайте важные события в журнал.','Set the difficulty and add your modifier to a d20 roll. With advantage take the higher of two rolls, with disadvantage the lower. Meet or beat the difficulty to succeed. Track health changes and record key events in the journal.'))
      break
    case 'route':
      add(turn,t('Бросьте кубики. Фишка сама пройдёт выпавшее число шагов по маршруту. Выполните указание на клетке и передайте ход.','Roll the dice. Your piece travels the rolled number of spaces along the route. Follow the space instructions and pass the turn.'))
      add(goal,o.finishRule==='exact'?t('Остановитесь точно на финише. При переборе оставайтесь на месте без повтора события. За шаг до финиша бросайте один кубик. Событие тоже может довести фишку до цели.','Land exactly on the finish. An overshoot leaves you in place without repeating the event. Roll one die when one step remains. A move event can also win the game.'):t('Первым доберитесь до последней точки. Выиграть можно и при броске с запасом.','Reach the last point first. An overshoot also wins.'))
      break
    default:
      if(info.party){
        const relay=info.party==='relay',improv=info.party==='improv'
        const first=t('Первый ход','First turn')
        if(relay||improv){
          add(t('Кто играет','Teams'),t('На первом экране ведущий может открыть «Команды и составы» и вписать одно название у напарников. Они делят счёт и меняются ролями каждый раунд. В сети займите по месту с каждого телефона. Договоритесь о звонке для ответов и видео для жестов и рисунков. Догадки в чате видят все игроки.','On the first screen the host can open “Teams and members” and give teammates the same team name. They share a score and rotate roles each round. Take one seat per phone. Arrange a call for answers and video for gestures and sketches. All players can read chat guesses.'))
          if(relay)add(first,t('Ведущий выбирает цель в 12, 21 или 33 очка. Выберите сложность и прочитайте первое слово. Нажмите «Начать таймер». На все три слова даётся одна минута.','The host chooses 12, 21 or 33 points. Choose a difficulty and read the first word. Start the timer. You have one minute for all three words.'))
          else add(first,(info.finish?t('Войдите на поле и бросьте кубик. ','Enter the board and roll the die. '):t('Ведущий выбирает цель в 8, 12 или 18 очков. Бросьте кубик. ','The host chooses 8, 12 or 18 points. Roll the die. '))+t('Число выбирает способ объяснения. Например, на двойке рисуйте без букв и цифр. Приготовьте бумагу и карандаш. Нажмите «Открыть задание», прочитайте его и запустите таймер на 45 секунд.','The roll selects how to give clues. For example, on a two draw without letters or numbers. Have paper and a pencil ready. Open the prompt, read it and start the 45-second timer.'))
        }else{
          add(first,t('Передайте устройство тому, кто объясняет. Прочитайте задание и следуйте подсказке на карточке.','Hand the device to the clue giver. Read the prompt and follow the instructions on the card.'))
          if(info.seconds)add(turn,t('Нажмите «Начать таймер». С этого момента на ответ даётся ','Start the timer. You have ')+info.seconds+t(' секунд. Отметьте результат после попытки.',' seconds. Mark the result after the attempt.'))
        }
        if(relay||improv)add(t('Один телевизор','One TV'),t('В прямой игре один объясняет, остальные отворачиваются от телевизора. В обратной игре один угадывает спиной к телевизору, а остальные объясняют вместе. Перед показом каждого слова убедитесь, что угадывающие не видят экран.','In classic play one player gives clues and the others face away from the TV. In reverse play one player faces away and guesses while everyone else gives clues. Check that guessers are looking away before each reveal.'))
        add(t('Как скрыть слово','Keeping the word secret'),t('Передайте телефон объясняющему и поверните экран от остальных. Нажмите «Показать слово». Спрячьте ответ кнопкой «Скрыть слово» или запустите таймер. Во время отсчёта слово можно подсмотреть. На разных устройствах его видит только объясняющий.','Pass the phone to the clue giver and turn it away from the others. Tap “Show word”. Tap “Hide word” or start the timer to hide it. Peek again during the countdown. On separate devices only the clue giver sees the word.'))
        if(relay){
          add(t('Как объяснять','Giving clues'),t('Говорите вслух. Нельзя использовать однокоренные слова, перевод, жесты или называть буквы. После каждого слова отметьте ответ. Когда минута закончится, нажмите «Время вышло».','Give spoken clues without related words, translations, gestures or spelling. Mark the result after each word. Tap “Time’s up” at the end of the minute.'))
          add(goal,t('За ответ получите от 1 до 3 очков. За три верных ответа подряд добавьте 2 очка. Пас или нарушение стоит 1 очко. Побеждает команда, которая первой наберёт выбранную сумму.','Earn 1–3 points per answer and 2 extra for three correct answers in a row. A pass or foul costs 1. Reach the selected target first.'))
        }else if(improv){
          add(t('Как объяснять','Giving clues'),t('Показывайте, рисуйте или объясняйте так, как указано на карточке. Команда отвечает вслух. Отметьте «Угадали» или «Не угадали». После успеха можно передать ход или рискнуть ещё раз и сыграть на бис.','Mime, draw or give clues as directed by the card. Your team guesses aloud. Mark the result. After a success, pass the turn or try an encore.'))
          if(info.finish){
            add(goal,t('Верный ответ даёт два шага, промах оставляет фишку на месте. На бис за успех пройдите ещё три клетки, за промах отступите на одну. Можно пройти дальше финиша.','A correct answer moves you two spaces. A miss leaves you in place. An encore earns three more spaces or costs one on a miss. An overshoot wins too.'))
            add(t('Особые клетки','Special spaces'),t('Салют добавляет два шага, если вы остановились на нём после успеха. Дубль позволяет перебросить кубик один раз. Прожектор даёт четыре шага за первое задание. На бис действуют только салюты.','Land on fireworks after success for two extra steps. Retake lets you roll again once. Spotlight awards four steps for the first task. Only fireworks apply to encores.'))
          }else add(goal,t('Верный ответ приносит два очка. На бис можно выиграть ещё три очка или потерять одно. Побеждает команда, которая первой наберёт выбранную сумму.','A correct answer earns two points. Try an encore to earn three more or lose one. Reach the chosen target first.'))
        }
      }else{
        if(info.example==='market'){
          add(t('Первый ход','First turn'),t('Вы начинаете без монет. Продайте находку за 2, 3, 5 или 6 монет. Затем выберите прилавок и заплатите за аренду 1, 2 или 3 монеты. Обе карты заменятся автоматически.','You start with no coins. Sell one find for 2, 3, 5 or 6 coins. Then choose a stall and pay 1, 2 or 3 coins. Both cards are replaced automatically.'))
          add(t('Перебор','Going over'),t('Если после оплаты у вас больше 10 монет, вы теряете 5. Например, у вас было 8 монет, вы получили 5 и заплатили 2. Из оставшихся 11 вычтут 5. У вас будет 6 монет.','If you have more than 10 coins after paying, you lose 5. For example, start with 8, earn 5 and pay 2. That leaves 11, or 6 after the penalty.'))
          add(goal,t('После трёх кругов выигрывает тот, у кого больше монет. При равенстве победа общая. Набирать ровно 10 не обязательно.','Most coins after three rounds wins. Tied traders share victory. You don’t need exactly 10 coins.'))
          break
        }
        if(info.example==='council'){
          add(t('Первый ход','First turn'),t('Тайно прочитайте свою роль. Вместе выберите, какую улику изучить. Затем по очереди вслух изложите свою версию. Можно блефовать.','Read your role privately. Vote on which clue to examine, then take turns explaining your theories. Bluffing is allowed.'))
          add(goal,t('Гости и свидетель должны голосованием вычислить похитителя ключа. Похитителю нужно отвести от себя подозрение.','The guests and witness must vote for the key thief. The thief must mislead the group.'))
          break
        }
        if(info.example==='spire')add(t('Первый ход','First turn'),t('Проголосуйте за общий дар. Затем каждый герой один раз за раунд проходит до двух клеток. Чтобы победить вместе, верните колоколу два голоса за три раунда.','Vote on a shared blessing. Each hero can then move up to two spaces once per round. Restore two voices to the bell in three rounds to win together.'))
        else if(info.example==='vault'||info.example==='whale')add(t('Первый ход','First turn'),t('Прочитайте подсказку своего героя. Обсудите варианты и выберите путь всей группой. Перед броском можно применить способность героя. Дойдите вместе до успешного финала.','Read your hero’s clue. Discuss the options and choose a route as a group. Use a hero ability before a roll if you wish. Reach a successful ending together.'))
        else add(how,t('Читайте сцены вместе. Действие выбирает указанный на экране игрок. Личные подсказки и роли держите в секрете.','Read each scene together. The player shown on screen chooses an action. Keep personal clues and roles private.'))
        if(info.vote)add(t('Голосование','Voting'),t('Обсудите варианты и проголосуйте каждый на своём экране или по очереди на общем. Результат определит следующую сцену.','Discuss the options and vote on separate screens or take turns on one. The result chooses the next scene.'))
        if(info.board)add(t('Поле','Board'),t('Перемещайте фишку на доступную клетку. Место остановки может повлиять на дальнейшие события.','Move to an available space. Where you stop may affect what happens next.'))
        if(info.roll)add(t('Проверки','Checks'),t('При проверке бросьте кубики. Если результат с учётом бонусов не ниже указанного порога, проверка пройдена.','Roll when prompted. A total including bonuses at or above the target passes the check.'))
        if(info.cards)add(t('Карты','Cards'),t('Смотрите свои карты на личном экране. В свой ход выберите подходящую карту и выполните указание сцены.','View your cards privately. On your turn, choose an eligible card and follow the scene instructions.'))
        if(steps.length===1)add(t('Финал','Ending'),t('Выбирайте один из предложенных вариантов. Дойдите до финала, чтобы узнать результат своих решений.','Pick from the options shown. Reach the ending to see the outcome of your decisions.'))
      }
   }
   return steps
 }
 function overview(info,t){
   if(info.table==='rummy'&&!info.description)return t('Контракт — это задание на раунд. Соберите нужные комбинации и избавьтесь от оставшихся карт. После 10 раундов побеждает игрок с наименьшим штрафом.','A contract is the goal for a round. Lay down the required groups and get rid of your remaining cards. The lowest penalty total after 10 rounds wins.')
   if(info.party==='relay')return t('Объясняйте слова своей команде. Победит команда, которая первой наберёт выбранную сумму очков.','Give clues to your teammates. The first team to reach the chosen score wins.')
   if(info.party==='improv')return info.finish?
     t('Объясняйте задания своей команде. За верные ответы фишка движется вперёд. Побеждает команда, которая первой доберётся до клетки ','Give clues to your team. Correct guesses move your piece. Race to space ')+info.finish+'.':
     t('Объясняйте задания шестью разными способами. За верные ответы получайте очки. Победит команда, которая первой наберёт выбранную сумму.','Give clues in six ways. Earn points for correct guesses and reach the chosen score first.')
   return info.description
 }
 // Preserve author breaks. Wrap long prose only at sentence boundaries.
 function blocks(value,limit=115){
   const parts=[]
   for(const line of String(value??'').split(/\r?\n/)){
     let block=''
     for(const sentence of line.trim().replace(/([.!?…])\s+(?=[А-ЯЁA-Z«“])/gu,'$1\n').split('\n')){
       if(block&&block.length+1+sentence.length>limit){parts.push(block);block=''}
       block+=(block?' ':'')+sentence
     }
     if(block)parts.push(block)
   }
   return parts
 }
 function paragraphs(value,escape,limit){
   return blocks(value,limit).map(part=>'<p>'+escape(part)+'</p>').join('')
 }
 // Legacy games render their own rules and scenes. Preserve structured
 // content, including buttons, links, highlights, and explicit line breaks.
 function formatTable(root){
   const prose='.kc-info p,details[data-draft$="-rules"] p,.fp-body>p.fp-prose,.private p,.st-story'
   for(const p of root.querySelectorAll(prose)){
     if(p.childElementCount||p.id)continue
     const parts=blocks(p.textContent,145)
     if(parts.length<2)continue
     if(p.matches('.st-story')){
       p.replaceChildren(...parts.map(text=>{
         const paragraph=document.createElement('p')
         paragraph.textContent=text
         return paragraph
       }))
       continue
     }
     p.replaceWith(...parts.map(text=>{
       const next=p.cloneNode(false)
       next.textContent=text
       return next
     }))
   }
 }
 return {validTutorial:window.validTutorial,describe,instructions,overview,paragraphs,formatTable}
})()
