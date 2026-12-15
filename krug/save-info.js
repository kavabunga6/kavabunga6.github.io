'use strict'
// A save is a full host snapshot. Describe it only with public counters and
// fixed stage names. Hands, roles, story text, logs and private stats stay hidden.
window.saveInfo=(save,t)=>{
 const {game,pack,state:s}=save
 if(s.ledger)return {progress:t('Табло · Раунд ','Scoreboard · Round ')+s.ledger.round,
   scores:s.ledger.type==='night'?null:Object.fromEntries(save.players.map((p,i)=>[p.id,s.ledger.scores[i]]))}
 const node=game==='flow'&&pack.nodes.find(n=>n.id===s.node)
 const table=node?.type==='table'&&s.table
 const kind=table?node.rules:game,v=table||s
 const round=n=>t('Раунд ','Round ')+n,deal=n=>t('Раздача ','Deal ')+n
 const target=n=>t('До ','To ')+n
 const parts=[]
 let scores=null
 switch(kind){
  case 'route':
   parts.push(t('Клеток · ','Spaces · ')+pack.board.points.length,
    !s.done&&(s.phase==='roll'?t('Бросок','Roll'):t('После броска','Landed')))
   scores=Object.fromEntries(save.players.map(({id})=>[id,s.positions[id]+1]))
   break
  case 'backgammon':
   parts.push(v.variant==='short'?t('Короткие нарды','Backgammon'):t('Длинные нарды','Long Narde'),t('Снято · ','Off · ')+v.off.p0+' / '+v.off.p1)
   break
  case 'thousand':
   parts.push(target(Thousand.displayTarget(v.target)),deal(v.number),({
    ready:t('До торгов','Before bidding'),bid:t('Торги','Bidding'),pickup:t('Прикуп','Talon'),pass:t('Передача карт','Passing cards'),contract:t('Заказ','Contract'),
    play:t('Розыгрыш','Trick play'),result:t('Итоги раздачи','Deal result')
   })[v.phase])
   scores=Thousand.displayScores(v).total
   break
  case 'marriage':
   parts.push(target(v.target),deal(v.number),v.result?t('Итоги раздачи','Deal result'):t('Розыгрыш','Trick play'))
   scores=v.match
   break
  case 'mafia':case 'town':
   parts.push(round(v.turn),!v.done&&({night:t('Ночь','Night'),talk:t('Обсуждение','Discussion'),vote:t('Голосование','Vote')})[v.phase])
   break
  case 'durak':
   parts.push(round(v.round),({lead:t('Первый ход','Opening play'),defend:t('Ответный ход','Defending'),extra:t('Подкидывание','Adding cards')})[v.phase])
   break
  case 'rummy':parts.push(round(v.round)+' / 10',t('Штрафы','Penalties'));scores=v.total;break
  case 'poker':parts.push(v.done?t('Итоги','Results'):v.bet?.round?t('Торги · ','Betting · ')+v.bet.round:t('Обмен карт','Card exchange'));break
  case 'war':parts.push(round(v.round+(v.done?0:1))+(v.limit?' / '+v.limit:''));break
  case 'ochko':parts.push(target(v.threshold),!v.done&&t('Набор карт','Drawing cards'));break
  case 'eights':parts.push(t('Особая карта ','Wild card ')+v.wild);break
  case 'draughts':parts.push(t('Сделано ходов · ','Moves played · ')+v.plies);break
  case 'match':case 'cards':parts.push(t('Ход ','Turn ')+v.turns);break
  case 'story':parts.push(t('Сцена ','Scene ')+v.path.length);break
  case 'rpg':parts.push(v.round?round(v.round):t('Сбор отряда','Party setup'));break
  case 'flow':
   if(window.standardMatch(pack)){
    parts.push(t('Счёт серии','Series scores'))
    scores=Object.fromEntries(save.players.map(({id})=>[id,s.seats[id].stats[0]]))
   }else parts.push(round(s.round),t('Шаг ','Step ')+(s.step+1))
 }
 if(s.done)parts.push(t('Завершено','Finished'))
 else if(table?.done)parts.push(t('Итог раунда','Round result'))
 return {progress:parts.filter(Boolean).join(' · '),scores}
}

// Only admitted players get this small lobby summary. Render public journal
// entries as plain text at the host. Never forward a move, vote, note or saved
// object, even if an older game has extra properties in its history.
window.saveRecap=save=>{
 const {players,game,state:s,pack}=save
 const name=id=>players.find(p=>p.id===id)?.name||''
 const node=game==='flow'&&pack.nodes.find(n=>n.id===s.node)
 const table=node?.type==='table'&&s.table
 const kind=table?node.rules:game,v=table||s
 const history=window.TableActivity?.view(save)||[]
 function describe(t){
  const {progress,scores}=window.saveInfo(save,t)
  const lines=[]
  const add=label=>{if(label)lines.push(String(label).slice(0,240))}
  for(const entry of history.slice(-3)){
   if(!entry||entry.only||entry.kind==='start')continue
   const detail=window.TableActivity.text(entry,t,name)
   if(detail)add((name(entry.id)?name(entry.id)+(entry.standIn?t(' · бот',' · bot'):'')+' · ':'')+detail)
  }
  if(kind==='route'&&v.last&&name(v.last.id))add(name(v.last.id)+' · '+t('Клетка ','Space ')+(v.last.from+1)+' → '+(v.last.to+1))
  if(kind==='story'||kind==='flow'&&node?.mode==='vote'){
   add(v.tie?.length?t('Ничья. Ждём решения ведущего.','Tie. Waiting for the host.'):
    (Object.values(s.votes||{}).some(v=>v===null||v===-1)?t('Готовы · ','Ready · '):t('Проголосовали · ','Votes in · '))+Object.keys(s.votes||{}).length+' / '+players.length)
  }
  if(kind==='rpg')add(t('Записей в общем журнале · ','Shared journal entries · ')+v.journal.length)
  const turn=kind==='rpg'?v.order[v.cursor]?.id:['match','cards','draughts'].includes(kind)?players[v.turn]?.id:
   ['route','thousand','marriage','durak','backgammon'].includes(kind)?v.turn:null
  const next=!v.done&&!v.result&&name(turn)?t('Ходит · ','To play · ')+name(turn):''
  const points=players.filter(p=>Number.isFinite(scores?.[p.id])).map(p=>p.name+' '+(game==='route'?'№':'')+scores[p.id])
  return {progress,lines,next,points}
 }
 return {time:save.time,ru:describe(ru=>ru),en:describe((ru,en)=>en)}
}
