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
  function rules(t,target,{bidStep=5,barrelDeals=3,bolts=0,writeOff,reset555,mustBeat=0,firstMeld=0,aceMeld=1,bidCap=0,redeal=0,golden=0}={}){
    const goal=target-1,barrel=goal-120
    return [
      t('Цель','Goal'),
      t('Наберите '+goal+' очков. '+(target===501?'В короткой партии победителю записывают 501. ':'')+'Играют трое. Каждому раздают по семь карт, ещё три кладут в прикуп.',
        'Reach '+goal+' points to win. '+(target===501?'A short game win is recorded as 501. ':'')+'Three players get seven cards each. The remaining three cards form the kitty.'),
      t('Торги','Bidding'),
      t('Первый игрок автоматически ставит 100. В каждой раздаче первым становится следующий по кругу. Повышайте ставку с шагом '+bidStep+' или пасуйте до конца торгов.',
        'The opening bid of 100 rotates each deal. Raise in steps of '+bidStep+' or pass for the rest of the auction.')+
        (bidCap===2?t(' Потолок ставки — 120 плюс стоимость марьяжей на руках.',' The bid limit is 120 plus your marriages.'):
         bidCap?t(' Без марьяжа ставка не может превышать 120.',' You need a marriage to bid above 120.'):t(' Можно торговаться без ограничений.',' There is no bid limit.'))+
        (bidCap&&aceMeld?t(' Четыре туза считаются марьяжем.',' Four aces count as a marriage.'):'')+
        t(' Ограничение не касается заказа после прикупа.',' The limit does not apply to the final contract.'),
      t('Прикуп и заказ','Kitty and contract'),
      t('После двух пасов победитель торгов забирает прикуп и отдаёт каждому сопернику по одной карте втайне от другого. Затем оставляет свою ставку или повышает её. Это заказ. Заказчик ходит первым. При ставке 100 и на золотом кону прикуп видит только заказчик. Если в торгах ставку подняли выше 100, прикуп показывают всем.',
        'After two players pass, the high bidder takes the kitty and gives one card privately to each opponent. They keep or raise their bid to set the contract and lead the first trick. Only the declarer sees the kitty at 100 or in a golden round. A raise above 100 during bidding reveals it to everyone.'),
      t('Взятки','Tricks'),
      t('От старшей карты к младшей — A (11), 10 (10), K (4), Q (3), J (2), 9 (0). Отвечайте в масть. Нет масти — кладите козырь. Если нет и его, можно любую карту. Взятку забирает старший козырь, а без козырей — старшая карта первой масти. Победитель ходит снова.',
        'Cards rank A (11), 10 (10), K (4), Q (3), J (2), 9 (0). Follow suit if you can. Otherwise play a trump if you have one, or any card if you don’t. The highest trump wins, or the highest card of the suit led. The winner leads next.')+
        (mustBeat?t(' Если можете перебить старшую карту, вы обязаны это сделать.',' You must beat the winning card if possible.'):t(' Перебивать не обязательно.',' You need not beat the winning card.')),
      t('Оставшиеся взятки','Remaining tricks'),
      t('Если вы ходите первым и гарантированно берёте все оставшиеся взятки, можно забрать их одной кнопкой. Если в руке есть марьяж, сначала решите, объявлять ли его.','When you lead and can take every remaining trick for certain, you can claim them in one move. Play out any marriage decisions first.'),
      t('Марьяжи','Marriages'),
      t('Король и дама одной масти дают бонус при объявлении. Пики ♠ +40, трефы ♣ +60, бубны ♦ +80, червы ♥ +100. Например, с бубновым марьяжем для заказа 120 нужно ещё 40 очков. ',
        'Declare a same-suit king and queen for a bonus. Spades ♠ +40, clubs ♣ +60, diamonds ♦ +80, hearts ♥ +100. For example, a diamond marriage leaves 40 more points to make a contract of 120. ')+
      t('В начале козыря нет. Начиная взятку с королём и дамой одной масти на руке, нажмите «Объявить марьяж». Зайдите с короля или дамы. Масть определяется по сыгранной карте. Вы получите очки за марьяж, а выбранная масть станет козырем. Без объявления козырь не меняется.',
        'There is no trump at first. When leading with a king and queen of one suit in hand, choose “Declare marriage”, then lead its king or queen. The card determines the suit. You earn the marriage points and that suit becomes trump. Playing without declaring leaves trump unchanged.')+
        (aceMeld?t(' С четырьмя тузами нажмите ту же кнопку и зайдите с любого туза. Вы получите 200 очков. Козырь останется прежним.',' With all four aces in hand, press the same button and lead any ace to score 200 points without changing trump.'):'')+
        t(' Включите «Автомарьяж» в меню, чтобы объявлять подходящий марьяж сразу при выборе карты.','Turn on Auto-declare in the menu to declare a valid marriage when you play the card.')+
        (firstMeld?t(' Марьяж можно объявить уже первым ходом.',' You may declare on the first lead.'):t(' Перед объявлением нужно взять хотя бы одну взятку.',' Win at least one trick before declaring.')),
      t('Счёт','Scoring'),
      t('Если заказчик набрал обещанные очки без округления, ему прибавляют заказ, иначе вычитают его. Соперникам засчитывают набранные очки с округлением до ближайших пяти.',
        'The bidder adds the contract value for making the bid and loses it otherwise. The actual points are checked without rounding. Opponents score their points rounded to the nearest five.')+
        (writeOff?t(' До первого хода можно выбрать «Роспись». Заказчик теряет сумму заказа, каждый соперник получает половину. Болты не начисляются.','Choose Write-off before the first lead to lose the contract amount. Opponents receive half each. No bolts are issued.'):'')+
        (reset555?t(' Самосвал обнуляет счёт, если после раздачи он равен ровно 555 или −555.','An exact total of 555 or −555 at the end of a deal resets your score to zero.'):''),
      t('Бочка и болты','Barrel and bolts'),
      (barrelDeals?t('При результате от '+barrel+' до '+(goal-1)+' счёт фиксируется на '+barrel+'. Нужно выполнить заказ от 120 за '+barrelDeals+(barrelDeals===3?' раздачи.':' раздач.')+' Провал своего заказа сразу снимает с бочки с потерей суммы заказа. Если время вышло, снимают 120. Можно перескочить бочку и сразу набрать '+goal+'.',
        'A total from '+barrel+' to '+(goal-1)+' stays at '+barrel+'. You have '+barrelDeals+' deals to make a contract of at least 120. Failing your own contract immediately costs its value and takes you off the barrel. If time runs out you lose 120. Reaching '+goal+' directly skips the barrel.'):t('Играем без бочки.','No barrel rule.'))+
        (barrelDeals&&writeOff!==undefined?t(' На бочке одно место. Если его занимает другой игрок, прежний теряет 120 очков.','Only one player can hold the barrel. A new entrant displaces the previous holder at a cost of 120 points.'):'')+
        (bolts?(writeOff===undefined?t(' Соперник заказчика без взяток получает болт.',' A defender with no tricks gets a bolt.'):t(' Каждый игрок без взяток получает болт, в том числе заказчик.',' Anyone taking no tricks receives a bolt, including the declarer.'))+t(' За каждые три болта снимают 120 очков.',' Every three bolts cost 120 points.'):t(' За отсутствие взяток штрафа нет.',' There is no penalty for taking no tricks.')),
      ...(redeal?[t('Пересдача','Redeal'),t('При первом решении можно пересдать руку дешевле 13 очков, с тремя девятками или четырьмя валетами. До взятия прикупа можно пересдать прикуп дешевле 5 очков, с двумя девятками или тремя валетами. Счёт и очередь сохраняются.','On your first decision, redeal a hand worth under 13, with three nines or four jacks. Before pickup you may redeal a kitty worth under 5, with two nines or three jacks. Scores and opening seat stay the same.')]:[]),
      ...(golden?[t('Золотой кон','Golden round'),t('В первых трёх раздачах каждый по очереди играет на 120 без торгов и росписи. Очки, штрафы и болты удваиваются. Если все три заказа сорваны, счёт и болты обнуляются.','In the first three deals each player takes a turn at 120 without bidding or write-offs. Scores, penalties and bolts count double. If all three contracts fail, scores and bolts reset.')]:[])
    ]
  }

  // Keep the result on the felt. A symbol and a progress arc carry the outcome even without colour.
  function outcome(v,t,icon,esc){
    const {made,writeOff}=v.result,score=v.score[v.declarer],target=v.contract
    const style=writeOff?'written':made?'made':'missed'
    const label=writeOff?t('Роспись','Write-off'):made?t('Заказ выполнен','Contract made'):t('Заказ не выполнен','Contract missed')
    const ratio=writeOff?100:Math.min(100,100*score/target)
    const points=esc(String(writeOff?'−'+target:score))
    const goal=writeOff?label:t('из ','of ')+esc(String(target))
    const leaf='<path d="M47 103Q21 84 34 49M43 99Q29 88 34 73Q44 82 43 99M33 84Q20 78 19 65Q30 69 33 84M30 69Q20 60 24 48Q32 57 30 69M34 53Q32 40 44 31Q45 44 34 53M32 68Q34 54 44 50Q42 63 32 68M43 98Q28 100 19 87Q34 87 43 98Z"/>'
    const decor=made?'<g fill="#ffda8b" stroke="#ffda8b" stroke-width=".8">'+leaf+'<g transform="translate(220 0) scale(-1 1)">'+leaf+'</g>'+
      '<path d="M55 15l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM166 10l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"/>'+
      '<circle cx="23" cy="33" r="2"/><circle cx="200" cy="37" r="2"/></g>':''
    return '<div class="ts-outcome ts-'+style+'" role="img" aria-label="'+label+' · '+points+' '+goal+'">'+
      '<svg viewBox="0 0 220 140" aria-hidden="true">'+decor+
      '<circle cx="110" cy="64" r="59" stroke="#fffffb40" fill="#062f30b3" stroke-width="5"/>'+
      '<circle cx="110" cy="64" r="59" stroke="currentColor" fill="none" stroke-width="5" pathLength="100" stroke-dasharray="'+ratio+' 100" transform="rotate(-90 110 64)"/>'+
      '<circle cx="110" cy="64" r="51" stroke="#fff6d84a" fill="none" stroke-dasharray="2 4"/></svg>'+
      '<div aria-hidden="true"><b style="--digits:'+Math.max(3,points.length)+'">'+points+'</b><span style="--length:'+Math.max(6,goal.length)+'">'+goal+'</span></div>'+
      '<i aria-hidden="true">'+icon(writeOff?'edit':made?'check':'close')+'</i></div>'
  }

  window.Thousand.rulesText=rules
  // This is a worked example against the winning bid, never a suggested order.
  // Only cards from the acting player's hand may identify a possible marriage.
  function contractExample(v,t,e){
    const price=k=>k==='aces'?200:bonuses[k]
    const [meld]=Thousand.pairs(v.hand,v.rules||{}).sort((a,b)=>price(b)-price(a))
    const bonus=meld==null?25:price(meld)
    const cards=meld==='aces'?t('Четыре туза','Four aces'):meld==null?'A + 10 + K':'K'+suits[meld]+' Q'+suits[meld]
    const caption=meld==null?t('Пример взятки','Sample trick'):v.rules?.firstMeld?
      t('Если объявить марьяж','If you declare a marriage'):t('Марьяж после взятки','Marriage after winning a trick')
    const remaining=v.bid-bonus
    const goal=remaining>0?t('До '+v.bid+' ещё '+remaining+' во взятках',remaining+' more in tricks to reach '+v.bid):
      t('Бонус покроет ставку '+v.bid,'The bonus covers the bid of '+v.bid)
    return '<div class="ts-example"><span>'+caption+'</span><strong><b>'+cards+'</b> '+(meld==null?'= ':'+')+bonus+
      '</strong><span>'+e(goal)+'</span></div>'
  }
  function explainScore(v,k,t,number,signed){
    const r=v.result,base=Thousand.dealCredit(v,k,r),score=v.score[k],own=v.declarer===k
    const reasons=[]
    if(r.writeOff){
      reasons.push(own?t('Роспись, списан заказ ','Write-off, contract deducted ')+signed(base):
        t('Половина заказа ','Half the contract ')+number(v.contract)+' ÷ 2 = '+number(base))
    }else if(own){
      reasons.push(r.made?t('Начислен заказ ','Contract credited ')+signed(base):
        t('Не хватило '+number(v.contract-score)+', списан весь заказ ','Short by '+number(v.contract-score)+', full contract deducted ')+signed(base))
    }else if(score!==base)reasons.push(t('Округление до кратного 5 · ','Rounded to nearest five · ')+number(score)+' → '+number(base))
    else if(!r.bolt?.includes(k))reasons.push(v.tricks[k]?t('Без округления ','No rounding needed ')+signed(base):t('Нет взяток','No tricks'))
    const penalty=r.penalty?.includes(k)
    if(penalty)reasons.push(t('Третий болт −120','Third bolt −120'))
    else if(r.bolt?.includes(k))reasons.push(t('Без взяток, получен болт','No tricks, bolt recorded'))
    if(v.golden)reasons.push(t('Золотой кон ×2','Golden round ×2'))
    if(r.goldenReset)reasons.push(t('Три неудачи, общий сброс','Three misses, all scores reset'))
    else if(r.reset555?.includes(k))reasons.push(t('Самосвал, счёт обнулён','Score reset at ±555'))
    else if(r.delta[k]!==(base-(penalty?120:0))*(v.golden?2:1)){
      if(v.winners?.includes(k))reasons.push(t('Достигнута цель','Target reached'))
      else if(v.barrel[k])reasons.push(t('Бочка, счёт зафиксирован','Score held on the barrel'))
      else if(v.rules?.barrelDeals&&r.delta[k]<0)reasons.push(t('Потеря бочки','Off the barrel'))
    }
    return reasons.join(' · ')
  }
  window.Thousand.render=function(v,ui){
    if(v.done)v={...v,...Thousand.displayScores(v)}
    const {id,t,esc:e,icon,players,data}=ui
    const hints=ui.hints!==false,reject=ui.reject||(()=>'disabled'),step=v.rules?.bidStep??5
    const name=k=>e(players.find(p=>p.id===k)?.name||'')
    const you=k=>k===id?t('Вы','You'):name(k)
    const ready=v.phase==='ready'
    if((ready||v.phase==='result')&&ui.hostId)v={...v,turn:ui.hostId}
    const mine=!v.done&&v.turn===id
    const bid=v.phase==='bid',pickup=v.phase==='pickup',give=v.phase==='pass',order=v.phase==='contract',play=v.phase==='play'
    const result=v.phase==='result'
    const lead=play&&!v.trick.length
    // Arming a declaration stays local. Only the chosen card and intent go to the host.
    const marker='meld-'+ui.rev
    const declaring=mine&&lead&&v.pairs.length>0&&ui.local?.tsDeclare===marker
    const suitNames=t(['трефы','бубны','пики','червы'],['clubs','diamonds','spades','hearts'])
    const number=n=>String(n).replace('.',t(',','.')).replace('-','−')
    const signed=n=>(n>0?'+':'')+number(n)
    const button=(a,label,primary=false,error='')=>'<button type="button" class="btn'+(primary?' primary ts-key':'')+'" '+
      (error?reject(error):data(a))+'>'+label+'</button>'
    const suitMark=k=>'<span class="ts-suit'+(k%2?' red':'')+'" aria-label="'+suitNames[k]+'">'+suits[k]+'</span>'
    const aces=v.rules?.aceMeld!==0
    const aceName=t('Тузовый марьяж','Ace marriage')
    const pair=k=>k==='aces'?t('Четыре туза','Four aces')+' +200':suitMark(k)+' +'+bonuses[k]
    const bonusName=k=>k==='aces'?aceName+' +200':suits[k]+' +'+bonuses[k]
    const badCard=c=>{
      if(declaring)return t('Для марьяжа зайдите с карты из пары или с одного из четырёх тузов.','Lead a card from a marriage or one of four aces.')
      if(v.pending==='aces')return t('После тузового марьяжа зайдите с любого туза.','Lead an ace after declaring four aces.')
      if(v.pending!=null)return t('После объявления сыграйте короля или даму этой масти.','Lead the king or queen you just announced.')
      const first=v.trick[0]?.card
      if(v.rules?.mustBeat&&v.legal.some(x=>Math.floor(x/6)===Math.floor(c/6)))return t('Нужно перебить старшую карту.','You must beat the winning card.')
      return v.hand.some(c=>Math.floor(c/6)===Math.floor(first/6))?
        t('Нужно ответить в масть. Сыграйте ','Follow suit. Play ')+suitNames[Math.floor(first/6)]+'.':
        t('Нет масти. Сыграйте козырь ','Play a trump, ')+suits[v.trump]+'.'
    }
    const incoming=Number.isInteger(v.received)&&v.hand.includes(v.received)?v.received:null
    const receipt=incoming==null?'':t('Получено ','Received ')+ranks[incoming%6]+suits[Math.floor(incoming/6)]
    function card(c,owned=false){
      const k=Math.floor(c/6),r=c%6
      const choosing=owned&&mine&&(give||play)
      const allowed=choosing&&(give||v.legal.includes(c)&&(!declaring||v.pairs.some(k=>Thousand.inPair(c,k))))
      const clickable=choosing
      const tag=clickable?'button':'span'
      const attr=clickable?' type="button" data-tcard="'+c+'" '+(allowed?data({kind:give?'give':'play',card:c,...(declaring?{declare:true}:{})}):reject(badCard(c))):''
      const picked=owned&&give&&mine&&v.talon.includes(c)
      const got=owned&&incoming===c
      const color=(got?' ts-received':'')+(picked?' ts-picked':'')+(k%2?' red':'')+(choosing&&hints?(allowed?' cl-play':' cl-blocked'):'')
      const title=(got?receipt+' · ':'')+ranks[r]+' '+suitNames[k]+' · '+t('Очки','Points')+' '+values[r]+(picked?t(' · Из прикупа',' · From the kitty'):'')
      return '<'+tag+attr+(got?' data-from="'+e(v.declarer)+'"':'')+' class="cl-card'+color+'" aria-label="'+title+'">'+
        (window.PlaySurface?.face(ranks[r],k)||ranks[r]+suits[k])+'</'+tag+'>'
    }
    const contract=play||result?v.contract:v.bid
    const bidder=v.declarer||v.bidder
    const seats=players.map(({id:k})=>{
      if(result){
        const delta=v.result.delta[k],change=e(signed(delta)),total=e(number(v.total[k]))
        const direction=delta>0?'gain':delta<0?'loss':'even'
        const detail='<span class="ts-change ts-'+direction+'" aria-label="'+t('За раздачу ','Change ')+change+t(', итого ',', total ')+total+'">'+
          '<b>'+change+'</b>'+icon('arrow')+'<strong>'+total+'</strong></span>'
        return {id:k,detail}
      }
      const call=!ready&&bidder===k
      const detail=call?'<span class="ts-call"><span>'+(play?t('Заказ','Contract'):t('Ставка','Bid'))+
        '</span><b>'+e(number(contract))+'</b></span>':(bid||pickup)&&v.passed.includes(k)?t('Пас','Passed'):
        give&&v.recipient===k?t('Получает','Receiving'):''
      return {id:k,count:v.counts[k],detail:detail||'<span class="ts-seat-rest">'+t('Очки ','Points ')+e(number(v.score[k]))+'</span>',badge:!!detail&&!call}
    })
    let status=mine&&give?t('Выберите карту для передачи','Choose a card to pass'):''
    if(ready&&mine)status=t('Посмотрите карты и начните торги','Check your hand and start bidding')
    if(pickup&&mine)status=v.first===id&&v.bid===100?
      t('Ставка 100 — автоматически. Оба соперника спасовали.','Automatic bid of 100. Both opponents passed.'):
      t('Оба соперника спасовали. Прикуп ваш.','Both opponents passed. The kitty is yours.')
    if(v.golden&&(ready||pickup))status=t('Золотой кон · заказ 120, очки ×2','Golden round · 120 contract, points ×2')
    let actions=''
    if(mine&&(bid||order)){
      const kind=bid?'bid':'contract',min=v.bid+(bid?step:0)
      const adjust=dir=>'<button type="button" class="btn" data-ts-step="'+dir+'" aria-label="'+
        (dir>0?t('Увеличить на ','Increase by '):t('Уменьшить на ','Decrease by '))+step+'">'+icon(dir>0?'plus':'minus')+'</button>'
      const label=bid?t('Ставка','Bid'):t('Заказ','Contract')
      const cap=bid&&Number.isInteger(v.maxBid)?v.maxBid:null
      if(cap==null||min<=cap)actions='<form class="ts-amount" '+data({kind})+'>'+adjust(-1)+
        '<input type="number" inputmode="numeric" name="value" required autocomplete="off" '+(cap==null?'':'max="'+cap+'" ')+'min="'+min+'" step="'+step+'" value="'+min+
        '" data-draft="ts-'+kind+'-'+v.number+'-'+min+'" aria-label="'+label+t(', минимум ',', minimum ')+min+t(', шаг ',', step ')+step+'">'+
        adjust(1)+'<button type="submit" class="btn primary ts-key">'+(bid?t('Ставлю','Bid'):t('Заказать','Confirm'))+'</button></form>'
      if(bid)actions+=button({kind:'pass'},t('Пас','Pass'),!actions)
    }
    if(mine&&lead&&v.pending==null&&v.pairs.length){
      const attrs='data-local="tsDeclare" data-value="'+(declaring?'':marker)+'"'
      if(declaring)status=v.pairs.length===1&&v.pairs[0]==='aces'?t('Зайдите с туза','Lead an ace'):
        v.pairs.includes('aces')?t('Пара или туз','Pair or ace'):t('Король или дама','King or queen')
      const label=declaring?t('Отменить','Cancel'):t('Объявить марьяж','Declare marriage')
      actions=ui.autoMeld&&!declaring?ui.autoMeldField(true):
        '<button type="button" class="btn ts-declare'+(!declaring?' primary ts-key':'')+'" data-ts-meld aria-pressed="'+declaring+'" '+attrs+'>'+
        icon(declaring?'close':'crown')+label+'</button>'
    }
    if(play&&mine&&v.claim){
      status=v.claim===1?t('Взятка ваша','Your trick'):t('Все взятки ваши','All tricks are yours')
      actions=button({kind:'claim'},icon('cards')+t('Забрать · ','Take · ')+v.claim,true)
    }
    if(result&&mine)actions=button({kind:'next'},t('Следующая сдача','Next deal')+icon('arrow'),true)

    const total=t('Итого','Total'),deal=t('Раздача ','Deal ')+v.number
    const caption=v.golden?t('Золотой кон ×2','Golden round ×2'):bid?t('Торги','Bidding'):pickup?t('Торги выиграны','Auction won'):give?t('Прикуп взят','Kitty taken'):order?t('Заказ','Contract'):deal
    const ownContract=result&&v.declarer===id
    const call=ownContract?'<span class="ts-call">'+icon('crown')+'<span>'+t('Ваш заказ','Your contract')+'</span></span>':''
    const trump=v.trump==null?t('Без козыря','No trump'):t('Козырь ','Trump ')+suitMark(v.trump)
    const meta='<span class="ts-phase">'+caption+'</span>'+call+
      (play?'<span class="ts-trump'+(v.trump==null?' ts-no-trump':'')+'">'+trump+'</span>':
       v.target===501?'<span class="ts-target">'+t('До 501','To 501')+'</span>':'')
    const row=cards=>'<div class="ts-tablecards">'+cards.join('')+'</div>'
    const pile='<span class="cl-card cl-back" aria-hidden="true">'+icon('cards')+'</span>'
    const played=trick=>trick.map(p=>'<div class="ts-played">'+card(p.card)+'<span>'+you(p.id)+'</span></div>')
    const columns=[t('Взятки','Tricks'),t('Очки','Points')]
    if(result)columns.push(t('Запись','Change'))
    const scores=PlaySurface.scores(ui,[...columns,total],k=>{
      const notes=[],values=[v.tricks[k],v.score[k]]
      if(result&&k===v.declarer)notes.push((v.result.writeOff?t('Роспись ','Write-off '):t('Заказ ','Contract '))+number(contract))
      if(v.barrel[k])notes.push(t('Бочка · ','Barrel · ')+v.barrel[k])
      if(v.rules?.bolts&&v.bolts?.[k])notes.push(t('Болты · ','Bolts · ')+v.bolts[k]+'/'+v.rules.bolts)
      if(result&&v.result.penalty?.includes(k))notes.push(t('Третий болт · −120','Third bolt · −120'))
      if(result&&v.result.reset555?.includes(k))notes.push(t('Самосвал · 0','Score reset · 0'))
      if(v.melds[k].length)notes.push(v.melds[k].map(bonusName).join(' '))
      if(result)values.push(signed(v.result.delta[k]))
      return {notes,values:[...values,number(v.total[k])]}
    },result)
    const mayWrite=!v.golden&&mine&&!declaring&&v.rules?.writeOff&&v.declarer===id&&(order||lead&&!v.last&&v.pending==null)
    const write=mayWrite?'<button type="button" class="btn ts-write" data-ts-write="'+contract+'" aria-haspopup="dialog" aria-controls="ts-write-dialog">'+t('Роспись','Write off')+'</button>':''
    const writeDialog=mayWrite?'<dialog id="ts-write-dialog" aria-labelledby="ts-write-title" aria-describedby="ts-write-desc">'+
      '<h2 id="ts-write-title">'+t('Расписать игру?','Write off this deal?')+'</h2>'+
      '<p id="ts-write-desc">'+t('Раздача сразу закончится. Болты не начисляются.','The deal will end immediately. No bolts are issued.')+'</p>'+
      '<div class="ts-preview"><span>'+t('Ваш заказ','Your contract')+'</span><b data-loss></b><span>'+t('Каждому сопернику','Each opponent')+'</span><b data-share></b></div>'+
      '<div class="ts-confirm"><button type="button" class="btn" autofocus>'+t('Отмена','Cancel')+'</button><button type="button" class="btn danger" '+data({kind:'writeOff'})+'>'+t('Расписать','Write off')+'</button></div></dialog>':''
    let lane='',note='',actionClass=''
    if(ready){
      lane=row([pile,pile,pile])
      note=status
      actionClass=' ts-start'
      actions=(ui.autoMeldField?.(true)||'')+(mine?'<button type="button" class="btn primary ts-key" data-ts-start '+data({kind:'start'})+'>'+icon('play')+t('Начать','Start')+'</button>':'')
    }else if(bid){
      lane=row([pile,pile,pile])
      note=id===v.first&&v.bid===100?t('Ваша стартовая ставка 100 выставлена автоматически','Your opening bid of 100 was automatic'):t('Прикуп','Kitty')
    }else if(pickup){
      lane=row(v.talon.length?v.talon.map(c=>card(c)):[pile,pile,pile])
      note=v.golden?t('Золотой кон · прикуп видит только заказчик','Golden round · only the declarer sees the kitty'):
        v.bid===100?t('Ставка 100 · прикуп видит только заказчик','Bid of 100 · only the declarer sees the kitty'):
        t('Ставка выше 100 · прикуп видят все','Bid above 100 · everyone sees the kitty')
      if(mine){
        actionClass=' ts-take'
        actions=button({kind:'pickup'},t('Забрать прикуп','Take kitty'),true)
      }
    }else if(give){
      if(mine||!v.talon.length){
        const recipient=players.find(p=>p.id===v.recipient)
        const step=v.counts[v.declarer]===10?1:2
        lane='<div class="ts-give"><span class="ts-give-step">'+step+' / 2</span>'+
          '<div class="ts-who">'+(window.PlaySurface?.avatar?.(recipient)||'')+
          '<span><small>'+t('Карту получает','Receiving a card')+'</small><bdi>'+name(v.recipient)+'</bdi></span></div></div>'
      }else{
        lane='<div class="ts-history"><small>'+t('В прикупе были','Original kitty')+'</small><div>'+
          v.talon.map(c=>'<b>'+ranks[c%6]+suitMark(Math.floor(c/6))+'</b>').join('')+'</div></div>'
        note=t('Карту получает ','Receiving · ')+you(v.recipient)
      }
    }else if(order){
      lane=mine&&hints?contractExample(v,t,e):'<div class="ts-contract">'+icon('crown')+t('Торги выиграны','Bidding complete')+'</div>'
      note=mine?t('Заказ от '+v.bid+' · шаг '+step,'Contract from '+v.bid+' · step '+step):''
    }else if(play){
      const last=!v.trick.length&&v.last&&v.pending==null
      const trick=last?v.last.cards:v.trick
      const cards=played(trick)
      while(cards.length<3)cards.push('<div class="ts-played"><span class="ts-slot" aria-hidden="true">'+icon('cards')+'</span></div>')
      lane=row(cards)
      const meld=v.pending??trick[0]?.meld??(last?v.last.meld:null)
      if(last)note=t('Взятка · ','Last trick · ')+you(v.last.winner)+' +'+v.last.points
      if(meld!=null)note+=(note?' · ':'')+(meld==='aces'?'':t('Марьяж ','Marriage '))+bonusName(meld)
      if(mine&&v.pending!=null)status=v.pending==='aces'?t('Зайдите с любого туза','Lead any ace'):
        t('Зайдите с короля или дамы ','Lead the king or queen of ')+suits[v.pending]
    }else if(ownContract){
      lane=outcome(v,t,icon,e)
      if(!v.result.made&&!v.result.writeOff)note=t('Не хватило ','Short by ')+e(number(v.contract-v.score[id]))
    }
    else if(result){
      // Only the declarer plays against the contract. Everyone else sees
      // their own credited change, including rounding and any penalties.
      const delta=v.result.delta[id],change=e(signed(delta)),balance=e(number(v.total[id]))
      const reason=v.result.writeOff?t('Роспись','Write-off'):
        v.result.reset555?.includes(id)?t('Самосвал','Score reset'):
        v.result.penalty?.includes(id)?t('Третий болт · −120','Third bolt · −120'):
        v.result.bolt?.includes(id)?t('Болт ','Bolt ')+v.bolts[id]+' / '+v.rules.bolts:
        v.barrel[id]?t('На бочке','On the barrel'):
        t('Взятки · ','Tricks · ')+v.tricks[id]+(v.score[id]!==delta?t('  ·  Набрано ','  ·  Scored ')+number(v.score[id]):'')
      lane='<div class="ts-personal" role="group" aria-label="'+t('Ваши очки','Your score')+'">'+
        '<strong>'+t('Ваши очки','Your score')+'</strong><div class="ts-my-points">'+
        '<div><span>'+t('За раздачу','This deal')+'</span><b class="'+(delta>0?'positive':delta<0?'negative':'')+'">'+change+'</b></div>'+
        '<div><span>'+total+'</span><b>'+balance+'</b></div></div><small>'+e(reason)+'</small></div>'
    }
    if(bid&&mine&&Number.isInteger(v.maxBid))note=v.maxBid===120?
      t('Без марьяжа можно ставить до 120','Without a marriage you may bid up to 120'):
      t('Предел ставки · ','Bid limit · ')+v.maxBid
    if(v.result?.goldenReset)note=t('Три неудачи · счёт обнулён','Three missed contracts · scores reset')
    if(v.redeal&&mine){
      const label=v.redeal==='hand'?t('Пересдать руку','Redeal hand'):t('Пересдать прикуп','Redeal kitty')
      actions+='<button type="button" class="btn ts-redeal" '+data({kind:'redeal'})+' title="'+label+'" aria-label="'+label+'">'+
        icon('shuffle')+'<span>'+t('Пересдать','Redeal')+'</span></button>'
    }
    const center='<div class="cl-center ts-center">'+lane+(note?'<div class="cl-note">'+note+'</div>':'')+'</div>'
    const table=ui.table?ui.table({seats,turn:result?null:v.turn,meta,center}):'<div class="cl-mat">'+meta+center+'</div>'
    // Keep the seat's footprint until the other two players finish the last trick.
    const hand=!result?'<div class="cl-pocket"><h3'+(!play&&!receipt&&!(give&&mine)?' class="pt-hand-label"':'')+'>'+icon('cards')+t('Мои карты','My hand')+
      (receipt?'<span class="ts-receipt" role="status">'+receipt+'</span>':'')+
      (give&&mine?'<span class="ts-legend">'+t('Из прикупа','From the kitty')+'</span>':'')+
      (play?'<span class="ts-hand-score">'+t('Очки ','Points ')+number(v.score[id])+'</span>':'')+'</h3><div class="cl-hand"'+(!v.hand.length?' data-fan style="--fan-steps:1"':'')+' role="group" aria-label="'+t('Мои карты','My hand')+'">'+
      v.hand.map(c=>card(c,true)).join('')+'</div></div>':''
    const help=rules(t,v.target,v.rules)
    const explanation=result?'<dl class="ts-reasons">'+players.map(({id:k})=>
      '<div><dt><bdi>'+name(k)+'</bdi></dt>'+
      '<dd>'+e(explainScore(v,k,t,number,signed))+'</dd></div>').join('')+'</dl>':''
    const board=result?table+(actions?'<div class="ts-next">'+actions+'</div>':'')+
      '<details class="panel ts-breakdown" data-draft="thousand-score-'+v.number+'"><summary>'+icon('cards')+t('Подсчёт очков','Score breakdown')+'</summary><div>'+scores+'</div>'+explanation+'</details>':
      table+'<div class="cl-head"><strong role="status">'+status+'</strong>'+((actions||write)?'<div class="ts-actions'+actionClass+'">'+actions+write+'</div>':'')+'</div>'+hand+scores
    return '<section class="cl-game ts-game'+(result?' ts-recap':'')+'" data-phase="'+v.phase+'">'+board+
      '<details class="panel ts-help" data-draft="thousand-rules"><summary>'+icon('book')+(result?t('Правила','Rules'):t('Правила и подсчёт очков','Rules and scoring'))+
      '</summary>'+help.map((line,i)=>(i%2?'<p>'+line+'</p>':'<h4>'+line+'</h4>')+
       (i===9?'<div class="ts-bonuses">'+suits.map((_,k)=>'<span>'+pair(k)+'</span>').join('')+(aces?'<span class="ts-aces">'+pair('aces')+'</span>':'')+'</div>':'')).join('')+'</details></section>'+writeDialog
  }
})()
