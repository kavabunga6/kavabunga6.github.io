'use strict'
;(()=>{
  const roles={
    shadow:['Тень','Shadow','Каждую ночь выбирайте, кто покинет игру. Ваша команда победит, когда вас станет столько же, сколько остальных игроков.','Pick a player to eliminate each night. Your team wins when you equal the other players in number.','moon'],
    doctor:['Хранитель','Guardian','Защитите одного человека до утра. Можно выбрать себя.','Keep someone safe until dawn. You may protect yourself.','shield'],
    scout:['Сыщик','Detective','Проверьте, на чьей стороне один из игроков. Результат увидите только вы.','Check which side someone is on. Only you see the result.','search'],
    citizen:['Житель','Resident','Ночью вы отдыхаете. Днём вместе с городом найдите всех Теней.','Rest at night. Work together to uncover all shadows by day.','users']
  }
  const pick=a=>a[Math.floor(Math.random()*a.length)]
  const custom=(pack,k)=>pack.roles?.[k]
  function validate(p){
    return !!p&&p.game==='town'&&(p.tutorial===undefined||window.validTutorial(p.tutorial))&&typeof p.title==='string'&&p.title.trim().length>0&&p.title.length<60&&
      (!p.intro||typeof p.intro==='string'&&p.intro.length<=300)&&
      (!p.roles||typeof p.roles==='object'&&Object.entries(p.roles).every(([k,s])=>Object.hasOwn(roles,k)&&typeof s==='string'&&s.trim().length>0&&s.length<40))&&
      (!p.tie||['skip','again'].includes(p.tie))&&(!p.reveal||['yes','no'].includes(p.reveal))&&
      [undefined,'active','peaceful'].includes(p.firstNight)&&[undefined,'yes','no'].includes(p.doctorRepeat)&&
      [undefined,'majority','unanimous'].includes(p.nightVote)&&
      (!p.shadows||['1','2','auto'].includes(p.shadows))
  }
  function init(players,p){
    const count=Math.min(Math.floor((players.length-1)/2),p.shadows==='3'?3:p.shadows==='2'?2:p.shadows==='1'?1:p.shadows==='balanced'&&players.length>=9?3:players.length>=7?2:1)
    const deck=[...Array(count).fill('shadow'),'scout','doctor']
    while(deck.length<players.length)deck.push('citizen')
    const map={}
    for(const pl of players)map[pl.id]=deck.splice(Math.floor(Math.random()*deck.length),1)[0]
    return {roles:map,peaceful:p.firstNight==='peaceful',rotateDoctor:p.doctorRepeat==='no',
      unanimous:p.nightVote==='unanimous',live:players.map(pl=>pl.id),turn:1,phase:'night',choices:{},results:[],news:{},seen:{},runoff:[],done:false}
  }
  const opening=s=>s.peaceful&&s.turn===1&&s.phase==='night'
  function teamPicks(s,id){
    if(!s.unanimous||s.roles[id]!=='shadow'||!s.live.includes(id)||s.done||s.phase!=='night'||opening(s))return []
    return s.live.filter(k=>k!==id&&s.roles[k]==='shadow'&&s.choices[k]).map(k=>s.choices[k])
  }
  function targets(s,id){
    if(!s.live.includes(id)||s.done||s.phase==='talk'||Object.hasOwn(s.choices,id))return []
    const r=s.roles[id]
    if(s.phase==='vote')return (s.runoff.length?s.runoff:s.live).filter(x=>x!==id)
    if(r==='citizen'||opening(s)&&r!=='scout')return ['rest']
    if(r==='doctor')return s.live.filter(x=>!s.rotateDoctor||x!==s.lastSaved)
    return s.live.filter(x=>x!==id&&(r!=='shadow'||s.roles[x]!=='shadow'))
  }
  function tops(list){
    const counts={}
    for(const x of list) counts[x]=(counts[x]||0)+1
    return Object.keys(counts).filter(x=>counts[x]===Math.max(...Object.values(counts)))
  }
  function settle(s,p){
    const night=s.phase==='night'
    let out=''
    if(night){
      const ids=r=>s.live.filter(id=>s.roles[id]===r)
      const votes=ids('shadow').map(i=>s.choices[i])
      // Abstaining never supplies a target or satisfies a unanimous vote.
      const ballots=votes.filter(Boolean)
      const focus=opening(s)||!ballots.length||s.unanimous&&new Set(votes).size!==1?'':pick(tops(ballots))
      if(s.rotateDoctor&&!opening(s))s.lastSaved=s.choices[ids('doctor')[0]]??null
      if(!ids('doctor').some(i=>s.choices[i]===focus))out=focus
      for(const i of ids('scout'))if(s.choices[i])s.seen[s.choices[i]]=s.roles[s.choices[i]]==='shadow'
      s.results=[]
    }else{
      const votes=Object.values(s.choices).filter(Boolean)
      const most=tops(votes)
      s.results=s.live.map(i=>[i,votes.filter(v=>v===i).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1])
      if(most.length>1&&p.tie==='again'&&!s.runoff.length){
        s.choices={};s.runoff=most;s.news={phase:'tie'};return
      }
      if(most.length===1)out=most[0]
      s.runoff=[]
    }
    s.news={phase:s.phase,out}
    s.choices={}
    s.live=s.live.filter(x=>x!==out)
    const bad=s.live.filter(x=>s.roles[x]==='shadow').length
    if(!bad||bad*2>=s.live.length){s.done=true;s.winner=bad?'shadow':'city';return}
    if(night)s.phase='talk'
    else {s.phase='night';s.turn++}
  }
  function submit(s,id,target,p){
    s.choices[id]=target
    if(s.live.every(x=>Object.hasOwn(s.choices,x)))settle(s,p)
    return true
  }
  function canSkip(s,id,players){
    return players.some(player=>player.id===id&&!player.bot)&&targets(s,id).length>0
  }
  function skip(s,id,players,p){
    return canSkip(s,id,players)&&submit(s,id,null,p)
  }
  function act(s,id,a,players,p,hostId=s.hostId??'p0'){
    if(s.done)return false
    if(a.type==='discuss'&&id===hostId&&s.phase==='talk'){
      s.phase='vote';return true
    }
    if(a.type!=='choose'||!targets(s,id).includes(a.target))return false
    return submit(s,id,a.target,p)
  }
  function view(s,id,players,p){
    const mine=s.roles[id]
    // The discussion may use published totals, never the individual ballots.
    const polls=(s.activity||[]).filter(x=>x.kind==='card.vote'&&Number.isInteger(x.day)&&Array.isArray(x.tally)).slice(-2)
      .map(({day,tally})=>({day,tally:tally.filter(row=>Array.isArray(row)&&Number.isInteger(row[1])&&players.some(p=>p.id===row[0]))}))
    const revealed=Object.fromEntries(Object.entries(s.roles).filter(([i,r])=>s.done||i===id||
      (r==='shadow'&&mine==='shadow')||(!s.live.includes(i)&&p.reveal==='yes')))
    return {live:s.live,role:mine,revealed,opening:!!opening(s),rotateDoctor:!!s.rotateDoctor,
      unanimous:!!s.unanimous,alliedTargets:teamPicks(s,id),publicReveal:p.reveal==='yes',seen:mine==='scout'?s.seen:{},labels:p.roles||{},intro:p.intro||'',
      done:s.done,turn:s.turn,phase:s.phase,winner:s.winner,news:s.news,results:s.results,polls,options:targets(s,id),
      waiting:Object.hasOwn(s.choices,id),skipped:s.choices[id]===null,total:Object.keys(s.choices).length,runoff:s.runoff.length>0}
  }
  function bot(s,id,players){
    const opts=targets(s,id)
    if(!opts.length)return null
    const {botLevel:level,botStyle:style}=players?.find(p=>p.id===id)||{}
    const role=s.roles[id],night=s.phase==='night'
    const partner=teamPicks(s,id).find(x=>opts.includes(x))
    if(partner)return {type:'choose',target:partner}
    if(level==='easy'||opts.length===1)return {type:'choose',target:pick(opts)}
    let pool=opts
    if(role==='scout'){
      const suspects=opts.filter(x=>night?!(x in s.seen):s.seen[x])
      if(suspects.length)pool=suspects
      else if(level==='hard'&&!night){
        const unknown=opts.filter(x=>!(x in s.seen))
        if(unknown.length)pool=unknown
      }
    }
    // Vote totals are public. Only a shadow can identify their own teammates.
    if(role==='shadow'&&!night){
      const outsiders=opts.filter(x=>s.roles[x]!=='shadow')
      if(outsiders.length)pool=outsiders
    }
    if(role==='doctor'&&night){
      if(style==='careful'&&opts.includes(id))pool=[id]
      else if(style==='bold')pool=opts.filter(x=>x!==id)
    }
    if(level==='hard'&&pool.length>1){
      const votes=x=>s.results.find(r=>r[0]===x)?.[1]||0
      const avoidFocus=night&&role==='shadow'||style==='bold'&&!night
      const best=(avoidFocus?Math.min:Math.max)(...pool.map(votes))
      pool=pool.filter(x=>votes(x)===best)
    }
    return {type:'choose',target:pick(pool)}
  }
  // Only for the single eliminated human in a local match. Advance with the
  // regular reducers so saves, vote history and series winners stay identical.
  function watchOutcome(party){
    if(!party||party.state.done||party.state.paused)return false
    const {game,players,pack,hostId='p0'}=party
    const flow=game==='flow'&&pack.nodes.some(n=>n.id===party.state.node&&n.type==='table'&&n.rules==='mafia')
    if(game!=='town'&&!flow||!players.some(p=>p.id===hostId&&!p.bot))return false
    const draft={...party},board=()=>flow?draft.state.table:draft.state
    if(!board()||board().phase!=='talk'||board().done||board().live.includes(hostId)||
      players.some(p=>p.id!==hostId&&!p.bot))return false
    // Pathological repeated ties are bounded. Return at a new discussion
    // rather than blocking the interface or manufacturing a winner.
    const start=board().turn
    while(!board().done){
      const current=board(),{state}=draft
      let id=hostId,action
      if(state.paused)action={type:'resume',step:state.step}
      else if(current.phase==='talk'){
        if(current.turn-start>=12)break
        const move={type:'discuss'}
        action=flow?{type:'table',step:state.step,move}:move
      }else{
        id=current.live.find(k=>!Object.hasOwn(current.choices,k))
        if(!id)return false
        action=Games[game].bot(state,id,players,pack)
      }
      if(!action||!Table.apply(draft,id,action))return false
    }
    party.state=draft.state
    party.rev=draft.rev
    return true
  }
  function discussion({live,news,polls=[]},{players,t},who,marker){
    const bots=players.filter(p=>p.bot&&live.includes(p.id))
    const last=polls.at(-1),earlier=polls.at(-2)
    const record=last?'<div class="tc-poll"><b>'+t('Голосование · день ','Vote · day ')+last.day+'</b><div>'+
      (last.tally.map(([candidate,count])=>'<span>'+who(candidate)+' <b>'+count+'</b></span>').join('')||
        t('Все воздержались','Everyone abstained'))+'</div></div>':''
    if(!bots.length)return record
    const survivors=last?.tally.filter(([id])=>live.includes(id))||[]
    const [lead,other]=survivors,repeated=survivors.find(([id])=>earlier?.tally.some(([k])=>k===id))
    const first=!last?t('Первый день. Запомним, кто наберёт больше голосов, и сравним с завтрашним итогом.','Day one. Let’s see who draws the most votes and compare with tomorrow.'):
      !lead?t('Никто из оставшихся вчера не получил голосов. Буду смотреть, как изменится расклад.','Nobody still here got a vote yesterday. Let’s see what changes.'):
      lead[1]===other?.[1]?who(lead[0])+t(' и ',' and ')+who(other[0])+t(' получили поровну. Одними голосами их вину не доказать.',' tied. The votes alone don’t prove their guilt.'):
      t('Из оставшихся больше всего голосов собрал игрок ','Of those still here, the most votes went to ')+who(lead[0])+t('. Хочу услышать другие версии.','. I’d like to consider alternatives.')
    const second=repeated?who(repeated[0])+t(' получает голоса два дня подряд. Проверим, есть ли ещё основания для подозрений.',' drew votes two days in a row. Do we have stronger evidence?'):
      news.out?t('Ночью выбыл игрок ','We lost ')+who(news.out)+t('. Подозрения в адрес остальных пока стоит перепроверить.',' overnight. We should question our assumptions about those left.'):
      t('Ночь без потерь. Это ещё не говорит, кто на чьей стороне.','Everyone survived the night. That still tells us little about allegiances.')
    const lines=[first,second]
    return record+'<div class="tc-reasons"><b>'+t('Версии ботов','Bot observations')+'</b>'+
      lines.slice(0,bots.length).map((text,i)=>{
        const p=bots[i]
        return '<div>'+marker(p.id)+'<p><b>'+who(p.id)+'</b> '+text+'</p></div>'
      }).join('')+'</div>'
  }
  function setup({pack:p,t,icon,esc:windowTitle}){
    const fields='<div class="fields">'+[
      ['shadows',p.roles?.shadow?t('Число игроков с ролью «','Players with role “')+windowTitle(p.roles.shadow)+t('»','”'):t('Число Теней','Shadows'),[['auto',t('Авто · 2 от 7','Auto · 2 from 7')],['1','1'],['2',t('2 от 5 игроков','2 from 5 players')]]],
      ['tie',t('При ничьей','Tied vote'),[['skip',t('Никто не выбывает','Nobody leaves')],['again',t('Повторный тур','One runoff')]]],
      ['firstNight',t('Первая ночь','First night'),[['active',t('Все действуют','All roles act')],['peaceful',t('Только проверка','Investigation only')]]],
      ['nightVote',p.roles?.shadow?t('Как выбирают цель ночью','How night targets are chosen'):t('Выбор Теней','Night target'),[['majority',t('По числу голосов','Most votes')],['unanimous',t('Единогласно','Unanimous only')]]],
      ['doctorRepeat',t('Повторная защита','Protect twice in a row'),[['yes',t('Разрешена','Allowed')],['no',t('Сменить цель','Switch targets')]]]
    ].map(([k,l,opts])=>'<label class="field">'+l+'<select name="'+k+'">'+opts.map(([v,label])=>'<option value="'+v+'"'+(p[k]===v?' selected':'')+'>'+label+'</option>').join('')+'</select></label>').join('')+'</div><label class="row"><input type="checkbox" name="reveal" value="yes" '+(p.reveal==='yes'?'checked':'')+'>'+t('Открывать роли выбывших','Reveal eliminated roles')+'</label>'
    return '<details class="rule-settings tc-settings" data-draft="tc-settings"><summary>'+(icon?.('settings')||'')+
      '<span><strong>'+t('Правила партии','Game rules')+'</strong><small>'+
      t('Роли, ночь и голосование','Roles, night and voting')+'</small></span></summary><div class="stack">'+fields+'</div></details>'
  }
  function render(v,u){
    const {t,esc:e,id,data,icon,players}=u
    const marker=x=>u.avatar?.(players.find(p=>p.id===x))||'<span class="tc-token tc-token-'+(players.findIndex(p=>p.id===x)%6)+'" aria-hidden="true">'+(players.find(p=>p.id===x)?.bot?icon('bot'):e(Array.from(players.find(p=>p.id===x)?.name||'')[0]?.toLocaleUpperCase()))+'</span>'
    const who=x=>e(players.find(i=>i.id===x)?.name||'')
    const title=r=>e(v.labels[r]||t(roles[r][0],roles[r][1]))
    const night=v.phase==='night',talk=v.phase==='talk',alive=v.live.includes(id)
    const mafia=v.labels.shadow===t('Мафия','Mafia')
    const label=v.done?(v.winner==='city'?t('Город победил','The town wins'):mafia?t('Мафия победила','Mafia wins'):v.labels.shadow?t('Победа команды «','Winning team · “')+title('shadow')+t('»','”'):t('Победили Тени','The shadows win')):night?t('Ночь','Night'):talk?t('Обсуждение','Discussion'):v.runoff?t('Второй тур','Runoff'):t('Голосование','Vote')
    const intro=v.opening?'<p>'+t('Ночь знакомства. ','Introductions. ')+title('scout')+t(' проверяет одного игрока. До утра никто не выбывает.',' checks one player. Everyone survives until morning.')+'</p>':v.turn===1&&night&&v.intro?'<p>'+e(v.intro)+'</p>':''
    const news=v.news.phase==='tie'?t('Голоса разделились поровну. Во втором туре выбираем только среди лидеров.','Tied vote. Only the leading candidates go to the runoff.'):
      v.news.out?(v.news.phase==='night'?t('Ночью из игры выбывает ','Out overnight · '):t('По решению города выбывает ','Voted out · '))+who(v.news.out)+'.':
      v.news.phase==='night'?t('Наступило утро. Все остались в игре.','Morning comes. Everyone is still in the game.'):
      v.news.phase==='vote'&&!v.results.length?t('Все воздержались. Никто не выбыл.','Everyone abstained. Nobody was eliminated.'):
      v.news.phase==='vote'?t('Голоса разделились поровну. Никто не выбыл.','Tied vote. Nobody was eliminated.'):''
    const clues=Object.keys(v.seen).map(i=>who(i)+' · '+(v.seen[i]?title('shadow'):t('Город','Town')))
    const allies=Object.keys(v.revealed).filter(i=>i!==id&&v.role==='shadow'&&v.revealed[i]==='shadow').map(who)
    const r=roles[v.role]
    const round=(night?t('Ночь ','Night '):t('День ','Day '))+v.turn
    const count=t('В игре ','In play ')+v.live.length+' / '+players.length
    const progress=t('Готовы','Ready')
    const ready=!v.done&&!talk?'<div class="tc-ready"><small>'+progress+' · '+v.total+' / '+v.live.length+'</small><progress aria-label="'+progress+'" value="'+v.total+'" max="'+v.live.length+'"></progress></div>':''
    const art=window.art?.('town')||''
    const choose=target=>data({type:'choose',target})
    const verb=night?t('Выбрать','Choose'):t('Голосовать против','Vote against')
    const table=!v.done&&u.table?.({
      turn:talk?(u.hostId??'p0'):null,compact:true,
      // Only this viewer's legal actions. Never mark votes, allies or living roles.
      seatChoice:id=>v.options.includes(id)?{action:choose(id),verb}:null,
      seats:players.map(({id})=>({id,badge:!v.live.includes(id),detail:v.live.includes(id)?'':'<span class="tc-out">'+(v.publicReveal&&v.revealed[id]?title(v.revealed[id]):t('Вне игры','Out'))+'</span>'})),
      meta:count,
      center:'<div class="tc-dial '+(night?'night':'')+'"><div class="tc-emblem">'+art+'</div><b>'+icon(night?'moon':'sun')+round+'</b><h2>'+(night?t('Город спит','The town sleeps'):label)+'</h2>'+ready+'</div>'
    })
    const banner='<div class="tc-picture town-sky '+(night?'night':'')+'"><div class="stack"><div class="row">'+icon(night?'moon':'sun')+'<b>'+round+'</b></div><h2>'+label+'</h2><span>'+count+'</span></div>'+art+'</div>'
    let html='<div class="town-stack stack'+(table?' tc-game':'')+'">'+(table?'<div class="tc-table">'+table+'</div>':banner)+'<div class="tc-side stack">'
    if(table){
      // On a single-column screen the ballot can precede the seating chart.
      // Keep public phase and aggregate progress next to the choice itself.
      html+='<div class="tc-glance"><b>'+icon(night?'moon':'sun')+round+(night?'':' · '+label)+'</b><small>'+count+'</small>'+ready+'</div>'
      const phases=[['night','moon',t('Ночь','Night')],['talk','sun',t('Обсуждение','Discussion')],['vote','users',t('Голосование','Vote')]]
      html+='<ol class="tc-phases" aria-label="'+round+'">'+phases.map(([phase,ic,text])=>
        '<li'+(v.phase===phase?' aria-current="step"':'')+'><span>'+icon(ic)+'</span>'+text+'</li>').join('')+'</ol>'
    }
    if(news||intro)html+='<div class="stack compact tc-news">'+intro+(news?'<p>'+news+'</p>':'')+(v.results.length?'<small>'+v.results.map(([i,n])=>who(i)+' · '+n).join(' &nbsp; ')+'</small>':'')+'</div>'
    if(!v.done){
      const help=!alive?t('Вы выбыли. Наблюдайте за партией, сохраняя известные вам роли в тайне.','You’re out. Watch the rest of the game and keep roles secret.'):
        v.skipped?t('Этот ход пропущен. В следующей фазе вы снова сможете играть.','This turn was skipped. You can play again next phase.'):
        v.waiting?t('Решение принято. Изменить его нельзя.','Your decision is final.'):
        talk?(v.role==='scout'?t('Сверьте свои проверки с итогами голосований. Решите, чем поделиться с городом.','Compare your findings with the votes and decide what to share.'):
          v.role==='doctor'?t('Если ночью все выжили, это ещё не доказывает невиновность того, кого вы защищали. Сверьтесь с голосованиями.','An uneventful night does not prove the person you protected is innocent. Compare the votes.'):
          t('Сравните версии участников с журналом. Ночные действия других игроков остаются в тайне.','Compare the discussion with the log. Other players’ night moves are private.')):
        !night?(v.runoff?t('Выберите одного из лидеров первого тура.','Choose from the first ballot’s leaders.'):t('Проголосуйте против одного из оставшихся игроков.','Vote to eliminate one of the remaining players.')):
        v.opening&&v.role!=='scout'?t('Ночь знакомства. Прочитайте роль и подтвердите готовность.','Introductions. Read your role and confirm you are ready.'):
        v.role==='doctor'&&v.rotateDoctor?t('Можно лечить себя. Две ночи подряд защищать одного игрока нельзя.','You can protect yourself. You must switch targets each night.'):
        v.role==='shadow'&&v.unanimous?t('Выбирайте одну цель вместе. При разногласии никто не выбывает. Для победы сравняйтесь с городом по численности.','Agree on one target each active night. If you disagree, nobody leaves. Match the town in number to win.'):
        v.labels.shadow&&v.role==='citizen'?t('Ночью вы отдыхаете. Днём ищите тех, кто играет против города.','Rest at night. During the day, look for the enemies of the town.'):t(r[2],r[3])
      html+='<details class="panel private"><summary><span class="tc-seal">'+icon('lock')+'</span>'+t('Моя роль и подсказки','My role and clues')+'</summary><div class="stack tc-secret"><h3 class="row">'+icon(r[4])+title(v.role)+'</h3><p>'+help+'</p>'+(allies.length?'<p>'+t('Союзники · ','Allies · ')+allies.join(', ')+'</p>':'')+(clues.length?'<p>'+clues.join('<br>')+'</p>':'')+'</div></details>'
      if(talk){
        const solo=players.every(p=>p.bot||p.id===id)
        const finish=solo&&!alive&&u.host&&u.oneDevice
        const prompt=finish?t('Вы выбыли. Можно сразу узнать исход или продолжить наблюдать за ботами.','You’re out. See the outcome now or watch the bots play.'):
          solo?t('Боты комментируют открытые события. Переписки с ними нет, можно голосовать.','Bots comment on public events. There is no live chat with bots. You can start the vote.'):
          alive?t('Обсудите, кого вы подозреваете и почему.','Discuss who you suspect and why.'):t('Вы выбыли. Остальные игроки обсуждают подозрения.','You’re out. The remaining players discuss their suspicions.')
        const next=!solo&&u.host?t(' Затем откройте голосование.',' Then open the vote.'):''
        html+='<div class="panel stack tc-talk">'+(finish?'':discussion(v,u,who,marker))+'<p>'+prompt+next+'</p>'+
          (finish?'<button class="btn primary" data-go="watchOutcome">'+icon('play')+t('Посмотреть исход','See outcome')+'</button>':'')+
          (u.host?'<button class="btn'+(finish?'':' primary')+'" '+data({type:'discuss'})+'>'+t('Открыть голосование','Open voting')+'</button>':'')+'</div>'
      }
      else if(v.skipped)html+='<p class="tc-wait" role="status">'+icon('clock')+t('Ход пропущен.','Turn skipped.')+'</p>'
      else if(v.opening&&v.options[0]==='rest')html+='<div class="tc-talk"><button class="btn primary" '+data({type:'choose',target:'rest'})+'>'+icon('check')+t('Я готов','Ready')+'</button></div>'
      else if(v.options[0]==='rest')html+='<div class="panel stack tc-talk"><p>'+t('Ночью вы отдыхаете. Утром узнайте, что случилось в городе.','Rest through the night. At dawn you’ll learn what happened in town.')+'</p><button class="btn primary" '+data({type:'choose',target:'rest'})+'>'+icon('moon')+t('Уснуть до утра','Rest until dawn')+'</button></div>'
      else if(v.options.length){
        if(v.alliedTargets?.length)html+='<p>'+t('Выбор сообщников · ','Partners chose · ')+v.alliedTargets.map(who).join(', ')+'</p>'
        const prompt=night?({doctor:mafia?t('Кого вылечите этой ночью?','Who will you heal tonight?'):t('Кого защитите до утра?','Who will you protect tonight?'),scout:t('Кого проверите этой ночью?','Who will you investigate tonight?'),shadow:t('Кого выберете этой ночью?','Who will you target tonight?')})[v.role]:t('Против кого голосуете?','Who do you vote out?')
        const hint=table?'<small>'+t('Нажмите на имя в списке или за столом. Изменить выбор нельзя.','Choose a name here or at the table. Your choice is final.')+'</small>':''
        html+='<div class="stack tc-action"><h3>'+prompt+'</h3><div class="pick-grid">'+v.options.map(i=>'<button class="btn" '+choose(i)+'>'+marker(i)+'<span>'+who(i)+(i===id?t(' · вы',' · you'):'')+'</span>'+icon('arrow')+'</button>').join('')+'</div>'+hint+'</div>'
      }else html+='<p class="tc-wait" role="status">'+icon(alive?'check':'users')+(alive?(night?t('Решение принято.','Decision recorded.'):t('Ваш голос учтён.','Your vote is in.')):t('Вы выбыли и наблюдаете за игрой.','You’re out. You can still watch the game.'))+'</p>'
      if(!table)html+=ready
    }
    if(!table)html+='<div class="tc-roster">'+players.map(p=>'<span class="tag '+(v.live.includes(p.id)?'':'out')+'">'+marker(p.id)+'<span>'+who(p.id)+((v.done||v.publicReveal&&!v.live.includes(p.id))&&v.revealed[p.id]?' · '+title(v.revealed[p.id]):'')+'</span></span>').join('')+'</div>'
    return html+'</div></div>'
  }
  function outcome(snapshot,ui,body,actions,shared,state,heading,winners){
    const {v,players,id}=snapshot,{t,esc,icon}=ui,mafia=v.node?.rules==='mafia'
    const x=v.table?.value||v
    const labels=mafia?{shadow:t('Мафия','Mafia'),scout:t('Комиссар','Detective'),doctor:t('Доктор','Doctor'),citizen:t('Мирный житель','Citizen')}:x.labels
    const role=k=>esc(labels[k]||t(roles[k][0],roles[k][1]))
    const bad=x.live.filter(k=>x.revealed[k]==='shadow').length,good=x.live.length-bad
    const foe=mafia?t('Мафия','Mafia'):x.labels.shadow?role('shadow'):t('Тени','Shadows')
    const winner=x.winner==='city'?t('Город','Town'):foe
    const last=players.find(p=>p.id===x.news.out)
    const reason=!bad?t('В городе больше нет противников.','The town has eliminated every opponent.'):
      (bad===good?t('Силы сравнялись. ','The teams are even. '):t('Горожане остались в меньшинстве. ','The town is outnumbered. '))+
      t('По правилам побеждает команда «','The winning team is “')+foe+t('».','”.')
    const rows=players.slice().sort((a,b)=>Number(winners.includes(b.id))-Number(winners.includes(a.id))).map(p=>{
      const top=winners.includes(p.id)
      return '<div class="pt-standing'+(top?' first':'')+'">'+PlaySurface.avatar(p)+'<div><strong><bdi>'+esc(p.name)+'</bdi>'+
        (p.id===id&&!shared?t(' · вы',' · you'):'')+'</strong><small>'+role(x.revealed[p.id])+(x.live.includes(p.id)?'':t(' · выбыл',' · out'))+
        '</small></div><b>'+(top?t('Победа','Winner'):t('Поражение','Loss'))+'</b></div>'
    }).join('')
    return '<div class="pt-conclusion tc-conclusion"><section class="pt-finish" data-outcome="'+state+'"><header class="pt-final" role="status">'+
      '<span>'+t('Победители · ','Winners · ')+winner+'</span><h1 tabindex="-1">'+heading+'</h1>'+
      '<div class="tc-balance">'+foe+' <b>'+bad+'</b> · <b>'+good+'</b> '+t('Город','Town')+'</div><p>'+reason+'</p>'+
      (last?'<p class="tc-last">'+(x.news.phase==='night'?t('Ночью выбыл игрок ','Out overnight · '):t('По голосованию выбыл игрок ','Voted out · '))+'<bdi>'+esc(last.name)+'</bdi></p>':'')+
      '</header><div class="pt-standings">'+rows+'</div><div class="pt-final-actions">'+actions+'</div></section>'+
      '<details class="pt-review" data-draft="pt-review-'+(v.step??'last')+'"><summary>'+icon('book')+t('Стол в конце партии','Final table')+'</summary>'+body+'</details></div>'
  }
  window.Games.town={min:4,max:12,bots:true,init,act,canSkip,skip,view,bot,setup,render,validate,watchOutcome,outcome}
})()
