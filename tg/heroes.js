'use strict'
const identities=[
 {name:'Фитц',line:'Возвращение Фитца',color:'#ff9a42',notes:[293.66,440,587.33,880]},
 {name:'Барс',line:'Это Барс, крошка. Кто, если не мы?!',color:'#94eaff',notes:[392,587.33,784,1174.66]},
 {name:'007',line:'Я вас всех смешаю и взболтаю',color:'#ffce67',notes:[329.63,392,493.88,659.26]},
 {name:'StarGroove',line:'Моё второе имя — ОПАСНОСТЬ. И первое тоже',color:'#ffab63',notes:[261.63,392,523.25,659.26]}
]
function personalAppearance(app){
 const user=app?.initDataUnsafe?.user
 const number=new Map([['kbaydalov',1],['fiv_007',2],['vladimir_s7',3]]).get(user?.username?.toLowerCase())
 if(!number||!Number.isSafeInteger(user.id)||user.id<1||!app.platform||app.platform==='unknown')return null
 const key='fitznik.cosmetic.v1.'+user.id+'.'+number
 let saved
 try{saved=localStorage.getItem(key)}catch(e){console.warn('Чтение облика',e)}
 const always=saved==='always'
 return {number,opened:always||saved==='open'||saved==='off',always,active:always,remind:saved==='open',
  persist(){
   try{localStorage.setItem(key,this.always?'always':this.active?'open':'off')}
   catch(e){console.warn('Сохранение облика',e);toast('Не удалось сохранить облик на устройстве')}
  }}
}
const owner=personalAppearance(window.Telegram?.WebApp)
let preview=null,arrival=null,pendingInfo=null
function costume(){
 return preview??(owner?.active?owner.number:0)
}
function choosePersonal(selected){
 owner.remind=false
 owner.active=owner.always=selected
 preview=null
 owner.persist()
 field()
}
function remindPersonal(){
 const name=identities[owner.number].name
 panel('personal','Личный облик')
 const face=document.createElement('img')
 face.id='personalFace'
 face.alt=''
 face.src=pics['portrait'+owner.number].src
 $('body').append(face)
 line('Сейчас ты играешь за Фитца. Свой облик «'+name+'» всегда можно выбрать в настройках.')
 add('Выбрать сейчас',()=>{
  choosePersonal(true)
  dismiss()
  reveal(owner.number)
 },true)
 add('Отмена',back)
}
function skinOption(){
 if(!owner?.opened)return
 const btn=add('',()=>{
  choosePersonal(!owner.always)
  show()
 })
 function show(){
  btn.textContent='Оставить свой скин навсегда · '+(owner.always?'вкл':'выкл')
  btn.setAttribute('aria-pressed',String(owner.always))
 }
 show()
}
function checkPersonalGem(){
 if(!owner||owner.opened||mode!=='play'||autoplay||!g.events.includes('CollectGem'))return
 owner.active=true
 owner.opened=true
 owner.persist()
 preview=null
 reveal(owner.number)
}
function costumeKey(e){
 if(e.code!=='KeyK'||!e.ctrlKey||!e.shiftKey||e.altKey||e.metaKey||!available())return false
 e.preventDefault()
 if(!e.repeat){
  unlock()
  const next=(costume()+1)%4
  preview=next===(owner?.active?owner.number:0)?null:next
  reveal(next)
 }
 return true
}
function drawCostume(id,face,x,y,walking,phase,dying){
 const flip=face===2&&dying<0
 let row=face<2?face:2,frame=0
 const beat=phase*8
 let lift=0
 if(dying>=0){
  row=3;frame=Math.min(5,Math.floor(dying/100))
 }else if(walking){
  const half=g.tick%2
  frame=beat<1||beat>=7?0:1+half*2+(beat<3?1:0)
  lift=1.6*Math.sin(phase*Math.PI)
 }else{
  frame=Math.floor(now/540)%4===2?5:0
  lift=.45*Math.sin(now/230)
 }
 const size=dying>=0?40:38
 ctx.save()
 ctx.translate(Math.round((x+16)*(hd?4:1))/(hd?4:1),Math.round((y+30)*(hd?4:1))/(hd?4:1))
 ctx.fillStyle='#16090099'
 ctx.beginPath();ctx.ellipse(0,-.8,dying>=400?14:10,2.4,0,0,2*Math.PI);ctx.fill()
 const width=id===1||dying>=0?1:id===2?1.12:1.16
 ctx.scale(flip?-width:width,1)
 ctx.imageSmoothingEnabled=true
 ctx.drawImage(pics['hero'+id],176*frame,176*row,176,176,-size/2,-size*166/176-lift,size,size)
 ctx.restore()
}
function fanfare(notes){
 if(!ac||!sound||!active||document.hidden)return
 const start=ac.currentTime
 for(let i=0;i<notes.length;i++){
  const t=start+i*.075
  for(const [ratio,volume,tail] of [[1,.14,.56],[2,.035,.28],[.5,.09,.38]]){
   const tone=ac.createOscillator(),gain=ac.createGain()
   tone.type=ratio===.5?'triangle':'sine'
   tone.frequency.value=notes[i]*ratio
   gain.gain.setValueAtTime(.0001,t)
   gain.gain.exponentialRampToValueAtTime(volume,t+.014)
   gain.gain.exponentialRampToValueAtTime(.0001,t+tail)
   tone.connect(gain);gain.connect(mainGain)
   tone.start(t);tone.stop(t+tail+.01)
  }
 }
}
function finishReveal(){
 if(!arrival)return
 arrival=null
 $('arrival').hidden=$('resumeHero').hidden=true
 frameTime=performance.now()
 if(g.dead)deathAt=frameTime
 if(g.done)finishedAt=frameTime
}
function reveal(id){
 const hero=identities[id],card=$('arrival')
 finishReveal()
 clearInput()
 const a=Math.min(1,elapsed/period()),p=g.p
 const cx=128+32*(x(p.prev)+(x(p.i)-x(p.prev))*a)+16
 const cy=32*(y(p.prev)+(y(p.i)-y(p.prev))*a)+15
 card.style.setProperty('--glow',hero.color)
 card.classList.toggle('above',cy>240)
 $('heroName').textContent=hero.name
 $('heroLine').textContent=hero.line
 $('heroFace').src=pics['portrait'+id].src
 card.hidden=$('resumeHero').hidden=false
 card.getBoundingClientRect()
 for(const anim of card.getAnimations({subtree:true}))anim.currentTime=0
 arrival={at:performance.now(),cx,cy,color:hero.color,settled:false}
 fanfare(hero.notes)
}
function flare(ms){
 const {cx,cy,color}=arrival
 const t=Math.max(0,ms/1000)
 ctx.save()
 ctx.translate(cx,cy)
 ctx.globalCompositeOperation='lighter'
 const glow=ctx.createRadialGradient(0,0,0,0,0,66)
 glow.addColorStop(0,'#fff9c9');glow.addColorStop(.32,color+'99');glow.addColorStop(1,color+'00')
 ctx.globalAlpha=Math.max(0,1-t*2.35)
 ctx.fillStyle=glow;ctx.fillRect(-66,-66,132,132)
 for(let n=0;n<2;n++){
  const u=t*1.65-n*.25
  if(u<0||u>=1)continue
  ctx.globalAlpha=(1-u)**2;ctx.strokeStyle=color;ctx.lineWidth=1.8-1.3*u
  ctx.beginPath();ctx.arc(0,0,10+52*(2*u-u*u),0,Math.PI*2);ctx.stroke()
 }
 // Narrow shafts of light fade behind the sparks.
 const fade=Math.max(0,1-t/1.82)
 const intensity=fade*fade
 ctx.globalAlpha=.72*intensity
 ctx.strokeStyle=color;ctx.lineWidth=1.35
 ctx.beginPath();ctx.ellipse(0,13,22+3*Math.sin(t*5),7.4,0,0,Math.PI*2);ctx.stroke()
 for(let n=0;n<12;n++){
  ctx.save()
  ctx.rotate(n*Math.PI/6+t*.28)
  const length=49+19*Math.sin(2.4*n+t*3)
  const light=ctx.createLinearGradient(0,10,0,length)
  light.addColorStop(0,color)
  light.addColorStop(1,color+'00')
  ctx.globalAlpha=.50*intensity;ctx.fillStyle=light
  ctx.beginPath();ctx.moveTo(-1,11);ctx.lineTo(-5,length);ctx.lineTo(5,length);ctx.lineTo(1,11);ctx.fill()
  ctx.restore()
 }
 for(let i=0;i<54;i++){
  const u=(t-(i%8)*.04)/(1.1+.08*(i%9))
  if(u<0||u>=1)continue
  const theta=i*2.39996+.5*u,dist=12+(24+i%11*3)*(1-(1-u)**3)
  const dx=Math.cos(theta)*dist,dy=Math.sin(theta)*dist*.8-u*u*32
  const r=(1+i%4*.47)*(1-.45*u)
  ctx.fillStyle=i%3?color:'#fff4bb'
  ctx.globalAlpha=(1-u)*(.68+.32*Math.sin(i+22*u))
  ctx.beginPath();ctx.moveTo(dx,dy-2*r);ctx.lineTo(dx+.55*r,dy);ctx.lineTo(dx,dy+2*r);ctx.lineTo(dx-.55*r,dy);ctx.fill()
 }
 ctx.restore()
}
