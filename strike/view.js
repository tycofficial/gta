import {T,Batch,gradient} from '../models.js?v=5'
import {Match,eye} from './sim.js?v=1'
import {clamp,lerp,range,angle,wrap,CAP} from './grounds.js?v=1'
import {Field} from './field.js?v=1'
import {Unit} from './unit.js?v=1'
import {Hands,weapon} from './weapon.js?v=1'

const V=(...xyz)=>new T.Vector3(...xyz)
const {sin,cos,PI}=Math,point=V(),end=V()
const streak=new T.CylinderGeometry(.013,.006,1,5)
const tracer=new T.MeshBasicMaterial({color:0xffe48c,transparent:true,opacity:.94,depthWrite:false,blending:T.AdditiveBlending})
const ember=new T.MeshBasicMaterial({color:0xff661b,transparent:true,opacity:.96,depthWrite:false})
const blue=new T.MeshBasicMaterial({color:0x66f4ff,transparent:true,opacity:.81,depthWrite:false})
const shell=new T.CylinderGeometry(.016,.014,.066,6)
const brass=new T.MeshPhongMaterial({color:0xffbd55,specular:0xfad9a9,shininess:18})
const smoke=new T.SpriteMaterial({map:gradient('#ded2c6'),transparent:true,depthWrite:false,opacity:.39})
const bulletHole=new T.SpriteMaterial({map:gradient('#080707'),transparent:true,depthWrite:false,opacity:.84})
const up=V(0,1,0)
function line(node,a,b,width=1){
 node.position.copy(a).lerp(b,.5);point.subVectors(b,a)
 node.scale.set(width,point.length(),width)
 node.quaternion.setFromUnitVectors(up,point.normalize())
}

export class Preview{
 constructor(){
  const s=this.scene=new T.Scene()
  this.cam=new T.PerspectiveCamera(32,1,.02,8);this.cam.position.set(0,0,2)
  s.background=new T.Color(0x101e2b)
  const add=(c,v,x,y,z)=>{
   const l=new T.DirectionalLight(c,v);l.position.set(x,y,z);s.add(l)
  }
  add(0xfad4ad,3.35,1,2,3);add(0x7bcfff,4.85,-3,2,-3);add(0xff7a47,3.8,4,-1,-2)
  s.add(new T.HemisphereLight(0xb3d5ff,0xffd8bd,1.94))
  const plane=new T.Mesh(new T.PlaneGeometry(45,26),new T.ShaderMaterial({
   uniforms:{top:{value:0}},depthWrite:false,
   vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:`
    uniform float top;
    void main(){
     vec2 uv=gl_FragCoord.xy;
     float noise=fract(sin(dot(uv,vec2(73.1,31.13)))*1723.)*.003;
     vec3 col=vec3(.002,.007,.015)+noise;
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
    }`
  }))
  plane.position.z=-2;s.add(plane)
  this.pivot=new T.Group();s.add(this.pivot);this.guns=[];this.offset=0;this.drag=0
 }
 select(id){
  if(this.active)this.active.visible=false
  if(!this.guns[id]){
   const model=weapon(id)
   model.position.z=-[.136,.167,.24][id];model.position.y=.014
   this.pivot.add(model);this.guns[id]=model
  }
  this.active=this.guns[id];this.active.visible=true;this.id=id;this.offset=0;this.drag=0
 }
 draw(r,t,rect){
  if(!this.active||!rect.width||!rect.height)return
  const c=this.cam
  c.aspect=innerWidth/innerHeight;c.updateProjectionMatrix()
  const height=2*Math.tan(16*PI/180)*2
  const scale=Math.min(rect.width/[1.04,1.26,1.39][this.id],rect.height/[.51,.39,.58][this.id])*height/innerHeight
  this.pivot.scale.setScalar(scale)
  this.pivot.position.x=(rect.x+rect.width*.5-innerWidth/2)*height/innerHeight
  this.pivot.position.y=-(rect.y+rect.height*.5-innerHeight/2)*height/innerHeight+.008*sin(t*2)
  this.pivot.rotation.set(.12+.1*this.drag,1.19+this.offset+sin(t*.59)*.185,.064+cos(t*.7)*.026,'ZXY')
  r.shadowMap.enabled=false;r.render(this.scene,c)
 }
}

