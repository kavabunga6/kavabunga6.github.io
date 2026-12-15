'use strict'
// A tutorial never sends game actions. Positions and alternatives come from
// authored examples, independently of the current player's hand and role.
window.LessonPractice=(()=>{
 function prepare({g,details={},plainTitle:title=''},pages,t){
   const kind=details.table||details.example||g
   if(kind==='thousand')return
   const named=(ru,en)=>title===ru||title===en
   const args={t,title,pages,named,details,kind,o:details.options||{}}
   for(const make of [lessonCards,lessonBoards,lessonAdventures]){
     const exercises=make(args)
     if(!exercises?.length)continue
     for(const ex of exercises){
       if(kind==='backgammon')ex.scene.points=true
       pages[ex.step-1].exercise=ex
     }
     return
   }
 }

 function renderer(t,esc,icon){
   const text=value=>esc(String(value))
   function card(code){
     if(code==='back')return '<span class="lp-back" role="img" aria-label="'+t('Закрытая карта','Face-down card')+'">'+icon('spark')+'</span>'
     const rank=code.slice(0,-1),suit='CDSH'.indexOf(code.at(-1))
     const name=rank+'♣♦♠♥'[suit]
     return '<span class="lesson-card" role="img" aria-label="'+name+'">'+PlaySurface.face(rank,suit)+'</span>'
   }
   function dice(value){
     return '<span class="lp-die"><svg viewBox="0 0 64 66" aria-hidden="true"><path fill="#d9cdff" d="M32 1 61 17v32L32 65 3 49V17Z"/>'+
      '<path fill="#7355d6" d="M32 3 59 18v30L32 63 5 48V18Z"/><path fill="#a38bf7" d="M32 3 59 18l-10 3H15L5 18Z"/>'+
      '<path fill="#4a3294" d="M5 18 15 21 32 63 5 48ZM59 18 49 21 32 63 59 48Z"/>'+
      '<path fill="#3c287d" stroke="#cec0ff" stroke-width="1.5" d="M14 19 32 4 50 19 55 44 32 55 9 44Z"/></svg><b>'+text(value)+'</b></span>'
   }
   function strip(type,values){
     const props=values.map((v,i)=>{
       let content
       switch(type){
        case 'cards':content=card(v);break
        case 'coins':content='<span class="lp-coin"></span><b>'+text(v)+'</b>';break
        case 'clues':content=icon(['book','search','flag'][i%3])+'<b>'+text(v)+'</b>';break
        case 'dice':content=/^(?:\d{1,2}|\?)$/.test(v)?dice(v):'<b>'+text(v)+'</b>';break
        case 'people':content=PlaySurface.avatar({avatar:[1,3,2,0][i%4]})+'<b>'+text(v)+'</b>';break
       }
       return '<div class="lp-item" data-piece="'+text(v)+'">'+content+'</div>'
     }).join('')
     return '<div class="lp-strip" style="--items:'+values.length+'">'+props+'</div>'
   }
   function route(values,at,pointsOnly){
     if(pointsOnly)return '<div class="lp-points">'+values.map((v,i)=>'<div class="lp-tile"><b>'+text(v)+'</b>'+
       (i===at?'<span class="lp-pawn"></span>':'')+'</div>').join('')+'</div>'
     const points=values.map((v,i)=>[100*(i+.5)/values.length,[62,40,52,66,42,37,60][i%7]])
     const coords=points.map(([x,y])=>x+','+y).join(' ')
     return '<div class="lp-trail"><svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">'+
       '<polyline points="'+coords+'" fill="none" stroke="#ffd68a" stroke-linecap="round" stroke-linejoin="round" stroke-width="4" stroke-dasharray="2 7" vector-effect="non-scaling-stroke"/></svg>'+
       points.map(([x,y],i)=>'<span class="lp-tile" style="left:'+x+'%;top:'+y+'%">'+text(values[i])+
        (at===i?'<span class="lp-pawn">'+PlaySurface.avatar({avatar:1})+'</span>':'')+'</span>').join('')+'</div>'
   }
   function board(scene,values){
     const files='abcdefgh'
     const points=scene.before.concat(scene.after).map(v=>[files.indexOf(v[1]),+v[2]])
     const range=(i,min,max)=>{
       const coords=points.map(p=>p[i])
       const low=Math.min(...coords),high=Math.max(...coords)
       const count=Math.max(4,high-low+1)
       return [Math.max(min,Math.min(low-Math.floor((count-high+low-1)/2),max-count+1)),count]
     }
     const [x,w]=range(0,0,7),[y,h]=range(1,1,8)
     let html=''
     for(let j=y+h-1;j>=y;j--)for(let i=x;i<x+w;i++){
       const coord=files[i]+j,token=values.find(v=>v.slice(1)===coord)
       html+='<div class="lp-cell'+((i+j)%2?' playable':'')+'">'+
        (i===x?'<small>'+j+'</small>':'')+(j===y?'<small data-file>'+files[i]+'</small>':'')+
        (token?'<span class="lp-checker '+(token[0].toLowerCase()==='w'?'white':'black')+'" data-piece="'+coord+'">'+
         (token[0]===token[0].toUpperCase()?icon('crown'):'')+'</span>':'')+'</div>'
     }
     return '<div class="lp-board" style="--columns:'+w+';--rows:'+h+'">'+html+'</div>'
   }
   function frame(scene,done){
     const values=done?scene.after:scene.before
     const art=scene.type==='route'?route(values,done?scene.to:scene.from,scene.points):
       scene.type==='draughts'?board(scene,values):strip(scene.type,values)
     return '<div class="lp-frame" aria-hidden="'+done+'">'+art+'</div>'
   }
   function render(page,index){
     const {question,choices,scene}=page.exercise
     const labels=choices.map(c=>c.label)
     const cards=choices.every(c=>c.card)
     const inHand=cards&&scene.before.length===choices.length&&choices.every((c,i)=>c.card===scene.before[i])
     const columns=cards?choices.length:choices.length===4?2:choices.length
     const longest=Math.max(...labels.map(s=>s.length))
     const long=!cards&&(columns===3&&longest>11||longest>18)
     const options=choices.map((choice,j)=>'<button type="button" class="btn lp-choice" aria-pressed="false" data-option="'+j+'"'+
       (cards?' data-piece="'+choice.card+'" aria-label="'+esc(choice.label)+'">'+card(choice.card):'>'+esc(choice.label))+'</button>').join('')
     const controls='<div class="lp-options'+(cards?' with-cards':long?' with-text':'')+'" style="--columns:'+columns+'">'+options+'</div>'
     const prompt='<strong class="lp-question" id="lp-question-'+index+'">'+esc(question)+'</strong>'
     const start=inHand?'<div class="lp-frame" aria-hidden="false">'+controls+'</div>':frame(scene,false)
     const feedback=[page.tip,...choices.map(c=>c.reply)].map((s,i)=>{
       const mark=!i?page.icon:choices[i-1].correct?'check':'close'
       return '<div class="lesson-tip" aria-hidden="'+!!i+'">'+icon(mark)+'<div>'+GameGuide.paragraphs(s,esc,110)+'</div></div>'
     }).join('')
     const again=t('Попробовать ещё раз','Try again')
     return '<div class="lp-exercise" role="group" aria-labelledby="lp-question-'+index+'" data-task="'+index+'" data-state="ready" data-kind="'+scene.type+'">'+
       (inHand?prompt:'')+'<div class="lp-scene"><div class="lp-caption"><div><strong>'+esc(scene.caption)+'</strong><strong aria-hidden="true">'+esc(scene.result)+'</strong></div>'+
        '<button type="button" class="lp-again" title="'+again+'" aria-label="'+again+'" disabled>'+icon('undo')+'</button></div>'+
       '<div class="lp-stage">'+start+frame(scene,true)+'</div></div>'+
       (inHand?'':prompt+controls)+
       '<div class="lp-feedback" role="status" aria-atomic="true">'+feedback+'</div></div>'
   }
   return {render}
 }

 // Motion shows the actual transition between positions and can be replayed.
 // Both states take up the same space, including after a font or viewport change.
 const reduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches
 function animate(el,frames,duration=540,delay=0){
   el?.animate?.(frames,{duration,delay,fill:'backwards',easing:'cubic-bezier(.22,.74,.24,1)'})
 }
 function travel(el,origin,duration=600){
   const end=el.getBoundingClientRect()
   const x=origin.x+origin.width/2-end.x-end.width/2,y=origin.y+origin.height/2-end.y-end.height/2
   animate(el,[{translate:x+'px '+y+'px',scale:.94},{translate:x*.55+'px '+(y*.55-12)+'px',scale:1.07},{translate:'0px 0px',scale:1}],duration)
 }
 function transition(stage,before,after,source,scene){
   const type=scene.type
   const items=[...after.querySelectorAll('.lp-item')]
   if(type==='route'){
     const cells=[...before.querySelectorAll('.lp-tile')],target=after.querySelector('.lp-pawn')
     const to=cells[scene.to].getBoundingClientRect()
     const steps=Math.abs(scene.from-scene.to),dir=Math.sign(scene.to-scene.from)
     const frames=[]
     for(let i=0;i<=steps;i++){
       const a=cells[scene.from+i*dir].getBoundingClientRect()
       const x=a.x-to.x,y=a.y-to.y
       frames.push({translate:x+'px '+y+'px'})
       if(i<steps){
         const b=cells[scene.from+(i+1)*dir].getBoundingClientRect()
         frames.push({translate:(x+b.x-to.x)/2+'px '+((y+b.y-to.y)/2-12)+'px'})
       }
     }
     target?.animate?.(frames,{duration:Math.max(500,steps*310),easing:'ease-in-out'})
   }else if(type==='draughts'){
     const get=(frame,s)=>frame.querySelector('[data-piece="'+s.slice(1)+'"]')
     const from=get(before,scene.before[0]),to=get(after,scene.after[0])
     if(from&&to)travel(to,from.getBoundingClientRect(),690)
     for(const cell of scene.before.slice(1)){
       if(get(after,cell))continue
       const disk=get(before,cell)
       if(!disk)continue
       const ghost=disk.cloneNode(true)
       ghost.classList.add('lp-ghost')
       const at=disk.getBoundingClientRect(),rect=stage.getBoundingClientRect()
       Object.assign(ghost.style,{left:at.x-rect.x+'px',top:at.y-rect.y+'px',width:at.width+'px',height:at.height+'px'})
       stage.append(ghost)
       const anim=ghost.animate([{opacity:1,scale:1},{opacity:0,scale:.4}],{duration:380,delay:260,fill:'forwards'})
       anim.oncancel=anim.onfinish=()=>ghost.remove()
     }
   }else{
     const previous=[...before.querySelectorAll('[data-piece]')]
     items.forEach((item,i)=>{
       const origin=previous.find(el=>el.dataset.piece===item.dataset.piece)
       if(type==='cards'&&origin&&origin.dataset.piece!=='back'){
         travel(item,origin.getBoundingClientRect())
       }else if(type==='cards'&&source.dataset.piece===item.dataset.piece){
         travel(item,source.getBoundingClientRect(),680)
       }else if(type==='people'){
         animate(item.querySelector('svg'),[{scale:1},{scale:1.13,rotate:'-6deg'},{scale:1}],490,110*i)
         animate(item.querySelector('b'),[{opacity:0,translate:'0 10px'},{opacity:1,translate:'0 0'}],440,130*i)
       }else if(type==='coins'||type==='dice'){
         animate(item,[{opacity:0,translate:'-18px -19px',rotate:type==='dice'?'-85deg':'0deg'},{opacity:1,translate:'0 3px'},{translate:'0 0'}],620,180*i)
         if(type==='coins')animate(item.querySelector('.lp-coin'),[{transform:'rotateY(-240deg)'},{transform:'rotateY(0deg)'}],660,180*i)
       }else{
         animate(item,[{opacity:0,transform:'perspective(380px) rotateY(-100deg) translateY(8px)'},{opacity:1,transform:'perspective(380px) rotateY(0deg) translateY(0)'}],650,130*i)
       }
     })
   }
 }
 function click(button,pages){
   const root=button.closest('.lp-exercise')
   if(!root)return
   const reset=button.classList.contains('lp-again')
   const index=reset?-1:Number(button.dataset.option)
   const {choices,scene}=pages[Number(root.dataset.task)].exercise
   const solved=!!choices[index]?.correct
   const state=reset?'ready':solved?'solved':'retry'
   const stage=root.querySelector('.lp-stage'),[before,after]=stage.querySelectorAll('.lp-frame')
   for(const el of stage.getAnimations?.({subtree:true})||[])el.cancel()
   stage.querySelectorAll('.lp-ghost').forEach(el=>el.remove())
   root.dataset.state=state
   const again=root.querySelector('.lp-again')
   const options=root.querySelectorAll('.lp-choice')
   const previous=root.querySelector('[aria-pressed=true]')
   options.forEach((el,i)=>el.setAttribute('aria-pressed',String(i===index)))
   root.querySelectorAll('.lp-caption strong,.lp-frame').forEach((el,i)=>el.setAttribute('aria-hidden',String(i%2!==Number(solved))))
   root.querySelectorAll('.lp-feedback .lesson-tip').forEach((el,i)=>el.setAttribute('aria-hidden',String(i!==index+1)))
   if(reset)(previous||options[0]).focus({preventScroll:true})
   again.disabled=reset
   if(solved&&before.contains(button))again.focus({preventScroll:true})
   if(!reduced()&&typeof stage.animate==='function'){
     if(solved)transition(stage,before,after,button,scene)
     else if(!reset)animate(button,[{translate:'-3px'},{translate:'4px'},{translate:'-2px'},{translate:'0'}],320)
   }
   // On very small screens keep both the illustrated move and its explanation in view.
   const section=root.closest('section')
   const box=section.getBoundingClientRect(),area=root.getBoundingClientRect()
   if(!reset&&area.bottom>box.bottom) section.scrollBy({top:Math.min(area.bottom-box.bottom+6,Math.max(0,area.top-box.top)),behavior:'instant'})
 }
 return {prepare,renderer,click}
})()
