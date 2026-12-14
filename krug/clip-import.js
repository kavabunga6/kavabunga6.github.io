'use strict'
// Editor only. Never hand a file from a game pack to an audio or video element.
// The only output is fixed-rate mono PCM or a sequence of small RGB332 frames.
;(()=>{
 const rate=12000
 const formats={
   wav:['audio/wav','audio/x-wav','audio/wave','audio/vnd.wave'],
   mp3:['audio/mpeg','audio/mp3','audio/x-mp3','audio/x-mpeg'],
   mp4:['video/mp4'],webm:['video/webm']
 }
 const failure=code=>Object.assign(new Error(code),{code})
 function check(ok,code='format'){if(!ok)throw failure(code)}
 function ascii(d,start,end){
   check(start>=0&&end<=d.byteLength&&start<=end&&end-start<=32)
   let text=''
   for(let i=start;i<end;i++)text+=String.fromCharCode(d.getUint8(i))
   return text
 }
 function base64(bytes){
   let text=''
   for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192))
   return btoa(text)
 }
 async function source(file,allowed){
   check(typeof File==='function'&&file instanceof File,'file')
   const maxMiB=allowed.includes('wav')?32:64
   check(file.size>0&&file.size<=maxMiB*1024*1024,'size')
   const ext=/\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase()
   check(allowed.includes(ext)&&formats[ext].includes(file.type.split(';')[0].trim().toLowerCase()))
   check(typeof FileReader==='function'&&typeof btoa==='function','unsupported')
   const data=await new Promise((resolve,reject)=>{
     const reader=new FileReader()
     const timer=setTimeout(()=>{reject(failure('timeout'));reader.abort()},8000)
     reader.onloadend=()=>clearTimeout(timer)
     reader.onload=()=>resolve(reader.result)
     reader.onerror=reader.onabort=()=>reject(failure('file'))
     try{reader.readAsArrayBuffer(file)}catch{clearTimeout(timer);reject(failure('file'))}
   })
   check(data.byteLength===file.size,'file')
   return {d:new DataView(data),ext}
 }

 // Skip ID3 metadata entirely. Only complete MPEG Layer III frames are given
 // to the audio decoder. Bound the work using frame sizes and sample counts,
 // independent of durations supplied by the file or a variable-bitrate index.
 function mp3Frames(d){
   let start=0,end=d.byteLength
   check(end>=4)
   if(ascii(d,0,3)==='ID3'){
     check(end>=10)
     const v=d.getUint8(3),flags=d.getUint8(5)
     check(v>=2&&v<=4&&d.getUint8(4)!==255&&!(flags&(255>>v)))
     let size=0
     for(let i=6;i<10;i++){
       const b=d.getUint8(i)
       check(b<128)
       size=size*128+b
     }
     start=10+size
     check(start<=end)
     if(v===4&&(flags&16)){
       check(start+10<=end&&ascii(d,start,start+3)==='3DI')
       for(let i=3;i<10;i++)check(d.getUint8(i)===d.getUint8(start+i))
       start+=10
     }
   }
   if(end-start>=128&&ascii(d,end-128,end-125)==='TAG')end-=128
   const high=[0,32,40,48,56,64,80,96,112,128,160,192,224,256,320]
   const low=[0,8,16,24,32,40,48,56,64,80,96,112,128,144,160]
   let samples=0,hz=0,channels=0,trim=0
   for(let pos=start;pos<end;){
     check(pos+4<=end)
     const header=d.getUint32(pos),version=(header>>>19)&3
     check((header>>>21)===2047&&version!==1&&((header>>>17)&3)===1)
     const mpeg1=version===3,bitrate=(mpeg1?high:low)[(header>>>12)&15]
     const freq=[44100,48000,32000][(header>>>10)&3]/(mpeg1?1:version===2?2:4)
     const ch=((header>>>6)&3)===3?1:2
     if(!hz){hz=freq;channels=ch}
     check(bitrate&&freq===hz&&ch===channels&&(header&3)!==2)
     const length=Math.floor((mpeg1?144000:72000)*bitrate/hz)+((header>>>9)&1)
     const side=mpeg1?(ch===1?17:32):(ch===1?9:17)
     const payload=pos+4+(header&65536?0:2)+side
     check(pos+length<=end&&payload<=pos+length)
     if(pos===start&&payload+8<=pos+length&&['Xing','Info'].includes(ascii(d,payload,payload+4))){
       // One optional index frame and encoder priming/padding need not make
       // a source that is exactly one minute long exceed its playback limit.
       const f=d.getUint32(payload+4)
       const encoder=payload+8+(f&1?4:0)+(f&2?4:0)+(f&4?100:0)+(f&8?4:0)
       check(encoder<=pos+length)
       if(encoder+24<=pos+length&&['LAME','Lavc','Lavf'].includes(ascii(d,encoder,encoder+4))){
         const packed=d.getUint32(encoder+20)
         trim=((packed>>>12)&4095)+(packed&4095)
       }
     }else samples+=mpeg1?1152:576
     check(samples-trim<=60*hz,'duration')
     pos+=length
   }
   check(samples>trim)
   return d.buffer.slice(start,end)
 }
 // For an already validated local audio file or video soundtrack. The caller
 // must supply a disposable ArrayBuffer, as decodeAudioData transfers it.
 async function decodeTrack(frames){
   const Offline=window.OfflineAudioContext||window.webkitOfflineAudioContext
   check(Offline,'unsupported')
   let buffer
   try{
     const ctx=new Offline(1,1,rate)
     buffer=await new Promise((resolve,reject)=>{
       const timer=setTimeout(()=>reject(failure('timeout')),12000)
       const failed=()=>{clearTimeout(timer);reject(failure('decode'))}
       try{
         // Callbacks also work in WebKit versions before the promise API.
         ctx.decodeAudioData(frames,b=>{clearTimeout(timer);resolve(b)},failed)?.catch(failed)
       }catch{failed()}
     })
   }catch(e){throw failure(e.code==='timeout'?'timeout':'decode')}
   check(buffer?.sampleRate===rate&&(buffer.numberOfChannels===1||buffer.numberOfChannels===2)&&buffer.length>0,'decode')
   // Some native decoders include a small amount of encoder padding.
   check(buffer.length<=60*rate+Math.ceil(.15*rate),'duration')
   const mono=new Uint8Array(Math.min(60*rate,buffer.length))
   const l=buffer.getChannelData(0),r=buffer.numberOfChannels===2?buffer.getChannelData(1):l
   for(let i=0;i<mono.length;i++)mono[i]=Math.min(255,Math.max(0,128+64*(l[i]+r[i])))
   return base64(mono)
 }
 async function audio(file){
   const {d,ext}=await source(file,['wav','mp3'])
   if(ext==='mp3')return {type:'audio',pcm:await decodeTrack(mp3Frames(d))}
   const u16=i=>d.getUint16(i,true),u32=i=>d.getUint32(i,true)
   check(d.byteLength>=44&&ascii(d,0,4)==='RIFF'&&u32(4)===d.byteLength-8&&ascii(d,8,12)==='WAVE')
   let channels,hz,start,count,chunks=0
   for(let pos=12;pos<d.byteLength;){
     check(++chunks<=64&&pos+8<=d.byteLength)
     const tag=ascii(d,pos,pos+4),size=u32(pos+4),at=pos+8
     pos=at+size+(size&1)
     check(pos<=d.byteLength)
     if(tag==='fmt '){
       check(!channels&&(size===16||size===18&&u16(at+16)===0)&&u16(at)===1)
       channels=u16(at+2);hz=u32(at+4)
       check((channels===1||channels===2)&&hz>=8000&&hz<=192000&&u16(at+14)===16)
       check(u16(at+12)===channels*2&&u32(at+8)===hz*channels*2)
     }else if(tag==='data'){
       check(channels&&!start&&size>0&&size%(channels*2)===0)
       start=at;count=size/(channels*2)
       check(count<=60*hz,'duration')
     }else check(['LIST','JUNK','bext','fact','cue ','smpl','iXML','PAD '].includes(tag))
   }
   check(start)
   const output=new Uint8Array(Math.ceil(count*rate/hz))
   // Average each source interval and both channels before quantizing.
   for(let i=0;i<output.length;i++){
     const a=Math.floor(i*hz/rate),b=Math.min(count,Math.max(a+1,Math.floor((i+1)*hz/rate)))
     let sum=0
     for(let j=a*channels;j<b*channels;j++)sum+=d.getInt16(start+j*2,true)
     output[i]=Math.floor((sum/((b-a)*channels)+32768)/256)
   }
   return {type:'audio',pcm:base64(output)}
 }

 function duration(seconds){
   check(Number.isFinite(seconds)&&seconds>0&&seconds<=60,'duration')
 }
 function dimensions(w,h){
   check(Number.isInteger(w)&&Number.isInteger(h)&&Math.min(w,h)>0&&Math.max(w,h)<=1920&&Math.min(w,h)<=1080,'dimensions')
 }
 function one(items,key){
   const hits=items.filter(x=>x.key===key)
   check(hits.length===1)
   return hits[0]
 }
 // Bounded structural preflight before using the browser's native video decoder.
 // Accept one self-contained AVC video track and at most one optional AAC track.
 function mp4(d){
   let budget=1024
   function boxes({start=0,end=d.byteLength}={},skip=0){
     const result=[]
     for(let i=start+skip;i<end;){
       check(--budget>=0&&i+8<=end)
       const length=d.getUint32(i)
       check(length>=8&&length<=end-i)
       result.push({key:ascii(d,i+4,i+8),start:i+8,end:i+length})
       i+=length
     }
     return result
   }
   const root=boxes(),type=one(root,'ftyp')
   check(type===root[0]&&type.end>=type.start+8&&(type.end-type.start)%4===0)
   check(/^(?:isom|iso[2-9]|mp4[12]|avc1|M4V )$/.test(ascii(d,type.start,type.start+4)))
   check(root.every(b=>['ftyp','moov','moof','mdat','mfra','free','wide','skip','sidx'].includes(b.key)))
   check(root.some(b=>b.key==='mdat'&&b.end>b.start))
   const movie=boxes(one(root,'moov')),tracks=movie.filter(b=>b.key==='trak')
   check(tracks.length>=1&&tracks.length<=2)
   let video=0
   for(const track of tracks){
     const media=boxes(one(boxes(track),'mdia')),handler=one(media,'hdlr')
     check(handler.end>=handler.start+12)
     const kind=ascii(d,handler.start+8,handler.start+12)
     const info=boxes(one(media,'minf'))
     const ref=one(boxes(one(info,'dinf')),'dref'),desc=one(boxes(one(info,'stbl')),'stsd')
     for(const box of [ref,desc])check(box.start+8<=box.end&&d.getUint32(box.start+4)===1)
     const urls=boxes(ref,8),entries=boxes(desc,8)
     const [local]=urls
     check(urls.length===1&&local.key==='url ')
     check(local.end===local.start+4||local.end===local.start+5&&d.getUint8(local.start+4)===0)
     check(d.getUint32(local.start)===1)
     check(entries.length===1)
     const e=entries[0]
     check(e.start+8<=e.end&&d.getUint16(e.start+6)===1)
     if(kind==='vide'){
       check((e.key==='avc1'||e.key==='avc3')&&e.start+78<=e.end)
       dimensions(d.getUint16(e.start+24),d.getUint16(e.start+26))
       one(boxes(e,78),'avcC')
       video++
     }else check(kind==='soun'&&e.key==='mp4a')
   }
   check(video===1)
   return tracks.length>1
 }
 // Accept a complete, sized WebM segment with one VP8/VP9 video track.
 function webm(d){
   let budget=1024
   function elements({start=0,end=d.byteLength}={}){
     let i=start
     function number(id){
       check(i<end)
       const byte=d.getUint8(i++),n=Math.clz32(byte)-23
       check(n<=(id?4:8)&&i+n-1<=end)
       let value=id?byte:byte&(255>>n)
       for(let j=1;j<n;j++)value=value*256+d.getUint8(i++)
       return value
     }
     const items=[]
     while(i<end){
       check(--budget>=0)
       const key=number(true),size=number(false)
       check(size<=end-i)
       items.push({key,start:i,end:i+size})
       i+=size
     }
     return items
   }
   function string(list,key){
     const x=one(list,key)
     return ascii(d,x.start,x.end)
   }
   function uint(list,key){
     const {start,end}=one(list,key)
     check(end>start&&end-start<=4)
     let value=0
     for(let i=start;i<end;i++)value=value*256+d.getUint8(i)
     return value
   }
   const root=elements()
   check(root.length===2&&root[0].key===0x1a45dfa3&&root[1].key===0x18538067)
   check(string(elements(root[0]),0x4282)==='webm')
   const segment=elements(root[1])
   check(segment.every(x=>[0x114d9b74,0x1549a966,0x1654ae6b,0x1f43b675,0x1c53bb6b,0x1254c367,0xec,0xbf].includes(x.key)))
   check(segment.some(x=>x.key===0x1f43b675&&x.end>x.start))
   one(segment,0x1549a966)
   const tracks=elements(one(segment,0x1654ae6b)).filter(x=>x.key===0xae)
   check(tracks.length>=1&&tracks.length<=2)
   let video=0
   for(const track of tracks){
     const fields=elements(track),type=uint(fields,0x83),codec=string(fields,0x86)
     check(!fields.some(x=>x.key===0x6d80))
     if(type===1){
       check(codec==='V_VP8'||codec==='V_VP9')
       const picture=elements(one(fields,0xe0))
       dimensions(uint(picture,0xb0),uint(picture,0xba))
       video++
     }else check(type===2&&(codec==='A_OPUS'||codec==='A_VORBIS'))
   }
   check(video===1)
   return tracks.length>1
 }

 // Up to 600 frames. Copy unchanged pixels from exactly one frame earlier,
 // otherwise write a literal run. A clip has a fixed byte budget, independent
 // of the size or bitrate of the original file.
 function difference(frames,count){
   const stride=128*72
   const data=new Uint8Array(96*54*180)
   data[0]=count>>8;data[1]=count&255
   let i=0,pos=2
   const repeat=at=>at>=stride&&frames[at]===frames[at-stride]
   while(i<frames.length){
     const first=i,limit=Math.min(i+128,frames.length)
     if(repeat(i)){
       while(i<limit&&repeat(i))i++
       if(pos>=data.length)return null
       data[pos++]=128+i-first-1
     }else{
       do{i++}while(i<limit&&!(repeat(i)&&repeat(i+1)&&repeat(i+2)))
       if(pos+1+i-first>data.length)return null
       data[pos++]=i-first-1
       data.set(frames.subarray(first,i),pos)
       pos+=i-first
     }
   }
   return {type:'video',profile:'d10',frames:base64(data.subarray(0,pos))}
 }
 function encodeVideo(frames,seconds,count){
   if(seconds<=3)return {type:'video',frames:base64(frames)}
   const compact=difference(frames,count)
   if(compact)return compact
   // Fast motion can change every pixel. Fall back to a smaller, predictable
   // raster instead of truncating the end or requiring another codec.
   const profile=seconds<=16?'':seconds<=36?'s5':'s3'
   const width=profile?96:128,height=profile?54:72,fps=profile==='s3'?3:profile==='s5'?5:6
   const n=Math.ceil(seconds*fps)
   const reduced=new Uint8Array(n*width*height)
   for(let i=0;i<n;i++){
     const source=Math.min(count-1,Math.floor((i+.5)*10/fps))*128*72
     let at=i*width*height
     for(let y=0;y<height;y++){
       const row=source+Math.floor((y+.5)*72/height)*128
       for(let x=0;x<width;x++)reduced[at++]=frames[row+Math.floor((x+.5)*128/width)]
     }
   }
   return {type:'video',frames:base64(reduced),...(profile?{profile}:{})}
 }
 async function video(file,progress=()=>{},signal){
   const {d,ext}=await source(file,['mp4','webm'])
   const sound=ext==='mp4'?mp4(d):webm(d)
   check(typeof document!=='undefined'&&typeof URL.createObjectURL==='function','unsupported')
   const v=document.createElement('video'),canvas=document.createElement('canvas')
   v.muted=true;v.playsInline=true;v.preload='metadata'
   const ctx=canvas.getContext('2d',{alpha:false,willReadFrequently:true})
   check(ctx&&v.canPlayType(formats[ext][0]),'unsupported')
   const until=performance.now()+120000
   function wait(event,run){
     check(!signal?.aborted,'cancel')
     const remaining=until-performance.now()
     check(remaining>0,'timeout')
     return new Promise((resolve,reject)=>{
       const timer=setTimeout(()=>end('timeout'),remaining)
       const ready=()=>end(),error=()=>end('decode')
       const cancel=()=>end('cancel')
       signal?.addEventListener('abort',cancel,{once:true})
       function end(code){
         signal?.removeEventListener('abort',cancel)
         clearTimeout(timer)
         v.removeEventListener(event,ready)
         v.removeEventListener('error',error)
         if(code)reject(failure(code))
         else resolve()
       }
       v.addEventListener(event,ready)
       v.addEventListener('error',error)
       try{run()}catch{error()}
     })
   }
   // Only the inspected bytes, without a filename, path or caller-supplied URL.
   const url=URL.createObjectURL(new Blob([d.buffer],{type:formats[ext][0]}))
   try{
     await wait('loadedmetadata',()=>{v.src=url})
     const seconds=v.duration
     duration(seconds)
     dimensions(v.videoWidth,v.videoHeight)
     const width=128,height=72,fps=seconds<=3?6:10
     canvas.width=width;canvas.height=height
     const scale=Math.min(width/v.videoWidth,height/v.videoHeight)
     const w=Math.max(1,Math.round(v.videoWidth*scale)),h=Math.max(1,Math.round(v.videoHeight*scale))
     const count=Math.ceil(seconds*fps),frames=new Uint8Array(count*width*height)
     for(let i=0;i<count;i++){
       progress(Math.floor(i*100/count))
       await wait('seeked',()=>{v.currentTime=(i/fps+Math.min(seconds,(i+1)/fps))/2})
       check(v.readyState>=2,'decode')
       duration(v.duration)
       dimensions(v.videoWidth,v.videoHeight)
       ctx.drawImage(v,Math.floor((width-w)/2),Math.floor((height-h)/2),w,h)
       const pixels=ctx.getImageData(0,0,width,height).data
       for(let j=0,k=i*width*height;j<pixels.length;j+=4){
         frames[k++]=(pixels[j]&224)|((pixels[j+1]>>3)&28)|(pixels[j+2]>>6)
       }
     }
     const clip=encodeVideo(frames,seconds,count)
     if(sound){
       progress(100)
       try{
         const pcm=await decodeTrack(d.buffer.slice(0))
         clip.pcm=btoa(atob(pcm).slice(0,Math.floor(seconds*rate)))
       }catch{progress(-1)}
     }
     return clip
   }catch(error){
     if(error instanceof Error&&typeof error.code==='string')throw error
     throw failure('decode')
   }finally{
     v.removeAttribute('src');v.load()
     URL.revokeObjectURL(url)
     canvas.width=canvas.height=0
   }
 }
 window.ClipImport=Object.freeze({audio,video})
})()
