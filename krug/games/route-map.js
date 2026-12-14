'use strict'
// A built-in landscape doubles as a blank canvas for trying out the editor.
// Coordinates in the game file are fractions of the uncropped image.
;(()=>{
 const path=[[135,706],[278,755],[412,732],[551,665],[694,703],[832,773],[996,752],[1121,686],[1289,708],[1331,552],[1197,461],[1034,487],[880,548],[752,471],[586,463],[445,545],[299,490],[150,511],[107,360],[239,278],[392,310],[500,196],[649,157],[765,255],[925,291],[1046,193],[1176,246],[1314,182]]
 window.routeExample=t=>{
  const event=(kind,ru,en,amount=0)=>({kind,text:t(ru,en),amount})
  const wind=event('move','Попутный ветер!','A fair wind!',2)
  const reef=event('move','Рифы преградили путь.','A reef blocks your way.',-2)
  const coin=event('score','На берегу блеснула монета.','You spot a coin on the shore.',1)
  const card=event('text','Если у вас есть бумажная колода, возьмите верхнюю карту и прочитайте её вслух.','If you have a deck of paper cards, draw one and read it aloud.')
  const fog=event('skip','В бухте туман. Придётся подождать.','Wait for the fog to clear.')
  const turn=event('again','На волне! Бросьте ещё раз.','Ride the wave and roll again.')
  const events={1:[coin],2:[wind,reef,coin],3:[card],5:[turn],7:[reef],9:[coin,wind,fog],11:[wind],12:[fog],14:[coin],16:[turn,reef],18:[card],20:[wind],21:[coin,reef],23:[turn],25:[reef],26:[coin]}
  return {game:'route',version:1,title:t('Острова маяков','Lighthouse Islands'),
   description:t('Проведите фишку через архипелаг. По пути вам встретятся попутный ветер, туман и сокровища. Выиграет тот, кто первым доберётся до маяка.','Cross the archipelago through wind and fog, collecting treasure along the way. First to the lighthouse wins.'),
   dice:6,count:1,board:{image:'demo',w:1440,h:900,points:path.map(([x,y],i)=>({x:x/1440,y:y/900,events:events[i]||[]}))}}
 }
 let map
 function landscape(){
  let seed=3157
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const at=(x,y,k,d)=>'<g transform="translate('+x+' '+y+') scale('+k+')">'+d+'</g>'
  const p=(d,fill,attr='')=>'<path d="'+d+'" fill="'+fill+'" '+attr+'/>'
  const ring=(d,c,w)=>p(d,'none','stroke="'+c+'" stroke-width="'+w+'" stroke-linejoin="round"')
  function island(x,y,k,d){
   return at(x,y,k,ring(d,'#7ae8d63d',54)+ring(d,'#8fe6cd96',30)+ring(d,'#e1fff1',10)+at(0,8,1,p(d,'#367c76'))+
    p(d,'url(#sand)')+at(0,-6,.85,p(d,'#d7e788'))+at(0,-12,.74,p(d,'url(#green)')))
  }
  const cliff='M-193 -34 Q-189 -73 -128 -81 Q-112 -128 -42 -113 Q-9 -143 55 -108 Q122 -115 128 -67 Q210 -56 194 -6 Q215 49 150 61 Q147 106 64 103 Q16 132 -28 107 Q-103 127 -143 75 Q-214 56 -193 -34Z'
  const cove='M-200 22 Q-202 -38 -129 -41 Q-124 -89 -79 -105 Q-32 -124 -7 -76 Q49 -34 59 -95 Q96 -149 167 -97 Q211 -76 180 -39 Q242 26 162 44 Q146 94 87 90 Q33 139 -31 82 Q-123 113 -150 63 Q-192 69 -200 22Z'
  const palm=p('M-3 -2 Q14 -35 4 -61 L10 -61 Q24 -38 6 1Z','#90523d')+p('M7 -57Q-30 -90 -50 -42Q-25 -65 7 -57 Q-28 -49 -18 -14 Q-11 -46 7 -57 Q24 -44 20 -22 Q47 -42 12 -60 Q34 -72 57 -53 Q40 -95 8 -63 Q-1 -108 -23 -98 Q-4 -80 7 -57Z','#116256')+p('M7 -59 Q-18 -97 -54 -57 Q-34 -66 -26 -60 L-23 -66Z M7 -61Q29 -107 57 -67Q31 -79 7 -61M7 -57 Q-24 -55 -24 -20Q-11 -45 7 -57','#218660')
  const rock=p('M-52 4L-30 -45L-16 -46L0 -81L52 4Z','#506b85')+p('M-52 4L-30 -45L-16 -46L0 -81L-5 -14L-26 -21L-20 4Z','#878dad')+p('M-11 -57L0 -81L21 -49L3 -55L-5 -43Z','#fff2c9')
  const tower=p('M-31 0L-18 -116H18L31 0Z','#fff0d9')+p('M-25 -35L-21 -69H21L25 -35Z M-18 -101L-17 -119H17L18 -101Z M-22 -154L0 -173L22 -154Z','#eb5953')+p('M-29 -116H29V-124H-29Z M-16 -124V-153H16V-124Z M-6 -6V-26H6V-6Z','#394064')+p('M-10 -128V-147H10V-128Z','#ffcf59')+p('M-10 -143L-240 -198L-240 -86L-10 -132Z','#fff2b650')
  let svg='<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="900" viewBox="0 0 1440 900"><defs>'+
   '<linearGradient id="ocean" x2=".6" y2="1"><stop stop-color="#106799"/><stop offset=".54" stop-color="#19b3b0"/><stop offset="1" stop-color="#12548d"/></linearGradient>'+
   '<linearGradient id="sand" x2="0" y2="1"><stop stop-color="#fff5bb"/><stop offset="1" stop-color="#eeb562"/></linearGradient>'+
   '<linearGradient id="green" x2=".25" y2="1"><stop stop-color="#85d675"/><stop offset="1" stop-color="#27976f"/></linearGradient>'+
   '<pattern id="ripples" width="96" height="68" patternUnits="userSpaceOnUse"><path d="M5 8q9 7 19 0q8 6 16 0M51 47q7 6 18 0" fill="none" stroke="#dcfff638" stroke-width="2.5" stroke-linecap="round"/></pattern></defs>'+
   '<rect width="1440" height="900" fill="url(#ocean)"/><rect width="1440" height="900" fill="url(#ripples)"/>'
  for(let i=0;i<80;i++)svg+=at(Math.round(rand()*1440),Math.round(rand()*900),(.3+rand()).toFixed(2),p('M-7 0L-1 -2L0 -10L2 -2L7 0L1 2L0 10L-2 2Z','#dbffff91'))
  for(const [x,y,k,d] of [[152,788,1.34,cliff],[607,654,.66,cove],[1250,781,1.25,cove],[902,475,1.06,cliff],[447,483,.73,cliff],[70,290,.94,cove],[545,139,1.27,cove],[1287,172,1.24,cliff],[797,843,.31,cliff],[289,106,.27,cliff],[969,89,.35,cliff],[1408,495,.34,cove],[312,668,.15,cliff],[1112,317,.3,cliff]])svg+=island(x,y,k,d)
  for(const [x,y,k] of [[45,775,1],[212,869,1.6],[159,877,1.1],[885,453,1.4],[944,468,1],[618,116,1.4],[45,244,.8],[1345,781,1.3],[1392,842,1.2]])svg+=at(x,y,k,rock)
  for(const [x,y,k] of [[67,826,1.4],[274,849,.83],[534,677,.72],[1162,818,1.23],[1231,843,.8],[462,465,.85],[828,514,.77],[1016,435,1],[393,178,1],[427,166,.7],[171,288,1],[96,270,.7],[1376,221,.79],[1145,142,.9],[800,854,.55],[1117,337,.66]])svg+=at(x,y,k,palm)
  svg+=at(1263,156,.85,tower)
  const boat=p('M-38 0H43L24 15H-20Z','#863d38')+p('M-33 -6L-1 -64V-6Z','#fff0d9')+p('M6 -4V-58L37 -4Z','#ffb04e')+p('M0 -63L0 -75L-20 -71Z','#ff6456')
  svg+=at(676,370,.8,boat)+at(977,663,.62,boat)+at(308,415,.58,boat)
  return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(svg+'</svg>').replaceAll("'","%27")
 }
 window.routeImage=board=>{
  const image=board?.image
  if(typeof image==='string'&&image.length<=200000&&/^data:image\/jpeg;base64,[a-zA-Z0-9+/]+={0,2}$/.test(image))return image
  return map??=landscape()
 }
})()
