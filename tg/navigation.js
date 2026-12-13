'use strict'
// The layout and the number of columns change with the available width.
let homeChoice='begin',navigating=false
function menuItems(){
 const root=modal?$('body'):$('menuBox')
 return [...root.querySelectorAll('button:enabled')].filter(el=>el.offsetWidth)
}
function selectedItem(items){
 if(items.includes(document.activeElement))return document.activeElement
 if(!modal)return items.find(el=>el.id===homeChoice)||items[0]
 if(modal==='rules'||modal==='credits')return $('close')
 return items.find(el=>el.matches('.current,.gold'))||items[0]
}
function focusItem(el){
 if(!el)return
 if(!modal)homeChoice=el.id
 document.body.classList.add('navigating')
 el.focus({preventScroll:true})
 if(modal&&el!==$('close'))el.scrollIntoView({block:'nearest'})
}
function focusMenu(){
 if(!navigating)return
 queueMicrotask(()=>{
  if(modal||mode==='home')focusItem(selectedItem(menuItems()))
 })
}
function navigate(direction){
 navigating=true
 const items=menuItems(),current=selectedItem(items)
 const vertical=direction==='ArrowUp'||direction==='ArrowDown'
 const sign=direction==='ArrowUp'||direction==='ArrowLeft'?-1:1
 if(['rules','credits','info'].includes(modal)){
  const body=$('body')
  body.scrollTop+=sign*Math.max(60,body.clientHeight*.65)
  if(modal==='rules')focusItem(body.scrollTop+body.clientHeight>=body.scrollHeight-1?items[0]:$('close'))
  return
 }
 if(!current)return
 const cells=items.map(el=>{
  const r=el.getBoundingClientRect()
  return {el,x:r.left+r.width/2,y:r.top+r.height/2}
 }).sort((a,b)=>Math.abs(a.y-b.y)<3?a.x-b.x:a.y-b.y)
 const index=cells.findIndex(cell=>cell.el===current)
 const from=cells[index]
 if(!vertical){
  focusItem(cells[index+sign]?.el||current)
  return
 }
 const next=cells.filter(c=>(c.y-from.y)*sign>3)
 const distance=Math.min(...next.map(c=>Math.abs(c.y-from.y)))
 const row=next.filter(c=>Math.abs(c.y-from.y)<distance+3)
 row.sort((a,b)=>Math.round(Math.abs(a.x-from.x))-Math.round(Math.abs(b.x-from.x)))
 focusItem(row[0]?.el||current)
}
function chooseMenu(){
 if(!modal&&!saves.ready&&document.activeElement===document.body)return
 navigating=true
 const target=selectedItem(menuItems())
 if(!target)return
 focusItem(target)
 unlock()
 target.click()
 if(target.disabled)focusMenu()
}
document.addEventListener('pointerdown',()=>{
 navigating=false
 document.body.classList.remove('navigating')
})
// W3C standard layout: bottom, right, left, top, Start and D-pad.
let padSupported=!!navigator.getGamepads,controllerIndex=null,previousButtons=0
let stickDirection=null,nextRepeat=0,neutralRequired=false
function stopController(){
 const dir=keysDown.get('controller')
 keysDown.delete('controller')
 if(dir&&padKey!==dir&&![...keysDown.values()].includes(dir))release(dir)
 stickDirection=null
}
function pollController(t){
 if(!padSupported||!active||document.hidden||!document.hasFocus())return
 let pads
 try{pads=navigator.getGamepads()}catch(e){
  if(e.name!=='SecurityError')throw e
  padSupported=false;console.warn('Геймпад недоступен в этом окне',e);return
 }
 let device=pads[controllerIndex]
 if(!device?.connected){
  if(controllerIndex!==null){
   stopController();previousButtons=0;controllerIndex=null
   if(!arrival&&available())dialog('pause')
  }
  device=Array.from(pads).find(p=>p?.connected&&p.mapping==='standard')
  if(!device)return
  controllerIndex=device.index
 }
 const down=i=>device.buttons[i]?.pressed
 let bits=0
 for(const i of [0,1,2,3,9])if(down(i))bits|=1<<i
 const tapped=bits&~previousButtons
 previousButtons=bits
 const [x,y]=device.axes
 let direction=down(12)?'ArrowUp':down(13)?'ArrowDown':down(14)?'ArrowLeft':down(15)?'ArrowRight':null
 if(!direction&&Math.max(Math.abs(x),Math.abs(y))>(stickDirection ? .34 : .53))
  direction=Math.abs(x)>Math.abs(y)?x<0?'ArrowLeft':'ArrowRight':y<0?'ArrowUp':'ArrowDown'
 if(neutralRequired){
  if(!direction&&!bits)neutralRequired=false
  return
 }
 if(arrival){
  if(tapped||direction){neutralRequired=true;finishReveal()}
  return
 }
 if(tapped){
  navigating=true
  if(tapped&2||tapped&512){back();return}
  if(tapped&1){
   if(modal||mode==='home'){chooseMenu();return}
   drop()
  }
  if(tapped&4&&(!modal||modal==='dead')){askUndo();return}
  if(tapped&8&&available()){dialog('restart');return}
 }
 const changed=direction!==stickDirection
 if(changed)stopController()
 if(!direction)return
 stickDirection=direction
 if(modal||mode==='home'){
  if(changed||t>=nextRepeat){
   navigate(direction)
   nextRepeat=t+(changed?350:115)
  }
 }else if(changed&&available()){
  keysDown.set('controller',direction);press(direction)
 }
}
