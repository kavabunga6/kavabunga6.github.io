'use strict'
// A public game ID follows a work through revisions. Legacy files use a
// content fingerprint only to group local stats, never to authorize updates.
window.createLocalGames=function({t,esc,read,store,show,gen,passport,prefs,packKey,catalogId}){
 const publicId=s=>typeof s==='string'&&/^[a-f0-9]{32}$/.test(s)
 const validKey=s=>typeof s==='string'&&/^[a-z0-9_-]{1,64}$/.test(s)&&!Object.hasOwn(Object.prototype,s)&&s!=='prototype'
 const authorName=s=>typeof s==='string'&&!!s.trim()&&s.length<=24&&!/[<>\x00-\x1f\x7f-\x9f\u202a-\u202e\u2066-\u2069]/.test(s)
 function metadata(previous){
   const old=previous?.meta,authorId=passport.authorId()
   const author=old?.author||(authorName(prefs.name)?prefs.name.trim():t('Автор ','Author ')+authorId.slice(0,6))
   return {id:old?.id||gen(),authorId,revision:(old?.revision||0)+1,author}
 }
 function validPack(p){
   try{
     if(!p||typeof p.game!=='string'||!Object.hasOwn(Games,p.game)||!Games[p.game]?.validate?.(p))return false
     if(p.tutorial!==undefined&&!window.validTutorial(p.tutorial))return false
     const m=p.meta
     if(m!==undefined&&(!m||!publicId(m.id)||!publicId(m.authorId)||!authorName(m.author)||
      !Number.isSafeInteger(m.revision)||m.revision<1||Object.keys(m).length!==4))return false
     const big=p.game==='route'||p.game==='flow'&&Games.flow.photoChars(p)
     return new TextEncoder().encode(JSON.stringify(p)).length<=(big?2097152:225280)
   }catch{return false}
 }
 function gameId(kind,p){
   if(publicId(p?.meta?.id))return p.meta.id
   if(!p?.title)return kind
   const known=catalogId(p)
   if(validKey(known))return known
   const data=packKey(p)
   let a=2166136261,b=5381
   for(let i=0;i<data.length;i++){
     a=Math.imul(a^data.charCodeAt(i),16777619)
     b=Math.imul(b,33)^data.charCodeAt(i)
   }
   return 'local-'+(a>>>0).toString(36)+'-'+(b>>>0).toString(36)
 }
 function confirmUpdate(old,p){
   return new Promise(resolve=>{
     const d=document.createElement('dialog')
     d.id='pack-update'
     d.setAttribute('aria-labelledby','update-title')
     d.innerHTML='<form class="stack" method="dialog"><h2 id="update-title">'+t('Обновить игру?','Update game?')+'</h2>'+
      '<strong>'+esc(old.title)+' · v'+old.meta.revision+' → v'+p.meta.revision+'</strong><p>'+esc(p.title)+' · '+esc(p.meta.author)+'</p>'+
      '<small>'+t('В разделе «Мои игры» появится новая версия. Сохранённые партии продолжатся по старым правилам.','The new version will replace the copy in My games. Saved games keep their original rules.')+'</small>'+
      '<div class="local-actions"><button class="btn" value="cancel" autofocus>'+t('Отмена','Cancel')+'</button>'+
      '<button class="btn primary" value="update">'+t('Обновить','Update')+'</button></div></form>'
     d.addEventListener('close',()=>{d.remove();resolve(d.returnValue==='update')},{once:true})
     document.body.append(d);d.showModal()
   })
 }
 const ratings=()=>{
   const r=read('ratings',{})
   return r&&typeof r==='object'&&!Array.isArray(r)?r:{}
 }
 function score(id){
   const value=validKey(id)?ratings()[id]:0
   return Number.isInteger(value)&&value>=1&&value<=5?value:0
 }
 function ratingBadge(id){
   const n=score(id)
   if(!n)return ''
   const title=t('Моя оценка','My rating')+' · '+n+'/5'
   return '<span class="rated-badge" title="'+title+'" aria-label="'+title+'" role="img"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2 15 8.5 22 9.5 17 14.5 18.2 21.5 12 18.1 5.8 21.5 7 14.5 2 9.5 9 8.5Z"/></svg>'+n+'/5</span>'
 }
 function rating(id,pack){
   if(!validKey(id))return ''
   const value=score(id),m=pack?.meta
   const label=t('Моя оценка','My rating')
   return '<div class="local-rating" data-rating="'+id+'"><div><b>'+label+'<span aria-live="polite">'+(value?' · '+value+'/5':'')+'</span></b>'+
     (m?'<small>'+esc(m.author)+' · v'+esc(m.revision)+'</small>':'')+'</div><div role="group" aria-label="'+label+'">'+
     [1,2,3,4,5].map(i=>'<button type="button" class="local-star" data-go="rate:'+id+':'+i+'" aria-pressed="'+(value===i)+'" aria-label="'+i+t(' из 5',' out of 5')+
       '" data-lit="'+(value>=i)+'"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M12 2 15 8.5 22 9.5 17 14.5 18.2 21.5 12 18.1 5.8 21.5 7 14.5 2 9.5 9 8.5Z"/></svg></button>').join('')+'</div></div>'
 }
 function rate(id,n){
   if(!validKey(id)||!Number.isInteger(n)||n<1||n>5)return
   const next=ratings()
   if(next[id]===n)delete next[id]
   else next[id]=n
   if(!store('ratings',next))return show(t('Не удалось сохранить оценку.','Could not save your rating.'))
   for(const box of document.querySelectorAll('[data-rating="'+id+'"]')){
     box.querySelector('b span').textContent=next[id]?' · '+n+'/5':''
     box.querySelectorAll('.local-star').forEach((el,i)=>{
       el.dataset.lit=String(i<(next[id]||0))
       el.setAttribute('aria-pressed',String(i+1===next[id]))
     })
   }

 }
 function receipt(party,id,outcome,title){
   const {players,state,pack,game,gameId,evening}=party
   const seat=players.findIndex(p=>p.id===id&&!p.bot)
   if(seat<0||!validKey(gameId))return
   const series=game==='flow'&&window.standardMatch?.(pack)
   const result=!outcome?'progress':outcome.won.includes(seat)?'win':
     ['win','bust'].includes(outcome.result)?'loss':outcome.result==='draw'?'draw':'end'
   const awards=[]
   if(game==='flow'&&Array.isArray(pack?.achievements)){
     for(const a of pack.achievements){
       if(Games.flow.earned(state,pack,id,a,result==='win'))awards.push({id:a.id,title:a.title})
     }
   }
   if(result==='progress'&&!awards.length)return
   if(result==='win'&&!pack?.achievements?.length)awards.push({id:'first-win',title:t('Первая победа','First win')})
   const uid=(party.resultId||party.uid)+(series&&outcome?'-'+state.step:'')
   return {uid,gameId,title:title.slice(0,128),at:evening?.finishedAt||Date.now(),result,awards}
 }
 return {validPack,metadata,gameId,confirmUpdate,rating,ratingBadge,rate,receipt}
}
