'use strict'
// Standalone practice scenes. The public guide is enough to select an exercise.
// Never inspect the current party, private roles or unpublished story branches.
window.lessonAdventures=function({kind,details,o,title,t,named,pages}){
 if(details.table||kind!=='flow'&&!['market','council','spire','vault','whale'].includes(kind))return []
 const yes=(label,reply)=>({label,reply,correct:true})
 const no=(label,reply)=>({label,reply,correct:false})
 const ask=(step,scene,question,...choices)=>({step,scene,question,choices})
 const scene=(type,before,after,caption,result)=>({type,before,after,caption,result})
 const clues=(before,after,caption,result)=>scene('clues',before,after,caption,result)
 const path=(cells,to,caption,result)=>({...scene('route',cells,cells.slice(),caption,result),from:0,to})
 const next=(icon,heading,text,tip)=>pages.push({icon,title:heading,text,tip})
 const dice=(die,bonus,caption,result)=>{
   const roll=String(die),mod='+'+bonus
   return scene('dice',[roll,mod],[roll,mod,'= '+(die+bonus)],caption,result)
 }
 // In a network game the exact difficulty might not be in the public guide.
 // Always show the target of this particular practice roll.
 function check(step,name,base,bonus,reward,sides=20){
   const target=base+(o.difficulty||0),minimum=target-bonus
   const task=ask(step,scene('dice',['?','+'+bonus],[String(minimum),'+'+bonus,'= '+target],name+' · ≥ '+target,reward),
     t('Какой самый маленький бросок подойдёт?','What is the lowest roll that works?'),
     yes(String(minimum),t(minimum+' + '+bonus+' = '+target+'. Ровно в цель!',minimum+' + '+bonus+' = '+target+'. Right on target!')))
   if(minimum>1)task.choices.unshift(no(String(minimum-1),t('Получится '+(target-1)+'. До цели не хватает единицы.','That makes '+(target-1)+', one short of the target.')))
   if(minimum<sides)task.choices.push(no(String(Math.min(target,sides)),t('С таким броском вы пройдёте проверку. Но бонус позволяет выбросить меньше.','That roll works, but the bonus means you can roll less.')))
   return task
 }
 function vote(step,first,second){
   const names=t(['Аня','Лев','Мира'],['Anna','Leo','Mira'])
   return ask(step,scene('people',names,[first,second,second],t('Аня выбрала «'+first+'». Лев и Мира за «'+second+'».','Anna picked “'+first+'”. Leo and Mira back “'+second+'”.'),
     t('Два голоса из трёх. Группа выбирает «'+second+'».','Two votes out of three. The group picks “'+second+'”.')),
     t('Какой вариант откроет следующую сцену?','Which option leads to the next scene?'),
     no(first,t('Этот вариант выбрала только Аня. У другой группы два голоса.','Only Anna picked that option. The other group has two votes.')),
     yes(second,t('Двое выбрали один путь. Вся группа пойдёт с ними.','Two players picked the same path. Everyone follows it.')))
 }
 if(details.party){
   const relay=details.party==='relay',improv=details.party==='improv'
   const privacy=step=>ask(step,clues(t(['Один телефон','Ход Оли'],['One phone','Olga’s turn']),t(['Экран к Оле','Слово открыто'],['Facing Olga','Word revealed']),
     t('Оля объясняет, Лев угадывает. Телефон пока у Льва.','Olga gives clues, Leo guesses. Leo has the phone.'),
     t('Только Оля видит задание. Лев может угадывать.','Only Olga can see the prompt. Leo can guess.')),
     t('Кто нажмёт «Показать слово»?','Who should tap “Show word”?'),
     no(t('Лев','Leo'),t('Лев увидит ответ до первой подсказки. Передайте телефон с закрытой карточкой.','Leo would see the answer. Pass the phone with the card still hidden.')),
     yes(t('Оля','Olga'),t('Оля повернёт экран к себе и прочтёт задание про себя.','Olga can turn the screen toward herself and read silently.')))
   if(relay)return [
     ask(2,clues(t(['Жираф'],['Giraffe']),t(['Длинная шея','Пятна','Жираф'],['Long neck','Spots','Giraffe']),
       t('На карточке животное. Вы можете описать его вслух.','Your card shows an animal. Describe it aloud.'),
       t('Команда называет жирафа. Можно засчитать ответ.','Your team guesses giraffe. Mark it correct.')),
       t('Какая подсказка разрешена?','Which clue is allowed?'),
       no(t('Детёныш жирафа','Baby giraffe'),t('Слышен тот же корень. Попробуйте описать внешность.','That uses the answer. Try describing its appearance.')),
       yes(t('Длинная шея и пятна','Long neck and spots'),t('Оба признака можно назвать, не произнося само слово.','Both features give clues without saying the word.')),
       no(t('Показать шею','Point at your neck'),t('Жесты запрещены. Скажите, чем эта шея необычна.','Gestures are forbidden. Say what makes the neck unusual.'))),
     privacy(3),
     ask(pages.length,scene('coins',['+3','−1','+3'],['3','2','5'],
       t('Начали с нуля. На «Высшем пилотаже» угадали, спасовали, угадали.','Start from zero on Expert. Correct, pass, correct.'),
       t('3 − 1 + 3 = 5. Пас прервал серию.','3 − 1 + 3 = 5. The pass broke the streak.')),
       t('Сколько очков у команды?','What is the team score?'),
       no('6',t('Два ответа принесли 6, но за пас вычли одно очко.','Two correct answers earn 6, but the pass costs a point.')),
       no('7',t('Бонус +2 дают только за три верных ответа. Здесь их два.','The +2 bonus requires three correct answers. You only got two.')),
       yes('5',t('По три за каждый из двух ответов и одно очко штрафа.','Three points for each correct answer, minus one for passing.')))
   ]
   if(improv){
     const track=!!details.finish,last=pages.length
     return [
       ask(2,clues(t(['4','Три подсказки','Эхо'],['4','Three hints','Echo']),t(['Горы','Голос','Повтор'],['Mountains','Voice','Repeat']),
         t('Вы уже сказали «горы» и «голос». Команда пока молчит.','You have said “mountains” and “voice”. No guesses yet.'),
         t('Три разных слова уже названы. Любое из них можно повторить.','All three hints are in play. You can repeat any of them.')),
         t('Как закончить подсказку к слову «эхо»?','How can you finish your clues for “echo”?'),
         yes(t('Сказать «повтор»','Say “repeat”'),t('Это третье слово. Оно описывает звук, который возвращается.','That is your third word. It describes the returning sound.')),
         no(t('Сказать «звук вдали»','Say “distant sound”'),t('Получится четыре разных слова. Осталось место только для одного.','That would make four distinct words. You have room for just one.')),
         no(t('Приложить руку к уху','Cup your ear'),t('В этом задании нельзя показывать жестами. Остаются слова.','This category bans gestures. Stick to words.'))),
       track?ask(last-1,path(['6','7','8','9','10'],4,t('Старт на прожекторе 6. Выпало 3, команда угадала звук.','Start on spotlight 6. Roll 3 and the team guesses the sound.'),
         t('Прожектор удвоил два шага. Фишка дошла до 10.','The spotlight doubled two steps. Your piece reaches 10.')),
         t('На какой клетке вы окажетесь?','Which space do you reach?'),
         no('8',t('Таков обычный ход. На прожекторе два шага удваиваются.','That is an ordinary move. A spotlight doubles it.')),
         no('9',t('Тройка выбрала «Шумовую студию». Длина хода зависит от клетки.','The 3 selects the sound category. Your starting space affects distance.')),
         yes('10',t('От клетки 6 отсчитайте четыре шага. На следующем ходу доступен переброс.','Count four spaces from 6. A reroll is available on your next regular turn.')))
       :privacy(3),
       ask(last,track?path(['7','8','9','10'],3,t('Вы на 7. Команда угадала новое задание на бис.','You are on 7. The team got the encore right.'),
         t('Ещё три шага. Вы на клетке 10.','Three more spaces take you to 10.')):
         scene('coins',['7','+3'],['7','+3','= 10'],t('У команды 7 очков. На бис ответили верно.','Your team has 7 points and gets the encore right.'),t('Теперь у вас 10 очков.','You now have 10 points.')),
         track?t('Где окажется фишка?','Where does your piece land?'):t('Каким станет счёт?','What is the new score?'),
         no('9',t('Два дают за обычное задание. На бис награда больше.','Two is the regular reward. An encore pays more.')),
         yes('10',t('За верный ответ на бис прибавляем 3 к семи.','A correct encore adds 3 to your 7.')),
         no('6',t('Единицу отнимают только за промах на бис.','You only lose one for missing the encore.')))
     ]
   }
   if(!details.seconds)next('users',t('Передайте ход','Pass the turn'),
     t('Договоритесь, кто подаёт подсказки следующим. Передайте телефон, когда прежнее слово скрыто.','Decide who gives the next clues. Pass the phone once the old word is hidden.'),
     t('Проверьте имя следующего игрока.','Check the next player’s name.'))
   const clock=details.seconds
   return [privacy(1),clock?
     ask(2,clues([clock+' '+t('с','s'),t('Карточка','Prompt')],t(['Таймер идёт','Подсказка'],['Clock started','Clue']),
       t('Команда готова. Вы ещё читаете длинное задание.','The team is ready. You are still reading a long prompt.'),
       t('Вся попытка достаётся команде.','The team gets the full turn.')),
       t('Когда нажать «Начать таймер»?','When should you tap “Start timer”?'),
       no(t('Сейчас','Right now'),t('Часть времени уйдёт на чтение.','Reading would use up part of the turn.')),
       yes(t('Когда дочитаю','When I finish reading'),t('Дочитайте и запустите отсчёт перед первой подсказкой.','Finish reading and start the clock before the first clue.')))
    :ask(2,scene('people',t(['Лев','Маша'],['Leo','Mia']),t(['Угадывает','Объясняет'],['Guessing','Clue giver']),
       t('Лев закончил. Теперь ход второго игрока.','Leo finished. The second player is up.'),
       t('Телефон у следующего игрока.','The next player has the phone.')),
       t('Кому передать телефон?','Who gets the phone?'),
       yes(t('Маше','Mia'),t('Она объясняет следующую карточку.','She gives the next clue.')),
       no(t('Оставить Льву','Keep it with Leo'),t('Лев уже сходил и увидит чужое задание.','Leo has finished and would see the next prompt.')))]
 }
 if(kind==='market')return [
   ask(2,scene('coins',['+5','−3'],['5','−3','= 2'],
     t('Первая продажа. Карта сокровищ у фонтана.','First sale. Treasure map at the fountain.'),
     t('Две монеты остаются у вас.','You keep two coins.')),
     t('Сколько монет вы заработали?','How many coins did you earn?'),
     no('5',t('Это цена карты. За место у фонтана нужно отдать 3.','That is the sale price. Rent at the fountain costs 3.')),
     yes('2',t('Из пяти монет вы отдали три за место.','Five coins for the map, less three for the stall.')),
     no('8',t('Минус на карте прилавка означает, что аренду надо вычесть.','The minus sign on the stall card means subtract the rent.'))),
   ask(3,scene('coins',['8','−1'],['8','+3','−1','= 10'],
     t('В кошельке 8 монет. Место у моста стоит 1.','You have 8 coins. The bridge stall costs 1.'),
     t('8 + 3 − 1 = 10. Штрафа нет.','8 + 3 − 1 = 10. No penalty.')),
     t('Что продать, чтобы оставить себе больше?','Which sale leaves you with the most?'),
     no(t('Ключ +2','Key +2'),t('Останется 9 монет. Можно заработать ещё одну без штрафа.','You keep 9 coins. You could earn one more without a penalty.')),
     no(t('Жемчуг +6','Pearl +6'),t('После аренды останется 13. Сбор в 5 монет оставит только 8.','You have 13 after rent. The fee of 5 leaves just 8.')),
     yes(t('Камень +3','Stone +3'),t('После продажи у вас 11, но аренда вернёт счёт к десяти до проверки.','The sale takes you to 11, but rent brings you to 10 before the check.')))
 ]
 if(kind==='council')return [
   ask(2,clues(t(['След на ткани','«Я видел!»'],['Fabric mark','“I saw it!”']),t(['Где?','На рукаве','Ищем след'],['Where?','On a sleeve','Check the mark']),
     t('Допустим, гость видел след на одежде. Остальные его не заметили.','Suppose a guest saw a mark on someone’s clothes. Nobody else noticed it.'),
     t('Гость вспомнил рукав. Теперь можно сверить рассказы.','The guest recalls a sleeve. Now you can compare accounts.')),
     t('Какой вопрос даст проверяемую деталь?','Which question gets a detail you can check?'),
     yes(t('Где был след?','Where was it?'),t('Спросите другого гостя о той же детали, не подсказывая ответ.','Ask another guest about the same detail without suggesting the answer.')),
     no(t('Вам можно верить?','Can I trust you?'),t('И свидетель, и блефующий могут сказать «да». Про след вы ничего не узнаете.','Both a witness and a bluffer can say yes. You learn nothing about the mark.'))),
   ask(3,scene('people',t(['Аня','Лев','Мира'],['Anna','Leo','Mira']),t(['Чёрное','Белое','Белое'],['Black','White','White']),
     t('Учебный подсчёт. Аня выбрала гостя в чёрном, Лев и Мира — в белом.','Practice tally. Anna picked black, Leo and Mira picked white.'),
     t('Два голоса против одного. Выбран гость в белом.','Two votes to one. The guest in white is selected.')),
     t('Кого выберет совет при таком голосовании?','Who does this vote select?'),
     no(t('Гостя в чёрном','Guest in black'),t('За этого гостя проголосовала только Аня.','Only Anna voted for that guest.')),
     yes(t('Гостя в белом','Guest in white'),t('У этого гостя больше голосов. Сумеет ли совет найти ключ, зависит от роли гостя.','That guest has the most votes. Their role determines whether the council finds the key.')))
 ]
 if(kind==='spire')return [
   ask(2,path(['1','2','3','6','9'],2,t('Смелость высокая. Идите по верхнему ряду от клетки 1.','You have high Courage. Follow the top row from space 1.'),
     t('Два шага вправо. Вы на балконе.','Two steps right take you to the balcony.')),
     t('Где остановиться ради двух голосов за одну проверку?','Where could one check restore two voices?'),
     no('2',t('На клетке 2 вы отдохнёте и повысите мастерство.','Space 2 lets you rest and improve Craft.')),
     yes('3',t('На балконе пригодится смелость. Удачный бросок вернёт сразу два голоса.','The balcony tests Courage. A successful roll restores both voices.')),
     no('6',t('До клетки 6 три шага, а сейчас доступны только два.','Space 6 is three steps away. You only have two.'))),
   check(3,t('Балкон · Смелость 5','Balcony · Courage 5'),17,5,t('Дуэт! Колокол снова звучит.','A duet! The bell rings again.'))
 ]
 if(kind==='vault'||kind==='whale'){
   const whale=kind==='whale'
   const stat=whale?t('Курс','Navigation'):t('Воля','Resolve')
   return [
     ask(2,clues([stat+' 1',t('1 заряд','1 use')],[stat+' 1',whale?'+3':'+4',stat+(whale?' 4':' 5')],
       whale?t('Осталось провести Лиру между льдин. Нужен бонус к курсу.','Guide Lyra through the ice. You need a Navigation bonus.'):
         t('Чтобы потребовать всю чашу, нужна воля. Как усилить её перед броском?','Claiming the whole bowl tests Resolve. Give it a boost before rolling.'),
       whale?t('Курс вырос с 1 до 4.','Navigation rose from 1 to 4.'):t('Воля выросла с 1 до 5.','Resolve rose from 1 to 5.')),
       t('На что потратить заряд?','Which ability should you use?'),
       no(whale?t('Верный тон','Perfect pitch'):t('Песнь прибоя','Song of the surf'),
         whale?t('Эта способность усиливает слух. Слух помогает петь, а сейчас вы прокладываете курс.','That boosts Ear for singing. You are navigating now.'):
           t('Она усиливает чутьё. К проверке воли этот бонус не прибавится.','That boosts Instinct. It will not count toward Resolve.')),
       yes(whale?t('Звёздный атлас','Star atlas'):t('Стальной дух','Iron spirit'),
         whale?t('Атлас даёт +3 именно к курсу.','The atlas adds 3 to Navigation.'):t('Стальной дух прибавит 4 к воле.','Iron spirit adds 4 to Resolve.'))),
     whale?check(3,t('Ледяная арка · Курс 4','Ice arch · Navigation 4'),10,4,t('Лира прошла под аркой!','Lyra cleared the arch!')):
       check(3,t('Риф · Ловкость 3','Reef · Agility 3'),15,3,t('У команды ключ и жемчужина.','The party gets a key and a pearl.'))
   ]
 }
 if(named('Маяк подо льдом','The Icebound Beacon'))return [
   ask(2,path(['1','2','3','6','9'],2,t('Вы на льдине 1. Два шага вдоль верхнего ряда вправо.','Start on ice floe 1. Move two spaces right along the top row.'),
     t('Путь через 2 к 3 занял оба шага.','Going through 2 to 3 used both steps.')),
     t('На какую льдину нажать, чтобы пройти оба шага?','Which floe should you tap to use both steps?'),
     no('2',t('Это соседняя льдина. Нажав на неё, вы остановитесь после одного шага.','That is the next floe. Tapping it ends movement after one step.')),
     yes('3',t('Выберите сразу конечную клетку. Промежуточную нажимать не нужно.','Tap the destination directly. Skip the intermediate space.')),
     no('6',t('После двух шагов вправо пришлось бы сделать ещё шаг вниз.','That takes another step down after the two to the right.'))),
   check(3,t('Кабель +2 и отражатель +2','Cable +2 and reflector +2'),7,4,t('Вспышка! Команда подала один сигнал.','Flash! The crew sent one signal.'),6)
 ]
 if(named('Часы на пристани','The Pier Clock')){
   const step=next('users',t('С кем побежим?','Who runs with us?'),
     t('Попробуйте тот же выбор втроём. Каждый голосует у себя.\nКогда все выберут путь, группа пойдёт туда, куда решило большинство.','Try the same decision with three players. Everyone casts a vote.\nOnce everyone votes, the group follows the majority.'),
     t('В одиночной игре достаточно вашего голоса.','Playing solo? Your vote is enough.'))
   return [
     ask(2,scene('dice',['6','1'],['6','1','= 7'],t('Вы побежали. На кубиках шестёрка и единица.','You run. The two dice show a six and a one.'),
       t('До восьми не хватило одного очка.','One short of eight.')),
       t('Успеете на паром?','Do you catch the ferry?'),
       no(t('Да','Yes'),t('Даже шестёрка не гарантирует успеха. Важна сумма на обоих кубиках.','Even a six is not enough on its own. Add both dice.')),
       yes(t('Нет','No'),t('6 + 1 = 7. Чтобы успеть, на втором кубике нужна хотя бы двойка.','6 + 1 = 7. The second die needed to show at least 2.'))),
     vote(step,t('Бежать','Run'),t('Ждать','Wait'))
   ]
 }
 if(named('Почта северного ветра','North Wind Mail')){
   const step=next('book',t('Куда ведёт лестница?','Where do the stairs lead?'),
     t('Вы поднялись по лестнице из дождя. На последней ступеньке вас ждёт девочка.\nМожно вручить ей письмо или рискнуть и прыгнуть выше.','You climbed the rain stairs. A girl is waiting on the last step.\nHand her the letter or risk jumping higher.'),
     t('В журнале можно проверить, какой путь вы выбрали.','Look at the journal to recall your route.'))
   return [
     ask(2,dice(4,0,t('Вы прошли мимо мельницы. На кубике 4.','You skipped the mill. You rolled a 4.'),t('4 + 0 = 4. Прыжок вышел коротким.','4 + 0 = 4. Your jump falls short.')),
       t('Долетите до облака?','Will you reach the cloud?'),
       yes(t('Нет','No'),t('Без ветра нужно выбросить хотя бы 5.','Without the wind, you must roll at least 5.')),
       no(t('Да','Yes'),t('Бонус +2 появляется, только если запустить мельницу.','Only starting the mill grants the +2 bonus.'))),
     ask(step,clues(t(['Лестница','Девочка'],['Staircase','Girl']),t(['Конверт','Вручён'],['Envelope','Delivered']),
       t('Вы на ступеньке и хотите доставить письмо без броска.','On the stairs, you want to deliver the letter without rolling.'),
       t('Письмо у девочки. Можно узнать финал.','The girl has the letter. Read the ending.')),
       t('Как поступить?','What do you do?'),
       no(t('Прыгнуть','Jump'),t('Прыжок запускает проверку. Результат зависит от кубика.','Jumping starts a check. The outcome depends on the die.')),
       yes(t('Вручить письмо','Hand it over'),t('Для передачи конверта проверка не нужна.','Handing over the envelope requires no check.')))
   ]
 }
 // Editor templates and imported games use the guide's page order.
 // All branches below are illustrative and do not read user-supplied nodes.
 if(named('Семь узлов','Seven Knots')&&details.cards){
   const step=next('flag',t('Где остановиться?','Where should you stop?'),
     t('За три круга наберите как можно больше очков. Если сумма больше семи, счёт сразу упадёт до нуля.','Get as close to seven as you can in three rounds. Exceed seven and your score resets to zero.'),
     t('Проверьте сумму до розыгрыша карты.','Check your total before playing.'))
   return [
     ask(2,scene('coins',['2','+3'],['2','+3','= 5'],t('У вас 2 очка. Вы сыграли «Косу» за 3.','You have 2 points and play a Braid worth 3.'),
       t('Сумма выросла до пяти.','Your total rises to five.')),
       t('Каким станет счёт?','What is your new score?'),
       no('3',t('Это стоимость карты. Прибавьте её к первым двум очкам.','That is the card value. Add your two starting points.')),
       yes('5',t('2 + 3 = 5. Можно заработать ещё два очка.','2 + 3 = 5. You can still add two points.'))),
     ask(step,scene('coins',['5','+?'],['5','+2','= 7'],t('Последний ход. У вас 5 очков.','Last turn. You have 5 points.'),
       t('Ровно семь. Перебора нет.','Exactly seven. No reset.')),
       t('Какой картой получить лучший результат?','Which card gives the best score?'),
       yes(t('Бант +2','Bow +2'),t('Семь очков остаются у вас.','You keep all seven points.')),
       no(t('Коса +3','Braid +3'),t('Восемь больше семи. Вы потеряете все очки.','Eight exceeds seven. You lose all your points.')))
   ]
 }
 if(named('По крышам','Over the Rooftops')&&details.board&&details.roll)return [
   ask(2,path(['1','2','3','4','5'],3,t('Доступен длинный прыжок до трёх шагов вправо.','You can make a long jump up to three spaces to the right.'),
     t('Перепрыгнули с первой крыши на четвёртую.','You jumped from roof 1 to roof 4.')),
     t('До какой крыши можно добраться дальше всего?','Which is the furthest reachable roof?'),
     no('3',t('Это только два шага. Можно ещё один.','That takes two steps. You have one more.')),
     yes('4',t('Три шага от крыши 1 приводят на крышу 4.','Three steps from roof 1 take you to roof 4.')),
     no('5',t('Крыша 5 в четырёх шагах.','Roof 5 is four steps away.'))),
   ask(3,scene('dice',['4'],['4','< 5'],t('Для длинного прыжка нужно 5 или 6.','You need 5 or 6 for a long jump.'),
     t('Четвёрки хватит только на обычный прыжок.','A 4 allows a regular jump.')),
     t('Сколько шагов доступно на четвёрке?','How far can you move on a 4?'),
     yes(t('До двух','Up to two'),t('В обычном прыжке можно выбрать один или два шага.','A regular jump allows one or two steps.')),
     no(t('До трёх','Up to three'),t('Длинный прыжок откроется при броске не меньше пяти.','A long jump requires a roll of at least five.')))
 ]
 const tasks=[]
 let step=1
 if(details.vote){
   step++
   tasks.push(named('Полночный совет','Midnight Council')?vote(step,t('Открыть башню','Open tower'),t('Спрятать ключ','Hide the key')):
     vote(step,t('Мост','Bridge'),t('Лодка','Boat')))
 }
 if(details.board){
   step++
   tasks.push(ask(step,path(['1','2','3','4'],2,t('В этом примере с клетки 1 доступны только 2 и 3.','In this example, only spaces 2 and 3 are available from 1.'),
     t('Фишка на последней доступной клетке.','You reach the last available space.')),
     t('Как пройти как можно дальше по дорожке?','How do you go as far as possible along this path?'),
     yes(t('Нажать 3','Tap 3'),t('Это дальняя из подсвеченных клеток.','That is the farthest highlighted space.')),
     no(t('Нажать 4','Tap 4'),t('Эту клетку нельзя выбрать за один ход.','That space is out of reach this turn.'))))
 }
 if(details.cards){
   step++
   tasks.push(ask(step,scene('coins',['6','−2'],['6','−2','= 4'],t('В примере карта отнимает 2 из ваших 6 очков.','This sample card costs 2 of your 6 points.'),
     t('После расхода осталось четыре очка.','You have four points left.')),
     t('Сколько останется после хода?','What will you have left?'),
     no('8',t('Восемь получилось бы с прибавкой +2. Здесь стоит минус.','Eight would require +2. This card shows a minus.')),
     yes('4',t('6 − 2 = 4. Проверьте знак на карте перед выбором.','6 − 2 = 4. Check the sign before picking a card.'))))
 }
 if(details.roll){
   step++
   tasks.push(check(step,t('Пробный бросок','Practice roll'),9,4,t('Цель достигнута. Можно продолжать.','Target met. You can continue.')))
 }
 if(!tasks.length)tasks.push(
   ask(2,clues(t(['Сцена','Письмо'],['Scene','Letter']),t(['Выбор','Письмо открыто'],['Choice','Letter opened']),
     t('Представьте, что в сцене вы нашли письмо.','Imagine finding a letter in a scene.'),
     t('Видно, что лежало внутри.','The contents are revealed.')),
     t('Как прочитать письмо?','How do you read it?'),
     no(t('Открыть журнал','Open the journal'),t('Журнал хранит прошлые события. Нужно выбрать действие в сцене.','The journal shows past events. Choose an action in the scene.')),
     yes(t('Открыть письмо','Open the letter'),t('Кнопка под текстом продолжит историю.','The button below the text continues the story.'))))
 if(tasks.length<2){
   const note=next('book',t('Кто увидит заметку?','Who can see your note?'),
     t('Найдите «Журнал партии» и введите текст в поле «Новая запись».\nПеред нажатием «Записать» проверьте, кому вы хотите показать заметку.','Find “Game journal” and type into “New entry”.\nBefore you tap “Add note”, check who should see it.'),
     t('Если вы делите телефон, закройте личные записи перед передачей.','If you share a phone, hide your private notes before handing it over.'))
   tasks.push(ask(note,clues(t(['Подсказка','Моя версия'],['Clue','My theory']),t(['Запись','Только мне'],['Note','Only me']),
     t('Вы записываете догадку, которую хотите проверить сами.','You want to check a hunch before sharing it.'),
     t('Запись видна только вашему игроку.','Only your player can see the note.')),
     t('Что сделать с флажком «Только мне»?','What should you do with “Only me”?'),
     yes(t('Оставить','Keep it checked'),t('Остальные игроки не увидят запись в своём журнале.','The note stays out of everyone else’s journal.')),
     no(t('Снять','Uncheck it'),t('Тогда текст попадёт в общий журнал.','That would put the text in the shared journal.'))))
 }
 // Keep the first two activities and, in longer tutorials, the final check.
 return tasks.length>3?[tasks[0],tasks[1],tasks.at(-1)]:tasks
}
