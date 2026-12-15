import {places,atlas,clamp,dist,key,cell} from './geo.js'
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
export class Atlas{
 constructor(game,onGo,close){
 this.g=game
 const c=this.canvas=$('atlas')
 this.z=.48
 $('back').onclick=close
 $('warp').onclick=()=>onGo(this.target)
 $('locate').onclick=()=>this.focus(game.P)
 $('zoomIn').onclick=()=>this.scale(1.8);$('zoomOut').onclick=()=>this.scale(1/1.8)
 $('fit').onclick=()=>{this.z=Math.min(innerWidth,innerHeight)/138000;this.x=this.y=0;this.paint()}
 c.onwheel=e=>{e.preventDefault();this.scale(Math.exp(-e.deltaY*.0014),e.offsetX-innerWidth/2,e.offsetY-innerHeight/2)}
 c.onpointerdown=e=>{c.setPointerCapture(e.pointerId);this.drag=[e.offsetX,e.offsetY,this.x,this.y]}
 c.onpointermove=e=>{if(this.drag){let [u,v,x,y]=this.drag;this.x=x-(e.offsetX-u)/this.z;this.y=y-(e.offsetY-v)/this.z;this.paint()}}
 c.onpointerup=e=>{
 if(!this.drag)return
 if(Math.hypot(this.drag[0]-e.offsetX,this.drag[1]-e.offsetY)<7){
 this.target={x:this.x+(e.offsetX-innerWidth/2)/this.z,z:this.y+(e.offsetY-innerHeight/2)/this.z,name:'自选位置'}
 this.paint()
 }
 this.drag=null}
 c.onpointercancel=()=>this.drag=null
 atlas.then(a=>{if(a){const water=new Path2D(),roads=new Path2D()
 for(const ar of a.water){trace(water,ar,.5);water.closePath()}
 for(const ar of a.roads)trace(roads,ar,.5)
 this.bg={water,roads};if(!$('map').hidden)this.paint()}})
 }
 open(goal){
 $('map').hidden=false;this.goal=goal;this.focus(this.g.P)
 const pins=$('pins');pins.replaceChildren()
 for(const item of [goal,...places].filter(Boolean)){
 const b=document.createElement('button');b.textContent=item===goal?'◆  当前任务':item.name
 if(item===goal)b.style.color='#ffb76e'
 b.onclick=()=>this.focus(item);pins.appendChild(b)
 }
 }
 focus(o){this.x=o.x;this.y=o.z;this.z=.29;this.target={...o,name:o.name||'当前位置'};this.paint()
 const focus=this.target
 this.g.city.around(o.x,o.z,800).then(()=>{if(this.target===focus&&!$('map').hidden)this.paint()}).catch(()=>{})}
 scale(mult,u=0,v=0){
 const before=this.z;this.z=clamp(before*mult,.002,2)
 this.x+=u*(1/before-1/this.z);this.y+=v*(1/before-1/this.z);this.paint()
 }
 paint(){
 const c=this.canvas,g=c.getContext('2d'),z=this.z,w=c.width=innerWidth,h=c.height=innerHeight
 const x=this.x=clamp(this.x,-69000,69000),y=this.y=clamp(this.y,-70000,70000)
 g.fillStyle='#101f30';g.fillRect(0,0,w,h);g.save();g.translate(w/2,h/2);g.scale(z,z);g.translate(-x,-y)
 if(this.bg){
 g.fillStyle='#14516d';g.fill(this.bg.water)
 g.lineWidth=Math.max(.72/z,11);g.strokeStyle=z<.05?'#6b809b':'#546377';g.stroke(this.bg.roads)
 }
 if(z>.095)local(g,this.g.city,x,y,Math.min(5200,Math.max(w,h)/2/z),z)
 if(this.goal)route(g,this.g.P,this.goal,2e5,z)
 const t=this.target;point(g,t.x,t.z,'#ff673b',9/z);point(g,t.x,t.z,'#fff3d0',4/z)
 marker(g,this.g.P.x,this.g.P.z,this.g.P.angle,10/z);g.restore()
 g.textAlign='center';g.font='bold 14px Microsoft YaHei,sans-serif';g.lineWidth=4;g.strokeStyle='#09172a'
 let labels=[]
 for(let o of places){
 let a=w/2+(o.x-x)*z,b=h/2+(o.z-y)*z
 if(labels.some(([u,v])=>Math.abs(a-u)<70&&Math.abs(b-v)<32))continue
 labels.push([a,b]);g.strokeText(o.name,a,b-14);g.fillStyle='#e6e9eb';g.fillText(o.name,a,b-14)
 }
 $('dest').textContent=t.name+'  ·  '+meters(dist(this.g.P,t))
 }
}
