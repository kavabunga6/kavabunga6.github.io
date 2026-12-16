'use strict'
// A tutorial is independent of the current player, seat and hand. Use only
// the public guide metadata and the public name of the selected game.
window.LessonContent=(()=>{
 function pages(game,info={},t,title='',autoMeld=false){
  const steps=[], o=info.options||{}, kind=info.table||game
  const add=(icon,title,text,tip,example)=>steps.push({title,text,tip,icon,example})
  const named=(ru,en)=>title===ru||title===en
  const move=(tip=t('В списке только те клетки, до которых вы можете дойти.','Only reachable spaces appear in the list.'),example=t(['Выберите клетку в списке','Нажмите «Перейти»','Фишка на выбранной клетке'],['Select a space in the list','Tap “Move”','Your piece moves there']))=>add('grid',t('Куда можно дойти?','Which spaces can I reach?'),
   t('Выберите конечную клетку из подсвеченных. Начальную клетку за шаг не считайте.\nМожно нажать на поле или выбрать номер из списка и нажать «Перейти».','Choose a highlighted destination. Do not count the starting space as a step.\nTap the board or pick a number from the list and tap “Move”.'),tip,example)
  const check=()=>add('dice',t('Хватит ли очков?','Is the roll high enough?'),
   t('Символ ≥ означает «не меньше». Чтобы узнать, сколько нужно выбросить, вычтите бонус из числа после ≥.\nНажмите «Бросить кубики». Игра сама прибавит бонус к броску.','The ≥ sign means “at least”. Subtract your bonus from the number after ≥ to find the lowest roll you need.\nTap “Roll dice”. The game adds the bonus for you.'),
   t('Если сумма равна цели, проверка пройдена.','Matching the target is enough to pass.'),
   t(['Проверьте цель','Вычтите бонус','Это минимум на кубике'],['Find the target','Subtract the bonus','That is the minimum roll']))
  switch(kind){
   case 'rummy':{
    const high=o.rummyAce!=='either',natural=o.rummyJokers==='natural',two=Number(o.rummyBuy)===2
    add('cards',t('Первый контракт','Your first contract'),
     t('В каждом из десяти раундов у всех одно задание — контракт. Выполните его, а затем избавьтесь от оставшихся карт.\nВ первом раунде нужны две тройки. Тройка — это три карты одного достоинства. Масти могут отличаться.',
       'Everyone gets the same challenge each round, called a contract. Complete it and get rid of your remaining cards.\nThe first of ten rounds calls for two sets of three. A set contains cards of one rank. Suits can differ.'),
     t('Смотрите на числа и буквы в углу карты. Каждая карта входит только в одну тройку.','Look at the numbers and letters in the corners. A card can belong to only one set.'))
    add('shuffle',t('Как проходит ход?','How does a turn work?'),
     t('Начните с одной карты. «Колода» даёт закрытую карту, «Сброс» — верхнюю открытую.\nПока контракт не готов, копите карты в руке. В конце хода выберите одну карту и нажмите «Сбросить».',
       'Start by taking one card. Choose “Stock” for a face-down card or “Discard pile” for the top face-up card.\nKeep collecting cards until the whole contract is ready. End each turn by choosing one card and tapping “Discard”.'),
     t('Карту, которую взяли из сброса, нельзя вернуть туда в тот же ход.','You can’t immediately discard the card you took from the discard pile.'))
    add('cards',t('Соберите ряд','Build a run'),
     t('Во втором раунде нужны тройка и ряд из четырёх карт. В ряду карты одной масти идут подряд. ',
       'Round two needs a set of three and a run of four. A run uses consecutive ranks of one suit. ')+
     (high?t('Туз идёт только после короля.','Aces go after kings only.'):t('Туз можно поставить перед двойкой или после короля. Переход K–A–2 запрещён.','An ace may go before a two or after a king. K–A–2 is never allowed.'))+
     (natural?t('\nНа этом столе джокеры не заменяют карты.','\nJokers can’t stand in for cards at this table.'):t('\nВ каждой тройке или ряду джокер может заменить одну карту.','\nOne joker per set or run can stand in for a missing card.')),
     t('Посмотрите и на масть, и на пропущенное число.','Check both the suit and the missing number.'))
    add('plus',t('Зачем покупать сброс?','Why buy a discard?'),
     t('Если игрок выбирает колоду, остальные по очереди могут купить верхнюю карту сброса. ',
       'When a player chooses the stock, others may buy the top discard in turn. ')+
     (two?t('Вместе с ней вы получите две карты из колоды.','It comes with two extra stock cards.'):t('Вместе с ней вы получите карту из колоды.','It comes with one extra stock card.'))+
     t('\nВдвоём покупайте в свой ход. Обычный добор тоже ваш.\nСвой сброс покупать нельзя. До выкладки контракта можно купить до трёх раз за раунд, в десятом — до пяти.',
       '\nWith two players, buy on your turn and get your regular draw too.\nYou can’t buy your own discard. Buy only before laying down your contract, up to three times per round or five in the tenth.'),
     t('В раунде 8 нужны 14 карт и ещё одна для сброса. При раздаче дают 11. Одного обычного добора не хватит.','In round 8 you need 14 cards plus a discard. You start with 11. An ordinary draw won’t be enough.'))
    add('check',t('Выложите контракт','Lay down your contract'),
     t('После добора выберите карты контракта или нажмите «Подобрать». Проверьте размер групп и нажмите «Выложить». Контракт выкладывают целиком.\nТеперь можно добавить карту к своей или чужой комбинации. Выберите карту и нажмите на подсвеченную группу.',
       'After drawing, select the exact cards for the whole contract or tap “Auto-select”. Tap “Lay down” to play them together.\nYou can now add cards to anyone’s sets and runs. Select a card, then tap the group.'),
     t('Ряд можно продлить с любого конца. Обязательно оставьте одну карту для сброса.','A run can grow at either end. Always save one card to discard.'))
    add('flag',t('Как победить?','How do you win?'),
     t('Сбросьте последнюю карту, чтобы выиграть раунд и получить ноль. Остальные получают штраф за карты в руке.\nКарты 2–9 стоят по номиналу, от десятки до короля — по 10, туз — 11, джокер — 15.',
       'Discard your last card to win the round and score zero. Everyone else scores penalties for cards still in hand.\nCards 2–9 cost face value, tens through kings cost 10 each, aces 11 and jokers 15.'),
     t('После десяти раундов выигрывает тот, у кого меньше всего очков.','The lowest total after ten rounds wins.'))
    break
   }
   case 'town':case 'mafia':{
    const mafia=kind==='mafia', observatory=named('Ночь в обсерватории','Night at the Observatory')
    const custom=kind==='town'&&title&&!observatory&&!named('Город теней','City of Shadows')
    const mission=mafia?t('Мирным нужно вывести из игры всю мафию. При равенстве сил мафия побеждает.','The town must vote out all the Mafia. The Mafia wins when the sides are even.'):
     observatory?t('Наблюдатели ищут фальсификаторов. При равенстве сил фальсификаторы побеждают.','Observers must vote out the forgers. The forgers win when the sides are even.'):
     custom?t('Найдите всех из тайной команды. Если обе стороны сравняются по числу игроков, тайная команда победит.','Find the entire hidden team. It wins once both sides have the same number of players.'):
     t('Жителям нужно вывести из игры всех Теней. При равенстве сил Тени побеждают.','The town must vote out all the Shadows. The Shadows win when the sides are even.')
    add('lock',t('За кого вы играете?','Which side are you on?'),
     t('На своём устройстве вы сразу увидите роль и задание.\nЕсли передаёте устройство, откройте «Моя роль и подсказки», когда экран видите только вы. Затем сверните панель.','On your own device, your role and task appear automatically.\nIf you share a device, open “My role and clues” in private. Close it before passing the device on.'),
     mission)
    if(!custom)add('shield',o.firstNight==='peaceful'?t('Как работает защита со второй ночи?','Protection from night two'):t('Как работает защита?','How does protection work?'),
     mafia?t('Мафия и Доктор тайно выбирают по одному игроку. Чтобы спасти цель мафии, Доктор должен выбрать того же человека.\nКомиссар проверяет, кто связан с мафией.','The Mafia and the Doctor each pick one player in secret. To save the target, the Doctor must pick the same person.\nThe Detective checks for Mafia ties.'):
     observatory?t('Фальсификаторы выбирают, кого отстранить. Дежурный может спасти этого игрока, если назовёт то же имя.\nЭксперт проверяет, кто подделывает результаты.','Forgers pick a player to remove. The Duty officer can save that player by picking the same name.\nThe Expert checks for forgery.'):
      t('Тени выбирают, кто выбудет к утру. Хранитель может спасти этого игрока, если выберет то же имя.\nСыщик проверяет, на чьей стороне один из игроков.','The Shadows choose who leaves at dawn. The Guardian can save that player by picking the same name.\nThe Detective checks one player’s allegiance.'),
     o.doctorRepeat==='no'?t('Нельзя защищать одного игрока две ночи подряд.','You cannot protect the same player two nights in a row.'):
      t('Результат проверки видит только тот, кто её провёл.','Only the investigator sees the result of a check.'),
     [mafia?t('Мафия выбрала Сашу','The Mafia picks Alex'):observatory?t('Фальсификаторы выбрали Сашу','The forgers pick Alex'):t('Тени выбрали Сашу','The Shadows pick Alex'),
      mafia?t('Доктор защитил Игоря','The Doctor protects Igor'):observatory?t('Дежурный защитил Игоря','The Duty officer protects Igor'):t('Хранитель защитил Игоря','The Guardian protects Igor'),
      t('Саша остался без защиты','Alex had no protection')])
    add('moon',o.firstNight==='peaceful'?t('Как провести мирную ночь?','Your first peaceful night'):t('Как сделать ночной ход?','Make your night move'),
     o.firstNight==='peaceful'?t('В первую ночь никто не выбывает. Если ваша роль даёт проверку, нажмите на имя игрока, чтобы узнать его сторону.\nОстальные подтверждают, что прочитали роль.','Everyone survives the first night. The investigator taps a name to check that player’s side.\nEveryone else confirms they have read their role.'):
      t('Если под вопросом есть имена, нажмите на одно из них.\nЕсли ваша роль ночью отдыхает, нажмите «Уснуть до утра».','If names appear below the question, tap one of them.\nIf your role sleeps at night, tap “Rest until dawn”.'),
     o.nightVote==='unanimous'&&o.firstNight!=='peaceful'?t('Тайная команда должна договориться об одной цели. Первый голос не даёт преимущества.','The hidden team must agree on one target. Voting first gives no advantage.'):
      t('Счётчик «Готовы» показывает, сколько игроков уже ответили и сколько всего должны ответить.','The “Ready” counter shows how many players have responded and how many need to act in total.'),
     o.firstNight==='peaceful'?t(['Готовы 3 из 4','Подтвердите готовность','Все готовы · Наступает утро'],['3 of 4 ready','Confirm you are ready','Everyone is ready · Day breaks']):
     o.nightVote==='unanimous'?t(['Один выбрал Веру','Второй выбрал Игоря','Цели не совпали'],['One picks Vera','The other picks Igor','No agreement']):
      t(['Готовы 4 из 5','Пятый игрок сделал ход','Все готовы · Наступает утро'],['4 of 5 ready','The fifth player acts','Everyone is ready · Day breaks']))
    add('sun',t('Как найти подозреваемого?','Who looks suspicious?'),
     t('Утром прочитайте, что случилось за ночь. Спросите, кто кого подозревает и почему.\nЕсли игрок резко сменил мнение, попросите объяснить, что он узнал.','Read the morning report. Ask who seems suspicious and why.\nIf a player changes their story, ask what they learned.'),
     t('Смена мнения сама по себе ничего не доказывает. Сравните ответы перед голосованием.','Changing your mind is not proof of guilt. Compare answers before you vote.'),
     t(['Дима доверял Лене','Теперь предлагает её выгнать','Спросите, что изменилось'],['Dan trusted Lena','Now he wants her out','Ask what changed']))
    add('users',t('Как считают голоса?','How are votes counted?'),
     t('Нажмите на имя подозреваемого. Ваш голос останется в тайне. Выбывает тот, кто набрал больше всех голосов.\nДаже если вы выбыли, вы можете победить вместе со своей командой.','Tap a suspect’s name. Your ballot is secret. The player with the most votes leaves.\nEven if you are out, you can still win with your team.'),
     o.tie==='again'?t('Если лидеров несколько, они попадут во второй тур. При повторной ничьей все остаются в игре.','Tied leaders go to a runoff. A second tie keeps everyone in the game.'):
      t('Выбыли? Наблюдайте за игрой и храните чужие роли в тайне.','If you are out, watch the game and keep roles secret.'),
     o.tie==='again'?t(['Вера и Игорь · По 2 голоса','Саша · 1 голос','Второй тур для лидеров'],['Vera and Igor · 2 votes each','Alex · 1 vote','Tied leaders go to a runoff']):
      t(['Вера · 1 голос','Саша · 2 голоса','Игорь · 3 голоса'],['Vera · 1 vote','Alex · 2 votes','Igor · 3 votes']))
    break
   }
   case 'thousand':{
    const goal=o.target===501?500:1000, bid=100+(o.bidStep??5)
    add('cards',t('Сколько стоят карты?','What are cards worth?'),
     t('Играют трое. Цель — набрать '+goal+' очков за несколько сдач. Ведущий нажимает «Начать».\nКаждый кладёт по карте. Эти три карты — взятка. Кто её забрал, получает очки за все три.',
       'Three players race to '+goal+' points over several deals. The host taps “Start”.\nEach player plays one card. Those three cards make a trick. The winner scores all three.'),
     t('Слева направо — от старшей к младшей. Десятка бьёт короля. Во всей колоде 120 очков.',
       'Strongest to weakest. A ten beats a king. The whole deck is worth 120 points.'))
    add('crown',t('Как оценить свои карты?','How strong is your hand?'),
     t('Сначала найдите карту, которая возьмёт взятку. Козыря пока нет. Если начать с туза треф, его никто не побьёт.\nТеперь поищите короля и даму одной масти. У вас есть такая пара в червах. Это марьяж.',
       'Here are your seven cards. Lead the ace of clubs on the first trick. Nothing can beat it yet, so you get at least 11 points.\nKeep the king and queen of hearts together. A king and queen of the same suit form a marriage.'),
     t('Сохраните пару до своего хода. Чтобы получить 100 очков, марьяж нужно объявить.',
       'Declare the heart marriage to earn 100 more. Just holding the pair scores nothing.'))
    const cap=o.bidCap===2?t('Предел ставки — 120 плюс бонусы за марьяжи в руке.','The limit is 120 plus your marriage bonuses.'):
     o.bidCap===0?'':t('Без марьяжа нельзя ставить больше 120.','You need a marriage to bid above 120.')
    add('plus',t('Ставить или пасовать?','Bid or pass?'),
     t('Ставка — сколько очков вы обещаете набрать за сдачу. Торги начинаются со 100.\nПрибавьте '+(o.bidStep??5)+' и нажмите «Ставлю». С этой рукой '+bid+' очков вам по силам.\nНет ни туза, ни пары? «Пас» завершит для вас торги. Сама игра продолжится.',
       'A bid promises a score for this deal. Bidding starts at 100 in steps of '+(o.bidStep??5)+'.\nWith this ace and pair, try '+bid+'. With no likely tricks or pairs, tap “Pass”. You still play the deal.'),
     (o.golden?t('Пример для четвёртой сдачи. В первых трёх заказ 120 без торгов, очки удваиваются. ','Skip bidding in the first three deals. The contract is 120 and scores double. '):'')+
     (cap||t('Лимита ставки нет. Если сомневаетесь, не повышайте ставку.','There is no bid limit. If in doubt, avoid raising.')))
    add('users',t('Как забрать прикуп?','Who takes the kitty?'),
     t('После двух пасов победитель торгов нажимает «Забрать прикуп». К семи картам добавятся три со стола.\nОтдайте каждому по девятке. За них дают ноль, а туз и марьяж останутся у вас. Теперь у всех по восемь карт.',
       'After two passes the high bidder taps “Take kitty”. The three cards from the table join your seven.\nGive each opponent one card. Here you can give away the two nines. Everyone ends up with eight cards.'),
     t('Нажмите «Заказать» на '+bid+'. Это ваша цель на сдачу. Её можно повысить, если прикуп удачный.',
       'Keep '+bid+' and tap “Confirm”. This is your contract. You may raise it if the kitty helped.'))
    add('cards',t('Кто заберёт взятку?','Who wins the trick?'),
     t('Вы выиграли торги и ходите с A♣. Соперники кладут 10♣ и 9♣. Туз старше, поэтому все три карты ваши. Следующий ход тоже ваш.',
       'You won the bidding and lead A♣. Your opponents play 10♣ and 9♣. Your ace is highest, so you take all three cards and lead again.'),
     t('Отвечайте в масть первой карты. Нет такой масти? Кладите козырь, а если и его нет — любую карту.',
       'Follow the first card’s suit. If you cannot, play a trump. With neither, play any card.')+
     (o.mustBeat?t(' Если можете побить, обязаны это сделать.',' You must beat the best card if possible.'):''))
    add('flag',t('Как объявить марьяж?','How do you declare a marriage?'),
     (o.firstMeld?t('Можно объявить и с первого хода. ','You can declare on the first lead. '):t('Свою первую взятку вы уже взяли. ','You have already won a trick. '))+
     (autoMeld?t('У вас включено автообъявление. Просто зайдите с Q♥ или K♥. Кнопка в примере нужна только при ручном объявлении.','Auto-declare is on. Lead Q♥ or K♥. The button shown is only needed for a manual declaration.'):
      t('Нажмите «Объявить марьяж» и начните взятку с Q♥ или K♥.','Tap “Declare marriage” and lead Q♥ or K♥.'))+
     t('\nТеперь червы — козырь. Они бьют любую другую масть. Из нескольких козырей побеждает старший.',
       '\nHearts are now trumps. A trump beats every other suit. The highest trump wins.'),
     t('21 за взятку + 100 за пару = 121. Заказ выполнен, вам запишут +'+bid+'. За недобор списали бы '+bid+'.',
       '21 from the trick plus 100 for the pair makes 121. You score +'+bid+' for making the contract. Below '+bid+' you would lose '+bid+'.'))
    break
   }

   case 'backgammon':{
    const short=o.variant==='short'
    add('dice',short?t('Короткие нарды','Backgammon'):t('Длинные нарды','Long Narde'),
     short?t('Проведите все 15 шашек в свой дом, на пункты 1–6. Соперник идёт навстречу.\nПункт — это длинный треугольник на доске. Ходите к меньшим номерам.','Bring all 15 checkers home to points 1–6. Your opponent moves in the opposite direction.\nEach triangle is a point. Move toward lower numbers.'):
      t('Начните со стопки на пункте 24. Проведите все 15 шашек против часовой стрелки в дом, на пункты 1–6.\nПункт — это длинный треугольник на доске.','Start with the stack on point 24. Bring all 15 checkers counterclockwise to your home on points 1–6.\nEach triangle on the board is a point.'),
     t('В свой ход нажмите «Бросить кости», если числа ещё не выпали. Выберите шашку, затем пункт назначения.','On your turn, tap “Roll dice” if needed. Choose a checker and then its destination.'),
     t(['Выберите шашку','Нажмите на подсвеченный пункт','Доведите все шашки до дома'],['Pick a checker','Tap a highlighted point','Bring every checker home']))
    add('grid',short?t('Выпали 3 и 1. Как ходить?','You rolled 3 and 1. Now what?'):t('Выпали 4 и 5. Как ходить?','You rolled 4 and 5. Now what?'),
     short?t('Тройка позволяет пройти три пункта, единица — ещё один. Нажмите на шашку на 24, затем на 21.\nЕсли 20 открыт, передвиньте её ещё раз. Можно также походить другой шашкой, если она уже в пути.','A 3 moves you three points. Tap a checker on 24, then tap 21.\nIf 20 is open, move that checker again. Or use the 1 on another checker already in play.'):
      t('Начните с пятёрки. Нажмите на стопку на пункте 24, затем на пункт 19. Шашка пройдёт пять пунктов.\nТеперь нажмите на ту же шашку на 19 и передвиньте её ещё на четыре пункта, до 15.','Start with the 5. Tap the stack on point 24 and then point 19. Your checker moves five points.\nSelect the same checker on 19 and move it four more points to 15.'),
     t('Используйте обе кости, если можете. Если можно сыграть только одну из двух, выбирайте большую.','Play both dice when possible. If either die works but you can only use one, play the higher one.'),
     short?t(['На костях 3 и 1','24 → 21 · Три пункта','21 → 20 · Ещё один'],['Dice show 3 and 1','24 → 21 · Three points','21 → 20 · One more']):
      t(['На костях 4 и 5','24 → 19 · Пять пунктов','19 → 15 · Ещё четыре'],['Dice show 4 and 5','24 → 19 · Five points','19 → 15 · Four more']))
    if(short)add('undo',t('Как вернуться с бара?','How do I re-enter?'),
     t('Если вы встали на одну чужую шашку, она попадёт на бар — перегородку посередине доски.\nСвои шашки с бара возвращайте первыми. Отсчитывайте шаги от пункта 24 к меньшим номерам.','Landing on a lone opposing checker sends it to the bar in the middle.\nBring your own checkers off the bar first. Count down from point 24.'),
     t('Пункт 24 — первый шаг. Войти на пункт с двумя или более чужими шашками нельзя.','Point 24 is step one. Two or more opposing checkers block entry.'),
     t(['Одна шашка на баре','Выпало 5 · Начните с 24','Отсчитайте пять пунктов'],['One checker on the bar','Roll 5 · Start at 24','Count five points']))
    else add('shield',t('Сколько шашек брать с головы?','How many can leave the head?'),
     t('Голова — стартовая стопка на пункте 24. За ход с неё обычно берут одну шашку. Её можно передвинуть обеими костями.\nНа чужой шашке останавливаться нельзя.','The head is the starting stack on point 24. Usually one checker can leave per turn. You can move it with both dice.\nYou cannot land on an opposing checker.'),
     t('Исключение для первого броска — дубли 3–3, 4–4 и 6–6. Тогда с головы можно взять две шашки.','On your first roll only, doubles of 3, 4 or 6 let you take two checkers off the head.'),
     t(['Выпали 2 и 3','Двойка · 24 → 22','Осталось сыграть тройку'],['Roll a 2 and a 3','Use the 2 · 24 → 22','The 3 is left to play']))
    add('dice',t('Как разыграть дубль?','How do doubles work?'),
     t('Если на костях одинаковые числа, каждый результат играют дважды. При дубле 2–2 у вас четыре хода по два пункта.\nМожно двигать одну шашку или разделить ходы между несколькими.','When the dice match, play each die twice. Double twos give four moves of two points each.\nUse one checker or split the moves among several.'),
     t('Проверяйте каждую остановку. Если пункт закрыт, попробуйте передвинуть другую шашку.','Check each landing point. If one is blocked, try another checker.'),
     t(['Дубль 2–2 · Начните с 15','Первые два хода · 15 → 13 → 11','Ещё два хода по два пункта'],['Double twos · Start at 15','First two moves · 15 → 13 → 11','Two more moves of two points']))
    add('flag',t('Как снять шашку?','How do I bear off?'),
     t('Когда все шашки в доме, выберите шашку на пункте с выпавшим номером и нажмите «Снять».\nЕсли кость больше номеров всех занятых вами пунктов, снимайте самую дальнюю от выхода шашку.','Once all checkers are home, choose one on the point matching the die and tap “Bear off”.\nIf the die exceeds all your point numbers, remove the checker farthest from the exit.'),
     t('Чем больше номер пункта, тем дальше до выхода. Победит тот, кто первым снимет все 15 шашек.','Higher numbers are farther from the exit. Bear off all 15 checkers first to win.'),
     t(['Остались пункты 5 и 2','На кости 6','Снимите самую дальнюю шашку'],['Checkers left on 5 and 2','The die shows 6','Bear off the farthest checker']))
    break
   }
   case 'draughts':
    add('grid',t('Как сделать первый ход?','Make your first move'),
     t('Белые начинают. Шашка идёт вперёд по диагонали на пустую тёмную клетку.\nВ примере белые ходят с e3 на d4. На следующем шаге попробуйте взять шашку соперника.','White moves first. A checker moves one step diagonally forward to an empty dark square.\nHere White moves from e3 to d4. Try capturing a checker in the next step.'),
     t('Вы победите, если у соперника не останется шашек или ходов.','Win by leaving your opponent without checkers or legal moves.'),
     t(['Белая шашка на e3','Она переходит на d4','Теперь ход чёрных'],['White checker on e3','It moves to d4','Black moves next']))
    add('arrow',t('Как взять чужую шашку?','How do I capture a checker?'),
     t('Нажмите на белую шашку d4, затем на пустую клетку сразу за чёрной шашкой c3.','Tap the white checker on d4, then the empty square just beyond the black checker on c3.'),
     t('Если можно бить, обычный ход запрещён. Перепрыгивать через чужую шашку можно и назад.','If you can capture, you must. You may jump over an opponent backwards too.'),
     t(['Белая на d4 · Чёрная на c3','Найдите клетку за чёрной','Перепрыгните через c3'],['White on d4 · Black on c3','Find the square beyond black','Jump over c3']))
    add('arrow',t('Как продолжить серию взятий?','How do I keep jumping?'),
     t('Шашка уже прыгнула на f4. Если она может взять ещё одну шашку, продолжайте ею до конца серии.','Your checker just landed on f4. If it can capture again, keep jumping with the same checker.'),
     t('Между прыжками можно менять направление. Если есть несколько путей, выберите любой.','You can change direction between jumps. If several captures are available, choose any one.'),
     t(['Первый прыжок завершён на f4','Проверьте диагонали от f4','Продолжайте той же шашкой'],['Your first jump ends on f4','Check the diagonals from f4','Keep using the same checker']))
    add('crown',t('Чем сильна дамка?','What can a king do?'),
     t('На восьмом ряду белая шашка становится дамкой. Дамка ходит по диагонали на несколько клеток и может приземлиться за шашкой соперника.','White crowns a checker on rank eight. A king can slide several squares diagonally and land on a free square beyond a captured checker.'),
     t('Если во время серии шашка стала дамкой, продолжайте взятия по правилам дамки.','If a checker becomes a king during a capture sequence, continue jumping as a king.'),
     t(['Белая шашка на f6','Прыжок через e7','На каком ряду она окажется?'],['White checker on f6','Jump over e7','Which rank does it reach?']))
    break
   case 'durak':{
    const low=({24:9,32:7,36:6,52:2})[o.deckSize]??6
    add('cards',t('С какой карты начать?','Which card comes first?'),
     t('Когда колода опустеет, избавьтесь от всех карт. Последний с картами проиграет.\nРядом со словом «Козырь» есть значок масти. Карты с этим значком — козыри. Они помогут отбиться.','Once the deck runs out, empty your hand. The last player with cards loses.\nLook for the suit symbol next to “Trump”. Cards with this symbol are trumps. Save them for defence.'),
     o.opening==='left'?t('Начинает сосед слева от сдающего. В свой ход нажмите на любую карту. Козыри лучше приберечь.','The player left of the dealer starts. Tap any card to lead. Try to save your trumps.'):
      t('Начинает тот, у кого самый младший козырь. Для первого хода нажмите на любую карту.','Whoever holds the lowest trump leads. Tap any card to start.'),
     t(['Козырь ♦','В руке есть 9♣','Зайдите с неё, сберегите козырь'],['Diamonds ♦ are trumps','You hold 9♣','Lead it to save your trumps']))
    add('shield',t('Как отбиться?','How do I defend?'),
     t('Чтобы отбиться, сыграйте старшую карту той же масти.\nПо порядку идут числа от '+low+' до 10, затем валет J, дама Q, король K и туз A.','To defend, use a higher card of the same suit.\nRanks go from '+low+' to 10, then jack J, queen Q, king K and ace A.'),
     t('Любой козырь бьёт любую карту другой масти. На козырь нужен козырь старше.','Any trump beats a non-trump. Only a higher trump can beat a trump.'),
     t(['Соперник заходит с 9♣','Дама Q♣ старше, масть та же','Дама Q♣ бьёт 9♣'],['The lead is 9♣','Q♣ is higher in clubs','Q♣ covers 9♣']))
    add('plus',t('Что можно подкинуть?','What can I throw in?'),
     t('Чтобы подкинуть карту, найдите на столе такое же число или букву. Учитывайте и карты, которыми отбились. Масть может быть любой.\nЧтобы закончить, нажмите «Пас» или «Бито».','To throw in, match a number or letter on any card on the table, including the cards used to defend. Any suit will do.\nTap “Pass” to stop adding cards.'),
     o.throwIn==='neighbours'?t('Подкидывают только соседи отбивающегося. Первым решает тот, кто зашёл.','Only the defender’s neighbours can throw in. The player who led decides first.'):
      t('Подкидывают все, кроме отбивающегося. Первым решает тот, кто зашёл.','Anyone except the defender can throw in. The player who led decides first.'),
     t(['На столе 9♣ и Q♣','Подойдёт девятка или дама','Нет ни одной? «Пас» или «Бито»'],['9♣ and Q♣ are on the table','Any nine or queen would fit','No nines or queens? Tap “Pass”']))
    add('flag',t('Взять карты или отбиться?','Pick up or clear the table?'),
     t('Бейте старшей картой той же масти или козырем. Отбились и никто не подкинул? Карты уходят в отбой. Теперь ваш ход.\n«Взять карты» — забрать всё со стола и пропустить ход.','Use a higher card of the same suit or a trump. Covered everything and nobody added more? The cards leave play and you lead next.\nTap “Pick up” to take the cards and skip a turn.'),
     t('На козырь нужен козырь старше. Если решите взять карты, вам могут подкинуть ещё.','Only a higher trump can beat a trump. Others may still add cards after you choose to pick up.'),
     t(['Первый заход — до '+(o.firstLimit??5)+' карт','В следующих заходах до 6','У отбивающегося 3? Лимит 3'],['First bout, up to '+(o.firstLimit??5)+' with lead','Later bouts, up to 6','Defending with 3? At most 3']))
    break
   }
   case 'war':{
    const shed=o.warGoal==='shed',down=o.warTie==='down'
    add('cards',t('Откройте верхнюю карту','Flip the top card'),
     shed?t('Здесь выигрывает тот, кто первым останется без карт.\nНажмите «Открыть карту». У кого карта старше, тот кладёт обе под свою стопку.','In this game you win by running out of cards first.\nTap “Flip a card”. Whoever flips the higher card puts both under their pile.'):
      t('Соберите у себя все 36 карт.\nНажмите «Открыть карту». У кого карта старше, тот кладёт обе под свою стопку.','Try to collect all 36 cards.\nTap “Flip a card”. Whoever flips the higher card puts both under their pile.'),
     t('Масть не важна. По старшинству идут числа от 6 до 10, затем валет J, дама Q, король K и туз A.','Ignore suits. Ranks go from 6 to 10, then jack J, queen Q, king K and ace A.'),
     t(['У вас 10♥, у соперника 7♣','10 старше 7','Обе карты уходят к вам'],['Your 10♥ faces a 7♣','10 beats 7','Both go under your pile']))
    add('duplicate',t('Что значит «спор»?','What if the ranks match?'),
     down?t('Числа или буквы совпали? Обе карты остаются на столе.\nЕсли у каждого осталось хотя бы две карты, игра добавит по одной рубашкой вверх. Затем откройте ещё по карте.','Same number or letter? Both cards stay on the table.\nIf each player has at least two cards left, one from each pile goes face down. Now flip another card each.'):
      t('Числа или буквы совпали? Обе карты остаются на столе.\nНажмите «Открыть карту» ещё раз. Продолжайте, пока у кого-то не окажется старшая карта.','Same number or letter? Both cards stay on the table.\nTap “Flip a card” again. Keep going until someone flips a higher card.'),
     t('Кто откроет старшую карту, заберёт всё со стола, включая карты, с которых начался спор.','Whoever flips the higher card takes the whole pile, including the cards that started the tie.'),
     t(['9♣ и 9♦ равны',down?'Ещё две закрыты, затем J♠ и 10♣':'Следом J♠ и 10♣',down?'Валет забирает 6 карт':'Валет забирает 4 карты'],['9♣ and 9♦ tie',down?'Two face down, then J♠ and 10♣':'Next come J♠ and 10♣',down?'Jack takes all 6 cards':'Jack takes all 4 cards']))
    add('flag',t('Когда шестёрка старше?','When does a six win?'),
     t('Шестёрка бьёт туза, хотя проигрывает даже семёрке.\nКогда считаете свою стопку, помните, что одну карту вы уже выложили. Победитель забирает со стола свою карту и чужую.','A six beats an ace, even though it loses to a seven.\nWhen counting your pile, remember you already played one card. The winner gets back their own card and takes the other one too.'),
     o.endRule==='all'?t('Число раундов не ограничено. Если обе стопки опустеют одновременно или игра пойдёт по кругу, будет ничья.','No round limit. If both piles run out together or the game repeats in a loop, it is a draw.'):
      t('Лимит раундов — '+(o.limit??60)+'. После последнего спора побеждает '+(shed?'меньшая':'большая')+' стопка.','Round limit — '+(o.limit??60)+'. Resolve any last tie. The '+(shed?'smaller':'larger')+' pile wins.'),
     t(['У вас 6♠, у соперника A♥','Шестёрка бьёт туза','Обе карты ваши'],['Your 6♠ faces an A♥','Six beats ace','Both cards go to you']))
    break
   }
   case 'ochko':{
    const target=o.threshold??21,bank=o.banker==='yes',stand=target===21?19:target-1
    add('plus',t('Как считать очки?','How much is each card worth?'),
     t('Подойдите как можно ближе к '+target+'. Больше — перебор.\nКарты от 6 до 10 дают столько, сколько на них написано. Валет J даёт 2, дама Q — 3, король K — 4, туз A — 11.','Get as close to '+target+' as possible. Going over is a bust.\nCards from 6 to 10 are worth their number. Jack J adds 2, queen Q adds 3, king K adds 4 and ace A adds 11.'),
     bank?t('Все начинают с одной карты и по очереди играют против банкира.','Everyone starts with one card. Each player faces the banker in turn.'):
      t('На старте у каждого две карты. Найдите свою сумму в центре стола.','Each player starts with two cards. Find your total in the centre of the table.'),
     t(['У вас 9♥ и 10♣','9 + 10 = 19',target>19?'До цели ещё '+(target-19):target===19?'Ровно 19!':'Перебор на '+(19-target)],['You hold 9♥ and 10♣','9 + 10 = 19',target>19?(target-19)+' short of the target':target===19?'Exactly 19!':'Over by '+(19-target)]))
    add('cards',t('Ещё одну или хватит?','Hit or stand?'),
     t('Нажмите «Взять карту», чтобы получить одну случайную карту, или «Хватит», чтобы остановиться.\nВычтите свой счёт из '+target+'. Если новая карта стоит больше остатка, вы проиграете.','Tap “Hit” to draw one random card or “Stand” to stop.\nSubtract your score from '+target+'. If the new card is worth more than that gap, you go bust.'),
     t('Для проверки сложите очки за карты. Валет J даёт 2, дама Q — 3, король K — 4, туз A — 11.','To check your total, add the card values. Jack J is worth 2, queen Q 3, king K 4 and ace A 11.'),
     target===21?t(['У вас 9♥ и 10♣ — всего 19','Валет даст 19 + 2 = 21','Дама даст 22 — перебор'],['9♥ and 10♣ total 19','A jack gives 19 + 2 = 21','A queen gives 22 — bust']):
      t(['У вас '+(target-3)+' очков','С дамой '+(target-3)+' + 3 = '+target,'С королём '+(target+1)+' — перебор'],['You have '+(target-3)+' points','Queen gives '+(target-3)+' + 3 = '+target,'King gives '+(target+1)+' — bust']))
    add('crown',t('Кто выигрывает?','Who wins?'),
     bank?t('Ровно '+target+', два туза на старте или пять фигур подряд дают победу сразу.\nЕсли остановились раньше, сравните суммы. При равенстве выигрывает банкир.','Exactly '+target+', two opening aces or a hand of five face cards wins immediately.\nIf you stand below the target, compare totals. The banker wins a tie.'):
      t('Сравните суммы без перебора. Побеждает наибольшая. При равенстве лидеры делят победу.\nДва туза с первых двух карт сильнее любой суммы.','Compare all totals within the limit. The highest wins. Equal leaders share the win.\nTwo opening aces beat every ordinary total.'),
     bank?t('Фигуры — валет J (2), дама Q (3) и король K (4). Набрав ровно 17, банкир обязан остановиться.','Face cards are jack J (2), queen Q (3) and king K (4). The banker must stand on exactly 17.'):
      t('Считайте карты по числам, а фигуры по их цене. Король K даёт 4 очка. Если перебрали все, победителей нет.','Count numbers as shown and add the value of each face card. A king K adds 4. If everyone busts, nobody wins.'),
     t(['Вы остановились на '+stand,bank?'Банкир тоже набрал '+stand:'У соперника '+(target+1)+' — перебор',bank?'Победа банкира':'Победа за вами'],['You stand on '+stand,bank?'Banker also has '+stand:'Rival busts with '+(target+1),bank?'Banker wins the tie':'You win']))
    break
   }
   case 'eights':case 'match':{
    const wild=kind==='eights',special=o.wild??'8'
    const rank=!wild?'8':special==='7'?'9':'7',other=wild&&special==='K'?'Q':'K'
    const clubs=special!=='9'&&special!=='A'
    add('cards',t('Какая карта подходит?','What can I play?'),
     t('Первым избавьтесь от всех карт. За ход играйте по одной.\nПосмотрите на верхнюю карту на столе. Подойдёт та же масть (♥ ♦ ♣ ♠) или то же достоинство (число или буква).','Be the first to empty your hand. Play one card per turn.\nLook at the top card on the table. Match its suit (♥ ♦ ♣ ♠) or its rank (number or letter).'),
     wild?t('Нажмите на карту в руке, и она сразу окажется на столе.','Tap a card in your hand to play it immediately.'):
      t('Выберите карту в руке. Проверьте выбор и нажмите «Сыграть».','Select a card in your hand. Check your choice, then tap “Play”.'),
     !wild?t(['На столе 8♠','Валет J♠ подходит по масти','8♥ подходит по числу'],['Top card is 8♠','J♠ matches the suit','8♥ matches the rank']):
      t(['На столе '+rank+'♥',other+'♥ подходит по масти',rank+'♣ подходит по числу'],['Top card is '+rank+'♥',other+'♥ matches the suit',rank+'♣ matches the rank']))
    if(wild)add('spark',t('Как сменить масть?','How do I change suit?'),
     t('Карту '+special+' любой масти можно положить на что угодно.\nКогда увидите четыре значка над картами, выберите масть. Следующему игроку нужна эта масть или особая карта.','Any '+special+' is wild. You can play it on any card.\nWhen four symbols appear above your cards, tap a suit. The next player needs that suit or another wild card.'),
     t('Посчитайте карты каждой масти. Чем их больше, тем проще будет сделать следующий ход.','Count your cards in each suit. Choosing one you hold several of can make your next turn easier.'),
     clubs?t(['В руке две трефы — 9♣ и A♣','Нажмите ♣ справа','Соперник может ответить 5♣'],['Two clubs in hand, 9♣ and A♣','Tap ♣ on the right','Your rival could play 5♣']):
      t(['В руке две пики — K♠ и 7♠','Нажмите ♠ слева','Соперник может ответить 5♠'],['Two spades in hand, K♠ and 7♠','Tap ♠ on the left','Your rival could play 5♠']))
    else add('spark',t('Как сменить масть?','How do I change suit?'),
     t('Чтобы сменить масть, сохраните число или букву верхней карты и поменяйте значок.\nВыберите масть, которой у вас много. Если соперник её поддержит, вам проще ответить.','To change suit, match the number or letter on the table and pick a different suit symbol.\nChoose a suit you hold plenty of. If your rival follows it, your next play will be easier.'),
     t('♥ — червы, ♦ — бубны, ♣ — трефы, ♠ — пики. Цвета могут совпасть у двух разных мастей.','♥ hearts, ♦ diamonds, ♣ clubs, ♠ spades. Two different suits can have the same colour.'),
     t(['Вы играете 8♥ на 8♠','Соперник кладёт K♥','Теперь ходите с 6♥'],['You play 8♥ on 8♠','Rival plays K♥','Your 6♥ matches']))
    add('plus',t('Если нечем ходить','When nothing fits'),
     !wild?t('Если ни одна карта не подходит, нажмите «Взять карту». Добор завершает ход. В свою очередь снова проверьте, что сейчас лежит на столе.\nКолода пуста? Нажмите «Замешать и взять».','If nothing matches, tap “Draw card”. Drawing ends your turn. Check the top card again when your turn comes around.\nEmpty deck? Tap “Shuffle and draw”.'):
     o.drawRule==='until'?t('Нажмите «Добрать до хода». Игра сама возьмёт карты до первой подходящей. Нажмите на неё.\nЕсли подходящая карта так и не нашлась, ход перейдёт дальше.','Tap “Draw until playable”. The game draws until you have a match. Tap it to play.\nIf no match turns up, the next player takes a turn.'):
     o.drawRule==='choice'?t('Нажмите «Взять карту». Это можно сделать, даже если у вас есть подходящая карта.\nДобор завершит ваш ход. Новая карта останется в руке.','Tap “Draw a card”. You can do this even if you hold a matching card.\nDrawing ends your turn. The new card stays in your hand.'):
      t('Нажмите «Взять карту». Если она подходит, нажмите на неё, чтобы сразу сыграть.\nЕсли карта не подходит, ход перейдёт дальше.','Tap “Draw a card”. If the new card fits, tap it to play it now.\nIf it does not fit, your turn ends.'),
     wild?t('Когда колода опустеет, игра перемешает сброс. Верхняя карта останется на столе.','When the deck runs out, the game shuffles all but the top card back in.'):
      t('Нечего взять и нечем ходить? Нажмите «Пас». Если все подряд спасуют, будет ничья.','Can’t play or draw? Tap “Pass”. If everyone passes in a row, the game ends in a draw.'),
     !wild?t(['Сверху 7♦, нет ни 7, ни ♦','Из колоды пришла 10♦','Ход уже у соперника'],['7♦ on top, no 7 or diamond','You draw 10♦','Your opponent plays next']):
      t(['Сверху '+rank+'♥','Вы взяли '+other+'♥',!wild||o.drawRule==='choice'?'Ход перешёл дальше':'Сыграйте '+other+'♥ сейчас'],['Top card is '+rank+'♥','You draw '+other+'♥',!wild||o.drawRule==='choice'?'Your turn ends':'Play '+other+'♥ now']))
    if(wild)add('flag',t('Как закончить партию?','How does the game end?'),
     t('Выложите последнюю карту, и вы победили. Даже если это '+special+', выбирать масть уже не нужно.\nЕсли никто не может взять или сыграть карту, выигрывает тот, у кого меньше штрафных очков.','Play your last card to win. Even with a final '+special+', there is no need to choose a suit.\nIf nobody can draw or play, the lowest penalty wins.'),
     t('Особая карта '+special+' стоит 50. Для остальных карт считайте J, Q и K по 10, туза A за 1, числа по номиналу.','Each wild '+special+' costs 50. For all other ranks count J, Q and K as 10 each, ace A as 1 and numbers as shown.'),
     t(['У вас '+rank+'♦','У соперника '+other+'♣','Штраф '+rank+' против 10, вы выиграли'],['You hold '+rank+'♦','Rival holds '+other+'♣','You win, '+rank+' against 10']))
    break
   }
   case 'marriage':{
    const target=o.matchPoints??7
    add('cards',t('Сколько стоит взятка?','What is a trick worth?'),
     t('У каждого по шесть карт. Выложите по одной. Эта пара на столе называется взяткой. Кто её забирает, получает очки за обе карты.\nЦель на раздачу — 66 очков.','You start with six cards each. Play one card each to make a trick. Whoever wins it scores both cards.\nAim for 66 points in one deal.'),
     t('От младшей к старшей идут 9 (0 очков), валет J (2), дама Q (3), король K (4), 10 (10) и туз A (11).','From low to high, 9 (0 points), jack J (2), queen Q (3), king K (4), 10 (10) and ace A (11).'),
     t(['Вы ходите с 10♠','Соперник кладёт K♠, он младше','Вам 10 + 4 = 14 очков'],['You lead 10♠','Your rival plays a lower K♠','You score 10 + 4 = 14']))
    add('shield',t('Чем ответить?','What should I play?'),
     t('Масть открытой карты у колоды — козырь. Он сильнее любой другой масти.\nБез козырей побеждает старшая карта той масти, с которой зашли. Пока колода открыта, отвечайте любой картой.','The face-up card by the deck sets trump. Trumps beat other suits.\nWithout a trump, highest in the first suit wins. You may play any card while the deck is open.'),
     t('Взяли взятку? Нажмите «Добрать карты». Вы получите карту первым и начнёте новый ход.','Won the trick? Tap “Draw cards”. You draw first and lead the next trick.'),
     t(['Козырь ♦, вы кладёте A♣','Соперник бьёт туза козырем J♦','Ему 11 + 2 = 13 очков'],['Diamonds are trump, you lead A♣','Rival trumps your ace with J♦','Rival scores 11 + 2 = 13']))
    add('shuffle',t('Когда менять девятку?','When can I swap a nine?'),
     t('На столе Q♦, значит, бубны — козырь. В начале раздачи обменять 9♦ на эту даму ещё нельзя.\nСначала возьмите взятку. Пока колода открыта, перед своим заходом нажмите «Обменять 9♦».','The face-up Q♦ makes diamonds trump. You cannot swap the 9♦ for that queen at the start.\nWin a trick first. With the deck open, tap “Exchange 9♦” before leading.'),
     t('Обмен сам по себе очков не даёт. Чтобы получить очки за новую карту, выиграйте взятку с ней.','The exchange is worth no points by itself. Win a trick with the new card to score it.'),
     t(['У вас 9♦, на столе Q♦','Возьмите взятку и доберите','Обменяйте 9♦ на Q♦'],['9♦ in hand, Q♦ face up','Win a trick and draw','Swap 9♦ for Q♦']))
    add('crown',t('Как объявить марьяж?','How do I declare a marriage?'),
     t('Король K и дама Q одной масти в руке — марьяж. Дождитесь своего захода, пока колода открыта.\nНажмите «Объявить» с этой мастью и зайдите с одной из карт пары.','A king K and queen Q of one suit in hand make a marriage. Wait for your lead while the deck is open.\nTap “Declare” for that suit, then lead either card of the pair.'),
     t('Марьяж козырной масти даёт 40 очков, любой другой — 20. Чтобы получить бонус, нужно взять хотя бы одну взятку.','A marriage in the trump suit scores 40 points, any other 20. Win at least one trick for the bonus to count.'),
     t(['К даме Q♦ пришёл король K♦','Нажмите «Объявить ♦ · +40»','Зайдите с Q♦ или K♦'],['You now hold Q♦ and K♦','Tap “Declare ♦ · +40”','Lead Q♦ or K♦']))
    add('lock',t('Если колода закрыта','Once the deck closes'),
     t('Если колода закрыта или пуста, добора нет. Отвечайте в масть и обязательно бейте, если можете.\nЕсли нужной масти нет, играйте козырь. Нет и козыря? Подойдёт любая карта.','Once the deck closes or runs out, drawing stops. Follow suit and beat the lead if you can.\nOut of suit? Play a trump. Out of trumps too? Play any card.'),
     t('Закрывайте колоду, только если уверены, что доберётесь до 66. Иначе соперник получит 2 или 3 очка матча.','Close only if you expect to reach 66. If you fall short, your opponent gets 2 or 3 match points.'),
     t(['Козырь ♦, соперник ходит с K♥','У вас 9♥, A♥ и 10♦','Нужно сыграть A♥'],['Diamonds are trump, K♥ led','You hold 9♥, A♥ and 10♦','You must play A♥']))
    add('flag',t('Как выиграть матч?','How do I win the match?'),
     o.goOut==='declare'?t('После взятки или марьяжа набрали 66? Сразу нажмите «Объявить 66» до добора или нового хода.\nЗа ошибку соперник получит 2 очка матча.','Reached 66 with a trick or marriage? Tap “Call 66” before drawing or playing again.\nCall too early and your opponent gets 2 match points.'):
      t('При 66 очках раздача закончится сама. Если колоду не закрывали, последняя взятка при пустой колоде даёт ещё 10.\nЗа выигранную раздачу вы получите от 1 до 3 очков матча.','The deal ends automatically at 66. If the stock ran out naturally, the last trick adds 10.\nA winning deal is worth 1 to 3 match points.'),
     t('Цель матча — '+target+'. За обычную победу получите 1. У соперника меньше 33 — 2, совсем нет взяток — 3.','Match target — '+target+'. A normal win earns 1, or 2 if your rival scored under 33, or 3 if they won no tricks.'),
     t(['У вас 55, у соперника 40','Вы взяли A♣ и 9♣, теперь 66','Плюс 1 очко в матче'],['You have 55, rival has 40','Win A♣ and 9♣ to reach 66','Gain 1 match point']))
    break
   }
   case 'poker':{
    const bets=o.betting==='fixed',limit=o.drawLimit??3
    add('cards',t('Что искать в пяти картах?','What am I looking for?'),
     t('Побеждает сильнейшая комбинация. В примере крайние карты совпали по числу — это пара четвёрок.\nЕсли придёт ещё десятка, будет две пары. Три четвёрки сильнее двух пар.','The strongest hand wins. Here the first and last cards match, giving you a pair of fours.\nAnother ten makes two pair. Three fours beat two pair.'),
     t('Без комбинации решает старшая карта. После 10 идут валет J, дама Q, король K и туз A.','Without a combination, high card wins. After 10 come jack J, queen Q, king K and ace A.'),
     t(['4♠ 10♥ 3♥ 7♣ 4♦','Совпадают 4♠ и 4♦','У вас пара четвёрок'],['4♠ 10♥ 3♥ 7♣ 4♦','4♠ and 4♦ match','You have a pair of fours']))
    add('duplicate',t('Что сильнее тройки?','What beats three of a kind?'),
     t('Стрит — пять карт подряд. Сильнее него флеш — пять карт одной масти.\nДальше по силе идут фулл-хаус (тройка и пара), каре (четыре карты одного достоинства) и стрит-флеш.','A straight is five ranks in a row with no gaps. A flush is five of one suit and beats a straight.\nNext come a full house (three and a pair), four of a kind and a straight flush.'),
     t('После 10 идут J, Q, K, A. В стрите туз бывает и перед 2. Пять подряд одной масти — стрит-флеш.','Ranks go 10, J, Q, K, A. An ace can also go before 2. Five in a row of one suit make a straight flush.'),
     t(['5♠ 6♦ 7♠ 8♥ 9♣ — стрит','2♣ 5♣ 7♣ 8♣ 9♣ — флеш','5♣ 6♣ 7♣ 8♣ 9♣ — стрит-флеш'],['5♠ 6♦ 7♠ 8♥ 9♣ straight','2♣ 5♣ 7♣ 8♣ 9♣ flush','5♣ 6♣ 7♣ 8♣ 9♣ straight flush']))
    if(bets)add('plus',t('Как ответить на ставку?','How do I answer a bet?'),
     t('В банк идёт по фишке с каждого. Без ставки можно ждать («Чек») или «Поставить».\nЕсли ставка есть, «Колл» уравняет её, «Рейз» повысит, «Пас» выведет вас из раздачи.','Everyone puts one chip in the pot. With no bet, tap “Check” to wait or “Bet” to open.\nFacing a bet, tap “Call” to match it, “Raise” to increase it or “Fold” to leave the deal.'),
     t('На кнопке указано, сколько вы добавите. Шаг в первом круге — одна фишка, во втором — две.','Buttons show how many chips you add. The betting step is one chip in round one, two in round two.'),
     t(['Нажмите «Чек»','Соперник поставил 1','«Колл · 1» уравняет ставку'],['Tap “Check”','Opponent bets 1','Tap “Call · 1” to match']))
    if(limit)add('shuffle',t('Какие карты заменить?','Which cards should I replace?'),
     t('Найдите все пары по одинаковым числам или буквам. Чтобы сохранить обе пары, меняйте только карту, которая осталась одна.\nНажмите на неё, затем на «Обменять 1 карту».','Find pairs by matching numbers or letters. To keep two pair, exchange only the card left on its own.\nTap that card, then tap “Exchange 1 card”.'),
     t('Один обмен за раздачу. Лимит карт — '+limit+'. Чтобы ничего не менять, нажмите «Оставить все карты».','One draw per deal. Card limit — '+limit+'. If you like your hand, tap “Keep all cards”.'),
     t(['4♠ 10♥ 3♥ 7♣ 4♦','Допустим, вместо 3♥ пришла 10♦','4♠ 10♥ 10♦ 7♣ 4♦ — две пары'],['4♠ 10♥ 3♥ 7♣ 4♦','Suppose 10♦ replaces 3♥','4♠ 10♥ 10♦ 7♣ 4♦ two pair']))
    else add('lock',t('Игра без обмена','Playing without a draw'),
     bets?t('Вы сохраняете все пять карт.\nЕсли в первом круге была ставка, сразу начнётся второй круг торгов. Все выбрали «Чек»? Будет пересдача с тем же банком и новым взносом.','You keep all five cards.\nAn opening bet leads to a second betting round. If everyone checks in the first round, add another chip each and redeal with the same pot.'):
      t('Заменить карты в этой игре нельзя. Найдите свою комбинацию и нажмите «Оставить все карты».\nКогда все подтвердят выбор, игра откроет руки.','You keep all five cards in this game. Identify your hand, then tap “Keep all cards”.\nOnce everyone confirms, all hands are revealed.'),
     t('Ищите название своей комбинации рядом с картами. Масти равны по силе.','Look for the hand name by your cards. All suits have equal value.'),
     t(['4♠ 10♥ 3♥ 7♣ 4♦','У вас пара четвёрок','Пара пятёрок сильнее'],['4♠ 10♥ 3♥ 7♣ 4♦','You have a pair of fours','A pair of fives beats you']))
    add('crown',t('Сравните руки','Compare hands'),
     t('Если у обоих пара, побеждает старшая пара. После 10 идут валет J, дама Q, король K и туз A.\nПары равны? Сравните другие карты от старшей к младшей. Масти равны.','At showdown, the higher pair wins. After 10 come jack J, queen Q, king K and ace A.\nIf the pairs tie, compare the other cards from highest to lowest. All suits are equal.'),
     bets?t('Если остальные спасовали, вы сразу заберёте банк. При полном равенстве банк делят.','If everyone else folds, you take the pot immediately. Identical hands split the pot.'):
      t('При полном равенстве игроки делят победу.','If every rank matches, the players share the win.'),
     t(['Вы оставили 4♠ 10♥ 3♥ 7♣ 4♦','У соперника 4♥ 4♣ 9♦ 6♣ 3♦','Решает 10♥, она старше 9♦'],['Keep 4♠ 10♥ 3♥ 7♣ 4♦','Rival shows 4♥ 4♣ 9♦ 6♣ 3♦','Your 10♥ beats their 9♦']))
    break
   }
   case 'cards':{
    const train=named('Ночной поезд','Night Train')
    if(train)add('book',t('Начните рассказ','Start the story'),
     t('Вместе придумайте историю о ночном поезде. Откройте «Тексты ваших карт» и выберите один из вопросов.\nПридумайте короткий ответ, который даст следующему рассказчику зацепку.','Tell a story about a night train together. Open “Your card descriptions” and pick one question.\nGive a short answer that leaves the next storyteller a clue.'),
     t('На карте 6♣ слева вопрос о письме из завтрашнего дня. Кому оно адресовано?','The 6♣ on the left asks about a letter posted tomorrow. Who is it for?'),
     t(['Письмо адресовано мне','Внутри старый ключ','Какую дверь он откроет?'],['The letter is for me','An old key falls out','Which door does it open?']))
    else add('users',t('Придумайте свои правила','Set your own rules'),
     t('На свободном столе вы сами решаете, как играть и считать очки.\nДля пробы выложите по одной карте. Старшая приносит очко. При равенстве сыграйте ещё по карте.','At this table you decide how to play and score.\nTry playing one card each. The highest earns a point. If tied, play another card each.'),
     t('Пусть дама Q будет старше валета J, а победит тот, кто первым наберёт три очка.','For practice, agree that a queen Q beats a jack J and the first player to three points wins.'),
     t(['Вы положили даму Q♣','Соперник положил валета J♥','Запишите себе 1 очко'],['You play the queen Q♣','Rival plays the jack J♥','Note down 1 point for yourself']))
    add('cards',t('Кто увидит карту?','Who can see the card?'),
     t('Выберите карту в руке. Нажмите «На стол», чтобы показать её всем.\nЧтобы отдать карту одному игроку, выберите его имя в разделе «Передать взакрытую». Карта перейдёт в его руку.','Select a card in your hand. Tap “Play face up” to show everyone.\nTo give it privately, select a player under “Give face down”. The card moves to their hand.'),
     train?t('Прочитайте вопрос вслух и расскажите свою часть истории.','Read the question aloud and tell your part of the story.'):
      t('Если в руке пусто, нажмите «Взять карту».','If your hand is empty, tap “Draw card”.'),
     t(['Выберите карту в руке','Нажмите «На стол»','Все видят открытую карту'],['Select a card in hand','Tap “Play face up”','Everyone sees the card']))
    add('shuffle',t('Как освободить стол?','How do I clear the table?'),
     t('Нажмите на карту на столе. Выберите «Забрать в руку» или «В сброс». В сбросе карты закрыты.\nКогда колода пуста, нажмите «Замешать сброс». Потом нажмите «Взять карту».','Select a card on the table. Use “Take into hand” or tap “Discard” to put it face down.\nWhen the deck runs out, tap “Shuffle discard” to turn the discard pile into a fresh deck.'),
     t('Чтобы убрать карту прямо из руки, выберите её и нажмите «Сбросить».','To discard directly from your hand, select a card and tap “Discard”.'),
     t(['Выберите открытую карту','Нажмите «В сброс»','Карта лежит рубашкой вверх'],['Select a face-up card','Tap “Discard”','The card is now face down']))
    add('arrow',t('Передайте ход','Pass the turn'),
     t('За ход можно сделать несколько действий. Закончили? Нажмите «Передать ход».\nКогда решите закончить игру, хозяин стола нажимает «Завершить партию».','You can take several actions on your turn. Tap “End turn” when you are done.\nWhen everyone is ready to finish, the host taps “End game”.'),
     train?t('Следующий игрок связывает свой вопрос с вашим рассказом. Вместе придумайте финал.','The next player connects a new question to your story. Decide on an ending together.'):
      t('Счёт ведите сами. Даже если кто-то выложил последнюю карту, игра продолжится.','Keep your own score. Playing the last card in a hand does not end this game.'),
     t(['Закончили свой ход?','Нажмите «Передать ход»','Теперь ходит следующий игрок'],['Finished your turn?','Tap “End turn”','The next player can act now']))
    break
   }
   case 'story':{
    const concert=named('Семь минут тишины','Seven Minutes of Silence')
    const ferry=named('Рейс 00:17','The 00:17 Ferry')||!title
    add('search',t('Где искать первую улику?','Where should I look first?'),
     concert?t('В театре пропала последняя страница партитуры. На пюпитре осталась синяя нить.\nХотите узнать, что помнят музыканты? Нажмите «Спросить скрипачку».','The last page of the score is missing. A blue thread lies on the music stand.\nWant to hear what the musicians remember? Tap “Ask the violinist”.'):
     ferry?t('На штампе стоит 00:17, но такого рейса нет в расписании.\nХотите проверить, ходил ли паром ночью? Нажмите «Подняться на паром» и загляните в журнал.','The stamp reads 00:17, but no ferry is scheduled then.\nTo check whether it sailed that night, tap “Board the ferry” and look at the log.'):
      t('Прочитайте первую главу и выберите вопрос, на который хотите ответить.\nНапример, чтобы проверить слова свидетеля, найдите второе подтверждение.','Read the opening chapter and pick a question to investigate.\nFor instance, to check a witness’s account, look for a second source.'),
     t('Играете вместе? Обсудите, что хотите узнать, и проголосуйте за один из вариантов.','Playing together? Discuss what you hope to learn and vote on a choice.'),
     concert?t(['На пюпитре синяя нить','«Спросить скрипачку»','Глава «Знакомая мелодия»'],['A blue thread on the stand','“Ask the violinist”','Chapter “A familiar melody”']):
     ferry?t(['Штамп 00:17','«Подняться на паром»','Глава «Вахтенный журнал»'],['Stamp at 00:17','“Board the ferry”','Chapter “The watch log”']):
      t(['Что сказал свидетель?','Найдите вторую улику','Сравните детали'],['What did the witness say?','Look for a second clue','Compare the details']))
    add('lock',t('Как сравнить улики?','Compare clues'),
     t('Откройте «Улики» и закрепите две находки. Они появятся рядом. Сравните детали, которые подтверждают вашу версию или противоречат ей.\nЗамок отмечает личную улику.','Open “Clues” and pin two discoveries side by side. Look for details that support or contradict your theory.\nA lock marks private evidence.'),
     t('Чтобы поделиться личной уликой, откройте её и нажмите «Показать улику всем».','To share a private clue, open it and tap “Show everyone”.'),
     t(['Закрепите общую улику','Рядом закрепите личную','Сравните детали'],['Pin a shared clue','Add a private clue beside it','Compare details']))
    add('book',t('Как выбрать следующий шаг?','Choose the next lead'),
     concert?t('В «Журнале» можно перечитать предыдущие главы. Вернитесь в «Главу», чтобы решить, что проверить дальше.\nВ театре пропал лист партитуры. Какие следы стоит искать в библиотеке?','Review past chapters in “Journal”. Return to “Chapter” to pick your next lead.\nA page is missing from the score. What evidence could you look for in the library?'):
     ferry?t('Откройте «Журнал», чтобы свериться с прошлыми решениями. Вернитесь в «Главу» и выберите, куда пойти.\nВремя на штампе расходится с расписанием. Поищите другую запись о рейсе.','Review past decisions in “Journal”. Return to “Chapter” to choose where to go.\nThe stamp conflicts with the schedule. Look for another record of the crossing.'):
      t('От выбора группы зависит, какая глава откроется дальше. Если забыли, где уже были, загляните в историю решений.\nЗатем вернитесь в «Главу» и выберите следующее действие.','The group’s choice determines which chapter opens next. Look back at past decisions to retrace your route.\nReturn to “Chapter” to choose your next action.'),
     t('Ваши решения влияют на развязку. В следующей партии можно проверить другую версию.','Your choices shape the ending. Try a different lead on your next playthrough.'),
     concert?t(['В партитуре не хватает листа','На пюпитре синяя нить','Что проверить в библиотеке?'],['A page is missing','Blue thread on the stand','What could the library reveal?']):
     ferry?t(['Штамп 00:17','В расписании нет рейса','Где проверить время продажи?'],['Stamp at 00:17','No ferry on the schedule','Where to check the sale time?']):
      t(['Откройте прошлую главу','Вспомните выбор группы','Вернитесь к текущей главе'],['Open a past chapter','Check the group’s decision','Return to the current chapter']))
    break
   }
   case 'rpg':{
    const caravan=named('Караван туманов','Caravan of Mists')
    add('person',t('Как работает бонус героя?','How does an ability bonus work?'),
     caravan?t('Проведите караван через долину до третьего заката. В пути вам пригодится Ловкость.\nОткройте «Герой» → «Изменить персонажа». Задайте характеристики и сохраните лист.','Guide the caravan through the valley before the third sunset. Dexterity will help along the way.\nOpen “Hero” → “Edit character”. Set your abilities and save the sheet.'):
      t('Мастер описывает мир, а вы решаете, как поступит герой.\nОткройте «Герой» → «Изменить персонажа». Задайте имя и характеристики, затем сохраните лист.','The game master describes the world. You decide what your hero does.\nOpen “Hero” → “Edit character”. Set your name and abilities, then save the sheet.'),
     t('Ловкость 14 даёт бонус +2. При проверке Ловкости к броску прибавляют только бонус.','Dexterity 14 gives a +2 bonus. For a Dexterity check, add just the bonus to your roll.'),
     t(['Ловкость · 14','Бонус к броску · +2','Выпало 9 · Прибавьте бонус'],['Dexterity · 14','Roll bonus · +2','Rolled 9 · Add the bonus']))
    add('dice',t('Как перейти шаткий мост?','Cross a shaky bridge'),
     t('Скажите мастеру, что идёте по уцелевшей балке. Он может попросить проверку Ловкости со сложностью 12.\nОткройте «Проверка с условиями», выберите Ловкость и сложность 12.','Tell the game master you cross on a surviving beam. They might ask for a Dexterity check against 12.\nOpen “Advanced ability check”. Choose Dexterity and set difficulty to 12.'),
     t('Нажмите «Проверить», чтобы бросить кубик с 20 гранями. При +0 нужно выбросить хотя бы 12. При +2 хватит десятки.','Tap “Roll check” to roll a 20-sided die. With +0 you need at least 12. With +2 a 10 is enough.'),
     t(['Мост · Сложность 12','Выпало 10 · Ловкость +2','10 + 2 = 12 · Вы прошли'],['Bridge · Difficulty 12','Rolled 10 · Dexterity +2','10 + 2 = 12 · You make it']))
    add('spark',t('Как бросать с помехой?','Roll with disadvantage'),
     caravan?t('В густом тумане трудно разглядеть тропу. Мастер просит проверить Мудрость с помехой.\nВ «Проверке с условиями» выберите «Помеха». Игра бросит кубик дважды и оставит меньший результат.','The fog hides the trail. The game master calls for a Wisdom check with disadvantage.\nChoose “Disadvantage” in “Advanced ability check”. The game rolls twice and keeps the lower roll.'):
      t('В темноте трудно разглядеть следы. Мастер просит проверить Мудрость с помехой.\nВ «Проверке с условиями» выберите «Помеха». Игра бросит кубик дважды и оставит меньший результат.','It is hard to spot tracks in the dark. The game master calls for a Wisdom check with disadvantage.\nChoose “Disadvantage” in “Advanced ability check”. The game rolls twice and keeps the lower roll.'),
     t('При преимуществе берут больший результат. В обоих случаях бонус прибавляют один раз.','Advantage keeps the higher roll. In either case, add your bonus once.'),
     t(['Броски · 5 и 17','Помеха · Оставьте меньший','Прибавьте бонус Мудрости +2'],['Rolls · 5 and 17','Disadvantage · Keep the lower','Add your +2 Wisdom bonus']))
    add('users',t('В каком порядке ходят герои?','What is the turn order?'),
     t('В начале боя мастер открывает «Отряд» и нажимает «Бросить инициативу». Игра определяет порядок ходов по итогам бросков.\nСначала ходит герой с наибольшим результатом, затем следующий по убыванию.','At the start of combat, the host opens “Party” and taps “Roll initiative”. The totals set the turn order.\nThe highest total goes first, then the next highest.'),
     t('Опишите действие, узнайте исход у мастера и передайте ход следующему герою.','Describe your action, hear the outcome from the game master and pass the turn.'),
     t(['Ася · 14, Борис · 8, Лев · 18','Первым ходит Лев','Кто следующий?'],['Aya · 14, Ben · 8, Leo · 18','Leo acts first','Who is next?']))
    break
   }
   case 'route':{
    const islands=named('Острова маяков','Lighthouse Islands'),exact=o.finishRule==='exact'
    add('dice',t('Как двигать фишку?','How do I move my piece?'),
     islands?t('Первым доберитесь до маяка. Нажмите «Бросить кубик».\nФишка на клетке 1? Если выпало 2, она сама пройдёт через клетку 2 и остановится на 3.','Race to the lighthouse. Tap “Roll die”.\nStarting on space 1? Roll a 2 and your piece passes space 2 and stops on 3.'):
      t('Первым доберитесь до финиша. В свой ход нажмите на кнопку броска.\nФишка сама пройдёт столько шагов, сколько выпало. Стартовую клетку не считайте.','Reach the finish first. Tap the roll button on your turn.\nYour piece moves as many spaces as you rolled. Do not count the starting space.'),
     t('Срабатывает событие на клетке, где вы остановились.','The space you land on triggers its event.'),
     t(['Старт · Клетка 1','Выпало 2 · Путь 1 → 2 → 3','Остановка на клетке 3'],['Start · Space 1','Roll 2 · Path 1 → 2 → 3','Land on space 3']))
    add('grid',islands?t('Почему фишка идёт назад?','Why did my piece move back?'):t('Где выполнить задание?','Where do I do the task?'),
     islands?t('Если на клетке несколько событий, игра выберет одно случайно. Событие может передвинуть фишку ещё раз.\nЗнак минус означает шаги назад. Считайте от соседней клетки к меньшим номерам.','If a space has several events, the game picks one at random. An event can move your piece again.\nA minus sign means move back. Count from the next space toward lower numbers.'):
      t('За ход фишка может пройти несколько клеток с заданиями. Выполните только задание там, где она остановилась.\nЕсли нужна бумажная карта, возьмите её из своей колоды.','Your piece may pass several tasks on the way. Only perform the task where you stop.\nIf it calls for a physical card, draw one from your own deck.'),
     t('Нажмите «Передать ход». Если получили ещё попытку, нажмите «Следующий бросок».','Tap “End turn”. If you won an extra turn, tap “Next roll”.'),
     islands?t(['Остановка на клетке 8','Событие · −2','Отсчитайте два шага назад'],['Land on space 8','Event · −2','Count back two spaces']):
      t(['Задания на клетках 2 и 4','С клетки 1 выпало 3','Проверьте место остановки'],['Tasks on spaces 2 and 4','Roll 3 from space 1','Check where you land']))
    add('flag',t('Нужен ли точный бросок?','Do I need an exact roll?'),
     exact?t('В этой партии нужно остановиться точно на финише. При переборе фишка останется на месте.\nВыиграет тот, кто первым попадёт на последнюю клетку.','In this game you must land exactly on the finish. If you roll too high, your piece stays put.\nThe first player to land on the final space wins.'):
      t('В этой партии достаточно добраться до финиша. Если выпало больше шагов, чем осталось пройти, фишка остановится на финише.\nВозвращаться назад не придётся.','In this game, reaching the finish is enough. If you roll more steps than you need, your piece stops at the finish.\nIt does not move backwards.'),
     t('Считайте шаги от соседней клетки. Клетка под фишкой не входит в счёт.','Count from the next space. The space under your piece does not count.'),
     exact?t(['До финиша три шага','Нужен точный бросок','При переборе фишка не двинется'],['Three spaces to go','You need an exact roll','Overshoot and stay put']):
      t(['Осталось три шага','Выпало 5','Фишка доходит до финиша'],['Three spaces to go','You roll a 5','The piece reaches the finish']))
    break
   }
   default:
    if(info.party){
     const relay=info.party==='relay',improv=info.party==='improv'
     if(improv||relay)add('users',t('Кто будет объяснять?','Who gives the clues?'),
      t('За столом каждая команда занимает одно место. Выберите того, кто будет объяснять первым. Остальные в его команде угадывают вслух.\nЕсли телефон один, передавайте его по очереди.','Each team takes one seat. Pick a clue giver. Their teammates guess aloud.\nSharing one phone? Pass it to the next clue giver after each turn.'),
      t('Если у каждой команды свой телефон, подключите к игре по одному устройству от команды.','If each team has a phone, join from one device per team.'))
     if(improv)add('dice',t('Что значит число на кубике?','What does the die decide?'),
      (info.finish?t('Войдите на поле и бросьте кубик. Число выбирает способ объяснения. Фишка пока стоит на месте.\n','Enter the board and roll. The number picks your clue style. Your piece stays put for now.\n'):t('Выберите цель и бросьте кубик. Число выбирает способ объяснения.\n','Pick a target score and roll. The number picks your clue style.\n'))+
       t('Посмотрите на название над словом. Четвёрка означает «Три подсказки». Можно сказать до трёх разных слов. Свои подсказки можно повторять.','Check the category above the word. A 4 means “Three hints”. Use up to three distinct words. Repeating them is allowed.'),
      t('В «Трёх подсказках» нельзя жестикулировать, переводить ответ или использовать однокоренные слова.','In “Three hints”, avoid gestures, translations and words with the same root.'),
      t(['Выпало 4 · Три подсказки','Слово «Эхо»','Произнесите до трёх подсказок'],['Roll 4 · Three hints','The word is “echo”','Give up to three hints']))
     if(relay)add('flag',t('Как объяснить слово?','How do I give a clue?'),
      t('Ведущий выбирает цель по очкам. В свой ход выберите сложность. Для первой попытки подойдёт «Разминка».\nОпишите внешний вид, привычки или назначение загаданного предмета. Слово и его части произносить нельзя.','The host sets the target score. Choose a difficulty on your turn. Try Warm-up first.\nDescribe what you see, what it does or how it behaves. Avoid saying any part of the word.'),
      t('Объясняйте только словами. Нельзя использовать однокоренные слова, перевод, подсказки по буквам или жесты.','Use only spoken clues. Avoid related words, translations, spelling and gestures.'),
      t(['Слово «Жираф»','«У него длинная шея и пятна»','Команда отвечает «Жираф!»'],['The word is “giraffe”','“It has a long neck and spots”','Team guesses “Giraffe!”']))
     add('lock',t('Как скрыть ответ?','Keep the answer private'),
      t('Передайте телефон тому, кто объясняет. Только он поворачивает экран к себе и нажимает «Показать слово».\nПрочитайте задание про себя. Держите экран так, чтобы команда не увидела ответ.','Pass the phone to the clue giver. Only they should turn the screen toward themselves and tap “Show word”.\nRead silently and keep the answer out of sight.'),
      t('На отдельных устройствах слово видит только объясняющий.','On separate devices, only the clue giver sees the word.'),
      !improv&&!relay?t(['Отверните экран','Прочитайте задание','Дайте команде подсказку'],['Turn the screen away','Read the prompt','Give your team a clue']):undefined)
     if(info.seconds)add('clock',t('Когда включать таймер?','When does the clock start?'),
      relay?t('Прочитайте первую карточку и нажмите «Начать таймер». На все три слова даётся одна минута.\nКогда команда ответит, коснитесь карточки и выберите «Угадали». Если застряли, выберите «Пас».','Read the first card and tap “Start timer”. You have one minute for all three words.\nAfter a correct guess, tap the card and choose “Correct”. If stuck, choose “Pass”.'):
       t('Сначала прочитайте задание. Перед первой подсказкой нажмите «Начать таймер». У команды '+info.seconds+' с на ответ.\nЗасчитайте ответ, только если он прозвучал до сигнала.','Read the prompt first. Tap “Start timer” before giving the first clue. Your team has '+info.seconds+' seconds.\nOnly count answers given before the signal.'),
      relay?t('Если не успели, нажмите «Время вышло». Штрафа за это нет.','If the clock runs out, choose the time-up option. There is no penalty.'):
       t('Если команда не успела, отметьте, что слово не угадали.','If your team runs out of time, mark the word as missed.'))
     if(improv)add('flag',info.finish?t('На сколько шагов идти?','How far do we move?'):t('Сколько очков за ответ?','What does a guess earn?'),
      info.finish?t('За верный ответ фишка идёт на две клетки. Если начинаете ход на прожекторе, удвойте это число.\nСалют даёт ещё два шага, только если фишка на нём остановилась.','A correct guess moves you two spaces. If you start on a spotlight, double that distance.\nFireworks add two more steps only if you land on them.'):
       t('За верный ответ команда получает два очка. За обычный промах штрафа нет.\nПобедит команда, которая первой достигнет выбранной цели.','A correct guess earns two points. An ordinary miss costs nothing.\nThe first team to reach the chosen score wins.'),
      info.finish?t('Клетка «Дубль» позволяет один раз перебросить кубик. Победит тот, кто первым дойдёт до клетки '+info.finish+'.','A retry space lets you reroll once. Reach space '+info.finish+' first to win.'):
       t('Проверьте счёт рядом с названием команды.','Check the total next to your team’s name.'),
      info.finish?t(['Старт хода · Клетка 6','Прожектор · Удвоение','Шаги за ответ · 2 × 2'],['Start turn · Space 6','Spotlight · Double','Steps for a guess · 2 × 2']):
       t(['У команды 5 очков','Угадали · +2','Теперь 7 очков'],['Team has 5 points','Correct · +2','Now you have 7 points']))
     if(improv)add('spark',t('Стоит ли идти на бис?','Try an encore?'),
      info.finish?t('Нажмите «Передать ход», чтобы остаться на своей клетке.\nЕсли выберете «На бис», получите ещё одно задание. Успех продвинет вас на три клетки, промах отбросит на одну.','Tap “End turn” to stay on your space.\nAn encore gives you another prompt. Success moves you three spaces forward and a miss sends you one space back.'):
       t('Нажмите «Передать ход», чтобы сохранить очки.\nВыберите «На бис», если готовы к ещё одному заданию. Успех даст ещё три очка, промах отнимет одно.','End the turn to keep your points.\nAn encore offers another prompt. A correct guess earns three more points, while a miss costs one.'),
      info.finish?t('После задания на бис ход переходит к другой команде. Второго биса подряд нет.','After the encore, the other team plays. You cannot take a second encore.'):
       t('За ход можно выполнить только одно задание на бис.','You can take only one encore per turn.'))
     if(relay)add('plus',t('Как считать очки за ход?','How do we score a turn?'),
      t('Каждое угаданное слово в «Разминке» даёт 1 очко, в «Смекалке» — 2, в «Высшем пилотаже» — 3.\nЗа пас или нарушение вычтите одно очко. Ниже нуля счёт не опустится.','Each correct guess earns 1 on Warm-up, 2 on Medium or 3 on Expert.\nSubtract one for a pass or foul. The score cannot drop below zero.'),
      t('Только за три верных ответа в одном ходу команда получает ещё 2 очка.','The extra 2 points require three correct guesses in the same turn.'),
      t(['«Высший пилотаж» · +3','Пас · −1','Ещё одно слово · +3'],['Expert · +3','Pass · −1','One more word · +3']))
     break
    }
    if(info.example==='market'){
     add('cards',t('Что выгодно продать?','Which find should I sell?'),
      t('За три круга соберите больше монет, чем соперники. Сначала выберите карту из «Находок». Число с плюсом — ваш доход.\nНа снимке «Карта сокровищ» принесёт 5 монет, «Жемчуг» — 6. Прежде чем выбрать, проверьте расходы.','Collect the most coins in three rounds. First, choose a card from “Finds”. The plus sign shows what you earn.\nIn the screenshot, the Treasure map earns 5 coins and a Pearl earns 6. Check your expenses before choosing.'),
      t('За каждую продажу придётся заплатить за место. Откройте «Мои карты» и заранее посмотрите цену прилавков.','Each sale also costs rent. Check stall prices in “My hand” before selling.'))
     add('minus',t('Сколько останется после аренды?','How much do I keep?'),
      t('Теперь выберите карту из «Прилавков». Число с минусом показывает цену места.\nЧтобы узнать, сколько вы заработали, вычтите аренду из цены находки.','Choose a card from “Stalls”. A minus sign marks the rent.\nSubtract that cost from the sale price to find what you earned.'),
      t('Проверьте новое число рядом с надписью «Монеты».','Look for the new total beside “Coins”.'),
      t(['Карта сокровищ · +5','У фонтана · −3','5 − 3 = 2 монеты'],['Treasure map · +5','Fountain · −3','5 − 3 = 2 coins']))
     add('flag',t('Когда лучше продать дешевле?','When is less better?'),
      t('К монетам в кошельке прибавьте цену находки и вычтите аренду. Только теперь проверьте сумму.\nЕсли осталось больше 10 монет, вы потеряете 5. При сумме ровно 10 штрафа нет.','Start with your coins, add the sale price and subtract rent. Only then check the total.\nKeep more than 10 and you lose 5 coins. Exactly 10 is safe.'),
      t('Сравните, сколько останется после всех расходов за каждую из находок.','Compare what each find leaves you after all costs.'),
      t(['Посчитайте выручку','Вычтите аренду','Проверьте, остались ли вы в пределах 10 монет'],['Count your earnings','Subtract the rent','Check if you stayed within 10 coins']))
    }else if(info.example==='council'){
     add('lock',t('Кто забрал ключ?','Who took the key?'),
      t('Прочитайте «Моя роль» втайне от остальных. Гости и Свидетель ищут Похитителя. Ему выгодно запутать остальных.\nВместе выберите одну улику. Хотите узнать, что осталось на месте кражи? Проголосуйте за шкатулку.','Read “My role” in private. The guests and witness look for the thief, who wants to mislead them.\nPick one clue together. Want to inspect the scene of the theft? Vote for the box.'),
      t('До голосования не показывайте свой экран.','Keep your screen private until the vote is over.'),
      t(['Прочитайте свою роль','«Открыть шкатулку»','Сверьте показания с уликой'],['Read your role','Vote to open the box','Check claims against the clue']))
     add('users',t('Как проверить чужую версию?','How can I check a claim?'),
      t('Прочитайте открытую улику. Спросите гостя о детали, которую можно сравнить с чужим рассказом.\nВ свой ход изложите свою версию и нажмите «Слово следующему».','Read the revealed clue. Ask for a detail you can compare with another guest’s story.\nOn your turn, share your account and tap “Pass the floor”.'),
      t('Можно блефовать. Сравните показания с тем, что вы действительно нашли.','Players may bluff. Compare their claims with the evidence you found.'),
     t(['«Я видел след»','«Где он был?»','Сравните ответ с уликой'],['“I saw a mark”','“Where was it?”','Check against the clue']))
     add('flag',t('Как совет выбирает подозреваемого?','Who does the council choose?'),
      t('Тайно выберите гостя в чёрном или в белом. Совет укажет на того, кто получит больше голосов.\nЕсли это Похититель, победят гости. Если совет ошибся, победит Похититель.','Vote privately for the guest in black or white. The council picks the one with more votes.\nIf that is the thief, the guests win. If the council gets it wrong, the thief wins.'),
      t('В примере ниже голоса открыты для подсчёта. В партии вы увидите только итог выбора.','The example shows the votes for practice. In the game you see only the result.'),
     t(['Вспомните ответы обоих','Чья версия не сходится?','Выберите этого гостя'],['Recall both stories','Whose story falls apart?','Vote for that guest']))
    }else if(info.example==='spire'){
     add('spark',t('Какой дар выбрать?','Which blessing helps?'),
      t('За три раунда верните колоколу два голоса. Каждый герой ходит раз за раунд.\nВыберите общий дар. Благословение ремесла прибавит 2 к мастерству, песнь отваги — 2 к смелости.','Restore two voices to the bell in three rounds. Each hero moves once per round.\nChoose a shared gift. The craft blessing adds 2 Craft. The courage song adds 2 Courage.'),
      t('Для центра полезно мастерство. На балконе проверяют смелость.','Craft helps in the centre. The balcony tests Courage.'),
      t(['Мастерство · 2','Благословение ремесла · +2','Теперь мастерство 4'],['Craft · 2','Craft blessing · +2','Now you have 4 Craft']))
     move(t('Можно пройти до двух клеток. В центре на клетке 5 успешная проверка вернёт один голос. На балконе на клетке 3 можно вернуть сразу два.','Move up to two spaces. A successful check at the centre on space 5 earns one voice. The balcony on space 3 can earn both.'),
      t(['Выберите клетку 3','Проверьте смелость','Успех · Два голоса'],['Choose space 3','Make a Courage check','Success · Two voices']))
     add('dice',t('Как сыграть дуэт на балконе?','How do I play a duet?'),
      t('На балконе к броску прибавляется смелость. Знак ≥ показывает, сколько нужно набрать вместе с этим бонусом.\nВычтите смелость из цели, чтобы узнать нужный бросок. Затем нажмите «Бросить кубики».','On the balcony, add Courage to your roll. The number after ≥ is the total you need, including that bonus.\nSubtract Courage from the target to find the minimum roll. Then tap “Roll dice”.'),
      t('Перед броском «Глубокий вдох» добавит 3 к смелости. «Память камня» усиливает мастерство и пригодится в центре.','Before rolling, Deep breath adds 3 Courage. Memory of stone boosts Craft and helps in the centre.'),
      t(['Цель на балконе','Вычтите смелость','Узнайте нужный бросок'],['Balcony target','Subtract Courage','Find the minimum roll']))
    }else if(info.example==='vault'||info.example==='whale'){
     const whale=info.example==='whale'
     add('book',whale?t('Как помочь Лире?','How do we help Lyra?'):t('Где искать ключ?','Where is the key?'),
      whale?t('Кит Лира не слышит эхо льдин. Почините её колокол, чтобы вывести Лиру изо льда.\nПрочитайте «Моя роль» и обсудите подсказки экипажа. Голосуйте за пение, если хотите использовать слух, или за нить, если лучше развито ремесло.','Lyra cannot hear the echoes of the ice. Repair her bell to guide her out.\nRead “My role” and discuss clues. Vote to sing to use Ear, or choose the thread to use Craft.'):
       t('Чтобы вернуть дождь на остров, найдите ключ от затопленной казны.\nПрочитайте «Моя роль» и обсудите подсказки. В архиве пригодится чутьё, а на рифе — ловкость.','Find the key to the flooded vault to bring rain back to the island.\nRead “My role” and share clues. The archive tests Instinct. The reef tests Agility.'),
      whale?t('Если умеете усиливать слух, попробуйте «Спеть в такт сердцу».','If you can boost your Ear, try singing along with the heartbeat.'):
       t('Если можете усилить чутьё, предложите команде «Слушать архив раковин».','If you can boost Instinct, suggest listening to the shell archive.'))
     add('spark',t('Как выбрать способность?','Which ability should I use?'),
      whale?t('Посмотрите, что проверяют перед броском. «Верный тон» даёт +3 к слуху, а «Звёздный атлас» даёт +3 к курсу.\nВ свой ход откройте «Способности» и выберите подходящую до броска.','Check which skill the roll uses. Perfect pitch adds 3 Ear. Star atlas adds 3 Navigation.\nOn your turn, open “Abilities” and pick the right one before rolling.'):
       t('Посмотрите, что проверяют перед броском. «Песнь прибоя» даёт +3 к чутью, а «Стальной дух» даёт +4 к воле.\nВ свой ход откройте «Способности» и выберите подходящую до броска.','Check which skill the roll uses. Song of the surf adds 3 Instinct. Iron spirit adds 4 Resolve.\nOn your turn, open “Abilities” and choose one before rolling.'),
      t('Каждую способность можно применить один раз. Для броска важен только указанный в задании навык.','You can use each ability once. Only the skill in the current check counts toward your roll.'),
      whale?t(['Курс · 1','Звёздный атлас · +3','Бонус к броску · +4'],['Navigation · 1','Star atlas · +3','Roll bonus · +4']):
       t(['Воля · 1','Стальной дух · +4','Бонус к броску · +5'],['Resolve · 1','Iron spirit · +4','Roll bonus · +5']))
     add('dice',t('Сколько должно выпасть?','What do I need to roll?'),
      t('Число после ≥ — цель. Чтобы узнать, сколько нужно выбросить, вычтите из неё бонус за нужный навык.\nНажмите «Бросить кубики». Если сумма равна цели или выше, проверка пройдена.','The number after ≥ is the target. Subtract the bonus for the skill being tested to find the lowest roll you need.\nTap “Roll dice”. Meet or beat the target to pass.'),
      whale?t('Под ледяной аркой к броску прибавится курс. Успех поможет провести Лиру в бухту.','Under the ice arch, add Navigation to the roll. Success guides Lyra into the bay.'):
       t('На рифе к броску прибавится ловкость. При успехе команда найдёт ключ и жемчужину.','At the reef, add Agility to your roll. Success earns your party a key and a pearl.'),
      t(['Проверьте цель','Вычтите свой бонус','Бросьте кубик'],['Find the target','Subtract your bonus','Roll the die']))
    }else if(named('Маяк подо льдом','The Icebound Beacon')){
     add('users',t('Куда идти до темноты?','Where should we go first?'),
      t('За две смены подайте шхуне два сигнала. В каждую смену у каждого игрока одна попытка.\nПрочитайте «Моя роль». Голосуйте за архив, если нужна подсказка, или за причал, чтобы все получили ещё по карте.','Send the ship two signals in two shifts. Each crew member gets one attempt per shift.\nRead “My role”. Vote for the archive for a clue, or the pier for an extra card each.'),
      t('Подсказку в архиве получает первый игрок.','The first player gets the archive clue.'))
     move(t('За ход можно пройти до двух клеток. Кабель даст +2 к заряду, если остановиться прямо над ним.','Move up to two spaces per turn. The cable adds 2 Charge if you stop directly above it.'),
      t(['Найдите кабель по подсказке','Перейдите на эту льдину','Над кабелем · Заряд +2'],['Use a clue to find the cable','Move to that ice floe','Above the cable · Charge +2']))
     add('cards',t('Как подать сигнал?','How do we send a signal?'),
      t('Нажмите на карту детали. Её сила прибавится к вашему заряду до конца партии.\nСложите заряд от кабеля и детали. Вычтите эту сумму из цели после ≥, чтобы узнать, сколько нужно выбросить на кубике.','Tap a part card. Its power adds to your Charge for the rest of the game.\nAdd the charge from the cable and part. Subtract it from the target after ≥ to find the minimum die roll.'),
      t('Перед броском можно включить «Запасной источник» и получить ещё +1 к заряду.','Before rolling, you can activate Backup power to gain 1 more Charge.'),
      t(['Кабель и отражатель','Заряд +4','Бросок вместе с зарядом должен достичь цели'],['Cable and reflector','Charge +4','Your roll plus Charge must meet the target']))
    }else if(named('Часы на пристани','The Pier Clock')){
     add('clock',t('Как попасть на паром?','How do we catch the ferry?'),
      t('Часы остановились за минуту до отплытия. Обсудите, стоит ли ждать сигнала или лучше бежать к причалу.\nНажмите на свой вариант. Если группа решит бежать, придётся бросить два кубика.','The clock stopped a minute before departure. Discuss whether to wait for the signal or run to the pier.\nTap your choice. If the group decides to run, you will roll two dice.'),
      t('Когда все проголосуют, вся группа пойдёт по пути, который набрал больше голосов.','Once everyone has voted, the whole group follows the option with the most votes.'))
     add('dice',t('Успеете добежать?','Will you make it?'),
      t('Нажмите «Бросить кубики». Сложите оба выпавших числа.\nЕсли сумма равна 8 или больше, успеете на паром. Если меньше, он уйдёт без вас.','Tap “Roll dice” and add both numbers.\nA total of 8 or more gets you aboard. Anything lower and the ferry leaves without you.'),
      t('Надпись 2d6 означает два обычных шестигранных кубика.','2d6 means two ordinary six-sided dice.'),
      t(['Бежать к причалу','Выпало 6 и 1','6 + 1 = 7 · Опоздали'],['Run to the pier','Roll 6 and 1','6 + 1 = 7 · Too late']))
    }else if(named('Почта северного ветра','North Wind Mail')){
     add('book',t('Кому отнести письмо?','Who gets the letter?'),
      t('Письмо адресовано тому, кто каждое утро зажигает солнце. Доберитесь до него перед рассветом.\nВыберите «Запустить мельницу», чтобы получить попутный ветер перед подъёмом.','Deliver a letter to the one who lights the sun every morning. Find them before dawn.\nStart the mill to gain a tailwind before you climb.'),
      t('Можно сразу подняться по лестнице из дождя, но тогда ветер вам не поможет.','You can climb the rain ladder immediately, but you will miss the bonus.'))
     add('dice',t('Зачем нужен ветер?','Why start the mill?'),
      t('Для прыжка на облако нужно набрать хотя бы 5. Нажмите «Бросить кубики».\nЕсли вы запустили мельницу, к броску прибавится 2. С лестницы придётся прыгать без бонуса.','You need a total of at least 5 to reach the cloud. Tap “Roll dice”.\nIf you started the mill, add 2 to your roll. A jump from the stairs gets no bonus.'),
      t('Журнал поможет вспомнить, какой путь вы выбрали.','Check the journal to retrace your route.'),
      t(['Выбрали лестницу','Выпало 4 · Без ветра','Четырёх очков мало для прыжка'],['Took the stairs','Roll 4 · No wind','Four is not enough to jump']))
    }else{
     add('book',t('Чей сейчас ход?','Whose turn is it?'),
      t('Посмотрите, чьё имя выделено у стола. Если ход ваш, прочитайте задание и выберите действие под ним.\nЕсли ходит другой игрок, дождитесь его решения.','Check whose name is highlighted at the table. On your turn, read the prompt and choose an action below it.\nIf another player is up, wait for their choice.'),
      t('Прочитайте личные подсказки и скройте их, прежде чем передать устройство.','Read and hide private clues before handing over the device.'),
      t(['Найдите своё имя','Прочитайте задание','Выберите действие под ним'],['Find your name','Read the prompt','Choose an action below it']))
     if(info.vote)add('users',t('Выберите вместе','Decide together'),
      t('Обсудите варианты и нажмите на тот, который вам нравится. У каждого игрока один голос.\nКогда все выберут, игра откроет сцену с наибольшим числом голосов.','Discuss the options and tap your choice. Each player gets one vote.\nOnce everyone has voted, the option with the most votes leads to the next scene.'),
      t('Проголосовали? Дождитесь остальных.','Once you vote, wait for the others.'))
     if(info.board){
      if(named('По крышам','Over the Rooftops'))move(t('При длинном прыжке доступны до трёх шагов. Вы можете остановиться раньше.','A long jump lets you move up to three spaces. You can stop sooner.'))
      else move()
     }
     if(info.cards)add('cards',t('Как выбрать карту?','Pick a card'),
      t('Проверьте название колоды в задании. Чтобы сыграть карту, нажмите на неё. Если нужно передать карту, сначала проверьте имя получателя.\nПри подсчёте очков прибавьте к счёту число со знаком плюс или вычтите число со знаком минус.','Check which deck the task names. Tap a card to play it. When passing a card, check the recipient first.\nWhen scoring, add a positive card value to your total or subtract the cost of a negative card.'),
      t('Если вы лишь передаёте карту, её очки не начисляются.','Passing a card alone does not score its points.'),
      t(['У вас 3 очка','Сыграйте карту +2','3 + 2 = 5 очков'],['You have 3 points','Play a +2 card','3 + 2 = 5 points']))
     if(info.roll){
      if(named('По крышам','Over the Rooftops'))add('dice',t('Как далеко можно прыгнуть?','How far can I jump?'),
       t('Нажмите «Бросить кубики». На 5 или 6 можно прыгнуть на три шага. При любом другом результате доступны один или два шага.\nВыберите подсвеченную крышу, на которой хотите остановиться.','Tap “Roll dice”. A 5 or 6 lets you jump up to three spaces. Any other roll allows one or two steps.\nChoose a highlighted rooftop as your destination.'),
       t('Доберитесь до крыши 25 за пять кругов.','Reach rooftop 25 within five rounds.'))
      else check()
     }
     if(steps.length===1)add('arrow',t('Продолжите историю','Continue the story'),
      t('Нажмите на один из вариантов под текстом сцены.\nОт ваших решений зависит, как продолжится история.','Tap an option beneath the scene description.\nYour choices shape what happens next.'),
      t('Журнал поможет вспомнить предыдущие события.','Review past events in the journal.'))
    }
  }
  return steps
 }
 return {pages}
})()
