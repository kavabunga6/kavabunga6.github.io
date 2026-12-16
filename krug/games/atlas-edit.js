'use strict'
// A local clipboard is always created from a validated board, never from untrusted JSON.
;(()=>{
   const clone=value=>JSON.parse(JSON.stringify(value))
   function position(b,id){
     return b.atlas?.mode==='infinite'?b.atlas.cells[id]:{col:(id-1)%b.w,row:Math.floor((id-1)%(b.w*b.h)/b.w),level:Math.floor((id-1)/(b.w*b.h))}
   }
   function copy(b,ids){
     if(!Array.isArray(ids)||!ids.length)return null
     const a=b.atlas||{},group=new Set(ids)
     const cells=[]
     for(const id of group){
       if(!Number.isInteger(id)||id<1||(a.mode==='infinite'?!a.cells?.[id]:id>b.w*b.h*(a.levels||1)))return null
       cells.push({id,cell:a.cells?.[id]||{},at:position(b,id)})
     }
     const links=(a.links||[]).filter(l=>group.has(l.from)&&group.has(l.to))
     const objects=(a.objects||[]).filter(o=>group.has(o.cell))
     return clone({cells,links,objects,kind:b.kind,mode:a.mode||'grid'})
   }
   function paste(b,clipboard,to,reservedIds=[]){
     const valid=n=>Number.isSafeInteger(n)&&Math.abs(n)<=1e8
     if(!clipboard?.cells?.length||clipboard.kind!==b.kind||clipboard.mode!==(b.atlas?.mode||'grid')||
        !valid(to?.col)||!valid(to?.row)||!valid(to.level??0))return {error:'invalid'}
     const a={mode:'grid',cells:{},objects:[],levels:1,start:1,...b.atlas}
     const ids=new Map(),cells={},offset=clipboard.cells[0].at
     const axial=row=>b.kind==='hex'?Math.floor(row/2):0
     const index=Atlas.hexIndex(b)
     const reserved=new Set(reservedIds)
     let next=1
     if(index)for(const id of index.values())next=Math.max(next,id+1)
     for(const {id,cell,at} of clipboard.cells){
       const level=(to.level||0)+(at.level||0)-(offset.level||0),row=to.row+at.row-offset.row
       const col=to.col+at.col-offset.col-axial(at.row)+axial(offset.row)-axial(to.row)+axial(row)
       if(level<0||level>=a.levels||Math.max(Math.abs(col),Math.abs(row))>1e8||
          !index&&(col<0||col>=b.w||row<0||row>=b.h))return {error:'bounds'}
       if(index){
         if(next>2147483647)next=1
         while(a.cells[next]||cells[next]||reserved.has(next))next++
       }
       const dest=index?next++:1+level*(b.w*b.h)+row*b.w+col
       if(index?index.has(level+','+col+','+row):a.cells[dest]&&Object.keys(a.cells[dest]).length)
         return {error:'occupied'}
       const c=clone(cell)
       if(a.mode==='free'){delete c.x;delete c.y}
       if(index)Object.assign(c,{col,row,level})
       if(c.terrain==='start')delete c.terrain
       if(c.clip&&!a.clips?.[c.clip])return {error:'clip'}
       ids.set(id,dest);cells[dest]=c
     }
     for(const c of Object.values(cells))if(c.portal){
       if(ids.has(c.portal))c.portal=ids.get(c.portal)
       else delete c.portal
     }
     const links=[...(a.links||[]),...clipboard.links.map(l=>({...l,from:ids.get(l.from),to:ids.get(l.to)}))]
     if(new Set(links.map(l=>Math.min(l.from,l.to)+','+Math.max(l.from,l.to))).size!==links.length)return {error:'occupied'}
     const objects=[...a.objects,...clipboard.objects.map(o=>({...o,cell:ids.get(o.cell)}))]
     const result={...a,cells:{...a.cells,...cells},objects,links}
     if(objects.length>24||links.length>4096||JSON.stringify(result).length>340000)return {error:'limit'}
     if(index&&!index.size)result.start=ids.values().next().value
     return {atlas:result,ids:[...ids.values()]}
   }
   globalThis.AtlasEdit={copy,paste,position}
})()
