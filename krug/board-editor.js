'use strict'
// A board remains the small {kind,w,h} from v1 until the author uses an atlas feature.
;(()=>{
 const defaults=()=>({mode:'grid',levels:1,fog:false,vision:1,pieces:1,start:1,cells:{},objects:[],deck:[]})
 const slots=(n,fn)=>Array.from({length:n},(_,i)=>fn(i)).join('')
 const numbers=(lo,hi)=>Object.fromEntries(Array.from({length:hi-lo+1},(_,i)=>[i+lo,i+lo]))
 const within=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
 const all=a=>[...Object.values(a.cells),...a.deck,...(a.brushes||[]).map(b=>b.cell)]
 const events=['enter','stop','exit']
 const room=a=>340000-JSON.stringify(a).length
 function prune(a){
   if(!a.clips)return
   const used=new Set(all(a).map(c=>c.clip))
   for(const id of Object.keys(a.clips))if(!used.has(id))delete a.clips[id]
   if(!Object.keys(a.clips).length)delete a.clips
 }
 const tools={
   copy:'M9 8h11v13H9zM5 16H3V3h11v2',
   hand:'M8 11V5a1.5 1.5 0 0 1 3 0v5-7a1.5 1.5 0 0 1 3 0v7-5a1.5 1.5 0 0 1 3 0v6-3a1.5 1.5 0 0 1 3 0v7c0 4-2 7-7 7-3 0-5-1-7-4l-3-5c-1-2 1-3 2-2l3 3Z',
   fit:'M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5M9 9h6v6H9Z',
   select:'M5 3l15 10-7 1-3 7Z',
   brush:'M9 13 18 3q4-2 3 2L12 16M12 16c0 5-6 5-10 5 5-3 0-8 7-8Z',
   fill:'M3 11 12 3l9 9-9 9ZM9 8 4 3M5 13h14M21 16q-4 5 0 5t0-5Z',
   erase:'M3 15 15 3l6 6-12 12H8ZM9 9l6 6m-6 6h12'
 }
 window.createBoardEditor=function({root,t,esc,icon,show,preview,pack,before,save,finish}){
   const $=s=>root.querySelector(s),board=()=>pack().board
   const sparse=()=>board().atlas?.mode==='infinite'||board().kind==='hex'&&(board().atlas?.mode||'grid')==='grid'
   const blankEdges=()=>board().kind==='hex'?'******':'****'
   // Opening an old board is read-only until the first edit.
   let oldGrid,converted
   function layout(){
     const b=board()
     if(!sparse()||b.atlas?.mode==='infinite')return b
     if(oldGrid!==b){oldGrid=b;converted=Atlas.infinite(b)}
     return converted
   }
   const atlas=()=>({...defaults(),...layout().atlas})
   function edit(){
     if(sparse()&&board().atlas?.mode!=='infinite')pack().board=layout()
     const a=board().atlas??={}
     for(const [k,v] of Object.entries(defaults()))a[k]??=v
     return a
   }
   const count=()=>board().w*board().h,max=()=>sparse()?2147483647:count()*atlas().levels
   const onFloor=(a,f=floor)=>Object.keys(a.cells).filter(id=>(a.cells[id].level||0)===f).map(Number)
   const references=()=>all(atlas()).flatMap(c=>[c,...events.map(k=>c[k]).filter(Boolean)])
   const names=()=>({select:t('Выбор','Select'),brush:t('Кисть','Brush'),fill:t('Заливка','Fill'),erase:t('Ластик','Erase')})
   const kinds=()=>({none:t('Без поля','No board'),squareInfinite:t('Квадраты ∞','Squares ∞'),hex:t('Гексы ∞','Hexagons ∞'),square:t('Сетка','Fixed grid'),free:t('Свободное','Free layout'),tiles:t('Тайлы','Tiles'),hexTiles:t('Гекс-тайлы','Hex tiles')})
   const terrain=key=>AtlasArt.label(key,t)
   const hint=s=>'<small>'+esc(s)+'</small>'
   const iconFor=i=>tools[i]?'<svg aria-hidden="true" class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+tools[i]+'"/></svg>':i?icon(i):''
   function btn(key,text,i='',attrs='',extra=''){
     return '<button type="button" class="btn '+extra+'" data-be="'+esc(key)+'" '+attrs+'>'+iconFor(i)+(text?'<span>'+esc(text)+'</span>':'')+'</button>'
   }
   const pressed=v=>'aria-pressed="'+v+'"'
   const aria=s=>'aria-label="'+esc(s)+'" title="'+esc(s)+'"'
   const tool=(key,text,i,disabled=false)=>btn(key,'',i,aria(text)+(disabled?' disabled':''),'be-icon')
   function field(k,label,v,spec=40,attrs=''){
     const bind=k.startsWith('board.')?'data-bind':'data-bef'
     const a=bind+'="'+esc(k)+'" '+attrs
     let control
     if(typeof spec==='number')control=spec>90?'<textarea '+a+' maxlength="'+spec+'">'+esc(v)+'</textarea>':
      '<input type="text" '+a+' maxlength="'+spec+'" value="'+esc(v)+'">'
     else if(Array.isArray(spec))control='<input type="number" '+a+' min="'+spec[0]+'" max="'+spec[1]+'" value="'+esc(v)+'">'
     else control='<select '+a+'>'+Object.entries(spec).map(([key,title])=>'<option value="'+esc(key)+'"'+(String(v)===key?' selected':'')+'>'+esc(title)+'</option>').join('')+'</select>'
     return '<label class="field"><span>'+esc(label)+'</span>'+control+'</label>'
   }
   const check=(key,label,value)=>'<label class="be-check"><input type="checkbox" data-bef="'+key+'"'+(value?' checked':'')+'>'+esc(label)+'</label>'
   const pair=(x,y)=>'<div class="be-pair">'+x+y+'</div>'
   const fold=(k,title,html)=>'<details data-be-fold="'+k+'"><summary>'+esc(title)+'</summary><div class="stack">'+html+'</div></details>'
   const upload=(k,label,image)=>'<div class="be-upload">'+
     '<input type="file" data-be-file="'+k+'" hidden accept="image/jpeg,image/png,image/webp">'+btn('upload:'+k,label,'upload')+
     (image?tool('crop:'+k,t('Кадрировать','Crop'),'crop')+tool('remove:'+k,t('Убрать фото','Remove image'),'close'):'')+'</div>'
   let sel,floor,tab,mode,brush,z,deck,drag,pending,seed,stroke,firstRender
   let group,clipboard,action,anchor,layers,brushName,preset,audit,unreachable
   const clone=value=>JSON.parse(JSON.stringify(value))
   const canvas=window.createHexCanvas({root,t,board:layout,level:()=>floor,tool:()=>mode,face:cellHtml,
     preview:()=>mode==='brush'||mode==='fill'?AtlasArt.tile(brush):'',
     begin:beginStroke,stamp,finish:commit,pick,links:drawLinks,mini:()=>layers.map,background:()=>layers.land})
   function reset(){
     layers={land:true,buildings:true,objects:true,characters:true,map:false}
     group=new Set();clipboard=null;action='group';anchor=0;brushName='';preset=null
     canvas.reset();oldGrid=converted=stroke=null;firstRender=true
     pending?.abort()
     pending=null;sel=1;floor=0;tab='paint';mode='select';brush={terrain:'forest'};z=100;deck=-1;drag=null;seed=1
   }
   reset()
   const active=a=>deck>=0?a.deck[deck]:a.cells[sel]||{}
   const mutate=a=>deck>=0?a.deck[deck]:a.cells[sel]??={}
   function cellHtml(n){
     const a=atlas(),c=a.cells[n],obj=a.objects.findIndex(x=>x.cell===n)
     const seats=(a.starts||[]).flatMap((start,i)=>start===n?[i+1]:[])
     const empty=a.mode==='tiles'&&!c&&n!==a.start&&!seats.length
     const marked=[c?.name||terrain(c?.terrain),n===a.start?t('Старт','Start'):'',c?.blocked?t('Закрыта','Blocked'):'',obj>=0?a.objects[obj].name:'',c?.building,c?.region,
       seats.length?t('Игроки ','Players ')+seats.join(', '):'',unreachable.has(n)?t('Нет пути','No path'):''].filter(Boolean)
     const label=[n,...marked].join(' · ')
     const status=c?.blocked?'lock':c?.portal?'enter':c?.clip?'video':c?.hidden?'moon':events.some(k=>c?.[k])?'spark':''
     const marker=status?icon(status):c?.cost>1?esc(c.cost):''
     const badge=obj>=0&&layers.objects?'<span class="be-pawn"'+(tab==='tools'?'':' data-be-obj="'+obj+'"')+'>'+icon('person')+'</span>':layers.characters&&(n===a.start||seats.length)?
       '<span class="be-pawn be-start">'+(seats.length?seats.length===1?seats[0]:'×'+seats.length:icon('flag'))+'</span>':''
     const selected=tab==='tools'?action==='group'||action==='paste'?group.has(n):anchor===n:n===sel&&deck<0
     const building=c?.building&&layers.buildings?'<span class="be-building">'+icon('home')+'</span>':''
     return '<button type="button" data-be-cell="'+n+'" '+aria(label)+' '+pressed(selected)+' class="be-cell'+(unreachable.has(n)?' be-unreachable':'')+(empty?' be-empty':'')+'"><span class="be-face">'+
      (layers.land?AtlasArt.tile(c):'')+building+(empty?'':badge)+'<b>'+n+'</b>'+(marker?'<span class="be-status">'+marker+'</span>':'')+'</span></button>'
   }
   function scene(contentOnly=false){
     if(sparse())return canvas.markup()
     const b=board(),{w,h}=b,a=atlas(),free=a.mode==='free'
     const hex=b.kind==='hex',cols=hex?w+.5:w,rows=hex?(.75*h+.25)*2/Math.sqrt(3):h,ratio=cols/rows
     const coords=new Map()
     const bg=layers.land&&!!a.background&&Atlas.background(a.background)
     const content=slots(w*h,i=>{
       const n=floor*w*h+i+1,r=Math.floor(i/w)
       const {x,y}=free?AtlasArt.point(b,n):{x:(i%w+.5+(hex&&(r&1)?.5:0))*100/cols,y:hex?(r*.75+.5)*100/(h*.75+.25):(r+.5)*100/rows}
       coords.set(n,[x*cols,y*rows])
       const size=free ? .72 : 1
       return '<div class="be-slot" style="left:'+Number(x)+'%;top:'+Number(y)+'%;width:'+(100*size/cols)+'%;height:'+(size*100/(hex?.75*h+.25:rows))+'%">'+cellHtml(n)+'</div>'
     })
     const map=(bg?'<img class="be-bg" alt="" draggable="false" src="'+a.background+'">':'')+content+drawLinks(id=>coords.get(id),100,'viewBox="0 0 '+cols*100+' '+rows*100+'"')
     if(contentOnly)return map
     const minWidth=cols*(free?49:36)
     return '<div class="be-view" data-tool="'+mode+'"><div class="be-paper"><div class="be-map'+(hex?' be-hex':'')+(free?' be-free':'')+(bg?' be-photo':'')+'" style="--be-ratio:'+ratio+';--be-min:'+minWidth+'px;--be-zoom:'+z/100+'">'+map+'</div></div></div>'
   }
   function drawLinks(point,width,view=''){
     const list=atlas().links
     if(!list?.length||!layers.buildings)return ''
     const lines=list.map(({from,to,kind})=>{
       const a=point(from),b=point(to)
       if(!a||!b)return ''
       let [x,y]=a,[x2,y2]=b
       const dx=x2-x,dy=y2-y
       if(kind==='wall'){
         const k=board().kind==='hex'?.24:.4
         x+=dx/2+dy*k;y+=dy/2-dx*k;x2-=dx/2+dy*k;y2-=dy/2-dx*k
       }else{
         const k=Math.min(.39,width*(kind==='link'?.54:.24)/(Math.hypot(dx,dy)||1))
         x+=dx*k;y+=dy*k;x2-=dx*k;y2-=dy*k
       }
       return '<line class="be-'+kind+'" x1="'+x+'" y1="'+y+'" x2="'+x2+'" y2="'+y2+'"/>'
     }).join('')
     return '<svg class="be-lines" width="100%" height="100%" '+view+' aria-hidden="true" stroke-width="'+within(width*.085,2,10)+'">'+lines+'</svg>'
   }
   function layerControls(){
     const toggle=(key,name)=>check('layer.'+key,name,layers[key])
     const list=toggle('land',t('Ландшафт','Terrain'))+toggle('buildings',t('Постройки и связи','Buildings & links'))+
       toggle('objects',t('Объекты','Objects'))+toggle('characters',t('Персонажи','Characters'))
     const issues=audit.unreachableGoals.length?t('Недоступно финишей','Unreachable goals')+' · '+audit.unreachableGoals.length:
       unreachable.size?t('Нет пути','No path')+' · '+unreachable.size:''
     return '<div class="be-options">'+btn('layers',t('Слои','Layers'),'grid',pressed(layers.open===true))+
       (sparse()?btn('minimap',t('Мини-карта','Minimap'),'fit',pressed(layers.map)):'')+
       (issues?btn('issue',issues,'flag','','be-warning'):'')+'</div>'+
       (layers.open?'<div class="be-layers">'+list+'</div>':'')
   }
   function starts(a){
     const seats=a.starts||[]
     return fold('starts',t('Старт по игрокам','Starting spaces')+(seats.length?' · '+seats.length:''),
       hint(t('Выберите клетку и назначьте её игроку. Остальные начнут с общего старта.','Select a space and assign it to a player. Others use the common start.'))+
       seats.map((n,i)=>'<div class="be-row">'+field('seat.'+i,t('Игрок ','Player ')+(i+1),n,[1,max()])+
         btn('seat:'+i,'→ '+sel,'',aria(t('Назначить клетку ','Assign space ')+sel)+(!sel?' disabled':''))+'</div>').join('')+
       pair(btn('seat:'+seats.length,t('Ещё игрок','Add player'),'plus',!sel||seats.length>=12?'disabled':''),
         btn('removeSeat',t('Убрать','Remove'),'minus',!seats.length?'disabled':'')))
   }
   function savedBrushes(){
     const brushes=atlas().brushes||[]
     if(!brushes.length)return ''
     return '<div class="stack compact"><b>'+t('Мои кисти','My brushes')+'</b>'+
       brushes.map((b,i)=>'<div class="be-row">'+btn('useBrush:'+i,b.name,'brush',pressed(preset===b&&['brush','fill'].includes(mode)))+
         tool('dropBrush:'+i,t('Удалить кисть ','Delete brush ')+b.name,'trash')+'</div>').join('')+'</div>'
   }
   const linkNames=()=>({road:t('Дорога','Road'),river:t('Река','River'),wall:t('Стена','Wall'),link:t('Переход','Link')})
   function toolHint(){
     if(action==='group')return t('Нажмите на несколько клеток. Повторное нажатие снимает выделение.','Select spaces one by one. Tap again to deselect.')
     if(action==='paste')return t('Укажите место для первой клетки группы. Вся группа разместится относительно неё.','Pick the destination for the first space. Other spaces follow its position.')
     return anchor?t('Выберите вторую клетку для связи с № ','Select a second space to connect with #')+anchor:
       t('Выберите две клетки. Новая связь заменит прежнюю между ними.','Select two spaces. A new connection replaces their existing one.')
   }
   function groupTools(){
     const a=atlas(),names=linkNames()
     const info={road:t('Путь за 1 шаг.','Costs 1 step.'),river:t('Переход стоит на 1 шаг больше.','Costs 1 extra step.'),
       wall:t('Блокирует проход в обе стороны.','Blocks both directions.'),link:t('Переход между любыми клетками, даже на разных этажах.','Connect any two spaces, even across levels.')}
     return '<h3>'+t('Группа клеток','Selected spaces')+' · '+group.size+'</h3>'+
       pair(btn('action:group',t('Выделить','Select'),'select',pressed(action==='group')),
         btn('unselect',t('Снять','Deselect'),'close',!group.size?'disabled':''))+
       pair(btn('copy',t('Копировать','Copy'),'copy',!group.size?'disabled':''),
         btn('action:paste',t('Вставить','Paste')+(clipboard?' · '+clipboard.cells.length:''),'',pressed(action==='paste')+(!clipboard?' disabled':'')))+
       '<h3>'+t('Связи','Connections')+' · '+(a.links?.length||0)+'</h3>'+
       '<div class="be-pair">'+Object.entries(names).map(([k,name])=>btn('action:'+k,name,'',pressed(action===k),'be-key be-'+k)).join('')+'</div>'+
       hint((info[action]?info[action]+' ':'')+toolHint())+
       (a.links||[]).map(({from,to,kind},i)=>'<div class="be-row">'+btn('locate:'+from,names[kind]+' · '+from+' ↔ '+to,'','','be-key be-'+kind)+
         tool('unlink:'+i,t('Убрать связь ','Remove connection ')+from+' ↔ '+to,'trash')+'</div>').join('')
   }
   function pick(n,coords){
     if(tab!=='tools'){if(n)choose(n,tab!=='settings'&&tab!=='deck');return}
     if(action==='paste')return paste(coords||AtlasEdit.position(layout(),n))
     if(!n)return
     if(action==='group'){
       if(group.has(n))group.delete(n)
       else group.add(n)
     }else if(!anchor||n===anchor){
       anchor=n===anchor?0:n
     }else{
       if(action!=='link'&&!Atlas.neighbors(layout(),anchor).includes(n))return show(t('Выберите соседнюю клетку. Для дальних клеток есть «Переход».','Select a neighbour or use Link for distant spaces.'))
       const links=(atlas().links||[]).filter(l=>!(l.from===n&&l.to===anchor||l.from===anchor&&l.to===n))
       if(links.length>=4096)return show(t('Слишком много связей.','Too many connections.'))
       links.push({from:anchor,to:n,kind:action})
       before();edit().links=links;anchor=0;sel=n
       return commit()
     }
     sel=n;refresh()
   }
   function locate(id){
     sel=id;floor=sparse()?atlas().cells[id].level||0:Math.floor((id-1)/count())
     refresh()
     if(sparse())canvas.locate(id)
     else $('[data-be-cell="'+id+'"]')?.scrollIntoView({block:'nearest',inline:'nearest'})
   }
   function copy(){
     clipboard=AtlasEdit.copy(layout(),[...group])
     if(!clipboard)return
     action='paste';anchor=0;refresh()
   }
   function paste(to){
     const reserved=pack().nodes.filter(n=>n.source==='cell').map(n=>n.amount)
     const result=AtlasEdit.paste(layout(),clipboard,{...to,level:floor},reserved)
     if(result.error)return show(({
       bounds:t('Для группы не хватает места. Выберите другую клетку.','This group does not fit here. Try a different space.'),
       occupied:t('Здесь уже есть клетки. Выберите свободное место.','Some spaces are occupied. Choose an empty area.'),
       clip:t('Клип группы удалён. Скопируйте клетки заново.','A media clip was removed. Copy the group again.'),
       limit:t('Для этой группы не хватает места в проекте.','Not enough room in the project for this group.')
     })[result.error]||t('Скопируйте клетки заново.','Copy the group again.'))
     before()
     board().atlas=result.atlas;sel=result.ids[0];group=new Set(result.ids);action='group'
     commit()
   }
   function remapRefs(a,remap){
     if(a.starts)a.starts=a.starts.map(n=>remap(n)||a.start)
     if(a.links)a.links=a.links.map(l=>({...l,from:remap(l.from),to:remap(l.to)})).filter(l=>l.from&&l.to)
   }
   function palette(){
     const color=t('Цвет кисти','Brush color')
     return '<div class="be-tools">'+Object.entries({...names(),...(sparse()?{hand:t('Рука','Pan')}:{})}).map(([k,label])=>btn('mode:'+k,label,k,pressed(mode===k))).join('')+'</div>'+
     '<div class="be-tiles">'+AtlasArt.terrains.map(k=>'<button type="button" data-be="paint:'+k+'" '+pressed(!preset&&brush.terrain===k&&['brush','fill'].includes(mode))+'><i>'+AtlasArt.tile({terrain:k})+'</i><span>'+terrain(k)+'</span></button>').join('')+'</div>'+
     '<div class="be-custom"><label class="be-color" '+aria(color)+'><input type="color" data-bef="brush" value="'+(brush.color||'#9f7fe5')+'"></label>'+
     btn('paint:color',t('Свой цвет','Custom color'),'',pressed(!!brush.color&&mode==='brush'))+
     btn('upload:stamp',t('Свой тайл','Custom tile'),'upload',pressed(!!brush.image&&mode==='brush'))+
     '<input type="file" data-be-file="stamp" hidden accept="image/jpeg,image/png,image/webp"></div>'+
     (brush.image?'<span class="be-thumb">'+AtlasArt.tile(brush)+'</span>':'')+
     savedBrushes()+
     btn('generate',t('Создать ландшафт','Generate terrain'),'spark')+
     hint(sparse()?t('Рисуйте в любом направлении. Первая клетка станет стартом. Выберите «Финиш», чтобы отметить цель.','Paint in any direction. The first space is the start. Use Finish to mark the goal.'):
       t('Кисть меняет рисунок, ластик убирает все свойства клетки. Для настройки выберите клетку стрелкой.','Brush changes artwork. Eraser clears a space and its settings. Select a space to edit its rules.'))
   }
   function settings(){
     const a=atlas()
     return upload('background',a.background?t('Заменить фон','Replace background'):t('Фото под сеткой','Board photo'),a.background)+
       pair(field('a.start',t('Старт','Start'),a.start,[1,max()]),field('a.pieces',t('Фишек на игрока','Pieces per player'),a.pieces,numbers(1,5)))+
       starts(a)+
       check('a.fog',t('Туман войны','Fog of war'),a.fog)+
       (a.fog?field('a.vision',t('Радиус обзора','Sight radius'),a.vision,numbers(0,10)):'')+
       '<div class="be-actions">'+btn('generate',t('Создать ландшафт','Generate terrain'),'spark')+field('seed',t('Номер карты','Seed'),seed,[1,999999])+'</div>'+
       '<h3>'+t('Объекты','Objects')+'</h3>'+hint(t('Добавьте объект на выбранную клетку. Перетащите его за значок или задайте номер клетки.','Add an object to the selected space. Drag its marker or set the space number.'))+
       a.objects.map((o,i)=>'<div class="be-object">'+field('o.'+i+'.name',t('Название','Name'),o.name)+field('o.'+i+'.cell',t('Клетка','Space'),o.cell,[1,max()])+tool('drop:'+i,t('Убрать объект','Remove object'),'trash')+'</div>').join('')+
       btn('object',sel?t('Объект на клетке ','Add object on ')+sel:t('Сначала нарисуйте клетку','Paint a space first'),'plus',!sel||a.objects.length>=24?'disabled':'')+
       btn('clear',t('Очистить этаж','Clear floor'),'trash','','danger')
   }
   function rules(c){
     const stats=Object.fromEntries(pack().stats.map((s,i)=>[i,s.name]))
     const options={...stats,'':t('Любая','Any')}
     const event=(k,title)=>{
       const v=c[k]||{},p='c.'+k+'.'
       return fold(k,title+(c[k]?' •':''),field(p+'text',t('Сообщение','Message'),v.text||'',160)+
        field(p+'item',t('Выдать предмет','Give item'),v.item||'',40,'list="st-items"')+
        field(p+'stat',t('Изменить шкалу','Modify stat'),v.stat??'',{...stats,'':t('Без изменения','No change')})+
        (v.stat!=null?field(p+'delta',t('На сколько','Amount'),v.delta??1,[-999,999]):'')+
        check(p+'random',t('Случайно, шанс 50%','Random, 50% chance'),v.random)+
        btn('unset:'+k,t('Сбросить событие','Clear event'),'close'))
     }
     return pair(field('c.cost',t('Цена хода','Step cost'),c.cost??1,[1,10]),field('c.capacity',t('Вместимость','Capacity'),c.capacity??0,[0,60]))+
      hint(t('Вместимость 0 снимает ограничение на фишки.','Set capacity to 0 for unlimited pieces.'))+
      pair(check('c.blocked',t('Закрыта','Blocked'),c.blocked),check('c.hidden',t('Скрыта','Hidden'),c.hidden))+
      fold('gate',t('Условия входа и портал','Entry rules and portal'),
        field('c.item',t('Нужен предмет','Required item'),c.item||'',40,'list="st-items"')+
        field('c.stat',t('Характеристика','Stat'),c.stat??'',options)+
        (c.stat!=null?field('c.min',t('Не меньше','Minimum'),c.min??0,[-999,999]):'')+
        field('c.portal',t('Портал на клетку','Portal destination'),c.portal??'',[1,max()],'placeholder="'+t('Нет','None')+'"'))+
      event('enter',t('При входе','On entry'))+event('stop',t('При остановке','On stop'))+event('exit',t('При выходе','On exit'))+
      fold('media',t('Звук и видео','Audio and video'),media(c))
   }
   function media(c){
     const a=atlas(),clip=a.clips?.[c.clip]
     const files=['audio','video'].map(k=>'<input hidden type="file" data-be-file="'+k+'" accept="'+(k==='audio'?'audio/wav,audio/mpeg,.wav,.mp3':'video/mp4,video/webm')+'">').join('')
     return files+(clip?RouteClips.controls(clip,{t,icon},true).replace('data-re="clip-remove"','data-be="unset:clip"')+field('c.playback',t('У кого играет','Play for'),c.playback||'all',{all:t('У всех','Everyone'),host:t('У ведущего','Host only')}):
      pair(btn('upload:audio',t('Звук','Audio'),'audio'),btn('upload:video',t('Видео','Video'),'video'))+
      hint(t('Короткий файл WAV, MP3, MP4 или WebM.','A short WAV, MP3, MP4 or WebM file.')))+
      (a.clips?field('reuse',t('Из проекта','From project'),c.clip||'',{'':t('Выберите клип','Select clip'),...Object.fromEntries(Object.entries(a.clips).map(([id,f],i)=>[id,(i+1)+' · '+RouteClips.label(f,t)]))}):'')
   }

   function edges(c){
     const labels=board().kind==='hex'?['↗ NE','→ E','↘ SE','↙ SW','← W','↖ NW']:[t('Север','North'),t('Восток','East'),t('Юг','South'),t('Запад','West')]
     return '<div class="stack compact"><b>'+t('Стыковка сторон','Matching edges')+'</b>'+
       '<div class="be-sides">'+labels.map((s,i)=>
        field('edge.'+i,s,(c.edges||blankEdges())[i],1,'pattern="[a-zA-Z0-9*]" autocapitalize="characters"')).join('')+'</div>'+
        hint(t('Соседние стороны должны совпасть. Задайте букву A–Z или цифру. Звёздочка подходит к любой стороне.','Match adjacent edges using A–Z or a digit. An asterisk matches any edge.'))+'</div>'
   }
   function inspector(){
     if(sparse()&&!sel)return hint(t('На этом этаже ещё нет клеток. Выберите кисть и нарисуйте первую.','No spaces on this level yet. Choose the brush and paint your first one.'))+btn('tab:paint',t('К кистям','Paint'),'brush')
     const a=atlas(),c=active(a),tile=deck>=0,point=AtlasArt.point(board(),sel)
     const free=a.mode==='free',name=field('c.name',t('Название','Name'),c.name||'')
     return '<div class="be-heading"><span class="be-thumb">'+AtlasArt.tile(c)+'</span><h3>'+(tile?t('Тайл ','Tile ')+(deck+1):free?t('Свойства клетки','Space properties'):t('Клетка ','Space ')+sel)+'</h3>'+
       (tile?tool('back',t('К колоде','Back to deck'),'back'):tool('erase',t('Очистить клетку','Clear space'),'trash'))+'</div>'+
       (free?pair(field('pick',t('Номер клетки','Space number'),sel,numbers(floor*count()+1,(floor+1)*count())),name):name)+
       pair(field('c.region',t('Область','Region'),c.region||''),field('c.building',t('Постройка','Building'),c.building||''))+
       fold('preset',t('Сохранить как кисть','Save as brush'),field('brushName',t('Имя кисти','Brush name'),brushName||c.name||terrain(c.terrain))+
         hint(t('Кисть переносит рисунок, свойства и события. Координаты и портал останутся на месте.','Copy the artwork, settings and events. Coordinates and portals stay in place.'))+
         btn('saveBrush',t('Сохранить кисть','Save brush'),'plus',a.brushes?.length>=64?'disabled':''))+
       '<div class="be-look">'+field('c.terrain',t('Рисунок','Artwork'),c.terrain||'',Object.fromEntries(['',...AtlasArt.terrains].map(k=>[k,terrain(k)])))+
       '<label class="field"><span>'+t('Цвет','Color')+'</span><input type="color" data-bef="c.color" value="'+(c.color||'#99cf88')+'"></label>'+
       tool('unset:color',t('Сбросить цвет','Reset color'),'close',!c.color)+'</div>'+
       upload('image',c.image?t('Заменить фото','Replace image'):t('Своё изображение','Custom image'),c.image)+
       (a.mode==='tiles'?edges(c):'')+
       (a.mode==='free'?pair(field('c.x','X, %',+point.x.toFixed(2),[0,100],'step="0.01"'),field('c.y','Y, %',+point.y.toFixed(2),[0,100],'step="0.01"')):'')+
       (!tile?btn('start',a.start===sel?t('Стартовая клетка','Starting space'):t('Назначить стартом','Set as start'),'flag',pressed(a.start===sel))+
         btn('connect',t('Провести связь','Connect spaces'),'link'):'')+rules(c)+
       (tile?btn('deleteTile',t('Удалить из колоды','Remove from deck'),'trash','','danger'):'')
   }
   // Keep starts, objects and portal endpoints on the table when preparing a deck.
   function looseTiles(a){
     const anchors=new Set([a.start,...(a.starts||[]),...(a.links||[]).flatMap(l=>[l.from,l.to]),...a.objects.map(o=>o.cell)])
     for(const c of all(a))if(c.portal)anchors.add(c.portal)
     return Object.keys(a.cells).filter(i=>!anchors.has(+i)&&!a.cells[i].portal).slice(0,100-a.deck.length)
   }
   function deckList(){
     const a=atlas()
     const loose=looseTiles(a).length
     return '<h3>'+t('Колода тайлов','Tile deck')+' · '+a.deck.length+'</h3>'+
       hint(t('Рисуйте начальные тайлы на поле. В партии игроки будут открывать тайлы из колоды, поворачивать и ставить их рядом с уже выложенными.','Paint the starting tiles on the board. During play, draw, rotate and place tiles next to existing ones.'))+
       (loose?btn('prepare',t('Перенести в колоду','Move to deck')+' · '+loose,'cards','','primary')+
        hint(t('Старты, связи, объекты и порталы останутся на поле. Остальные тайлы уйдут в колоду.','Keep starts, connections, objects and portals on the board. Move other tiles into the deck.')):'')+
       btn('append',t('Скопировать клетку ','Copy space ')+sel,'plus',a.deck.length>=100?'disabled':'')+
       btn('newTile',t('Новый тайл','New tile'),'grid',a.deck.length>=100?'disabled':'')+
       '<div class="be-tiles">'+a.deck.map((c,i)=>'<button type="button" data-be="tile:'+i+'"><i>'+AtlasArt.tile(c)+'</i><span>'+esc(c.name||terrain(c.terrain))+'</span><small>'+esc(c.edges||blankEdges())+'</small></button>').join('')+'</div>'
   }
   function mount(){
     canvas.mount()
     if(!$('.be-editor'))return
     const clip=$('.be-editor .clip-widget')
     if(clip)RouteClips.bind(clip,atlas().clips?.[active(atlas()).clip],t)
   }
   function sidebar(){
     const tabs={paint:t('Кисти','Paint'),cell:t('Клетка','Space'),tools:t('Группы','Groups'),settings:t('Поле','Board')}
     if(atlas().mode==='tiles')tabs.deck=t('Тайлы','Tiles')
     return '<aside class="be-side panel"><div class="be-tabs">'+Object.entries(tabs).map(([k,s])=>btn('tab:'+k,s,'',pressed(tab===k))).join('')+'</div>'+
      '<div class="stack be-form">'+(tab==='paint'?palette():tab==='settings'?settings():tab==='tools'?groupTools():tab==='deck'&&deck<0?deckList():inspector())+'</div></aside>'
   }
   function render(){
     const b=board(),a=atlas(),empty=b.kind==='none'
     audit=!empty&&Atlas.audit?Atlas.audit(layout()):{unreachable:[],unreachableGoals:[],stranded:[]}
     unreachable=new Set([...audit.unreachable,...audit.unreachableGoals,...audit.stranded])
     const exists=n=>sparse()?!!a.cells[n]:n>0&&n<=max()
     group=new Set([...group].filter(exists))
     if(!exists(anchor))anchor=0
     if(preset&&!a.brushes?.some(b=>b===preset)){preset=null;brush={terrain:'plain'}}
     if(a.mode!=='tiles'&&tab==='deck'){tab='paint';deck=-1}
     if(deck>=a.deck.length)deck=-1
     if(floor>=a.levels)floor=0
     if(sparse()){
       if(firstRender){
         floor=a.cells[a.start]?.level||0;sel=a.start
         if(!Object.keys(a.cells).length){mode='brush';brush={terrain:'plain'}}
       }
       if(!a.cells[sel]||(a.cells[sel].level||0)!==floor)sel=onFloor(a)[0]||0
     }else{
       if(mode==='hand')mode='select'
       if(sel<1||sel>max()||Math.floor((sel-1)/count())!==floor)sel=floor*count()+1
     }
     firstRender=false
     const kind=field('board.kind',t('Тип поля','Board type'),sparse()&&b.kind==='square'?'squareInfinite':b.kind==='hex'&&a.mode==='tiles'?'hexTiles':empty||sparse()||a.mode==='grid'?b.kind:a.mode,kinds())
     if(empty)return '<section class="be-editor"><div class="be-intro panel stack"><h2>'+t('Игровое поле','Game board')+'</h2>'+
      hint(t('Выберите сетку, расставьте клетки на фото или соберите колоду тайлов. Добавьте на схему узел «Перемещение», чтобы игроки могли ходить фишками.','Choose a grid, arrange spaces on a photo or build a tile deck. Add a Move node to let players move their pieces.'))+
      '<div class="be-strip">'+AtlasArt.terrains.map(k=>'<i>'+AtlasArt.tile({terrain:k})+'</i>').join('')+'</div>'+kind+'</div></section>'
     const floors=Object.fromEntries(Array.from({length:a.levels},(_,i)=>[i,(i+1)+' / '+a.levels]))
     const explanation=sparse()?mode==='fill'?t('Заливка меняет соседние клетки с одинаковым рисунком.','Fill changes connected spaces with matching artwork.'):
       mode==='erase'?t('Ластик удаляет клетки с поля. Через пустоту пройти нельзя.','Erased spaces leave gaps that pieces cannot cross.'):
       mode==='select'?t('Нажмите на клетку для настройки. Перетащите поле, чтобы осмотреть карту.','Select a space to edit it. Drag the canvas to look around.'):
       t('Перемещайте поле рукой или двумя пальцами. Колесо меняет масштаб.','Pan with the hand tool or two fingers. Scroll to zoom.'):
       a.mode==='free'&&mode==='select'?t('Перетащите клетку за центр или выберите её по номеру на вкладке «Клетка».','Drag a space by its center or select it by number in the Space tab.'):
       a.mode==='tiles'&&mode==='select'?t('Пунктир отмечает места для новых тайлов.','Dashed spaces are open for new tiles.'):
       mode==='select'?t('Выберите клетку, чтобы задать её свойства.','Select a space to edit its rules.'):mode==='erase'?t('Ластик уберёт рисунок и правила.','Eraser removes artwork and rules.'):
       (mode==='fill'?t('Заливка','Fill'):t('Кисть','Brush'))+' · '+(brush.image?t('Свой тайл','Custom tile'):brush.color||terrain(brush.terrain))
     return '<section class="be-editor">'+
      '<div class="be-body"><article class="be-work panel">'+
       '<div class="be-top'+(sparse()?' hx-top':'')+'">'+kind+(sparse()?'':field('board.w',t('Столбцы','Columns'),b.w,numbers(2,10))+field('board.h',t('Строки','Rows'),b.h,numbers(2,10)))+
       '<div class="be-floor">'+field('floor',t('Этаж','Level'),floor,floors)+tool('more',t('Добавить этаж','Add level'),'plus',a.levels>=5)+tool('less',t('Снять последний этаж','Remove last level'),'minus',a.levels===1)+'</div></div>'+
       scene()+'<div class="be-bottom"><div class="be-zoom">'+tool('out',t('Уменьшить','Zoom out'),'minus',!sparse()&&z<=50)+
       btn(sparse()?'resetZoom':'fit',z+'%','',aria(t('Сбросить масштаб','Reset zoom')))+tool('in',t('Увеличить','Zoom in'),'plus',!sparse()&&z>=300)+
       (sparse()?tool('fit',t('Показать всё поле','Fit entire board'),'fit'):'')+'</div>'+
       (sparse()?'<span class="hx-count">'+t('Клеток','Spaces')+' <b>0</b></span>':'')+
       btn('try',t('Проба хода','Test move'),'play',sparse()&&!Object.keys(a.cells).length?'disabled':'','primary')+'</div>'+
       layerControls()+
       '<div class="be-tip" role="status">'+iconFor(mode)+hint(tab==='tools'?toolHint():explanation)+'</div>'+
       (pack().nodes.some(n=>n.type==='move')?'':hint(t('Для игры на этом поле добавьте узел «Перемещение» на схему.','Add a Move node on the graph to play on this board.')))+
       '</article>'+sidebar()+'</div></section>'
   }
   function refresh(resetScroll=false){
     const old=$('.be-editor')
     if(!old)return
     const focus=document.activeElement,field=focus?.dataset.bef||focus?.dataset.bind||focus?.dataset.be
     const cellFocus=focus?.dataset.beCell
     const scroller=$('.be-view'),x=scroller?.scrollLeft||0,y=scroller?.scrollTop||0
     const scroll=$('.be-side')?.scrollTop||0
     const open=[...old.querySelectorAll('details[open]')].map(e=>e.dataset.beFold)
     RouteClips.stop()
     old.outerHTML=render()
     if(!resetScroll)for(const k of open){const d=$('[data-be-fold="'+k+'"]');if(d)d.open=true}
     if($('.be-view')){$('.be-view').scrollLeft=x;$('.be-view').scrollTop=y}
     if(!resetScroll&&$('.be-side'))$('.be-side').scrollTop=scroll
     mount()
     if(field)$('[data-bef="'+field+'"],[data-bind="'+field+'"],[data-be="'+field+'"]')?.focus({preventScroll:true})
     if(cellFocus)$('[data-be-cell="'+cellFocus+'"]')?.focus({preventScroll:true})
   }
   function commit(){
     if(board().atlas)prune(edit())
     stroke=null
     save();refresh()
   }
   function removeHexes(a,ids){
     const gone=new Set(ids)
     for(const i of ids)delete a.cells[i]
     a.objects=a.objects.filter(obj=>!gone.has(obj.cell))
     for(const c of all(a))if(gone.has(c.portal))delete c.portal
     if(gone.has(a.start)){
       const first=Object.keys(a.cells).find(k=>!a.cells[k].blocked)??Object.keys(a.cells)[0]
       a.start=Number(first||1)
     }
     remapRefs(a,id=>gone.has(id)?0:id)
     if(a.starts&&!Object.keys(a.cells).length)a.starts=[]
   }
   function beginStroke(){
     const b=layout(),index=Atlas.hexIndex(b)
     const reserved=new Set(pack().nodes.filter(n=>n.source==='cell').map(n=>n.amount))
     let next=1
     for(const id of index.values())if(id>=next)next=id+1
     stroke={index,reserved,next,started:false}
   }
   function stamp({col,row},obj){
     if(Math.max(Math.abs(col),Math.abs(row))>1e8)return false
     const key=floor+','+col+','+row
     let id=stroke.index.get(key)
     if(!id&&(obj!=null||mode==='erase'||mode==='fill'))return false
     if(!stroke.started){before();stroke.started=true}
     const a=edit()
     if(obj!=null){sel=id;a.objects[obj].cell=id;return true}
     if(mode==='erase'){
       removeHexes(a,[id]);stroke.index.delete(key)
       return true
     }
     if(!id){
       if(stroke.next>2147483647)stroke.next=1
       while(a.cells[stroke.next]||stroke.reserved.has(stroke.next))stroke.next++
       id=stroke.next++
       a.cells[id]={col,row,level:floor}
       if(!stroke.index.size)a.start=id
       if(!paint(id)){delete a.cells[id];return false}
       stroke.index.set(key,id)
     }else if(!paint(id,stroke.index))return false
     sel=id;return true
   }
   // A rectangular mode cannot represent empty holes. Only project a map
   // whose footprint fits; never silently truncate a large painted board.
   function toRectangle(b,a,hex){
     const cells={},ids=new Map(),values=Object.values(a.cells)
     // Keep the original frame when it fits. A compact, distant footprint can
     // still become a finite map without changing the parity of odd hex rows.
     const offset=coords=>Math.max(...coords)-Math.min(0,...coords)<10?Math.min(0,...coords):Math.min(...coords)
     const minY=offset(values.map(c=>c.row))
     const adjust=(col,row)=>hex&&b.kind==='hex'?col+Math.floor((row-minY)/2)-Math.floor(row/2)+Math.floor(minY/2):col
     const xs=values.map(c=>adjust(c.col,c.row)),minX=offset(xs)
     const w=Math.max(b.w,...xs.map(x=>x-minX+1)),h=Math.max(b.h,...values.map(c=>c.row-minY+1))
     if(w>10||h>10)return false
     for(const [k,{col,row,level=0,...rest}] of Object.entries(a.cells)){
       const id=1+level*w*h+(row-minY)*w+adjust(col,row)-minX
       ids.set(+k,id);cells[id]=rest
     }
     for(const c of [...Object.values(cells),...a.deck])if(c.portal)c.portal=ids.get(c.portal)
     for(const o of a.objects)o.cell=ids.get(o.cell)
     for(const n of pack().nodes)if(n.source==='cell'&&ids.has(n.amount))n.amount=ids.get(n.amount)
     b.w=w;b.h=h;sel=ids.get(sel)||1
     b.atlas={...a,cells,start:ids.get(a.start)||1,mode:'grid'}
     remapRefs(b.atlas,id=>ids.get(id))
     return true
   }
   function adaptEdges(){
     const a=edit(),blank=blankEdges()
     let lost=false
     for(const c of all(a))if(c.edges&&c.edges.length!==blank.length){
       if(c.edges.length===6){
         lost||=c.edges[3]!=='*'||c.edges[5]!=='*'
         c.edges=c.edges.slice(0,3)+c.edges[4]
       }else c.edges=c.edges.slice(0,3)+'*'+c.edges[3]+'*'
     }
     if(lost)show(t('На квадрате 4 стороны. Метки ↙ и ↖ убраны. Чтобы вернуть их, нажмите «Отменить».','Squares have four sides. The ↙ and ↖ labels were removed. Choose Undo to restore them.'))
   }
   function resize(key,value){
     const b=board(),a=atlas()
     if(sparse()&&key==='levels'){
       before()
       const data=edit()
       if(+value<a.levels)removeHexes(data,onFloor(data,+value))
       data.levels=+value
       floor=+value-1;sel=0;deck=-1;tab='paint';mode='brush'
       canvas.reset();return commit()
     }
     before()
     if(key==='kind'){
       const kind=value==='hex'||value==='hexTiles'?'hex':'square'
       if(value!=='none'&&kind!==b.kind&&a.links?.length){
         const target={...layout(),kind},grid=Atlas.hexIndex(target)
         const blocked=a.links.find(l=>l.kind!=='link'&&!Atlas.neighbors(target,l.from,grid).includes(l.to))
         if(blocked){
           show(t('Сначала уберите связь между клетками ','First remove the connection between spaces ')+blocked.from+' ↔ '+blocked.to+
             t('. В новой сетке они не соседи.','. They would no longer be neighbours.'))
           return refresh()
         }
       }
       group.clear();anchor=0;clipboard=null;action='group';preset=null;brush={terrain:'plain'}
       if(value==='hex'||value==='squareInfinite'){
         pack().board=b.kind==='none'?{...b,kind,atlas:{...defaults(),mode:'infinite'}}:Atlas.infinite({...layout(),kind})
         adaptEdges()
         canvas.reset();deck=-1;tab='paint';mode='brush'
         return commit()
       }
       if(sparse()&&value!=='none'&&!toRectangle(b,a,kind==='hex')){
         show(t('Карта не помещается на прямоугольное поле. Клетки сохранены.','This map does not fit on a rectangular board. Your spaces have been kept.'))
         return refresh()
       }
       canvas.reset()
       const tiles=value==='tiles'||value==='hexTiles'
       b.kind=value==='none'?'none':kind
       if(value==='none')delete b.atlas
       else if(tiles||value==='free'||b.atlas){
         b.atlas??={...defaults()}
         b.atlas.mode=tiles?'tiles':value==='free'?'free':'grid'
         adaptEdges()
       }
       if(tiles){tab='deck';mode='select';deck=-1}
       if(value==='none')show(t('Поле убрано. Для возврата нажмите «Отменить».','Board removed. Choose Undo to restore it.'))
       if(value==='free'){tab='settings';mode='select'}
     }else{
       // Keep coordinates and re-index portals and check nodes with the spaces they reference.
       const old=count(),w=key==='w'?+value:b.w,h=key==='h'?+value:b.h,levels=key==='levels'?+value:a.levels
       function remap(i){
         const f=Math.floor((i-1)/old),col=(i-1)%b.w,row=Math.floor((i-1)%old/b.w)
         return col<w&&row<h&&f<levels?1+col+row*w+f*w*h:0
       }
       if(b.atlas||key==='levels'){
         const cells={}
         for(const [key,c] of Object.entries(a.cells))if(remap(+key))cells[remap(+key)]=c
         for(const c of [...Object.values(cells),...a.deck])if(c.portal){
           if(remap(c.portal))c.portal=remap(c.portal)
           else delete c.portal
         }
         const objects=a.objects.map(o=>({...o,cell:remap(o.cell)})).filter(o=>o.cell)
         Object.assign(edit(),{levels,cells,start:remap(a.start)||1,objects})
         remapRefs(edit(),remap)
         group=new Set([...group].map(remap).filter(Boolean));anchor=remap(anchor)||0
       }
       let lost=false
       for(const n of pack().nodes)if(n.type==='check'&&n.source==='cell'&&n.amount>=1&&n.amount<=old*a.levels){
         if(remap(n.amount))n.amount=remap(n.amount)
         else lost=true
       }
       sel=remap(sel)||1;floor=Math.floor((sel-1)/(w*h))
       if(levels>a.levels){floor=levels-1;sel=floor*w*h+1}
       b.w=w;b.h=h
       if(lost)show(t('Клетка из условия удалена. Проверьте номер в схеме или отмените действие.','A referenced space was removed. Check the graph or undo.'))
     }
     commit()
   }
   function apply(n){
     const a=edit(),c=a.cells[n]||{}
     if(mode==='erase'){delete a.cells[n];return}
     if(preset){
       const keep=Object.fromEntries(['x','y','portal','col','row','level'].filter(k=>c[k]!=null).map(k=>[k,c[k]]))
       a.cells[n]={...keep,...clone(brush)}
       return
     }
     delete c.terrain;delete c.color;delete c.image
     a.cells[n]=Object.assign(c,brush)
     if(brush.terrain==='start'){
       if(a.start!==n&&a.cells[a.start]?.terrain==='start')delete a.cells[a.start].terrain
       a.start=n;delete c.blocked
     }
   }
   function paint(n,index){
     const a=atlas(),source=c=>JSON.stringify([c?.terrain,c?.color,c?.image])
     const seen=new Set([n])
     if(mode==='fill'&&brush.terrain!=='start'){
       const target=source(a.cells[n])
       for(const k of seen)for(const i of Atlas.neighbors(board(),k,index))if(i&&source(a.cells[i])===target)seen.add(i)
     }
     if((brush.image||preset)&&room(a)<seen.size*(JSON.stringify(brush).length+24)){
       show(t('Для такого рисунка мало места. Возьмите тайл поменьше.','Not enough room for this image. Try a smaller tile.'));return false
     }
     for(const i of seen)apply(i)
     return true
   }
   function play(){
     const p=pack(),probe=flowPacks(t).blank
     probe.title=t('Проба хода','Test move')
     probe.board=p.board;probe.stats=p.stats;probe.items=p.items;probe.abilities=p.abilities
     const steps=p.nodes.find(n=>n.type==='move')?.steps||3
     Object.assign(probe.nodes[0],{type:'move',title:probe.title,text:'',next:probe.start,steps})
     const problem=Games.flow.error(probe,t)
     if(problem)return show(problem)
     RouteClips.stop()
     preview(probe,1,false)
   }

   function choose(n,inspect=true){
     sel=n;deck=-1
     if(inspect){tab='cell';mode='select'}
     refresh(inspect)
   }
   function command(code){
     const [k,v]=code.split(':')
     if(sparse()&&['in','out','fit','resetZoom'].includes(k))return canvas.command(k)
     if(k==='try')return play()
     if(k==='layers'||k==='minimap'){
       const key=k==='layers'?'open':'map'
       layers[key]=!layers[key];return refresh()
     }
     if(k==='issue'){
       const ids=[...new Set([...audit.unreachableGoals,...unreachable])]
       return locate(ids[(ids.indexOf(sel)+1)%ids.length])
     }
     if(k==='locate')return locate(+v)
     if(k==='connect'){tab='tools';action='link';anchor=sel;mode='select';return refresh(true)}
     if(k==='action'){action=v;anchor=0;mode='select';return refresh()}
     if(k==='copy')return copy()
     if(k==='unselect'){group.clear();action='group';anchor=0;return refresh()}
     if(k==='useBrush'){
       preset=atlas().brushes[+v];brush=preset.cell;mode=mode==='fill'?'fill':'brush';return refresh()
     }
     if(k==='saveBrush'){
       const name=$('[data-bef="brushName"]').value.trim()
       if(!name)return show(t('Назовите кисть.','Name this brush.'))
       const a=atlas(),cell=clone(active(a))
       for(const key of ['col','row','level','x','y','portal'])delete cell[key]
       if(cell.terrain==='start')delete cell.terrain
       if(room(a)<JSON.stringify({name,cell}).length+32)return show(t('Не хватает места для кисти.','Not enough room for this brush.'))
       before();preset={name,cell};(edit().brushes??=[]).push(preset)
       brushName='';brush=cell;tab='paint';deck=-1;mode='brush'
       commit();return $('[data-be="useBrush:'+(atlas().brushes.length-1)+'"]')?.scrollIntoView({block:'nearest'})
     }
     if(k==='tab'){tab=v;deck=-1;if(tab!=='paint')mode='select';else if(sparse()&&!sel)mode='brush';return refresh(true)}
     if(k==='mode'){mode=v;return refresh()}
     if(k==='paint'){
       if(mode!=='fill')mode='brush'
       preset=null
       brush=v==='color'?{color:$('[data-bef="brush"]').value}:{terrain:v}
       return refresh()
     }
     if(k==='in'||k==='out'||k==='fit'){
       const frame=$('.be-view'),prev=z
       z=k==='fit'?100:within(z+(k==='in'?25:-25),50,300)
       const mid=[frame.scrollLeft+frame.clientWidth/2,frame.scrollTop+frame.clientHeight/2]
       refresh()
       const now=$('.be-view')
       now.scrollLeft=mid[0]*z/prev-now.clientWidth/2
       now.scrollTop=mid[1]*z/prev-now.clientHeight/2
       return
     }
     if(k==='more')return resize('levels',atlas().levels+1)
     if(k==='less')return resize('levels',atlas().levels-1)
     if(k==='upload')return $('[data-be-file="'+v+'"]').click()
     if(k==='crop')return importFile(v,v==='background'?atlas().background:active(atlas()).image)
     if(k==='abort')return pending?.abort()
     if(k==='tile'||k==='back'){deck=k==='tile'?+v:-1;return refresh(true)}
     if((k==='append'||k==='newTile')&&atlas().deck.length>=100)return
     if(k==='object'&&atlas().objects.length>=24)return
     before()
     const a=edit(),c=active(a)
     if(k==='seat'){(a.starts??=[])[+v]=sel;delete c.blocked}
     if(k==='removeSeat')a.starts.pop()
     if(k==='dropBrush')a.brushes.splice(+v,1)
     if(k==='unlink')a.links.splice(+v,1)
     if(k==='object')a.objects.push({name:t('Объект ','Object ')+(a.objects.length+1),cell:sel})
     if(k==='drop')a.objects.splice(+v,1)
     if(k==='erase'){
       if(sparse())removeHexes(a,[sel])
       else delete a.cells[sel]
     }
     if(k==='remove')delete (v==='background'?a:c)[v]
     if(k==='unset'){
       delete c[v]
       if(v==='clip')delete c.playback
     }
     if(k==='clear'||k==='generate'){group.clear();anchor=0}
     if(k==='clear'&&sparse()){
       removeHexes(a,onFloor(a));canvas.reset();tab='paint';mode='brush'
     }else if(k==='clear'){
       for(let i=1;i<=count();i++)delete a.cells[floor*count()+i]
       a.objects=a.objects.filter(o=>Math.floor((o.cell-1)/count())!==floor)
       if(a.links)a.links=a.links.filter(l=>[l.from,l.to].every(id=>Math.floor((id-1)/count())!==floor))
     }
     if(k==='generate'){
       if(sparse()&&!Object.keys(a.cells).length){
         pack().board=Atlas.infinite(Atlas.generate({...board(),atlas:{...a,mode:'grid',start:1}},seed))
         canvas.reset()
       }else pack().board=Atlas.generate(board(),seed)
       seed=seed%999999+1
     }
     if(k==='prepare'){
       for(const key of looseTiles(a)){
         const tile=a.cells[key]
         tile.edges??=blankEdges()
         a.deck.push(tile);delete a.cells[key]
       }
       floor=Math.floor((a.start-1)/count());sel=a.start
     }
     if(k==='deleteTile'){a.deck.splice(deck,1);deck=-1}
     if(k==='newTile'||k==='append'){
       const tile=k==='append'?JSON.parse(JSON.stringify(c)):{terrain:'plain'}
       tile.edges??=blankEdges()
       deck=a.deck.push(tile)-1
     }
     if(k==='start'){
       if(a.start!==sel&&a.cells[a.start]?.terrain==='start')delete a.cells[a.start].terrain
       a.start=sel;delete c.blocked
     }
     commit()
     if(k==='newTile'||k==='append')$('.be-side').scrollTop=0
     if(k==='object'){
       const el=$('[data-bef="o.'+(a.objects.length-1)+'.name"]')
       el.focus();el.select()
     }
   }
   function update(el){
     const path=el.dataset.bef,[type,key,last]=path.split('.')
     const numeric=el.type==='number'||el.tagName==='SELECT'&&el.value!==''&&!['terrain','playback'].includes(key)&&type!=='reuse'
     const value=el.type==='checkbox'?el.checked:numeric?Number(el.value):el.value
     if(type==='layer'){layers[key]=value;return refresh()}
     if(type==='brushName'){brushName=value;return}
     if(type==='floor'){
       floor=value
       if(sparse()){canvas.reset();return choose(onFloor(atlas())[0]||0,false)}
       return choose(floor*count()+1,false)
     }
     if(type==='pick')return choose(value)
     if(type==='seed'){seed=within(Math.round(value),1,999999);el.value=seed;return}
     if(type==='brush'){preset=null;mode='brush';brush={color:value};return refresh()}
     if(type==='edge'&&!/^[a-zA-Z0-9*]?$/.test(value)){el.value=(active(atlas()).edges||blankEdges())[key];return}
     before('board:'+sel+':'+deck+':'+path)
     const a=edit()
     if(type==='seat')a.starts[+key]=value
     else if(type==='edge'){
       const c=mutate(a),edges=(c.edges||blankEdges()).split('')
       edges[key]=value.toUpperCase()||'*'
       c.edges=edges.join('')
     }else if(type==='reuse'){
       const c=mutate(a)
       if(value)c.clip=value
       else{delete c.clip;delete c.playback}
       prune(a)
     }else{
       const obj=type==='a'?a:type==='o'?a.objects[key]:mutate(a)
       const target=type==='c'&&last?(obj[key]??={}):obj
       const prop=last||key
       if(prop==='stat'){
         const dependency=last?'delta':'min'
         if(value==='')delete target[dependency]
         else target[dependency]??=1
       }
       if(value===''||value===false||prop==='portal'&&el.value==='')delete target[prop]
       else target[prop]=value
       if(type==='c'&&last&&!Object.keys(target).length)delete obj[key]
     }
     save()
     if(el.type==='text'||el.type==='number'||el.tagName==='TEXTAREA'){
       if(sparse())canvas.draw()
       else if(type==='seat'||type==='o'||type==='a'||key==='x'||key==='y')$('.be-map').innerHTML=scene(true)
       else if(deck<0)$('[data-be-cell="'+sel+'"]').outerHTML=cellHtml(sel)
     }else refresh()
   }
   root.addEventListener('click',e=>{
     const action=e.target.closest('[data-be]')
     if(action)return command(action.dataset.be)
     const target=e.target.closest('[data-be-cell]')
     if(!target||target.closest('.hx-map')||e.detail&&mode!=='select')return
     const n=+target.dataset.beCell
     if(mode==='select')return pick(n)
     before();sel=n;paint(n);commit()
   })
   root.addEventListener('input',e=>{
     const el=e.target
     if(el.dataset.bef&&['text','number','textarea'].includes(el.type)&&!el.dataset.bef.startsWith('edge.')&&el.dataset.bef!=='seed')update(el)
   })
   root.addEventListener('change',e=>{
     const el=e.target
     if(el.dataset.beFile)return importFile(el.dataset.beFile,el.files[0])
     if(!el.dataset.bef)return
     if(el.type==='number'&&el.dataset.bef!=='seed'){
       if(!el.validity.valid||el.value===''&&el.dataset.bef!=='c.portal'){
         const n=within(Number(el.value)||0,Number(el.min),Number(el.max))
         el.value=el.step==='0.01'?n.toFixed(2):Math.round(n);update(el)
       }
     }else if(el.type!=='text'&&el.type!=='textarea'||el.dataset.bef.startsWith('edge.'))update(el)
   })
   root.addEventListener('focusout',e=>{if(e.target.dataset.bef)finish()})
   // Pointer capture stays on the map while a stroke re-paints individual buttons.
   function cellAt(e){
     return document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-be-cell]')
   }
   root.addEventListener('pointerdown',e=>{
     const cell=e.target.closest('[data-be-cell]')
     if(!cell||cell.closest('.hx-map')||drag||e.button!==0||!e.isPrimary)return
     const n=+cell.dataset.beCell,map=cell.closest('.be-map')
     const obj=e.target.closest('[data-be-obj]')?.dataset.beObj
     if(tab==='tools')return
     const kind=mode!=='select'?mode:obj!=null?'object':atlas().mode==='free'?'free':''
     if(!kind)return
     drag={kind,n,id:e.pointerId,map,x:e.clientX,y:e.clientY,obj:+obj,changed:false}
     map.setPointerCapture(e.pointerId)
     if(kind==='brush'||kind==='erase'||kind==='fill'){
       before();drag.changed=true;sel=n
       if(!paint(n))return
       if(kind==='fill')map.innerHTML=scene(true)
       else cell.outerHTML=cellHtml(n)
     }
   })
   root.addEventListener('pointermove',e=>{
     const d=drag
     if(!d||d.id!==e.pointerId||d.kind==='fill')return
     const cell=cellAt(e),n=+cell?.dataset.beCell
     if(d.kind==='brush'||d.kind==='erase'){
       if(n&&n!==sel){sel=n;if(paint(n))cell.outerHTML=cellHtml(n)}
       return
     }
     if(!d.changed&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<5)return
     if(!d.changed){d.changed=true;before()}
     if(d.kind==='object'){
       if(n&&(sel!==n||edit().objects[d.obj].cell!==n)){
         sel=n;edit().objects[d.obj].cell=n;d.map.innerHTML=scene(true)
       }
     }else{
       const r=d.map.getBoundingClientRect(),slot=$('[data-be-cell="'+d.n+'"]').parentElement
       const c=edit().cells[d.n]??={}
       const percent=(offset,length)=>within(Math.round(offset*10000/length)/100,0,100)
       c.x=percent(e.clientX-r.left,r.width);c.y=percent(e.clientY-r.top,r.height)
       slot.style.left=c.x+'%';slot.style.top=c.y+'%';sel=d.n
     }
   })
   function release(e){
     const d=drag
     if(d?.id!==e.pointerId)return
     drag=null
     if(!d.map.isConnected)return
     if(d.changed)commit()
     else if(e.type==='pointerup')choose(d.n,tab!=='settings'&&tab!=='deck')
   }
   root.addEventListener('pointerup',release)
   root.addEventListener('pointercancel',release)
   root.addEventListener('lostpointercapture',release)
   function encode(img,budget,bg){
     const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height
     const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
     const cap=Math.min(bg?200000:30000,budget)
     for(let scale=Math.min(1,(bg?1500:320)/Math.max(w,h));scale*Math.max(w,h)>=1;scale*=.74){
       canvas.width=Math.max(1,Math.round(w*scale));canvas.height=Math.max(1,Math.round(h*scale))
       ctx.imageSmoothingQuality='high';ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height)
       ctx.drawImage(img,0,0,canvas.width,canvas.height)
       for(const quality of [.91,.74,.57]){
         const data=canvas.toDataURL('image/jpeg',quality)
         if(data.length<=cap&&(bg?Atlas.background(data):Games.flow.validPhoto(data)))return data
       }
       if(Math.max(canvas.width,canvas.height)<=60)break
     }
     throw Error('fit')
   }
   async function importFile(k,file){
     if(!file||pending)return
     const controller=pending=new AbortController(),b=board(),n=sel,i=deck,editor=$('.be-editor')
     const activeNow=()=>pending===controller&&!controller.signal.aborted&&editor.isConnected&&n===sel&&i===deck&&b===board()
     const media=k==='audio'||k==='video',bg=k==='background'
     const status=document.createElement('div')
     status.className='be-progress';status.setAttribute('role','status')
     status.innerHTML='<span>'+t('Обработка…','Processing…')+'</span>'+btn('abort',t('Отмена','Cancel'),'close')
     editor.append(status)
     try{
       RouteClips.stop()
       const a=atlas(),target=active(a)
       if(media){
         const progress=p=>{status.firstElementChild.textContent=t('Подготовка видео','Preparing video')+' · '+p+'%'}
         const clip=RouteClips.compact(k==='video'?await ClipImport.video(file,progress,controller.signal):await ClipImport.audio(file))
         if(!activeNow())return
         const clips={...a.clips}
         let id=Object.keys(clips).find(id=>RouteClips.sameClip(clip,clips[id]))
         if(!id)id='c'+Array.from(crypto.getRandomValues(new Uint8Array(8)),v=>v.toString(16).padStart(2,'0')).join('')
         if(target.clip&&!all(a).some(c=>c!==target&&c.clip===target.clip))delete clips[target.clip]
         clips[id]=clip
         if(!Games.route.validClips(clips)||room({...a,clips})<50)throw Error('fit')
         before();edit().clips=clips;mutate(edit()).clip=id
       }else{
         const budget=room(a)-100+(bg?a.background?.length||0:k==='stamp'?0:target.image?.length||0)
         const image=await PhotoEditor.board(file,{t,icon,title:bg?t('Фото поля','Board photo'):t('Рисунок клетки','Space artwork'),
           active:activeNow,points:[],encode:img=>encode(img,budget,bg)})
         if(!image||!activeNow())return
         if(k==='stamp'){preset=null;mode='brush';brush={image};return refresh()}
         before()
         if(bg)edit().background=image
         else mutate(edit()).image=image
       }
       commit()
     }catch(e){
       if(activeNow())show(e.message==='fit'?t('Мало места на поле. Выберите меньший файл.','Not enough room on the board. Choose a smaller file.'):
        media?t('Не удалось прочитать клип. Попробуйте короткую запись.','Cannot read the clip. Try a short recording.'):
        t('Выберите JPG, PNG или WebP до 16 МБ и 32 Мп.','Choose JPG, PNG or WebP up to 16 MB and 32 MP.'))
     }finally{
       status.remove()
       if(pending===controller)pending=null
       const input=$('[data-be-file="'+k+'"]');if(input)input.value=''
     }
   }
   return {render,reset,mount,references,resize}
 }
 window.createBoardEditor.race=pack=>{
   const layout='start road bridge road forest plain forest water road wall forest plain bridge road plain wall forest water road bridge plain plain water forest goal'
   pack.board.atlas={...defaults(),cells:Object.fromEntries(layout.split(' ').map((terrain,i)=>[i+1,{terrain}]))}
   return pack
 }
})()
