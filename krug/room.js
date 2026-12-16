'use strict'
// A connection is either a player or an audience member. Only the host assigns seats.
window.TableRoom=class TableRoom{
  static botOptions(p){
    return {botLevel:['easy','hard'].includes(p?.botLevel)?p.botLevel:'normal',
      botStyle:['careful','bold'].includes(p?.botStyle)?p.botStyle:'balanced'}
  }
  static hasStrategy(game,pack){
    if(game!=='flow')return ['draughts','town','match'].includes(game)
    return pack?.bots!=='off'&&pack?.nodes?.some(n=>n.type==='table'&&n.rules!=='war'&&
        !(n.rules==='poker'&&n.drawLimit===0&&n.betting!=='fixed')||['card','move'].includes(n.type))
  }
  constructor(options){
    Object.assign(this,{seats:new Map(),pending:new Map(),online:new Map(),acked:new Map(),boardPeers:new Set(),
      chatLog:[],chatRates:new Map(),standIns:new Map(),returnedSeats:new Map(),awayUntilTurn:new Set(),
      hostId:'p0',reconnecting:new Set(),audience:new Map(),returnViewers:new Map(),votes:new Map(),ready:new Set(),choices:[],selected:'',gather:false,local:!options.party?.mode,
      manualPause:false,pausedAt:0,version:0,running:!!options.party,group:'',expected:[],party:null,closed:false},options)
    const limit=this.party?.seatLimit??this.seatLimit
    // A resumed table always retains its occupied seats, including bots.
    this.seatLimit=Number.isInteger(limit)&&limit>=1&&limit<=12?Math.max(limit,this.users()?.length||1):12
  }
  resetTransport(){
    this.stopStandIns()
    this.chatLog=[];this.chatRates.clear()
    if(this.party?.evening)this.party.evening.suspended=this.pausedAt||Date.now()
    this.running=false;this.pausedAt=0;this.manualPause=false
    for(const map of [this.seats,this.pending,this.online,this.acked,this.boardPeers,this.audience,this.returnViewers,this.reconnecting])map.clear()
    this.resetBallot()
  }
  send(id,m){this.net.send(id,m)}
  limits(){
    const rules=this.gather&&!this.selected?{min:1,max:12}:this.game==='flow'?Games.flow.limits(this.pack):Games[this.game]
    return {min:rules.min,max:Math.min(this.seatLimit,rules.max)}
  }
  full(){return !!this.party||this.members.length>=this.limits().max}
  toggleAdmission(){
    this.closed=!this.closed
    if(this.closed){
      for(const id of this.pending.keys())this.send(id,{kind:'reject',closed:true})
      this.pending.clear()
    }
    this.checkpoint?.();this.change()
  }
  updateWait(id,p){
    const full=p.role==='player'&&this.full()
    const restore=full&&!!this.party&&!this.running
    if(p.full===full&&p.restore===restore)return
    p.full=full;p.restore=restore
    this.send(id,{kind:'waiting',full,...(restore?{restore:true}:{})})
  }
  users(){return this.party?this.party.players:this.members}
  missing(){return this.local?[]:this.users().filter(p=>p.id!==this.hostId&&!p.bot&&!this.online.has(p.id))}
  changed(){this.broadcast();this.change()}
  resetBallot(){this.ready.clear();this.votes.clear();this.version++}
  canVote(c){
    const n=this.members.length
    return Math.max(n,c.min)<=Math.min(c.max,this.seatLimit)&&(n>=c.min||c.bots)&&(!this.members.some(p=>p.bot)||c.bots)
  }
  ballot(p,m){
    if(this.party||m.version!==this.version)return
    if(m.kind==='vote'){
      if(!this.choices.some(c=>c.id===m.choice&&this.canVote(c)))return
      if(this.votes.get(p)===m.choice)this.votes.delete(p)
      else this.votes.set(p,m.choice)
    }else if(m.kind==='ready'&&this.selected){
      if(m.ready===true)this.ready.add(p)
      else this.ready.delete(p)
    }else return
    this.changed()
  }
  arrive(id,packet){
    if(typeof packet.name!=='string'||typeof packet.token!=='string'||!/^[a-f0-9]{32}$/.test(packet.token))return
    const name=packet.name.trim().slice(0,24),role=['watch','tv'].includes(packet.role)?packet.role:'player'
    if(!name||this.seats.has(id)||this.audience.has(id)||this.pending.has(id))return
    const seat=this.users().find(p=>p.token===packet.token&&!p.bot&&p.id!==this.hostId)
    if(seat&&role==='player'){
      const old=this.online.get(seat.id)
      if(old){this.seats.delete(old);this.send(old,{kind:'replaced'})}
      this.attach(id,seat)
    }else if(role!=='player'&&this.returnViewers.get(packet.token)===role){
      const old=[...this.audience].find(([,p])=>p.token===packet.token)
      if(old){this.audience.delete(old[0]);this.send(old[0],{kind:'replaced'})}
      if(this.audience.size>=16)return this.send(id,{kind:'reject'})
      this.audience.set(id,{name,token:packet.token,role})
      this.changed()
    }else if(this.closed)this.send(id,{kind:'reject',closed:true})
    else if(this.pending.size<24){
      const request={name,token:packet.token,role,avatar:Number.isInteger(packet.avatar)&&packet.avatar>=0&&packet.avatar<6?packet.avatar:undefined}
      if(role==='player'&&typeof packet.profileId==='string'&&/^[a-f0-9]{32}$/.test(packet.profileId))request.profileId=packet.profileId
      this.pending.set(id,request)
      this.updateWait(id,request)
      this.change()
    }else this.send(id,{kind:'reject'})
  }
  accept(id){
    const p=this.pending.get(id)
    if(!p)return false
    if(p.role!=='player')return this.watch(id)
    return this.add(id,p)
  }
  add(id,p){
    // Re-check the actual table on every click, even when two requests saw the last seat.
    if(!p||this.full()||this.members.some(m=>m.name===p.name||m.token===p.token))return false
    const seat={id:'p'+this.members.length,name:p.name,avatar:p.avatar,token:p.token,bot:false}
    this.setProfile(seat,p)
    this.members.push(seat)
    this.audience.delete(id)
    this.returnViewers.delete(p.token)
    this.resetBallot()
    this.attach(id,seat);return true
  }
  watch(id){
    const p=this.pending.get(id)
    if(!p||this.audience.size>=16)return false
    this.pending.delete(id)
    this.admitViewer(id,{...p,role:p.role==='tv'?'tv':'watch'})
    this.changed();return true
  }
  admitViewer(id,p){
    this.audience.set(id,p)
    if(!this.onlineRoom&&!this.protectedRoom)return
    this.returnViewers.set(p.token,p.role)
    if(this.returnViewers.size>48){
      const live=new Set([...this.audience.values()].map(viewer=>viewer.token))
      const old=[...this.returnViewers.keys()].find(key=>!live.has(key))
      this.returnViewers.delete(old)
      if(this.protectedRoom)this.net.revoke?.(old)
    }
  }
  endView(id){
    const viewer=this.audience.get(id)
    if(!viewer)return
    this.returnViewers.delete(viewer.token)
    this.send(id,{kind:'ended'})
    this.close(id)
  }
  revokeSeat(player){
    if(this.protectedRoom&&player.token)this.net.revoke?.(player.token)
  }
  promote(id){
    const p=this.audience.get(id)
    return p?.role==='watch'&&this.add(id,p)
  }
  // An unrecognized phone never receives a previous player's private state
  // until the host approves that exact connection and the old seat is vacant.
  setProfile(seat,request){
    // Public IDs only help group scores. Admission and transfers use seat keys.
    delete seat.profileId
    if(request.profileId&&!this.users().some(m=>m!==seat&&m.profileId===request.profileId))seat.profileId=request.profileId
  }
  transfer(id,player){
    const p=this.pending.get(id)
    const seat=this.missing().find(x=>x.id===player)
    if(!seat||p?.role!=='player'||this.users().some(m=>m.token===p.token))return false
    this.revokeSeat(seat)
    this.standIns.delete(player);this.returnedSeats.delete(player)
    seat.token=p.token;this.setProfile(seat,p)
    this.attach(id,seat);return true
  }
  replaceBot(player){
    if(!this.party||this.controlled(player)||!this.missing().some(x=>x.id===player)||!Games[this.game].bots||this.pack.bots==='off')return false
    const p=this.users().find(x=>x.id===player)
    this.revokeSeat(p)
    p.bot=true;Object.assign(p,TableRoom.botOptions(this.standInBot));delete p.token;delete p.profileId
    this.commit();return true
  }
  drop(player,watch=false){
    if(this.party||player===this.hostId||watch&&this.audience.size>=16)return
    const index=this.members.findIndex(p=>p.id===player)
    if(index<0)return
    const [p]=this.members.splice(index,1),peer=this.online.get(player)
    if(!watch)this.revokeSeat(p)
    if(peer){
      this.online.delete(player);this.seats.delete(peer)
      if(watch)this.admitViewer(peer,{name:p.name,avatar:p.avatar,token:p.token,role:'watch'})
      else this.send(peer,{kind:'ended'})
    }
    const owner=this.members.find(p=>p.id===this.hostId)
    const before=new Map(this.online)
    this.online.clear()
    this.members.forEach((m,i)=>{
      const socket=before.get(m.id)
      m.id='p'+i
      if(socket){this.online.set(m.id,socket);this.seats.set(socket,m.id)}
    })
    if(owner)this.hostId=owner.id
    this.resetBallot();this.changed()
  }
  attach(id,seat){
    this.pending.delete(id);this.boardPeers.delete(id)
    this.seats.set(id,seat.id);this.online.set(seat.id,id)
    this.changed()
    this.sendHistory(id)
  }
  reject(id){this.send(id,{kind:'reject'});this.pending.delete(id);this.change()}
  close(id){
    this.reconnecting.delete(id)
    const player=this.seats.get(id)
    if(!player&&!this.audience.has(id)){
      if(this.pending.delete(id))this.change()
      this.acked.delete(id);this.boardPeers.delete(id);return
    }
    if(player&&this.online.get(player)===id){this.online.delete(player);this.ready.delete(player);this.votes.delete(player)}
    this.audience.delete(id);this.pending.delete(id);this.seats.delete(id);this.acked.delete(id);this.boardPeers.delete(id)
    this.changed()
  }
  synchronize(peers){
    this.interrupted=false
    const live=new Set(peers)
    for(const [id,p] of this.seats){
      if(live.has(id))continue
      this.seats.delete(id);this.online.delete(p)
      this.ready.delete(p);this.votes.delete(p)
    }
    for(const map of [this.audience,this.pending,this.acked])for(const id of map.keys())if(!live.has(id))map.delete(id)
    this.boardPeers.clear()
    for(const request of this.pending.values())delete request.full
    this.changed()
    for(const peer of this.seats.keys())this.sendHistory(peer)
  }
  // A stand-in borrows the next action, never a seat key or the human's identity.
  supportsStandIns(){
    return !!(!this.local&&this.running&&this.party&&!this.party.state.done&&!this.party.state.table?.done&&
      Games[this.game]?.bots&&typeof Games[this.game].bot==='function'&&this.pack?.bots!=='off')
  }
  canStandIn(id){
    if(!this.supportsStandIns()||this.interrupted||this.handingOver||id===this.hostId||this.controlled(id))return false
    return this.party.players.some(p=>p.id===id&&!p.bot&&this.absent(p))
  }
  startStandIn(id){
    // The host may be looking at a request rendered before the player came back.
    if(!this.canStandIn(id))return false
    this.standIns.set(id,{active:true,moves:0})
    this.returnedSeats.delete(id)
    this.changed()
    return true
  }
  stopStandIns(){
    this.standIns.clear()
    this.returnedSeats.clear()
    this.awayUntilTurn.clear()
    this.lastSkip=null
  }
  // Only the host's UI calls this. A skip is never a network action or a
  // change of seat. Recheck the target after confirmation, including reconnects.
  skipKind(id){
    const party=this.party
    if(!this.running||!party||this.interrupted||this.handingOver||this.manualPause||
      party.state.done||party.state.table?.done||party.state.paused||this.controlled(id))return null
    const p=party.players.find(seat=>seat.id===id&&!seat.bot)
    if(!p||this.paused()&&!this.waitingFor(p))return null
    return TurnSkip.kind(party,id)
  }
  skipTurn(id,rev){
    const s=this.party
    if(!s||s.rev!==rev)return false
    const kind=this.skipKind(id)
    if(!kind)return false
    // A forced turn may involve multiple captures or dice. Publish only the
    // completed turn, and discard the draft if any step was rejected.
    const draft={...s,state:JSON.parse(JSON.stringify(s.state))}
    if(!TurnSkip.apply(draft,id,kind))return false
    s.state=draft.state
    s.rev=draft.rev
    this.lastSkip={id,rev:s.rev,bot:kind==='bot'||kind==='kitty'}
    const p=s.players.find(player=>player.id===id)
    if(this.waitingFor(p))this.awayUntilTurn.add(id)
    this.commit()
    return true
  }
  waitingFor(p){
    return !this.local&&!p.bot&&p.id!==this.hostId&&this.absent(p)&&!this.controlled(p.id)&&!this.awayUntilTurn.has(p.id)
  }
  // An uninterrupted group of decisions. Only finish a group the bot has
  // actually started. A player coming back before its first move takes over now.
  moveGroup(){
    const x=this.party.state,s=this.game==='flow'&&x.table?x.table:x
    if(x.done||x.paused||s.done)return null
    const game=this.game==='flow'?this.pack.nodes.find(n=>n.id===x.node)?.rules:this.game
    const trick=()=>Object.values(s.tricks).reduce((a,b)=>a+b,0)
    switch(game){
      case 'thousand':
        if(s.phase==='play')return 'trick:'+s.number+':'+trick()
        if(['pickup','pass','contract'].includes(s.phase))return 'contract:'+s.number
        return null
      case 'marriage':return s.result?null:'trick:'+s.number+':'+trick()
      case 'durak':return 'bout:'+s.round
      case 'backgammon':return 'dice:'+s.round
      case 'draughts':return 'capture:'+s.plies
      case 'route':return 'roll:'+s.turn+':'+(s.step-(s.phase==='landed'?1:0))
      case 'rummy':return s.phase==='result'?null:'turn:'+s.round+':'+s.turns+':'+s.turn
      case 'poker':case 'ochko':case 'eights':case 'match':return s.turn===undefined?null:'turn:'+s.turn
      default:return null
    }
  }
  controlled(id){
    const sub=this.standIns.get(id)
    // Older tab checkpoints stored a deadline on automatic substitutes, even
    // after they activated. Neither pending nor elapsed deadlines mean consent.
    return sub?.active===true&&sub.at===undefined
  }
  absent(p){return !this.online.has(p.id)||this.reconnecting.has(this.online.get(p.id))}
  updateStandIns(){
    if(!this.standIns.size&&!this.returnedSeats.size)return
    if(!this.supportsStandIns())return this.stopStandIns()
    if(this.interrupted||this.handingOver)return
    const s=this.party,group=this.moveGroup()
    for(const p of s.players){
      const id=p.id
      const absent=this.absent(p)
      if(absent)this.returnedSeats.delete(id)
      if(p.bot||id===this.hostId||!this.controlled(id)){this.standIns.delete(id);continue}
      const entry=this.standIns.get(id)
      if(entry.group!==group)entry.group=null
      if(absent||entry.group)continue
      this.returnedSeats.set(id,{rev:s.rev,moves:entry.moves})
      this.standIns.delete(id)
    }
  }
  botPlayers(){
    return this.party.players.map(p=>this.controlled(p.id)?{...p,bot:true,...TableRoom.botOptions(this.standInBot)}:p)
  }
  botMove(id,action,actors=this.botPlayers()){
    if(!this.running||this.paused()||!this.party.players.some(p=>p.id===id&&(p.bot||this.controlled(id))))return false
    const entry=this.standIns.get(id),group=entry?this.moveGroup():null
    if(!Table.apply(this.party,id,action,actors))return false
    if(entry){entry.group=group;entry.moves++}
    this.commit()
    return true
  }
  standInView(id){
    if(!this.supportsStandIns())return {}
    const standIns=[...this.standIns.keys()].filter(seat=>this.controlled(seat)).map(id=>({id,active:true}))
    return {standIns,standInReturn:this.returnedSeats.get(id)}
  }
  paused(){
    if(!this.running||!this.party||this.party.state.done||this.party.state.table?.done)return false
    if(this.interrupted||this.handingOver||this.manualPause)return true
    return this.party.players.some(p=>this.waitingFor(p))
  }
  tick(){
    this.updateStandIns()
    for(const id of this.awayUntilTurn){
      const p=this.party?.players.find(seat=>seat.id===id)
      if(!p||p.bot||this.local||!this.absent(p)||this.controlled(id)||TurnSkip.needed(this.party,id))this.awayUntilTurn.delete(id)
    }
    if(this.paused()){
      if(!this.pausedAt)this.pausedAt=Date.now()
    }else if(this.pausedAt){
      const e=this.party?.evening
      if(e)e.pausedMs=(e.pausedMs||0)+Math.max(0,Date.now()-this.pausedAt)
      this.pausedAt=0
    }
  }
  presence(peers,closing=[]){
    const next=new Set(peers)
    for(const id of closing)if(this.reconnecting.has(id))next.add(id)
    if(this.reconnecting.size===next.size&&[...next].every(p=>this.reconnecting.has(p)))return
    this.reconnecting=next;this.changed()
  }
  snapshot(id,role,viewer){
    const offline=this.missing().map(p=>p.id)
    const reconnecting=[...this.reconnecting].map(peer=>this.seats.get(peer)).filter(Boolean)
    const viewers=[...this.audience].map(([peer,p])=>({name:p.name,role:p.role,status:this.reconnecting.has(peer)?'reconnecting':'online',...(peer===viewer?{self:true}:{})}))
    const common={offline,reconnecting,...(!role&&!this.local?{chatReady:true}:{}),...this.standInView(id),...(this.playtest?{playtest:true}:{}),viewers,handingOver:!!this.handingOver,hostId:this.hostId,group:this.group,watching:this.audience.size,role,version:this.version}
    if(this.party&&this.running)return {kind:'state',...common,paused:this.paused(),session:this.party.uid,
      ...(this.lastSkip?.rev===this.party.rev?{lastSkip:this.lastSkip}:{}),
      ...(this.awayUntilTurn.size?{awayUntilTurn:[...this.awayUntilTurn]}:{}),
      elapsed:this.party.evening?Math.max(0,(this.party.evening.finishedAt||this.pausedAt||Date.now())-this.party.evening.startedAt-(this.party.evening.pausedMs||0)):0,
      ...(!role&&this.progress?this.progress(this.party,id):{}),
      ...(!role&&window.GameGuide?{guide:GameGuide.describe(this.party.game,this.party.pack),gameId:this.party.gameId}:{}),
      ...(role?Audience.snapshot(this.party):Table.snapshot(this.party,id,this.local))}
    const votes={}
    for(const choice of this.votes.values())votes[choice]=(votes[choice]||0)+1
    return {kind:'lobby',...common,id,
      ...(this.party&&!role&&window.saveRecap?{recap:window.saveRecap(this.party)}:{}),game:this.game,selected:this.selected,gather:this.gather,restore:!!this.party,
      choices:this.party?[]:this.choices.filter(c=>this.canVote(c)).map(c=>({...c,max:Math.min(c.max,this.seatLimit),count:votes[c.id]||0})),
      vote:this.votes.get(id),ready:[...this.ready],tableRules:window.TableNode?.publicRules(this.pack,this.game,true),
      ...((this.selected||this.party)&&window.GameGuide?{guide:GameGuide.describe(this.game,this.pack)}:{}),
      cover:this.pack.cover||this.game,limits:this.limits(),title:this.pack.title||null,
      players:this.users().map(({id,name,bot,avatar,botLevel,botStyle})=>({id,name,bot,avatar,...(bot&&botLevel?{botLevel,botStyle}:{})}))}
  }
  broadcast(){
    this.tick()
    this.checkpoint?.()
    for(const [id,p] of this.pending)this.updateWait(id,p)
    const emit=(id,packet)=>{
      if(packet.game==='route'&&packet.v?.board&&this.boardPeers.has(id))packet.v.board.image=null
      this.send(id,packet)
    }
    for(const [id,p] of this.seats)emit(id,this.snapshot(p))
    for(const [id,p] of this.audience)emit(id,this.snapshot(null,p.role,id))
  }
  // No game revision or turn changes. Only seated players receive room messages.
  sendHistory(peer){
    if(this.chatLog.length&&this.seats.has(peer))this.send(peer,{kind:'chatHistory',entries:this.chatLog})
  }
  postChat(id,msg){
    const player=this.users().find(p=>p.id===id&&!p.bot)
    if(!player||this.local||this.interrupted||this.handingOver||typeof msg.text!=='string'||msg.text.length>240)return false
    const text=msg.text.replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g,' ').trim()
    if(!text)return false
    const now=Date.now(),recent=(this.chatRates.get(id)||[]).filter(ts=>ts>now-5000)
    if(recent.length>=5)return false
    this.chatRates.set(id,[...recent,now])
    const entry={seq:(this.chatLog.at(-1)?.seq||0)+1,name:player.name,time:now,text}
    this.chatLog.push(entry)
    if(this.chatLog.length>32)this.chatLog.shift()
    for(const peer of this.seats.keys())this.send(peer,{kind:'chat',entry})
    this.onChat?.(entry)
    this.checkpoint?.()
    return true
  }
  receive(id,m){
    if(!m||typeof m!=='object')return
    if(m.kind==='join')return this.arrive(id,m)
    if(m.kind==='leave'&&this.pending.delete(id)){this.change();return}
    const p=this.seats.get(id)
    if(!p&&!this.audience.has(id))return
    if(m.kind==='sync'){
      this.boardPeers.delete(id)
      this.send(id,this.snapshot(p||null,this.audience.get(id)?.role,id))
      if(p)this.sendHistory(id)
      return
    }
    if(m.kind==='routeReady'&&this.game==='route'&&this.party&&m.session===this.party.uid){this.boardPeers.add(id);return}
    if(m.kind==='leave'){this.close(id);return}
    if(!p)return
    if(m.kind==='chat'){
      if(!this.postChat(p,m))this.send(id,{kind:'chatWait'})
      return
    }
    if(m.kind==='vote'||m.kind==='ready')return this.ballot(p,m)
    if(m.kind!=='act'||!this.party||!Number.isSafeInteger(m.seq))return
    if(this.acked.get(id)>=m.seq)return
    this.acked.set(id,m.seq)
    const s=this.party
    // Independent RPG actions are revalidated on the current sheet, even if a different player just moved.
    const same=m.rev===s.rev||(s.game==='rpg'&&Number.isSafeInteger(m.rev)&&m.rev<s.rev&&['hp','check','personal','roll','log'].includes(m.a?.type))||(s.game==='town'&&m.round===s.state.turn&&m.phase===s.state.phase&&m.runoff===!!s.state.runoff.length)||
      (s.game==='flow'&&Games.flow.sameVote(s.state,m.a,s.pack))||
      (s.game==='story'&&['vote','decide'].includes(m.a?.type))
    let ok=false
    try{if(this.running&&!this.paused()&&!this.controlled(p)&&same&&m.session===s.uid)ok=Table.apply(s,p,m.a)}catch{}
    this.send(id,{kind:'ack',seq:m.seq,ok,rev:s.rev})
    if(ok){this.returnedSeats.delete(p);this.commit()}
    else this.send(id,this.snapshot(p))
  }
}

