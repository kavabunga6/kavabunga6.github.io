'use strict'
// The host owns the dice and the event lists. A client sees the path and
// the single event that was actually drawn, even after reconnecting.
;(()=>{
  const record=x=>x!==null&&typeof x==='object'&&!Array.isArray(x)
  const int=(x,lo,hi)=>Number.isInteger(x)&&x>=lo&&x<=hi
  const unit=x=>Number.isFinite(x)&&x>=0&&x<=1
  const str=(x,n)=>typeof x==='string'&&x.length<=n
  const label=(x,n)=>str(x,n)&&!!x.trim()
  const map=(ps,value)=>Object.fromEntries(ps.map(({id})=>[id,value(id)]))
  const prefix='data:image/jpeg;base64,'
  const checked=new WeakMap()
  const clipKey=key=>typeof key==='string'&&/^c[0-9a-f]{16}$/.test(key)
  const clipCache=new WeakMap()
  const alphabet='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
  // The format stores raw samples and pixels. Verify length and canonical
  // padding without allocating decoded buffers for every player's snapshot.
  function byteCount(text,max){
    if(!str(text,Math.ceil(max/3)*4)||!text.length||text.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(text))return 0
    const pad=text.endsWith('==')?2:text.endsWith('=')?1:0
    const bytes=3*(text.length/4)-pad
    if(bytes>max)return 0
    if(pad&&(alphabet.indexOf(text[text.length-pad-1])&(pad===2?15:3)))return 0
    return bytes
  }
  // d10 contains a two-byte frame count and bounded runs of 1..128
  // pixels. Check all boundaries before allocating a playback buffer.
  function readFrames(text,expand=false){
    if(!byteCount(text,96*54*180))return null
    const raw=atob(text),stride=128*72
    const count=raw.charCodeAt(0)*256+raw.charCodeAt(1)
    if(!int(count,1,600))return null
    const size=count*stride,out=expand?new Uint8Array(size):null
    let at=0,i=2
    while(i<raw.length){
      const code=raw.charCodeAt(i++),n=1+(code&127)
      if(at+n>size)return null
      if(code&128){
        if(at<stride)return null
        if(out)out.copyWithin(at,at-stride,at-stride+n)
      }else{
        if(i+n>raw.length)return null
        if(out)for(let k=0;k<n;k++)out[at+k]=raw.charCodeAt(i+k)
        i+=n
      }
      at+=n
    }
    return at===size?{count,out}:null
  }
  function framePixels(c){
    if(!validClip(c)||!c.frames)return null
    if(c.profile==='d10')return readFrames(c.frames,true).out
    const raw=atob(c.frames),data=new Uint8Array(raw.length)
    for(let i=0;i<raw.length;i++)data[i]=raw.charCodeAt(i)
    return data
  }
  function clipFormat(c){
    if(c.profile==='d10')return {width:128,height:72,fps:10,limit:600}
    if(c.profile==='s3')return {width:96,height:54,fps:3,limit:180}
    if(c.profile==='s5')return {width:96,height:54,fps:5,limit:180}
    return {width:128,height:72,fps:6,limit:96}
  }
  function validClip(clip){
    if(!record(clip)||!Object.hasOwn(clip,'type'))return false
    const {type,pcm,adpcm,frames,profile}=clip
    const audio=type==='audio',raw=Object.hasOwn(clip,'pcm'),packed=Object.hasOwn(clip,'adpcm')
    if(raw&&packed||raw&&typeof pcm!=='string'||packed&&typeof adpcm!=='string')return false
    if(audio){
      if(!(raw||packed)||Object.keys(clip).length!==2)return false
    }else{
      const sized=Object.hasOwn(clip,'profile')
      if(type!=='video'||!Object.hasOwn(clip,'frames')||sized&&!['s3','s5','d10'].includes(profile)||
        Object.keys(clip).length!==2+Number(sized)+Number(raw||packed))return false
    }
    const cached=clipCache.get(clip)
    if(cached&&cached.type===type&&cached.pcm===pcm&&cached.adpcm===adpcm&&cached.frames===frames&&cached.profile===profile)return true
    let samples=720000
    if(!audio){
      const {width,height,fps,limit}=clipFormat(clip)
      const count=profile==='d10'?readFrames(frames)?.count:byteCount(frames,limit*width*height)/(width*height)
      if(!int(count,1,limit))return false
      samples=count*(12000/fps)
    }
    if(raw&&!byteCount(pcm,Math.min(samples,120000)))return false
    if(packed&&!byteCount(adpcm,samples/2))return false
    clipCache.set(clip,{type,pcm,adpcm,frames,profile})
    return true
  }
  function validClips(clips){
    if(!record(clips))return false
    const keys=Object.keys(clips)
    if(keys.length>24)return false
    let total=0
    for(const key of keys){
      const clip=clips[key]
      if(!clipKey(key)||!validClip(clip))return false
      total+=(clip.frames?.length||0)+(clip.pcm?.length||0)+(clip.adpcm?.length||0)
      if(total>1760000)return false
    }
    return true
  }

  // Only accept the raster format used by the editor. Check frame dimensions
  // before making the embedded image available to other devices.
  function imageOK(b){
    const {image,w,h}=b
    if(image==='demo')return true
    if(!str(image,200000)||!image.startsWith(prefix))return false
    const cached=checked.get(b)
    if(cached&&image===cached.image&&w===cached.w&&h===cached.h)return true
    const data=image.slice(prefix.length)
    if(data.length%4||!/^[A-Za-z0-9+/]+={0,2}$/.test(data))return false
    let bytes
    try{bytes=atob(data)}catch{return false}
    const byte=i=>bytes.charCodeAt(i)
    const word=i=>byte(i)*256+byte(i+1)
    if(word(0)!==0xffd8||word(bytes.length-2)!==0xffd9)return false
    let frame=false
    for(let i=2;i+4<bytes.length;){
      if(byte(i++)!==255)return false
      while(byte(i)===255)i++
      const marker=byte(i++),size=word(i)
      if(!Number.isInteger(size)||size<2||i+size>bytes.length-2)return false
      if(marker===0xc0||marker===0xc1||marker===0xc2){
        if(size<11||word(i+3)!==h||word(i+5)!==w)return false
        frame=true
      }
      if(marker===0xda){
        if(!frame||size<8||i+size>=bytes.length-2)return false
        checked.set(b,{image,w,h})
        return true
      }
      i+=size
    }
    return false
  }
  function validEvent(e){
    if(!record(e)||!str(e.text,240))return false
    if(e.kind==='move'||e.kind==='score')return int(e.amount,-99,99)&&e.amount!==0
    return e.amount===0&&(e.kind==='skip'||e.kind==='again'||(e.kind==='text'&&!!e.text.trim()))
  }
  // With two dice a total of one is impossible. At the final step of an
  // exact race use just one die, including on two-space custom boards.
  const diceCount=(p,from)=>p.finishRule==='exact'&&from===p.board.points.length-2?1:p.count
  const shift=(space,event,finish)=>event?.kind==='move'?Math.max(0,Math.min(finish,space+event.amount)):space
  // Follow every possible die sum and event once. A return loop may trap a
  // token even if the start has another, winning route. Ignore self-loops.
  function trappedSpace(p){
    const points=p.board.points,finish=points.length-1
    const incoming=points.map(()=>new Set()),reachable=new Set([0])
    for(const from of reachable){
      const count=diceCount(p,from)
      for(let d=count;d<=count*p.dice&&from+d<=finish;d++){
        const space=from+d,events=points[space].events
        for(const e of space<finish&&events.length?events:[null]){
          const to=shift(space,e,finish)
          incoming[to].add(from)
          reachable.add(to)
        }
      }
    }
    const canFinish=new Set([finish])
    for(const to of canFinish)for(const from of incoming[to])canFinish.add(from)
    for(const from of reachable)if(!canFinish.has(from))return from
    return -1
  }
  function problem(p,t=ru=>ru){
    if(!record(p)||p.game!=='route'||p.version!==1)return t('Неизвестный формат игры.','Unknown game format.')
    if(p.tutorial!==undefined&&!window.validTutorial(p.tutorial))return t('Проверьте шаги обучения и варианты ответов.','Check the tutorial steps and answers.')
    if(!label(p.title,64)||!str(p.description,600))return t('Дайте игре название до 64 знаков и описание до 600 знаков.','Give the game a title of up to 64 characters and a description of up to 600.')
    if(!int(p.count,1,2)||!int(p.dice,2,20))return t('Выберите один или два кубика с числом граней от 2 до 20.','Choose one or two dice with 2 to 20 sides.')
    if(![undefined,'reach','exact'].includes(p.finishRule))return t('Проверьте правило финиша.','Check the finish rule.')
    if(p.clips!==undefined&&!validClips(p.clips))
      return t('Проверьте звук и видео. Допустимо до 24 клипов и 1 760 000 знаков данных на игру.','Check audio and video. Use up to 24 clips and 1,760,000 encoded characters per game.')
    const b=p.board
    if(!record(b)||!int(b.w,1,4096)||!int(b.h,1,4096)||!imageOK(b))
      return t('Загрузите изображение поля заново.','Upload the board image again.')
    if(!Array.isArray(b.points)||!int(b.points.length,2,200))
      return t('Отметьте от 2 до 200 клеток, включая старт и финиш.','Mark 2 to 200 spaces, including start and finish.')
    for(const [i,point] of b.points.entries()){
      const where=t('Клетка ','Space ')+(i+1)+' · '
      if(!record(point)||!unit(point.x)||!unit(point.y))return where+t('Проверьте положение на поле.','Check its position on the board.')
      if(point.playback!==undefined&&(!point.clip||!['host','all'].includes(point.playback)))
        return where+t('Выберите, у кого воспроизводится клип.','Choose who can play the clip.')
      if(point.clip!==undefined&&(!clipKey(point.clip)||!p.clips||!Object.hasOwn(p.clips,point.clip)))
        return where+t('Выберите существующий клип.','Choose an existing clip.')
      if(!Array.isArray(point.events)||point.events.length>6)return where+t('Добавьте не более 6 событий.','Use up to 6 events.')
      for(const [k,e] of point.events.entries())if(!validEvent(e))
        return where+t('Проверьте текст и значение события ','Check the text and value of event ')+(k+1)+'.'
    }
    if(p.finishRule==='exact'){
      const blocked=trappedSpace(p)
      if(blocked!==-1)return t('Финиш недостижим с клетки ','The finish cannot be reached from space ')+(blocked+1)+
        t('. Проверьте сдвиги и кубики.','. Check the movement events and dice.')
    }
    return ''
  }
  const validate=p=>!problem(p)
  function init(players,p){
    if(!validate(p))throw Error('route')
    const zeros=()=>map(players,()=>0)
    return {turn:players[0].id,step:0,phase:'roll',positions:zeros(),scores:zeros(),skips:zeros(),rolls:zeros(),
      last:null,skipped:[],done:false,winners:[]}
  }
  const eventInfo=({kind,text,amount})=>({kind,text,amount})
  function roll(s,id,p){
    const {points}=p.board,finish=points.length-1
    const from=s.positions[id],{dice,total}=rollDice(diceCount(p,from)+'d'+p.dice)
    const over=p.finishRule==='exact'&&from+total>finish
    const landed=over?from:Math.min(finish,from+total)
    let to=landed,event=null
    const choices=points[landed].events
    // Effects only fire on the original landing. A move can win the race,
    // but does not draw another event, even on a cyclic path.
    if(!over&&landed<finish&&choices.length){
      const index=choices.length===1?0:Math.floor(Math.random()*choices.length)
      event=eventInfo(choices[index])
      switch(event.kind){
        case 'move':to=shift(landed,event,finish);break
        case 'score':s.scores[id]+=event.amount;break
        case 'skip':s.skips[id]=1;break
      }
    }
    // One roll per accepted move, even with two dice. Earlier saves never
    // recorded per-seat counts, so leave the statistic absent for those games.
    if(s.rolls)s.rolls[id]++
    s.positions[id]=to
    s.last={id,from,dice,landed,to,event,...(over?{over:true}:{})}
    s.skipped=[]
    s.done=to===finish
    s.phase=s.done?'done':'landed'
    if(s.done)s.winners=[id]
  }
  // Preview and commit the same order. A bonus does not spend pending skips.
  function successor(s,players){
    const skipped=[]
    if(s.last?.event?.kind==='again')return {turn:s.turn,skipped}
    let i=players.findIndex(p=>p.id===s.turn)
    for(;;){
      i=(i+1)%players.length
      const turn=players[i].id
      if(!s.skips[turn]||skipped.length===players.length)return {turn,skipped}
      skipped.push(turn)
    }
  }
  function next(s,players){
    Object.assign(s,successor(s,players))
    for(const seat of s.skipped)s.skips[seat]=0
    s.phase='roll'
  }
  // Host-only operation. A roll that already landed keeps all its effects.
  function canSkip(s,id,players){
    return !s.done&&s.turn===id&&(s.phase==='roll'||s.phase==='landed')&&
      players.length>1&&players.some(p=>p.id===id)
  }
  function skip(s,id,players){
    if(!canSkip(s,id,players))return false
    const beforeRoll=s.phase==='roll'
    // Drop the previous roll so its bonus cannot fire twice.
    if(beforeRoll)s.last=null
    next(s,players)
    if(beforeRoll)s.skipped.unshift(id)
    s.step++
    return true
  }
  function act(s,id,a,players,p){
    if(s.done||s.turn!==id||!record(a)||a.step!==s.step||Object.keys(a).length!==2)return false
    if(s.phase==='roll'&&a.type==='roll')roll(s,id,p)
    else if(s.phase==='landed'&&a.type==='next')next(s,players)
    else return false
    s.step++
    return true
  }
  function bot(s,id){
    if(s.done||s.turn!==id)return null
    return {type:s.phase==='roll'?'roll':'next',step:s.step}
  }
  function view(s,id,players,p,onSharedDevice=false){
    if(!validate(p)||!players.some(pl=>pl.id===s.turn))throw Error('route')
    if(s.rolls!==undefined&&(!record(s.rolls)||!players.every(pl=>int(s.rolls[pl.id],0,Number.MAX_SAFE_INTEGER))))throw Error('route rolls')
    const {image,w,h,points}=p.board
    const {turn,step,phase,last,done}=s
    // Reveal just the rolled space, including direct finishes. A movement
    // effect never reveals the destination's clip or causes a second cue.
    // A TV connected as an audience member is a guest.
    const allowed=pt=>pt.clip&&(pt.playback!=='host'||id===(s.hostId??'p0')||onSharedDevice===true&&id!==null)
    const key=(phase==='landed'||phase==='done')&&!last?.over&&int(last?.landed,1,points.length-1)&&allowed(points[last.landed])&&points[last.landed].clip
    const visible=values=>map(players,key=>values[key])
    return {turn,step,phase,done,positions:visible(s.positions),scores:visible(s.scores),skips:visible(s.skips),
      ...(s.rolls?{rolls:visible(s.rolls)}:{}),
      skipped:s.skipped.slice(),winners:s.winners.slice(),dice:p.dice,count:phase==='roll'?diceCount(p,s.positions[turn]):last?.dice.length??p.count,
      ...(p.finishRule==='exact'?{finishRule:'exact'}:{}),
      ...(phase==='landed'?{nextTurn:successor(s,players).turn}:{}),
      board:{image,w,h,points:points.map(({x,y})=>({x,y}))},
      ...(p.clips&&points.some(allowed)?{hasClips:true}:{}),
      ...(key?{clip:{...p.clips[key]},...(points[last.landed].playback==='host'?{hostOnly:true}:{})}:{}),
      last:last&&{id:last.id,from:last.from,dice:last.dice.slice(),landed:last.landed,to:last.to,
        event:last.event&&eventInfo(last.event),...(last.over?{over:true}:{})}}
  }
  window.Games.route={min:1,max:12,bots:true,validate,validClip,validClips,clipFormat,framePixels,problem,init,act,view,bot,canSkip,skip,render:(v,u)=>window.renderRoute(v,u)}
})()
