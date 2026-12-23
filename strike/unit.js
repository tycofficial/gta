import {T,Batch,gradient} from '../models.js?v=5'
import {asset} from './art.js?v=1'
import {clamp,lerp} from './grounds.js?v=1'

const V=(...p)=>new T.Vector3(...p)
const {PI,sin,cos}=Math
const smooth=(a,b,x)=>{const f=clamp((x-a)/(b-a),0,1);return f*f*(3-2*f)}
const rotation=(a,b)=>new T.Group().quaternion.setFromUnitVectors(a.clone().normalize(),b.clone().normalize())
let surface
// Pose the two arms independently. The original static mesh ships in a relaxed
// stance. The arms bend at the shoulder, elbow and wrist using blended weights.
function prepareBody(){
 const g=asset('soldier').model.children[0].geometry.clone()
 const points=g.attributes.position,normals=g.attributes.normal
 // Flood each hand up to the armpit. Some fingertips overlap the belt in
 // projection. A position threshold alone tears those triangles in the pose.
 const adj=Array.from({length:points.count},()=>[]),same=new Map(),handSet=new Set()
 const index=g.index.array
 for(let i=0;i<index.length;i+=3)for(let j=0;j<3;j++)
  adj[index[i+j]].push(index[i+(j+1)%3],index[i+(j+2)%3])
 const stack=[]
 for(let i=0;i<points.count;i++){
  if(points.getY(i)>.244)continue
  if(Math.abs(points.getX(i))>.32)stack.push(i)
  const pos=V().fromBufferAttribute(points,i).toArray().join()
  if(same.has(pos)){const k=same.get(pos);adj[i].push(k);adj[k].push(i)}
  same.set(pos,i)
 }
 while(stack.length){
  const i=stack.pop()
  if(handSet.has(i)||points.getY(i)>.244)continue
  handSet.add(i);stack.push(...adj[i])
 }
 for(const s of [-1,1]){
  const shoulder=V(.241*s,.46,-.065),elbow=V(.31*s,.178,-.051),hand=V(.342*s,-.039,.08)
  const joint=s<0?V(-.285,.256,.125):V(.221,.226,.14)
  const grip=s<0?V(-.135,.349,.305):V(-.008,.418,.506)
  const upper=rotation(elbow.clone().sub(shoulder),joint.clone().sub(shoulder))
  const lower=rotation(hand.clone().sub(elbow),grip.clone().sub(joint))
  for(let i=0;i<points.count;i++){
   const p=V().fromBufferAttribute(points,i),n=V().fromBufferAttribute(normals,i)
   const x=p.x*s,y=p.y
   if(x<0)continue
   const weight=y<=.244?+handSet.has(i):smooth(.169,.238,x)*(1-smooth(.46,.59,y))
   if(!weight)continue
   const bend=smooth(.258,.127,y)
   const posed=p.clone().sub(shoulder).applyQuaternion(upper).add(shoulder)
   const front=p.clone().sub(elbow).applyQuaternion(lower).add(joint)
   const lowerLength=grip.distanceTo(joint)/hand.distanceTo(elbow)
   front.sub(joint).multiplyScalar(lerp(1,lowerLength,smooth(.23,.03,y))).add(joint)
   if(y<-.068)front.lerp(grip,.48*smooth(-.068,-.165,y))
   posed.lerp(front,bend)
   p.lerp(posed,weight)
   const oriented=n.clone().applyQuaternion(upper).lerp(n.clone().applyQuaternion(lower),bend)
   n.lerp(oriented,weight).normalize()
   points.setXYZ(i,p.x,p.y,p.z);normals.setXYZ(i,n.x,n.y,n.z)
  }
 }
 g.translate(0,.9523,0)
 g.computeBoundingSphere()
 return g
}

