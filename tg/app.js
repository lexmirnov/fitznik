'use strict'
const $=id=>document.getElementById(id)
const canvas=$('screen'),ctx=canvas.getContext('2d',{alpha:false})
let pics={},hd=true
const mouse=matchMedia('(hover:hover) and (pointer:fine)')
function desktop(){
 const platform=tg?.platform
 if(['tdesktop','macos','unigram'].includes(platform))return true
 if(['android','android_x','ios'].includes(platform))return false
 return mouse.matches
}
function layout(){
 const pc=desktop()&&mode==='play'
 $('stage').classList.toggle('pc-home',desktop()&&mode==='home')
 $('stage').classList.toggle('desktop',pc)
 if(pc)$('wide').before($('undo'))
 else $('tools').prepend($('undo'))
 const density=hd?4:1
 document.body.classList.toggle('hd',hd)
 canvas.width=(pc?640:512)*density
 canvas.height=480*density
 ctx.scale(density,density)
 ctx.imageSmoothingEnabled=false
 if(!pc)ctx.translate(-128,0)
 if(loaded)field()
}
mouse.addEventListener('change',()=>{clearInput();layout()})
const historyMoves=[]
let progress=Array(63).fill(0),idx=0,speed=0,sound=true,music=true,vibration=true,undoEnabled=false,extraKeys=true
let g,now=0,elapsed=0,deathAt=0,finishedAt=0,frameTime=0,autoplay=false,mode='home',modal='',loaded=false,loadId=0
let tg,active=true,toastTimer,typed='',returnPage=''
const logError=e=>console.warn(e)
function toast(text){
 $('note').textContent=text;$('note').hidden=false
 clearTimeout(toastTimer);toastTimer=setTimeout(()=>$('note').hidden=true,2400)
}
const saves=createProgress(window.Telegram?.WebApp,applySync)
progress=saves.data.progress.slice()
idx=saves.data.idx
;({hd=true,speed=0,sound=true,music=true,vibration=true,undoEnabled=false,extraKeys=true}=saves.settings)
function save(){
 saves.preferences({hd,speed,sound,music,restoreAudio,vibration,undoEnabled,extraKeys})
 if(!saves.localOK)toast('На устройстве не удалось сохранить настройки')
}
let waitingForInput=false,lastBoard='',attemptStamp=0,attemptReset=0
function remember(reset=false,position){
 saves.record(idx,progress,reset,position,!reset&&!!g.done&&!autoplay)
 attemptStamp=saves.data.updated
 if(!saves.localOK)toast('Локальное сохранение недоступно')
}
function keyHints(){
 $('moveHint').textContent=extraKeys?'Стрелки / WASD · ход':'Стрелки · ход'
 $('begin').setAttribute('aria-keyshortcuts',extraKeys?'Enter Space':'Enter')
}
keyHints()
function resumeButton(){
 $('cleared').textContent='Пройдено '+progress.filter(Boolean).length+' из '+progress.length
 const {idx,updated,reset}=saves.data
 $('begin').disabled=!saves.ready
 $('begin').querySelector('span').textContent=!saves.ready?'Синхронизация…':
  idx||progress.some(Boolean)||updated>reset?'Продолжить':'Играть'
}
function applySync(data){
 progress=data.progress.slice()
 updateUndo()
 resumeButton()
 if(mode==='play'&&!autoplay&&attemptReset!==data.reset&&modal!=='resetElsewhere'){
  panel('resetElsewhere','Прогресс сброшен')
  line('На другом устройстве сбросили прогресс. Эта попытка больше не сохраняется.')
  add('В меню',home,true)
 }
 if(mode==='home'&&!modal&&idx!==data.idx)prepare(data.idx,false)
 if(modal==='pick'){
  for(const el of $('body').querySelectorAll('[data-level]'))mark(el,Number(el.dataset.level)-1)
 }
}
function resumeSync(){if(tg&&active&&!document.hidden)saves.sync()}
const period=()=>[460,350,270,205,170,135,105][speed+3]
let restoreAudio=saves.settings.restoreAudio||'both'
let bgm,track,ac,mainGain
const buffers=new Map()
function unlock(){
 if(!ac&&window.AudioContext){
  ac=new AudioContext();mainGain=ac.createGain();mainGain.gain.value=sound?.62:0;mainGain.connect(ac.destination)
 }
 if(ac?.state==='suspended'&&!document.hidden)ac.resume().catch(logError)
}
function fx(name){
 if(!ac||!sound||!active||document.hidden)return
 const k=name.toLowerCase(),ext=['collectgem','openingdoor','menuselect'].includes(k)?'.wav':'.mp3'
 if(!buffers.has(k)){
  buffers.set(k,fetch('art/'+k+ext).then(r=>{if(!r.ok)throw Error(k+' '+r.status);return r.arrayBuffer()}).then(b=>ac.decodeAudioData(b)))
 }
 buffers.get(k).then(buffer=>{
  if(!sound||document.hidden||!active)return
  const src=ac.createBufferSource();src.buffer=buffer;src.connect(mainGain);src.start()
 }).catch(e=>{buffers.delete(k);logError(e)})
}
function soundtrack(){
 if(!music||mode!=='play'||!active||document.hidden||modal){bgm?.pause();return}
 const file=(g.l.Music||'Dawning2.xm').toLowerCase().replace('.xm','.mp3')
 if(file!==track){
  if(bgm){bgm.pause();bgm.removeAttribute('src');bgm.load()}
  track=file;bgm=new Audio('art/'+file);bgm.volume=.28;bgm.loop=true
 }
 if(bgm.paused)bgm.play().catch(e=>{if(e.name!=='AbortError')logError(e)})
}
function haptic(){
 if(vibration&&tg?.isVersionAtLeast('6.1'))tg.HapticFeedback.impactOccurred('light')
}
function headerIcon(id,icon,label){
 $(id).querySelector('use').setAttribute('href','#'+icon)
 $(id).setAttribute('aria-label',label);$(id).title=label
}
function fullState(){
 let on=tg?.isFullscreen||document.fullscreenElement
 headerIcon('wide',on?'shrink':'expand',on?'В окно':'Полный экран')
}
async function fullscreen(){
 if(tg?.isVersionAtLeast('8.0')){
  if(tg.isFullscreen)tg.exitFullscreen();else tg.requestFullscreen()
 }else if(document.fullscreenElement)await document.exitFullscreen()
 else if(document.fullscreenEnabled){
  try{await document.documentElement.requestFullscreen()}catch(e){logError(e);toast('Полный экран недоступен')}
 }else if(tg){tg.expand();toast('Окно развёрнуто на всю высоту')}
 else toast('Полный экран недоступен в этом браузере')
}
function safeArea(){
 const safe=tg.safeAreaInset,content=tg.contentSafeAreaInset
 for(const side of ['top','right','bottom','left']){
  $('safe').style.setProperty('--'+side,((safe?.[side]||0)+(content?.[side]||0))+'px')
 }
 // Only Android's confirmed fullscreen has the two corner controls.
 const android=tg.platform==='android'||tg.platform==='android_x'
 $('safe').classList.toggle('android-full',android&&!!tg.isFullscreen)
 $('safe').style.setProperty('--telegram-top',(content?.top||0)+'px')
 const h=tg.viewportStableHeight
 document.body.style.height=h>0?Math.min(h,innerHeight)+'px':''
}
function syncButtons(){
 if(!tg)return
 if(tg.isVersionAtLeast('6.1')){
  if(mode==='play'||modal)tg.BackButton.show();else tg.BackButton.hide()
 }
 if(tg.isVersionAtLeast('7.7')){
  if(mode==='play'&&!modal)tg.disableVerticalSwipes();else tg.enableVerticalSwipes()
 }
}
function suspend(){
 saves.flush()
 clearInput()
 if(mode==='play'&&loaded&&!modal&&!arrival&&!g.dead&&!g.done)dialog('pause')
 soundtrack()
 if(ac?.state==='running')ac.suspend().catch(logError)
}
function telegram(){
 const app=window.Telegram?.WebApp
 if(tg||!app||app.platform==='unknown')return
 tg=app
 layout()
 tg.onEvent('viewportChanged',safeArea)
 if(tg.isVersionAtLeast('6.1')){
  tg.BackButton.onClick(back)
  tg.setBackgroundColor('#191511')
  if(tg.isVersionAtLeast('6.9'))tg.setHeaderColor('#191511')
 }
 if(tg.isVersionAtLeast('8.0')){
  tg.onEvent('safeAreaChanged',safeArea)
  tg.onEvent('contentSafeAreaChanged',safeArea)
  tg.onEvent('fullscreenChanged',()=>{safeArea();fullState()})
  tg.onEvent('fullscreenFailed',()=>{
   safeArea();fullState()
   if(!tg.isFullscreen){tg.expand();toast('Полный экран недоступен')}
  })
  tg.onEvent('deactivated',()=>{active=false;suspend()})
  tg.onEvent('activated',()=>{active=true;frameTime=performance.now();safeArea();soundtrack();resumeSync()})
  tg.setBottomBarColor('#191511')
 }
 tg.expand();safeArea();syncButtons();fullState();tg.ready()
 // Ask once per launch. Rotation resizes the board and respects a manual exit.
 if(['android','android_x','ios'].includes(tg.platform)&&tg.isVersionAtLeast('8.0')&&!tg.isFullscreen){
  tg.requestFullscreen()
 }
 resumeSync()
}
function updateUndo(){
 const el=$('undo')
 el.hidden=!undoEnabled||mode!=='play'||autoplay
 if(el.hidden)return
 const price=saves.cost(false)
 el.querySelector('span').textContent=price+' ★'
 el.disabled=!historyMoves.length||!!g.done||!!g.dead
 el.title='Отмена хода · '+price+' ★ · в запасе '+saves.balance()+' ★'
 el.setAttribute('aria-label',el.title)
}
function askUndo(){
 if(!undoEnabled||!historyMoves.length||autoplay||g.done||mode!=='play')return
 const dead=!!g.dead,price=saves.cost(dead),balance=saves.balance()
 panel('undo',dead?'Отменить гибель?':'Отменить ход?')
 line('В запасе '+balance+' ★. Стоимость отмены — '+price+' ★.')
 if(balance>=price){
  line('Следующая отмена — '+price*2+' ★. После прохождения уровня цена вернётся к 1 ★.')
  add('Отменить ход за '+price+' ★',async()=>{
   panel('pay','Проверяем баланс…')
   const position=historyMoves.at(-1)
   const error=await saves.purchase(position,dead,price,attemptStamp)
   if(modal!=='pay')return
   if(error){
    if(dead)dialog('dead')
    else dialog('pause')
    toast(error);return
   }
   historyMoves.pop()
   attemptStamp=saves.data.updated
   g=restorePosition(levels[idx],position)
   lastBoard=JSON.stringify([position.rows,position.pack])
   elapsed=0;waitingForInput=true
   counter();updateUndo();dismiss()
   if(!active||document.hidden)suspend()
   toast('Ход отменён. Осталось '+saves.balance()+' ★')
  })
 }else line('Не хватает '+(price-balance)+' ★. Собери все самоцветы на уровне без звезды.')
 add('Назад',back,true)
}
function counter(){
 const k=g.keys+'/'+g.nk,j=g.gems+'/'+g.ng,b=''+g.pack.length
 if($('keys').textContent!==k)$('keys').textContent=k
 if($('gems').textContent!==j)$('gems').textContent=j
 if($('stock').textContent!==b)$('stock').textContent=b
 $('drop').disabled=!g.pack.length||autoplay
}
async function imageReady(name,tint){
 const path=/^(hero|portrait)\d$/.test(name)?'hd/'+name+'.webp':hd?'hd/'+(name==='waterbw.jpg'?'water-'+tint:name.slice(0,-4))+'.webp':'art/'+name
 const img=new Image()
 img.src=path
 await img.decode()
 return [name,img]
}
const core=['hero1','hero2','hero3','portrait0','portrait1','portrait2','portrait3','basegfx.png','basictiles.png','basicoverlay.png','spinningthings.png','exits.png','wulfstanding.png','wulfwalking.png','wulfdying.png','explosion1.jpg']
function prepare(i,playing,auto=false,position){
 finishReveal();pendingInfo=null
 clearInput()
 loaded=false;idx=i;mode=playing?'play':'home';autoplay=auto;elapsed=0;typed=''
 historyMoves.length=0
 waitingForInput=!!position
 lastBoard=position?JSON.stringify([position.rows,position.pack]):''
 attemptReset=saves.data.reset
 attemptStamp=saves.data.updated
 g=position?restorePosition(levels[idx],position):game(levels[idx])
 layout()
 const title=g.l.Title,num=(idx>=54?'Бонус '+(idx-53):'Уровень '+(idx+1))
 $('stage').dataset.mode=mode
 headerIcon('left',playing?'pause':'gear',playing?'Пауза':'Настройки')
 $('homeNumber').textContent=num;$('homeName').textContent=title
 $('number').textContent=auto?'Решение · '+num:num
 $('title').textContent=title
 resumeButton()
 $('restart').disabled=auto
 updateUndo()
 dismiss()
 counter()
 if(playing&&!auto&&!position)remember()
 loadGraphics(!!position)
}
function loadGraphics(restored=false){
 const ticket=++loadId,playing=mode==='play'
 loaded=false
 $('loading').textContent='Загрузка…'
 $('loading').hidden=false
 const need=[...core,g.l.Background.toLowerCase()]
 if(playing)need.push('sidepanel.jpg')
 const types=new Set(g.units.map(u=>u.k))
 if(types.has('Water'))need.push('waterbw.jpg','watertemplates.jpg')
 if(types.has('Spider'))need.push('spider.png')
 if(types.has('Snake'))need.push('snake1.png')
 const tint=g.units.find(u=>u.k==='Water')?.Tint||g.l.WaterTint||'806040'
 Promise.all(need.map(name=>imageReady(name,tint))).then(entries=>{
  if(ticket!==loadId)return
  pics=Object.fromEntries(entries)
  makeWater();frameTime=performance.now();now=frameTime
  loaded=true;field();$('loading').hidden=true
  if(playing&&!autoplay&&owner?.remind&&!preview&&!modal)remindPersonal()
  else if(restored)toast('Позиция восстановлена. Нажми стрелку для продолжения')
  if(playing&&(document.hidden||!active))suspend()
 }).catch(e=>{
  logError(e)
  if(ticket!==loadId)return
  $('loading').textContent='Не удалось загрузить поле'
  panel('load','Загрузка прервана')
  add('Повторить',()=>{dismiss();loadGraphics(restored)},true)
  add('К уровням',()=>dialog('pick'))
 })
}
const seen=new Set()
function tick(){
 const cmd=autoplay?g.l.s[g.tick]:(moves[queue.shift()||held.at(-1)]||0)+Number(bomb)
 bomb=false
 if(cmd===undefined){dialog('pause');toast('Запись завершена');return}
 const before=undoEnabled&&!autoplay&&cmd?capturePosition(g):null
 step(g,cmd);counter()
 checkPersonalGem()
 if(before&&(g.p.i!==g.p.prev||g.events.includes('DropBomb'))){
  historyMoves.push(before)
  if(historyMoves.length>6)historyMoves.shift()
  updateUndo()
 }
 for(const name of g.events)fx(name)
 if(g.events.includes('DropBomb'))fx('CherryBombFuse')
 if(g.dead){
  if(!autoplay&&attemptStamp===saves.data.updated)remember()
  deathAt=now;elapsed=period();clearInput()
  fx(({Snake:'SnakeFire',Spider:'SpiderAttack',CherryBomb:'PlayerDying'})[g.dead.k])
 }else if(g.done){
  finishedAt=now;elapsed=period();clearInput()
  if(!autoplay&&attemptReset===saves.data.reset){
   progress[idx]=Math.max(progress[idx],g.gems===g.ng?2:1)
   remember()
   if(vibration&&tg?.isVersionAtLeast('6.1'))tg.HapticFeedback.notificationOccurred('success')
  }
 }else if(!autoplay&&attemptReset===saves.data.reset&&(cmd||lastBoard&&attemptStamp===saves.data.updated)){
  // An idle enemy must not reclaim a newer save from another device.
  const position=capturePosition(g)
  const board=JSON.stringify([position.rows,position.pack])
  if(cmd||board!==lastBoard){
   lastBoard=board
   remember(false,position)
  }
 }
 if(!g.dead&&!g.done&&g.info){
  const u=g.info;g.info=null
  if(!autoplay&&(u.PopupOnce!=='True'||!seen.has(u.ImageName))){seen.add(u.ImageName)
   if(arrival)pendingInfo=u.ImageName
   else dialog('info',u.ImageName)}
 }
}
let lastRender=-100
function animate(t){
 pollController(t)
 const dt=Math.max(0,t-frameTime);frameTime=t;if(!arrival)now=t
 if(loaded&&!modal&&active&&!document.hidden){
  if(arrival){
   if(!arrival.settled){
    const age=t-arrival.at
    field()
    if(age<1900)flare(age)
    else arrival.settled=true
   }
   requestAnimationFrame(animate)
   return
  }
  if(pendingInfo){
   dialog('info',pendingInfo)
   pendingInfo=null
  }else if(mode==='play'){
   if(!g.dead&&!g.done&&!waitingForInput){
    elapsed+=dt
    while(elapsed>=period()&&!arrival&&!modal&&!g.dead&&!g.done){elapsed-=period();tick()}
   }else if(g.dead&&now-deathAt>970)dialog('dead')
   else if(g.done&&now-finishedAt>580)dialog('done')
  }
  if(mode==='play'||t-lastRender>70){
   if(mode==='home')elapsed=period()
   ctx.fillStyle='#100c08';ctx.fillRect(128,0,512,480)
   field();lastRender=t
  }
 }
 requestAnimationFrame(animate)
}
const aliases={KeyW:'ArrowUp',KeyA:'ArrowLeft',KeyS:'ArrowDown',KeyD:'ArrowRight'}
const keysDown=new Map()
const moves={ArrowUp:4,ArrowDown:6,ArrowLeft:8,ArrowRight:10}
let held=[],queue=[],bomb=false,padFinger=null,padKey=null
function clearInput(){
 if(controllerIndex!==null&&(stickDirection||previousButtons))neutralRequired=true
 stickDirection=null
 keysDown.clear()
 held=[];queue=[];bomb=false;padFinger=null;padKey=null
 document.querySelectorAll('.down').forEach(e=>e.classList.remove('down'))
}
function available(){return mode==='play'&&loaded&&!modal&&!autoplay&&!g.dead&&!g.done&&active}
function press(k){
 if(!available()||held.includes(k))return
 waitingForInput=false
 held.push(k)
 if(queue.length<3)queue.push(k)
 document.querySelector('[data-dir="'+k+'"]').classList.add('down')
}
function release(k){
 held=held.filter(m=>m!==k)
 document.querySelector('[data-dir="'+k+'"]').classList.remove('down')
}
function steer(e){
 if(e.pointerId!==padFinger)return
 const r=$('pad').getBoundingClientRect()
 const a=(e.clientX-r.left)/r.width-.5,b=(e.clientY-r.top)/r.height-.5
 const d=Math.max(Math.abs(a),Math.abs(b))
 const k=d>.56||d<.14?null:Math.abs(a)>Math.abs(b)?a<0?'ArrowLeft':'ArrowRight':b<0?'ArrowUp':'ArrowDown'
 if(k===padKey)return
 if(padKey&&![...keysDown.values()].includes(padKey))release(padKey)
 padKey=k
 if(k){press(k);haptic()}
}
$('pad').onpointerdown=e=>{
 if(!available()||padFinger!==null)return
 e.preventDefault();padFinger=e.pointerId;$('pad').setPointerCapture(e.pointerId);steer(e)
}
$('pad').onpointermove=steer
$('pad').onpointerup=$('pad').onpointercancel=$('pad').onlostpointercapture=e=>{
 if(e.pointerId!==padFinger)return
 if(padKey&&![...keysDown.values()].includes(padKey))release(padKey)
 padFinger=padKey=null
}
function drop(){
 if(available()&&g.pack.length){waitingForInput=false;bomb=true;haptic()}
}
$('drop').onpointerdown=e=>{e.preventDefault();$('drop').setPointerCapture(e.pointerId);$('drop').classList.add('down');drop()}
$('drop').onpointerup=$('drop').onpointercancel=$('drop').onlostpointercapture=()=>$('drop').classList.remove('down')
$('drop').onclick=e=>{if(e.detail===0)drop()}
for(const el of document.querySelectorAll('[data-dir]'))el.onclick=e=>{if(e.detail===0){press(el.dataset.dir);release(el.dataset.dir)}}
const tips={
 'Popup_RestartReminder.jpg':['Лёгкий старт','Собери ключи и доберись до двери. Если застрянешь, нажми «Заново».'],
 'Popup_SpiderTrapped.jpg':['Вот это да!','Паук попал в ловушку и взорвался. От соседних камней тоже ничего не осталось.'],
 'Popup_StuckYet.jpg':['Застрял?','В меню паузы можно посмотреть решение. Попробуй сначала найти путь сам!'],
 'Popup_Bomb.jpg':['Вот и бомба!','Кнопка справа поджигает фитиль и оставляет бомбу под ногами. Сразу отойди в сторону!'],
 'Popup_BombSpiral.jpg':['Куда идём?','Если с умом расставить бомбы, отсюда можно выбраться за несколько секунд.'],
 'Popup_ExitBlocked.jpg':['Выход завален','Путь к двери преграждают камни. Похоже, без взрыва здесь не обойтись.'],
 'Popup_SaveYourBombs.jpg':['Береги бомбы','Тщательно обдумай первый ход. От него зависит, хватит ли тебе бомб.']
}
function panel(key,title){
 finishReveal()
 saves.flush()
 clearInput();modal=key;$('overlay').hidden=false;$('stage').inert=true
 $('heading').textContent=title;$('body').replaceChildren();$('body').scrollTop=0
 $('close').hidden=key==='load'||key==='pay'
 syncButtons();soundtrack();focusMenu()
}
function dismiss(){
 clearInput();modal='';$('overlay').hidden=true;$('stage').inert=false
 frameTime=performance.now();syncButtons();soundtrack();focusMenu()
}
function add(label,fn,primary=false){
 let el=document.createElement('button');el.textContent=label
 if(primary)el.className='gold'
 el.onclick=fn;$('body').append(el)
 return el
}
function line(text,type='p'){
 const p=document.createElement(type);p.textContent=text;$('body').append(p)
}
function picture(name,alt){
 const im=new Image();im.src='art/'+name;im.alt=alt;$('body').append(im)
}
function openLevel(i){fx('MenuSelect');prepare(i,true)}
function continueGame(){
 fx('MenuSelect')
 prepare(saves.data.idx,true,false,saves.data.position)
}
function retry(){prepare(idx,true)}
function home(){homeChoice='begin';prepare(saves.data.idx,false);resumeSync()}
function mark(el,i){
 const n=i>=54?'Бонус '+(i-53):'Уровень '+(i+1)
 el.dataset.result=progress[i]
 el.setAttribute('aria-label',n+' · '+levels[i].Title+['',', пройден',', все самоцветы'][progress[i]])
 el.classList.toggle('current',i===(mode==='play'?idx:saves.data.idx))
}
function selectLevel(){
 panel('pick','Уровни')
 for(const [a,b] of [[0,54],[54,63]]){
  if(a===54)line('Бонусные уровни','h2')
  const grid=document.createElement('div');grid.className='grid';$('body').append(grid)
  for(let i=a;i<b;i++){
   let el=document.createElement('button')
   el.textContent=i-a+1;el.dataset.level=i+1;mark(el,i)
   el.onclick=()=>openLevel(i);grid.append(el)
  }
 }
 line('✓ Пройдено     ★ Все самоцветы','h2')
 $('body').querySelector('.current').scrollIntoView({block:'nearest'})
}
function showAudio(){
 const on=sound||music
 headerIcon('soundQuick',on?'audible':'muted',on?'Выключить весь звук':'Включить звук')
 $('soundQuick').setAttribute('aria-pressed',String(on))
 if(modal==='options'){
  for(const [id,title,enabled] of [['soundSetting','Звуки',sound],['musicSetting','Музыка',music]]){
   $(id).textContent=title+' · '+(enabled?'вкл':'выкл')
   $(id).setAttribute('aria-pressed',String(enabled))
  }
 }
}
function setAudio(effects,background){
 const feedback=effects&&!sound
 sound=effects
 music=background
 if(mainGain)mainGain.gain.value=sound?.62:0
 showAudio()
 soundtrack()
 if(feedback)fx('MenuSelect')
 save()
}
showAudio()
$('soundQuick').onclick=()=>{
 if(sound||music){
  restoreAudio=sound&&music?'both':sound?'sound':'music'
  setAudio(false,false)
 }else setAudio(restoreAudio!=='music',restoreAudio!=='sound')
}
function options(){
 panel('options','Настройки')
 if(saves.enabled)add(saves.status,()=>saves.sync()).id='cloudStatus'
 else if(tg)line('Прогресс сохраняется только на этом устройстве.')
 function option(name,get,flip){
  const btn=add('',()=>{flip();save();display()})
  function display(){btn.textContent=name+' · '+(get()?'вкл':'выкл');btn.setAttribute('aria-pressed',String(get()))}
  display()
  return btn
 }
 option('Отмена ходов',()=>undoEnabled,()=>{undoEnabled=!undoEnabled;updateUndo()})
 line('В запасе '+saves.balance()+' ★. Отмена — '+saves.cost(false)+' ★. Каждая звезда за уровень начисляется один раз.')
 if(desktop())option('WASD и пробел',()=>extraKeys,()=>{extraKeys=!extraKeys;keyHints()})
 skinOption()
 const graphics=add('',()=>{
  hd=!hd
  save()
  graphicsLabel()
  loaded=false
  layout()
  loadGraphics()
 })
 function graphicsLabel(){
  graphics.textContent='Графика · '+(hd?'HD ×4':'Оригинал')
  graphics.setAttribute('aria-pressed',String(hd))
 }
 graphicsLabel()
 add('',()=>setAudio(!sound,music)).id='soundSetting'
 add('',()=>setAudio(sound,!music)).id='musicSetting'
 showAudio()
 if(tg?.isVersionAtLeast('6.1'))option('Вибрация',()=>vibration,()=>{vibration=!vibration;haptic()})
 const row=document.createElement('div');row.className='speed'
 const less=document.createElement('button'),more=document.createElement('button'),label=document.createElement('b')
 less.textContent='−';more.textContent='+'
 less.setAttribute('aria-label','Медленнее');more.setAttribute('aria-label','Быстрее')
 const adjust=n=>{
  speed+=n;less.disabled=speed===-3;more.disabled=speed===3
  label.textContent='Скорость '+(speed>0?'+':'')+speed
  if(n)save()
 }
 less.onclick=()=>adjust(-1);more.onclick=()=>adjust(1);adjust(0)
 row.append(less,label,more);$('body').append(row)
 add('Правила',()=>{returnPage='options';dialog('rules')})
 add('Авторы',()=>dialog('credits'))
 if(mode==='home')add('Стереть прогресс',()=>dialog('clear'))
}
function dialog(key,value){
 switch(key){
  case 'pick':selectLevel();break
  case 'options':options();break
  case 'credits':panel(key,'Авторы');picture('credits.jpg','Screaming Duck Software и Dexterity Software. Нил Грэм и команда Fitznik.');break
  case 'rules':
   panel(key,'Как играть')
   line('Помоги Фитцу собрать все ключи и дойти до выхода. Если заберёшь и все самоцветы, получишь звезду.')
   line('Движение','h2')
   line('Нажми стрелку для одного шага. Удерживай её для движения. На сенсорном экране веди палец по крестовине, чтобы повернуть.')
   line('Камни и вода','h2')
   line('Толкай камни по одному. Камень в воде становится опорой. Через завал можно пройти, но сначала расчисти его, если хочешь протолкнуть камень.')
   line('Змеи и пауки','h2')
   line('Змея видит вправо и влево. Прячься за преградами. Пауки бегают вдоль стен. Запертый паук взрывается и разрушает соседние камни.')
   line('Бомбы','h2')
   line('Можно нести до трёх бомб. Нажми пробел или круглую кнопку на экране телефона и отойди минимум на две клетки.')
   line('Отмена ходов','h2')
   line('Включи отмену в настройках. Кнопка со стрелкой назад или Z возвращает позицию перед шагом или установкой бомбы. Доступны ходы текущей попытки на этом устройстве. После загрузки сохранения история начинается заново.')
   line('Цена растёт вдвое от 1 ★. После гибели отмена стоит минимум 8 ★. Только прохождение уровня сбрасывает цену. Звёзды на карте остаются. В Telegram для списания нужна связь.')
   line('Геймпад','h2')
   line('Крестовина или левый стик — движение и меню. A — выбор или бомба, B — назад, Start — пауза. X — отмена хода, Y — перезапуск с подтверждением.')
   line('На клавиатуре','h2')
   line('Стрелки выбирают пункт меню, Enter подтверждает, Esc возвращает назад.')
   if(desktop())line('В настройках можно включить WASD для движения и пробел вместо Enter в меню. Клавиши работают и при русской раскладке.')
   line('Стрелки для движения, пробел для бомбы, R для повтора, Esc для паузы, M для звуков, F для полного экрана. В паузе доступны настройки и показ решения.')
   add('Понятно',back,true);break
  case 'pause':
   panel(key,autoplay?'Показ решения':'Пауза')
   line($('homeNumber').textContent+' · '+g.l.Title)
   add('Продолжить',dismiss,true)
   add(autoplay?'Играть самому':'Начать сначала',retry)
   if(!autoplay)add('Показать решение',()=>dialog('demo'))
   add('К уровням',selectLevel)
   add('Настройки',options)
   add('В меню',home);break
  case 'demo':
   panel(key,'Показать решение?');line('Сохранённую попытку можно продолжить из меню. Показ решения не засчитывается как победа.')
   add('Смотреть',()=>prepare(idx,true,true),true);add('Отмена',back);break
  case 'restart':
   panel(key,'Начать сначала?');line(g.l.Title)
   add('Заново',retry,true);add('Продолжить',dismiss);break
  case 'clear':
   panel(key,'Стереть прогресс?');line(saves.enabled?'Прогресс этого аккаунта будет стёрт на всех устройствах после синхронизации с Telegram. Настройки сохранятся.':'Все отметки о пройденных уровнях в этой версии на устройстве исчезнут.')
   add('Отмена',back,true)
   add('Стереть',()=>{progress.fill(0);idx=0;remember(true);home()});break
  case 'dead':{
   panel(key,'Фитц погиб')
   const messages={Snake:['Змея заметила тебя.','Берегись огня змеи!','Спрячься за камнем.'],Spider:['Паук тебя догнал.','Не подходи к пауку!','Попробуй запереть паука.'],CherryBomb:['Слишком близко к взрыву!','Фитиль оказался коротким.','Стой подальше от бомбы!']}
   const items=messages[g.dead.k]
   line(items[Math.floor(Math.random()*items.length)])
   if(undoEnabled&&historyMoves.length&&!autoplay)add('Отменить гибель · '+saves.cost(true)+' ★',askUndo)
   add('Заново',retry,true);add('К уровням',selectLevel);add('В меню',home);break
  }
  case 'done':
   panel(key,autoplay?'Решение показано':progress.every(Boolean)?'Игра пройдена!':g.gems===g.ng?'Отлично!':'Уровень пройден')
   line(g.gems===g.ng?'Все самоцветы собраны!':'Собрано самоцветов — '+g.gems+' из '+g.ng+'. Можно попробовать ещё раз.')
   if(autoplay)add('Играть самому',retry,true)
   else{
    if(idx<62)add('Следующий уровень',()=>openLevel(idx+1),true)
    add('Ещё раз',retry,idx===62)
   }
   add('К уровням',selectLevel);add('В меню',home);break
  case 'info':
   if(value==='justin4m.jpg'){panel(key,'Карта лабиринта');picture('justin4m.jpg','Путь к выходу')}
   else{let [title,desc]=tips[value];panel(key,title);line(desc)}
   add('Продолжить',dismiss,true);break
 }
}
function back(){
 if(arrival){finishReveal();return}
 if(modal==='personal'){choosePersonal(false);dismiss();return}
 if(modal==='pay')return
 if(modal==='undo'&&g.dead){dialog('dead');return}
 if(!modal){if(mode==='play'&&!g.dead&&!g.done)dialog('pause');return}
 if(modal==='load'||modal==='resetElsewhere'){home();return}
 if(modal==='credits'||modal==='clear'||modal==='rules'&&returnPage==='options'){options();return}
 if(modal==='done'||modal==='dead'){home();return}
 if(mode==='play'&&['options','pick','demo'].includes(modal)){
  if(g.dead||g.done)dialog(g.dead?'dead':'done')
  else dialog('pause')
  return
 }
 if(mode==='home'&&idx!==saves.data.idx)prepare(saves.data.idx,false)
 else dismiss()
}
$('left').onclick=()=>{if(mode==='home')options();else back()}
$('panelMenu').onclick=back
$('wide').onclick=fullscreen
$('begin').onclick=continueGame
$('levels').onclick=selectLevel
$('rules').onclick=()=>{returnPage='';dialog('rules')}
$('undo').onclick=askUndo
$('restart').onclick=()=>{if(available())dialog('restart')}
$('close').onclick=back
document.addEventListener('pointerdown',unlock)
document.addEventListener('fullscreenchange',fullState)
$('resumeHero').onclick=finishReveal
window.addEventListener('keydown',e=>{
 if(costumeKey(e))return
 if(arrival){
  if(['Control','Shift','Alt','Meta'].includes(e.key))return
  e.preventDefault()
  if(!e.repeat)finishReveal()
  return
 }
 if(e.ctrlKey||e.altKey||e.metaKey)return
 const k=e.code
 const direction=moves[k]?k:extraKeys&&aliases[k]
 const menu=modal||mode==='home'
 if(menu&&direction){
  e.preventDefault()
  if(!e.repeat||keysDown.has(k))navigate(direction)
  keysDown.set(k,direction);return
 }
 if(e.repeat){
  if(k==='Enter'||k==='Space')e.preventDefault()
  return
 }
 if(k==='KeyM'){
  e.preventDefault()
  unlock()
  $('soundQuick').click()
  return
 }
 const confirm=k==='Enter'||(extraKeys&&k==='Space')
 if(k==='Escape'){navigating=true;e.preventDefault();back();return}
 if(menu&&confirm){
  e.preventDefault()
  if(document.activeElement===$('close'))back()
  else chooseMenu()
  return
 }
 if(modal==='personal')return
 if(k==='KeyZ'&&(!modal||modal==='dead')){askUndo();return}
 if(k==='KeyR'&&mode==='play'&&(!modal||modal==='dead')){retry();return}
 if(modal)return
 if(k==='KeyF'){fullscreen();return}
 if(mode!=='play')return
 unlock()
 if(k.startsWith('Key')){
  typed=(typed+k.slice(3)).slice(-7)
  if(typed==='SOLVEIT'){prepare(idx,true,true);return}
 }
 if(direction&&available()){
  e.preventDefault();keysDown.set(k,direction);press(direction)
 }
 if(k==='Space'){e.preventDefault();drop()}
 if(k==='KeyP'){e.preventDefault();back()}
 if(['NumpadAdd','Equal','NumpadSubtract','Minus'].includes(k)){
  speed=Math.min(3,Math.max(-3,speed+(['Equal','NumpadAdd'].includes(k)?1:-1)))
  save();toast('Скорость '+speed)
 }
})
window.addEventListener('keyup',e=>{
 const direction=keysDown.get(e.code)
 if(!direction)return
 keysDown.delete(e.code)
 if(![...keysDown.values()].includes(direction)&&padKey!==direction)release(direction)
})
window.addEventListener('blur',clearInput)
window.addEventListener('resize',()=>{clearInput();if(tg)safeArea()})
document.addEventListener('visibilitychange',()=>{
 if(document.hidden)suspend()
 else{frameTime=performance.now();soundtrack();resumeSync()}
})
window.addEventListener('pagehide',saves.flush)
window.addEventListener('online',resumeSync)
window.addEventListener('pageshow',e=>{if(e.persisted)resumeSync()})
prepare(idx,false)
requestAnimationFrame(animate)
telegram()
if(!saves.localOK)toast('Сохранения недоступны на этом устройстве')
