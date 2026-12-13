'use strict';
const dirs=[-16,1,16,-1], inputs=[0,0,-16,16,-1,1]
const x=i=>i&15,y=i=>i>>4
function near(a,b){return Math.max(Math.abs(x(a)-x(b)),Math.abs(y(a)-y(b)))<=1}
function beside(a,b){return Math.abs(x(a)-x(b))+Math.abs(y(a)-y(b))<=1}
function game(l,pre=2){
 const units=l.u.map(q=>({...q,dir:['Up','Right','Down','Left'].indexOf(q.InitialDirection),hand:q.WallFollowing==='RightWall'?1:-1,turn:0,trap:0,bridge:q.Boulder==='True'}))
 const count=k=>units.filter(u=>u.k===k).length
 const g={l,units,p:units.find(u=>u.k==='Player'),door:units.find(u=>u.k==='Exit'),keys:0,gems:0,nk:count('Key'),ng:count('Jewel'),pack:[],tick:0,events:[],seen:[],effects:[]}
 for(let i=0;i<pre;i++)step(g,0)
 g.tick=0
 return g
}
function step(g,cmd){
 if(g.dead||g.done)return
 const {p,units,l}=g
 g.tick++
 g.events=[]
 g.effects=[]
 const at=Array.from({length:240},()=>[]), reserved=new Set()
 const active=u=>!u.gone&&!u.taken&&!u.bridge&&u.k!=='Info'
 for(const u of units){u.prev=u.i;if(active(u))at[u.i].push(u)}
 const row=i=>at[i].filter(active)
 const free=(i,j)=>j>=0&&j<240&&beside(i,j)&&l.t[j]<256&&!reserved.has(j)
 const hit=(k,u)=>{g.dead={k,i:u.i,t:g.tick}}
 const move=(u,j)=>{reserved.add(j);u.dest=j}
 const sound=s=>g.events.push(s)
 const boom=u=>{u.timer=0;u.blast=2;sound('CherryBombExplosion')}
 const kill=u=>{u.remove=g.tick+1;g.effects.push(u.i)}
 if((cmd&1)&&g.pack.length){
  let b=g.pack.shift()
  b.taken=false;b.timer=20;b.prev=b.i=p.i;sound('DropBomb')
 }
 const delta=inputs[cmd>>1],j=p.i+delta
 if(delta&&free(p.i,j)){
  const a=row(j),rock=a.find(u=>u.k==='Boulder')
  if(a.includes(g.door)&&g.keys===g.nk){g.done=true;sound('OpeningDoor')}
  else if(a.every(u=>u.k!=='Snake'&&u.k!=='Water'&&u.k!=='Exit'&&(u!==rock||free(j,j+delta)&&row(j+delta).every(v=>v.k==='Water')))){
   if(rock){move(rock,j+delta);sound('SlideStone')}
   p.face=({16:0,"-16":1,"-1":2,1:3})[delta];move(p,j)
  }
 }
 for(const u of units){
  if(u.gone||u.taken)continue
  let i=u.i
  switch(u.k){
  case 'Info': if(i===p.i&&!u.shown){u.delay=Number(u.TriggerDelay||0);u.shown=true}
   if(u.delay!==undefined&&u.delay--===0)g.info=u;break
  case 'Key':case 'Jewel':case 'Dirt':
   if(i===p.i){
    u.gone=true
    if(u.k==='Key'){g.keys++;sound('CollectKey')}
    else if(u.k==='Jewel'){g.gems++;sound('CollectGem')}
    else sound('ClearRubble')
   }
   break
  case 'Water':{
   if(u.bridge)break
   let b=row(i).find(v=>v.k==='Boulder')
   if(b){u.bridge=b.gone=true;sound('Splosh')}
   break
  }
  case 'Snake':{
   if(y(p.i)!==y(i))break
   let s=Math.sign(p.i-i),k=i+s
   while(k!==p.i&&l.t[k]<256&&row(k).every(v=>v.k==='Water'))k+=s
   if(k===p.i)hit('Snake',u)
   break
  }
  case 'Spider':{
   if(u.phase){
    if(++u.phase===3){
     sound('SpiderExplosion');g.effects.push(i)
     for(const v of units)if(active(v)&&beside(v.i,i)){
      if(v.k==='Boulder')kill(v)
      if(v.k==='CherryBomb'&&!v.blast)boom(v)
     }
    }else if(u.phase===4)u.gone=true
    break
   }
   if(beside(i,p.i)){hit('Spider',u);break}
   if(u.turn>=0)u.dir=(u.dir+u.hand+4)%4
   for(let n=0;n<4;n++){
    let t=i+dirs[u.dir]
    if(free(i,t)&&!row(t).length){
     u.turn=n?4:u.turn-1
     move(u,t);u.trap=5
     break
    }
    u.dir=(u.dir-u.hand+4)%4
   }
   if(u.dest===undefined&&--u.trap<=0){u.phase=1;sound('SpiderTrapped')}
   break
  }
  case 'CherryBomb':
   if(u.blast){
    if(--u.blast===0){
     u.gone=true;g.effects.push(i)
     for(const v of units)if(active(v)&&near(i,v.i)){
      if(v===p)hit('CherryBomb',u)
      if(['Dirt','Boulder','Snake','Spider'].includes(v.k))kill(v)
      if(v.k==='CherryBomb'&&!v.blast)boom(v)
     }
    }else if(near(p.i,i))hit('CherryBomb',u)
   }else if(u.timer){if(--u.timer===0)boom(u)}
   else if(p.i===i&&g.pack.length<3){g.pack.push(u);u.taken=true;sound('CherryBombPickup')}
   break
  }
 }
 for(const u of units)if(u.remove===g.tick)u.gone=true
 for(const u of units)if(u.dest!==undefined){u.i=u.dest;delete u.dest}
 g.seen[p.i]=true
}
if(typeof module!=='undefined')module.exports={game,step}

