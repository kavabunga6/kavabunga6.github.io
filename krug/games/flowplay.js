'use strict'
;(()=>{
  // Only the seat snapshot is available to this renderer. Secrets never come from the game pack.
  const signed=n=>n>0?'+'+n:String(n)
  const colours=['#13715b','#96551c','#654d9d','#ac384c','#286496','#794a32','#41692b','#714071','#136981','#8f432a','#535282','#633f45']
  const picture=kind=>{
    const art={
      scene:'<path d="M22 18Q38 14 54 24V69Q38 59 22 63Z" fill="#ffefc2"/><path d="M86 18Q70 14 54 24V69Q70 59 86 63Z" fill="#ffd788"/><path d="M30 30l15 3M30 40l15 3M30 50l10 2M77 30l-14 3M77 40l-14 3" stroke="#99622f" stroke-width="2"/><path d="M66 19V48l5-6 5 4V17Z" fill="#cf6252"/>',
      vote:'<path d="M25 42H82V74H25Z" fill="#f3bd6c"/><path d="M25 42L34 31H74L82 42Z" fill="#ffedba"/><path d="M45 37H70" stroke="#193f46" stroke-width="4"/><path d="M36 21L65 8l12 27-29 1Z" fill="#99dfc9"/><path d="M49 24L56 28L63 16" fill="none" stroke="#145646" stroke-width="3"/><circle cx="54" cy="58" r="8" fill="#fff3cd"/>',
      roll:'<g transform="rotate(13 54 43)"><rect x="26" y="21" width="56" height="56" rx="12" fill="#d78b4b"/><rect x="26" y="15" width="56" height="56" rx="12" fill="#ffdf94"/><g fill="#203849"><circle cx="39" cy="28" r="4"/><circle cx="69" cy="28" r="4"/><circle cx="54" cy="43" r="4"/><circle cx="39" cy="58" r="4"/><circle cx="69" cy="58" r="4"/></g></g>',
      move:'<path d="M12 52L54 29L96 52L54 77Z" fill="#92d9bf"/><path d="M33 40L75 65M33 65L75 40" stroke="#236252" stroke-width="3"/><path d="M39 54Q56 24 49 19H60Q54 24 70 54Z" fill="#ffd184"/><ellipse cx="54" cy="55" rx="16" ry="5" fill="#ffda93"/><circle cx="54" cy="22" r="12" fill="#ffe4ab"/>',
      card:'<rect x="26" y="14" width="40" height="56" rx="6" transform="rotate(-16 46 42)" fill="#8bdabc"/><g transform="rotate(14 65 45)"><rect x="46" y="17" width="40" height="56" rx="6" fill="#ffebbc"/><path d="M66 29L77 45L66 61L55 45Z" fill="#c95443"/></g>',
      end:'<path d="M28 72V12" stroke="#ffe2a6" stroke-width="5"/><path d="M32 13C53 3 62 29 85 12V49C62 66 53 40 32 50Z" fill="#8ce2bf"/><path d="M40 27L50 37L67 22" fill="none" stroke="#145646" stroke-width="4"/>'
    }
    return '<svg class="fp-art" viewBox="0 0 108 86" aria-hidden="true"><circle cx="54" cy="43" r="40" fill="#ffffff0e"/><g fill="#fbda8d"><path d="M8 16l2 5 5 2-5 2-2 5-2-5-5-2 5-2ZM94 54l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/><circle cx="99" cy="30" r="2"/><circle cx="15" cy="66" r="2"/></g>'+(art[kind]||art.scene)+'</svg>'
  }

  // Inspect the same pictures as the visible hand or pile without playing a
  // card. The dialog belongs to this snapshot and leaves with the hand.
  function inspect(button){
    const dialog=button.closest('.fp-play').querySelector('#dk-gallery')
    const group=button.closest('.dk-pile')?button:button.closest('.fp-body,details').querySelector('.dk-hand')
    const images=[...group.querySelectorAll('img.dk-photo')]
    if(!dialog||!images.length)return
    let index=0
    const find=key=>dialog.querySelector(key)
    const slide=step=>{
      index=(index+step+images.length)%images.length
      const img=images[index],face=img.closest('.dk-face')
      const name=face?['.dk-content','.dk-value','small'].map(q=>face.querySelector(q).textContent).join(' · '):button.dataset.dkGallery
      find('h2').textContent=name
      find('img').src=img.src
      find('output').textContent=(index+1)+' / '+images.length
    }
    find('nav').hidden=images.length===1
    find('[data-dk-prev]').onclick=()=>slide(-1)
    find('[data-dk-next]').onclick=()=>slide(1)
    find('[data-dk-close]').onclick=()=>dialog.close()
    dialog.onclick=e=>{
      if(e.target!==dialog)return
      const r=dialog.getBoundingClientRect()
      if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close()
    }
    dialog.onkeydown=e=>{
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
        e.preventDefault();slide(e.key==='ArrowLeft'?-1:1)
      }
    }
    slide(0)
    dialog.showModal()
  }
  if(typeof document!=='undefined')document.addEventListener('click',e=>{
    const button=e.target.closest('.fp-play [data-dk-gallery]')
    if(button)inspect(button)
  })

  // A turn may span several draws. Keep one local deadline per server view
  // so repainting the same card never restarts its clock.
  const deadlines=new WeakMap()
  function setupWords({multi,sharedTV,t}){
    const tip=multi?
      t('Зрители угадывают вслух. Для игры на расстоянии нужен звонок. Догадки в чате видят все игроки.',
        'Spectators guess aloud. Arrange a call for remote play. All players can read chat guesses.'):
      sharedTV?t('На первом экране выберите, кто объясняет. Перед каждым показом слова угадывающим придётся отвернуться от телевизора. Чтобы вести общий счёт, объедините участников в команды.',
        'Choose who gives clues on the first screen. Guessers must turn away from the TV before every reveal. Group players into teams to share scores.'):
      t('Укажите имена игроков или названия команд. Передавайте телефон объясняющему и держите экран подальше от угадывающих. Вдвоём можно делить одно место.',
        'Enter player or team names. Pass the phone to the clue giver and keep the screen away from guessers. Two people can share one seat.')
    return '<small class="party-seats">'+tip+'</small>'
  }
  function wordOptions(v,u){
    const {t,esc:e,players}=u
    if(!v.node.wordSetup)return ''
    if(!v.can)return '<small class="party-seats">'+t('Ведущий выбирает команды. Для устной игры нужен звонок, для жестов и рисунков — видео. Догадки в чате видят все игроки.',
      'The host is setting up teams. Arrange a call to play aloud and video for gestures and sketches. All players can read chat guesses.')+'</small>'
    const modes=u.sharedTV?'<fieldset class="word-modes"><legend>'+t('Один телевизор','One TV')+'</legend>'+
      '<label><input type="radio" name="word-mode" value="direct" data-draft="words-direct" checked><span><b>'+t('Прямая игра','Classic')+'</b>'+
      t('Один объясняет, остальные отворачиваются от ТВ.','One gives clues. Everyone else looks away.')+'</span></label>'+
      '<label><input type="radio" name="word-mode" value="reverse" data-draft="words-reverse"><span><b>'+t('Обратная игра','Reverse')+'</b>'+
      t('Один угадывает спиной к ТВ, остальные объясняют вместе.','One guesses facing away from the TV. Everyone else gives clues.')+'</span></label></fieldset>':''
    const teams=players.length<2?'':'<details class="word-teams" data-draft="word-teams"><summary>'+u.icon('users')+
      t('Команды и составы','Teams and members')+'</summary><p>'+
      t('Впишите одинаковое название у напарников. У них будет общий счёт, а роли будут меняться каждый раунд. Оставьте поле пустым для отдельного счёта.',
        'Give teammates the same team name. They share a score and rotate roles each round. Leave a field blank for a separate score.')+
      '</p><div>'+players.map((p,i)=>'<label class="field"><bdi>'+e(p.name)+'</bdi><input type="text" data-word-team data-draft="word-team-'+i+
        '" maxlength="24" autocomplete="off" placeholder="'+t('Название команды','Team name')+'"></label>').join('')+'</div></details>'
    return modes||teams?'<div class="word-setup">'+modes+teams+'</div>':''
  }
  function wordMove(button,move){
    if(move.type!=='choice'||move.step!==0)return move
    const settings=button.closest('.party-play')?.querySelector('.word-setup')
    if(!settings)return move
    const names=Array.from(settings.querySelectorAll('[data-word-team]'),el=>el.value.trim())
    if(names.some(Boolean))move.wordTeams=names
    if(settings.querySelector('[name="word-mode"]:checked')?.value==='reverse')move.reverseWords=true
    return move
  }
  // Keep the secret out of the DOM until a deliberate local reveal. The
  // timer, tab switch and page hide must also erase the text, not just hide it.
  let coverTimer
  function hideWord(panel){
    const secret=panel?.querySelector('.party-secret')
    if(!secret)return
    const word=secret.querySelector('h2'),button=secret.querySelector('button')
    word.hidden=true
    word.textContent=''
    secret.querySelector('span').hidden=false
    button.setAttribute('aria-pressed','false')
    button.lastElementChild.textContent=button.dataset.show
  }
  function cover(root,v,reveal,t){
    clearTimeout(coverTimer)
    const panel=root.querySelector('.party-play')
    const secret=panel?.querySelector('.party-secret')
    if(!secret)return
    if(!reveal||!v?.can||!v.hand?.length||Date.now()>=deadlines.get(v.node))return hideWord(panel)
    const word=secret.querySelector('h2'),button=secret.querySelector('button')
    word.hidden=false
    word.textContent=v.hand[0].name
    secret.querySelector('span').hidden=true
    button.setAttribute('aria-pressed','true')
    button.lastElementChild.textContent=t('Скрыть слово','Hide word')
    for(const action of panel.querySelectorAll('[data-needs-word]'))action.disabled=false
    if(!v.node.awaitingStart&&!secret.hasAttribute('data-reverse'))coverTimer=setTimeout(()=>hideWord(panel),4000)
  }
  window.PartyWords={setup:setupWords,move:wordMove,cover}
  function expireWord(panel){
    if(!panel)return
    hideWord(panel)
    const secret=panel.querySelector('.party-secret')
    if(secret)secret.hidden=true
    const answer=panel.querySelector('[data-prompt-word]')
    if(answer)answer.textContent=''
    for(const line of panel.querySelectorAll('[data-expiry]'))line.textContent=line.dataset.expiry
    for(const pass of panel.querySelectorAll('[data-before-bell]'))pass.disabled=true
    for(const finish of panel.querySelectorAll('[data-after-bell]'))finish.disabled=false
  }
  if(globalThis.customElements&&!customElements.get('party-clock')){
    customElements.define('party-clock',class extends HTMLElement{
      connectedCallback(){
        const tick=()=>{
          const left=Math.max(0,Math.ceil((Number(this.dataset.until)-Date.now())/1000))
          this.textContent=Math.floor(left/60)+':'+String(left%60).padStart(2,'0')
          this.toggleAttribute('urgent',left<=10)
          this.style.setProperty('--time',left/Number(this.dataset.seconds))
          if(!left){
            clearInterval(this.timer)
            expireWord(this.closest('.party-play,.au-scene'))
          }
        }
        this.timer=setInterval(tick,250)
        tick()
      }
      disconnectedCallback(){clearInterval(this.timer)}
    })
  }
  const festivalSky='<defs><linearGradient id="fest43sky" x2="0" y2="1"><stop stop-color="#221856"/><stop offset=".49" stop-color="#7b4ab3"/><stop offset="1" stop-color="#fa9478"/></linearGradient><linearGradient id="fest43land" x2=".28" y2="1"><stop stop-color="#43346f"/><stop offset=".56" stop-color="#374073"/><stop offset="1" stop-color="#262553"/></linearGradient><linearGradient id="fest43lake" x2=".32" y2="1"><stop stop-color="#205a91"/><stop offset=".65" stop-color="#3088a5"/><stop offset="1" stop-color="#485faf"/></linearGradient><radialGradient id="fest43lit"><stop stop-color="#ffbf52" stop-opacity=".85"/><stop offset="1" stop-color="#ff9d67" stop-opacity="0"/></radialGradient><pattern id="fest43dust" width="157" height="119" patternUnits="userSpaceOnUse"><path stroke="#dbcaea" stroke-width="1.8" stroke-linecap="round" opacity=".58" d="M25 14h1m91 80h1m-47-58h1m28 38h1M64 87h1m28-65h1M44 59h1m-20 23h1m-9 22h1m109-74h1"/></pattern><pattern id="fest43win" width="22" height="22" patternUnits="userSpaceOnUse"><path fill="#d97896" d="M3 3h4v6H3zm0 10h4v6H3z"/><path fill="#ffb466" d="M11 3h4v6h-4z"/></pattern><path id="fest43s" d="M0-6Q1-1 5 0Q1 1 0 6Q-1 1-5 0Q-1-1 0-6" fill="#fff3ba"/><g id="fest43l"><circle r="23" fill="url(#fest43lit)" opacity=".8"/><path stroke="#45204d" stroke-width="2" d="M0-13V1"/><rect x="-5" y="-6" width="10" height="13" rx="4" fill="currentColor"/><path d="M-1-3V3" stroke="#fff9cd" stroke-width="2" stroke-linecap="round"/></g><g id="fest43g"><path d="M0 0Q111 71 230 0" fill="none" stroke="#321b50" stroke-width="3"/><g color="#ffce69"><use href="#fest43l" x="16" y="19"/><use href="#fest43l" x="47" y="33" color="#ff896c"/><use href="#fest43l" x="80" y="42" color="#6ee5d8"/><use href="#fest43l" x="114" y="45"/><use href="#fest43l" x="148" y="42" color="#ff82be"/><use href="#fest43l" x="181" y="34"/><use href="#fest43l" x="213" y="20" color="#ff836f"/></g></g><g id="fest43t"><ellipse rx="23" ry="7" fill="#181837" opacity=".5"/><path d="M-3 0L-1-41H2L4 0Z" fill="#412243"/><path d="M0-82Q12-54 21-45L13-46L25-30L16-32L31-18Q0-5-31-18L-16-32L-25-30L-13-46L-21-45Q-12-54 0-82" fill="#122d46"/><path d="M0-82Q-6-43 0-17L-23-21L-9-36L-19-34L-7-51L-14-50Z" fill="#255365"/><path fill="#347072" d="M0-82L-12-52L-5-56L-14-37L-2-44Z"/></g><g id="fest43h"><ellipse rx="23" ry="8" fill="#191a43" opacity=".5"/><path stroke="#3b2246" stroke-width="6" d="M0 0V-21"/><path fill="currentColor" d="M-12-9Q-36-14-25-38Q-30-62-8-64Q9-79 22-53Q37-35 22-24Q24-6-12-9"/><path fill="#c6f5c1" opacity=".2" d="M-8-64Q-28-63-25-38Q-38-16-12-9Q-19-28-9-35Q-18-51 8-66Q2-73-8-64"/><path fill="none" stroke="#171e44" stroke-width="3" d="M0-8V-45M0-21L12-34M0-27L-10-39"/></g><g id="fest43p" color="#ffcf79"><ellipse rx="23" ry="8" fill="url(#fest43lit)" opacity=".4"/><path d="M0 0V-45M-5-2H5" fill="none" stroke="#241640" stroke-width="4"/><use href="#fest43l" y="-46"/><path d="M-9-52L0-60L9-52Z" fill="#291949"/></g><g id="fest43c"><path fill="#dd546b" d="M-8 0H8V4Q8 10-1 10T-8 4Z"/><path d="M-8 0Q0-14 8 0" fill="#8f416e"/><rect x="-6" y="-1" width="12" height="5" rx="2" fill="#ffdf91"/></g><g id="fest43r"><path stroke="#ffd186" stroke-width="1.6" d="M0 0V-74"/><use href="#fest43c" y="-74"/></g><g id="fest43f"><ellipse rx="86" ry="18" fill="#1e173f" opacity=".56"/><path d="M0-130V-103" stroke="#edb46e" stroke-width="3"/><path d="M2-128Q18-132 31-123L2-117Z" fill="#ffae4d"/><path d="M-68-63H68V-4Q0 21-68-4Z" fill="#b75873"/><path d="M-51-62H51V0Q1 12-51 0Z" fill="#4a285c"/><path d="M-46-5Q-4-84 46-5Q3 13-46-5Z" fill="#e57264"/><path d="M-27 4Q-4-64 27 4Q1 10-27 4Z" fill="#ffbb6e"/><path d="M-67-61H-22Q-27-30-55-26L-38 2L-66-5ZM67-61H22Q27-30 55-26L38 2L66-5Z" fill="currentColor"/><path d="M0-108Q-26-73-82-56Q0-37 82-56Q28-73 0-108" fill="#efb68b"/><path d="M0-108Q-26-73-82-56L-55-51Q-20-77 0-108Q-10-72-27-48H0ZM0-108Q10-72 27-48L55-51Q20-77 0-108" fill="currentColor"/><path d="M0-108Q28-73 82-56Q33-44 0-47Z" fill="#612557" opacity=".28"/><path d="M-82-56Q0-37 82-56" fill="none" stroke="currentColor" stroke-width="10" stroke-dasharray="16 5" stroke-linecap="round"/><path d="M-82-56Q0-37 82-56" fill="none" stroke="#ffdfa1" stroke-width="3" stroke-dasharray="1 9" stroke-linecap="round"/></g><g id="fest43k"><ellipse rx="45" ry="10" fill="#1d1842" opacity=".62"/><path fill="#583060" d="M-33-4V-63H33V-4Z"/><path fill="#f3af69" d="M-30-20V-48H30V-20Z"/><path fill="currentColor" d="M-33-20H33V-5H-33Z"/><path stroke="#f8bc6f" stroke-width="4" d="M-37-22H37"/><path fill="#ffda91" d="M-40-48L-30-65H30L40-48Z"/><path fill="currentColor" d="M-40-48L-30-65H-20L-25-48V-44Q-32-37-40-44ZM-13-48L-9-65H3L1-48V-44Q-6-36-13-44ZM14-48L14-65H25L28-48V-44Q21-36 14-44Z"/><path stroke="#29163d" stroke-width="9" stroke-linecap="round" d="M-23-4h1M21-4h1"/></g></defs><path fill="url(#fest43sky)" d="M0 0H700V185H0Z"/><path fill="url(#fest43dust)" d="M0 0H700V181H0Z"/><circle cx="298" cy="65" r="75" fill="url(#fest43lit)" opacity=".6"/><path d="M307 38A27 27 0 1 0 324 80A25 25 0 0 1 307 38" fill="#ffdf91"/><g fill="#e1afdb" opacity=".19"><path d="M34 92Q54 86 85 85Q98 62 127 77Q153 73 176 92ZM257 106Q290 93 316 98Q335 80 372 97L424 106ZM478 72Q494 63 533 63Q558 42 585 64Q601 64 619 72Z"/></g><use href="#fest43s" x="30" y="58"/><use href="#fest43s" x="181" y="53"/><use href="#fest43s" x="244" y="90"/><use href="#fest43s" x="335" y="53"/><use href="#fest43s" x="452" y="56"/><use href="#fest43s" x="651" y="76"/><path fill="#724586" d="M0 124Q120 44 221 123Q331 99 405 129Q605 53 700 113V193H0Z"/><path fill="#512f77" d="M0 76Q53 83 92 116Q120 120 128 138Q245 107 320 144Q443 89 509 119Q585 141 700 91V192H0Z"/><path fill="#432969" d="M0 121H30V104L45 92L59 104V136H91V153H127V134H144V113L155 96L166 113V134H188V153H240V131H268V162H315V133L337 116L360 133V144H391V119L408 98L425 119V146H462V120H497V139H542V157H612V134H622V112L637 90L653 112V139H700V194H0Z"/><path fill="url(#fest43win)" opacity=".65" d="M0 126H23V170H0ZM33 112H56V170H33ZM128 144H163V170H128ZM146 117H165V140H146ZM246 132H264V170H246ZM322 137H355V169H322ZM398 124H418V176H398ZM469 128H489V164H469ZM627 117H648V169H627ZM666 144H698V163H666Z"/><use href="#fest43g" x="0" y="-6"/><use href="#fest43g" x="230" y="-8"/><use href="#fest43g" x="460" y="-5"/><path fill="url(#fest43land)" d="M0 160Q49 139 190 161T441 163Q580 152 700 151V790H0Z"/><path fill="#52427f" d="M0 178Q178 147 355 190T700 175V260Q615 247 469 281T132 263L0 297Z"/><path fill="#2c4464" d="M0 267Q38 236 115 255T311 247Q374 217 490 256T700 216V363Q595 351 502 376Q381 419 279 373T63 369L0 343Z"/><path fill="#2e3563" d="M0 360Q62 342 181 385T406 394Q506 333 700 388V524Q607 472 553 517Q484 558 413 513T177 499Q81 475 0 535Z"/><path fill="#263759" d="M0 476Q88 505 194 524T460 476Q599 413 700 491V718H0Z"/><path fill="#393465" d="M0 637Q168 524 332 598Q478 635 579 594T700 602V790H0Z"/><path fill="url(#fest43dust)" d="M0 162H700V790H0Z" opacity=".36"/><g fill="none" stroke="#432e62" stroke-width="4"><path d="M45 191V164M73 189V140M107 183V105M145 179V124M182 176V149M222 176V127M260 175V155M45 171L106 104L145 179L182 148L220 175"/><path stroke="#e88a97" stroke-width="8" d="M9 159Q40 197 84 120T167 139Q183 156 203 136T260 152Q281 173 347 157"/><path stroke="#ffda91" stroke-dasharray="2 7" d="M9 159Q40 197 84 120T167 139Q183 156 203 136T260 152Q281 173 347 157"/></g><path d="M86 100L116 85L123 94L91 110Z" fill="#ff8965"/><path d="M92 101L114 90" stroke="#ffd484" stroke-width="3" stroke-dasharray="3"/><use href="#fest43t" transform="translate(40 206) scale(1.13)"/><use href="#fest43t" transform="translate(5 231) scale(.96)"/><use href="#fest43f" transform="translate(304 193) scale(.53)" color="#ce6179"/><use href="#fest43f" transform="translate(392 189) scale(.66)" color="#429ea5"/><g transform="translate(568 153)"><ellipse cy="97" rx="74" ry="15" fill="#34204c" opacity=".55"/><path fill="none" stroke="#352856" stroke-width="10" d="M-50 97L0-7L50 97M-41 74H41"/><path fill="none" stroke="#976479" stroke-width="3" d="M-50 97L0-7L50 97"/><g fill="none" stroke="#f1979b"><circle r="74" stroke-width="4"/><circle r="65" stroke-width="2"/><circle r="57" stroke="#ffd48c" stroke-dasharray="1 9" stroke-linecap="round" stroke-width="4"/><path d="M0-74V74M-74 0H74M-37-64L37 64M-64-37L64 37M37-64L-37 64M64-37L-64 37" stroke-width="2"/></g><circle r="17" fill="#683d79" stroke="#ffb663" stroke-width="4"/><path fill="#ffda82" d="M0-14L4-5L14-4L7 3L9 12L0 7L-9 12L-7 3L-14-4L-4-5Z"/><use href="#fest43c" y="-74"/><use href="#fest43c" x="37" y="-64"/><use href="#fest43c" x="-37" y="-64"/><use href="#fest43c" x="64" y="-37"/><use href="#fest43c" x="-64" y="-37"/><use href="#fest43c" x="-74"/><use href="#fest43c" x="74"/><use href="#fest43c" x="64" y="37"/><use href="#fest43c" x="-64" y="37"/><use href="#fest43c" x="37" y="64"/><use href="#fest43c" x="-37" y="64"/><use href="#fest43c" y="74"/></g><use href="#fest43t" transform="translate(678 198) scale(1.24)"/><use href="#fest43t" x="639" y="240"/><use href="#fest43p" x="205" y="209"/><use href="#fest43p" x="461" y="200"/><use href="#fest43h" x="75" y="274" color="#27556c"/><use href="#fest43k" transform="translate(149 286) scale(.85)" color="#be5282"/><use href="#fest43k" transform="translate(225 280) scale(.73)" color="#39a4a2"/><use href="#fest43g" transform="translate(111 216) scale(.63)"/><use href="#fest43h" x="290" y="282" color="#184361"/><use href="#fest43t" transform="translate(320 316) scale(.74)"/><use href="#fest43f" transform="translate(465 316) scale(.73)" color="#7f54c9"/><use href="#fest43f" transform="translate(597 360) scale(1.07)" color="#d85779"/><use href="#fest43p" x="527" y="324"/><use href="#fest43h" x="656" y="334" color="#29656c"/><use href="#fest43h" x="700" y="318" color="#1e405b"/><use href="#fest43t" x="14" y="350"/><use href="#fest43t" x="207" y="379"/><use href="#fest43h" x="43" y="394" color="#336576"/><g transform="translate(154 383)"><ellipse cy="44" rx="112" ry="25" fill="#191a43" opacity=".7"/><path fill="#f3a978" d="M-95 34H95V44Q0 77-95 44Z"/><ellipse cy="34" rx="95" ry="20" fill="#773966"/><path fill="#2c1e49" d="M-84-50H84V34H-84Z"/><path fill="#ffa86d" opacity=".36" d="M-72-45L-18 33L33 41L-65-45ZM72-45L18 33L-33 41L65-45Z"/><path fill="#d95279" d="M-82-52H-28Q-23-20-64 4L-41 37H-82ZM82-52H28Q23-20 64 4L41 37H82Z"/><path d="M-75-36Q-73-7-84 0H-63M75-36Q73-7 84 0H63M-64 4L-41 37M64 4L41 37" fill="none" stroke="#f29379" stroke-width="4"/><path d="M-93-35Q-93-80 0-91Q93-80 93-35Z" fill="#823f7a" stroke="#43234f" stroke-width="6"/><path d="M-85-39Q-85-74 0-81Q85-74 85-39" fill="none" stroke="#ffe691" stroke-width="5" stroke-dasharray="1 9" stroke-linecap="round"/><path d="M-92-37Q-72-6-44-35Q0 6 44-35Q72-6 92-37Z" fill="#a83461" stroke="#f78166" stroke-width="3"/><path d="M-1-76L6-65L20-64L9-54L12-41L-1-48L-13-41L-11-54L-21-64L-7-65Z" fill="#ffdb78"/><path d="M0-5V34M-10 34H10" fill="none" stroke="#1b193a" stroke-linecap="round" stroke-width="4"/><circle cy="-5" r="6" fill="#fad78d"/><path d="M-88 38Q0 65 88 38" stroke-width="4" stroke="#ffce76" stroke-linecap="round" stroke-dasharray="1 10" fill="none"/></g><use href="#fest43p" x="61" y="444"/><use href="#fest43p" x="250" y="444"/><use href="#fest43h" x="5" y="453" color="#376371"/><use href="#fest43h" x="33" y="475" color="#164257"/><use href="#fest43h" x="294" y="393" color="#41657c"/><use href="#fest43h" x="334" y="408" color="#164356"/><use href="#fest43t" x="391" y="443"/><use href="#fest43t" x="420" y="411"/><use href="#fest43t" x="652" y="438"/><use href="#fest43t" x="692" y="397"/><use href="#fest43k" transform="translate(552 419) scale(.8)" color="#bf4a83"/><use href="#fest43k" transform="translate(484 423) scale(.83)" color="#349fa7"/><use href="#fest43p" x="610" y="444"/><use href="#fest43g" transform="translate(450 341) scale(.7)"/><path d="M363 482Q388 440 461 459Q512 475 553 456Q607 427 661 476C709 529 627 573 580 549Q549 539 480 562C393 587 308 546 363 482" fill="url(#fest43lake)" stroke="#497294" stroke-width="9"/><path fill="none" stroke="#68b7c8" stroke-linecap="round" stroke-width="3" d="M384 491h19m2-18h22m70 73h19m23-34h32m-10 7h30m15-33h23m-57-15h30m-236 43h10m31 29h32m2-34h31m2 20h15"/><path fill="none" stroke="#fcdc8f" stroke-linecap="round" stroke-width="3" opacity=".8" d="M607 463h25m-13 6h21m-33 7h19m-223 14h25m-15 7h25m-29 7h12m157 36h12"/><g transform="translate(486 500)"><ellipse rx="39" ry="9" fill="#244879" opacity=".84"/><path fill="#ffd491" d="M-38-11L-28 1Q0 8 28 1L38-11Z"/><path fill="#f47e79" d="M-32-3H32L28 1Q0 8-28 1Z"/><path stroke="#301f4b" stroke-width="3" d="M-3-60V-11"/><path fill="#fce4b5" d="M0-54L27-15H0Z"/><path d="M-6-43L-30-15H-6Z" fill="#d86988"/></g><g transform="translate(583 524) scale(.73)"><ellipse rx="26" ry="6" fill="#31558b"/><path fill="#ffbb75" d="M-27-10L-17 1Q0 5 17 1L27-10Z"/><path d="M-11-11L-2-26L11-11" fill="#ee7083"/><use href="#fest43l" y="-25" color="#ffcc72"/></g><use href="#fest43t" x="682" y="539"/><use href="#fest43h" x="655" y="571" color="#25566e"/><use href="#fest43p" x="364" y="542"/><use href="#fest43t" x="317" y="555"/><use href="#fest43h" x="277" y="532" color="#206370"/><use href="#fest43f" transform="translate(126 562) scale(.88)" color="#6558ba"/><use href="#fest43f" transform="translate(217 563) scale(.62)" color="#e55c66"/><use href="#fest43p" x="43" y="552"/><use href="#fest43t" x="7" y="576"/><use href="#fest43h" x="78" y="609" color="#265168"/><use href="#fest43h" x="44" y="654" color="#194364"/><use href="#fest43g" transform="translate(321 543) scale(.87)"/><use href="#fest43t" x="414" y="639"/><use href="#fest43h" x="448" y="657" color="#2a5b70"/><use href="#fest43h" x="636" y="614" color="#1e405b"/><use href="#fest43t" x="678" y="659"/><use href="#fest43f" transform="translate(573 691) scale(1.02)" color="#448ea2"/><use href="#fest43p" x="486" y="667"/><use href="#fest43p" x="664" y="691"/><use href="#fest43k" x="121" y="653" color="#d95d82"/><use href="#fest43k" x="201" y="653" color="#409998"/><use href="#fest43k" x="284" y="654" color="#b779bd"/><path d="M88 608L69 551M88 608L93 532M88 608L111 552" stroke="#f4b39b" fill="none"/><g fill="#e35488"><ellipse cx="70" cy="550" rx="11" ry="15"/><ellipse cx="95" cy="537" rx="12" ry="15" fill="#ffb765"/><ellipse cx="110" cy="553" rx="12" ry="16" fill="#4fc6c2"/><ellipse cx="89" cy="560" rx="11" ry="14" fill="#9c5fd1"/></g><use href="#fest43p" x="341" y="659"/><path d="M0 700Q72 751 145 729T289 721Q379 749 437 718T700 729V790H0Z" fill="#1e2049"/><use href="#fest43t" transform="translate(14 771) scale(1.4)"/><use href="#fest43h" x="87" y="777" color="#204e62"/><use href="#fest43p" x="135" y="771"/><use href="#fest43h" x="672" y="760" color="#336471"/><use href="#fest43t" transform="translate(696 751) scale(1.3)"/><use href="#fest43f" transform="translate(551 820) scale(1.09)" color="#c04b73"/><use href="#fest43f" transform="translate(390 795) scale(.7)" color="#4d8ea0"/><use href="#fest43g" transform="translate(122 710) scale(1.28)"/><use href="#fest43g" transform="translate(408 704) scale(1.26)"/><use href="#fest43h" transform="translate(252 809) scale(1.22)" color="#285776"/><use href="#fest43t" transform="translate(188 815) scale(1.28)"/><use href="#fest43t" transform="translate(624 834) scale(1.68)"/><path fill="#1e1947" opacity=".15" d="M0 0H700V790H0Z"/>'
  function festivalBoard(v,u,result){
    const {esc:e,players,t}=u,{track,from}=v.node
    const points=track.finish===30?[
      [64,696],[178,648],[303,689],[422,718],[548,674],[638,590],
      [510,542],[376,584],[231,554],[87,564],[67,445],
      [197,412],[317,460],[460,438],[605,461],[630,343],
      [496,318],[364,353],[234,297],[105,339],[71,223],
      [176,180],[296,232],[415,206],[530,234],[637,175],
      [577,76],[452,99],[323,106],[189,72],[62,102]
    ]:[
      [69,689],[225,646],[372,709],[535,666],[632,561],
      [503,517],[361,560],[200,494],[66,531],[94,385],
      [266,366],[405,418],[550,374],[631,260],[484,238],
      [329,273],[168,199],[66,98],[232,78],[418,127],[610,82]
    ]
    const finish=points.length-1
    const limit=x=>Math.max(0,Math.min(finish,Math.round(Number(x)||0)))
    const point=i=>points[limit(i)]
    // Use the very same Catmull–Rom segments for the painted trail and
    // motion in either direction. A chip passes through every stop.
    function path(start,end,ox=0,oy=0){
      const xy=([x,y])=>Math.round(x-ox)+' '+Math.round(y-oy)
      const dir=Math.sign(end-start)
      let d='M'+xy(point(start))
      for(let i=start;i!==end;i+=dir){
        const prev=point(i-dir),a=point(i),b=point(i+dir),next=point(i+dir*2)
        const c=a.map((n,k)=>n+(b[k]-prev[k])*.24)
        const h=b.map((n,k)=>n-(next[k]-a[k])*.24)
        d+='C'+xy(c)+' '+xy(h)+' '+xy(b)
      }
      return d
    }
    const symbols={jump:'+2',retry:'↻',bonus:'×2'}
    const tones={jump:'#8eead8',retry:'#ffc6df',bonus:'#ffda80'}
    const groups=Array.from({length:points.length},()=>[])
    for(const seat of v.seats)groups[limit(seat.stats[0])].push(seat.id)
    const marks=[]
    const stops=groups.map((ids,i)=>{
      const [x,y]=point(i)
      const kind=Object.keys(symbols).find(k=>track[k].includes(i))
      if(kind)marks.push('<g transform="translate('+(x+24)+' '+(y-30)+')"><rect x="-21" y="-14" width="42" height="28" rx="12" fill="'+tones[kind]+'" stroke="#33245e" stroke-width="3"/><text y="8" font-size="23">'+symbols[kind]+'</text></g>')
      const label=i===finish?'★':i===0?'⚑':i
      return '<g data-stop="'+i+'" transform="translate('+x+' '+y+')"><circle r="30" stroke="#382251" stroke-width="5" fill="'+
        (tones[kind]||(i===0||i===finish?'#ffcd68':'#fff4d8'))+'"/><text y="10" font-size="31">'+label+'</text></g>'
    }).join('')
    const player=id=>players.find(p=>p.id===id)
    const avatar=id=>(u.avatar?.(player(id))||'').replace('<svg ','<svg x="-27" y="-27" width="54" height="54" ')
    const start=limit(from),at=limit(v.seats.find(s=>s.id===v.turn).stats[0])
    const moving=from!==undefined&&start!==at&&!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const ring=active=>'<circle r="33" fill="#281c50" stroke="#281c50" stroke-width="5"/><circle r="30" fill="#39235b" stroke="'+(active?'#ffdb68':'#f8f6ff')+'" stroke-width="5"/>'
    const piece=ids=>ids.length===1?avatar(ids[0]):
      '<g fill="#fff3c9"><circle cx="-4" cy="-16" r="5"/><path d="M-14-6q1-6 10-6t10 6Z"/><circle cx="7" cy="-15" r="4"/><path d="M6-11q8 0 9 5H8Z"/>'+
      '<text y="18" font-size="26">'+ids.length+'</text></g>'
    const pins=groups.map((ids,i)=>{
      if(!ids.length)return ''
      const [x,y]=point(i),active=ids.includes(v.turn)
      const title=e(t('Клетка ','Space ')+i+' · '+ids.map(id=>player(id)?.name).join(', '))
      const waiting=active&&moving&&ids.length>1?'<g data-waiting>'+ring(false)+piece(ids.filter(id=>id!==v.turn))+'</g>':''
      return '<g class="park-pin" data-pin="'+i+'" transform="translate('+x+' '+y+')" role="button" tabindex="0" aria-label="'+title+'"'+
        '><title>'+title+'</title>'+waiting+'<g'+(active&&moving?' data-arrive':'')+'>'+ring(active)+piece(ids)+'</g>'+
        '<rect y="26" x="-30" width="60" height="23" rx="10" fill="#281c50"/><text y="44" font-size="18" fill="white">'+(i?'№'+i:t('Старт','Start'))+'</text></g>'
    }).join('')
    const [x,y]=point(at)
    const move=moving?'<g transform="translate('+x+' '+y+')"><g class="park-rider"><animateMotion begin="indefinite" fill="freeze" dur="'+
      Math.min(1.95,Math.abs(at-start)*.32)+'s" path="'+path(start,at,x,y)+'" calcMode="paced"/>'+ring(true)+avatar(v.turn)+'</g></g>':''
    const line=path(0,finish)
    const trail=from!==undefined&&start!==at?'<path data-journey d="'+path(start,at)+'" fill="none" stroke="#fff4ba" stroke-width="14"/>'+
      (result?.salute?'<path data-salute d="'+path(result.salute,at)+'" fill="none" stroke="#5fead9" stroke-width="16"/>':'')+
      '<path d="'+path(start,at)+'" fill="none" stroke="#352555" stroke-dasharray="3 12" stroke-linecap="round" stroke-width="5"/>':''
    const progress=v.seats.map(s=>player(s.id)?.name+' · '+limit(s.stats[0])+'/'+finish).join(', ')
    const button=(key,title,body,attrs='')=>'<button type="button" data-park="'+key+'" title="'+title+'" aria-label="'+title+'" '+attrs+'>'+body+'</button>'
    const team=player(v.turn),name=e(team?.name)
    const tools=button('current',t('К активной фишке','Find active team')+' · '+name+' · '+at,
      (u.avatar?.(team)||'')+'<span>'+name+'</span><b>'+at+'</b>','data-at="'+at+'"'+(v.done?'':' class="turn-current" aria-current="true"'))+
      button('teams',t('Все команды','All teams')+' · '+v.seats.length,u.icon('users')+v.seats.length,'aria-haspopup="dialog"')+
      button('out',t('Отдалить','Zoom out'),u.icon('minus'))+
      button('fit',t('Всё поле / к фишке','Fit board / find piece'),u.icon('frame')+'<span class="park-percent"></span>')+
      button('in',t('Приблизить','Zoom in'),u.icon('plus'))
    const rows=v.seats.map(s=>{
      const team=player(s.id),place=limit(s.stats[0])
      return '<button type="button" '+seatClass('party-team',!v.done&&s.id===v.turn)+' data-at="'+place+'">'+
        (u.avatar?.(team)||'')+'<span>'+e(team?.name)+'</span><b>'+place+'</b></button>'
    }).join('')
    return '<div class="park-tools">'+tools+'</div>'+
      '<div class="party-track" role="group" tabindex="0" aria-label="'+e(progress)+'"><svg viewBox="0 0 700 790" role="group">'+festivalSky+
      '<path d="'+line+'" fill="none" stroke="#2a174e" stroke-width="24" stroke-linejoin="round" opacity=".8"/>'+
      '<path d="'+line+'" fill="none" stroke="#ffbf66" stroke-width="15"/>'+
      '<path d="'+line+'" fill="none" stroke="#fff4ba" stroke-width="5" stroke-dasharray="3 14" stroke-linecap="round"/>'+
      trail+'<g fill="#301d50" text-anchor="middle" font-weight="850">'+stops+pins+'<g pointer-events="none">'+marks.join('')+move+'</g></g></svg></div>'+
      '<dialog class="park-roster" aria-labelledby="park-roster-title"><div class="stack"><header class="split"><h2 id="park-roster-title"></h2>'+
      button('close',t('Закрыть','Close'),u.icon('close'))+'</header>'+rows+'</div></dialog>'
  }

  function festivalKey(t){
    return '<details class="party-key"><summary><span><b>+2</b> '+t('Салют','Fireworks')+'</span><span><b>↻</b> '+t('Дубль','Retake')+'</span><span><b>×2</b> '+t('Прожектор','Spotlight')+'</span></summary>'+
      '<p>'+t('Кубик выбирает способ объяснения. Верный ответ даёт два шага. Салют на пути срабатывает, только если фишка остановилась на нём после верного ответа. Тогда она идёт ещё на две клетки. Дубль позволяет перебросить кубик один раз. Старт с прожектора удваивает награду до четырёх шагов. На бис действуют только салюты.',
        'The die picks the challenge. A correct answer earns two steps. Landing on fireworks after a correct answer adds two more. Start on retake to reroll once, or on spotlight to earn four steps instead of two. Only fireworks apply to encores.')+'</p></details>'
  }

  // In the two festival games a d6 chooses the challenge, not the distance.
  // Read only the public roll for this turn. Never infer it from the hand.
  function festivalResult(v,t){
    const {track,from,type}=v.node
    if(!track||type==='roll')return null
    const events=(v.logs||[]).filter(x=>x.id===v.turn&&x.round===v.round&&x.type!=='note')
    const roll=events.slice().reverse().find(x=>x.type==='roll')
    const face=roll?.dice?.length===1?roll.dice[0]:0
    if(!Number.isInteger(face)||face<1||face>6)return null
    const pips=[[5],[1,9],[1,5,9],[1,3,7,9],[1,3,5,7,9],[1,3,4,6,7,9]][face-1]
    const die='<span class="park-die" aria-hidden="true">'+pips.map(i=>'<i style="grid-area:'+Math.ceil(i/3)+'/'+((i-1)%3+1)+'"></i>').join('')+'</span>'
    let detail='',salute
    const encore=v.variables?.find(x=>x.kind==='flag'&&x.name==='Бис')
    // A custom track without these rules should only report measured movement.
    if(encore||from!==undefined){
      const pos=Number(v.seats.find(s=>s.id===v.turn).stats[0]),start=Number(from??pos)
      const resolved=from!==undefined||events.at(-2)?.type==='discard'&&events.at(-1)?.type==='choice'
      const bis=!!encore?.value,spotlight=!bis&&track.bonus.includes(start)
      const reward=bis?3:spotlight?4:2,finish=track.finish||20
      const landed=Math.min(finish,start+reward)
      const extra=track.jump.includes(landed)?2:0
      const end=resolved?pos:Math.min(finish,landed+extra)
      const jump=encore&&extra&&end===landed+extra
      if(jump&&resolved)salute=landed
      const steps=end-start
      const route=[start,...(jump?[landed]:[]),end].join(' → ')
      let breakdown=''
      if(encore&&steps>0&&(jump||bis||spotlight)){
        const reason=bis?t('Бис','Encore'):spotlight?t('Прожектор','Spotlight'):t('Ответ','Answer')
        breakdown=reason+' +'+(landed-start)+(jump?t(' · Салют +2',' · Fireworks +2'):'')
        if(end===finish&&start+reward>finish)breakdown=t('До финиша','To finish')+' +'+steps
      }else if(steps<=0)breakdown=t('Промах','Miss')
      const count=Math.abs(steps)
      const unit=t(count===1?'шаг':count>=2&&count<=4?'шага':'шагов',count===1?'step':'steps')
      const mode=resolved?'':t('За успех ','If correct ')
      detail='<span class="park-distance"><strong>'+mode+signed(steps)+' '+unit+'</strong><b>'+route+'</b>'+
        (breakdown?'<span>'+breakdown+'</span>':'')+'</span>'
    }
    return {face,salute,html:'<div class="park-roll" role="status"><span>'+die+t('Выпало ','Rolled ')+face+'</span>'+detail+'</div>'}
  }

  const seatClass=(base,active)=>'class="'+base+(active?' turn-current" aria-current="true"':'"')
  const announce=(t,name)=>'<span class="turn-announce" role="status">'+t('Ходит ','Playing now · ')+name+'</span>'
  const startTimer=(action,icon,t,covered)=>'<button type="button" class="btn primary" '+(covered?'disabled data-needs-word ':'')+action('startPrompt')+'>'+
    icon('play')+t('Начать таймер','Start timer')+'</button>'
  function playPartyCards(v,u,action){
    const {esc:e,icon,t}=u
    const n=v.node,draw=n.type==='card',roll=n.type==='roll'
    const reverse=!!u.sharedTV&&n.reverseWords
    const active=n.mode==='host'?(u.hostId??'p0'):v.turn
    const actor=u.players.find(player=>player.id===active)
    const team=n.wordTeams?.find(group=>group.ids.includes(active))
    const member=team?.ids.includes(u.id)
    const players=n.wordTeams?n.wordTeams.map(group=>{
      const id=group.ids.includes(active)?active:group.ids[0]
      return {...u.players.find(player=>player.id===id),name:group.name}
    }):u.players
    if(n.wordTeams)v={...v,seats:players.map(player=>v.seats.find(s=>s.id===player.id))}
    const actorName=e(actor?.name)
    const warning=reverse?
      t('Угадывает ','Guessing · ')+actorName+t('. Отвернитесь от ТВ. Остальные объясняют вместе.','. Face away from the TV. Everyone else gives clues.'):
      t('Объясняет ','Giving clues · ')+actorName+t('. Все угадывающие, отвернитесь от ТВ.','. All guessers, look away from the TV.')
    // Older exports hard-coded the instructions for a shared phone.
    const forMode=text=>reverse?text.replace(/Команда задаёт вопросы(?:, а вы отвечаете|\. Отвечайте) только «да» или «нет»/,t('Угадывающий задаёт вопросы. Остальные отвечают только «да» или «нет»','The guesser asks questions. Everyone else answers only yes or no'))
      .replace('Команда должна назвать','Угадывающий должен назвать')
      .replace('Команда угадывает источник звука','Угадывающий называет источник звука')
      .replace('если команда назвала','если угадывающий назвал'):text
    const instructions=()=>(n.wordSetup&&!u.oneDevice?t('На двух телефонах займите два места. ','Take two seats for two phones. '):'')+e(forMode(n.text||'')
      .replace(/Одно место за столом — одна команда\. |На одном телефоне передавайте ход друг другу\. На двух телефонах займите два места\. Зритель только угадывает\.|Вдвоём займите одно место и меняйтесь ролями\.|Если играете вдвоём, займите одно место и меняйтесь ролями каждый ход\./g,'')
      .replace(/Экран (?:с ответом )?видит только объясняющий\.(?: Подготовьтесь и откройте задание\.)?/,u.sharedTV?'':t('Слово увидит только объясняющий.','Only the clue giver sees the word.')))
    const hand=v.can&&draw?v.hand[0]:null
    const covered=!!hand&&(u.oneDevice||u.sharedTV)
    const current=players.find(p=>p.id===active)
    // A public setup choice belongs to the host, who may not be the first team.
    const boardView=active===v.turn?v:{...v,turn:active,node:{...n,from:undefined}}
    const result=festivalResult(boardView,t)
    const teams=v.seats.map(s=>{
      const player=players.find(p=>p.id===s.id)
      return '<div '+seatClass('party-team',!v.done&&active===s.id)+'>'+
        (u.avatar?.(player)||'')+'<span>'+e(player?.name)+'</span><b>'+e(s.stats[0])+'</b></div>'
    }).join('')
    const counters=(v.step?v.variables||[]:[]).filter(x=>x.kind!=='flag'||x.value)
      .map(x=>'<span>'+e(x.name)+(x.kind==='flag'?'':' <b>'+e(x.value)+'</b>')+'</span>').join('')
    let clock=''
    if(draw&&n.awaitingStart){
      clock='<span class="party-duration">'+icon('clock')+e(n.seconds)+t(' с',' s')+'</span>'
    }else if(draw&&n.seconds){
      if(!deadlines.has(n))deadlines.set(n,Date.now()+n.remaining)
      clock='<party-clock role="timer" data-until="'+deadlines.get(n)+'" data-seconds="'+n.seconds+'"></party-clock>'
    }
    const speaker=v.done?'':announce(t,e(current?.name))
    const choices=roll?[t('Бросить кубик','Roll the die')]:draw?n.answers:n.options
    // Prompt answers are only sent to the clue giver. Only mirror public choices.
    const controls=v.done||draw&&!v.can?'':n.awaitingStart?'<div class="party-options party-ready">'+startTimer(action,icon,t,covered)+'</div>':
      wordOptions(v,u)+
      '<div class="party-options'+(draw?' party-judge':'')+'">'+choices.map((label,i)=>{
      const attrs=!v.can?'disabled':roll?action('roll'):draw?action('card',{index:0,answer:i}):action('choice',{index:i})
      const guard=!draw?'':n.timeoutChoice===i?' data-after-bell disabled':
        (covered&&n.seconds&&!n.firstPrompt?' data-needs-word disabled':'')+(i&&n.timeoutChoice!==undefined?' data-before-bell':'')
      return '<button type="button" class="btn'+(!i&&(draw||choices.length===1)?' primary':'')+'" '+attrs+guard+'>'+
        (roll?icon('dice'):draw?icon(['check','close','clock'][i]||'play'):'')+e(label)+'</button>'
    }).join('')+'</div>'
    const deck=hand?v.decks?.findIndex(d=>d.id===hand.deck):-1
    const counts='<div class="party-counts"><span>'+t('Раунд','Round')+' <b>'+e(v.round)+'</b></span>'+counters+'</div>'
    const field=n.track?'<div class="festival-field">'+festivalBoard(boardView,{...u,players},result)+'</div>':''
    // Only completed awards. Never reveal prompts or private notes here.
    const turns=(v.logs||[]).filter(x=>x.type==='discard'&&Number.isFinite(x.award)).reverse()
    const history=turns.length?'<details class="word-roster party-history" data-draft="party-history"><summary>'+icon('clock')+t('Журнал ходов','Turn history')+'</summary>'+
      turns.map(x=>'<p>'+t('Раунд ','Round ')+e(x.round)+' · '+e(u.players.find(p=>p.id===x.id)?.name)+' <b>'+e(x.award>0?'+'+x.award:x.award)+'</b></p>').join('')+'</details>':''
    const rosterInfo=history+(n.wordTeams?'<details class="word-roster"><summary>'+icon('users')+t('Составы команд','Team members')+'</summary>'+
      n.wordTeams.map(group=>'<p><b>'+e(group.name)+'</b> · '+group.ids.map(id=>e(u.players.find(p=>p.id===id)?.name)).join(', ')+'</p>').join('')+'</details>':'')
    const who=v.done?'':team||u.sharedTV?'<div class="word-speaker">'+
      (team?'<b>'+e(team.name)+'</b> · ':'')+(reverse?t('Угадывает ','Guessing · '):t('Объясняет ','Giving clues · '))+actorName+'</div>':''
    if(n.track&&!draw){
      const title=result&&n.title.startsWith(result.face+' · ')?n.title.slice(4):n.title
      const intro=roll?t('Кубик выбирает способ объяснения. ','The die picks how to explain. '):''
      return '<section class="party-play party-festival">'+speaker+field+
        '<div class="park-panel"><div class="festival-turn"><div class="festival-title"><h2>'+e(title)+'</h2>'+counts+'</div>'+
        (result?.html||'')+(v.step?who:'')+'<p>'+intro+instructions()+'</p>'+controls+'</div>'+rosterInfo+festivalKey(t)+'</div></section>'
    }
    const glyph=['person','palette','audio','spark','help','video'][(result?.face||0)-1]||'cards'
    const confirm=u.sharedTV?t('Отвернулись · показать слово','Looking away · show word'):t('Показать слово','Show word')
    const word=covered?'<div class="party-secret"'+(reverse?' data-reverse':'')+'><h2 aria-live="polite" hidden></h2>'+
      '<span>'+(u.sharedTV?warning:t('Только для объясняющего. Отверните экран от остальных.','For the clue giver only. Turn the screen away from the others.'))+'</span>'+
      '<button class="btn" type="button" data-go="peekWord" data-show="'+confirm+'" aria-pressed="false">'+icon('lock')+'<b>'+confirm+'</b></button></div>':
      (hand?'<h2 data-prompt-word>'+e(hand.name)+'</h2>':'<h2>'+icon('lock')+' '+t('Задание скрыто','Secret prompt')+'</h2>')
    const content=draw?'<div class="party-paper" data-tone="'+(deck??-1)+'">'+
      '<div class="party-line"><div class="party-category">'+icon(glyph)+'<div><span>'+t('Категория','Category')+
      '</span><strong>'+e(n.title)+'</strong></div></div>'+clock+'</div>'+
      '<div class="party-challenge">'+word+
      '<p data-expiry="'+(hand?t('Время вышло. Засчитайте только ответ, прозвучавший вовремя.','Time is up. Count only an answer given before time ran out.'):t('Время вышло. Ждём результат.','Time is up. Waiting for the result.'))+'">'+(hand?e(forMode(n.tip||n.text)):n.awaitingStart?t('Дождитесь начала отсчёта.','Wait for the timer to start.'):
        team?(member?t('Ваш напарник объясняет. Угадывайте вслух.','Your teammate gives clues. Guess out loud.'):t('Ход другой команды.','Another team is playing.')):
        t('Если вы в команде объясняющего, угадывайте вслух.','If you are on the clue giver’s team, guess out loud.'))+'</p></div></div>':
      '<div class="party-scene">'+picture(roll?'roll':n.options.length===3?'card':'scene')+
      '<h2>'+e(n.title)+'</h2><p>'+instructions()+'</p></div>'
    const roster=n.track&&v.seats.length>2?'<details class="park-card-teams"><summary><span class="park-speaker turn-current" aria-current="true">'+(u.avatar?.(current)||icon('users'))+
      '<span>'+e(current?.name)+'</span></span><b>'+v.seats.length+'</b></summary><div class="party-teams">'+teams+'</div></details>':
      '<div class="party-teams">'+teams+'</div>'
    const stage='<div class="party-stage">'+counts+(v.step&&(!draw||!u.sharedTV)?who:'')+content+'</div>'+controls+rosterInfo
    if(n.track)return '<section class="party-play party-festival park-task">'+speaker+field+
      '<div class="park-question">'+roster+(result?.html||'')+stage+'</div></section>'
    return '<section class="party-play">'+speaker+roster+stage+'</section>'
  }

  function render(v,u){
    const {t,esc:e,id,data,icon,players}=u
    const n=v.node,me=v.seats.find(s=>s.id===id)
    const tv=!!(u.sharedTV||v.sharedTV)
    const publicOnly=tv||u.shared&&v.done
    const name=pid=>e(players.find(p=>p.id===pid)?.name)
    const action=(type,more)=>data({step:v.step,type,...more})
    const vote=n.type==='scene'&&n.mode==='vote'&&!n.common
    const kind=v.done?'end':vote?'vote':n.type
    const can=v.can&&!v.done&&!v.paused
    const active=v.done||v.paused||vote||v.strategy&&Strategy.pending(v)?null:n.mode==='host'?(u.hostId??'p0'):v.turn
    if(n.party&&!v.paused&&(kind==='end'&&n.track||kind==='roll'||kind==='scene'&&n.mode!=='vote'||
       kind==='card'&&(!can||n.answers&&v.hand.length===1)))return playPartyCards(v,u,action)
    // Only the original built-in series use this two-choice scores node.
    // A custom graph keeps its own scene text, branch labels and character sheet.
    if(v.series&&!v.paused&&(kind==='scene'||kind==='end')){
      const best=Math.max(...v.seats.map(s=>s.stats[0]))
      const rows=v.seats.map(s=>{
        const player=players.find(p=>p.id===s.id)
        const label=name(s.id)+(s.id===id&&!u.shared?t(' · вы',' · you'):'')
        return '<div '+seatClass('fp-score'+(best>0&&s.stats[0]===best?' leader':''),s.id===active)+'>'+
          (u.avatar?.(player)||'')+'<span>'+label+'</span><b>'+e(s.stats[0])+'</b></div>'
      }).join('')
      const decision=index=>can?action('choice',{index}):'disabled'
      const buttons=v.done?'':announce(t,name(active))+
        '<div class="fp-options"><button type="button" class="btn" '+decision(0)+'>'+t('Завершить серию','End series')+'</button>'+
        '<button type="button" class="btn primary" '+decision(1)+'>'+icon('play')+t('Ещё раунд','Another round')+'</button></div>'
      return '<section class="pt-series panel stack"><header><h2>'+icon('crown')+t('Счёт серии','Series scores')+'</h2><strong>'+t('Победы','Wins')+'</strong></header>'+
        '<div class="pt-series-list">'+rows+'</div>'+buttons+'</section>'
    }
    const hasBoard=v.board.kind!=='none'
    const operation=n.operation||'play'
    const exchange=operation==='pass'||operation==='swap'
    const noPartner=exchange&&v.seats.length===1
    const cardLabel={
      play:t('Розыгрыш карты','Play a card'),discard:t('Сброс карты','Discard a card'),
      pass:t('Передача карты','Pass a card'),swap:t('Обмен картами','Swap cards')
    }
    const label={scene:t('Сцена','Scene'),vote:t('Голосование','Vote'),roll:t('Проверка','Check'),move:t('Перемещение','Movement'),card:cardLabel[operation],end:t('Финал','Finale')}
    const stats=s=>'<div class="fp-stats">'+v.stats.map((label,i)=>'<div><span>'+e(label)+'</span><b>'+e(s.stats[i])+'</b></div>').join('')+'</div>'
    const stat=i=>e(v.stats[i])
    const progress=()=>{

      if(v.done)return ''
      if(v.paused)return '<div class="stack compact"><p>'+t('Пауза после серии ходов ботов. Игру может продолжить ведущий.','Paused after a run of bot turns. The host can resume play.')+'</p>'+(u.host?'<button class="btn primary" '+action('resume')+'>'+icon('play')+t('Продолжить','Resume')+'</button>':'')+'</div>'
      if(n.common)return '<strong>'+t('Выберите один вариант за всю команду.','Choose one option for the group.')+'</strong>'
      if(vote){
        const status=v.abstained?t('Голос пропущен','Vote skipped'):v.voted?t('Голос принят','Vote received'):t('Выберите вариант','Cast your vote')
        const rule=n.tieBreak==='host'?t('При равенстве решает голос ведущего, если его вариант среди лидеров. Иначе решит жребий.','Ties follow the host’s vote if it is among the leaders. Otherwise a random tied option wins.'):t('При равенстве голосов решает жребий.','A tie is decided at random.')
        return '<div class="stack compact"><div class="split"><strong>'+status+'</strong><span>'+e(v.votes)+' / '+players.length+'</span></div><progress aria-label="'+t('Голоса','Votes')+'" max="'+players.length+'" value="'+e(v.votes)+'"></progress>'+(players.length>1?'<small>'+rule+'</small>':'')+'</div>'
      }
      return kind==='move'&&!v.board.atlas?'<div class="fp-limit">'+icon('grid')+t('Лимит шагов · ','Max steps · ')+e(n.steps)+'</div>':''
    }
    const src=index=>Number.isInteger(index)&&index>=0&&Array.isArray(v.photos)?v.photos[index]:undefined
    const decks=v.decks?.map(d=>({...d,backPhoto:src(d.backPhoto),facePhoto:src(d.facePhoto)}))
    const deckById=id=>decks?.find(d=>d.id===id)
    const targetDeck=deckById(n.deck)
    const market=u.example==='market'&&!!deckById('d1')&&!!deckById('d2')
    const gallery=()=>'<dialog id="dk-gallery" aria-labelledby="dk-picture-title">'+
      '<header><h2 id="dk-picture-title"></h2><button class="btn round" type="button" aria-label="'+t('Закрыть','Close')+'" data-dk-close>'+icon('close')+'</button></header>'+
      '<img alt=""><nav><button class="btn round" type="button" aria-label="'+t('Предыдущее фото','Previous photo')+'" data-dk-prev>'+icon('arrow')+'</button>'+
      '<output></output><button class="btn round" type="button" aria-label="'+t('Следующее фото','Next photo')+'" data-dk-next>'+icon('arrow')+'</button></nav></dialog>'
    const available=playable=>playable&&targetDeck?v.hand.filter(c=>c.deck===n.deck):v.hand
    function zoom(playable){
      if(!decks||!available(playable).some(c=>src(c.photo)||deckById(c.deck).facePhoto))return ''
      const label=t('Рассмотреть фото','View photos')
      return '<button type="button" class="btn dk-inspect" aria-label="'+label+'" title="'+label+
        '" aria-haspopup="dialog" data-dk-gallery>'+icon('zoomIn')+'<span>'+label+'</span><span class="dk-short">'+t('Рассмотреть','View photos')+'</span></button>'
    }
    function cards(playable){
      if(v.decks){
        const hand=available(playable)
        if(!hand.length)return playable?'<button class="btn" '+action('card',{index:-1})+'>'+t('Нет подходящих карт · пропустить','No matching cards · skip')+'</button>':'<small>'+t('В руке нет карт.','Your hand is empty.')+'</small>'
        const tag=playable?'button':'div'
        const preview=market&&!playable
        const hint=preview&&can?'<small>'+t('Только просмотр. Для розыгрыша выберите карту под заданием.','Preview only. Play a card from the choices below the task.')+'</small>':''
        return hint+'<div class="dk-hand '+(preview?'dk-preview':market?'fp-hand dk-market':'fp-hand')+'">'+hand.map(c=>{
          const deck=deckById(c.deck)
          const photo=src(c.photo)
          return '<'+tag+' class="fp-card '+DeckKit.faceClass(deck)+'" '+(playable?action('card',{index:c.index}):'')+'>'+DeckKit.front({...c,photo},deck,e)+'</'+tag+'>'
        }).join('')+'</div>'
      }
      if(!v.hand.length)return playable?'<button class="btn" '+action('card',{index:-1})+'>'+t('Нет карт · пропустить','Empty hand · skip')+'</button>':'<small>'+t('В руке нет карт.','Your hand is empty.')+'</small>'
      const tag=playable?'button':'div'
      return '<div class="fp-hand">'+v.hand.map((c,index)=>
        '<'+tag+' class="fp-card" '+(playable?action('card',{index}):'')+'><b class="'+(c.value<0?'fp-cost':'')+'">'+e(signed(c.value))+'</b><span>'+e(c.name)+'</span></'+tag+'>'
      ).join('')+'</div>'
    }
    function cardAction(){
      if(!can||publicOnly)return ''
      if(n.awaitingStart)return cards(false)+startTimer(action,icon,t)
      if(n.blocked)return '<button class="btn" '+action('card',{index:-1})+'>'+t('У соседа полная рука · пропустить','Next hand full · skip')+'</button>'
      if(noPartner)return '<button class="btn" '+action('card',{index:-1})+'>'+t('Нет партнёра · пропустить','No partner · skip')+'</button>'
      if(!v.hand.length&&!targetDeck)return cards(true)
      const next=v.seats[(v.seats.indexOf(me)+1)%v.seats.length]
      let hint=t('Выберите карту. Её значение изменит показатель «','Choose a card to adjust “')+stat(n.stat)+t('».','”.')
      if(operation==='discard')hint=t('Выберите карту для открытого сброса. Очки не изменятся.','Choose a card to discard face up. Your score stays the same.')
      if(exchange){
        hint=t('Выберите карту для передачи. Получатель — ','Choose a card to pass to ')+name(next.id)+'.'
        if(operation==='swap'&&targetDeck)hint+=t(' Если у соседа есть карта из этой колоды, вы получите одну взамен.',' If they hold a card from this deck, you receive one in return.')
        else if(operation==='swap')hint+=next.hand?t(' Взамен вы получите случайную карту из руки партнёра.',' You get a random card from their hand in return.'):t(' У партнёра нет карт, поэтому обмена не будет.',' Their hand is empty, so you get no card in return.')
      }
      const prompt=targetDeck?'<div class="dk-prompt">'+DeckKit.back(targetDeck)+'<strong>'+e(targetDeck.name)+'</strong></div>':''
      if(v.decks&&operation==='play'){
        const score='<b class="dk-score">'+stat(n.stat)+' · '+e(me.stats[n.stat])+'</b>'
        const fees=market&&n.deck==='d1'?v.hand.filter(c=>c.deck==='d2'):[]
        const rent=fees.length?'<div class="dk-rent">'+t('Аренда','Stall fee')+
          fees.map(c=>'<b>'+e(signed(c.value))+'</b>').join(t(' или ',' or '))+'</div>':''
        return '<div class="dk-turn">'+prompt+score+zoom(true)+'</div>'+rent+cards(true)
      }
      return prompt+'<p>'+hint+'</p>'+zoom(true)+cards(true)
    }
    function abilities(){
      if(!v.abilities?.length||v.done||v.paused)return ''
      const available=v.abilities.filter(a=>a.can).length
      const expand=v.abilities.some(a=>a.remaining)&&v.abilities.length<=2&&kind==='roll'&&window.matchMedia?.('(min-width:920px) and (min-height:830px)').matches
      return '<details class="fp-powers" data-draft="fp-abilities-'+e(v.step)+'"'+(expand?' open':'')+'><summary>'+icon('shield')+
        t('Способности','Abilities')+' · '+(!can||id!==v.turn?t('В свой ход','On your turn'):available+' / '+v.abilities.length)+'</summary><div class="stack compact"><small>'+
        t('До основного действия можно применить каждую способность один раз.','Use each ability once before your main action.')+'</small><div class="fp-abilities">'+
        v.abilities.map((a,index)=>{
          const hint=!a.remaining?t('Заряды исчерпаны','No uses left'):a.can||!can||id!==v.turn?t('Осталось · ','Uses left · ')+e(a.remaining):t('Уже применено','Used this step')
          return '<button class="btn fp-ability" '+(a.can?action('ability',{index}):'disabled')+'><b>'+e(a.name)+'</b><span>'+stat(a.stat)+' '+e(signed(a.amount))+'</span><small>'+hint+'</small></button>'
        }).join('')+'</div></div></details>'
    }
    function roster(positions=false){
      return '<div class="row fp-key">'+v.seats.map((s,i)=>{
        const marker=positions?'<i style="background:'+colours[i]+'"></i>':u.avatar?.(players.find(p=>p.id===s.id))||''
        return '<span '+seatClass('fp-key-seat',s.id===active)+'>'+marker+name(s.id)+(positions?' · '+e(s.cell):'')+'</span>'
      }).join('')+'</div>'
    }
    function drawBoard(playable,turn=false){
      if(v.board.atlas)return window.AtlasPlay.render(v,u,playable)
      const {kind}=v.board,hex=kind==='hex',w=Number(v.board.w),h=Number(v.board.h)
      const unit=hex?2/Math.sqrt(3):1, stride=hex?unit*.75:1
      const width=w+(hex?0.5:0),height=unit+(h-1)*stride
      const ratio=e(width/height)
      const pct=(n,total)=>e((100*n/total).toFixed(5))+'%'
      const places=Array.from({length:w*h},(_,i)=>{
        const cell=i+1,x=i%w,y=Math.floor(i/w)
        const at=v.seats.filter(s=>s.cell===cell)
        const player=at.find(s=>s.id===id)||at[0]
        const colour=colours[v.seats.indexOf(player)]||colours[0]
        const available=playable&&v.moves.includes(cell)
        const text=t('Клетка ','Cell ')+cell+(at.length?' · '+at.map(s=>name(s.id)).join(', '):'')
        const pos='left:'+pct(x+(hex&&y%2?0.5:0),width)+';top:'+pct(y*stride,height)+';width:'+pct(1,width)+';height:'+pct(unit,height)+';--fp-pawn:'+colour
        const tag=available?'button':'div'
        return '<'+tag+' style="'+pos+'" class="fp-cell'+((x+y)%2?' fp-alt':'')+(player?' fp-taken':'')+'" title="'+text+'" aria-label="'+text+'" '+(available?action('move',{cell}):'role="img"')+'><span>'+cell+'</span></'+tag+'>'
      }).join('')
      const board='<div class="fp-board'+(hex?' fp-hex':'')+'" style="aspect-ratio:'+ratio+';max-width:'+e(width*90)+'px;--fp-cols:'+e(width)+'">'+places+'</div>'
      const positions=roster(true)
      if(!turn)return board+positions
      const select='<form class="fp-move" '+(playable?action('move'):'')+'><label class="field">'+t('Номер клетки','Cell number')+
        '<select name="cell" '+(playable?'data-draft="fp-cell-'+e(v.step)+'"':'disabled')+'>'+v.moves.map(c=>'<option value="'+e(c)+'">'+e(c)+'</option>').join('')+'</select></label>'+
        '<button class="btn primary" type="submit"'+(playable?'':' disabled')+'>'+t('Перейти','Move')+'</button></form>'
      const hint='<p'+(playable?'':' class="fp-inactive" aria-hidden="true"')+'>'+t('Нажмите на подсвеченную клетку или выберите её номер.','Tap a highlighted cell or choose its number.')+'</p>'
      const compact=width<=3.5&&h<=4
      return '<div class="fp-position'+(compact?' fp-small-map':'')+'" style="--board-ratio:'+ratio+'">'+board+'<div class="stack">'+hint+positions+select+'</div></div>'
    }
    function controls(){
      if(v.done||v.paused)return ''
      switch(kind){
        case 'scene':
        case 'vote':
          return '<div class="fp-options">'+n.options.map((label,index)=>'<button class="btn'+(n.options.length===1?' primary':'')+'" '+(can?action('choice',{index}):'disabled')+'><span>'+e(label)+'</span>'+icon('arrow')+'</button>').join('')+'</div>'
        case 'card':return cardAction()
        case 'roll':{
          const mod=n.stat>=0?' + '+stat(n.stat)+' ('+e(signed(v.seats.find(s=>s.id===v.turn).stats[n.stat]))+')':''
          const actor=players.length>1&&(tv||!can)?name(v.turn)+' · ':''
          return '<div class="fp-roll"><b>'+actor+e(n.expr)+mod+'</b><strong>≥ '+e(n.amount)+'</strong></div><button class="btn primary" '+(can?action('roll'):'disabled')+'>'+icon('dice')+t('Бросить кубики','Roll dice')+'</button>'
        }
        case 'move':
          return drawBoard(can,true)
      }
      return ''
    }
    function hintText(r){
      const label={owner:t('Личная подсказка','Personal clue'),all:t('Общая подсказка','Public clue'),host:t('Подсказка для игрока и ведущего','Player and host clue'),team:t('Командная подсказка','Team clue')}
      return r.secret?'<p class="fp-prose"><strong>'+label[r.visibility]+'</strong><br>'+e(r.secret)+'</p>':''
    }
    function role(r){
      const access={owner:t('Только вам','Only you'),all:t('Всем игрокам','Everyone'),host:t('Вам и ведущему','You and the host'),team:t('Вашей команде','Your team')}
      const warning=u.shared&&r.secret&&r.visibility!=='all'?'<small>'+t('Попросите остальных отвернуться, прежде чем читать роль.','Ask others to look away before reading your role.')+'</small>':''
      const shared=u.shared||u.sharedTV
      return '<details class="panel private"'+(shared?'':' open data-draft="fp-role"')+'><summary>'+icon(shared?'lock':'users')+t('Моя роль','My role')+'</summary><div class="stack compact"><h3>'+e(r.name)+'</h3>'+(r.team?'<b>'+t('Команда · ','Team · ')+e(r.team)+'</b>':'')+hintText(r)+'<small>'+t('Видимость · ','Visible to · ')+access[r.visibility]+'</small></div></details>'+warning
    }
    function party(){
      return '<div class="stack">'+v.seats.map(s=>{
        const r=!publicOnly&&s.id!==id&&s.role
        return '<div class="stack compact"><b '+seatClass('fp-person',s.id===active)+'>'+(u.avatar?.(players.find(p=>p.id===s.id))||'')+name(s.id)+(s.id===id&&!u.shared?t(' · вы',' · you'):'')+'</b>'+
          (r?'<span>'+e(r.name)+(r.team?' · '+e(r.team):'')+'</span>'+hintText(r):'')+
          (v.deck?'<small>'+t('Карт в руке · ','Cards in hand · ')+e(s.hand)+'</small>':'')+stats(s)+'</div>'
      }).join('')+'</div>'
    }
    function scores(){
      return (v.resultStats||[0]).map(i=>'<div class="stack compact"><h3>'+stat(i)+'</h3>'+v.seats.map(s=>
        '<div class="fp-score"><span>'+name(s.id)+(s.id===id&&!u.shared?t(' · вы',' · you'):'')+'</span><b>'+e(s.stats[i])+'</b></div>'
      ).join('')+'</div>').join('')
    }
    function cardOrAbility(entry){
      switch(entry.type){
        case 'card':case 'ability':return e(entry.text)+' · '+stat(entry.stat)+' '+e(signed(entry.value))
        case 'change':return e(entry.text)+' · '+stat(entry.stat)+' '+e(signed(entry.value))+' → '+e(entry.total)
        case 'pass':return t('Передача карты → ','Card passed → ')+name(entry.target)
        case 'swap':return t('Обмен картами ↔ ','Card swap ↔ ')+name(entry.target)
        case 'discard':return n.party?t('Задание · ','Prompt · ')+e(entry.text)+(Number.isFinite(entry.award)?' · '+stat(0)+' '+e(signed(entry.award)):''):
          t('Сброс · ','Discard · ')+e(entry.text)+' ('+e(signed(entry.value))+')'
        case 'skip':
          if(entry.manual)return entry.vote?t('Голосование пропущено','Vote skipped'):t('Ход пропущен','Turn skipped')
          return entry.blocked?t('У соседа полная рука, пропуск хода','Next hand full, turn skipped'):entry.solo?t('Нет партнёра, пропуск хода','No partner, turn skipped'):t('Нет карт, пропуск хода','No cards, turn skipped')
        default:return ''
      }
    }
    function voteResult(entry){
      const rule=entry.tie==='host'?t('Ничья. Решил голос ведущего','Tie. Decided by the host’s vote'):
        entry.tie==='random'?t('Ничья. Решил жребий','Tie. Decided at random'):t('Итог голосования','Vote result')
      return rule+' · '+e(entry.text)
    }
    const threshold=entry=>!n.party&&Number.isFinite(entry.target)?(entry.value>=entry.target?' ≥ ':' &lt; ')+e(entry.target):''
    function recent(){
      // Keep results above the fold on a phone, including when chained effects added clues.
      const entry=v.logs.slice().reverse().find(x=>x.type!=='note')
      if(!entry||v.abstained&&entry.vote&&entry.id===id)return ''
      let text=''
      if(entry.type==='roll')text=icon('dice')+name(entry.id)+t(' · бросок ',' · roll ')+e(entry.value)+threshold(entry)
      if(entry.type==='vote')text=icon('users')+voteResult(entry)
      const event=cardOrAbility(entry)
      if(event)text=name(entry.id)+' · '+event
      return text?'<div class="fp-recent" role="status">'+text+'</div>':''
    }
    function log(entry){
      const {id:pid,type,value,text,stat:i}=entry
      let result=cardOrAbility(entry)||e(text)
      switch(type){
        case 'roll':
          result=e(entry.dice.join(' + '))+(entry.mod?' '+e(signed(entry.mod)):'')+(i>=0?' '+e(signed(entry.bonus))+' ('+stat(i)+')':'')+' = <b>'+e(value)+threshold(entry)+'</b>'
          break
        case 'vote':result=voteResult(entry);break
        case 'move':result=t('Переход на клетку ','Moved to cell ')+e(value);break
      }
      const access=entry.audience==='team'?t('Команде · ','Team · '):entry.audience==='host'?t('Ведущему · ','Host · '):t('Лично · ','Private · ')
      return '<div class="fp-entry"><small>'+(entry.private?icon('lock')+' '+access:'')+t('Раунд ','Round ')+e(entry.round)+(publicOnly&&type==='choice'?t(' · Общее решение',' · Group choice'):pid?' · '+name(pid):'')+'</small><p class="fp-prose">'+result+'</p></div>'
    }
    function journal(){
      const logs=v.logs.filter(entry=>!entry.private).reverse()
      const notes=publicOnly?[]:v.logs.filter(entry=>entry.private).reverse()
      const personal=notes.length?'<details class="fp-personal" '+(u.shared?'':'data-draft="fp-personal"')+'><summary>'+icon('lock')+t('Ваши записи и подсказки','Your notes and clues')+' · '+notes.length+'</summary><div class="stack">'+notes.map(log).join('')+'</div></details>':''
      const privacy=publicOnly?'':'<label class="inline"><input name="private" type="checkbox" value="yes" checked data-draft="fp-secret">'+t('Только мне','Only me')+'</label>'
      const field=publicOnly?t('Запись для всех','Public entry'):t('Новая запись','New entry')
      return '<section class="panel stack fp-journal"><h3 class="inline">'+icon('book')+t('Журнал партии','Game journal')+'</h3>'+logs.slice(0,2).map(log).join('')+
        (logs.length>2?'<details data-draft="fp-history"><summary>'+t('Ранее','Earlier')+' · '+(logs.length-2)+'</summary><div class="stack">'+logs.slice(2).map(log).join('')+'</div></details>':'')+
        personal+(v.done?'':'<form class="stack" '+action('note')+'><label class="field">'+field+'<textarea rows="2" name="text" required maxlength="400" data-draft="'+(publicOnly?'fp-public-note':'fp-note')+'"></textarea></label>'+privacy+'<button class="btn" type="submit">'+icon('edit')+t('Записать','Add note')+'</button></form>')+'</section>'
    }
    const round=t('Раунд ','Round ')+e(v.round)+' · '+(n.common?t('Общее решение','Group decision'):label[kind])
    const waiting=kind==='card'&&!can&&!v.paused&&!!targetDeck
    const heading=waiting?e(targetDeck.name):e(n.title)
    const illustration=u.cover&&u.cover!=='flow'&&window.art?.(u.cover)
    const table=!v.done&&!v.paused&&players.length>1&&(kind==='vote'||kind==='scene'||kind==='card')&&u.table?.({
      compact:true,turn:active,publicSeats:tv,
      backPhoto:decks?.length&&decks.every(d=>d.backPhoto===decks[0].backPhoto)?decks[0].backPhoto:null,
      seats:v.seats.map(s=>({id:s.id,count:v.deck?s.hand:null,badge:market,
        detail:market?stat(0)+' · '+e(s.stats[0]):''})),
      center:'<div class="fp-focus">'+(illustration?'<div class="tc-emblem">'+illustration+'</div>':picture(kind))+
        '<b class="fp-status">'+round+'</b><h2>'+heading+'</h2></div>'
    })
    const title=table||'<div class="fp-hero'+(illustration?' fp-cover':'')+'"><div class="stack compact"><b class="fp-status">'+round+'</b><h2>'+heading+'</h2></div>'+(illustration||picture(kind))+'</div>'
    const marker=!table&&active&&players.length>1?announce(t,name(active))+(kind==='move'?'':roster()):''
    const deckRound=kind==='card'&&v.decks&&operation==='play'&&!v.paused
    const live=!v.done&&!v.series
    const sharedValue=x=>e(x.kind==='flag'?(x.value?t('Да','Yes'):t('Нет','No')):x.value)
    // The full sheet follows the choices on narrow screens. Keep the current
    // values next to the decision without exposing any role or private note.
    const compact=live&&!(deckRound&&can&&!n.blocked)&&!u.shared?'<div class="fp-glance">'+
      v.stats.map((label,i)=>'<span>'+e(label)+' <b>'+e(me.stats[i])+'</b></span>').join('')+
      (v.variables||[]).map(x=>'<span>'+icon('users')+e(x.name)+' <b>'+sharedValue(x)+'</b></span>').join('')+'</div>':''
    const clue=live&&u.cover==='council'&&v.logs.slice().reverse().find(entry=>entry.type==='note'&&!entry.id&&!entry.private)
    const pinned=clue?'<div class="fp-recent fp-clue"><strong>'+t('Улика','Clue')+'</strong><span>'+e(clue.text)+'</span></div>':''
    const guide=v.narrated&&live?'<small>'+t('Рассказчик · ','Narrator · ')+name(v.turn)+t('. Подтверждает решения за всех.','. Confirms decisions for the group.')+'</small>':''
    const prose=waiting?name(active)+t(' выбирает карту. Дождитесь своего хода.',' is choosing a card. Wait for your turn.'):e(n.text)
    const strategy=v.strategy?StrategyUI.render(v,u):''
    const planning=!!strategy&&!v.paused&&Strategy.pending(v)
    const scene=planning?'<section class="fp-scene panel"><div class="stack fp-body">'+strategy+drawBoard(false)+'</div></section>':
    '<section class="fp-scene'+(deckRound?' dk-round':'')+(table?' fp-table':' panel')+'">'+title+
      '<div class="stack fp-body'+(table?' panel':'')+'">'+marker+compact+recent()+pinned+guide+(prose?'<p class="fp-prose">'+prose+'</p>':'')+progress()+abilities()+(v.series&&!v.done?scores():'')+controls()+(v.done&&(players.length>1||v.series)?scores():'')+'</div></section>'
    const items=publicOnly?v.sharedItems||[]:v.items
    const inventory=items.length?'<div class="stack compact"><b>'+(publicOnly?t('Общий инвентарь','Shared inventory'):t('Инвентарь','Inventory'))+'</b><div class="row">'+items.map(item=>'<span class="tag">'+e(item)+'</span>').join('')+'</div></div>':''
    function thumbnail(image,label){
      return image?'<button class="dk-thumbnail" type="button" aria-haspopup="dialog" data-dk-gallery="'+label+'" aria-label="'+
        t('Рассмотреть фото · ','View photo · ')+label+'">'+image+'</button>':''
    }
    const back=d=>d.backPhoto?thumbnail(DeckKit.back(d),t('Рубашка · ','Card back · ')+e(d.name)):DeckKit.back(d)
    const discard=d=>d.top?thumbnail(DeckKit.photo(src(d.top.photo)||d.facePhoto),e(d.top.name)+' · '+e(signed(d.top.value))+' · '+e(d.name)):''
    const piles=decks?decks.map(d=>'<div class="dk-pile">'+back(d)+'<div><b>'+e(d.name)+'</b>'+
      '<small class="dk-counts"><span>'+t('Осталось · ','Stock · ')+e(d.draw)+'</span><span>'+t('Сброс · ','Discard · ')+e(d.discard)+'</span></small>'+
      (d.top?'<span>'+e(d.top.name)+' · '+e(signed(d.top.value))+'</span>':'')+'</div>'+discard(d)+'</div>').join(''):
      '<div class="split"><b>'+t('Колода · ','Deck · ')+e(v.draw)+'</b><small>'+t('Сброс · ','Discard · ')+e(v.discard)+'</small></div>'+
      (v.top?'<span>'+e(v.top.name)+' · '+e(signed(v.top.value))+'</span>':'')
    const deck=v.deck?'<section class="panel stack fp-decks">'+piles+
      (publicOnly||can&&kind==='card'&&!noPartner&&!n.blocked&&!targetDeck?'':'<details data-draft="fp-hand"><summary>'+icon('lock')+t('Мои карты · ','My hand · ')+v.hand.length+'</summary>'+zoom(false)+cards(false)+'</details>')+'</section>':''
    const resources=v.variables?.length?'<section class="panel stack fp-resources"><h3 class="inline">'+icon('users')+t('Общие ресурсы','Shared resources')+'</h3>'+
      v.variables.map(x=>'<div class="fp-score"><span>'+e(x.name)+'</span><b>'+sharedValue(x)+'</b></div>').join('')+'</section>':''
    const character=publicOnly?'<section class="panel stack fp-character"><h3 class="inline">'+icon('users')+t('Участники','Players')+'</h3>'+party()+inventory+'</section>':
      (me.role?role(me.role):'')+'<section class="panel stack fp-character"><h3 class="inline">'+icon('shield')+t('Мой персонаж','My character')+'</h3>'+stats(me)+inventory+'</section>'
    const sheet=(planning?'':strategy)+resources+character+deck+
      (hasBoard&&(kind!=='move'||v.paused)?'<details class="panel" data-draft="fp-board"><summary>'+icon('grid')+t('Игровое поле','Board')+'</summary><div class="stack">'+drawBoard(false)+'</div></details>':'')+
      (publicOnly||v.done&&players.length===1?'':'<details class="panel" data-draft="fp-party"><summary>'+icon('users')+t('Участники · ','Players · ')+players.length+'</summary>'+party()+'</details>')
    if(v.series&&u.shared)return '<div class="fp-play fp-shared">'+scene+'</div>'
    return '<div class="fp-play'+(live?' fp-live':'')+'">'+scene+'<aside class="fp-sheet stack">'+sheet+(v.done&&!v.logs.length?'':journal())+'</aside>'+(v.photos?.length?gallery():'')+'</div>'
  }
  Games.flow.render=render
})()
