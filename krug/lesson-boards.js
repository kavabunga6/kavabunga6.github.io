'use strict'
// Fictional positions only. Practice never reads a seat, role, log or live board.
window.lessonBoards=function({kind,o,title,t,named,pages}){
 const exercises=[]
 const choice=(label,reply,correct=false)=>({label,reply,correct})
 function ask(step,question,scene,...choices){
  exercises.push({step,question,scene,choices})
 }
 function route(labels,from,to,caption,result){
  return {type:'route',before:labels,after:[...labels],from,to,caption,result}
 }
 function scene(type,before,after,caption,result){
  return {type,before,after,caption,result}
 }
 switch(kind){
  case 'town':case 'mafia':{
   const mafia=kind==='mafia',observatory=named('Ночь в обсерватории','Night at the Observatory')
   const names=t(['Вера','Саша','Игорь'],['Vera','Alex','Igor'])
   // Custom towns without public role names omit the role overview.
   const last=pages.length
   if(last===5){
    const target=mafia?t('Мафия выбрала Сашу.','The Mafia picked Alex.'):
     observatory?t('Фальсификаторы выбрали Сашу.','The forgers picked Alex.'):
      t('Тени выбрали Сашу.','The Shadows picked Alex.')
    const protection=mafia?t('Доктор защитил Игоря.','The Doctor protected Igor.'):
     observatory?t('Дежурный защитил Игоря.','The Duty officer protected Igor.'):
      t('Хранитель защитил Игоря.','The Guardian protected Igor.')
    ask(2,t('Кто выбудет к утру?','Who leaves at dawn?'),
     scene('people',names,t(['В игре','Выбыл','В игре'],['Still in','Out','Still in']),
      target+' '+protection,t('Саша остался без защиты.','Alex had no protection.')),
     choice(t('Игорь','Igor'),t('Игорь под защитой. Вспомните, кого выбрала тайная команда.','Igor was protected. Check who the hidden team picked.')),
     choice(t('Саша','Alex'),t('Целью был Саша, а защитили другого игрока.','Alex was the target, but someone else got protection.'),true),
     choice(t('Никто','Nobody'),t('Чтобы спасти Сашу, нужно было защитить именно его.','To save Alex, the protector had to pick him specifically.')))
   }
   if(o.firstNight==='peaceful'){
    ask(last-2,t('У вас нет проверки. Как закончить первую ночь?','You cannot investigate. How do you finish the first night?'),
     scene('clues',t(['Мирная ночь','Готовы 3 из 4'],['Peaceful night','3 of 4 ready']),t(['Утро','В игре 4 из 4'],['Morning','4 of 4 still in']),
      t('Трое уже сделали ход. Остались вы.','Three players have acted. You are the last one.'),
      t('Все готовы. Никто не выбыл.','Everyone is ready. Nobody left.')),
     choice(t('«Я готов»','“Ready”'),t('Так вы завершаете свой ход. В мирную ночь никто не выбывает.','That ends your turn. No one leaves on a peaceful night.'),true),
     choice(t('Подождать','Wait'),t('Игра ждёт вашего подтверждения, даже если у вас нет цели.','The game needs your confirmation even without a target.')),
     choice(t('Выбрать цель','Pick a target'),t('Только игрок с проверкой может выбрать имя этой ночью.','Only the investigator can select a name tonight.')))
   }else if(o.nightVote==='unanimous'){
    ask(last-2,t('Два сообщника выбрали разные цели. Что произойдёт?','Two teammates picked different targets. What happens?'),
     scene('people',names,t(['В игре','В игре','В игре'],['Still in','Still in','Still in']),
      t('Один выбрал Веру, другой Игоря. Нужно единогласие.','One picked Vera, the other Igor. They must agree.'),
      t('Общей цели нет. Все трое остаются.','No agreement. All three stay in.')),
     choice(t('Выбудет Вера','Vera leaves'),t('Порядок выбора не даёт первому голосу преимущества.','The first vote has no special weight.')),
     choice(t('Оба выбывают','Both leave'),t('За ночь тайная команда может выбрать лишь одну общую цель.','The hidden team gets only one shared target per night.')),
     choice(t('Никто не выбудет','Nobody leaves'),t('Единогласия нет, поэтому оба игрока останутся за столом.','Without agreement, both targets stay in the game.'),true))
   }else{
    ask(last-2,t('Вы уже сделали ночной ход. Что означает «Готовы · 4 / 5»?','You have acted. What does “Ready · 4 / 5” mean?'),
     scene('clues',t(['Ночь','Готовы 4 из 5'],['Night','4 of 5 ready']),t(['Готовы 5 из 5','Утро'],['5 of 5 ready','Morning']),
      t('Ваш выбор уже принят.','Your choice has been recorded.'),
      t('Последний ответ открывает утренний отчёт.','The final response opens the morning report.')),
     choice(t('Четверо выбыли','Four are out'),t('Это число ответов. Итог ночи станет известен только утром.','The counter tracks responses. The outcome appears at dawn.')),
     choice(t('Ждём ещё одного','One still to act'),t('Ответили четверо из пяти. Второй раз выбирать не нужно.','Four of five have acted. You do not need to choose again.'),true))
   }
   if(o.tie==='again'){
    ask(last,t('Первое голосование закончилось вничью. Кто останется в списке?','The first vote is tied. Who goes on the runoff ballot?'),
     scene('people',names,['2','1','2'],t('Голоса за Веру, Сашу и Игоря — 2, 1 и 2.','Vera, Alex and Igor received 2, 1 and 2 votes.'),
      t('Вера и Игорь делят первое место.','Vera and Igor tie for the most votes.')),
     choice(t('Все трое','All three'),t('Саша получил только один голос. Во второй тур проходят лидеры.','Alex has only one vote. Only the tied leaders advance.')),
     choice(t('Только Саша','Only Alex'),t('Второй тур решает ничью между теми, у кого больше всего голосов.','The runoff breaks the tie between the top candidates.')),
     choice(t('Вера и Игорь','Vera and Igor'),t('У обоих по два голоса. Если снова будет ничья, никто не выбудет.','Both received two votes. Another tie keeps everyone in.'),true))
   }else{
    ask(last,t('Кто покинет игру после подсчёта?','Who leaves after the count?'),
     scene('people',names,['1','2','3'],t('Вера получила один голос, Саша два, Игорь три.','Vera got one vote, Alex two, Igor three.'),
      t('Три голоса из шести. Игорь выбывает.','Three votes out of six. Igor leaves.')),
     choice(t('Игорь','Igor'),t('У Игоря больше голосов, чем у любого другого игрока. Этого достаточно.','Igor has more votes than anyone else. That is enough.'),true),
     choice(t('Вера','Vera'),t('У Веры меньше всех голосов. Выбывает лидер голосования.','Vera received the fewest votes. The player with the most votes leaves.')),
     choice(t('Никто','Nobody'),t('Ничьи нет. Не обязательно собирать больше половины голосов.','There is no tie. More than half the votes are not required.')))
   }
   break
  }
  case 'draughts':{
   const mistake=(square,reply,label=square)=>({...choice(label,reply),square})
   ask(2,t('Белые ходят. Куда поставить шашку с d4?','White to move. Where must the checker on d4 land?'),
    scene('draughts',['wd4','bc3'],['wb2'],t('Сделайте ход на доске или выберите клетку под ней.','Move on the board or choose a square below it.'),
     t('d4 → b2. Белые забрали шашку с c3.','d4 → b2. White captured the checker on c3.')),
    mistake('e5',t('Это обычный ход. Пока есть взятие, так двигаться нельзя.','This is a quiet move. A capture takes priority.')),
    choice('b2',t('Прыжок назад разрешён. Вы перелетаете через c3 на b2.','Backward jumps are legal. You leap over c3 to b2.'),true),
    mistake('c3',t('Клетка занята. Нажмите на пустую клетку за соперником.','That square is occupied. Tap the empty square beyond it.')))
   ask(3,t('После прыжка на f4 какой ход обязателен?','You just jumped to f4. Which move must follow?'),
    scene('draughts',['wf4','wb4','bg5','bc5'],['wh6','wb4','bc5'],
     t('Есть два взятия. Первой прыгала шашка на f4.','Two captures are possible. The checker on f4 made the first jump.'),
     t('f4 → h6. Серия завершена.','f4 → h6. The capture sequence is complete.')),
    mistake('b4',t('Шашка на b4 тоже может бить. Но серию нужно закончить той, которая её начала.','The checker on b4 could capture, but you must finish with the checker that started.'),'b4 → d6'),
    choice(t('Закончить ход','End the turn'),t('С f4 можно перепрыгнуть через g5. Продолжение обязательно.','The checker on f4 can still jump over g5. You must continue.')),
    choice('f4 → h6',t('Именно эта шашка начала серию. Она берёт ещё одну шашку через g5.','This checker started the sequence. It captures the checker on g5.'),true))
   ask(4,t('Белые прыгают с f6 через e7. Что изменится?','White jumps from f6 over e7. What changes?'),
    scene('draughts',['wf6','be7','bh4'],['Wd8','bh4'],t('За шашкой на e7 свободная клетка d8.','Square d8 is empty beyond the checker on e7.'),
     t('На d8 у белых появляется дамка.','White has a new king on d8.')),
    choice(t('Сразу дамка','King immediately'),t('Шашка достигает последнего ряда и сразу становится дамкой.','Reaching the far row crowns the checker immediately.'),true),
    choice(t('Нужен ещё ход','One more turn'),t('Ждать своего следующего хода не нужно. Достаточно попасть на восьмой ряд.','No need to wait another turn. White only has to reach rank 8.')),
    choice(t('Только взятие','Capture only'),t('Прыжок на дальний ряд даёт дамку так же, как обычный ход.','A jump to the far row earns a king just like an ordinary move.')))
   break
  }
  case 'backgammon':{
   if(o.variant==='short'){
    ask(3,t('На баре одна шашка. Куда её вернуть на пятёрку?','One checker is on the bar. Where does a 5 bring it in?'),
     route([t('Бар','Bar'),'24','23','22','21','20'],0,5,
      t('Отсчёт начинается с пункта 24. Все пункты открыты.','Count from point 24. All entry points are open.'),
      t('Бар → 20. Теперь можно двигать другие шашки.','Bar → 20. Other checkers can now move.')),
     choice('19',t('Пункт 24 уже считается первым шагом. До 19 нужно шесть.','Point 24 counts as step one. Point 19 takes a 6.')),
     choice('20',t('Считайте от бара. 24, 23, 22, 21, 20 — ровно пять шагов.','Count from the bar. 24, 23, 22, 21, 20 makes five steps.'),true),
     choice('21',t('Это четвёртый пункт от бара. Пройдите ещё один.','That is four steps from the bar. Count one more.')))
   }else{
    ask(3,t('Первый ход. Как использовать оставшуюся тройку?','Opening turn. How can you use the remaining 3?'),
     route(['24','23','22','21','20','19'],2,5,
      t('На костях 2 и 3. Одну шашку уже вывели с 24 на 22. Путь свободен.','Dice show 2 and 3. One checker moved from 24 to 22. The path is clear.'),
      t('Вся пара сыграна одной шашкой.','One checker used both dice.')),
     choice('24 → 21',t('С головы уже взяли одну шашку. На 2 и 3 вторую брать нельзя.','One checker has left the head. A 2 and a 3 do not allow another.')),
     choice('22 → 20',t('Двойку уже использовали. Для тройки нужен ещё один пункт.','The 2 is spent. The 3 takes you one point farther.')),
     choice('22 → 19',t('Шашка на 22 проходит ещё три пункта. Вторая остаётся на голове.','The checker on 22 moves three more points. The next one stays on the head.'),true))
   }
   ask(4,t('Куда дойдёт одна шашка с пункта 15 за весь дубль?','How far can one checker move from 15 with these doubles?'),
    route(['15','13','11','9','7'],0,4,t('На обеих костях по 2. Все остановки свободны.','Both dice show 2. All landing points are open.'),
     '15 → 13 → 11 → 9 → 7'),
    choice('7',t('Две двойки дают четыре хода по два пункта. Всего восемь.','Double twos give four moves of two points, eight in all.'),true),
    choice('11',t('Вы сыграли две двойки. При дубле остаются ещё две.','You used two moves. Doubles give two more.')),
    choice('13',t('Вы потратили только одну двойку из четырёх.','You used just one of the four twos.')))
   ask(5,t('Осталась шестёрка. Какую шашку можно снять?','One 6 remains. Which checker can you bear off?'),
    route(['5','4','3','2','1',t('Выход','Off')],0,5,
     t('На доске остались две ваши шашки, на 5 и на 2.','Your only checkers left are on 5 and 2.'),
     t('Шашка с 5 снята. Осталась одна на 2.','The checker on 5 is off. Only the one on 2 remains.')),
    choice(t('С пункта 2','From point 2'),t('На пункте 5 есть более дальняя шашка. При переборе сначала снимают её.','A checker is farther away on 5. An oversized die takes that one first.')),
    choice(t('С пункта 5','From point 5'),t('Шестёрка больше обоих номеров. Можно снять самую дальнюю шашку.','The 6 exceeds both point numbers. Remove the farthest checker.'),true),
    choice(t('Никакую','Neither'),t('Точное совпадение не нужно, если кость больше номера самой дальней шашки.','An exact roll is unnecessary when the die exceeds the farthest checker’s number.')))
   break
  }
  case 'route':{
   const islands=named('Острова маяков','Lighthouse Islands')
   if(islands){
    ask(2,t('Где окажется фишка после события?','Where will your piece end up after the event?'),
     route(['6','7','8','9','10'],2,0,
      t('Вы остановились на клетке 8. Событие отправляет на два шага назад.','You landed on space 8. Its event moves you back two.'),
      t('8 → 7 → 6. Событие отыграно.','8 → 7 → 6. The event is over.')),
     choice('7',t('Это только один шаг назад. Отсчёт начинайте со следующей клетки.','That is only one step back. Count the next space as your first step.')),
     choice('10',t('Событие отправляет назад, к меньшим номерам.','The event moves you backward toward lower numbers.')),
     choice('6',t('Два шага назад от 8 приводят на 6. Второе событие в этот ход не запускается.','Two steps back from 8 take you to 6. You do not trigger a second event.'),true))
   }else{
    ask(2,t('Какое задание нужно выполнить?','Which task should you do?'),
     route(['1','2','3','4','5'],0,3,
      t('На учебном поле задания есть на 2 и 4. С клетки 1 выпало 3.','This practice board has tasks on 2 and 4. You roll a 3 from space 1.'),
      t('Вы остановились на 4. Здесь одно задание.','You stop on 4. Complete its task.')),
     choice(t('На клетке 2','On space 2'),t('Клетку 2 фишка только проходит. Важно, где она остановится.','You only pass space 2. Look at where the piece stops.')),
     choice(t('На клетке 4','On space 4'),t('Три шага от 1 приводят на 4. Срабатывает задание на этой клетке.','Three steps from 1 take you to 4. Its task is triggered.'),true),
     choice(t('Оба задания','Both tasks'),t('Клетки по пути не запускают задания. Учитывайте только остановку.','Passing through a space does not trigger a task. Only the landing counts.')))
   }
   const end=islands?28:10
   const labels=Array.from({length:5},(_,i)=>String(end-4+i))
   if(o.finishRule==='exact'){
    ask(3,t('Какой бросок позволит выиграть сразу?','Which roll wins immediately?'),
     route(labels,1,4,t('Вы на клетке ','You are on ')+(end-3)+t('. Финиш на ',' and the finish is on ')+end+'.',
      t('Три шага точно до финиша.','Three steps land exactly on the finish.')),
     choice('2',t('До финиша останется одна клетка.','You would still be one space short.')),
     choice('3',t('Три шага приводят точно на финиш.','Three steps get you exactly to the finish.'),true),
     choice('4',t('При точном финише перебор оставляет фишку на месте.','Under exact finish rules, overshooting keeps you in place.')))
   }else{
    ask(3,t('Осталось три шага, выпало пять. Что дальше?','Three spaces left and a roll of five. What happens?'),
     route(labels,1,4,t('Вы на клетке ','You are on ')+(end-3)+t('. Финиш на ',' and the finish is on ')+end+'.',
      t('Фишка на финише. Вы победили!','Your piece reaches the finish. You win!')),
     choice(t('Победа','You win'),t('Достаточно добраться до финиша. Лишние два шага пропадают.','Reaching the finish is enough. The extra two steps are unused.'),true),
     choice(t('Остаться на месте','Stay put'),t('Так было бы при точном финише. В этой партии можно выбросить больше.','That happens under exact finish rules. A higher roll works here.')),
     choice(t('Назад на два','Go back two'),t('Фишка останавливается на финише. Возвращаться не нужно.','Your piece stops at the finish. It does not bounce back.')))
   }
   break
  }
  case 'rpg':{
   const caravan=named('Караван туманов','Caravan of Mists')
   ask(1,t('Какой итог проверки покажет игра?','What is the total for this check?'),
    scene('dice',['9','+2'],['9','+2','= 11'],
     caravan?t('Перепрыгните ручей у повозки. На кубике 9, Ловкость 14 даёт +2.','Jump the stream beside the wagon. You rolled 9. Dexterity 14 gives +2.'):
      t('Перепрыгните ручей. На кубике 9, Ловкость 14 даёт +2.','Jump the stream. You rolled 9. Dexterity 14 gives +2.'),
     t('Девять на кубике и два за Ловкость.','Nine on the die plus two from Dexterity.')),
    choice('9',t('Это только кубик. У героя есть ещё бонус за Ловкость.','That is the die alone. Add the Dexterity bonus too.')),
    choice('11',t('Игра прибавляет бонус к броску один раз. Получается 9 + 2 = 11.','The game adds the bonus once. You get 9 + 2 = 11.'),true),
    choice('23',t('14 — значение характеристики. К броску прибавляют только её бонус.','14 is the ability score. Only its bonus is added to the roll.')))
   ask(3,t('Какой результат засчитают с помехой?','What counts with disadvantage?'),
    scene('dice',['5','17'],['5','+2','= 7'],
     caravan?t('Туман скрывает тропу. Два броска, бонус Мудрости +2.','Fog hides the trail. Two rolls and a +2 Wisdom bonus.'):
      t('В темноте трудно заметить следы. Два броска, бонус Мудрости +2.','Tracks are hard to see in the dark. Two rolls and a +2 Wisdom bonus.'),
     t('Игра оставляет меньший бросок и добавляет бонус.','The game keeps the lower roll and adds the bonus.')),
    choice('19',t('17 + 2 дало бы 19 при преимуществе. С помехой берут меньший бросок.','17 + 2 would give 19 with advantage. Disadvantage keeps the lower roll.')),
    choice('24',t('Два броска не складывают. Выберите меньший и добавьте 2.','Do not sum the rolls. Take the lower one and add 2.')),
    choice('7',t('Из 5 и 17 остаётся 5. Прибавьте 2 за Мудрость, получите 7.','Keep 5 from the two rolls. Add 2 for Wisdom to get 7.'),true))
   ask(4,t('Кому передаст ход первый герой?','Who takes the second turn?'),
    scene('people',t(['Ася','Борис','Лев'],['Aya','Ben','Leo']),['14','8','18'],
     t('Инициатива уже посчитана. У Аси 14, у Бориса 8, у Льва 18.','Initiative totals are 14 for Aya, 8 for Ben and 18 for Leo.'),
     t('Порядок хода — Лев, Ася, Борис.','Turn order is Leo, Aya, Ben.')),
    choice(t('Асе','Aya'),t('Лев с 18 ходит первым. Следующее число по убыванию — 14 у Аси.','Leo goes first with 18. Aya is next with 14.'),true),
    choice(t('Борису','Ben'),t('У Бориса меньше всех очков инициативы. В этой тройке он последний.','Ben has the lowest initiative. He goes last in this group.')),
    choice(t('Льву','Leo'),t('У Льва самый большой итог. Он уже сделал первый ход.','Leo has the highest total. He has just taken the first turn.')))
   break
  }
  case 'story':{
   const concert=named('Семь минут тишины','Seven Minutes of Silence')
   const ferry=!title||named('Рейс 00:17','The 00:17 Ferry')
   ask(2,t('Вы закрепили личную улику рядом с общей. Кто увидит эту пару?','You pin a private clue beside a shared one. Who sees the pair?'),
    scene('clues',t(['Общая улика','Личная улика'],['Shared clue','Private clue']),t(['На вашем экране','Две улики'],['On your screen','Both clues']),
     t('Другие игроки видят общую улику. Личной вы не делились.','The others can see the shared clue. You have not shared the private one.'),
     t('Сравнение видно только вам.','Only you see your comparison.')),
    choice(t('Вся группа','Everyone'),t('Закрепление помогает сравнить улики. Чтобы открыть личную улику другим, нажмите «Показать улику всем».','Pinning is for comparison. Tap “Show everyone” to share a private clue.')),
    choice(t('Только я','Only me'),t('Личная улика остаётся вашей. Другие игроки видят лишь общую находку.','The private clue stays with you. The others see only the shared evidence.'),true),
    choice(t('Я и ведущий','Me and the host'),t('У ведущего свой набор закреплённых улик. Ваша пара ему не показывается.','The host has a separate set of pins and cannot see your pair.')))
   if(concert){
    ask(3,t('Какую версию поможет проверить осмотр библиотеки?','What could you investigate in the library?'),
     scene('clues',t(['Пропал лист','Синяя нить'],['Missing page','Blue thread']),t(['Синяя нить','Переплёт'],['Blue thread','Binding']),
      t('В нотах не хватает страницы. На пюпитре осталась нить.','A page is missing from the score. A thread lies on the music stand.'),
      t('Сравните найденную нить с переплётом.','Compare the thread with the binding.')),
     choice(t('Порвался переплёт','A torn binding'),t('В библиотеке можно осмотреть переплёт и поискать такую же нить.','Inspect the binding in the library and look for a matching thread.'),true),
     choice(t('Кто помнит финал','Who knows the ending'),t('Об этом лучше спросить музыканта. В библиотеке ищите следы на самих нотах.','Ask a musician about that. In the library, look for physical evidence on the score.')))
   }else if(ferry){
    ask(3,t('Где сначала проверить, когда продали последний билет?','Where would you first check the last ticket sale?'),
     scene('clues',t(['Штамп 00:17','Нет рейса'],['Stamp 00:17','No ferry']),t(['Билетная касса','Время продажи'],['Ticket booth','Sale time']),
      t('На конверте ночной штамп. В расписании ночного рейса нет.','The envelope has a late stamp. The schedule shows no night ferry.'),
      t('В кассе можно сверить время на чеках.','Check the times on the receipts at the booth.')),
     choice(t('На пароме','On the ferry'),t('Вахтенный журнал подскажет время прибытия. Вам нужно время покупки билета.','The watch log records arrivals. You want to know when a ticket was sold.')),
     choice(t('В билетной кассе','At the ticket booth'),t('Касса хранит сведения о продаже. Сравните их со временем на штампе.','The booth records sales. Compare its records with the time on the stamp.'),true))
   }else{
    ask(3,t('Как проверить, какой путь вы уже выбрали?','How can you check which path you took?'),
     scene('clues',t(['Глава 1','Два пути'],['Chapter 1','Two paths']),t(['Журнал','Ваше решение'],['Journal','Your decision']),
      t('Вы вернулись в историю после перерыва.','You are returning after a break.'),
      t('Откройте запись предыдущей главы.','Open the previous chapter in the journal.')),
     choice(t('Открыть журнал','Open the journal'),t('В записях глав сохраняются решения группы.','Chapter entries preserve your group’s decisions.'),true),
     choice(t('Закрепить улику','Pin a clue'),t('Закрепление сравнивает находки. За ходом истории можно проследить в журнале.','Pinning compares evidence. The journal tracks your choices.')))
   }
   break
  }
 }
 return exercises
}
