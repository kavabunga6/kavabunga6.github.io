// Case files and campaign tables share only the platform's seat, action and save APIs.
(() => {
  'use strict'
  const pair = (ru, en) => ({ru, en})
  const choice = (to, ru, en, requires = []) => ({to, title:pair(ru,en), requires})
  const scene = (id, title, text, choices = [], clue, privateClue) => ({id, title, text, choices, clue, private:privateClue})
  const ferry = [
    scene('pier', pair('Рейс 00:17','The 00:17 ferry'),
      pair('В полночь закрылся конкурс на аренду старого маяка. Утром там уже вешают вывеску гостиницы. А ведь местные жители собрали деньги на обсерваторию и отправили заявку с вечерним паромом. На конверте синий штамп «00:17». Опоздали на семнадцать минут. Только ночного рейса в расписании нет. До заседания комиссии остался час.',
        'The lighthouse lease closed for bids at midnight. A hotel sign is already going up. The islanders had raised money for an observatory and sent in their bid on the evening ferry. A blue stamp on the envelope says 00:17. Seventeen minutes late. But no night ferry appears on the schedule. The board meets in one hour.'),
      [choice('boat','Подняться на паром','Board the ferry'), choice('kiosk','Заглянуть в билетную кассу','Check the ticket booth')],
      pair('Край синего оттиска разорван у цифры семь.','The blue impression has a gap beside the seven.'),
      pair('Вы видели, как вчера секретарь комиссии забрал у кассира баночку синей краски.','Yesterday you saw the board secretary take a jar of blue ink from the ticket clerk.')),
    scene('boat', pair('Вахтенный журнал','The watch log'),
      pair('На палубе пахнет яблоками. Шкипер Лида разгружает последние ящики. «Вчера с нами плыл один пассажир. Курьер на велосипеде. Он сразу укатил в ратушу». В графе последнего захода стоит 23:28. Ниже приклеена квитанция о сдаче ключей дежурному.',
        'The deck smells of apples. Captain Lida is unloading the last crates. “One passenger yesterday. A bicycle courier. Went straight to town hall.” The last arrival is logged at 23:28. A receipt below it records the handover of the keys.'),
      [choice('hall','Искать курьера в ратуше','Find the courier at town hall')],
      pair('Последняя швартовка в 23:28, ключи сданы в 23:32.','Last docking at 23:28, keys returned at 23:32.'),
      pair('Лида предлагает вызвать по рации ночного сторожа. Он видел курьера лично.','Lida can radio the night watchman. He saw the courier himself.')),
    scene('kiosk',pair('Конец смены','End of shift'),
      pair('Кассир готовится к утренней давке. Он тянет из корзины вчерашнюю ленту. Последняя продажа в 23:09. Один взрослый, один велосипед. Номер билета обведён карандашом. «Это наш курьер, он каждый четверг отправляет проявлять плёнку в ратушу».',
        'The clerk is preparing for the morning rush. He pulls yesterday’s receipt tape out of the bin. Last sale at 23:09. One adult and one bicycle. The ticket number is circled in pencil. “Our courier. Takes film to town hall every Thursday to be developed.”'),
      [choice('hall','Проверить фотолабораторию','Look for the darkroom')],
      pair('Касса закрылась в 23:10. Вечерним рейсом уехал велосипедист.','The booth closed at 23:10. A cyclist took the last ferry.'),
      pair('Паромный штамп прямоугольный и зелёный. Синий на конверте круглый.','The ferry stamp is rectangular and green. The blue one on the bid is round.')),
    scene('hall',pair('Мокрый негатив','The wet negative'),
      pair('Курьер сушит у окна длинную ленту. Он клянётся, что передал конверт секретарю и сразу спустился в лабораторию. «Спросите у фотографа. У неё на снимке видны и я, и настенные часы». Через окно над дверью доносится дробная трель печатной машинки.',
        'The courier is hanging a strip of film by a window. He swears he handed over the envelope to the secretary, then went straight downstairs. “Ask the photographer. She got me and the wall clock in one shot.” A typewriter clatters behind the transom.'),
      [choice('film','Рассмотреть плёнку','Inspect the negative'),choice('stamp','Проверить штамп в приёмной','Inspect the office stamp')],
      pair('Курьер называет получателя. Это секретарь комиссии Павел.','The courier names the recipient as Pavel, the board secretary.')),
    scene('film',pair('Кадр тридцать один','Frame thirty-one'),
      pair('Под лупой различимы куртка курьера, белый конверт с эмблемой обсерватории и протянутая рука в полосатой манжете. На часах 23:41. Фотограф хмурится. «Отдельный кадр любой оспорит. В приёмной часы заводят вручную».',
        'Under a loupe you see the courier’s jacket, the observatory envelope and an outstretched hand in a striped cuff. The clock reads 23:41. The photographer frowns. “They could dispute one frame. Someone sets that clock by hand.”'),
      [choice('copy','Запросить журнал регистрации','Ask for the register')],
      pair('На кадре 31 конверт уже в ратуше в 23:41.','Frame 31 places the envelope in town hall at 23:41.'),
      pair('На соседнем кадре тот же рукав. Человек подписывает табличку «Секретарь».','The same sleeve appears in the next frame, signing a placard marked “Secretary”.')),
    scene('stamp',pair('Пустая подушечка','The empty pad'),
      pair('Павел печатает повестку. Оказалось, время на входящих письмах выставляют вручную. Секретарь даёт вам сделать пробный оттиск. У семёрки знакомая щербинка. «Печатью пользуются все. Что докажет эта царапина?» В коридоре гремит тележка с папками.',
        'Pavel is typing the agenda. The time stamp is set by hand. He lets you stamp a scrap of paper. The familiar gap beside seven. “Everyone uses it. What does a scratch prove?” A cart full of files clatters down the hall.'),
      [choice('copy','Перехватить архивариуса','Catch the archivist')],
      pair('На конверте штамп приёмной. Время выставляется вручную.','The envelope bears the office stamp. Its time is set by hand.'),
      pair('К колесику штампа прилипло волокно свежей копировальной бумаги.','A fibre of fresh carbon paper clings to the stamp wheel.')),
    scene('copy',pair('Лист под копиркой','The carbon copy'),
      pair('Архивариус открывает журнал на странице 88. Строка 17 затёрта, но копия каждого листа вечером уходит в городскую типографию. Часы в холле отбивают девять. Машина с почтой вот-вот тронется. Остаётся время на одну проверку.',
        'The archivist opens the register at page 88. Line 17 has been rubbed out. A duplicate of each page goes to the city printer every night. The hall clock strikes nine. The mail van is about to leave. There is time for one more lead.'),
      [choice('press','Догнать почтовую машину','Catch the mail van'),choice('desk','Осмотреть стол секретаря','Examine the secretary’s desk'),
        choice('witness','Сопоставить фото с вахтенным журналом','Compare the photo with the watch log',['boat','film'])],
      pair('В журнале стёрта строка 17. Существует второй экземпляр.','Line 17 was erased. A duplicate exists.')),
    scene('press',pair('Вторая страница','The duplicate'),
      pair('Водитель сверяет номер пломбы. Упаковка закрыта в 23:55. На просвет читается копия семнадцатой строки. «23:42. Обсерватория. Принял П. Ланин». Водитель готов предъявить пакет прямо на заседании.',
        'The driver checks the seal number. The bag was sealed at 23:55. You hold it up to the light and read line seventeen. “23:42. Observatory. Received by P. Lanin.” The driver can bring it to the board.'),
      [choice('letter','Попросить водителя подождать','Ask the driver to wait')],
      pair('Заверенная копия фиксирует приём заявки Павлом в 23:42.','The certified copy records Pavel accepting the bid at 23:42.')),
    scene('desk',pair('Чужая подпись','Another signature'),
      pair('Под стеклом лежит предварительный договор с гостиницей. Его подписали за два дня до торгов. В графе посредника фамилия Павла. Архивариус тихо напоминает, что договор сам по себе не доказывает время подачи заявки.',
        'Beneath the glass lies a preliminary hotel contract signed two days before bidding. Pavel is listed as the broker. The archivist points out that the contract alone cannot prove the time of submission.'),
      [choice('letter','Снять копию договора','Make a copy of the contract')],
      pair('Павел получит комиссию с аренды гостиницы.','Pavel stands to earn a fee on the hotel lease.')),
    scene('witness',pair('Часы на пристани','The harbour clock'),
      pair('Сторож подтверждает время прибытия парома. В следующем кадре через окно видны электронные часы пристани. Они спешат ровно на минуту относительно настенных. Фотограф готова передать всю плёнку комиссии.',
        'The watchman confirms the docking time. In the next frame you can see the digital harbour clock through the window. It runs one minute ahead of the wall clock. The photographer offers the entire roll to the board.'),
      [choice('letter','Взять плёнку с собой','Take the roll with you')],
      pair('Два независимых циферблата подтверждают доставку до полуночи.','Two independent clocks confirm delivery before midnight.')),
    scene('letter',pair('Письмо в гардеробе','A letter at the cloakroom'),
      pair('На вашем крючке висит чужой плащ. Гардеробщица молча опускает на стойку записку. «Спросите, кто будет содержать линзу». Ниже напечатаны два номера. Один ведёт в портовую бухгалтерию, другой к смотрительнице маяка. До заседания двадцать минут. На коммутаторе свободна одна линия.',
        'Someone else’s coat hangs on your peg. The attendant silently slides a note across the counter. “Ask who will maintain the lens.” Below are two telephone numbers, one for the port accounts office and the other for the lighthouse keeper. The hearing starts in twenty minutes. One line is free at the switchboard.'),
      [choice('account','Позвонить в бухгалтерию','Call the accounts office'),choice('keeper','Связаться со смотрительницей','Speak to the keeper')],
      pair('Линза остаётся собственностью порта при любом исходе торгов.','The port retains ownership of the lens whoever wins.'),
      pair('В углу записки сохранился обрывок водяного знака. Такая бумага лежала в приёмной Павла.','The note bears part of a watermark. You saw the same paper in Pavel’s office.')),
    scene('account',pair('Вторая смета','A second estimate'),
      pair('Бухгалтер шелестит страницами и вдруг спрашивает, кто дал вам этот номер. После долгой паузы она зачитывает смету. «Гостиница обязуется нанять подрядчика по уходу за линзой. Подрядчик — мастерская “Маячный круг”». Ещё один шорох. «Странно. Вчера у них поменялся владелец».',
        'The accountant turns a few pages and asks who gave you this number. After a long pause she reads the estimate. “The hotel will appoint a contractor to maintain the lens. Contractor, Beacon Circle Workshop.” More rustling. “How odd. The workshop changed hands yesterday.”'),
      [choice('directory','Найти мастерскую в справочнике','Check the workshop directory')],
      pair('Отдельную плату за линзу получит «Маячный круг», только если победит гостиница.','Beacon Circle earns a maintenance fee only if the hotel wins.')),
    scene('keeper',pair('Чай на галерее','Tea on the gallery'),
      pair('В трубке свистит ветер. «Сорок лет я протираю линзу и ещё сорок смогу. А вчера явился человек с чемоданом. Показывает мне пропуск и говорит, что с понедельника будет работать вместо меня». Вы просите описать пропуск. «Синий круг и две буквы. П и Л».',
        'Wind whistles down the line. “I’ve cleaned this lens for forty years and can do forty more. Then a man with a suitcase turned up yesterday. Showed me a pass and told me he was taking over on Monday.” You ask her to describe it. “Blue circle, two initials. P and L.”'),
      [choice('directory','Найти эмблему в справочнике','Find the emblem in the directory')],
      pair('Будущий подрядчик пришёл на маяк до подведения итогов.','The new contractor visited the lighthouse before the result was known.'),
      pair('Смотрительница узнала голос посетителя. Он часто зачитывает протоколы комиссии по радио.','The keeper recognised the voice. The visitor often reads board minutes on the radio.')),
    scene('directory',pair('Вклейка на полях','A loose insert'),
      pair('В справочнике есть указатель эмблем. На странице с синими кругами только один знак с буквами П и Л. Рядом название мастерской «Маячный круг». Под обложкой лежит вчерашняя поправка к её адресу — абонентский ящик 17. В реестре можно запросить выписку по номеру ящика или по фамилии прежнего владельца.',
        'The directory has an index of emblems. Among the blue circles only one bears the initials P and L. Beside it is the name Beacon Circle Workshop. Under the cover you find a change of address dated yesterday — post office box 17. You can search the registry by box number or by the former owner’s name.'),
      [choice('registry','Запросить карточку ящика 17','Request the record for box 17'),
        choice('former','Узнать о прежнем владельце','Look up the former owner'),
        choice('contract','Сверить договор и адрес','Compare the contract and the address',['desk'])],
      pair('Адрес мастерской сменился за сутки до конкурса.','The workshop address changed a day before the bidding closed.')),
    scene('registry',pair('Право подписи','Signing authority'),
      pair('Регистратор подносит страницу к лампе. «Раньше здесь была фамилия стекольщика. Теперь печатными буквами написано “Павел Ланин”. Вам с печатью?» Вы киваете. Человек, принявший конверт обсерватории, лично получит деньги в случае её проигрыша.',
        'The registrar holds the page to the light. “There used to be a glassworker’s name here. Now it says PAVEL LANIN in block capitals. Shall I certify it?” You nod. The man who took the observatory’s bid stands to gain from its rejection.'),
      [choice('stairs','Забрать заверенную выписку','Collect the certified record')],
      pair('За корреспонденцию мастерской расписывается Павел Ланин.','Pavel Lanin signs for the workshop’s mail.')),
    scene('former',pair('Старая мастерская','The old workshop'),
      pair('Старый стекольщик отвечает с третьего звонка. Он продал дело через посредника, денег ещё не видел. «Мне прислали только ключи от нового помещения. В понедельник посмотрю, что там». Из коридора доносится первый звонок на заседание.',
        'The old glassworker answers on the third ring. He sold the business through an intermediary and has yet to see any money. “All I have are the keys to new premises. I’ll have a look on Monday.” The first bell rings in the hall.'),
      [choice('stairs','Возвращаться в ратушу','Return to town hall')],
      pair('Прежний владелец мастерской не знает покупателя.','The previous owner does not know the buyer.')),
    scene('contract',pair('Оборотная сторона','The reverse side'),
      pair('В договоре указан тот же ящик. На обороте прижата бледная копия расписания курьера. Журналистка из читального зала достаёт мягкий карандаш и лист кальки. Строка за строкой проступает текст, в том числе отметка о приёме конверта в 23:42.',
        'The contract lists the same box. A faint impression of the courier’s schedule marks the reverse. A reporter at the next table produces a soft pencil and tracing paper. The writing emerges line by line, including a receipt for the envelope at 23:42.'),
      [choice('stairs','Взять расписание на заседание','Bring the schedule to the board')],
      pair('На договоре остался отпечаток расписки о доставке в 23:42.','The contract bears an impression of a receipt timed 23:42.')),
    scene('stairs',pair('На лестнице','On the stairs'),
      pair('У лестницы шкипер парома Лида перехватывает вас за рукав. «Я могу сказать, что сама доставила конверт. Мне поверят». Из зала слышно, как Павел объявляет повестку. В коридоре ждут приглашения свидетели. Решите, на чём будете строить свои доводы.',
        'Lida, the ferry captain, catches your sleeve. “I could tell them I delivered the envelope myself. They would believe me.” Pavel is reading the agenda. The witnesses wait in the corridor. Decide what your case will rest on.'),
      [choice('meeting','Показать документы о доставке','Present the delivery records'),
        choice('interest','Связать подлог с договором мастерской','Link the forgery to the workshop',['account','registry']),
        choice('confession','Попросить Лиду выступить вместо курьера','Ask Lida to speak in place of the courier')]),
    scene('interest',pair('Две подписи','Two signatures'),
      pair('Председатель кладёт рядом смету и выписку. Называет мастерскую и просит Павла покинуть зал на время проверки. «Теперь один вопрос. Остались ли у вас независимые свидетельства того, что заявка поступила вовремя?»',
        'The chair lays the estimate beside the certified record and asks Pavel to leave the room during the inquiry. “One question remains. Do you have independent evidence that the bid arrived before midnight?”'),
      [choice('clear','Вызвать водителя с пакетом','Call the driver with the sealed bag',['press']),
        choice('clear','Пригласить фотографа и сторожа','Call the photographer and watchman',['witness']),
        choice('audit','Попросить истребовать вторую копию','Request the duplicate register')]),
    scene('confession',pair('Ошибка в показаниях','A contradiction'),
      pair('Лида ещё не успевает сесть, когда в зал входит курьер. Оба утверждают, что передали конверт лично. Заседание прерывают, чтобы выслушать их по отдельности. Спасти дело можно только документами.',
        'Lida has barely sat down when the courier walks in. Both claim to have delivered the envelope in person. The chair suspends the hearing to question them separately. Only the documents can salvage your case.'),
      [choice('audit','Передать журнал на проверку','Submit the register for review'),choice('lost','Довериться показаниям Лиды','Stand by Lida’s testimony')]),
    scene('meeting',pair('Заседание','The hearing'),
      pair('На столе председателя две папки. Павел протягивает третью. «Шкипер опоздала. За что же мы накажем гостиницу?» Лида встаёт. Председатель разрешает вам выдвинуть одно ходатайство. Что предъявите?',
        'Two files lie on the chair’s desk. Pavel offers a third. “The captain was late. Why penalise the hotel?” Lida stands. The chair gives you one motion. What will you submit?'),
      [choice('win','Предъявить запечатанную копию','Submit the sealed copy',['press']),
        choice('win','Предъявить плёнку и показания','Submit the film and testimony',['witness']),
        choice('win','Показать расписку на обороте договора','Show the receipt on the contract',['contract']),
        choice('audit','Потребовать проверки журнала','Call for an audit'),
        choice('lost','Возложить ответственность на шкипера','Hold the captain responsible')]),
    scene('clear',pair('Открытая галерея','The open gallery'),
      pair('Вечером газета выходит с двумя документами на первой полосе. Подлог и личная выгода доказаны. Жители выигрывают повторный конкурс, смотрительница сохраняет должность. В день открытия вы поднимаетесь на галерею. Внизу виден последний паром. Он пришёл ровно в 23:28.',
        'Two documents make the evening paper’s front page. The forgery and the personal gain are both proven. The islanders win a new contest and the keeper retains her post. On opening night you climb to the gallery. The last ferry is docking below, right on time at 23:28.')),
    scene('win',pair('Первый свет','First light'),
      pair('Комиссия признаёт подлог. Павел признаётся, что переставил время ради комиссии от гостиницы. Обе заявки рассматривают заново. Весной вы снова плывёте на остров. С маяка виден Сатурн, и у телескопа уже очередь.',
        'The board establishes that the stamp was falsified. Pavel admits changing the time to collect a hotel fee. Both bids are reconsidered. In spring you sail back to the island. Saturn is visible from the lighthouse. A queue has formed at the telescope.')),
    scene('audit',pair('Отложенное решение','Adjourned'),
      pair('Стёртая строка даёт основание остановить сделку. Комиссия изымает журнал и требует оригиналы из типографии. На маяке снимают вывеску. У жителей есть ещё один шанс.',
        'The erased entry is enough to suspend the deal. The board requests the duplicates from the printer. The hotel sign comes down. The islanders have another chance.')),
    scene('lost',pair('Последний рейс','The last ferry'),
      pair('Диспетчер приносит подписанный график. Лида пришла точно по расписанию. Время для второго ходатайства истекло. Гостиница получает ключи, а вы находите в кармане записку архивариуса. «Надо было искать копию».',
        'The dispatcher brings the signed schedule. Lida arrived on time. No second motion is allowed. The hotel gets the keys. In your pocket you find a note from the archivist. “We needed the duplicate.”'))
  ]

  const {Games} = window
  const valid = (value,max) => typeof value === 'string' && value.trim().length > 0 && value.length<=max
  const label = (value,max) => valid(value,max) || (!!value && valid(value.ru,max) && valid(value.en,max) && Object.keys(value).length===2)
  const wireBytes=value=>new TextEncoder().encode(JSON.stringify(value)).length
  const optionalLabel = value => value == null || label(value,1400)
  const seat = (members,id) => members.some(p=>p.id === id)
  const tr = (ui,value) => ui.esc(typeof value === 'string'?value:ui.t(value.ru,value.en))
  const choiceButton = (ui,act,content,options='') => '<button type="button" class="btn '+options+'" '+ui.data(act)+'>'+content+'</button>'
  const tabs = (key,selected,items) => '<div class="st-tabs" role="group">'+items.map(([value,name])=>
    '<button type="button" data-local="'+key+'" data-value="'+value+'" aria-pressed="'+(value===selected)+'">'+name+'</button>'
  ).join('')+'</div>'
  const cap = value => '<div class="st-cap">'+value+'</div>'
  const note = value => '<div class="st-note">'+value+'</div>'
  const empty = value => '<div class="panel">'+note(value)+'</div>'
  const chapter = (pack,id) => (pack?.scenes || ferry).find(x=>x.id===id)
  const available = (s,c) => !c.requires || c.requires.every(id=>s.path.includes(id))
  function validateStory(pack) {
    try {
      if(!pack || pack.game!=='story'|| !valid(pack.title,100) || !Array.isArray(pack.scenes) ||
        ![undefined,'host','random'].includes(pack.storyTie) ||
        pack.scenes.length<2 || pack.scenes.length>180 || wireBytes(pack)>220000) return false
      const byId=new Map(pack.scenes.map(x=>[x.id,x]))
      if(byId.size!==pack.scenes.length) return false
      for (const x of pack.scenes) {
        if(!valid(x.id,48)||!/^[a-z0-9_-]+$/i.test(x.id)||!label(x.title,110)||!label(x.text,8000)||
          !optionalLabel(x.clue)||!optionalLabel(x.private)||!Array.isArray(x.choices)||x.choices.length>8) return false
        if(x.choices.length && !x.choices.some(c=>!c.requires?.length)) return false
        for(const c of x.choices) if(!label(c.title,200)||!byId.has(c.to)||
          (c.requires!==undefined && (!Array.isArray(c.requires)||!c.requires.every(id=>byId.has(id))))) return false
      }
      // No cycles. All branches reachable in the graph and each has an unconditional exit.
      const visiting=new Set(), visited=new Set()
      function walk(id) {
        if(visiting.has(id)) return false
        if(visited.has(id)) return true
        visiting.add(id)
        if(!byId.get(id).choices.every(c=>walk(c.to)))return false
        visiting.delete(id)
        visited.add(id)
        return true
      }
      return !!pack.scenes[0].choices.length && walk(pack.scenes[0].id) && visited.size===byId.size
    } catch {return false}
  }
  function enterScene(s,node,players) {
    s.path.push(node.id)
    if(node.private){
      // Start at the host's actual seat. A host transfer must not restart the rotation.
      const last=s.notes.at(-1)?.recipient
      const index=last?players.findIndex(p=>p.id===last)+1:players.findIndex(p=>p.id===(s.hostId??'p0'))
      s.notes.push({scene:node.id,recipient:players[Math.max(0,index)%players.length].id,shared:false})
    }
    s.votes={}
    s.tie=[]
    s.done=!node.choices.length
  }
  const step = (s,pack)=>chapter(pack,s.path[s.path.length-1])
  // A null ballot closes only this seat's turn. The last reader must pick
  // a branch if everyone else abstained, even with random tie-breaking.
  function canSkipStory(s,id,players){
    return !s.done&&!s.tie.length&&seat(players,id)&&!Object.hasOwn(s.votes,id)&&
      players.some(p=>p.id!==id&&s.votes[p.id]!==null)
  }
  function followChoice(s,node,next,players,pack){
    // Several different pieces of evidence can lead to the same ending.
    // Record the group's actual decision, without storing individual ballots.
    s.decisions??=[]
    s.decisions[s.path.length-1]=next
    enterScene(s,chapter(pack,node.choices[next].to),players)
    return true
  }
  function vote(s,id,index,players,pack){
    s.votes[id]=index
    if(!s.sharedTV&&Object.keys(s.votes).length<players.length)return true
    const node=step(s,pack)
    const ballots=Object.values(s.votes).filter(Number.isInteger)
    const tally=node.choices.map((_,i)=>ballots.filter(v=>v===i).length)
    const highest=Math.max(...tally)
    const top=tally.map((v,i)=>v===highest?i:-1).filter(i=>i>=0)
    if(top.length!==1&&pack?.storyTie!=='random'){s.tie=top;return true}
    return followChoice(s,node,top.length===1?top[0]:top[Math.floor(Math.random()*top.length)],players,pack)
  }
  // Only draw facts already described in the current chapter of the built-in case.
  function orchestra(){
    return '<svg class="st-exhibit" viewBox="0 0 236 150" aria-hidden="true"><rect width="236" height="150" rx="14" fill="#261b54"/><path fill="#553391" d="M0 0h236v17Q118 124 0 17"/><path fill="#b7436e" d="M0 0h56q12 62-27 90l20 60H0zm236 0h-56q-12 62 27 90l-20 60h49"/><path fill="#ffda82" d="M0 88h34v6H0zm202 0h34v6h-34z"/><path fill="#ffefc1" d="M72 40l46 8 46-8v62l-46 6-46-6z"/><path stroke="#b89971" stroke-width="2" d="M118 48v60M78 53l34 6m-34 4 34 6m-34 4 34 6m-34 4 34 6m12-30 34-6m-34 16 34-6m-34 16 34-6m-34 16 34-6"/><path fill="none" stroke="#382353" stroke-width="4" d="M94 82V62l12 2m31 11V58l14-3v26M118 107v25m-21 0h42"/><g fill="#382353"><ellipse cx="89" cy="82" rx="7" ry="5"/><ellipse cx="132" cy="75" rx="7" ry="5"/><ellipse cx="146" cy="81" rx="7" ry="5"/></g></svg>'
  }
  function exhibit(id,t){
    const sheet='<rect x="30" y="12" width="172" height="126" rx="6" fill="#ffefca"/><path d="M47 36h83M47 46h136M47 95h136M47 106h75M47 117h100" stroke="#dac099" stroke-width="4"/>'
    const caption=(x,y,size,text,fill='#334475')=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" font-size="'+size+'" fill="'+fill+'" font-weight="800">'+text+'</text>'
    const seal='<circle cx="117" cy="74" r="52" stroke-width="5"/><circle cx="117" cy="74" r="44" stroke-width="2"/>'
    let drawing,angle=-6
    switch(id){
      case 'film':
        drawing='<rect x="7" y="12" width="222" height="126" rx="7" fill="#171c3a"/><path d="M17 23h202M17 126h202" stroke="#ffdbab" stroke-width="9" stroke-dasharray="10 6"/><path fill="#8ab6bb" d="M29 34h178v81H29z"/><path d="M69 62h87v46H69z M69 62l44 32 43-32" stroke="#224156" stroke-width="3" fill="#d2f3d9"/>'+caption(56,55,18,'31')+caption(165,55,19,'23:41')
        break
      case 'kiosk':case 'hall':case 'stamp':
        angle=6
        drawing=sheet+'<g stroke="#355998" stroke-dasharray="32 2 72 3 109 1" fill="none">'+seal+'</g><path d="M74 58h86M74 91h86" stroke="#355998" stroke-width="3"/>'+caption(117,84,28,'00:17')
        break
      case 'keeper':case 'directory':
        drawing=sheet+'<g stroke="#fff4d6" fill="#2162ad">'+seal+'</g>'+caption(117,85,34,t('П Л','P L'),'#fff4d6')
        break
      case 'copy':case 'press':case 'contract':case 'boat':
        drawing=sheet+'<path d="M38 52h156v36H38z" fill="#ffdf91"/><path d="M78 52v36" stroke="#ce955c" stroke-width="1"/>'+
          (id==='boat'?caption(116,79,27,'23:28'):caption(56,78,25,'17')+(id==='copy'?'<path d="M85 65l88 2-82 7 94 1-27-12" fill="none" stroke="#65567a" stroke-width="4"/>':caption(138,79,28,'23:42')))
        break
      case 'letter':case 'registry':
        drawing='<rect x="13" y="16" width="208" height="118" rx="6" fill="#ffedc3"/><path d="M15 130l85-69h32l86 69M15 19l98 76q5 4 10 0l96-76" fill="#f3d89e" stroke="#cf9769" stroke-width="3"/><circle cx="117" cy="79" r="30" fill="#bf4157"/>'
          +caption(117,89,29,id==='registry'?'17':'✦','#fff2c0')
        break
      case 'account':case 'desk':case 'stairs':case 'interest':case 'meeting':case 'former':case 'confession':case 'witness':
        drawing='<g transform="rotate(15 116 75)">'+sheet+'</g>'+sheet+'<path d="M47 61h91M47 73h128M47 85h57" stroke="#928090" stroke-width="4"/><path d="M95 117q22-46 17-11t18-5q-7 14 33 4" stroke="#214c96" stroke-width="3" fill="none"/><circle cx="174" cy="96" r="21" fill="#bd395b"/>'+caption(174,104,23,'✦','#ffefc0')
        break
      default:return window.art?.('story')||''
    }
    return '<svg class="st-exhibit" viewBox="0 0 236 150" aria-hidden="true"><g transform="rotate('+angle+' 118 75)">'+drawing+'</g></svg>'
  }
  Games.story={
    orchestra,
    min:1,max:8,bots:false,validate:validateStory,
    canSkip:canSkipStory,
    skip(s,id,players,pack){
      return canSkipStory(s,id,players)&&vote(s,id,null,players,pack)
    },
    init(players,pack,hostId='p0') {
      const s={path:[],notes:[],decisions:[],hostId}
      enterScene(s,(pack?.scenes||ferry)[0],players)
      return s
    },
    act(s,id,a,players,pack) {
      if(!a||s.done||!seat(players,id)) return false
      const node=step(s,pack)
      if(a.type==='share') {
        const found=s.notes.find(clue=>clue.scene===a.scene&&clue.recipient===id&&!clue.shared)
        if(!found)return false
        found.shared=true
        return true
      }
      if(a.scene!==node.id||!Number.isInteger(a.index)) return false
      const item=node.choices[a.index]
      if(!item||!available(s,item))return false
      if(s.tie.length) {
        if(a.type!=='decide'||id!==(s.hostId??'p0')||!s.tie.includes(a.index)) return false
        return followChoice(s,node,a.index,players,pack)
      }
      return a.type==='vote'&&s.votes[id]!==null&&vote(s,id,a.index,players,pack)
    },
    view(s,id,players,pack) {
      if(!seat(players,id))return null
      const node=step(s,pack)
      const history=s.path.map((x,i)=>{
        const n=chapter(pack,x)
        const target=s.path[i+1]
        let decision=n.choices[s.decisions?.[i]]
        if(target&&decision?.to!==target){
          // A legacy save contains only scene IDs. Infer a label only when unique.
          const before={path:s.path.slice(0,i+1)}
          const candidates=n.choices.filter(c=>c.to===target&&available(before,c))
          decision=candidates.length===1?candidates[0]:null
        }
        return {id:x,title:n.title,text:n.text,clue:n.clue,decision:decision?.title}
      })
      const notes=s.notes.filter(c=>s.sharedTV||c.shared||c.recipient===id)
        .map(c=>({id:c.scene,text:chapter(pack,c.scene).private,shared:!!s.sharedTV||c.shared}))
      const choices=node.choices.map((c,index)=>({index,title:c.title})).filter(c=>available(s,node.choices[c.index])&&(!s.tie.length||s.tie.includes(c.index)))
      return {history,notes,choices,orchestra:pack?.title==='Семь минут тишины',ferry:!pack?.scenes,done:s.done,tie:!!s.tie.length,chosen:s.votes[id],votes:Object.keys(s.votes).length}
    },
    render(v,ui) {
      const {t,players,local,host,icon}=ui
      const n=v.history[v.history.length-1], solo=ui.sharedTV||players.length===1
      const tab=local.caseTab || 'scene'
      const tag=(i)=>t('Глава ','Chapter ')+(i+1)
      const clues=v.history.flatMap((item,i)=>{
        const note=v.notes.find(x=>x.id===item.id)
        const heading=tag(i)+' · '+tr(ui,item.title)
        return [
          ...(item.clue?[{heading,key:i+'c',text:item.clue,shared:true}]:[]),
          ...(note?[{heading,key:i+'p',...note}]:[])
        ]
      })
      // Local references only. Recheck visibility after switching seats or loading a save.
      const pins=(local.casePins||'').split(',').map(k=>clues.find(c=>c.key===k)).filter(Boolean).slice(-2)
      const nav=tabs('caseTab',tab,[['scene',t('Глава','Chapter')],['clues',t('Улики','Clues')+(pins.length?' · '+pins.length:'')],['log',t('Журнал','Journal')]])
      function evidenceCard(c){
        const pinned=pins.includes(c)
        const next=(pinned?pins.filter(x=>x!==c):[...pins,c].slice(-2)).map(x=>x.key).join(',')
        const button=pinned?t('Открепить','Unpin'):t('Закрепить','Pin clue')
        return '<article class="panel st-find'+(pinned?' st-pinned':'')+'" aria-label="'+
          (c.shared?t('Общая улика','Shared clue'):t('Ваша улика','Your clue'))+'">'+
          cap(icon(c.shared?'users':'lock')+c.heading)+'<div class="st-prose">'+tr(ui,c.text)+'</div>'+
          '<div class="st-find-actions"><button type="button" class="btn" aria-pressed="'+pinned+'" data-local="casePins" data-value="'+next+'">'+icon(pinned?'close':'plus')+button+'</button>'+
          (!c.shared&&!v.done&&!solo?choiceButton(ui,{type:'share',scene:c.id},t('Показать всем','Show everyone')):'')+'</div></article>'
      }
      const compared=pins.length?'<div class="st-findings st-pair">'+pins.map(evidenceCard).join('')+'</div>':''
      const cover='<div class="tc-picture st-scene-art"><div>'+cap(icon('book')+(v.done?t('Финал','Ending'):tag(v.history.length-1)))+
        '<h2 class="st-title">'+tr(ui,n.title)+'</h2></div>'+(v.ferry?exhibit(n.id,t):v.orchestra?orchestra():window.art?.('story')||'')+'</div>'
      function clue(c) {
        return '<article class="st-clue">'+cap(icon(c.shared?'users':'lock')+
          (c.shared?t('Улика известна всем','Shared clue'):t('Ваша улика','Your clue')))+
          '<div class="st-prose">'+tr(ui,c.text)+'</div>'+
          (!c.shared&&!v.done&&!solo?choiceButton(ui,{type:'share',scene:c.id},t('Показать улику всем','Show everyone')):'')+'</article>'
      }
      let body=''
      if(tab==='clues') {
        const rest=clues.filter(c=>!pins.includes(c)).reverse()
        body=clues.length?'<div class="st-layout-grid st-case-file">'+
          '<div class="st-layout-row"><h3>'+t('Сравнить улики','Compare clues')+' · '+pins.length+' / 2</h3>'+
          note(pins.length===2?t('Новая улика заменит первую.','A new clue will replace the first one.'):
            ui.sharedTV?t('Закрепите две улики рядом и обсудите их вместе.','Pin two clues side by side and discuss them together.'):t('Закрепите две улики рядом. Их увидите только вы.','Pin two clues side by side. Only you can see your pins.'))+'</div>'+
          compared+(rest.length?'<div class="st-findings">'+rest.map(evidenceCard).join('')+'</div>':'')+'</div>':empty(t('Улик пока нет','No clues yet'))
      } else if(tab==='log') {
        body=v.history.map((item,i)=>'<details class="panel st-entry" data-draft="story-log-'+i+'"><summary>'+tag(i)+' · '+tr(ui,item.title)+'</summary>'+
          '<div class="st-prose">'+tr(ui,item.text)+'</div>'+(item.decision?cap(icon('check')+tr(ui,item.decision)):'')+'</details>').reverse().join('')
      } else {
        const notes=v.notes.filter(x=>x.id===n.id)
        const evidence=(n.clue?'<aside class="st-evidence">'+cap(t('Общая улика','Shared clue'))+tr(ui,n.clue)+'</aside>':'')+
          notes.map(clue).join('')
        // Keep private clues local to this reader. A new chapter starts closed
        // on small screens even if the previous chapter was expanded.
        const expanded=local.caseProof===String(v.history.length)
        const proofs=evidence&&!v.done?'<div class="st-layout-grid st-case-proof'+(solo?' panel st-proof':'')+'">'+
          '<button type="button" class="btn st-proof-toggle" data-local="caseProof" data-value="'+(expanded?'':v.history.length)+'" aria-expanded="'+expanded+'">'+
          icon(notes.some(x=>!x.shared)?'lock':'book')+(expanded?t('Скрыть улики','Hide clues'):t('Улики главы','Chapter clues'))+' · '+
          (Number(!!n.clue)+notes.length)+icon('arrow')+'</button>'+evidence+'</div>':evidence
        body='<article class="panel st-layout-grid st-chapter">'+cover+'<div class="st-prose st-story">'+tr(ui,n.text)+'</div>'+
          (!solo||v.done?proofs:'')+'</article>'
        if(!v.done) {
          const confirmVote=ui.shared&&!solo&&!v.tie
          const pending=confirmVote&&v.choices.find(c=>local.caseVote===v.history.length+'-'+c.index)
          const skipped=!v.tie&&v.chosen===null
          const status=v.tie?t('Голоса разделились поровну','The vote is tied'):
            solo?t('Что будете делать?','What will you do?'):t('Готовы','Ready')+' · '+v.votes+' / '+players.length
          const prompt=skipped?t('Голос пропущен','Vote skipped'):
            v.tie?(host?t('Выберите один из вариантов','Choose an option'):''):
            solo?status:Number.isInteger(v.chosen)?t('Ваш голос учтён','Your vote is in'):t('За какой вариант голосуете?','Which option gets your vote?')
          const table=!solo&&ui.table?.({compact:true,turn:v.tie?(ui.hostId??'p0'):null,seats:players.map(({id})=>({id,detail:''})),
            center:'<div class="st-focus">'+icon(v.tie?'clock':'users')+'<b>'+t('Тайное голосование','Secret ballot')+'</b><h2>'+status+'</h2></div>'})
          body+='<aside class="st-layout-grid st-reader-actions">'+(table||'')+(solo?proofs:'')+'<div class="panel st-layout-grid st-decisions" aria-live="polite">'+(!prompt||solo&&v.choices.length===1?'':cap(prompt))+(!table&&!solo?note(status):'')+
            (table?'<small class="st-vote-count">'+status+'</small>':'')+
            v.choices.map(c=>{
              if(skipped||v.tie&&!host)return '<button type="button" class="btn" disabled><span>'+tr(ui,c.title)+'</span>'+icon('arrow')+'</button>'
              const picked=confirmVote?pending===c:!v.tie&&v.chosen===c.index
              if(confirmVote)return '<button type="button" class="btn" aria-pressed="'+picked+'" data-local="caseVote" data-value="'+v.history.length+'-'+c.index+'"><span>'+tr(ui,c.title)+'</span>'+icon(picked?'check':'arrow')+'</button>'
              return choiceButton(ui,{type:v.tie?'decide':'vote',scene:n.id,index:c.index},'<span>'+tr(ui,c.title)+'</span>'+icon(picked?'check':'arrow'),picked||solo&&v.choices.length===1?'primary':'')
            }).join('')+(confirmVote&&!skipped?(pending?choiceButton(ui,{type:'vote',scene:n.id,index:pending.index},t('Подтвердить голос','Confirm vote'),'primary'):note(t('Выберите вариант, затем подтвердите. После подтверждения телефон перейдёт дальше.','Choose an option, then confirm. You will pass the phone after confirmation.'))):!skipped&&!v.tie&&!solo?note(t('Выбор можно изменить, пока голосуют остальные.','You can change your vote until everyone has voted.')):'')+'</div></aside>'
        }
      }
      if(tab==='log')body='<div class="st-layout-grid st-index">'+body+'</div>'
      if(tab==='scene'&&compared)body+='<details class="panel st-entry st-comparison" data-draft="story-comparison"><summary>'+t('Закреплённые улики','Pinned clues')+' · '+pins.length+'</summary>'+compared+'</details>'
      return '<div class="st-wrap st-layout-grid st-reader">'+nav+'<div class="st-layout-grid st-spread">'+body+'</div></div>'
    }
  }

  // The host runs the table. No part of a character's private notes or bag is
  // included in other seats' snapshots, even when those seats run the session.
  const abilities = {
    str:pair('Сила','Strength'), dex:pair('Ловкость','Dexterity'), con:pair('Стойкость','Constitution'),
    int:pair('Интеллект','Intelligence'), wis:pair('Мудрость','Wisdom'), cha:pair('Харизма','Charisma')
  }
  const keys=Object.keys(abilities)
  const modifier=x=>Math.floor((x-10)/2)
  const signed=x=>(x>=0?'+':'')+x
  const blankHero=name=>({name,calling:'',level:1,hp:12,max:12,str:10,dex:10,con:10,int:10,wis:10,cha:10,bag:'',memo:''})
  const asNum=(val,low,high)=> {
    if(typeof val!=='number' && !(typeof val==='string' && /^-?\d+$/.test(val))) return null
    const n=Number(val)
    return Number.isInteger(n) && n>=low && n<=high ? n : null
  }
  function addEntry(s,event) {
    s.feed.push({...event,seq:++s.seq})
    // Keep game rolls separate from the persistent story journal.
    const same=s.feed.filter(e=>!!e.to===!!event.to)
    while(same.length>100||wireBytes(same)>46000) s.feed.splice(s.feed.indexOf(same.shift()),1)
  }
  function actRpg(s,id,a,players) {
    if(!a||s.done||!seat(players,id))return false
    if(s.sharedTV&&(a.type==='personal'||a.type==='log'&&a.to!=='all'))return false
    const gm=id===(s.hostId??'p0'), hero=s.party[id]
    switch(a.type){
      case 'sheet': {
        const level=asNum(a.level,1,99), max=asNum(a.max,1,9999)
        if(!valid(a.name,36)||typeof a.calling!=='string'||a.calling.length>70||!level||!max||
          !keys.every(key=>asNum(a[key],1,30)!==null))return false
        Object.assign(hero,{name:a.name.trim(),calling:a.calling.trim(),level,max,hp:Math.min(hero.hp,max)})
        for(const key of keys)hero[key]=Number(a[key])
        return true
      }
      case 'personal': {
        if(typeof a.bag!=='string'||a.bag.length>1800||typeof a.memo!=='string'||a.memo.length>3600)return false
        Object.assign(hero,{bag:a.bag,memo:a.memo})
        return true
      }
      case 'hp': {
        if(!(seat(players,a.target)||s.extras.some(e=>e.id===a.target))||(!gm&&id!==a.target))return false
        const person=s.party[a.target]||s.extras.find(e=>e.id===a.target)
        if(![-1,1].includes(a.delta))return false
        const hp=asNum(person.hp+a.delta,0,person.max)
        if(hp===null)return false
        person.hp=hp
        return true
      }
      case 'check': {
        if(!keys.includes(a.ability))return false
        const mode=a.mode===undefined?'normal':a.mode
        const bonus=a.bonus===undefined?0:asNum(a.bonus,-99,99)
        const dc=a.dc===undefined||a.dc===''?undefined:asNum(a.dc,1,99)
        if(!['normal','advantage','disadvantage'].includes(mode)||bonus===null||dc===null)return false
        const mod=modifier(hero[a.ability])+bonus
        const roll=window.rollDice('d20'+signed(mod))
        const event={id,roll,ability:a.ability,kind:'check'}
        if(mode!=='normal'){
          const other=window.rollDice('d20').total
          event.mode=mode
          event.attempts=[roll.dice[0],other]
          roll.dice[0]=(mode==='advantage'?Math.max:Math.min)(...event.attempts)
          roll.total=roll.dice[0]+mod
        }
        if(dc!==undefined)event.dc=dc
        if(bonus)event.bonus=bonus
        addEntry(s,event)
        return true
      }
      case 'roll': {
        if(!valid(a.expr,24))return false
        const roll=window.rollDice(a.expr)
        if(!roll)return false
        addEntry(s,{id,roll,kind:'roll'})
        return true
      }
      case 'log': {
        if(!valid(a.text,1200))return false
        if(a.to==='all'){
          if(s.journal.length>=160||wireBytes(s.journal)>150000)return false
          s.journal.push({id,text:a.text.trim(),seq:++s.seq})
        }else{
          if(!seat(players,a.to)||id===a.to)return false
          addEntry(s,{id,to:a.to,text:a.text.trim(),kind:'whisper'})
        }
        return true
      }
      case 'topic': {
        if(!gm||!valid(a.goal,320))return false
        s.goal=a.goal.trim()
        return true
      }
      case 'add': {
        const max=asNum(a.max,1,9999),dex=asNum(a.dex,1,30)
        if(!gm||s.order.length||s.extras.length>=10||!valid(a.name,36)||!max||!dex)return false
        s.extras.push({id:'c'+(++s.serial),name:a.name.trim(),dex,hp:max,max})
        return true
      }
      case 'remove': {
        if(!gm||s.order.length||!s.extras.some(e=>e.id===a.target))return false
        s.extras=s.extras.filter(e=>e.id!==a.target)
        return true
      }
      case 'start': {
        if(!gm||s.order.length)return false
        const roster=players.filter(p=>players.length===1||p.id!==id||a.include==='yes').map(p=>({id:p.id,dex:s.party[p.id].dex}))
        s.order=[...roster,...s.extras].map(p=>{
          const roll=window.rollDice('d20'+signed(modifier(p.dex)))
          return {id:p.id,roll,dex:p.dex}
        }).sort((a,b)=>b.roll.total-a.roll.total||b.dex-a.dex)
        s.round=1
        s.cursor=0
        return true
      }
      case 'next':
        if(!s.order.length||a.round!==s.round||a.cursor!==s.cursor||(!gm&&id!==s.order[s.cursor].id))return false
        s.cursor=(s.cursor+1)%s.order.length
        if(!s.cursor)s.round++
        return true
      case 'stop':
        if(!gm||!s.order.length)return false
        s.round=0; s.cursor=0; s.order=[]
        return true
      default: return false
    }
  }
  function viewRpg(s,id,players){
    if(!seat(players,id))return null
    const roster=players.map(p=>{
      const {name,calling,level,hp,max}=s.party[p.id]
      return {id:p.id,name,calling,level,hp,max}
    }).concat(s.extras)
    const messages=s.feed.filter(e=>!e.to||!s.sharedTV&&(e.id===id||e.to===id))
    return {hero:s.sharedTV?null:s.party[id],roster,order:s.order,round:s.round,cursor:s.cursor,goal:s.goal,done:s.done,
      feed:[...messages,...s.journal].sort((a,b)=>b.seq-a.seq),full:s.journal.length>=160||wireBytes(s.journal)>150000}
  }
  const input=(ui,key,name,value,attrs='',scope='hero')=>
    '<label class="st-field"><span>'+name+'</span><input name="'+key+'" data-draft="'+scope+'-'+key+'" value="'+ui.esc(String(value))+'" '+attrs+'></label>'
  const number=(lo,hi)=>'type="number" inputmode="numeric" min="'+lo+'" max="'+hi+'" step="1" required'
  const area=(ui,key,name,value,max,rows=3,mandatory=false)=>'<label class="st-field"><span>'+name+'</span>'+
    '<textarea name="'+key+'" data-draft="rpg-'+key+'" maxlength="'+max+'" rows="'+rows+'"'+(mandatory?' required':'')+'>'+ui.esc(value)+'</textarea></label>'
  const submit=(text,major=false)=>'<button type="submit" class="btn'+(major?' primary':'')+'">'+text+'</button>'
  const form=(ui,action,body,classes='st-layout-grid')=>'<form '+ui.data(action)+' class="'+classes+'">'+body+'</form>'
  function hpControls(who,ui) {
    const {t,data}=ui
    const delta=(i)=>'<button type="button" class="btn" aria-label="'+
      ui.esc(who.name+' · '+(i===1?t('Добавить здоровье','Add health'):t('Убавить здоровье','Reduce health')))+'" '+
      data({type:'hp',target:who.id,delta:i})+((i===1?who.hp===who.max:who.hp===0)?' disabled':'')+'>'+(i===1?'+1':'−1')+'</button>'
    const can=who.id===ui.id||ui.host
    return '<div class="st-health">'+(can?delta(-1):'')+'<span aria-live="polite">'+t('ОЗ','HP')+' '+who.hp+'/'+who.max+'</span>'+(can?delta(1):'')+'</div>'
  }
  function actingHero(v,ui){
    const now=v.order[v.cursor]
    if(!now)return null
    const hero=v.roster.find(p=>p.id===now.id)
    const participant=ui.players.find(p=>p.id===now.id)
    const player=participant?.id??ui.hostId??'p0'
    const avatar=participant&&ui.avatar?ui.avatar(participant):ui.icon('shield')
    return {player,avatar,name:ui.esc(hero.name)}
  }
  function nextTurn(v,ui){
    const can=ui.host||v.order[v.cursor]?.id===ui.id
    const action=can?ui.data({type:'next',round:v.round,cursor:v.cursor}):'disabled'
    return '<button type="button" class="btn primary" '+action+'>'+ui.t('Передать ход','Next turn')+'</button>'
  }
  function checkPanel(ui){
    const {t}=ui
    const select=(key,label,options)=>'<label class="st-field"><span>'+label+'</span>'+
      '<select name="'+key+'" data-draft="rpg-check-'+key+'">'+options.map(([value,name])=>
       '<option value="'+value+'">'+name+'</option>').join('')+'</select></label>'
    const fields=select('ability',t('Характеристика','Ability'),keys.map(key=>[key,tr(ui,abilities[key])]))+
      select('mode',t('Бросок','Roll'),[['normal',t('Обычный','Normal')],['advantage',t('Преимущество','Advantage')],['disadvantage',t('Помеха','Disadvantage')]])+
      input(ui,'bonus',t('Бонус или штраф','Bonus or penalty'),0,number(-99,99),'rpg-check')+
      input(ui,'dc',t('Сложность','Difficulty'),'',number(1,99).replace(' required','')+' placeholder="—"','rpg-check')
    return '<details class="st-entry st-check" data-draft="rpg-advanced"><summary>'+t('Проверка с условиями','Advanced ability check')+
      '</summary>'+form(ui,{type:'check'},'<div class="st-fields">'+fields+'</div>'+
        note(t('При преимуществе берём больший из двух d20, при помехе — меньший. Если есть оба, выберите обычный бросок. Модификатор характеристики уже учтён. Сложность можно оставить пустой.',
          'Advantage keeps the higher d20, disadvantage the lower. If both apply, choose Normal. The ability modifier is included. Difficulty is optional.'))+
        submit(t('Проверить','Roll check'),true))+'</details>'
  }
  function heroPanel(v,ui) {
    const {hero}=v,{t,icon}=ui
    const subtitle=(hero.calling||'').trim()?ui.esc(hero.calling)+' · '+t('Уровень ','Level ')+hero.level:t('Уровень ','Level ')+hero.level
    const active=actingHero(v,ui)
    const top='<div class="tc-picture st-hero-art"><div><h2 class="st-title">'+ui.esc(hero.name)+'</h2>'+note(subtitle)+'</div>'+(window.art?.('rpg')||'')+'</div>'+
      (active?'<div class="st-turn"><div class="st-actor turn-current" aria-current="true" role="status">'+active.avatar+
        '<div><small>'+t('Раунд ','Round ')+v.round+'</small><strong title="'+active.name+'"><span class="turn-announce">'+t('Ходит ','Playing now · ')+'</span>'+active.name+'</strong></div></div>'+
        nextTurn(v,ui)+'</div>':'')+
      '<div class="st-hp-line"><div class="st-hp-cap">'+icon('heart')+t('Здоровье','Health')+'</div>'+hpControls({id:ui.id,...hero},ui)+'</div>'+
      '<progress class="st-hp" aria-label="'+t('Здоровье','Health')+'" value="'+hero.hp+'" max="'+hero.max+'"></progress>'
    const stats='<div class="st-stats">'+keys.map(key=>choiceButton(ui,{type:'check',ability:key},
      '<span>'+tr(ui,abilities[key])+'</span><strong>'+signed(modifier(hero[key]))+'</strong>')).join('')+'</div>'
    const editor='<details class="st-entry" data-draft="rpg-sheet"><summary>'+t('Изменить персонажа','Edit character')+'</summary>'+
      form(ui,{type:'sheet'},
        '<div class="st-fields">'+
          input(ui,'name',t('Имя','Name'),hero.name,'maxlength="36" required')+
          input(ui,'calling',t('Класс или занятие','Class or calling'),hero.calling,'maxlength="70"')+
          input(ui,'level',t('Уровень','Level'),hero.level,number(1,99))+
          input(ui,'max',t('Максимум ОЗ','Maximum HP'),hero.max,number(1,9999))+
        '</div><div class="st-attributes">'+keys.map(k=>input(ui,k,tr(ui,abilities[k]),hero[k],number(1,30))).join('')+'</div>'+
        submit(t('Сохранить лист','Save sheet'),true))+'</details>'
    const log=v.feed.find(e=>e.roll)
    return '<article class="panel st-layout-grid st-character">'+top+
      cap(icon('dice')+t('Выберите характеристику для проверки d20','Choose an ability for a d20 check'))+stats+
      form(ui,{type:'roll'},'<div class="st-inline">'+
        input(ui,'expr',t('Свой бросок','Custom roll'),'2d6+3','maxlength="24" required placeholder="2d6+3"')+
        submit(t('Бросить','Roll'),true)+'</div>')+
      (log?'<div class="st-evidence" aria-live="polite">'+feedEntry(log,v,ui)+'</div>':'')+checkPanel(ui)+editor+'</article>'+
      '<article class="panel st-layout-grid st-notebook">'+cap(icon('lock')+t('Видно только вам','Private to you'))+
        form(ui,{type:'personal'},area(ui,'bag',t('Инвентарь','Inventory'),hero.bag,1800)+
        area(ui,'memo',t('История и заметки','Backstory and notes'),hero.memo,3600,4)+submit(t('Сохранить заметки','Save notes')))+'</article>'
  }
  function partyPanel(v,ui) {
    const {t,icon,esc,host,id,players}=ui
    const now=v.order[v.cursor]
    const ordered=now?v.order.map(e=>v.roster.find(p=>p.id===e.id)):v.roster
    const cards=ordered.map((p,i)=>{
      const participant=players.find(player=>player.id===p.id)
      const details=participant?[participant.name!==p.name?esc(participant.name):'',esc(p.calling),t('Уровень ','Level ')+p.level].filter(Boolean).join(' · '):t('Персонаж ведущего','GM character')
      return '<div class="st-layout-row st-member'+(now&&i===v.cursor?' st-active turn-current" aria-current="true':'')+'"><div class="st-person">'+(participant&&ui.avatar?ui.avatar(participant):'<span class="tc-seal">'+icon('shield')+'</span>')+'<div class="st-micro">'+
        (now?cap(t('Инициатива ','Initiative ')+v.order[i].roll.total):'')+
        '<strong>'+esc(p.name)+'</strong>'+note(details)+'</div></div><div class="st-layout-grid">'+hpControls(p,ui)+
        (!participant&&host&&!now?choiceButton(ui,{type:'remove',target:p.id},t('Убрать','Remove')):'')+'</div></div>'
    }).join('')
    let toolbar=''
    if(now) {
      toolbar=nextTurn(v,ui)
      if(host)toolbar+='<details class="st-entry" data-draft="rpg-stop"><summary>'+t('Завершить сцену','End encounter')+'</summary>'+
        note(t('Порядок ходов сбросится. Здоровье и записи сохранятся.','The turn order will end. Health and notes are kept.'))+
        choiceButton(ui,{type:'stop'},t('Завершить сцену','End encounter'))+'</details>'
    }else if(host){
      toolbar=note(t('Ведущий начинает и завершает сцену здесь. Первым ходит герой с наибольшей суммой d20 и бонуса ловкости.','The GM starts and ends encounters here. Highest d20 plus Dexterity modifier goes first.'))+form(ui,{type:'start'},(players.length>1?'<label class="st-tick"><input type="checkbox" name="include" value="yes" '+(ui.sharedTV?'checked ':'')+'data-draft="rpg-gm">'+
        t('Включить моего героя','Include my character')+'</label>':'')+
        submit(t('Бросить инициативу','Roll initiative'),true))
    }else toolbar=note(t('Ведущий бросит инициативу за всех и начнёт сцену.','The GM rolls initiative for everyone to start the encounter.'))
    let extras=''
    if(host&&!now&&v.roster.length-players.length<10) {
      extras='<details class="panel st-entry" data-draft="rpg-add"><summary>'+t('Добавить персонажа ведущего','Add GM character')+'</summary>'+
        form(ui,{type:'add'},input(ui,'name',t('Имя','Name'),'','maxlength="36" required','npc')+'<div class="st-fields">'+
          input(ui,'max',t('Здоровье','Health'),10,number(1,9999),'npc')+input(ui,'dex',t('Ловкость','Dexterity'),10,number(1,30),'npc')+
          '</div>'+submit(t('Добавить','Add'),true))+'</details>'
    }
    const active=actingHero(v,ui)
    const round=now?t('Раунд ','Round ')+v.round:t('Отряд','Party')
    const focus=t('Инициатива','Initiative')+(now?' · '+now.roll.total:'')
    const table=ui.table?.({compact:true,turn:active?.player||null,
      seats:players.map(({id})=>{
        const p=v.roster.find(p=>p.id===id)
        return {id,detail:t('ОЗ ','HP ')+p.hp+'/'+p.max}
      }),center:'<div class="st-focus">'+icon('dice')+'<b>'+round+'</b><h2>'+focus+'</h2></div>'})
    return '<div class="st-spread st-layout-grid st-initiative"><div class="st-layout-grid">'+(table||'')+
      (toolbar||!table?'<div class="panel st-layout-grid">'+(table?'':cap(icon('users')+round)+'<h2 class="st-title">'+focus+'</h2>')+toolbar+'</div>':'')+extras+'</div>'+
      '<div class="panel st-layout-grid st-company">'+cap(icon('users')+(now?t('Порядок ходов','Turn order'):t('Участники','Participants')))+cards+'</div></div>'
  }
  function feedEntry(e,v,ui) {
    const {t,icon,esc}=ui
    const human=id=>esc(ui.players.find(p=>p.id===id).name)
    const title=e.to?icon('lock')+human(e.id)+' → '+human(e.to):human(e.id)
    if(e.roll) {
      const {mod,dice,total,sides}=e.roll
      if(e.kind==='check'&&(e.attempts||e.dc!==undefined||e.bonus)){
        const name=tr(ui,abilities[e.ability])
        const mode=e.attempts?(e.mode==='advantage'?t('Преимущество','Advantage'):t('Помеха','Disadvantage')):'d20'
        const kept=e.attempts?e.attempts.join(' / ')+' → '+dice[0]:dice[0]
        const sum=kept+' '+signed(mod-(e.bonus||0))+(e.bonus?' '+signed(e.bonus):'')+' = '+total
        const verdict=e.dc===undefined?t('Итог ','Total ')+total:
          (total>=e.dc?t('Успех','Success'):t('Неудача','Failure'))+' · '+t('Сложность ','DC ')+e.dc
        return cap(title+' · '+name+' · '+mode)+'<div class="st-result"><span>'+esc(sum)+'</span><strong>'+esc(verdict)+'</strong></div>'
      }
      const roll=(e.ability?tr(ui,abilities[e.ability])+' · ':'')+dice.length+'d'+sides+(mod?signed(mod):'')
      return cap(title+' · '+roll)+'<div class="st-result"><span>'+dice.join(' + ')+(mod?' '+signed(mod):'')+'</span><strong>'+t('Итог ','Total ')+total+'</strong></div>'
    }
    return cap(title)+'<div class="st-prose">'+esc(e.text)+'</div>'
  }
  function journalPanel(v,ui) {
    const {t,players,host,id,esc,icon}=ui
    const others=ui.sharedTV?[]:players.filter(p=>p.id!==id)
    const canPost=!v.full||others.length>0
    const recipients=[...(!v.full?[{id:'all',name:t('Всем','Everyone')}]:[]),...others]
    const target=!recipients.length?'':recipients.length===1?
      '<input type="hidden" name="to" value="'+recipients[0].id+'">'+cap(esc(recipients[0].name)):
      recipients.length===2?
      '<div class="st-duo">'+recipients.map((p,i)=>'<label class="st-tick"><input type="radio" name="to" value="'+p.id+'" '+(i===0?'checked':'')+' data-draft="rpg-to-'+p.id+'">'+esc(p.name)+'</label>').join('')+'</div>':
      '<label class="st-field"><span>'+t('Кому','Recipient')+'</span><select name="to" data-draft="rpg-recipient">'+
        recipients.map(p=>'<option value="'+p.id+'">'+esc(p.name)+'</option>').join('')+'</select></label>'
    return '<div class="st-layout-grid st-spread st-journal"><div class="st-layout-grid">'+(host?'<details class="panel st-entry" data-draft="rpg-goal-panel"><summary>'+t('Задать общую цель','Set party goal')+'</summary>'+
      form(ui,{type:'topic'},area(ui,'goal',t('Цель','Objective'),v.goal,320,2,true)+submit(t('Обновить','Update')))+'</details>':'')+
      (v.full?note(t('Журнал заполнен. Сохраните кампанию и начните следующую часть.','The journal is full. Save this campaign and begin the next part.')):'')+
      (canPost?'<article class="panel">'+form(ui,{type:'log'},target+area(ui,'text',ui.sharedTV?t('Запись для всех','Public entry'):t('Запись или личное сообщение','Journal entry or private message'),'',1200,3,true)+
        submit(t('Отправить','Send'),true))+'</article>':'')+
      '</div><div class="panel st-layout-grid">'+cap(icon('book')+t('События кампании','Campaign events'))+
        (v.feed.map(e=>'<article class="st-feed">'+feedEntry(e,v,ui)+'</article>').join('')||'<div class="st-empty-journal">'+(window.art?.('rpg')||'')+note(t('Здесь появятся записи, броски и сообщения.','Entries, rolls and messages will appear here.'))+'</div>')+'</div></div>'
  }
  const startingHp=[6,8,10,12,15,18,20,24,30]
  Games.rpg={
    min:1,max:8,bots:false,
    validate:pack=>pack?.game==='rpg'&&valid(pack.title,100)&&valid(pack.goal,320)&&
      (pack.startHp===undefined||startingHp.includes(pack.startHp)),
    init(players,pack) {
      const party={}
      const hp=startingHp.includes(pack?.startHp)?pack.startHp:12
      for(const p of players)party[p.id]={...blankHero(p.name),hp,max:hp}
      return {done:false,party,feed:[],journal:[],goal:valid(pack?.goal,320)?pack.goal:'',round:0,cursor:0,order:[],extras:[],serial:0,seq:0}
    },
    act:actRpg,view:viewRpg,
    render(v,ui) {
      const {t,local,esc}=ui
      const tab=ui.sharedTV?(local.rpgTab==='log'?'log':'party'):local.rpgTab||'sheet'
      return '<section class="st-wrap st-layout-grid st-rpg">'+tabs('rpgTab',tab,[...(ui.sharedTV?[]:[['sheet',t('Герой','Hero')]]),['party',t('Отряд','Party')],['log',t('Журнал','Journal')]])+
        (v.goal?'<div class="st-evidence st-objective">'+cap(t('Общая цель','Party objective'))+'<div class="st-prose">'+esc(v.goal)+'</div></div>':'')+
        (tab==='party'?partyPanel(v,ui):tab==='log'?journalPanel(v,ui):'<div class="st-sheet-pair">'+heroPanel(v,ui)+'</div>')+'</section>'
    }
  }
})()
