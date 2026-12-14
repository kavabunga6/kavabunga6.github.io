'use strict'
;(()=>{
// The builder and the browser agree on the exact manifest format. A catalog
// contains data, never a URL to execute or an arbitrary path to fetch.
const maxIndex=65536,maxGame=2097152,maxSources=12
const kinds=['flow','route','town','cards','rpg','story','match']
const plain=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const keys=(obj,allowed)=>plain(obj)&&Object.keys(obj).every(k=>allowed.includes(k))
const text=(s,n)=>typeof s==='string'&&!!s.trim()&&s.length<=n&&!/[<>\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(s)
const id=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s)
const metaKeys=['id','authorId','author','revision']
const validMeta=m=>plain(m)&&id(m.id)&&id(m.authorId)&&text(m.author,24)&&Number.isSafeInteger(m.revision)&&m.revision>0
const fields=[...metaKeys,'game','title','sha256','bytes']
function validIndex(d){
 return keys(d,['format','version','title','games'])&&d.format==='krug-catalog'&&d.version===1&&text(d.title,72)&&
  Array.isArray(d.games)&&d.games.length>0&&d.games.length<=50&&
  d.games.every(g=>keys(g,fields)&&validMeta(g)&&text(g.title,100)&&kinds.includes(g.game)&&
   typeof g.sha256==='string'&&/^[a-f0-9]{64}$/.test(g.sha256)&&Number.isInteger(g.bytes)&&g.bytes>0&&g.bytes<=maxGame)&&
  new Set(d.games.map(g=>g.id)).size===d.games.length
}
function validGame(pack){
 let count=0
 function safe(obj,depth){
  if(++count>100000||depth>48)return false
  if(typeof obj==='string')return !/<[!?\/a-z]/i.test(obj)
  if(typeof obj==='number')return Number.isFinite(obj)
  if(!obj||typeof obj!=='object')return true
  return Object.keys(obj).every(k=>!['__proto__','prototype','constructor','toJSON'].includes(k)&&!/[<>]/.test(k)&&safe(obj[k],depth+1))
 }
 // Do not package a room, a player profile or a saved session as a game.
 if(!plain(pack)||['players','party','state','token','ticket','profile','password','roomCode','saves','auth'].some(k=>Object.hasOwn(pack,k)))return false
 return keys(pack.meta,metaKeys)&&validMeta(pack.meta)&&kinds.includes(pack.game)&&
  text(pack.title,100)&&safe(pack,0)
}
if(typeof module!=='undefined'&&module.exports){
 module.exports={maxIndex,maxGame,validIndex,validGame}
 return
}

function indexUrl(raw){
 if(typeof raw!=='string'||raw.length>1024||!/^https?:\/\//i.test(raw.trim())||/[?#\\\x00-\x1f]/.test(raw))return ''
 try{
  const url=new URL(raw.trim())
  const local=['localhost','127.0.0.1','[::1]'].includes(url.hostname)
  if(url.username||url.password||url.protocol!=='https:'&&!(url.protocol==='http:'&&local))return ''
  if(url.pathname.endsWith('/'))url.pathname+='index.json'
  return url.pathname.endsWith('/index.json')&&url.href.length<=1024?url.href:''
 }catch{return ''}
}
function reject(code){throw new Error(code)}
async function digest(bytes){
 if(!globalThis.crypto?.subtle)reject('secure')
 const sha=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(sha),n=>n.toString(16).padStart(2,'0')).join('')
}
// Bound actual decompressed bytes, even without Content-Length. Do not follow
// redirects, forward room cookies, expose invitation URLs, or execute scripts.
async function download(url,limit,controller){
 const timer=setTimeout(()=>controller.abort(),20000)
 try{
  const res=await fetch(url,{signal:controller.signal,credentials:'omit',referrerPolicy:'no-referrer',
    redirect:'error',cache:'no-store',mode:'cors',headers:{Accept:'application/json'}})
  if(!res.ok||!res.body)reject('network')
  if(Number(res.headers.get('Content-Length'))>limit)reject('size')
  const reader=res.body.getReader(),data=new Uint8Array(limit)
  let length=0
  while(true){
   const {done,value}=await reader.read()
   if(done)break
   if(length+value.length>limit)reject('size')
   data.set(value,length)
   length+=value.length
  }
  return data.subarray(0,length)
 }finally{clearTimeout(timer);controller.abort()}
}
function decode(data){
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data))}catch{reject('invalid')}
}

