'use strict'
;(()=>{
// Keep only a few classified events for this tab. Exception messages, stacks,
// URLs, form input and game payloads can all contain private data.
const events=[]
const clock=()=>new Date().toISOString().slice(11,19)
function remember(kind){
 const prev=events.at(-1)
 if(prev?.kind===kind){prev.at=clock();prev.count++;return}
 events.push({kind,at:clock(),count:1})
 if(events.length>3)events.shift()
}
function category(error){
 for(const type of [TypeError,ReferenceError,RangeError,SyntaxError,URIError,DOMException]){
  if(error instanceof type)return type.name
 }
 return 'Error'
}
window.addEventListener('error',e=>{
 if(!(e instanceof ErrorEvent))return
 // Only a bundled script gets a filename. Standalone HTML may have a private name.
 const script=e.filename&&Array.from(document.scripts).find(el=>el.src===e.filename)
 const file=script?.getAttribute?.('src')
 const source=/^(?:games\/)?[a-z-]+\.js$/.test(file)?' '+file:''
 remember(category(e.error)+source+(e.lineno?' L'+e.lineno+(e.colno?'.'+e.colno:''):''))
})
window.addEventListener('unhandledrejection',e=>remember('Promise · '+category(e.reason)))
const engines=['town','match','draughts','story','rpg','cards','flow','route','backgammon','durak','marriage','thousand','eights','rummy','poker','ochko','war','mafia']
function device(native){
 const ua=navigator.userAgent
 const apple=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1)
 const os=apple?'iOS / iPadOS':/Android/.test(ua)?'Android':/Windows/.test(ua)?'Windows':/Macintosh/.test(ua)?'macOS':/Linux/.test(ua)?'Linux':''
 const agent=ua.match(/(?:Edg(?:A|iOS)?|Firefox|FxiOS|CriOS|Chrome|Version)\/\d{1,3}/g)
 const engine=agent?.at(-1)?.replace('Version/','Safari/').replace('/',' ')
 const client=native?(native.isIOS?'iOS / iPadOS':'Android'):os
 const shell=native?'App':location.protocol==='file:'?'HTML':matchMedia('(display-mode: standalone)').matches?'PWA':'Web'
 return [shell,client,engine].filter(Boolean).join(' · ')
}
function diagnosis({version,native,t,screen,mode,seat,game,rule}){
 const doc=document.documentElement
 const scale=doc.style.getPropertyValue('--interface-scale')
 const lines=['Table Circle '+version+' · '+new Date().toISOString().slice(0,19).replace('T',' ')+' UTC',
  device(native),
  t('Окно ','Window ')+doc.clientWidth+' × '+doc.clientHeight+' · '+scale+' · DPR '+Number(devicePixelRatio.toFixed(2)),
  [screen,doc.lang==='ru'?'RU':'EN',doc.dataset.theme==='dark'?t('тёмная тема','dark theme'):t('светлая тема','light theme')].join(' · ')]
 if(mode){
  const gameType=[game,rule].filter(k=>engines.includes(k))
  lines.push([mode,seat,...new Set(gameType)].filter(Boolean).join(' · '))
 }
 if(events.length){
  lines.push(t('Последние ошибки за сеанс (UTC)','Recent errors in this session (UTC)'))
  for(const e of events)lines.push(e.at+' · '+e.kind+(e.count>1?' ×'+e.count:''))
 }else lines.push(t('Ошибок за сеанс не записано','No errors recorded this session'))
 return lines.join('\n')
}

function open(options){
 if(document.getElementById('problem-dialog'))return
 const {t,native,mail,title}=options
 const dialog=document.createElement('dialog')
 dialog.id='problem-dialog'
 dialog.setAttribute('aria-labelledby','problem-title')
 const button=(key,pic,text,css='')=>'<button type="button" class="btn '+css+'" data-report="'+key+'">'+icon(pic)+text+'</button>'
 dialog.innerHTML='<div class="stack problem-body">'+
  '<header><h2 id="problem-title">'+title+'</h2><button type="button" class="btn round" data-report="close" aria-label="'+t('Закрыть','Close')+'" autofocus>'+icon('close')+'</button></header>'+
  '<div class="field"><label for="problem-text">'+t('Что случилось?','What happened?')+'</label>'+
   '<textarea id="problem-text" rows="4" maxlength="1600" aria-describedby="problem-hint" placeholder="'+t('Что вы сделали, чего ожидали и что увидели?','What did you do, what did you expect and what happened instead?')+'"></textarea>'+
   '<small id="problem-hint">'+t('Не указывайте пароли и коды комнат.','Leave out passwords and room codes.')+'</small></div>'+
  '<section class="problem-data"><label><input id="problem-include" type="checkbox" checked>'+t('Приложить диагностику','Include diagnostics')+'</label>'+
   '<details><summary>'+t('Посмотреть данные','View details')+'</summary><pre id="problem-preview"></pre></details></section>'+
  '<div class="problem-delivery"><small>'+t('Почта откроет черновик письма для','Your mail app will open a draft addressed to')+'</small><small>'+mail+'</small></div>'+
  '<div class="problem-actions">'+button('copy','duplicate',t('Скопировать','Copy report'))+button('email','mail',t('Открыть почту','Open email'),'primary')+'</div>'+
  '<div class="problem-result" role="status" id="problem-status"></div><textarea class="problem-manual" hidden readonly aria-label="'+t('Текст отчёта','Report text')+'"></textarea></div>'
 const find=q=>dialog.querySelector(q)
 const description=find('#problem-text'),include=find('#problem-include'),preview=find('#problem-preview')
 const status=find('.problem-result'),manual=find('.problem-manual')
 // Freeze exactly what can be reviewed, even if the room reconnects or a keyboard opens.
 preview.textContent=diagnosis(options)
 const notify=text=>{
  status.textContent=text
  status.scrollIntoView({block:'nearest',behavior:'instant'})
 }
 const reset=()=>{
  status.textContent=''
  manual.hidden=true
  manual.value=''
  find('details').hidden=!include.checked
  description.removeAttribute('aria-invalid')
  description.setAttribute('aria-describedby','problem-hint')
 }
 dialog.addEventListener('input',reset)
 dialog.addEventListener('click',async e=>{
  const action=e.target.closest('button')?.dataset.report
  if(!action)return
  if(action==='close'){dialog.close();return}
  reset()
  const text=description.value.replaceAll('\0','').trim()
  const body=[text,include.checked?preview.textContent:''].filter(Boolean).join('\n\n')
  if(!body){
   description.setAttribute('aria-invalid','true')
   description.setAttribute('aria-describedby','problem-hint problem-status')
   status.textContent=t('Опишите проблему или приложите диагностику.','Describe the issue or include diagnostics.')
   description.focus()
   return
  }
  if(action==='copy'){
   try{
    if(native?.copyReport)native.copyReport(body)
    else await navigator.clipboard.writeText(body)
    notify(t('Отчёт скопирован.','Report copied.'))
   }catch{
    manual.hidden=false
    manual.value=body
    manual.focus()
    manual.select()
    try{if(document.execCommand('copy')){manual.hidden=true;notify(t('Отчёт скопирован.','Report copied.'));return}}catch{}
    status.textContent=t('Скопируйте выделенный текст вручную.','Copy the selected report manually.')
   }
   return
  }
  const subject=t('Круг · Сообщение о проблеме','Table Circle · Problem report')
  notify(t('Если почта не открылась, скопируйте отчёт и отправьте его вручную.','If your mail app didn’t open, copy the report and send it manually.'))
  if(native?.reportProblem){native.reportProblem(subject,body);return}
  // URLSearchParams converts unpaired surrogates and escapes user input. Mail
  // clients expect %20 instead of the form encoding for a space.
  const params=new URLSearchParams({subject,body:body.replaceAll('\n','\r\n')})
  const draft=document.createElement('a')
  draft.rel='noreferrer'
  draft.href='mailto:'+mail+'?'+params.toString().replaceAll('+','%20')
  draft.click()
 })
 dialog.addEventListener('close',()=>dialog.remove(),{once:true})
 document.body.appendChild(dialog)
 dialog.showModal()
}
window.ProblemReport={open,connection(code){
 const known=['expired','away','closed','full','rate','lost','denied','disabled','unavailable','reject','ended','replaced','failed','interrupted','rotateFailed']
 remember('Connection · '+(known.includes(code)?code:'unknown'))
}}
})()
