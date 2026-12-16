'use strict'
;(()=>{
  const phases=t=>({
    production:t('Доход','Income'),choice:t('Тайный выбор','Secret choice'),
    auction:t('Аукцион','Auction'),trade:t('Обмен','Trade'),shop:t('Магазин','Shop'),
    claim:t('Занятие клеток','Claim spaces'),build:t('Строительство','Construction'),move:t('Перемещение','Movement')
  })
  const tasks=t=>({
    resource:t('Накопить ресурс','Collect a resource'),territory:t('Занять клетки','Claim spaces'),
    building:t('Построить здания','Build structures'),region:t('Занять всю область','Claim a region'),
    goal:t('Дойти до финиша','Reach the finish'),stat:t('Поднять характеристику','Raise a stat')
  })
  const group=html=>'<div class="sg-fields">'+html+'</div>'
  const field=(label,control)=>'<label class="field"><span>'+label+'</span>'+control+'</label>'
  const options=(e,values,current)=>Object.entries(values).map(([v,name])=>'<option value="'+e(v)+'"'+(String(current)===v?' selected':'')+'>'+e(name)+'</option>').join('')
  const entries=list=>Object.fromEntries(list.map(({name},i)=>[i,name]))
  const paid={shop:'offers',build:'buildings',choice:'choices'}
  const pieces=p=>Array.from({length:p.board?.atlas?.pieces||1},(_,i)=>p.strategy.pieces?.[i])

  window.createStrategyEditor=function({root,t,esc:e,icon,show,pack,before,save,refresh}){
    let active='resources',removing=false
    const config=()=>pack().strategy
    const $=q=>root.querySelector('.sg-editor '+q)
    const button=(k,label,i='',style='',attrs='')=>'<button type="button" class="btn '+style+'" data-sg="'+e(k)+'" '+attrs+'>'+(i?icon(i):'')+e(label)+'</button>'
    const tool=(k,label,i,off=false)=>button(k,'',i,'sg-icon','aria-label="'+e(label)+'" title="'+e(label)+'"'+(off?' disabled':''))
    const number=(k,title,n,min=0,max=999)=>field(title,'<input type="number" required data-sgf="'+k+'" min="'+min+'" max="'+max+'" value="'+e(n)+'">')
    const name=(k,v)=>field(t('Название','Name'),'<input type="text" required maxlength="40" data-sgf="'+k+'.name" value="'+e(v)+'">')
    const select=(k,title,current,choices)=>field(title,'<select data-sgf="'+k+'">'+options(e,choices,current)+'</select>')
    const hint=s=>'<p class="sg-note">'+e(s)+'</p>'
    const titleMap=()=>({resources:t('Ресурсы','Resources'),pieces:t('Фишки','Pieces'),wins:t('Победа','Victory'),...phases(t)})
    const unit=i=>({name:t('Фишка ','Piece ')+(i+1),steps:0})
    const regions=()=>[...new Set(Object.values(pack().board?.atlas?.cells||{}).filter(c=>!c.blocked).map(c=>c.region).filter(Boolean))]
    function template(key,i){
      const defaultGet=config().resources.length>1?1:0
      const title={resources:t('Ресурс','Resource'),offers:t('Товар','Item'),choices:t('Вариант','Option'),buildings:t('Здание','Building'),auction:t('Лот','Lot')}[key]+' '+(i+1)
      if(key==='resources')return {name:title,start:0,income:1}
      if(key==='wins')return {kind:'resource',index:0,amount:10}
      if(key==='claim')return {pay:0,cost:0}
      if(key==='choices')return {name:title,get:i%config().resources.length,amount:i+1}
      return {name:title,pay:0,cost:1,get:defaultGet,amount:1}
    }
    function navigation(s){
      const labels=titleMap(),ph=phases(t)
      const link=(key,prefix='')=>button('show:'+key,prefix+labels[key],'','sg-link','aria-pressed="'+(active===key)+'"')
      const rest=Object.fromEntries(Object.entries(ph).filter(([k])=>!s.phases.includes(k)))
      const lines=s.phases.map((k,i)=>'<div class="sg-stage">'+link(k,(i+1)+'. ')+
        tool('up:'+k,t('Выше','Move up')+' · '+ph[k],'back',i===0)+
        tool('down:'+k,t('Ниже','Move down')+' · '+ph[k],'back',i===s.phases.length-1)+'</div>').join('')
      return '<div class="sg-rail panel"><div class="sg-tabs">'+link('resources')+link('pieces')+link('wins')+'</div>'+
        '<h3>'+t('Порядок хода','Turn order')+'</h3><div class="sg-order">'+lines+'</div>'+
        (Object.keys(rest).length?'<div class="sg-add"><select data-sg-phase aria-label="'+t('Новая фаза','New phase')+'">'+options(e,rest)+'</select>'+
          tool('phase',t('Добавить фазу','Add phase'),'plus')+'</div>':'')+
        '<div class="sg-off">'+(removing?hint(t('Удалить все настройки стратегии? Поле и схема сохранятся.','Delete strategy settings? The board and flow will be kept.'))+
          '<div class="sg-actions">'+button('cancel',t('Отмена','Cancel'))+button('remove',t('Удалить','Delete'),'trash','sg-danger')+'</div>':
          button('disable',t('Убрать стратегию','Remove strategy'),'trash','sg-danger'))+'</div></div>'
    }
    function editWin(k,w,res){
      const labels=tasks(t),areas=regions(),stats=entries(pack().stats||[])
      if(!areas.length&&w.kind!=='region')delete labels.region
      if(!Object.keys(stats).length&&w.kind!=='stat')delete labels.stat
      let extra='',message=''
      if(w.kind==='resource')extra=select(k+'.index',t('Ресурс','Resource'),w.index,res)
      if(w.kind==='region'){
        if(!areas.includes(w.region))message=t('Укажите эту область на поле или выберите другую.','Mark this region on the board or choose another.')
        const choices=Object.fromEntries([w.region,...areas].filter(Boolean).map(a=>[a,a]))
        extra=select(k+'.region',t('Область','Region'),w.region,choices)
      }
      if(w.kind==='stat'){
        extra=select(k+'.index',t('Характеристика','Stat'),w.index,stats)
        if(!Object.hasOwn(stats,w.index))message=t('Выберите существующую характеристику.','Select an existing stat.')
      }
      if(w.kind==='goal'){
        const a=pack().board.atlas||{}
        if(![...Object.values(a.cells||{}),...(a.deck||[])].some(c=>!c.blocked&&c.terrain==='goal'))
          message=t('Добавьте финиш на поле.','Place a finish on the board.')
      }
      if(w.kind!=='goal'&&w.kind!=='region')extra+=number(k+'.amount',t('Не меньше','At least'),w.amount,1)
      if(['region','territory'].includes(w.kind)&&!config().phases.includes('claim'))message=t('Добавьте фазу «Занятие клеток».','Add the Claim spaces phase.')
      if(w.kind==='building'&&!config().phases.includes('build'))message=t('Добавьте фазу «Строительство».','Add the Construction phase.')
      return group(select(k+'.kind',t('Цель','Objective'),w.kind,labels)+extra)+(message?hint(message):'')
    }
    function editItem(type,k,x){
      const res=entries(config().resources)
      if(type==='wins')return editWin(k,x,res)
      if(type==='resources')return group(name(k,x.name)+number(k+'.start',t('В начале игры','Starting balance'),x.start)+
        number(k+'.income',t('Доход за ход','Income per turn'),x.income,0,99))
      if(type==='pieces')return group(name(k,x.name)+number(k+'.steps',t('Поправка к шагам','Step modifier'),x.steps,-5,5))
      const price=type==='choices'?'':select(k+'.pay',t('Чем платить','Pay with'),x.pay,res)+
        number(k+'.cost',type==='auction'?t('Начальная ставка','Minimum bid'):t('Цена','Price'),x.cost)
      const reward=type==='claim'?'':select(k+'.get',type==='buildings'?t('Производит','Produces'):t('Что получить','Receive'),x.get,res)+
        number(k+'.amount',t('Сколько','Amount'),x.amount,1)
      return (type==='claim'?'':name(k,x.name))+group(price+reward)
    }
    function collection(type){
      const s=config(),list=type==='pieces'?pieces(pack()).map((x,i)=>x||unit(i)):s[type]||[]
      const [label,add]={
        resources:[t('Ресурс','Resource'),t('Добавить ресурс','Add resource')],
        pieces:[t('Фишка','Piece')],offers:[t('Товар','Item'),t('Добавить товар','Add item')],
        choices:[t('Вариант','Option'),t('Добавить вариант','Add option')],
        buildings:[t('Здание','Building'),t('Добавить здание','Add structure')],
        wins:[t('Условие','Condition'),t('Добавить условие','Add condition')]
      }[type]
      return list.map((x,i)=>{
        const id=type+'.'+i,line=label+' '+(i+1)
        const remove=type==='pieces'||(type!=='wins'&&list.length===1)?'':
          tool('delete:'+type+':'+i,t('Удалить','Delete')+' · '+line,'trash')
        return '<section class="sg-item"><div class="sg-head"><strong>'+line+'</strong>'+remove+'</div>'+editItem(type,id,x)+'</section>'
      }).join('')+(add&&list.length<8?button('add:'+type,add,'plus'):'')
    }
    function details(s){
      const explanation={
        resources:t('Стартовый запас получает каждый. Чтобы прибавлять доход за ход, добавьте фазу «Доход».','Everyone starts with these balances. Add the Income phase to pay out earnings each turn.'),
        pieces:t('Измените дальность хода каждой фишки. Количество фишек задаётся на вкладке «Поле».','Adjust how far each piece moves. Set the number of pieces on the Board tab.'),
        wins:t('Победа наступает сразу, как только игрок выполнит условия. Финалы на схеме тоже действуют.','Meeting the conditions wins the game immediately. The endings in your flow still apply.'),
        production:t('Игрок получает доход от ресурсов и своих построек.','The player collects income from resources and their buildings.'),
        move:t('Фишка движется по правилам узла «Перемещение» на схеме. Эта фаза обязательна.','Pieces follow the Move node in the flow. This phase is required.'),
        choice:t('Раз за круг все одновременно выбирают награду. Свой выбор игроки делают втайне.','Once per round, all players select their rewards in secret.'),
        auction:t('Раз за круг каждый может сделать одну тайную ставку. При равной ставке лот получает тот, кто раньше по очереди.','Once per round, each player can bid in secret. Turn order breaks ties.'),
        trade:t('Игрок предлагает обмен двух разных ресурсов одному сопернику. Тот принимает предложение или отказывается.','The player offers to trade two different resources with another player, who can accept or decline.'),
        shop:t('За ход можно купить один товар.','A player can buy one item per turn.'),
        claim:t('Игрок может занять свободную клетку под своей фишкой. При цене 0 это бесплатно.','A player can claim a free space beneath their piece. A price of 0 makes this free.'),
        build:t('На клетке можно поставить одно здание. Оно приносит ресурс в фазе «Доход».','One structure fits on a space. It produces a resource in the Income phase.')
      }
      let body=''
      if(active==='wins'){
        body=group(select('winMode',t('Для победы выполнить','To win, satisfy'),s.winMode||'any',{any:t('Любое условие','Any condition'),all:t('Все условия','All conditions')}))
        if(!regions().length)body+=hint(t('Для победы за область сначала назовите её на поле.','Name a region on the board to add a regional objective.'))
      }
      if(active==='trade'&&s.resources.length<2)body+=hint(t('Для обмена нужно два разных ресурса.','Trading needs at least two resources.'))+button('show:resources',t('К ресурсам','Edit resources'),'arrow')
      if(active==='build'&&!s.phases.includes('production'))body+=hint(t('Доход пока выключен.','Income is currently off.'))
      if(['resources','pieces','wins'].includes(active))body+=collection(active)
      else if(paid[active])body+=collection(paid[active])
      else if(active==='auction'||active==='claim')body+=editItem(active,active,s[active]||template(active,0))
      else if(active==='production'||active==='move'){
        const target=active==='production'?'resources':'pieces'
        body+='<div class="sg-wallet">'+(active==='production'?s.resources:pieces(pack()).map((x,i)=>x||unit(i))).map(x=>{
          const n=x.income??x.steps
          return '<span>'+e(x.name)+' <b>'+(n>0?'+':'')+e(n)+'</b></span>'
        }).join('')+'</div>'+button('show:'+target,titleMap()[target],'edit')
      }
      const remove=s.phases.includes(active)&&active!=='move'?button('omit',t('Убрать фазу','Remove phase'),'minus','sg-danger'):''
      return '<div class="sg-pane panel"><div class="sg-head"><h2 tabindex="-1">'+titleMap()[active]+'</h2>'+remove+'</div>'+hint(explanation[active])+body+'</div>'
    }
    function render(){
      const s=config()
      if(!s){
        removing=false
        active='resources'
        return '<section class="sg-editor"><div class="panel sg-start"><h2>'+t('Стратегия','Strategy')+'</h2>'+
          hint(t('Добавьте ресурсы, обмен и строительство. Задайте порядок хода и условия победы на своём поле.','Add resources, trading and construction. Set the turn order and victory conditions for your board.'))+
          button('enable',t('Добавить стратегию','Add strategy'),'plus','primary')+'</div></section>'
      }
      if(!['resources','pieces','wins',...s.phases].includes(active))active='resources'
      const move=pack().nodes?.some(n=>n.type==='move')
      return '<section class="sg-editor">'+(!move?hint(t('Добавьте узел «Перемещение» на схему, чтобы запустить эти фазы.','Add a Move node to the flow to run these phases.')):'')+
        '<div class="sg-grid">'+navigation(s)+details(s)+'</div></section>'
    }
    function repaint(){root.querySelector('.sg-editor').outerHTML=render()}
    function addPhase(s,k){
      s.phases.push(k)
      if(paid[k]&&!s[paid[k]]?.length)s[paid[k]]=Array.from({length:k==='choice'?2:1},(_,i)=>template(paid[k],i))
      if(k==='auction'||k==='claim')s[k]??=template(k,0)
      active=k
    }
    function eraseResource(s,i,replace){
      if(s.resources.length===2&&s.phases.includes('trade')){
        show(t('Для обмена нужны два ресурса. Сначала уберите фазу «Обмен».','Trading needs two resources. Remove the Trade phase first.'))
        return false
      }
      const refs=[]
      for(const row of [...(s.offers||[]),...(s.buildings||[]),...(s.choices||[]),s.auction,s.claim]){
        if(!row)continue
        for(const key of ['pay','get'])if(row[key]!=null)refs.push([row,key])
      }
      for(const win of s.wins||[])if(win.kind==='resource')refs.push([win,'index'])
      if(replace==null&&refs.some(([row,key])=>row[key]===i)){
        const alternatives=entries(s.resources)
        delete alternatives[i]
        $('.sg-replace')?.remove()
        $('[data-sg="delete:resources:'+i+'"]').closest('.sg-item').insertAdjacentHTML('beforeend',
          '<div class="sg-replace">'+field(t('Чем заменить этот ресурс в правилах?','Replace this resource in rules with'),
            '<select data-sg-replacement>'+options(e,alternatives)+'</select>')+
          '<div class="sg-actions">'+button('cancel',t('Отмена','Cancel'))+button('replace:resources:'+i,t('Заменить и удалить','Replace and delete'),'trash','sg-danger')+'</div></div>')
        $('[data-sg-replacement]').focus()
        return false
      }
      before()
      for(const [row,key] of refs){
        if(row[key]===i)row[key]=replace
        if(row[key]>i)row[key]--
      }
      return true
    }
    root.addEventListener('click',ev=>{
      const b=ev.target.closest('.sg-editor [data-sg]')
      if(!b||b.disabled)return
      const [op,key,n]=b.dataset.sg.split(':'),s=config()
      removing=op==='disable'
      if(op==='cancel'&&b.closest('.sg-replace')){
        const undo=b.closest('.sg-item').querySelector('[data-sg^="delete:"]')
        b.closest('.sg-replace').remove()
        undo?.focus({preventScroll:true})
        return
      }
      if(op==='disable'||op==='cancel'||op==='show'){
        if(op==='show')active=key
        repaint()
        if(op==='show')$('.sg-pane h2')?.focus()
        else $('[data-sg="'+(removing?'cancel':'disable')+'"]')?.focus({preventScroll:true})
        return
      }
      if(op==='delete'||op==='replace'){
        if(key==='resources'){if(!eraseResource(s,+n,op==='replace'?Number($('[data-sg-replacement]').value):null))return}
        else before()
        s[key].splice(+n,1)
      }else{
        before()
        if(op==='enable'){
          pack().board.atlas??={mode:'grid',cells:{}}
          pack().strategy=Strategy.preset(t,pack().board.atlas.pieces||1)
        }
        if(op==='remove'){delete pack().strategy;delete pack().maxPlayers}
        if(op==='phase')addPhase(s,$('[data-sg-phase]').value)
        if(op==='omit'){
          s.phases.splice(s.phases.indexOf(active),1)
          // Keep the author's settings so re-enabling a phase does not reset them.
          active='resources'
        }
        if(op==='up'||op==='down'){
          const i=s.phases.indexOf(key)
          s.phases.splice(i+(op==='up'?-1:1),0,...s.phases.splice(i,1))
        }
        if(op==='add'){
          const rows=s[key]??=[]
          rows.push(template(key,rows.length))
        }
      }
      refresh()
      if(op==='up'||op==='down')($('[data-sg="'+op+':'+key+'"]:enabled')||$('[data-sg="show:'+key+'"]'))?.focus({preventScroll:true})
      else if(op==='add')$('.sg-item:last-of-type [data-sgf]')?.focus()
      else if(op==='phase')$('.sg-pane h2')?.focus()
    })
    function update(input,final){
      const path=input.dataset.sgf
      const s=config(),keys=path.split('.'),key=keys.pop()
      const val=input.value.trim()
      if(!input.validity.valid||!val){
        if(final){
          show(t('Проверьте значение. Изменение не сохранено.','Check this value. The edit was not saved.'))
          repaint()
        }
        return
      }
      const num=input.type==='number'||['index','pay','get'].includes(key)
      const next=num?Number(val):val
      let row=keys.reduce((obj,k)=>obj?.[k],s)
      if(row?.[key]===next)return
      before('strategy:'+path)
      if(keys[0]==='pieces'){
        s.pieces=pieces(pack()).map((x,i)=>x||unit(i))
        row=s.pieces[keys[1]]
      }
      if(!row&&keys[0]==='claim')row=s.claim=template('claim',0)
      if(key==='kind'){
        const w=s.wins[keys[1]]={kind:next}
        if(next==='resource'||next==='stat')w.index=0
        if(next==='region')w.region=regions()[0]
        if(next!=='goal'&&next!=='region')w.amount=1
        refresh()
      }else{
        row[key]=next
        save()
      }
    }
    root.addEventListener('input',ev=>{if(ev.target.matches('.sg-editor input[data-sgf]'))update(ev.target,false)})
    root.addEventListener('change',ev=>{if(ev.target.matches('.sg-editor [data-sgf]'))update(ev.target,true)})
    return {render}
  }


  // Filter the exchange as the player changes partner and payment. The host
  // independently validates the offer against both balances.
  function balanceTrade(form){
    const {to,give,take,amount,want}=form.elements
    const wallet=JSON.parse(to.selectedOptions[0].dataset.sgBalance)
    const update=(field,qty,available)=>{
      for(const row of field.options)row.disabled=!available(+row.value)
      if(!field.selectedOptions[0]||field.selectedOptions[0].disabled)field.value=Array.from(field.options).find(row=>!row.disabled).value
      qty.max=Math.min(999,available(+field.value))
      if(qty.valueAsNumber>+qty.max)qty.value=qty.max
    }
    const mine=JSON.parse(form.dataset.sgBalance)
    update(give,amount,i=>wallet.some((n,j)=>i!==j&&n>0)?mine[i]:0)
    update(take,want,i=>i===+give.value?0:wallet[i])
  }
  if(typeof document!=='undefined')document.addEventListener('change',ev=>{
    if(ev.target.matches('.sg-trade select'))balanceTrade(ev.target.form)
  })
  function exchange(v,u,action){
    const {esc:e,t,id,players}=u
    const {wallets,config}=v.strategy,own=wallets[id]
    const offers=(w,i)=>own[i]>0&&w.some((n,j)=>n>0&&i!==j)
    const partners=players.filter(p=>p.id!==id&&wallets[p.id]&&own.some((n,i)=>offers(wallets[p.id],i)))
    if(!partners.length)return ''
    const other=wallets[partners[0].id],give=own.findIndex((n,i)=>offers(other,i)),take=other.findIndex((n,i)=>n&&i!==give)
    const who='<select name="to">'+partners.map(p=>'<option value="'+e(p.id)+'" data-sg-balance="'+e(JSON.stringify(wallets[p.id]))+'">'+e(p.name)+'</option>').join('')+'</select>'
    function pair(key,label,n,index,max,available){
      const what='<select name="'+key+'">'+config.resources.map((r,i)=>'<option value="'+i+'"'+(i===index?' selected':'')+(available(i)?'':' disabled')+'>'+e(r.name)+'</option>').join('')+'</select>'
      const how='<input name="'+n+'" required type="number" step="1" min="1" max="'+Math.min(999,max)+'" value="1" inputmode="numeric">'
      return group(field(label,what)+field(t('Количество','Amount'),how))
    }
    return '<form class="sg-trade" autocomplete="off" data-sg-balance="'+e(JSON.stringify(own))+'" '+action+'>'+
      field(t('Кому предложить','Trade with'),who)+
      pair('give',t('Отдаю','I give'),'amount',give,own[give],i=>offers(other,i))+
      pair('take',t('Хочу получить','I receive'),'want',take,other[take],i=>i!==give&&other[i]>0)+
      '<button class="btn primary" type="submit">'+t('Предложить обмен','Offer trade')+'</button></form>'
  }

  function result(v,t,e){
    const {winner,config:c,wallets,reason}=v.strategy
    const goals=c.winMode==='all'?c.wins:[c.wins[reason]]
    return goals.map(w=>{
      switch(w.kind){
        case 'resource':return e(c.resources[w.index].name)+' · '+e(wallets[winner][w.index])+t(' из ',' of ')+e(w.amount)
        case 'stat':return e(v.stats[w.index])+' ≥ '+e(w.amount)
        case 'building':return t('Построено зданий','Structures built')+' · '+e(w.amount)
        case 'territory':return t('Занято клеток','Spaces claimed')+' · '+e(w.amount)
        case 'region':return t('Занята вся область «','Entire region claimed “')+e(w.region)+t('»','”')
        case 'goal':return t('Фишка на финише','Reached the finish')
      }
    }).join('<br>')
  }
  window.StrategyUI={phases,result,render(v,u){
    const st=v.strategy
    if(!st)return ''
    const {id,t,esc:e,data,players,icon}=u
    const {config:c,phase,offer,last,winner}=st
    const board=v.board?.atlas
    const me=st.wallets[id]
    const name=pid=>e(players.find(p=>p.id===pid)?.name)
    const res=i=>e(c.resources[i]?.name)
    const qty=(i,n)=>res(i)+' × '+e(n)
    const place=i=>t('Клетка ','Space ')+e(i)+(board?.cells?.[i]?.region?' · '+e(board.cells[i].region):'')
    const cost=row=>row?.cost?qty(row.pay,row.cost):t('Бесплатно','Free')
    const loot=row=>qty(row.get,row.amount)
    const action=a=>data({step:v.step,type:'strategy',...a})
    const note=html=>'<p class="sg-note">'+html+'</p>'
    const button=(a,label,info='',style='')=>'<button type="button" class="btn '+style+'" '+action(a)+'><span>'+label+'</span>'+
      (info?'<span class="sg-sub">'+info+'</span>':'')+'</button>'
    const wallet=w=>'<div class="sg-wallet">'+w.map((n,i)=>'<span>'+res(i)+' <b>'+e(n)+'</b></span>').join('')+'</div>'
    const choices=st.actions||[],canAct=!v.done&&!v.paused&&v.can!==false
    const acts=canAct?choices:[]
    const active=phase&&phase!=='move'&&!winner
    const parallel=phase==='choice'||phase==='auction'
    function task(w){
      if(w.kind==='resource')return qty(w.index,w.amount)
      if(w.kind==='stat')return e(v.stats?.[w.index])+' × '+e(w.amount)
      if(w.kind==='region')return t('Занять область «','Claim region “')+e(w.region)+t('»','”')
      if(w.kind==='building'||w.kind==='territory'){
        const n=w.amount,form=n%100>=11&&n%100<=14?2:n%10===1?0:n%10>=2&&n%10<=4?1:2
        return (w.kind==='building'?t('Построить ','Build '):t('Занять ','Claim '))+e(n)+' '+
          (w.kind==='building'?t(['здание','здания','зданий'][form],n===1?'structure':'structures'):
            t(['клетку','клетки','клеток'][form],n===1?'space':'spaces'))
      }
      return tasks(t)[w.kind]+(w.amount?' × '+e(w.amount):'')
    }
    function overview(){
      const entries=players.filter(p=>st.wallets[p.id]).map(p=>{
        const cells=Object.keys(st.owners).filter(i=>st.owners[i]===p.id)
        const built=Object.entries(st.buildings).filter(([,b])=>b.owner===p.id)
        const lands=cells.length?note(t('Клетки','Spaces')+' · '+cells.map(e).join(', ')):''
        const buildings=built.length?note(built.map(([i,b])=>e(b.name)+' №'+e(i)).join(' · ')):''
        return '<div class="sg-person"><strong>'+name(p.id)+(p.id===id&&!u.shared?t(' · вы',' · you'):'')+'</strong>'+wallet(st.wallets[p.id])+lands+buildings+'</div>'
      }).join('')
      const goals=c.wins?.length?'<div class="sg-goals"><strong>'+
        (c.winMode==='all'?t('Для победы нужны все условия','Meet all goals to win'):t('Для победы достаточно одной цели','Meet any goal to win'))+
        '</strong><ul>'+c.wins.map(w=>'<li>'+task(w)+'</li>').join('')+'</ul></div>':''
      const win=winner?'<div class="sg-win">'+icon('crown')+'<strong>'+name(winner)+'</strong><span>'+
        result(v,t,e)+'</span></div>':''
      return win+'<details class="sg-overview" data-draft="strategy-overview"'+(winner?' open':'')+'><summary>'+
        icon('users')+t('Ресурсы и цели','Resources and goals')+'</summary><div class="sg-summary">'+goals+entries+'</div></details>'
    }
    function feedback(){
      if(last?.op==='auction'){
        if(!last.id)return note(t('Лот остался без ставок.','No bids for this lot.'))
        return note(name(last.id)+t(' получает лот «',' wins “')+e(c.auction.name)+
          t('». Ставка — ','”. Winning bid — ')+qty(c.auction.pay,last.bid)+'.')
      }
      if(last?.op==='trade')return note(last.accepted?t('Обмен состоялся.','Trade completed.'):t('Предложение обмена отклонено.','Trade declined.'))
      return ''
    }
    function command(a){
      const {op,index,cell}=a
      if(op==='choice'){
        const r=c.choices[index]
        return button(a,e(r.name),loot(r))
      }
      if(op==='shop'){
        const r=c.offers[index]
        return button(a,e(r.name),cost(r)+' → '+loot(r))
      }
      if(op==='build'){
        const r=c.buildings[index]
        return button(a,e(r.name)+' · '+place(cell),cost(r)+(c.phases.includes('production')?' → '+loot(r)+t(' за ход',' per turn'):''))
      }
      if(op==='claim')return button(a,place(cell),cost(c.claim))
      if(op==='trade')return exchange(v,u,action(a))
      if(op==='accept')return button(a,t('Принять обмен','Accept trade'),'','primary')
      if(op==='bid'){
        const lot=c.auction
        return '<form class="sg-bid" autocomplete="off" '+action(a)+'>'+field(t('Ставка','Bid')+' · '+res(lot.pay)+' ('+
          e(lot.cost)+'–'+e(a.max)+')','<input required type="number" name="bid" min="'+e(lot.cost)+'" max="'+e(a.max)+'" value="'+e(lot.cost)+
          '" step="1" inputmode="numeric" data-draft="sg-bid-'+e(id)+'-'+e(v.step)+'">')+
          '<button class="btn primary" type="submit">'+t('Сделать ставку','Place bid')+'</button></form>'
      }
      return ''
    }
    function controls(){
      const pass=acts.find(a=>a.op==='pass')
      const actions=acts.filter(a=>a.op!=='pass')
      let info=''
      if(phase==='auction'){
        const lot=c.auction
        info='<strong>'+e(lot.name)+' · '+loot(lot)+'</strong>'+note(t('Ставки скрыты. При равенстве решает порядок хода.','Bids are sealed. Turn order breaks ties.'))
        if(pass&&!actions.length)info+=note(t('Не хватает на минимальную ставку.','You cannot afford the minimum bid.'))
      }
      if(phase==='choice')info=note(t('Выберите одну награду. Все получат ресурсы после последнего ответа.','Choose one reward. Everyone receives resources after the last choice.'))
      if(offer){
        const receiving=offer.to===id
        const give=qty(offer.give,offer.amount),take=qty(offer.take,offer.want)
        info='<strong>'+(receiving?name(offer.from)+t(' предлагает обмен',' offers a trade'):name(offer.to)+t(' рассматривает обмен',' is reviewing the offer'))+'</strong>'+
          note(t('Отдаёте ','You give ')+(receiving?take:give)+t('. Получаете ','. You get ')+(receiving?give:take)+'.')
      }
      if(phase==='claim')info=note(t('Займите одну клетку под своей фишкой.','Claim one space under a piece of yours.'))
      if(phase==='build')info=note(t('Выберите здание и клетку для него.','Choose a structure and where to build it.'))
      if(phase==='shop')info=note(t('Можно купить один товар.','Buy one item.'))
      const actor=players.find(p=>p.id===(offer?.to??v.turn))
      const progress=parallel?'<span class="tag">'+t('Готовы','Ready')+' '+e(st.ready.length)+' / '+Object.keys(st.wallets).length+'</span>':
        actor?'<span class="sg-actor turn-current" aria-current="true">'+(u.avatar?.(actor)||'')+'<bdi>'+name(actor.id)+'</bdi></span>':''
      const buttons=actions.length?'<div class="sg-options">'+actions.map(command).join('')+'</div>':''
      const skip=pass?button(pass,offer?t('Отклонить обмен','Decline trade'):t('Пропустить','Pass'),'','sg-pass'):''
      if(!acts.length)info=parallel&&st.ready.includes(id)?note(t('Ваш ответ принят. Ждём остальных.','Your answer is in. Waiting for the others.')):
        offer?info+note(t('Ждём ответа на обмен.','Waiting for a response.')):''
      return '<div class="sg-head"><h3>'+phases(t)[phase]+'</h3>'+progress+'</div>'+info+buttons+skip
    }
    return '<section class="sg-play'+(active?' sg-current':' panel')+'">'+
      (!winner&&me?wallet(me):'')+(active?controls():'')+(!winner?feedback():'')+overview()+'</section>'
  }}
})()
