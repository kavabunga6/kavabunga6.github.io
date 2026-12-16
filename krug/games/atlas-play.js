'use strict'
;(()=>{
 // Only the active seat receives legal actions. This component never reads the pack.
 const num=(n,max=500)=>Number.isInteger(n)&&n>=0&&n<=max?n:0
 const edgeMarks=(c,r=0)=>{
   const s=c?.edges
   if(typeof s!=='string'||!/^([*A-Z0-9]{4}|[*A-Z0-9]{6})$/.test(s))return ''
   const edges=r?s.slice(-r)+s.slice(0,-r):s
   return [...edges].map(x=>'<i>'+x+'</i>').join('')
 }
 const row=(items,cls='')=>'<div class="at-row '+cls+'">'+items+'</div>'
 const range=n=>Array.from({length:n},(_,i)=>i)
 const space=n=>num(n,2147483647)
 const base=88,hexHeight=2/Math.sqrt(3),stride=.75*hexHeight
 const coord=n=>Number.isInteger(n)&&Math.abs(n)<=100000000
 const pointOf=(b,c)=>b.kind==='hex'?{x:c.col+(c.row&1)*.5,y:c.row*stride}:{x:c.col,y:c.row}
 const floorOf=(b,i)=>b.atlas.mode==='infinite'?num(b.atlas.cells[i]?.level,4):Math.floor((i-1)/(b.w*b.h))
 const aimIcon='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/><path d="M12 1v5m0 12v5M1 12h5m12 0h5"/></svg>'
 const findIcon='<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="10" cy="10" r="7"/><path d="m15 15 6 6"/></svg>'
 // Draw a short road along the route, a barrier across it, and a dashed line
 // between distant spaces. Fixed stroke widths stay legible at all zoom levels.
 const labels={link:['Переход','Link'],road:['Дорога','Road'],wall:['Стена','Wall'],river:['Река','River']}
 function connections(a,points,w,h,x=0,y=0){
   if(!a.links?.length)return ''
   let paths=''
   for(const {from,to,kind} of a.links){
     const p=points.get(from),q=points.get(to)
     if(!p||!q||!Object.hasOwn(labels,kind))continue
     if(Math.max(p.x,q.x)<x-1||Math.min(p.x,q.x)>x+w+1||Math.max(p.y,q.y)<y-1||Math.min(p.y,q.y)>y+h+1)continue
     const dx=q.x-p.x,dy=q.y-p.y,length=Math.hypot(dx,dy)
     if(!length)continue
     const across=kind==='wall'||kind==='river',half=across?.24:Math.max(.15,length/2-.23)
     const ux=(across?-dy:dx)*half/length,uy=(across?dx:dy)*half/length
     const cx=p.x+dx/2-x,cy=p.y+dy/2-y
     const d='M'+(cx-ux)+' '+(cy-uy)+'L'+(cx+ux)+' '+(cy+uy)
     paths+='<g'+(kind==='link'?' class="at-jump"':'')+'><path d="'+d+'"/><path class="at-line-'+kind+'" d="'+d+'"/></g>'
   }
   return '<svg class="at-lines" aria-hidden="true" viewBox="0 0 '+w+' '+h+'" preserveAspectRatio="none">'+paths+'</svg>'
 }
 // Keep the overview small even for widely scattered islands. Clicking it
 // always targets the nearest painted space rather than an empty coordinate.
 function overview(points,a,anchor){
   if(points.size<4)return
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
   for(const {x,y} of points.values()){
     left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y)
   }
   const scale=Math.min(210/(right-left+1),122/(bottom-top+1))
   const px=x=>110+(x-(left+right)/2)*scale,py=y=>66+(y-(top+bottom)/2)*scale
   let canvas
   const draw=(area,view,w,h)=>{
     const next=area.parentElement.querySelector('.at-mini canvas')
     if(!next)return
     if(canvas!==next){
       canvas=next
       const ctx=canvas.getContext('2d')
       const d=Math.max(2,scale*.86)
       for(const [id,p] of points){
         const c=a.cells[id]
         ctx.fillStyle=c.concealed?'#526276':c.terrain==='goal'?'#ffcd60':c.blocked?'#69617b':'#88d3ac'
         ctx.fillRect(px(p.x)-d/2,py(p.y)-d/2,d,d)
       }
       if(points.has(anchor)){
         const p=points.get(anchor)
         ctx.beginPath();ctx.arc(px(p.x),py(p.y),6,0,Math.PI*2)
         ctx.fillStyle='#ffcd60';ctx.fill();ctx.strokeStyle='#282544';ctx.lineWidth=2;ctx.stroke()
       }
     }
     const cursor=next.nextElementSibling
     const width=Math.max(7,w*scale),height=Math.max(7,h*scale)
     cursor.style.cssText='left:'+px(view.x)/2.2+'%;top:'+py(view.y)/1.32+'%;width:'+width/2.2+'%;height:'+height/1.32+'%'
   }
   const pick=event=>{
     if(!canvas||!event.detail)return anchor
     const rect=canvas.getBoundingClientRect()
     const x=(event.clientX-rect.x)*220/rect.width,y=(event.clientY-rect.y)*132/rect.height
     let selected=anchor,best=Infinity
     for(const [id,p] of points){
       const d=(px(p.x)-x)**2+(py(p.y)-y)**2
       if(d<best){selected=id;best=d}
     }
     return selected
   }
   return {draw,pick}
 }
 // The canvas is always viewport-sized. Even distant islands never create
 // huge CSS coordinates, scroll extents or rectangular arrays of empty cells.
 function sparseMap(b,state,top,anchor,cellHtml,background,t){
   const points=new Map(),hex=b.kind==='hex',height=hex?hexHeight:1,step=hex?stride:1
   for(const [key,c] of Object.entries(b.atlas.cells)){
     if(space(+key)&&c&&coord(c.col)&&coord(c.row)&&floorOf(b,+key)===top)points.set(+key,pointOf(b,c))
   }
   const focus=points.get(anchor)||points.values().next().value||{x:0,y:0}
   state.mini=overview(points,b.atlas,anchor)
   let unit=base*(state.zoom||1)
   // Fit compact boards around their midpoint. On a large board keep the
   // active token and its immediate neighbours in the viewport.
   if(!state.center){
     let left=focus.x,right=left,up=focus.y,down=up
     for(const {x,y} of points.values()){
       left=Math.min(left,x);right=Math.max(right,x);up=Math.min(up,y);down=Math.max(down,y)
     }
     function center(pos,lo,hi,pixels){
       const radius=Math.max(0,pixels/(2*unit)-.7)
       return hi-lo<=radius*2?(lo+hi)/2:Math.min(hi-radius,Math.max(pos,lo+radius))
     }
     state.center={x:center(focus.x,left,right,state.width||640),y:center(focus.y,up,down,state.height||440)}
   }
   const view=state.center
   const at=(x,y)=>'left:calc(50% + '+((x-view.x)*unit)+'px);top:calc(50% + '+((y-view.y)*unit)+'px)'
   function visible(w,h,visit){
     const dx=w/(2*unit)+.5,dy=h/(2*unit)+height/2
     for(const [id,p] of points){
       if(Math.abs(p.x-view.x)<=dx&&Math.abs(p.y-view.y)<=dy)visit(id,p)
     }
   }
   const cols=b.w+(hex?.5:0)
   const bgStyle=()=>at((cols-1)/2,(b.h-1)*step/2)+';width:'+cols*unit+'px;height:'+((b.h-1)*step+height)*unit+'px'
   const showBg=(w,h)=>background&&Math.abs(view.x-b.w/2)<w/(2*unit)+b.w&&Math.abs(view.y-b.h*step/2)<h/(2*unit)+b.h
   const bg=()=>background.replace('class="at-bg"','class="at-bg" style="'+bgStyle()+'"')
   const startWidth=state.width||640,startHeight=state.height||440
   let html=showBg(startWidth,startHeight)?bg():''
   visible(startWidth,startHeight,(i,p)=>html+=cellHtml(i,at(p.x,p.y)))
   const lines=(w,h)=>connections(b.atlas,points,w/unit,h/unit,view.x-w/unit/2,view.y-h/unit/2)
   html+=lines(startWidth,startHeight)
   // Keep in-view nodes during a drag, including the keyboard focus.
   state.paint=area=>{
     const grid=area.firstElementChild,w=area.clientWidth,h=area.clientHeight
     state.width=w;state.height=h
     if(unit!==base*(state.zoom||1)){
       unit=base*state.zoom
       grid.style.setProperty('--at-width',unit+'px')
       grid.style.setProperty('--at-height',unit*height+'px')
       const controls=area.parentElement.querySelector('.at-zoom')
       controls.querySelector('span').textContent=Math.round(state.zoom*100)+'%'
       controls.querySelector('[data-val="-1"]').disabled=state.zoom<=.5
       controls.querySelector('[data-at=zoom][data-val="1"]').disabled=state.zoom>=3
     }
     const img=grid.querySelector('.at-bg')
     if(showBg(w,h)){
       if(img)img.style.cssText=bgStyle()
       else grid.insertAdjacentHTML('afterbegin',bg())
     }else img?.remove()
     const old=new Map([...grid.querySelectorAll('button')].map(btn=>[+btn.dataset.val,btn]))
     let add=''
     visible(w,h,(i,p)=>{
       const btn=old.get(i)
       if(btn){
         btn.style.left='calc(50% + '+((p.x-view.x)*unit)+'px)'
         btn.style.top='calc(50% + '+((p.y-view.y)*unit)+'px)'
         old.delete(i)
       }else add+=cellHtml(i,at(p.x,p.y))
     })
     for(const btn of old.values())btn.remove()
     if(add)grid.insertAdjacentHTML('beforeend',add)
     grid.querySelector('.at-lines')?.remove()
     if(w&&h&&b.atlas.links?.length)grid.insertAdjacentHTML('beforeend',lines(w,h))
     state.mini?.draw(area,view,w/unit,h/unit)
   }
   const info=t('Перетаскивайте поле или используйте стрелки.','Drag the board or use the arrow keys.')
   const empty=points.size?'':'<span class="at-void">'+t('На этом этаже нет клеток','There are no spaces on this floor')+'</span>'
   return '<div class="at-scroll at-sparse" role="region" tabindex="0" aria-label="'+info+'" title="'+info+'"><div class="at-grid'+(hex?' at-hex':'')+'" style="--at-width:'+unit+'px;--at-height:'+unit*height+'px">'+html+'</div>'+empty+'</div>'
 }
 function render(v,u,playable=false){
   const b=v.board,a=b.atlas,{t,icon}=u
   if(!num(b.w,10)||!num(b.h,10)||!a?.cells||!Array.isArray(a.pieces)||!Array.isArray(a.objects))return ''
   return '<div class="at-game" data-playable="'+(playable?1:0)+'"><div class="at-panel">'+panel(v,u,playable,{})+'</div>'+
    (a.hasMedia&&u.id?RouteClips.controls(a.clip,{t,icon}):'')+'</div>'
 }
 function panel(v,u,playable,state){
   const {t,esc:e,id,players}=u,b=v.board,a=b.atlas,{w,h}=b,total=w*h
   const free=a.mode==='free',hex=!free&&b.kind==='hex',levels=num(a.levels,5)||1,infinite=a.mode==='infinite'
   const pieces=a.pieces.filter(p=>p.owner===id),tile=playable&&a.tile,moves=playable&&a.moves
   const moving=moves?.findIndex?.(xs=>Object.keys(xs).length)
   const piece=state.piece??(moving>=0?moving:0),rotation=state.rotation||0,zoom=state.zoom||1
   const here=pieces[piece]?.cell,anchor=here||a.last?.cell||(infinite?a.pieces[0]?.cell||+Object.keys(a.cells)[0]:0)||1
   const top=state.floor??floorOf(b,anchor)
   const fits=tile?tile.fits[rotation]:[],choices=moves?.[piece]||{},selected=state.selected
   const cargo=a.objects.filter(o=>o.cell===here)
   const names=new Map(players.map(p=>[p.id,p.name]))
   const type=k=>a.pieceTypes?.[k]
   const pieceName=k=>type(k)?.name||'#'+(k+1)
   const person=p=>[names.get(p.owner),type(p.piece)?.name||a.pieces.some(x=>x.owner===p.owner&&x.piece)&&pieceName(p.piece)].filter(Boolean).join(' · ')
   const neighbors=new Map()
   for(const {from,to,kind} of a.links||[]){
     if(!Object.hasOwn(labels,kind))continue
     for(const [i,j] of [[from,to],[to,from]]){
       if(!neighbors.has(i))neighbors.set(i,[])
       neighbors.get(i).push({kind,to:j})
     }
   }
   function label(c,i){
     const parts=['№'+i]
     if(c?.concealed)parts.push(t('Неизвестно','Unknown'))
     else if(c){
       if(c.name||c.terrain)parts.push(c.name||AtlasArt.label(c.terrain,t))
       if(c.start){
         const who=a.starts?.flatMap((where,k)=>where===+i&&players[k]?[players[k].name]:[])
         if(c.terrain!=='start'||who?.length)parts.push(t('Старт','Start')+(who?.length?' · '+who.join(', '):''))
       }
       if(c.region)parts.push(c.region)
       if(names.has(c.owner))parts.push(t('Владелец','Owner')+' · '+names.get(c.owner))
       if(c.building)parts.push(c.building+(names.has(c.buildingOwner)?' ('+names.get(c.buildingOwner)+')':''))
     }
     return parts.join(' · ')
   }
   const routes=i=>(neighbors.get(i)||[]).map(x=>t(...labels[x.kind])+' ↔ №'+x.to).join(' · ')
   const button=(key,value,content,aria,disabled=false)=>'<button type="button" class="btn" data-at="'+key+'" data-val="'+value+'" title="'+e(aria)+'" aria-label="'+e(aria)+'"'+(disabled?' disabled':'')+'>'+content+'</button>'
   const select=(key,items,val,caption)=>'<label>'+caption+'<select data-at="'+key+'">'+items.map(([k,name])=>'<option value="'+k+'"'+(k===val?' selected':'')+'>'+e(name)+'</option>').join('')+'</select></label>'
   const confirm=(more,text)=>'<button type="button" class="btn primary" '+u.data({type:'move',step:v.step,...more})+'>'+text+'</button>'
   const current=selected&&a.cells[selected]
   const payload=tile?{place:selected,rotation}:{cell:selected,piece,...(state.carry>=0?{carry:state.carry}:{})}
   const steps=Math.max(1,num(v.node?.steps)+(type(piece)?.steps||0))
   const status=tile?t('Совместите стороны тайла','Match tile edges'):moves?t('Запас хода','Movement')+' · '+num(steps):t('Игровое поле','Board')
   const nav=infinite?button('locate',space(anchor),aimIcon,t('К фишке','Centre on token'))+
     button('search',0,findIcon,t('Найти клетку','Find a space')):''
   const control=row('<strong>'+status+'</strong>'+row(nav+button('zoom',-1,'−',t('Уменьшить','Zoom out'),zoom<=(infinite?.5:1))+
     '<span>'+Math.round(zoom*100)+'%</span>'+button('zoom',1,'+',t('Увеличить','Zoom in'),zoom>=3),'at-zoom'),'at-top')
   const search=infinite&&state.search?row('<input type="search" class="at-query" maxlength="40" aria-label="'+t('Номер или название клетки','Space number or name')+'" placeholder="'+
     t('Номер или название','Number or name')+'" value="'+e(state.query||'')+'">'+
     button('find',-1,'‹',t('Предыдущая клетка','Previous space'))+button('find',1,'›',t('Следующая клетка','Next space')),'at-seek'):''
   const destinations=Object.keys(choices)
   const jumps=destinations.some(i=>floorOf(b,i)!==floorOf(b,anchor)||infinite&&choices[i].path.some(j=>neighbors.get(j)?.some(edge=>edge.kind==='link')))
   const options=(levels>1?select('floor',range(levels).map(i=>[i,i+1]),top,t('Этаж','Floor')):'')+
     (moves&&pieces.length>1?select('piece',pieces.map((p,i)=>[i,pieceName(i)+' · №'+p.cell]),piece,t('Фишка','Piece')):'')+
     (moves&&cargo.length?select('carry',[[-1,t('Ничего','None')],...cargo.map(x=>[num(x.index),x.name])],state.carry??-1,t('Нести','Carry')):'')+
     ((free||jumps)&&destinations.length?select('destination',[[0,t('Выбрать клетку','Choose space')],...destinations.map(k=>[space(+k),label(a.cells[k],k)])],selected||0,t('Куда пойти','Destination')):'')
   const angle=hex?60:90
   const placing=tile?row('<div class="at-cell at-sample'+(hex?' at-six':'')+'" style="--at-rotation:'+angle*rotation+'deg">'+AtlasArt.tile(tile.tile)+edgeMarks(tile.tile,rotation)+'</div><strong>'+
     e(tile.tile.concealed?t('Закрытый тайл','Hidden tile'):tile.tile.name||AtlasArt.label(tile.tile.terrain,t))+' · '+num(a.remaining)+'</strong>'+button('rotate',1,'↻ '+angle+'°',t('Повернуть тайл','Rotate tile')),'at-tile'):''
   const background=Atlas.background(a.background)?'<img alt="" class="at-bg" src="'+a.background+'">':''
   function cellHtml(i,pos){
     const c=a.cells[i],ps=a.pieces.filter(p=>p.cell===i),os=a.objects.filter(o=>o.cell===i)
     const can=tile?fits.includes(i):!!choices[i]
     const desc=[label(c,i),routes(i),...ps.map(person),...os.map(o=>o.name),c?.blocked?t('Преграда','Blocked'):'',c?.item,c?.stat!=null?(v.stats?.[c.stat]||'')+' ≥ '+(c.min??0):'',c?.capacity?t('Мест ','Capacity ')+c.capacity:'',c?.portal?'↗ №'+c.portal:'',can&&!tile?t('Стоимость ','Cost ')+choices[i].cost:''].filter(Boolean).join(' · ')
     const tokens=ps.length?'<span class="at-token">'+(u.avatar?.(players.find(p=>p.id===ps[0].owner))||e(person(ps[0]).slice(0,1)))+
      (ps.length>1?'<b>×'+ps.length+'</b>':ps[0].piece?'<b>'+(num(ps[0].piece)+1)+'</b>':'')+'</span>':''
     const flag=c?.concealed?'?':c?.blocked?'×':c?.portal?'↗':os.length?'◆':!c&&can?'+':c?.cost>1?num(c.cost):neighbors.get(i)?.some(x=>x.kind==='link')?'↔':''
     const caption=[c?.building?'⌂ '+c.building:c?.name||c?.region,names.get(c?.owner??c?.buildingOwner)].filter(Boolean).join(' · ')
     const owner=players.findIndex(p=>p.id===(c?.owner??c?.buildingOwner))
     return '<button type="button" class="at-cell'+(can?' at-open':'')+(selected===i?' at-target':'')+
       (choices[selected]?.path?.includes(i)?' at-path':'')+(c?.concealed?' at-hidden':'')+(!c?' at-empty':'')+
       (i===here?' at-here':'')+(hex&&c?.edges?' at-six':'')+'" style="'+pos+';--at-rotation:'+angle*num(c?.rotation,5)+'deg" data-at="cell" data-val="'+i+'" title="'+e(desc)+'" aria-label="'+e(desc)+
       '" aria-pressed="'+(selected===i)+'">'+(c?AtlasArt.tile(c):'')+edgeMarks(c)+'<span class="at-number">'+(c?.start?'⚑ ':'')+i+'</span>'+tokens+
       (caption?'<span class="at-caption"'+(owner>=0?' style="--at-owner:hsl('+owner*137+' 95% 73%)"':'')+'>'+e(caption)+'</span>':'')+
       (flag?'<span class="at-flag">'+flag+'</span>':'')+'</button>'
   }
   const centers=new Map()
   const cols=w+(hex?.5:0),rows=hex?(.75*h+.25)*2/Math.sqrt(3):h
   const positions=infinite?'':range(total).map(j=>{
     const x=j%w,y=Math.floor(j/w),i=top*total+j+1,point=free&&AtlasArt.point(b,i)
     const px=free?Math.max(50/w,Math.min(100-50/w,+point.x||0)):100*(x+(hex?y%2*.5:0))/(w+(hex?.5:0))
     const py=free?Math.max(50/h,Math.min(100-50/h,+point.y||0)):100*y/(h+(hex?1/3:0))
     centers.set(i,{x:px*cols/100+(free?0:.5),y:py*rows/100+(free?0:hex?hexHeight/2:.5)})
     return cellHtml(i,'left:'+px+'%;top:'+py+'%')
   }).join('')
   const shape=free?' at-free':hex?' at-hex':''
   const dimensions='--at-width:'+100/cols+'%;--at-height:'+100*(hex?hexHeight:1)/rows+'%;--at-aspect:'+cols/rows*zoom+
     ';aspect-ratio:'+cols+'/'+rows+';width:'+zoom*100+'%;min-width:'+Math.ceil(cols*(a.mode==='tiles'?82:45)*zoom)+'px'
   const map=infinite?sparseMap(b,state,top,anchor,cellHtml,background,t):'<div class="at-scroll"><div class="at-grid'+shape+'" style="'+dimensions+'">'+background+positions+connections(a,centers,cols,rows)+'</div></div>'
   let action='',detail=''
   if(selected){
     const path=choices[selected]
     detail=e(label(current,selected))
     if(path)detail+=' · '+t('Стоимость ','Cost ')+num(path.cost)+' · '+path.path.map(i=>'№'+space(i)).join(' → ')
     if(current?.portal)detail+=' ↗ №'+space(current.portal)
     if(current?.item)detail+=' · '+t('Нужен предмет «','Requires “')+e(current.item)+t('»','”')
     if(current?.stat!=null)detail+=' · '+e(v.stats?.[current.stat])+' ≥ '+e(current.min??0)
     if(current?.capacity)detail+=' · '+t('Мест ','Capacity ')+num(current.capacity)
     if(current?.blocked)detail+=' · '+t('Проход закрыт','Blocked')
     const linked=routes(selected)
     if(linked)detail+=' · '+e(linked)
     for(const x of [...a.pieces.filter(p=>p.cell===selected).map(person),...a.objects.filter(o=>o.cell===selected).map(o=>o.name)])detail+=' · '+e(x)
     if(tile?fits.includes(selected):path)action=confirm(payload,(tile?t('Положить на №','Place on #'):t('Перейти на №','Move to #'))+selected)
   }
   if(tile&&!tile.fits.some(xs=>xs.length))action=confirm({place:0},t('Нет места · сбросить тайл','No fit · discard tile'))
   if(moving===-1)action=confirm({cell:0},t('Нет пути · пропустить ход','No path · skip turn'))
   const hint=detail||(tile&&!fits.length?t('Поверните тайл, чтобы совместить стороны.','Rotate to match the edges.'):playable?t('Выберите подсвеченную клетку и подтвердите ход.','Pick a highlighted space and confirm.'):t('Нажмите на клетку, чтобы узнать подробности.','Select a space for details.'))
   const notes=(a.last?.changes||[]).map(x=>[x.text,x.item,x.delta?(v.stats?.[x.stat]||'')+' '+(x.delta>0?'+':'')+x.delta:''].filter(Boolean).join(' · ')).filter(Boolean)
   const overviewLabel=t('Мини-карта. Нажмите, чтобы переместить обзор.','Map overview. Click to centre the board.')
   const mini=state.mini?'<button class="at-mini" type="button" aria-label="'+overviewLabel+'" title="'+overviewLabel+'"><canvas width="220" height="132"></canvas><span></span></button>':''
   return control+search+(options?row(options,'at-options'):'')+placing+map+'<div class="at-bottom">'+mini+'<div class="at-info" aria-live="polite"><span>'+hint+'</span>'+action+'</div></div>'+
    (notes.length?'<small>'+e(notes.join(' · '))+'</small>':'')
 }
 let previous=''
 function mount(root,s,u,busy=false){
   const el=root.querySelector('.at-game')
   if(!el)return
   const v=s.v.atlasBoard?{board:s.v.atlasBoard,stats:s.v.stats}:s.v
   const state={},panelEl=el.querySelector('.at-panel')
   const infinite=v.board.atlas.mode==='infinite',version=v.step??v.board.atlas.last?.step
   const session=s.session&&JSON.stringify([s.session,u.id])
   const past=session&&camera.session===session
   if(infinite){
     const area=el.querySelector('.at-scroll')
     state.width=area.clientWidth;state.height=area.clientHeight
   }
   if(past){
     state.zoom=camera.zoom
     if(camera.step===version)Object.assign(state,camera.state)
   }
   if(past||infinite){
     panelEl.innerHTML=panel(v,u,el.dataset.playable==='1'&&!busy,state)
     if(!infinite)el.querySelector('.at-scroll').scrollTo(camera.x,camera.y)
   }
   function storePosition(){
     if(!session)return
     const area=el.querySelector('.at-scroll')
     const {paint,width,height,mini,...saved}=state
     camera={session,step:version,zoom:state.zoom,x:area.scrollLeft,y:area.scrollTop,state:saved}
   }
   if(infinite)bindViewport(el,state,redraw,storePosition,busy)
   else el.addEventListener('scroll',storePosition,true)
   const clip=v.board.atlas.clip,step=v.board.atlas.last?.step||0,key=s.session+'|'+step
   if(u.id&&v.board.atlas.hasMedia&&!s.paused){
     RouteClips.mount(el,{step,clip},s.session,u.t,previous!==key)
     previous=key
   }
   function redraw(key,val){
     const scroll=el.querySelector('.at-scroll'),{scrollLeft,scrollTop}=scroll
     const query=el.querySelector('.at-query')
     if(query)state.query=query.value
     if(key==='floor'||key==='piece')delete state.center
     if(key==='piece'){state.floor=undefined;state.carry=-1}
     if(key==='rotate')state.rotation=((state.rotation||0)+1)%v.board.atlas.tile.fits.length
     else if(key==='zoom')state.zoom=Math.max(infinite?.5:1,Math.min(3,(state.zoom||1)+val*.25))
     else if(key==='search')state.search=!state.search
     else if(key==='find'||key==='locate'){
       const cells=v.board.atlas.cells
       if(key==='find'){
         const q=state.query.trim().toLowerCase().replace(/^№\s*/,'')
         const ids=Object.keys(cells).map(Number).filter(i=>space(i)&&(!q||String(i)===q||[cells[i].name,cells[i].region,cells[i].building].some(name=>name?.toLowerCase().includes(q))))
         if(!ids.length){
           query.setCustomValidity(u.t('Такой клетки нет','No matching space'));query.reportValidity()
           return
         }
         const at=ids.indexOf(state.selected)
         state.selected=ids[at<0?(val===1?0:ids.length-1):(at+val+ids.length)%ids.length]
       }else delete state.selected
       const target=key==='find'?state.selected:val
       if(!cells[target])return
       state.center=pointOf(v.board,cells[target]);state.floor=floorOf(v.board,target)
     }
     else if(key==='cell'||key==='destination'){
       state.selected=val
       if(key==='destination'&&val){
         state.floor=floorOf(v.board,val)
         if(infinite)state.center=pointOf(v.board,v.board.atlas.cells[val])
       }
     }
     else state[key]=val
     if(['floor','piece','rotate'].includes(key))delete state.selected
     panelEl.innerHTML=panel(v,u,el.dataset.playable==='1'&&!busy,state)
     const area=el.querySelector('.at-scroll')
     if(infinite)state.paint(area)
     else area.scrollTo(scrollLeft,scrollTop)
     storePosition()
     const focus=key==='search'&&state.search?el.querySelector('.at-query'):el.querySelector('[data-at="'+key+'"][data-val="'+val+'"]')||el.querySelector('[data-at="'+key+'"]')
     focus?.focus({preventScroll:true})
   }
   el.onclick=ev=>{
     if(ev.target.closest('.at-mini')&&!busy&&state.mini){
       ev.stopPropagation();redraw('locate',state.mini.pick(ev));return
     }
     const btn=ev.target.closest('button[data-at]')
     if(btn&&!busy){ev.stopPropagation();redraw(btn.dataset.at,+btn.dataset.val)}
   }
   el.onchange=ev=>{if(ev.target.matches('select[data-at]')&&!busy)redraw(ev.target.dataset.at,+ev.target.value)}
 }
 function bindViewport(el,state,redraw,store,busy){
   const area=()=>el.querySelector('.at-sparse')
   const unit=()=>base*(state.zoom||1)
   const observer=new ResizeObserver(()=>{
     if(!el.isConnected){observer.disconnect();return}
     state.paint(area())
   })
   observer.observe(el.querySelector('.at-panel'))
   if(busy)return
   const pointers=new Map()
   let drag,frame=0
   function pinch(){
     const [a,b]=pointers.values()
     return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,d:Math.max(1,Math.hypot(a.x-b.x,a.y-b.y))}
   }
   function zoom(factor,now,prev=now){
     const rect=area().getBoundingClientRect(),x=rect.x+rect.width/2,y=rect.y+rect.height/2,prior=unit()
     state.zoom=Math.max(.5,Math.min(3,(state.zoom||1)*factor))
     state.center.x+=(prev.x-x)/prior-(now.x-x)/unit()
     state.center.y+=(prev.y-y)/prior-(now.y-y)/unit()
     pan(0,0)
   }
   function pan(x,y){
     state.center.x-=x/unit()
     state.center.y-=y/unit()
     if(!frame)frame=requestAnimationFrame(()=>{
       frame=0
       if(!el.isConnected)return
       state.paint(area());store()
     })
   }
   el.addEventListener('pointerdown',ev=>{
     if(ev.button!==0||!ev.target.closest('.at-sparse')||pointers.size>=2)return
     pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
     if(pointers.size===2){
       for(const id of pointers.keys())el.setPointerCapture(id)
       drag={pinch:pinch()}
     }else drag={x:ev.clientX,y:ev.clientY}
   })
   el.addEventListener('pointermove',ev=>{
     if(!pointers.has(ev.pointerId)||!ev.buttons)return
     pointers.set(ev.pointerId,{x:ev.clientX,y:ev.clientY})
     if(pointers.size===2){
       const next=pinch()
       zoom(next.d/drag.pinch.d,next,drag.pinch)
       drag.pinch=next
       return
     }
     const x=ev.clientX-drag.x,y=ev.clientY-drag.y
     if(!drag.active){
       if(Math.hypot(x,y)<5)return
       drag.active=true
       el.setPointerCapture(ev.pointerId)
       area().classList.add('at-drag')
     }
     drag.x=ev.clientX;drag.y=ev.clientY
     pan(x,y)
   })
   const end=ev=>{
     if(ev.type==='lostpointercapture'&&ev.target!==el||!pointers.delete(ev.pointerId))return
     drag=pointers.values().next().value
     area().classList.remove('at-drag')
   }
   for(const event of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(event,end)
   el.addEventListener('pointerleave',end)
   el.addEventListener('input',ev=>{if(ev.target.matches('.at-query'))ev.target.setCustomValidity('')})
   el.addEventListener('keydown',ev=>{
     if(ev.target.matches('.at-query')&&ev.key==='Enter'){
       ev.preventDefault();redraw('find',1);return
     }
     if(!ev.target.closest('.at-sparse'))return
     const dir={ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[1,0],ArrowRight:[-1,0]}[ev.key]
     if(dir){
       const step=area().querySelector('.at-hex')?stride:1
       ev.preventDefault();area().focus({preventScroll:true});pan(dir[0]*unit(),dir[1]*unit()*step)
     }
   })
   el.addEventListener('wheel',ev=>{
     if(ev.ctrlKey||ev.metaKey||!ev.deltaY||!ev.target.closest('.at-sparse')||pointers.size)return
     ev.preventDefault()
     const amount=-ev.deltaY*(ev.deltaMode ? .04 : .0018)
     zoom(Math.exp(Math.max(-.4,Math.min(.4,amount))),{x:ev.clientX,y:ev.clientY})
   },{passive:false})
 }
 let camera={}
 window.AtlasPlay={render,mount}
})()
