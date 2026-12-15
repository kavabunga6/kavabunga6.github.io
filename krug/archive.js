'use strict'
// A local, password-encrypted checkpoint. Only its owner should keep the file.
// No DOM, network access, device identity, or saved password.
;(()=>{
 const GameDataPolicy=typeof module!=='undefined'&&module.exports?require('./game-data.js'):window.GameData
 const maxBytes=6*1024*1024,plainLimit=4*1024*1024
 const saveHeader={format:'krug-save',version:1,kdf:'PBKDF2-SHA256',iterations:600000,cipher:'AES-256-GCM'}
 const profileHeader={...saveHeader,format:'krug-profile'}
 const fail=code=>{throw Object.assign(new Error(code),{code})}
 const supported=()=>!!(globalThis.crypto?.subtle&&globalThis.crypto?.getRandomValues&&
   typeof TextEncoder==='function'&&typeof TextDecoder==='function'&&typeof btoa==='function'&&typeof atob==='function')
 const bytes=text=>new TextEncoder().encode(text)
 const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 const integer=(n,min,max=Number.MAX_SAFE_INTEGER)=>Number.isSafeInteger(n)&&n>=min&&n<=max
 const fields=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]))
 const rootFields=['version','game','pack','players','state','rev','log','rolls','mode','uid','time',
   'seatLimit','hostId','protectedRoom','playtest','resultId','gameId','manual','saveNumber','copyName','evening']
 const playerFields=['id','name','avatar','bot','profileId','botLevel','botStyle']
 const eveningFields=['id','groupId','name','startedAt','pausedMs','finishedAt','suspended']
 // "secret" in an authored role is game content and must stay in the archive.
 const transport=/^(?:(?:access|seat|join|auth|refresh|room|peer|host|resume)?token|(?:room|join|host)?(?:pass(?:word|phrase)|pin)|credentials|authorization|relay|session|sessionId|roomCode|peerId|seatKey|hostKey|peerSecret|hostSecret|transport)$/i
 function portable(s){
   if(!record(s)||!Array.isArray(s.players)||!integer(s.players.length,1,12))fail('snapshot')
   const out=fields(s,rootFields)
   out.players=s.players.map(p=>fields(p,playerFields))
   if(out.evening!==undefined)out.evening=fields(out.evening,eveningFields)
   return out
 }
 function validate(s){
   let count=0
   function inspect(value,depth){
     if(++count>120000||depth>48)fail('snapshot')
     if(typeof value==='number'&&!Number.isFinite(value))fail('snapshot')
     if(typeof value==='string'&&/<(?:[!?]|\/?[a-z][^<>]*>)/i.test(value))fail('snapshot')
     if(!value||typeof value!=='object')return
     for(const key of Object.keys(value)){
       if(key==='__proto__'||key==='prototype'||key==='constructor'||/[<>]/.test(key)||transport.test(key))fail('snapshot')
       inspect(value[key],depth+1)
     }
   }
   inspect(s,0)
   if(s?.resultId!==undefined&&(typeof s.resultId!=='string'||!/^[a-f0-9]{32}$/.test(s.resultId))||
      s?.gameId!==undefined&&(typeof s.gameId!=='string'||!/^[a-z0-9_-]{1,64}$/.test(s.gameId)))fail('snapshot')
   if(!record(s)||s.version!==1||typeof s.game!=='string'||!Object.hasOwn(window.Games,s.game)||
      !record(s.state)||!record(s.pack)||!record(s.rolls)||!Array.isArray(s.log)||s.log.length>100||
      !Array.isArray(s.players)||!integer(s.players.length,1,12)||!integer(s.rev,0))fail('snapshot')
   const g=window.Games[s.game],p=s.pack
   if((p.game!==undefined&&p.game!==s.game)||((s.game==='flow'||s.game==='route'||p.game!==undefined)&&g.validate&&!g.validate(p)))fail('snapshot')
   const limits=s.game==='flow'?g.limits(p):g
   if(!integer(s.players.length,limits.min,limits.max))fail('snapshot')
   const names=new Set()
   for(const [i,player] of s.players.entries()){
     if(!record(player)||player.id!=='p'+i||typeof player.name!=='string'||!player.name.trim()||
        player.name.length>96||names.has(player.name)||
        player.profileId!==undefined&&(typeof player.profileId!=='string'||!/^[a-f0-9]{32}$/.test(player.profileId))||(player.bot!==undefined&&typeof player.bot!=='boolean')||
        (player.botLevel!==undefined&&(!player.bot||!['easy','normal','hard'].includes(player.botLevel)))||
        (player.botStyle!==undefined&&(!player.bot||!['careful','balanced','bold'].includes(player.botStyle)))||
        (player.avatar!==undefined&&!integer(player.avatar,0,5)))fail('snapshot')
     names.add(player.name)
   }
   const player=id=>typeof id==='string'&&s.players.some(p=>p.id===id)
   for(const [id,n] of Object.entries(s.rolls))if(!player(id)||!Number.isSafeInteger(n))fail('snapshot')
   for(const event of s.log)if(!record(event)||!player(event.id)||event.only!==undefined&&event.only!==event.id)fail('snapshot')
   if(s.playtest!==undefined&&typeof s.playtest!=='boolean'||
      s.mode!==undefined&&!['local','lan','bt','online'].includes(s.mode)||
      s.uid!==undefined&&(typeof s.uid!=='string'||!/^[a-z0-9_-]{1,128}$/i.test(s.uid))||
      s.seatLimit!==undefined&&!integer(s.seatLimit,s.players.length,12)||
      s.time!==undefined&&!integer(s.time,0,8640000000000000)||
      s.saveNumber!==undefined&&!integer(s.saveNumber,1)||
      s.copyName!==undefined&&(typeof s.copyName!=='string'||s.copyName.length>128)||
      ['protectedRoom','manual'].some(k=>s[k]!==undefined&&typeof s[k]!=='boolean'))fail('snapshot')
   if(s.evening!==undefined){
     const e=s.evening
     if(!record(e)||['id','groupId','name'].some(k=>e[k]!==undefined&&(typeof e[k]!=='string'||e[k].length>128))||
        ['startedAt','pausedMs','finishedAt','suspended'].some(k=>e[k]!==undefined&&!integer(e[k],0,8640000000000000)))fail('snapshot')
   }
   if(!window.Table.usable(s))fail('snapshot')
   return portable(s)
 }
 function checkpoint(s){
   try{return validate(s)}catch{fail('snapshot')}
 }
 function checkPassword(value){
   if(!supported())fail('unsupported')
   if(typeof value!=='string'||value.length>256||!integer(Array.from(value).length,8,128)||/[\uD800-\uDFFF]/u.test(value))fail('password')
 }
 function encode(data){
   let text=''
   for(let i=0;i<data.length;i+=16384)text+=String.fromCharCode(...data.subarray(i,i+16384))
   return btoa(text)
 }
 function decode(text){
   if(typeof text!=='string'||text.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(text))fail('format')
   let raw
   try{raw=atob(text)}catch{fail('format')}
   if(btoa(raw)!==text)fail('format')
   const data=new Uint8Array(raw.length)
   for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i)
   return data
 }
 async function derive(password,salt,usage){
   const subtle=globalThis.crypto.subtle
   const key=await subtle.importKey('raw',bytes(password),'PBKDF2',false,['deriveKey'])
   return subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt,iterations:saveHeader.iterations},key,
     {name:'AES-GCM',length:256},false,[usage])
 }
 // Profile and party exports use the same password policy. The authenticated
 // header binds each payload to its own type, even if a file is renamed.
 const algorithm=(header,iv)=>({name:'AES-GCM',iv,tagLength:128,additionalData:bytes(JSON.stringify(header))})
 async function encrypt(header,text,password){
   if(text.length>plainLimit)fail('size')
   const plain=bytes(text)
   if(plain.length>plainLimit)fail('size')
   const salt=globalThis.crypto.getRandomValues(new Uint8Array(16)),iv=globalThis.crypto.getRandomValues(new Uint8Array(12))
   const key=await derive(password,salt,'encrypt')
   const data=await globalThis.crypto.subtle.encrypt(algorithm(header,iv),key,plain)
   return JSON.stringify({...header,salt:encode(salt),iv:encode(iv),data:encode(new Uint8Array(data))})
 }
 async function decrypt(header,text,password){
   checkPassword(password)
   if(typeof text!=='string')fail('format')
   if(text.length>maxBytes)fail('size')
   // The v1 envelope is a flat, ASCII-only JSON object with fixed key parameters.
   // Reject oversized or nested containers before parsing or deriving a key.
   if(/[^\x20-\x7e\r\n\t]|\[|\]/.test(text)||text.indexOf('{')!==text.lastIndexOf('{'))fail('format')
   let doc
   try{doc=JSON.parse(text)}catch{fail('format')}
   if(!record(doc)||Object.keys(doc).length!==8||Object.keys(header).some(k=>doc[k]!==header[k])||
     typeof doc.salt!=='string'||doc.salt.length!==24||typeof doc.iv!=='string'||doc.iv.length!==16||
     typeof doc.data!=='string'||JSON.stringify(doc)!==text.trim())fail('format')
   if(doc.data.length>Math.ceil((plainLimit+16)/3)*4)fail('size')
   const salt=decode(doc.salt),iv=decode(doc.iv),data=decode(doc.data)
   if(salt.length!==16||iv.length!==12||data.length<=16)fail('format')
   if(data.length>plainLimit+16)fail('size')
   const key=await derive(password,salt,'decrypt')
   let plain
   try{plain=await globalThis.crypto.subtle.decrypt(algorithm(header,iv),key,data)}catch{fail('unlock')}
   try{return GameDataPolicy.decode(plain,plainLimit,400000)}catch{fail('snapshot')}
 }
 async function seal(snapshot,password){
   checkPassword(password)
   let text
   try{
     text=JSON.stringify(portable(snapshot),(key,v)=>transport.test(key)?undefined:v)
   }catch{fail('snapshot')}
   if(text.length>plainLimit)fail('size')
   checkpoint(GameDataPolicy.parse(text,400000))
   return encrypt(saveHeader,text,password)
 }
 async function open(text,password){
   return checkpoint(await decrypt(saveHeader,text,password))
 }
 // passport.js owns the profile-specific allowlist, on both export and import.
 async function sealProfile(profile,password){
   checkPassword(password)
   return encrypt(profileHeader,JSON.stringify(profile),password)
 }
 const openProfile=(text,password)=>decrypt(profileHeader,text,password)
 window.GameArchive=Object.freeze({supported,maxBytes,seal,open,sealProfile,openProfile})
})()
