'use strict'
// Each installation writes its own snapshot. Two devices can finish levels
// concurrently without replacing each other's CloudStorage keys.
function createProgress(app,changed){
 const base='fitznik.telegram.ru.1.v1'
 const user=app?.initDataUnsafe.user?.id
 const account=Number.isSafeInteger(user)&&user>0&&app.platform!=='unknown'
 const cloud=account&&app.isVersionAtLeast('6.9')&&app.CloudStorage
 const localKey=account?base+'.'+user:base
 const prefix='fitz1_v1_'
 const slotKey=/^fitz1_v1_[a-f0-9]{32}$/
 const blank=()=>({progress:Array(63).fill(0),idx:0,updated:0,reset:0})
 const time=v=>Number.isSafeInteger(v)&&v>=0
 function read(v){
  if(!Array.isArray(v?.progress)||v.progress.length!==63||!v.progress.every(n=>n===0||n===1||n===2)||
     !Number.isInteger(v.idx)||v.idx<0||v.idx>=63||!time(v.updated)||!time(v.reset)||v.updated<v.reset)
   throw Error('Некорректная запись Fitznik')
  const value={progress:v.progress,idx:v.idx,updated:v.updated,reset:v.reset}
  if(v.position){
   if(validPosition(levels[v.idx],v.position))value.position=v.position
   else console.warn('Позиция не читается. Уровень начнётся сначала.')
  }
  return value
 }
 function merge(a,b){
  if(a.reset!==b.reset)return a.reset>b.reset?a:b
  const last=a.updated>b.updated||a.updated===b.updated&&a.idx>b.idx?a:b
  return {...last,progress:a.progress.map((v,i)=>Math.max(v,b.progress[i]))}
 }
 let data=blank(),slot,settings={},localOK=true
 const diskError=e=>{localOK=false;console.warn('Локальное сохранение Fitznik',e)}
 try{
  let saved=JSON.parse(localStorage.getItem(localKey))
  // Legacy saves predate account-specific keys. Import once on this device.
  if(!saved&&account&&!localStorage.getItem(base+'.imported')){
   const old=JSON.parse(localStorage.getItem(base))
   if(old&&!old.localOnly){
    data=read({...old,updated:0,reset:0});saved=old
    localStorage.setItem(localKey,JSON.stringify({...old,...data}))
    localStorage.setItem(base+'.imported','1')
   }
  }
  if(saved){
   data=read({updated:0,reset:0,...saved})
   if(slotKey.test(saved.slot))slot=saved.slot
   settings={speed:Number.isInteger(saved.speed)&&Math.abs(saved.speed)<=3?saved.speed:0,
    sound:saved.sound!==false,music:saved.music!==false,vibration:saved.vibration!==false}
  }
 }catch(e){diskError(e)}
 if(cloud&&!slot)slot=prefix+crypto.randomUUID().replaceAll('-','')
 function persist(){
  try{
   localStorage.setItem(localKey,JSON.stringify({...data,...settings,slot,localOnly:!account}))
   localOK=true
  }catch(e){diskError(e)}
 }
 function call(method,...args){
  return new Promise((resolve,reject)=>{
   const timer=setTimeout(()=>reject(Error('Тайм-аут Telegram CloudStorage')),5000)
   cloud[method](...args,(err,value)=>{
    clearTimeout(timer)
    if(err)reject(Error('Telegram CloudStorage · '+method))
    else resolve(value)
   })
  })
 }
 let busy=false,pull=false,dirty=false,ready=!cloud,retryTimer,delay=5000
 let status=cloud?'Подключение к Telegram…':'Только на этом устройстве'
 function show(text){
  status=text
  const el=document.getElementById('cloudStatus')
  if(el)el.textContent=text
 }
 async function refresh(){
  const keys=(await call('getKeys')).filter(k=>slotKey.test(k))
  const values=keys.length?await call('getItems',keys):{}
  let remote=blank()
  for(const key of keys){
   if(values[key])remote=merge(remote,read(JSON.parse(values[key])))
  }
  // Merge against the latest local state, including moves during the request.
  data=merge(data,remote)
  dirty=JSON.stringify(data)!==JSON.stringify(remote)
  persist()
  changed(data)
 }
 async function sync(fetchCloud=true){
  if(!cloud)return
  if(fetchCloud)pull=true
  if(busy)return
  clearTimeout(retryTimer);retryTimer=null
  busy=true
  show('Синхронизация с Telegram…')
  try{
   while(pull||dirty){
    if(pull){pull=false;await refresh()}
    if(dirty){
     dirty=false
     if(!await call('setItem',slot,JSON.stringify(data)))throw Error('Telegram не подтвердил запись')
    }
   }
   delay=5000
   show('Telegram · синхронизировано')
  }catch(e){
   console.warn('Синхронизация Fitznik',e)
   pull=true
   show('Telegram · повторить синхронизацию')
   retryTimer=setTimeout(()=>{if(!document.hidden)sync()},delay)
   delay=Math.min(60000,delay*2)
  }finally{
   ready=true;busy=false
   changed(data)
  }
 }
 // Local writes follow the simulation. Coalesce successive ticks into one
 // cloud write per second and send immediately when leaving the board.
 let pending
 function flush(){
  if(!pending)return
  clearTimeout(pending);pending=null
  dirty=true
  if(!retryTimer)sync(false)
 }
 function record(idx,progress,reset=false,position){
  const updated=Math.max(Date.now(),data.updated+1)
  data={progress:progress.slice(),idx,updated,reset:reset?updated:data.reset}
  if(position)data.position=position
  persist()
  if(!cloud)return
  if(position){
   if(!pending)pending=setTimeout(flush,1000)
  }else{
   clearTimeout(pending);pending=null
   dirty=true;sync(false)
  }
 }
 return {get data(){return data},get localOK(){return localOK},get ready(){return ready},
  get status(){return status},enabled:!!cloud,settings,sync,record,flush,
  preferences(v){settings=v;persist()}}
}
