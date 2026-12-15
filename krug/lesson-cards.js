'use strict'
// All deals are fictional and independent of the live game.
// Steps are numbered from one, in the same order as LessonContent.pages.
window.lessonCards=function({kind,o={},t,named,pages}){
 const exercises=[]
 const ask=(step,question,before,caption,after,result,choices)=>{
  exercises.push({step,question,scene:{type:'cards',before,after,caption,result},choices})
 }
 const choice=(label,reply,correct=false)=>({label,reply,correct})
 function card(code,reply,correct=false){
  const rank=code.slice(0,-1),suit=code.slice(-1)
  const names={A:['Туз','Ace'],K:['Король','King'],Q:['Дама','Queen'],J:['Валет','Jack']}
  const suits={C:['треф','of clubs'],D:['бубен','of diamonds'],H:['червей','of hearts'],S:['пик','of spades']}
  const label=(names[rank]?t(...names[rank]):rank)+' '+t(...suits[suit])
  return {...choice(label,reply,correct),card:code}
 }
 switch(kind){
  case 'rummy':{
   const extra=Number(o.rummyBuy)===2?2:1
   ask(1,t('Какой картой вы завершите вторую тройку?','Which card completes your second set?'),
    ['7C','7H','7S','QD','QS'],t('Раунд 1. В руке уже есть три семёрки и две дамы.','Round 1. You have three sevens and two queens.'),
    ['7C','7H','7S','QD','QS','QH'],t('Три семёрки и три дамы. Контракт собран!','Three sevens and three queens. Contract complete!'),
    [card('7D',t('Семёрок уже три. Четвёртая не поможет собрать трёх дам.','You already have three sevens. A fourth won’t complete the queens.')),
     card('QH',t('У всех трёх дам одна буква Q. Теперь можно выложить обе тройки вместе.','All three queens share the letter Q. You can now lay down both sets together.'),true),
     card('KD',t('Король совпадает с дамой по масти, но нам нужна ещё одна дама.','The king matches a queen’s suit. Look for another queen.'))])
   ask(2,t('Что сбросить, чтобы сохранить тройку?','What can you discard and keep your set?'),
    ['7C','7S','KS','7D'],t('Раунд 2. Вот часть руки. Вы только что взяли 7♦ из сброса.','Round 2. Here’s part of your hand. You just took 7♦ from the discard pile.'),
    ['7C','7S','7D'],t('Король ушёл в сброс. В руке остались все три семёрки.','The king goes on the discard pile. You keep all three sevens.'),
    [card('7C',t('Без 7♣ у вас останется только пара семёрок.','Without 7♣ you’ll only have a pair of sevens.')),
     card('7S',t('Эта семёрка нужна для тройки. Найдите карту другого достоинства.','You need this seven for the set. Look for a different rank.')),
     card('KS',t('Вы сохранили тройку и закончили ход. Соперник сможет взять K♠.','You kept the set and ended your turn. The next player can take K♠.'),true),
     card('7D',t('Эту карту вы только что взяли из сброса. Сразу вернуть её нельзя.','You just took that discard. You can’t put it straight back.'))])
   ask(3,t('Какой карты не хватает в ряду?','Which card fills the gap in the run?'),
    ['5H','6H','8H'],t('Три семёрки готовы. Соберите ещё ряд из четырёх червей.','Your set of sevens is ready. Make a four-card run of hearts.'),
    ['5H','6H','7H','8H'],t('Теперь червы идут подряд от пятёрки до восьмёрки.','The hearts now run from five through eight.'),
    [card('7D',t('Число подходит, но все карты ряда должны быть червами.','The number fits, but this run needs hearts throughout.')),
     card('9H',t('Девятка продолжит ряд справа. Между 6♥ и 8♥ останется пропуск.','The nine fits after the eight but leaves a gap between 6♥ and 8♥.')),
     card('7H',t('7♥ встаёт между 6♥ и 8♥. Можно выложить одновременно тройку и ряд.','7♥ fits between 6♥ and 8♥. Lay down the set and run together.'),true)])
   ask(4,t('Сколько карт вы получите за покупку?','How many cards do you get for buying?'),
    ['9D'],t('Играют трое. Соперник выбрал колоду. Вам предложили 9♦.','Three players. A rival chose the stock. You are offered 9♦.'),
    ['9D',...Array(extra).fill('back')],extra===2?
     t('Вы получили 9♦ и две закрытые карты. Ход у соперника.','You get 9♦ and two face-down cards. It is still your rival’s turn.'):
     t('Вы получили 9♦ и одну закрытую карту. Ход у соперника.','You get 9♦ and one face-down card. It is still your rival’s turn.'),
    [choice('1',t('При покупке к сбросу добавляют карты из колоды.','A purchase includes cards from the stock too.')),
     choice('2',extra===1?t('Оставьте обе карты. Сейчас ничего сбрасывать не нужно.','Keep both cards. You don’t discard now.'):
      t('К девятке добавляют две карты. Посчитайте и саму девятку.','This table adds two cards from the stock. Count the nine as well.'),extra===1),
     choice('3',extra===2?t('Девятка плюс две карты из колоды. Сбрасывать будете в свой ход.','The nine plus two cards from the stock. You’ll discard on your turn.'):
      t('Обычный добор получит соперник. Вам достанутся 9♦ и одна карта из колоды.','Your rival gets the regular draw. You get the nine and one extra card.'),extra===2)])
   ask(5,t('Какую карту можно доложить к этому ряду?','Which card can you add to this run?'),
    ['4S','5S','6S','7S'],t('Ваш контракт на столе. У соседа выложен ряд пик.','Your contract is down. A rival has this run of spades.'),
    ['3S','4S','5S','6S','7S'],t('Теперь ряд соседа начинается с 3♠. У вас осталось две карты.','The run now starts with 3♠. You have two cards left.'),
    [card('3S',t('3♠ подходит слева. Если больше нечего доложить, сбросьте одну из двух оставшихся карт.','The three fits on the left. If you can’t add anything else, discard one of your two remaining cards.'),true),
     card('5S',t('Пятёрка уже есть в ряду. Две одинаковые карты подряд нарушат порядок.','The run already has a five. Repeating a rank breaks the sequence.')),
     card('8C',t('Справа нужна восьмёрка пик. Эта восьмёрка трефовая. Проверьте другой конец ряда.','You need the eight of spades on the right. This is a club. Try the other end.'))])
   ask(6,t('Сколько штрафных очков вы получите?','How many penalty points will you get?'),
    ['AS','7D','JC'],t('Соперник вышел. У вас на руках туз, семёрка и валет.','A rival went out. You still hold an ace, a seven and a jack.'),
    ['JC','AS','7D'],t('Валет 10 + туз 11 + семёрка 7 = 28 очков.','Jack 10 + ace 11 + seven 7 = 28 points.'),
    [choice('18',t('За туза всегда начисляют 11 очков. Сложите 11, 7 и 10.','An ace always costs 11 points. Add 11, 7 and 10.')),
     choice('27',t('Валет стоит 10, а туз на одно очко дороже.','A jack costs 10. An ace costs one point more.')),
     choice('28',t('К вашему счёту прибавится 28. Соперник закончил раунд без карт и получает ноль.','Add 28 to your total. Your rival finished with an empty hand and scores zero.'),true)])
   break
  }
  case 'durak':
   ask(1,t('С чего зайти, чтобы сохранить оба козыря?','Which lead saves both trumps?'),
    ['10D','JS','QD'],t('Козырь ♦. Ваша очередь начинать.','Diamonds are trump. You lead.'),
    ['JS'],t('На столе J♠. Обе бубны остались в руке.','J♠ is on the table. You kept both diamonds.'),
    [card('10D',t('Это бубна. Для защиты останется только один козырь.','That is a diamond. You would have only one trump left.')),
     card('JS',t('Пики здесь не козыри. Обеими бубнами можно будет отбиться.','Spades are a plain suit. Both diamonds are available for defence.'),true),
     card('QD',t('Дама бубен сама козырь. Посмотрите на значки под буквами.','The queen of diamonds is a trump. Check the symbol under each letter.'))])
   ask(3,t('Какую карту можно подкинуть?','Which card can you throw in?'),
    ['10C','KC'],t('Соперник отбил 10♣ королём K♣.','Your opponent covered 10♣ with K♣.'),
    ['10C','KC','KH'],t('На столе ещё один король. Его тоже нужно побить.','Another king lands on the table and must be covered.'),
    [card('AC',t('Трефы совпали, но на столе нет туза. Здесь важны числа и буквы.','Clubs match, but there is no ace on the table. Look at numbers and letters.')),
     card('JD',t('На столе нет валета. Подойдёт десятка или король.','There is no jack on the table. Look for a ten or king.')),
     card('KH',t('Король уже есть среди ответов. Масть второго короля может быть любой.','The reply was a king, so you can add a king of any suit.'),true)])
   ask(4,t('Чем отбиться, чтобы ходить следующим?','Which card lets you defend and lead next?'),
    ['KS'],t('Козырь ♦. На вас пошли с K♠. Больше не подкинут.','Diamonds are trump. You face K♠ with no more cards coming.'),
    ['KS','9D'],t('9♦ бьёт K♠. Карты уходят в отбой, ход ваш.','9♦ beats K♠. Both cards go out of play and you lead.'),
    [card('9D',t('Даже младший козырь бьёт короля другой масти.','Even a low trump beats a king of a plain suit.'),true),
     card('QS',t('Пики подходят, но дама младше короля.','The suit matches, but the queen is lower than the king.')),
     card('AH',t('Туз старше, но червы здесь не козыри. Ищите бубну.','An ace is higher, but hearts are not trump. Look for a diamond.'))])
   break
  case 'war':{
   const down=o.warTie==='down'
   ask(2,t('Следом открыли J♦ и K♣. Сколько карт заберёт король?','J♦ and K♣ come next. How many cards does the king win?'),
    ['8C','8H'],t('Первая пара за игру — две восьмёрки. Начался спор.','You both flipped eights on the first turn. A tie!'),
    ['8C','8H','JD','KC'],down?t('Четыре открытые и ещё две закрытые. Всего шесть.','Four face up and two face down make six.'):
     t('Обе восьмёрки, валет и король уходят в одну стопку.','Both eights, the jack and the king go to one pile.'),
    [choice('2',t('Обе восьмёрки остались на столе. Король забирает и их.','The eights stayed on the table. The king takes them too.')),
     choice('4',down?t('Вы посчитали открытые карты. Каждый ещё положил по одной закрытой.','You counted the visible cards. Each player also put one face down.'):
      t('По две карты от каждого. Обе пары забирает король.','Two cards from each player. The king takes both pairs.'),!down),
     choice('6',down?t('Две восьмёрки, две закрытые и две новые открытые карты.','Two eights, two hidden cards and two new face-up cards.'):
      t('В этом варианте без закрытых карт. На столе только две пары.','There are no hidden cards in this variant. Only two pairs are in play.'),down)])
   ask(3,t('У вас было 8 карт. Сколько станет после этого хода?','You started the turn with 8 cards. How many will you have now?'),
    ['6S','AH'],t('Вы открыли 6♠ из своей стопки. Соперник открыл A♥.','You flipped 6♠ from your pile. Your opponent flipped A♥.'),
    ['back','back'],t('Обе карты под вашей стопкой. Теперь их 9.','Both cards go under your pile. You now have 9.'),
    [choice('7',t('Осталось семь, но шестёрка бьёт туза. Обе карты возвращаются к вам.','Seven remain, but the six beats the ace. Add both cards to your pile.')),
     choice('9',t('Сначала вы открыли одну карту, затем получили две. 8 − 1 + 2 = 9.','You flipped one card and collected two. 8 − 1 + 2 = 9.'),true),
     choice('10',t('Шестёрка уже входила в ваши восемь карт. Прибавился только чужой туз.','Your six was already among the eight. Only the ace is new.'))])
   break
  }
  case 'ochko':{
   const goal=o.threshold??21,bank=o.banker==='yes',sum=goal-4
   // Leave exactly four points to the target, even under a custom limit.
   const hand=[['9S','JD'],['6S','6D'],['7S','6D'],['8S','6D'],['9S','6D'],['10S','6D'],
    ['10S','7D'],['10S','8D'],['10S','9D'],['10S','10D'],['AS','10D']][goal-15]
   ask(2,t('С какой новой картой получится ровно '+goal+'?','Which draw would bring you to exactly '+goal+'?'),
    hand,t('У вас '+sum+' очков. Представьте, что берёте ещё одну карту.','You have '+sum+' points. Imagine drawing one more card.'),
    [...hand,'KH'],t('Король добавил 4. Получилось ровно '+goal+'.','The king added 4. You hit '+goal+' exactly.'),
    [card('JC',t('Валет прибавит 2. Получится '+(sum+2)+', ещё двух очков не хватит.','A jack adds 2 for a total of '+(sum+2)+'. Still two short.')),
     card('KH',t('Король даёт 4 очка. '+sum+' + 4 = '+goal+'.','A king scores 4. '+sum+' + 4 = '+goal+'.'),true),
     card('AH',t('Туз прибавит 11. Сумма '+(sum+11)+' уже выше цели.','An ace adds 11. The total of '+(sum+11)+' would be a bust.'))])
   ask(3,bank?t('У банкира 8♦ и 6♠. Кто выиграл?','The banker has 8♦ and 6♠. Who wins?'):
     t('У соперника 8♦ и 6♠. Кто выиграл?','Your rival has 8♦ and 6♠. Who wins?'),
    ['10H','KC'],t('Вы играете вдвоём. Вы остановились с десяткой и королём.','Two players. You stand with a ten and a king.'),
    ['10H','KC','8D','6S'],bank?t('10 + 4 = 8 + 6. При равенстве выигрывает банкир.','10 + 4 = 8 + 6. The banker wins the tie.'):
     t('10 + 4 = 8 + 6. У обоих по 14 очков.','10 + 4 = 8 + 6. Both hands score 14.'),
    [choice(t('Я','Me'),t('Король даёт 4 очка. Ваша десятка с королём стоит столько же, сколько 8 и 6.','The king scores 4. Your ten and king tie with 8 and 6.')),
     choice(bank?t('Банкир','Banker'):t('Соперник','Rival'),bank?t('Обе суммы равны 14. При равенстве банкир забирает победу.','Both totals are 14. A tie goes to the banker.'):
      t('У соперника тоже 14. Без банкира одинаковые суммы равны по силе.','Your opponent also has 14. Without a banker, equal totals tie.'),bank),
     choice(t('Оба','Both'),bank?t('Суммы равны, но за столом с банкиром ничья в его пользу.','The totals match, but the banker wins ties.'):
      t('Оба набрали 14 без перебора. Здесь нет банкира, победа общая.','Both players have 14 without going over. With no banker, they share the win.'),!bank)])
   break
  }
  case 'match':
   ask(2,t('Что сыграть, чтобы сменить масть на трефы?','What can you play to switch to clubs?'),
    ['QD'],t('На столе дама бубен. В руке ещё несколько треф.','The top card is a queen of diamonds. You hold several clubs.'),
    ['QD','QC'],t('Теперь следующему игроку нужны трефы или дама.','The next player needs a club or a queen.'),
    [card('10D',t('Десятку бубен сыграть можно, но масть останется прежней.','The ten of diamonds is legal, but it keeps the suit unchanged.')),
     card('10C',t('Масть нужна именно эта, но десятка не совпадает с дамой.','You want clubs, but a ten cannot match this queen.')),
     card('QC',t('Дамы совпадают по букве Q. Теперь на столе трефы.','The queens share the same rank. Clubs are now in play.'),true)])
   ask(3,t('Вы взяли 7♥. Можно сразу её сыграть?','You draw 7♥. Can you play it now?'),
    ['QD','KS'],t('На столе 7♣. Вот ваши карты до добора.','The top card is 7♣. Here is your hand before drawing.'),
    ['QD','KS','7H'],t('7♥ у вас в руке. 7♣ остаётся на столе.','You keep 7♥. The 7♣ stays on the table.'),
    [choice(t('Да','Yes'),t('Число совпало, но добор уже закончил ваш ход.','The rank matches, but drawing already ended your turn.')),
     choice(t('Нет','No'),t('7♥ остаётся в руке. На следующем ходу проверьте новую карту на столе.','Keep 7♥ in hand. Check the new top card on your next turn.'),true)])
   break
  case 'eights':{
   const wild=o.wild??'8',free=o.drawRule==='choice',until=o.drawRule==='until'
   // Use ordinary ranks in matching, drawing and blocked-hand examples.
   const number=wild==='5'?'6':'5',face=wild==='Q'?'K':'Q',other=wild==='9'?'10':'9'
   ask(1,t('Какую карту можно сыграть прямо сейчас?','Which card can you play right now?'),
    [number+'H'],t('На столе '+number+'♥. В руке три карты.','Top card is '+number+'♥. You hold three cards.'),
    [number+'H',number+'S'],t('На столе пики. Число осталось тем же.','The suit changes to spades. The number stays the same.'),
    [card(face+'D',t('Бубны тоже красные, но это другая масть. Число тоже не совпало.','Diamonds are red too, but the suit and rank are different.')),
     card(number+'S',t('Числа совпали. Так можно сменить червы на пики.','The numbers match. You can switch hearts to spades.'),true),
     card(other+'C',t('Здесь нет ни червей, ни числа '+number+'. Цвет карты не важен.','This is neither a heart nor a '+number+'. Colour alone does not matter.'))])
   ask(3,t('Подошедшая карта пришла из колоды. Кому ходить?','You just drew a match. Whose turn is it?'),
    [other+'D','back'],t('Слева '+other+'♦ на столе. Из колоды вы взяли '+number+'♦.','On the left is '+other+'♦ on the table. You drew '+number+'♦.'),
    free?[other+'D']:[other+'D',number+'D'],free?t('Добор закончен. '+number+'♦ остаётся у вас в руке.','Your turn ends. You keep '+number+'♦ in hand.'):
     t('Вы кладёте '+number+'♦ поверх '+other+'♦. Теперь ходит соперник.','You play '+number+'♦ on '+other+'♦. Now your opponent plays.'),
    [choice(t('Мне','Me'),free?t('Масть подошла, но в этой партии добор завершает ход.','The suit matches, but drawing ends your turn in this game.'):
      until?t('Добор остановился на подходящей карте. Нажмите на неё, чтобы завершить ход.','Drawing stopped at a match. Tap it to finish your turn.'):
       t('Вы взяли бубну к бубне. Сыграйте её в этот же ход.','You drew a diamond on a diamond. Play it on this turn.'),!free),
     choice(t('Сопернику','My rival'),free?t('В этой партии можно взять карту вместо хода. Даже подходящую оставьте до своей очереди.','Drawing replaces your play here. Even a match stays in your hand until your next turn.'):
      t('Сначала сыграйте новую бубну. Только после этого ход перейдёт дальше.','Play your new diamond first. Then your turn ends.'),free)])
   const penalty=10+Number(number)
   ask(4,t('Сколько штрафных очков в этих картах?','How many penalty points are in this hand?'),
    [number+'S',face+'C'],t('Представьте, что никто больше не может сыграть или добрать.','Suppose nobody can play or draw any more.'),
    [face+'C',number+'S'],t(face+'♣ даёт 10, '+number+'♠ ещё '+number+'. Всего '+penalty+'.',face+'♣ counts 10 and '+number+'♠ adds '+number+'. Total '+penalty+'.'),
    [choice(String(penalty),t('Фигура стоит 10, а вторая карта считается по числу на ней.','A face card counts 10. The number card counts at face value.'),true),
     choice(String(50+Number(number)),t('Штраф 50 даёт только особая карта '+wild+'. Здесь её нет.','Only the wild rank '+wild+' costs 50. Neither card here is wild.')),
     choice('10',t('Вы посчитали только фигуру. Прибавьте ещё '+number+'.','You counted only the face card. Add another '+number+'.'))])
   break
  }
  case 'marriage':
   ask(1,t('Вы забрали обе карты. Сколько очков прибавится?','You took both cards. What do you score?'),
    ['QS','AS'],t('Соперник зашёл с дамы, вы ответили тузом пик.','Your opponent led the queen. You replied with the ace of spades.'),
    ['AS','QS'],t('Туз и дама вместе приносят 14 очков.','The ace and queen are worth 14 points together.'),
    [choice('11',t('Это стоимость туза. За даму тоже положены очки.','That counts the ace alone. Remember the queen too.')),
     choice('14',t('Туз даёт 11, дама ещё 3. Взятка стоит 14.','The ace adds 11 and the queen 3. This trick is worth 14.'),true),
     choice('15',t('Четыре очка даёт король. Дама стоит на одно меньше.','A king scores four. A queen scores one less.'))])
   ask(4,t('Какая дама составит марьяж на 40 очков?','Which queen makes a 40-point marriage?'),
    ['KS','KH'],t('Козырь ♥. У вас есть взятка, колода открыта. Вы заходите.','Hearts are trump. You have a trick, the deck is open and you lead.'),
    ['KH','QH'],t('Объявите червы и зайдите с K♥ или Q♥. Бонус +40.','Declare hearts and lead K♥ or Q♥ for a 40-point bonus.'),
    [card('QS',t('Пиковая пара есть, но пики не козыри. Она принесёт 20.','Spades make a pair, but not a trump pair. It scores 20.')),
     card('QD',t('Для бубнового марьяжа нужен король бубен.','You need the king of diamonds for that marriage.')),
     card('QH',t('Король и дама червей совпали по козырной масти.','The king and queen of hearts form a trump marriage.'),true)])
   ask(5,t('Какой картой вы обязаны ответить?','Which reply is required?'),
    ['QD'],t('Колода закрыта, козырь ♣. На столе Q♦.','The stock is closed, clubs are trump and Q♦ was led.'),
    ['QD','AD'],t('Туз бубен забирает взятку. Козырь остался в руке.','The ace of diamonds takes the trick. You kept your trump.'),
    [card('AD',t('Есть старшая бубна, значит, нужно перебить даму именно ей.','You have a higher diamond, so you must beat the queen with it.'),true),
     card('9D',t('Масть совпала, но у вас есть старшая бубна. Нельзя уступать взятку.','The suit matches, but you have a higher diamond and must use it.')),
     card('AC',t('Трефы козырные, но бить ими можно только при отсутствии бубен.','Clubs are trump, but you can trump only if you have no diamonds.'))])
   break
  case 'poker':{
   ask(2,t('С какой пятой картой получится стрит?','Which fifth card makes a straight?'),
    ['9D','10S','JC','QH','back'],t('Проверьте, какие числа и буквы идут подряд.','Look at the order of the four visible ranks.'),
    ['9D','10S','JC','QH','KS'],t('От девятки до короля пять карт без пропусков.','Five ranks in a row from nine to king.'),
    [card('JS',t('Это второй валет. Получится пара, а для стрита нужны разные карты по порядку.','A second jack gives you a pair. A straight needs five different ranks in order.')),
     card('KS',t('Король идёт сразу после дамы. Масти для стрита могут быть разными.','The king follows the queen. Suits can differ in a straight.'),true),
     card('AS',t('Между дамой и тузом пропущен король.','The king is missing between queen and ace.'))])
   if(o.drawLimit!==0){
    ask(o.betting==='fixed'?4:3,t('Какую одну карту заменить, чтобы сохранить обе пары?','Which one card can you replace and keep both pairs?'),
     ['JD','6C','10H','JS','6D'],t('В руке два валета и две шестёрки.','You hold two jacks and two sixes.'),
     ['JD','6C','JH','JS','6D'],t('Допустим, пришёл J♥. Три валета и две шестёрки — фулл-хаус.','Suppose J♥ arrives. Three jacks and two sixes make a full house.'),
     [card('JD',t('Валет бубен составляет пару с валетом пик. Оставьте их вместе.','Keep the jack of diamonds together with the jack of spades.')),
      card('6C',t('Шестёрка треф нужна в паре с бубновой шестёркой.','The six of clubs pairs with the six of diamonds.')),
      card('10H',t('У десятки нет пары. После её замены у вас останутся как минимум две пары.','The ten has no partner. Replacing it leaves you at least two pairs.'),true),
      card('JS',t('Уберёте этого валета и потеряете пару валетов.','Discarding this jack would break up the pair of jacks.')),
      card('6D',t('Если отдать шестёрку бубен, в руке останется только пара валетов.','Replacing the six of diamonds breaks the pair of sixes.'))])
   }
   ask(pages.length,t('У соперника пара дам и туз. Кто победит?','Your rival has two queens and an ace. Who wins?'),
    ['KC','5D','KH','7S','2C'],t('Это ваши пять карт. У соперника нет второй пары.','These are your five cards. Your rival has no second pair.'),
    ['KC','KH','QD','QS'],t('Слева ваши короли, справа дамы соперника. Победа за вами.','Your kings on the left beat the queens on the right.'),
    [choice(t('Я','Me'),t('Сначала сравнивают пары. Короли старше дам, поэтому туз соперника уже ничего не решает.','Compare pairs first. Kings beat queens, so the rival’s ace never comes into play.'),true),
     choice(t('Соперник','My rival'),t('Туз важен только при равных парах. Ваша пара старше.','The ace matters only if both pairs have the same rank. Your pair is higher.')),
     choice(t('Ничья','Tie'),t('Обе руки содержат по паре, но короли сильнее дам.','Both hands have a pair, but kings outrank queens.'))])
   break
  }
  case 'cards':{
   const train=named('Ночной поезд','Night Train')
   if(train){
    ask(2,t('Как показать вопрос о письме всему купе?','How can the whole compartment see the letter prompt?'),
     ['6C','JS','6H'],t('Вы выбрали 6♣. Вопрос на ней пока видите только вы.','You selected 6♣. Only you can see its prompt so far.'),
     ['6C'],t('Всем видно письмо из завтрашнего дня. Придумайте адресата.','Everyone sees the letter dated tomorrow. Name its recipient.'),
     [choice(t('Сбросить','Discard'),t('В сбросе письмо будет лежать рубашкой вверх.','Discarding leaves the letter face down.')),
      choice(t('На стол','Play face up'),t('Вопрос открыт всем. Прочитайте его и начните рассказ.','The prompt is public. Read it aloud and start the story.'),true),
      choice(t('Передать ход','End turn'),t('Ход сменится, но письмо останется у вас в руке.','The turn will pass, but the letter will stay in your hand.'))])
    ask(4,t('Как передать рассказ соседу?','How do you let the next storyteller take over?'),
     ['6C'],t('Вы сказали, что внутри письма лежал ключ. Сосед готов продолжить.','You found a key in the letter. Your neighbour is ready to continue.'),
     ['6C','10C'],t('Сосед выкладывает 10♣. Какую дверь открывает старый ключ?','Your neighbour plays 10♣. What door does the old key open?'),
     [choice(t('Передать ход','End turn'),t('Теперь сосед может выложить свою карту и связать вопрос с ключом.','Now your neighbour can play a card and connect the next prompt to the key.'),true),
      choice(t('Взять карту','Draw card'),t('У вас станет на одну карту больше, а ход останется вашим.','That adds a card to your hand and keeps the turn with you.')),
      choice(t('Завершить партию','End game'),t('Эта кнопка хозяина остановит игру для всех. Сосед не сможет продолжить.','This host action ends play for everyone. Your neighbour would be unable to continue.'))])
   }else{
    ask(2,t('Как отдать червового туза только Ане?','How do you pass the ace of hearts just to Anna?'),
     ['9D','AH','KS'],t('Вы выбрали A♥. За столом трое.','You selected A♥ at a table of three.'),
     ['9D','KS'],t('Аня получила A♥. Другой игрок не увидел карту.','Anna received A♥. The other player did not see the card.'),
     [choice(t('На стол','Play face up'),t('На столе туз будет виден всем троим.','Playing it face up would reveal the ace to all three players.')),
      choice(t('Сбросить','Discard'),t('Карта уйдёт в закрытый сброс. Аня её не получит.','The ace would go to the hidden discard pile. Anna would not get it.')),
      choice(t('Выбрать Аню','Select Anna'),t('Выберите Аню в разделе «Передать взакрытую». Туз перейдёт в её руку.','Select Anna under “Give face down”. The ace goes into her hand.'),true)])
    ask(3,t('Колода пуста. Как снова взять карту?','The deck is empty. How can you draw again?'),
     ['back','back'],t('В сбросе есть две закрытые карты.','There are two face-down cards in the discard pile.'),
     ['back','8S'],t('Одна карта осталась в колоде. Вы взяли 8♠.','One card remains in the deck. You drew 8♠.'),
     [choice(t('Замешать сброс','Shuffle discard'),t('Закрытые карты вернутся в колоду. Теперь нажмите «Взять карту».','Discards return to the deck. Now tap “Draw card”.'),true),
      choice(t('В сброс','Discard'),t('Так вы уберёте карту со стола. Колода останется пустой.','This clears a card from the table. The deck would still be empty.')),
      choice(t('Передать ход','End turn'),t('Ход перейдёт дальше, но карты из сброса сами в колоду не вернутся.','The turn would pass, but the discard pile would stay where it is.'))])
   }
   break
  }
 }
 return exercises
}