export class View{
 constructor(r){
  this.renderer=r;this.quality=1;this.hands=new Hands();this.preview=new Preview()
  this.camera=new T.PerspectiveCamera(63,1,.067,770)
  this.units=new Map();this.follow=[];this.fx=[];this.wallTime=0
 }
 resize(quality=0,scale=1){
  const w=innerWidth,h=innerHeight,mobile=navigator.maxTouchPoints>0||w<=900
  const maxpx=(mobile?[1240000,510000,1120000,2260000]:[2140000,960000,2180000,3880000])[quality]
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,quality===3?2:1.68,Math.sqrt(maxpx/(w*h)))*scale)
  this.renderer.setSize(w,h,false)
  this.quality=quality===1||quality===0&&scale<.78?0:quality===3?2:1
  this.camera.aspect=w/h
  this.camera.updateProjectionMatrix()
 }
 setup(m){
  this.clear()
  this.field=new Field(m,this.quality)
  this.eye=eye(m.player);this.flash=-1;this.wallTime=0;this.hands.fired=-5
  this.m=m;this.last=0
  this.draw(0)
 }
 clear(){
  if(!this.field)return
  this.field.dispose()
  for(const u of this.units.values())u.dispose()
  this.units.clear();this.fx.length=this.follow.length=0;this.field=null;this.m=null
 }
 effect(kind,node,life,v=null){
  if(this.fx.length>=90){const o=this.fx.shift();o.node.removeFromParent()}
  this.fx.push({kind,node,life,v,age:0});this.field.scene.add(node)
  return node
 }
 impact(target,flesh=false){
  const size=this.quality?5:2
  for(let k=0;k<size;k++){
   const v=V(Math.random()-.5,Math.random()-.1,Math.random()-.5).multiplyScalar(3)
   const spark=this.effect('spark',new T.Mesh(streak,k%3?tracer:ember),.12+.11*Math.random(),v)
   spark.position.copy(target);spark.scale.set(.64,.055+Math.random()*.14,.64);spark.quaternion.setFromUnitVectors(up,v.clone().normalize())
  }
  if(flesh)return
  if(this.quality){
   const puff=this.effect('smoke',new T.Sprite(smoke),.32,V(0,.65,0));puff.position.copy(target)
   puff.scale.setScalar(.32)
  }
  const mark=this.effect('mark',new T.Sprite(bulletHole),4)
  mark.position.copy(target).lerp(this.camera.position,.002)
  mark.scale.setScalar(.19)
 }
 event(e){
  if(e.type==='beam'){
   if(e.first){
    this.hands.fired=this.m.t;this.flash=this.m.t
    if(this.quality){
     const v=V(1.53,1.36,-.53).applyQuaternion(this.camera.quaternion)
     const c=this.effect('shell',new T.Mesh(shell,brass),.56,v)
     c.position.set(.197,-.157,-.434).applyQuaternion(this.camera.quaternion).add(this.camera.position)
    }
   }
   const offset=V(.071,-.103,-.901).multiplyScalar(1-this.m.zoom*.55)
   const from=offset.applyQuaternion(this.camera.quaternion).add(this.camera.position)
   const to=V().copy(e.to)
   const q=this.effect('beam',new T.Mesh(streak,tracer),.045)
   // A short arc towards the impact keeps the barrel and the sight visible.
   line(q,from.clone().lerp(to,.34),to,.52)
   if(e.solid)this.impact(e.to,e.hit)
  }else if(e.type==='impact'&&this.quality)this.impact(e.to)
 }
 draw(dt){
  const r=this.renderer,m=this.m,c=this.camera,p=m.player,t=m.t,f=this.field
  this.wallTime+=dt
  for(const [a,u] of this.units)if(!m.units.includes(a)){u.dispose();this.units.delete(a)}
  for(const a of m.units){
   if(!this.units.has(a)){
    const u=new Unit(a.role);this.units.set(a,u);f.scene.add(u.group)
   }
   this.units.get(a).update(a,t)
  }
  for(let i=this.fx.length-1;i>=0;i--){
   const q=this.fx[i],{node}=q
   q.age+=dt
   if(q.age>q.life){node.removeFromParent();this.fx.splice(i,1);continue}
   const frac=q.age/q.life
   if(q.v){
    node.position.addScaledVector(q.v,dt)
    if(q.kind!=='smoke')q.v.y-=dt*7
   }
   if(q.kind==='shell'){node.rotation.z+=dt*21;node.rotation.x+=dt*13}
   if(q.kind==='smoke')node.scale.setScalar(.62*sin(frac*PI))
   if(q.kind==='spark')node.scale.x=node.scale.z=1-frac
  }
  for(let i=0;i<Math.max(m.bullets.length,this.follow.length);i++){
   const b=m.bullets[i]
   if(!this.follow[i]){
    const n=new T.Mesh(streak,tracer);f.scene.add(n);this.follow.push(n)
   }
   const n=this.follow[i];n.visible=!!b
   if(!b)continue
   n.material=b.source.side===1?blue:ember
   end.copy(b.o).addScaledVector(b.v,-.042)
   line(n,end,b.o,1.72)
  }
  const ads=m.zoom
  const hand=1-ads,run=m.pace*hand
  const pain=Math.max(0,1-(t-m.lastHurt)/.38)
  const death=p.hp?0:clamp((this.wallTime-(m.doneAt||m.respawn-3))/.75,0,1)
  this.eye=lerp(this.eye,p.hp?eye(p):.41,1-Math.exp(-dt*25))
  c.position.set(p.x,this.eye+.028*run*Math.abs(sin(m.walk)),p.z)
  c.rotation.set(p.pitch+m.recoil+pain*.024*sin(t*52),-p.yaw,.008*sin(m.walk)*run+pain*.025*cos(t*27)+death*.31,'YXZ')
  const fov=c.aspect<1?81:65
  c.fov=Math.atan(Math.tan((fov+Math.max(0,run-.72)*16)*PI/360)/lerp(1,m.gun.zoom,ads))*360/PI
  c.updateProjectionMatrix();c.updateMatrixWorld()
  f.lamp.position.copy(c.position).addScaledVector(c.getWorldDirection(point),.76)
  f.lamp.intensity=4.6*clamp(1-(t-this.flash)/.094,0,1)
  f.draw(r,c,t,this.quality)
  this.hands.draw(r,m,c.aspect)
 }
}
