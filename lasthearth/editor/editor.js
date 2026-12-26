'use strict';
(() => {
  const H=HearthFormat, E=HearthExamples, A=HearthArchive;
  // Immutable maps let undo share asset buffers across ordinary field edits.
  let assets=new Map();
  let cachedAssets=assets,mediaRevision=null,mediaStatus='saved';
  const files=()=>[...assets.keys()].filter(key=>key!==A.manifest);
  const $=s=>document.querySelector(s), modal=$('#modal');
  const ROOT='project', CACHE='lasthearth:editor:1';
  const compact=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
  let en=false, doc=E.tea(), kind='resources', index=0, tab='fields', raw=null;
  let frame=0, brush=null, messageTimer, lintTimer, saved=true, issue=null, recentField=null;
  // Attached references never enter the exported document or browser draft.
  const library=new Map();
  let bundle=null,usesStorageResearch=false,usesRoadside=false,usesArmory=false,usesLargeRoster=false;
  const past=[],future=[];
  const t=(key,...values)=>HearthCopy.get(en,key,values);
  let editTag='en';
  const label=obj=>obj ? (localized(obj,'name','en') || obj.id || '…') : '…';
  const title=()=>localized(doc,'name','nameEn') || doc.id || '…';
  const elements=()=>kind===ROOT?[doc]:(doc[kind]??[]);
  const current=()=>elements()[index]??doc;
  const glyphs={
    drops:'M3 9h18v11H3zM3 9l2-5h14l2 5M12 9v5M3 12h18',
    enemies:'m4 3 6 4 9 10-2 2L6 9zM3 19 18 4l3-1-1 4L5 21zM3 15l6 6m6 0 6-6',
    dungeons:'M3 21v-9a9 9 0 1 1 18 0v9zm5 0v-9a4 4 0 1 1 8 0v9M3 12h5m8 0h5M12 3v5',
    encounters:'M3 20l5-5V9l6-5m-4 0h4v4M8 15h12m-4-4 4 4-4 4',
    behaviors:'M12 3v6m-7 5V9h14v5M3 14h4v6H3zM17 14h4v6h-4z',
    layouts:'M3 21V3h18v18H12v-8h4V8H9v8H7M3 21h5',
    skeletons:'M12 2a3 3 0 1 1 0 6 3 3 0 1 1 0-6ZM4 9l8 1 8-1m-8 1v5l-5 7m5-7 5 7',
    jobs:'M5 5h14v16H5zM9 3h6v4H9zM8 14l3 3 5-6',
    actors:'M4 20v-1a8 6 0 0 1 16 0v1M8 7a4 4 0 1 0 8 0 4 4 0 1 0-8 0',
    motions:'M4 4v16l16-8z',sounds:'M3 9v6h4l5 4V5L7 9zM16 8q4 4 0 8m3-11q6 7 0 14',
    up:'m6 15 6-6 6 6',
    translate:'M2 5h12M8 3v2M5 8c1 3 3 5 6 6M12 5c-1 5-4 9-9 12M12 21l5-12 5 12m-8-4h6',
    plus:'M12 5v14M5 12h14', open:'M3 19V5a1 1 0 0 1 1-1h5l3 3h7a1 1 0 0 1 1 1v2M3 19l3-9h16l-3 9H3z',
    download:'M4 16v4h16v-4M12 3v12m-5-5 5 5 5-5',help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6C12 12.5 12 13 12 14m0 3h.01',
    project:'m3 7 9-5 9 5-9 5zM3 7v10l9 5 9-5V7M12 12v10M7.5 4.5l9 5v4',
    pencil:'M4 16 17 3l4 4L8 20l-5 1zM14 6l4 4',chevron:'m9 6 6 6-6 6',down:'m6 9 6 6 6-6',
    close:'M5 5l14 14M19 5 5 19',trash:'M3 6h18M9 6V3h6v3m-10 0 1 15h12l1-15M10 10v7m4-7v7',
    copy:'M9 9h12v12H9zM15 5V3H3v12h2',draw:'m9 13 9-10q2-2 3 0t-1 4L11 16m-2-3C2 12 8 19 2 20q11 3 9-4Z',
    sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M6 4v6h5V4zM13 14v6h5v-6z',
    code:'M7 6 1 12l6 6m10-12 6 6-6 6M14 3l-4 18',resources:'M12 3v10M3 8l9 5 9-5M3 8l9-5 9 5v9l-9 5-9-5zM12 13v9',
    buildings:'M2 11 12 3l10 8M5 9v12h14V9M9 21v-7h6v7M16 5V3h3v5',
    research:'M9 3h6M10 3v6L3 20q0 1 2 1h14q2 0 2-1L14 9V3M7 14q3-2 5 0t5 0',
    recipes:'M4 4q4-2 8 1 4-3 9-1v15q-5-1-9 2-4-3-9-2V4zM12 5v16M6 8h3m-3 4h3m6-4h3m-3 4h3',
    sprites:'M3 3h18v18H3zM3 17l6-6 5 5 3-3 4 4M17 8a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
    plants:'M4 20 15 9M6 18C-3 4 16 7 21 3q0 20-15 15Z',
    biomes:'m2 19 7-14 5 9 4-6 5 11H2Zm4-8 3 2 3-2',
    animals:'M10 13q2-3 5 0l4 5q0 4-4 3l-3-1-3 1q-5 1-4-3ZM7 9a2 3 0 1 0-4 0 2 3 0 1 0 4 0m7-4a2 3 0 1 0-4 0 2 3 0 1 0 4 0m7 4a2 3 0 1 0-4 0 2 3 0 1 0 4 0',
    traits:'M12 21 3 11q-3-8 4-8 3 0 5 3 2-3 5-3 7 0 4 8Z',
    professions:'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7z',
    diseases:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
    factions:'M5 22V2m1 2c5-4 8 4 15 0v10c-7 4-10-4-15 0',
    events:'m12 2 3 7 7 3-7 3-3 7-3-7-7-3 7-3z',
    scripts:'m14 2-11 12h8l-1 8 11-13h-8z',
    scenarios:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16',
    widgets:'M4 20v-6h3v6zm7 0V4h3v16zm7 0V8h3v12z', eye:'M2 12Q12-4 22 12 12 28 2 12Zm14 0a4 4 0 1 1-8 0 4 4 0 0 1 8 0',
    check:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M8 12l3 3 5-6',alert:'M12 3 2 21h20ZM12 9v5m0 3h.01',
    undo:'m9 4-6 6 6 6M3 10h10q8 0 8 9',redo:'m15 4 6 6-6 6m6-6H11q-8 0-8 9',
    eraser:'m3 14 11-11 8 8-10 10H9Zm5-5 8 8m-4 4h10',more:'M5 11a1 1 0 1 0 0 2 1 1 0 1 0 0-2m7 0a1 1 0 1 0 0 2 1 1 0 1 0 0-2m7 0a1 1 0 1 0 0 2 1 1 0 1 0 0-2',
    chain:'m10 14 4-4M12 6l2-2a4 4 0 0 1 6 6l-4 4a4 4 0 0 1-5 0m1 4-2 2a4 4 0 0 1-6-6l4-4a4 4 0 0 1 5 0',
    coin:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7l4 5-4 5-4-5z',
    clock:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
    list:'M4 5h1m4 0h12M4 12h1m4 0h12M4 19h1m4 0h12',
    disk:'M4 3h13l4 4v14H3V3Zm3 0v7h9V3M8 21v-7h8v7',
    grid:'M3 3h18v18H3zM3 9h18M3 15h18M9 3v18m6-18v18'
  };
  const names=HearthCopy.names;
  const name=(key,plural=false)=>names[key][(en?1:0)+(plural?2:0)];
  const ru=HearthCopy.terms;
  function human(k){
    if(H.has(HearthCopy.arsenal,k))return HearthCopy.arsenal[k][en?1:0];
    if(k==='spec_storage_i')return t('STORAGE_I');
    if(k==='spec_storage_ii')return t('STORAGE_II');
    if(k==='spec_mining')return t('SPEC_MINING');
    if(k==='spec_silver_smelting')return t('SPEC_SILVER_SMELTING');
    if(/^music[1-6]$/.test(k))return t('MUSIC_SLOT',k.slice(5));
    if(!en && H.has(ru,k))return ru[k];
    return k==='transport'?'Trade':(k[0]?.toUpperCase()??'')+k.slice(1).replaceAll('_',' ');
  }
  const categoryName=k=>kind==='buildings' && (k==='crops'||k==='farm')?t('ORCHARD_FARM'):human(k);
  function el(tag,cls,...children) {
    const n=document.createElement(tag);
    if(cls) n.className=cls;
    for(const c of children) if(c!=null && c!==false) n.append(c);
    return n;
  }
  const div=(c,...a)=>el('div',c,...a),span=(c,...a)=>el('span',c,...a);
  const note=v=>el('p','inline-note',v);
  function icon(key) {
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const p=document.createElementNS(svg.namespaceURI,'path');
    svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','glyph');svg.setAttribute('aria-hidden','true');
    p.setAttribute('d',glyphs[key]??glyphs.project);svg.append(p);return svg;
  }
  function button(text,key,click,cls='',iconOnly=false) {
    const b=el('button',cls,key?icon(key):null,!iconOnly?text:null);
    b.type='button';
    if(iconOnly) {b.title=text;b.setAttribute('aria-label',text);}
    b.addEventListener('click',click);return b;
  }
  const square=(txt,key,fn,c='')=>button(txt,key,fn,'small-icon '+c,true);
  function flash(s) {
    clearTimeout(messageTimer);
    $('#notice').textContent=s;
    messageTimer=setTimeout(()=>$('#notice').replaceChildren(),4200);
  }
  function dialog(title,...children) {
    const h=el('h2','',title);h.id='modal-heading';
    modal.replaceChildren(div('dialog-heading',h,square(t('CLOSE'),'close',()=>modal.close())),
      div('dialog-content',...children));
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  function confirmAction(title,msg,action,run,destructive=false) {
    dialog(title,el('p','',msg),div('actions',
      button(t('CANCEL'),null,()=>modal.close(),'secondary'),
      button(action,destructive?'trash':null,()=>{modal.close();run();},destructive?'danger secondary':'primary')));
  }
  modal.addEventListener('click',e=>{
    if(e.target!==modal) return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) modal.close();
  });
  function choice(next,k=ROOT,i=0,media=new Map()) {
    assets=media;
    doc=next;raw=null;tab=typeof doc==='string'?'code':'fields';kind=k;index=i;frame=0;brush=null;
    recentField=null;
  }
  function save() {
    try {
      if(cachedAssets!==assets){
        const update=!!mediaRevision || !!assets.size;
        cachedAssets=assets;
        mediaRevision=assets.size?Date.now().toString(36)+Math.random().toString(36):null;
        mediaStatus=mediaRevision?'pending':'saved';
        const revision=mediaRevision;
        if(update)A.draft(revision?{revision,assets}:null).then(()=>finish('saved'),()=>finish('failed'));
        function finish(status){
          if(!revision || revision!==mediaRevision)return;
          mediaStatus=status;renderBottom();
        }
      }
      localStorage.setItem(CACHE,JSON.stringify({en,doc,kind,index,raw,editTag,mediaRevision}));
      saved=true;
    } catch { saved=false; }
  }
  async function restore(){
    try {
      const cached=JSON.parse(localStorage.getItem(CACHE));
      if(!cached)return;
      en=!!cached.en;
      if(typeof cached.editTag==='string' && H.tagPattern.test(cached.editTag))editTag=cached.editTag;
      const data=cached.doc;
      if(typeof data==='string') H.verify(data);
      else if(![2,3,4].includes(data?.api) || H.kinds.some(k=>k in data && !Array.isArray(data[k]))) return;
      choice(data);
      if(data.api>=3 && cached.mediaRevision){
        const stored=await A.draft().catch(()=>null);
        if(stored?.revision===cached.mediaRevision && stored.assets instanceof Map){
          assets=cachedAssets=stored.assets;mediaRevision=stored.revision;
        }
      }
      if(H.kinds.includes(cached.kind) && doc[cached.kind]?.[cached.index]) {kind=cached.kind;index=cached.index;}
      if(typeof cached.raw==='string') {raw=cached.raw;tab='code';}
    } catch {saved=false;}
  }
  function snapshot(){return {json:JSON.stringify({doc,kind,index,frame,tab,raw,editTag}),assets};}
  function remember(field=null) {
    if(field && field===recentField)return;
    recentField=field;
    past.push(snapshot());
    let budget=0,binary=0;
    const buffers=new Set();
    for(let i=past.length-1;i>=0;i--){
      budget+=past[i].json.length;
      for(const file of past[i].assets.values())if(file && !buffers.has(file)){
        buffers.add(file);binary+=file.length;
      }
      if(budget>3000000 || binary>A.expanded*2 || past.length-i>40){past.splice(0,i+1);break;}
    }
    future.length=0;
    historyState();
  }
  function historyState() {
    for(const b of document.querySelectorAll('.undo')) b.disabled=!past.length;
    for(const b of document.querySelectorAll('.redo')) b.disabled=!future.length;
  }
  function undo(back=true) {
    const stack=back?past:future;
    if(!stack.length)return;
    (back?future:past).push(snapshot());
    const step=stack.pop(),state=JSON.parse(step.json);assets=step.assets;
    ({doc,kind,index,tab,frame,raw,editTag}=state);
    recentField=brush=null;
    if(modal.open)modal.close();
    render();
  }
  function changed(edit) {remember();edit();render();}
  function canLeave(fn) {
    if(raw===null || typeof doc==='string' && raw===doc) {fn();return;}
    confirmAction(t('UNAPPLIED_CODE'),
      t('APPLY_THE_CODE_TO_KEEP_YOUR'),
      t('DISCARD'),()=>{raw=null;fn();},true);
  }
  function select(k,i=0,mode='fields') {
    canLeave(()=>{
      const mobile=matchMedia('(max-width:735px)').matches;
      if(modal.open)modal.close();
      kind=k;index=i;tab=mode;frame=0;recentField=brush=null;render();
      if(mobile || $('#workspace').getBoundingClientRect().top<0) window.scrollTo(0,0);
      const chosen=$('#tree .selected');
      if(chosen && chosen.clientHeight) {
        const base=$('#tree'), r=chosen.getBoundingClientRect(), box=base.getBoundingClientRect();
        if(r.bottom>box.bottom) base.scrollTop+=r.bottom-box.bottom+6;
        if(r.top<box.top) base.scrollTop-=box.top-r.top+6;
      }
    });
  }
  function validate() {
    clearTimeout(lintTimer);issue=null;bundle=null;usesStorageResearch=false;usesRoadside=false;usesArmory=false;usesLargeRoster=false;
    try{
      const pack=H.pack(raw??H.encode(doc),en);
      usesStorageResearch=!!pack.usesStorageResearch;
      usesRoadside=!!pack.usesRoadside;
      usesArmory=!!pack.usesArmory;
      usesLargeRoster=!!pack.usesLargeRoster;
      A.validate(pack.doc,assets,en);
      if(assets.size){
        // The exact compressed size is checked on export.
        pack.archiveBytes=1;pack.mediaBytes=[...assets.values()].reduce((sum,bytes)=>sum+(bytes?.length??0),0);
      }
      if(Object.keys(pack.requires).length)bundle=H.collection(pack,library,en);
    }
    catch(e){issue=e;}
    save();
  }
  function refresh() {
    clearTimeout(lintTimer);
    const status=$('#bottom .flex>span');
    if(status)status.textContent=t('SAVING');
    lintTimer=setTimeout(()=>{
      validate();
      renderInspector();renderBottom();
      const errorBox=$('#code-status');
      if(errorBox)errorBox.replaceChildren(checks());
    },180);
  }
  function newProject(){
    function use(sample,where=ROOT) {
      remember();choice(sample?sample():E.blank(en),where);
      modal.close();render();window.scrollTo(0,0);
      if(!sample) $('#editor input')?.focus();
    }
    dialog(t('NEW_MOD'),note(t('THIS_REPLACES_YOUR_DRAFT_DOWNLOAD_IT')),
      div('tile-grid',button(t('BLANK_MOD'),'plus',()=>use(false),'secondary'),
        button(t('TEA_HOUSE_EXAMPLE'),'recipes',()=>use(E.tea,'resources'),'secondary'),
        button(t('RULE_DEMOS'),'events',()=>use(E.letters,'events'),'secondary'),
        button(t('V4_DEMO'),'layouts',()=>use(E.echoes,'layouts'),'secondary'),
        button(t('ROAD_DEMO'),'encounters',()=>use(E.roadside,'encounters'),'secondary'),
        button(t('V3_DEMO'),'dungeons',()=>use(E.mine,'dungeons'),'secondary'),
        button(t('RULE_LINKED_DEMO'),'chain',()=>use(E.teaOrders),'secondary')),
      button(t('OPEN_A_FILE'),'open',()=>$('#upload').click(),'action-link'));
  }
  async function importMod(file) {
    if(!file)return;
    try {
      const {pack:data,assets:media}=await A.read(file,en,true);
      confirmAction(t('OPEN_MOD'),t('VALUE_0_WILL_REPLACE_YOUR_LOCAL_DRAFT',data.meta.name),
        t('OPEN'),()=>{
          remember();choice(data.doc,ROOT,0,media);render();
          window.scrollTo(0,0);
          flash(t('MOD_OPENED'));
        });
    } catch(e) {dialog(t('COULD_NOT_OPEN_FILE'),problem(e),note(t('YOUR_CURRENT_MOD_IS_UNCHANGED')));}
  }
  function problem(e) {
    return div('problem',el('strong','',e.path??t('FILE')),span('',e.message));
  }
  function applyCode() {
    if(raw===null)return true;
    try {
      const result=H.verify(raw,en);
      remember();choice(result.doc,ROOT,0,assets);
      render();return true;
    } catch(e) {issue=e;$('#code-status')?.replaceChildren(checks());$('#code-status')?.scrollIntoView({block:'center'});return false;}
  }
  function download() {
    if(document.activeElement?.dataset.key==='id') {
      document.activeElement.blur();
      if(modal.open)return;
    }
    if(raw!==null && !applyCode())return;
    validate();renderInspector();
    if(issue) {
      dialog(t('FIX_YOUR_MOD_BEFORE_DOWNLOADING'),problem(issue),
        button(t('GO_TO_PROBLEM'),'pencil',()=>{modal.close();jump();},'secondary'));
      return;
    }
    const source=H.encode(doc),pack=H.verify(source,en);
    if(bundle?.missing.size){
      confirmAction(t('PACK_UNRESOLVED'),missingFiles(),t('PACK_EXPORT'),()=>saveFile(source,pack.meta.id));return;
    }
    saveFile(source,pack.meta.id);
  }
  async function saveFile(source,id) {
    if(assets.size)try {
      const pack=H.pack(source,en);
      pack.mediaBytes=[...assets.values()].reduce((sum,bytes)=>sum+(bytes?.length??0),0);
      source=await A.zip(source,assets,en);
      pack.archiveBytes=6+4*Math.ceil(source.size/3);
      H.collection(pack,library,en);
    }
    catch(e){dialog(t('FIX_YOUR_MOD_BEFORE_DOWNLOADING'),problem(e));return;}
    const link=el('a');
    link.href=URL.createObjectURL(new Blob([source],{type:'application/octet-stream'}));
    link.download=id+'.lhmod';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    flash(t('IN_THE_GAME_GO_TO_MODS',link.download));
  }
  function help(){
    const catalog=[];
    if(document.documentElement.hasAttribute('data-catalog')){
      const link=el('a','catalog-link',icon('open'),t('BROWSE_MODS'));
      link.href=en?'workshop/en.html':'workshop/index.html';
      link.target='_blank';link.rel='noopener noreferrer';
      catalog.push(link);
    }
    dialog(t('INSTALL_YOUR_MOD'),
      el('ol','',...[
        t('EDIT_THE_EXAMPLE_OR_START_A'),
        t('ADD_ITEMS_AND_SPRITES_THE_CODE'),
        t('DOWNLOAD_THE_LHMOD_AND_MOVE_IT'),
        t('ENABLE_IT_AND_START_A_NEW')
      ].map(v=>el('li','',v))),
      note(t('ONE_DRAFT_IS_STORED_IN_THIS')),
      note(t('API_1_USES_THE_CODE_VIEW')),
      ...catalog,
      div('actions',button(t('RESET_DRAFT'),'trash',()=>confirmAction(t('RESET_DRAFT_2'),
        t('THIS_RESTORES_THE_EXAMPLE_DOWNLOAD_YOUR'),
        t('RESET'),()=>{choice(E.tea(),'resources');past.length=future.length=0;render();},true),'danger'),
        button(t('GOT_IT'),null,()=>modal.close(),'primary')));
  }
  $('#upload').addEventListener('change',e=>{importMod(e.target.files[0]);e.target.value='';});
  document.addEventListener('dragover',e=>{if(e.dataTransfer.types.includes('Files'))e.preventDefault();});
  document.addEventListener('drop',e=>{
    if(!e.dataTransfer.files.length)return;
    e.preventDefault();importMod(e.dataTransfer.files[0]);
  });
  document.addEventListener('pointerdown',()=>$('#notice').replaceChildren(),true);
  document.addEventListener('keydown',e=>{
    if(modal.open || !(e.ctrlKey||e.metaKey) || e.altKey)return;
    if(e.code==='KeyS'){e.preventDefault();download();}
    if(e.code==='KeyO'){e.preventDefault();$('#upload').click();}
    if(['INPUT','TEXTAREA'].includes(e.target.tagName))return;
    if(e.code==='KeyZ'||e.code==='KeyY'){e.preventDefault();undo(e.code==='KeyZ' && !e.shiftKey);}
  });
  window.addEventListener('pagehide',save);
  function fresh(k,base) {
    const ids=new Set((doc[k]??[]).map(d=>d.id));
    if(!ids.has(base))return base;
    for(let n=2;;n++){
      const v=base.slice(0,47-String(n).length)+'_'+n;
      if(!ids.has(v))return v;
    }
  }
  function add(k,size) {
    canLeave(()=>{
      const ids=['item','workshop','study','recipe','sprite','region','animal','plant','trait','profession','disease','faction','event','rule','story','indicator',
        'loot','enemy','dungeon','encounter','job','guide','motion','sound','habit','gait','plan'];
      const entry=E.entry(k,fresh(k,ids[H.kinds.indexOf(k)]),en,size);
      if(k==='skeletons')entry.slot=Array.from({length:36},(_,i)=>i).find(i=>!doc.skeletons?.some(s=>
        (s.slot??doc.actors?.find(a=>a.id===s.actor)?.slot)===i))??0;
      if(k==='actors')entry.slot=Array.from({length:36},(_,i)=>i).find(i=>!doc.actors?.some(a=>a.slot===i))??0;
      if(k==='motions')entry.actor=doc.actors?.[0]?.id??'';
      if(H.simple.includes(k))entry.file=files().find(path=>matchesMedia(k,path))??'';
      remember();(doc[k]??=[]).push(entry);
      select(k,doc[k].length-1,k==='sprites'?'art':'fields');
      if (k!=='sprites') {const first=$('#editor input');first?.focus();first?.select();}
    });
  }
  function addMenu(){
    if(typeof doc==='string') {newProject();return;}
    const nodes=[];
    for(const [section,items] of [
      [t('PRODUCTION'),['resources','buildings','research','recipes','sprites']],
      [t('WORLD_AND_PEOPLE'),['biomes','plants','animals','traits','professions','diseases']],
      [t('STORIES'),['events','scripts','factions','scenarios','widgets']],
      ...(doc.api>=4?[[t('V4_SECTION'),H.extension]]:[]),
      ...(doc.api>=3?[[t('V3_TITLE'),H.advanced.slice(0,5)],[t('V3_ART'),H.advanced.slice(5)]]:[])
    ]) {
      nodes.push(div('overline',section),div('tile-grid',...items.map(k=>button(name(k),k,()=>k==='sprites'?newSprite(false):add(k),'secondary'))));
    }
    if(doc.api===2)nodes.push(button(t('V3_UPGRADE'),'plus',()=>{changed(()=>doc.api=3);addMenu();},'secondary'));
    if(doc.api<4)nodes.push(button(t('V4_UPGRADE'),'plus',()=>{changed(()=>doc.api=4);addMenu();},'secondary'));
    dialog(t('ADD_TO_MOD'),...nodes);
  }
  function duplicate(){
    canLeave(()=>{
      const copy=structuredClone(current());
      copy.id=fresh(kind,copy.id);
      if(kind!=='sprites' && !H.noArt.includes(kind) && !copy.sprite && doc.sprites?.some(s=>s.id===current().id)) copy.sprite=current().id;
      remember();doc[kind].splice(index+1,0,copy);select(kind,index+1);
    });
  }
  function remove() {
    const uses=links(kind,current().id);
    confirmAction(t('DELETE_ITEM'),label(current())+' · '+(uses.length?
      t('LINKED_ITEMS_0_UPDATE_THEM_BEFORE',uses.length):
      t('THIS_ITEM_WILL_BE_REMOVED_FROM')),t('DELETE'),()=>{
        remember();doc[kind].splice(index,1);
        if(!elements().length) {delete doc[kind];kind=ROOT;}
        raw=null;select(kind,Math.min(index,elements().length-1));
      },true);
  }
  // Walk reference fields only. Names, text and descriptions never participate in a rename.
  function refs(scan,write=false) {
    for(const k of H.kinds) for (const [i,item] of (doc[k]??[]).entries()) {
      if(k==='sprites')continue;
      const row=write?item:structuredClone(item);
      const at=(group,value)=>scan(group,value,k,i)??value;
      function field(r,f,group){if(r[f])r[f]=at(group,r[f]);}
      function goods(r,f) {
        if(!r[f] || typeof r[f]!=='object')return;
        const pairs=Object.entries(r[f]).map(([key,n])=>[at('resources',key),n]);
        if(new Set(pairs.map(([key])=>key)).size===pairs.length) r[f]=Object.fromEntries(pairs);
      }
      function metric(s){
        const [key,...v]=s.split('.');
        const groups={known:'research',exists:'buildings',stock:'resources',story:'scenarios',choice:'events',answered:'events',goodwill:'factions'};
        if(!v.length || !H.has(groups,key))return s;
        return key+'.'+at(groups[key],v.join('.'));
      }
      function action(r) {
        if(r.do) r.do=r.do.map(line=>line.replace(/^(\s*)(give|take|goodwill|sick)( +)(\S+)/,(_,a,b,c,v)=>
          a+b+c+at(b==='goodwill'?'factions':b==='sick'?'diseases':'resources',v)));
      }
      if(row.sprite) field(row,'sprite','sprites');
      else if(!H.noArt.includes(k) && doc.sprites?.some(s=>s.id===row.id)) {
        const updated=at('sprites',row.id);
        if(updated!==row.id) row.sprite=updated;
      }
      field(row,'station','buildings');field(row,'research','research');field(row,'biome','biomes');
      field(row,'resource','resources');field(row,'recipe','recipes');field(row,'actor','actors');
      if(k==='skeletons')field(row,'enemy','enemies');
      field(row,'dungeon','dungeons');field(row,'layout','layouts');
      if(row.variants)row.variants=row.variants.map(id=>at('layouts',id));
      if(k==='behaviors' && row.target && row.target!=='all' && !H.subjects[row.subject]?.includes(row.target)
          && !/^(?:person|role):\d+$/.test(row.target)){
        const key=row.target.split(':').at(-1);
        const groups=H.behaviorKinds(row.subject);
        field(row,'target',groups.find(group=>doc[group]?.some(o=>o.id===key))??groups[0]);
      }
      field(row,'guard','enemies');
      for(const key of ['drop','clue','cache','gate','relic'])field(row,key,'drops');
      if(row.guards)row.guards=row.guards.map(id=>at('enemies',id));
      if(k==='factions') field(row,'cost','resources');
      else goods(row,'cost');
      for(const f of ['input','output','supplies'])goods(row,f);
      field(row,'reward','resources');
      if(row.requires) row.requires=row.requires.map(v=>at('research',v));
      for(const r of [row.a,row.b]) if(r) {
        field(r,'cost','resources');field(r,'reward','resources');action(r);
      }
      if(Array.isArray(row.when))row.when=row.when.map(s=>s.replace(/^(\s*)(\S+)/,(_,a,b)=>a+metric(b)));
      action(row);
      if(row.measure)row.measure=metric(row.measure);
      for(const step of row.steps??[]) {
        step.measure=metric(step.measure);goods(step,'reward');
      }
    }
  }
  function links(group,id) {
    const found=new Map();
    if(group===ROOT || typeof doc==='string')return [];
    refs((g,v,k,i)=>{
      if(group===g && (v===id || v===doc.id+':'+id))found.set(k+i,[k,i]);
    });
    return [...found.values()];
  }
  function rename(v) {
    const r=current(),old=r.id;
    if(v===old)return;
    if(!H.namePattern.test(v) || (kind===ROOT?['core','lasthearth.collection'].includes(v)||H.has(doc.requires??{},v):elements().some(o=>o.id===v))){
      dialog(t('ID_UNCHANGED'),
        note(t('CHOOSE_A_UNIQUE_ID_UP_TO')));
      return;
    }
    remember();
    refs((g,key)=>{
      if(kind===ROOT) return key.startsWith(old+':')?v+key.slice(old.length):key;
      if(g===kind) return key===old?v:key===doc.id+':'+old?doc.id+':'+v:key;
    },true);
    if(kind!==ROOT && kind!=='sprites' && !H.noArt.includes(kind) && !r.sprite && doc.sprites?.some(s=>s.id===old))r.sprite=old;
    // refs() can replace a whole instruction list or ingredient map.
    // Rebind form callbacks so an edit immediately after renaming still
    // changes the active document, including a self-reference.
    r.id=v;render();
  }
  function renderTop() {
    document.title='LastHearth · '+t('MOD_EDITOR');
    document.documentElement.lang=en?'en':'ru';
    const logo=el('img');logo.src='hearth.svg';logo.alt='';
    const open=()=>$('#upload').click();
    const file=t('OPEN'),exp=t('EXPORT_LHMOD');
    const lang=button(en?'RU':'EN',null,()=>{en=!en;render();},'lang');
    lang.title=lang.ariaLabel=t('VALUE_');
    $('#top').replaceChildren(div('navbar',div('brand',logo,'LastHearth'),div('navtitle',t('MOD_EDITOR_2')),
      div('spacer'),div('actions',
        button(t('NEW'),'plus',newProject,'new-label'),
        square(t('NEW_MOD'),'plus',newProject,'new-icon'),
        button(file,'open',open,'import-label secondary'),square(file,'open',open,'import-icon secondary'),
        button(exp,'download',download,'primary export-label'),square(exp,'download',download,'export-icon primary')),
      div('actions options',lang,square(t('INSTALL_A_MOD'),'help',help))));
  }
  function colour(s) {return s.length===9?'#'+s.slice(3)+s.slice(1,3):s;}
  function spriteFor(obj,k){
    if(k==='sprites')return obj;
    if(!obj || k===ROOT || H.noArt.includes(k))return null;
    const id=obj.sprite??obj.id;
    return doc.sprites?.find(s=>s.id===id || doc.id+':'+s.id===id);
  }
  // An attached sprite may be previewed, but the studio never receives a
  // mutable reference to a file belonging to a different project.
  function externalSprite(obj){
    if(!obj?.sprite?.includes(':'))return;
    const [owner,id]=obj.sprite.split(':');
    if(H.has(doc.requires??{},owner))return library.get(owner)?.index?.get('sprites')?.get(id);
  }
  function draw(canvas,s,n) {
    const f=s.frames[n],g=canvas.getContext('2d');
    g.clearRect(0,0,canvas.width,canvas.height);
    for(let y=0;y<f.length;y++)for(let x=0;x<f[y].length;x++){
      const c=f[y][x];
      if(c!=='.') {g.fillStyle=colour(s.palette[c]);g.fillRect(x,y,1,1);}
    }
  }
  let animations=[],animationTimer;
  function thumbnail(obj,k,size=28,animate=false,n=0) {
    const s=spriteFor(obj,k)??externalSprite(obj);
    if(!s)return span('thumb',icon(k));
    const canvas=el('canvas');
    canvas.width=s.frames[0][0].length;canvas.height=s.frames[0].length;
    const scale=size/Math.max(canvas.width,canvas.height);
    canvas.style.width=canvas.width*scale+'px';canvas.style.height=canvas.height*scale+'px';
    canvas.setAttribute('aria-hidden','true');
    draw(canvas,s,n);
    if(animate && s.frames.length>1 && !motion.matches){
      animations.push({canvas,s,n});
      animationTimer??=setInterval(advance,33);
    }
    return span('thumb',canvas);
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)');
  function advance(){
    animations=animations.filter(a=>a.canvas.isConnected);
    if(!animations.length || document.hidden || motion.matches){
      clearInterval(animationTimer);animationTimer=null;
      return;
    }
    for(const a of animations){
      const n=motion.matches?0:Math.floor(performance.now()*(a.s.fps??4)/1000)%a.s.frames.length;
      if(n!==a.n && a.canvas.offsetWidth){draw(a.canvas,a.s,n);a.n=n;}
    }
  }
  document.addEventListener('visibilitychange',()=>{
    if(!document.hidden && !motion.matches && animations.length)animationTimer??=setInterval(advance,33);
  });
  motion.addEventListener('change',()=>{renderBar();renderInspector();});
  function treeParts(){
    if(typeof doc==='string')return [div('panel-pad stack',el('h2','',t('LEGACY_MOD')),note(t('EDIT_API_1_RULES_DIRECTLY_IN')),button(t('NEW_MOD'),'plus',newProject,'secondary'))];
    const project=button('',null,()=>select(ROOT),'project'+(kind===ROOT?' current':''));
    project.append(span('project-icon',icon('project')),div('project-info',el('strong','cut',title()),el('small','cut',t('MOD')+' · v'+doc.version)),icon('pencil'));
    project.title=t('MOD_PROPERTIES');
    const body=div('tree-body');
    for(const k of H.kinds) {
      if(k==='sprites' || !doc[k]?.length)continue;
      const create=square(t('ADD')+' · '+name(k),'plus',()=>add(k));
      body.append(div('tree-heading',div('overline',name(k,true),span('count',String(doc[k].length))),create));
      for(const [i,row] of doc[k].entries()) {
        const selected=k===kind && index===i;
        const b=button('',null,()=>select(k,i),'tree-row'+(selected?' selected':''));
        b.append(thumbnail(row,k),span('cut',label(row)));
        b.title=label(row);
        if(selected){b.append(icon('chevron'));b.setAttribute('aria-current','true');}
        body.append(b);
      }
    }
    if(!body.children.length)body.append(div('panel-pad',note(t('ADD_THE_FIRST_ITEM_TO_YOUR'))));
    const art=button('',null,artList,'tree-row'+(kind==='sprites'?' selected':''));
    art.append(span('thumb',icon('sprites')),span('cut',name('sprites',true)),span('count',String(doc.sprites?.length??0)));
    const end=div('tree-end group',art,button(t('ADD_ITEM'),'plus',addMenu));
    return [project,body,end];
  }
  function renderTree() {
    const tree=$('#tree'),scroll=tree.scrollTop;
    tree.replaceChildren(div('panel',...treeParts()));
    tree.scrollTop=scroll;
    $('.nav-mobile')?.remove();
    const menu=button('',null,()=>dialog(t('MOD_CONTENTS'),...treeParts(),button(t('NEW_MOD'),'plus',newProject,'secondary')),'open-tree');
    menu.append(icon('list'),span('cut',typeof doc==='string'?'API 1':title()),icon('down'));
    const mobile=div('nav-mobile',menu,square(t('ADD_ITEM'),'plus',addMenu,'secondary gold'));
    $('main').prepend(mobile);
  }
  function artList(){
    const nodes=(doc.sprites??[]).map((s,i)=>{
      const b=button('',null,()=>select('sprites',i,'art'),'secondary');
      b.append(thumbnail(s,'sprites',34),span('cut',s.id));return b;
    });
    dialog(name('sprites',true),nodes.length?div('tile-grid',...nodes):note(t('THIS_MOD_HAS_NO_SPRITES_YET')),
      button(t('NEW_SPRITE'),'plus',()=>newSprite(false),'secondary'));
  }
  function more() {
    const b=[button(t('UNDO'),'undo',()=>undo(),'secondary undo'),button(t('REDO'),'redo',()=>undo(false),'secondary redo')];
    if(kind!==ROOT) {
      b.push(button(t('DUPLICATE'),'copy',duplicate,'secondary'));
      for(const [step,txt] of [[-1,t('MOVE_UP')],[1,t('MOVE_DOWN')]]) {
        const target=index+step;
        if(target>=0 && target<elements().length) b.push(button(txt,'list',()=>canLeave(()=>{
          modal.close();changed(()=>{const a=elements();a.splice(target,0,...a.splice(index,1));index=target;});
        }),'secondary'));
      }
      b.push(button(t('DELETE'),'trash',()=>canLeave(remove),'secondary danger'));
    }
    dialog(t('ACTIONS'),...b);
    historyState();
  }
  function renderBar(){
    const legacy=typeof doc==='string';
    const controls=div('actions',square(t('UNDO'),'undo',()=>undo(),'undo'),
      square(t('REDO'),'redo',()=>undo(false),'redo optional'),
      square(t('ACTIONS'),'more',more));
    const titleText=legacy?'API 1':kind===ROOT?t('MOD_PROPERTIES'):label(current());
    const preview=button(t('PREVIEW'),null,()=>dialog(t('PREVIEW'),...inspectorParts()),'preview-chip',true);
    preview.append(thumbnail(current(),kind,46,true),icon('eye'));
    const row=div('title-row',preview,
      div('title-main',div('overline',icon(kind),legacy?t('RULES'):name(kind)),el('h1','',titleText)),controls);
    const tabs=div('tabs');
    for(const [mode,key,text] of [['fields','sliders',t('PROPERTIES')],['art','draw',t('SPRITE')],['languages','translate',t('LANGUAGES')],['code','code',t('CODE')]]) {
      if(legacy && mode!=='code' || mode==='art' && kind===ROOT || mode==='languages' && kind==='sprites' ||
          mode==='art' && H.noArt.includes(kind) || mode==='languages' && H.simple.includes(kind))continue;
      const b=button(text,key,()=>{if(mode!==tab)select(kind,index,mode);},'tab');
      b.setAttribute('aria-pressed',String(tab===mode));tabs.append(b);
    }
    $('#bar').replaceChildren(row,tabs);historyState();
  }
  function jump(){
    if(modal.open)modal.close();
    if(raw!==null || typeof doc==='string'){$('.code')?.focus();return;}
    const path=issue?.path??'';
    const match=path.match(/^(\w+)\[(\d+)\]/);
    if(match && doc[match[1]]?.[+match[2]]) {
      const mode=match[1]==='sprites' && !path.endsWith('.id')?'art':'fields';
      select(match[1],+match[2],mode);
    } else select(ROOT);
    const subpath=match?path.slice(match[0].length+1):path;
    const exact=Array.from($('#editor').querySelectorAll('[data-issue]')).find(el=>el.dataset.issue===subpath);
    if(exact){
      exact.querySelector('input,select')?.focus();exact.scrollIntoView({block:'center'});return;
    }
    if(path.startsWith('requires')){
      const section=$('#editor .packages');
      if(section){section.open=true;section.scrollIntoView({block:'center'});}
      return;
    }
    const key=subpath.split(/[.[]/)[0];
    const input=Array.from($('#editor').querySelectorAll('[data-key]')).find(el=>el.dataset.key===key);
    if(input){input.closest('details')?.setAttribute('open','');input.focus();input.scrollIntoView({block:'center'});}
  }
  function checks(){
    const total=H.bytes(raw??H.encode(doc));
    const box=div('checks');
    if(issue) {
      const b=button('',null,jump,'problem');
      b.append(div('flex',icon('alert'),issue.path??t('ERROR')),span('',issue.message));box.append(b);
    }else if(bundle?.missing.size)box.append(div('flex gold',icon('alert'),el('strong','',t('PACK_PARTIAL'))));
    else box.append(div('flex good',icon('check'),el('strong','',t('VALIDATION_PASSED'))));
    box.append(el('small','',t('FILE')+' · '+compact.format(total/1024)+' / 512 '+t('KIB')+' · API '+(doc.api??1)));
    if(usesStorageResearch || bundle?.usesStorageResearch)box.append(note(t('STORAGE_VERSION')));
    if(usesLargeRoster || bundle?.usesLargeRoster)box.append(note(t('LARGE_ROSTER_VERSION')));
    if(usesArmory || bundle?.usesArmory)box.append(note(t('ARMORY_VERSION')));
    else if(usesRoadside || bundle?.usesRoadside)box.append(note(t('ROAD_VERSION')));
    if(bundle){
      if(bundle.missing.size)box.append(note(missingFiles()));
      else box.append(div('load-order',el('strong','',t('PACK_ORDER')),el('ol','',
        ...[...bundle.ordered.values()].map(p=>el('li','',p.meta.id+' · '+p.meta.version)))));
      box.append(button(t('PACK_CHECK'),'chain',showPackages,'action-link'));
    }
    return box;
  }
  function inspectorParts(){
    const parts=[];
    if(typeof doc!=='string') {
      const row=current(),d=div('description');
      const graphic=div('backdrop',div('overline',icon('eye'),t('IN_GAME')),thumbnail(row,kind,128,true));
      const locale=tab==='languages'?editTag:(en?'en':'ru');
      const heading=el('h2','',localized(row,'name',kind===ROOT?'nameEn':'en',locale)||row.id);
      heading.dir='auto';heading.lang=locale;
      const category=row.category?categoryName(row.category):name(kind);
      d.append(heading,span('badge',icon(kind),category));
      for(const field of kind==='events'?['description','text']:['description']){
        const desc=localized(row,field,field+'En',locale);
        if(!desc)continue;
        const detail=el('p','',desc);detail.lang=locale;detail.dir='auto';d.append(detail);
      }
      if(['events','scripts','widgets','diseases','encounters'].includes(kind))d.append(rules.describe(row,kind,locale));
      const stats=el('dl','stats');
      function stat(text,key,value) {
        stats.append(div('',el('dt','',text),el('dd','',icon(key),String(value))));
      }
      if(kind==='resources') {
        stat(t('PRICE'),'coin',row.price??1);
        stat(t('AT_START'),'project',row.start??0);
      } else if (['research','buildings','recipes'].includes(kind)) {
        stat(t('WORK'),'clock',(row.seconds??(kind==='research'?60:15)) + t('S'));
        if(kind==='buildings')stat(t('TYPE'),'buildings',human(row.type??'station'));
        else if(kind==='recipes')stat(t('YIELD'),'project',Object.values(row.output??{}).reduce((a,b)=>a+b,0));
        else stat(t('PREREQUISITES'),'research',row.requires?.length??0);
      } else if(kind==='sprites') {
        stat(t('SIZE'),'grid',row.frames[0][0].length+' × '+row.frames[0].length);
        stat(t('FRAMES'),'sprites',row.frames.length);
      } else if(kind===ROOT) {
        stat(t('ITEMS'),'project',H.kinds.reduce((s,k)=>s+(doc[k]?.length??0),0)-(doc.sprites?.length??0));
        stat(name('sprites',true),'sprites',doc.sprites?.length??0);
      }
      if(stats.children.length)d.append(stats);
      parts.push(div('panel preview',graphic,d));
      const linked=links(kind,row.id);
      if(linked.length) {
        const panel=div('panel panel-pad group',div('subheading',icon('chain'),t('USED_BY')));
        for(const [k,i] of linked) {
          const obj=doc[k][i], b=button('',null,()=>select(k,i),'link-row');
          b.append(thumbnail(obj,k,26),div('meta',el('small','cut',name(k)),el('strong','cut',label(obj))),icon('chevron'));
          panel.append(b);
        }
        parts.push(panel);
      } else if(kind==='recipes' || kind==='buildings') {
        const panel=div('panel panel-pad group',div('subheading',icon('chain'),t('REQUIREMENTS')));
        for(const [g,id] of [['research',row.research],['buildings',row.station],...Object.keys(row.input??row.cost??{}).map(v=>['resources',v])]) {
          if(!id)continue;
          const i=doc[g]?.findIndex(x=>x.id===id || doc.id+':'+x.id===id)??-1;
          if(i>=0) {
            const b=button('',null,()=>select(g,i),'link-row');
            b.append(thumbnail(doc[g][i],g,26),span('cut',label(doc[g][i])),icon('chevron'));panel.append(b);
          } else panel.append(div('flex',icon(g),span('cut',id.startsWith('core:')?human(id.slice(5)):id)));
        }
        if(panel.children.length>1)parts.push(panel);
      }
    }
    parts.push(div('panel panel-pad',checks()));return parts;
  }
  function renderInspector(){
    $('#inspector').replaceChildren(...inspectorParts());
    $('.mobile-status')?.remove();
    if(tab!=='code')$('#workspace').append(div('mobile-status',checks()));
  }
  function renderBottom(){
    $('#bottom').replaceChildren(div('flex',
      span('flex '+(saved && mediaStatus!=='failed'?'':'warn'),icon(saved?'disk':'alert'),
        t(!saved?'DOWNLOAD_YOUR_FILE_DRAFT_NOT_SAVED':mediaStatus==='pending'?'SAVING':mediaStatus==='failed'?'ZIP_DRAFT':'DRAFT_SAVED_IN_THIS_BROWSER')),
      span('footer-info',t('FOR_NEW_LASTHEARTH_COLONIES')),
      button(t('HOW_TO_INSTALL_A_MOD'),'help',help)));
  }
  function field(title,node,hint=''){
    const caption=span('',title,hint?el('small','',hint):null);
    const wrap=el('label','field',caption,node);
    return wrap;
  }
  function textBox(v,fn,opts={}) {
    const n=el(opts.long?'textarea':'input');
    if(opts.min!=null) {
      n.type='number';n.step='1';n.min=opts.min;n.max=opts.max;n.inputMode=opts.min<0?'text':'numeric';
    } else if(opts.max)n.maxLength=opts.max;
    if(opts.placeholder)n.placeholder=opts.placeholder;
    n.value=String(v??'');
    n.autocomplete='off';
    if(opts.key)n.dataset.key=opts.key;
    if(opts.aria)n.setAttribute('aria-label',opts.aria);
    if(opts.long)n.rows=opts.rows??3;
    n.addEventListener(opts.commit?'change':'input',()=>fn(n.value,n));
    n.addEventListener('blur',()=>{recentField=null;});
    return n;
  }
  function line(obj,k,caption,max,opts={}) {
    const input=textBox(obj[k],(v,n)=>{
      if(k==='id'){rename(v.trim());n.value=obj.id;return;}
      remember(n);
      if(v==='' && opts.optional && !n.validity.badInput)delete obj[k];
      else if(opts.min!=null)obj[k]=v===''?'':Number(v);
      else obj[k]=v;
      if(['name','nameEn','en','version'].includes(k)){
        renderTree();
        if(kind!==ROOT)$('#bar h1').textContent=label(current());
      }
      refresh();
    },{...opts,max,key:k,commit:k==='id'});
    if(k==='id') {
      input.spellcheck=false;
      input.autocapitalize='none';
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();input.blur();}});
    }
    const hint=opts.counter?String(input.value.length)+' / '+max:opts.hint;
    const f=field(caption,input,hint);
    if(opts.counter)input.addEventListener('input',()=>f.querySelector('small').textContent=input.value.length+' / '+max);
    return f;
  }
  function num(obj,k,title,min,max,base,required=false) {
    return line(obj,k,title,max,{min,placeholder:String(base??min),optional:!required});
  }
  function selectBox(options,value,fn,aria='') {
    const n=el('select');if(aria)n.setAttribute('aria-label',aria);
    let known=false;
    for(const entry of options) {
      const [v,txt]=Array.isArray(entry)?entry:[entry,human(entry)];
      const o=el('option','',txt);o.value=v;if(value===v)known=true;n.append(o);
    }
    if(!known && value!=null && value!=='') {
      const o=el('option','',value);
      o.value=value;n.append(o);
    }
    n.value=value??'';
    n.addEventListener('change',()=>fn(n.value,n));
    return n;
  }
  function pick(obj,key,caption,options,base='',rerender=false){
    const sel=selectBox(options,obj[key]??base,v=>{
      remember();if(v==='')delete obj[key];else obj[key]=v;
      if(rerender)render();else refresh();
    });
    sel.dataset.key=key;
    return field(caption,sel);
  }
  function refsFor(k,empty='',value='',base=k) {
    const values=[];
    if(empty)values.push(['',empty]);
    for(const v of (doc[k]??[])) {
      if(k==='research' && v===current())continue;
      values.push([v.id,label(v)+(label(v)===v.id?'':' · '+v.id)]);
    }
    for(const owner of Object.keys(doc.requires??{})){
      const pack=library.get(owner);
      for(const row of pack?.index?.get(k)?.values()??[]){
        const id=owner+':'+row.id;
        values.push([id,label(row)+' · '+id]);
      }
    }
    for(const id of H.core[base]??[])values.push(['core:'+id,coreLabel(base,id)+' · core:'+id]);
    if(value && !values.some(([id])=>id===value))values.push([value,value]);
    return values;
  }
  const twin=(...a)=>div('twin',...a), group=(...a)=>div('group',...a);
  const section=(title,key)=>div('subheading',icon(key),title);
  function details(text,...nodes) {
    return el('details','divided',el('summary','',text),div('subform',...nodes));
  }
  const drop=(fn,txt=t('REMOVE'))=>square(txt,'close',fn,'secondary');
  function addLine(title,fn,disabled=false){
    const b=button(title,'plus',fn,'action-link');b.disabled=disabled;return b;
  }
  function amountEditor(row,key,title,small=false,optional=false) {
    const pairs=Object.entries(row[key]??{});
    const options=refsFor('resources');
    const box=group(div('caption',title));
    for (const [k,v] of pairs) {
      const pick=selectBox(options.filter(([id])=>id===k || !H.has(row[key],id)),k,value=>{
        changed(()=>{row[key]=Object.fromEntries(pairs.map(([id])=>[id===k?value:id,row[key][id]]));});
      },title+' · '+k);
      pick.dataset.key=key;
      const amt=textBox(v,(value,n)=>{
        remember(n);row[key][k]=value?Number(value):'';refresh();
      },{min:1,max:small?100:999,aria:t('AMOUNT')+' · '+k});
      box.append(div('mapping',pick,amt,drop(()=>changed(()=>{
        delete row[key][k];if(optional && !Object.keys(row[key]).length)delete row[key];
      }))));
    }
    const next=options.find(([id])=>!H.has(row[key]??{},id));
    const b=addLine(t('ADD_RESOURCE'),()=>changed(()=>{(row[key]??={})[next[0]]=1;}), !next || pairs.length>=(small?4:10));
    b.dataset.key=key;box.append(b);return box;
  }
  function requirements(row) {
    const box=group(div('caption',t('PREREQUISITES_2')));
    const all=refsFor('research'), values=row.requires??[];
    values.forEach((v,i)=>{
      const b=selectBox(all.filter(([id])=>id===v || !values.includes(id)),v,next=>changed(()=>values[i]=next),t('PREREQUISITE')+' '+(i+1));
      b.dataset.key='requires';
      box.append(div('line-edit',b,drop(()=>changed(()=>{values.splice(i,1);if(!values.length)delete row.requires;}))));
    });
    const next=all.find(([id])=>!values.includes(id));
    box.append(addLine(t('ADD_PREREQUISITE'),()=>changed(()=>{(row.requires??=[]).push(next[0]);}),!next || values.length>=16));
    return box;
  }
  function missingFiles(){
    return t('PACK_MISSING',[...bundle.missing].map(([id,version])=>id+' ≥ '+version).join(', '));
  }
  function showPackages(){
    if(modal.open)modal.close();
    canLeave(()=>{
      if(typeof doc==='string')return;
      if(kind!==ROOT || tab!=='fields')select(ROOT);
      const box=$('#editor .packages');
      if(box){box.open=true;box.scrollIntoView({block:'start'});}
    });
  }
  function requireFile(id,version){
    changed(()=>{(doc.requires??={})[id]=version;});showPackages();
  }
  function newRequirement(){
    const clear=()=>{error.textContent='';};
    const error=note('');
    error.classList.add('warn');error.setAttribute('role','alert');
    const id=textBox('',clear,{max:48,placeholder:'forest_tea'});
    const min=textBox('1.0',clear,{max:24});
    id.autocapitalize='none';id.spellcheck=false;
    const submit=()=>{
      const key=id.value.trim(),version=min.value.trim();
      if(!H.namePattern.test(key) || ['core','lasthearth.collection',doc.id].includes(key) || H.has(doc.requires??{},key)){
        error.textContent=t('PACK_IDS');id.focus();return;
      }
      if(!H.versionPattern.test(version)){error.textContent=t('PACK_VERSION_ERROR');min.focus();return;}
      modal.close();requireFile(key,version);
    };
    for(const input of [id,min])input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit();}});
    dialog(t('PACK_REQUIRE'),twin(field(t('PACK_ID'),id),field(t('PACK_VERSION'),min)),error,
      div('actions',button(t('CANCEL'),null,()=>modal.close(),'secondary'),button(t('ADD'),'plus',submit,'primary')));
    id.focus();
  }
  async function attach(files){
    if(!files.length)return;
    const updated=new Map(library),incoming=new Set();
    let replaced=false;
    try{
      for(const file of files){
        const {pack}=await A.read(file,en),id=pack.meta.id;
        if(incoming.has(id))throw Error(t('PACK_DUPLICATE',id));
        if(id===doc.id)throw Error(t('PACK_SELF'));
        if(updated.has(id) && updated.get(id).source!==pack.source)replaced=true;
        incoming.add(id);updated.set(id,pack);
        if(updated.size>31 || [...updated.values()].reduce((sum,p)=>sum+(p.archiveBytes??H.bytes(p.source)),0)>9*1024*1024)
          throw Error(t('PACK_LIMIT'));
      }
      const commit=()=>{
        for(const [id,p] of updated)library.set(id,p);
        render();showPackages();flash(t('PACK_PREFIX',library.size));
      };
      if(replaced)confirmAction(t('PACK_REPLACE'),t('PACK_SOURCE'),t('OPEN'),commit);
      else commit();
    }catch(error){dialog(t('PACK_FAILED'),problem(error),note(t('PACK_PREVIOUS')));}
  }
  $('#attachments').addEventListener('change',e=>{
    const files=[...e.target.files];e.target.value='';attach(files);
  });
  function dependencies(row){
    const required=Object.entries(row.requires??{});
    const needs=group(section(t('PACK_NEEDS'),'chain'));
    for(const [id,v] of required){
      const title=el('strong','',id);
      const n=textBox(v,(value,input)=>{remember(input);row.requires[id]=value;refresh();},
        {max:24,key:'requires',aria:t('PACK_VERSION')+' · '+id});
      const remove=drop(()=>confirmAction(t('PACK_REMOVE',id),t('PACK_LINKED'),t('REMOVE'),()=>{
        changed(()=>{delete row.requires[id];if(!Object.keys(row.requires).length)delete row.requires;});
        showPackages();
      },true),t('PACK_REMOVE',id));
      needs.append(div('dependency-row',title,div('line-edit',field(t('PACK_VERSION'),n),remove)));
    }
    needs.append(addLine(t('PACK_REQUIRE'),newRequirement,required.length>=31));
    const files=group(section(t('PACK_FILES'),'open'),note(t('PACK_HELP')),
      button(t('PACK_ATTACH'),'open',()=>$('#attachments').click(),'secondary'));
    for(const [id,pack] of library){
      const entry=div('attached-file',div('line-edit',el('strong','',id+' · '+pack.meta.version),
        square(t('PACK_DETACH',id),'close',()=>{library.delete(id);render();showPackages();},'secondary')));
      if(!H.has(row.requires??{},id) && row.id!==id)
        entry.append(addLine(t('PACK_REQUIRE_FILE',id),()=>requireFile(id,pack.meta.version),required.length>=31));
      files.append(entry);
    }
    const box=details(t('COMPATIBILITY_AND_DEPENDENCIES'),line(row,'compatibleSince',t('COMPATIBLE_SINCE'),24,{optional:true}),needs,files);
    box.classList.add('packages');box.open=!!required.length;
    return box;
  }
  function ruleEditor(){
    const panel=group(section(t('STARTING_STOCK_AND_PACE'),'sliders'));
    const options=[
      ...H.basic.map(k=>['start.'+k,t('STOCK')+' · '+human(k)]),
      ...H.rates.map(k=>['rate.'+k,t('PACE')+' · '+human(k)+' %'])
    ];
    for(const [key,value] of Object.entries(doc.rules??{})) {
      const rate=key.startsWith('rate.');
      const max=rate?200:key==='start.silver'?999:120;
      const sel=selectBox(options.filter(([k])=>k===key || !H.has(doc.rules,k)),key,v=>changed(()=>{
        const amount=doc.rules[key];delete doc.rules[key];
        doc.rules[v]=v.startsWith('rate.')?100:Math.min(120,Number(amount)||0);
      }),t('RULE'));
      const input=textBox(value,(v,n)=>{remember(n);doc.rules[key]=v?Number(v):'';refresh();},{min:rate?50:0,max,aria:key});
      panel.append(div('mapping',sel,input,drop(()=>changed(()=>{delete doc.rules[key];if(!Object.keys(doc.rules).length)delete doc.rules;}))));
    }
    const next=options.find(([id])=>!H.has(doc.rules??{},id));
    panel.append(addLine(t('ADD_RULE'),()=>changed(()=>{(doc.rules??={})[next[0]]=next[0].startsWith('rate.')?100:35;}),!next));
    return panel;
  }
  const rules=HearthRules({t,el,div,span,note,button,square,field,textBox,selectBox,refsFor,
    localized,remember,changed,refresh,addLine,section,name,human});
  function deal(r,optional){
    const part=group();
    for(const [f,v,caption] of [['cost','amount',t('GIVE')],['reward','count',t('RECEIVE')]]) {
      const obj=refsFor('resources',optional?t('NOTHING'):'');
      const select=selectBox(obj,r[f],s=>changed(()=>{
        if(!s){delete r[f];delete r[v];}else{r[f]=s;r[v]??=1;}
      }));
      const n=num(r,v,t('QUANTITY'),1,100,r[f]?1:'—',true);
      n.querySelector('input').disabled=!r[f];
      part.append(div('params',field(caption,select),n));
    }
    return part;
  }
  function coreLabel(section,id){
    if(section==='layouts' && H.has(HearthCopy.extension,id))return HearthCopy.extension[id][en?1:0];
    if(section!=='recipes')return human(id);
    return Object.entries(H.core.recipeBook[id].output).map(([v,n])=>human(v.slice(5))+' ×'+n).join(', ');
  }
  function coreList(){
    const list=div('core-list'),hint=note('');
    const type=selectBox([['resources',name('resources',true)],['research',name('research',true)],
      ['facilities',name('buildings',true)],['buildings',t('CORE_STATIONS')],['recipes',name('recipes',true)],
      ['enemies',name('enemies',true)],['dungeons',name('dungeons',true)],['drops',name('drops',true)],['layouts',name('layouts',true)]],
      'resources',()=>{search.value='';show('');});
    function show(query){
      list.replaceChildren();
      hint.hidden=type.value!=='recipes';hint.textContent=hint.hidden?'':t('CORE_RECIPES');
      for(const id of H.core[type.value]){
        const label=coreLabel(type.value,id),key='core:'+id;
        if((label+' '+key).toLowerCase().includes(query.trim().toLowerCase()))
          list.append(div('core-row',span('',label),el('code','',key)));
      }
      if(!list.children.length)list.append(note('—'));
    }
    const search=textBox('',show,{placeholder:t('V3_FIND'),aria:t('V3_FIND')});
    show('');dialog('LastHearth · core',twin(field(t('CATEGORY'),type),field(t('V3_FIND'),search)),hint,list);search.focus();
  }
  const matchesMedia=(k,path)=>k==='motions'?path.endsWith('.png'):!path.endsWith('.png');
  function assetButton(row=null){
    const input=el('input');input.type='file';input.multiple=!row;
    input.accept=!row?'.png,.wav,.ogg':kind==='motions'?'.png':'.wav,.ogg';
    const target=kind;
    input.addEventListener('change',async()=>{
      if(!input.files.length)return;
      const next=new Map(assets),entries=new Set();
      let replacing=false,total=[...next.values()].reduce((sum,bytes)=>sum+(bytes?.length??0),0);
      try{
        for(const file of input.files){
          const wanted=[...doc.motions??[],...doc.sounds??[]].map(r=>r.file).filter(path=>
            path && !next.has(path) && path.split('/').pop()===file.name);
          const path=row?.file?.split('/').pop()===file.name?row.file:wanted.length===1?wanted[0]:'assets/'+file.name;
          if(entries.has(path))throw Error(t('ZIP_DUPLICATE'));
          entries.add(path);
          if(!H.assetPath(path) || row && !matchesMedia(target,path))throw Error(t('ZIP_PATH'));
          if(next.has(path)){replacing=true;total-=next.get(path).length;}
          total+=file.size;
          if(file.size>A.expanded/2 || total>A.expanded || !next.has(path) && next.size-(next.has(A.manifest)?1:0)>=255)
            throw Error(t('ZIP_LIMIT'));
          const data=new Uint8Array(await file.arrayBuffer());
          const {width,height}=A.inspect(path,data,en);
          if(width){
            if(width%10 || height%8)throw Error(t('ZIP_DIMENSIONS'));
            if(typeof createImageBitmap==='function')(await createImageBitmap(file)).close();
          }
          next.set(path,data);
        }
        const update=()=>changed(()=>{assets=next;if(row)row.file=entries.values().next().value;});
        if(replacing)confirmAction(t('ZIP_REPLACE'),[...entries].join(', '),t('APPLY'),update);
        else update();
      }catch(error){dialog(t('COULD_NOT_OPEN_FILE'),problem(error),note(t('YOUR_CURRENT_MOD_IS_UNCHANGED')));}
    });
    return button(t('ZIP_ATTACH'),'open',()=>input.click(),'secondary');
  }
  function assetFiles(){
    const box=group(section(t('ZIP_TITLE')+' · '+files().length,'open'),note(t('ZIP_INFO')),assetButton());
    for(const path of files())box.append(div('line-edit',
      div('asset-path',el('code','',path),el('small','',compact.format(assets.get(path).length/1024)+' '+t('KIB'))),
      drop(()=>confirmAction(t('ZIP_REMOVE'),path,t('DELETE'),()=>changed(()=>{
        const next=new Map(assets);next.delete(path);assets=next.size===1 && next.has(A.manifest)?new Map():next;
      }),true),t('REMOVE')+' · '+path)));
    return box;
  }
  let clearPreview;
  function mediaPreview(path){
    const bytes=assets.get(path);
    if(!bytes)return null;
    if(!path.endsWith('.png')){
      const audio=el('audio','audio-preview');audio.controls=true;audio.preload='none';
      audio.src=URL.createObjectURL(new Blob([bytes],{type:path.endsWith('.wav')?'audio/wav':'audio/ogg'}));
      clearPreview=()=>{audio.pause();URL.revokeObjectURL(audio.src);};
      return audio;
    }
    if(typeof createImageBitmap!=='function')return null;
    const canvas=el('canvas','motion-preview');canvas.setAttribute('aria-label',path);
    createImageBitmap(new Blob([bytes],{type:'image/png'})).then(bitmap=>{
      if(!canvas.isConnected){bitmap.close();return;}
      const w=canvas.width=bitmap.width/5,h=canvas.height=bitmap.height/4,ctx=canvas.getContext('2d');
      let i=0;
      function repaint(){
        if(document.hidden)return;
        ctx.clearRect(0,0,w,h);ctx.drawImage(bitmap,(i%5)*w,Math.floor(i/5)*h,w,h,0,0,w,h);
        i=(i+1)%20;
      }
      repaint();
      const ticker=motion.matches?null:setInterval(repaint,80);
      clearPreview=()=>{clearInterval(ticker);bitmap.close();};
    }).catch(()=>canvas.replaceWith(note(t('ZIP_MEDIA'))));
    return canvas;
  }
  function mediaFields(r,id){
    const box=div('stack',id);
    if(kind==='motions'){
      const dir=selectBox(H.directions(r.action).map(x=>[String(x),'→↗↑↖←↙↓↘'[x]+'  '+x]),String(r.direction),
        value=>changed(()=>r.direction=Number(value)));
      dir.dataset.key='direction';
      const action=selectBox(H.moves,r.action,v=>changed(()=>{
        r.action=v;if(!H.directions(v).includes(r.direction))r.direction=6;
      }));
      action.dataset.key='action';
      box.append(pick(r,'actor',name('actors'),refsFor('actors','—')),
        twin(field(t('ACTION'),action),field(t('V3_DIR'),dir)),note(t('ZIP_ATLAS')));
    }else{
      const cue=pick(r,'cue',t('V3_CUE'),H.cues);
      const hint=note('');
      const showHint=()=>{hint.textContent=t(/^music[56]$/.test(r.cue)?'MUSIC_EXTRA':
        /^music[1-4]$/.test(r.cue)?'MUSIC_REPLACE':'ZIP_AUDIO');};
      cue.addEventListener('change',showHint);
      showHint();
      box.append(cue,hint);
    }
    const options=files().filter(path=>matchesMedia(kind,path)).map(path=>[path,path]);
    box.append(pick(r,'file',t('FILE'),[['',t('ZIP_CHOOSE')],...options],'',true),assetButton(r));
    const preview=mediaPreview(r.file);if(preview)box.append(preview);
    return box;
  }
  function gearLabel(key){
    const armor={armor:'ARMOR_BODY',helmet:'ARMOR_HEAD',legs:'ARMOR_LEGS'};
    return H.has(armor,key)?t(armor[key]):human(key);
  }
  function resourceFields(r){
    const box=group();
    const food=selectBox(H.foods,r.food??'none',value=>changed(()=>{
      if(value==='none'){delete r.food;delete r.spoilage;}else r.food=value;
      if(!['meal','snack'].includes(value))delete r.nutrition;
    }));
    food.dataset.key='food';food.disabled=!!r.equipment;
    const types=doc.api===4?H.equipment:H.legacyEquipment;
    const gear=selectBox([['',human('none')],...types.map(key=>[key,gearLabel(key)])],r.equipment??'',value=>changed(()=>{
      if(value)r.equipment=value;else delete r.equipment;
      for(const [key,[allowed]] of Object.entries(H.gearStats))if(!allowed.includes(value))delete r[key];
    }));
    gear.dataset.key='equipment';gear.disabled=!!r.food && r.food!=='none';
    box.append(twin(field(t('V3_FOOD'),food),field(t('V3_EQUIP'),gear)));
    if(r.food && r.food!=='none'){
      const spoilage=num(r,'spoilage',t('V3_SPOILAGE'),0,100,0);
      box.append(r.food==='ingredient'?spoilage:twin(
        num(r,'nutrition',t('V3_NUTRITION'),1,100,r.food==='meal'?55:24),spoilage));
    }
    const labels={damage:'V3_DAMAGE',range:'V3_RANGE',reloadMs:'ATTACK_DELAY',
      protection:'V3_PROTECT',movePenalty:'ARMOR_SLOW',speed:'SPEED'};
    const stats=[],base=H.core.gearDefaults[r.equipment];
    for(const [key,[allowed,lo,hi]] of Object.entries(H.gearStats)){
      if(!allowed.includes(r.equipment) || doc.api<4 && ['reloadMs','movePenalty'].includes(key))continue;
      const value=key==='range' && base.rangeTenths?base.rangeTenths/10:base[key];
      stats.push(num(r,key,t(labels[key]),lo,hi,value??t('DEFAULT')));
    }
    if(stats.length>=2)box.append(twin(...stats.splice(0,2)));
    box.append(...stats);
    return box;
  }
  const roadOptions=keys=>keys.map(key=>[key,HearthCopy.roadside[key][en?1:0]]);
  function roster(r,size){
    const raid=H.has(r,'raid'), min=raid?1:2, max=raid?4:6;
    const box=group(div('caption',t('ROAD_ROLES')));
    if(raid)box.append(note(t('ROAD_RAID_HINT')));
    if(!r.roles){
      const choose=addLine(t('ROAD_MANUAL'),()=>changed(()=>r.roles=H.fighters.slice(0,raid?r.raid:min)));
      const sync=()=>choose.disabled=raid && (!Number.isInteger(r.raid)||r.raid<min||r.raid>max);
      size?.addEventListener('input',sync);
      sync();box.append(choose);
      return box;
    }
    for(const [index,role] of r.roles.entries()){
      const title=t('ROAD_FIGHTER',index+1);
      const select=selectBox(roadOptions(H.fighters),role,next=>changed(()=>r.roles[index]=next),title);
      select.dataset.key='roles';
      const remove=drop(()=>changed(()=>{
        r.roles.splice(index,1);
        if(raid)r.raid=r.roles.length;
      }),t('REMOVE')+' · '+title);
      remove.disabled=r.roles.length<=min;
      const row=div('line-edit',select,remove);row.dataset.issue='roles['+index+']';box.append(row);
    }
    box.append(addLine(t('ROAD_ADD'),()=>changed(()=>{
      r.roles.push(H.fighters.find(role=>!r.roles.includes(role))??H.fighters[0]);
      if(raid)r.raid=r.roles.length;
    }),r.roles.length>=max),button(t('ROAD_ROLL'),null,()=>changed(()=>delete r.roles),'secondary'));
    return box;
  }
  function encounterFields(r){
    const box=group(),raid=H.has(r,'raid'),camp=r.roadside==='smuggler',v4=doc.api===4;
    const options=[['raid',t('V3_RAID')],['dungeon',name('dungeons')],...(v4?roadOptions(H.roads):[])];
    const choose=selectBox(options,r.roadside??(raid?'raid':'dungeon'),key=>changed(()=>{
      for(const field of ['roadside','raid','dungeon','profession','prisonerChance','days','roles'])delete r[field];
      if(!H.roads.includes(key))delete r.drop;
      if(key==='raid')r.raid=1;
      else if(key==='dungeon')r.dungeon=refsFor('dungeons')[0][0];
      else r.roadside=key;
    }));
    choose.dataset.key='encounterType';
    const type=field(t('TYPE'),choose);
    let count;
    if(r.roadside){
      box.append(type);
      if(camp)box.append(twin(num(r,'days',t('ROAD_DAYS'),1,3,'1–3'),
        num(r,'prisonerChance',t('ROAD_CAPTIVE'),0,100,25)));
      else box.append(note(t('ROAD_NAME')),pick(r,'profession',t('ROAD_TRADE'),[['',t('ROAD_RANDOM')],...roadOptions(H.trades)]));
      box.append(pick(r,'drop',t(camp?'ROAD_LOOT':'ROAD_DROP'),refsFor('drops',t('DEFAULT'))));
    }else if(raid){
      const size=num(r,'raid',t('V3_RAID_SIZE'),1,4,1,true);
      count=size.querySelector('input');count.disabled=!!r.roles;
      box.append(twin(type,size));
    }else box.append(twin(type,pick(r,'dungeon',name('dungeons'),refsFor('dungeons'))));
    if(v4 && (raid||camp))box.append(roster(r,count));
    box.append(twin(num(r,'chance',t('CHANCE'),1,100,100),num(r,'interval',t('INTERVAL_DAYS'),1,365,3)),
      num(r,'limit',t('TRIGGER_LIMIT'),1,30,1));
    return box;
  }
  const extension=HearthExtension({t,term:key=>H.has(HearthCopy.extension,key)?HearthCopy.extension[key][en?1:0]:human(key),el,div,span,note,button,square,field,textBox,selectBox,refsFor,num,pick,group,twin,drop,
    remember,changed,refresh,addLine,section,name,human,confirmAction,render});
  function specialFields(r) {
    if(H.extension.includes(kind))return extension[kind](r);
    const box=div('stack');
    const n=(k,title,a,b,base)=>num(r,k,title,a,b,base);
    const interval=max=>n('interval',t('INTERVAL_DAYS'),1,max,1);
    if(['events','scripts','widgets','diseases','encounters'].includes(kind))box.append(rules.sequence(r,kind,'when'));
    switch(kind) {
      case 'actors':
        box.append(num(r,'slot',t('V3_SLOT'),0,35,0,true));break;
      case 'drops':
        box.append(twin(pick(r,'resource',name('resources'),refsFor('resources')),n('amount',t('AMOUNT'),1,8,1)));break;
      case 'enemies':{
        const bound=(key,label)=>n(key,t('V3_'+label),...H.enemyBounds[key],t('V3_INHERIT'));
        const interval=n('intervalMs',t('V3_INTERVAL'),...H.enemyBounds.intervalMs,H.core.attackIntervals[r.base]);
        const windup=bound('windupMs','WINDUP');
        const limit=()=>windup.querySelector('input').max=H.windupLimit(r);
        interval.querySelector('input').addEventListener('input',limit);
        limit();
        box.append(twin(pick(r,'base',t('SPECIES'),H.core.enemies,'',true),pick(r,'drop',name('drops'),refsFor('drops',human('none')))),
          twin(bound('hp','HP'),bound('damage','DAMAGE')),twin(bound('pursuit','PURSUIT'),bound('stepMs','STEP')),
          twin(interval,windup));break;
      }
      case 'dungeons':{
        box.append(twin(pick(r,'theme',t('V3_THEME'),['cave','village','cellar'],'cave'),n('count',t('COUNT'),0,4,1)));
        if(doc.api>=4)box.append(extension.plan(r));
        const guard=selectBox(refsFor('enemies',t('DEFAULT')),r.guard??'',v=>changed(()=>{
          if(v)r.guard=v;else{delete r.guard;delete r.guardChance;}
        }));guard.dataset.key='guard';
        const chance=n('guardChance',t('GUARD_CHANCE'),1,100,t('DEFAULT'));
        chance.querySelector('input').disabled=!r.guard;
        box.append(twin(field(t('SURFACE_GUARD'),guard),chance));
        const guards=group(div('caption',t('V3_GUARD')));
        for(const [i,id] of (r.guards??[]).entries()){
          const enemy=selectBox(refsFor('enemies'),id,next=>changed(()=>r.guards[i]=next),t('V3_GUARD')+' '+(i+1));
          enemy.dataset.key='guards';
          guards.append(div('line-edit',enemy,drop(()=>changed(()=>{
            r.guards.splice(i,1);if(!r.guards.length)delete r.guards;
          }))));
        }
        guards.append(addLine(t('V3_GUARD'),()=>changed(()=>(r.guards??=[]).push('core:rat')),r.guards?.length>=3));
        const find=key=>pick(r,key,t('V3_'+key.toUpperCase()),refsFor('drops',t('DEFAULT')));
        box.append(guards,group(section(name('drops',true),'drops'),twin(find('clue'),find('cache')),twin(find('gate'),find('relic'))));
        break;
      }
      case 'encounters': box.append(encounterFields(r));break;
      case 'jobs':{
        const outputs=id=>{
          const [owner,key]=id.includes(':')?id.split(':'):[doc.id,id];
          const recipe=owner==='core'?H.core.recipeBook[key]:owner===doc.id?doc.recipes?.find(v=>v.id===key):
            library.get(owner)?.index?.get('recipes')?.get(key);
          return Object.keys(recipe?.output??{}).map(v=>v.includes(':')||owner===doc.id?v:owner+':'+v);
        };
        const changeRecipe=id=>{
          r.recipe=id;
          const products=outputs(id);
          if(products.length && !products.includes(r.resource))r.resource=products[0];
        };
        const action=selectBox(H.work,r.action,value=>changed(()=>{
          r.action=value;if(value!=='craft')delete r.recipe;
          else changeRecipe(refsFor('recipes')[0]?.[0]??'');
          if(H.jobGoods[value])r.resource=H.jobGoods[value][0];
        }));action.dataset.key='action';
        const allowed=r.action==='craft'?outputs(r.recipe??''):H.jobGoods[r.action];
        const goods=refsFor('resources').filter(([key])=>!allowed?.length || allowed.includes(key));
        box.append(twin(field(t('ACTION'),action),pick(r,'resource',name('resources'),goods)),
          twin(num(r,'below',t('V3_BELOW'),1,999,20,true),n('radius',t('V3_RADIUS'),1,36,10)),
          n('priority',t('V3_PRIORITY'),0,3,1));
        if(r.action==='craft'){
          const recipe=selectBox(refsFor('recipes','—'),r.recipe,v=>changed(()=>changeRecipe(v)));
          recipe.dataset.key='recipe';box.append(field(name('recipes'),recipe));
          if(r.recipe?.startsWith('core:')){
            const id=r.recipe.slice(5),base=H.core.recipeBook[id];
            if(base)box.append(note(t('CORE_RECIPE_WORK',coreLabel('recipes',id),human(base.station.slice(5)))+
              (base.research?' '+t('CORE_RECIPE_LOCK',human(base.research.slice(5))):'')));
          }
        }
        break;
      }
      case 'biomes':
        box.append(twin(pick(r,'base',t('TERRAIN'),['any','valley','highlands','steppe'],'any'),n('temperature',t('HEAT_C'),-20,20,0)),
          twin(n('fertility',t('FERTILITY'),40,180,100),n('soil',t('SOIL'),-100,100,0)),
          details(t('SEASONAL_TEMPERATURES'),twin(...H.seasons.map(k=>n(k,human(k),-15,15,0)))));
        break;
      case 'animals':case 'plants':{
        const animal=kind==='animals';
        const bases=animal?'deer goat cow sheep chicken pig boar hare':'berry mushroom';
        box.append(twin(pick(r,'base',t('SPECIES'),bases.split(' '),animal?'deer':'berry'),
          pick(r,'biome',t('BIOME'),refsFor('biomes',t('ANY')))),
          twin(n('count',t('COUNT'),1,16,1),n('interval',t('RESPAWN_DAYS'),0,180,0)));
        if(animal)box.append(twin(n('speed',t('SPEED'),50,175,100),n('size',t('SIZE_2'),65,125,100)));
        const item=selectBox(refsFor('resources',animal?t('DEFAULT'):''),r.reward,v=>changed(()=>{
          if(!v){delete r.reward;delete r.amount;}else r.reward=v;
        }));
        const amt=n('amount',t('AMOUNT'),1,12,r.reward?1:'—');amt.querySelector('input').disabled=!r.reward;
        box.append(twin(field(t('HARVEST'),item),amt));break;
      }
      case 'traits':case 'professions':
        box.append(twin(n('settler',t('SETTLER_NUMBER'),1,H.maxSettlers,1),pick(r,'job',t('ACTIVITY'),H.jobs,'all')),
          twin(n('rate',t('PACE_2'),50,200,100),n('warmth',t('WARMTH'),-10,15,0)));break;
      case 'diseases':case 'scripts':
        box.append(twin(n('chance',t('CHANCE'),1,100,100),interval(365)));
        if(kind==='diseases')box.append(n('severity',t('SEVERITY'),1,75,25));
        else box.append(n('limit',t('TRIGGER_LIMIT'),1,3650,1),rules.sequence(r,kind,'do'));
        break;
      case 'factions':
        box.append(twin(n('goodwill',t('RELATIONS'),-100,100,0),n('minimum',t('TRADE_THRESHOLD'),-100,100,0)),
          num(r,'interval',t('INTERVAL_DAYS'),1,90,3),deal(r,false));break;
      case 'events':
        box.append(line(r,'text',t('EVENT_TEXT'),110,{long:true,counter:true}));
        for(const v of ['a','b'])box.append(div('subform',section(t('OPTION')+v.toUpperCase(),'events'),
          line(r[v],'label',t('ANSWER'),22),
          deal(r[v],true),rules.sequence(r[v],kind,'do',v+'.')));
        break;
      case 'scenarios':
        box.append(amountEditor(r,'supplies',t('STARTING_SUPPLIES'),true,true));
        r.steps.forEach((s,i)=>{
          const cut=drop(()=>changed(()=>r.steps.splice(i,1)));cut.disabled=r.steps.length===1;
          box.append(div('subform',div('flex between',section(t('STEP')+(i+1),'scenarios'),cut),
            line(s,'name',t('GOAL'),56),line(s,'description',t('TASK'),240,{long:true}),
            rules.measure(s,kind,'steps['+i+'].measure'),pick(s,'action',t('ACTION'),['reach','deliver'],'reach',true),
            amountEditor(s,'reward',t('REWARD'),true,true)));
        });
        box.append(addLine(t('ADD_STEP'),()=>changed(()=>r.steps.push(E.step(en))),r.steps.length>=12));break;
      case 'widgets':
        box.append(twin(pick(r,'slot',t('SCREEN'),['world','warehouse','people'],'',true),
          pick(r,'warn',t('ALERT'),['none','low','high'],'none')),rules.measure(r,kind,'measure'));break;
    }
    return box;
  }
  function translatedFields(r) {
    const rows=[];
    function entry(node,key,caption,max,previous,long=false) {
      rows.push({node,key,caption,max,previous,long});
    }
    const root=kind===ROOT;
    entry(r,'name',t('NAME'),root?36:H.categories[kind]?56:48,root?'nameEn':'en');
    if(!H.nameOnly.includes(kind))entry(r,'description',t('DESCRIPTION'),root?140:240,'descriptionEn',true);
    if(kind==='events'){
      entry(r,'text',t('EVENT_TEXT'),110,'textEn',true);
      for(const k of ['a','b'])entry(r[k],'label',t('ANSWER_2')+k.toUpperCase(),22,'en');
    }
    if(kind==='scenarios')r.steps.forEach((s,i)=>{
      const prefix=t('STEP')+(i+1)+' · ';
      entry(s,'name',prefix+t('GOAL'),56,'en');
      entry(s,'description',prefix+t('TASK'),240,'descriptionEn',true);
    });
    return rows;
  }
  function tagNames(row){
    return Object.keys(row?.translations??{});
  }
  function findCode(row,tag){
    return tagNames(row).find(code=>code.toLowerCase()===tag.toLowerCase());
  }
  function localized(row,key,previous,locale=en?'en':'ru'){
    for(let code=locale;code;code=code.includes('-')?code.slice(0,code.lastIndexOf('-')):''){
      const id=findCode(row,code);
      if(id && row.translations[id][key])return row.translations[id][key];
    }
    // Text.supported currently selects the English dictionary for all
    // locales without a Russian or English parent.
    if(!/^ru(?:-|$)/i.test(locale)){
      const english=findCode(row,'en');
      if(english && row.translations[english][key])return row.translations[english][key];
      if(row[previous])return row[previous];
    }
    return row[key];
  }
  function translationsView(){
    const items=translatedFields(current()),box=div('stack translations');
    const codes=new Map([['en','en'],['ru','ru']]);
    // Reuse languages from the entire pack when translating the next resource.
    for(const node of [doc,...H.kinds.flatMap(k=>doc[k]??[])]){
      for(const part of [node,node.a,node.b,...(node.steps??[])]){
        for(const tag of tagNames(part))codes.set(tag.toLowerCase(),tag);
      }
    }
    if(!codes.has(editTag.toLowerCase()))codes.set(editTag.toLowerCase(),editTag);
    const select=el('select'),newLang=t('ADD_LANGUAGE');
    select.setAttribute('aria-label',t('TRANSLATION_LANGUAGE'));
    for(const [code,id] of codes){
      let display;
      try{display=new Intl.DisplayNames([en?'en':'ru'],{type:'language'}).of(id);}catch{}
      const o=el('option','',display && display!==id?id+'  ·  '+display:id);
      o.value=id;o.selected=code===editTag.toLowerCase();select.append(o);
    }
    function choose(tag){
      editTag=tag;
      render();
    }
    select.addEventListener('change',()=>choose(select.value));
    const add=button(newLang,'plus',()=>{
      const error=note('');
      const input=textBox('',()=>{error.textContent='';},{max:12,placeholder:'pt-BR'});
      input.autocapitalize='none';input.spellcheck=false;
      const submit=()=>{
        const val=input.value.trim();
        if(!H.tagPattern.test(val)){
          error.textContent=t('ENTER_A_LANGUAGE_CODE_SUCH_AS');
          input.focus();return;
        }
        const canonical=val.split('-').map((p,i)=>!i?p.toLowerCase():p.length===4?p[0].toUpperCase()+p.slice(1).toLowerCase():p.toUpperCase()).join('-');
        modal.close();choose(codes.get(val.toLowerCase())??canonical);
      };
      input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();submit();}});
      dialog(newLang,field(t('LANGUAGE_CODE'),input),error,button(t('OPEN'),'check',submit,'primary'));
      input.focus();
    },'secondary');
    add.setAttribute('aria-label',newLang);add.title=newLang;
    add.replaceChildren(icon('plus'),span('',newLang));
    const status=span('translation-count');
    const isLegacy=(e)=>editTag.toLowerCase()==='en' && H.has(e.node,e.previous);
    const own=e=>e.node.translations?.[findCode(e.node,editTag)]?.[e.key]??(isLegacy(e)?e.node[e.previous]:'');
    const count=()=>{status.textContent=items.filter(e=>!!own(e)).length+' / '+items.length;};
    count();
    box.append(div('translation-toolbar',select,add),
      div('flex between',section(t('TRANSLATION'),'translate'),status),
      note(t('THE_ORIGINAL_STAYS_IN_PROPERTIES_AN')));
    for(const e of items){
      const {node,key,caption,max,long}=e;
      const counter=span('translation-count');
      // Remember the storage field for this edit, even while the input is
      // empty. A modern translation may shadow an older English fallback.
      const id=findCode(node,editTag)??editTag;
      const legacy=isLegacy(e) && !node.translations?.[id]?.[key];
      const edit=textBox(own(e),(v,n)=>{
        remember(n);
        if(legacy){
          if(v)node[e.previous]=v;
          else delete node[e.previous];
        }
        else if(v){
          const bucket=node.translations??={};
          (bucket[id]??={})[key]=v;
        }else{
          if(node.translations?.[id]){
            delete node.translations[id][key];
            if(!Object.keys(node.translations[id]).length)delete node.translations[id];
            if(!tagNames(node).length)delete node.translations;
          }
        }
        counter.textContent=v.length+' / '+max;count();renderTree();refresh();
      },{max,long,rows:3,placeholder:!legacy && isLegacy(e)?node[e.previous]:t('USE_ORIGINAL'),aria:caption+' · '+editTag});
      edit.setAttribute('lang',editTag);edit.dir='auto';
      edit.dataset.translation=key;
      counter.textContent=edit.value.length+' / '+max;
      const original=el('p','translation-original',node[key]??'—');
      original.dir='auto';
      box.append(el('label','translation-line',div('flex between',span('caption',caption),counter),original,edit));
    }
    return box;
  }
  function fields(){
    const r=current(),project=kind===ROOT;
    const box=div('stack');
    const id=line(r,'id',t('IDENTIFIER'),48);
    if(kind==='sprites') {
      box.append(twin(id,num(r,'fps',t('FRAMES_PER_SECOND'),1,doc.api>=3?30:12,4)),
        note(t('SEE_DIMENSIONS_AND_FRAMES_IN_PREVIEW')),
        button(t('EDIT_SPRITE'),'draw',()=>select(kind,index,'art'),'secondary'));
      return box;
    }
    if(H.simple.includes(kind))return mediaFields(r,id);
    const max=project?36:H.longName(kind)?56:48;
    const mainName=line(r,'name',t('NAME'),max,{optional:H.optionalName.includes(kind)});
    box.append(twin(mainName,id));
    if(project)box.append(twin(line(r,'author',t('AUTHOR'),32),line(r,'version',t('VERSION'),24)));
    if(project || kind!=='scripts' && !H.nameOnly.includes(kind))box.append(line(r,'description',t('DESCRIPTION'),project?140:240,
      {long:true,optional:!project,counter:true,placeholder:t('HOW_THIS_WORKS_IN_THE_GAME')}));
    if(project) {
      box.append(div('tile-grid',button(t('ADD_ITEM'),'plus',addMenu,'secondary'),
        button(t('V3_CORE'),'list',coreList,'secondary')));
      if(doc.api===2)box.append(button(t('V3_UPGRADE'),'plus',()=>changed(()=>doc.api=3),'secondary'));
      else box.append(assetFiles());
      if(doc.api<4)box.append(button(t('V4_UPGRADE'),'plus',()=>changed(()=>doc.api=4),'secondary'));
      box.append(ruleEditor(),dependencies(r));
    } else {
      if(H.categories[kind]) {
        const defaultCategory={resources:'materials',buildings:r.type==='wall'?'home':r.type==='decor'?'decor':'crafts',recipes:'crafts',research:'foundations'}[kind];
        // Keep the original key on imported buildings until their category changes.
        const categories=H.categories[kind].filter(k=>kind!=='buildings'||k!=='crops')
          .map(k=>[kind==='buildings' && k==='farm' && r.category==='crops'?'crops':k,categoryName(k)]);
        const category=pick(r,'category',t('CATEGORY'),[['',t('AUTO')+' · '+categoryName(defaultCategory)],...categories],'',kind==='buildings');
        const duration=num(r,'seconds',t('WORK_TIME_S'),1,3600,kind==='research'?60:15);
        const study=pick(r,'research',t('RESEARCH'),refsFor('research',t('NOT_REQUIRED')));
        const g=div('stack divided',section(t('GAMEPLAY'),'sliders'));
        if(kind==='resources')g.append(category,
          twin(num(r,'price',t('PRICE_IN_SILVER'),1,999,1),num(r,'start',t('STARTING_AMOUNT'),0,999,0)));
        if(kind==='resources' && doc.api>=3)g.append(resourceFields(r));
        if(kind==='buildings'){
          const type=pick(r,'type',t('TYPE'),doc.api>=3?H.types:H.types.slice(0,3),'station',true);
          if(r.size===2)type.querySelector('option[value="wall"]').disabled=true;
          g.append(twin(category,type),twin(duration,num(r,'strength',t('STRENGTH'),1,999,60)),
            study,amountEditor(r,'cost',t('CONSTRUCTION_COST')));
          if(r.category==='roads')g.append(note(t('ROADS_VERSION')));
        }
        if(kind==='buildings' && doc.api>=3){
          const animation=pick(r,'animation',t('V3_ANIM'),[['',t('AUTO')],...H.animation]);
          if(doc.api<4)g.append(animation);
          else{
            const size=selectBox([['1','1 × 1'],['2','2 × 2']],String(r.size??1),v=>changed(()=>{
              if(v==='1')delete r.size;else r.size=Number(v);
            }));
            size.dataset.key='size';
            size.options[1].disabled=r.type==='wall';
            g.append(twin(animation,field(t('V4_FOOTPRINT'),size)),note(t('V4_FOOTPRINT_VERSION')));
          }
        }
        if(kind==='recipes')g.append(twin(category,pick(r,'station',t('STATION'),refsFor('buildings'),'core:bench')),
          twin(duration,pick(r,'season',t('SEASON'),[['',t('ALL_YEAR')],...H.seasons])),study,
          amountEditor(r,'input',t('INGREDIENTS'),false,true),amountEditor(r,'output',t('OUTPUT')));
        if(kind==='recipes' && doc.api>=3)g.append(pick(r,'action',t('V3_ANIM'),[['',t('AUTO')],'bench','stir']));
        if(kind==='research')g.append(twin(category,duration),requirements(r),amountEditor(r,'cost',t('RESEARCH_COST'),false,true));
        box.append(g);
      } else box.append(specialFields(r));
      if(H.noArt.includes(kind))return box;
      const art=pick(r,'sprite',t('SPRITE'),refsFor('sprites',t('AUTO')+(doc.sprites?.some(s=>s.id===r.id)?' · '+r.id:'')));
      const row=div('input-pair',art.lastChild,square(t('EDIT_SPRITE_2'),'draw',()=>select(kind,index,'art'),'secondary'));
      const artTitle=art.firstChild;artTitle.className='caption';row.firstChild.ariaLabel=artTitle.textContent;
      box.append(div('field',artTitle,row));
    }
    return box;
  }
  function newSprite(bind=true){
    const choices=[8,16,24,32,48,64,96,128,...(doc.api>=3?[192,256]:[])].map(size=>button(size+' × '+size,'grid',()=>{
      if(!bind){add('sprites',size);return;}
      const r=current();
      canLeave(()=>{
        modal.close();remember();
        const id=fresh('sprites',H.namePattern.test(r.id)?r.id:'sprite');
        (doc.sprites??=[]).push(E.entry('sprites',id,en,size));
        r.sprite=id;select(kind,index,'art');
      });
    },'secondary'));
    dialog(t('SPRITE_SIZE'),note(t('START_WITH_16_16_OR_32')),div('tile-grid',...choices));
  }
  function studio(){
    const row=current(),s=spriteFor(row,kind),box=div('stack');
    if(!s){
      if(externalSprite(row))box.append(note(t('PACK_SPRITE',row.sprite)),thumbnail(row,kind,128,true));
      box.append(note(t('CREATE_A_NEW_SPRITE_OR_SELECT')),
        button(t('NEW_SPRITE'),'plus',()=>newSprite(true),'secondary'));
      return box;
    }
    const used=links('sprites',s.id);
    if(used.length>1){
      const warning=div('toolbar',note(t('SHARED_SPRITE_0_ITEMS',used.length)));
      if(kind!=='sprites')warning.append(button(t('MAKE_PRIVATE_COPY'),'copy',()=>changed(()=>{
        const copy=structuredClone(s);
        copy.id=fresh('sprites',s.id);row.sprite=copy.id;doc.sprites.push(copy);
      }),'action-link'));
      box.append(warning);
    }
    const w=s.frames[0][0].length,h=s.frames[0].length;
    if(frame>=s.frames.length)frame=0;
    if(brush!=='.' && !H.has(s.palette,brush))brush=Object.keys(s.palette)[0];
    const canvas=el('canvas');
    canvas.width=w;canvas.height=h;
    canvas.setAttribute('aria-label',t('DRAWING_CANVAS_YOU_CAN_ALSO_EDIT'));
    const grid=div('grid-canvas'+(w<=48?' lined':''),canvas);
    grid.style.width=Math.floor(350*Math.min(1,w/h))+'px';
    grid.style.setProperty('--px',100/w+'%');grid.style.setProperty('--py',100/h+'%');
    const erase=square(t('ERASER'),'eraser',()=>{brush='.';palette();},'colour');
    const colours=div('swatches'),colourRow=div('toolbar');
    const repaint=()=>draw(canvas,s,frame);
    function palette() {
      colours.replaceChildren(erase);
      erase.setAttribute('aria-pressed',String(brush==='.'));
      for(const [key,val] of Object.entries(s.palette)) {
        const b=button(key+' · '+val,null,()=>{brush=key;palette();},'colour',true);
        b.setAttribute('aria-pressed',String(brush===key));
        const swatch=el('i');swatch.style.backgroundColor=colour(val);b.append(swatch);colours.append(b);
      }
      const add=square(t('ADD_COLOUR'),'plus',()=>changed(()=>{
        const id=Array.from({length:94},(_,i)=>String.fromCharCode(i+33)).find(x=>x!=='.' && !H.has(s.palette,x));
        if(id){s.palette[id]='#f9c568';brush=id;}
      }),'secondary colour');
      add.disabled=Object.keys(s.palette).length>=93;colours.append(add);
      colourRow.replaceChildren();
      if(brush!=='.'){
        const colourInput=el('input');colourInput.type='color';colourInput.value='#'+s.palette[brush].slice(-6);
        colourInput.ariaLabel=t('CURRENT_COLOUR');
        colourInput.style.width='64px';
        const hex=textBox(s.palette[brush],(val,n)=>{
          if(!/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(val)){
            n.value=s.palette[brush];flash(t('USE_RRGGBB_OR_AARRGGBB'));return;
          }
          changed(()=>{s.palette[brush]=val;});
        },{commit:true,max:9,aria:t('COLOUR_CODE')});
        hex.style.width='127px';
        colourInput.addEventListener('change',()=>changed(()=>{s.palette[brush]=colourInput.value;}));
        colourRow.append(div('flex',colourInput,hex),span('inline-note',w+' × '+h+' px'));
      } else colourRow.append(note(t('ERASER_TRANSPARENT_PIXEL')));
    }
    palette();repaint();
    let pointer=null,prev=null,dirty=false;
    function paint(e) {
      if(e.pointerId!==pointer)return;
      const rect=canvas.getBoundingClientRect();
      const x=Math.floor((e.clientX-rect.left)*w/rect.width), y=Math.floor((e.clientY-rect.top)*h/rect.height);
      if(x<0 || y<0 || x>=w || y>=h){prev=null;return;}
      const [x0,y0]=prev??[x,y],count=Math.max(1,Math.abs(x0-x),Math.abs(y0-y));
      const key=e.buttons===2?'.':brush;
      for(let j=1;j<=count;j++) {
        const i=Math.round(x0+(x-x0)*j/count), k=Math.round(y0+(y-y0)*j/count);
        const old=s.frames[frame][k];
        if(old[i]===key) continue;
        if(!dirty){remember();dirty=true;}
        s.frames[frame][k]=old.slice(0,i)+key+old.slice(i+1);
      }
      prev=[x,y];repaint();
    }
    canvas.addEventListener('contextmenu',e=>e.preventDefault());
    canvas.addEventListener('pointerdown',e=>{
      if(pointer!==null || (e.button!==0 && e.button!==2))return;
      pointer=e.pointerId;canvas.setPointerCapture(pointer);paint(e);
    });
    canvas.addEventListener('pointermove',paint);
    canvas.addEventListener('lostpointercapture',e=>{
      if(pointer!==e.pointerId)return;
      pointer=prev=null;
      if(dirty) {dirty=false;renderTree();renderBar();refresh();renderFrames();}
    });
    const frames=div('swatches');
    function renderFrames() {
      frames.replaceChildren();
      s.frames.forEach((v,i)=>{
        const b=button(t('FRAME')+(i+1),null,()=>{frame=i;repaint();renderFrames();},'frame',true);
        b.append(thumbnail(s,'sprites',36,false,i));b.setAttribute('aria-pressed',String(frame===i));frames.append(b);
      });
      const more=square(t('DUPLICATE_FRAME'),'copy',()=>changed(()=>{
        s.frames.splice(frame+1,0,[...s.frames[frame]]);frame++;
      }),'secondary');
      more.disabled=s.frames.length>=(doc.api>=3?32:8);
      const less=square(t('DELETE_FRAME'),'trash',()=>changed(()=>s.frames.splice(frame,1)),'secondary danger');
      less.disabled=s.frames.length===1;
      frames.append(more,less);
    }
    renderFrames();
    box.append(colours,colourRow,grid,group(div('caption',t('ANIMATION_FRAMES')),frames),
      num(s,'fps',t('FRAMES_PER_SECOND_2'),1,doc.api>=3?30:12,4));
    return box;
  }
  function sourceEditor(){
    const txt=typeof doc==='string'?doc:JSON.stringify(doc,null,2);
    const editor=textBox(raw??txt,(v,n)=>{
      remember(n);raw=v===txt?null:v;refresh();buttons();
    },{long:true,rows:18,aria:t('MOD_CODE')});
    editor.className='code';editor.spellcheck=false;editor.autocapitalize='off';editor.wrap='off';
    const apply=button(t('APPLY'),'check',applyCode,'primary');
    const revert=button(t('DISCARD_CHANGES'),'undo',()=>canLeave(render),'secondary');
    const buttons=()=>{apply.disabled=revert.disabled=raw===null;};
    buttons();
    const status=div('',checks());status.id='code-status';
    return div('stack',note(t('THIS_IS_THE_ENTIRE_MOD_APPLY')),
      editor,status,div('toolbar',revert,apply));
  }
  function render() {
    if(clearPreview){clearPreview();clearPreview=null;}
    $('#notice').replaceChildren();
    validate();
    renderTop();renderTree();renderBar();
    $('#editor').replaceChildren(tab==='code'?sourceEditor():tab==='art'?studio():tab==='languages'?translationsView():fields());
    renderInspector();renderBottom();
  }
  restore().then(render);
})();
