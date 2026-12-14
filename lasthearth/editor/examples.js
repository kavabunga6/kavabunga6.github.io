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
  function blank(en){
    return {api:2,id:'my_mod',name:en?'My mod':'Мой мод',author:'',version:'1.0',description:''};
  }
  function entry(kind,id,en,size=16) {
    const named=(name,english,extra)=>({id,name:en?english:name,...extra});
    switch(kind) {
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
  return {tea,blank,entry,step};
})();
