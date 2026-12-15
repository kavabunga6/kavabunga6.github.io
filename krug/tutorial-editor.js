'use strict'
// Edit an isolated draft. The builder receives one complete change on save.
window.openTutorialEditor=function({t,icon,esc,steps,preview,save}){
 if(document.getElementById('tutorial-editor'))return
 const blank=()=>({title:'',text:''})
 const draft=steps?.length?JSON.parse(JSON.stringify(steps)):[blank()]
 const initial=JSON.stringify(draft)
 const paused=new WeakMap()
 const examples={
   '':t('Без примера','No example'),
   durak:t('Дурак · отбить карту','Durak · defend'),
   draughts:t('Шашки · первый ход','Draughts · first move'),
   backgammon:t('Нарды · ход шашки','Backgammon · move'),
   'thousand-declare':t('Тысяча · марьяж','Thousand · marriage'),
   'thousand-pass':t('Тысяча · прикуп','Thousand · kitty'),
   'thousand-trick':t('Тысяча · взятка','Thousand · trick')
 }
 let index=0
 const dialog=document.createElement('dialog')
 dialog.id='tutorial-editor'
 dialog.setAttribute('aria-labelledby','te-title')
 const $=selector=>dialog.querySelector(selector)
 const button=(key,label,glyph,cls='',attrs='')=>'<button type="button" class="btn '+cls+'" data-te="'+key+'" '+attrs+'>'+icon(glyph)+esc(label)+'</button>'
 const tool=(key,label,glyph,disabled=false,attrs='')=>button(key,'',glyph,'te-icon',
   'aria-label="'+esc(label)+'" title="'+esc(label)+'" '+(disabled?'disabled ':'')+attrs)
 const stepLabel=i=>t('Шаг ','Step ')+(i+1)
 const answerLabel=i=>t('Ответ ','Answer ')+(i+1)
 const stepTitle=i=>draft[i].title.trim()||t('Без названия','Untitled')
 dialog.innerHTML='<header><h2 id="te-title">'+icon('book')+t('Обучение игре','Game tutorial')+'</h2>'+
   tool('close',t('Закрыть','Close'),'close')+'</header>'+
   '<div class="te-body"><nav aria-labelledby="te-steps"><h3 id="te-steps">'+t('Шаги','Steps')+'<small></small></h3>'+
   '<div class="te-list"></div>'+button('add',t('Добавить шаг','Add step'),'plus')+
   '<small class="te-public">'+t('Обучение видят все игроки. Не раскрывайте тайные роли и развязку.','All players see this tutorial. Keep secret roles and endings private.')+'</small></nav>'+
   '<section class="te-content" aria-labelledby="te-current"></section></div>'+
   '<footer><div id="te-error" role="alert"></div><div class="te-actions">'+
   button('preview',t('Просмотр','Preview'),'play','','aria-haspopup="dialog"')+
   button('save',t('Сохранить','Save'),'save','primary','aria-keyshortcuts="Control+s Meta+s"')+'</div></footer>'
 const panel=$('.te-content'),list=$('.te-list'),error=$('#te-error')
 const action=key=>$('[data-te="'+key+'"]')
 const field=(name,label,value,max,rows=0,optional=false)=>{
   const attrs='name="'+name+'" maxlength="'+max+'"'+(optional?'':' required')
   return '<label class="field"><span>'+label+'<small>'+(value||'').length+'/'+max+'</small></span>'+
    (rows?'<textarea '+attrs+' rows="'+rows+'">'+esc(value||'')+'</textarea>':
     '<input '+attrs+' value="'+esc(value||'')+'">')+'</label>'
 }
 function quizFields(q){
   if(!q)return ''
   const answers=q.answers.map((text,i)=>{
     const label=answerLabel(i)
     return '<div class="te-answer"><label><input type="radio" name="correct" value="'+i+'"'+(q.correct===i?' checked':'')+
      ' aria-label="'+label+t(' верный',' is correct')+'"></label>'+
      '<input name="answer" data-index="'+i+'" value="'+esc(text)+'" aria-label="'+label+'" placeholder="'+label+'" required maxlength="60">'+
      tool('remove-answer',t('Удалить ответ ','Remove answer ')+(i+1),'minus',q.answers.length===2,'data-index="'+i+'"')+'</div>'
   }).join('')
   return field('question',t('Вопрос','Question'),q.question,140)+
    '<fieldset><legend>'+t('Отметьте верный ответ','Mark the correct answer')+'</legend>'+answers+
    button('add-answer',t('Добавить ответ','Add answer'),'plus','',q.answers.length>=4?'disabled':'')+'</fieldset>'+
    field('explanation',t('Пояснение к ответу','Answer explanation'),q.explanation,200,2)
 }
 function render(){
   const step=draft[index]
   $('#te-steps small').textContent=draft.length+'/6'
   action('add').disabled=draft.length>=6
   action('preview').disabled=!step
   list.innerHTML=draft.map((s,i)=>'<button type="button" data-te="step" data-index="'+i+'" aria-label="'+esc(stepLabel(i)+' · '+stepTitle(i))+
    '"'+(i===index?' aria-current="step"':'')+'><b>'+(i+1)+'</b><span>'+esc(stepTitle(i))+'</span></button>').join('')
   if(!step){
     panel.innerHTML='<h3 id="te-current">'+t('Шагов пока нет','No steps yet')+'</h3><p>'+
      t('Добавьте шаг или сохраните игру без обучения.','Add a step or save without a tutorial.')+'</p>'
     return
   }
   const options=Object.entries(examples).map(([id,label])=>'<option value="'+id+'"'+(step.example===id?' selected':'')+'>'+label+'</option>').join('')
   panel.innerHTML='<div class="te-tools"><h3 id="te-current" aria-live="polite">'+stepLabel(index)+t(' из ',' of ')+draft.length+'</h3>'+
     tool('earlier',t('Переместить шаг выше','Move step up'),'back',!index)+
     tool('later',t('Переместить шаг ниже','Move step down'),'back',index===draft.length-1)+
     tool('remove',t('Удалить шаг','Delete step'),'trash')+'</div>'+
     field('title',t('Заголовок','Title'),step.title,64)+
     field('text',t('Текст шага','Step text'),step.text,500,3)+
     field('tip',t('Подсказка · необязательно','Tip · optional'),step.tip,180,0,true)+
     '<label class="field">'+t('Анимация хода','Example animation')+'<select name="example">'+options+'</select></label>'+
     '<label class="te-toggle"><input type="checkbox" name="quiz" aria-controls="te-quiz"'+(step.quiz?' checked':'')+'>'+
     t('Задание с выбором ответа','Multiple-choice question')+'</label>'+
     '<div id="te-quiz" class="stack">'+quizFields(step.quiz)+'</div>'
 }
 function select(i,focus){
   index=i
   render()
   panel.scrollTop=0
   const target=focus&&$(focus)
   ;(target&&!target.disabled?target:list.children[i]||action('add')).focus()
 }
 function ask(message,label,accept){
   const confirm=document.createElement('dialog')
   confirm.className='te-confirm'
   confirm.setAttribute('aria-labelledby','te-confirm-title')
   confirm.innerHTML='<form method="dialog" class="stack"><h3 id="te-confirm-title">'+esc(message)+'</h3><div class="te-actions">'+
    '<button class="btn" value="cancel" autofocus>'+t('Отмена','Cancel')+'</button>'+
    '<button class="btn danger" value="yes">'+label+'</button></div></form>'
   confirm.onclose=()=>{
     confirm.remove()
     if(confirm.returnValue==='yes')accept()
   }
   dialog.append(confirm)
   confirm.showModal()
 }
 function exit(){
   const confirm=$('.te-confirm[open]')
   if(confirm)return confirm.close()
   if(initial===JSON.stringify(draft))return dialog.close()
   ask(t('Закрыть без сохранения изменений?','Discard your changes?'),t('Закрыть','Discard'),()=>dialog.close())
 }
 function clearError(){
   error.textContent=''
   const field=$('[aria-invalid]')
   field?.removeAttribute('aria-invalid')
   field?.removeAttribute('aria-describedby')
 }
 function invalid(i,selector,message){
   if(i!==index)select(i)
   const target=$(selector)
   error.textContent=stepLabel(i)+'. '+message
   target.setAttribute('aria-invalid','true')
   target.setAttribute('aria-describedby','te-error')
   target.focus()
   target.scrollIntoView({block:'nearest'})
   return false
 }
 function validate(){
   for(const [i,s] of draft.entries()){
     const q=s.quiz
     const check=(name,value,selector='[name="'+name+'"]')=>{
       if(name!=='tip'&&!value?.trim())return invalid(i,selector,t('Заполните поле.','Fill in this field.'))
       if(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(value))return invalid(i,selector,t('Удалите управляющие символы.','Remove control characters.'))
       return true
     }
     for(const name of ['title','text','tip'])if(!check(name,s[name]))return false
     if(!q)continue
     if(!check('question',q.question))return false
     const seen=new Set()
     for(const [j,text] of q.answers.entries()){
       const key=text.trim().toLowerCase()
       const selector='[name="answer"][data-index="'+j+'"]'
       if(!check('answer',text,selector))return false
       if(seen.has(key))return invalid(i,selector,t('Ответы должны отличаться.','Answers must be different.'))
       seen.add(key)
     }
     if(q.correct<0)return invalid(i,'[name="correct"]',t('Отметьте верный ответ.','Mark the correct answer.'))
     if(!check('explanation',q.explanation))return false
   }
   return true
 }
 function commit(view){
   if(!validate())return
   const result=draft.map(s=>{
     const step={title:s.title.trim(),text:s.text.trim()}
     if(s.tip?.trim())step.tip=s.tip.trim()
     if(s.example)step.example=s.example
     const q=s.quiz
     if(q)step.quiz={question:q.question.trim(),answers:q.answers.map(a=>a.trim()),correct:q.correct,explanation:q.explanation.trim()}
     return step
   })
   if(result.length&&!GameGuide.validTutorial(result)){
     error.textContent=t('Проверьте длину полей и удалите управляющие символы.','Check field lengths and remove control characters.')
     return
   }
   try{
     if(view)return preview(result,action('preview'))
     if(save(result.length?result:undefined)!==false)return dialog.close()
   }catch(err){
     console.error(err)
   }
   error.textContent=view?t('Не удалось открыть просмотр.','Could not open the preview.'):
    t('Не удалось сохранить обучение. Изменения остались в редакторе.','Could not save the tutorial. Your changes are still in the editor.')
 }
 dialog.oninput=event=>{
   const el=event.target,step=draft[index]
   clearError()
   const count=el.closest('.field')?.querySelector('small')
   if(count)count.textContent=el.value.length+'/'+el.maxLength
   if(el.name==='quiz'){
     if(el.checked)step.quiz=paused.get(step)||{question:'',answers:['',''],correct:-1,explanation:''}
     else{paused.set(step,step.quiz);delete step.quiz}
     $('#te-quiz').innerHTML=quizFields(step.quiz)
     if(el.checked)$('[name=question]').focus()
   }else if(el.name==='answer')step.quiz.answers[el.dataset.index]=el.value
   else if(el.name==='correct')step.quiz.correct=Number(el.value)
   else if(el.name==='question'||el.name==='explanation')step.quiz[el.name]=el.value
   else if(el.name){
     step[el.name]=el.value
     if(el.name==='title'){
       list.children[index].querySelector('span').textContent=stepTitle(index)
       list.children[index].setAttribute('aria-label',stepLabel(index)+' · '+stepTitle(index))
     }
   }
 }
 dialog.onclick=event=>{
   const control=event.target.closest('[data-te]')
   if(!control||control.disabled)return
   clearError()
   const key=control.dataset.te,step=draft[index],n=Number(control.dataset.index)
   if(key==='close')return exit()
   if(key==='preview'||key==='save')return commit(key==='preview')
   if(key==='step')return select(n)
   if(key==='add'&&draft.length<6){
     draft.push(blank())
     return select(draft.length-1,'[name=title]')
   }
   if(key==='earlier'||key==='later'){
     const next=index+(key==='earlier'?-1:1)
     draft.splice(index,1)
     draft.splice(next,0,step)
     return select(next,'[data-te="'+key+'"]')
   }
   if(key==='remove'){
     const remove=()=>{
       draft.splice(index,1)
       select(Math.max(0,Math.min(index,draft.length-1)))
     }
     if(!step.title&&!step.text&&!step.tip&&!step.example&&!step.quiz)return remove()
     return ask(t('Удалить шаг ','Delete step ')+(index+1)+'?',t('Удалить','Delete'),remove)
   }
   const q=step.quiz
   if(key==='add-answer'&&q.answers.length<4)q.answers.push('')
   else if(key==='remove-answer'&&q.answers.length>2){
     q.answers.splice(n,1)
     if(q.correct===n)q.correct=-1
     else if(q.correct>n)q.correct--
   }else return
   $('#te-quiz').innerHTML=quizFields(q)
   const target=key==='add-answer'?q.answers.length-1:Math.min(n,q.answers.length-1)
   $('[name=answer][data-index="'+target+'"]').focus()
 }
 dialog.onkeydown=event=>{
   if(event.target.closest('dialog')!==dialog)return
   if((event.ctrlKey||event.metaKey)&&event.key.toLowerCase()==='s'){
     event.preventDefault()
     return action('save').click()
   }
   if(!list.contains(event.target))return
   const next={Home:0,End:draft.length-1,ArrowLeft:index-1,ArrowUp:index-1,ArrowRight:index+1,ArrowDown:index+1}[event.key]
   if(next===undefined)return
   event.preventDefault()
   if(draft[next])list.children[next].click()
 }
 dialog.oncancel=event=>{event.preventDefault();exit()}
 dialog.onclose=()=>dialog.remove()
 render()
 list.children[0].autofocus=true
 document.body.append(dialog)
 dialog.showModal()
 return dialog
}
