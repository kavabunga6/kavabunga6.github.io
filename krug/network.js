'use strict'
window.Transport=(()=>{
  let active=null,listener=()=>{}
  const fire=event=>listener(event)
  // Only the published Pages client may opt in to a split-origin refresh
  // cookie. User-configured third-party relays keep credential-free fetches.
  const pagesRelay=base=>!window.Native&&location.origin==='https://kavabunga6.github.io'&&base==='https://krug-online.onrender.com'
  // Send large media from the seat-specific view in bounded ASCII chunks
  // before the ordinary snapshot. Older players ignore extra parts and still play.
  // Leave room for escaped quotes in an array of up to 144 photos.
  const maxClip=1800000,chunkSize=kind=>kind==='photoPart'?199500:199800
  const sameTurn=(a,m)=>a&&typeof m.session==='string'&&m.session===a.session&&
    Number.isSafeInteger(m.v?.step)&&a.step===m.v.step
  // Split only a large seat-specific projection, never the source map.
  // A 340k-character atlas plus movement paths and non-ASCII labels can
  // exceed the 512 KiB native message limit even after card photos split.
  const atlasChunk=60000,maxAtlas=600000
  function packets(c,id,m){
    if(c.host&&m.kind==='state'&&m.game==='flow'){
      const field=m.v?.atlasBoard?'atlasBoard':'board',board=m.v?.[field]
      if(board?.atlas){
        const preview=JSON.stringify({...m,v:{...m.v,photos:undefined}})
        if(preview.length>133333&&new TextEncoder().encode(preview).length>400000){
          const text=JSON.stringify(board.atlas),parts=[]
          const atlasRef=c.atlasSeq=(c.atlasSeq||0)+1
          if(text.length>maxAtlas)throw Error('Oversize atlas projection')
          for(let at=0;at<text.length;at+=atlasChunk){
            parts.push(JSON.stringify({kind:'atlasPart',atlasRef,at,total:text.length,data:text.slice(at,at+atlasChunk)}))
          }
          const v={...m.v,[field]:{...board,atlas:undefined}}
          return parts.concat(mediaPackets(c,id,{...m,v,atlasRef}))
        }
      }
    }
    return mediaPackets(c,id,m)
  }
  function mediaPackets(c,id,m){
    const field=m.game==='flow'?'photos':m.game==='route'?'clip':null
    if(!c.host||m.kind!=='state'||!field||!m.v?.[field]){
      if(m.kind==='state'||m.kind==='lobby'||m.kind==='ended'||m.kind==='replaced')c.clips?.delete(id)
      return [JSON.stringify(m)]
    }
    const photos=field==='photos'?m.v.photos:null
    const frame=ref=>JSON.stringify({...m,v:{...m.v,[field]:undefined},[photos?'photoRef':'clipRef']:ref})
    const known=c.clips?.get(id)
    if(known&&known.session===m.session&&known.field===field&&
       (photos?photos.length===known.photos.length&&photos.every((p,i)=>p===known.photos[i]):sameTurn(known,m)))
      return [frame(known.ref)]
    c.clips?.delete(id)
    const text=JSON.stringify(m)
    if(text.length<=460000&&(text.length<=153333||new TextEncoder().encode(text).length<=460000))return [text]
    const data=JSON.stringify(m.v[field])
    if(data.length>maxClip||/[^\x20-\x7e]/.test(data))return [frame()]
    const ref=c.clipSeq=(c.clipSeq||0)+1
    const parts=[],kind=photos?'photoPart':'clipPart',partSize=chunkSize(kind)
    for(let at=0;at<data.length;at+=partSize){
      const part=JSON.stringify({kind,clipRef:ref,at,total:data.length,data:data.slice(at,at+partSize)})
      if(part.length>200000)return [frame()]
      parts.push(part)
    }
    parts.push(frame(ref))
    c.clips??=new Map()
    c.clips.set(id,{ref,session:m.session,step:m.v.step,field,photos})
    return parts
  }
  function receive(c,event){
    if(event.type==='close')c.clips?.delete(event.id)
    if(event.type!=='data'||typeof event.text!=='string')return fire(event)
    if(!c.effect&&!c.atlas&&!event.text.includes('atlasRef')&&!event.text.includes('clipPart')&&!event.text.includes('photoPart'))return fire(event)
    let m
    try{m=JSON.parse(event.text)}catch{return}
    if(m?.kind==='atlasPart'){
      if(c.host||event.id!=='host')return
      const {atlasRef:ref,at,total,data}=m
      if(!Number.isSafeInteger(ref)||ref<1||!Number.isInteger(total)||total<1||total>maxAtlas||
         !Number.isInteger(at)||at<0||at>=total||typeof data!=='string'||data.length!==Math.min(total-at,atlasChunk))return
      if(at===0)c.atlas={ref,total,text:''}
      const a=c.atlas
      if(a?.ref===ref&&a.total===total&&a.text.length===at)a.text+=data
      return
    }
    if(m?.kind==='clipPart'||m?.kind==='photoPart'){
      const partSize=chunkSize(m.kind)
      if(c.host||event.id!=='host')return
      const {clipRef:ref,at,total,data}=m
      if(!Number.isSafeInteger(ref)||ref<1||!Number.isInteger(total)||total<1||total>maxClip||
        typeof data!=='string'||!data.length||data.length>partSize||/[^\x20-\x7e]/.test(data))return
      // Only one assembly per guest, exact offsets and bounded part count.
      if(at===0)c.effect={kind:m.kind,ref,total,text:''}
      const a=c.effect
      if(!a||a.kind!==m.kind||a.ref!==ref||a.total!==total||a.text.length!==at||data.length!==Math.min(total-at,partSize))return
      a.text+=data
      return
    }
    if(!c.host&&event.id==='host'&&(m?.kind==='state'||m?.kind==='lobby')){
      const board=c.atlas
      c.atlas=null
      if(m.atlasRef!==undefined){
        if(!board||m.game!=='flow'||m.kind!=='state'||m.atlasRef!==board.ref||board.total!==board.text.length)return
        try{event={...event,atlas:window.GameData.parse(board.text)}}catch{return}
      }
      const a=c.effect
      c.effect=null
      if(a?.kind==='photoPart'&&m.kind==='state'&&m.game==='flow'&&m.photoRef===a.ref&&m.v&&!m.v.photos){
        let photos
        if(a.photos&&m.session===a.session)photos=a.photos
        else if(a.text?.length===a.total&&a.total>0){
          try{photos=JSON.parse(a.text)}catch{}
        }
        // One cached set per receiving device, never shared across rooms.
        if(Array.isArray(photos)&&photos.length<=144&&photos.every(Games.flow.validPhoto)){
          c.effect={kind:a.kind,ref:a.ref,session:m.session,photos}
          event={...event,cardPhotos:photos}
        }
      }
      if(a?.kind==='clipPart'&&m.kind==='state'&&m.game==='route'&&m.clipRef===a.ref&&m.v&&!m.v.clip){
        let clip
        if(a.clip&&sameTurn(a,m))clip=a.clip
        else if(a.text?.length===a.total&&a.total>0){
          try{clip=JSON.parse(a.text)}catch{}
        }
        if(window.Games?.route?.validClip(clip)){
          c.effect={kind:a.kind,ref:a.ref,session:m.session,step:m.v.step,clip}
          event={...event,routeClip:clip}
        }
      }
    }
    fire(event)
  }
  async function request(route,method='GET',id='',body,other='',base='',signal,resync=false){
    const headers={}
    if(resync)headers['X-Resync']='1'
    if(id)headers['X-Peer']=id
    if(other)headers['X-To']=other
    const controller=new AbortController()
    const abort=()=>controller.abort()
    signal?.addEventListener('abort',abort,{once:true})
    const timeout=!base?9000:route==='poll'?32000:['open','host'].includes(route)?95000:15000
    const tm=setTimeout(abort,timeout)
    const refresh=['host','resume','close','claim'].includes(route)
    const credentials=!refresh?'omit':base===location.origin?'same-origin':pagesRelay(base)?'include':'omit'
    try{
      const res=await fetch((base?base+'/api/online/':'/api/')+route,{method,headers,body,signal:controller.signal,cache:'no-store',
        redirect:'error',credentials,referrerPolicy:base===location.origin?'same-origin':'no-referrer'})
      if(!res.ok){
        const err=await res.json().catch(()=>({}))
        throw Object.assign(Error(),{status:res.status,code:err?.code})
      }
      return await res.json()
    }finally{clearTimeout(tm);signal?.removeEventListener('abort',abort)}
  }
  function reportLoss(c,code='lost',triedPassword=false){
    if(c!==active)return
    stop(false);fire({type:'error',code,triedPassword})
  }
  function interrupt(c,away=false,remaining){
    if(c!==active||!c.base)return
    const next=away?'away':'interrupted'
    if(c.outage!==next){
      c.outage=next
      fire({type:next,until:remaining===undefined?c.deadline:Date.now()+remaining})
    }
    if(!away&&c.host){
      c.resync=true
      c.clips?.clear()
    }
  }
  function wake(){
    const c=active
    if(!c?.base||!c.id)return
    clearTimeout(c.task)
    if(!c.polling)poll(c)
  }
  window.addEventListener('online',wake)
  window.addEventListener('offline',()=>{if(active?.base&&active.id)interrupt(active)})
  // Only an online host on a supporting relay announces a built-in game.
  // Coalesce repaints. A failed report never interrupts gameplay: retry the
  // latest value after a successful long poll, without a separate heartbeat.
  function playing(gameId){
    const c=active
    if(!c?.base||!c.host||!Array.isArray(c.gameIds))return
    const next=c.gameIds.includes(gameId)?gameId:''
    if(c.stream&&c.stream.game!==next)c.stream=null
    if(c.wanted===next)return
    c.wanted=next
    reportGame(c)
  }
  async function reportGame(c){
    const gameId=c.wanted
    if(gameId===undefined||gameId===c.reported||c.reporting||c.closing||c.outage||c.resync)return
    c.reporting=true
    try{
      await request('playing','POST',c.id,JSON.stringify({gameId}),'',c.base,c.cancel.signal)
      c.reported=gameId
    }catch{c.reported=undefined}
    finally{c.reporting=false}
    if(c===active&&c.wanted!==gameId)reportGame(c)
  }
  // Only an explicit host action starts a broadcast. Queue moves and the
  // stop request in order, independently of private guest delivery.
  function broadcasting(party){
    return !!party&&active?.stream===party
  }
  async function broadcast(party,start){
    const c=active
    if(!window.KrugClub||!c?.host||!c.id||c.base!==location.origin)return false
    if(start===undefined&&!broadcasting(party))return false
    if(start)c.stream=party
    const stop=start===false||party.state.done
    if(stop)c.stream=null
    const payload=stop?{stop:true}:{game:party.game,board:Games[party.game].view(party.state,null,party.players,{})}
    const send=async()=>{
      if(c!==active||!stop&&c.stream!==party)return false
      const controller=new AbortController()
      const timeout=setTimeout(()=>controller.abort(),9000)
      try{
        const res=await fetch('/api/club/broadcast',{method:'POST',credentials:'omit',cache:'no-store',redirect:'error',
          referrerPolicy:'no-referrer',headers:{'X-Peer':c.id,'Content-Type':'application/json'},
          body:JSON.stringify(payload),signal:controller.signal})
        if(!res.ok)throw Error()
        return c===active
      }catch{
        // If a stop failed, the host must retain the option to try again.
        if(c===active&&stop&&!party.state.done)c.stream=party
        return false
      }finally{clearTimeout(timeout)}
    }
    return c.broadcastQueue=(c.broadcastQueue||Promise.resolve()).then(send,send)
  }
  async function poll(c){
    if(c!==active||c.polling)return
    c.polling=true
    const sync=!!c.resync
    try{
      const data=await request('poll','GET',c.id,undefined,'',c.base,c.cancel.signal,sync)
      if(c!==active||c.closing)return
      c.fails=0
      if(c.base){
        const {resync,room,peers,ttlMs,hostAway,remainingMs}=data
        c.deadline=Date.now()+Math.min(c.host?(remainingMs??1800000):90000,ttlMs??Infinity)
        if(Number.isFinite(ttlMs))fire({type:'clock',ttlMs})
        if(c.host&&Array.isArray(data.reconnecting)){
          // A timeout removes a stalled peer from the presence list in the same
          // response as its close event. Keep it absent through that transition.
          const closing=data.messages.filter(m=>m.type==='close').map(m=>m.id)
          fire({type:'presence',peers:data.reconnecting,closing})
        }
        if(!c.host&&hostAway)interrupt(c,true,remainingMs)
        else if(c.host&&c.resync&&!sync&&!resync){
          // A send failed while the previous poll was in flight. Synchronize before continuing.
          data.messages=data.messages.filter(m=>{
            if(m.type!=='data')return true
            try{return ['join','leave'].includes(JSON.parse(m.text)?.kind)}catch{return false}
          })
        }else if(c.outage||resync||sync){
          c.outage='';c.resync=false
          fire({type:'resync',room,peers})
          if(c.deferred){fire(c.deferred);c.deferred=null}
          else if(!c.host)send('host',{kind:'sync'})
        }
        if(c.host)reportGame(c)
        if(c.host&&'delegate' in data)fire({type:'delegation',value:data.delegate})
        if(!c.host&&'offer' in data)fire({type:'offer',value:data.offer})
      }
      for(const m of data.messages){
        if(c!==active)return
        // Keep only a one-way fingerprint in the host's seat map and tab checkpoint.
        if(c.host&&c.base&&m.type==='data'&&crypto.subtle){
          let packet
          try{packet=JSON.parse(m.text)}catch{continue}
          if(packet?.kind==='join'&&typeof packet.token==='string'&&/^[a-f0-9]{32}$/.test(packet.token)){
            const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(packet.token))
            if(c!==active)return
            packet.token=Array.from(new Uint8Array(hash,0,16),x=>x.toString(16).padStart(2,'0')).join('')
            m.text=JSON.stringify(packet)
          }
        }
        receive(c,c.host?m:{type:'data',id:'host',text:m})
      }
    }catch(e){
      if(c!==active)return
      if(c.closing)return
      if(e.code==='demoted'&&c.host)return demote(c)
      if(e.code==='promoting'&&c.claimRef&&!c.claiming)claim(c.claimRef)
      if(e.status===404||++c.fails>=4&&(!c.base||Date.now()>=c.deadline))return reportLoss(c)
      if(c.base)interrupt(c)
    }finally{c.polling=false}
    if(c===active)c.task=setTimeout(()=>poll(c),c.fails?Math.min(5000,1000*c.fails):c.base?15:c.host?270:470)
  }
  async function http(host,room,base='',{password,session,returning,expected}={}){
    stop()
    const c=active={host,base,fails:0,lanes:new Map(),cancel:new AbortController(),resync:!!session}
    if(base)window.Native?.online?.(true)
    const rememberTab=host&&!!base&&!window.Native&&(base===location.origin||pagesRelay(base))
    try{
      const route=session?'resume':host?'host':'open'
      const payload=session?{session}:{room:host?undefined:room,password:base?password||undefined:undefined,rememberTab:rememberTab||undefined}
      if(route==='open'&&base&&returning&&!password)payload.returning=returning
      const result=await request(route,'POST','',JSON.stringify(payload),'',base,c.cancel.signal)
      if(c!==active){request('close','POST',result.id,undefined,'',base).catch(()=>{});return}
      if(base&&(!RoomCode.online(result.room)||!result.id||!result.session||session&&session!==result.session))throw Error()
      if(expected&&expected!==result.session){
        request('close','POST',result.id,undefined,'',base).catch(()=>{})
        return reportLoss(c,'gone')
      }
      c.id=result.id;c.session=result.session;c.deadline=Date.now()+(host?(result.remainingMs??1800000):90000)
      if(host&&base){c.gameIds=result.gameIds;c.reported=result.playing}
      if(base&&Number.isFinite(result.ttlMs))fire({type:'clock',ttlMs:result.ttlMs})
      const opened=host?{type:session?'resuming':'ready',room:result.room,session:result.session,remembered:result.remembered,protected:result.protected}:
           {type:'open',id:'host',session:result.session,protected:result.protected}
      if(!host&&result.hostAway){c.deferred=opened;interrupt(c,true,result.remainingMs)}
      else fire(opened)
      poll(c)
    }catch(e){
      if(c===active&&session&&e.code==='demoted'){c.session=session;return demote(c)}
      if(c===active)reportLoss(c,session?'expired':base&&!host&&e.status===404?'gone':['rate','full','password','away'].includes(e.code)?e.code:'failed',!!password)
    }
  }
  function demote(c){
    if(c!==active)return
    stop(false)
    fire({type:'demoted',session:c.session})
  }
  async function nominate(data){
    const c=active
    if(!c?.base||!c.host||!c.id||c.outage||c.closing)throw Error('offline')
    const result=await request('nominate','POST',c.id,JSON.stringify(data),'',c.base,c.cancel.signal)
    if(c!==active)throw Error('changed')
    return result
  }
  async function claim(ref,decline=false){
    const c=active
    if(!c?.base||c.host||!c.id||c.claiming)return false
    const base=c.base,rememberTab=!window.Native&&(base===location.origin||pagesRelay(base))
    c.claiming=true
    c.claimRef=ref
    try{
      const data=await request('claim','POST',c.id,JSON.stringify({ref,decline,rememberTab}),'',base,c.cancel.signal)
      if(c!==active)return false
      if(decline)return true
      if(!data.promotion||data.session!==c.session||data.id!==c.id)throw Error()
      // Cancel only the previous receive loop, retaining the promoted connection.
      stop(false)
      const next=active={id:data.id,session:data.session,host:true,base,resync:true,fails:0,gameIds:data.gameIds,reported:data.playing,
        deadline:Date.now()+data.remainingMs,lanes:new Map(),cancel:new AbortController()}
      window.Native?.online?.(true)
      fire({type:'promoted',data})
      poll(next)
      return true
    }catch{
      return false
    }finally{c.claiming=false}
  }
  // A host who deliberately ends a room must get an acknowledgement.
  // Leave the transport usable if the server could not be reached.
  async function closeRoom(){
    const c=active
    if(!c?.base||!c.host||!c.id||c.closing)return false
    c.closing=true
    try{
      await request('close','POST',c.id,undefined,'',c.base,c.cancel.signal)
    }catch(error){
      if(c!==active)return false
      if(error.status!==404){
        c.closing=false
        wake()
        return false
      }
    }
    if(c!==active)return false
    stop(false)
    return true
  }
  function stop(close=true){
    const c=active;active=null
    if(!c)return
    clearTimeout(c.task)
    c.cancel?.abort()
    if(c.base)window.Native?.online?.(false)
    if(c.native)window.Native.stop()
    else if(close&&c.id)request('close','POST',c.id,undefined,'',c.base).catch(()=>{})
  }
  function revoke(key){
    const c=active
    if(!c?.base||!c.host||!c.id||!key)return
    request('revoke','POST',c.id,JSON.stringify({key}),'',c.base,c.cancel.signal).catch(()=>{
      if(c===active)fire({type:'revokeFailed'})
    })
  }
  async function rotate(keep){
    const c=active
    if(!c?.base||!c.host||!c.id||c.rotating)return
    c.rotating=true
    try{
      const {room}=await request('rotate','POST',c.id,JSON.stringify({keep}),'',c.base,c.cancel.signal)
      if(!RoomCode.online(room))throw Error()
      if(c===active)fire({type:'rotated',room})
    }catch{if(c===active)fire({type:'rotateFailed'})}
    finally{c.rotating=false}
  }
  function native(method,...args){
    stop()
    active={native:true,host:method==='hostLAN'||method==='hostBT'}
    try{window.Native[method](...args)}catch{fire({type:'error',code:'unavailable'})}
  }
  async function transmit(c,id,batch){
    for(const text of batch){
      if(c.base&&c.host){
        // All guest queues share one rate limit. Leave headroom for ordinary
        // control requests and for differences in request arrival times.
        const times=c.sentAt??=[]
        while(true){
          if(c!==active||c.outage)return
          const now=Date.now()
          while(times.length&&times[0]<=now-1050)times.shift()
          if(times.length<180){times.push(now);break}
          await new Promise(resolve=>setTimeout(resolve,Math.max(1,times[0]+1050-now)))
        }
      }
      if(c!==active||c.outage)return
      await request('send','POST',c.id,text,c.host?id:'',c.base,c.cancel.signal)
    }
  }
  function send(id,value){
    const c=active
    if(!c||c.outage)return
    const batch=packets(c,id,value)
    if(c.native){for(const text of batch)window.Native.send(id,text);return}
    // Independent queues keep a slow guest from delaying everyone else's turn.
    const lane=c.base&&c.host?id:'default'
    const next=(c.lanes.get(lane)||Promise.resolve()).then(()=>transmit(c,id,batch)).catch(e=>{
      if(c!==active)return
      c.clips?.delete(id)
      if(c.base&&e.status!==404){
        if(e.code==='demoted'&&c.host)return demote(c)
        if(value.kind==='join')reportLoss(c,['rate','away','password'].includes(e.code)?e.code:'lost')
        else if(e.code==='away')interrupt(c,true)
        else interrupt(c)
      }else fire({type:'close',id})
    }).finally(()=>{if(c.lanes.get(lane)===next)c.lanes.delete(lane)})
    c.lanes.set(lane,next)
  }
  window.onNative=event=>{
    if(active?.native)receive(active,event)
    else if(event.type==='back'||active?.base&&event.type==='suspend')fire(event)
  }
  return {listen(fn){listener=fn},session:()=>active?.session,http,send,native,stop,rotate,revoke,wake,closeRoom,nominate,claim,playing,broadcast,broadcasting,
   rooms:(base,rooms,signal)=>request('rooms','POST','',JSON.stringify({rooms}),'',base,signal),
   stats:(base,signal)=>request('stats?games=1','GET','',undefined,'',base,signal),info:()=>Promise.resolve({})}
})()
