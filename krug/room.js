'use strict'
// A connection is either a player or an audience member. Only the host assigns seats.
window.TableRoom=class TableRoom{
  constructor(options){
    Object.assign(this,{seats:new Map(),pending:new Map(),online:new Map(),acked:new Map(),boardPeers:new Set(),
      hostId:'p0',reconnecting:new Set(),audience:new Map(),returnViewers:new Map(),votes:new Map(),ready:new Set(),choices:[],selected:'',gather:false,local:!options.party?.mode,
      manualPause:false,pausedAt:0,version:0,running:!!options.party,group:'',expected:[],party:null,closed:false},options)
    const limit=this.party?.seatLimit??this.seatLimit
    // A resumed table always retains its occupied seats, including bots.
    this.seatLimit=Number.isInteger(limit)&&limit>=1&&limit<=12?Math.max(limit,this.users()?.length||1):12
  }
  resetTransport(){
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
    seat.token=p.token;this.setProfile(seat,p)
    this.attach(id,seat);return true
  }
  replaceBot(player){
    if(!this.party||!this.missing().some(x=>x.id===player)||!Games[this.game].bots||this.pack.bots==='off')return false
    const p=this.users().find(x=>x.id===player)
    this.revokeSeat(p)
    p.bot=true;delete p.token;delete p.profileId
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
  }
  reject(id){this.send(id,{kind:'reject'});this.pending.delete(id);this.change()}
  close(id){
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
  }
  paused(){return this.running&&!!this.party&&!this.party.state.done&&!this.party.state.table?.done&&(this.interrupted||this.handingOver||this.manualPause||this.missing().length>0)}
  tick(){
    if(this.paused()){
      if(!this.pausedAt)this.pausedAt=Date.now()
    }else if(this.pausedAt){
      const e=this.party?.evening
      if(e)e.pausedMs=(e.pausedMs||0)+Math.max(0,Date.now()-this.pausedAt)
      this.pausedAt=0
    }
  }
  presence(peers){
    const next=new Set(peers)
    if(this.reconnecting.size===next.size&&peers.every(p=>this.reconnecting.has(p)))return
    this.reconnecting=next;this.changed()
  }
  snapshot(id,role,viewer){
    const offline=this.missing().map(p=>p.id)
    const reconnecting=[...this.reconnecting].map(peer=>this.seats.get(peer)).filter(Boolean)
    const viewers=[...this.audience].map(([peer,p])=>({name:p.name,role:p.role,status:this.reconnecting.has(peer)?'reconnecting':'online',...(peer===viewer?{self:true}:{})}))
    const common={offline,reconnecting,viewers,handingOver:!!this.handingOver,hostId:this.hostId,group:this.group,watching:this.audience.size,role,version:this.version}
    if(this.party&&this.running)return {kind:'state',...common,paused:this.paused(),session:this.party.uid,
      elapsed:this.party.evening?Math.max(0,(this.party.evening.finishedAt||this.pausedAt||Date.now())-this.party.evening.startedAt-(this.party.evening.pausedMs||0)):0,
      ...(!role&&this.progress?this.progress(this.party,id):{}),
      ...(role?Audience.snapshot(this.party):Table.snapshot(this.party,id,this.local))}
    const votes={}
    for(const choice of this.votes.values())votes[choice]=(votes[choice]||0)+1
    return {kind:'lobby',...common,id,game:this.game,selected:this.selected,gather:this.gather,restore:!!this.party,
      choices:this.party?[]:this.choices.filter(c=>this.canVote(c)).map(c=>({...c,max:Math.min(c.max,this.seatLimit),count:votes[c.id]||0})),
      vote:this.votes.get(id),ready:[...this.ready],tableRules:window.TableNode?.publicRules(this.pack,this.game,true),
      cover:this.pack.cover||this.game,limits:this.limits(),title:this.pack.title||null,
      players:this.users().map(({id,name,bot,avatar})=>({id,name,bot,avatar}))}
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
  receive(id,m){
    if(!m||typeof m!=='object')return
    if(m.kind==='join')return this.arrive(id,m)
    if(m.kind==='leave'&&this.pending.delete(id)){this.change();return}
    const p=this.seats.get(id)
    if(!p&&!this.audience.has(id))return
    if(m.kind==='sync'){
      this.boardPeers.delete(id)
      this.send(id,this.snapshot(p||null,this.audience.get(id)?.role,id))
      return
    }
    if(m.kind==='routeReady'&&this.game==='route'&&this.party&&m.session===this.party.uid){this.boardPeers.add(id);return}
    if(m.kind==='leave'){this.close(id);return}
    if(!p)return
    if(m.kind==='vote'||m.kind==='ready')return this.ballot(p,m)
    if(m.kind!=='act'||!this.party||!Number.isSafeInteger(m.seq))return
    if(this.acked.get(id)>=m.seq)return
    this.acked.set(id,m.seq)
    const s=this.party
    const same=m.rev===s.rev||(s.game==='town'&&m.round===s.state.turn&&m.phase===s.state.phase&&m.runoff===!!s.state.runoff.length)||
      (s.game==='flow'&&Games.flow.sameVote(s.state,m.a,s.pack))||
      (s.game==='story'&&['vote','decide'].includes(m.a?.type))
    let ok=false
    try{if(this.running&&!this.paused()&&same&&m.session===s.uid)ok=Table.apply(s,p,m.a)}catch{}
    this.send(id,{kind:'ack',seq:m.seq,ok})
    if(ok)this.commit()
    else this.send(id,this.snapshot(p))
  }
}
