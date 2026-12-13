'use strict'
// Object order is fixed by the map. Pack indices preserve which bomb is next.
// A queued removal happens on the next tick, even across a save/load boundary.
function capturePosition(g){
 const rows=g.units.map(u=>{
  const row=[u.i,(u.gone?1:0)|(u.bridge?2:0)|(u.remove===g.tick+1?4:0)]
  switch(u.k){
   case 'Player':row.push(u.face??0);break
   case 'Spider':row.push(u.dir,u.turn,u.trap,u.phase??0);break
   case 'CherryBomb':row.push(u.timer??0,u.blast??0);break
   case 'Info':row.push(u.shown?Math.max(-1,u.delay):-2);break
  }
  return row
 })
 return {v:1,tick:g.tick,pack:g.pack.map(u=>g.units.indexOf(u)),rows}
}
function validPosition(l,s){
 const within=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max
 if(s?.v!==1||!within(s.tick,0,Number.MAX_SAFE_INTEGER-1)||!Array.isArray(s.rows)||s.rows.length!==l.u.length||
    !Array.isArray(s.pack)||s.pack.length>3||new Set(s.pack).size!==s.pack.length||
    !s.pack.every(i=>Number.isInteger(i)&&l.u[i]?.k==='CherryBomb'))return false
 return s.rows.every((row,i)=>{
  if(!Array.isArray(row))return false
  const [pos,flags,a,b,c,d]=row,u=l.u[i]
  if(!within(pos,0,239)||!within(flags,0,7))return false
  if(!['Player','Spider','Boulder','CherryBomb'].includes(u.k)&&pos!==u.i)return false
  switch(u.k){
   case 'Player':return !flags&&l.t[pos]<256&&row.length===3&&within(a,0,3)
   case 'Spider':return row.length===6&&within(a,0,3)&&within(b,-s.tick-2,4)&&within(c,-1,5)&&within(d,0,4)
   case 'CherryBomb':return row.length===4&&within(a,0,20)&&within(b,0,2)
   case 'Info':return row.length===3&&within(a,-2,10)
   default:return row.length===2
  }
 })
}
function restorePosition(l,s){
 const g=game(l,0)
 g.tick=s.tick
 g.units.forEach((u,i)=>{
  const [pos,flags,a,b,c,d]=s.rows[i]
  u.i=u.prev=pos
  if(flags&1)u.gone=true
  u.bridge=!!(flags&2)
  if(flags&4)u.remove=g.tick+1
  switch(u.k){
   case 'Key':if(u.gone)g.keys++;break
   case 'Jewel':if(u.gone)g.gems++;break
   case 'Player':u.face=a;break
   case 'Spider':u.dir=a;u.turn=b;u.trap=c;u.phase=d;break
   case 'CherryBomb':u.timer=a;u.blast=b;break
   case 'Info':if(a!==-2){u.shown=true;u.delay=a}break
  }
 })
 g.pack=s.pack.map(i=>g.units[i])
 for(const u of g.pack)u.taken=true
 return g
}
