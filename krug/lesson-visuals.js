'use strict'
// Use only the bundled, staged deal. No real hand, role, or uploaded URL is
// used in the lesson. Standalone builds inline the same assets at build time.
window.createLessonVisuals=function(context,t,esc,icon){
 const media={} // standalone lesson assets
 // The Thousand deal and trick show only cards. Its declaration GIF also
 // shows the translated game action. All other images capture localized UI.
 const asset=name=>{
   const file=name.startsWith('thousand-')&&name!=='thousand-declare.gif'?name:t(name,'en-'+name)
   return media[file]||'lessons/'+file
 }
 const {g,details,cover}=context
 const kind=details.table||details.example||g
 const screens=['durak','war','ochko','eights','mafia','council','vault','spire','poker','whale','marriage','thousand','backgammon','market','cards','town','draughts','rpg','story','match']
 const o=details.options||{}
 // A different table configuration can make a pictured move impossible.
 const mismatch=kind==='backgammon'&&o.variant==='short'||kind==='durak'&&(o.deckSize===24||(o.handSize??6)!==6)||
   kind==='poker'&&o.betting&&o.betting!=='fixed'||kind==='ochko'&&o.threshold<=19
 const scenes=[
   ['flow','beacon','Маяк подо льдом','The Icebound Beacon'],
   ['flow','pier-clock','Часы на пристани','The Pier Clock'],
   ['route','lighthouse-islands','Острова маяков','Lighthouse Islands'],
   ['story','seven-minutes','Семь минут тишины','Seven Minutes of Silence'],
   ['town','observatory','Ночь в обсерватории','Night at the Observatory'],
   ['cards','night-train','Ночной поезд','Night Train']
 ]
 const scene=scenes.find(([game,,ru,en])=>game===kind&&(context.plainTitle===ru||context.plainTitle===en))
 const standard=kind==='mafia'&&o.firstNight==='active'?'town':screens.includes(kind)?kind:null
 const shot=mismatch?null:scene?.[1]||standard
 const stepForShot=({durak:1,backgammon:1,eights:1,marriage:2,rpg:1})[kind]||0
 const moves={
   durak:t('Дама треф бьёт девятку треф.','The queen of clubs covers the nine of clubs.'),
   draughts:t('Белая шашка идёт с e3 на d4.','White moves from e3 to d4.'),
   backgammon:t('Выпали 4 и 5. Шашка идёт с 24 на 19 за пятёрку.','A roll of 4 and 5. Use the 5 to move from 24 to 19.'),
   'thousand-pass':t('Три карты приходят из прикупа. Девятки расходятся по одной каждому сопернику.','Take three cards, then pass a nine to each opponent.'),
   'thousand-trick':t('На ваш туз треф соперники кладут десятку и девятку треф.','Your ace of clubs is followed by the ten and nine of clubs.'),
   'thousand-declare':t('Ход с дамы червей после объявления приносит 100 очков. Червы становятся козырем.','Announce, then lead the queen of hearts. Gain 100 and make hearts trumps.')
 }
 const reduced=matchMedia('(prefers-reduced-motion: reduce)')
 const sample='<div class="lesson-mode sample">'+icon('book')+t('Посмотрите пример','Watch the example')+'</div>'
 const turn='<div class="lesson-mode turn">'+icon('person')+t('Ваш ход','Your turn')+'</div>'

 const shotName=t('Пример игрового экрана','Sample game screen')
 const fullShot=shot?asset(shot+'.webp'):''
 const screenshot=()=>'<button type="button" class="lesson-shot" data-lesson="photo" aria-label="'+
   t('Увеличить снимок экрана','Enlarge screenshot')+'"><img src="'+fullShot+'" alt="'+shotName+'"><span>'+icon('zoomIn')+'</span></button>'
 function card(value,k){
   return '<span class="lesson-card">'+PlaySurface.face(value,k)+'</span>'
 }
 function values(){
   const names=t(['Туз','10','Король','Дама','Валет','9'],['Ace','10','King','Queen','Jack','9'])
   return '<div class="lesson-values"><div>'+['A','10','K','Q','J','9'].map((rank,i)=>
     '<div>'+card(rank,0)+'<span>'+names[i]+'</span><strong>'+[11,10,4,3,2,0][i]+'</strong></div>').join('')+
     '</div><small>'+t('Очки за каждую карту','Points per card')+'</small></div>'
 }
 function hand(){
   const parts=[['A',0],['9',1],['J',1],['9',2],['Q',3],['K',3],['10',3]]
   const names=t(['Туз треф','Девятка бубен','Валет бубен','Девятка пик','Дама червей','Король червей','Десятка червей'],
     ['Ace of clubs','Nine of diamonds','Jack of diamonds','Nine of spades','Queen of hearts','King of hearts','Ten of hearts'])
   return '<div class="lesson-hand"><div>'+
    parts.map(([rank,k],i)=>'<button type="button" aria-pressed="false" aria-label="'+names[i]+'" data-rank="'+rank+'">'+card(rank,k)+'</button>').join('')+
    '</div><div class="lesson-tags"><b>A♣ · 11</b><b>Q♥ + K♥ · 100</b></div></div>'+
    '<div class="lesson-explain" role="status">'+t('Нажмите на любую карту. С какой вы бы начали?','Tap a card. Which one would you lead?')+'</div>'
 }
 function explain(hand,button){
   const reason={
     A:t('Хороший ход! Туз старше всех. Вы заберёте 11 очков за него и очки за обе карты соперников.','Good lead! The ace wins 11 points plus both cards played by your opponents.'),
     9:t('Девятка стоит 0 и не побьёт ни одной карты. Её лучше отдать сопернику после торгов.','A nine scores 0 and cannot beat anything. Pass it to an opponent after the auction.'),
     J:t('Валет стоит 2. Его могут побить дама, король, десятка или туз бубен.','The jack is worth 2. A queen, king, ten or ace of diamonds can beat it.'),
     Q:t('Дама стоит 3. Оставьте её в паре с королём, чтобы объявить марьяж на 100 очков.','The queen scores 3. Keep it with the king to declare a 100-point marriage.'),
     K:t('Король стоит 4. Сыграете его без объявления — потеряете возможность получить 100 за пару.','The king scores 4. Play it without declaring and you lose the chance of a 100-point marriage.'),
     10:t('За десятку дают 10 очков, но её может забрать соперник с тузом червей.','The ten scores 10, but a rival with the ace of hearts can take it.')
   }
   for(const el of hand.querySelectorAll('button'))el.setAttribute('aria-pressed',String(el===button))
   hand.nextElementSibling.textContent=reason[button.dataset.rank]
 }
 function video(name){
   if(typeof name!=='string'||!Object.hasOwn(moves,name))return ''
   return sample+'<div class="lesson-film"><img data-clip="'+name+'" alt="'+esc(moves[name])+'" src="'+asset(name+'.webp')+'">'+
    '<div><button type="button" class="lesson-motion" data-lesson="motion"></button>'+
    '<button type="button" data-lesson="photo">'+icon('zoomIn')+t('Увеличить','Enlarge')+'</button></div></div>'
 }
 function visual(p,i){
   if(kind==='thousand'){
    if(i===0)return sample+values()
    if(i===1)return turn+hand()
    if(i===2)return sample+'<div class="lesson-bid">'+(details.options?.bidStep===10?
       '<div class="lesson-sum"><span>A♣<b>11</b></span> + <span>Q♥ K♥<b>100</b></span> = <strong>111</strong></div>':screenshot())+
       '<p>'+t('11 за туза + 100 за марьяж = 111 очков','11 for the ace + 100 for the marriage = 111')+'</p></div>'
    if(i===3)return video('thousand-pass')
    if(i===4)return video('thousand-trick')
    if(i===5)return video('thousand-declare')
   }
   if(shot&&i===stepForShot)return video(shot)||sample+screenshot()
   if(!p.exercise&&p.example)return sample
   if(!i&&!shot&&!p.example&&!p.exercise)return '<div class="lesson-cover" aria-hidden="true">'+art(cover||g)+'</div>'
   return ''
 }
 function practice(p,i){
   if(kind==='thousand'&&i===4){
    return turn+'<div class="lesson-quiz"><strong>'+t('Сколько очков вы заберёте?','How many points do you take?')+
     '</strong><div>'+[11,21,30].map(n=>'<button type="button" class="btn" aria-pressed="false" data-answer="'+n+'">'+n+'</button>').join('')+
     '</div><p role="status">'+t('Сложите стоимость трёх карт.','Add the values of all three cards.')+'</p></div>'
   }
   if(kind==='thousand'&&i===5){
    return '<div class="lesson-bonuses" aria-label="'+t('Очки за марьяж','Marriage bonuses')+'">'+
     ['♠ +40','♣ +60','♦ +80','♥ +100'].map(label=>'<b>'+label+'</b>').join('')+'</div>'+
     (details.options?.aceMeld===0?'':'<p class="lesson-aces">'+t('Четыре туза можно объявить перед ходом с туза. Это +200 без смены козыря.','Declare four aces before leading an ace for +200. Trumps stay the same.')+'</p>')
   }
   return p.example?'<ol class="lesson-demo">'+p.example.map((s,k)=>'<li><b aria-hidden="true">'+(k+1)+'</b><span>'+esc(s)+'</span></li>').join('')+'</ol>':''
 }
 function motion(img,on){
   const b=img.parentElement.querySelector('.lesson-motion')
   const label=on?t('Остановить анимацию','Stop animation'):t('Показать анимацию','Play animation')
   b.title=label
   b.setAttribute('aria-label',label)
   b.innerHTML=icon(on?'stop':'play')+(on?t('Остановить','Stop'):t('Смотреть','Play'))
   img.src=asset(img.dataset.clip+(on?'.gif':'.webp'))
   img.dataset.playing=String(on)
 }
 function update(dialog,index){
   dialog.querySelectorAll('.lesson-stack section').forEach((el,j)=>{
     const visible=index===j
     el.setAttribute('aria-hidden',String(!visible))
     el.inert=!visible
     const clip=el.querySelector('[data-clip]')
     if(clip&&clip.dataset.playing!==String(visible&&!reduced.matches))motion(clip,visible&&!reduced.matches)
     if(visible)el.scrollTop=0
   })
 }
 function showScreen(dialog,trigger){
   const clip=trigger.closest('.lesson-film')?.querySelector('img')
   const source=clip||trigger.querySelector('img')
   const viewer=document.createElement('dialog')
   const zoomLabel=t('Нажмите на снимок для увеличения','Tap the picture to zoom in')
   viewer.className='lesson-zoom'
   viewer.setAttribute('aria-label',shotName)
   viewer.innerHTML='<header><strong>'+zoomLabel+'</strong><button class="btn round" autofocus type="button" aria-label="'+
     t('Закрыть','Close')+'">'+icon('close')+'</button></header>'+
     '<div><button type="button" aria-label="'+t('Масштаб','Zoom')+'" aria-pressed="false"></button></div>'
   const zoom=viewer.querySelector('div button')
   zoom.append(source.cloneNode())
   zoom.onclick=()=>{
     const large=zoom.getAttribute('aria-pressed')!=='true'
     zoom.setAttribute('aria-pressed',String(large))
     viewer.querySelector('header strong').textContent=large?t('Нажмите, чтобы уменьшить','Tap to zoom out'):zoomLabel
     const frame=zoom.parentElement
     frame.scrollLeft=(frame.scrollWidth-frame.clientWidth)/2
     frame.scrollTop=(frame.scrollHeight-frame.clientHeight)/2
   }
   viewer.querySelector('header button').onclick=()=>viewer.close()
   viewer.onclose=()=>{viewer.remove();if(dialog.open)trigger.focus({preventScroll:true})}
   dialog.append(viewer)
   viewer.showModal()
 }
 function click(dialog,button){
   if(!button)return
   if(button.dataset.lesson==='photo')showScreen(dialog,button)
   if(button.dataset.lesson==='motion'){
    const img=button.closest('.lesson-film').querySelector('img')
    motion(img,img.dataset.playing!=='true')
   }
   if(button.dataset.rank)explain(button.closest('.lesson-hand'),button)
   if(button.dataset.answer){
    const quiz=button.closest('.lesson-quiz')
    const correct=button.dataset.answer==='21'
    quiz.dataset.correct=String(correct)
    for(const choice of quiz.querySelectorAll('button'))choice.setAttribute('aria-pressed',String(choice===button))
    quiz.querySelector('[role=status]').textContent=correct?t('Верно! Туз 11 + десятка 10 + девятка 0 = 21.','Correct! Ace 11 + ten 10 + nine 0 = 21.'):
     button.dataset.answer==='11'?t('Туз даёт 11. Прибавьте ещё десятку. Девятка стоит 0.','The ace scores 11. Add the ten. The nine is worth 0.'):
      t('Девятка стоит 0. Сложите 11 за туза и 10 за десятку.','The nine scores 0. Add 11 for the ace and 10 for the ten.')
   }
 }
 return {visual,video,practice,click,update,turn}
}
