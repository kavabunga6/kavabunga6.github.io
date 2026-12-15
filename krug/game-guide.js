'use strict'
// Only the public description, the opening table's rule options and broad
// interaction types belong in a lobby. Never copy a node, role or deck.
window.GameGuide=(()=>{
 function describe(game,p){
   const info={}
   if(typeof p.description==='string')info.description=p.description.slice(0,2000)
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
      Marriage.rulesText(t,o.matchPoints??7).forEach((line,i)=>add([
       t('Цель','Goal'),t('Взятки','Tricks'),t('Марьяж','Marriage'),t('Конец колоды','End of the stock'),
       t('Закрытие колоды','Closing the stock'),t('Конец раздачи','End of the deal'),t('Очки матча','Match points')][i],line))
      break
    case 'durak':
      add(t('Первый ход','Opening move'),t('Игрок с младшим козырем заходит с любой карты. Если на руках нет козырей, первого игрока выбирает жребий.','The lowest trump holder leads any card. If nobody has a trump, the first player is chosen at random.'))
      add(t('Как отбиться','Defending'),t('Накройте каждую карту старшей той же масти или побейте некозырную карту козырем. Можно забрать все карты со стола и пропустить следующий ход.','Cover each card with a higher one of the same suit or trump a plain suit. You may instead pick up the table and skip your next turn.'))
      add(t('Как подкинуть','Throwing in'),(o.throwIn==='neighbours'?t('Подкидывают только соседи отбивающегося. ','Only the defender’s neighbours may throw in. '):t('Подкидывают все, кроме отбивающегося. ','Anyone but the defender may throw in. '))+t('Можно добавить только достоинство, которое уже есть на столе. После отбоя ходит тот, кто отбился.','Add only ranks already on the table. A successful defender leads next.'))
      add(goal,t('Когда колода опустеет, избавьтесь от всех карт. Последний игрок с картами проигрывает.','Once the deck is empty, get rid of your cards. The last player holding cards loses.'))
      break
    case 'war':
      add(how,t('У каждого по 18 карт. Одновременно откройте верхнюю карту. Старшая забирает обе вниз своей стопки, но шестёрка бьёт туза. При равенстве открывайте ещё по карте.','Each starts with 18 cards. Turn up the top card together. Higher takes both to the bottom of their pile, but six beats ace. On a tie, reveal another card each.'))
      add(goal,o.endRule==='all'?t('Соберите всю колоду. Если в споре карты кончились у обоих, объявляется ничья.','Collect every card. If both players run out during a tie, the game is drawn.'):t('Соберите всю колоду или закончите лимит раундов с большей стопкой.','Collect every card or hold the larger pile at the round limit.'))
      break
    case 'ochko':
      add(turn,t('Берите по карте или остановитесь. Валет стоит 2, дама 3, король 4, туз 11. Остальные карты дают свой номинал.','Draw one card at a time or stand. Jacks score 2, queens 3, kings 4, aces 11. Number cards score face value.'))
      add(goal,t('Подойдите как можно ближе к цели без перебора. Два первых туза дают победу. ','Get as close to the target as possible without going over. Two opening aces win. ')+(o.banker==='yes'?t('Играйте против банкира. Точное попадание или пять фигур сразу дают победу. При равенстве выигрывает банкир.','Play against the banker. Hit the target or collect five face cards to win outright. Ties go to the banker.'):t('Сравните суммы всех игроков.','Compare all players’ totals.')))
      break
    case 'eights':
      add(turn,t('Совместите масть или достоинство с верхней картой. Особая карта подходит всегда и позволяет выбрать новую масть. Её достоинство — ','Match suit or rank. A wild card always fits and lets you choose a new suit. The wild rank is ')+(o.wild??'8')+'.')
      add(goal,(o.drawRule==='choice'?t('Вместо хода можно взять одну карту. ','You may draw one instead of playing. '):t('Если ходить нечем, возьмите карту. Сыграйте её, если подходит. ','If stuck, draw one and play it if possible. '))+t('Первым избавьтесь от всех карт.','Be first to empty your hand.'))
      break
    case 'poker':
      add(how,t('Каждый получает пять карт. ','Each player gets five cards. ')+(o.drawLimit===0?t('Играем без обмена. ','There is no draw. '):t('Можно один раз обменять карты. ','You can exchange cards once. '))+(o.betting==='fixed'?t('Перед раздачей внесите по фишке. В торгах можно уравнять ставку, повысить её или выйти из раздачи.','Ante one chip. Call, raise or fold in the betting rounds.'):t('Играем без ставок.','No betting.')))
      add(t('Комбинации по возрастанию','Hands from low to high'),t('Старшая карта → пара → две пары → тройка → стрит → флеш → фулл-хаус → каре → стрит-флеш. При равенстве сравнивают достоинства карт, масти равны.','High card → pair → two pair → three of a kind → straight → flush → full house → four of a kind → straight flush. Break ties by card rank. Suits are equal.'))
      break
    case 'mafia':case 'town':
      add(t('Ночью','At night'),info.table==='mafia'?
        t('Откройте свою роль втайне от остальных. Мафия выбирает цель, Доктор защищает одного игрока, Комиссар проверяет, на чьей стороне один из участников.','Read your role privately. The Mafia picks a target, the Doctor protects one player and the Detective checks someone’s allegiance.')+
        (o.firstNight==='peaceful'?t(' В первую ночь действует только Комиссар.',' Only the Detective acts on the first night.'):''):
        t('Откройте свою роль втайне от остальных. Тени выбирают цель, Хранитель защищает одного игрока, Сыщик проверяет, на чьей стороне один из участников.','Read your role privately. Shadows pick a target, the Guardian protects one player and the Detective checks someone’s allegiance.'))
      add(t('Днём','By day'),t('Сравните итоги прошлых голосований в журнале. Боты комментируют открытые события. Обсудите подозрения и выберите, кто должен выбыть. Голоса отдельных игроков остаются в тайне.','Compare past vote totals in the log. Bots comment on public events. Discuss suspicions and vote on who should leave. Individual ballots stay private.'))
      add(goal,t('Городу нужно найти всех противников. Их команда побеждает, когда сравняется с горожанами по численности.','The town must find every opponent. The opposing team wins when it equals the town in number.'))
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
      add(t('Проверки','Checks'),t('Если исход неясен, бросьте кубик и сравните результат с условием ведущего. Отмечайте изменения здоровья и записывайте важные события в журнал.','If the outcome is uncertain, roll and compare with the GM’s target. Track health changes and record key events in the journal.'))
      break
    case 'route':
      add(turn,t('Бросьте кубики. Фишка сама пройдёт выпавшее число шагов по маршруту. Выполните указание на клетке и передайте ход.','Roll the dice. Your piece travels the rolled number of spaces along the route. Follow the space instructions and pass the turn.'))
      add(goal,t('Первым доберитесь до последней точки. Выиграть можно и при броске с запасом.','Reach the last point first. An overshoot also wins.'))
      break
    default:
      if(info.party){
        const relay=info.party==='relay',improv=info.party==='improv'
        const first=t('Первый ход','First turn')
        if(relay||improv){
          add(t('Кто играет','Teams'),t('Одно место — одна команда. Вдвоём за одним телефоном передавайте его после каждого задания. С двух телефонов займите по месту, чтобы объяснять по очереди. Зритель угадывает вслух, ход к нему не переходит.','One seat per team. On a shared phone, pass it after every challenge. On two phones, take a seat on each to alternate giving clues. Spectators can guess aloud but have no turn.'))
          if(relay)add(first,t('Ведущий выбирает цель в 12, 21 или 33 очка. Выберите сложность и прочитайте первое слово. Нажмите «Начать таймер». На все три слова даётся одна минута.','The host chooses 12, 21 or 33 points. Choose a difficulty and read the first word. Start the timer. You have one minute for all three words.'))
          else add(first,(info.finish?t('Войдите на поле и бросьте кубик. ','Enter the board and roll the die. '):t('Ведущий выбирает цель в 8, 12 или 18 очков. Бросьте кубик. ','The host chooses 8, 12 or 18 points. Roll the die. '))+t('Число выбирает способ объяснения. Например, на двойке рисуйте без букв и цифр. Приготовьте бумагу и карандаш. Нажмите «Открыть задание», прочитайте его и запустите таймер на 45 секунд.','The roll selects how to give clues. For example, on a two draw without letters or numbers. Have paper and a pencil ready. Open the prompt, read it and start the 45-second timer.'))
        }else{
          add(first,t('Передайте устройство тому, кто объясняет. Прочитайте задание и следуйте подсказке на карточке.','Hand the device to the clue giver. Read the prompt and follow the instructions on the card.'))
          if(info.seconds)add(turn,t('Нажмите «Начать таймер». С этого момента на ответ даётся ','Start the timer. You have ')+info.seconds+t(' секунд. Отметьте результат после попытки.',' seconds. Mark the result after the attempt.'))
        }
        add(t('Как скрыть слово','Keeping the word secret'),t('На одном экране поверните телефон к себе и нажмите «Показать слово». Спрячьте ответ кнопкой «Скрыть слово» или запустите таймер. Во время отсчёта слово можно подсмотреть. На разных устройствах его видит только объясняющий.','On one screen, turn the device toward you and tap “Show word”. Tap “Hide word” or start the timer to hide it. You can peek during the countdown. On separate devices, only the clue giver sees the word.'))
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
          add(t('Первый ход','First turn'),t('Продайте находку с руки, затем выберите прилавок. Его цена вычитается из вашего запаса монет. После оплаты у вас больше десяти монет? Тогда потеряете пять.','Sell a find, then choose a stall. Its fee comes out of your coins. If you have more than ten left after paying, lose five.'))
          add(goal,t('Через три круга сравните монеты. Побеждает тот, у кого их больше. При равенстве победа общая.','Most coins after three rounds wins. Tied traders share victory.'))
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
   if(info.party==='relay')return t('Объясняйте слова своей команде. Победит команда, которая первой наберёт выбранную сумму очков.','Give clues to your teammates. The first team to reach the chosen score wins.')
   if(info.party==='improv')return info.finish?
     t('Объясняйте задания своей команде. За верные ответы фишка движется вперёд. Побеждает команда, которая первой доберётся до клетки ','Give clues to your team. Correct guesses move your piece. Race to space ')+info.finish+'.':
     t('Объясняйте задания шестью разными способами. За верные ответы получайте очки. Победит команда, которая первой наберёт выбранную сумму.','Give clues in six ways. Earn points for correct guesses and reach the chosen score first.')
   return info.description
 }
 return {describe,instructions,overview}
})()
