'use strict'
// A save is a full host snapshot. Describe it only with public counters and
// fixed stage names. Hands, roles, story text, logs and private stats stay hidden.
window.saveInfo=(save,t)=>{
 const {game,pack,state:s}=save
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
   parts.push(target(v.target),deal(v.number),({
    bid:t('Торги','Bidding'),pickup:t('Прикуп','Talon'),pass:t('Передача карт','Passing cards'),contract:t('Заказ','Contract'),
    play:t('Розыгрыш','Trick play'),result:t('Итоги раздачи','Deal result')
   })[v.phase])
   scores=v.total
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
  case 'poker':parts.push(v.done?t('Вскрытие','Showdown'):t('Обмен карт','Card exchange'));break
  case 'war':parts.push(round(Math.min(v.round+(v.done?0:1),v.limit))+' / '+v.limit);break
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