const walkShader=`
 uniform vec4 stride;
 mat2 turn(float x) {float c=cos(x),s=sin(x);return mat2(c,s,-s,c);}
 vec3 animateBody(vec3 v, bool point){
  float s=sign(position.x);
  float gait=stride.x+s*1.570796;
  float knee=max(0.,-sin(gait))*.85*stride.y+.12*stride.y;
  float thigh=-cos(gait)*.655*stride.y-knee*.44;
  float legs=1.-smoothstep(.814,1.045,position.y);
  float calves=1.-smoothstep(.415,.612,position.y);
  vec2 hip=vec2(.96,-.036), joint=vec2(.544,-.018);
  float d=point?1.:0.;
  v.yz=mix(v.yz,turn(knee)*(v.yz-joint*d)+joint*d,calves);
  v.yz=mix(v.yz,turn(thigh)*(v.yz-hip*d)+hip*d,legs);
  float upper=smoothstep(.76,1.12,position.y);
  v.yz=mix(v.yz,turn(stride.z)*(v.yz-hip*d)+hip*d,upper);
  v.y+=d*upper*stride.w;
  return v;
 }
`
function gait(material,uniform){
 material.onBeforeCompile=sh=>{
  sh.uniforms.stride=uniform
  sh.vertexShader=walkShader+sh.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n objectNormal=animateBody(objectNormal,false);')
    .replace('#include <begin_vertex>','#include <begin_vertex>\n transformed=animateBody(transformed,true);')
  if(material.isMeshPhongMaterial){
   sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
    float rim=pow(1.-max(0.,dot(normalize(vViewPosition),normal)),3.);
    outgoingLight+=vec3(.08,.108,.14)*rim+vec3(.007,.006,.008);
    #include <opaque_fragment>`)
  }
 }
 material.customProgramCacheKey=()=> 'nightshift-stride'
}
const shine=gradient('#ffc357'),sh=gradient('#000000')
const roleProps=new Map()
function gear(role){
 if(roleProps.has(role))return roleProps.get(role).clone()
 const shell=new Batch(),bands=new Batch(),boss=role==='boss',heavy=boss||role==='guard'
 const tint=role==='mate'?0x37deff:boss?0xffae29:role==='rush'?0xff6125:0xff273e
 const group=new T.Group(),kevlar=0x212634
 // Visor, helmet band, shoulder markers, hard plates, radio and pouches.
 shell.box(0,.765,.082,.16,.064,.061,0x171c27)
 bands.box(0,.765,.114,.117,.012,.006,tint)
 for(let s of [-1,1]){
  shell.ball(s*.25,.427,-.019,.093,kevlar,14,1.13)
  bands.pole(s*.254,.402,-.014,.097,.029,tint,16,.094)
  bands.box(s*.139,.327,.163,.038,.08,.021,tint)
  shell.box(s*.125,.285,.151,.072,.184,.046,kevlar)
  for(let j=0;j<3;j++)shell.box(s*.12,.235+j*.038,.181,.061,.014,.01,0x424651)
  shell.box(.07*s,.114,.171,.117,.119,.057,0x242939)
  shell.box(.07*s,.157,.2,.11,.032,.014,0x495062)
  bands.ball(.06*s,.896,.151,.014,tint,10)
  if(heavy){
   shell.ball(.278*s,.441,-.012,.108,0x353b4c,14,1.03)
   bands.box(.275*s,.45,.094,.084,.018,.012,tint)
   shell.box(.12*s,.782,.018,.03,.098,.1,kevlar)
   shell.box(.099*s,.72,.067,.042,.059,.098,0x363e4c)
  }
 }
 bands.box(0,.23,-.205,.272,.041,.015,tint)
 shell.box(0,.243,-.153,.299,.33,.089,kevlar)
 for(let j=0;j<3;j++)shell.box(0,.29+j*.038,-.206,.25,.026,.022,0x3f4650)
 if(boss){
  for(let j=0;j<3;j++)bands.box(0,.655+j*.019,.113,.056+j*.026,.008,.008,tint)
  shell.box(0,.674,.076,.115,.068,.069,0x333a43)
 }
 const under=shell.mesh(group,new T.MeshPhongMaterial({side:T.DoubleSide,vertexColors:true,specular:0x414957,shininess:23}))
 under.castShadow=false
 bands.mesh(group,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
 const rifle=asset('npc').model.clone()
 rifle.position.set(-.113,.365,.291);rifle.rotation.y=.203
 group.add(rifle)
 roleProps.set(role,group)
 return group.clone()
}
const shadowMat=new T.MeshBasicMaterial({map:sh,transparent:true,depthWrite:false,opacity:.94})
const plane=new T.PlaneGeometry(1.68,1.1)
const flashMat=new T.SpriteMaterial({map:shine,transparent:true,blending:T.AdditiveBlending,depthWrite:false})
export class Unit{
 constructor(role){
  surface??=prepareBody()
  this.group=new T.Group()
  this.shadow=new T.Mesh(plane,shadowMat)
  this.shadow.rotation.x=-PI/2;this.shadow.position.y=.018
  this.root=new T.Group();this.group.add(this.root,this.shadow)
  const suit=asset('soldier').paint.clone()
  suit.color.set(role==='mate'?0x9bcaff:role==='boss'?0xffc478:role==='rush'?0xff9a6c:0xffb4ad)
  suit.specular.set(0x303440);suit.shininess=16
  const model=this.model=new T.Mesh(surface,suit)
  model.castShadow=true;model.receiveShadow=true
  this.stride={value:{x:0,y:0,z:0,w:0}}
  gait(suit,this.stride)
  model.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:3201})
  gait(model.customDepthMaterial,this.stride)
  this.rig=gear(role)
  this.rig.position.y=.95
  this.flash=new T.Sprite(flashMat)
  this.flash.position.set(0,.435,.925)
  this.rig.add(this.flash);this.root.add(model,this.rig)
  if(role==='boss')this.root.scale.set(1.18,1.035,1.18)
  else if(role==='guard')this.root.scale.set(1.1,1.015,1.1)
 }
 update(a,time){
  this.group.position.set(a.x,0,a.z);this.group.rotation.y=PI-a.yaw
  const t=!a.hp?clamp((time-a.dead)/.66,0,1):0
  this.group.visible=!t||time-a.dead<3.15
  if(!this.group.visible)return
  const fall=t*t*(3-2*t),flash=clamp(1-(time-(a.flash??-5))/.104,0,1)
  const lean=a.pace*.092+.035+sin(time*2.1+a.id)*.011-a.flinch*.66-flash*.069
  const bob=Math.abs(sin(a.walk))*.043*a.pace
  this.root.position.y=bob+.173*fall-(t?clamp((time-a.dead-2.8)*2,0,.7):0)
  this.root.rotation.x=fall*(-1.57+cos(a.id)*.015)
  this.root.rotation.z=fall*.19*sin(a.id*3.2)
  this.root.rotation.y=fall*.43*cos(a.id*1.68)
  this.shadow.scale.set(1,1+fall*2.3);this.shadow.position.z=-.85*fall
  const v=this.stride.value
  v.x=a.walk;v.y=a.pace*(1-fall);v.z=lean;v.w=-bob*.42
  this.rig.position.y=.9523+v.w;this.rig.rotation.x=lean
  this.flash.visible=!!a.hp&&(flash>0||!!a.ready)
  const glow=flash?.55*flash:.119+sin(time*28)*.049
  this.flash.scale.setScalar(glow)
  this.model.material.emissive.setRGB(a.flinch*2.36,a.flinch*.78,a.flinch*.38)
 }
 dispose(){
  this.group.removeFromParent();this.model.material.dispose();this.model.customDepthMaterial.dispose()
 }
}
