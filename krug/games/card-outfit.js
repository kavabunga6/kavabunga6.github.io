'use strict'
// A local view over standard playing cards. Only already-visible faces have keys.
// No URLs or references to a personal deck belong in a game or room snapshot.
window.createCardOutfit=({root,prefs,store,show,t,icon})=>{
 const types=['classic','night','mint','paper','custom']
 const suits='CDSH',ranks=['A','K','Q','J','10','9','8','7','6','5','4','3','2']
 const active=()=>types.includes(prefs.cardSkin)?prefs.cardSkin:'classic'
 let dialog,assets,loading,saving=false
 function load(){
  if(!loading)loading=CardLooks.load().then(saved=>assets=saved)
  return loading
 }
 function skin(container,name,back){
  container.dataset.cardSkin=name
  container.toggleAttribute('data-card-back',!!back)
  if(back)container.style.setProperty('--personal-back','url("'+back+'")')
  else container.style.removeProperty('--personal-back')
 }
 function pictures(container,images){
  for(const svg of container.querySelectorAll('svg.pt-face[data-card-key]')){
   const src=images?.cards[svg.dataset.cardKey]||images?.face
   const old=svg.querySelector('.look-art')
   if(old&&old.querySelector('image').getAttribute('href')===src)continue
   old?.remove()
   if(!src)continue
   // Leave the two original indices above light, opaque corners in the fan.
   const layer=document.createElementNS(svg.namespaceURI,'g')
   layer.classList.add('look-art')
   layer.innerHTML='<image width="100" height="140" preserveAspectRatio="xMidYMid slice"/>'+
    '<path fill="#fff9ef" d="M0 0H27V38Q27 48 17 48H0Z M100 140H73V102Q73 92 83 92H100Z"/>'
   layer.firstChild.setAttribute('href',src)
   svg.querySelector('.pt-pips').after(layer)
  }
 }
 function faces(){
  if(active()==='custom'&&assets)pictures(root,assets)
 }
 function apply(){
  const personal=active()==='custom'?assets:null
  skin(root,active(),personal?.back)
  pictures(root,personal)
 }
 apply()
 if(active()==='custom')load().then(apply)
 function close(){
  if(!dialog)return false
  if(saving)return true
  dialog.close()
  dialog.remove()
  dialog=null
  root.querySelector('[data-go=cardLooks],[data-go=sizing]')?.focus({preventScroll:true})
  return true
 }
 function open(){
  if(dialog)return
  let choice=active(),draft,dirty=false,reading=false
  const d=dialog=document.createElement('dialog')
  const find=q=>d.querySelector(q)
  const labels=t(['Классика','Ночь','Мята','Бумага','Свои'],['Classic','Night','Mint','Paper','Custom'])
  const cancel=t('Отмена','Cancel'),title=t('Оформление карт','Card style')
  const sources={back:t('Рубашка','Back'),face:t('Лицевая сторона','Default face'),one:t('Выбрать фото','Choose image'),batch:t('Загрузить набор','Import set')}
  const photoTitles={back:t('Фото рубашки','Card back'),face:t('Лицевая сторона','Default face'),one:t('Фото карты','Card photo')}
  function upload(key){
   const label=sources[key]
   const tool=(cmd,text,symbol)=>{
    const name=text+' · '+photoTitles[key]
    return '<button type="button" class="btn look-tool" data-'+cmd+'="'+key+'" title="'+name+'" aria-label="'+name+'">'+icon(symbol)+'</button>'
   }
   return '<div class="look-upload"><input hidden type="file" accept="image/png,image/jpeg,image/webp" data-photo="'+key+'"'+(key==='batch'?' multiple':'')+'>'+
    '<button type="button" class="btn" data-pick="'+key+'" aria-label="'+label+'" title="'+label+'">'+icon('upload')+'<span>'+label+'</span></button>'+
    (key==='batch'?'':tool('look-edit',t('Редактировать','Edit'),'edit')+tool('remove',t('Убрать','Remove'),'close'))+'</div>'
  }
  d.id='card-looks'
  d.setAttribute('aria-labelledby','look-title')
  d.setAttribute('aria-describedby','look-hint')
  d.innerHTML='<header><h2 id="look-title">'+title+'</h2><button type="button" class="btn round" data-look-close aria-label="'+t('Закрыть','Close')+'">'+icon('close')+'</button></header>'+
   '<div class="look-body"><p id="look-hint">'+t('Только на этом устройстве. У других игроков своё оформление.','Only on this device. Other players keep their own card style.')+'</p>'+
   '<div class="look-preview" aria-hidden="true"><div></div></div>'+
   '<div class="look-skins" role="group" aria-label="'+t('Шаблон','Template')+'">'+
   types.map((type,i)=>'<button type="button" data-skin="'+type+'"><i aria-hidden="true"></i>'+labels[i]+'</button>').join('')+'</div>'+
   '<div class="look-custom" hidden><div class="look-pair">'+upload('back')+upload('face')+'</div>'+
   '<div class="look-single"><div class="look-label"><label for="look-code">'+t('Отдельная карта','Individual face')+'</label><small></small></div>'+
   '<div class="look-pair"><select id="look-code"></select>'+upload('one')+'</div></div>'+
   '<details><summary>'+t('Загрузить несколько карт','Import multiple cards')+'</summary><p>'+
   t('Имя файла — номинал и масть. Например, AS.png — туз пик, 10D.jpg — десятка бубен.','Name each file by rank and suit, e.g. AS.png for the ace of spades or 10D.jpg for the ten of diamonds.')+
   ' <b>♣ C · ♦ D · ♠ S · ♥ H</b></p>'+upload('batch')+'</details>'+
   '<div class="look-note"><p>'+t('JPG, PNG или WebP до 16 МБ. Кадр 5 × 7.','JPG, PNG or WebP up to 16 MB. Crop 5 × 7.')+'</p>'+
   '<button type="button" data-clear>'+t('Убрать все фото','Clear all images')+'</button></div></div></div>'+
   '<div class="look-bottom"><p role="status" hidden></p><footer><button type="button" class="btn" data-cancel>'+cancel+'</button>'+
   '<button type="button" class="btn primary" data-look-apply>'+t('Применить','Apply')+'</button></footer></div>'
  const select=find('#look-code'),status=find('[role=status]'),preview=find('.look-preview>div')
  const suitNames=t(['Трефы','Бубны','Пики','Червы'],['Clubs','Diamonds','Spades','Hearts'])
  for(const [i,suit] of Array.from(suits).entries()){
   const group=document.createElement('optgroup')
   group.label=suitNames[i]
   for(const rank of ranks)group.append(new Option(rank+' '+'♣♦♠♥'[i],rank+suit))
   select.append(group)
  }
  select.value='AH'
  const code=()=>select.value
  const sourceFor=key=>key==='one'?draft?.cards[code()]:draft?.[key]
  function message(text='',error=false){
   status.textContent=text
   status.hidden=!text
   status.classList.toggle('look-error',error)
  }
  function refresh(){
   const custom=choice==='custom',current=custom?draft:null
   const base=custom?code():'AH'
   const others=['QS','10D','KC'].filter(key=>key!==base)
   skin(preview,choice,current?.back)
   preview.innerHTML=[base,...others.slice(0,2)].map(key=>'<span class="cl-card">'+PlaySurface.face(key.slice(0,-1),suits.indexOf(key.slice(-1)))+'</span>').join('')+
    '<span class="cl-card cl-back">'+icon('cards')+'</span>'
   pictures(preview,current)
   for(const b of d.querySelectorAll('[data-skin]'))b.setAttribute('aria-pressed',String(b.dataset.skin===choice))
   find('.look-custom').hidden=!custom
   const count=Object.keys(draft?.cards||{}).length
   find('.look-label small').textContent=count?t('Своих карт · ','Custom faces · ')+count:''
   for(const option of select.options)option.textContent=option.textContent.replace(/ ✓$/,'')+(draft?.cards[option.value]?' ✓':'')
   find('[data-clear]').hidden=!(count||draft?.face||draft?.back)
   for(const b of d.querySelectorAll('button,select')){
    const key=b.dataset.remove||b.dataset.lookEdit
    if(key)b.hidden=!sourceFor(key)
    b.disabled=saving||((reading||!draft)&&!b.matches('[data-look-close],[data-cancel]'))||b.hidden
   }
  }
  async function importFiles(side,files){
   if(!files.length||!draft||reading||saving)return
   const editing=typeof files[0]==='string'
   reading=true
   refresh()
   try{
    if(side==='batch'){
     const codes=files.map(f=>f.name.match(/^((?:10|[2-9JQKA])[CDSH])\.(?:jpe?g|png|webp)$/i)?.[1].toUpperCase())
     if(files.length>52||codes.includes(undefined)||new Set(codes).size!==codes.length)throw Error('names')
     const next={...draft.cards}
     for(const [i,key] of codes.entries()){
      if(d!==dialog)return
      message(t('Обработка ','Reading ')+(i+1)+' / '+files.length)
      next[key]=await CardLooks.read(files[i])
     }
     draft.cards=next
     select.value=codes[0]
     message(t('Добавлено карт · ','Cards added · ')+files.length)
    }else{
     message(t('Обработка фото…','Reading image…'))
     const target=code()
     const title=photoTitles[side]+(side==='one'?' · '+select.selectedOptions[0].textContent.replace(/ ✓$/,''):'')
     const photo=await PhotoEditor.card(files[0],30000,{t,icon,title})
     if(d!==dialog)return
     if(photo===null)return message()
     if(side==='one')draft.cards[target]=photo
     else draft[side]=photo
     message()
    }
    dirty=true
   }catch(e){
    message(e.message==='names'?t('Проверьте имена. Для каждой карты нужен один файл, например AS.png.','Use one file per card with a name like AS.png.'):
     t('Не удалось прочитать фото. Выберите JPG, PNG или WebP до 16 МБ и 32 Мп.','Choose a valid JPG, PNG or WebP up to 16 MB and 32 MP.'),true)
   }finally{
    reading=false
    if(d===dialog){
     refresh()
     find('[data-'+(editing?'look-edit':'pick')+'="'+side+'"]')?.focus({preventScroll:true})
    }
   }
  }
  async function commit(){
   if(reading||saving||!draft)return
   saving=true
   refresh()
   try{
    if(dirty){await CardLooks.save(draft);assets=draft}
    prefs.cardSkin=choice
    if(!store('prefs',prefs))show(t('Оформление действует до перезагрузки.','Style applies until reload.'))
    apply()
   }catch{
    saving=false
    message(t('Не удалось сохранить фото. Проверьте свободное место на устройстве.','Could not save images. Check available device storage.'),true)
    refresh()
    return
   }
   saving=false
   close()
  }
  d.addEventListener('change',e=>{
   const input=e.target
   if(input===select){message();refresh();return}
   if(input.dataset.photo){
    const files=Array.from(input.files)
    input.value=''
    importFiles(input.dataset.photo,files)
   }
  })
  d.addEventListener('click',e=>{
   const b=e.target.closest('button')
   if(!b){
    if(e.target===d){
     const r=d.getBoundingClientRect()
     if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
    }
    return
   }
   if(b.matches('[data-look-close],[data-cancel]'))return close()
   if(b.matches('[data-look-apply]'))return commit()
   if(b.dataset.pick)return find('[data-photo="'+b.dataset.pick+'"]').click()
   if(b.dataset.lookEdit)return importFiles(b.dataset.lookEdit,[sourceFor(b.dataset.lookEdit)])
   message()
   if(b.dataset.skin)choice=b.dataset.skin
   else if(b.dataset.remove){
    if(b.dataset.remove==='one')delete draft.cards[code()]
    else draft[b.dataset.remove]=''
    dirty=true
   }else if(b.hasAttribute('data-clear')){
    draft={back:'',face:'',cards:{}}
    dirty=true
   }
   refresh()
   if(b.dataset.remove)find('[data-pick="'+b.dataset.remove+'"]')?.focus({preventScroll:true})
  })
  d.addEventListener('cancel',e=>{e.preventDefault();close()})
  refresh()
  document.body.appendChild(d)
  d.showModal()
  load().then(()=>{
   if(d!==dialog)return
   draft={...assets,cards:{...assets.cards}}
   select.value=Object.keys(draft.cards)[0]||'AH'
   refresh()
  })
 }
 return {open,close,faces}
}
