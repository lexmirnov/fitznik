'use strict'
function drawHDPart(k,s,t,w,h,a,b,d,e){
 const X=Math.round(a*4)/4,Y=Math.round(b*4)/4
 if(k==='wulfwalking.png'||k==='wulfstanding.png'){
  // The new sheets have the rear view in the first column. The engine starts with down.
  if(s<64)s=32-s
  ctx.save()
  ctx.translate(X+16,Y+46)
  ctx.scale(1,.28)
  const shadow=ctx.createRadialGradient(0,0,0,0,0,15)
  shadow.addColorStop(0,'#160600cf')
  shadow.addColorStop(1,'#14040000')
  ctx.fillStyle=shadow
  ctx.fillRect(-15,-15,30,30)
  ctx.restore()
 }
 ctx.drawImage(pics[k],s*4,t*4,w*4,h*4,X,Y,d,e)
}
function makeHDWater(wet){
 const mask=document.createElement('canvas')
 mask.width=2048;mask.height=1920
 const c=mask.getContext('2d')
 for(const u of wet){
  const edge=15^Number(u.Edge??0),style={weTypeB:1,weTypeC:2,weSquare:3}[u.EdgeStyle]||0
  c.drawImage(pics['watertemplates.jpg'],128*(style*4+edge%4),128*(edge>>2),128,128,128*x(u.i),128*y(u.i),128,128)
 }
 pics.mask=mask
 pics.river=mask.cloneNode()
 pics.wet=wet.map(u=>[128*x(u.i),128*y(u.i)])
 pics.frame=-1
}
function drawHDWater(f){
 const frame=f%30
 if(frame!==pics.frame){
  const c=pics.river.getContext('2d')
  c.globalCompositeOperation='source-over'
  const sx=384*(frame%6),sy=384*Math.floor(frame/6)
  for(const [a,b] of pics.wet)c.drawImage(pics['waterbw.jpg'],sx+a%384,sy+b%384,128,128,a,b,128,128)
  c.globalCompositeOperation='destination-in'
  c.drawImage(pics.mask,0,0)
  pics.frame=frame
 }
 ctx.drawImage(pics.river,128,0,512,480)
}
function hdCounter(str,a,b){
 ctx.font='bold 18px Arial,sans-serif'
 ctx.textBaseline='middle'
 ctx.textAlign='center'
 ctx.fillStyle='#280e06'
 ctx.fillText(str,a+.65,b+.65,75)
 ctx.fillStyle='#f9d99b'
 ctx.fillText(str,a,b,75)
}
