'use strict'
// Same data-only policy on the device, in the authoring process and on HTTP.
;(()=>{
 // Refuse non-JSON values before stringify, including getters and toJSON hooks.
 // The limit also bounds unused fields in hand-written configurations.
 function plainData(value,maxNodes=100000){
   let count=0
   function visit(o,depth){
     if(depth>48||++count>maxNodes)return false
     if(o===null||typeof o==='boolean'||typeof o==='string')return true
     if(typeof o!=='object')return Number.isFinite(o)
     const proto=Object.getPrototypeOf(o),array=Array.isArray(o)
     if(array?proto!==Array.prototype:proto!==Object.prototype&&proto!==null)return false
     const keys=Reflect.ownKeys(o)
     if(array&&keys.length!==o.length+1)return false
     for(const k of keys){
       if(array&&k==='length')continue
       if(typeof k!=='string'||['__proto__','prototype','constructor','toJSON'].includes(k))return false
       const d=Object.getOwnPropertyDescriptor(o,k)
       if(!d.enumerable||!Object.hasOwn(d,'value')||!visit(d.value,depth+1))return false
     }
     return true
   }
   return visit(value,0)
 }


 function parse(text,maxNodes){
   const value=JSON.parse(text)
   if(!plainData(value,maxNodes))throw Error('Invalid game data')
   return value
 }
 function decode(bytes,maxBytes,maxNodes){
   if(!bytes.byteLength||bytes.byteLength>maxBytes)throw Error('Game file size')
   return parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes),maxNodes)
 }
 async function file(blob,maxBytes){
   if(!blob.size||blob.size>maxBytes)throw Error('Game file size')
   return decode(await blob.arrayBuffer(),maxBytes)
 }
 // Content-Length is only an early check. Count the actual decoded stream
 // before collecting it into a JSON document, including on compressed links.
 async function response(res,maxBytes){
   const type=res.headers.get('content-type')?.split(';')[0].trim().toLowerCase()
   if(type!=='application/json'||Number(res.headers.get('content-length'))>maxBytes||!res.body?.getReader){
     await res.body?.cancel()
     throw Error('Game response')
   }
   const reader=res.body.getReader(),data=new Uint8Array(maxBytes)
   let length=0
   try{
     while(true){
       const {done,value}=await reader.read()
       if(done)break
       if(value.byteLength>maxBytes-length){
         await reader.cancel()
         throw Error('Game response size')
       }
       data.set(value,length)
       length+=value.byteLength
     }
   }finally{reader.releaseLock()}
   return decode(data.subarray(0,length),maxBytes)
 }
 const api=Object.freeze({plainData,parse,decode,file,response})
 if(typeof module!=='undefined'&&module.exports)module.exports=api
 if(typeof window!=='undefined')window.GameData=api
})()
