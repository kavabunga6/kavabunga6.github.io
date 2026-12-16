'use strict'
// A final scene remains readable behind the summary. Opening or closing the
// native dialog never changes the table, game log or scroll position.
;(()=>{
 const applies=s=>s?.done&&!s.role&&!s.paused&&(s.game==='story'||s.game==='flow'&&!s.v?.table)
 function render(s,ui,body,actions,shared,state,prize,heading,winners,draw){
   const {t,esc,icon}=ui,{v,id,players}=s
   const scene=v.node||v.history?.at(-1)||{}
   const local=value=>esc(typeof value==='string'?value:value&&t(value.ru,value.en))
   const strategy=v.strategy?.winner
   const text=strategy?StrategyUI.result(v,t,esc):local(scene.text)
   const title=strategy?t('Цель достигнута','Goal reached'):local(scene.title)
   const solo=players.length===1
   const first=p=>winners.includes(p.id)
   const seat=p=>v.seats?.find(x=>x.id===p.id)
   const stat=p=>seat(p)?.stats?.[0]
   const score=p=>(Array.isArray(v.resultStats)?v.resultStats:[0]).flatMap(i=>{
     const value=seat(p)?.stats?.[i]
     return v.stats?.[i]&&Number.isFinite(value)&&(!solo||value!==0)?[esc(v.stats[i])+' · '+esc(value)]:[]
   }).join(' / ')
   const people=players.slice().sort((a,b)=>Number(first(b))-Number(first(a))||(v.series?stat(b)-stat(a):0))
   const rows=solo?'':people.map(p=>{
     const status=draw&&(first(p)||!winners.length)?t('Ничья','Draw'):first(p)?t('Победа','Winner'):winners.length?t('Поражение','Loss'):''
     const label=strategy?v.strategy.wallets[p.id]?.map((n,i)=>esc(v.strategy.config.resources[i].name)+' · '+esc(n)).join(' / '):score(p)
     return '<li class="pt-standing'+(first(p)&&!draw?' first':'')+'">'+PlaySurface.avatar(p)+'<div><strong><bdi>'+esc(p.name)+'</bdi>'+
       (p.id===id&&!shared?t(' · вы',' · you'):'')+'</strong>'+(label?'<small>'+label+'</small>':'')+'</div>'+
       (status?'<b>'+(first(p)&&!draw?icon('crown'):'')+status+'</b>':'')+'</li>'
   }).join('')
   const items=ui.teamItems?.length?'<p>'+t('Общий инвентарь','Shared inventory')+' · '+ui.teamItems.map(esc).join(', ')+'</p>':''
   const awards=ui.earned||[]
   const badges=awards.map(a=>'<li><span>'+icon('crown')+'</span><b>'+esc(a.title)+'</b></li>').join('')
   const caption=v.series?t('Серия завершена','Series complete'):ui.gameTitle
   const lastVote=s.game==='flow'&&v.logs?.slice().reverse().find(entry=>entry.type==='vote')
   const decision=lastVote?.tie?'<p>'+t('Ничья. ','Tie. ')+(lastVote.tie==='host'?t('Решил голос ведущего','Decided by the host’s vote'):t('Решил жребий','Decided at random'))+' · '+esc(lastVote.text)+'</p>':''
   const stats=solo?score(players[0]):''
   const summary='<dialog id="story-finale" data-outcome="'+state+'" aria-labelledby="finale-title">'+
     '<div class="finale-frame"><div class="finale-bar"><b aria-hidden="true">'+t('Итоги','Results')+'</b><button class="btn round finale-close" type="button" data-go="closeSummary" aria-label="'+
       t('Закрыть итоги','Close results')+'">'+icon('close')+'</button></div>'+
     '<div class="finale-scroll" tabindex="0"><header class="finale-hero">'+prize+
       '<h1 id="finale-title" tabindex="-1" autofocus>'+heading+'</h1><p>'+caption+'</p></header>'+
     '<div class="finale-content">'+
       (!v.series&&(title||text||stats)?'<section class="finale-scene"><div><h2>'+title+'</h2>'+
        (stats?'<b>'+stats+'</b>':'')+'</div>'+(text?'<p>'+text+'</p>':'')+decision+items+'</section>':'')+
       (rows?'<section class="finale-players"><h3>'+t('Результаты игроков','Player results')+'</h3><ul>'+rows+'</ul></section>':'')+
       (badges?'<section class="finale-rewards"><h3>'+t('Полученные достижения','Achievements earned')+'</h3><ul>'+badges+'</ul></section>':'')+
     '</div></div><footer class="pt-final-actions">'+actions+'</footer></div></dialog>'
   return body+summary
 }
 function preserve(){
   const d=document.getElementById('story-finale')
   if(!d)return null
   return {session:d.dataset.session,open:d.open,scroll:d.querySelector('.finale-scroll').scrollTop,focus:document.activeElement?.dataset.go}
 }
 function open(previous){
   const d=document.getElementById('story-finale')
   if(!d||d.open)return
   d.showModal()
   const target=previous?.focus&&Array.from(d.querySelectorAll('button')).find(b=>b.dataset.go===previous.focus)
   ;(target||d.querySelector('h1')).focus({preventScroll:true})
   d.querySelector('.finale-scroll').scrollTop=previous?.scroll||0
 }
 function close(){
   const d=document.getElementById('story-finale')
   if(!d?.open)return
   d.close()
   document.querySelector('[data-go="summary"]')?.focus({preventScroll:true})
 }
 function mount(s,previous){
   const d=document.getElementById('story-finale')
   if(!d)return
   d.dataset.session=s.session||s.game
   const scroll=d.querySelector('.finale-scroll'),hero=d.querySelector('.finale-hero')
   scroll.addEventListener('scroll',()=>{
     d.toggleAttribute('data-pinned',scroll.scrollTop>hero.offsetHeight-64)
   },{passive:true})
   d.addEventListener('cancel',e=>{e.preventDefault();close()})
   d.addEventListener('click',e=>{
     if(e.target!==d)return
     const r=d.getBoundingClientRect()
     if(e.clientY<r.top||e.clientY>r.bottom||e.clientX<r.left||e.clientX>r.right)close()
   })
   if(previous?.session!==d.dataset.session)open()
   else if(previous.open)open(previous)
 }
 window.StoryFinale={applies,render,preserve,mount,open,close}
})()
