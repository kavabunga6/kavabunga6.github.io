'use strict'
// Private to this browser. Never attach these images to a deck, profile or room.
;(()=>{
 const key='circle.cardLooks',store='looks',slot='personal'
 const empty=()=>({back:'',face:'',cards:{}})
 const record=value=>value!==null&&typeof value==='object'&&!Array.isArray(value)
 function photo(src){
  if(typeof src!=='string'||!Games.flow.validPhoto(src))throw Error('type')
  return src
 }
 function snapshot(value){
  if(!record(value)||!record(value.cards))throw Error('type')
  const {back,face,cards}=value,result=empty()
  if(back!=='')result.back=photo(back)
  if(face!=='')result.face=photo(face)
  for(const [code,src] of Object.entries(cards)){
   if(!/^(?:10|[2-9JQKA])[CDSH]$/.test(code))throw Error('type')
   if(src!=='')result.cards[code]=photo(src)
  }
  return result
 }
 async function read(file){
  if(!record(file)||typeof file.slice!=='function')throw Error('type')
  return photo(await DeckKit.readPhoto(file))
 }
 function open(){
  return new Promise((resolve,reject)=>{
   const request=indexedDB.open(key,1)
   request.onupgradeneeded=()=>request.result.createObjectStore(store)
   request.onsuccess=()=>resolve(request.result)
   request.onerror=()=>reject(request.error)
  }).catch(()=>null) // Some file:// views expose IndexedDB but forbid opening it.
 }
 async function transact(db,value){
  try{
   return await new Promise((resolve,reject)=>{
    const tx=db.transaction(store,value?'readwrite':'readonly')
    const table=tx.objectStore(store)
    const request=value?table.put(value,slot):table.get(slot)
    // A put can succeed and still be rolled back on a quota error at commit.
    tx.oncomplete=()=>resolve(request.result)
    tx.onabort=()=>reject(tx.error||request.error||Error('storage'))
   })
  }finally{db.close()}
 }
 async function load(){
  // A fallback write can outlive a temporarily unavailable IndexedDB.
  try{
   const raw=localStorage.getItem(key)
   if(raw!==null)return snapshot(JSON.parse(raw))
  }catch{}
  try{
   const db=await open()
   if(db){
    const saved=await transact(db)
    if(saved!==undefined)return snapshot(saved)
   }
  }catch{}
  return empty()
 }
 async function save(value){
  const next=snapshot(value)
  const db=await open()
  if(!db){
   // One atomic replacement, including an explicit empty set for a reset.
   // Let quota and permissions errors reach the editor. Keep the previous set.
   localStorage.setItem(key,JSON.stringify(next))
  }else{
   await transact(db,next)
   try{localStorage.removeItem(key)}catch{}
  }
 }
 window.CardLooks={load,save,read}
})()
