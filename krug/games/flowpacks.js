'use strict'

// Each call creates fresh, editable data. The runner needs only the resulting JSON.
window.flowPacks = function flowPacks(t) {
  const role = (name,team='',secret='',visibility='owner',count=1) => ({name,team,secret,visibility,count})
  const pair = () => [role(t('Игрок','Player'),'','','all',2)]
  const stat = name => ({name,value:0})
  const card = (name,value,count=12) => ({name,value,count})
  const option = (label,next) => ({label,next})
  const node = (id,col,row,type,title,text,props={}) =>
    ({id,x:40+270*col,y:40+165*row,type,title,text,...props})
  const check = (id,col,row,title,source,op,amount,next,otherwise) =>
    node(id,col,row,'check',title,'',{source,stat:0,op,amount,key:'',next,otherwise})
  const effect = (id,col,row,title,action,amount,next,props={}) =>
    node(id,col,row,'effect',title,'',{action,audience:'turn',stat:0,amount,key:'',next,...props})
  const turn = (id,col,row,next) =>
    node(id,col,row,'turn',t('Передать ход','Pass the turn'),'',{next})
  const pack = (title,description,nodes,props={}) => ({
    game:'flow',version:1,title,description,start:'n1',
    roles:[role(t('Игрок','Player'),'','','all')],
    stats:[stat(t('Очки','Points'))],items:[],cards:[],deal:0,
    board:{kind:'none',w:5,h:5},bots:'random',nodes,...props
  })

  const blank = pack(t('Моя игра','My game'),t('Первая сцена и финал.','An opening scene and an ending.'),[
    node('n1',0,0,'scene',t('Начало','Opening'),t('На столе лежит запечатанное письмо.','A sealed letter lies on the table.'),{
      mode:'turn',options:[option(t('Открыть письмо','Open the letter'),'n2')]
    }),
    node('n2',1,0,'end',t('Финал','Ending'),t('В конверте приглашение в новую игру.','Inside is an invitation to a new game.'))
  ])

  const quest = pack(t('Маяк подо льдом','The Icebound Beacon'),
    t('Соберите команду и подайте два сигнала пропавшему судну.','Gather a crew and send two signals to a missing ship.'),[
    node('n1',0,1,'scene',t('Ледяная бухта','Ice Bay'),
      t('Шхуна «Ива» потеряла курс. Чтобы провести её через льды, за две смены подайте хотя бы два сигнала. В каждую смену у каждого будет одна попытка. До темноты можно осмотреть одно место. Куда идём?',
        'The Willow is adrift. Send at least two signals over two watches to guide her through the ice. Everyone gets one attempt per watch. We have time to search one place before dusk. Where do we go?'),{
        mode:'vote',options:[
          option(t('Архив • подсказка первому игроку','Archive • a clue for the first player'),'n2'),
          option(t('Причал • ещё по одной карте','Pier • one extra card each'),'n3')]
      }),
    effect('n2',1,0,t('Записка смотрителя','Keeper’s note'),'note',0,'n4',{
      key:t('Под клеткой 5 проложен кабель. Остановись там, чтобы навсегда получить +2 к заряду. Передай остальным!',
            'A cable runs below space 5. Stop there for a permanent +2 charge. Pass it on!')
    }),
    effect('n3',1,2,t('Запасные детали','Spare parts'),'draw',1,'n4',{audience:'all'}),
    node('n4',2,1,'move',t('Поиск кабеля','Find the cable'),
      t('Проверьте свою роль и записи. Перейдите на соседнюю льдину или на две клетки дальше. Если остановитесь над кабелем, заряд вырастет на 2.',
        'Read your role and notes. Move one or two spaces over the ice. Stop over the cable to gain 2 charge.'),{steps:2,next:'n5'}),
    check('n5',3,1,t('Над кабелем?','Above the cable?'),'cell','eq',5,'n6','n7'),
    effect('n6',4,0,t('Подключить кабель','Connect the cable'),'add',2,'n7',{stat:1}),
    node('n7',5,1,'card',t('Сборка фонаря','Assemble the lamp'),
      t('Установите одну деталь. Её сила прибавится к вашему заряду до конца игры.',
        'Fit one part. Add its power to your charge for the rest of the game.'),{stat:1,next:'n8'}),
    node('n8',0,4,'roll',t('Вспышка','Flash'),
      t('Бросьте кубик и прибавьте заряд. Семь и больше — вся команда получает один сигнал.',
        'Roll the die and add your charge. On a total of seven or more the crew gains one signal.'),{
        expr:'d6',stat:1,amount:7,next:'n9',otherwise:'n10'
      }),
    effect('n9',1,3,t('Сигнал принят','Signal received'),'add',1,'n10',{audience:'all'}),
    turn('n10',2,4,'n11'),
    check('n11',3,4,t('Обе смены прошли?','Both watches over?'),'round','ge',3,'n12','n4'),
    check('n12',4,4,t('Есть два сигнала?','Two signals?'),'stat','ge',2,'n13','n14'),
    node('n13',5,3,'end',t('Ответный огонь','A light answers'),
      t('Два огонька мигают в ответ. К рассвету «Ива» уже у причала. Команда победила!',
        'Two lights blink back. By dawn the Willow is at the pier. The crew wins!'),{victory:'all'}),
    node('n14',5,5,'end',t('Тишина в эфире','Radio silence'),
      t('Вьюга закрыла горизонт. Сигналов не хватило. На рассвете придётся выйти на поиски.',
        'A blizzard hides the horizon. Too few signals made it through. A search party will leave at dawn.'))
  ],{
    roles:[
      role(t('Штурман','Navigator'),t('Вахта','Watch'),
        t('Кабель проходит по средней полосе карты. Сверьте своё наблюдение с другими.',
          'The cable crosses the middle row of the chart. Compare notes with the others.')),
      role(t('Механик','Engineer'),t('Вахта','Watch'),
        t('По схеме кабель проложен в среднем столбце карты. Расскажите об этом команде.',
          'The blueprint shows the cable in the middle column. Tell the crew.'),'team'),
      role(t('Матрос','Sailor'),t('Палуба','Deck'),
        t('Вы сбили лёд во всех четырёх углах. Там кабеля нет.',
          'You chipped the ice off all four corners. No cable there.'),'team')
    ],
    stats:[stat(t('Сигналы','Signals')),stat(t('Заряд','Charge'))],
    items:[t('Атлас бухты','Bay chart')],
    abilities:[{name:t('Запасной источник','Backup power'),stat:1,amount:1,uses:1}],
    achievements:[
      {id:'archive',title:t('По следам смотрителя','In the keeper’s footsteps'),trigger:'node',node:'n2'},
      {id:'rescue',title:t('Спасатели «Ивы»','Willow rescue crew'),trigger:'win'}
    ],
    cards:[card(t('Линза','Lens'),1),card(t('Отражатель','Reflector'),2),card(t('Аккумулятор','Battery'),3)],
    deal:2,board:{kind:'square',w:3,h:3},bots:'high'
  })

  const cards = pack(t('Семь узлов','Seven Knots'),
    t('За три раунда наберите семь очков без перебора.','Score seven points in three rounds without going over.'),[
    node('n1',0,1,'card',t('Выберите карту','Choose a card'),
      t('Три раунда, по одной карте за ход. Число на карте прибавляется к счёту. Сумма больше семи сразу сгорает. После третьего раунда побеждает игрок с наибольшим счётом.',
        'Play one card per turn for three rounds. Add its value to your score. Go over seven and drop straight to zero. Highest score after the third round wins.'),{stat:0,next:'n2'}),
    check('n2',1,1,t('Больше семи?','Over seven?'),'stat','ge',8,'n3','n4'),
    effect('n3',2,0,t('Обнулить счёт','Reset score'),'set',0,'n4'),
    turn('n4',3,1,'n5'),
    check('n5',4,1,t('Три раунда сыграны?','Three rounds played?'),'round','ge',4,'n6','n1'),
    node('n6',5,1,'end',t('Сверяем узлы','Count the knots'),
      t('Победил тот, кто ближе всех к семи. При равном счёте победу делят.',
        'Closest to seven wins. Tied players share victory.'),{victory:'score'})
  ],{
    roles:pair(),cards:[
      card(t('Петля','Loop'),1),card(t('Бант','Bow'),2),card(t('Коса','Braid'),3),
      card(t('Цепочка','Chain'),4),card(t('Сеть','Net'),5)
    ],deal:4
  })

  const race = pack(t('По крышам','Over the Rooftops'),
    t('Бросайте кубик и доберитесь до последней крыши первыми.','Roll the die and be the first to reach the last rooftop.'),[
    node('n1',0,1,'roll',t('Попутный ветер','Tailwind'),
      t('Цель — крыша 25. У вас пять кругов до рассвета. На 5 или 6 можно прыгнуть на три клетки, иначе на две.',
        'Reach rooftop 25 before sunrise in five rounds. A 5 or 6 lets you jump up to three spaces, any other roll up to two.'),{
        expr:'d6',stat:-1,amount:5,next:'n2',otherwise:'n3'
      }),
    node('n2',1,0,'move',t('Длинный прыжок','Long jump'),
      t('Выберите крышу в пределах трёх шагов. Финиш на крыше 25.',
        'Pick a roof within three steps. Finish on rooftop 25.'),{steps:3,next:'n4'}),
    node('n3',1,2,'move',t('Обычный прыжок','Short jump'),
      t('Выберите крышу в пределах двух шагов. Финиш на крыше 25.',
        'Pick a roof within two steps. Finish on rooftop 25.'),{steps:2,next:'n4'}),
    check('n4',2,1,t('Крыша 25?','Rooftop 25?'),'cell','eq',25,'n5','n7'),
    effect('n5',3,0,t('Вручить кубок','Award the trophy'),'add',1,'n6'),
    node('n6',4,0,'end',t('Финиш!','Finish!'),
      t('Кубок у первого на последней крыше. Остальным пора спускаться к завтраку.',
        'First to the last rooftop takes the trophy. Time to climb down for breakfast.'),{victory:'turn'}),
    turn('n7',3,2,'n8'),
    check('n8',4,2,t('Уже рассвет?','Sunrise yet?'),'round','ge',6,'n9','n1'),
    node('n9',5,2,'end',t('Рассвет','Daybreak'),
      t('Никто не успел добраться до финиша. В этот раз кубок остаётся на крыше.',
        'Nobody reached the finish in time. The trophy stays on the roof.'))
  ],{roles:pair(),stats:[stat(t('Кубки','Trophies'))],board:{kind:'hex',w:5,h:5},bots:'high'})

  const council = pack(t('Полночный совет','Midnight Council'),
    t('Скрытые цели, выступления по кругу и общее голосование.','Secret goals, a round of speeches and a group vote.'),[
    node('n1',0,1,'scene',t('Последний ключ','The last key'),
      t('У города остался один ключ от башни времени. По очереди предложите, что с ним сделать. Защитите цель своей роли, не показывая экран. Варианты — открыть башню, спрятать ключ или отдать его городу.',
        'The city has one key to the clock tower. Take turns making your case. Pursue your secret goal without showing your screen. Open the tower, hide the key or give it to the city.'),{
        mode:'turn',options:[option(t('Я закончил выступление','Finish speech'),'n2')]
      }),
    turn('n2',1,1,'n3'),
    check('n3',2,1,t('Все высказались?','Everyone heard?'),'round','ge',2,'n4','n1'),
    node('n4',3,1,'scene',t('Последний удар часов','The final chime'),
      t('Сделайте тайный выбор. Побеждает вариант с наибольшим числом голосов. При равенстве решает жребий.',
        'Choose in secret. Most votes wins. A tie is decided at random.'),{
        mode:'vote',options:[
          option(t('Открыть башню','Open the tower'),'n5'),
          option(t('Спрятать ключ','Hide the key'),'n6'),
          option(t('Отдать ключ городу','Give the key to the city'),'n7')]
      }),
    node('n5',4,0,'end',t('Дверь распахнулась','The door opens'),
      t('Время снова идёт. Побеждает Часовщик. Раскройте свои роли.',
        'Time moves again. The Clockmaker wins. Reveal your roles.')),
    node('n6',4,1,'end',t('Бесконечная ночь','Endless night'),
      t('Ключ исчез в колодце, и полночь длится вечно. Побеждает Смотритель. Раскройте свои роли.',
        'The key disappears down a well and midnight lasts forever. The Keeper wins. Reveal your roles.')),
    node('n7',4,2,'end',t('Городские часы','City clock'),
      t('Ключ передан в ратушу. Побеждают Советники. Раскройте свои роли.',
        'The key goes to city hall. The Councillors win. Reveal your roles.'))
  ],{
    roles:[
      role(t('Часовщик','Clockmaker'),t('Мастерская','Workshop'),
        t('Убедите совет открыть башню. Только так можно запустить часы.',
          'Convince the council to open the tower. Only then can you restart the clock.')),
      role(t('Смотритель','Keeper'),t('Стража','Guard'),
        t('Добейтесь, чтобы ключ спрятали. Башня хранит вашу тайну.',
          'Get the key hidden. The tower holds your secret.')),
      role(t('Советник','Councillor'),t('Ратуша','City hall'),
        t('Убедите остальных отдать ключ городу. Ваши союзники знают вас.',
          'Persuade the others to give the key to the city. Your allies know you.'),'team')
    ],
    stats:[stat(t('Почёт','Honour'))],bots:'off'
  })

  council.minPlayers=3
  council.nodes.filter(n=>n.type==='end').forEach((n,i)=>n.victory='team:'+council.roles[i].team)
  return {blank,quest,cards,race,council}
}
