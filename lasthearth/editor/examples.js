/* Original editable examples. Every graphic here is stored as normal API 2 pixel data. */
'use strict';
const HearthExamples = (() => {
  const colours = {
    x:'#241e25', w:'#fff4ce', a:'#ffc665', b:'#d06b30', c:'#923a22', d:'#603229',
    s:'#ffe09a', l:'#a9e7bc', m:'#57ae8b', n:'#317569', o:'#24494b', p:'#132f38',
    f:'#cbdf62', g:'#7eb535', h:'#427840', j:'#24452d', r:'#d6392d', t:'#ff7151',
    u:'#748483', v:'#d1d9bf', z:'#9af6e95c', e:'#dbffedb9'
  };
  function picture(id,draw) {
    const grid=Array.from({length:32},()=>Array(32).fill('.'));
    function row(y,x,line){for(let i=0;i<line.length;i++) if(line[i]!==' ') grid[y][x+i]=line[i];}
    function block(y,x,lines){lines.forEach((s,i)=>row(y+i,x,s));}
    function box(y,x,w,h,c){for(let i=0;i<h;i++)row(y+i,x,c.repeat(w));}
    draw(row,block,box);
    const frame=grid.map(line=>line.join(''));
    if(frame.some(s=>s.length!==32 || /[^.]/.test(s.split('').filter(k=>k!=='.' && !colours[k]).join('')))) throw Error(id);
    return {id,palette:Object.fromEntries(Object.entries(colours).filter(([k])=>frame.some(s=>s.includes(k)))),frames:[frame]};
  }
  function cup() {
    const d=picture('tea',(row,block)=>{
      block(1,9,[
        '       z','      ez','     ze   z',' z   ez  ez',' ez  ez ze',
        '  ez  ez e','  ze  ez ze','  z   z   z'
      ]);
      block(23,1,[
        '    xxxxxxxxxxxxxxxxxxxxxxx','  xxlaaaaaaaaaaaaaaaaaaaaabxx',' xllmmmmmmmmmmmmmmmmmmmmmmnnnx',
        ' xnnnnnnnnnnnnnnnnnnnnnnnnnoox','  xoooonnnnnnnnnnnnnnnooooppx',
        '   xxppppppppppppppppppppxx','     xxxxxxxxxxxxxxxxxxxx'
      ]);
      block(13,22,[
        ' xxxxxxx','xlawwaabx','xlmnonnnbx','xmnxxxomnx','xox   xnnx',
        ' xp  xlnox','    xlmox','  xxlmnx',' xamnnx',' xnnox',' xxxx'
      ]);
      block(9,4,[
        '    xxxxxxxxxxxxxxx','  xxwssssssssssssabxx',' xwssbbccccccccccbbasx',
        'xwsbcdcccccrrccccccbax','xsbcrrrrttbbbbrrrrcbax','xawwwsssssssssssssaaax',
        ' xlaaaaaaaaaaaaaaaabx',' xlmmmmmmmmmmmmmmnnox',' xlwlmmmmmmmmlmmnnnox',
        ' xlwlmmmmmasammmnnnox','  xlmmmmmwwwmmmnnnox','  xmmmmmasassmnnnoox',
        '   xmmmmmaammnnnoox','   xnnmmmmmmnnnooox','    xoonnnnnnooopx',
        '     xbbaaaaaabbx','      xooooooooox','       xxxxxxxxx'
      ]);
      block(9,16,['     jj','    jggj','jj jgfgh','jfgjfgj',' jghgj','  jj']);
      block(18,1,['xjjx','xfgghx',' jggghx   xx','  jhhhj  jfgx','   jjjj jgghx','    jjjjjhhx']);
      block(22,3,['  xx  xxx',' xttrxtwtx','xttrrxttrcx','xrrrcxrrrcx',' xccxxxxcx','  xx']);
    });
    d.fps=2;
    const frame=d.frames[0];
    d.frames.push(frame.map((line,y)=>y<9? (y<5?line.slice(1)+'.':'.'+line.slice(0,-1)):line));
    return d;
  }
  function herbs(){
    return picture('mint',(row,block)=>{
      block(3,10,['    xxx','  xxfgx',' xwffggx',' xffgfghx',' xfgffhgx',' xfggfhgx','  xgfggghx','  xgfghhhx','   xffghhx','   xfgfhx','    xgfhx','     xggx','      xhx']);
      block(6,18,['        xxxx','      xxfffx','    xxfggghx','   xffgfgghx','  xffgghghx','  xfggfghhx',' xfgffghhx',' xffgghhx',' xgghhxx',' xhhxx',' xxx']);
      block(8,2,['xxxx','xfffxxx',' xfgffgxx',' xfggfgfgxx','  xfghggffgx','  xggghhggfgx','   xgghhhhgggx','    xxghhhhhghx','      xxxxxxxx']);
      block(14,7,['          xxx  xxx','  xx    xxfgxxxgfx','  xgxxxxgggxfggghx','   xggggggghghhhx','    xgghhhgghxxx','     xxhghxxx','    xxwssssx','    xsabbbbx','    xbbasssx','     xxbbbx','     xghxghx','    xgfhxggx','    xghxxghx','    xxx xxxx']);
      block(15,9,['  xxx',' xtwtx',' xttrcx','xrrrcx',' xccx']);
    });
  }
  function cottage(){
    return picture('kiosk',(row,block,box)=>{
      box(5,21,5,8,'x');box(6,22,3,7,'u');box(5,21,5,2,'v');
      box(14,5,22,14,'x');box(15,6,20,12,'b');box(16,7,18,11,'c');
      for(let x=8;x<26;x+=4) box(16,x,1,10,'d');
      for(let i=0;i<11;i++){
        const w=i*2+2;
        row(3+i,14-i,'x'+(i%3===0?'a':'s')+(i%3===0?'n':'m').repeat(w)+(i%3===0?'o':'n')+'x');
      }
      box(14,3,26,2,'x');box(14,4,24,1,'o');box(15,6,19,1,'a');
      block(17,8,['xxxxxxxx','xswxwsax','xwaxasax','xxxxxxxx','xsaxswax','xaaxaaax','xxxxxxxx']);
      block(17,18,['xxxxx','xdadx','xbcbx','xbcbx','xbcbx','xbcbx','xwabx','xbcbx','xbcbx','xxxxx']);
      box(26,3,26,3,'x');box(26,4,24,1,'v');box(27,4,24,1,'u');
      block(8,13,[' xxxx','xaawax','xawwax','xbaaax',' xbbx']);
    });
  }
  function book(){
    return picture('herbalism',(row,block,box)=>{
      for(let i=0;i<4;i++){box(6-i,4+i,20,21,'x');box(7-i,5+i,18,19,'s');}
      box(4,8,18,18,'d');box(5,9,16,16,'b');box(6,10,14,14,'o');box(7,11,12,12,'n');
      box(23,6,17,1,'w');box(25,6,17,1,'a');box(26,5,20,1,'x');
      block(8,12,['      ff','    fffg','   ffggh','   fgggh','fallggg',' ffagh','  gagfff','    fgg','   fg','  fg']);
      block(23,17,['xrtx','xrtx','xrtx','xrtx','xr x','x  x']);
    });
  }
  function tea(){
    return {
      api:2,id:'forest_tea',name:'Лесная чайная',nameEn:'Woodland Tea',version:'1.0',author:'LastHearth',
      description:'Изучите травничество, постройте чайную и варите чай на продажу.',
      descriptionEn:'Study herbalism, build a tea house and brew tea for trade.',
      resources:[
        {id:'tea',name:'Ягодный чай',en:'Berry tea',category:'kitchen',price:12,start:3,
          description:'Горячий настой из лесных ягод и листьев мяты. Его охотно покупают торговцы.',
          descriptionEn:'A hot infusion of wild berries and mint leaves. A favourite with traders.'},
        {id:'mint',name:'Сушёная мята',en:'Dried mint',category:'crops',price:4,start:6,
          description:'Высушенные в тени листья для заварки.',descriptionEn:'Shade-dried leaves for brewing tea.'}
      ],
      research:[{id:'herbalism',name:'Травничество',en:'Herbalism',category:'farming',seconds:45}],
      buildings:[{id:'kiosk',name:'Чайная',en:'Tea house',type:'station',category:'food',seconds:18,cost:{'core:wood':12,'core:stone':5},strength:80,research:'herbalism'}],
      recipes:[
        {id:'dry',name:'Высушить мяту',en:'Dry mint',sprite:'mint',category:'preserving',station:'core:bench',input:{'core:herbs':1},output:{mint:3},seconds:6},
        {id:'brew',name:'Заварить чай',en:'Brew tea',sprite:'tea',category:'kitchen',station:'kiosk',input:{mint:1,'core:food':1},output:{tea:2},seconds:5}
      ],
      sprites:[cup(),herbs(),cottage(),book()]
    };
  }
  // A spring choice stores a local flag. The daily rule only pays the
  // promised cloth after the player accepts the letter.
  function letters(){
    return {
      api:2,id:'spring_post',name:'Весенняя почта',version:'1.0',author:'LastHearth',
      description:'Ответьте на письмо гонца и дождитесь благодарности ткачей.',
      translations:{en:{name:'Spring post',description:'Reply to a courier and wait for a gift from the weavers.'},
        es:{name:'Correo de primavera',description:'Responde al correo y espera el regalo de los tejedores.'}},
      events:[{id:'letter',name:'Письмо из долины',text:'Ткачи зовут гонца в дорогу. Показать ему переправу?',
        translations:{en:{name:'Valley letter',text:'A courier is looking for the weavers. Show the way across the river?'},
          es:{name:'Carta del valle',text:'El mensajero busca a los tejedores. ¿Le enseñamos el vado?'}},
        when:['season == spring','day >= 1'],
        a:{label:'Показать путь',translations:{en:{label:'Show the way'},es:{label:'Guiar al mensajero'}},
          do:['set guided 1','mood 2']},
        b:{label:'Дать карту',translations:{en:{label:'Give a map'},es:{label:'Dar un mapa'}},
          reward:'core:bread',count:1}}],
      scripts:[{id:'parcel',name:'Посылка ткачей',en:'Weavers’ parcel',
        when:['season == spring','answered.letter == 1','flag.guided == 1'],
        do:['give core:cloth 2','set guided 2'],limit:1,interval:1,chance:100}],
      scenarios:[{id:'mail',name:'Весть с переправы',en:'News from the ford',
        steps:[{name:'Ответить гонцу',en:'Reply to the courier',description:'Весной выберите ответ на письмо из долины.',
          descriptionEn:'Reply to the valley letter in spring.',measure:'answered.letter',target:1,reward:{'core:planks':3}}]}],
      widgets:[{id:'kept',name:'Исполненные обещания',en:'Pledges kept',slot:'world',
        measure:'kept',target:1,warn:'low',when:['answered.letter == 1','danger < 60']}]
    };
  }
  function teaOrders(){
    return {
      api:2,id:'tea_orders',name:'Заказы для чайной',nameEn:'Tea house orders',version:'1.0',author:'LastHearth',
      description:'Включите «Лесную чайную» первой. Осенью торговцы меняют серебро на чай.',
      descriptionEn:'Enable Woodland Tea first. In autumn traders pay silver for tea.',
      requires:{forest_tea:'1.0'},compatibleSince:'1',
      events:[{id:'fair',name:'Ярмарка',en:'Autumn fair',text:'У нас есть ягодный чай для гостей. Продать две кружки?',
        textEn:'We have enough berry tea for visitors. Sell two cups?',
        when:['season == autumn','stock.forest_tea:tea >= 2'],sprite:'forest_tea:tea',
        a:{label:'Продать',en:'Sell',cost:'forest_tea:tea',amount:2,reward:'core:silver',count:20},
        b:{label:'Оставить дома',en:'Keep at home',do:['mood 2']}}],
      recipes:[{id:'winter',name:'Зимний чай',en:'Winter tea',station:'forest_tea:kiosk',research:'forest_tea:herbalism',
        season:'winter',input:{'forest_tea:mint':1,'core:apples':1},output:{'forest_tea:tea':3}}]
    };
  }
  function roadside(){
    return {
      api:4,id:'roadside',name:'Дым у реки',nameEn:'Smoke by the river',version:'1.0',author:'LastHearth',
      description:'У отшельника можно купить лёгкие поножи. Через несколько дней контрабандисты приведут пленника.',
      descriptionEn:'A hermit sells light greaves. Several days later smugglers arrive with a captive.',
      resources:[
        {id:'reedbow',name:'Речной арбалет',en:'River crossbow',category:'equipment',equipment:'crossbow',
          damage:22,range:6,reloadMs:2100,price:98},
        {id:'guards',name:'Лёгкие поножи',en:'Light greaves',category:'equipment',equipment:'legs',
          protection:13,movePenalty:2,price:46},
        {id:'helm',name:'Каска часового',en:'Sentry helmet',category:'equipment',equipment:'helmet',
          protection:18,movePenalty:3,price:66,start:1}
      ],
      drops:[{id:'peddler',resource:'guards',amount:1},{id:'cache',resource:'reedbow',amount:1}],
      encounters:[
        {id:'visitor',name:'Тихон',en:'Rowan',
          description:'В долине поселился охотник.',descriptionEn:'A hunter has settled in the valley.',
          when:['day >= 2'],roadside:'hermit',profession:'hunter',drop:'peddler',limit:1},
        {id:'smoke',name:'Дым над деревьями',en:'Smoke above the treetops',
          when:['day >= 5'],roadside:'smuggler',days:2,prisonerChance:100,
          roles:['lookout','shield','marksman'],drop:'cache',limit:1},
        {id:'rivals',name:'Следопыты вышли к тракту',en:'Trackers reach the road',
          when:['day >= 9'],raid:2,roles:['lookout','marksman'],chance:20,limit:1}
      ]
    };
  }
  function mine(){
    return {
      api:3,id:'forgotten_mine',name:'Забытая шахта',nameEn:'Forgotten mine',version:'1.0',author:'LastHearth',
      description:'Ищите шахту в горах. За обвалом остались шахтёрские запасы и их страж.',
      descriptionEn:'Look for a mine in the hills. The miners left provisions behind the cave-in. A sentry still stands guard.',
      resources:[
        {id:'ration',name:'Паёк шахтёра',en:'Miner’s ration',food:'snack',nutrition:32,spoilage:5,category:'kitchen',price:8},
        {id:'coat',name:'Кожаная куртка',en:'Leather coat',equipment:'clothing',protection:12,category:'equipment',price:24}
      ],
      buildings:[{id:'pantry',name:'Кладовая',en:'Pantry',type:'granary',animation:'join',cost:{'core:wood':14},category:'storage'}],
      recipes:[{id:'rations',name:'Собрать пайки',en:'Pack rations',action:'bench',station:'core:bench',input:{'core:bread':1,'core:apples':1},output:{ration:2}}],
      jobs:[{id:'reserve',name:'Пополнить пайки',en:'Restock rations',action:'craft',resource:'ration',below:6,recipe:'rations',priority:2}],
      drops:[{id:'gear',resource:'coat',amount:1},{id:'lunch',resource:'ration',amount:2}],
      enemies:[{id:'guard',name:'Смотритель',en:'Watchman',base:'skeleton',hp:45,damage:12,pursuit:5,drop:'gear'}],
      dungeons:[{id:'shaft',name:'Обвал',en:'Cave-in',theme:'cave',count:1,guards:['core:rat','guard'],cache:'lunch',relic:'core:gears'}],
      encounters:[{id:'rumble',name:'Гул в горах',en:'Rumble in the hills',when:['day >= 4'],chance:30,limit:2,interval:3,dungeon:'shaft'}]
    };
  }
  function echoes(){return {"api":4,"id":"echoes","version":"1.1.1","name":"Соляной след","nameEn":"Salt Trail","author":"LastHearth","description":"Когда темнеет, скелеты у соляных копей прибавляют шаг. Первый житель днём берётся за кирку. Ищите серебро под землёй.","descriptionEn":"At dusk the dead pick up their pace. The first settler favours mining by day. Search the salt mines for silver.","behaviors":[{"id":"miner","name":"Дневная смена","en":"Day shift","subject":"settler","target":"person:0","when":"day","action":"prefer","job":"mine","value":25},
      {"id":"restless","name":"Беспокойные кости","en":"Restless bones","subject":"enemy","target":"skeleton","when":"night","action":"pace","value":135}],"skeletons":[{"id":"mira","name":"Первый житель","en":"First settler","slot":0,"bones":{"shoulders":103,"forearm":96},"limits":{"elbow":148,"knee":155},"clips":[{"action":"walk","keys":[{"at":0,"lean":4,"leftArm":9,"rightArm":-9},
      {"at":50,"lean":4,"leftArm":-9,"rightArm":9}]},
      {"action":"pick","keys":[{"at":0,"lean":6,"twist":5},
      {"at":45,"lean":18,"twist":-6},
      {"at":80,"lean":12}]},
      {"action":"lift","keys":[{"at":0},
      {"at":46,"lean":9,"pitch":6,"leftKnee":12,"rightKnee":-11},
      {"at":99,"lean":-4}]},
      {"action":"carry","keys":[{"at":0,"lean":-4,"twist":5},
      {"at":50,"lean":-4,"twist":-5}]},
      {"action":"melee","keys":[{"at":0,"leftArm":6},
      {"at":33,"twist":13,"leftArm":16,"rightArm":11},
      {"at":58,"lean":8,"twist":-8},
      {"at":82,"lean":3}]},
      {"action":"shoot","keys":[{"at":0,"lean":3},
      {"at":58,"lean":6},
      {"at":68,"lean":-5,"pitch":-9,"rightElbow":8}]},
      {"action":"trailAttack","keys":[{"at":0,"twist":9},
      {"at":50,"lean":14,"leftArm":-9,"rightArm":12},
      {"at":99}]}]},
      {"id":"sentry","name":"Костяной страж","en":"Bone sentinel","enemy":"core:skeleton","clips":[{"action":"trailRun","keys":[{"at":0,"lean":10,"leftArm":13,"rightArm":-13},
      {"at":50,"lean":10,"leftArm":-13,"rightArm":13}]},
      {"action":"trailAttack","keys":[{"at":0,"twist":-8},
      {"at":52,"twist":16,"rightArm":15},
      {"at":99}]},
      {"action":"trailFall","keys":[{"at":0},
      {"at":75,"lean":20,"pitch":16,"leftArm":20,"rightArm":-20}]}]}],"layouts":[{"id":"galleries","name":"Старые штреки","en":"Old galleries","generator":"fixed","mirror":"x","rows":["#################","#@..L...#....S..#","#.###.#.#.#####.#","#...#.#...#..2..#","###.#.#####.#.#.#","#?..#..1..#.#.#R#","#.#.#####.#.#.###","#.#..C..#...#...#","#.#####.###.###.#","#....G..#..3....#","#################"]},
      {"id":"mine","name":"Соляные копи","en":"Salt mine","generator":"maze","loops":8,"widen":14,"mirror":"both"}],"dungeons":[{"id":"vault","name":"Соляной свод","en":"Salt vault","theme":"cave","variants":["galleries","mine"],"count":1,"guards":["core:skeleton","core:rat","core:skeleton"],"guard":"core:skeleton","guardChance":70,"cache":"core:medicine","relic":"core:silver"}],"compatibleSince":"1.0"};}
  function blank(en){
    return {api:4,id:'my_mod',name:en?'My mod':'Мой мод',author:'',version:'1.0',description:''};
  }
  function entry(kind,id,en,size=16) {
    const named=(name,english,extra)=>({id,name:en?english:name,...extra});
    switch(kind) {
      case 'layouts':return named('Штреки','Galleries',{generator:'maze',loops:6,widen:10});
      case 'behaviors':return named('Дневная смена','Day shift',{subject:'settler',action:'prefer',when:'day',job:'mine',value:15});
      case 'skeletons':return named('Походка','Gait',{slot:0,clips:[echoes().skeletons[0].clips[0]]});
      case 'drops':return {id,resource:'core:metal',amount:2};
      case 'enemies':return named('Смотритель','Watchman',{base:'skeleton',hp:45,damage:12});
      case 'dungeons':return named('Шахта','Mine',{theme:'cave',count:1,guards:['core:rat']});
      case 'encounters':return named('Разбойники','Brigands',{when:['day >= 4'],chance:20,limit:1,interval:3,raid:2});
      case 'jobs':return named('Пополнить дрова','Restock wood',{action:'chop',resource:'core:wood',below:20,radius:12,priority:2});
      case 'actors':return named('Проводник','Guide',{slot:0});
      case 'motions':return {id,actor:'guide',action:'idle',direction:6,file:'assets/idle.png'};
      case 'sounds':return {id,cue:'chop',file:'assets/axe.wav'};
      case 'resources':return named('Ресурс','Resource',{category:'materials',start:0,price:5});
      case 'buildings':return named('Мастерская','Workshop',{type:'station',category:'crafts',cost:{'core:wood':10},seconds:15,strength:60});
      case 'research':return named('Технология','Technology',{category:'foundations',seconds:60});
      case 'recipes':return named('Сделать доски','Make planks',{category:'construction',station:'core:bench',input:{'core:wood':3},output:{'core:planks':2},seconds:10});
      case 'sprites':return {id,palette:{a:'#ffc564',b:'#fff1c8',c:'#8e512c',d:'#66b891',e:'#20332d'},frames:[Array(size).fill('.'.repeat(size))]};
      case 'biomes':return named('Предгорье','Foothills',{base:'valley',temperature:2,fertility:115});
      case 'animals':return named('Лесной олень','Forest deer',{base:'deer',count:3,speed:110,size:100});
      case 'plants':return named('Смородина','Currants',{base:'berry',count:4,reward:'core:food',amount:3});
      case 'traits':return named('Закалка','Hardiness',{settler:1,job:'all',warmth:3,rate:100});
      case 'professions':return named('Плотник','Carpenter',{settler:1,job:'build',rate:120});
      case 'diseases':return named('Простуда','Cold',{when:['season == winter'],interval:5,chance:10,severity:10});
      case 'factions':return named('Лесники','Foresters',{cost:'core:food',amount:2,reward:'core:wood',count:10,interval:7});
      case 'events':return named('Гости на закате','Guests at sunset',{when:['day >= 4'],text:en?'Share a meal with travellers?':'Поделиться ужином со странниками?',
        a:{label:en?'Share':'Угостить',cost:'core:meals',amount:1,do:['mood 3']},b:{label:en?'Refuse':'Отказать'}});
      case 'scripts':return {id,when:['day >= 7'],do:['give core:wood 4'],limit:1};
      case 'scenarios':return named('Первая зима','First winter',{steps:[step(en)]});
      case 'widgets':return named('Запас еды','Food reserve',{slot:'warehouse',measure:'stock.core:meals',target:10,warn:'low'});
      default:throw Error(kind);
    }
  }
  function step(en) {
    return {name:en?'Firewood':'Запас дров',description:en?'Gather 60 wood.':'Соберите 60 единиц древесины.',measure:'stock.core:wood',target:60,reward:{'core:meals':2}};
  }
  return {tea,letters,teaOrders,mine,echoes,roadside,blank,entry,step};
})();
