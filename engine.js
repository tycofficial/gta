import {T,Batch,basic,label,person,car} from './models.js?v=5'
import {hall} from './halls.js?v=5'
import {photoArrival} from './streets.js?v=5'
import {World} from './city.js?v=5'
import {City,clamp,dist,mix,hash,nearest} from './geo.js?v=5'
import {coachModel,nextBus,stopPosition} from './transit.js?v=5'
import {contact,solid} from './contacts.js?v=5'
const pi=Math.PI,{sin,cos}=Math
const angleDiff=(a,b)=>Math.atan2(sin(a-b),cos(a-b))
const paints=[0xb9d0ed,0xf53922,0x26c1b0,0xffac2e,0x4945a1,0xf5ebde]
function room(o){
 const s=new T.Scene(),g=new Batch(),walls=[0x744746,0x3d6874,0x6a4e62,0x554241][o.idx%4],cream=0xffd494,wood=0x8c5741,trim=0x322b3d
 s.background=new T.Color(walls)
 for(let i=-5;i<5;i++)for(let j=-6;j<6;j++)g.box(i+.5,-.1,j+.5,.99,.19,.99,(i+j)%2?0x987461:0x906c5a)
 g.box(0,2.5,6,10,5,.12,walls);g.box(0,5,0,10,.1,12,0x65545b)
 const shop=o.category
 const lounge=shop===1||shop===2||shop===3
 for(let sign of [-1,1]){
 g.box(5*sign,2.5,0,.15,5,12,walls)
 if(lounge||shop===6){
 for(let j=-3;j<=3;j+=3){
 g.box(4.91*sign,2.24,j,.15,2.48,2.6,trim)
 for(let a of [-1,1])for(let b of [-1,1])g.box(4.8*sign,2.24+.53*b,j+.59*a,.09,1,1.1,b>0?0x916da2:0xdc9372)
 g.box(4.72*sign,1,j,.22,.12,2.77,cream)
 }
 }else for(let j=-4;j<=4;j+=2){
 g.box(4.7*sign,1.35,j,.56,2.62,1.96,wood)
 for(let r=0;r<4;r++){
 g.box(4.6*sign,r*.57+.33,j,.86,.08,2,trim)
 for(let k=0;k<6;k++){
 let h=hash(j+k,r+o.x),c=[0xa7452a,0x56847b,0xeaa445,0xffde98,0x304974][Math.floor(h*5)]
 if(shop!==6&&shop!==5)g.box(4.35*sign,r*.57+.49+h*.1,j-.76+k*.3,.32,.22+h*.2,.23,c)
 else g.pole(4.32*sign,r*.57+.39,j-.76+k*.3,.109,.18+h*.26,c,7)
 }
 }
 }
 g.pole(2.97*sign,0,4.8,.3,.64,wood,10,.48)
 for(let i=0;i<7;i++)g.ball(2.97*sign+sin(i)*.35,1.11+hash(i,o.x),4.8+cos(i)*.35,.32,0x417156,8,1.73)
 for(let j=-3;j<6;j+=4){
 g.pole(2*sign,3.86,j,.025,1.14,trim)
 g.pole(2*sign,3.62,j,.49,.38,0xcc5134,14,.18)
 g.ball(2*sign,3.61,j,.22,0xfffbe2,10)
 }
 if(lounge){
 g.box(3.37*sign,.31,.25,1.06,.58,3.42,trim);g.box(3.87*sign,.75,.25,.25,.92,3.5,0x683047)
 for(let i=-1;i<=1;i++)g.box(3.24*sign,.62,.25+i*1.11,.84,.15,1.09,0xbd6459)
 for(let i of [-1,1])g.box(3.37*sign,.76,.25+i*1.64,1.05,.24,.21,wood)
 g.box(2.15*sign,.26,.25,.72,.38,1.7,wood);g.box(2.15*sign,.49,.25,.82,.09,1.78,cream)
 g.pole(2.15*sign,.56,.2,.09,.3,0x267591)
 for(let i=-2;i<=2;i++)g.ball(2.15*sign+i*.044,.86+hash(i,sign)*.2,.16+i*.05,.084,0xfe4d34)
 }else if(shop===5){
 for(let j=-1;j<=1;j++){
 g.pole(2.94*sign,0,j*1.14,.54,.55,trim,16)
 g.pole(2.94*sign,.56,j*1.14,.32,.06,0xbbcce0,16)
 }
 }else if(shop===6){
 g.pole(2.88*sign,0,.4,.09,.69,trim);g.pole(2.88*sign,.69,.4,.75,.08,wood,18)
 for(let t of [-1,1]){g.pole(2.88*sign,0,.4+t,.32,.41,trim);g.pole(2.88*sign,.41,.4+t,.35,.1,0xc55e3d)}
 }else{
 g.box(3.14*sign,.43,0,1.16,.78,3,trim)
 g.box(3.14*sign,.89,0,1.26,.15,3.12,cream)
 for(let i=0;i<5;i++){g.box(3.14*sign,1.15,i*.55-1,.69,.42,.42,0x9f3a3d)}
 }
 }
 g.box(0,.48,3.12,4.23,.95,.8,wood)
 g.box(0,1.02,3.12,4.52,.13,1,trim)
 g.box(-1.45,1.28,3.14,.68,.42,.29,0x253046)
 g.box(-1.45,1.28,2.98,.6,.31,.03,0x58d3c9)
 for(let i=0;i<9;i++)g.box(-1.91+i*.48,.46,2.69,.036,.88,.06,cream)
 for(let i=0;i<4;i++){g.pole(1.71-.26*i,1.07,2.97,.084,.23,0xe6c99c)}
 g.box(0,.014,-1,3.46,.027,4.96,0x8e3440)
 for(let i of [-1,1])g.box(1.55*i,.035,-1,.04,.01,4.8,cream)
 if(lounge){for(let i=0;i<17;i++)g.box(-3.2+i*.4,2.45,5.91,.12,4.9,.083,wood)}
 g.mesh(s)
 const sign=label(o.name,'#ffedc5','#812e27');sign.position.set(0,2.7,5.89);sign.rotation.y=pi;s.add(sign)
 const bulb=new T.PointLight(0xffbe88,51,10,1.7)
 bulb.position.set(-1.98,3.51,2);s.add(bulb)
 const bulb2=new T.PointLight(0xffddb9,30,9,1.7)
 bulb2.position.set(1.94,3.55,-2.8);s.add(bulb2)
 const person1=person(o.idx);person1.position.set(0,0,4.03);person1.rotation.y=pi;s.add(person1)
 s.add(new T.HemisphereLight(0xe8eaff,0xe9b698,1.42))
 return {s,person1,sign}
}
export class Game{
 constructor(canvas,renderer){
 this.renderer=renderer||new T.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'})
 this.camera=new T.PerspectiveCamera(63,1,.21,3700)
 this.city=new City();this.world=new World(this.city);this.scene=this.world.scene
 this.car=car(undefined,true);this.player=person(0,true)
 this.world.game=this
 this.bus=coachModel();this.bus.visible=false;this.coach=false
 this.scene.add(this.car,this.player,this.bus)
 this.P={x:-380,z:249,angle:-3.02};this.park={...this.P};this.vel=0;this.time=0;this.camMode=0;this.orbit=0;this.pitch=0;this.camY=0;this.walk=0;this.drive=true;this.jump=0;this.vy=0;this.indoor=null
 this.paint=0;this.quality=0;this.scale=1;this.keys=new Set();this.collision=0
 const ring=new T.Mesh(new T.RingGeometry(4.3,4.82,50),new T.MeshBasicMaterial({side:T.DoubleSide,color:0xffba32}))
 ring.rotation.x=-pi/2;ring.position.y=.15
 const beacon=new T.Mesh(new T.CylinderGeometry(4.5,4.5,10,36,1,true),new T.MeshBasicMaterial({color:0xff9935,transparent:true,opacity:.16,depthWrite:false,side:T.DoubleSide}))
 beacon.position.y=5
 this.goal=new T.Group();this.goal.add(ring,beacon);this.scene.add(this.goal)
 this.size()
 }
 switchVehicle(){
 if(this.indoor||Math.abs(this.vel)>1)return false
 if(!this.coach){
 const w=this.waiting
 if(!w||dist(this.P,w)>34)return false
 Object.assign(this.P,{x:w.x,z:w.z,angle:w.angle})
 this.coach=true;this.waiting=null;this.car.visible=false;this.bus.visible=true
 }else{
 Object.assign(this.P,this.park);this.car.visible=true;this.bus.visible=false;this.coach=false
 }
 this.park={...this.P};this.drive=true;this.vel=this.orbit=this.pitch=this.jump=this.vy=0
 this.camMode=0;this.camY=this.P.angle;this.sweep=false;this.looking=0
 return true
 }
 repaint(){
 this.paint=(this.paint+1)%paints.length
 this.car.removeFromParent()
 this.car.traverse(m=>{m.geometry?.dispose();if(m.material?.transparent)m.material.dispose()})
 this.car=car(paints[this.paint],true);this.car.visible=!this.coach;this.scene.add(this.car)
 return ['冰川银','海棠红','松石绿','琥珀黄','鸢尾紫','珍珠白'][this.paint]
 }
 size(){
 const w=innerWidth,h=innerHeight;this.camera.aspect=w/h
 const handheld=navigator.maxTouchPoints>0||w<=900
 const pixelLimit=(handheld?[1150000,560000,1120000,2300000]:[2220000,850000,2070000,4200000])[this.quality]
 this.renderer.setPixelRatio(Math.min(devicePixelRatio,this.quality===3?2:1.65,Math.sqrt(pixelLimit/w/h))*this.scale)
 this.renderer.setSize(w,h,false);this.camera.updateProjectionMatrix()
 this.world.detail=[1,0,1,2][this.quality]
 }
 async go(point,exact=false){
 // Keep the old district playable if a download fails. Retire it only after a valid landing.
 const c=(this.city.parts.size>6&&dist(this.P,point)>2600)?new City():this.city
 await c.around(point.x,point.z,1100)
 const near=(point.road&&c.road(point.x,point.z,45,4,point.name))||c.road(point.x,point.z,35,4)
 let r=photoArrival(c,point)||near||c.road(point.x,point.z,950,7)||c.road(point.x,point.z,950,4)
 if(!r)return false
 if(point.bus){
 const lane=stopPosition(c,point)?.lane
 if(lane){
 const u=Math.sin(lane.angle),v=Math.cos(lane.angle)
 for(let gap of [12,10,15]){
 const x=lane.x-gap*u,z=lane.z-gap*v
 if(!solid(c,x,z,lane.angle,1)){r={x,z,angle:lane.angle};break}
 }
 }
 }
 if(this.city!==c){
 this.city=this.world.city=c;this.world.last=''
 for(const n of [...this.world.people,...this.world.traffic])n.r=null
 }
 if(this.indoor)this.leave()
 const P=this.P
 P.x=exact?point.x:r.x;P.z=exact?point.z:r.z;P.angle=point.angle??r.angle
 this.park={...P};this.drive=true;this.vel=this.orbit=this.pitch=this.jump=this.vy=0;this.camY=P.angle
 this.arrival=null;this.looking=0;this.sweep=false;this.waiting=null;this.coach=false;this.bus.visible=false;this.car.visible=true
 for(let u of this.world.actors){u.r=null;u.m.visible=false;u.pause=0}
 if(point.kind===1||point.kind===2){
 const door=c.features(point.x,point.z,40).find(q=>q.name===point.name)
 if(door)this.arrival={...P,door}
 }
 if(point.building&&!this.arrival){
 const door=c.at(point.x,point.z)?.b.find(o=>o.name===point.name&&point.x>=o.l-5&&point.x<=o.r+5&&point.z>=o.t-5&&point.z<=o.b+5)||c.building(point.x,point.z,1.5)
 if(door){
 // On long blocks the footprint centroid can be well over 100 m from the curb.
 const a=door.a
 let d2=Infinity
 for(let i=2;i<a.length;i+=2)d2=Math.min(d2,nearest(P.x,P.z,a[i-2],a[i-1],a[i],a[i+1]))
 if(d2<=(r.look?100:55)**2)this.arrival={...P,door}
 }
 }
 if(this.arrival?.door.school||this.arrival?.door.civic)r.look={x:point.x,z:point.z,h:8}
 if(r.look){
 const target=r.look
 this.orbit=angleDiff(Math.atan2(target.x-P.x,target.z-P.z),P.angle)
 this.pitch=-clamp(target.h/(dist(target,P)+8)*.42,.28,.76)
 this.looking=3600;this.sweep=true
 }
 this.world.update(P.x,P.z);this.draw(0)
 return true
 }
 reset(){
 const P=this.P
 if(this.indoor)this.leave()
 const r=this.city.road(P.x,P.z,1800,7)||this.city.road(P.x,P.z,1800,4)
 if(!r)return false
 P.x=r.x;P.z=r.z;P.angle=this.camY=r.angle;this.orbit=this.pitch=this.vel=this.vy=this.jump=0
 this.park={...P};this.drive=true
 return true
 }
 toggle(){
 if(this.indoor)return '离开室内后再上车'
 if(this.drive){
 if(Math.abs(this.vel)>5)return '请先减速停车'
 this.park={...this.P};this.vel=0;this.drive=false
 const d=this.coach?2.16:1.8,long=this.coach?5.9:3.1
 let clear=false
 for(let [side,along] of [[-d,0],[d,0],[-d,1.15],[d,1.15],[-d,-1.15],[d,-1.15],[0,-long],[0,long]]){
 const x=this.P.x+cos(this.P.angle)*side+sin(this.P.angle)*along,z=this.P.z-sin(this.P.angle)*side+cos(this.P.angle)*along
 if(!this.city.blocked(x,z,.3)&&!contact(this.world,x,z,this.P.angle,0)){this.P.x=x;this.P.z=z;clear=true;break}
 }
 if(!clear){this.drive=true;return '两侧被挡住了，请往前移一点再下车。'}
 const visit=this.arrival
 this.camY=visit&&dist(visit,this.P)<7?Math.atan2(visit.door.x-this.P.x,visit.door.z-this.P.z):this.P.angle
 this.orbit=this.pitch=0
 }else{
 if(dist(this.P,this.park)>5)return '靠近跑车，或使用召车功能'
 Object.assign(this.P,this.park);this.drive=true;this.camY=this.P.angle;this.orbit=this.pitch=this.vy=this.jump=0
 }
 }
 enter(o){
 this.indoor={...(hall(o)||room(o)),o,x:0,z:-2.9,angle:0};this.orbit=this.pitch=this.vel=this.jump=this.vy=0
 this.indoor.s.add(this.player)
 }
 leave(){
 this.scene.add(this.player)
 const r=this.indoor
 r.s.traverse(m=>{
 m.geometry?.dispose()
 if(m.material?.userData.room||m===r.sign){
 m.material.userData.retired=true;m.material.map?.dispose();m.material.dispose()
 }else if(m.material?.transparent)m.material.dispose()
 })
 this.indoor=null;this.orbit=0;this.camY=this.P.angle
 }
 steer(dx,dy){
 if(this.indoor){
 const r=this.indoor
 if(r.photos){r.tilt=clamp(r.tilt-dy*.005,-.33,1.41);r.yaw=clamp(r.yaw-dx*.005,-1.22,1.22)}
 return
 }
 if(this.coach&&this.drive&&this.camMode===2)return
 if(this.drive)this.orbit-=dx*.005
 else this.camY-=dx*.005
 this.pitch=clamp(this.pitch+dy*.005,-1.12,.8);this.looking=1.8;this.sweep=false
 }
 step(dt){
 const P=this.P,k=this.keys,pressed=(a,b)=>k.has(a)||k.has(b)
 this.gasTime=k.has('KeyW')?(this.gasTime||0)+dt:0
 let vert=clamp(+pressed('KeyW','ArrowUp')-pressed('KeyS','ArrowDown')+(this.walkInput||0),-1,1)
 let side=clamp(+pressed('KeyD','ArrowRight')-pressed('KeyA','ArrowLeft')+(this.steerInput||0),-1,1)
 const power=Math.min(1,Math.hypot(vert,side))
 const boost=pressed('ShiftLeft','ShiftRight')||this.gasTime>1.7||(!this.drive&&Math.hypot(this.walkInput||0,this.steerInput||0)>.93)
 const brake=k.has('Space')||this.stopExit
 if(this.stopExit){side=vert=0;if(Math.abs(this.vel)<.35){this.vel=0;this.onExit?.();return}}
 this.time+=dt;this.looking-=dt;this.collision-=dt
 if(this.indoor){
 const r=this.indoor
 if(this.approach){
 if(r.photos)r.tilt=r.yaw=0
 if(Math.abs(r.x)>.07){side=Math.sign(r.x);vert=0}
 else if(r.z<1.54){vert=1;side=0}
 else this.approach=false
 }
 const X=r.x-side*dt*2.85,Z=r.z+vert*dt*2.85
 if(!(Math.abs(X)>1.9&&Math.abs(Z-.15)<1.72))r.x=clamp(X,-3.83,3.83)
 if(!(Math.abs(r.x)>1.9&&Math.abs(Z-.15)<1.72))r.z=clamp(Z,-4.1,2.24)
 if(vert||side){r.angle=Math.atan2(-side,vert);this.walk+=dt*9}
 this.player.userData.walk(this.walk,vert||side?.52:0)
 return
 }
 const initial=P.angle
 let dx=0,dz=0
 if(this.drive){
 const sign=Math.sign(this.vel)
 if(brake)this.vel=sign*Math.max(0,Math.abs(this.vel)-dt*22)
 else if(vert)this.vel+=dt*vert*(sign&&sign!==vert?18:boost?13:8.5)
 else this.vel=sign*Math.max(0,Math.abs(this.vel)-dt*3.1)
 this.vel=this.coach?clamp(this.vel,-6,22):clamp(this.vel,-11,boost?52:40)
 if(this.stopAt&&vert>0&&!side&&this.vel>0){
 const d=dist(P,this.stopAt)
 if(d<55&&Math.abs(angleDiff(Math.atan2(this.stopAt.x-P.x,this.stopAt.z-P.z),P.angle))<1.36)
 this.vel=Math.min(this.vel,Math.sqrt(Math.max(0,d-6)*23))
 }
 const speed=Math.abs(this.vel)
 if(side)this.lastSteer=.45
 else this.lastSteer=Math.max(0,(this.lastSteer||0)-dt)
 if(!this.coach&&this.assist&&!side&&!this.lastSteer&&this.vel>2&&Math.abs(P.x+420)<86&&P.z>-655&&P.z<285&&Math.abs(cos(P.angle))>.79){
 const north=cos(P.angle)<0
 const aim=P.z+(north?-1:1)*(9+speed*.43)
 const lane=[[-642,-392],[-537,-420],[-509,-426],[-458,-424],[-295,-396],[-204,-408],[-120,-420],[-60,-417],[27,-407],[128,-396],[199,-389],[254,-379],[332,-343]]
 let i=1
 while(i<lane.length-1&&lane[i][0]<aim)i++
 const A=lane[i-1],B=lane[i],X=mix(A[1],B[1],(aim-A[0])/(B[0]-A[0]))
 const correction=angleDiff(Math.atan2(X-P.x,aim-P.z),P.angle)
 P.angle+=clamp(correction*6,-1.08,1.08)*dt
 }
 if(side&&speed<.5&&!vert)P.angle-=side*dt*1.25
 else P.angle-=side*dt*(this.coach?.64:1)*clamp(this.vel/4,-1,1)*(brake?2.35:1.51-.015*speed)
 this.camY+=angleDiff(P.angle,this.camY)*(1-Math.exp(-dt*7.5))
 if(this.looking<=0||this.sweep&&vert)this.orbit*=Math.exp(-dt*(this.sweep&&!vert?1.8:4))
 if(vert&&this.pitch<0){this.pitch*=Math.exp(-dt*5);if(this.sweep)this.looking=0}
 if(Math.abs(this.orbit)<.01)this.sweep=false
 dx=sin(P.angle)*this.vel*dt;dz=cos(P.angle)*this.vel*dt
 const auto=this.coach?this.bus:this.car
 for(let wheel of auto.userData.wheels)wheel.rotateY(dt*this.vel*2.8)
 for(let l of auto.userData.lights)l.material.opacity=brake||vert<0?1:.48
 }else{
 let speed=(boost?7.5:4.5)*power
 if(vert||side){
 const desired=this.camY+Math.atan2(-side,vert)
 P.angle+=angleDiff(desired,P.angle)*(1-Math.exp(-dt*17))
 dx=sin(desired)*speed*dt;dz=cos(desired)*speed*dt;this.walk+=dt*speed*2.24
 }
 if(brake&&this.jump===0)this.vy=4.8
 this.vy-=dt*12;this.jump=Math.max(0,this.jump+this.vy*dt)
 this.player.userData.walk(this.walk,this.jump>0?.8:vert||side?boost?.95:.59:0)
 }
 const type=this.drive?(this.coach?2:1):0
 if(dx||dz||this.drive&&initial!==P.angle){
 const x=P.x+dx,z=P.z+dz
 const hit=contact(this.world,x,z,P.angle,type)
 const wall=solid(this.city,x,z,P.angle,type)
 if(!hit&&!wall){P.x=x;P.z=z}
 else{
 if(hit?.m){
 hit.pause=this.time+.36
 if(hit.body===0){hit.dir*=-1;hit.m.userData.walk(0,0)}
 }
 if(this.drive){
 P.angle=initial;this.hit();this.vel*=hit?.body===0?0:-.1
 if(hit&&this.onContact&&this.time>(this.nextContact||0)){this.nextContact=this.time+2;this.onContact(hit.body===0)}
 }else{
 const free=(x,z)=>!solid(this.city,x,z,P.angle,0)&&!contact(this.world,x,z,P.angle,0)
 if(free(x,P.z))P.x=x
 else if(free(P.x,z))P.z=z
 }
 }
 }
 }
 hit(){if(this.collision<0&&Math.abs(this.vel)>4){this.collision=.46;this.onhit?.()}}
 draw(dt){
 const P=this.P,c=this.camera,room=this.indoor
 this.player.visible=!this.drive;let fov=61
 if(room){
 this.player.position.set(room.x,.05,room.z);this.player.rotation.y=room.angle
 room.person1.rotation.y=pi+Math.sin(this.time*1.4)*.17
 if(room.photos){
 const angle=room.tilt-.14
 c.position.set(room.x*.73,2.6,room.z-3.54)
 c.lookAt(c.position.x+sin(room.yaw)*cos(angle),c.position.y+sin(angle),c.position.z+cos(room.yaw)*cos(angle))
 fov=65
 }else{
 c.position.set(room.x*.7,3.1,room.z-3.94);c.lookAt(room.x,1,room.z+1.7)
 fov=72
 }
 }else{
 this.world.update(P.x,P.z)
 nextBus(this);this.world.simulate(P,dt,this.time);if(!this.drive)this.world.lightsAt(this.park)
 const park=this.drive?P:this.park
 const active=this.coach?this.bus:this.car
 active.position.set(park.x,.111,park.z);active.rotation.y=park.angle
 this.player.position.set(P.x,.1+this.jump,P.z);this.player.rotation.y=P.angle
 const a=this.camY+this.orbit,v=Math.abs(this.vel)
 let back=this.drive?[7.95,13.6,.05][this.camMode]:[4.6,8.2,2.6][this.camMode],height=this.drive?[3.32,8.2,1.52][this.camMode]:[2.48,5.25,1.9][this.camMode]
 const cockpit=this.coach&&this.drive&&this.camMode===2
 const {cab,shell,faces,wheel}=this.bus.userData
 cab.visible=cockpit;shell.visible=!cockpit
 for(const f of faces)f.visible=!cockpit
 if(cockpit)wheel.rotation.z=(this.steerInput||0)*-.95
 if(this.coach&&this.drive){back=[13.8,20,-3.93][this.camMode];height=[5.45,10.8,2.226][this.camMode]}
 const dirX=sin(a),dirZ=cos(a)
 for(let d=.75;d<back;d+=.45)if(this.city.building(P.x-dirX*d,P.z-dirZ*d,.15)){back=Math.max(.6,d-.45);break}
 let shake=Math.min(.05,Math.max(0,this.collision)*.108)
 c.position.set(P.x-dirX*back,height+Math.max(-.17,this.pitch)*back+shake*Math.sin(this.time*83)+this.jump*.53,P.z-dirZ*back)
 const ahead=cockpit?20:this.coach&&this.drive?12:this.drive?5.8:2.4
 const up=(back+ahead)*Math.max(0,-this.pitch-.08)
 c.lookAt(P.x+dirX*ahead,(this.drive?1.19:1.29+this.jump*.5)+up,P.z+dirZ*ahead)
 if(cockpit){c.position.x+=.32*dirZ;c.position.z-=.32*dirX}
 fov=(cockpit?76:this.drive?62+v*.33:61)+(innerWidth<innerHeight?11:0)
 this.world.sky.position.copy(c.position);this.world.terrain.position.set(Math.round(P.x/8)*8,-.04,Math.round(P.z/8)*8)
 }
 if(Math.abs(c.fov-fov)>.05){c.fov=fov;c.updateProjectionMatrix()}
 if(room)this.renderer.render(room.s,c)
 else this.world.sun.render(this.renderer,c,P,this.time,this.world.detail)
 }
}
