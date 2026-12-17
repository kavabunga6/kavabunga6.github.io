'use strict';
// Visual controls edit only their own expression. Imported spelling and
// spacing in all other rows, including unrecognised drafts, stay untouched.
const HearthRules = ui => {
  const H=HearthFormat;
  const {t,el,div,span,note,button,square,field,textBox,selectBox,refsFor,localized,
    remember,changed,refresh,addLine,section,name,human}=ui;
  const caption=(op,mode)=> H.has(H.effects,op) && mode==='do'?t('ACTION_'+op):
    H.metrics.includes(op) || op==='person'?t('METRIC_'+op):op;
  const reference=(op,mode)=> {
    const source=mode==='do'?H.effectRefs:H.metricRefs;
    if(H.has(source,op))return source[op];
    if(['flag','set','add'].includes(op))return 'flag';
    if(op==='person')return 'person';
    return '';
  };
  function items(op,mode){
    const type=reference(op,mode);
    if(type==='person')return H.personal.map(k=>[k,t('PERSON_'+k)]);
    if(!type || type==='flag')return [];
    return refsFor(type,'','',op==='exists'?'facilities':type);
  }
  function options(op){
    if(op==='season')return H.seasons.map(k=>[k,human(k)]);
    const type=['known','exists','answered'].includes(op)?'bool':op;
    if(!['bool','approach','rhythm','choice'].includes(type))return null;
    return Array.from({length:H.metricLimit(op)+1},(_,i)=>[''+i,t('VALUE_'+type+'_'+i)+' · '+i]);
  }
  function operationList(mode,kind,row){
    if(mode==='do')return Object.keys(H.effects).filter(op=>kind==='scripts' || !['give','take'].includes(op));
    const list=H.metrics.filter(op=>mode==='when' || kind!=='scenarios' || !['choice','story'].includes(op));
    if(mode==='measure' && row.slot==='people')list.push('person');
    return list;
  }
  function edit(row,kind,mode,i,path){
    const measure=mode==='measure',condition=mode==='when',effect=mode==='do';
    const list=measure?null:row[mode];
    const get=()=>measure?row.measure:list[i];
    const set=value=>{if(measure)row.measure=value;else list[i]=value;};
    const p=H.expression(get(),mode);
    const card=div('rule-card');card.dataset.issue=path;card.dataset.mode=mode;
    const tools=div('actions rule-tools'),box=div('rule-entry');
    const literal=el('code','rule-code',get());
    const update=(input,action)=>{
      remember(input);action();
      if(input.dataset.part!=='target')set(H.format(p,mode));
      literal.textContent=get();refresh();
      input.setAttribute('aria-invalid',String((!input.value && input.dataset.part!=='target') || !input.validity.valid ||
        (input.dataset.part==='flag' && !/^[a-z][a-z0-9_-]{0,31}$/.test(input.value))));
    };
    const structured=()=>{
      tools.replaceChildren();
      box.replaceChildren();
      tools.append(square(t('RULE_ORIGINAL'),'code',source,'secondary'));
      const ops=operationList(mode,kind,row);
      if(!ops.includes(p.op) && !(measure && p.op==='person')){source();return;}
      if(!measure){
        const move=(delta,title,key)=>{
          const b=square(title,key,()=>changed(()=>{
            const [text]=list.splice(i,1);list.splice(i+delta,0,text);
          }),'secondary');
          b.disabled=i+delta<0 || i+delta>=list.length;return b;
        };
        if(effect && list.length>1)tools.append(move(-1,t('RULE_UP'),'up'),move(1,t('RULE_DOWN'),'down'));
        tools.append(square(t('REMOVE'),'close',()=>changed(()=>{
          list.splice(i,1);if(!list.length)delete row[mode];
        }),'secondary'));
      }
      const top=div('rule-fields '+(condition?'predicate':'assignment'));
      const opbox=selectBox(ops.map(op=>[op,caption(op,mode)]),p.op,next=>changed(()=>{
        const old=p.op;
        const prior=reference(old,mode),type=reference(next,mode);
        if(type!==prior)p.arg=type==='flag'?'visited':(items(next,mode)[0]?.[0]??'');
        if(condition){
          if(next==='season'){p.value='spring';p.test='==';}
          else if(options(next)){p.test='==';p.value='1';}
          else if(old==='season')p.value='1';
        }
        if(effect){
          const [min,max]=H.effects[next];
          if(!p.value || Number(p.value)<min || Number(p.value)>max)p.value='1';
        }
        p.op=next;set(H.format(p,mode));
      }));
      opbox.dataset.part='operation';opbox.dataset.key=mode;
      const title=field(t(effect?'RULE_EFFECT':'RULE_METRIC'),opbox);
      title.classList.add('operation');top.append(title);
      if(condition){
        const cmp=selectBox(H.comparisons.map(k=>[k,({'==':'=', '!=':'≠', '>=':'≥','<=':'≤'})[k]??k]),p.test,
          (v,n)=>update(n,()=>p.test=v));
        cmp.dataset.part='comparison';
        top.append(field(t('RULE_COMPARE'),cmp));
      }
      const variants=condition?options(p.op):null;
      const max=measure?Math.min(H.metricLimit(p.op),row.action==='deliver'?999:1000000):1000000;
      const range=effect?H.effects[p.op]:[measure?1:-1000000,max];
      const input=variants?selectBox(variants,p.value,(v,n)=>update(n,()=>p.value=v)):
        textBox(measure?row.target:p.value,(v,n)=>update(n,()=>{
          if(!measure)p.value=v;
          else if(v==='' && !n.validity.badInput)delete row.target;
          else row.target=v===''?'':Number(v);
        }),{min:range[0],max:range[1],placeholder:measure?'1':'',key:measure?'target':mode});
      input.dataset.part=measure?'target':'value';
      top.append(field(t(measure?'TARGET':effect?'RULE_CHANGE':'RULE_VALUE'),input));
      box.append(top);
      const ref=reference(p.op,mode);
      if(ref){
        const choices=items(p.op,mode);
        const arg=ref==='flag'?textBox(p.arg,(v,n)=>update(n,()=>p.arg=v),{max:32,placeholder:'visited'}):
          selectBox(choices,p.arg,(v,n)=>update(n,()=>p.arg=v));
        arg.dataset.part=ref==='flag'?'flag':'reference';
        box.append(field(ref==='flag'?t('RULE_FLAG'):ref==='person'?t('RULE_STATE'):name(ref),arg));
        if(ref!=='flag' && !choices.length)box.append(note(t('RULE_MISSING')));
      }
      if(measure && row.action==='deliver' && (p.op!=='stock'||row.target>999))box.append(note(t('RULE_STOCK_ONLY')));
    };
    function source(){
      const input=textBox(get(),(v,n)=>{remember(n);set(v);literal.textContent=v;refresh();},
        {max:measure?112:180,key:mode});
      input.autocapitalize='none';input.spellcheck=false;
      const done=button(t('RULE_STRUCTURED'),'sliders',()=>{
        const parsed=H.expression(get(),mode);
        if(!operationList(mode,kind,row).includes(parsed.op)){
          error.textContent=t('RULE_RAW_ERROR');input.focus();return;
        }
        Object.assign(p,parsed);structured();
      },'action-link');
      const error=note('');
      tools.replaceChildren();
      if(!measure)tools.append(square(t('REMOVE'),'close',()=>changed(()=>{
        list.splice(i,1);if(!list.length)delete row[mode];
      }),'secondary'));
      box.replaceChildren(field(t('RULE_ORIGINAL'),input),error,done);
      if(card.isConnected)input.focus();
    }
    const header=div('rule-header',literal,tools);
    if(!measure)header.prepend(span('rule-number',''+(i+1)));
    card.append(header,box);structured();
    return card;
  }
  function sequence(row,kind,mode,prefix=''){
    const condition=mode==='when';
    const box=div('rule-group',section(t(condition?'CONDITIONS':kind==='scripts'?'EFFECTS':'CONSEQUENCES'),condition?'sliders':'scripts'));
    if(condition)box.append(note(t('WHEN_HINT')));
    for(let i=0;i<(row[mode]?.length??0);i++)box.append(edit(row,kind,mode,i,prefix+mode+'['+i+']'));
    const add=addLine(t(condition?'WHEN_ADD':'DO_ADD'),()=>changed(()=>{
      (row[mode]??=[]).push(condition?'day >= 4':kind==='scripts'?'give core:wood 4':'mood 3');
    }),row[mode]?.length>=8);
    add.dataset.key=mode;box.append(add);
    return box;
  }
  function explain(text,mode){
    const {op,arg,test,value}=H.expression(text,mode);
    if(!(mode==='do'?H.has(H.effects,op):H.metrics.includes(op)))return text;
    const subject=arg?(items(op,mode).find(([key])=>key===arg)?.[1]??arg):'';
    const label=caption(op,mode)+(subject?' · '+subject:'');
    if(mode==='when')return label+' '+test+' '+(options(op)?.find(([key])=>key===value)?.[1]??value);
    return label+' '+(['mood','warmth','add','goodwill'].includes(op) && Number(value)>0?'+':'')+value;
  }
  function describe(row,kind,locale){
    const result=div('rule-summary');
    const list=(owner,mode)=> (owner[mode]??[]).map(line=>el('li','',explain(line,mode)));
    const conditions=list(row,'when');
    result.append(el('strong','',t('RULE_PREVIEW')),conditions.length?el('ul','',...conditions):note(t('RULE_UNCONDITIONAL')));
    if(kind==='events'){
      result.append(el('strong','',t('RULE_ANSWER_PREVIEW')));
      for(const key of ['a','b']){
        const answer=row[key];
        const title=el('strong','',localized(answer,'label','en',locale)||'—');
        title.dir='auto';title.lang=locale;
        const terms=[];
        for(const [field,amount,sign] of [['cost','amount','−'],['reward','count','+']]){
          if(!answer[field])continue;
          const item=refsFor('resources').find(([id])=>id===answer[field])?.[1]??answer[field];
          terms.push(el('li','',sign+answer[amount]+' · '+item));
        }
        terms.push(...list(answer,'do'));
        result.append(div('reply',div('reply-label',span('rule-number',key.toUpperCase()),title),
          terms.length?el('ul','',...terms):note(t('RULE_ALTERNATIVE'))));
      }
    }
    if(kind==='scripts'){
      result.append(note(t('RULE_SUMMARY',row.interval??1,row.chance??100,row.limit??1)),
        el('strong','',t('RULE_NEXT')),el('ol','',...list(row,'do')));
    }
    return result;
  }
  return {sequence,measure:(r,kind,path)=>edit(r,kind,'measure',0,path),describe};
};
