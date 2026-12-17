'use strict';
// API 4 forms share the editor's undo history, validation, references and draft.
const HearthExtension=ui=>{
  const H=HearthFormat;
  const {t,term,el,div,span,note,button,field,selectBox,refsFor,num,pick,group,twin,drop,
    remember,changed,refresh,addLine,section,name,human,confirmAction,render}=ui;
  const options=keys=>keys.map(key=>[key,term(key)]);
  function chooser(key,title,values,selected,change){
    const select=selectBox(values,selected,value=>changed(()=>change(value)));
    select.dataset.key=key;
    return field(title,select);
  }
  function behaviors(r){
    const s=r.subject,settler=s==='settler';
    const targets=[['all',term('all')],...options(H.subjects[s]??[])];
    if(settler){
      for(let i=0;i<6;i++)targets.push(['role:'+i,t('V4_ROLE',term('role:'+i))]);
      for(let i=0;i<128;i++)targets.push(['person:'+i,t('V4_PERSON',i+1)]);
    }
    for(const k of H.behaviorKinds(s))for(const [id,title] of refsFor(k,'','','customOnly')){
      if(!targets.some(([v])=>v===id))targets.push([id,name(k)+' · '+title]);
    }
    function action(value){
      r.action=value;r.value=value==='prefer'?15:value==='pace'?100:4;
      if(value==='prefer')r.job='mine';else delete r.job;
    }
    const subject=chooser('subject',t('V4_SUBJECT'),options(Object.keys(H.subjects)),s,value=>{
      r.subject=value;delete r.target;
      if(!H.phases(value).includes(r.when))delete r.when;
      action(H.tactics(value)[0]);
    });
    const target=chooser('target',t('V4_TARGET'),targets,r.target??'all',value=>{
      r.target=value;
      if(!H.tactics(s,value).includes(r.action))action(H.tactics(s,value)[0]);
    });
    const [min,max]=H.tacticBounds(r.action);
    const value=num(r,'value',t(settler?'V4_VALUE':r.action==='pace'?'V4_SPEED':'V4_RADIUS'),min,max,settler?45:min,!settler);
    const box=div('stack v4-controls',twin(subject,target),
      twin(pick(r,'when',t('V4_WHEN'),options(H.phases(s)),'always'),
        chooser('action',t('ACTION'),options(H.tactics(s,r.target)),r.action,action)));
    if(settler)box.append(twin(pick(r,'job',t('V4_JOB'),H.professions),value),note(t('V4_PRIORITY')));
    else{
      box.append(value);
      if(r.action?.startsWith('focus'))box.append(note(t('V4_FOCUS')));
      if(r.action==='flee')box.append(note(t('V4_ANIMAL')));
    }
    return box;
  }
  function plan(r){
    const refs=refsFor('layouts'),box=group(section(name('layouts',true),'layouts'));
    const rows=r.variants??(r.layout?[r.layout]:[]);
    function write(next){
      delete r.layout;delete r.variants;
      if(next.length===1)r.layout=next[0];
      if(next.length>1)r.variants=next;
    }
    if(!rows.length)box.append(pick(r,'layout',name('layouts'),[['',t('DEFAULT')],...refs],'',true));
    else{
      rows.forEach((value,i)=>{
        const select=selectBox(refs.filter(([id])=>id===value||!rows.includes(id)),value,
          next=>changed(()=>write(rows.map((v,j)=>i===j?next:v))),name('layouts')+' '+(i+1));
        select.dataset.key='layout';
        box.append(div('line-edit',select,drop(()=>changed(()=>write(rows.filter((_,j)=>i!==j))))));
      });
      const more=refs.find(([id])=>!rows.includes(id));
      box.append(addLine(t('V4_NEXT'),()=>changed(()=>write([...rows,more[0]])),!more||rows.length===8));
      if(rows.length>1)box.append(note(t('V4_CYCLE')));
    }
    return box;
  }

  // One drag is one undo operation. The outer wall is locked. Moving an item
  // swaps it with an occupied destination so no required marker is lost.
  function board(r){
    let paint='#',pointer=null,previous=-1,stroke=false;
    const marks='#.@L?CGRS123'.split('');
    const brush=selectBox(marks.map(c=>[c,c+'  ·  '+term(c)]),paint,c=>paint=c);
    brush.dataset.key='brush';
    const grid=div('floor-grid');
    grid.setAttribute('role','group');grid.setAttribute('aria-label',t('V4_GRID'));
    function update(i,c){
      const b=grid.children[i];
      b.dataset.tile=c;b.textContent=c==='#'||c==='.'?'':c;
      b.title=term(c)+' · '+(i%17+1)+', '+(Math.floor(i/17)+1);
      b.setAttribute('aria-label',b.title);
    }
    function draw(i){
      if(i<0||i>=187||i%17===0||i%17===16||i<17||i>=170||i===previous)return;
      previous=i;
      const tiles=r.rows.join('').split(''),old=tiles[i];
      if(old===paint)return;
      if(!stroke){remember();stroke=true;}
      const src=tiles.indexOf(paint);
      if(!'#.'.includes(paint) && src!==-1){
        tiles[src]='#.'.includes(old)?'.':old;update(src,tiles[src]);
      }
      tiles[i]=paint;update(i,paint);
      r.rows=tiles.join('').match(/.{17}/g);refresh();
    }
    r.rows.join('').split('').forEach((c,i)=>{
      const b=button('',null,e=>{if(e.detail===0){stroke=false;previous=-1;draw(i);}},'tile');
      b.disabled=i%17===0||i%17===16||i<17||i>=170;
      grid.append(b);update(i,c);
    });
    function apply(e){
      const b=document.elementFromPoint(e.clientX,e.clientY);
      if(b?.parentNode!==grid)return;
      const i=Array.prototype.indexOf.call(grid.children,b);
      if(previous>=0 && '#.'.includes(paint)){
        const x=previous%17,y=Math.floor(previous/17),dx=i%17-x,dy=Math.floor(i/17)-y;
        const steps=Math.max(Math.abs(dx),Math.abs(dy));
        for(let j=1;j<steps;j++)draw(Math.round(y+j*dy/steps)*17+Math.round(x+j*dx/steps));
      }
      draw(i);
    }
    grid.addEventListener('pointerdown',e=>{
      if(pointer!==null||e.button!==0)return;
      pointer=e.pointerId;stroke=false;previous=-1;grid.setPointerCapture(pointer);apply(e);
    });
    grid.addEventListener('pointermove',e=>{if(pointer===e.pointerId && '#.'.includes(paint))apply(e);});
    grid.addEventListener('lostpointercapture',()=>pointer=null);
    return group(field(t('V4_TOOL'),brush),grid,note(t('V4_DRAW')));
  }
  function layouts(r){
    const select=selectBox(options(H.generators),r.generator,(value,node)=>{
      const set=()=>changed(()=>{
        r.generator=value;
        if(value==='fixed'){r.rows=HearthExamples.echoes().layouts[0].rows;delete r.loops;}
        else delete r.rows;
        if(value!=='maze')delete r.widen;
        if(value!=='cave')delete r.pockets;
      });
      if(r.rows){
        node.value=r.generator;
        confirmAction(t('V4_CONFIRM'),t('V4_REPLACE'),t('V4_CONFIRM'),set);
      }else set();
    });
    select.dataset.key='generator';
    const box=div('stack v4-controls',twin(field(t('V4_GENERATOR'),select),
      pick(r,'mirror',t('V4_MIRROR'),options(['none','x','y','both']),'none')));
    if(r.generator==='fixed')box.append(board(r));
    else{
      const loops=num(r,'loops',t('V4_LOOPS'),0,24,6);
      if(r.generator==='cave')box.append(twin(loops,num(r,'pockets',t('V4_POCKETS'),1,12,6)));
      else if(r.generator==='maze')box.append(twin(loops,num(r,'widen',t('V4_WIDEN'),0,100,0)));
      else box.append(loops);
    }
    box.append(note(t('V4_ATTACH')));
    return box;
  }
  // Keep the selected frame when changing languages and when a control
  // re-renders. Preview state is never serialized into the mod itself.
  const cursor=new WeakMap();
  function motionSelect(actions,current,onSelect,title){
    const list=selectBox(options(actions),current,onSelect,title);
    list.dataset.key='motion';
    const groups=new Map();
    for(const option of [...list.options]){
      const a=option.value;
      const tag=a.startsWith('trail')?'V4_UNDERGROUND':['idle','walk','run'].includes(a)?'V4_TRAVEL':
        ['carry','lift'].includes(a)?'V4_CARGO':['shoot','shotgun','sniper','melee','flinch'].includes(a)?'V4_COMBAT':'V4_LABOR';
      if(!groups.has(tag)){
        const group=el('optgroup');group.label=t(tag);list.append(group);groups.set(tag,group);
      }
      if(tag==='V4_UNDERGROUND' && actions.some(key=>!key.startsWith('trail')))option.textContent=t(tag)+' · '+term(a);
      groups.get(tag).append(option);
    }
    list.value=current;
    return list;
  }
  function skeletons(r){
    const focus=cursor.get(r)??{clip:0,key:0};cursor.set(r,focus);
    const actors=refsFor('actors'),enemies=refsFor('enemies'),box=div('stack v4-controls');
    const enemy=H.has(r,'enemy'),by=enemy?'enemy':H.has(r,'actor')?'actor':'slot';
    const bindings=[['slot',t('V4_BY_SLOT')],['enemy',name('enemies')]];
    if(actors.length || by==='actor')bindings.splice(1,0,['actor',name('actors')]);
    const source=selectBox(bindings,by,v=>{
      source.value=by;
      const compatible=v==='enemy'?H.enemyActions:H.rigActions;
      const kept=(r.clips??[]).filter(c=>compatible.includes(c.action));
      const apply=()=>changed(()=>{
        delete r[by];
        r[v]=v==='slot'?0:v==='enemy'?enemies[0][0]:actors[0][0];
        if(kept.length)r.clips=kept;
        else if(r.clips)r.clips=[{action:'trailIdle',keys:[{at:0,lean:3}]}];
        focus.clip=focus.key=0;
      });
      if(kept.length<(r.clips?.length??0))confirmAction(t('V4_REBIND'),t('V4_REPLACE'),t('V4_SWITCH'),apply);
      else apply();
    });
    source.dataset.key='source';
    const target=enemy?pick(r,'enemy',name('enemies'),enemies):by==='actor'?pick(r,'actor',name('actors'),actors):num(r,'slot',t('V3_SLOT'),0,35,0,true);
    box.append(twin(field(t('V4_SOURCE'),source),target),note(t(enemy?'V4_ENEMY_RIG':'V4_DRAW_RIG')));
    const props=el('details','rig-properties',el('summary','',t('V4_PROPORTIONS')));
    const fields=div('stack',note(t('V4_INHERIT')));
    for(const [part,title,members,min,max,base] of [
      ['bones','V4_RIG',H.bones,85,115,100],['limits','V4_LIMITS',['elbow','knee'],90,175,175]]){
      const values=r[part]??{};
      fields.append(section(t(title),'skeletons'));
      for(let i=0;i<members.length;i+=2){
        fields.append(twin(...members.slice(i,i+2).map(key=>{
          const item=num(values,key,term(key),min,max,base);
          item.querySelector('input').addEventListener('input',()=>{
            if(Object.keys(values).length)r[part]=values;else delete r[part];
            refresh();
          });
          return item;
        })));
      }
    }
    props.append(fields);props.open=Boolean(r.bones||r.limits);box.append(props);
    const clips=r.clips??[],available=(enemy?H.enemyActions:H.rigActions).filter(a=>!clips.some(c=>c.action===a));
    const moves=group(section(t('V4_MOVES'),'motions'));
    box.append(moves);
    if(available.length){
      const add=motionSelect(available,available[0],()=>{},t('V4_NEW_MOVE'));
      moves.append(div('twin',add,button(t('V4_NEW_MOVE'),'plus',()=>changed(()=>{
        focus.clip=clips.length;focus.key=0;
        (r.clips??=[]).push({action:add.value,keys:[{at:0,lean:3}]});
      }),'secondary')));
    }
    if(!clips.length)return box;
    focus.clip=Math.min(focus.clip,clips.length-1);
    const clip=clips[focus.clip],keys=clip.keys;
    function tabs(labels,key){
      return div('rig-tabs',...labels.map((title,i)=>{
        const b=button(title,null,()=>{focus[key]=i;if(key==='clip')focus.key=0;render();},'secondary');
        b.setAttribute('aria-pressed',String(focus[key]===i));return b;
      }));
    }
    const active=motionSelect(clips.map(c=>c.action),clip.action,v=>{
      focus.clip=clips.findIndex(c=>c.action===v);focus.key=0;render();
    },t('V4_ACTIVE'));
    active.dataset.key='clip';
    moves.append(div('field',span('',t('V4_ACTIVE')),div('rig-heading',active,drop(()=>changed(()=>{
      clips.splice(focus.clip,1);if(!clips.length)delete r.clips;focus.key=0;
    }),t('V4_DELETE_MOVE')))),note(t(H.singlePoses.includes(clip.action)?'V4_ONCE':'V4_ANGLES')));
    if(enemy || H.rigActions.indexOf(clip.action)>=10)moves.append(note(t('V4_BUILD')));
    if(!H.angles(clip.action).includes('leftArm'))moves.append(note(t('V4_GRIP')));
    focus.key=Math.min(focus.key,keys.length-1);
    const frame=keys[focus.key],timeline=tabs(keys.map(k=>k.at+'%'),'key');
    const del=drop(()=>changed(()=>keys.splice(focus.key,1)),t('V4_DELETE_KEY'));
    del.disabled=keys.length===1;
    moves.append(div('rig-heading',timeline,del));
    const phase=num(frame,'at',t('V4_PERCENT'),0,99,0,true);
    phase.querySelector('input').addEventListener('input',()=>timeline.children[focus.key].textContent=frame.at+'%');
    const values=[phase,...H.angles(clip.action).map(key=>num(frame,key,term(key),-30,30,0))];
    for(let i=0;i<values.length;i+=2)moves.append(twin(...values.slice(i,i+2)));
    moves.append(addLine(t('V4_NEW_KEY'),()=>changed(()=>{
      // Bisect the widest unoccupied interval, keeping the sequence ordered.
      let from=0,to=-1;
      for(let i=0;i<=keys.length;i++){
        const a=i?keys[i-1].at+1:0,b=i<keys.length?keys[i].at-1:99;
        if(b-a>to-from){from=a;to=b;}
      }
      const at=Math.ceil((from+to)/2);
      focus.key=keys.filter(k=>k.at<at).length;keys.splice(focus.key,0,{at});
    }),keys.length>=24));
    return box;
  }
  return {skeletons,layouts,behaviors,plan};
};
