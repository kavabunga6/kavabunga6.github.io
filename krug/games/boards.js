// Rules and private projections for the games that use a physical board or cards.
(() => {
  'use strict';
  const directions = [[1,1],[1,-1],[-1,1],[-1,-1]];
  const pos = (r,c) => r >= 0 && c >= 0 && r < 8 && c < 8 ? 8*r+c : -1;
  const coord = i => 'abcdefgh'[i%8]+(8-(i>>3));
  const color = seat => seat === 0 ? 1 : -1;
  const promoted = (piece,to) => (piece === 1 && to < 8) || (piece === -1 && to >= 56) ? 2*piece : piece;
  const positionKey = s => s.turn + ':' + s.board.join(',');
  function initialBoard(players,pack={}) {
    const board = Array.from({length:64},(_,i) =>
      (i%2+(i>>3))%2 === 0 ? 0 : i<24 ? -1 : i>=40 ? 1 : 0);
    const s = {board, quietLimit:[10,15,20,25].includes(pack.quietLimit)?pack.quietLimit:0, turn:0, chain:null, taken:[], last:[], plies:0, quiet:0, seen:{}, result:null, done:false};
    s.seen[positionKey(s)] = 1;
    return s;
  }
  // Captured pieces stay on the board as blockers until the entire jump is done.
  function jumpOptions(board, from, taken) {
    const piece = board[from], king = Math.abs(piece) === 2, out=[];
    for (const [dr,dc] of directions) {
      let victim = -1;
      const landings=[];
      for (let d=1;d <= (king?7:2); d++) {
        const to=pos((from>>3)+d*dr,from%8+d*dc);
        if (to<0 || taken.includes(to)) break;
        if (board[to]) {
          if (victim>=0 || board[to]*piece>0) break;
          victim=to;
        } else if (victim>=0) {
          landings.push({from,to,capture:victim});
        } else if (!king) break;
      }
      // When one landing behind the same victim continues a jump, stopping
      // on another square just to avoid the continuation is not legal.
      if (landings.length > 1) {
        const further=landings.filter(({to})=>{
          const next=board.slice();
          next[from]=0;
          next[to]=piece;
          return hasJump(next,to,[...taken,victim]);
        });
        if (further.length) { out.push(...further); continue; }
      }
      out.push(...landings);
    }
    return out;
  }
  function hasJump(board,from,taken) {
    const piece=board[from], king=Math.abs(piece)===2;
    return directions.some(([dr,dc])=>{
      let victim=false;
      for(let d=1;d<=(king?7:2);d++){
        const to=pos((from>>3)+d*dr,from%8+d*dc);
        if (to<0 || taken.includes(to)) break;
        if (board[to]) {
          if (victim || board[to]*piece>0) break;
          victim=true;
        } else if (victim) return true;
        else if (!king) break;
      }
      return false;
    });
  }
  function boardMoves(s) {
    if(s.result !== null) return [];
    if(s.chain !== null) return jumpOptions(s.board,s.chain,s.taken);
    const steps=[], jumps=[];
    s.board.forEach((piece,from)=>{
      if (piece*color(s.turn)<=0) return;
      jumps.push(...jumpOptions(s.board,from,[]));
      if(jumps.length) return;
      const king=Math.abs(piece)===2;
      for(const [dr,dc] of directions) {
        if(!king && dr*piece>0) continue;
        for(let d=1; d<=(king?7:1); d++) {
          const to=pos((from>>3)+d*dr,from%8+d*dc);
          if(to<0 || s.board[to]) break;
          steps.push({from,to,capture:-1});
        }
      }
    });
    return jumps.length ? jumps : steps;
  }
  const bigRoad=i=>(i>>3)+i%8===7; // a1–h8
  // The fifth move must not stop a live capture or a forced finish. With
  // just one king left, a capture by the other side would end the game.
  function roadIsQuiet(s,replies) {
    if(replies[0].capture>=0)return false;
    let escape=false;
    for(const {from,to} of replies){
      const board=s.board.slice();
      board[to]=board[from];
      board[from]=0;
      const answers=boardMoves({...s,board,turn:1-s.turn});
      if(!answers.length)return false;
      if(answers[0].capture<0)escape=true;
    }
    return escape;
  }
  // Russian draughts §6.1.8. A pair of moves is two plies. The deadlines
  // against a lone king instead count only moves by the stronger side.
  function endgameDraw(s,{capture,from,to},piece,replies) {
    if(s.quietLimit!==0)return s.quiet>=2*(s.quietLimit??15);
    if(capture>=0){
      s.stable=s.solo=s.road=0;
      return false;
    }
    const pieces=[0,0],kings=[0,0],road=[0,0];
    for(let i=0;i<64;i++){
      const p=s.board[i];
      if(!p)continue;
      const side=Number(p<0);
      pieces[side]++;
      if(Math.abs(p)===2)kings[side]++;
      if(bigRoad(i))road[side]++;
    }
    const total=pieces[0]+pieces[1],crowned=piece!==s.board[to];
    if(total<=7){
      s.stable=!crowned&&kings[0]&&kings[1]?(s.stable||0)+1:0;
      if(s.stable>=(total<=3?10:total<=5?60:120))return true;
      if(total>=4&&s.quiet>=(total<=5?30:50))return true;
    }
    const weak=pieces[0]===1?0:1,strong=1-weak;
    if(pieces[weak]!==1||!kings[weak]||pieces[strong]<3)return false;
    // A move establishing the ending starts the count at zero.
    const moved=s.turn===weak;
    if((pieces[strong]>3||kings[strong]===3)&&
       !(crowned&&(!moved||pieces[strong]===3))){
      s.solo=(s.solo||0)+Number(moved);
      if(s.solo>=15)return true;
    }
    if(pieces[strong]===3&&road[weak]&&!road[strong]){
      s.road=moved&&bigRoad(from)?0:(s.road||0)+Number(moved);
      if(moved&&s.road>=5&&roadIsQuiet(s,replies))return true;
    }else s.road=0;
    return false;
  }
  function pushMove(s,move) {
    const {from,to,capture} = move;
    const piece=s.board[from];
    if(s.chain===null) s.last=[from];
    s.last.push(to);
    s.board[from]=0;
    s.board[to]=promoted(piece,to);
    if(capture>=0) {
      s.taken.push(capture);
      if (hasJump(s.board,to,s.taken)) {
        s.chain=to;
        return;
      }
    }
    for(const i of s.taken) s.board[i]=0;
    s.chain=null;
    s.taken=[];
    s.plies++;
    s.quiet=(capture>=0 || Math.abs(piece)===1)?0:s.quiet+1;
    if(!s.quiet) s.seen={};
    s.turn=1-s.turn;
    const key=positionKey(s);
    s.seen[key]=(s.seen[key] || 0)+1;
    const replies=boardMoves(s);
    if (!replies.length) s.result=1-s.turn;
    else if(s.seen[key]>=3 || endgameDraw(s,move,piece,replies)) s.result=-1;
    s.done=s.result!==null;
  }

  const isTurn=(s,id,players)=> !s.done && players[s.turn]?.id===id;
  const indexFor=(players,id)=>players.findIndex(p=>p.id===id);
  const randomItem=items=>items[Math.floor(Math.random()*items.length)];

  // Search whole plies, including every leg of a multiple capture. The node
  // budget bounds the cost of unusual endgames on low-powered phones.
  function chooseMove(s,player) {
    const {botLevel:level,botStyle:style}=player;
    const risk=style==='careful'?-1:style==='bold'?1:0;
    const depth=level==='hard'?3:level==='easy'?1:2;
    let budget=level==='hard'?4500:1800;
    const base=s.turn;
    const value=(p,depth)=>{
      if(p.done) return p.result===-1?0:(p.result===base?10000:-10000);
      if(!depth || --budget <= 0) {
        return p.board.reduce((s,piece,i)=>{
          const progress=piece>0?7-(i>>3):i>>3;
          // Careful play values safety near an edge, bold play favours promotion.
          const edge=i%8===0||i%8===7;
          const unit=Math.abs(piece)===2?310:100+progress*(4+risk*2)+(risk<0&&edge?6:0);
          return s+Math.sign(piece)*color(base)*unit;
        },0);
      }
      const scores=boardMoves(p).map(m=>after(p,m,depth));
      return p.turn===base?Math.max(...scores):Math.min(...scores);
    };
    const after=(p,m,d)=>{
      const next={...p,board:[...p.board],seen:{...p.seen},last:[...p.last],taken:[...p.taken]};
      pushMove(next,m);
      return value(next,d-Number(next.turn!==p.turn));
    };
    const moves=boardMoves(s);
    if(!moves.length) return null;
    if(moves.length===1) return moves[0];
    const scores=moves.map(m=>after(s,m,depth));
    const best=Math.max(...scores);
    return randomItem(moves.filter((_,i)=>scores[i]===best));
  }
  // The offer is delivered with the completed move (including every jump).
  // A pass-and-play player can therefore make the offer before handing over.
  const mayOffer=(s,players)=>s.plies>=39&&s.lastOffer!==s.turn&&!players[1-s.turn]?.bot;
  const draughts={
    min:2,max:2,bots:true,init:initialBoard,
    act(s,id,a,players) {
      if(!isTurn(s,id,players))return false;
      if(a?.type==='acceptDraw'||a?.type==='declineDraw'){
        if(s.offer!==1-s.turn||a.ply!==s.plies||s.chain!==null)return false;
        delete s.offer;
        if(a.type==='acceptDraw'){s.result=-1;s.done=true;}
        return true;
      }
      if(a?.type!=='move'||a.offer!==undefined&&(a.offer!==true||!mayOffer(s,players)))return false;
      const legal=boardMoves(s).find(m=>m.from===a.from && m.to===a.to);
      if(!legal) return false;
      const by=s.turn,offer=a.offer||s.offerOnCompletion;
      delete s.offer;
      delete s.offerOnCompletion;
      pushMove(s,legal);
      if(offer&&!s.done){
        if(s.chain===null)s.lastOffer=s.offer=by;
        else s.offerOnCompletion=true;
      }
      return true;
    },
    view(s,id,players) {
      const {board,turn,chain,taken,last,plies,result,done}=s;
      const moves=isTurn(s,id,players)?boardMoves(s):[];
      return {board:[...board],quietLimit:s.quietLimit??15,turn,chain,taken:[...taken],last:[...last],plies,result,done,moves,
        ...(s.offer===1-turn?{offer:s.offer}:{}),
        ...(moves.length&&mayOffer(s,players)?{canOffer:true,queued:!!s.offerOnCompletion}:{})};
    },
    bot(s,id,players) {
      if(!isTurn(s,id,players)) return null;
      const m=chooseMove(s,players[s.turn]);
      return m?{type:'move',from:m.from,to:m.to}:null;
    },
    render:renderBoard
  };
  const suitId=card=>Math.floor(card/13);
  const rankId=card=>card%13;
  function shuffle(cards){
    for(let i=cards.length-1;i>0;i--){
      const j=Math.floor(Math.random()*(i+1));
      [cards[i],cards[j]]=[cards[j],cards[i]];
    }
    return cards;
  }
  function deal(players,pack,match) {
    const size=Number(pack?.deck)===52?52:36;
    const deck=shuffle(Array.from({length:52},(_,i)=>i).filter(i=>size===52||rankId(i)>=4));
    const piles=players.map(()=>[]);
    const requested=[3,4,5,6,7,8].includes(Number(pack?.cards))?Number(pack.cards):5;
    const count=Math.min(requested,Math.floor((size-Number(match))/players.length));
    for(let i=0;i<count;i++) piles.forEach(hand=>hand.push(deck.pop()));
    return {match,size,deck,piles,table:match?[deck.pop()]:[],bin:[],turn:0,done:false,result:null,passes:0,turns:1,count};
  }
  function fits(card,top) { return suitId(card)===suitId(top)||rankId(card)===rankId(top); }
  function playable(hand,table) {
    const top=table[table.length-1];
    return hand.filter(card=>fits(card,top));
  }
  function nextPlayer(s) {
    s.turn=(s.turn+1)%s.piles.length;
    s.turns++;
  }
  function cardAction(s,id,a,players) {
    if(s.done||!a||typeof a.type!=='string') return false;
    if(!s.match && a.type==='finish' && (s.hostId??'p0')===id) {s.done=true;return true;}
    if(!isTurn(s,id,players)) return false;
    const hand=s.piles[s.turn], idx=hand.indexOf(a.card);
    if(s.match) {
      if(a.type==='play' && idx>=0 && fits(a.card,s.table[s.table.length-1])) {
        s.table.push(hand.splice(idx,1)[0]);
        s.passes=0;
        if(!hand.length){ s.done=true; s.result=s.turn; return true; }
      } else if(a.type==='draw' && !playable(hand,s.table).length) {
        if(!s.deck.length && s.table.length>1) s.deck=shuffle(s.table.splice(0,s.table.length-1));
        if(s.deck.length) { hand.push(s.deck.pop()); s.passes=0; }
        else if(++s.passes===s.piles.length){ s.done=true; s.result=-1; return true; }
      } else return false;
      nextPlayer(s);
      return true;
    }
    switch(a.type) {
      case 'draw':
        if(!s.deck.length) return false;
        hand.push(s.deck.pop());
        break;
      case 'play':
      case 'discard':
        if(idx<0) return false;
        (a.type==='play'?s.table:s.bin).push(hand.splice(idx,1)[0]);
        break;
      case 'give': {
        const seat=indexFor(players,a.to);
        if(idx<0 || seat<0 || seat===s.turn) return false;
        s.piles[seat].push(hand.splice(idx,1)[0]);
        break;
      }
      case 'take':
      case 'sweep': {
        const at=s.table.indexOf(a.card);
        if(at<0) return false;
        (a.type==='take'?hand:s.bin).push(s.table.splice(at,1)[0]);
        break;
      }
      case 'recycle':
        if(!s.bin.length || s.deck.length) return false;
        s.deck=shuffle(s.bin);
        s.bin=[];
        break;
      case 'pass':
        nextPlayer(s);
        break;
      default: return false;
    }
    return true;
  }
  function cardView(s,id,players,pack) {
    const {size,match,turn,done,result,turns,count}=s;
    const hand=s.piles[indexFor(players,id)]||[];
    // Hide the draw pile, opponents' cards and discard identities. Always use
    // the authenticated connection id; an action never selects the viewer.
    const table=match?s.table.slice(-1):[...s.table];
    const labels={};
    for (const card of [...hand,...table]) {
      if (typeof pack?.labels?.[card]==='string') labels[card]=pack.labels[card];
    }
    return {size,match,turn,done,result,turns,count,labels,
      hand:[...hand].sort((a,b)=>a-b),
      counts:s.piles.map(xs=>xs.length),stock:s.deck.length,
      bin:match?s.table.length-1:s.bin.length,table};
  }
  function cardBot(s,id,players) {
    if(!s.match||!isTurn(s,id,players)) return null;
    const hand=s.piles[s.turn];
    const legal=playable(hand,s.table);
    // Prefer a card that leaves several plausible follow-ups next turn.
    const options=c=>hand.filter(x=>fits(x,c)).length;
    const {botLevel:level,botStyle:style}=players[s.turn];
    const priority=c=>{
      if(level==='easy')return 0;
      const continuations=hand.filter(x=>x!==c&&fits(x,c));
      const follow=level==='hard'&&continuations.length?Math.max(...continuations.map(options)):0;
      const sameSuit=continuations.filter(x=>suitId(c)===suitId(x)).length;
      return options(c)*3+follow+(style==='bold'?-1:style==='careful'?1:0)*sameSuit;
    };
    const plan=legal.sort((a,b)=>priority(b)-priority(a));
    return plan.length?{type:'play',card:plan[0]}:{type:'draw'};
  }
  function cardsModule(match) {
    return {
      min:2,max:match?6:8,bots:match,
      validate(pack) {
        return !!pack && pack.game===(match?'match':'cards') &&
          typeof pack.title==='string' && pack.title.trim().length>0 && pack.title.length<60 &&
          (pack.deck===undefined || ['36','52',36,52].includes(pack.deck)) &&
          (pack.cards===undefined || ['3','4','5','6','7','8',3,4,5,6,7,8].includes(pack.cards)) &&
          (pack.labels===undefined || (!!pack.labels && typeof pack.labels==='object' && !Array.isArray(pack.labels) &&
            Object.entries(pack.labels).every(([i,text])=>String(Number(i))===i && Number.isInteger(Number(i)) &&
              Number(i)>=0 && Number(i)<52 && typeof text==='string' && text.trim().length>0 && text.length<=180)));
      },
      init:(players,pack)=>deal(players,pack,match),
      act:cardAction,view:cardView,render:renderCards,bot:cardBot,
      setup:({t,pack})=>{
        const n=Number(pack?.deck)===52?52:36;
        const hand=Number(pack?.cards)||5;
        const sizeButtons=[36,52].map(x=>
          '<label class="kc-segment"><input type="radio" name="deck" value="'+x+'"'+(n===x?' checked':'')+'><span>'+x+'</span></label>').join('');
        const opts=[3,4,5,6,7,8].map(x=>'<option value="'+x+'"'+(hand===x?' selected':'')+'>'+x+'</option>').join('');
        return '<div class="kc-setup"><div class="kc-field"><span id="kc-deck-label">'+t('Колода','Deck size')+'</span><div class="kc-switch" role="radiogroup" aria-labelledby="kc-deck-label">'+sizeButtons+'</div></div>'+
          '<label class="kc-field"><span>'+t('Карт на руку','Cards per player')+'</span><select name="cards">'+opts+'</select></label></div>'+
          '<div class="kc-note">'+t('Если карт не хватит, раздадим меньше, но поровну.','If there are too few cards, the hands will be smaller but equal.')+'</div>';
      }
    };
  }

  const choose=(key,value)=>'data-local="'+key+'" data-value="'+(key==='kcFinish'?value:Number(value))+'"';
  const control=(attrs,html,primary=false,disabled=false)=>
    '<button type="button" class="btn'+(primary?' primary':'')+'" '+attrs+(disabled?' disabled':'')+'>'+html+'</button>';
  const crown='<svg viewBox="0 0 32 32" aria-hidden="true"><path fill="currentColor" d="M5 10 11 15 16 6 21 15 27 10 24 22H8ZM8 24H24V26H8Z"/><circle fill="currentColor" cx="16" cy="5" r="1.6"/><circle fill="currentColor" cx="4" cy="9" r="1.6"/><circle fill="currentColor" cx="28" cy="9" r="1.6"/></svg>';
  function pieceHTML(piece,taken=false) {
    return '<span class="kd-piece '+(piece>0?'ivory':'onyx')+(taken?' crossed':'')+'" aria-hidden="true">'+
      (Math.abs(piece)===2?crown:'')+'</span>';
  }
  function resultText(v,ui) {
    const {t,esc,players,id}=ui;
    if(v.result===-1) return t('Ничья','Draw');
    if(v.result===null) return t('Партия завершена','Game finished');
    return players[v.result]?.id===id?t('Вы победили!','You won!'):
      t('Победитель — ','Winner — ')+esc(players[v.result].name);
  }
  const reject=(ui,message)=>ui.reject?.(message)||'data-reject="'+ui.esc(message)+'"';
  function renderBoard(v,ui) {
    const {id,t,esc,data,players,local={}}=ui;
    const hints=ui.hints!==false;
    const self=indexFor(players,id)===1?1:0;
    const near=ui.sharedTV?0:self;
    const selected=v.chain!==null?v.chain:Number(local.kdSource??-1);
    const capture=v.moves.some(m=>m.capture>=0);
    const playableFrom=new Set(v.moves.map(m=>m.from));
    const active=playableFrom.has(selected);
    const moving=isTurn(v,id,players);
    const accepting=moving&&v.offer===1-v.turn;
    const proposing=v.canOffer&&Number(local.kdOffer)===v.plies;
    const draw=accepting?'<div class="kd-draw">'+control(data({type:'acceptDraw',ply:v.plies}),t('Принять','Accept'),true)+
        control(data({type:'declineDraw',ply:v.plies}),t('Отклонить','Decline'))+'</div>':
      v.canOffer&&!v.queued?'<button type="button" class="btn kd-offer" aria-pressed="'+proposing+'" '+
        choose('kdOffer',proposing?-1:v.plies)+'>'+(proposing?t('Отменить предложение','Cancel offer'):t('Предложить ничью','Offer draw'))+'</button>':'';
    const seat=k=>{
      const count=v.board.filter((p,i)=>color(k)*p>0&&!v.taken.includes(i)).length;
      const label=k===0?t('Белые','White'):t('Чёрные','Black');
      const current=!v.done&&v.turn===k;
      const avatar=ui.avatar?.(players[k])||'';
      return '<div class="kd-seat '+(k===near?'near':'far')+(current?' active turn-current" aria-current="true':'')+'">'+avatar+
        '<div class="kd-player"><strong title="'+esc(players[k].name)+'">'+esc(players[k].name)+(k===self&&!ui.sharedTV?t(' · вы',' · you'):'')+'</strong>'+
        '<div class="kd-side"><span class="kc-note">'+label+'</span></div></div>'+
        '<span class="kd-count" aria-label="'+t('Шашек на доске · ','Pieces on board · ')+count+'">'+pieceHTML(color(k))+count+'</span></div>';
    };
    function invalidSquare(dark,val) {
      if(!moving||hints)return 'disabled';
      if(!dark)return reject(ui,t('Шашки ходят только по тёмным полям.','Use the dark squares only.'));
      if(v.chain!==null)return reject(ui,t('Закончите взятие этой же шашкой.','Finish the capture with the same piece.'));
      if(val*color(self)<0)return reject(ui,t('На этом поле стоит шашка соперника.','That square is occupied by your opponent.'));
      if(!val&&!active)return reject(ui,t('Сначала выберите свою шашку.','Choose one of your pieces first.'));
      if(capture)return reject(ui,t('Если можно побить шашку, бить обязательно.','You must capture when you can.'));
      return reject(ui,val?t('У этой шашки нет хода.','This piece cannot move.'):t('На это поле перейти нельзя.','This piece cannot move to that square.'));
    }
    const cells=[];
    for(let n=0;n<64;n++) {
      const i=near?63-n:n, val=v.board[i];
      const dark=((i>>3)+i%8)%2===1;
      const target=v.moves.find(m=>m.from===selected&&m.to===i);
      const focus=active&&i===selected;
      const canMove=playableFrom.has(i);
      const attrs=target?data({type:'move',from:selected,to:i,...(proposing?{offer:true}:{})}):canMove && v.chain===null
        ?choose('kdSource',focus?-1:i):invalidSquare(dark,val);
      const piece=val===0?'':(val>0?t('белая','white'):t('чёрная','black'))+
        (Math.abs(val)===2?t(' дамка',' king'):t(' шашка',' man'));
      const label=[coord(i),piece,hints&&target?t('сюда','destination'):''].filter(Boolean).join(' ');
      const classes=['kd-square',dark?'dark':'light',focus?'selected':'',hints&&canMove&&!focus?'legal':'',
        hints&&target?'target':'',v.last.includes(i)?'recent':''].filter(Boolean).join(' ');
      const edgeX=n>=56?'<span class="kd-file">'+coord(i)[0]+'</span>':'';
      const edgeY=n%8===0?'<span class="kd-rank">'+coord(i)[1]+'</span>':'';
      const content=edgeX+edgeY+(val?pieceHTML(val,v.taken.includes(i)):'');
      cells.push('<button type="button" data-square="'+i+'" class="'+classes+'" aria-label="'+label+'" '+attrs+'>'+content+'</button>');
    }
    const info=v.done?resultText(v,ui):t('Ход ','Move ')+(Math.floor(v.plies/2)+1);
    const hint=accepting?t('Соперник предлагает ничью.','Your opponent offers a draw.'):
      v.offer===1-v.turn?t('Вы предложили ничью.','You offered a draw.'):
      proposing||v.queued?t('Предложим ничью после хода.','Draw offer queued for this move.'):
      v.done||!hints||!moving?'':
      v.chain!==null?t('Бейте дальше той же шашкой.','Continue jumping with the same piece.'):
      active?t('Выберите отмеченную клетку.','Pick a marked square.'):
      capture?t('Бить обязательно. Выберите шашку.','You must capture. Pick a piece.'):
      t('Выберите подсвеченную шашку.','Choose a highlighted piece.');
    const last=v.last.map(coord).join(v.last.some((i,j)=>j&&Math.abs(i%8-v.last[j-1]%8)>1)?' → ':' – ');
    return '<section class="kc-boardwrap"><div class="kd-head kd-turn" aria-live="polite" aria-atomic="true">'+
      (v.done?'':'<span class="turn-announce">'+t('Ходит ','To play · ')+esc(players[v.turn].name)+'</span>')+
      '<strong>'+(ui.icon?.(v.done?'flag':'clock')||'')+info+'</strong>'+
      (hint||hints&&!v.done?'<span class="kd-hint">'+hint+'</span>':'')+draw+'</div>'+
      seat(1-near)+'<div class="kd-board" role="group" aria-label="'+t('Доска для русских шашек','Russian draughts board')+'">'+
      cells.join('')+'</div>'+seat(near)+
      (last?'<div class="kc-note kd-last">'+(v.chain===null?t('Последний ход','Last move'):t('Текущий ход','Current move'))+' <bdi>'+last+'</bdi></div>':'')+
      '<details class="kc-info"><summary>'+(ui.icon?.('book')||'')+t('Правила шашек','Draughts rules')+'</summary><p>'+
      t('Белые начинают. Простая шашка ходит на одну клетку по диагонали вперёд, а бьёт и назад. Дамка ходит на любое расстояние по диагонали. На последнем ряду шашка сразу становится дамкой, даже в процессе боя.',
        'White starts. Men step diagonally forward and jump either way. Kings slide along diagonals. Reaching the last rank crowns a man immediately, even during a capture.')+
      '</p><p>'+t('Бить обязательно. Направление боя выбираете вы, независимо от числа взятых шашек. Продолжайте бой той же шашкой, пока возможно. Взятые шашки остаются на доске до конца хода. Через одну шашку нельзя прыгнуть дважды.',
        'You must capture. Choose any capture direction, regardless of how many pieces it takes. Continue with the same piece until no further capture is possible. Captured pieces stay in place until the end of the move and cannot be jumped twice.')+
      '</p><p>'+t('Когда оба игрока сделают по 20 ходов, можно предложить ничью. Отметьте предложение перед ходом. Оно отправится по завершении хода. Ответный ход означает отказ. Повторно предложить ничью можно только после предложения соперника. Эта возможность доступна в партии двух людей.',
        'In a game between two people, either may offer a draw once both have played 20 moves. Select the option before moving to send the offer at the end of the move. A reply move declines it. Only the opponent may make the next offer.')+
      '</p><p>'+t('Если сопернику нечем ходить, вы победили. Третье повторение позиции с той же очередью хода даёт ничью. ',
        'Win by leaving the opponent with no legal move. Three occurrences of the same position with the same side to move draw the game. ')+
      (v.quietLimit?t('Лимит ходов только дамками без взятий для каждой стороны — '+v.quietLimit+'.',
        'The limit for king-only moves without a capture is '+v.quietLimit+' per side.'):
        t('Когда у обоих есть дамки, без взятий и превращений даётся по 5 ходов при 2–3 фигурах, по 30 при 4–5 и по 60 при 6–7. При игре одними дамками без взятий лимит для 4–5 фигур — по 15 ходов, для 6–7 — по 25.',
          'With kings on both sides, the limit without captures or promotions is 5 moves each for 2–3 pieces, 30 for 4–5 and 60 for 6–7. With only quiet king moves the limits for 4–5 and 6–7 pieces are 15 and 25 moves each.')+
        '</p><p>'+t('Против одинокой дамки у трёх дамок или четырёх и более шашек есть 15 ходов. Если одинокая дамка держит большую дорогу a1–h8, а все три шашки соперника вне неё, срок сокращается до 5 ходов. Решающий бой доигрывается.',
          'Three kings or four or more pieces have 15 moves to defeat a lone king. If it holds a1–h8 against three pieces off that diagonal, the stronger side has 5 moves. A decisive capture is played out.'))+
      '</p></details></section>';
  }

  // The card itself is SVG so both rank corners and suit marks scale together.
  const pips=[
    'M13 21C8 28 1 24 1 18C1 13 5 10 10 12C6 6 10 1 16 1C22 1 26 6 22 12C27 10 31 13 31 18C31 24 24 28 19 21Q19 27 23 30H9Q13 27 13 21Z',
    'M16 1L29 16L16 31L3 16Z',
    'M16 1C13 6 2 11 2 19C2 25 10 28 15 21Q14 27 10 30H22Q18 27 17 21C22 28 30 25 30 19C30 11 19 6 16 1Z',
    'M16 30C10 24 2 18 2 11C2 2 12 0 16 8C20 0 30 2 30 11C30 18 22 24 16 30Z'
  ];
  const ranks=['2','3','4','5','6','7','8','9','10','J','Q','K','A'];
  function cardLabel(card,t){
    return ranks[rankId(card)]+' '+t(['трефы','бубны','пики','червы'],['clubs','diamonds','spades','hearts'])[suitId(card)];
  }
  function cardFace(card) {
    const rank=ranks[rankId(card)],suit=suitId(card);
    if(window.PlaySurface)return window.PlaySurface.face(rank,suit);
    const corner='<text x="12.5" y="21" font-family="system-ui,sans-serif" fill="currentColor" font-size="'+(rank==='10'?16:20)+'" font-weight="750" text-anchor="middle">'+rank+'</text>'+
      '<path transform="translate(6 24) scale(.4)" d="'+pips[suit]+'" fill="currentColor"/>';
    return '<svg class="kc-face '+(suit%2?'red':'black')+'" viewBox="0 0 72 102" aria-hidden="true">'+corner+
      '<path transform="translate(20 35)" d="'+pips[suit]+'" fill="currentColor"/><g transform="rotate(180 36 51)">'+corner+'</g></svg>';
  }
  function renderCards(v,ui) {
    const {id,t,esc,data,players,local={},host}=ui;
    const turn=isTurn(v,id,players), match=v.match;
    // Only the local TV controller supplies the exposed piles. Never put
    // another hand into the network or pass-and-play projection.
    const shared=!!(ui.sharedTV&&!match&&Array.isArray(ui.openHands)&&!Object.keys(v.labels||{}).length);
    const hints=ui.hints!==false;
    const allowed=match?playable(v.hand,v.table):v.hand;
    const canDraw=turn && (match?!allowed.length:v.stock>0);
    const selected=turn?Number(local.kcHand??-1):-1;
    const tableChosen=turn?Number(local.kcOpen??-1):-1;
    const hasCard=v.hand.includes(selected);
    const onTable=v.table.includes(tableChosen);
    const cardButton=(card,where)=>{
      const hand=where==='hand', sel=hand?card===selected:card===tableChosen;
      const canUse=turn&&(hand?allowed.includes(card):!match);
      const args=canUse?choose(hand?'kcHand':'kcOpen',sel?-1:card):turn&&!hints?
        reject(ui,hand?t('Карта не совпадает ни по масти, ни по достоинству.','That card matches neither suit nor rank.'):
          t('Открытую карту нельзя забрать со стола.','The face-up card stays on the table.')):'disabled';
      const classes='kc-card'+(sel?' picked':'')+(hints&&turn&&match&&hand&&!canUse?' muted':'');
      const description=v.labels?.[card];
      return '<button type="button" class="'+classes+'" aria-label="'+cardLabel(card,t)+(description?' · '+esc(description):'')+'" aria-pressed="'+sel+'" '+args+'>'+cardFace(card)+'</button>';
    };
    const notes=cards=>cards.filter(c=>v.labels?.[c]).map(c=>
      '<div class="kc-cardnote"><b>'+cardLabel(c,t)+'</b> · '+esc(v.labels[c])+'</div>').join('');
    const mustPass=match&&canDraw&&!v.stock&&!v.bin;
    const refill=match&&canDraw&&!v.stock&&v.bin>0;
    const stockTitle=mustPass?t('Пас','Pass'):refill?t('Замешать и взять','Shuffle and draw'):t('Взять карту','Draw card');
    const draw=canDraw?data({type:'draw'}):turn&&!hints?
      reject(ui,match?t('У вас есть подходящая карта. Сыграйте её.','You have a matching card. Play it instead.'):
        t('В колоде не осталось карт.','The deck is empty.')):'disabled';
    const table=v.table.map(c=>cardButton(c,'table')).join('');
    const center='<div class="kc-center'+(match?' match" data-sending="'+t('Отправляем ход…','Sending move…'):'')+'"><div class="kc-stock">'+
      '<button class="kc-back'+(!v.stock?' empty':'')+'" type="button" aria-label="'+stockTitle+'" '+draw+'><span>'+Number(v.stock)+'</span></button>'+
      '<span>'+t('Колода','Deck')+'</span></div><div class="kc-open"><div class="kc-tablecards">'+
      (table||'<div class="kc-none">'+t('Пока пусто','No cards')+'</div>')+'</div><span>'+t('На столе','In play')+
      (!match&&table?' · '+v.table.length:'')+'</span></div>'+
      '<div class="kc-bin"><div class="kc-back stack-back"><span>'+Number(v.bin)+'</span></div><span>'+t('Сброс','Discard')+'</span></div></div>';
    const seats=players.map((p,i)=>{
      const seat={id:p.id,count:v.counts[i]};
      if(shared){
        const cards=[...ui.openHands[i]].sort((a,b)=>a-b).map(c=>
          '<b class="'+(suitId(c)%2?'red':'')+'" aria-label="'+cardLabel(c,t)+'">'+ranks[rankId(c)]+'♣♦♠♥'[suitId(c)]+'</b>').join('');
        seat.detail='<span class="kc-shown">'+(cards||t('Нет карт','No cards'))+'</span>';
        seat.faceUp=true;
      }
      return seat;
    });
    const meta=t('Ход · ','Turn · ')+v.turns;
    const surface=ui.table?ui.table({turn:v.done?null:players[v.turn].id,seats,center,meta,publicSeats:shared}):
      '<div class="kc-felt kc-preview">'+center+'</div>';
    let hint='';
    if(turn&&hints){
      if(match){
        if(hasCard)hint=t('Нажмите «Сыграть», чтобы сделать ход.','Press Play to make your move.');
        else if(allowed.length)hint=t('Сыграйте карту той же масти или того же достоинства.','Play a card of the same suit or rank.');
        else hint=refill?t('Колода пуста. Замешайте сброс и возьмите одну карту.','The stock is empty. Shuffle the discards and draw one card.'):
          mustPass?t('Ходить нечем. Нажмите «Пас».','No cards match and the deck is empty. Press Pass.'):
          t('Подходящих карт нет. Возьмите карту из колоды.','No cards match. Draw a card from the deck.');
      }else if(!v.hand.length&&!v.table.length)hint=v.stock?t('Возьмите карту или передайте ход.','Draw a card or end your turn.'):
        v.bin?t('Замешайте сброс или передайте ход.','Shuffle the discards or end your turn.'):
        t('Можно передать ход следующему игроку.','You can pass the turn to the next player.');
      else if(onTable)hint=t('Заберите открытую карту или отправьте её в сброс.','Take the face-up card or discard it.');
      else if(!v.table.length)hint=t('Выберите карту в руке.','Select a card in your hand.');
      else hint=v.hand.length?t('Выберите карту в руке или на столе.','Select a card in your hand or on the table.'):
        t('Выберите карту на столе.','Select a card on the table.');
    }else if(!v.done&&hints){
      hint=match?t('Карты должны совпадать по масти или достоинству.','Cards must match by suit or rank.'):
        t('Карты на столе открыты, в сбросе закрыты.','Table cards are face up. Discards are face down.');
    }
    const transfer=turn&&!match&&hasCard?'<div class="kc-transfer"><span>'+(shared?t('Передать открыто','Give face up'):t('Передать взакрытую','Give face down'))+'</span><div class="kc-actions">'+
      players.filter(p=>p.id!==id).map(p=>control(data({type:'give',card:selected,to:p.id}),esc(p.name))).join('')+'</div></div>':'';
    const prompt=v.done?'<strong>'+(ui.icon?.('flag')||'')+resultText(v,ui)+'</strong>':
      transfer||(hint?'<span class="kc-prompt">'+hint+'</span>':'');
    let html='<section class="kc-cards kc-room">'+
      (v.done?'':'<span class="turn-announce" role="status">'+t('Ходит ','To play · ')+esc(players[v.turn].name)+'</span>')+
      surface+notes(v.table)+
      (prompt?'<div class="kd-head kd-turn" aria-live="polite">'+prompt+'</div>':'');
    let buttons='';
    if(turn && !match && onTable) {
      buttons+=control(data({type:'take',card:tableChosen}),t('Забрать в руку','Take into hand'),hints)+
        control(data({type:'sweep',card:tableChosen}),t('В сброс','Discard'));
    }
    if(turn){
      if(hasCard&&allowed.includes(selected)){
        buttons+=control(data({type:'play',card:selected}),match?t('Сыграть','Play'):t('На стол','Play face up'),hints);
        if(!match)buttons+=control(data({type:'discard',card:selected}),t('Сбросить','Discard'));
      }
      if(!match||canDraw||!hints){
        if(!match&&!v.stock&&v.bin)buttons+=control(data({type:'recycle'}),t('Замешать сброс','Shuffle discard'));
        else buttons+=control(draw,stockTitle,hints&&canDraw&&!hasCard);
      }
      if(!match)buttons+=control(data({type:'pass'}),t('Передать ход','End turn'));
    }
    html+='<div class="kd-head kc-hand-title"><strong>'+(ui.icon?.('cards')||'')+(shared?esc(players[v.turn].name):t('Ваши карты','Your hand'))+' · '+v.hand.length+'</strong>'+
      (buttons?'<div class="kc-actions">'+buttons+'</div>':'')+'</div>'+
      (v.hand.length?'<div class="kc-hand" style="--kc-cols:'+Math.min(8,Math.max(5,v.hand.length))+'">'+v.hand.map(c=>cardButton(c,'hand')).join('')+'</div>':'<div class="kc-note">'+t('Нет карт в руке','Your hand is empty')+'</div>');
    const descriptions=notes(v.hand);
    if(descriptions) html+='<details class="kc-info" data-draft="card-descriptions"><summary>'+t('Тексты ваших карт','Your card descriptions')+'</summary>'+descriptions+'</details>';
    if(turn&&hasCard&&allowed.includes(selected)){
      html+=notes([selected]);
    }
    const rules=shared?
      t('Все руки видны на общем экране. Игрок с подсветкой ходит картами из веера. Передавайте карты открыто. Колода и сброс лежат рубашкой вверх. Чтобы сменить игрока, нажмите «Передать ход».',
        'All hands are visible on the shared screen. The highlighted player uses the fan. Give cards face up. The deck and discard pile stay face down. Choose End turn to change players.'):match?
      t('Побеждает тот, кто первым избавится от всех карт. За ход положите на открытую карту одну карту той же масти или того же достоинства. Если подходящей карты нет, возьмите одну из колоды. Ход сразу перейдёт к следующему игроку. Когда колода закончится, сброс перемешается, а верхняя карта останется на столе. Если нечем ходить и колода пуста, нажмите «Пас». Если все подряд спасуют, будет ничья.',
        'Be the first to empty your hand. Match the top card by suit or rank. If nothing fits, draw one card. This ends your turn. When the deck runs out, all cards below the top one are shuffled back in. Pass if you cannot play or draw. If everyone passes in a row, the game is a draw.'):
      t('Договоритесь о правилах за столом. В свой ход берите карты, выкладывайте их на стол, забирайте со стола или передавайте другим. В сбросе карты закрыты. Когда колода пуста, сброс можно перемешать. Передавайте ход вручную. Хозяин стола завершает партию.',
        'Agree on the rules together. On your turn, draw cards, place or pick up cards and pass them to others. Discards stay face down. Shuffle them into an empty deck. Pass the turn manually. The host can end the game.');
    html+='<details class="kc-info"><summary>'+(ui.icon?.('book')||'')+t('Как играть','How to play')+'</summary><p>'+rules+'</p></details>';
    if(!match && host && !v.done) {
      html+=local.kcFinish==='yes'?'<div class="kc-confirm">'+t('Завершить партию для всех? Ходы станут недоступны.','End the game for everyone? Players will no longer be able to act.')+
        '<div class="kc-actions">'+control(choose('kcFinish','no'),t('Отмена','Cancel'))+control(data({type:'finish'}),t('Завершить','End game'))+'</div></div>':
        '<div class="kc-actions">'+control(choose('kcFinish','yes'),t('Завершить партию','End game'))+'</div>';
    }
    return html+'</section>';
  }

  Object.assign(window.Games,{draughts,cards:cardsModule(false),match:cardsModule(true)});
})();