// Host-side turn policy. Never ask a strategy for a move just to render a
// button: the set of available controls must not reveal a hand or night role.
const TurnSkip={
  needed({state:s,game,players,pack},id){
    if(s.ledger||s.done||s.table?.done||s.paused)return false
    if(game==='flow'){
      const n=pack.nodes.find(n=>n.id===s.node)
      if(s.strategy&&Strategy.pending(s))return Object.hasOwn(s.seats,id)&&Strategy.can(s,id)
      if(s.table)return TableNode.can(s.table,id,n,s.hostId)
      return n.mode==='vote'?!Object.hasOwn(s.votes,id):n.mode==='host'?id===s.hostId:s.turn===id
    }
    if(game==='town')return s.phase!=='talk'&&s.live.includes(id)&&!Object.hasOwn(s.choices,id)
    if(game==='story')return !s.tie.length&&!Object.hasOwn(s.votes,id)
    if(game==='rpg')return s.order[s.cursor]?.id===id
    return (Number.isInteger(s.turn)?players[s.turn]?.id:s.turn)===id
  },
  kind(party,id){
    const {state:s,game,players,pack}=party
    if(!this.needed(party,id))return null
    if(game!=='flow'||!s.table){
      switch(game){
        case 'cards':return 'pass'
        case 'match':case 'draughts':return 'bot'
        case 'rpg':return s.order.length>1?'next':null
      }
      if(!Games[game].canSkip?.(s,id,players,pack))return null
      if(game==='town')return s.phase==='night'?'night':'abstain'
      if(game==='story')return 'abstain'
      if(game==='route')return s.phase==='landed'?'landed':'roll'
      if(game==='flow'&&s.strategy&&Strategy.pending(s))return 'strategy'
      if(game==='flow'&&pack.nodes.find(n=>n.id===s.node).mode==='vote')return 'abstain'
      return players.length===1?'round':'next'
    }
    const n=pack.nodes.find(n=>n.id===s.node),board=s.table
    switch(n.rules){
      case 'mafia':
        if(!TableNode.canSkip(board,id,players,n))return null
        return board.phase==='night'?'night':'abstain'
      case 'thousand':
        if(['ready','result'].includes(board.phase))return null
        if(board.phase==='bid')return 'bid'
        if(board.phase!=='play')return pack.bots==='off'?null:'kitty'
        break
      case 'marriage':
        if(board.result)return null
        if(board.offer)return 'offer'
        break
      case 'durak':if(board.phase==='extra')return 'extra'
        break
      case 'ochko':return 'stand'
      case 'war':return 'flip'
      case 'rummy':if(board.phase==='result')return null
        break
      case 'poker':
        if(!board.bet?.round)return 'exchange'
        return board.bet.target===board.bet.paid[id]?'check':'fold'
    }
    return pack.bots==='off'?null:'bot'
  },
  apply(party,id,kind){
    const {state:s,game,players,pack}=party
    if(kind==='bot'||kind==='kitty')return this.playOnce(party,id)
    if(game==='rpg')return Table.apply(party,id,{type:'next',round:s.round,cursor:s.cursor})
    if(game==='cards')return Table.apply(party,id,{type:'pass'})
    if(!s.table){
      if(!Games[game].skip(s,id,players,pack))return false
      if(game==='town')this.recordAbstention(party,id)
      party.rev++
      return true
    }
    const n=pack.nodes.find(n=>n.id===s.node)
    if(n.rules==='mafia'){
      const board=s.table,phase=board.phase,runoff=board.runoff.length
      if(!TableNode.skip(board,id,players,n))return false
      if(board.done||phase!==board.phase||runoff!==board.runoff.length)s.step++
      s.botSteps=0
      this.recordAbstention(party,id)
      party.rev++
      return true
    }
    const move={bid:{kind:'pass'},extra:{kind:'pass'},offer:{kind:'pass'},stand:{move:'stand'},
      flip:{move:'flip'},exchange:{kind:'draw'},check:{kind:'check'},fold:{kind:'fold'}}[kind]
    return !!move&&Table.apply(party,id,{type:'table',step:s.step,move})
  },
  recordAbstention(party,id){
    if(!window.TableActivity)return
    const board=party.state.table||party.state
    const events=TableActivity.view(party)
    if(events)board.activity=[...events,{id,kind:'abstain'}].slice(-60)
  },
  playOnce(party,id){
    const {players,game,pack}=party
    const actors=players.map(p=>p.id===id?{...p,bot:true,...TableRoom.botOptions()}:p)
    const rule=game==='flow'?pack.nodes.find(n=>n.id===party.state.node).rules:game
    if(game==='flow')party.state.botSteps=0
    // At most 12 jumps in draughts, 4 dice, or a short sequence of card
    // decisions. Winning a trick can give the same person a NEW turn.
    for(let i=0;i<16;i++){
      const a=Games[game].bot(party.state,id,actors,pack)
      if(!a||!Table.apply(party,id,a,actors))return false
      const s=party.state,board=s.table
      if(!this.needed(party,id))return true
      switch(rule){
        case 'draughts':if(s.chain===null)return true
          break
        case 'rummy':
          if(board.phase==='result'||['discard','pass','buy'].includes(a.move.kind)&&board.phase!=='play')return true
          break
        case 'backgammon':case 'eights':break
        case 'thousand':
          if(!['pickup','give','meld'].includes(a.move.kind))return true
          break
        case 'marriage':
          if(board.result||a.move.kind==='play')return true
          break
        default:return true
      }
    }
    return false
  }
}
