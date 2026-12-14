/* LastHearth mod authoring format. Standalone and local, with no runtime dependency on the game. */
'use strict';
const HearthFormat = (() => {
  const words = s => s.split(' ');
  const flags = words('start rate');
  const basic = words('wood stone food meals medicine metal cloth parts silver herbs wheat vegetables bread flour planks bricks glass');
  const rates = words('chop mine build craft cook research growth');
  const core = {
    resources: words('wood stone food meals medicine metal cloth parts silver rifles clothing herbs armor tools fuel shotguns longrifles clay sand planks bricks glass fish salmon birch apples potatoes wheat corn rice vegetables milk eggs wool carcasses meat hides fur flour bread smoked cheese preserves paper ink books lenses gears springs clocks cement tiles soap dye tapestries'),
    research: words('insulation agriculture defense energy industry radio medicine spec_insulation spec_agronomy spec_batteries spec_manufacturing spec_medicine spec_diplomacy spec_joinery spec_ceramics spec_glassmaking blueprints masonry hydraulics concrete tiling baths district mechanics precision winding telescope timepieces grid nightshift pollination dyeing preservation weaving pickling pastry rotation papermaking print schooling archive festival galleries renaissance survey caravans charter ledger league exchange guilds botany soapmaking care cleanliness rehabilitation healing longevity'),
    buildings: words('bench sawmill kiln glassworks mixer stove mill bakery dairy apiary butcher smoker cannery cellar forge engineering refinery optician clockshop tailor loom dyehouse papermill printing clinic herbalist soapmaker infirmary'),
    facilities: words('wall door bed fire stock stove bench lamp heater trap cotton herbgarden table recreation forge tailor clinic solar battery freezer turret radio grave bridge statue prisonbed hospital barricade generator watermill hydroponic cooler drill training refinery stonewall pen sawmill kiln glassworks greenhouse depot brickwall concretewall fishing_pier fishing_net pine birch orchard potato wheat corn rice vegetables irrigation composter butcher smoker mill bakery dairy cannery chair cabinet bookshelf rug planter fountain well pump tank basin school gazebo papermill printing library stage gallery engineering optician clockshop observatory mixer bath soapmaker dyehouse loom apiary cellar herbalist market_hall pavilion posthouse infirmary substation milestone window simple_grave pyre armchair screen sideboard toolrack lectern')
  };
  const categories = {
    resources: words('construction mining crops livestock kitchen materials equipment science crafts'),
    buildings: words('crops food home furniture decor climate water storage farm forest materials metal power crafts science medicine security leisure transport memorial'),
    research: words('foundations city mechanics farming culture relations health'),
    recipes: words('construction kitchen preserving technology crafts health')
  };
  const seasons = words('spring summer autumn winter');
  const jobs = words('all chop forage mine build haul harvest cook research fuel remove craft tend extinguish repair hunt tame capture prison_care rescue bury refuel drill train salvage remove_wire excavate special_research explore roof feed scout comfort mod_build mod_craft mod_study errand');
  const life = words('biomes animals plants traits professions diseases factions events scripts');
  const kinds = [...Object.keys(categories), 'sprites', ...life, 'scenarios', 'widgets'];
  const keys = {
    resources:'start price', buildings:'type cost strength research seconds',
    research:'requires cost seconds', recipes:'station input output seconds season research',
    biomes:'base temperature spring summer autumn winter fertility soil',
    animals:'base count interval size speed biome reward amount', plants:'base count interval reward amount biome',
    traits:'settler job rate warmth', professions:'settler job rate warmth',
    diseases:'when chance interval severity', factions:'goodwill minimum cost amount reward count interval',
    events:'when text textEn a b', scripts:'when do limit interval chance',
    scenarios:'supplies steps', widgets:'slot measure target warn when'
  };
  const limit = 512 * 1024;
  const bytes = s => new TextEncoder().encode(s).length;
  const isObject = x => x !== null && typeof x === 'object' && !Array.isArray(x);
  const has = (obj,key) => Object.prototype.hasOwnProperty.call(obj,key);
  const encode = doc => typeof doc === 'string' ? doc : JSON.stringify(doc);
  const namePattern = /^[a-z][a-z0-9_.-]{0,47}$/;
  const tagPattern=/^[a-zA-Z]{2,3}(?:-[a-zA-Z]{4})?(?:-(?:[a-zA-Z]{2}|[0-9]{3}))?$/;
  const versionPattern = /^\d+(\.\d+){0,2}$/;
  const unsafeChar = /[\p{Cc}\p{Cf}\p{Cs}\u2028\u2029]/u;
  function verify(source,en=false) {
    let offset = 0, tokens = 0;
    function error(path,key,...values) {
      const problem = new Error(HearthCopy.get(en,key,values));
      problem.path = path;
      throw problem;
    }
    const need = (condition,path,key,...values) => {if (!condition) error(path,key,...values);};
    const syntax = (key='CHECK_JSON_SYNTAX',...values) => {
      const before = source.slice(0,offset);
      error('JSON · '+before.split('\n').length+':'+(offset-before.lastIndexOf('\n')),key,...values);
    };
    function space(){while (/[\t\n\r ]/.test(source.charAt(offset))) offset++;}
    function eat(c){space(); if (source[offset]!==c) return false; offset++; return true;}
    // Detect duplicate fields and integer syntax before normalising imported JSON.
    function string(){
      space(); const start = offset;
      if (source[offset]!=='"') syntax();
      offset++;
      while (offset<source.length) {
        const c = source[offset++];
        if (c==='"') {
          let s; try {s = JSON.parse(source.slice(start,offset));} catch {syntax();}
          if (s.length>4096 || unsafeChar.test(s)) syntax('INVALID_CHARACTER_OR_STRING_TOO_LONG');
          return s;
        }
        if (c==='\\') offset++;
        if (offset>start+24580) syntax();
      }
      syntax('CLOSE_THE_QUOTED_STRING');
    }
    function parse(depth) {
      if (++tokens>32000 || depth>16) syntax('NESTING_OR_VALUE_COUNT_LIMIT_EXCEEDED');
      if (eat('{')) {
        const obj=Object.create(null);
        if (!eat('}')) {
          do {
            const k=string();
            if (!k || k.length>128 || !eat(':')) syntax();
            if (has(obj,k)) syntax('DUPLICATE_FIELD_0',k);
            obj[k]=parse(depth+1);
          } while (eat(','));
          if (!eat('}')) syntax();
        }
        return obj;
      }
      if (eat('[')) {
        const a=[];
        if (!eat(']')) {
          do { a.push(parse(depth+1)); } while (eat(','));
          if (!eat(']')) syntax();
        }
        return a;
      }
      if (source[offset]==='"') return string();
      if (source.startsWith('true',offset)) {offset+=4;return true;}
      if (source.startsWith('false',offset)) {offset+=5;return false;}
      const start=offset;
      if (source[offset]==='-') offset++;
      const first=offset;
      while (/[0-9]/.test(source.charAt(offset))) offset++;
      const n=Number(source.slice(start,offset));
      if (offset===first || (offset>first+1 && source[first]==='0') || n>2147483647 || n< -2147483648 || /[eE.]/.test(source.charAt(offset)))
        syntax('USE_INTEGERS_STRINGS_TRUE_FALSE_LISTS');
      return n;
    }
    const text = (v,p,n) => need(typeof v==='string' && v.trim() && v.length<=n,p,'ENTER_1_TO_0_CHARACTERS',n);
    const number = (v,p,a,b) => need(Number.isInteger(v) && v>=a && v<=b,p,'ENTER_AN_INTEGER_FROM_0_TO',a,b);
    const one = (v,p,options) => need(options.includes(v),p,'CHOOSE_A_SUPPORTED_VALUE');
    const object = (v,p) => need(isObject(v),p,'EXPECTED_AN_OBJECT');
    const list = (v,p,min,max) => need(Array.isArray(v) && v.length>=min && v.length<=max,p,'EXPECTED_0_TO_1_ENTRIES',min,max);
    const only = (v,p,names) => {
      object(v,p);
      const allowed=new Set(words(names));
      for (const k of Object.keys(v)) need(allowed.has(k),p+'.'+k,'UNKNOWN_FIELD');
    };
    const id = (v,p) => need(typeof v==='string' && namePattern.test(v),p,'START_WITH_A_LOWERCASE_LETTER_USE');
    const version = (v,p) => need(typeof v==='string' && v.length<=24 && versionPattern.test(v),p,'ENTER_A_VERSION_SUCH_AS_1');
    function meta(m) {
      id(m.id,'id');version(m.version,'version');
      for (const [k,n] of Object.entries({name:36,author:32,description:140})) text(m[k],k,n);
    }
    function rule(key,v,legacy) {
      const [type,k,...rest]=key.split('.');
      need(!rest.length && flags.includes(type) && (type==='start'?basic:rates).includes(k),'rules.'+key,'UNKNOWN_RULE');
      if (legacy) need(/^\d{1,4}$/.test(v),key,'USE_AN_INTEGER');
      number(legacy?+v:v,key,type==='rate'?50:0,type==='rate'?200:k==='silver'?999:120);
    }
    function translations(owner,path,limits) {
      if(!has(owner,'translations'))return;
      const bucket=owner.translations,base=path+'.translations',seen=new Set();
      object(bucket,base);
      need(Object.keys(bucket).length>0 && Object.keys(bucket).length<=32,base,'USE_1_TO_32_LANGUAGES');
      for(const [tag,fields] of Object.entries(bucket)) {
        const p=base+'.'+tag;
        need(tagPattern.test(tag),p,'USE_A_LANGUAGE_TAG_SUCH_AS');
        need(!seen.has(tag.toLowerCase()),p,'DUPLICATE_LANGUAGE');
        seen.add(tag.toLowerCase());
        only(fields,p,Object.keys(limits).join(' '));
        need(Object.keys(fields).length,p,'ENTER_TEXT_OR_REMOVE_THIS_LANGUAGE');
        for(const [key,value] of Object.entries(fields))text(value,p+'.'+key,limits[key]);
      }
    }
    function classic() {
      const values=Object.create(null);
      need(source.length<=4096 && bytes(source)<=8192,'API 1','API_1_FILE_TOO_LARGE');
      for (const line of source.split(/\r?\n/)) {
        need(!unsafeChar.test(line),'API 1','INVALID_CHARACTER');
        if (!line.trim() || line.trim().startsWith('#')) continue;
        const i=line.indexOf('='), k=line.slice(0,i).trim();
        need(i>0 && !has(values,k),k,'CHECK_KEY_VALUE_SYNTAX_AND_DUPLICATE');
        values[k]=line.slice(i+1).trim();
      }
      need(values.api==='1','api','OPEN_AN_API_1_OR_2');
      meta(values);
      const quest=has(values,'quest.afterBuild');
      if (quest) {
        const int = (v,p,n) => {need(/^\d{1,4}$/.test(v),p,'USE_AN_INTEGER');number(+v,p,1,n);};
        int(values['quest.afterBuild'],'quest.afterBuild',999);
        text(values['quest.title'],'quest.title',36); text(values['quest.text'],'quest.text',110);
        for (const k of ['quest.a','quest.b']) {
          text(values[k],k,90);
          const parts=values[k].split('|');
          need(parts.length===5 && parts[1]!==parts[3],k,'CHECK_THE_EXCHANGE');
          text(parts[0],k,22);one(parts[1],k,basic);one(parts[3],k,basic);
          int(parts[2],k,100);int(parts[4],k,100);
        }
      }
      const lang=Object.create(null);
      for(const [key,v] of Object.entries(values))if(key.startsWith('lang.')){
        const dot=key.indexOf('.',5);
        need(dot>5,key,'INVALID_LANGUAGE_KEY');
        (lang[key.slice(5,dot)]??=Object.create(null))[key.slice(dot+1)]=v;
      }
      if(Object.keys(lang).length)translations({translations:lang},'api1',{name:36,description:140,
        ...(quest?{'quest.title':36,'quest.text':110,'quest.a':22,'quest.b':22}:{})});
      const fields=Object.keys(values).filter(k=>!k.startsWith('lang.') && !words('api id name version author description').includes(k));
      need(fields.length,'API 1','ADD_A_RULE');
      for (const k of fields) if (!(quest && /^quest\.(title|text|afterBuild|a|b)$/.test(k))) rule(k,values[k],true);
      return {doc:source,meta:values};
    }
    need(bytes(source)<=limit,'512 KiB','REDUCE_THE_FILE_SIZE');
    if (!/^[\r\n \t]*[{[]/.test(source)) return classic();
    const m=parse(0);
    space(); if (offset!==source.length) syntax();
    only(m,'mod','api id name author version description requires rules compatibleSince nameEn descriptionEn translations '+kinds.join(' '));
    translations(m,'mod',{name:36,description:140});
    number(m.api,'api',2,2);
    meta(m);
    need(!['core','lasthearth.collection'].includes(m.id),'id','RESERVED_NAME');
    if (has(m,'nameEn')) text(m.nameEn,'nameEn',36);
    if (has(m,'descriptionEn')) text(m.descriptionEn,'descriptionEn',140);
    if (has(m,'compatibleSince')) {
      version(m.compatibleSince,'compatibleSince');
      const pack = s => s.split('.').map(x=>x.padStart(24,'0')).concat(['0'.repeat(24),'0'.repeat(24)]).slice(0,3).join('');
      need(pack(m.compatibleSince)<=pack(m.version),'compatibleSince','LATER_THAN_THE_MOD_VERSION');
    }
    const dependencies=m.requires ?? {};
    object(dependencies,'requires');
    need(Object.keys(dependencies).length<=31,'requires','UP_TO_31_DEPENDENCIES');
    for (const [k,v] of Object.entries(dependencies)) {
      id(k,'requires');version(v,'requires.'+k);
      need(k!==m.id,'requires','A_MOD_CANNOT_REQUIRE_ITSELF');
    }
    if (has(m,'rules')) {
      object(m.rules,'rules');
      need(Object.keys(m.rules).length,'rules','REMOVE_THE_EMPTY_SECTION');
      for (const [k,v] of Object.entries(m.rules)) rule(k,v,false);
    }
    const index=new Map(), slots=new Map();
    for (const kind of kinds) {
      const rows=m[kind] ?? [];
      list(rows,kind,0,kind==='scenarios'?16:life.includes(kind)?64:256);
      const entries=new Map();
      for (const [i,row] of rows.entries()) {
        const path=kind+'['+i+']';
        object(row,path);id(row.id,path+'.id');
        need(!entries.has(row.id),path+'.id','THIS_ID_ALREADY_EXISTS_IN_THIS');
        entries.set(row.id,row);
      }
      index.set(kind,entries);
    }
    need(m.rules || kinds.some(k=>k!=='sprites' && index.get(k).size),'mod','ADD_A_GAME_ITEM_OR_A');
    const canonical = v => v.includes(':')?v:m.id+':'+v;
    function ref(kind,v,p,base=kind) {
      text(v,p,97);
      const [owner,key,...rest]=canonical(v).split(':');
      const ok=!rest.length && namePattern.test(key??'') && (
        owner===m.id ? index.get(kind)?.has(key) : owner==='core' ? core[base]?.includes(key) : has(dependencies,owner));
      need(ok,p,'UNKNOWN_REFERENCE_0',v);
      return canonical(v);
    }
    function amounts(v,p,required=false,small=false) {
      if (v===undefined && !required) return;
      object(v,p);
      const n=Object.keys(v).length, max=small?4:10;
      need((!required || n>0) && n<=max,p,'EXPECTED_0_TO_1_RESOURCES',(required?1:0),max);
      const seen=new Set();
      for (const [k,q] of Object.entries(v)) {
        const lookup=ref('resources',k,p);
        need(!seen.has(lookup),p,'DUPLICATE_RESOURCE');
        seen.add(lookup);
        number(q,p+'.'+k,1,small?100:999);
      }
    }
    function sprite(d,p) {
      only(d,p,'id fps frames palette');
      number(d.fps??4,p+'.fps',1,12);
      object(d.palette,p+'.palette');
      number(Object.keys(d.palette).length,p+'.palette',1,93);
      for (const [key,color] of Object.entries(d.palette)) {
        need(/^[!-~]$/.test(key) && key!=='.' && typeof color==='string' && /^#(?:[a-f0-9]{6}|[a-f0-9]{8})$/i.test(color),
          p+'.palette','USE_AN_ASCII_SYMBOL_OTHER_THAN');
      }
      list(d.frames,p+'.frames',1,8);
      const h=d.frames[0]?.length, w=d.frames[0]?.[0]?.length;
      number(w,p+'.width',1,128);number(h,p+'.height',1,128);
      let visible=false;
      for (const [i,frame] of d.frames.entries()) {
        list(frame,p+'.frames['+i+']',h,h);
        for (const [y,line] of frame.entries()) {
          const key=p+'.frames['+i+']['+y+']';
          need(typeof line==='string' && line.length===w,key,'ROW_WIDTH_MUST_BE_0',w);
          for (const c of line) if (c!=='.') {
            need(has(d.palette,c),key,'UNKNOWN_COLOUR_0',c);
            const val=d.palette[c];
            if (val.length===7 || !val.startsWith('#00')) visible=true;
          }
        }
      }
      need(visible,p+'.frames','PAINT_AT_LEAST_ONE_VISIBLE_PIXEL');
    }
    let population=0,commands=0;
    const metricRefs = new Map(Object.entries({
      stock:'resources',known:'research',exists:'buildings',story:'scenarios',choice:'events',answered:'events',goodwill:'factions'
    }));
    function metric(v,p,personal=false) {
      text(v,p,112);
      const [op,...parts]=v.split('.'),arg=parts.join('.');
      if(op==='person' && personal) one(arg,p,words('health mood warmth stress fatigue thirst energy'));
      else if(op==='flag') flag(arg,p);
      else if(metricRefs.has(op)) ref(metricRefs.get(op),arg,p,op==='exists'?'facilities':metricRefs.get(op));
      else one(v,p,words('day people built season temperature research'));
      return op;
    }
    function flag(v,p) {need(/^[a-z][a-z0-9_-]{0,31}$/.test(v),p,'CHECK_THE_FLAG_NAME');}
    function instructions(row,p,k,kind) {
      const values=row[k]??[];
      list(values,p+'.'+k,kind==='scripts' && k==='do'?1:0,8);
      if (kind!=='widgets') commands+=values.length;
      for (const [i,v] of values.entries()) {
        const path=p+'.'+k+'['+i+']';
        text(v,path,180);
        const parts=v.trim().split(/ +/),[op,arg]=parts;
        const invalid = () => error(path,'CHECK_INSTRUCTION_0',v);
        let a=-20,b=20;
        if(k==='when') {
          if(parts.length!==3 || !words('== != < > <= >=').includes(arg)) invalid();
          if(metric(op,path)==='season') {one(parts[2],path,seasons);continue;}
          a=-1000000;b=1000000;
        } else {
          const simple=['mood','warmth','cure'].includes(op);
          if(parts.length!==(simple?2:3)) invalid();
          switch(op) {
            case 'give': case 'take':
              if (kind!=='scripts') invalid();
              ref('resources',arg,path);a=1;b=100;break;
            case 'add': case 'set':flag(arg,path);a=-1000;b=1000;break;
            case 'goodwill':ref('factions',arg,path);break;
            case 'sick':ref('diseases',arg,path);a=1;b=75;break;
            case 'cure':a=1;b=75;break;
            case 'mood': case 'warmth':break;
            default:invalid();
          }
        }
        const raw=parts[parts.length-1];
        if (!/^[+-]?\d+$/.test(raw)) invalid();
        number(Number(raw),path,a,b);
      }
    }
    function exchange(row,p,required) {
      if(!required) {
        only(row,p,'label en translations cost amount reward count do');
        translations(row,p,{label:22});
        text(row.label,p+'.label',22);
        if (has(row,'en')) text(row.en,p+'.en',22);
        instructions(row,p,'do','events');
      }
      for (const [k,v] of [['cost','amount'],['reward','count']]) {
        if (required || has(row,k) || has(row,v)) {
          ref('resources',row[k],p+'.'+k);
          number(row[v],p+'.'+v,1,100);
        }
      }
      if(row.cost && row.reward) need(canonical(row.cost)!==canonical(row.reward),p,'USE_TWO_DIFFERENT_RESOURCES');
    }
    function gauge(row,p,step) {
      const op=metric(row.measure,p+'.measure',!step && row.slot==='people');
      const max={known:1,exists:1,answered:1,person:100,goodwill:100,research:7,choice:3,season:3,story:13}[op]??1000000;
      number(row.target??1,p+'.target',1,max);
      if (step) {
        one(row.action??'reach',p+'.action',['reach','deliver']);
        need(!['choice','story'].includes(op),p+'.measure','USE_ANSWERED_OR_FLAG');
        need(row.action!=='deliver' || (op==='stock' && (row.target??1)<=999),p+'.measure','DELIVERY_REQUIRES_STOCK_AND_A_TARGET');
      }
    }
    for (const k of kinds) for (const [i,d] of (m[k]??[]).entries()) {
      const p=k+'['+i+']';
      if (k==='sprites') {sprite(d,p);continue;}
      only(d,p,'id name en sprite description descriptionEn translations '+(has(categories,k)?'category ':'')+keys[k]);
      translations(d,p,{name:has(categories,k)?56:48,description:240,...(k==='events'?{text:110}:{})});
      if (k!=='scripts' || has(d,'name')) text(d.name,p+'.name',has(categories,k)||k==='scripts'?56:48);
      if (has(d,'en')) text(d.en,p+'.en',life.includes(k)?48:56);
      for(const field of ['description','descriptionEn']) if(has(d,field)) text(d[field],p+'.'+field,240);
      if (has(d,'sprite')) ref('sprites',d.sprite,p+'.sprite');
      if (has(d,'category')) one(d.category,p+'.category',categories[k]);
      if (has(d,'research')) ref('research',d.research,p+'.research');
      const range = (key,a,b) => {if (has(d,key)) number(d[key],p+'.'+key,a,b);};
      range('seconds',1,3600);range('price',1,999);range('strength',1,999);range('start',0,999);
      if (['scripts','diseases','events','widgets'].includes(k)) instructions(d,p,'when',k);
      switch(k) {
        case 'buildings':
          one(d.type??'station',p+'.type',['station','wall','decor']);
          amounts(d.cost,p+'.cost',true);break;
        case 'research':
          list(d.requires??[],p+'.requires',0,16);
          for (const v of d.requires??[]) ref('research',v,p+'.requires');
          amounts(d.cost,p+'.cost');break;
        case 'recipes':
          ref('buildings',d.station??'core:bench',p+'.station');
          if (has(d,'season')) one(d.season,p+'.season',seasons);
          amounts(d.input,p+'.input');amounts(d.output,p+'.output',true);break;
        case 'biomes':
          one(d.base??'any',p+'.base',words('any valley highlands steppe'));
          range('temperature',-20,20);range('fertility',40,180);range('soil',-100,100);
          for (const s of seasons) range(s,-15,15);break;
        case 'animals':case 'plants':
          range('count',1,16);range('interval',0,180);population+=d.count??1;
          if(has(d,'biome')) ref('biomes',d.biome,p+'.biome');
          if(k==='animals') {
            one(d.base??'deer',p+'.base',words('deer goat cow sheep chicken pig boar hare'));
            range('speed',50,175);range('size',65,125);
          } else one(d.base??'berry',p+'.base',['berry','mushroom']);
          if (k==='plants' || has(d,'reward') || has(d,'amount')) {
            ref('resources',d.reward,p+'.reward');range('amount',1,12);
          }
          break;
        case 'traits':case 'professions':
          range('settler',1,128);range('rate',50,200);range('warmth',-10,15);
          if(has(d,'job')) {text(d.job,p+'.job',32);one(d.job.toLowerCase(),p+'.job',jobs);}
          break;
        case 'factions':
          range('goodwill',-100,100);range('minimum',-100,100);range('interval',1,90);
          exchange(d,p,true);break;
        case 'events':
          text(d.text,p+'.text',110);
          if(has(d,'textEn')) text(d.textEn,p+'.textEn',110);
          exchange(d.a,p+'.a',false);exchange(d.b,p+'.b',false);break;
        case 'scripts':case 'diseases':
          range('chance',1,100);range('interval',1,365);range('severity',1,75);range('limit',1,3650);
          if(k==='scripts') instructions(d,p,'do',k);break;
        case 'scenarios':
          amounts(d.supplies,p+'.supplies',false,true);
          list(d.steps,p+'.steps',1,12);
          for(const [j,row] of d.steps.entries()) {
            const path=p+'.steps['+j+']';
            only(row,path,'name en description descriptionEn translations measure target action reward');
            translations(row,path,{name:56,description:240});
            text(row.name,path+'.name',56);text(row.description,path+'.description',240);
            if(has(row,'en')) text(row.en,path+'.en',56);
            if(has(row,'descriptionEn')) text(row.descriptionEn,path+'.descriptionEn',240);
            gauge(row,path,true);amounts(row.reward,path+'.reward',false,true);
          }
          break;
        case 'widgets':
          one(d.slot,p+'.slot',words('world warehouse people'));one(d.warn??'none',p+'.warn',words('none low high'));
          slots.set(d.slot,(slots.get(d.slot)??0)+1);
          need(slots.get(d.slot)<=6,p+'.slot','UP_TO_SIX_INDICATORS_PER_SCREEN');
          gauge(d,p,false);break;
      }
    }
    need(population<=128 && commands<=1024,'mod','UP_TO_128_PLANTS_AND_ANIMALS');
    const visited=new Set(), active=new Set();
    function visit(d) {
      if (!d || visited.has(d.id)) return;
      need(!active.has(d.id),'research['+m.research.indexOf(d)+'].requires','CIRCULAR_RESEARCH_PATH_VIA_0',d.id);
      active.add(d.id);
      for (const v of d.requires??[]) {
        const [owner,key]=canonical(v).split(':');
        if (owner===m.id) visit(index.get('research').get(key));
      }
      active.delete(d.id);visited.add(d.id);
    }
    for (const d of index.get('research').values()) visit(d);
    return {doc:m,meta:m};
  }
  return {verify,encode,bytes,kinds,life,categories,core,seasons,jobs,keys,basic,rates,limit,has,namePattern,tagPattern};
})();
