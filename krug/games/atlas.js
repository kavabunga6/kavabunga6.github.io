'use strict'
// A board is declarative. Only the authoritative Flow engine computes paths,
// executes cell effects and draws tiles. Views contain no unvisited effects.
;(()=>{
 const record=o=>o&&typeof o==='object'&&!Array.isArray(o)
 const int=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h
 const sized=(s,n)=>typeof s==='string'&&s.length<=n
 const valid=(obj,fields)=>record(obj)&&Object.keys(obj).every(k=>Object.hasOwn(fields,k)&&fields[k](obj[k]))
 const bool=v=>typeof v==='boolean',coord=n=>Number.isFinite(n)&&n>=0&&n<=100
 const background=image=>Games.flow.validBackground(image)
 const size=b=>b.w*b.h,limit=b=>size(b)*(b.atlas.levels??1)
 const floor=(b,i)=>Math.floor((i-1)/size(b))
 const terrains=['plain','forest','water','mountain','road','wall','bridge','start','goal','chest']
 // IDs name spaces in saved moves, portal destinations and graph conditions.
 // Their position is independent of the order in which the map was painted.
 const sparse=b=>b.atlas?.mode==='infinite'
 const sides=b=>b.kind==='hex'?6:4
 const assigned=a=>Array.isArray(a.starts)?a.starts:[]
 const isStart=(a,i)=>i===(a.start??1)||assigned(a).includes(i)
 const starts=a=>[...new Set([a.start??1,...assigned(a)])]
 const signed=n=>int(n,-100000000,100000000)
 const key=(level,col,row)=>level+','+col+','+row
 function hexIndex(b){
   if(!sparse(b))return
   const index=new Map()
   for(const [id,c] of Object.entries(b.atlas.cells||{}))index.set(key(c.level??0,c.col,c.row),+id)
   return index
 }
 // Legacy grids have implicit spaces even where no art or effect was set.
 // Expand just once on conversion. Keep the old image frame and every ID.
 function infinite(board){
   if(sparse(board))return board
   const b=JSON.parse(JSON.stringify(board))
   if(b.kind!=='square')b.kind='hex'
   const a=b.atlas??={}
   a.mode='infinite'
   a.cells??={}
   for(let id=1;id<=limit(b);id++){
     a.cells[id]={...a.cells[id],col:(id-1)%b.w,row:Math.floor((id-1)%size(b)/b.w),level:floor(b,id)}
   }
   return b
 }
 function error(p,t=x=>x){
  const b=p.board,a=b.atlas
  if(a===undefined)return ''
  if(!record(a)||!int(b.w,2,10)||!int(b.h,2,10)||!int(a.levels??1,1,5)||JSON.stringify(a).length>340000)
   return t('Проверьте размер поля и этажи. Для поля с медиа доступно 340 000 знаков.','Check dimensions and levels. The board and media limit is 340,000 characters.')
  const infiniteMap=sparse(b)
  const index=i=>infiniteMap?int(i,1,2147483647)&&Object.hasOwn(a.cells??{},i):int(i,1,limit(b))
  const stat=i=>int(i,0,p.stats.length-1)
  if(infiniteMap){
    if(!record(a.cells)||!index(a.start??1))return t('Нарисуйте клетку и назначьте точку старта.','Paint a space and choose a starting point.')
  }
  const name=s=>sized(s,40)
  const edges=s=>typeof s==='string'&&s.length===sides(b)&&/^[A-Z0-9*]+$/.test(s)
  const event=v=>valid(v,{text:s=>sized(s,160),item:s=>sized(s,40),stat,delta:n=>int(n,-999,999),random:bool})
  const cell=c=>valid(c,{terrain:k=>terrains.includes(k),name,region:name,building:name,color:s=>sized(s,7)&&/^#[0-9a-f]{6}$/i.test(s),
    image:s=>Games.flow.validPhoto(s),blocked:bool,hidden:bool,cost:n=>int(n,1,10),capacity:n=>int(n,0,60),
    item:s=>sized(s,40),stat,min:n=>int(n,-999,999),portal:index,x:coord,y:coord,enter:event,stop:event,exit:event,
    clip:s=>sized(s,17)&&/^c[0-9a-f]{16}$/.test(s)&&!!a.clips?.[s],playback:x=>['all','host'].includes(x),
    edges,...(infiniteMap?{col:signed,row:signed,level:n=>int(n,0,(a.levels??1)-1)}:{})})
  const stamp=c=>cell(c)&&!['x','y','portal','col','row','level'].some(k=>Object.hasOwn(c,k))
  const brush=o=>valid(o,{name,cell:stamp})&&o.name?.trim()&&o.cell
  const connection=o=>valid(o,{from:index,to:index,kind:k=>['road','river','wall','link'].includes(k)})&&o.kind&&o.from&&o.to&&o.from!==o.to
  if(!valid(a,{mode:m=>['grid','tiles','free','infinite'].includes(m),start:index,pieces:n=>int(n,1,5),levels:n=>int(n,1,5),
    vision:n=>int(n,0,10),fog:bool,background,cells:record,clips:c=>Games.route?.validClips(c),
    starts:list=>Array.isArray(list)&&list.length<=12&&list.every(index),
    brushes:list=>Array.isArray(list)&&list.length<=64&&list.every(brush),
    links:list=>Array.isArray(list)&&list.length<=4096&&list.every(connection),
    objects:list=>Array.isArray(list)&&list.length<=24&&list.every(o=>valid(o,{name:s=>sized(s,40),cell:index})&&o.name?.trim()&&index(o.cell)),
    deck:list=>Array.isArray(list)&&list.length<=100&&list.every(cell)}))
    return t('Проверьте настройки карты, колоду тайлов, объекты и медиа.','Check board options, tile deck, objects and media.')
  const positions=new Set()
  for(const [k,c] of Object.entries(a.cells||{})){
    if(!index(+k)||String(+k)!==k||!cell(c)||c.portal===+k)
      return t('Проверьте свойства клетки ','Check space ')+k.slice(0,8)
    if(infiniteMap){
      if(!signed(c.col)||!signed(c.row))return t('Укажите координаты клетки ','Set coordinates for space ')+k
      const location=key(c.level??0,c.col,c.row)
      if(positions.has(location))return t('Клетки перекрываются. Проверьте клетку ','Spaces overlap. Check space ')+k
      positions.add(location)
    }
  }
  if(starts(a).some(i=>a.cells?.[i]?.blocked))return t('Стартовая клетка непроходима.','Start must be passable.')
  if(a.links?.length){
    const grid=hexIndex(b),pairs=new Set()
    for(const {from,to,kind} of a.links){
      const pair=Math.min(from,to)+','+Math.max(from,to)
      if(pairs.has(pair))return t('Между двумя клетками может быть только одна связь.','Only one connection per pair of spaces.')
      if(kind!=='link'&&!neighbors(b,from,grid).includes(to))return t('Дороги, реки и стены соединяют соседние клетки.','Roads, rivers and walls must connect neighbours.')
      pairs.add(pair)
    }
  }
  return ''
 }
 function generate(board,seed=Math.floor(Math.random()*4294967296)){
   const a={...board.atlas,cells:{}},b={...board,atlas:a}
   let z=seed>>>0
   const rand=()=>((z=Math.imul(z,1664525)+1013904223>>>0)/4294967296)
   const start=a.start||1,tiles=a.mode==='tiles'
   if(sparse(b)){
     // Keep the author's footprint, special spaces, portals and effects.
     // A sparse trail may be one hex wide, so never add obstacles here.
     a.cells=Object.fromEntries(Object.entries(board.atlas.cells||{}).map(([id,c])=>{
       if(c.terrain==='goal'||c.portal||c.blocked||c.image||c.color)return [id,{...c}]
       const terrain=isStart(a,+id)?'start':['forest','road','plain','plain'][Math.floor(rand()*4)]
       return [id,{...c,terrain}]
     }))
     return b
   }
   if(tiles){
     const blank='*'.repeat(sides(b))
     for(const i of starts(a))if(int(i,1,limit(b)))a.cells[i]={terrain:'start',edges:blank}
     // Every level needs a placed seed. Keep both stairs adjacent to the
     // landing even on tiny grids, and reserve the chosen start.
     for(let level=0;level<(a.levels||1)-1;level++){
       const up=(level+1)*size(b)+1
       const anchor=floor(b,start)===level?start:level*size(b)+1
       const down=neighbors(b,anchor).find(i=>i&&!a.cells[i])||neighbors(b,anchor).find(i=>i&&!a.cells[i]?.portal)
       const landing=up===start?up+1:up
       a.cells[down]={terrain:'bridge',portal:landing,edges:blank}
       a.cells[landing]={terrain:'bridge',portal:down,edges:blank}
     }
     a.deck=Array.from({length:Math.min(limit(b)-Object.keys(a.cells).length,100)},()=>({terrain:['road','forest','plain'][Math.floor(rand()*3)],edges:['A*B*','AB**','****'][Math.floor(rand()*3)].padEnd(sides(b),'*')}))
     return b
   }
   for(let i=1;i<=limit(b);i++){
     const x=(i-1)%b.w,y=Math.floor((i-1)%size(b)/b.w),r=rand()
     // Preserve a cross and the perimeter for an unobstructed route.
     const edge=!x||!y||x===b.w-1||y===b.h-1||x===(start-1)%b.w
     a.cells[i]=isStart(a,i)?{terrain:'start'}:i===limit(b)?{terrain:'goal'}:edge?{terrain:'road'}:
       r<.13?{terrain:'mountain',blocked:true}:r<.28?{terrain:'water',blocked:true}:r<.55?{terrain:'forest',cost:2}:r<.63?{terrain:'chest',stop:{stat:0,delta:1}}:{terrain:'plain'}
   }
   for(let i=size(b);i<limit(b);i+=size(b)){
     a.cells[i]={terrain:'bridge',portal:i+1}
     a.cells[i+1]={terrain:'bridge',portal:i}
   }
   return b
 }
 function neighbors(b,i,index=hexIndex(b)){
   const c=index&&b.atlas.cells[i]
   if(index&&!c)return []
   const x=index?c.col:(i-1)%b.w,y=index?c.row:Math.floor((i-1)%size(b)/b.w)
   // Clockwise from NE on pointy hexes, N on squares. Odd rows shift right.
   const r=y&1
   const dirs=b.kind==='hex'?[[r,-1],[1,0],[r,1],[r-1,1],[-1,0],[r-1,-1]]:[[0,-1],[1,0],[0,1],[-1,0]]
   if(index)return dirs.map(([dx,dy])=>index.get(key(c.level??0,x+dx,y+dy))??0)
   return dirs.map(([dx,dy])=>x+dx<0||x+dx>=b.w||y+dy<0||y+dy>=b.h?0:i+dy*b.w+dx)
 }
 const rotated=(b,edges='*'.repeat(sides(b)),r=0)=>r?edges.slice(-r)+edges.slice(0,-r):edges
 function cell(s,b,i){
   if(sparse(b))return b.atlas.cells[i]??null
   const entry=s.atlas?.placed?.[i]
   if(entry){
     const tile=b.atlas.deck[entry.index]
     return {...tile,edges:rotated(b,tile.edges,entry.rotation)}
   }
   return b.atlas.cells?.[i]??(b.atlas.mode!=='tiles'||isStart(b.atlas,i)?{}:null)
 }
 function isGoal(s,b,i){
   if(b.kind==='none')return false
   return b.atlas?cell(s,b,i)?.terrain==='goal':i===size(b)
 }
 function reveal(s,b,id,i,index){
   const me=s.seats[id],a=b.atlas
   if(!me.explored.includes(i))me.explored.push(i)
   if(!a.fog)return
   const seen=new Set([i])
   let frontier=[i]
   for(let k=0;k<(a.vision??1);k++){
     const next=[]
     for(const pos of frontier)for(const x of neighbors(b,pos,index))if(x&&!seen.has(x)){
       seen.add(x)
       next.push(x)
     }
     frontier=next
   }
   for(const pos of seen)if(!me.seen.includes(pos))me.seen.push(pos)
 }
 function init(s,b,players){
   const a=b.atlas,deck=(a.deck||[]).map((_,i)=>i),index=a.fog?hexIndex(b):undefined
   for(let i=deck.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1)),v=deck[i];deck[i]=deck[j];deck[j]=v
   }
   s.atlas={deck,placed:{},objects:(a.objects||[]).map(o=>o.cell)}
   const order=players?.map(p=>p.id)??Object.keys(s.seats)
   for(const [k,id] of order.entries()){
     const seat=s.seats[id]
     seat.cell=a.starts?.[k]||a.start||1
     seat.pieces=Array(a.pieces||1).fill(seat.cell)
     seat.seen=[];seat.explored=[]
     reveal(s,b,id,seat.cell,index)
   }
 }
 function tileChoices(s,b){
   const m=s.atlas
   if(b.atlas.mode!=='tiles'||!m.deck.length||m.justPlaced)return null
   const index=m.deck.at(-1),tile=b.atlas.deck[index],count=sides(b),fits=Array.from({length:count},()=>[])
   for(let i=1;i<=limit(b);i++){
     if(i===tile.portal||cell(s,b,i))continue
     const ns=neighbors(b,i).map(j=>j?cell(s,b,j):null)
     if(!ns.some(Boolean))continue
     for(let r=0;r<count;r++){
       const edges=rotated(b,tile.edges,r)
       if(ns.every((c,d)=>{
         const match=c?.edges?.[(d+count/2)%count]??'*'
         return match==='*'||edges[d]==='*'||edges[d]===match
       }))fits[r].push(i)
     }
   }
   return {index,tile,fits}
 }
 function point(b,i){
   const c=b.atlas.cells?.[i]
   return [c?.x??((i-1)%b.w+.5)*100/b.w,c?.y??(Math.floor((i-1)%size(b)/b.w)+.5)*100/b.h]
 }
 function network(b){
   const index=hexIndex(b),links=new Map(),free=b.atlas.mode==='free'
   function connect(i,j,kind){
     if(!links.has(i))links.set(i,new Map())
     links.get(i).set(j,kind)
   }
   for(const {from,to,kind} of b.atlas.links||[]){
     connect(from,to,kind);connect(to,from,kind)
   }
   // A link may lead to another floor or an isolated part of a sparse board.
   return i=>{
     const a=links.get(i)
     const ns=free?Array.from({length:size(b)},(_,k)=>floor(b,i)*size(b)+k+1):neighbors(b,i,index)
     const result=ns.filter(j=>j&&i!==j&&a?.get(j)!=='wall').map(j=>[j,a?.get(j)])
     if(a)for(const [j,kind] of a)if(kind==='link'&&!ns.includes(j))result.push([j,kind])
     return result
   }
 }
 // Geometry only. Items, stats and capacity can change during play. Portals
 // count as visited but a move always stops on the receiving side.
 function audit(b){
   const a=b?.atlas,empty={unreachable:[],unreachableGoals:[],stranded:[]}
   if(!record(a)||a.mode==='tiles'||!int(b.w,2,10)||!int(b.h,2,10)||!int(a.levels??1,1,5))return empty
   if(a.starts&&!Array.isArray(a.starts)||a.links&&(!Array.isArray(a.links)||!a.links.every(record)))return empty
   if(sparse(b)&&(!record(a.cells)||!Object.values(a.cells).every(c=>record(c)&&signed(c.col)&&signed(c.row)&&int(c.level??0,0,4))))return empty
   const ids=sparse(b)?Object.keys(a.cells).map(Number):Array.from({length:limit(b)},(_,i)=>i+1)
   const walkable=new Set(ids.filter(i=>!a.cells?.[i]?.blocked))
   const goals=ids.filter(i=>a.cells?.[i]?.terrain==='goal')
   const origins=starts(a),adjacent=network(b),destinations=new Set(),visited=new Set(),reverse=new Map()
   const queue=origins.filter(i=>walkable.has(i))
   for(const i of queue){destinations.add(i);visited.add(i)}
   for(let k=0;k<queue.length;k++){
     const here=queue[k]
     for(const [j] of adjacent(here)){
       const dest=a.cells?.[j]?.portal??j
       if(!walkable.has(j)||!walkable.has(dest))continue
       visited.add(j);visited.add(dest)
       if(!reverse.has(dest))reverse.set(dest,[])
       reverse.get(dest).push(here)
       if(!destinations.has(dest)){destinations.add(dest);queue.push(dest)}
     }
   }
   const canFinish=new Set(goals.filter(i=>destinations.has(i)))
   for(const j of canFinish)for(const i of reverse.get(j)||[])canFinish.add(i)
   return {unreachable:[...walkable].filter(i=>!visited.has(i)),
     unreachableGoals:goals.filter(i=>!destinations.has(i)),
     stranded:goals.length?origins.filter(i=>!canFinish.has(i)):[]}
 }
 const allowance=(s,n,k)=>Math.max(1,n.steps+(s.strategy?.pieceTypes?.[k]?.steps??0))
 // Bounded Dijkstra. Each bucket holds positions reached at its cost.
 function paths(s,b,id,piece,steps,adjacent){
   const me=s.seats[id],from=me.pieces[piece],a=b.atlas
   const occupied={}
   for(const seat of Object.values(s.seats))for(const j of seat.pieces)occupied[j]=(occupied[j]||0)+1
   const pass=i=>{
     const c=cell(s,b,i)
     return c&&!c.blocked&&(!c.item||me.items.includes(c.item))&&(c.stat===undefined||me.stats[c.stat]>=(c.min??0))&&
       (!c.capacity||(occupied[i]||0)<c.capacity||i===from)
   }
   const best=new Map([[from,{cost:0,path:[]}]]),queue=[[from]]
   const free=a.mode==='free',known=a.fog&&new Set(me.seen)
   for(let d=0;d<steps;d++)for(const here of queue[d]||[]){
     const prev=best.get(here)
     if(prev.cost!==d||here!==from&&(free||cell(s,b,here).portal||known&&!known.has(here)))continue
     const [x,y]=free?point(b,from):[]
     for(const [i,kind] of adjacent(here)){
       if(i===from||!pass(i))continue
       const c=cell(s,b,i)
       if(c.portal&&!pass(c.portal))continue
       const [tx,ty]=free?point(b,i):[]
       const length=free?Math.max(1,Math.ceil(Math.hypot((tx-x)*b.w,(ty-y)*b.h)/100-1e-8)):1
       const cost=d+((kind==='link'||kind==='road')?1:length+(c.cost||1)-1+(kind==='river'?1:0))
       if(cost>steps||cost>=(best.get(i)?.cost??Infinity))continue
       best.set(i,{cost,path:[...prev.path,i]})
       ;(queue[cost]??=[]).push(i)
     }
   }
   best.delete(from)
   return best
 }
 function options(s,b,id,n){
   const tile=tileChoices(s,b)
   if(tile)return {tile}
   const adjacent=network(b),cache=new Map()
   return {moves:s.seats[id].pieces.map((from,piece)=>{
     const steps=allowance(s,n,piece),key=from+','+steps
     if(!cache.has(key))cache.set(key,Object.fromEntries(paths(s,b,id,piece,steps,adjacent)))
     return cache.get(key)
   })}
 }
 function act(s,p,id,n,move,log){
   const b=p.board,a=b.atlas,m=s.atlas,me=s.seats[id],piece=move.piece??0
   if(!int(piece,0,me.pieces.length-1))return false
   const tile=tileChoices(s,b)
   if(tile){
     const r=move.rotation??0
     if(!int(r,0,sides(b)-1)||!(tile.fits[r].includes(move.place)||move.place===0&&!tile.fits.some(xs=>xs.length)))return false
     if(move.place)m.placed[move.place]={index:tile.index,rotation:r}
     m.deck.pop();m.justPlaced=true
     return 'placed'
   }
   if(move.place!==undefined)return false
   const dest=move.cell,adjacent=network(b)
   if(dest===0){
     if(me.pieces.some((_,k)=>paths(s,b,id,k,allowance(s,n,k),adjacent).size))return false
     m.justPlaced=false;m.last=null
     return true
   }
   const path=paths(s,b,id,piece,allowance(s,n,piece),adjacent).get(dest)?.path
   if(!path)return false
   const index=a.fog?hexIndex(b):undefined
   let here=me.pieces[piece]
   if(move.carry!==undefined&&(!int(move.carry,0,m.objects.length-1)||m.objects[move.carry]!==here))return false
   const visited=[here],changes=[]
   function fire(key){
     const event=cell(s,b,here)[key]
     if(!event||event.random&&Math.random()>=.5)return
     if(event.delta)me.stats[event.stat??0]+=event.delta
     if(event.item&&!me.items.includes(event.item))me.items.push(event.item)
     changes.push({cell:here,key,text:event.text||'',item:event.item||'',stat:event.stat??0,delta:event.delta||0})
   }
   const portal=cell(s,b,dest).portal
   if(portal)path.push(portal)
   for(const next of path){
     fire('exit');here=next;visited.push(next)
     reveal(s,b,id,here,index);fire('enter')
   }
   fire('stop')
   me.pieces[piece]=here;me.cell=here
   if(move.carry!==undefined)m.objects[move.carry]=here
   const current=cell(s,b,here)
   m.last={step:s.step+1,id,piece,cell:here,path:visited,changes,clip:current.clip,host:current.playback==='host'}
   m.justPlaced=false
   const personal=a.fog||visited.some(i=>cell(s,b,i).hidden)
   log(s,{type:'move',id,value:here},personal?[id]:null)
   for(const e of changes){
     const parts=[e.text,e.item,e.delta?p.stats[e.stat].name+' '+(e.delta>0?'+':'')+e.delta:''].filter(Boolean)
     if(parts.length)log(s,{type:'note',id,text:'№'+e.cell+' · '+parts.join(' · ')},personal?[id]:null)
   }
   return true
 }
 function bot(s,b,id,n){
   const o=options(s,b,id,n)
   if(o.tile){
     const rotation=o.tile.fits.findIndex(xs=>xs.length)
     if(rotation<0)return {place:0}
     const xs=o.tile.fits[rotation]
     return {rotation,place:xs[Math.floor(Math.random()*xs.length)]}
   }
   const steps=o.moves.flatMap((xs,piece)=>Object.keys(xs).map(i=>({piece,cell:+i})))
   if(!steps.length)return {cell:0}
   const unseen=steps.filter(x=>!s.seats[id].explored.includes(x.cell))
   const list=unseen.length?unseen:steps
   return list[Math.floor(Math.random()*list.length)]
 }
 function visible(s,b,id,i,known){
   const c=cell(s,b,i)
   if(!c)return false
   if(!id)return !b.atlas.fog&&!c.hidden
   const me=s.seats[id]
   return (!b.atlas.fog||(known?known.seen.has(i):me.seen.includes(i)))&&
     (!c.hidden||(known?known.explored.has(i):me.explored.includes(i)))
 }
 const visual=c=>Object.fromEntries(['terrain','name','color','image','cost','capacity','blocked','edges','x','y','portal','stat','min','item','region','building'].filter(k=>c[k]!==undefined).map(k=>[k,c[k]]))
 function view(s,b,id,n,active){
   const a=b.atlas,m=s.atlas,me=s.seats[id],infiniteMap=sparse(b),strategy=s.strategy
   const known=me&&{seen:new Set(me.seen),explored:new Set(me.explored)}
   const show=i=>visible(s,b,id,i,known)
   const cells={}
   const ids=infiniteMap?Object.keys(a.cells).map(Number):Array.from({length:limit(b)},(_,k)=>k+1)
   for(const i of ids){
     const c=cell(s,b,i)
     if(!c)continue
     cells[i]=show(i)?visual(c):{concealed:true}
     if(infiniteMap)Object.assign(cells[i],{col:c.col,row:c.row,level:c.level??0})
     if(cells[i].concealed)continue
     if(m.placed[i]?.rotation)cells[i].rotation=m.placed[i].rotation
     if(isStart(a,i))cells[i].start=true
     if(strategy?.owners?.[i])cells[i].owner=strategy.owners[i]
     const building=strategy?.buildings?.[i]
     if(building){
       cells[i].building=building.name
       if(building.owner)cells[i].buildingOwner=building.owner
     }
   }
   const pieces=Object.entries(s.seats).flatMap(([owner,seat])=>seat.pieces.flatMap((i,k)=>id===owner||show(i)?[{owner,cell:i,piece:k}]:[]))
   const objects=m.objects.flatMap((i,k)=>show(i)?[{index:k,cell:i,name:a.objects[k].name}]:[])
   const last=m.last
   const update=last&&(last.id===id||last.path.every(show))?{step:last.step,id:last.id,piece:last.piece,cell:last.cell,path:last.path,changes:last.changes}:null
   const out={mode:a.mode||'grid',levels:a.levels||1,fog:!!a.fog,background:a.background,cells,pieces,objects,last:update,remaining:m.deck.length,hasMedia:!!a.clips}
   if(a.links?.length)out.links=a.links.filter(x=>show(x.from)&&show(x.to)).map(({from,to,kind})=>({from,to,kind}))
   if(a.starts?.length)out.starts=a.starts.map(i=>show(i)?i:0)
   if(strategy?.pieceTypes)out.pieceTypes=Array.from({length:a.pieces||1},(_,k)=>{
     const type=strategy.pieceTypes[k]
     return type?{name:type.name,steps:type.steps}:null
   })
   if(last?.clip&&(last.host?id===s.hostId:!!update))out.clip=a.clips[last.clip]
   if(active&&n.type==='move'&&me){
     const o=options(s,b,id,n)
     if(o.tile)out.tile={fits:o.tile.fits,tile:o.tile.tile.hidden?{concealed:true,edges:o.tile.tile.edges||'*'.repeat(sides(b))}:visual(o.tile.tile)}
     else out.moves=o.moves
   }
   return out
 }
 globalThis.Atlas={error,background,generate,init,act,view,bot,visible,neighbors,infinite,hexIndex,isGoal,audit,cell}
})()
