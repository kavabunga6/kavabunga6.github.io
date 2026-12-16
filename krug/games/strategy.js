'use strict'
// A move node opens one configurable cycle. Only the authoritative state
// holds sealed decisions. Viewers get their legal actions and a ready list.
;(()=>{
 const phases=['production','choice','auction','trade','shop','claim','build','move']
 const simultaneous=phase=>phase==='auction'||phase==='choice'
 const pending=s=>!!s.strategy?.phase&&s.strategy.phase!=='move'
 const int=(n,l,h)=>Number.isInteger(n)&&n>=l&&n<=h
 const number=n=>typeof n==='string'&&/^(0|[1-9]\d{0,5})$/.test(n)?Number(n):n
 const name=n=>typeof n==='string'&&n.trim().length>0&&n.length<=40
 const record=x=>!!x&&typeof x==='object'&&!Array.isArray(x)
 const fields=(x,keys)=>record(x)&&Object.keys(x).every(k=>keys.includes(k))
 const list=(a,test,max=8)=>Array.isArray(a)&&a.length<=max&&a.every(test)
 const ru=r=>r
 function preset(t=ru,count=1){
   return {
     resources:[{name:t('Монеты','Coins'),start:5,income:2},{name:t('Дерево','Wood'),start:2,income:1},{name:t('Камень','Stone'),start:0,income:0}],
     phases:[...phases],
     pieces:Array.from({length:count},(_,i)=>({name:i?t('Разведчик','Scout')+(i>1?' '+i:''):t('Мастер','Builder'),steps:i?1:0})),
     choices:[{name:t('В лес','Log timber'),get:1,amount:2},{name:t('В карьер','Quarry stone'),get:2,amount:1}],
     auction:{name:t('Груз камня','Stone shipment'),pay:0,cost:1,get:2,amount:3},
     offers:[{name:t('Купить камень','Buy stone'),pay:0,cost:3,get:2,amount:1},{name:t('Продать дерево','Sell wood'),pay:1,cost:2,get:0,amount:3}],
     claim:{pay:0,cost:1},
     buildings:[{name:t('Лесопилка','Sawmill'),pay:1,cost:3,get:1,amount:2},{name:t('Каменоломня','Quarry'),pay:2,cost:2,get:2,amount:1}],
     wins:[{kind:'building',amount:3},{kind:'resource',index:2,amount:10}],winMode:'any'
   }
 }
 function example(t=ru){
   const cells={}
   for(let i=1;i<=25;i++)cells[i]={col:(i-1)%5-2,row:Math.floor((i-1)/5)-2,
     terrain:[1,5,21,25].includes(i)?'start':i===13?'chest':i%4===0?'forest':i%3===0?'mountain':'plain',
     region:i<=10?t('Север','North'):i>15?t('Юг','South'):t('Долина','Valley')}
   cells[13].stop={text:t('Нашли самоцвет','Gem found'),stat:0,delta:1}
   const atlas={mode:'infinite',cells,start:1,starts:[1,25,5,21],pieces:2,
     links:[{from:2,to:3,kind:'road'},{from:6,to:7,kind:'wall'},{from:11,to:12,kind:'river'},{from:4,to:22,kind:'link'}],
     brushes:[{name:t('Самоцвет','Gem'),cell:{terrain:'chest',stop:{...cells[13].stop}}}]}
   const strategy=preset(t,2)
   strategy.wins.push({kind:'stat',index:0,amount:3})
   return {game:'flow',version:1,editorFormat:'board',title:t('Долина мастеров','Valley of Makers'),
     description:t('Постройте три здания, накопите 10 камней или добудьте три самоцвета в центре долины. В начале раунда все выбирают добычу и делают тайные ставки. Затем каждый может обменять ресурсы, занять землю, построить здание и передвинуть фишку.',
     'Build three buildings, collect 10 stone or find three gems in the valley centre. Pick your harvest and bid privately each round. Then trade, claim land, build and move a piece on your turn.'),
     tutorial:[
       {title:t('Три пути к победе','Three ways to win'),
        text:t('Постройте три здания, соберите десять камней или добудьте три самоцвета. Достаточно любой одной цели.\n\nЧтобы получить самоцвет, остановите фишку на сундуке в центре поля. Проход через клетку не засчитывается.',
          'Build three structures, collect ten stone or find three gems. Meet any one goal to win.\n\nTo get a gem, land on the chest at the centre of the board. Passing over it does not count.'),
        tip:t('Откройте «Ресурсы и цели», чтобы сравнить запасы игроков.','Open Resources and goals to compare holdings.')},
       {title:t('Выберите добычу и сделайте ставку','Choose your harvest and bid'),
        text:t('В начале круга все тайно выбирают две единицы дерева или один камень. Затем можно предложить монеты за три камня.\n\nПлатит только победитель торгов. При равной ставке лот получает тот, кто раньше по очереди.',
          'At the start of the round, privately choose two wood or one stone. You can then bid coins for three stone.\n\nOnly the winning bidder pays. Seat order breaks ties.'),
        quiz:{question:t('Вы поставили две монеты, а сосед три. Сколько вы заплатите?','You bid two coins. Another player bid three. How much do you pay?'),
          answers:[t('Две монеты','Two coins'),t('Ничего','Nothing')],correct:1,
          explanation:t('Лот и оплата достаются победителю. Ваши монеты остаются у вас.','Only the winner pays. Your coins stay with you.')}},
       {title:t('Займите землю под постройку','Claim land before building'),
        text:t('В свой ход можно предложить обмен и посетить магазин. Затем заплатите одну монету за клетку под своей фишкой.\n\nПотратьте три единицы дерева на лесопилку. В начале каждого вашего следующего хода она даст ещё две.',
          'On your turn, offer a trade or visit the shop. Then pay one coin to claim a space under your piece.\n\nSpend three wood to build a sawmill. It produces two wood at the start of each of your future turns.'),
        tip:t('Если действие сейчас не нужно, нажмите «Пропустить».','Use Pass to skip an optional action.')},
       {title:t('Выберите фишку и путь','Pick a piece and a route'),
        text:t('Мастер проходит до двух клеток, разведчик до трёх. Нажмите на фишку и выберите доступную клетку.\n\nСтена закрывает путь. Река стоит один дополнительный шаг. Пунктир соединяет отдалённые клетки за один шаг.',
          'The builder moves up to two spaces, the scout up to three. Pick a piece and an available destination.\n\nWalls block movement. A river costs one extra step. A dotted link takes you across the map for one step.')}
     ],
     roles:[{name:t('Житель','Settler'),team:'',secret:'',visibility:'all',count:4}],
     stats:[{name:t('Самоцветы','Gems'),value:0}],items:[],cards:[],deal:0,bots:'high',minPlayers:1,maxPlayers:4,
     board:{kind:'square',w:5,h:5,atlas},strategy,start:'n1',
     nodes:[{id:'n1',type:'move',title:t('Долина мастеров','Valley of Makers'),text:t('Выберите фишку и клетку. Мастер ходит на два шага, разведчик на три. В центре можно найти самоцвет.','Pick a piece and a space. The builder moves two steps, the scout three. The central space gives a gem.'),steps:2,next:'n2',x:40,y:40},
       {id:'n2',type:'turn',title:t('Передать ход','Next turn'),text:'',next:'n1',x:310,y:40}]}
 }
 function error(p,t=ru){
   const c=p.strategy
   if(p.maxPlayers!==undefined&&!int(p.maxPlayers,p.minPlayers??1,12))return t('Проверьте число участников.','Check player count.')
   if(!p.board.atlas||!p.nodes.some(n=>n.type==='move')||p.presentation==='party')
     return t('Для стратегии нужны поле и узел перемещения.','Strategy requires a board and a move node.')
   if(!fields(c,['resources','phases','pieces','offers','buildings','choices','auction','claim','wins','winMode'])||
      !list(c.resources,r=>fields(r,['name','start','income'])&&name(r.name)&&int(r.start,0,999)&&int(r.income,0,99))||!c.resources.length||
      new Set(c.resources.map(r=>r.name.trim().toLowerCase())).size!==c.resources.length)
     return t('Задайте от 1 до 8 разных ресурсов. Старт от 0 до 999, доход от 0 до 99.','Set 1–8 distinct resources. Starting amount 0–999, income 0–99.')
   if(!list(c.phases,f=>phases.includes(f))||new Set(c.phases).size!==c.phases.length||!c.phases.includes('move'))
     return t('Добавьте перемещение. Каждая фаза встречается только один раз.','Include movement and use each phase once.')
   if(c.pieces!==undefined&&!list(c.pieces,r=>fields(r,['name','steps'])&&name(r.name)&&int(r.steps,-5,5),5))
     return t('Укажите имя и поправку к шагам фишки от −5 до +5.','Set a name and a movement bonus from −5 to +5.')
   const ref=i=>int(i,0,c.resources.length-1)
   const payment=r=>ref(r.pay)&&int(r.cost,0,999)
   const prize=r=>name(r.name)&&ref(r.get)&&int(r.amount,1,999)
   const offer=r=>fields(r,['name','pay','cost','get','amount'])&&payment(r)&&prize(r)
   for(const [phase,key] of [['shop','offers'],['build','buildings'],['choice','choices']]){
     if((c[key]!==undefined&&!list(c[key],r=>phase==='choice'?fields(r,['name','get','amount'])&&prize(r):offer(r)))||
       (c.phases.includes(phase)&&!c[key]?.length))
       return t('Проверьте раздел «'+({shop:'Магазин',build:'Строительство',choice:'Одновременный выбор'})[phase]+'». Укажите название, ресурс и количество.','Check names, resources and amounts in '+key+'.')
   }
   if((c.auction!==undefined||c.phases.includes('auction'))&&!offer(c.auction))
     return t('Укажите лот, цену и награду на торгах.','Check the auction lot, starting price and reward.')
   if(c.claim!==undefined&&(!fields(c.claim,['pay','cost'])||!payment(c.claim)))
     return t('Проверьте стоимость занятия территории.','Check the cost of claiming land.')
   if(c.phases.includes('trade')&&c.resources.length<2)
     return t('Для обмена нужно два разных ресурса.','Trading needs two distinct resources.')
   const b=p.board,a=b.atlas,cells=Object.values(a.cells||{}),spaces=cells.filter(x=>!x.blocked)
   const capacity=a.mode==='infinite'?spaces.length:b.w*b.h*(a.levels||1)-(cells.length-spaces.length)
   const sites=capacity-spaces.filter(x=>x.building).length
   if(Array.isArray(c.wins))for(const w of c.wins){
     const spaceLimit=w?.kind==='territory'?capacity:w?.kind==='building'?sites:null
     if(spaceLimit!==null&&Number.isInteger(w.amount)&&w.amount>spaceLimit)
       return t('Для этой цели нужно '+w.amount+' клеток. На поле подходит '+spaceLimit+'.','This goal needs '+w.amount+' spaces. The board has '+spaceLimit+' suitable spaces.')
   }
   if(!c.wins?.length&&!p.nodes.some(n=>n.type==='end'))
     return t('Добавьте условие победы или финал на схеме.','Add a victory goal or an ending to the flow.')
   const validWin=w=>{
     if(!fields(w,['kind','amount','index','region']))return false
     switch(w.kind){
       case 'region':return name(w.region)&&spaces.some(x=>x.region===w.region)&&c.phases.includes('claim')
       case 'goal':return [...spaces,...(p.board.atlas.deck||[])].some(x=>!x.blocked&&x.terrain==='goal')
       case 'stat':return int(w.index,0,p.stats.length-1)&&int(w.amount,1,999)
       case 'resource':return ref(w.index)&&int(w.amount,1,999)
       case 'territory':return c.phases.includes('claim')&&int(w.amount,1,999)
       case 'building':return c.phases.includes('build')&&int(w.amount,1,999)
       default:return false
     }
   }
   if((c.wins!==undefined&&!list(c.wins,validWin))||!['any','all',undefined].includes(c.winMode))
     return t('Проверьте цели победы. Для владений включите захват, для зданий — строительство. На поле должны быть указанные области и финиши.','Check victory targets. Enable claiming for land, building for structures. Refer to existing regions and goals.')
   return ''
 }
 function init(s,p,players){
   const c=p.strategy
   s.strategy={phase:'',index:-1,order:players.map(x=>x.id),submitted:{},once:{},owners:{},buildings:{},
     pieceTypes:c.pieces||[],wallets:Object.fromEntries(players.map(x=>[x.id,c.resources.map(r=>r.start)]))}
 }
 function reached(s,p,id,w){
   const st=s.strategy,me=s.seats[id]
   switch(w.kind){
     case 'resource':return st.wallets[id][w.index]>=w.amount
     case 'stat':return me.stats[w.index]>=w.amount
     case 'territory':return Object.values(st.owners).filter(x=>x===id).length>=w.amount
     case 'building':return Object.values(st.buildings).filter(x=>x.owner===id).length>=w.amount
     case 'goal':return me.pieces.some(i=>Atlas.isGoal(s,p.board,i))
     case 'region':return Object.entries(p.board.atlas.cells).every(([i,x])=>x.blocked||x.region!==w.region||st.owners[i]===id)
   }
 }
 function won(s,p){
   const c=p.strategy,st=s.strategy
   if(!c.wins?.length)return false
   for(const id of st.order){
     const result=c.wins.map(w=>reached(s,p,id,w))
     if(c.winMode==='all'?result.every(Boolean):result.some(Boolean)){
       st.winner=id;st.reason=result.indexOf(true);st.phase='';s.done=true;s.finalRound=s.round
       return true
     }
   }
   return false
 }
 function can(s,id){
   const st=s.strategy
   if(simultaneous(st.phase))return !Object.hasOwn(st.submitted,id)
   return (st.offer?.to??s.turn)===id
 }
 const pay=(wallet,spec)=>{if(spec)wallet[spec.pay]-=spec.cost}
 const give=(wallet,spec)=>{wallet[spec.get]+=spec.amount}
 const has=(wallet,spec)=>!spec||wallet[spec.pay]>=spec.cost
 function options(s,p,id){
   const c=p.strategy,st=s.strategy,w=st.wallets[id],ops=[]
   if(st.offer)return [{op:'accept'},{op:'pass'}]
   const spaces=[...new Set(s.seats[id].pieces)]
   switch(st.phase){
     case 'choice':return c.choices.map((_,index)=>({op:'choice',index}))
     case 'auction':if(has(w,c.auction))ops.push({op:'bid',max:w[c.auction.pay]});break
     case 'shop':c.offers.forEach((r,index)=>{if(has(w,r))ops.push({op:'shop',index})});break
     case 'claim':
       if(has(w,c.claim))for(const cell of spaces)if(!st.owners[cell])ops.push({op:'claim',cell})
       break
     case 'build':
       for(const cell of spaces){
         if(st.buildings[cell]||Atlas.cell(s,p.board,cell)?.building||c.phases.includes('claim')&&st.owners[cell]!==id)continue
         c.buildings.forEach((r,index)=>{if(has(w,r))ops.push({op:'build',index,cell})})
       }
       break
     case 'trade':
       if(st.order.some(other=>other!==id&&st.wallets[other].some((v,i)=>v&&w.some((a,j)=>a&&j!==i))))ops.push({op:'trade'})
       break
     default:return []
   }
   ops.push({op:'pass'})
   return ops
 }
 function advance(s,p){
   const c=p.strategy,st=s.strategy
   st.submitted={}
   if(won(s,p))return
   while(++st.index<c.phases.length){
     st.phase=c.phases[st.index]
     if(st.phase==='production'){
       const w=st.wallets[s.turn]
       c.resources.forEach((r,i)=>w[i]+=r.income)
       for(const b of Object.values(st.buildings))if(b.owner===s.turn)give(w,c.buildings[b.index])
       if(won(s,p))return
       continue
     }
     if(simultaneous(st.phase)){
       if(st.once[st.phase]===s.round)continue
       st.once[st.phase]=s.round
       return
     }
     if(st.phase==='move'||options(s,p,s.turn).some(a=>a.op!=='pass'))return
   }
   st.phase=''
 }
 function begin(s,p){
   s.strategy.index=-1
   advance(s,p)
 }
 function affordable(st,o){
   return st.wallets[o.from][o.give]>=o.amount&&st.wallets[o.to][o.take]>=o.want
 }
 function act(s,p,id,a,skip=false){
   const st=s.strategy,c=p.strategy,w=st.wallets[id],op=a.op
   const index=number(a.index),cell=number(a.cell),bid=number(a.bid)
   if(!skip&&!options(s,p,id).some(x=>x.op===op&&(x.index===undefined||x.index===index)&&(x.cell===undefined||x.cell===cell)))return false
   if(simultaneous(st.phase)){
     if(op==='bid'&&!int(bid,c.auction.cost,w[c.auction.pay]))return false
     st.submitted[id]=op==='pass'?null:op==='bid'?bid:index
     if(st.order.some(k=>!Object.hasOwn(st.submitted,k)))return 'pending'
     if(st.phase==='choice'){
       for(const k of st.order)if(st.submitted[k]!==null)give(st.wallets[k],c.choices[st.submitted[k]])
       st.last={op:'choice'}
     }else{
       let winner=null,highest=-1
       for(const k of st.order)if(st.submitted[k]!=null&&st.submitted[k]>highest){winner=k;highest=st.submitted[k]}
       if(winner){
         const wallet=st.wallets[winner]
         wallet[c.auction.pay]-=highest
         give(wallet,c.auction)
       }
       st.last=winner?{op:'auction',id:winner,bid:highest}:{op:'auction'}
     }
   }else if(st.offer){
     const o=st.offer
     if(op==='accept'){
       if(!affordable(st,o))return false
       const sender=st.wallets[o.from]
       sender[o.give]-=o.amount;w[o.give]+=o.amount
       w[o.take]-=o.want;sender[o.take]+=o.want
     }
     st.last={op:'trade',id,accepted:op==='accept'}
     delete st.offer
   }else if(op==='trade'){
     const give=number(a.give),take=number(a.take),amount=number(a.amount),want=number(a.want)
     const offer={from:id,to:a.to,give,take,amount,want}
     if(!st.order.includes(a.to)||id===a.to||!int(give,0,w.length-1)||!int(take,0,w.length-1)||give===take||
       !int(amount,1,999)||!int(want,1,999)||!affordable(st,offer))return false
     st.offer=offer
     return true
   }else if(op==='shop'){
     const r=c.offers[index];pay(w,r);give(w,r)
   }else if(op==='claim'){
     pay(w,c.claim);st.owners[cell]=id
   }else if(op==='build'){
     const r=c.buildings[index];pay(w,r);st.buildings[cell]={index,owner:id,name:r.name}
   }else if(op!=='pass')return false
   advance(s,p)
   return true
 }
 function view(s,p,id,active){
   const st=s.strategy
   const visible=map=>Object.fromEntries(Object.entries(map).filter(([cell])=>Atlas.visible(s,p.board,id,+cell)))
   return {config:p.strategy,phase:st.phase,wallets:st.wallets,owners:visible(st.owners),buildings:visible(st.buildings),
     actions:active&&pending(s)?options(s,p,id):[],ready:Object.keys(st.submitted),last:st.last,
     ...(st.offer&&[st.offer.to,st.offer.from].includes(id)?{offer:st.offer}:{}),
     ...(st.winner?{winner:st.winner,reason:st.reason}:{})}
 }
 function bot(s,p,id){
   const st=s.strategy,opts=options(s,p,id),pass={op:'pass'}
   let pick=opts[0]
   if(pick.op==='bid')pick={op:'bid',bid:Math.min(pick.max,p.strategy.auction.cost+Math.floor(Math.random()*3))}
   if(pick.op==='choice')pick=opts[Math.floor(Math.random()*opts.length)]
   if(pick.op==='trade'||pick.op==='accept'&&st.offer.amount<st.offer.want)pick=pass
   if(pick.op==='shop'&&p.strategy.phases.includes('claim')&&st.wallets[id][p.strategy.claim?.pay]<(p.strategy.claim?.cost||0)+p.strategy.offers[pick.index].cost)pick=pass
   return {type:'strategy',step:s.step,...pick}
 }
 globalThis.Strategy={phases,simultaneous,pending,preset,example,error,init,begin,can,act,advance,view,bot,won}
})()