function draw(k,a,b,w,h){const img=pics[k];if(hd&&!w){ctx.drawImage(img,a,b,img.width/4,img.height/4);return}if(w)ctx.drawImage(img,a,b,w,h);else ctx.drawImage(img,a,b)}
function part(k,s,t,w,h,a,b,d=w,e=h){if(hd)return drawHDPart(k,s,t,w,h,a,b,d,e);ctx.drawImage(pics[k],s,t,w,h,Math.round(a),Math.round(b),d,e)}
function tile(k,id,i){
 if(id)part(k,((id>>6)*4+id%4)*32,(id>>2&15)*32,32,32,128+x(i)*32,y(i)*32)
}
function makeWater(){
 const wet=g.units.filter(u=>u.k==='Water')
 if(!wet.length)return
 if(hd)return makeHDWater(wet)
 const c=document.createElement('canvas');c.width=192;c.height=5760
 const z=c.getContext('2d');z.drawImage(pics['waterbw.jpg'],0,0)
 const img=z.getImageData(0,0,192,5760),a=img.data,t=parseInt(wet[0].Tint||g.l.WaterTint||'806040',16)
 for(let j=0;j<a.length;j+=4){
  const v=a[j]*1.7
  a[j]=v*(t&255)/255;a[j+1]=v*(t>>8&255)/255;a[j+2]=v*(t>>16)/255
 }
 z.putImageData(img,0,0);pics.water=c
 const m=document.createElement('canvas');m.width=512;m.height=480
 const h=m.getContext('2d')
 for(const u of wet){
  const edge=15^Number(u.Edge??0),style={weTypeB:1,weTypeC:2,weSquare:3}[u.EdgeStyle]||0
  h.drawImage(pics['watertemplates.jpg'],32*(style*4+edge%4),32*(edge>>2),32,32,32*x(u.i),32*y(u.i),32,32)
 }
 const mask=h.getImageData(0,0,512,480)
 for(let j=0;j<mask.data.length;j+=4)if(mask.data[j]>128)mask.data[j+3]=0
 h.putImageData(mask,0,0);pics.mask=m
 pics.river=m.cloneNode()
}
function floor(f){
 let l=g.l
 draw(l.Background.toLowerCase(),128,0)
 if(pics.river&&hd)drawHDWater(f)
 else if(pics.river){
  let h=pics.river.getContext('2d')
  h.globalCompositeOperation='source-over'
  for(let a=0;a<512;a+=192)for(let b=0;b<480;b+=192){
   h.drawImage(pics.water,0,192*(f%30),192,192,a,b,192,192)
  }
  h.globalCompositeOperation='destination-in';h.drawImage(pics.mask,0,0);draw('river',128,0)
 }
 for(let i=0;i<240;i++){
  let t=l.m.length?l.m[i]:(l.t[i]&255)<<8
  tile('basictiles.png',t>>16,i);tile('basictiles.png',t>>8&255,i)
 }
}
function label(str,a,b,size=18,color='#411c06',width=600,bold=true){
 ctx.font=(bold?'bold ':'')+size+'px Arial,sans-serif';ctx.textBaseline='middle';ctx.textAlign='center'
 ctx.fillStyle='#ffdc8c84';ctx.fillText(str,a+1,b+1,width)
 ctx.fillStyle=color;ctx.fillText(str,a,b,width)
}
function sidePanel(){
 draw('sidepanel.jpg',0,0)
 label(''+g.l.no,100,81,20,'#341803',42,false)
 let text=g.l.Title.split(' '),rows=['']
 for(let word of text){
  let s=rows.at(-1)
  if(s&&(s+' '+word).length>12)rows.push(word)
  else rows[rows.length-1]=(s+' '+word).trim()
 }
 rows.forEach((s,i)=>label(s,64,142+19*(i-(rows.length-1)/2),17,'#381a08',117,false))
 let count=(v,n)=>[v,n].map(i=>String(i).padStart(2,'0')).join('/')
 for(const [value,y] of [[count(g.keys,g.nk),247],[count(g.gems,g.ng),316]]){
  if(hd)hdCounter(value,64,y)
  else label(value,64,y,19,'#351700',75)
 }
 g.pack.forEach((u,i)=>part('basegfx.png',0,320,32,32,22+26*i,377,27,27))
 if(autoplay)label('Показ',64,368,15,'#fff1c5')
}
function field(){
 const f=Math.floor(now/55),a=Math.min(1,elapsed/period()),l=g.l
 if(canvas.width===(hd?2560:640))sidePanel()
 floor(f)
 for(let u of g.units){
  if(u.gone||u.taken||u.k==='Info'||u.k==='Player')continue
  let i=u.i,tx=128+32*(x(u.prev)+(x(i)-x(u.prev))*a),ty=32*(y(u.prev)+(y(i)-y(u.prev))*a)
  switch(u.k){
   case 'Water':if(u.bridge)part('basegfx.png',96,224,32,32,tx,ty);break
   case 'Boulder':part('basegfx.png',0,224,32,32,tx,ty);break
   case 'Dirt':part('basegfx.png',96,288,32,32,tx,ty);break
   case 'CherryBomb':part('basegfx.png',u.timer?32*(1+f%8):0,320,32,32,tx,ty);break
   case 'Key':case 'Jewel':part('spinningthings.png',32*({Blue_50:1,Magenta_100:2,Green_1000:3,Yellow_250:4}[u.Kind]||0),24*((f+i)%32),32,24,tx,ty+4);break
   case 'Snake':part('snake1.png',x(g.p.i)<x(i)?0:32,(f+i)%31*48,32,48,tx,ty-16);break
   case 'Spider':
    if(g.dead?.k==='Spider'&&g.dead.i===i){
     let t=Math.min(1,(now-deathAt)/230)
     tx+=32*(x(g.p.i)-x(i))*t;ty+=32*(y(g.p.i)-y(i))*t
    }
    part('spider.png',36*(f%10),[0,81,26,54][u.dir],36,26,tx-2,ty+4);break
   case 'Exit':part('exits.png',g.done?Math.min(6,Math.floor((now-finishedAt)/70))*32:0,({ExitDoor:64,ExitUpDoor:0,ExitLeft:128,ExitRight:160,ExitHatch:224}[u.Kind]||0),32,32,tx,ty);break
  }
 }
 const p=g.p,moving=p.i!==p.prev&&a<1
 let px=128+32*(x(p.prev)+(x(p.i)-x(p.prev))*a),py=32*(y(p.prev)+(y(p.i)-y(p.prev))*a)
 if(g.done){
  const progress=Math.min(1,(now-finishedAt)/450)
  px+=(x(g.door.i)-x(p.i))*32*progress;py+=(y(g.door.i)-y(p.i))*32*progress
 }
 if(g.dead){
  let d=now-deathAt,from=g.dead.i
  if(g.dead.k==='Snake'&&d<300)part('basegfx.png',64,256,32,32,128+32*x(from)+(px-128-32*x(from))*d/300,py)
  if(costume())drawCostume(costume(),0,px,py,false,0,d<300?-1:d-300)
  else if(d<300)part('wulfstanding.png',0,0,32,64,px,py-17)
  else part('wulfdying.png',0,Math.min(13,Math.floor((d-300)/45))*40,40,40,px-1,py-8)
 }else if(!g.done||now-finishedAt<400){
  if(costume())drawCostume(costume(),p.face||0,px,py,moving,a,-1)
  else part(moving?'wulfwalking.png':'wulfstanding.png',(p.face||0)*32,moving?Math.floor(a*8)*64+(g.tick%2)*512:Math.floor(f/7)%3*64,32,64,px,py-17)
 }
 for(let i=0;i<240;i++){tile('basictiles.png',l.m[i]&255,i);tile('basicoverlay.png',l.o[i],i)}
 for(let i of g.effects){ctx.globalCompositeOperation='lighter';part('explosion1.jpg',Math.min(26,Math.floor(a*27))*53,0,53,64,118+x(i)*32,y(i)*32-15);ctx.globalCompositeOperation='source-over'}
}
