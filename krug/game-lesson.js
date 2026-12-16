'use strict'
// A local, per-game introduction. Its content must be as public as the lobby
// guide. In particular, never put a role or a card behind a tutorial step.
window.createGameLesson=function({t,icon,esc,read,store,resume,onOpen,onClose}){
 let active=null
 const seen=new Set()
 const enabled=()=>read('autoTutorial')!==false
 const setting=()=>{
   const title=t('Обучение при первом входе','First-time tutorials')
   return '<label class="pt-pref"><span><strong>'+title+'</strong><small>'+
     t('Разберите первые ходы на примерах. Повторить урок можно в правилах игры.','Learn the first moves with examples. Replay it from the rules at any time.')+
     '</small></span><input type="checkbox" role="switch" aria-label="'+title+'" data-auto-tutorial '+(enabled()?'checked':'')+'></label>'
 }
 function finish(remember=!active?.preview,restoreFocus=true){
   if(!active)return
   const {dialog,key,returnTo,preview}=active
   active=null
   // Skipping an automatic lesson dismisses it. A preview only counts on Done.
   if(key&&remember){
     seen.add(key)
     const keys=read('lessons')
     store('lessons',[key,...(Array.isArray(keys)?keys:[]).filter(k=>typeof k==='string'&&k!==key)].slice(0,256))
   }
   dialog.querySelector('.lesson-zoom[open]')?.close()
   dialog.close()
   dialog.remove()
   if(restoreFocus){
     const target=returnTo?.isConnected?returnTo:document.querySelector('[data-go="gameGuide"]')
     target?.focus({preventScroll:true})
   }
   onClose?.()
   if(!preview)resume()
 }
 function back(){
   if(!active)return false
   const zoom=active.dialog.querySelector('.lesson-zoom[open]')
   if(zoom)zoom.close()
   else active.previous()
   return true
 }
 function open(context,returnTo){
   if(!context||active)return
   const {g,details,title,key,session,preview}=context
   const visuals=createLessonVisuals(context,t,esc,icon)
   const authored=Array.isArray(details.tutorial)&&GameGuide.validTutorial(details.tutorial)
   const pages=authored?details.tutorial:LessonContent.pages(g,details,t,context.plainTitle,read('prefs')?.autoMeld===true).slice(0,6)
   if(!pages.length)return
   if(!authored)LessonPractice.prepare(context,pages,t)
   const tasks=LessonPractice.renderer(t,esc,icon)
   function renderStep(p,i){
     const visual=authored?visuals.video(p.example):visuals.visual(p,i)
     const task=authored?p.quiz:p.exercise
     const practice=task?visuals.turn+(authored?tasks.quiz(p,i):tasks.render(p,i)):authored?'':visuals.practice(p,i)
     const tip=!task&&p.tip?'<div class="lesson-tip">'+icon(authored?'info':p.icon)+'<div>'+GameGuide.paragraphs(p.tip,esc,115)+'</div></div>':''
     return '<section tabindex="0"><h2>'+esc(p.title)+'</h2>'+visual+
       '<div class="lesson-copy">'+GameGuide.paragraphs(p.text,esc,115)+'</div>'+practice+tip+
       (context.practice&&!preview&&i===pages.length-1?'<button type="button" class="btn" data-lesson="try">'+icon('play')+t('Попробовать за столом','Practice at the table')+'</button>':'')+'</section>'
   }
   let index=0
   const dialog=document.createElement('dialog')
   dialog.id='game-lesson'
   dialog.setAttribute('aria-labelledby','lesson-game')
   const button=(act,body,style='')=>'<button type="button" class="btn '+style+'" data-lesson="'+act+'">'+body+'</button>'
   const more=t('Далее','Next')+icon('arrow'),done=(preview?t('Готово','Done'):t('К игре','Play'))+icon('check')
   dialog.innerHTML='<header><strong id="lesson-game">'+title+'</strong>'+
     '<button type="button" class="btn round" data-lesson="close" aria-label="'+t('Закрыть','Close')+'">'+icon('close')+'</button></header>'+
     '<div class="lesson-body">'+
     '<div class="lesson-track"><b></b><div aria-hidden="true">'+pages.map(()=>'<i></i>').join('')+'</div></div>'+
     '<div class="lesson-stack" aria-live="polite" aria-atomic="true">'+
      pages.map(renderStep).join('')+
     '</div></div><footer>'+button('skip',t('Пропустить','Skip'))+button('prev',icon('back')+t('Назад','Back'))+button('next','','primary')+'</footer>'
   const gameHeading=dialog.querySelector('#lesson-game')
   if(gameHeading.textContent.length>24){
     gameHeading.classList.add('long-name')
     const parts=gameHeading.textContent.split(' · ')
     if(parts.length===2){
       const series=document.createElement('span')
       series.textContent=parts[0]
       gameHeading.replaceChildren(series,parts[1])
     }
   }
   const find=k=>dialog.querySelector('[data-lesson='+k+']')
   function step(i){
     index=Math.max(0,Math.min(pages.length-1,i))
     dialog.querySelector('.lesson-track b').textContent=t('Шаг ','Step ')+(index+1)+t(' из ',' of ')+pages.length
     dialog.querySelectorAll('.lesson-track i').forEach((el,j)=>el.classList.toggle('filled',j<=index))
     visuals.update(dialog,index)
     find('skip').hidden=index!==0||pages.length===1
     find('prev').hidden=index===0
     find('next').innerHTML=index===pages.length-1?done:more
     if(dialog.open&&(index===0||document.activeElement?.closest('[inert]')||!dialog.contains(document.activeElement)))find('next').focus({preventScroll:true})
   }
   dialog.addEventListener('click',e=>{
     const target=e.target.closest('button')
     const action=target?.dataset.lesson
     if(action==='skip'||action==='close')finish()
     else if(action==='try'&&context.practice){context.practice();finish(true,false)}
     else if(action==='next'&&index===pages.length-1)finish(true)
     else if(action==='next'||action==='prev')step(index+(action==='next'?1:-1))
     else if(target?.closest('.lp-exercise'))LessonPractice.click(target,pages)
     else visuals.click(dialog,target)
   })
   dialog.addEventListener('keydown',e=>{
     if(e.target.closest('.lesson-zoom'))return
     if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
       e.preventDefault()
       step(index+(e.key==='ArrowRight'?1:-1))
     }
   })
   dialog.addEventListener('cancel',e=>{if(e.target===dialog){e.preventDefault();back()}})
   dialog.addEventListener('close',()=>{if(active?.dialog===dialog)finish()})
   active={dialog,key,returnTo,session,preview,previous:()=>index>0?step(index-1):finish()}
   step(0)
   find('next').autofocus=true
   document.body.append(dialog)
   dialog.showModal()
   onOpen?.()
 }
 function sync(context){
   if(active?.preview&&!context&&active.returnTo?.closest('dialog[open]'))return
   if(active&&(!context||active.key!==context.key||active.session!==context.session))finish(false,false)
   if(!context||active||!enabled()||seen.has(context.key))return
   const keys=read('lessons')
   if(Array.isArray(keys)&&keys.includes(context.key))return
   if(!document.querySelector('dialog[open]'))open(context)
 }
 return {open,finish,back,sync,setting,visible:()=>!!active}
}
