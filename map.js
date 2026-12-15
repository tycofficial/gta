import {places,getAtlas,clamp,dist,key,cell} from './geo.js?v=5'
import {requestDetails,drawDistricts,labels,pick,findPlaces} from './districts.js?v=5'
import {featured} from './streets.js?v=5'
import {initLens,photoMarks} from './lens.js?v=5'
import {localStops} from './transit.js?v=5'
import {panoramas} from './panoramas.js?v=5'
const $=id=>document.getElementById(id)
export function meters(d){return d>=1000?(d/1000).toFixed(1)+' km':Math.round(d)+' m'}
function point(g,x,z,col,r){g.fillStyle=col;g.beginPath();g.arc(x,z,r,0,Math.PI*2);g.fill()}
function trace(g,ar,mul=1){
 g.moveTo(ar[0]*mul,ar[1]*mul)
 for(let n=2;n<ar.length;n+=2)g.lineTo(ar[n]*mul,ar[n+1]*mul)
}
function local(ctx,city,x,z,rad,zoom,mini=false){
 const roads=new Map(),seen=new Set()
 for(let i=Math.floor((x-rad)/cell);i<=Math.floor((x+rad)/cell);i++)
 for(let j=Math.floor((z-rad)/cell);j<=Math.floor((z+rad)/cell);j++){
 const s=city.grid.get(key(i,j))
 if(!s)continue
 for(let k of ['g','w','b'])for(let o of s[k]){
 if(seen.has(o)||k==='b'&&zoom<.25)continue
 seen.add(o)
 ctx.fillStyle=k==='g'?'#255149':k==='w'?'#145572':'#293950'
 ctx.beginPath();for(let a of o.rings)trace(ctx,a);ctx.fill('evenodd')
 }
 for(let r of s.streets){
 if(r.w<5&&zoom<.3)continue
 if(!roads.has(r.w))roads.set(r.w,[])
 roads.get(r.w).push(r)
 }
 }
 for(let [w,list] of roads){
 ctx.strokeStyle=w>10?'#bcc3c7':w>=7?'#72829a':'#455672'
 ctx.lineWidth=Math.max(1/zoom,w*(mini?1.2:.92));ctx.beginPath()
 for(let a of list){ctx.moveTo(a.x,a.z);ctx.lineTo(a.u,a.v)}
 ctx.stroke()
 }
}
function marker(g,x,z,angle,s){
 g.save();g.translate(x,z);g.rotate(-angle)
 g.beginPath();g.moveTo(0,1.25*s);g.lineTo(-s,-s);g.lineTo(0,-.61*s);g.lineTo(s,-s);g.closePath()
 g.strokeStyle='#0b1827';g.lineWidth=s*.36;g.stroke();g.fillStyle='#55ffe7';g.fill();g.restore()
}
function route(g,P,goal,size,z){
 g.strokeStyle='#ffba43';g.lineWidth=3/z;g.beginPath()
 g.moveTo(P.x,P.z)
 if(goal.route)for(const q of goal.route)g.lineTo(q.x,q.z)
 g.lineTo(goal.x,goal.z);g.stroke()
 const d=dist(P,goal),m=Math.min(1,size/Math.max(1,d))
 point(g,P.x+(goal.x-P.x)*m,P.z+(goal.z-P.z)*m,'#fff3bf',10/z)
 point(g,P.x+(goal.x-P.x)*m,P.z+(goal.z-P.z)*m,'#ff602f',7/z)
}
export function radar(game,goal){
 const c=$('mini'),g=c.getContext('2d'),p=game.P
 g.fillStyle='#0e1b2c';g.fillRect(0,0,400,400)
 const zoom=game.drive?1.1:2
 g.save();g.translate(200,200);g.scale(zoom,zoom);g.translate(-p.x,-p.z)
 local(g,game.city,p.x,p.z,200/zoom,zoom,true)
 if(!game.drive)point(g,game.park.x,game.park.z,'#fff',8/zoom)
 if(goal)route(g,p,goal,173/zoom,zoom)
 g.restore()
 marker(g,200,200,game.drive?p.angle:game.camY,17)
 g.fillStyle='#081523';g.fillRect(181,0,38,39);g.fillStyle='white';g.font='bold 24px Arial';g.fillText('N',191,30)
}
const DESKTOP_TIP='拖动平移 · 滚轮缩放 · 点击道路选点'
const TOUCH_TIP='单指拖动 · 双指缩放 · 轻点选点'
const TAP_SLOP=7
function isTouchView(){
 const mm=globalThis.matchMedia
 return innerWidth<=900
  ||!!mm?.('(pointer: coarse)')?.matches
  ||!!mm?.('(max-width: 900px)')?.matches
  ||(navigator?.maxTouchPoints||0)>0
  ||'ontouchstart' in globalThis
}
export class Atlas{
 constructor(game,onGo,close){
 this.g=game;this.shapes=[]
 const c=this.canvas=$('atlas')
 this.z=.48;findPlaces(this);initLens(this)
 this.pointers=new Map()
 this.drag=null
 this.pinch=null
 this.suppressTap=false
 this.touched=false
 this.tipEl=$('map')?.querySelector('header p')||null
 const rawTip=this.tipEl?.textContent?.trim()
 this.desktopTip=rawTip&&rawTip!==TOUCH_TIP?rawTip:DESKTOP_TIP
 if(c.style)c.style.touchAction='none'
 this.syncHint()
 $('back').onclick=e=>{this.clearPointers();close(e)}
 $('warp').onclick=()=>{this.clearPointers();onGo(this.target)}
 $('locate').onclick=()=>this.focus(game.P)
 $('zoomIn').onclick=()=>this.scale(1.8);$('zoomOut').onclick=()=>this.scale(1/1.8)
 $('fit').onclick=()=>{this.clearPointers();const w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight;this.z=Math.min(w,h)/138000;this.x=this.y=0;this.paint()}
 c.onwheel=e=>{
  e.preventDefault()
  const p=this.pointOf(e)
  this.scale(Math.exp(-e.deltaY*.0014),p.x-p.w/2,p.y-p.h/2)
 }
 c.onpointerdown=e=>{
  if($('map').hidden){this.clearPointers();return}
  if(e.pointerType==='mouse'&&e.button!=null&&e.button!==0)return
  if(e.pointerType==='touch'&&!this.touched){this.touched=true;this.syncHint()}
  else if(e.pointerType==='mouse'&&this.touched){this.touched=false;this.syncHint()}
  e.preventDefault?.()
  const id=e.pointerId??0
  if(e.pointerId!=null){try{c.setPointerCapture?.(e.pointerId)}catch{}}
  const p=this.pointOf(e)
  this.pointers.set(id,{x:p.x,y:p.y})
  if(this.pointers.size===1){
   this.suppressTap=false
   this.pinch=null
   this.drag={id,startX:p.x,startY:p.y,lastX:p.x,lastY:p.y}
  }else{
   this.suppressTap=true
   if(!this.pinch)this.startPinch()
  }
 }
 c.onpointermove=e=>{
  if($('map').hidden){this.clearPointers();return}
  const id=e.pointerId??0
  if(!this.pointers.has(id))return
  e.preventDefault?.()
  const p=this.pointOf(e)
  this.pointers.set(id,{x:p.x,y:p.y})
  if(this.pointers.size>=2){
   if(!this.pinch){this.startPinch();return}
   const [id1,id2]=this.pinch.ids
   const p1=this.pointers.get(id1),p2=this.pointers.get(id2)
   if(!p1||!p2){this.startPinch();return}
   if(id!==id1&&id!==id2)return
   const mx=(p1.x+p2.x)/2,my=(p1.y+p2.y)/2
   const d=Math.hypot(p2.x-p1.x,p2.y-p1.y)
   const u0=this.pinch.mx-p.w/2,v0=this.pinch.my-p.h/2
   const u1=mx-p.w/2,v1=my-p.h/2
   const wx=this.x+u0/this.z,wy=this.y+v0/this.z
   if(this.pinch.dist>1&&d>1){
    this.z=clamp(this.z*(d/this.pinch.dist),.002,8)
    this.pinch.dist=d
   }else if(d>1){
    this.pinch.dist=d
   }
   this.x=wx-u1/this.z
   this.y=wy-v1/this.z
   this.pinch.mx=mx
   this.pinch.my=my
   this.paint()
   return
  }
  if(this.drag&&this.drag.id===id){
   const dx=p.x-this.drag.lastX,dy=p.y-this.drag.lastY
   if(Math.hypot(p.x-this.drag.startX,p.y-this.drag.startY)>=TAP_SLOP)this.suppressTap=true
   this.drag.lastX=p.x
   this.drag.lastY=p.y
   this.x-=dx/this.z
   this.y-=dy/this.z
   this.paint()
  }
 }
 c.onpointerup=e=>{
  if($('map').hidden){this.clearPointers();return}
  const id=e.pointerId??0
  if(!this.pointers.has(id))return
  const p=this.pointOf(e)
  const wasSingle=this.pointers.size===1&&this.drag&&this.drag.id===id
  const tap=wasSingle&&!this.suppressTap&&Math.hypot(p.x-this.drag.startX,p.y-this.drag.startY)<TAP_SLOP
  this.pointers.delete(id)
  if(e.pointerId!=null){try{if(c.hasPointerCapture?.(e.pointerId))c.releasePointerCapture(e.pointerId)}catch{}}
  if(tap){
   this.target=pick(this,p);this.cameraPoint={x:this.target.x,z:this.target.z,cx:this.x,cy:this.y};$('lookup').value=''
   this.drag=null
   this.pinch=null
   this.suppressTap=false
   this.paint()
   return
  }
  this.syncPointers()
 }
 const cancelPointer=e=>{
  const id=e.pointerId??0
  if(!this.pointers.has(id))return
  this.pointers.delete(id)
  if(e.pointerId!=null){try{if(c.hasPointerCapture?.(e.pointerId))c.releasePointerCapture(e.pointerId)}catch{}}
  this.suppressTap=true
  this.syncPointers()
 }
 c.onpointercancel=cancelPointer
 c.onlostpointercapture=cancelPointer
 const onResize=()=>{
  this.syncHint()
  if(!$('map').hidden&&this.target)this.paint()
 }
 globalThis.addEventListener?.('resize',onResize)
 globalThis.addEventListener?.('orientationchange',onResize)
 globalThis.addEventListener?.('blur',()=>this.clearPointers())
 document.addEventListener?.('visibilitychange',()=>{if(document.hidden)this.clearPointers()})
 this.loadOverview()
 }
 loadOverview(){
 if(this.bg||this.loading)return
 this.loading=true
 getAtlas().then(a=>{const water=new Path2D(),roads=new Path2D()
 for(const ar of a.water){trace(water,ar,.5);water.closePath()}
 for(const ar of a.roads)trace(roads,ar,.5)
 this.bg={water,roads};if(!$('map').hidden&&this.target)this.paint()}).catch(()=>{}).finally(()=>{this.loading=false})
 }
 syncHint(){
  if(!this.tipEl)return
  this.tipEl.textContent=this.touched||isTouchView()?TOUCH_TIP:this.desktopTip
 }
 pointOf(e){
  const r=this.canvas.getBoundingClientRect?.()
  if(r&&r.width&&r.height&&Number.isFinite(e.clientX)&&Number.isFinite(e.clientY)){
   return {x:e.clientX-r.left,y:e.clientY-r.top,w:r.width,h:r.height}
  }
  const w=this.canvas.clientWidth||this.canvas.width||innerWidth
  const h=this.canvas.clientHeight||this.canvas.height||innerHeight
  const x=Number.isFinite(e.offsetX)?e.offsetX:(e.clientX||0)
  const y=Number.isFinite(e.offsetY)?e.offsetY:(e.clientY||0)
  return {x,y,w,h}
 }
 startPinch(){
  const entries=[...this.pointers.entries()]
  if(entries.length<2){this.pinch=null;return}
  const [[id1,p1],[id2,p2]]=entries
  this.drag=null
  this.pinch={ids:[id1,id2],mx:(p1.x+p2.x)/2,my:(p1.y+p2.y)/2,dist:Math.hypot(p2.x-p1.x,p2.y-p1.y)}
 }
 syncPointers(){
  if(this.pointers.size>=2){
   this.suppressTap=true
   this.startPinch()
  }else if(this.pointers.size===1){
   const [[id,p]]=[...this.pointers.entries()]
   this.pinch=null
   this.drag={id,startX:p.x,startY:p.y,lastX:p.x,lastY:p.y}
  }else{
   this.drag=null
   this.pinch=null
   this.suppressTap=false
  }
 }
 clearPointers(){
  const ids=[...this.pointers.keys()]
  this.pointers.clear()
  this.drag=null
  this.pinch=null
  this.suppressTap=false
  for(const id of ids){
   try{if(this.canvas.hasPointerCapture?.(id))this.canvas.releasePointerCapture(id)}catch{}
  }
 }
 open(goal){
 this.loadOverview();this.clearPointers();this.photos()
 $('map').hidden=false;$('pins').hidden=$('results').hidden=true;$('lookup').value='';this.goal=goal;this.syncHint();this.focus(this.g.P)
 const pins=$('pins');pins.replaceChildren()
 for(const item of [goal,...localStops,...panoramas,...places.slice(0,2),...featured,...places.slice(2)].filter(Boolean)){
 const b=document.createElement('button');b.textContent=item===goal?'◆  当前任务':item.bus?'公交 · '+item.name:item.pano?'360°  '+item.name:item.real?'实拍 · '+item.name+(item.inside?'   /   含内景':''):item.name
 if(item===goal)b.style.color='#ffb76e'
 b.onclick=()=>this.focus(item);pins.appendChild(b)
 }
 }
 focus(o){this.clearPointers();this.x=o.x;this.y=o.z;this.z=o.kind||o.bus?1.5:.77;this.target={...o,name:o.name||'当前位置'};this.paint()
 }
 scale(mult,u=0,v=0){
 const before=this.z;this.z=clamp(before*mult,.002,8)
 this.x+=u*(1/before-1/this.z);this.y+=v*(1/before-1/this.z);this.paint()
 }
 paint(loaded=false){
 if($('map').hidden)return
 const c=this.canvas,g=c.getContext('2d'),z=this.z,w=c.clientWidth||innerWidth,h=c.clientHeight||innerHeight
 const ratio=Math.min(devicePixelRatio||1,2)
 if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}
 g.setTransform(ratio,0,0,ratio,0,0)
 if(!loaded)requestDetails(this)
 const x=this.x=clamp(this.x,-69000,69000),y=this.y=clamp(this.y,-70000,70000)
 g.fillStyle='#101f30';g.fillRect(0,0,w,h);g.save();g.translate(w/2,h/2);g.scale(z,z);g.translate(-x,-y)
 if(this.bg){
 g.fillStyle='#14516d';g.fill(this.bg.water)
 g.lineWidth=Math.max(.72/z,11);g.strokeStyle=z<.05?'#6b809b':'#546377';g.stroke(this.bg.roads)
 }
 drawDistricts(this,g,x,y,z,w,h)
 if(this.goal)route(g,this.g.P,this.goal,2e5,z)
 const t=this.target;point(g,t.x,t.z,'#ff673b',9/z);point(g,t.x,t.z,'#fff3d0',4/z)
 marker(g,this.g.P.x,this.g.P.z,this.g.P.angle,10/z);g.restore()
 photoMarks(this,g,w,h);labels(this,g,w,h)
 $('pano').hidden=!t.pano
 $('warp').textContent=t.bus?'前往车站':t.kind===1?'前往校门':t.building?'传送到楼旁':'快速传送'
 $('dest').textContent=t.name+'  ·  '+meters(dist(this.g.P,t))
 }
}
