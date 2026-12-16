'use strict'
const editor=new URL(self.location.href).searchParams.has('editor')
const cache='circle-6b9d3f728061-v0.36.0-strategy-1-'+(editor?'full':'play')
const files=['./play-modes.js','./play-modes.css','./navigation.css','./pages.css','./dialogs.css','./table-chat.css','./table-chat.js','./my-rooms.js','./my-rooms.css','./games/card-skins.css','./games/card-outfit.css','./games/card-looks.js','./games/card-outfit.js','./games/card-activity.js','./games/activity.js','./games/activity.css','./experience.css','./experience.js','./finale.css','./finale.js','./passport.js','./passport.css','./sources.js','./sources.css','./progress.js','./local.css','./problem.css','./problem.js','./games/deck-kit.js','./games/deck-kit.css','./photo-editor.js','./photo-editor.css','./games/backgammon.js','./games/backgammon.css','./archive.js','./continuity.js','./handover.js','./online-config.js','./catalog-data.js','./catalog.js','./audience.js','./evenings.js','./gathering.js','./catalog.css','./audience.css','./evenings.css','./gathering.css','./games/route.js','./games/route-map.js','./games/route-play.js','./games/route-play.css','./route.css','./clips.js','./clips.css','./saves.css','./save-info.js','./room-code.js','./preferences.css','./room-code.css','./games/thousand.js','./games/thousand-ui.js','./games/thousand.css','./games/surface.js','./games/surface.css','./games/marriage.js','./games/marriage.css','./games/rummy.js','./games/rummy-ui.js','./games/rummy.css','./games/poker.js','./games/poker.css','./games/classics.js','./games/classics.css','./games/durak.js','./games/tables.js','./games/quests.js','./games/library.js','./games/play.css','./games/tables.css','./club.css','./features.css','./features.js','./covers.js','./hero.js','./onest-en.woff2','./onest-ru.woff2','./games/flow.js','./games/flowplay.js','./games/flowplay.css','./device.js','./','./index.html','./style.css','./icon.svg','./icon-180.png','./icon-192.png','./icon-512.png','./app.webmanifest','./app.js','./network.js','./qr.js','./art.js','./room.js','./game-data.js','./core.js','./games/boards.js','./games/boards.css','./games/town.js','./games/stories.js','./games/stories.css']
files.push('./games/atlas.js','./games/atlas-edit.js','./games/strategy.js','./strategy-ui.js','./strategy.css','./games/atlas-art.js','./games/atlas-art.css','./games/atlas-play.js','./games/atlas-play.css','./simulator.js','./game-review.js','./game-review.css','./club.js','./community.css')
if(editor)files.push('./quiz.js','./hex-canvas.js','./board-editor.js','./board-editor.css','./formats.css')
if(editor)files.push('./tutorial-editor.js','./tutorial-editor.css','./clip-import.js','./route-editor.js','./route-editor.css','./games/flowpacks.js','./workshop.js','./workshop.css','./simulator.css','./studio.js','./studio.css')
const revision=cache.match(/^circle-([a-f0-9]{12})-v/)?.[1]
files.push('./games/park-map.js')
files.push('./lesson-practice.js','./lesson-practice.css','./lesson-cards.js','./lesson-boards.js','./lesson-adventures.js')
files.push('./game-guide.js','./game-guide.css','./lesson-content.js','./lesson-visuals.js','./game-lesson.js','./game-lesson.css','./play-layout.js','./play-layout.css')
files.push(
 './lessons/backgammon.gif',
 './lessons/backgammon.webp',
 './lessons/beacon.webp',
 './lessons/cards.webp',
 './lessons/council.webp',
 './lessons/draughts.gif',
 './lessons/draughts.webp',
 './lessons/durak.gif',
 './lessons/durak.webp',
 './lessons/en-backgammon.gif',
 './lessons/en-backgammon.webp',
 './lessons/en-beacon.webp',
 './lessons/en-cards.webp',
 './lessons/en-council.webp',
 './lessons/en-draughts.gif',
 './lessons/en-draughts.webp',
 './lessons/en-durak.gif',
 './lessons/en-durak.webp',
 './lessons/en-eights.webp',
 './lessons/en-lighthouse-islands.webp',
 './lessons/en-mafia.webp',
 './lessons/en-market.webp',
 './lessons/en-marriage.webp',
 './lessons/en-match.webp',
 './lessons/en-night-train.webp',
 './lessons/en-observatory.webp',
 './lessons/en-ochko.webp',
 './lessons/en-pier-clock.webp',
 './lessons/en-poker.webp',
 './lessons/en-rpg.webp',
 './lessons/en-seven-minutes.webp',
 './lessons/en-spire.webp',
 './lessons/en-story.webp',
 './lessons/en-thousand-declare.gif',
 './lessons/en-thousand.webp',
 './lessons/en-town.webp',
 './lessons/en-vault.webp',
 './lessons/en-war.webp',
 './lessons/en-whale.webp',
 './lessons/eights.webp',
 './lessons/lighthouse-islands.webp',
 './lessons/mafia.webp',
 './lessons/market.webp',
 './lessons/marriage.webp',
 './lessons/match.webp',
 './lessons/night-train.webp',
 './lessons/observatory.webp',
 './lessons/ochko.webp',
 './lessons/pier-clock.webp',
 './lessons/poker.webp',
 './lessons/rpg.webp',
 './lessons/seven-minutes.webp',
 './lessons/spire.webp',
 './lessons/story.webp',
 './lessons/thousand-declare.gif',
 './lessons/thousand-declare.webp',
 './lessons/thousand-pass.gif',
 './lessons/thousand-pass.webp',
 './lessons/thousand-trick.gif',
 './lessons/thousand-trick.webp',
 './lessons/thousand.webp',
 './lessons/town.webp',
 './lessons/vault.webp',
 './lessons/war.webp',
 './lessons/whale.webp'
)
const precache=files.map(file=>{
 const url=new URL(file,self.location.href)
 if(revision&&/\.(js|css|html)$|\/$/.test(url.pathname))url.searchParams.set('build',revision)
 return new Request(url,{cache:'reload'})
})
self.addEventListener('install',e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(precache)).then(()=>self.skipWaiting())))
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('circle-')&&k!==cache).map(k=>caches.delete(k)))).then(()=>self.clients.claim())))
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url)
 if(u.origin!==location.origin||e.request.method!=='GET'||u.pathname.startsWith('/api/')||u.pathname===location.pathname)return
 // Revalidate the page on each visit. An explicit update check must never
 // get an old worker script from the offline cache.
 const opts=e.request.mode==='navigate'?{cache:'no-cache'}:{}
 e.respondWith(fetch(e.request,opts).catch(()=>caches.match(e.request,{cacheName:cache,ignoreSearch:true})))
})
