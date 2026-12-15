'use strict'
// A local view over the live game DOM. Keep game nodes, private panels, event
// targets and their ancestors intact. Only layout containers lose their boxes.
window.createPlayLayout=function({t,icon,read,store,show,root,repaint,resume}){
 const columns=24, row=16, gap=12
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n))
 const view=()=>innerWidth<740?'phone':innerWidth<1100?'tablet':'desktop'
 const flatten=[
   '.with-moves','.with-moves>aside','.moves-board','.table-round',
   '.tc-game','.tc-side','.cl-game','.du-table','.kc-cards','.kc-boardwrap','.bg-game',
   '.fp-play','.fp-table','.fp-sheet','.party-play','.rp-game',
   '.st-wrap','.st-sheet-pair','.st-spread'
 ].join(',')
 const labels=[
   ['.moves,.st-journal,.fp-journal','history','Журнал','Log',178],
   ['.tc-table,.pt-wrap','table','Стол','Table',290],
   ['.pt-ledger,.party-teams','score','Счёт','Scores',236],
   ['.ts-breakdown','breakdown','Подсчёт очков','Score breakdown',290],
   ['.private','role','Моя роль','My role',218],
   ['.tc-glance,.tc-phases','phases','Этапы','Phases',249],
   ['.tc-news','news','События','News',210],
   ['.cl-head,.du-line,.tc-action,.tc-talk,.tc-wait,.party-options,.party-wait,.rp-turn,.bg-actions,.kc-actions,.fp-body,.park-panel,.st-reader-actions','actions','Действия','Actions',272],
   ['.cl-pocket,.du-hand,.kc-hand','hand','Мои карты','My hand',230],
   ['.kc-hand-title','cards','Карты','Cards',170],
   ['.tc-roster,.rp-roster,.bg-seats,[data-draft="fp-party"]','players','Игроки','Players',246],
   ['.rp-field,.kd-board,.bg-board,.festival-field,[data-draft="fp-board"]','board','Поле','Board',284],
   ['.fp-decks','decks','Колоды','Decks',224],
   ['.st-character,.fp-character','character','Персонаж','Character',232],
   ['.st-tabs','tabs','Разделы','Tabs',266],
   ['.st-chapter','chapter','Глава','Chapter',250],
   ['.st-notebook','notes','Записи','Notes',216],
   ['.fp-scene,.party-stage,.park-question','scene','Задание','Task',266],
   ['.ts-next,.kd-turn','turn','Ход','Turn',208],
   ['.kc-info,.ts-help,.table-hint,.cl-game>details,.bg-game>details:not(.bg-touch)','rules','Правила','Rules',192],
   ['.kd-seat.far','opponent','Соперник','Opponent',190],
   ['.kd-seat.near','self','Моё место','My seat',190],
   ['.bg-rotate','orient','Поворот экрана','Orientation',214],
   ['.bg-touch','dice','Ход по номеру','Move by number',210]
 ]
 let shell,context,board,editor,gesture,resizeFrame,lastWidth=innerWidth
 function blocks(){
   const cells=[],containers=[],counts=new Map()
   const bounds=shell.getBoundingClientRect(),style=getComputedStyle(shell)
   const left=bounds.left+parseFloat(style.paddingLeft),top=bounds.top+parseFloat(style.paddingTop)
   const pitch=(shell.clientWidth-parseFloat(style.paddingLeft)-parseFloat(style.paddingRight)+gap)/columns
   function collect(parent){
     for(const el of parent.children){
       if(el.hidden||el.matches('dialog,script,style,[hidden]')||getComputedStyle(el).display==='none')continue
       if(el.matches(flatten)){containers.push(el);collect(el);continue}
       const rect=el.getBoundingClientRect()
       if(!rect.height||!rect.width)continue
       const fallback=el.querySelector('summary,h3,h2')?.textContent?.trim().slice(0,32)
       const [,base,ru,en,min]=labels.find(([selector])=>el.matches(selector))||
         ['',el.dataset.draft?.split('-').slice(0,2).join('-')||el.classList[0]||el.localName,fallback||'Панель',fallback||'Panel',185]
       const n=(counts.get(base)||0)+1
       counts.set(base,n)
       const key=base+(n>1?'-'+n:'')
       const x=Math.round((rect.left-left)/pitch),y=Math.round((rect.top-top)/row)
       const w=Math.round((rect.right-left+gap)/pitch)-x
       const h=Math.ceil((rect.height+gap)/row)
       const minW=Math.min(columns,Math.ceil((min+gap)/pitch))
       const minH=base==='table'?16:base==='board'&&!el.matches('details')?14:base==='hand'?7:base==='orient'?2:4
       cells.push({el,key,label:t(ru,en),minW,minH,initial:{x,y,w,h}})
     }
   }
   collect(shell)
   return {cells,containers,pitch}
 }
 const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.h&&a.y+a.h>b.y
 function bounds(cell,r){
   const w=clamp(r.w,cell.minW,columns)
   return {w,h:clamp(r.h,cell.minH,160),x:clamp(r.x,0,columns-w),y:clamp(r.y,0,400)}
 }
 // Place the actively edited tile first. Push only colliding neighbours down.
 // Moving down over a neighbour can also move that neighbour into the gap.
 function place(positions,priority){
   const used=[],placed={}
   const sorted=[...board.cells].sort((a,b)=>a===priority?-1:b===priority?1:
     positions[a.key].y-positions[b.key].y||positions[a.key].x-positions[b.key].x)
   for(const cell of sorted){
     const box=bounds(cell,positions[cell.key])
     let hit
     while((hit=used.find(b=>intersects(b,box))))box.y=hit.y+hit.h
     used.push(box)
     placed[cell.key]=box
   }
   return placed
 }
 function valid(r){
   return r&&['x','y','w','h'].every(k=>Number.isSafeInteger(r[k]))
 }
 function paintGrid(positions){
   board.positions=positions
   for(const {key,el,control} of board.cells){
     const {x,y,w,h}=positions[key]
     for(const part of [el,control]){
       if(!part)continue
       part.style.setProperty('--pl-x',x+1)
       part.style.setProperty('--pl-y',y+1)
       part.style.setProperty('--pl-w',w)
       part.style.setProperty('--pl-h',h)
     }
   }
 }
 function update(cell,from,dx,dy,size){
   const r=from[cell.key]
   const dest=bounds(cell,size?{...r,w:clamp(r.w+dx,cell.minW,columns-r.x),h:r.h+dy}:{...r,x:r.x+dx,y:r.y+dy})
   const next={...from,[cell.key]:dest}
   if(!size){
     for(const other of board.cells){
       const box=from[other.key]
       if(cell===other||!intersects(dest,box))continue
       if(box.y>=r.y+r.h&&dest.y>=box.y){
         next[other.key]={...box,y:Math.max(r.y,box.y-r.h)}
       }else if(box.x!==r.x&&Math.abs(dest.x-box.x)<Math.abs(r.x-box.x)&&box.w<=r.w){
         next[other.key]={...box,x:r.x,y:r.y}
       }
     }
   }
   editor.draft={...editor.draft,...place(next,cell)}
   paintGrid(editor.draft)
   const {w,h}=editor.draft[cell.key]
   editor.status.textContent=cell.label+' · '+Math.round(w*board.pitch-gap)+' × '+(h*row-gap)
 }
 function endGesture(rollback=false){
   if(!gesture)return
   if(rollback){editor.draft=gesture.from;paintGrid(gesture.from)}
   gesture.cell.control.classList.remove('dragging')
   cancelAnimationFrame(gesture.scroll)
   gesture=null
 }
 function follow(){
   const g=gesture
   if(!g)return
   const dy=g.clientY+scrollY-g.y
   const dx=Math.round((g.clientX-g.x)/board.pitch)
   const rows=Math.round(dy/row)
   if(rows!==g.rows||dx!==g.dx){
     update(g.cell,g.from,dx,rows,g.size)
     g.rows=rows;g.dx=dx
   }
   const scroll=g.clientY<editor.bar.getBoundingClientRect().bottom+24?-10:g.clientY>innerHeight-32?10:0
   if(scroll)window.scrollBy(0,scroll)
   if(scroll)g.scroll=requestAnimationFrame(follow)
 }
 function controls(cell){
   const group=cell.control=document.createElement('div')
   group.dataset.forPanel=cell.key
   group.className='pl-panel'
   const move=document.createElement('button'),size=document.createElement('button')
   move.type=size.type='button'
   move.className='pl-move';size.className='pl-size'
   move.innerHTML='<span>'+icon('grid')+'<b></b></span>'
   move.querySelector('b').textContent=cell.label
   size.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M5 19 19 5M13 19h6v-6M5 11V5h6" transform="rotate(90 12 12)"/></svg>'
   for(const b of [move,size]){
     const resizing=b===size
     const name=resizing?t('Изменить размер','Resize'):t('Переместить','Move')
     b.title=name+' · '+cell.label
     b.setAttribute('aria-label',b.title)
     b.setAttribute('aria-describedby','pl-hint')
     b.onkeydown=e=>{
       const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key]
       if(!step||gesture)return
       e.preventDefault()
       update(cell,board.positions,step[0],step[1]*(e.ctrlKey?4:1),resizing||e.shiftKey)
       b.scrollIntoView({block:'nearest'})
     }
     b.onpointerdown=e=>{
       if(e.button!==0||gesture||!e.isPrimary)return
       e.preventDefault()
       b.setPointerCapture(e.pointerId)
       group.classList.add('dragging')
       gesture={id:e.pointerId,from:board.positions,cell,size:resizing,x:e.clientX,y:e.clientY+scrollY,rows:0,dx:0}
     }
     b.onpointermove=e=>{
       if(gesture?.id!==e.pointerId)return
       gesture.clientY=e.clientY;gesture.clientX=e.clientX
       cancelAnimationFrame(gesture.scroll)
       follow()
     }
     b.onpointerup=e=>{if(gesture?.id===e.pointerId)endGesture()}
     b.onlostpointercapture=b.onpointercancel=e=>{if(gesture?.id===e.pointerId)endGesture(true)}
   }
   group.append(move,size)
   shell.append(group)
 }
 function saveKey(){return 'layout.'+context.key+'.'+(editor?.view||view())}
 // Opening a role or the rules must expose the content, even when the
 // saved size is just the height of the closed summary. Repack for this
 // view only. Closing the disclosure restores the player's arrangement.
 function fitContent(){
   if(!board||!shell?.isConnected||!board.base)return
   const positions={...board.base}
   paintGrid(positions)
   for(const cell of board.cells){
     const {el,key}=cell
     const disclosure=el.matches('details[open]')
     const auto=['score','actions','phases','news','turn','tabs','players','character','chapter'].includes(key)
     if(!disclosure&&!auto)continue
     const r=positions[key]
     if(el.matches('.moves[open]')){
       const head=el.querySelector('summary').offsetHeight
       el.style.setProperty('--moves-head',head+'px')
       if(r.h<=6){
         const rows=Math.ceil((head+el.querySelector('ol').scrollHeight+2+gap)/row)
         positions[key]={...r,h:clamp(rows,r.h,Math.max(8,Math.floor(innerHeight*.48/row)))}
       }
       continue
     }
     const extra=el.scrollHeight-el.clientHeight
     if(extra>1){
       const limit=disclosure?Math.ceil(Math.max(240,innerHeight*.66)/row):160
       positions[key]={...r,h:Math.max(r.h,Math.min(limit,r.h+Math.ceil(extra/row)))}
     }
   }
   paintGrid(place(positions))
 }
 root.addEventListener('toggle',event=>{
   if(!editor&&event.target.matches?.('details[data-pl-block]'))fitContent()
 },true)
 function mount(next){
   if(editor&&(!next||next.key!==context.key||next.session!==context.session))leave()
   context=next
   if(!context){board=shell=null;return}
   lastWidth=innerWidth
   const saved=editor?editor.draft:read(saveKey())
   if(!editor&&!saved){board=shell=null;return}
   shell=root.querySelector('main.play')
   if(!shell)return
   endGesture()
   const slot=shell.querySelector('.with-moves>aside'),history=root.querySelector('.moves')
   if(slot&&history&&history.parentElement!==slot){
     slot.hidden=false
     slot.append(history)
   }
   board=blocks()
   if(!board.cells.length){if(editor)leave();return}
   const positions={},changed=board.cells.some(c=>valid(saved?.[c.key]))
   if(!editor&&!changed)return
   shell.dataset.panels=view()
   for(const el of board.containers)el.dataset.plGroup=''
   for(const cell of board.cells){
     const {key,el,initial}=cell
     el.dataset.plBlock=key
     const r=saved?.[key]
     positions[key]=valid(r)?r:initial
     if(editor){
       el.inert=true
       controls(cell)
     }
   }
   board.base=place(positions)
   fitContent()
   if(editor)editor.status.textContent=t('Расположение блоков','Arrange panels')
 }
 function leave(){
   endGesture()
   if(editor){
     editor.bar.remove()
     root.removeAttribute('data-arranging')
     editor=null
     resume()
   }
   context=board=shell=null
 }
 function finish(save){
   if(!editor)return
   if(save){
     const key=saveKey()
     const data=editor.draft
     if(!store(key,data))return show(t('Не удалось сохранить расположение.','Unable to save layout.'))
   }
   leave()
   repaint()
   root.querySelector('[data-go="sizing"],[data-go="menu"]')?.focus({preventScroll:true})
   if(save)show(t('Расположение сохранено','Layout saved'))
 }
 function edit(){
   if(!context||editor||root.dataset.page!=='play')return
   const bar=document.createElement('section')
   bar.className='pl-tools'
   const button=(act,ic,ru,en)=>'<button class="btn'+(act==='save'?' primary':'')+'" type="button" data-pl="'+act+'" aria-label="'+t(ru,en)+'" title="'+t(ru,en)+'">'+icon(ic)+'<span>'+t(ru,en)+'</span></button>'
   bar.innerHTML='<strong role="status"></strong><small id="pl-hint">'+
     t('Тяните за название, чтобы переместить блок. За угол — чтобы изменить размер.',
       'Drag the label to move a panel. Drag the corner to resize it.')+
     '<span>'+t('Можно пользоваться стрелками клавиатуры.','You can also use the arrow keys.')+'</span></small>'+
     '<nav>'+button('reset','undo','Сбросить','Reset')+button('cancel','close','Отмена','Cancel')+button('save','check','Готово','Done')+'</nav>'
   root.before(bar)
   editor={bar,status:bar.querySelector('strong'),draft:read(saveKey()),view:view()}
   bar.onclick=e=>{
     const action=e.target.closest('button')?.dataset.pl
     if(action==='reset'){editor.draft=null;repaint();return}
     if(action==='cancel'||action==='save')finish(action==='save')
   }
   root.dataset.arranging=''
   repaint()
   window.scrollTo(0,0)
   bar.querySelector('[data-pl="save"]').focus({preventScroll:true})
 }
 window.addEventListener('resize',()=>{
   if(!context||root.dataset.page!=='play'||innerWidth<200)return
   clearTimeout(resizeFrame)
   resizeFrame=setTimeout(()=>{
     if(!context||root.dataset.page!=='play')return
     if(innerWidth<200||lastWidth===innerWidth)return
     if(editor&&editor.view!==view()){
       finish(false)
       return show(t('Размер экрана изменился. Вернули сохранённое расположение.','Screen size changed. Restored the saved layout.'))
     }
     if(editor||board||read(saveKey()))repaint()
   },100)
 })
 return {mount,leave,edit,fitContent,editing:()=>!!editor,cancel:()=>finish(false)}
}
