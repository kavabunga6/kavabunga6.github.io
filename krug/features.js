'use strict'
// The playable fork and its editable copy use the same scene and endings.
window.createFeatures=({t,icon,cmd,canEdit})=>{
 function example(){
  const title=t('Курс на закат','Sailing at sunset')
  return {
   game:'flow',version:1,title,cover:'story',start:'n1',
   description:t('Один корабль, два маршрута. Куда повернёт капитан?','One ship, two routes. Which way will the captain turn?'),
   roles:[{name:t('Капитан','Captain'),team:'',count:1,secret:'',visibility:'all'}],
   stats:[{name:t('Очки','Points'),value:0}],items:[],cards:[],deal:0,board:{kind:'none',w:5,h:5},bots:'off',
   nodes:[
    {id:'n1',x:40,y:125,type:'scene',title,mode:'turn',
     text:t('Впереди остров, а за кормой поёт кит. Куда плывём?','An island lies ahead. A whale sings behind you. Where to?'),
     options:[{label:t('К острову','To the island'),next:'n2'},{label:t('За китом','Follow the whale'),next:'n3'}]},
    {id:'n2',x:340,y:40,type:'end',title:t('Клад капитана','Captain’s treasure'),
     text:t('Под старым причалом вы нашли сундук с золотом.','You find a chest of gold under the old pier.')},
    {id:'n3',x:340,y:210,type:'end',title:t('Звёздная бухта','Starlight Bay'),
     text:t('Кит привёл вас в бухту, где волны светятся в темноте.','The whale leads you to a bay where the waves glow at night.')}
   ]
  }
 }
 function scene(node,first){
  const cover={n1:'story',n2:'vault',n3:'whale'}[node.id]
  return '<div data-scene="'+node.id+'" aria-hidden="'+(node.id!==first)+'">'+art(cover)+
   '<div><h2>'+node.title+'</h2><p>'+node.text+'</p></div></div>'
 }
 function choose(id){
  const panel=document.querySelector('.ft-demo')
  if(!panel)return
  const scenes=panel.querySelectorAll('[data-scene]')
  scenes.forEach(el=>el.setAttribute('aria-hidden',String(el.dataset.scene!==id)))
  panel.querySelectorAll('[data-go^="featureChoice:"]').forEach(button=>{
   button.setAttribute('aria-pressed',String(button.dataset.go==='featureChoice:'+id))
  })
  const reset=panel.querySelector('.ft-reset')
  reset.disabled=id===scenes[0].dataset.scene
  if(reset.disabled)panel.querySelector('.ft-branches button').focus({preventScroll:true})
 }
 function demo(){
  const {nodes}=example(),[start]=nodes
  const label=t('Попробуйте сами','Try it out')
  const reset=t('Начать заново','Start over')
  return '<section class="ft-demo" aria-label="'+label+'">'+
   '<div class="ft-top"><strong>'+icon('play')+label+'</strong>'+
    cmd('featureChoice:'+start.id,'','undo','round ft-reset','disabled aria-label="'+reset+'" title="'+reset+'"')+'</div>'+
   '<div class="ft-scene" aria-live="polite" aria-atomic="true">'+nodes.map(n=>scene(n,start.id)).join('')+'</div>'+
   '<div class="ft-branches">'+start.options.map(o=>cmd('featureChoice:'+o.next,o.label,'','','aria-pressed="false"')).join('')+'</div></section>'
 }
 function page(){
  const parts=[
   ['frame',t('Поле из фотографии','A board from a photo'),
    t('Загрузите скан, наметьте маршрут и задайте события на клетках. После броска фишка двигается сама.','Upload a scan, trace the path and add events to spaces. Roll the dice and your token moves on its own.')],
   ['cards',t('Свои колоды','Custom decks'),
    t('Соберите несколько колод для одной игры. Выберите состав каждой и добавьте свои фото на карты и рубашки.','Put your photos on card faces and backs. Combine several decks in one game, each with its own mix of cards.')],
   ['lock',t('Тайные роли','Secret roles'),
    t('Покажите общее поле на телевизоре. Свою роль, карты и личные подсказки каждый увидит на телефоне.','Show the board on a TV. Each player sees their role, hand and private clues on their own phone.')]
  ]
  return '<section class="ft-hero"><div class="ft-lead"><div class="ft-kicker">'+icon('nodes')+t('Конструктор игр без кода','No-code game builder')+'</div>'+
   '<h2>'+t('Создайте свою настолку','Build your own board game')+'</h2>'+
   '<p>'+t('Соедините сцены, броски кубика и голосования в одну схему. Пригласите друзей на тест прямо из черновика.','Connect scenes, dice rolls and votes in a visual editor. Invite friends to playtest your draft.')+'</p>'+
   (canEdit?'<div class="ft-actions">'+cmd('studio',t('Открыть конструктор','Open game builder'),'nodes','primary')+
     cmd('featureEdit',t('Изменить пример','Edit example'),'edit')+'</div>':
    '<p class="ft-device">'+icon('device')+t('Создавайте игры на компьютере или планшете. Играть можно и с телефона.','Use a computer or tablet to build games. You can play on your phone too.')+'</p>')+
   '</div>'+demo()+'</section>'+
   '<div class="ft-parts">'+parts.map(([image,title,detail])=>'<section><h2>'+icon(image)+title+'</h2><p>'+detail+'</p></section>').join('')+'</div>'+
   '<section class="ft-meet">'+art('cards')+'<div><h2>'+t('Играйте за одним столом или онлайн','Play side by side or online')+'</h2>'+
   '<p>'+t('В библиотеке уже есть «Мафия», «Тысяча» и нарды. Пригласите друзей по ссылке или коду комнаты и добавьте ботов на свободные места. Сохраните партию, чтобы продолжить с того же хода.','Start with Mafia, Thousand or backgammon. Invite friends with a link or room code and fill empty seats with bots. Save your game to pick up right where you left off.')+'</p>'+
   '<div class="ft-actions">'+cmd('gather',t('Создать комнату','Create room'),'plus','primary')+
    cmd('catalog',t('Каталог игр','Game catalog'),'library')+'</div></div></section>'
 }
 return {page,choose,example}
}
