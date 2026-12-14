'use strict';
(() => {
  const H=HearthFormat, E=HearthExamples;
  const $=s=>document.querySelector(s), modal=$('#modal');
  const ROOT='project', CACHE='lasthearth:editor:1';
  const compact=new Intl.NumberFormat(undefined,{maximumFractionDigits:1});
  let en=false, doc=E.tea(), kind='resources', index=0, tab='fields', raw=null;
  let frame=0, brush=null, messageTimer, lintTimer, saved=true, issue=null, recentField=null;
  const past=[],future=[];
  const t=(ru,eng)=>en?eng:ru;
  const label=(obj)=>obj ? (en && obj.en || obj.name || obj.id || '…') : '…';
  const title=()=>en && doc.nameEn || doc.name || doc.id || '…';
  const elements=()=>kind===ROOT?[doc]:(doc[kind]??[]);
  const current=()=>elements()[index]??doc;
  const glyphs={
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
  const names={
    project:['Мод','Mod','Проект','Project'],resources:['Ресурс','Resource','Ресурсы','Resources'],
    buildings:['Постройка','Building','Постройки','Buildings'],recipes:['Рецепт','Recipe','Рецепты','Recipes'],
    research:['Исследование','Research','Исследования','Research'],sprites:['Рисунок','Sprite','Рисунки','Sprites'],
    animals:['Животное','Animal','Животные','Animals'],plants:['Растение','Plant','Растения','Plants'],
    biomes:['Биом','Biome','Биомы','Biomes'],traits:['Черта','Trait','Черты','Traits'],
    professions:['Профессия','Profession','Профессии','Professions'],factions:['Фракция','Faction','Фракции','Factions'],
    events:['Событие','Event','События','Events'],diseases:['Болезнь','Disease','Болезни','Diseases'],
    scripts:['Правило','Script','Правила','Scripts'],scenarios:['Сценарий','Scenario','Сценарии','Scenarios'],
    widgets:['Показатель','Indicator','Показатели','Indicators']
  };
  const name=(key,plural=false)=>names[key][(en?1:0)+(plural?2:0)];
  const ru={
    construction:'Стройматериалы',mining:'Добыча',crops:'Посевы',livestock:'Животноводство',kitchen:'Кухня',materials:'Материалы',equipment:'Снаряжение',science:'Наука',crafts:'Ремесло',
    food:'Еда',home:'Дом',furniture:'Мебель',decor:'Декор',climate:'Климат',water:'Вода',storage:'Склады',farm:'Ферма',forest:'Лес',metal:'Металл',power:'Энергия',medicine:'Медицина',
    security:'Защита',leisure:'Досуг',transport:'Транспорт',memorial:'Память',foundations:'Основы',city:'Город',mechanics:'Механика',farming:'Хозяйство',culture:'Культура',
    relations:'Связи',health:'Здоровье',preserving:'Заготовки',technology:'Технологии',station:'Рабочее место',wall:'Стена',
    spring:'Весна',summer:'Лето',autumn:'Осень',winter:'Зима',day:'День',warehouse:'Склад',people:'Люди',world:'Мир',low:'Меньше цели',high:'Выше цели',none:'Нет',any:'Любой',
    valley:'Долина',highlands:'Нагорье',steppe:'Степь',berry:'Ягоды',mushroom:'Грибы',deer:'Олень',goat:'Коза',cow:'Корова',sheep:'Овца',chicken:'Курица',pig:'Свинья',boar:'Кабан',hare:'Заяц',
    all:'Все работы',chop:'Рубка',forage:'Собирательство',mine:'Добыча',build:'Стройка',haul:'Переноска',harvest:'Сбор урожая',cook:'Готовка',research:'Наука',craft:'Ремесло',growth:'Рост растений',reach:'Достичь цели',deliver:'Доставить',
    wood:'Древесина',stone:'Камень',meals:'Обеды',cloth:'Ткань',parts:'Детали',silver:'Серебро',herbs:'Травы',clothing:'Одежда',tools:'Инструменты',fuel:'Топливо',clay:'Глина',sand:'Песок',planks:'Доски',bricks:'Кирпич',glass:'Стекло',fish:'Рыба',salmon:'Лосось',birch:'Берёза',apples:'Яблоки',potatoes:'Картофель',wheat:'Пшеница',corn:'Кукуруза',rice:'Рис',vegetables:'Овощи',milk:'Молоко',eggs:'Яйца',wool:'Шерсть',carcasses:'Туши',meat:'Мясо',hides:'Шкуры',fur:'Мех',flour:'Мука',bread:'Хлеб',smoked:'Копчёности',cheese:'Сыр',preserves:'Консервы',paper:'Бумага',ink:'Чернила',books:'Книги',lenses:'Линзы',gears:'Шестерни',springs:'Пружины',clocks:'Часы',cement:'Цемент',tiles:'Плитка',soap:'Мыло',dye:'Краска',tapestries:'Гобелены',
    bench:'Верстак',sawmill:'Лесопилка',kiln:'Обжиг',glassworks:'Стекольня',mixer:'Бетономешалка',stove:'Кухня',mill:'Мельница',bakery:'Пекарня',dairy:'Сыроварня',apiary:'Пасека',butcher:'Разделка',smoker:'Коптильня',cannery:'Консервный цех',cellar:'Погреб',forge:'Кузница',engineering:'Механический цех',refinery:'Перегонка',optician:'Оптический стол',clockshop:'Часовая мастерская',tailor:'Швейный стол',loom:'Ткацкий станок',dyehouse:'Красильня',papermill:'Бумажная мельница',printing:'Печатный станок',clinic:'Медпункт',herbalist:'Травная лавка',soapmaker:'Мыловарня',infirmary:'Санаторий',
    insulation:'Утепление',agriculture:'Земледелие',defense:'Оборона',energy:'Энергия',industry:'Производство',radio:'Радиосвязь',masonry:'Каменная кладка',pollination:'Пчеловодство'
  };
  const human=k=>!en && H.has(ru,k)?ru[k]:(k[0]?.toUpperCase()??'')+k.slice(1).replaceAll('_',' ');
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
    modal.replaceChildren(div('dialog-heading',h,square(t('Закрыть','Close'),'close',()=>modal.close())),
      div('dialog-content',...children));
    if(!modal.open)modal.showModal();
    modal.scrollTop=0;
  }
  function confirmAction(title,msg,action,run,destructive=false) {
    dialog(title,el('p','',msg),div('actions',
      button(t('Отмена','Cancel'),null,()=>modal.close(),'secondary'),
      button(action,destructive?'trash':null,()=>{modal.close();run();},destructive?'danger secondary':'primary')));
  }
  modal.addEventListener('click',e=>{
    if(e.target!==modal) return;
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) modal.close();
  });
  function choice(next,k=ROOT,i=0) {
    doc=next;raw=null;tab=typeof doc==='string'?'code':'fields';kind=k;index=i;frame=0;brush=null;
    recentField=null;
  }
  function save() {
    try {
      localStorage.setItem(CACHE,JSON.stringify({en,doc,kind,index,raw}));
      saved=true;
    } catch { saved=false; }
  }
  function restore(){
    try {
      const cached=JSON.parse(localStorage.getItem(CACHE));
      if(!cached)return;
      en=!!cached.en;
      const data=cached.doc;
      if(typeof data==='string') H.verify(data);
      else if(data?.api!==2 || H.kinds.some(k=>k in data && !Array.isArray(data[k]))) return;
      choice(data);
      if(H.kinds.includes(cached.kind) && doc[cached.kind]?.[cached.index]) {kind=cached.kind;index=cached.index;}
      if(typeof cached.raw==='string') {raw=cached.raw;tab='code';}
    } catch {saved=false;}
  }
  function snapshot(){return JSON.stringify({doc,kind,index,frame,tab,raw});}
  function remember(field=null) {
    if(field && field===recentField)return;
    recentField=field;
    past.push(snapshot());
    let budget=0;
    for(let i=past.length-1;i>=0;i--){
      budget+=past[i].length;
      if(budget>3000000 || past.length-i>40){past.splice(0,i+1);break;}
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
    const state=JSON.parse(stack.pop());
    ({doc,kind,index,tab,frame,raw}=state);
    recentField=brush=null;
    if(modal.open)modal.close();
    render();
  }
  function changed(edit) {remember();edit();render();}
  function canLeave(fn) {
    if(raw===null || typeof doc==='string' && raw===doc) {fn();return;}
    confirmAction(t('Есть правки в коде','Unapplied code'),
      t('Примените код, чтобы сохранить правки. При переходе сейчас они будут отменены.','Apply the code to keep your changes. Leaving now will discard them.'),
      t('Отбросить','Discard'),()=>{raw=null;fn();},true);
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
    clearTimeout(lintTimer);issue=null;
    try{H.verify(raw??H.encode(doc),en);}
    catch(e){issue=e;}
    save();
  }
  function refresh() {
    clearTimeout(lintTimer);
    const status=$('#bottom .flex>span');
    if(status)status.textContent=t('Сохраняем…','Saving…');
    lintTimer=setTimeout(()=>{
      validate();
      renderInspector();renderBottom();
      const errorBox=$('#code-status');
      if(errorBox)errorBox.replaceChildren(checks());
    },180);
  }
  function newProject(){
    function use(sample) {
      remember();choice(sample?E.tea():E.blank(en),sample?'resources':ROOT);
      modal.close();render();window.scrollTo(0,0);
      if(!sample) $('#editor input')?.focus();
    }
    dialog(t('Новый мод','New mod'),note(t('Текущий черновик будет заменён. Скачайте его, если он ещё понадобится.','This replaces your draft. Download it first if you need a copy.')),
      div('tile-grid',button(t('Пустой мод','Blank mod'),'plus',()=>use(false),'secondary'),
        button(t('Пример с чайной','Tea house example'),'recipes',()=>use(true),'secondary')),
      button(t('Открыть файл','Open a file'),'open',()=>$('#upload').click(),'action-link'));
  }
  async function importMod(file) {
    if(!file)return;
    try {
      if(file.size>H.limit)throw Error(t('Файл превышает 512 КиБ.','File exceeds 512 KiB.'));
      const input=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
      const data=H.verify(input,en);
      confirmAction(t('Открыть мод','Open mod'),t('«'+data.meta.name+'» заменит черновик в этом браузере.','“'+data.meta.name+'” will replace your local draft.'),
        t('Открыть','Open'),()=>{
          remember();choice(data.doc);render();
          window.scrollTo(0,0);
          flash(t('Мод открыт','Mod opened'));
        });
    } catch(e) {dialog(t('Файл не открыт','Could not open file'),problem(e),note(t('Ваш текущий мод не изменился.','Your current mod is unchanged.')));}
  }
  function problem(e) {
    return div('problem',el('strong','',e.path??t('Файл','File')),span('',e.message));
  }
  function applyCode() {
    if(raw===null)return true;
    try {
      const result=H.verify(raw,en);
      remember();choice(result.doc);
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
      dialog(t('Исправьте мод перед скачиванием','Fix your mod before downloading'),problem(issue),
        button(t('Перейти к ошибке','Go to problem'),'pencil',()=>{modal.close();jump();},'secondary'));
      return;
    }
    const source=H.encode(doc),pack=H.verify(source,en);
    const link=el('a');
    link.href=URL.createObjectURL(new Blob([source],{type:'application/octet-stream'}));
    link.download=pack.meta.id+'.lhmod';document.body.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    flash(t('В игре откройте «Моды» → + и выберите '+link.download,'In the game, go to Mods → + and choose '+link.download));
  }
  function help(){
    dialog(t('Как установить мод','Install your mod'),
      el('ol','',...[
        t('Измените пример или создайте пустой мод. Нажмите на название проекта, чтобы поменять автора, ID и версию.','Edit the example or start a blank mod. Select the project name to edit author, ID and version.'),
        t('Добавьте объекты и рисунки. Вкладка «Код» открывает весь файл для сложных изменений.','Add items and sprites. The Code tab opens the entire file for advanced edits.'),
        t('Скачайте .lhmod и перенесите его на телефон. В главном меню LastHearth откройте «Моды», нажмите + и выберите файл.','Download the .lhmod and move it to your phone. On the LastHearth title screen choose Mods, tap + and open your file.'),
        t('Включите мод и начните новую колонию. В старых сохранениях останется прежний набор правил.','Enable it and start a new colony. Existing saves keep their original rules.')
      ].map(v=>el('li','',v))),
      note(t('Один черновик хранится в этом браузере. Редактор не отправляет файл на сервер. Проверка зависимостей между разными модами завершается в игре.','One draft is stored in this browser. The editor does not upload your files. The game checks dependencies between separate mods.')),
      note(t('Файлы API 1 редактируются в коде. API 2 поддерживает визуальные формы и рисунки. Лимит файла 512 КиБ.','API 1 uses the code view. API 2 supports forms and sprites. Files can be up to 512 KiB.')),
      div('actions',button(t('Сбросить черновик','Reset draft'),'trash',()=>confirmAction(t('Очистить черновик?','Reset draft?'),
        t('Откроется исходный пример. Для сохранения своего мода сначала скачайте его.','This restores the example. Download your mod first if you want to keep it.'),
        t('Сбросить','Reset'),()=>{choice(E.tea(),'resources');past.length=future.length=0;render();},true),'danger'),
        button(t('Понятно','Got it'),null,()=>modal.close(),'primary')));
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
      const ids=['item','workshop','study','recipe','sprite','region','animal','plant','trait','profession','disease','faction','event','rule','story','indicator'];
      const entry=E.entry(k,fresh(k,ids[H.kinds.indexOf(k)]),en,size);
      remember();(doc[k]??=[]).push(entry);
      select(k,doc[k].length-1,k==='sprites'?'art':'fields');
      if (k!=='sprites') {const first=$('#editor input');first?.focus();first?.select();}
    });
  }
  function addMenu(){
    if(typeof doc==='string') {newProject();return;}
    const nodes=[];
    for(const [section,items] of [
      [t('Создание','Production'),['resources','buildings','research','recipes','sprites']],
      [t('Мир и люди','World and people'),['biomes','plants','animals','traits','professions','diseases']],
      [t('Истории','Stories'),['events','scripts','factions','scenarios','widgets']]
    ]) {
      nodes.push(div('overline',section),div('tile-grid',...items.map(k=>button(name(k),k,()=>k==='sprites'?newSprite(false):add(k),'secondary'))));
    }
    dialog(t('Добавить в мод','Add to mod'),...nodes);
  }
  function duplicate(){
    canLeave(()=>{
      const copy=structuredClone(current());
      copy.id=fresh(kind,copy.id);
      if(kind!=='sprites' && !copy.sprite && doc.sprites?.some(s=>s.id===current().id)) copy.sprite=current().id;
      remember();doc[kind].splice(index+1,0,copy);select(kind,index+1);
    });
  }
  function remove() {
    const uses=links(kind,current().id);
    confirmAction(t('Удалить объект?','Delete item?'),label(current())+' · '+(uses.length?
      t('Связанных объектов — '+uses.length+'. Их нужно будет изменить перед скачиванием.','Linked items — '+uses.length+'. Update them before downloading.'):
      t('Объект исчезнет из мода.','This item will be removed from your mod.')),t('Удалить','Delete'),()=>{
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
      else if(doc.sprites?.some(s=>s.id===row.id)) {
        const updated=at('sprites',row.id);
        if(updated!==row.id) row.sprite=updated;
      }
      field(row,'station','buildings');field(row,'research','research');field(row,'biome','biomes');
      if(k==='factions') field(row,'cost','resources');
      else goods(row,'cost');
      for(const f of ['input','output','supplies'])goods(row,f);
      field(row,'reward','resources');
      if(row.requires) row.requires=row.requires.map(v=>at('research',v));
      for(const r of [row.a,row.b]) if(r) {
        field(r,'cost','resources');field(r,'reward','resources');action(r);
      }
      if(row.when)row.when=row.when.map(s=>s.replace(/^(\s*)(\S+)/,(_,a,b)=>a+metric(b)));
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
      dialog(t('ID не изменён','ID unchanged'),
        note(t('ID должен быть уникальным. Начните со строчной латинской буквы. Допустимы a–z, 0–9 и ._- до 48 знаков.','Choose a unique ID up to 48 characters. Begin with a lowercase letter. Use a–z, 0–9 and ._-')));
      return;
    }
    remember();
    refs((g,key)=>{
      if(kind===ROOT) return key.startsWith(old+':')?v+key.slice(old.length):key;
      if(g===kind) return key===old?v:key===doc.id+':'+old?doc.id+':'+v:key;
    },true);
    if(kind!==ROOT && kind!=='sprites' && !r.sprite && doc.sprites?.some(s=>s.id===old))r.sprite=old;
    r.id=v;validate();renderTree();renderInspector();renderBottom();
    if(!r.name || kind==='sprites')renderBar();
  }
  function renderTop() {
    document.title='LastHearth · '+t('Редактор модов','Mod Editor');
    document.documentElement.lang=en?'en':'ru';
    const logo=el('img');logo.src='hearth.svg';logo.alt='';
    const open=()=>$('#upload').click();
    const file=t('Открыть','Open'),exp=t('Скачать .lhmod','Export .lhmod');
    const lang=button(en?'RU':'EN',null,()=>{en=!en;render();},'lang');
    lang.title=lang.ariaLabel=t('Switch to English','Переключить на русский');
    $('#top').replaceChildren(div('navbar',div('brand',logo,'LastHearth'),div('navtitle',t('Редактор модов','Mod editor')),
      div('spacer'),div('actions',
        button(t('Новый','New'),'plus',newProject,'new-label'),
        square(t('Новый мод','New mod'),'plus',newProject,'new-icon'),
        button(file,'open',open,'import-label secondary'),square(file,'open',open,'import-icon secondary'),
        button(exp,'download',download,'primary export-label'),square(exp,'download',download,'export-icon primary')),
      div('actions options',lang,square(t('Как установить мод','Install a mod'),'help',help))));
  }
  function colour(s) {return s.length===9?'#'+s.slice(3)+s.slice(1,3):s;}
  function spriteFor(obj,k){
    if(k==='sprites')return obj;
    if(!obj || k===ROOT)return null;
    const id=obj.sprite??obj.id;
    return doc.sprites?.find(s=>s.id===id || doc.id+':'+s.id===id);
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
    const s=spriteFor(obj,k);
    if(!s)return span('thumb',icon(k));
    const canvas=el('canvas');
    canvas.width=s.frames[0][0].length;canvas.height=s.frames[0].length;
    const scale=size/Math.max(canvas.width,canvas.height);
    canvas.style.width=canvas.width*scale+'px';canvas.style.height=canvas.height*scale+'px';
    canvas.setAttribute('aria-hidden','true');
    draw(canvas,s,n);
    if(animate && s.frames.length>1 && !motion.matches){
      animations.push({canvas,s,n});
      animationTimer??=setInterval(advance,80);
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
    if(!document.hidden && !motion.matches && animations.length)animationTimer??=setInterval(advance,80);
  });
  motion.addEventListener('change',()=>{renderBar();renderInspector();});
  function treeParts(){
    if(typeof doc==='string')return [div('panel-pad stack',el('h2','',t('Старый формат','Legacy mod')),note(t('Редактируйте правила API 1 прямо в коде.','Edit API 1 rules directly in code.')),button(t('Новый мод','New mod'),'plus',newProject,'secondary'))];
    const project=button('',null,()=>select(ROOT),'project'+(kind===ROOT?' current':''));
    project.append(span('project-icon',icon('project')),div('project-info',el('strong','cut',title()),el('small','cut',t('Мод','Mod')+' · v'+doc.version)),icon('pencil'));
    project.title=t('Свойства мода','Mod properties');
    const body=div('tree-body');
    for(const k of H.kinds) {
      if(k==='sprites' || !doc[k]?.length)continue;
      const create=square(t('Добавить','Add')+' · '+name(k),'plus',()=>add(k));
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
    if(!body.children.length)body.append(div('panel-pad',note(t('Добавьте первый объект в свой мод.','Add the first item to your mod.'))));
    const art=button('',null,artList,'tree-row'+(kind==='sprites'?' selected':''));
    art.append(span('thumb',icon('sprites')),span('cut',name('sprites',true)),span('count',String(doc.sprites?.length??0)));
    const end=div('tree-end group',art,button(t('Добавить объект','Add item'),'plus',addMenu));
    return [project,body,end];
  }
  function renderTree() {
    const tree=$('#tree'),scroll=tree.scrollTop;
    tree.replaceChildren(div('panel',...treeParts()));
    tree.scrollTop=scroll;
    $('.nav-mobile')?.remove();
    const menu=button('',null,()=>dialog(t('Состав мода','Mod contents'),...treeParts(),button(t('Новый мод','New mod'),'plus',newProject,'secondary')),'open-tree');
    menu.append(icon('list'),span('cut',typeof doc==='string'?'API 1':title()),icon('down'));
    const mobile=div('nav-mobile',menu,square(t('Добавить объект','Add item'),'plus',addMenu,'secondary gold'));
    $('main').prepend(mobile);
  }
  function artList(){
    const nodes=(doc.sprites??[]).map((s,i)=>{
      const b=button('',null,()=>select('sprites',i,'art'),'secondary');
      b.append(thumbnail(s,'sprites',34),span('cut',s.id));return b;
    });
    dialog(name('sprites',true),nodes.length?div('tile-grid',...nodes):note(t('В этом моде ещё нет рисунков.','This mod has no sprites yet.')),
      button(t('Новый рисунок','New sprite'),'plus',()=>newSprite(false),'secondary'));
  }
  function more() {
    const b=[button(t('Отменить','Undo'),'undo',()=>undo(),'secondary undo'),button(t('Повторить','Redo'),'redo',()=>undo(false),'secondary redo')];
    if(kind!==ROOT) {
      b.push(button(t('Дублировать','Duplicate'),'copy',duplicate,'secondary'));
      for(const [step,txt] of [[-1,t('Переместить выше','Move up')],[1,t('Переместить ниже','Move down')]]) {
        const target=index+step;
        if(target>=0 && target<elements().length) b.push(button(txt,'list',()=>canLeave(()=>{
          modal.close();changed(()=>{const a=elements();a.splice(target,0,...a.splice(index,1));index=target;});
        }),'secondary'));
      }
      b.push(button(t('Удалить','Delete'),'trash',()=>canLeave(remove),'secondary danger'));
    }
    dialog(t('Действия','Actions'),...b);
    historyState();
  }
  function renderBar(){
    const legacy=typeof doc==='string';
    const controls=div('actions',square(t('Отменить','Undo'),'undo',()=>undo(),'undo'),
      square(t('Повторить','Redo'),'redo',()=>undo(false),'redo optional'),
      square(t('Действия','Actions'),'more',more));
    const titleText=legacy?'API 1':kind===ROOT?t('Свойства мода','Mod properties'):label(current());
    const preview=button(t('Предпросмотр','Preview'),null,()=>dialog(t('Предпросмотр','Preview'),...inspectorParts()),'preview-chip',true);
    preview.append(thumbnail(current(),kind,46,true),icon('eye'));
    const row=div('title-row',preview,
      div('title-main',div('overline',icon(kind),legacy?t('Правила','Rules'):name(kind)),el('h1','',titleText)),controls);
    const tabs=div('tabs');
    for(const [mode,key,text] of [['fields','sliders',t('Свойства','Properties')],['art','draw',t('Рисунок','Sprite')],['code','code',t('Код','Code')]]) {
      if(legacy && mode!=='code' || mode==='art' && kind===ROOT)continue;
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
    const key=(match?path.slice(match[0].length+1):path).split(/[.[]/)[0];
    const input=Array.from($('#editor').querySelectorAll('[data-key]')).find(el=>el.dataset.key===key);
    if(input){input.closest('details')?.setAttribute('open','');input.focus();input.scrollIntoView({block:'center'});}
  }
  function checks(){
    const total=H.bytes(raw??H.encode(doc));
    const box=div('checks');
    if(issue) {
      const b=button('',null,jump,'problem');
      b.append(div('flex',icon('alert'),issue.path??t('Ошибка','Error')),span('',issue.message));box.append(b);
    } else box.append(div('flex good',icon('check'),el('strong','',t('Проверка пройдена','Validation passed'))));
    box.append(el('small','',t('Файл','File')+' · '+compact.format(total/1024)+' / 512 '+t('КиБ','KiB')+' · API '+(typeof doc==='string'?1:2)));
    if(doc.requires && Object.keys(doc.requires).length)box.append(note(t('Связи с другими модами проверит игра.','The game will verify external dependencies.')));
    return box;
  }
  function inspectorParts(){
    const parts=[];
    if(typeof doc!=='string') {
      const row=current(),d=div('description');
      const graphic=div('backdrop',div('overline',icon('eye'),t('В игре','In game')),thumbnail(row,kind,128,true));
      const heading=el('h2','',kind===ROOT?title():label(row));
      const category=row.category?human(row.category):name(kind);
      d.append(heading,span('badge',icon(kind),category));
      const desc=en && row.descriptionEn || row.description || en && row.textEn || row.text;
      if(desc)d.append(el('p','',desc));
      const stats=el('dl','stats');
      function stat(text,key,value) {
        stats.append(div('',el('dt','',text),el('dd','',icon(key),String(value))));
      }
      if(kind==='resources') {
        stat(t('Цена','Price'),'coin',row.price??1);
        stat(t('На старте','At start'),'project',row.start??0);
      } else if (['research','buildings','recipes'].includes(kind)) {
        stat(t('Работа','Work'),'clock',(row.seconds??(kind==='research'?60:15)) + t(' сек.',' s'));
        if(kind==='buildings')stat(t('Тип','Type'),'buildings',human(row.type??'station'));
        else if(kind==='recipes')stat(t('Выход','Yield'),'project',Object.values(row.output??{}).reduce((a,b)=>a+b,0));
        else stat(t('Требований','Prerequisites'),'research',row.requires?.length??0);
      } else if(kind==='sprites') {
        stat(t('Размер','Size'),'grid',row.frames[0][0].length+' × '+row.frames[0].length);
        stat(t('Кадры','Frames'),'sprites',row.frames.length);
      } else if(kind===ROOT) {
        stat(t('Объекты','Items'),'project',H.kinds.reduce((s,k)=>s+(doc[k]?.length??0),0)-(doc.sprites?.length??0));
        stat(name('sprites',true),'sprites',doc.sprites?.length??0);
      }
      if(stats.children.length)d.append(stats);
      parts.push(div('panel preview',graphic,d));
      const linked=links(kind,row.id);
      if(linked.length) {
        const panel=div('panel panel-pad group',div('subheading',icon('chain'),t('Где используется','Used by')));
        for(const [k,i] of linked) {
          const obj=doc[k][i], b=button('',null,()=>select(k,i),'link-row');
          b.append(thumbnail(obj,k,26),div('meta',el('small','cut',name(k)),el('strong','cut',label(obj))),icon('chevron'));
          panel.append(b);
        }
        parts.push(panel);
      } else if(kind==='recipes' || kind==='buildings') {
        const panel=div('panel panel-pad group',div('subheading',icon('chain'),t('Нужно для работы','Requirements')));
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
      span('flex '+(saved?'':'warn'),icon(saved?'disk':'alert'),saved?t('Черновик сохранён в браузере','Draft saved in this browser'):t('Скачайте файл, черновик не сохранён','Download your file. Draft not saved')),
      span('footer-info',t('Для новых колоний LastHearth','For new LastHearth colonies')),
      button(t('Как установить мод','How to install a mod'),'help',help)));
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
  function refsFor(k,empty='',value='') {
    const values=[];
    if(empty)values.push(['',empty]);
    for(const v of (doc[k]??[])) {
      if(k==='research' && v===current())continue;
      values.push([v.id,label(v)+(label(v)===v.id?'':' · '+v.id)]);
    }
    for(const id of H.core[k]??[])values.push(['core:'+id,human(id)+' · core:'+id]);
    if(value && !values.some(([id])=>id===value))values.push([value,value]);
    return values;
  }
  const twin=(...a)=>div('twin',...a), group=(...a)=>div('group',...a);
  const section=(title,key)=>div('subheading',icon(key),title);
  function details(text,...nodes) {
    return el('details','divided',el('summary','',text),div('subform',...nodes));
  }
  const drop=(fn,txt=t('Убрать','Remove'))=>square(txt,'close',fn,'secondary');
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
      },{min:1,max:small?100:999,aria:t('Количество','Amount')+' · '+k});
      box.append(div('mapping',pick,amt,drop(()=>changed(()=>{
        delete row[key][k];if(optional && !Object.keys(row[key]).length)delete row[key];
      }))));
    }
    const next=options.find(([id])=>!H.has(row[key]??{},id));
    const b=addLine(t('Добавить ресурс','Add resource'),()=>changed(()=>{(row[key]??={})[next[0]]=1;}), !next || pairs.length>=(small?4:10));
    b.dataset.key=key;box.append(b);return box;
  }
  function requirements(row) {
    const box=group(div('caption',t('Предыдущие исследования','Prerequisites')));
    const all=refsFor('research'), values=row.requires??[];
    values.forEach((v,i)=>{
      const b=selectBox(all.filter(([id])=>id===v || !values.includes(id)),v,next=>changed(()=>values[i]=next),t('Предшественник','Prerequisite')+' '+(i+1));
      b.dataset.key='requires';
      box.append(div('line-edit',b,drop(()=>changed(()=>{values.splice(i,1);if(!values.length)delete row.requires;}))));
    });
    const next=all.find(([id])=>!values.includes(id));
    box.append(addLine(t('Добавить требование','Add prerequisite'),()=>changed(()=>{(row.requires??=[]).push(next[0]);}),!next || values.length>=16));
    return box;
  }
  function ruleEditor(){
    const panel=group(section(t('Стартовые запасы и темп','Starting stock and pace'),'sliders'));
    const options=[
      ...H.basic.map(k=>['start.'+k,t('Запас','Stock')+' · '+human(k)]),
      ...H.rates.map(k=>['rate.'+k,t('Темп','Pace')+' · '+human(k)+' %'])
    ];
    for(const [key,value] of Object.entries(doc.rules??{})) {
      const rate=key.startsWith('rate.');
      const max=rate?200:key==='start.silver'?999:120;
      const sel=selectBox(options.filter(([k])=>k===key || !H.has(doc.rules,k)),key,v=>changed(()=>{
        const amount=doc.rules[key];delete doc.rules[key];
        doc.rules[v]=v.startsWith('rate.')?100:Math.min(120,Number(amount)||0);
      }),t('Правило','Rule'));
      const input=textBox(value,(v,n)=>{remember(n);doc.rules[key]=v?Number(v):'';refresh();},{min:rate?50:0,max,aria:key});
      panel.append(div('mapping',sel,input,drop(()=>changed(()=>{delete doc.rules[key];if(!Object.keys(doc.rules).length)delete doc.rules;}))));
    }
    const next=options.find(([id])=>!H.has(doc.rules??{},id));
    panel.append(addLine(t('Добавить правило','Add rule'),()=>changed(()=>{(doc.rules??={})[next[0]]=next[0].startsWith('rate.')?100:35;}),!next));
    return panel;
  }
  function strings(r,key,title,example){
    const box=group(div('caption',title));
    (r[key]??[]).forEach((value,i)=>{
      const inp=textBox(value,(v,n)=>{remember(n);r[key][i]=v;refresh();},{max:180,aria:title+' '+(i+1),key});
      box.append(div('line-edit',inp,drop(()=>changed(()=>{
        r[key].splice(i,1);if(!r[key].length)delete r[key];
      }))));
    });
    box.append(addLine(t('Добавить','Add')+' · '+example,()=>changed(()=>{(r[key]??=[]).push(example);}),r[key]?.length>=8));
    return box;
  }
  function deal(r,optional){
    const part=group();
    for(const [f,v,caption] of [['cost','amount',t('Отдать','Give')],['reward','count',t('Получить','Receive')]]) {
      const obj=refsFor('resources',optional?t('Ничего','Nothing'):'');
      const select=selectBox(obj,r[f],s=>changed(()=>{
        if(!s){delete r[f];delete r[v];}else{r[f]=s;r[v]??=1;}
      }));
      const n=num(r,v,t('Количество','Quantity'),1,100,r[f]?1:'—',true);
      n.querySelector('input').disabled=!r[f];
      part.append(div('params',field(caption,select),n));
    }
    return part;
  }
  function specialFields(r) {
    const box=div('stack');
    const n=(k,title,a,b,base)=>num(r,k,title,a,b,base);
    const interval=max=>n('interval',t('Интервал, дни','Interval, days'),1,max,1);
    const measure=row=>twin(line(row,'measure',t('Показатель','Measure'),112),num(row,'target',t('Цель','Target'),1,1000000,1));
    if(['events','scripts','widgets','diseases'].includes(kind)) box.append(strings(r,'when',t('Условия','Conditions'),'day >= 4'));
    switch(kind) {
      case 'biomes':
        box.append(twin(pick(r,'base',t('Ландшафт','Terrain'),['any','valley','highlands','steppe'],'any'),n('temperature',t('Тепло, Δ°C','Heat, Δ°C'),-20,20,0)),
          twin(n('fertility',t('Плодородие, %','Fertility, %'),40,180,100),n('soil',t('Почва','Soil'),-100,100,0)),
          details(t('Температура по сезонам','Seasonal temperatures'),twin(...H.seasons.map(k=>n(k,human(k),-15,15,0)))));
        break;
      case 'animals':case 'plants':{
        const animal=kind==='animals';
        const bases=animal?'deer goat cow sheep chicken pig boar hare':'berry mushroom';
        box.append(twin(pick(r,'base',t('Вид','Species'),bases.split(' '),animal?'deer':'berry'),
          pick(r,'biome',t('Биом','Biome'),refsFor('biomes',t('Любой','Any')))),
          twin(n('count',t('Количество','Count'),1,16,1),n('interval',t('Восстановление, дни','Respawn, days'),0,180,0)));
        if(animal)box.append(twin(n('speed',t('Скорость, %','Speed, %'),50,175,100),n('size',t('Размер, %','Size, %'),65,125,100)));
        const item=selectBox(refsFor('resources',animal?t('По умолчанию','Default'):''),r.reward,v=>changed(()=>{
          if(!v){delete r.reward;delete r.amount;}else r.reward=v;
        }));
        const amt=n('amount',t('Количество','Amount'),1,12,r.reward?1:'—');amt.querySelector('input').disabled=!r.reward;
        box.append(twin(field(t('Добыча','Harvest'),item),amt));break;
      }
      case 'traits':case 'professions':
        box.append(twin(n('settler',t('Номер жителя','Settler number'),1,128,1),pick(r,'job',t('Занятие','Activity'),H.jobs,'all')),
          twin(n('rate',t('Темп, %','Pace, %'),50,200,100),n('warmth',t('Тепло','Warmth'),-10,15,0)));break;
      case 'diseases':case 'scripts':
        box.append(twin(n('chance',t('Шанс, %','Chance, %'),1,100,100),interval(365)));
        if(kind==='diseases')box.append(n('severity',t('Тяжесть','Severity'),1,75,25));
        else box.append(n('limit',t('Предел срабатываний','Trigger limit'),1,3650,1),strings(r,'do',t('Эффекты','Effects'),'give core:wood 4'));
        break;
      case 'factions':
        box.append(twin(n('goodwill',t('Отношение','Relations'),-100,100,0),n('minimum',t('Для торговли','Trade threshold'),-100,100,0)),
          num(r,'interval',t('Интервал, дни','Interval, days'),1,90,3),deal(r,false));break;
      case 'events':
        box.append(line(r,'text',t('Текст события','Event text'),110,{long:true,counter:true}),
          line(r,'textEn',t('Событие на английском','Event text in English'),110,{optional:true}));
        for(const v of ['a','b'])box.append(div('subform',section(t('Вариант ','Option ')+v.toUpperCase(),'events'),
          twin(line(r[v],'label',t('Ответ','Answer'),22),line(r[v],'en',t('По-английски','In English'),22,{optional:true})),
          deal(r[v],true),strings(r[v],'do',t('Последствия','Consequences'),'mood 3')));
        break;
      case 'scenarios':
        box.append(amountEditor(r,'supplies',t('Стартовый груз','Starting supplies'),true,true));
        r.steps.forEach((s,i)=>{
          const cut=drop(()=>changed(()=>r.steps.splice(i,1)));cut.disabled=r.steps.length===1;
          box.append(div('subform',div('flex between',section(t('Шаг ','Step ')+(i+1),'scenarios'),cut),
            line(s,'name',t('Цель','Goal'),56),line(s,'description',t('Задание','Task'),240,{long:true}),
            measure(s),pick(s,'action',t('Действие','Action'),['reach','deliver'],'reach'),
            amountEditor(s,'reward',t('Награда','Reward'),true,true),
            details(t('Перевод','Translation'),line(s,'en','Name',56,{optional:true}),line(s,'descriptionEn','Description',240,{optional:true,long:true}))));
        });
        box.append(addLine(t('Добавить шаг','Add step'),()=>changed(()=>r.steps.push(E.step(en))),r.steps.length>=12));break;
      case 'widgets':
        box.append(twin(pick(r,'slot',t('Экран','Screen'),['world','warehouse','people']),
          pick(r,'warn',t('Предупреждать','Alert'),['none','low','high'],'none')),measure(r));break;
    }
    return box;
  }
  function fields(){
    const r=current(),project=kind===ROOT;
    const box=div('stack');
    const id=line(r,'id',t('Идентификатор','Identifier'),48);
    if(kind==='sprites') {
      box.append(twin(id,num(r,'fps',t('Кадры в секунду','Frames per second'),1,12,4)),
        note(t('Размер и число кадров указаны в предпросмотре. Откройте «Рисунок», чтобы изменить пиксели.','See dimensions and frames in Preview. Open Sprite to paint.')),
        button(t('Изменить рисунок','Edit sprite'),'draw',()=>select(kind,index,'art'),'secondary'));
      return box;
    }
    const max=project?36:H.categories[kind]||kind==='scripts'?56:48;
    const nameKey=project?'nameEn':'en';
    const altName=!!(en && r[nameKey]);
    const altDesc=!!(en && r.descriptionEn);
    const mainName=line(r,altName?nameKey:'name',t('Название',altName?'Name in English':'Name'),max,{optional:kind==='scripts'||altName});
    box.append(twin(mainName,id));
    if(project)box.append(twin(line(r,'author',t('Автор','Author'),32),line(r,'version',t('Версия','Version'),24)));
    if(project || kind!=='scripts')box.append(line(r,altDesc?'descriptionEn':'description',t('Описание',altDesc?'Description in English':'Description'),project?140:240,
      {long:true,optional:!project||altDesc,counter:true,placeholder:t('Как этот объект работает в игре','How this works in the game')}));
    if(project) {
      box.append(button(t('Добавить объект','Add item'),'plus',addMenu,'secondary'),ruleEditor(),
        details(t('Совместимость и зависимости','Compatibility and dependencies'),line(r,'compatibleSince',t('Совместим с версии','Compatible since'),24,{optional:true}),
          note(t('Для зависимостей используйте поле requires во вкладке «Код».','Use requires in the Code tab to add dependencies.'))));
    } else {
      if(H.categories[kind]) {
        const defaultCategory={resources:'materials',buildings:r.type==='wall'?'home':r.type==='decor'?'decor':'crafts',recipes:'crafts',research:'foundations'}[kind];
        const category=pick(r,'category',t('Категория','Category'),[['',t('Авто','Auto')+' · '+human(defaultCategory)],...H.categories[kind]]);
        const duration=num(r,'seconds',t('Время работы, сек.','Work time, s'),1,3600,kind==='research'?60:15);
        const study=pick(r,'research',t('Исследование','Research'),refsFor('research',t('Не требуется','Not required')));
        const g=div('stack divided',section(t('В игре','Gameplay'),'sliders'));
        if(kind==='resources')g.append(category,
          twin(num(r,'price',t('Цена в серебре','Price in silver'),1,999,1),num(r,'start',t('На старте, шт.','Starting amount'),0,999,0)));
        if(kind==='buildings')g.append(twin(category,pick(r,'type',t('Тип','Type'),['station','wall','decor'],'station',true)),
          twin(duration,num(r,'strength',t('Прочность','Strength'),1,999,60)),study,amountEditor(r,'cost',t('Стоимость постройки','Construction cost')));
        if(kind==='recipes')g.append(twin(category,pick(r,'station',t('Место работы','Station'),refsFor('buildings'),'core:bench')),
          twin(duration,pick(r,'season',t('Сезон','Season'),[['',t('Круглый год','All year')],...H.seasons])),study,
          amountEditor(r,'input',t('Ингредиенты','Ingredients'),false,true),amountEditor(r,'output',t('Результат','Output')));
        if(kind==='research')g.append(twin(category,duration),requirements(r),amountEditor(r,'cost',t('Цена исследования','Research cost'),false,true));
        box.append(g);
      } else box.append(specialFields(r));
      const art=pick(r,'sprite',t('Рисунок','Sprite'),refsFor('sprites',t('Авто','Auto')+(doc.sprites?.some(s=>s.id===r.id)?' · '+r.id:'')));
      const row=div('input-pair',art.lastChild,square(t('Редактировать рисунок','Edit sprite'),'draw',()=>select(kind,index,'art'),'secondary'));
      const artTitle=art.firstChild;artTitle.className='caption';row.firstChild.ariaLabel=artTitle.textContent;
      box.append(div('field',artTitle,row));
    }
    box.append(details(en && (altName||altDesc)?'Default text':t('Английский перевод','English translation'),
      line(r,altName?'name':nameKey,altName?'Default name':'Name',max,{optional:!altName || kind==='scripts'}),
      line(r,altDesc?'description':'descriptionEn',altDesc?'Default description':'Description',project?140:240,{long:true,optional:!project||!altDesc})));
    return box;
  }
  function newSprite(bind=true){
    const choices=[8,16,24,32,48,64,96,128].map(size=>button(size+' × '+size,'grid',()=>{
      if(!bind){add('sprites',size);return;}
      const r=current();
      canLeave(()=>{
        modal.close();remember();
        const id=fresh('sprites',H.namePattern.test(r.id)?r.id:'sprite');
        (doc.sprites??=[]).push(E.entry('sprites',id,en,size));
        r.sprite=id;select(kind,index,'art');
      });
    },'secondary'));
    dialog(t('Размер рисунка','Sprite size'),note(t('Начните с 16 × 16 или 32 × 32 пикселей.','Start with 16 × 16 or 32 × 32 pixels.')),div('tile-grid',...choices));
  }
  function studio(){
    const row=current(),s=spriteFor(row,kind),box=div('stack');
    if(!s){
      box.append(note(t('У объекта пока нет своего рисунка. Создайте новый или выберите готовый в свойствах.','Create a new sprite or select an existing one in Properties.')),
        button(t('Новый рисунок','New sprite'),'plus',()=>newSprite(true),'secondary'));
      return box;
    }
    const used=links('sprites',s.id);
    if(used.length>1){
      const warning=div('toolbar',note(t('Общий рисунок · объектов '+used.length,'Shared sprite · '+used.length+' items')));
      if(kind!=='sprites')warning.append(button(t('Сделать копию','Make private copy'),'copy',()=>changed(()=>{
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
    canvas.setAttribute('aria-label',t('Поле для рисования. Доступно также редактирование в коде.','Drawing canvas. You can also edit pixels in Code.'));
    const grid=div('grid-canvas'+(w<=48?' lined':''),canvas);
    grid.style.width=Math.floor(350*Math.min(1,w/h))+'px';
    grid.style.setProperty('--px',100/w+'%');grid.style.setProperty('--py',100/h+'%');
    const erase=square(t('Ластик','Eraser'),'eraser',()=>{brush='.';palette();},'colour');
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
      const add=square(t('Добавить цвет','Add colour'),'plus',()=>changed(()=>{
        const id=Array.from({length:94},(_,i)=>String.fromCharCode(i+33)).find(x=>x!=='.' && !H.has(s.palette,x));
        if(id){s.palette[id]='#f9c568';brush=id;}
      }),'secondary colour');
      add.disabled=Object.keys(s.palette).length>=93;colours.append(add);
      colourRow.replaceChildren();
      if(brush!=='.'){
        const colourInput=el('input');colourInput.type='color';colourInput.value='#'+s.palette[brush].slice(-6);
        colourInput.ariaLabel=t('Выбранный цвет','Current colour');
        colourInput.style.width='64px';
        const hex=textBox(s.palette[brush],(val,n)=>{
          if(!/^#(?:[0-9a-f]{6}|[0-9a-f]{8})$/i.test(val)){
            n.value=s.palette[brush];flash(t('Формат #RRGGBB или #AARRGGBB','Use #RRGGBB or #AARRGGBB'));return;
          }
          changed(()=>{s.palette[brush]=val;});
        },{commit:true,max:9,aria:t('Код цвета','Colour code')});
        hex.style.width='127px';
        colourInput.addEventListener('change',()=>changed(()=>{s.palette[brush]=colourInput.value;}));
        colourRow.append(div('flex',colourInput,hex),span('inline-note',w+' × '+h+' px'));
      } else colourRow.append(note(t('Ластик · прозрачный пиксель','Eraser · transparent pixel')));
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
        const b=button(t('Кадр ','Frame ')+(i+1),null,()=>{frame=i;repaint();renderFrames();},'frame',true);
        b.append(thumbnail(s,'sprites',36,false,i));b.setAttribute('aria-pressed',String(frame===i));frames.append(b);
      });
      const more=square(t('Дублировать кадр','Duplicate frame'),'copy',()=>changed(()=>{
        s.frames.splice(frame+1,0,[...s.frames[frame]]);frame++;
      }),'secondary');
      more.disabled=s.frames.length>=8;
      const less=square(t('Удалить кадр','Delete frame'),'trash',()=>changed(()=>s.frames.splice(frame,1)),'secondary danger');
      less.disabled=s.frames.length===1;
      frames.append(more,less);
    }
    renderFrames();
    box.append(colours,colourRow,grid,group(div('caption',t('Кадры анимации','Animation frames')),frames),
      num(s,'fps',t('Кадров в секунду','Frames per second'),1,12,4));
    return box;
  }
  function sourceEditor(){
    const txt=typeof doc==='string'?doc:JSON.stringify(doc,null,2);
    const editor=textBox(raw??txt,(v,n)=>{
      remember(n);raw=v===txt?null:v;refresh();buttons();
    },{long:true,rows:18,aria:t('Код мода','Mod code')});
    editor.className='code';editor.spellcheck=false;editor.autocapitalize='off';editor.wrap='off';
    const apply=button(t('Применить','Apply'),'check',applyCode,'primary');
    const revert=button(t('Отменить правки','Discard changes'),'undo',()=>canLeave(render),'secondary');
    const buttons=()=>{apply.disabled=revert.disabled=raw===null;};
    buttons();
    const status=div('',checks());status.id='code-status';
    return div('stack',note(t('Здесь открыт весь мод. Примените изменения перед переходом к свойствам.','This is the entire mod. Apply changes before switching to Properties.')),
      editor,status,div('toolbar',revert,apply));
  }
  function render() {
    $('#notice').replaceChildren();
    validate();
    renderTop();renderTree();renderBar();
    $('#editor').replaceChildren(tab==='code'?sourceEditor():tab==='art'?studio():fields());
    renderInspector();renderBottom();
  }
  restore();render();
})();
