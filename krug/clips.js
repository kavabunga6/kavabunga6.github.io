'use strict'
// A game or peer can provide bounded samples and pixels only. File readers
// and browser media decoders are confined to the optional authoring tools.
;(()=>{
 const bytes=s=>s.length/4*3-(s.endsWith('==')?2:s.endsWith('=')?1:0)
 // IMA ADPCM. Each clip starts with predictor and index zero, low nibble
 // first. The same small decoder runs everywhere, including the offline build.
 const steps=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,
   80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,
   658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,
   3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,
   16818,18500,20350,22385,24623,27086,29794,32767]
 const delta=[-1,-1,-1,-1,2,4,6,8]
 function advance(state,code){
   const step=steps[state.index]
   const diff=(step>>3)+(code&4?step:0)+(code&2?step>>1:0)+(code&1?step>>2:0)
   state.index=Math.min(88,Math.max(0,state.index+delta[code&7]))
   state.value=Math.min(32767,Math.max(-32768,state.value+(code&8?-diff:diff)))
   return state.value
 }
 function compact(clip){
   if(!clip.pcm||bytes(clip.pcm)<=120000)return clip
   const {pcm,...result}=clip,samples=atob(pcm)
   if(samples.length>720000)throw Error('duration')
   const state={value:0,index:0}
   const out=new Uint8Array(Math.ceil(samples.length/2))
   for(let i=0;i<samples.length;i++){
     const d=(samples.charCodeAt(i)-128)*256-state.value
     const code=(d<0?8:0)|Math.min(7,Math.floor(Math.abs(d)*4/steps[state.index]))
     advance(state,code)
     out[i>>1]|=code<<((i&1)*4)
   }
   let raw=''
   for(let i=0;i<out.length;i+=8192)raw+=String.fromCharCode(...out.subarray(i,i+8192))
   return {...result,adpcm:btoa(raw)}
 }
 function samplesOf(clip){
   const raw=atob(clip.adpcm||clip.pcm)
   const result=new Float32Array(raw.length*(clip.adpcm?2:1))
   const state={value:0,index:0}
   for(let i=0;i<result.length;i++)result[i]=clip.adpcm?
     advance(state,(raw.charCodeAt(i>>1)>>((i&1)*4))&15)/32768:(raw.charCodeAt(i)-128)/128
   return result
 }
 function duration(c){
   if(!c.frames)return (c.adpcm?bytes(c.adpcm)*2:bytes(c.pcm))/12000
   if(c.profile==='d10'){const head=atob(c.frames.slice(0,4));return (head.charCodeAt(0)*256+head.charCodeAt(1))/10}
   const f=Games.route.clipFormat(c)
   return bytes(c.frames)/(f.width*f.height*f.fps)
 }
 function sameClip(a,b){
   return a.type===b.type&&a.profile===b.profile&&a.frames===b.frames&&a.pcm===b.pcm&&a.adpcm===b.adpcm
 }
 const label=(c,t)=>((c.type==='video'?t('Видео','Video'):t('Звук','Sound'))+' · '+
   Math.max(.1,duration(c)).toLocaleString(t('ru','en'),{maximumFractionDigits:1})+t(' с',' s'))
 let ctx,player,automatic='',timer,scene=''
 const valid=c=>Games.route.validClip(c)
 function controls(c,{t,icon},editor=false){
   if(!editor&&!c)return autoControl(t)
   if(!valid(c))return ''
   const {width,height}=Games.route.clipFormat(c)
   return '<div class="clip-widget">'+(c.frames?'<canvas width="'+width+'" height="'+height+'" aria-label="'+
     t('Видео клетки','Space video')+'"></canvas>':'')+'<div class="clip-row">'+
     '<button type="button" class="btn clip-play" aria-pressed="false">'+
     icon('play')+icon('stop')+'<span>'+label(c,t)+'</span></button>'+
     (editor?'<button type="button" data-re="clip-remove" class="btn re-tool danger" aria-label="'+
       t('Убрать с клетки','Remove from space')+'">'+icon('trash')+'</button>':'')+
     '</div><small role="status" hidden></small></div>'+(editor?'':autoControl(t))
 }
 function autoControl(t){
   return '<button type="button" class="clip-auto" role="switch" aria-checked="false"><span>'+
     t('Автовоспроизведение','Play automatically')+'</span><i aria-hidden="true"></i></button>'
 }
 function draw(el,data,index=-1){
   const canvas=el.querySelector('canvas'),g=canvas?.getContext('2d')
   if(!g||!data)return
   const pixels=canvas.width*canvas.height
   const frame=g.createImageData(canvas.width,canvas.height),rgba=frame.data
   // Use a middle frame for the still, including clips that fade in from black.
   const off=(index<0?Math.floor(data.length/(2*pixels)):index)*pixels
   for(let i=0;i<pixels;i++){
     const b=data[off+i]
     rgba[i*4]=(b>>5)*255/7
     rgba[i*4+1]=((b>>2)&7)*255/7
     rgba[i*4+2]=(b&3)*85
     rgba[i*4+3]=255
   }
   g.putImageData(frame,0,0)
 }
 function state(p,running){
   const button=p.el.querySelector('.clip-play')
   button.setAttribute('aria-pressed',String(running))
   button.setAttribute('aria-label',(running?p.t('Остановить','Stop'):p.t('Воспроизвести','Play'))+' · '+label(p.clip,p.t))
   button.style.removeProperty('--progress')
 }
 function stop(){
   clearTimeout(timer)
   if(!player)return
   const p=player;player=null
   cancelAnimationFrame(p.raf)
   if(p.source){
     p.source.onended=null
     try{p.source.stop()}catch{}
     p.source.disconnect()
   }
   state(p,false)
   if(p.frames&&p.el.isConnected)draw(p.el,p.frames)
 }
 function warn(p){
   const hint=p.el.querySelector('[role=status]')
   hint.textContent=p.t('Звук недоступен. Проверьте разрешения браузера и нажмите на воспроизведение.','Audio unavailable. Check your browser settings and press play.')
   hint.hidden=false
 }
 async function soundContext(){
   ctx??=new (window.AudioContext||window.webkitAudioContext)()
   if(ctx.state!=='running')await ctx.resume()
   if(ctx.state!=='running')throw Error('audio')
   return ctx
 }
 function play(el,clip,t){
   stop()
   if(!el.isConnected||document.hidden||!valid(clip))return
   const p=player={el,t,clip,frames:clip.frames?Games.route.framePixels(clip):null,index:-1}
   const {fps}=Games.route.clipFormat(clip)
   const length=duration(clip),start=performance.now()
   state(p,true)
   el.querySelector('[role=status]').hidden=true
   if(clip.pcm||clip.adpcm)soundContext().then(a=>{
     if(player!==p||!p.el.isConnected)return
     const samples=samplesOf(clip)
     const buffer=a.createBuffer(1,samples.length,12000),mono=buffer.getChannelData(0)
     for(let i=0;i<mono.length;i++){
       const fade=Math.min(1,i/96,(mono.length-1-i)/96)
       mono[i]=samples[i]*.35*fade
     }
     p.source=a.createBufferSource()
     p.source.buffer=buffer
     p.source.connect(a.destination)
     p.source.start()
   }).catch(()=>{if(player===p){warn(p);if(!p.frames)stop()}})
   function tick(now){
     if(p!==player)return
     const s=Math.max(0,now-start)/1000
     if(!p.el.isConnected||s>=length||document.hidden)return stop()
     if(p.frames&&p.index!==Math.floor(s*fps))draw(p.el,p.frames,p.index=Math.floor(s*fps))
     p.el.querySelector('.clip-play').style.setProperty('--progress',Math.round(s/length*100)+'%')
     p.raf=requestAnimationFrame(tick)
   }
   p.raf=requestAnimationFrame(tick)
 }
 function bind(el,c,t){
   if(!el||!valid(c))return
   const same=player&&sameClip(player.clip,c)
   if(same){player.el=el;state(player,true)}
   else state({el,t,clip:c},false)
   if(c.frames)draw(el,same?player.frames:Games.route.framePixels(c),same?player.index:-1)
   el.querySelector('.clip-play').onclick=()=>player?.el===el?stop():play(el,c,t)
 }
 function mount(root,v,session,t,landing){
   const id=session+'|'+v.step
   if(scene!==id){stop();scene=id}
   const toggle=root.querySelector('.clip-auto')
   if(!toggle)return
   const enabled=()=>!!session&&automatic===session
   const reflect=()=>toggle.setAttribute('aria-checked',String(enabled()))
   reflect()
   toggle.onclick=()=>{
     if(enabled()){automatic='';stop()}
     else{
       automatic=session
       // Unlock audio only from this device's own user gesture.
       soundContext().catch(()=>{})
     }
     reflect()
   }
   if(!valid(v.clip))return
   bind(root.querySelector('.clip-widget'),v.clip,t)
   if(!landing||!enabled()||document.hidden)return
   timer=setTimeout(()=>{
     const el=root.querySelector('.clip-widget')
     if(el&&scene===id&&enabled()&&!document.hidden)play(el,v.clip,t)
   },landing.delay)
 }
 function reset(leave=false){
   stop();scene=''
   if(leave)automatic=''
 }
 document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()})
 window.addEventListener('pagehide',stop)
 window.RouteClips={controls,mount,bind,stop,reset,label,duration,compact,sameClip}
})()
