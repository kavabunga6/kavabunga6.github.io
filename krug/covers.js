'use strict'
// Original miniatures in a common 480 x 224 framing. Centre crops also
// serve as the compact illustrations in the table header and player list.
;(()=>{
  const many=(n,draw)=>Array.from({length:n},(_,i)=>draw(i)).join('')
  const path=(d,c,attrs='')=>'<path d="'+d+'" fill="'+c+'" '+attrs+'/>'
  const stroke=(d,c,w=1)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"')
  const box=(x,y,w,h,c,r=0)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+c+'"/>'
  const oval=(x,y,w,h,c)=>'<ellipse cx="'+x+'" cy="'+y+'" rx="'+w+'" ry="'+h+'" fill="'+c+'"/>'
  const dot=(x,y,r,c)=>oval(x,y,r,r,c)
  const group=(transform,s)=>'<g transform="'+transform+'">'+s+'</g>'
  const at=(x,y,s,k=1,a=0)=>group('translate('+x+' '+y+') rotate('+a+') scale('+k+')',s)
  const rot=(a,s)=>group('rotate('+a+')',s)
  const bg=c=>box(0,0,480,224,c)
  const star=(x,y,k=1,c='#FFF5C2')=>at(x,y,path('M0 -9Q1 -1 7 0Q1 1 0 9Q-1 1 -7 0Q-1 -1 0 -9',c),k)
  const stars=arr=>arr.map(([x,y,k])=>star(x,y,k)).join('')
  const dust=(n,h,shade='#ffeaba')=>many(n,i=>dot((43+i*131+i*i*31)%480,(i*71+i*i*41+17)%h,i%5===1?1.3:.7,shade))
  const ref=id=>'url(#cv-ID-'+id+')'
  const use=(id,x=0,y=0)=>'<use href="#cv-ID-'+id+'" x="'+x+'" y="'+y+'"/>'
  function paint(draw){
    const defs=[]
    const def=(id,content)=>defs.push('<g id="cv-ID-'+id+'">'+content+'</g>')
    const grad=(id,colors,type='v')=>{
      const tag=type==='r'?'radialGradient':'linearGradient'
      const axis=type==='v'?'x2="0%" y2="100%"':type==='d'?'x2="78%" y2="95%"':''
      defs.push('<'+tag+' id="cv-ID-'+id+'" '+axis+'>'+colors.map((c,i)=>{
        const [hex,alpha=1]=c.split('/')
        return '<stop offset="'+Math.round(100*i/(colors.length-1))+'%" stop-color="'+hex+'" stop-opacity="'+alpha+'"/>'
      }).join('')+'</'+tag+'>')
      return ref(id)
    }
    const scene=draw(grad,def)
    defs.push('<pattern id="cv-ID-print" width="37" height="41" patternUnits="userSpaceOnUse">'+many(14,i=>dot((i*13+i*i*5)%37,(i*29+3)%41,i%3?.53:.82,i%2?'#fff5b01a':'#140e381a'))+'</pattern>')
    return '<defs>'+defs.join('')+'</defs>'+scene+bg(ref('print'))
  }
  function town(grad,def){
    const sky=grad('sky',['#141439','#303273','#7253a0','#fd837e'])
    const moon=grad('moon',['#fffadb','#ffdf94','#ffb365'])
    const haze=grad('glow',['#ffc681/.7','#ffad85/.25','#ffad85/0'],'r')
    const stone=grad('stone',['#41355e','#221c43'])
    const roof=grad('roof',['#201b43','#10132e'],'d')
    const warm=grad('warm',['#ffe3a2','#f49663'])
    const lit=box(0,0,4,10,warm,2)+box(0,4,4,1,'#97566a')
    def('house',box(-18,0,36,82,stone)+path('M-18 0L1-27L19 0Z','#433569')+
      path('M-22 2L0-28L23 2H17L0-20L-15 2Z',roof)+
      stroke('M-22 1L0-28L19-4','#b8759c',1.8)+box(1,-8,17,88,'#2c264e99')+
      lit+many(8,i=>at(-12+i%3*10,19+17*Math.floor(i/3),i%4?lit:box(0,0,4,10,'#191931',2))))
    def('bat',path('M-11-3Q-6-4-1 0L0-2L2 0Q8-4 12-2Q5-1 5 2Q2 1 0 5Q-1 1-4 2Q-4-2-11-3','#19152f'))
    const facade=box(-23,78,46,140,stone)+box(-23,78,15,140,'#211d42')+
      box(21,83,2,112,'#ab698b')+box(-27,83,54,9,'#171635')+
      path('M-28 84L-15 66L-3 28V18H2V28L14 64L28 84Z',roof)+
      path('M1 27L14 64L28 84L12 78Z','#64417a')+
      path('M2 32L16 65L27 80L16 70Z','#e38481')+
      box(-1,0,2,27,'#18112d')+dot(0,18,3,'#ea8668')+
      path('M0 1L17 4L9 8L0 8Z','#ed866e')+
      box(-3,62,7,17,warm,4)+box(0,62,1,17,'#7f4654')+
      dot(4,110,17,'#18152e')+dot(4,110,14,warm)+dot(4,110,12,'#834d5e')+
      dot(4,110,11,'#ffcb7c')+stroke('M4 102V110L11 114','#532649',2)+
      box(-25,129,50,5,'#1b1534')+stroke('M-25 129H25','#b36986',1.7)+
      many(3,i=>at(-14+i*14,139,box(0,0,8,26,warm,5)+box(3,0,2,26,'#9b4a57')+box(0,10,8,2,'#9b4a57')))
    return bg(sky)+dot(271,78,149,haze)+dust(65,118,'#fff1c794')+
      stars([[24,42,.75],[152,29,.7],[343,27,.56],[428,59,.86],[126,76,.5],[58,101,.5]])+
      dot(271,79,56,moon)+
      path('M0 58Q52 53 73 59Q108 59 141 66H79L27 65L0 67ZM311 84Q373 77 400 80Q414 72 480 69V82L396 87Z','#d08bb44d')+
      path('M0 124L68 95L112 125L132 119L200 144L334 105L358 117L440 85L480 106V224H0Z','#49356b')+
      many(20,i=>at(i*27,(i*53)%27+132,use('house'),.68))+
      at(216,15,facade,.97)+
      [103,138,121,160,197,158,148,119,156,111].map((y,i)=>{
        const k=[1.54,1.35,1.14,1.41,1.17,1.46,1.03,1.65,1.12,1.4][i]
        const chimney=i%3?box(9,-24,5,20,'#251935')+box(8,-25,7,3,'#151326'):''
        return at(13+i*51,y,chimney+use('house'),k)
      }).join('')+
      at(146,48,use('bat'),.78,-13)+at(167,57,use('bat'),.4,19)+at(279,63,use('bat'),.83,7)+
      at(301,52,use('bat'),.4,-12)+at(353,48,use('bat'),1.1,-19)+
      path('M0 175L51 137V105H64V130L80 119L171 193L201 183L249 207L284 184V166H295V177L323 159L346 174L393 140L406 148V119H422V136L462 106L480 129V224H0Z','#11122f')+
      path('M68 131L80 119L172 193L155 187L79 126ZM344 176L393 140L404 147L393 145Z','#674266')+
      many(7,i=>at([23,65,112,154,322,386,440][i],[181,157,184,207,191,172,156][i],lit+group('translate(7 0)',lit),1.4))
  }
  const suits={
    heart:'M0 26C-3 21-28 4-28-10C-28-28-7-32 0-17C7-32 28-28 28-10C28 4 3 21 0 26Z',
    spade:'M0-28C-6-20-26-8-26 4C-26 21-8 21-3 11Q-3 20-10 26H10Q3 20 3 11C8 21 26 21 26 4C26-8 6-20 0-28Z',
    diamond:'M0-31L22 0L0 31L-22 0Z',
    club:'M-8-4A14 14 0 1 1 8-4C34-10 32 32 5 16L3 13Q3 22 10 27H-10Q-3 21-3 13C-27 35-39-8-8-4Z'
  }
  const pip=(suit,fill)=>path(suits[suit],fill)
  function stock(grad){
    const paper=grad('paper',['#fffde9','#fff1d2','#ffdda3'],'d')
    const edge=grad('edge',['#fff7cb','#dfaa7c','#b56c5d'],'h')
    return box(-58,-80,120,174,'#28143830',13)+box(-60,-84,120,174,edge,13)+
      box(-60,-86,120,172,'#fffdeb',13)+box(-60,-83,120,169,paper,13)
  }
  function match(grad){
    const sheet=stock(grad)
    const red=grad('red',['#ff7450','#e83239','#ae163c'],'d')
    const dark=grad('dark',['#404068','#221933'])
    const card=(suit,ink)=>sheet+stroke('M-51-55V62Q-51 76-38 76H31M51 55V-62Q51-76 38-76H-31','#cb876c',1.4)+
      at(-43,-68,pip(suit,ink),.35)+at(43,68,pip(suit,ink),.35,180)+
      at(0,3,pip(suit,suit==='spade'?'#100e29':'#bf5740'),1.5)+at(0,0,pip(suit,ink),1.5)+
      stars([[-34,41,.37],[33,-41,.4]])
    const burst=many(18,i=>rot(i*20,path('M0 0L-25-310L25-310Z','#ffb26833')))
    return bg(grad('arena',['#d13a46','#ef5940','#ff9b4c'],'d'))+
      at(235,162,burst)+oval(244,152,238,167,grad('light',['#ffd973','#ffb153/.5','#fc9d3e/0'],'r'))+
      at(61,62,pip('heart','#a91e3588'),.64,-23)+at(119,28,pip('spade','#ffbc66'),.33,20)+
      at(386,47,pip('diamond','#ffc875'),.52,-14)+at(435,142,pip('club','#b2233399'),.78,18)+
      at(92,163,pip('diamond','#ffcb70'),.52,18)+
      stars([[21,108,.8],[82,103,.6],[173,30,.9],[321,27,.62],[455,48,.85],[392,175,.93],[44,192,.64]])+
      stroke('M75 132l-42-10M100 78L88 67M396 94L436 76M384 87L399 77M389 186L418 203','#ffe595',3)+
      at(161,151,card('spade',dark),.97,-31)+at(315,149,card('diamond',red),.97,31)+
      at(240,115,card('heart',red)+stroke('M-32-14Q-31-28-18-28','#ffe6c1',3),1.1,-4)
  }

  function draughts(grad,def){
    // Project the board before placing pieces, so the rims remain round in
    // perspective and the counters get larger towards the viewer.
    const project=(x,y)=>{
      const depth=x+y,scale=1/(1-.071*depth)
      return [Math.round(226+(100*x-54*y)*scale),Math.round(85+(29*x+48*y)*scale),scale]
    }
    const token=(id,bright,mid,inner,edge,shadow)=>{
      const bevel=grad(id+'b',[mid,bright,mid,edge,inner,edge,shadow],'h')
      const face=grad(id+'f',[bright,mid,inner],'d')
      const hollow=grad(id+'h',[edge,inner,mid],'d')
      def(id,oval(8,3,43,23,'#36172a65')+oval(2,0,40,22,'#1c11296e')+
        path('M-39-21H39V-3A39 21 0 0 1-39-3Z',bevel)+
        stroke('M-39-10A39 21 0 0 0 39-10',shadow,3)+
        stroke('M-38-6A38 20 0 0 0 38-6',inner,2)+
        oval(0,-21,39,21,face)+stroke('M-39-21A39 21 0 0 1 36-29',bright,1.8)+
        oval(0,-21,31,16,edge)+oval(0,-20,29,15,bright)+oval(0,-19,27,14,hollow)+
        oval(-1,-18,23,11,face)+stroke('M-22-17A22 11 0 0 1 16-26',bright,1.3))
    }
    token('dark','#606383','#382d4e','#211d39','#171431','#120f24')
    token('ivory','#fffce0','#fff0bc','#f9d086','#d78946','#9d4c37')
    const oak=grad('oak',['#b36542','#a45039','#72313a'],'d')
    const birch=grad('birch',['#f9b670','#ffd790','#e68e51'],'d')
    const pieces=[]
    const tiles=many(14,i=>many(14,j=>{
      const x=i-7,y=j-7,[cx,cy,scale]=project(x,y)
      if(cx< -180||cx>660||cy< -110||cy>390)return ''
      const corners=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([dx,dy])=>project(x+dx,y+dy).slice(0,2).join(' '))
      const dark=(x+y)%2===0
      if(dark&&!(y===-1&&x===1)&&!(y===0&&x===2)&&!(x===0&&y===2)){
        pieces.push({x:cx,y:cy,s:scale,id:y>0||x===2?'ivory':'dark'})
      }
      return path('M'+corners.join('L')+'Z',dark?oak:birch,'stroke="#723031" stroke-width=".8"')+
        stroke('M'+corners.slice(0,3).join('L'),'#ffcb7433',2)
    }))
    return bg('#b26742')+tiles+pieces.sort((a,b)=>a.y-b.y).map(c=>at(c.x,c.y,use(c.id),Math.round(c.s*100)/100)).join('')+
      bg(grad('warm',['#ffb464/.26','#f7a94e/0','#572341/.14'],'d'))+
      stars([[156,107,.66],[336,119,.75],[208,38,.44]])
  }
  function story(grad,def){
    const sky=grad('dawn',['#39356e','#b06494','#fc9675','#ffc17f'])
    const sea=grad('water',['#ac5880','#454277','#27234e'])
    const sun=grad('sun',['#fff5b4','#ffc677'])
    const rail=box(0,0,112,2,'#502550')+many(17,i=>box(i*7,1,1,7,'#612c53'))
    def('gull',stroke('M-11-3Q-3-4 0 2Q3-3 10-1','#482752',2))
    def('porthole',box(0,0,6,7,'#492953',2)+box(1,1,4,5,'#ffde87',1))
    const cabin=(x,y,count)=>at(x,y,box(0,0,14*count,16,'#ffb877',2)+
      box(0,5,14*count,12,'#cf646b')+box(-4,-2,14*count+8,4,'#592850',1)+
      many(count,i=>use('porthole',4+i*14,5)))
    const smoke=path('M240 82Q222 62 197 66C172 68 159 50 130 55S86 48 36 51C80 34 107 49 137 42S199 34 225 55Q239 62 240 82','#65387598')
    const ship=stroke('M141 132L163 65L237 117M322 135L312 87L268 110','#68265b',1)+
      box(162,62,2,68,'#301e46')+box(311,84,2,51,'#351d49')+
      path('M163 62L139 64L152 69L163 68Z','#fc8557')+
      box(225,74,22,32,'#d74858')+box(225,74,7,32,'#84294d')+box(223,70,26,12,'#48224c',2)+
      box(227,86,20,5,'#ffa45e')+at(172,101,rail)+at(152,118,rail)+
      cabin(191,95,6)+cabin(169,110,9)+cabin(151,125,12)+
      path('M123 130Q180 140 259 137Q314 137 355 122L336 158Q192 172 142 159Z','#291c45')+
      path('M123 130Q244 149 355 122L353 127Q242 155 126 134Z','#e3736a')+
      many(13,i=>dot(154+i*13,149-Math.floor((i-5)**2/8),2.3,'#ffbe75'))+
      path('M138 153Q215 159 340 151L334 162H144Z','#992c59')+
      stroke('M137 163H337M116 167H284M305 166L346 160','#ffbd8b',2)
    const beacon=path('M74 83L273 115L74 90Z','#fff7a770')+
      path('M57 129L61 86H74L83 129Z','#f99877')+path('M57 129L61 86H68L71 129Z','#5a2e57')+
      box(57,89,20,3,'#382146')+box(59,79,16,11,'#ffcc6d')+box(63,80,7,9,'#ffffb3')+
      path('M55 80L67 71L79 80Z','#371f49')+box(66,66,2,12,'#371f49')
    return box(0,0,480,150,sky)+dust(21,62,'#ffc780')+
      dot(300,85,87,grad('haze',['#ffbf6a/.95','#fc955e/0'],'r'))+dot(300,85,52,sun)+
      path('M213 64H265L224 69H168ZM285 89L391 82H411L360 88ZM381 42L447 35L480 37V44Z','#ffb77d99')+
      at(335,33,use('gull'),.9,10)+at(361,25,use('gull'),.56,-8)+at(284,55,use('gull'),.65,-14)+
      path('M0 113Q70 117 150 102L203 131H0ZM247 129L384 108L425 88L480 90V155H237Z','#d1647c')+
      box(0,126,480,99,sea)+
      many(27,i=>box(231+((i*37)%85),130+i*3,40+i%5*7,1+i%3,'#ffb572a6',2))+
      beacon+path('M0 105L29 128L61 117L84 119L133 143H0Z','#502552')+
      path('M344 137L384 123L416 127L437 108L480 94V147H346Z','#633061')+
      many(48,i=>box((i*87)%480,144+(i*79)%83,5+i%6*7,1.7,i%2?'#efa78299':'#603975',2))+
      smoke+ship+path('M0 156L28 174L78 178L99 194L126 197L166 224H0ZM480 137L426 175L393 177L373 201L347 205L322 224H480Z','#161739')+
      path('M0 203L69 194L166 224H0ZM480 171L418 209L416 224H480Z','#221f4a')
  }

  function rpg(grad,def){
    const sky=grad('wild',['#175970','#60b6af','#ffd396','#ffd478'])
    const middle=grad('middle',['#196580','#17324c'])
    const faces=grad('faces',['#2fcac7','#216b93','#39397a'],'d')
    const rim='#ffe48d'
    const numeral=path('M-25 4Q-23-8-12-8Q-1-8-1 2Q-1 7-11 13L-16 17H-2V23H-25V18L-12 8Q-7 4-7 2Q-8-2-12-2Q-17-2-18 4ZM3 8Q3-8 15-8Q27-8 27 8Q27 24 15 24Q3 24 3 8ZM10 8Q10 19 15 19Q20 19 20 8Q20-2 15-2Q10-2 10 8Z','#fff2c0','fill-rule="evenodd"')
    const die=at(240,110,
      path('M0-87L76-43V42L0 87L-76 42V-43Z',faces)+
      path('M0-87L-76-43L0-56L76-43Z','#9ae3bd')+
      path('M-76-43L-49 29L0-56Z','#51bcbd')+
      path('M0-56L-49 29H49Z',middle)+
      path('M76-43L49 29L76 42Z','#135279')+
      path('M-76 42L-49 29L0 87ZM76 42L49 29L0 87Z','#232353')+
      path('M0 87L-49 29H49Z','#287ca2')+
      path('M-49 29L-29 34L0 87Z','#375e89')+
      path('M-76-43L-71 33L-49 29Z','#287da4')+
      stroke('M0-87L76-43V42L0 87L-76 42V-43ZM0-87V-56L-76-43L-49 29L0 87L49 29L76-43L0-56L-49 29H49L0-56M-76 42L-49 29M76 42L49 29',rim,3)+
      at(0,-3,numeral), .99, -10)
    def('fir',path('M0-68L-11-40L-5-42L-15-23L-8-26L-21-5L-2-8L-2 0H2V-8L20-5L8-26L14-24L5-43L10-40Z','currentColor'))
    const range=(x,y,k)=>at(x,y,path('M-136 142L-55 61L-39 55L0 0L42 47L60 57L124 137Z','#468e90')+
      path('M0 0L-9 58L-42 85L-8 70L-16 146L124 137L59 56Z','#337781')+
      path('M-39 55L0 0L42 47L22 36L24 45L4 25L-9 45L-11 35Z','#ffebbb'),k)
    const forest=(color,n,x,y,k)=>'<g color="'+color+'">'+many(n,i=>at(x+i*31,y+8-(i*11)%25,use('fir'),k+(i%4)*.24))+'</g>'
    return bg(sky)+dot(240,115,137,grad('haze',['#fff5b4','#ffe88d/.65','#ffe88d/0'],'r'))+
      dust(46,111,'#fff8c183')+
      range(65,49,1.1)+range(128,86,.74)+range(378,52,1.12)+range(474,22,.95)+
      path('M0 86L55 120L125 141L171 172L218 209L316 153L371 140L439 100L480 86V224H0Z','#206778')+
      path('M0 116L94 158L152 170L177 193L271 212L344 173L409 160L480 115V224H0Z','#114658')+
      path('M173 224L244 191L264 196L240 209L306 224Z','#65aea0')+
      forest('#12494c',6,-12,193,.8)+forest('#12494c',6,345,193,.98)+
      forest('#0d2f3e',7,-25,234,1.25)+forest('#0d2f3e',7,333,232,1.22)+
      path('M0 158L76 184L189 224H0ZM480 157L359 200L316 224H480Z','#0c2836')+
      oval(235,197,34,4,'#0e334c5c')+die+stars([[152,54,1.15],[324,56,.74],[337,103,.6],[255,23,.78],[158,141,1.28],[293,151,1.16],[194,179,.64],[139,97,.52]])
  }
  function cards(grad,def){
    const sheet=stock(grad)
    const felt=grad('felt',['#11836c','#0a605a','#093d44'],'d')
    const coral='#cf3541',ink='#242143'
    const chip=(id,bright,mid,dark)=>{
      const outer=grad(id+'b',[bright,mid,dark],'d')
      def(id,dot(0,6,36,'#18193944')+dot(0,3,36,dark)+dot(0,0,36,outer)+
        many(8,i=>rot(i*45,path('M-6-35H6L4-26H-4Z','#fff3c9')))+
        dot(0,0,25,'#ffc678')+dot(0,0,23,mid)+dot(0,0,20,outer)+
        at(0,0,pip(id==='coral'?'diamond':'club','#fff2cc'),.43))
    }
    chip('coral','#fc886a','#d64943','#961b40')
    chip('gold','#fbd46b','#ec9937','#aa5134')
    const kingHalf=
      path('M-38 0V-15L-15-24L9-16L26-23L38-19V0Z',coral)+
      path('M-28-14L-28-46H9L16-36L12-34V-23Q20-16 12-10H-10Z',ink)+
      path('M-6-46H9L17-35H10V-28L6-23H-4L-10-33Z','#ffbc65')+
      path('M-11-33L-5-18L9-29L12-22L3-11L-12-16L-17-33Z','#452a3d')+
      dot(4,-39,1.6,ink)+path('M4-31L14-31L13-27H0Z',ink)+
      path('M-27-46L-34-66L-21-59L-13-69L-3-60L8-68L12-46Z','#f2a638')+
      path('M-27-46L-28-52L11-52L12-46Z','#ffc54a')+
      dot(-12,-58,3,coral)+
      path('M-38-16L-23-22L18 0H-5Z',ink)+stroke('M-22-20L13-1','#ffcf69',5)+
      path('M21-8L26-49L31-57L34-48L29-8Z',ink)+
      path('M14-15L36-11L35-7L13-10Z','#f3ac43')+
      stroke('M-38-44V0H39V-46','#31264d',1.8)
    const king=sheet+at(-45,-67,pip('heart',coral),.34)+at(45,67,pip('heart',coral),.34,180)+
      kingHalf+rot(180,kingHalf)
    const ace=sheet+at(-45,-67,pip('spade',ink),.35)+at(45,67,pip('spade',ink),.35,180)+
      at(0,0,pip('spade',ink),1.45)+star(0,1,1,'#efca76')
    return bg(felt)+oval(220,143,283,175,grad('haze',['#80d69e/.68','#80d69e/0'],'r'))+
      many(3,i=>stroke('M-10 '+(64+i*6)+'Q222 '+(290+i*10)+' 490 '+(43+i*7),'#fada8580',i===1?2:1))+
      at(97,145,use('coral'),.84,18)+at(383,44,use('gold'),.78,-10)+
      at(186,106,ace,1.02,-20)+at(284,113,king,1.05,15)+
      at(362,166,use('coral'),1.03,-15)+at(403,189,use('gold'),.88,18)+
      stars([[86,62,1.1],[107,190,.65],[133,131,.58],[348,173,.76],[427,64,.55],[258,23,.89],[438,112,1.06]])
  }


  // Symbols and numbers are drawn as shapes so the deck looks identical offline.
  const glyphs={
    A:'M-24 30L-7-30H7L26 30H12L9 18H-8L-11 30ZM-5 7H6L0-15Z',
    0:'M-24 0Q-24-31 0-31Q24-31 24 0Q24 31 0 31Q-24 31-24 0ZM-10 0Q-10 19 0 19Q10 19 10 0Q10-19 0-19Q-10-19-10 0Z',
    1:'M-20-18L-4-30H8V18H20V30H-18V18H-6V-12L-14-6Z',
    2:'M-22-12Q-19-31 1-31Q22-31 22-13Q22-3 9 7L-3 18H22V30H-22V20L2-3Q9-9 9-13Q9-20 1-20Q-7-20-10-10Z',
    6:'M18-25L11-15Q7-20 0-20Q-9-20-10-5Q-4-11 4-10C31-10 30 31 0 31Q-24 31-24 2Q-24-31 0-31Q12-31 18-25ZM-10 9A10 10 0 1 0 10 9A10 10 0 1 0-10 9Z',
    8:'M-13-2C-30-10-22-31 0-31C22-31 30-10 13-2C34 7 24 31 0 31C-24 31-34 7-13-2ZM-8-14A8 7 0 1 0 8-14A8 7 0 1 0-8-14ZM-10 12A10 8 0 1 0 10 12A10 8 0 1 0-10 12Z'
  }
  const glyph=(key,c)=>path(glyphs[key],c,'fill-rule="evenodd"')
  function arena(grad,colors,light,rotated=false){
    return bg(grad('arena',colors,'d'))+
      at(240,118,many(19,i=>rot(i*19,path('M0 0L-26-320L21-320Z','#fff2c711'))),1,rotated?12:0)+
      dot(240,120,181,grad('haze',[light,light+'/0'],'r'))+dust(35,224,'#fff5b873')
  }
  function durak(grad){
    const sheet=stock(grad)
    const blue=grad('blue',['#3cd1e7','#1760c7','#34256c'],'d')
    const scarlet=grad('red',['#ffc45d','#fa5541','#991e52'],'d')
    const gold=grad('gold',['#fff5b1','#ffbc38','#db503b'],'d')
    const bell=(x,y)=>dot(x+1,y+3,10,'#39225d55')+dot(x,y,10,gold)+dot(x-3,y-3,3,'#fff9b7')
    const hat=path('M-51 26Q-71-25-109-3Q-83-56-32-37L-21-26Q34-98 104-37Q41-40 36 33Z',blue)+
      path('M-49 25Q-69-30-103-5Q-74-27-48 18Q-22-28-67-82Q0-84 6-30Q71-59 92 14Q76-13 29 32Z',scarlet)+
      path('M-46 17Q-30-32-62-79Q-23-61-19 19Z','#ee3643')+
      path('M-52 4Q-1-8 43 11L35 39Q-2 23-45 33Z',gold)+
      path('M-47 10Q-3-1 39 15L35 32Q-2 19-44 27Z','#502174')+
      many(5,i=>at(-36+i*16,15+Math.round((i-2)**2),pip('diamond',gold),.22))+
      bell(-105,-3)+bell(-68,-81)+bell(103,-37)+bell(93,16)
    return arena(grad,['#28216e','#2764b1','#23b2ba'],'#7eece8')+
      at(216,131,sheet+at(-42,-63,pip('spade','#2d2860'),.43),.91,-32)+
      at(266,135,sheet+at(41,-64,pip('heart','#df3643'),.43)+at(38,63,pip('heart','#df3643'),.43,180),.91,23)+
      at(240,124,hat,1.08,-7)+
      stars([[107,104,.82],[155,39,.63],[343,147,.73],[284,45,.54],[37,115,.55],[410,62,1.05]])
  }
  function war(grad){
    const sheet=stock(grad)
    const card=(key,suit,color)=>sheet+
      at(-45,-65,glyph(key,color),.35)+at(45,65,glyph(key,color),.35,180)+
      at(-45,-44,pip(suit,color),.2)+at(45,44,pip(suit,color),.2,180)+
      (key==='6'?many(6,i=>at(-18+i%2*36,-39+Math.floor(i/2)*39,pip(suit,color),.52,i>3?180:0)):at(0,0,pip(suit,color),1.32))
    return arena(grad,['#b83b29','#ef822a','#f7a94c'],'#ffe574')+
      at(168,114,card('6','heart','#de3634'),.96,-16)+
      at(312,114,card('A','spade','#202045'),.96,15)+
      path('M250 32L199 123L232 118L218 190L282 93L249 95Z','#b83230')+
      path('M251 29L205 119L239 113L224 179L279 88L245 91Z','#ffdf6e','stroke="#bd3331" stroke-width="2" stroke-linejoin="round"')+
      stroke('M69 70L99 89M45 134L86 126M388 68L411 50M399 128L446 139','#ffdf7b',4)+
      stars([[52,103,.72],[103,186,.81],[273,42,.61],[413,100,.72],[377,191,.65]])
  }
  function ochko(grad){
    const gold=grad('gold',['#fff8c4','#ffc858','#e27c38'],'d')
    const red=grad('berry',['#b72e71','#711d5d','#3a194a'])
    const numbers=c=>at(-21,0,glyph('2',c),1.28)+at(34,0,glyph('1',c),1.28)
    const sheet=stock(grad)
    const token=dot(0,7,94,'#461439')+dot(0,1,93,gold)+dot(0,0,89,red)+
      many(16,i=>rot(22.5*i,path('M-10-88H10L7-74H-7Z',gold)))+
      dot(0,0,72,gold)+dot(0,0,69,red)+many(44,i=>rot(i*360/44,dot(0,-63,1.7,'#ffb964')))+
      at(0,4,numbers('#4f0e42'))+numbers(gold)+at(0,-49,pip('diamond','#ffc166'),.23)+at(0,49,pip('diamond','#ffc166'),.23)
    return arena(grad,['#51184b','#bb3979','#702254'],'#ff8752')+
      at(145,135,sheet+at(-42,-61,pip('club','#433052'),.48)+at(0,0,pip('club','#433052'),.9),.77,-28)+
      at(335,135,sheet+at(43,-62,pip('heart','#d93256'),.48)+at(0,0,pip('heart','#d93256'),.92),.77,29)+
      at(240,111,token,.95,-10)+stars([[80,66,.68],[383,169,.76],[286,25,.8],[148,140,.7],[418,69,.76]])
  }
  function eights(grad){
    const sheet=stock(grad)
    const mint=grad('mint',['#95ffda','#1de4d8','#219dd7'],'d')
    const back=sheet+box(-54,-79,108,158,'#5d30a5',9)+
      many(7,i=>many(5,j=>at(j*20-40,i*21-63,pip('diamond',(i+j)%2?'#b999ec':'#956acf'),.27)))
    const front=sheet+box(-54,-79,108,158,'#233373',9)+
      oval(0,0,47,74,'#4161bb')+at(0,5,glyph('8','#101a4d'),1.73)+at(0,0,glyph('8',mint),1.73)+
      at(-41,-64,glyph('8','#fff3b7'),.34)+at(41,64,glyph('8','#fff3b7'),.34,180)
    return arena(grad,['#2d28a3','#107ec5','#03a89e'],'#7dfcd4',true)+
      stroke('M81 148Q47 75 174 77Q326 77 400 123Q447 158 360 172','#95eaf3',3)+
      at(205,114,back,.94,-19)+at(276,113,front,1.01,14)+
      stroke('M94 118Q160 195 362 170M110 109Q135 149 217 154','#8bf5e9',2.4)+
      at(117,67,pip('diamond','#86f9d5'),.5,-18)+at(380,137,pip('diamond','#b0ffcf'),.5,26)+
      stars([[49,77,.61],[145,160,.93],[345,105,.77],[355,41,.65],[394,198,.65]])
  }


  function rummy(grad){
    const sheet=stock(grad)
    const red=grad('red',['#ff633f','#e61744','#9b1249'],'d')
    const navy=grad('navy',['#3b4281','#21193e'])
    const gold=grad('gold',['#fff5a9','#ffc149','#d96b34'],'d')
    const velvet=grad('velvet',['#211956','#633397','#36216f'],'h')
    const ten=(suit,ink)=>sheet+
      stroke('M-51-53V66Q-51 77-39 77H28M51 53V-66Q51-77 39-77H-28','#dc945e',1.7)+
      at(-43,-68,pip(suit,ink),.35)+at(43,68,pip(suit,ink),.35,180)+
      at(-20,-24,glyph('1',ink),.8)+at(18,-24,glyph('0',ink),.8)+at(0,29,pip(suit,ink),.79)
    const flourish=stroke('M-4 158C71 159 99 57 61 57C30 57 29 120 102 111Q170 103 187 35','#ffc870',2)+
      stroke('M-4 165C78 165 111 51 61 51M55 108Q131 150 196 54','#ee986b',1.3)+
      at(61,74,pip('diamond',gold),.36)+at(84,150,pip('diamond',gold),.43,18)+star(51,125,.85)
    const seal=path('M-20 1L-36 32L-23 29L-17 42L0 8L17 42L23 29L36 32L20 1Z',red)+
      dot(0,3,26,'#73143b')+dot(0,0,26,gold)+dot(0,0,22,red)+dot(0,0,17,'#ac163f')+
      stroke('M-9 0L-3 7L10-8','#ffed8e',5)
    return bg(velvet)+oval(240,110,211,154,grad('haze',['#fc8c61','#c75498/.76','#8c44db/0'],'r'))+
      dust(56,224,'#fff6b38c')+flourish+group('translate(480 0) scale(-1 1)',flourish)+
      at(161,117,ten('diamond',red),.81,-18)+at(319,117,ten('heart',red),.81,18)+
      at(240,100,ten('spade',navy),.91)+at(240,174,seal,.93)+
      stars([[24,82,.58],[97,43,1.05],[125,185,.67],[177,21,.78],[218,161,.67],[315,188,.55],[386,65,.89],[431,181,1.04]])
  }

  function mafia(grad){
    const sky=grad('noir',['#371330','#b02b47','#f57255'])
    const moon=grad('moon',['#fff2ad','#fca058','#e53b4f'])
    const silhouette=grad('dark',['#321735','#100f26'])
    const blocks=(step,hue,light,offset)=>many(14,i=>{
      const y=offset+(i*69+7)%77
      return at((i-1)*step,y,box(0,0,step+1,196,hue)+box(8,-16,11,26,hue)+box(14,-28,2,20,hue)+
        many(8,j=>(i+j)%3?box(5+j%3*10,8+Math.floor(j/3)*14,5,8,light):''))
    })
    const figure=path('M-144 224L-119 206L-42 180L-31 137H37L45 183L115 206L139 224Z',silhouette)+
      path('M-40 93Q-35 161-7 169Q26 168 42 100Z','#1b1129')+
      path('M5 116L39 113L22 148L5 163L10 141L2 138Z','#b93444')+
      path('M-53 164L-7 186L24 167L5 205L16 224H-3Z','#f4ac78')+
      path('M-19 181L-4 185L7 178L-1 196L9 224H-19L-11 195Z','#a62f49')+
      path('M-50 183L-76 147L-34 154L-9 224L-56 196L-48 188L-70 181ZM34 147L74 136L47 182L71 186L17 224L22 184Z','#482040')+
      path('M-64 143L-31 151L-9 222L-38 169ZM29 152L74 136L40 157L15 224Z','#181128')+
      path('M-63 95L-49 47Q-47 34-32 40L-13 43L20 34Q37 30 43 41L57 85Z',silhouette)+
      path('M8 40L29 37L43 45L53 79L32 80L26 48Z','#63203c')+
      path('M-58 73Q4 83 52 63L56 81L-63 99Z','#9d2041')+
      at(0,92,oval(0,0,96,12,'#100d23'),1,-8)+
      path('M-86 104Q-22 123 82 82L74 95L-22 130Z','#160f26')+
      path('M4 116L24 110L14 117L4 118Z','#ffcd8b')
    return bg(sky)+dust(44,119,'#ffc39785')+dot(240,110,101,moon)+
      blocks(41,'#8e2341','#ed7157',79)+blocks(44,'#4e1940','#ae3653',117)+
      blocks(47,'#251636','#d75858',158)+at(241,0,figure,1.04)+
      many(24,i=>stroke('M'+((i*71)%480)+' '+((i*43)%224)+' l-12 17','#f68b7844',1.3))
  }
  function vault(grad){
    const sky=grad('sky',['#152c47','#1b7172','#13625d'])
    const wood=grad('wood',['#b75238','#7b2d33','#45233a'])
    const gold=grad('gold',['#fffabc','#feb74f','#ac4830'],'d')
    const glow=grad('light',['#fffecd','#ffcd5c/.95','#fc9d3e/.35','#fc9d3e/0'],'r')
    const coin=(x,y,k=1)=>at(x,y,oval(0,4,14,7,'#ad4834')+oval(0,0,14,7,gold)+oval(0,0,10,5,'#ffb033'),k)
    const chest=box(-93,-56,186,72,wood,24)+
      box(-87,-51,174,72,gold,18)+box(-79,-43,158,68,'#491f38',12)+
      box(-92,28,184,80,wood,9)+many(3,i=>box(-91,37+i*22,182,2,'#31172e94'))+
      box(-92,100,184,8,gold,4)+
      [-72,59].map(x=>box(x,29,14,76,gold,3)+many(3,i=>dot(x+7,42+i*28,2.4,'#894028'))).join('')+
      oval(0,13,121,86,glow)+
      many(5,i=>rot(i*19-38,path('M-6 28L-19-112L12-113L8 28Z','#ffec7e38')))+
      many(16,i=>coin(-80+i*11,25-(i*11)%16,.94))+
      at(5,1,path('M-23-6L-10-19H11L23-6L0 22Z','#4cdabc')+
        path('M-23-6H23L0 22Z','#21948f')+path('M-12-6H12L0 22Z','#5ee9be')+
        path('M-23-6L-10-19H11L17-12Z','#ceffd8')+star(-10,-16,.9),1.2,10)+
      box(-97,29,194,12,gold,5)+box(-22,29,44,52,'#572a31',7)+
      box(-21,27,42,50,gold,7)+dot(0,48,8,'#3e2132')+path('M-3 50L-6 66H6L3 50Z','#3e2132')
    return bg(sky)+dot(238,85,157,glow)+
      path('M0 0H142L136 52L111 73L91 126L54 150L0 159ZM480 0H348L382 91L406 122L435 163L480 144Z','#16404b')+
      path('M0 0H44L52 48L85 86L59 86L84 158L22 175L0 177ZM480 0H437L418 57L447 49L390 193H480Z','#0e2e3b')+
      path('M0 182L112 176L232 185L355 171L480 166V224H0Z','#173039')+
      oval(236,196,205,20,'#0e2429')+at(237,93,chest,.97,-4)+
      many(12,i=>coin(i<6?100+i*9:280+i*9,205-(i*13)%26,.8+(i%3)*.17))+
      stars([[88,78,.58],[142,35,.89],[162,85,1.13],[211,59,.75],[262,30,.76],[285,94,.84],[328,49,.92],[379,114,.9],[351,183,.8],[148,189,.84]])
  }
  function spire(grad){
    const sky=grad('twilight',['#21183f','#6344a3','#e278ad','#ffcd7d'])
    const light=grad('aura',['#ffdfb4','#fb72bb/.61','#884be4/0'],'r')
    const stone=grad('stone',['#211948','#593474','#cf679c'],'h')
    const tower=box(-18,77,36,103,stone)+box(-23,76,46,8,'#1c173f')+
      box(-21,54,42,24,stone)+path('M-28 57Q-6 34-2 0L6 0Q7 24 26 57Z','#171836')+
      path('M4 4L8 35L22 57H27Q7 24 6 0Z','#d2679b')+
      box(-22,56,44,4,'#201335')+stroke('M-27 56H26','#e690b7',1)+
      many(3,i=>box(-15+i*12,61,6,12,'#ffd392',3))+
      many(3,i=>box(i%2?-8:1,90+i*25,6,12,'#ffb780',3))+
      dot(2,1,5,'#ffdbab')+star(2,0,1.3)
    const firs=many(18,i=>at(i*33-31,224,path('M-19 0L-9-24L-15-21L-5-42L-10-40L0-69L10-39L6-41L16-22L10-25L19 0Z','#1b1636'),.42+Math.abs(i-8)*.16))
    return bg(sky)+dot(230,85,146,light)+dust(57,163,'#fff2d6ae')+
      stars([[61,29,.46],[121,48,.71],[170,68,.79],[330,49,1.1],[381,79,.78],[439,21,.58]])+
      path('M307 34A46 46 0 1 1 245 96A45 45 0 0 0 307 34Z','#ffdeb4')+
      path('M0 94L52 63L91 130L161 91L228 153L314 139L388 80L419 98L462 62L480 83V224H0Z','#6e4282')+
      path('M0 137L25 116L79 158L121 124L201 183L306 169L374 119L421 150L480 105V224H0Z','#473270')+
      at(216,33,tower,1)+at(290,85,tower,.59)+at(177,77,tower,.67)+
      path('M156 167L215 146L303 159L340 197L386 213L411 224H74L130 196Z','#231a42')+
      path('M209 224L250 189L224 179L237 166L249 165L238 178L271 188L248 224Z','#bf6394')+
      firs+stroke('M89 127Q195 162 310 102Q345 84 342 62','#fac79e',1.4)+
      stars([[114,134,.8],[201,139,.55],[305,105,.78],[342,62,.68],[217,33,1.25]])
  }


  function council(grad){
    const gold=grad('gold',['#fffabb','#ffc254','#db692f'],'d')
    const cloth=grad('velvet',['#301646','#6c2761','#190f35'],'d')
    const silk=grad('silk',['#45d5c7','#097888','#0b384d'],'d')
    const burgundy=grad('red',['#ffa455','#d53c51','#781e42'],'d')
    const mask=tone=>{
      const half=path('M0 39Q-10 23-25 31C-58 45-85 20-91-46Q-64-30-34-34Q-11-34 0-19Z',gold)+
        path('M0 32Q-9 13-27 25C-52 36-79 14-84-36Q-60-26-33-30Q-10-28 0-14Z',tone)+
        path('M-65-11Q-26-15-14 8Q-42 28-65-11Z','#ffd785')+
        path('M-57-7Q-29-8-19 6Q-42 18-57-7Z','#241334')+
        many(5,i=>dot(-70+i*11,-20+(i-1)**2,2.1,'#ffecaa'))+
        stroke('M-70-2Q-53 32-26 16M-71 2Q-63 25-51 26','#ffd585',1.8)
      return half+group('scale(-1 1)',half)+at(0,-12,pip('diamond',gold),.55)+
        at(0,-13,pip('diamond','#fff5a8'),.31)
    }
    const feather=path('M0 0Q-16-5-23-26L-13-24Q-36-38-16-83Q14-62 7-35L1-27L8-29Q10-8 0 0Z',burgundy)+stroke('M0-3L-15-70','#ffc266',2)
    return bg(cloth)+dot(243,116,182,grad('haze',['#ff8b79','#c44870/0'],'r'))+
      dust(78,224,'#ffeb9c9b')+
      many(3,i=>stroke('M-7 '+(21+i*12)+'Q41 115 147 99M488 '+(27+i*14)+'Q465 155 323 170','#fcd48270',2))+
      at(271,78,mask(burgundy),1.03,13)+
      at(127,122,feather,.98,-38)+at(140,126,feather,1.08,-7)+
      at(208,141,mask(silk),1.18,-16)+
      stars([[88,125,.76],[127,171,.68],[155,24,.83],[223,36,.51],[289,97,.68],[310,149,.74],[339,38,.68],[389,111,.6],[416,174,.91]])
  }
  function flow(grad){
    const card=(x,y,fill,symbol,k=1)=>at(x,y,box(-53,-32,106,76,'#2014497a',14)+box(-53,-38,106,76,fill,14)+
      box(-44,-27,88,54,'#ffffff3b',10)+symbol,k)
    const yellow=grad('gold',['#fff143','#ffaf3d','#ee774c'],'d')
    const mint=grad('mint',['#81f1de','#49cfbd'],'d')
    const blue=grad('blue',['#fbf2ff','#ba9df5'],'d')
    const ink='#362361'
    return bg(grad('studio',['#342570','#754ccd','#402679'],'d'))+
      many(8,i=>many(19,j=>dot(j*28+6,i*28+7,1.4,'#f1cbfd4a')))+
      stroke('M155 112H216Q234 112 234 95V79Q234 59 251 59H291M215 112Q234 112 234 132V149Q234 168 251 168H291','#dad0ff',5)+
      stroke('M269 50L280 59L269 68M269 159L280 168L269 177','#fff4ba',4)+
      card(151,112,blue,at(0,0,box(-21,-21,42,42,ink,8)+
        many(5,i=>dot([-11,11,0,11,-11][i],[-11,-11,0,11,11][i],3.7,'#eee5ff')),.96,-15),1.07)+
      dot(209,112,6,'#ffe598')+dot(234,112,7,'#fffada')+
      card(331,59,mint,at(0,0,pip('club',ink),.79))+
      card(331,168,yellow,path('M-25-15L-11-5L0-21L11-5L25-15L19 12H-19Z',ink)+box(-19,16,38,5,ink,2))+
      stars([[81,51,.93],[60,157,.66],[200,40,.75],[178,185,.58],[408,100,.9],[389,202,.55]])
  }

  function whale(grad){
    const sky=grad('deep',['#171244','#242667','#147790','#89dfcc'],'d')
    const mist=grad('veil',['#ba75fd/.6','#3ba2ff/.26','#09a0dc/0'],'r')
    const gold=grad('amber',['#fffae2','#f8ca83','#ef8873'])
    const back=grad('back',['#5fc9dd','#2b92c8','#404397','#161e68'],'d')
    const fin=grad('fin',['#2db6cf','#323b9a','#24215a'])
    const belly=grad('milk',['#f8eabd','#b7edef','#68b1e2'],'d')
    const pale='#a8f4eb'
    const animal=path('M327 113Q364 105 371 74Q370 52 334 30Q374 26 390 58Q407 41 435 49Q405 59 398 86Q391 134 342 150Z',fin)+
      path('M82 124C80 55 189 48 260 82C305 104 330 121 365 97C345 158 250 210 137 173Q91 158 82 124Z',back)+
      path('M82 124Q120 153 197 132Q258 115 289 133Q326 142 359 107C298 199 112 209 82 124Z',belly)+
      many(5,i=>stroke('M'+(103+i*17)+' 143q'+(34+i*3)+' 35 '+(84+i*2)+' 27','#5786b6aa',1.8))+
      path('M211 127C208 158 236 191 284 194Q246 161 257 141Q236 133 211 127Z',fin)+
      path('M223 74Q248 58 259 54L270 86Z','#4782c0')+
      stroke('M88 101Q125 39 252 81','#8ce0e7',3)+
      stroke('M332 115Q355 110 367 95M376 56Q364 38 346 34','#67b5dc',2)+
      dot(163,117,6,'#17205c')+dot(164,115,2.7,'#fff')+
      stroke('M180 94L208 84L223 103L258 98L279 115',pale,1.1)+
      [[180,94],[208,84],[223,103],[258,98],[279,115]].map(([x,y])=>star(x,y,.58)).join('')+
      many(10,i=>dot(113+i*9,85+i*i%15,1.35,pale))
    return bg(sky)+oval(226,95,246,150,mist)+dust(110,224,'#bbf9ffcc')+dot(266,74,60,gold)+
      at(243,96,'<ellipse rx="124" ry="23" fill="none" stroke="#ffc28e" stroke-width="2"/>',1,-15)+
      animal+stars([[44,67,1.2],[132,39,.7],[174,17,1.1],[207,55,.75],[320,51,.7],[69,169,.7],[393,150,1.35],[328,194,.86],[427,177,.6]])+
      dot(49,184,9,gold)+dot(313,36,3,'#ffeeb1')+
      stroke('M12 216Q63 194 129 208M385 217Q417 195 480 185','#f1e7fc5e',1.6)
  }
  function poker(grad){
    const sheet=stock(grad)
    const felt=grad('felt',['#1d224b','#166a76','#1b9884','#1d4e5e'],'d')
    const red=grad('red',['#ff7157','#e42052','#a52351'])
    const face=grad('dark',['#313462','#121331'])
    const gold=grad('gold',['#ffefa9','#ffb737','#bd4525'])
    const ace=(s,c)=>sheet+
      stroke('M-42-49L-33-71L-24-49M-38-57H-28',c,4)+at(-33,-36,pip(s,c),.29)+
      at(0,4,pip(s,c),1.25)+at(38,59,pip(s,c),.35,180)
    const chip=(x,y,k,a)=>at(x,y,oval(0,7,38,38,'#8e3f3b')+dot(0,0,38,gold)+
      many(8,i=>rot(i*45,box(-6,-38,12,10,i%2?'#fff5b0':'#fff4d5',2)))+
      dot(0,0,26,'#ed7637')+dot(0,0,23,gold)+at(0,0,pip('diamond','#fff5b2'),.61),k,a)
    return bg(felt)+dust(74,224,'#ffe39f63')+
      stroke('M-22 115Q240-92 507 116M-25 129Q238-77 505 127','#ffc46080',2)+
      at(128,142,ace('club',face),.85,-32)+at(180,114,ace('heart',red),.92,-16)+
      at(239,108,ace('spade',face),.97,1)+at(299,123,ace('diamond',red),.95,19)+
      at(357,151,ace('spade',face).replace('M-42-49L-33-71L-24-49M-38-57H-28','M-41-65Q-38-75-30-70Q-24-65-32-59L-41-49H-26'),.89,32)+
      chip(349,186,.88,12)+chip(398,191,.79,-20)+chip(85,184,.77,-17)+
      stars([[47,62,.94],[112,50,.72],[358,40,1.15],[407,83,.86],[450,152,.61]])
  }

  function marriage(grad){
    const sheet=stock(grad),ink='#321737',ruby='#cb1945'
    const gilt=grad('gilt',['#fff193','#ffc441','#e27c29'],'d')
    const silk=grad('silk',['#2d1441','#a11d59','#e94564','#931346','#34143e'],'h')
    const gem=grad('gem',['#ff957a','#ff3852','#a30941'],'d')
    const hair=grad('hair',['#c0413a','#7f2341','#441439'])
    const robe=grad('robe',['#6643a0','#352368','#211846'])
    const face=grad('face',['#fff1c1','#ffbc78'],'d')
    const heart=(x,y,k)=>at(x,y,pip('heart',ruby),k)
    const crown=path('M-28-25L-33-52L-18-43L-6-61L5-43L21-53L16-25Z',gilt)+
      path('M-24-36L-7-40L14-36V-31H-24Z','#d26734')+
      box(-29,-32,46,7,'#ffde68',3)+
      many(3,i=>dot([-33,-6,21][i],[-52,-61,-53][i],3.2,'#ffde68'))+
      at(-6,-38,pip('heart',ruby),.24)
    const head=path('M-18-25H15L20-10L29 0L21 2L20 12Q19 17 10 17L8 28L-14 21Z',face)+
      stroke('M5-16L14-17',ink,2.4)+oval(11,-11,2,2.8,ink)+oval(7,-2,5,3,'#f48266')
    const king=path('M-42 61V39L-20 21L-32 19L-29 12L-35 7L-29-1Q-36-16-26-26H-10L-6 28L19 24L42 45V61Z',ink)+
      head+path('M-27-23L-6-26L-8-7Q-5 10 6 8Q28 10 23 25L16 38L-12 27L-22 8Z',ink)+
      path('M-12 1Q0 21 24 12Q18 32 12 32L-5 23Z','#532446')+
      path('M-1 8Q10-3 17 3Q22 1 32 8Q30 13 17 8Q4 14-1 8',ink)+
      stroke('M-23-18Q-28-8-24-3M-25 3L-30 8M-5 16L7 25','#81405c',2)+
      path('M-44 61V41L-23 23L31 61Z',robe)+path('M-43 42L-31 31L9 61H-17Z',gem)+
      stroke('M-25 23L29 60','#ffca51',5)+dot(-8,37,8,gilt)+dot(-8,37,4,ruby)+crown
    const queen=group('scale(-1 1)',
      path('M-43 31Q-30 24-37 5Q-41-22-17-31H8L10 51L-28 60Z',hair)+
      head+path('M13 6L23 5L19 9Z',ruby)+
      path('M-23-26L13-26Q11-13-6-8Q3 24-28 31Q-18 17-28 6Z',hair)+
      stroke('M2-24Q-20-15-16-5Q-10 10-19 19M-28-16Q-34-4-29 4','#f6754d',2.5)+
      dot(-6,-4,4,'#ffde7c')+oval(-6,4,3.8,6,'#fff6d8')+
      path('M-44 61V40L-13 18L11 38L22 23L43 44V61Z',gem)+
      path('M-44 41L-20 23L-7 61H-44Z',robe)+stroke('M-20 24L-7 59','#ffcf59',4)+
      many(7,i=>dot(-9+i*5,19+Math.sin(i*.48)*8,2.6,'#fff7c0'))+heart(8,33,.16)+
      at(-3,-6,crown,.92,-4))
    function court(isQueen){
      const mark=isQueen?stroke('M5 5L10 11M8 0C8-14-8-14-8 0C-8 13 8 13 8 0',ruby,3.5):
        stroke('M-7-10V10M7-10L-7 4M-2-1L8 10',ruby,3.8)
      const edge=isQueen?1:-1
      return sheet+box(-45,-43,90,107,'#dd8c45',6)+dot(0,-29,45,'#dd8c45')+
        dot(0,-29,43,robe)+box(-43,-32,86,94,isQueen?'#ffa36e':'#fdb44f')+
        path('M-43-32H43V61H-43Z','#a9335750')+
        star(-31*edge,-19,.6)+star(-34*edge,11,.4)+
        (isQueen?queen:king)+
        stroke('M-43 61H43','#ffca59',3)+
        at(edge*46,-65,mark,.84)+heart(edge*48,-47,.25)
    }
    const ribbon=path('M0 164Q59 99 155 139V169Q77 111 0 196Z',gilt)+
      path('M0 169Q58 105 152 142V162Q77 106 0 190Z','#9f1543')+
      stroke('M0 97Q51 32 155 77M0 89Q52 25 144 68','#ffbf6a9c',1.8)+
      at(61,56,pip('heart',gilt),.51,-17)+at(73,170,pip('heart','#ff9874'),.42,20)
    return bg(silk)+many(10,i=>at(48*i,0,path('M0 0L23 0L2 224H-18Z','#310f3027')))+
      dust(84,224,'#ffd39794')+ribbon+group('translate(480 0) scale(-1 1)',ribbon)+
      at(181,110,court(false),.99,-10)+at(299,110,court(true),.99,10)+
      at(240,166,pip('heart','#681635')+at(0,-3,pip('heart',gilt))+
        at(0,-3,pip('heart',gem),.79)+stroke('M-16-11Q-14-19-7-16','#ffe5ae',3),1.32)+
      stars([[24,124,.8],[100,91,1.1],[107,190,.65],[239,37,1],[376,89,.85],[415,116,.66],[394,197,.8],[466,42,.61]])
  }
  function backgammon(grad,def){
    const felt=grad('felt',['#104465','#157e82','#126570','#132f4d'],'d')
    const brass=grad('brass',['#fff5b0','#ffb54d','#ad5033'],'d')
    const wood=grad('wood',['#4f2136','#c25b39','#7e2a36','#451b35'],'h')
    const light=grad('light',['#f9cb80','#fff3bd'])
    const dark=grad('dark',['#0a384f','#0f2848'])
    const point=(x,bright)=>at(x,0,path('M-23-104H23L0-10Z',bright?light:dark)+
      stroke('M-18-102H18L0-25Z',bright?'#df924d':'#3e8588',1.8))
    const half=many(6,i=>point(39+i*47,i%2)+point(-39-i*47,!(i%2)))
    const rails=box(-315,-130,630,26,'#321a30')+box(-315,-125,630,14,'#984637')+
      box(-315,-113,630,3,'#ffb355')+box(-315,-110,630,6,'#501f32')+
      box(-315,-104,630,7,'#0923354f')
    const bridge=box(-15,-150,30,300,'#38162f')+box(-12,-150,24,300,wood)+
      box(-10,-150,2,300,'#ffdb77')+box(8,-150,2,300,'#fc9e4e')+
      many(5,i=>at(0,i*54-108,path('M0-15L6 0L0 15L-6 0Z',brass)+dot(0,0,2,'#954632')))
    function piece(id,colors){
      const [a,b,c,d]=colors
      const face=grad(id+'f',[a,b,c],'d'),rim=grad(id+'r',[d,c,a,c,d],'h')
      def(id,oval(4,4,23,18,'#07162f64')+oval(0,3,21,17,d)+
        path('M-21-5H21V1A21 17 0 0 1-21 1Z',rim)+oval(0,-5,21,17,face)+
        stroke('M-20-10A21 17 0 0 1 17-15',a,1.8)+oval(0,-5,15,12,d)+
        oval(0,-4,14,11,a)+oval(0,-5,13,10,face))
    }
    piece('cream',['#ffffef','#fff0bc','#eda458','#a04c2c'])
    piece('ink',['#8496ae','#332f55','#1a1735','#100f28'])
    const pieces=[[-5,2],[-4,-3],[-3,1],[-1,-1],[0,2],[2,-1],[3,3],[4,-2]].map(([i,n])=>{
      const x=Math.sign(i+.5)*39+(i<0?i+1:i)*47
      return many(Math.abs(n),j=>at(x,n>0?-85+36*j:86-36*(Math.abs(n)-1-j),use(n>0?'cream':'ink')))
    }).join('')
    const red=grad('red',['#ff9b60','#ff4534','#d0053d'],'d')
    const shade=grad('cube',['#f13e26','#a90537','#69062e'],'h')
    const pip=(x,y)=>dot(x,y+1,6.7,'#a0122d')+dot(x,y,5.9,'#fff8dd')
    const die=five=>box(-31,-22,73,71,'#11133462',13)+box(-35,-29,70,69,'#510b29',13)+
      box(-35,-32,70,70,shade,13)+box(-35,-41,70,68,red,13)+
      stroke('M-34 4V-28Q-34-40-21-40H19Q28-40 32-34','#ffd491',2.4)+
      stroke('M-29 23Q-26 26-18 26H18Q29 26 33 18','#ff6043',2)+
      pip(-18,-24)+pip(0,-7)+pip(18,10)+(five?pip(18,-24)+pip(-18,10):'')
    return bg(felt)+group('translate(240 112) rotate(-10) skewX(-5)',
      half+rot(180,half)+rails+rot(180,rails)+bridge+pieces)+
      at(188,115,die(true),1.11,14)+at(288,119,die(false),1.02,-21)+
      stars([[91,57,.8],[220,66,.85],[313,68,.59],[348,157,1.1],[125,192,.58],[415,99,.63]])
  }
  function market(grad,def){
    const sky=grad('evening',['#271452','#713486','#dd5d82','#ffb361'])
    const glow=grad('light',['#ffe371/.96','#ff8539/.54','#ff7544/0'],'r')
    const gold=grad('gold',['#fffcb2','#ffbc38','#c54623'],'d')
    const ruby=grad('ruby',['#ff8b57','#f6394d','#a31149'])
    const silk=grad('silk',['#fff4bf','#ffdf84','#ffaa54'])
    const stall=grad('stall',['#331143','#6c254e','#bf503c'])
    const counter=grad('counter',['#c84947','#6d173e','#481537'])
    const canopy=many(9,i=>{
      const x=(i-4.5)*34,u=(i-4.5)*21,c=i%2?silk:ruby
      return path('M'+u+' 0h21L'+(x+34)+' 53H'+x+'Z',c)+
        at(x,52,path('M0 0H34V9Q17 33 0 9Z','#55112f')+
          path('M0 0H34V5Q17 32 0 5Z',gold)+path('M0 0H34V4Q17 27 0 4Z',c))
    })
    def('tent',path('M-82 14L0-33L82 14V82H-82Z','#45205e')+
      path('M-91 14L0-35L91 14H65L0-35L30 14H-2L0-35L-45 14Z','#b84e79')+
      box(-1,-55,2,29,'#3b1a53')+path('M0-55l29 6-29 8Z','#fe9867')+
      many(5,i=>dot(-58+i*29,18,3,'#ffce6b')))
    def('lamp',dot(0,2,40,glow)+box(-1,-63,2,49,'#561a41')+
      path('M-12-10L0-23L12-10V12L0 23L-12 12Z','#551734')+
      box(-9,-9,18,19,silk,3)+stroke('M-12-10H12M-12 11H12M-5-9V9M5-9V9','#df7124',2.5)+
      dot(0,23,3,gold))
    const map=box(-32,-42,66,79,'#601637',8)+box(-35,-44,67,75,silk,6)+
      box(-27,-36,52,59,'#cb7648',4)+box(-25,-34,48,55,'#ffda82',3)+
      path('M-23-32H5L-3-18L1-10L-12-4L-7 6H-23Z','#73b092')+
      path('M21 19H-10L2 12L3 3L15-1L21-14Z','#73b092')+
      path('M-16 13Q14 2 3-5T12-23','none','stroke="#7f423d" stroke-width="3" stroke-dasharray="4 4"')+
      stroke('M6-27L17-17M17-27L6-17','#e0453c',4)+
      box(-35,23,70,13,'#c55836',6)+box(-35,21,70,11,silk,6)+dot(29,27,4,'#b65135')
    const key=c=>box(-6,18,12,51,c,4)+box(-9,22,18,6,c,2)+
      path('M0 44H-23V53H-14V60H-23V68H0Z',c)+
      '<circle r="19" fill="none" stroke="'+c+'" stroke-width="10"/>'+dot(0,-20,5,c)
    const gem=path('M0-49L29-27L34 16L0 46L-34 16L-29-27Z','#cbfff3')+
      path('M0-47L28-26L33 15L0 44L-33 15L-28-26Z','#40f5dc')+
      path('M0-47L-13-20L-28-26Z','#fffce2')+path('M0-47L14-20L28-26L33 15L0 44L-33 15L-12 7Z','#11bbcc')+
      path('M-28-26L-13-20L-12 7L-33 15Z','#70ffe6')+
      path('M-13-20H14L18 8L0 44L-12 7Z','#4ffbfa')+
      path('M-12 7L18 8L0 44L-33 15Z','#1296c0')+path('M18 8L33 15L0 44Z','#1751a5')+
      path('M-12 7L18 8L0 44Z','#27d5db')+stroke('M-29-25L14-20L28-26M-12-20L0-46','#f1ffdd',2)
    def('coin',oval(0,5,16,6,'#992d29')+oval(0,3,16,6,'#f47925')+
      oval(0,0,16,6,gold)+oval(0,0,12,4,'#ffbd30')+stroke('M-14-2Q-8-6 7-5','#fff5a2',2))
    return bg(sky)+dust(64,130)+dot(66,50,21,silk)+dot(74,42,19,'#552675')+
      at(38,135,use('tent'),1.2)+at(454,105,use('tent'),1.06)+
      box(0,171,480,53,'#391541')+at(0,180,use('tent'),.9)+at(429,178,use('tent'),1.14)+
      box(107,16,266,178,stall)+box(107,39,13,152,'#61213b')+box(360,39,13,152,'#61213b')+
      stroke('M119 60V173M361 60V173','#ec7438',3)+
      at(50,148,use('lamp'),.78)+at(429,128,use('lamp'),.76)+
      at(128,91,use('lamp'))+at(352,91,use('lamp'))+
      at(240,-8,canopy)+box(85,39,310,6,gold,3)+
      path('M111 160H369L414 191H66Z','#ff8a40')+box(65,190,350,34,counter,2)+
      box(63,189,354,6,gold,3)+many(10,i=>at(86+34*i,210,path('M0-10L11 0L0 10L-11 0Z','#f8713d')))+
      oval(239,177,113,13,'#68143d66')+at(307,139,map,.92,12)+
      at(161,110,at(2,3,key('#952a31'))+key(gold)+stroke('M-16-9Q-11-18 0-19M-3 28V61M-21 46H-5','#fff6ac',2),1,-30)+
      dot(240,118,83,glow)+oval(240,179,42,9,'#801437')+oval(240,175,40,9,gold)+
      box(206,159,68,15,'#a93d28',5)+box(210,160,60,10,'#ed7829',5)+
      oval(240,159,40,9,gold)+oval(240,158,34,6,'#77213e')+
      at(240,111,gem,1.07,5)+many(3,i=>use('coin',129,178-7*i))+
      many(4,i=>use('coin',342,182-7*i))+use('coin',316,184)+use('coin',154,181)+
      stars([[24,34,.95],[62,84,.58],[430,42,.83],[462,70,.5],[179,79,.75],[223,94,1.34],[267,130,.85],[322,152,.72],[124,162,.78]])
  }
  const scenes={backgammon,market,marriage,poker,whale,town,match,draughts,story,rpg,cards,durak,war,ochko,eights,rummy,mafia,vault,spire,council,flow}
  const cache=Object.create(null)
  let serial=0
  window.coverArt=k=>{
    if(k==='thousand')return window.thousandArt()
    if(!Object.hasOwn(scenes,k))return ''
    cache[k]??=paint(scenes[k])
    const prefix='cv-'+(++serial)+'-'
    return '<svg class="art" viewBox="0 0 480 224" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+cache[k].replaceAll('cv-ID-',prefix)+'</svg>'
  }
})()
