'use strict'
// Shared by the visual editor, the game view and the MCP compiler.
// Composition is materialised in the document so any card can then be edited.
;(()=>{
 const sizes=[24,32,36,52,54]
 function preset(size,t=ru=>ru){
  if(!sizes.includes(size))throw new RangeError('Unknown deck size')
  const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A']
  const result=['♠','♥','♦','♣'].flatMap(suit=>ranks.map((rank,i)=>({name:rank+suit,value:i+2,count:1})).slice(-Math.min(size,52)/4))
  if(size===54)result.push({name:t('Чёрный джокер','Black joker'),value:15,count:1},{name:t('Красный джокер','Red joker'),value:15,count:1})
  return result
 }
 const faceClass=d=>'dk-face dk-'+(['paper','night','ivory','mint'].includes(d.face)?d.face:'paper')
 const backClass=d=>'dk-back dk-'+(['violet','ruby','teal','gold'].includes(d.back)?d.back:'violet')
 // Bound source dimensions before the browser allocates a decoded raster.
 // Never trust a file extension or send the original file and metadata.
 function dimensions(bytes,type){
  const view=new DataView(bytes),u8=i=>view.getUint8(i),u16=i=>view.getUint16(i)
  const tag=i=>String.fromCharCode(...new Uint8Array(bytes,i,4))
  if(type==='image/png'&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a&&tag(12)==='IHDR')
    return [view.getUint32(16),view.getUint32(20)]
  if(type==='image/webp'&&tag(0)==='RIFF'&&tag(8)==='WEBP'){
   const chunk=tag(12)
   if(chunk==='VP8X')return [24,27].map(i=>1+view.getUint16(i,true)+(u8(i+2)<<16))
   if(chunk==='VP8L'&&u8(20)===0x2f){
    const sizes=view.getUint32(21,true)
    return [1+(sizes&16383),1+((sizes>>>14)&16383)]
   }
   if(chunk==='VP8 '&&u8(23)===0x9d&&u16(24)===0x012a)return [26,28].map(i=>view.getUint16(i,true)&16383)
  }
  if(type==='image/jpeg'&&u16(0)===0xffd8){
   for(let i=2;i+9<bytes.byteLength&&u8(i++)===255;){
    while(i<bytes.byteLength&&u8(i)===255)i++
    const marker=u8(i++),size=u16(i)
    if(size<2||marker===0xda)break
    if(marker>=0xc0&&marker<=0xc2&&size>=11)return [u16(i+5),u16(i+3)]
    i+=size
   }
  }
  throw Error('type')
 }
 // Boards and card photos share the same bounded raster decoder.
 async function withRaster(file,render){
  if(!file?.size||file.size>16*1024*1024)throw Error('size')
  const [width,height]=dimensions(await file.slice(0,512*1024).arrayBuffer(),file.type)
  const check=(w,h)=>{if(!w||!h||w*h>32000000||Math.max(w,h)>16384)throw Error('size')}
  check(width,height)
  const img=new Image()
  try{
   // Data URLs work with the local room's img-src policy and preserve EXIF rotation.
   img.src=await new Promise((resolve,reject)=>{
    const reader=new FileReader()
    reader.onload=()=>resolve(reader.result)
    reader.onerror=reader.onabort=()=>reject(reader.error)
    reader.readAsDataURL(file)
   })
   await img.decode()
   const w=img.naturalWidth,h=img.naturalHeight
   check(w,h)
   return await render(img,w,h)
  }finally{img.removeAttribute('src')}
 }
 function readPhoto(file,maxChars=30000){
  return withRaster(file,img=>encodePhoto(img,maxChars))
 }
 function encodePhoto(img,maxChars){
  if(!Number.isInteger(maxChars)||maxChars<1)throw Error('fit')
  maxChars=Math.min(maxChars,30000)
   const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height
   const canvas=document.createElement('canvas'),ctx=canvas.getContext('2d',{alpha:false})
   const scale=Math.min(1,640/Math.max(w,h))
   for(let s=scale;s>scale*.1;s*=.76){
    canvas.width=Math.max(1,Math.round(w*s))
    canvas.height=Math.max(1,Math.round(h*s))
    ctx.imageSmoothingQuality='high'
    ctx.fillStyle='#fff'
    ctx.fillRect(0,0,canvas.width,canvas.height)
    ctx.drawImage(img,0,0,canvas.width,canvas.height)
    for(const quality of [.89,.72]){
     const src=canvas.toDataURL('image/jpeg',quality)
     if(src.length<=maxChars&&Games.flow.validPhoto(src))return src
    }
   }
   throw Error('fit')
 }
 const photo=(src,personal=false)=>typeof src==='string'&&Games.flow.validPhoto(src)?
  '<img class="dk-photo'+(personal?' dk-personal':'')+'" alt="" draggable="false" src="'+src+'">':''
 function back(d){
  return '<span class="'+backClass(d)+'" aria-hidden="true">'+(photo(d.backPhoto)||'<i></i>')+'</span>'
 }
 const symbols=t=>({'':t('Без знака','None'),key:t('Ключ','Key'),gem:t('Камень','Gem'),map:t('Карта','Map'),pearl:t('Жемчуг','Pearl'),
  bridge:t('Мост','Bridge'),tent:t('Шатёр','Stall'),water:t('Капля','Drop'),coin:t('Монета','Coin'),heart:t('Сердце','Heart'),
  star:t('Звезда','Star'),sun:t('Солнце','Sun'),moon:t('Луна','Moon')})
 // These are static vector illustrations. A game can only reference a known key.
 const designs={
  key:'<path d="M25 29 11 43v6h6v-5h6v-5l7-7" fill="#ffb528"/><circle cx="35" cy="21" r="13" fill="#ffcc47"/><circle cx="37" cy="19" r="5" fill="#ffe698"/>',
  gem:'<path d="M5 21 15 9h26l10 12-23 27Z" fill="#4a89e6"/><path d="m5 21 46 0-10-12H15Z" fill="#69e3ff"/><path d="m19 21 9 27 9-27-9-12Z" fill="#35bfd5"/><path d="M18 15h4l-3 3h-4Z" fill="white" stroke="none"/>',
  map:'<path d="m6 11 15-4 14 6 15-4v36l-15 4-14-6-15 4Z" fill="#ffdc8c"/><path d="M21 7v36m14 6V13" opacity=".35"/><path d="M12 37Q8 14 26 26T43 21" fill="none" stroke-dasharray="3 4"/><path d="m39 16 7 6m-7 0 7-6" stroke="#ad2440"/>',
  pearl:'<circle cx="28" cy="28" r="20" fill="#9d8bd9"/><circle cx="25" cy="25" r="16" fill="#e0dafa" stroke="none"/><circle cx="21" cy="20" r="6" fill="white" stroke="none"/>',
  bridge:'<path d="M4 23h48v16H42Q28 15 14 39H4Z" fill="#dd9c65"/><path d="M7 23v-9m14 9v-9m14 9v-9m14 9v-9M5 16h46"/><path d="M5 45q5-4 11 0t12 0 11 0 12 0" fill="none" stroke="#21aeca" stroke-width="4"/>',
  tent:'<path d="M10 19h36v26H10Z" fill="#ffcd69"/><path d="M10 26h36v11H10Z" fill="#753e52"/><path d="M12 9h32l7 14q-1 9-11 3-6 7-12 0-6 7-12 0-10 6-11-3Z" fill="#ee5564"/><path d="M22 10 17 25q5 6 10 0V10m9 0 4 15q5 5 9-1l-7-14" fill="#fff3cd" stroke="none"/>',
  water:'<path d="M28 5Q11 25 11 33a17 17 0 0 0 34 0Q45 25 28 5Z" fill="#50b9eb"/><path d="M21 29q-5 9 4 13" fill="none" stroke="white" stroke-width="4"/>',
  coin:'<circle cx="28" cy="28" r="21" fill="#ffcf60"/><circle cx="28" cy="28" r="15" fill="#f3a12f"/><path d="m28 17 8 11-8 11-8-11Z" fill="#fff3b7"/>',
  heart:'<path d="M28 48C-14 21 16-2 28 16 40-2 70 21 28 48Z" fill="#ea4260"/><path d="M12 21q0-5 5-6" fill="none" stroke="#ffdada" stroke-width="4"/>',
  star:'<path d="m28 5 7 14 16 2-12 12 3 16-14-8-14 8 3-16L5 21l16-2Z" fill="#ffc34c"/><path d="m28 13 3 12-16-2 9-1Z" fill="white" stroke="none"/>',
  sun:'<path d="M28 3v50M3 28h50M10 10l36 36m0-36L10 46" stroke="#e59622" stroke-width="4"/><circle cx="28" cy="28" r="16" fill="#ffd047"/>',
  moon:'<path d="M33 6a20 20 0 0 0 15 30A21 21 0 1 1 33 6Z" fill="#ffd067"/><path d="m41 9 3 8 7 2-7 2-3 8-2-8-7-2 7-2Z" fill="#ffedb4"/>'
 }
 function symbol(key){
  return Object.hasOwn(designs,key)?'<svg class="dk-emblem" aria-hidden="true" viewBox="0 0 56 56" stroke="#442943" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+designs[key]+'</svg>':''
 }
 function front(c,d,escape){
  const rank=/^(10|[2-9JQKA])([♠♥♦♣])$/.exec(c.name)
  const red=rank&&'♥♦'.includes(rank[2])
  const value=escape((c.value>0?'+':'')+(c.value??''))
  const label=rank?'<span class="dk-pip'+(red?' dk-red':'')+'">'+rank[1]+rank[2]+'</span>':'<span class="dk-title">'+escape(c.name)+'</span>'
  const own=photo(c.photo,true)
  return (own||photo(d.facePhoto))+'<b class="dk-value">'+value+'</b><span class="dk-content">'+
    (own?'':symbol(c.symbol))+label+'</span><small>'+escape(d.name)+'</small>'
 }
 const kit={preset,sizes,faceClass,back,front,symbols,readPhoto,photo,withRaster,encodePhoto}
 if(typeof window!=='undefined')window.DeckKit=kit
 if(typeof module!=='undefined'&&module.exports)module.exports=kit
})()
