'use strict'
;(()=>{
  let serial=0
  window.thousandArt=()=>{
    const gleams=[[52,74,1],[72,162,.7],[143,22,.86],[197,45,.68],[385,97,1.3],[330,168,.64],[414,46,.7],[438,128,.72],[254,24,.75]]
    const stars=gleams.map(([x,y,k])=>'<path d="M0 -10Q0 -1 8 0Q1 1 0 10Q-1 1 -8 0Q-1 -1 0 -10" fill="#fff6ad" transform="translate('+x+' '+y+') scale('+k+')"/>').join('')
    const rays=Array.from({length:20},(_,i)=>'<path transform="rotate('+18*i+')" d="M0 0L-24-300H24Z"/>').join('')
    return (`<svg class="art" viewBox="0 0 480 224" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <defs>
        <radialGradient id="th-bg"><stop stop-color="#55b5dc"/><stop offset=".58" stop-color="#2855ab"/><stop offset="1" stop-color="#282168"/></radialGradient>
        <linearGradient id="th-sheet" x2=".8" y2="1"><stop stop-color="#fffef3"/><stop offset="1" stop-color="#ffdc94"/></linearGradient>
        <linearGradient id="th-g"><stop stop-color="#c25c28"/><stop offset=".12" stop-color="#f6af2d"/><stop offset=".28" stop-color="#ffe686"/><stop offset=".49" stop-color="#ffb725"/><stop offset=".85" stop-color="#f28a21"/><stop offset="1" stop-color="#b84229"/></linearGradient>
        <linearGradient id="th-red" x2=".2" y2="1"><stop stop-color="#ff7343"/><stop offset="1" stop-color="#b51047"/></linearGradient>
        <path id="th-heart" d="M0 26C-3 21-28 4-28-10C-28-28-7-32 0-17C7-32 28-28 28-10C28 4 3 21 0 26Z"/>
        <path id="th-spade" d="M0-28C-6-20-26-8-26 4C-26 21-8 21-3 11Q-3 20-10 26H10Q3 20 3 11C8 21 26 21 26 4C26-8 6-20 0-28Z"/>
        <g id="th-ace">
          <rect x="-51" y="-63" width="104" height="148" rx="12" fill="#171c5766"/>
          <rect x="-52" y="-69" width="104" height="146" rx="12" fill="#cc8b6a"/>
          <rect x="-52" y="-74" width="104" height="146" rx="12" fill="url(#th-sheet)" stroke="#fffae7" stroke-width="2"/>
          <path d="M-42-43L-35-63L-28-43M-39-50H-31" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/>
        </g>
        <g id="th-handle" fill="none" stroke-linejoin="round">
          <path d="M-52 64H-78Q-77 108-36 116" stroke="#ad4424" stroke-width="13"/>
          <path d="M-52 61H-78Q-77 105-36 113" stroke="#ffb92c" stroke-width="11"/>
          <path d="M-52 57H-79Q-78 93-51 105" stroke="#ffeb90" stroke-width="3"/>
        </g>
      </defs>
      <rect width="480" height="224" fill="url(#th-bg)"/>
      <g transform="translate(240 123)" fill="#84c8ff23">`+rays+`</g>
      <path d="M-20 200Q235-119 504 187M-20 210Q235-109 504 197" fill="none" stroke="#ffe49266" stroke-width="1.7"/>
      <ellipse cx="243" cy="199" rx="136" ry="20" fill="#13134960"/>
      <g transform="translate(152 110) rotate(-23)" color="#272351" fill="#272351">
        <use href="#th-ace"/><use href="#th-spade" transform="translate(-35 -30) scale(.3)"/><use href="#th-spade" transform="translate(-4 7) scale(1.05)"/>
      </g>
      <g transform="translate(328 110) rotate(23)" color="#db2043" fill="url(#th-red)">
        <use href="#th-ace"/><use href="#th-heart" transform="translate(-35 -30) scale(.3)"/><use href="#th-heart" transform="translate(4 7) scale(1.05)"/>
      </g>
      <g transform="translate(240 0)">
        <use href="#th-handle"/><use href="#th-handle" transform="scale(-1 1)"/>
        <path fill="url(#th-g)" d="M-12 117H12Q3 161 39 166V182H-39V166Q-3 161-12 117"/>
        <path d="M-55 44H55Q55 130 0 138Q-55 130-55 44" fill="#b03b29"/>
        <path d="M-55 41H55Q53 129 0 133Q-53 129-55 41" fill="url(#th-g)"/>
        <path d="M-44 53Q-43 97-23 111Q-36 91-35 53" fill="#fff1a7"/>
        <rect x="-59" y="37" width="118" height="14" rx="6" fill="url(#th-g)"/>
        <path d="M-54 39H54M-33 166H33" stroke="#ffef98" stroke-width="4" stroke-linecap="round"/>
        <path d="M-5 60L21 82L0 114L-22 82Z" fill="#a94123" opacity=".6"/>
        <path d="M0 59L20 81L0 110L-20 81Z" fill="url(#th-red)" stroke="#fff499" stroke-width="3"/>
        <path d="M0 63V81H-16Z" fill="#ffb17a"/>
        <rect x="-18" y="133" width="36" height="10" rx="5" fill="url(#th-g)"/>
        <rect x="-53" y="173" width="106" height="29" rx="6" fill="#271746"/>
        <rect x="-43" y="178" width="86" height="17" rx="3" fill="url(#th-g)"/>
        <path d="M-19 187H19" stroke="#9e4722" stroke-width="3" stroke-linecap="round"/>
        <rect x="-62" y="198" width="124" height="8" rx="4" fill="url(#th-g)"/>
      </g>`+stars+'</svg>').replaceAll('th-', 'tm'+(++serial)+'-')
  }

  const ranks=['9','J','Q','K','10','A'],suits=['♣','♦','♠','♥'],values=[0,2,3,4,10,11],bonuses=[60,80,40,100]
  function rules(t,target,{bidStep=5,barrelDeals=3,bolts=0,mustBeat=0,firstMeld=0}={}){
    const goal=target-1,barrel=goal-120
    return [
      t('Цель','Goal'),
      t('Наберите '+goal+' очков. Победителю записывают '+target+'. Играют трое. Каждому раздают по семь карт, ещё три кладут в прикуп.',
        'Reach '+goal+' points to win. A win is recorded as '+target+'. Three players get seven cards each. The remaining three cards form the kitty.'),
      t('Торги','Bidding'),
      t('Первый игрок автоматически ставит 100. В каждой раздаче первым становится следующий по кругу. Повышайте ставку с шагом '+bidStep+' или пасуйте до конца торгов. Без марьяжа можно ставить до 120. Каждая пара короля и дамы одной масти увеличивает предел на свою стоимость.',
        'The opening bid of 100 rotates each deal. Raise in steps of '+bidStep+' or pass for the rest of the auction. The maximum is 120 plus the value of any king and queen pairs of the same suit in your hand.'),
      t('Прикуп и заказ','Kitty and contract'),
      t('После двух пасов победитель торгов открывает прикуп, забирает его и отдаёт каждому сопернику по одной карте втайне от другого. Затем оставляет свою ставку или повышает её. Это заказ. Заказчик ходит первым.',
        'After two players pass, the high bidder reveals the kitty, takes it and gives one card privately to each opponent. They keep or raise their bid to set the contract and lead the first trick.'),
      t('Взятки','Tricks'),
      t('От старшей карты к младшей — A (11), 10 (10), K (4), Q (3), J (2), 9 (0). Отвечайте в масть. Нет масти — кладите козырь. Если нет и его, можно любую карту. Взятку забирает старший козырь, а без козырей — старшая карта первой масти. Победитель ходит снова.',
        'Cards rank A (11), 10 (10), K (4), Q (3), J (2), 9 (0). Follow suit if you can. Otherwise play a trump if you have one, or any card if you don’t. The highest trump wins, or the highest card of the suit led. The winner leads next.')+
        (mustBeat?t(' Если можете перебить старшую карту, вы обязаны это сделать.',' You must beat the winning card if possible.'):t(' Перебивать не обязательно.',' You need not beat the winning card.')),
      t('Марьяжи','Marriages'),
      t('В начале козыря нет. Перед своим заходом можно объявить короля и даму одной масти и сыграть одну из этих карт. Эта масть станет козырем до следующего объявления. Можно сыграть и без объявления.',
        'There is no trump at first. You may announce a king and queen of the same suit before leading either card. That suit becomes trump until another marriage is announced. You can also play without announcing.')+
        (firstMeld?t(' Марьяж можно объявить уже первым ходом.',' You may announce on the first lead.'):t(' Перед объявлением нужно взять хотя бы одну взятку.',' Win at least one trick before announcing.')),
      t('Счёт','Scoring'),
      t('Если заказчик набрал обещанные очки без округления, ему прибавляют заказ, иначе вычитают его. Соперникам засчитывают набранные очки с округлением до ближайших пяти.',
        'The bidder adds the contract value for making the bid and loses it otherwise. The actual points are checked without rounding. Opponents score their points rounded to the nearest five.'),
      t('Бочка и болты','Barrel and bolts'),
      (barrelDeals?t('При результате от '+barrel+' до '+(goal-1)+' счёт фиксируется на '+barrel+'. Нужно выполнить заказ от 120 за '+barrelDeals+(barrelDeals===3?' раздачи.':' раздач.')+' Провал своего заказа сразу снимает с бочки с потерей суммы заказа. Если время вышло, снимают 120. Можно перескочить бочку и сразу набрать '+goal+'.',
        'A total from '+barrel+' to '+(goal-1)+' stays at '+barrel+'. You have '+barrelDeals+' deals to make a contract of at least 120. Failing your own contract immediately costs its value and takes you off the barrel. If time runs out you lose 120. Reaching '+goal+' directly skips the barrel.'):t('Играем без бочки.','No barrel rule.'))+
        (bolts?t(' Если соперник заказчика не взял ни одной взятки за раздачу, он получает болт. За каждые три болта снимают 120 очков.',' A defender who takes no tricks receives a bolt. Every three bolts cost 120 points.'):t(' За отсутствие взяток штрафа нет.',' There is no penalty for taking no tricks.'))
    ]
  }

  window.Thousand.render=function(v,ui){
    const {id,t,esc:e,icon,players,data}=ui
    const hints=ui.hints!==false,reject=ui.reject||(()=>'disabled'),step=v.rules?.bidStep??5
    const name=k=>e(players.find(p=>p.id===k)?.name||'')
    const you=k=>k===id?t('Вы','You'):name(k)
    const mine=!v.done&&v.turn===id
    const bid=v.phase==='bid',pickup=v.phase==='pickup',give=v.phase==='pass',order=v.phase==='contract',play=v.phase==='play'
    const result=v.phase==='result'
    const lead=play&&!v.trick.length
    const suitNames=t(['трефы','бубны','пики','червы'],['clubs','diamonds','spades','hearts'])
    const signed=n=>n>0?'+'+n:String(n)
    const button=(a,label,primary=false,error='')=>'<button type="button" class="btn'+(primary&&hints?' primary':'')+'" '+
      (error?reject(error):data(a))+'>'+label+'</button>'
    const suitMark=k=>'<span class="ts-suit'+(k%2?' red':'')+'" aria-label="'+suitNames[k]+'">'+suits[k]+'</span>'
    const pair=k=>suitMark(k)+' +'+bonuses[k]
    const badCard=c=>{
      if(v.pending!=null)return t('После объявления сыграйте короля или даму этой масти.','Lead the king or queen you just announced.')
      const first=v.trick[0]?.card
      if(v.rules?.mustBeat&&v.legal.some(x=>Math.floor(x/6)===Math.floor(c/6)))return t('Нужно перебить старшую карту.','You must beat the winning card.')
      return v.hand.some(c=>Math.floor(c/6)===Math.floor(first/6))?
        t('Нужно ответить в масть.','You must follow suit.'):t('Если нет масти, нужно сыграть козырь.','You must play a trump when you cannot follow suit.')
    }
    function card(c,owned=false){
      const k=Math.floor(c/6),r=c%6
      const choosing=owned&&mine&&(give||play)
      const allowed=choosing&&(give||v.legal.includes(c))
      const clickable=choosing&&(allowed||!hints)
      const tag=clickable?'button':'span'
      const attr=clickable?' type="button" data-tcard="'+c+'" '+(allowed?data({kind:give?'give':'play',card:c}):reject(badCard(c))):''
      const picked=owned&&give&&mine&&v.talon.includes(c)
      const color=(picked?' ts-picked':'')+(k%2?' red':'')+(choosing&&hints?(allowed?' cl-play':' cl-blocked'):'')
      const title=ranks[r]+' '+suitNames[k]+' · '+t('Очки','Points')+' '+values[r]+(picked?t(' · Из прикупа',' · From the kitty'):'')
      return '<'+tag+attr+' class="cl-card'+color+'" aria-label="'+title+'">'+
        (window.PlaySurface?.face(ranks[r],k)||ranks[r]+suits[k])+'</'+tag+'>'
    }
    const role=bid?t('Торгуется','Bidding'):pickup?t('Берёт прикуп','Taking kitty'):give?t('Передаёт','Passing'):order?t('Заказывает','Deciding'):
      lead?t('Ходит','Leading'):t('Отвечает','Responding')
    const seats=players.map(({id:k})=>{
      const detail=result?'':k===v.turn?role:(bid||pickup)&&v.passed.includes(k)?t('Пас','Passed'):
        bid&&v.bidder===k?String(v.bid):give&&v.recipient===k?t('Получает','Receiving'):''
      return {id:k,count:v.counts[k],detail,badge:!!detail}
    })
    let status=mine?(bid?t('Ваша ставка','Your bid'):give?t('Выберите карту для передачи','Choose a card to pass'):
      order?t('Ваш заказ','Set your contract'):lead?t('Ваш ход','Your lead'):t('Ваш ответ','Your reply')):role+' · '+name(v.turn)
    if(pickup&&mine)status=v.first===id&&v.bid===100?
      t('Стартовая ставка 100 сделана автоматически. Оба соперника спасовали.','Your opening bid of 100 was automatic. Both opponents passed.'):
      t('Оба соперника спасовали. Прикуп ваш.','Both opponents passed. The kitty is yours.')
    let actions='',extra=''
    if(mine&&(bid||order)){
      const kind=bid?'bid':'contract',min=v.bid+(bid?step:0),max=hints?v.maxBid:400
      const choose=(value,label)=>button({kind,value},label||value,true,value>v.maxBid?
        t('С этими картами можно поставить не больше ','Your maximum bid is ')+v.maxBid+'.':'')
      if(min<=max)actions+=choose(min,(bid?t('Ставлю ','Bid '):t('Заказ ','Play for '))+min)
      if(min<max){
        const higher=[]
        for(let i=min+step;i<=max;i+=step)higher.push(choose(i))
        actions+='<details class="ts-more"><summary class="btn">'+t('Выше','Raise')+'</summary><div class="ts-picks">'+higher.join('')+'</div></details>'
      }
      if(bid)actions+=button({kind:'pass'},t('Пас','Pass'))
    }
    if(play&&mine&&lead&&v.pending==null&&(v.tricks[id]||v.rules?.firstMeld)){
      const declare=k=>button({kind:'meld',suit:k},(hints&&v.pairs.length===1?t('Объявить ','Declare '):'')+pair(k),true,
        v.pairs.includes(k)?'':t('Нужны король и дама этой масти.','You need the king and queen of this suit.'))
      if(hints&&v.pairs.length){
        if(v.pairs.length>1)status=t('Ваш ход · Марьяж','Your lead · Marriage')
        actions=v.pairs.map(declare).join('')
      }
      if(!hints)extra='<details class="panel"><summary>'+icon('crown')+t('Объявить марьяж','Announce a marriage')+
        '</summary><div class="cl-rows">'+suits.map((_,k)=>declare(k)).join('')+'</div></details>'
    }
    if(result){
      status=v.result.made?t('Заказ выполнен','Contract made'):t('Заказ не выполнен','Contract missed')
      if(mine)actions=button({kind:'next'},t('Следующая сдача','Next deal'),true)
    }

    const total=t('Итого','Total'),deal=t('Сдача ','Deal ')+v.number
    const caption=bid?t('Торги','Bidding'):pickup?t('Торги выиграны','Auction won'):give?t('Прикуп взят','Kitty taken'):order?t('Заказ','Contract'):deal
    const contract=play||result?v.contract:v.bid
    const bidder=v.declarer||v.bidder
    const call='<span class="ts-call"><span>'+((give||pickup)&&mine?t('Ставка','Bid'):you(bidder))+'</span><b>'+contract+'</b></span>'
    const trump=v.trump==null?t('Без козыря','No trump'):t('Козырь ','Trump ')+suitMark(v.trump)
    const meta=(v.target===501?'<span class="ts-target">'+t('До 501','To 501')+'</span>':'')+
      '<span>'+caption+'</span>'+call+(play?'<span class="ts-trump">'+trump+'</span>':'')
    const row=cards=>'<div class="ts-tablecards">'+cards.join('')+'</div>'
    const pile='<span class="cl-card cl-back" aria-hidden="true">'+icon('cards')+'</span>'
    const played=trick=>trick.map(p=>'<div class="ts-played">'+card(p.card)+'<span>'+you(p.id)+'</span></div>')
    const scores='<table class="ts-score"><thead><tr><th>'+t('Игрок','Player')+'</th><th>'+t('Взятки','Tricks')+'</th><th>'+
      t('Очки','Points')+'</th>'+(result?'<th>'+t('Запись','Change')+'</th>':'')+'<th>'+total+'</th></tr></thead><tbody>'+
      players.map(({id:k})=>{
        const flags=[]
        if(v.barrel[k])flags.push(t('Бочка · ','Barrel · ')+v.barrel[k])
        if(v.rules?.bolts&&v.bolts?.[k])flags.push(t('Болты · ','Bolts · ')+v.bolts[k]+'/'+v.rules.bolts)
        if(v.melds[k].length)flags.push(v.melds[k].map(a=>suits[a]+' +'+bonuses[a]).join(' '))
        return '<tr'+(k===id?' class="ts-self"':'')+'><th scope="row"><span>'+name(k)+'</span>'+
          (flags.length?'<small>'+flags.join(' · ')+'</small>':'')+'</th><td>'+v.tricks[k]+'</td><td>'+v.score[k]+'</td>'+
          (result?'<td>'+signed(v.result.delta[k])+'</td>':'')+'<td><b>'+v.total[k]+'</b></td></tr>'
      }).join('')+'</tbody></table>'
    let lane='',note=''
    if(bid){
      lane=row([pile,pile,pile])
      note=id===v.first&&v.bid===100?t('Ваша стартовая ставка 100 выставлена автоматически','Your opening bid of 100 was automatic'):t('Прикуп','Kitty')
    }else if(pickup){
      lane=row(v.talon.map(c=>card(c)))
      note=mine?'<div class="ts-take">'+button({kind:'pickup'},t('Забрать прикуп','Take kitty'),true)+'</div>':
        t('Забирает прикуп · ','Taking the kitty · ')+you(v.declarer)
    }else if(give){
      if(mine){
        const recipient=players.find(p=>p.id===v.recipient)
        const step=v.hand.length===10?1:2
        lane='<div class="ts-give"><span class="ts-give-step">'+step+' / 2</span>'+
          '<div class="ts-who">'+(window.PlaySurface?.avatar?.(recipient)||'')+
          '<span><small>'+t('Карту получает','Receiving a card')+'</small><bdi>'+name(v.recipient)+'</bdi></span></div></div>'
      }else{
        // Public information from the auction, never the card privately passed.
        lane='<div class="ts-history"><small>'+t('В прикупе были','Original kitty')+'</small><div>'+
          v.talon.map(c=>'<b>'+ranks[c%6]+suitMark(Math.floor(c/6))+'</b>').join('')+'</div></div>'
        note=t('Карту получает ','Receiving · ')+you(v.recipient)
      }
    }else if(order){
      lane='<div class="ts-contract">'+icon('crown')+t('Торги выиграны','Bidding complete')+'</div>'
      note=mine&&hints?t('Оставьте ставку или повысьте её.','Keep your bid or raise it.'):''
    }else if(play){
      const last=!v.trick.length&&v.last&&v.pending==null
      const trick=last?v.last.cards:v.trick
      const cards=played(trick)
      while(cards.length<3)cards.push('<div class="ts-played"><span class="ts-slot" aria-hidden="true">'+icon('cards')+'</span></div>')
      lane=row(cards)
      const meld=v.pending??trick[0]?.meld??(last?v.last.meld:null)
      if(last)note=t('Взятка · ','Last trick · ')+you(v.last.winner)+' +'+v.last.points
      if(meld!=null)note+=(note?' · ':'')+t('Марьяж ','Marriage ')+suits[meld]+' +'+bonuses[meld]
      if(mine&&hints&&v.pending!=null)status+=t(' · Король или дама ',' · King or queen ')+suits[v.pending]
    }else lane=scores
    const center='<div class="cl-center ts-center">'+lane+(note?'<div class="cl-note">'+note+'</div>':'')+'</div>'
    const table=ui.table?ui.table({seats,turn:result?null:v.turn,meta,center}):'<div class="cl-mat">'+meta+center+'</div>'
    const hand=!result&&v.hand.length?'<div class="cl-pocket"><h3>'+icon('cards')+t('Мои карты','My hand')+
      (give&&mine?'<span class="ts-legend">'+t('Из прикупа','From the kitty')+'</span>':'')+
      (play?t(' · Очки ',' · Points ')+v.score[id]+(v.declarer===id?' / '+v.contract:''):'')+'</h3><div class="cl-hand">'+
      v.hand.map(c=>card(c,true)).join('')+'</div></div>':''
    const help=rules(t,v.target,v.rules)
    return '<section class="cl-game ts-game"><div class="cl-head"><strong role="status">'+status+'</strong>'+
      (actions?'<div class="ts-actions">'+actions+'</div>':'')+'</div>'+table+hand+extra+
      (result?'':'<div class="ts-ledger">'+scores+'</div>')+
      '<details class="panel ts-help" data-draft="thousand-rules"><summary>'+icon('book')+t('Правила и подсчёт очков','Rules and scoring')+
      '</summary>'+help.map((line,i)=>(i%2?'<p>'+line+'</p>':'<h4>'+line+'</h4>')+
       (i===9?'<div class="ts-bonuses">'+suits.map((_,k)=>'<span>'+pair(k)+'</span>').join('')+'</div>':'')).join('')+'</details></section>'
  }
})()
