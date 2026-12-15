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
    return !!p&&p.game==='town'&&typeof p.title==='string'&&p.title.trim().length>0&&p.title.length<60&&
      (!p.intro||typeof p.intro==='string'&&p.intro.length<=300)&&
      (!p.roles||typeof p.roles==='object'&&Object.entries(p.roles).every(([k,s])=>Object.hasOwn(roles,k)&&typeof s==='string'&&s.trim().length>0&&s.length<40))&&
      (!p.tie||['skip','again'].includes(p.tie))&&(!p.reveal||['yes','no'].includes(p.reveal))&&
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
      const focus=opening(s)||s.unanimous&&new Set(votes).size!==1?'':pick(tops(votes))
      if(s.rotateDoctor&&!opening(s))s.lastSaved=s.choices[ids('doctor')[0]]??null
      if(!ids('doctor').some(i=>s.choices[i]===focus))out=focus
      for(const i of ids('scout'))s.seen[s.choices[i]]=s.roles[s.choices[i]]==='shadow'
      s.results=[]
    }else{
      const most=tops(Object.values(s.choices))
      s.results=s.live.map(i=>[i,Object.values(s.choices).filter(v=>v===i).length]).filter(x=>x[1]).sort((a,b)=>b[1]-a[1])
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
  function act(s,id,a,players,p,hostId=s.hostId??'p0'){
    if(s.done)return false
    if(a.type==='discuss'&&id===hostId&&s.phase==='talk'){
      s.phase='vote';return true
    }
    if(a.type!=='choose'||!targets(s,id).includes(a.target))return false
    s.choices[id]=a.target
    if(s.live.every(x=>Object.hasOwn(s.choices,x)))settle(s,p)
    return true
  }
  function view(s,id,players,p){
    const mine=s.roles[id]
    const revealed=Object.fromEntries(Object.entries(s.roles).filter(([i,r])=>s.done||i===id||
      (r==='shadow'&&mine==='shadow')||(!s.live.includes(i)&&p.reveal==='yes')))
    return {live:s.live,role:mine,revealed,opening:!!opening(s),rotateDoctor:!!s.rotateDoctor,
      unanimous:!!s.unanimous,alliedTargets:teamPicks(s,id),publicReveal:p.reveal==='yes',seen:mine==='scout'?s.seen:{},labels:p.roles||{},intro:p.intro||'',
      done:s.done,turn:s.turn,phase:s.phase,winner:s.winner,news:s.news,results:s.results,options:targets(s,id),
      waiting:Object.hasOwn(s.choices,id),total:Object.keys(s.choices).length,runoff:s.runoff.length>0}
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
  function setup({pack:p,t}){
    return '<div class="fields">'+[
      ['shadows',t('Число Теней','Shadows'),[['auto',t('Авто · 2 от 7 игроков','Auto · 2 from 7 players')],['1','1'],['2',t('2 от 5 игроков','2 from 5 players')]]],
      ['tie',t('При ничьей','Tied vote'),[['skip',t('Никто не выбывает','Nobody leaves')],['again',t('Ещё одно голосование','One runoff')]]]
    ].map(([k,l,opts])=>'<label class="field">'+l+'<select name="'+k+'">'+opts.map(([v,label])=>'<option value="'+v+'"'+(p[k]===v?' selected':'')+'>'+label+'</option>').join('')+'</select></label>').join('')+'</div><label class="row"><input type="checkbox" name="reveal" value="yes" '+(p.reveal==='yes'?'checked':'')+'>'+t('Открывать роли выбывших','Reveal eliminated roles')+'</label>'
  }
  function render(v,u){
    const {t,esc:e,id,data,icon,players}=u
    const marker=x=>u.avatar?.(players.find(p=>p.id===x))||'<span class="tc-token tc-token-'+(players.findIndex(p=>p.id===x)%6)+'" aria-hidden="true">'+(players.find(p=>p.id===x)?.bot?icon('bot'):e(Array.from(players.find(p=>p.id===x)?.name||'')[0]?.toLocaleUpperCase()))+'</span>'
    const who=x=>e(players.find(i=>i.id===x)?.name||'')
    const title=r=>e(v.labels[r]||t(roles[r][0],roles[r][1]))
    const night=v.phase==='night',talk=v.phase==='talk',alive=v.live.includes(id)
    const mafia=v.labels.shadow===t('Мафия','Mafia')
    const label=v.done?(v.winner==='city'?t('Город победил','The town wins'):mafia?t('Мафия победила','Mafia wins'):v.labels.shadow?t('Победа команды «','Winning team · “')+title('shadow')+t('»','”'):t('Победили Тени','The shadows win')):night?t('Ночь','Night'):talk?t('Обсуждение','Discussion'):v.runoff?t('Второй тур','Runoff'):t('Голосование','Vote')
    const intro=v.opening?'<p>'+t('Ночь знакомства. Комиссар проверяет одного игрока. До утра никто не выбывает.','Introductions. The detective checks one player. Everyone survives until morning.')+'</p>':v.turn===1&&night&&v.intro?'<p>'+e(v.intro)+'</p>':''
    const news=v.news.phase==='tie'?t('Голоса разделились поровну. Во втором туре выбираем только среди лидеров.','Tied vote. Only the leading candidates go to the runoff.'):
      v.news.out?(v.news.phase==='night'?t('Ночью из игры выбывает ','Out overnight · '):t('По решению города выбывает ','Voted out · '))+who(v.news.out)+'.':
      v.news.phase==='night'?t('Наступило утро. Все остались в игре.','Morning comes. Everyone is still in the game.'):v.news.phase==='vote'?t('Голоса разделились поровну. Никто не выбыл.','Tied vote. Nobody was eliminated.'):''
    const clues=Object.keys(v.seen).map(i=>who(i)+' · '+(v.seen[i]?title('shadow'):t('Город','Town')))
    const allies=Object.keys(v.revealed).filter(i=>i!==id&&v.role==='shadow'&&v.revealed[i]==='shadow').map(who)
    const r=roles[v.role]
    const round=(night?t('Ночь ','Night '):t('День ','Day '))+v.turn
    const count=t('В игре ','In play ')+v.live.length+' / '+players.length
    const progress=night?t('Сделали ход','Played'):t('Проголосовали','Voted')
    const ready=!v.done&&!talk?'<div class="tc-ready"><small>'+progress+' · '+v.total+' / '+v.live.length+'</small><progress aria-label="'+progress+'" value="'+v.total+'" max="'+v.live.length+'"></progress></div>':''
    const art=window.art?.('town')||''
    const table=!v.done&&u.table?.({
      turn:null,compact:true,
      // Votes, allies, investigator results and living roles stay off the public table.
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
      const help=v.role==='doctor'&&v.rotateDoctor?t('Можно лечить себя. Две ночи подряд защищать одного игрока нельзя.','You can protect yourself. You must switch targets each night.'):
        v.role==='shadow'&&v.unanimous?t('Выбирайте одну цель вместе. При разногласии никто не выбывает. Для победы сравняйтесь с городом по численности.','Agree on one target each active night. If you disagree, nobody leaves. Match the town in number to win.'):
        v.labels.shadow&&v.role==='citizen'?t('Ночью вы отдыхаете. Днём ищите тех, кто играет против города.','Rest at night. During the day, look for the enemies of the town.'):t(r[2],r[3])
      html+='<details class="panel private"><summary><span class="tc-seal">'+icon('lock')+'</span>'+t('Моя роль и подсказки','My role and clues')+'</summary><div class="stack tc-secret"><h3 class="row">'+icon(r[4])+title(v.role)+'</h3><p>'+help+'</p>'+(allies.length?'<p>'+t('Союзники · ','Allies · ')+allies.join(', ')+'</p>':'')+(clues.length?'<p>'+clues.join('<br>')+'</p>':'')+'</div></details>'
      if(talk){
        const prompt=alive?t('Обсудите, кого вы подозреваете и почему.','Discuss who you suspect and why.'):t('Вы выбыли. Остальные игроки обсуждают, кого подозревают.','You’re out. The remaining players are discussing their suspicions.')
        const next=u.host?t('Когда все выскажутся, откройте голосование.','Open the vote once everyone has spoken.'):t('Затем ведущий откроет голосование.','The host will then open the vote.')
        html+='<div class="panel stack tc-talk"><p>'+prompt+' '+next+'</p>'+(u.host?'<button class="btn primary" '+data({type:'discuss'})+'>'+t('Открыть голосование','Open voting')+'</button>':'')+'</div>'
      }
      else if(v.opening&&v.options[0]==='rest')html+='<div class="tc-talk"><button class="btn primary" '+data({type:'choose',target:'rest'})+'>'+icon('check')+t('Я готов','Ready')+'</button></div>'
      else if(v.options[0]==='rest')html+='<div class="panel stack tc-talk"><p>'+t('Ночью вы отдыхаете. Утром узнайте, что случилось в городе.','Rest through the night. At dawn you’ll learn what happened in town.')+'</p><button class="btn primary" '+data({type:'choose',target:'rest'})+'>'+icon('moon')+t('Уснуть до утра','Rest until dawn')+'</button></div>'
      else if(v.options.length){
        if(v.alliedTargets?.length)html+='<p>'+t('Выбор сообщников · ','Partners chose · ')+v.alliedTargets.map(who).join(', ')+'</p>'
        const prompt=night?({doctor:mafia?t('Кого вылечите этой ночью?','Who will you heal tonight?'):t('Кого защитите до утра?','Who will you protect tonight?'),scout:t('Кого проверите этой ночью?','Who will you investigate tonight?'),shadow:t('Кого выберете этой ночью?','Who will you target tonight?')})[v.role]:t('Против кого голосуете?','Who do you vote out?')
        html+='<div class="stack tc-action"><h3>'+prompt+'</h3><div class="pick-grid">'+v.options.map(i=>'<button class="btn" '+data({type:'choose',target:i})+'>'+marker(i)+'<span>'+who(i)+(i===id?t(' · вы',' · you'):'')+'</span>'+icon('arrow')+'</button>').join('')+'</div></div>'
      }else html+='<p class="tc-wait">'+icon(alive?'check':'users')+(alive?(night?t('Вы сделали ход. Ждём остальных.','You’ve played. Waiting for the others.'):t('Ваш голос учтён. Ждём остальных.','Your vote is in. Waiting for the others.')):t('Вы выбыли и наблюдаете за игрой.','You’re out. You can still watch the game.'))+'</p>'
      if(!table)html+=ready
    }
    if(!table)html+='<div class="tc-roster">'+players.map(p=>'<span class="tag '+(v.live.includes(p.id)?'':'out')+'">'+marker(p.id)+'<span>'+who(p.id)+((v.done||v.publicReveal&&!v.live.includes(p.id))&&v.revealed[p.id]?' · '+title(v.revealed[p.id]):'')+'</span></span>').join('')+'</div>'
    return html+'</div></div>'
  }
  window.Games.town={min:4,max:12,bots:true,init,act,view,bot,setup,render,validate}
})()
