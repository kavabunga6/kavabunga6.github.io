'use strict'
// Original fantasy adventures. The complete package can be edited, exported
// or run on any device with the ordinary flow engine.
window.openAdventures = function openAdventures(t){
 const id=n=>'n'+n
 const node=(i,x,y,type,title,text,extra={})=>({
   id:id(i),x:40+x*270,y:40+y*165,type,title,text,...extra
 })
 const vote=(i,x,y,title,text,options)=>node(i,x,y,'scene',title,text,{
   mode:'vote',options:options.map(([label,to])=>({label,next:id(to)}))
 })
 const roll=(i,x,y,title,text,stat,amount,yes,no)=>node(i,x,y,'roll',title,text,{
   expr:'d20',stat,amount,next:id(yes),otherwise:id(no)
 })
 const effect=(i,x,y,title,action,amount,next,key='',stat=0,audience='all')=>node(i,x,y,'effect',title,'',{
   action,amount,key,stat,audience,next:id(next)
 })
 const check=(i,x,y,title,source,op,amount,next,otherwise,key='')=>node(i,x,y,'check',title,'',{
   source,op,amount,key,stat:0,next:id(next),otherwise:id(otherwise)
 })
 const turn=(i,x,y,next)=>node(i,x,y,'turn',t('Передать ход','Pass the turn'),'',{next:id(next)})
 const end=(i,x,y,title,text,victory='none')=>node(i,x,y,'end',title,text,{victory})
 const stat=(name,value=0)=>({name,value})
 const role=(name,secret)=>({name,secret,team:t('Отряд','Party'),visibility:'owner',count:1})
 const base=()=>({game:'flow',version:1,start:'n1',bots:'high',cards:[],deal:0,board:{kind:'none',w:3,h:3}})
 const scale=t('Лунная чешуйка','Moonscale')
 const vault={
   ...base(),
   title:t('Казна приливов','The Tidal Vault'),
   description:t('Ролевое приключение с d20. Найдите ключ от затопленной казны и верните дождь на остров.','A d20 adventure. Find the key to a sunken vault and bring rain back to the island.'),
   stats:[stat(t('Жемчуг','Pearls')),stat(t('Чутьё','Instinct'),2),stat(t('Ловкость','Agility'),3),stat(t('Воля','Resolve'),1)],
   items:[t('Карта отмелей','Chart of the shoals')],
   abilities:[
     {name:t('Песнь прибоя','Song of the surf'),stat:1,amount:3,uses:1},
     {name:t('Стальной дух','Iron spirit'),stat:3,amount:4,uses:1}
   ],
   roles:[
     role(t('Певец волн','Tide singer'),t('В архиве можно распознать голос ключа. Песнь прибоя поможет расслышать его.','In the archives you can hear the key calling. Song of the surf will help.')),
     role(t('Ныряльщик','Diver'),t('На рифе лежат и ключ, и лишняя жемчужина. Успейте до прилива.','The reef holds both the key and an extra pearl. Be quick.')),
     role(t('Хранитель чаши','Cup keeper'),t('За жемчужину страж уступит вам часть дождя. Для полного сосуда понадобится ключ и сильная воля.','A pearl will buy a little rain. A full vessel requires both the key and strong resolve.'))
   ],
   nodes:[
     vote(1,0,1,t('Вода ушла','Low tide'),
       t('Седьмой месяц на острове нет дождя. На час море отступило от дверей старой казны. Внутри заперты тучи. Нужно найти ключ — лунную чешуйку. Обсудите, где искать ключ, и выберите путь. Перед бросками можно применять способности героя.',
         'The island has seen no rain for seven months. For one hour the tide has receded from the old vault, where the clouds are locked away. Find the moonscale key. Discuss where to look and choose a route. Heroes may use abilities before a roll.'),
       [[t('Слушать архив раковин','Listen to the shell archive'),2],[t('Спуститься на риф','Dive to the reef'),3]]),
     roll(2,1,0,t('Голоса раковин','The shell choir'),
       t('Только одна раковина поёт о луне. Бросьте d20 с чутьём. При результате от {{target}} внутри окажется ключ.','Only one shell sings of the moon. Roll d20 with Instinct. A {{target}} or higher finds the key.'),1,10,5,6),
     roll(3,1,2,t('Сады кораллов','Coral gardens'),
       t('Проскользните между ветвей до обратной волны. За {{target}} и больше вы получите ключ и жемчужину.','Slip through the coral before the next wave. A {{target}} or higher earns the key and a pearl.'),2,15,4,6),
     effect(4,2,2,t('Дар рифа','Gift of the reef'),'add',1,5),
     effect(5,3,0,t('Забрать ключ','Take the key'),'give',1,6,scale),
     turn(6,4,1,7),
     check(7,5,1,t('Ключ найден?','Key found?'),'item','eq',1,8,9,scale),
     effect(8,7,0,t('Жемчуг стража','The guardian’s pearl'),'add',1,10),
     roll(9,6,2,t('Каменные ладони','Hands of stone'),
       t('Прибой унёс ключ, но в ладонях статуи блестит жемчуг. Вытащите жемчужину, пока пальцы не сомкнулись. Нужно {{target}} с ловкостью.','The key is gone, but a pearl glitters in the statue’s hands. Snatch it before the fingers close. A {{target}} with Agility will do.'),2,14,8,10),
     turn(10,8,1,11),
     vote(11,0,5,t('Цена дождя','The price of rain'),
       t('Страж предлагает обменять одну жемчужину на дождь для полей. Попытка открыть главную чашу опаснее, зато с ключом можно вернуть все тучи. Проверьте инвентарь и запас жемчуга. Без платы придётся пройти испытание воли.',
         'The guardian offers rain for the fields in exchange for one pearl. Opening the great cup is riskier, but the key could free every cloud. Check your inventory and pearls. Without payment you must face the trial of resolve.'),
       [[t('Отдать жемчужину','Offer a pearl'),12],[t('Потребовать всю чашу','Claim the whole cup'),13]]),
     check(12,1,4,t('Хватит жемчуга?','Can we pay?'),'stat','ge',1,19,13),
     roll(13,2,6,t('Испытание воли','Trial of resolve'),
       t('Страж перечисляет всё, чего вы боитесь. Сохраните спокойствие. При результате от {{target}} получите две жемчужины и сможете открыть чашу, если у вас есть ключ.','The guardian whispers your fears. Stand firm. A {{target}} or higher earns two pearls and a chance to open the cup if you have the key.'),3,15,14,18),
     effect(14,3,5,t('Награда за смелость','Reward for courage'),'add',2,15),
     check(15,4,5,t('Чешуйка в замке?','Key in the lock?'),'item','eq',1,16,17,scale),
     end(16,5,5,t('Небо вернулось','The sky returns'),t('Чешуйка поворачивается в замке. На остров обрушивается тёплый ливень. Утром снова забьют родники. Полная победа отряда!','The moonscale turns. A warm downpour sweeps the island. By morning the springs will flow again. A full victory for the party!'),'all'),
     end(17,5,4,t('Дождь до рассвета','Rain until dawn'),t('Страж поднимает край чаши. До утра над полями идёт дождь. Урожай спасён, но казна всё ещё хранит тайну вечных родников.','The guardian tips the cup. Rain falls over the fields until dawn. The harvest is saved, though the vault keeps the secret of the eternal springs.')),
     end(18,3,7,t('Следующий отлив','The next low tide'),t('Страж закрывает двери. Волна поднимает лодку и выносит вас к берегу. Сегодня тучи останутся в казне.','The guardian closes the gates. The tide carries your boat back to shore. Today the clouds stay in the vault.')),
     effect(19,3,4,t('Плата за дождь','Payment for rain'),'add',-1,17)
   ]
 }
 const spire={
   ...base(),
   title:t('Башня ветров','The Tower of Winds'),
   description:t('Исследуйте башню мага на поле 3 × 3. Верните два голоса колокола за три раунда.','Explore a wizard’s tower on a 3 × 3 board. Restore two voices to the bell in three rounds.'),
   stats:[stat(t('Голоса','Voices')),stat(t('Мастерство','Craft'),2),stat(t('Смелость','Courage'),3)],
   items:[t('Медный камертон','Copper tuning fork')],
   board:{kind:'square',w:3,h:3},
   abilities:[{name:t('Память камня','Memory of stone'),stat:1,amount:4,uses:1},{name:t('Глубокий вдох','Deep breath'),stat:2,amount:3,uses:1}],
   roles:[
     role(t('Звонарь','Bell keeper'),t('В центре башни поёт камертон. Там пригодится мастерство.','The tuning fork sings at the centre of the tower. Use Craft there.')),
     role(t('Заклинатель','Enchanter'),t('В клетке 3 можно вернуть сразу два голоса. Наберитесь смелости.','Space 3 can restore both voices at once. Gather your courage.'))
   ],
   nodes:[
     vote(1,0,1,t('Безмолвный полдень','The silent noon'),
       t('Башня мага перестала звонить, и время в городе застыло. За три раунда верните колоколу два голоса. Каждый герой ходит раз за раунд. Выберите один общий дар перед подъёмом.',
         'The wizard’s bell has fallen silent and time has stopped. Restore two voices within three rounds. Each hero moves once per round. Choose a blessing before you climb.'),
       [[t('Благословение ремесла · +2 к мастерству','Artisan’s blessing · +2 Craft'),2],[t('Песнь отваги · +2 к смелости','Brave song · +2 Courage'),3]]),
     effect(2,1,0,t('Дар ремесла','Craft blessing'),'add',2,4,'',1),
     effect(3,1,2,t('Дар отваги','Courage blessing'),'add',2,4,'',2),
     node(4,2,1,'move',t('Винтовая лестница','The winding stair'),
       t('Пройдите до двух клеток. В центре (5) за мастерство дают один голос. На балконе (3) порыв ветра может принести сразу два. На остальных клетках можно отдохнуть и усилить мастерство.',
         'Move up to two spaces. At the centre (5), Craft can earn one voice. On the balcony (3), a gust may carry two. Rest elsewhere to improve Craft.'),{steps:2,next:id(5)}),
     check(5,3,1,t('В центре?','At the centre?'),'cell','eq',5,6,7),
     roll(6,4,0,t('Хрустальное эхо','Crystal echo'),
       t('Ударьте камертоном по перилам. Чтобы настроить один голос, нужно {{target}} с мастерством.','Strike your tuning fork against the rail. Roll {{target}} with Craft to tune one voice.'),1,10,8,11),
     check(7,4,2,t('На балконе?','On the balcony?'),'cell','eq',3,9,10),
     effect(8,5,0,t('Чистая нота','A clear note'),'add',1,11),
     roll(9,5,2,t('Крылатый ветер','The winged wind'),
       t('Дух ветра кружит у балкона. Пропойте ему мотив колокола. За {{target}} со смелостью дух вернёт два голоса.','A wind spirit circles the balcony. Sing the bell’s tune. A {{target}} with Courage wins back two voices.'),2,17,12,11),
     effect(10,5,3,t('Передышка','Rest'),'add',2,11,'',1,'turn'),
     check(11,7,1,t('Два голоса?','Two voices?'),'stat','ge',2,13,14),
     effect(12,6,2,t('Дуэт','Duet'),'add',2,11),
     end(13,8,0,t('Первый удар','First chime'),t('Два голоса сливаются в звон. Часы в городе делают первый шаг, и птицы продолжают свой полёт. Отряд победил!','Two voices blend into a chime. The town clock ticks and the birds resume their flight. Victory!'),'all'),
     turn(14,7,3,15),
     check(15,6,4,t('Три раунда прошли?','Three rounds over?'),'round','ge',4,16,4),
     check(16,7,5,t('Один голос?','One voice?'),'stat','ge',1,17,18),
     end(17,8,4,t('Тихий звон','A faint chime'),t('Один голос будит город, но стрелки движутся вдвое медленнее. Маг приглашает вас вернуться за второй нотой.','One voice wakes the town, but time moves at half speed. The wizard asks you to return for the second note.')),
     end(18,8,6,t('Застывший город','A city on pause'),t('Камертон умолкает. Время остановилось до следующего полудня. У отряда будет новая попытка.','The fork falls silent. Time stands still until the next noon, when the party can try again.'))
   ]
 }
 const whale={
   ...base(),
   title:t('Звёздный кит','Star Whale'),
   description:t('Первая экспедиция с d20. Почините колокол внутри космического кита и выведите его из ледяных колец.','A first d20 expedition. Mend the bell inside a space whale and guide her out of the ice rings.'),
   stats:[stat(t('Слух','Ear'),2),stat(t('Ремесло','Craft'),4),stat(t('Курс','Navigation'),1)],
   items:[t('Серебряная нить','Silver thread')],
   abilities:[
     {name:t('Верный тон','Perfect pitch'),stat:0,amount:3,uses:1},
     {name:t('Звёздный атлас','Star atlas'),stat:2,amount:3,uses:1}
   ],
   roles:[
     role(t('Запевала','Lead singer'),t('Колокол отзовётся на ноту в такт сердцу кита. Перед пением пригодится «Верный тон».','The bell follows the whale’s heartbeat. Use Perfect pitch before singing.')),
     role(t('Мастер','Tinker'),t('Серебряная нить годится для ремонта. Обмотайте ею треснувший обод.','The silver thread can mend the bell. Wind it around the cracked rim.')),
     role(t('Штурман','Navigator'),t('Путь в бухту короче пути к стае. Перед выбором курса загляните в атлас.','The cove is closer than the pod. Use the Star atlas before the navigation roll.'))
   ],
   nodes:[
     vote(1,0,1,t('Сигнал изнутри','A call from within'),
       t('Звёздный кит Лира сбилась с пути в ледяных кольцах планеты. Она впустила ваш экипаж внутрь. Между рёбрами висит её звёздный колокол. В ободе трещина, и Лира больше не слышит эхо льдин. Обсудите, как вернуть колоколу голос.',
         'Lyra the star whale is lost in a planet’s ice rings. She lets your crew aboard. Her star bell hangs between her ribs. A crack in the rim has silenced the echoes she uses to dodge the ice. Discuss how to make the bell ring again.'),
       [[t('Спеть в такт сердцу','Sing with her heartbeat'),2],[t('Стянуть трещину нитью','Bind the crack with thread'),3]]),
     roll(2,1,0,t('Нота под рёбрами','A note beneath the ribs'),
       t('Пойте в такт ударам сердца Лиры. Бросьте d20. Игра прибавит ваш слух. При результате от {{target}} колокол подхватит ноту и весь экипаж получит +3 к курсу.','Sing in time with Lyra’s heart. Roll a d20. The game adds your Ear bonus. On {{target}} or more the bell joins in and everyone gains +3 Navigation.'),0,10,4,6),
     roll(3,1,2,t('Серебряный шов','Silver seam'),
       t('Протяните нить между краями трещины. Бросьте d20 с ремеслом. При результате от {{target}} шов выдержит звон и весь экипаж получит +6 к курсу.','Lace the crack shut. Roll a d20 with Craft. On {{target}} or more the seam holds when the bell rings and everyone gains +6 Navigation.'),1,15,5,6),
     effect(4,2,0,t('Чистая нота','A clear note'),'add',3,6,'',2),
     effect(5,2,2,t('Прочный шов','A firm seam'),'add',6,6,'',2),
     turn(6,3,1,7),
     vote(7,4,1,t('Два огонька','Two lights'),
       t('Сквозь прозрачный бок Лиры видны огонь маяка и далёкие вспышки её стаи. В бухте можно укрыться. Догнать стаю труднее. Выберите курс. Даже если колокол смолк, можно вести Лиру по звёздам.',
         'Through Lyra’s translucent flank you see a beacon and the distant flashes of her pod. The cove offers shelter. Reaching the pod is harder. Choose a route. Even if the bell fell silent, the stars can guide you.'),
       [[t('К маяку в бухте','Head for the beacon'),8],[t('За огнями стаи','Follow the pod'),9]]),
     roll(8,5,0,t('Ледяная арка','Ice arch'),
       t('Проведите Лиру под аркой из льда. Нужно {{target}} с учётом курса. Перед броском можно применить «Звёздный атлас».','Guide Lyra under an ice arch. You need {{target}} including Navigation. You can use the Star atlas before rolling.'),2,10,10,11),
     roll(9,5,2,t('Сквозь кольца','Through the rings'),
       t('Найдите просвет между льдинами. Нужно {{target}} с учётом курса. Перед броском можно применить «Звёздный атлас».','Find a gap in the drifting ice. You need {{target}} including Navigation. You can use the Star atlas before rolling.'),2,15,12,11),
     end(10,6,0,t('Бухта фонарей','Lantern Cove'),t('Лира в безопасности. Смотрители маяка зажигают фонари в такт её сердцу. К утру стая найдёт дорогу в бухту.','Lyra is safe. The keepers blink their lanterns in time with her heart. By morning the pod will find the cove.'),'all'),
     end(11,6,1,t('Вахта до рассвета','The dawn watch'),t('Лёд смыкается впереди. Лира сворачивается вокруг тёплого камня. Вы остаётесь с ней на ночную вахту. На рассвете кольца разойдутся и можно будет повторить попытку.','The ice closes ahead. Lyra curls around a warm rock. You stay with her through the night. At dawn the rings will part and you can try again.')),
     end(12,6,2,t('Хор созвездий','A choir of stars'),t('Лира вырывается из колец. Ей отвечает целая стая. Изнутри вы слышите, как киты вплетают в песню имена всех членов экипажа.','Lyra clears the rings. Her whole pod answers. From inside you hear the whales weaving every crew member’s name into their song.'),'all')
   ]
 }
 return {vault,spire,whale}
}
