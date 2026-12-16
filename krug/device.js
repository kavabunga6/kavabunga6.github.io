'use strict'
;(()=>{
  // Stable for this page session. A window resize, keyboard or rotation must
  // never turn a phone into an authoring device or discard an open graph.
  function editorAvailable(){
    try{
      if(typeof window.Native?.canEditGames==='function')return !!window.Native.canEditGames()
    }catch{ /* A host with an older bridge can use the web check. */ }
    const ua=navigator.userAgent||''
    const shortSide=Math.min(screen.width,screen.height)
    if(/iPhone|iPod|Windows Phone/i.test(ua))return false
    if(/iPad|Tablet|PlayBook|Kindle|Silk\//i.test(ua))return true
    if(/Macintosh/i.test(ua)&&navigator.maxTouchPoints>1)return !shortSide||shortSide>=600
    if(/Android/i.test(ua))return shortSide>0?shortSide>=600:!/Mobile/i.test(ua)
    if(navigator.userAgentData?.mobile||/Mobi/i.test(ua))return false
    return true
  }
  window.canEditGames=editorAvailable()
  // Keep the game interpreter and the authoring workspace independent.
  // In the portable HTML, both optional scripts are already embedded.
  const source=document.currentScript?.src
  const revision=source&&new URL(source).searchParams.get('build')
  let pending
  const load=(path,css=false)=>new Promise((resolve,reject)=>{
    const el=document.createElement(css?'link':'script')
    if(revision)path+='?build='+encodeURIComponent(revision)
    if(css){el.rel='stylesheet';el.href=path}else el.src=path
    el.onload=resolve
    el.onerror=()=>{el.remove();reject(new Error(path))}
    document.head.appendChild(el)
  })
  window.prepareStudio=()=>{
    if(!window.canEditGames)return Promise.resolve(false)
    if(pending)return pending
    if(window.openTutorialEditor&&window.createRouteEditor&&window.createStudio&&window.flowPacks)return Promise.resolve(true)
    pending=Promise.all([load('quiz.js'),load('hex-canvas.js'),load('board-editor.js'),load('board-editor.css',true),load('formats.css',true),load('tutorial-editor.js'),load('tutorial-editor.css',true),load('clip-import.js'),load('route-editor.js'),load('route-editor.css',true),load('studio.css',true),load('workshop.css',true),load('simulator.css',true),load('games/flowpacks.js'),load('workshop.js')])
      .then(()=>load('studio.js'))
      .then(()=>true).catch(()=>{pending=null;return false})
    return pending
  }
})()

