import {clamp} from './grounds.js?v=1'
import {inputState} from './sim.js?v=1'
import {el} from './interface.js?v=1'

const hotkeys={KeyR:'reload',KeyE:'heal',KeyF:'focus',KeyQ:'swap',KeyC:'duck',Space:'jump',ShiftLeft:'run'}
export class Controls{
 constructor(op){
  this.op=op
  this.zone=el('strikeHUD')
  this.pointers=new Map();this.keys=new Set()
  this.stick=el('stStick');this.knob=this.stick.firstElementChild
  this.keys=new Set()
  this.zone.addEventListener('pointerdown',e=>this.down(e))
  this.zone.addEventListener('pointermove',e=>this.move(e))
  for(const name of ['pointerup','pointercancel','lostpointercapture'])this.zone.addEventListener(name,e=>this.up(e))
  this.zone.oncontextmenu=e=>e.preventDefault()
  this.zone.addEventListener('wheel',e=>{
   if(op.phase!=='play')return
   e.preventDefault();op.match.swap()
  },{passive:false})
  window.addEventListener('keydown',e=>this.keyboard(e))
  window.addEventListener('keyup',e=>{
   this.keys.delete(e.code)
   if(op.phase==='play'&&e.code==='KeyG')this.fire(false)
  })
  window.addEventListener('blur',()=>this.background())
  document.addEventListener('visibilitychange',()=>{if(document.hidden)this.background()})
  document.addEventListener('pointerlockchange',()=>{
   if(document.pointerLockElement===this.zone)this.locked=true
   else if(this.locked){
    this.locked=false
    if(op.phase==='play')op.pause()
   }
  })
  document.addEventListener('mousemove',e=>{
   if(!this.locked||op.phase!=='play')return
   this.aim(e.movementX,e.movementY,false)
  })
  for(const btn of el('orders').children)btn.onclick=()=>this.flag(+btn.dataset.flag)
  el('stSwap').onclick=()=>this.tap('swap')
 }
 background(){
  this.reset()
  if(this.op.phase==='play')this.op.pause()
 }
 lock(){
  if(this.op.mobile()||!this.zone.requestPointerLock||this.locked)return
  try{this.zone.requestPointerLock()?.catch(()=>{})}catch{}
 }
 free(){
  if(document.pointerLockElement===this.zone)document.exitPointerLock()
  this.locked=false;this.reset()
 }
 reset(){
  this.keys.clear();this.pointers.clear();this.joy=this.look=null
  this.x=this.z=0
  if(this.op.match){this.op.match.input=inputState();this.op.match.tap=false}
  this.knob.style.transform=''
  for(const n of this.zone.querySelectorAll('.pressed'))n.classList.remove('pressed')
 }
 flag(id){
  if(this.op.phase!=='play')return
  const m=this.op.match
  if(!m.team)return
  if(m.active)m.giveOrder(id)
  else m.deployment=id
 }
 keyboard(e){
  const op=this.op
  if(op.phase==='off'||e.altKey||e.metaKey||e.ctrlKey)return
  if(e.code==='Escape'&&!e.repeat){
   if(op.phase==='play')op.pause()
   else if(op.phase==='pause')op.resume()
   else if(op.phase==='lobby')op.leave()
   else if(op.phase==='end'||op.phase==='loading')op.lobby()
   return
  }
  if(op.phase==='lobby'&&!e.repeat&&e.code==='Enter'&&!el('deploy').disabled){e.preventDefault();op.deploy();return}
  if(op.phase!=='play')return
  if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(e.code))e.preventDefault()
  if(e.repeat)return
  this.keys.add(e.code)
  if(e.code==='KeyP'){op.pause();return}
  if(e.code==='KeyV'){op.sound();return}
  if(e.code==='KeyG')this.fire(true)
  if(e.code==='KeyZ')this.tap('aim')
  if(e.code==='Digit1'&&op.match.weapon===3||e.code==='Digit2'&&op.match.weapon!==3)this.tap('swap')
  const i=['KeyU','KeyI','KeyO'].indexOf(e.code)
  if(i>=0)this.flag(i)
  if(hotkeys[e.code])this.tap(hotkeys[e.code])
 }
 tap(kind){
  const {match:m,phase}=this.op
  if(phase!=='play'||!m.active)return
  if(kind==='swap')m.swap()
  if(kind==='aim'){m.input.aim=!m.input.aim}
  if(kind==='duck')m.input.crouch=!m.input.crouch
  if(kind==='jump')m.jump()
  if(kind==='heal')m.heal()
  if(kind==='focus')m.focus()
  if(kind==='reload')m.load()
 }
 fire(on){
  const m=this.op.match
  if(!m||this.op.phase!=='play')return
  m.input.fire=on&&m.active
  if(on&&m.active)m.tap=true
  el('padfire').classList.toggle('pressed',m.input.fire)
 }
 down(e){
  if(this.op.phase!=='play'||this.pointers.has(e.pointerId))return
  const id=e.pointerId,button=e.target.closest('button')
  if(button&&!button.dataset.act)return
  const isMouse=e.pointerType==='mouse'
  const kind=button?.dataset.act||(e.target.closest('#stStick')?'stick':isMouse?e.button===2?'scope':'shoot':'look')
  if(kind==='look'&&this.look!==null||kind==='stick'&&this.joy!==null)return
  if(!this.op.match.active)return
  e.preventDefault()
  if(!this.locked)this.zone.setPointerCapture(id)
  const rec={kind,x:e.clientX,y:e.clientY,button,isMouse}
  this.pointers.set(id,rec);button?.classList.add('pressed')
  if(kind==='stick'){this.joy=id;this.stickMove(e);return}
  if(kind==='scope'){this.op.match.input.aim=true;return}
  if(kind==='look'){this.look=id;return}
  if(kind==='fire'||kind==='shoot'){
   this.fire(true)
   if(isMouse&&!this.locked)this.lock()
   return
  }
  this.tap(kind)
 }
 move(e){
  if(this.op.phase!=='play'||this.locked)return
  const o=this.pointers.get(e.pointerId)
  if(!o)return
  if(o.kind==='stick')this.stickMove(e)
  if(['look','shoot','fire','scope'].includes(o.kind)){
   this.aim(e.clientX-o.x,e.clientY-o.y,!o.isMouse)
   o.x=e.clientX;o.y=e.clientY
  }
 }
 aim(dx,dy,touch){
  const m=this.op.match
  const sens=(touch?clamp(2.57/Math.min(innerWidth,innerHeight),.0046,.0093):.0031)*this.op.settings.sens/100
  const factor=sens/(1+m.zoom*(m.gun.zoom-.82))
  m.turn(dx*factor,dy*factor*(touch?.79:1))
 }
 up(e){
  const id=e.pointerId,o=this.pointers.get(id)
  if(!o)return
  this.pointers.delete(id);o.button?.classList.remove('pressed')
  if(o.kind==='look')this.look=null
  if(o.kind==='stick'){
   this.joy=null;this.knob.style.transform='';this.x=this.z=0
  }
  if(o.kind==='scope'&&this.op.match)this.op.match.input.aim=false
  if(o.kind==='fire'||o.kind==='shoot')this.fire(false)
 }
 stickMove(e){
  const b=this.stick.getBoundingClientRect(),r=b.width*.329
  const dx=e.clientX-b.left-b.width/2,dz=e.clientY-b.top-b.height/2
  const k=Math.max(r,Math.hypot(dx,dz))
  this.x=Math.abs(dx/k)>.07?dx/k:0;this.z=Math.abs(dz/k)>.07?-dz/k:0
  this.knob.style.transform='translate('+(dx*r/k)+'px,'+(dz*r/k)+'px)'
 }
 sample(dt){
  const m=this.op.match,i=m.input,down=k=>+this.keys.has(k)
  i.x=clamp(this.x+down('KeyD')-down('KeyA'),-1,1)
  i.z=clamp(this.z+down('KeyW')-down('KeyS'),-1,1)
  i.run=!!(down('ShiftLeft')||down('ShiftRight')||Math.hypot(this.x,this.z)>.88)
  const speed=dt*(i.aim?1.05:2.4)
  if(this.keys.size)m.turn((down('ArrowRight')-down('ArrowLeft'))*speed,(down('ArrowDown')-down('ArrowUp'))*speed*.67)
 }
}
