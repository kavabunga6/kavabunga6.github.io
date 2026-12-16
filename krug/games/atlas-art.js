'use strict'
// A common, text-free art layer. Labels and counters stay in the host surface.
;(()=>{
 const tree=(x,y,k)=>'<g transform="translate('+x+' '+y+') scale('+k+')"><ellipse rx="15" ry="5" fill="#115750" opacity=".32"/><path stroke="#65433f" stroke-width="5" d="M0 0v-12"/><path fill="#156c5d" d="M0-48 12-24H8L17-8Q3-2-17-8l9-16h-4Z"/><path fill="#29a478" d="M0-48 2-23l-5-3 3 21q-10 0-17-3l9-16h-4Z"/><path fill="#61cd85" d="M0-48 1-27l-13 3Z"/></g>'
 const wave='<path fill="none" stroke="#adf5fa" stroke-width="3" stroke-linecap="round" d="M-10 25q8 6 16 0t16 0m35-6q8-6 16 0t16 0M23 47q8 6 16 0t16 0 16 0M-6 66q8-6 16 0t16 0m39 9q8-6 16 0t16 0"/>'
 const shadow='<ellipse cx="50" cy="74" rx="33" ry="8" fill="#392946" opacity=".21"/>'
 const stone='<path fill="#565271" d="M10 26h80v49H10Z"/><path stroke="#464467" stroke-width="3" fill="#a8abcd" d="M9 29h27v14H9Zm29 0h24v14H38Zm26 0h27v14H64ZM6 45h17v14H6Zm19 0h26v14H25Zm28 0h23v14H53Zm25 0h16v14H78ZM9 61h27v14H9Zm29 0h24v14H38Zm26 0h27v14H64Z"/>'
 const sprites={
  plain:['Луг','Meadow','#a0d77f','<path stroke="#589f59" stroke-width="3" stroke-linecap="round" fill="none" d="M54 26l4 4 5-7M20 59l7 7 3-9m40 14 4 5 5-8"/><path stroke="#fdf9b8" stroke-linecap="round" stroke-width="6" d="M42 54h0m6-4h0M22 30h0"/>'],
  forest:['Лес','Forest','#70c996',tree(31,60,.88)+tree(65,64,1.08)+tree(46,80,1.22)],
  water:['Вода','Water','#439fdf',wave],
  mountain:['Горы','Mountains','#9aace0',shadow+'<path fill="#625f99" d="M6 69 34 29 58 69ZM21 75 58 12 94 75Z"/><path fill="#827fc0" d="M6 69 34 29 29 69ZM21 75 58 12 49 75Z"/><path fill="#f3f5ff" d="M39 44 58 12 76 43 63 38l-8 9-6-9ZM21 47l13-18 10 17-11-3-6 7Z"/>'],
  road:['Дорога','Road','#c2d97c','<path fill="none" stroke="#be8b49" stroke-width="36" d="M61-10C95 40 4 40 45 110"/><path fill="none" stroke="#ffda91" stroke-width="30" d="M61-10C95 40 4 40 45 110"/><path fill="none" stroke="#dd9c57" stroke-width="4" stroke-linecap="round" stroke-dasharray="6 14" d="M61-10C95 40 4 40 45 110"/>'],
  wall:['Стена','Wall','#817e9f',shadow+stone],
  bridge:['Мост','Bridge','#389ed5',wave+'<path fill="#a25531" d="M0 32h100v42H0z"/><path fill="#ffcc82" stroke="#9d512d" stroke-width="3" d="M0 30h100v36H0zM16 30v36m17 0V30m17 0v36m17 0V30m17 0v36"/><path stroke="#7f412b" stroke-width="5" d="M0 35h100M0 62h100"/>'],
  start:['Старт','Start','#8dddc1',shadow+'<ellipse fill="#287569" cx="49" cy="70" rx="31" ry="10"/><ellipse fill="#eaffce" cx="49" cy="65" rx="31" ry="10"/><path stroke="#3c465e" stroke-width="6" stroke-linecap="round" d="M40 64V19"/><path fill="#046862" d="M43 23 78 36 43 49Z"/><path fill="#0b9983" d="M43 23 78 36H43Z"/>'],
  goal:['Финиш','Finish','#ffbd5b',shadow+'<path stroke="#572e61" stroke-width="6" stroke-linecap="round" d="M32 73V20"/><path fill="#fff3e0" d="M35 21h42v28H35Z"/><path fill="#ad3e6e" d="M35 21h14v14H35Zm14 14h14v14H49Zm14-14h14v14H63Z"/>'],
  chest:['Сундук','Chest','#f8a783',shadow+'<rect fill="#653254" x="19" y="27" width="62" height="48" rx="10"/><path fill="#bf533a" d="M23 47V37q0-7 9-7h36q9 0 9 7v10Zm0 6h54v12q0 6-7 6H30q-7 0-7-6Z"/><path stroke="#ffce55" stroke-width="6" d="M22 48h56M32 30v41m36-41v41"/><rect x="41" y="42" width="18" height="18" rx="5" fill="#ffe584"/><circle fill="#6a324c" cx="50" cy="51" r="4"/>']
 }
 function label(key,t){return Object.hasOwn(sprites,key)?t(...sprites[key].slice(0,2)):t('Без рисунка','Blank')}
 function tile({terrain,color,image}={}){
   const sprite=Object.hasOwn(sprites,terrain)&&sprites[terrain]
   const bg=typeof color==='string'&&/^#[a-f0-9]{6}$/i.test(color)?color:sprite?.[2]
   const photo=image&&Games.flow.validPhoto(image)
   if(!bg&&!photo)return ''
   return '<span class="atlas-art" aria-hidden="true"'+(bg?' style="background-color:'+bg+'"':'')+'>'+
    (photo?'<img alt="" draggable="false" src="'+image+'">':sprite?'<svg viewBox="0 0 100 100">'+sprite[3]+'</svg>':'')+'</span>'
 }
 function point({w,h,atlas},index){
   const cell=atlas?.cells?.[index]
   return {x:cell?.x??((index-1)%w+.5)*100/w,y:cell?.y??(Math.floor((index-1)/w)%h+.5)*100/h}
 }
 window.AtlasArt={tile,label,point,terrains:Object.keys(sprites)}
})()