window.createSources=function({t,esc,icon,read,store,packs,install,validate}){
 const key='catalogSources'
 function open(){
  if(document.getElementById('sources-dialog'))return
  const saved=read(key,[])
  let entries=Array.isArray(saved)?saved.filter(s=>s&&s.url===indexUrl(s.url)&&s.url&&validIndex(s.data)).slice(0,maxSources):[]
  const dialog=document.createElement('dialog')
  dialog.id='sources-dialog'
  dialog.setAttribute('aria-labelledby','src-title')
  const close=t('Закрыть','Close')
  dialog.innerHTML='<header><h2 id="src-title">'+t('Мои источники','My sources')+'</h2>'+
   '<button type="button" class="btn round" aria-label="'+close+'" data-src="close">'+icon('close')+'</button></header>'+
   '<div class="src-body stack"></div><div class="src-status" role="status" hidden></div>'
  const el=q=>dialog.querySelector(q),body=el('.src-body'),status=el('.src-status')
  const button=(act,txt,pic,css='')=>'<button type="button" class="btn '+css+'" data-src="'+act+'">'+(pic?icon(pic):'')+txt+'</button>'
  const confirm=(name,label,pic,css='primary')=>'<div class="src-actions">'+button('cancel',t('Отмена','Cancel'))+button(name,label,pic,css)+'</div>'
  const edition=g=>t('Версия ','Version ')+g.revision
  const errors={
   address:t('Нужна публичная HTTPS-ссылка на index.json без пароля и параметров.','Use a public HTTPS link to index.json without credentials or URL parameters.'),
   network:t('Источник недоступен. Проверьте ссылку, подключение и разрешение CORS на сайте.','Source unavailable. Check your connection, the URL and the site’s CORS settings.'),
   invalid:t('Неверный формат каталога или игры.','Invalid catalog or game format.'),
   changed:t('Файл игры не совпадает с каталогом. Проверьте обновления.','The game file does not match the catalog. Check for updates.'),
   size:t('Файл превышает допустимый размер.','File exceeds the size limit.'),
   secure:t('Для проверки игры откройте приложение через HTTPS или на localhost.','Open the app over HTTPS or localhost to verify games.'),
   full:t('Можно подключить до 12 источников.','You can add up to 12 sources.'),
   older:t('В источнике найдена более старая версия или изменён файл той же версии. Мы сохранили прежний список.','An older version or changed file with the same version was found. Your current list is unchanged.'),
   conflict:t('Эта игра уже менялась на устройстве или получена из другого источника. Локальная копия сохранена.','This game was edited locally or came from a different source. Your copy was kept.'),
   stale:t('Библиотека изменилась в другой вкладке. Перезагрузите страницу и повторите попытку.','Your library changed in another tab. Reload and try again.'),
   storage:t('Не удалось сохранить данные. Проверьте свободное место.','Could not save your data. Check free space.'),
   install:t('Не удалось установить игру. Проверьте место в библиотеке.','Installation failed. Check free space in your library.')
  }
  let pending=null,busy=false,previous=null,query=''
  function notice(msg='',failed=false){
   status.textContent=msg
   status.hidden=!msg
   status.classList.toggle('src-failed',failed)
  }
  function save(list){
   if(!store(key,list))reject('storage')
   entries=list
  }
  function local(game){
   return packs().find(p=>p?.meta?.id===game.id)
  }
  function state(source,g){
   const p=local(g)
   if(!p)return 'new'
   if(p.meta.authorId!==g.authorId||p.game!==g.game)return 'conflict'
   if(p.meta.revision>=g.revision)return 'installed'
   const pin=source.installed?.[g.id]
   return pin&&pin.revision===p.meta.revision&&pin.authorId===g.authorId?'update':'conflict'
  }
  const installTitle=update=>update?t('Обновить','Update'):t('Установить','Install')
  function gameRow(source,g,a,b){
   const kind=state(source,g)
   const action=kind==='installed'?'<span class="src-ok">'+icon('check')+t('В библиотеке','Installed')+'</span>':
      kind==='conflict'?'<small>'+t('Своя копия','Local copy')+'</small>':
      button('game:'+a+':'+b,installTitle(kind==='update'),'down',kind==='update'?'primary':'')
   return '<div class="src-game"><div><strong>'+esc(g.title)+'</strong><small>'+esc(g.author)+' · '+edition(g)+'</small></div>'+action+'</div>'
  }
  function sourceCard(s,i){
   const when=new Date(s.checked)
   const date=Number.isFinite(when.getTime())?when.toLocaleString(t('ru-RU','en-GB'),{dateStyle:'short',timeStyle:'short'}):''
   return '<section class="src-card"><div class="src-label">'+icon('globe')+'<h3>'+esc(s.data.title)+'</h3></div>'+
     '<small>'+esc(s.url)+'</small><small>'+t('Проверено ','Checked ')+esc(date)+'</small>'+
     '<div class="src-actions">'+button('refresh:'+i,t('Проверить обновления','Check for updates'),'clock')+
     button('remove:'+i,t('Отключить','Remove'),'trash')+'</div>'+
     s.data.games.map((g,j)=>gameRow(s,g,i,j)).join('')+'</section>'
  }
  function list(focus){
   notice()
   body.innerHTML='<form class="src-form stack compact" novalidate><label for="src-url">'+t('Ссылка на каталог','Catalog URL')+'</label>'+
    '<div class="src-join"><input type="url" id="src-url" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="1024" placeholder="https://example.org/" aria-describedby="src-hint" value="'+esc(query)+'">'+
    '<button class="btn primary" type="submit">'+icon('plus')+t('Подключить','Add source')+'</button></div>'+
    '<small id="src-hint">'+t('Подключайте только знакомые сайты. Установленные игры доступны без интернета.','Use sites you trust. Installed games work offline.')+'</small></form>'+
    (entries.length?entries.map(sourceCard).join(''):'')+
    '<details class="src-publish"><summary>'+icon('mail')+t('Предложить свою игру','Submit your game')+'</summary>'+
    '<p>'+t('На компьютере откройте настройки своей игры и нажмите «Экспорт». Прикрепите JSON игры к письму на','On a computer, open your game setup and select Export. Attach the JSON to an email to')+' <b>devkondrashin@gmail.com</b>. '+
    t('Укажите имя автора и подтвердите право на публикацию всех материалов. Игра появится в общем каталоге только после проверки.','Include the author’s name and confirm you can publish all assets. Games must be reviewed before publication.')+'</p>'+
    '<p>'+t('Проверьте файл. Все увидят полную игру, включая фото, роли и концовки. Не прикладывайте сохранения.','Review the file. The entire game will be public, including photos, roles and endings. Do not attach saves.')+'</p></details>'
   if(focus){
    const target=el('[data-src="'+focus+'"]')||el('[data-src="refresh:'+focus.split(':')[1]+'"]')||el('#src-url')
    target.focus({preventScroll:true})
   }
  }
  function back(){
   const target=previous
   previous=null
   list(target?.focus)
   if(target)dialog.scrollTop=target.scroll
  }
  function review(s,g,pack,focus){
   previous={s,g,pack,focus,scroll:dialog.scrollTop}
   notice()
   const update=g&&state(s,g)==='update'
   const description=[pack?.description,pack?.goal,pack?.intro].find(v=>typeof v==='string'&&v.trim())
   const prompt=g?
     '<p>'+esc(g.author)+' · '+(update?edition(local(g).meta)+' → ':'')+edition(g)+' · '+Math.ceil(g.bytes/1024)+' '+t('КБ','KB')+'</p>'+
     (description?'<p>'+esc(description.slice(0,480))+'</p>':'')+
     '<small>'+esc(s.data.title)+' · '+esc(s.url)+'</small>'+
     '<p>'+ (update?t('Заменить установленную версию? Уже сохранённые партии останутся без изменений.','Replace the installed version? Existing saves will stay unchanged.'):
     t('Добавить игру в библиотеку на этом устройстве?','Add this game to the library on this device?'))+'</p>'+
     confirm('install',installTitle(update),'down'):
     '<small>'+esc(s.url)+'</small><p>'+t('Отключить источник? Все установленные игры останутся в библиотеке.','Remove this source? All installed games will remain in your library.')+'</p>'+
     confirm('forget',t('Отключить','Remove'),'trash','danger')
   body.innerHTML='<section class="stack"><h3 tabindex="-1">'+esc(g?g.title:s.data.title)+'</h3>'+prompt+'</section>'
   dialog.scrollTop=0
   el('h3').focus({preventScroll:true})
  }
  async function refresh(raw){
   const url=indexUrl(raw)
   if(!url){
    el('#src-url').setAttribute('aria-invalid','true')
    el('#src-url').focus()
    reject('address')
   }
   const old=entries.find(x=>x.url===url)
   if(!old&&entries.length>=maxSources)reject('full')
   notice(t('Проверяем каталог…','Checking catalog…'))
   const data=decode(await download(url,maxIndex,pending=new AbortController()))
   if(!validIndex(data))reject('invalid')
   for(const g of data.games){
    const was=old?.data.games.find(x=>x.id===g.id)
    if(was&&(was.authorId!==g.authorId||was.game!==g.game||was.revision>g.revision||
       was.revision===g.revision&&was.sha256!==g.sha256))reject('older')
   }
   if(!dialog.open)return
   const installed={}
   for(const g of data.games){
    const pin=old?.installed?.[g.id]
    if(pin&&local(g))installed[g.id]=pin
   }
   const item={url,data,checked:Date.now(),installed}
   save([item,...entries.filter(x=>x!==old)])
   if(query===raw)query=''
   list('refresh:0')
   dialog.scrollTop=0
   const changes=data.games.filter(g=>state(item,g)==='update').length
   notice(changes?t('Доступно обновлений · ','Updates available · ')+changes:
    old?t('Каталог проверен.','Catalogue checked.'):t('Источник подключён.','Source added.'))
  }
  async function game(s,g,focus){
   const status=state(s,g)
   if(!['new','update'].includes(status))reject('conflict')
   if(status==='update'&&s.installed[g.id].hash!==await digest(new TextEncoder().encode(JSON.stringify(local(g)))))reject('conflict')
   if(!dialog.open)return
   notice(t('Проверяем игру…','Verifying game…'))
   const url=new URL('games/'+g.id+'.json',s.url)
   const bytes=await download(url,g.bytes,pending=new AbortController())
   if(bytes.length!==g.bytes||await digest(bytes)!==g.sha256)reject('changed')
   const pack=decode(bytes)
   if(!validGame(pack)||pack.game!==g.game||pack.title!==g.title||metaKeys.some(k=>pack.meta[k]!==g[k]))reject('changed')
   if(!validate(pack))reject('invalid')
   if(dialog.open)review(s,g,pack,focus)
  }
  async function apply(){
   const {s,g,pack}=previous
   const kind=state(s,g)
   if(!['new','update'].includes(kind))reject('conflict')
   if(kind==='update'&&s.installed[g.id].hash!==await digest(new TextEncoder().encode(JSON.stringify(local(g)))))reject('conflict')
   const hash=await digest(new TextEncoder().encode(JSON.stringify(pack)))
   if(!dialog.open)return
   if(JSON.stringify(read('packs',[]))!==JSON.stringify(packs()))reject('stale')
   if(!await install(pack))reject('install')
   const next={...s,installed:{...s.installed,[g.id]:{hash,revision:g.revision,authorId:g.authorId}}}
   const updated=entries.map(e=>e===s?next:e)
   const tracked=store(key,updated)
   entries=updated
   back()
   notice(!tracked?t('Игра сохранена, но место для сведений об обновлениях закончилось.','Game saved, but there is no space left to track updates.'):
    kind==='update'?t('Игра обновлена.','Game updated.'):t('Игра добавлена в библиотеку.','Game added to library.'),!tracked)
  }
  async function act(command){
   if(command==='close'){dialog.close();return}
   if(busy)return
   busy=true
   body.setAttribute('aria-busy','true')
   try{
    const [action,i,j]=command.split(':')
    const s=entries[i]
    if(action==='add')await refresh(query)
    if(action==='refresh')await refresh(s.url)
    if(action==='game')await game(s,s.data.games[j],command)
    if(action==='install'&&previous?.g)await apply()
    if(action==='cancel')back()
    if(action==='remove')review(s,null,null,command)
    if(action==='forget'&&previous&&!previous.g){
     save(entries.filter(x=>x!==previous.s))
     back()
     notice(t('Источник отключён.','Source removed.'))
    }
   }catch(error){
    if(dialog.open)notice(Object.hasOwn(errors,error.message)?errors[error.message]:errors.network,true)
   }finally{
    pending=null
    busy=false
    body.removeAttribute('aria-busy')
   }
  }
  dialog.addEventListener('input',e=>{
   if(e.target.id!=='src-url')return
   query=e.target.value
   e.target.removeAttribute('aria-invalid')
   notice()
  })
  dialog.addEventListener('submit',e=>{e.preventDefault();act('add')})
  dialog.addEventListener('click',e=>{
   const button=e.target.closest('button[data-src]')
   if(button)act(button.dataset.src)
  })
  dialog.addEventListener('cancel',e=>{
   if(previous&&!busy){e.preventDefault();back()}
  })
  dialog.addEventListener('close',()=>{pending?.abort();dialog.remove()},{once:true})
  list()
  document.body.appendChild(dialog)
  dialog.showModal()
 }
 return {open}
}
})()
