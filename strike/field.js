import {T,Batch,texture,gradient} from '../models.js?v=5'
import {asset,prepare,Scenery} from './art.js?v=1'
import {random,W,D,CAP} from './grounds.js?v=1'
import {skyline} from './sky.js?v=1'

const {sin,cos,PI}=Math
const warm=gradient('#ffb375'),aqua=gradient('#69e4ff')
const colors=[0xff7650,0x8fc7f6,0x729bff]
const cyan=0x52edf8,amber=0xffb239,red=0xff354e
export const teamTint=owner=>owner===1?cyan:owner===-1?red:0xffeb9c
export function loadField(id,fn){
 const names=['soldier','npc','med','case1','gate','slab.webp','normal.webp','arm.webp','sky.webp','sidearm',
  ...[['box','crane','ship','light'],['box','vent'],['vent','post','light']][id]]
 let done=0
 return Promise.all(names.map(n=>prepare(n).then(()=>fn?.(++done/names.length))))
}

function placard(g,text,x,y,z,w,h,turn=0,fill='#132738',fg='#e8efea'){
 const tex=texture(512,128,(p,W,H)=>{
  p.fillStyle=fill;p.fillRect(0,0,W,H)
  p.fillStyle=fg;p.font='900 76px Arial, Microsoft YaHei, sans-serif'
  p.textAlign='center';p.textBaseline='middle';p.fillText(text,256,66,466)
  p.fillStyle='#ff842f';p.fillRect(0,0,12,H)
  p.fillRect(494,0,18,H)
 })
 const plane=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:tex}))
 plane.material.userData.localMap=true
 plane.position.set(x,y,z);plane.rotation.y=turn;g.add(plane)
}
function halo(g,x,y,z,size,cool=false){
 const m=new T.Sprite(new T.SpriteMaterial({map:cool?aqua:warm,transparent:true,depthWrite:false,opacity:.36,blending:T.AdditiveBlending}))
 m.position.set(x,y,z);m.scale.set(size,size,1);g.add(m)
}

function paintDeck(k,boxes){
 return texture(1536,1536,(p,w,h)=>{
  const s=w/(2*W)
  p.fillStyle='#ffffff';p.fillRect(0,0,w,h)
  p.scale(s,h/(2*D));p.translate(W,D)
  p.lineWidth=.023;p.strokeStyle='#999'
  for(let x=-W;x<W;x+=5)for(let z=-D;z<D;z+=6)p.strokeRect(x,z,5,6)
  for(const o of boxes){
   p.save();p.shadowColor='#000d';p.shadowBlur=33;p.fillStyle='#282936'
   p.fillRect(o.l,o.t,o.w,o.d)
   p.shadowColor='#000b';p.shadowBlur=7;p.fillRect(o.l,o.t,o.w,o.d)
   p.restore()
  }
  p.lineWidth=.128;p.strokeStyle='#ee9c29'
  p.strokeRect(1-W,1-D,W*2-2,D*2-2)
  for(const a of [-1,1]){
   p.fillStyle='#e89e1d';p.fillRect(a*17.88,-D,.1,2*D)
   for(let z=-D;z<D;z+=.66){
    p.save();p.translate(a*18.56,z);p.rotate(.35);p.fillRect(-.39,-.13,.84,.23);p.restore()
   }
   for(let x of [3.15,9.4]){
    p.fillStyle='#ffc33e';p.fillRect(a*x,-22,.081,44)
    for(let i=-21;i<23;i+=3)p.fillRect(a*x+.22*a,i,.124,1.44)
   }
   for(const z of [-18,17]){
    p.fillStyle='#ea9d22'
    p.font='900 1.7px Arial';p.textAlign='center'
    p.fillText(['07','12','88'][k],a*12.8,z)
    p.fillRect(a*12.8-1.3,z+.25,2.6,.087)
   }
  }
  if(k===2){
   p.fillStyle='#889aac';p.beginPath();p.arc(0,0,4.73,0,PI*2);p.fill()
   p.strokeStyle='#ffaf23';p.lineWidth=.27;p.stroke()
   p.strokeStyle='#fff';p.lineWidth=.14;p.beginPath();p.arc(0,0,4.16,0,PI*2);p.stroke()
   p.fillStyle='#fff';p.font='bold 6px Arial';p.textAlign='center';p.fillText('H',0,2.1)
  }
  const r=random(33029)
  p.strokeStyle='#21243111'
  for(let j=0;j<104;j++){
   const x=r()*42-21,z=r()*46-23,t=r()*PI
   p.lineWidth=.036+r()*.17
   for(const side of [-1,1]){
    p.beginPath();p.arc(x,z,3.5+side*.57,t,t+.34+r()*.51);p.stroke()
   }
  }
 })
}
function deck(arena,reflect){
 const floor=new T.MeshPhongMaterial({map:asset('slab.webp'),normalMap:asset('normal.webp'),specular:0x46495a,shininess:27})
 floor.normalScale.set(.49,.49)
 const painted=paintDeck(arena.info.id,arena.boxes)
 floor.userData.marks=painted
 floor.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,{deck:{value:painted},mirrorImage:{value:reflect.rt.texture},mirrorUV:{value:reflect.mx},
   amount:reflect.amount,mask:{value:asset('arm.webp')},deckTint:{value:new T.Color(arena.info.id===0?0xaab7cb:0x9aaec5)}})
  sh.vertexShader='varying vec3 P;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n P=(modelMatrix*vec4(position,1.)).xyz;')
  sh.fragmentShader='varying vec3 P; uniform sampler2D deck,mask,mirrorImage; uniform vec3 deckTint; uniform mat4 mirrorUV;uniform float amount;\n'+sh.fragmentShader
  sh.fragmentShader=sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 paint=texture2D(deck,vec2(P.x/40.+.5,.5-P.z/48.)).rgb;
   float stripe=.93*smoothstep(.09,.32,paint.r-paint.b);
   diffuseColor.rgb*=paint*deckTint*1.29;
   diffuseColor.rgb=mix(diffuseColor.rgb,paint*.94,stripe);`)
   .replace('#include <opaque_fragment>',`
    vec3 eye=normalize(cameraPosition-P);
    float rough=texture2D(mask,vMapUv).g;
    float wet=smoothstep(.1,.86,.46+.17*sin(P.z*1.49+P.x*.61)+.16*sin(P.x*1.73-P.z*1.24)+.54*(.63-rough));
    vec4 q=mirrorUV*vec4(P,1.);
    vec2 coord=q.xy/q.w*.5+.5;
    vec2 edge=smoothstep(.0,.16,min(coord,1.-coord));
    vec2 jitter=texture2D(normalMap,vMapUv).rg-.5;
    float factor=(.14+.6*pow(1.-abs(eye.y),4.))*(.32+.65*wet)*amount*edge.x*edge.y*step(.01,q.w);
    vec3 gloss=texture2D(mirrorImage,clamp(coord+jitter*vec2(.065,.14)*(1.-wet*.6),.001,.999)).rgb;
    outgoingLight=mix(outgoingLight*(.9-.22*wet),gloss,min(.56,factor));
    #include <opaque_fragment>`)
 }
 const geo=new T.PlaneGeometry(2*W,2*D),uv=geo.getAttribute('uv')
 for(let i=0;i<4;i++)uv.setXY(i,uv.getX(i)*8,uv.getY(i)*9.6)
 const mesh=new T.Mesh(geo,floor);mesh.rotation.x=-PI/2;mesh.receiveShadow=true
 return mesh
}
function freight(o,scenery,b,emit,id){
 const {x,z,w,h,d,type}=o,turn=d>w
 if(type===0){
  scenery.add('box',x,0,z,w,h,d,id%2?PI:0,0xffffff,true,!turn)
  const col=id%2?0x10bbbd:0xfc913e
  for(const side of [-1,1]){
   for(const q of [-1,1]){
    emit.box(x+side*w*.49,h-.24,z+q*d*.49,.11,.13,.12,col)
   }
  }
 }else if(type===1){
  const xN=Math.max(1,Math.floor(w/1.15)),zN=Math.max(1,Math.floor(d/1.15))
  for(let i=0;i<xN;i++)for(let j=0;j<zN;j++){
   const X=x+(i+.5)*w/xN-w/2,Z=z+(j+.5)*d/zN-d/2
   scenery.add('case1',X,.06,Z,w/xN-.016,h-.06,d/zN-.016,(i+j)%2?PI:0,id%3?0xf6dda9:0xe3d7ce)
  }
  b.box(x,.063,z,w+.026,.126,d+.026,0x433735)
  for(const s of [-1,1])b.box(x+s*w*.36,h*.5,z,.067,h+.007,d+.03,0x383e48)
 }else if(type===2){
  const n=Math.ceil(Math.max(w,d)/2.4)
  for(let i=0;i<n;i++){
   const off=(i+.5)/n-.5
   scenery.add('gate',x+(turn?0:off*w),0,z+(turn?off*d:0),turn?w:w/n,h,turn?d/n:d,0,0xffffff,true,turn)
  }
  for(const s of [-1,1]){
   const a=x+(!turn?s*w*.38:0),e=z+(turn?s*d*.38:0)
   b.box(a,h-.1,e,turn?w+.02:.21,.22,turn?.21:d+.02,0xff922c)
   emit.box(a,h+.015,e,turn?.16:.11,.032,turn?.11:.16,0xffe282)
  }
 }else if(type===3){
  const X=turn?1:2,Z=turn?2:1
  for(let j=0;j<3;j++){
   const y=j*h/3
   b.box(x,y+.04,z,w,.084,d,0xda5e23)
   for(let a=0;a<X;a++)for(let l=0;l<Z;l++){
    const u=x+w*((a+.5)/X-.5),v=z+d*((l+.5)/Z-.5)
    scenery.add('case1',u,y+.082,v,w/X-.21,h/3-.165,d/Z-.21,0,j===1?0xa3c9df:0xefd0a5)
   }
  }
  for(const i of [-1,1])for(const j of [-1,1])b.box(x+i*(w/2-.04),h/2,z+j*(d/2-.04),.11,h,.11,0x446581)
  b.box(x,h-.04,z,w,.085,d,0xfe833d)
 }else{
  scenery.add('vent',x,0,z,w,h,d,0,0xffffff,true,turn)
  for(const i of [-1,1]){
   b.box(x,h*.36,z,w+.12,.04,d+.12,0x1f2a48)
   const X=x+i*(w/2-.16)
   b.pole(X,h-.06,z,.085,.18,0x19283c)
   emit.pole(X,h+.12,z,.078,.11,0xff4123)
  }
 }
}
function warehouse(g,props,steel,signs){
 const shadow=0x212d38,wall=0x385069
 for(const side of [-1,1]){
  for(let j=-1;j<=1;j++){
   const x=j*13,z=24.15*side
   steel.box(x,4.45,z,13.22,9,.2,wall)
   steel.box(x,2.53,z-.13*side,9.18,5.1,.17,shadow)
   for(let k=0;k<22;k++)steel.box(x,k*.207+.22,z-.19*side,8.91,.18,.15,k%3?0x596573:0x516679)
   placard(g,'沪 港    /    '+(j+12),x,5.61,z-.34*side,3.8,.92,side===1?PI:0)
   signs.box(x,4.99,z-.27*side,6.2,.066,.19,j===0?amber:cyan)
   for(let i=-4;i<=4;i++)signs.box(x+i*1.28,7.71,z-.19*side,1.14,1.39,.13,0x6495ad)
  }
  steel.box(20.15*side,4.45,0,.2,9,48,wall)
  for(let i=-22;i<24;i+=4){
   steel.box(20*side,4.5,i,.32,9,.17,shadow)
   steel.box(19.88*side,4.5,i,.13,9,.23,0xe37138)
   signs.box(19.97*side,6.8,i+1.9,.08,1.48,3.53,0x467994)
  }
 }
 steel.box(0,9.09,0,W*2,.18,D*2,shadow)
 for(let z=-20;z<=20;z+=8){
  steel.box(0,8,z,40,.3,.28,0x814835)
  for(let x=-16;x<=16;x+=8){
   steel.box(x,7.23,z,4.4,.23,.54,shadow)
   signs.box(x,7.08,z,4.18,.071,.47,0xe2faff)
   for(const s of [-1,1])steel.pole(x+s*1.6,7.3,z,.024,1.71,0x14212b)
   halo(g,x,7,z,3.5,true)
  }
 }
 for(const x of [-14,-7,7,14])steel.box(x,8.63,0,.2,.41,48,0x364a5c)
}
function waterfront(g,scenery,steel,emit,k){
 const night=k===2,coat=0x303d51
 for(const s of [-1,1]){
  for(let i=-23;i<=23;i+=2)steel.pole(W*s,0,i,.052,1.06,coat)
  for(let i=-19;i<=19;i+=2)steel.pole(i,0,D*s,.052,1.06,coat)
  for(const y of [.18,.59,1.025]){
   steel.box(W*s,y,0,.085,.069,D*2,coat)
   steel.box(0,y,D*s,W*2,.069,.085,coat)
  }
  steel.box(0,.335,D*s,W*2,.67,.22,0x556170);steel.box(W*s,.335,0,.22,.67,D*2,0x556170)
  for(let i=-18;i<20;i+=6){
   emit.box(i,.93,D*s,.49,.1,.17,night?red:amber)
   emit.box(W*s,.93,i,.17,.1,.49,night?red:amber)
  }
  for(let j of [-1,1]){
   scenery.add('light',s*20.42,0,j*20,1.57,13.4,1.57,0,0xffffff,false)
   emit.box(s*20.42,12.97,j*20,1.45,.27,1.26,0xe1f7ff)
   halo(g,s*20.42,12.84,j*20,6,true)
  }
 }
 if(!night){
  scenery.add('crane',-49,-.7,-17,27,30,56,-.46,0xffffff,false)
  scenery.add('ship',48,-6,4,21,30,111,.13,0xffffff,false)
  steel.box(-43,-1,-8,40,1.92,62,coat)
  const water=new T.Mesh(new T.PlaneGeometry(620,620),new T.MeshPhongMaterial({color:0x305b72,shininess:32,specular:0x8291ac}))
  water.rotation.x=-PI/2;water.position.y=-2;water.receiveShadow=false;g.add(water)
  for(let j=0;j<4;j++)for(const s of [-1,1]){
   scenery.add('box',s*29,.03,19-j*6.15,2.52,2.62,6.11,0,0xeab99e,false)
  }
 }else{
  scenery.add('post',-41,-12,-43,6.5,46,58,.57,0xffffff,false)
  for(let i=0;i<8;i++){
   emit.box(i*3-10.5,1.04,24,.57,.09,.1,red)
   halo(g,i*3-10.5,1.12,24,.88)
  }
 }
}
function ring(radius,width,color,alpha=1){
 const mesh=new T.Mesh(new T.RingGeometry(radius-width,radius,64),new T.MeshBasicMaterial({color,side:T.DoubleSide,transparent:alpha<1,opacity:alpha,depthWrite:false}))
 mesh.rotation.x=-PI/2;return mesh
}
function capPoint(g,p){
 const node=new T.Group(),band=ring(CAP,.118,cyan),inner=ring(CAP,.82,cyan,.096)
 g.add(node);node.position.set(p.x,.025,p.z)
 const post=new Batch()
 post.pole(0,0,0,.087,3.73,0x4c5a69,12,.044);post.pole(0,0,0,.42,.12,0x101a28,16,.26)
 post.ball(0,3.75,0,.098,0xffebbf,10)
 post.mesh(node,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide}))
 const tex=texture(256,160,(c,w,h)=>{
  c.fillStyle='white';c.fillRect(0,0,w,h);c.fillStyle='#0b1521'
  c.font='italic 1000 123px Arial';c.fillText(p.key,82,124)
  c.fillRect(0,0,w,9);c.fillRect(0,151,w,9)
  for(let i=0;i<3;i++)c.fillRect(15,48+i*22,34-7*i,13)
 })
 const banner=new T.Mesh(new T.PlaneGeometry(1.5,.93,8,1),new T.MeshBasicMaterial({map:tex,side:T.DoubleSide}))
 banner.material.userData.localMap=true
 banner.position.set(.8,3.12,0)
 node.add(banner,band,inner)
 return t=>{
  const col=teamTint(p.owner)
  for(let m of [band,inner,banner])m.material.color.set(col)
  const geo=banner.geometry.attributes.position
  for(let i=0;i<geo.count;i++){
   const x=geo.getX(i)
   geo.setZ(i,.107*(x+.75)*sin(5*t-5*x))
  }
  geo.needsUpdate=true
  inner.material.opacity=.13+.08*sin(t*4)
 }
}

export class Field{
 constructor(match,quality){
  this.id=match.info.id
  const id=this.id,g=this.group=new T.Group()
  const s=this.scene=new T.Scene()
  const lights=new Batch(),metal=new Batch(),props=new Scenery()
  s.add(g)
  s.background=new T.Color([0x9db0ca,0x132731,0x141f3e][id])
  s.fog=new T.FogExp2([0xc3958b,0x45637b,0x39486f][id],[.0059,.012,.0052][id])
  const sun=this.sun=new T.DirectionalLight([0xffdab2,0xade6ff,0x95ceff][id],[3.88,2.51,2.28][id])
  sun.position.set(...[[-17,16,-29],[13,36,-21],[25,32,-32]][id])
  sun.castShadow=true
  Object.assign(sun.shadow.camera,{left:-33,right:33,top:33,bottom:-33,near:.05,far:103})
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.mapSize.set(quality===2?1536:1024,quality===2?1536:1024)
  sun.shadow.bias=-.00032;sun.shadow.normalBias=.045
  const hemi=new T.HemisphereLight([0xb8d3ff,0xc2dfff,0x9eb8f6][id],[0xb298ac,0xb48670,0x9f689f][id],[1.85,2.02,1.6][id])
  s.add(sun,sun.target,hemi)
  this.lamp=new T.PointLight(0xff983c,0,6,2);s.add(this.lamp)
  this.lamps=[]
  for(const side of [-1,1]){
   const light=new T.PointLight(side===1?0x3ddfff:0xff5628,id===1?85:id===0?19:77,24,1.77)
   light.position.set(side*7,4.3,side*8)
   this.lamps.push(light);s.add(light)
  }
  const rt=new T.WebGLRenderTarget(8,8),mx=new T.Matrix4()
  this.reflect={rt,mx,amount:{value:1},camera:new T.PerspectiveCamera()}
  this.ground=deck(match.arena,this.reflect);g.add(this.ground)
  this.packs=[];this.flags=[]
  for(const [i,o] of match.arena.boxes.entries())freight(o,props,metal,lights,i)
  if(id===1)warehouse(g,props,metal,lights)
  else{skyline(g,id);waterfront(g,props,metal,lights,id)}
  props.flush(g)
  const solid=metal.mesh(g,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,shininess:28,specular:0x3e465a}))
  if(id===1)solid.castShadow=false
  lights.mesh(g,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide}))
  for(const q of match.arena.packs){
   const group=new T.Group(),kit=asset('med').model.clone(),c=ring(.78,.066,0x43ffd8)
   group.position.set(q.x,.035,q.z);c.position.y=.02
   kit.scale.setScalar(2.03);kit.traverse(o=>{o.castShadow=false})
   group.add(c,kit);g.add(group)
   this.packs.push({group,kit,q})
  }
  if(match.team)for(const f of match.arena.points)this.flags.push(capPoint(g,f))
  this.lastShadow=this.lastMirror=-1
 }
 draw(renderer,cam,t,quality){
  for(const {group,kit,q} of this.packs){
   group.visible=q.ready<=t;kit.rotation.y=t*1.29;kit.position.y=.39+.078*sin(3.3*t)
  }
  for(const update of this.flags)update(t)
  const ts=renderer.shadowMap
  ts.enabled=true;ts.type=T.PCFSoftShadowMap;ts.autoUpdate=false
  if(t-this.lastShadow>=[.16,.077,.033][quality]||t===0){this.lastShadow=t;ts.needsUpdate=true}
  const r=this.reflect,m=r.camera,rt=r.rt
  r.amount.value=quality===0?0:this.id===1?.67:1
  if(quality>0&&t-this.lastMirror>(quality===1?.11:.053)){
   const side=[0,384,602][quality],h=Math.floor(side/Math.max(1,cam.aspect))
   const w=Math.floor(cam.aspect*h)
   if(w!==rt.width||h!==rt.height)rt.setSize(w,h)
   const d=cam.getWorldDirection(new T.Vector3())
   m.position.copy(cam.position);m.position.y*=-1
   m.fov=cam.fov;m.aspect=cam.aspect;m.near=.065;m.far=790;m.up.set(0,-1,0)
   m.lookAt(m.position.x+d.x,m.position.y-d.y,m.position.z+d.z)
   m.updateProjectionMatrix();m.updateMatrixWorld()
   r.mx.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
   this.ground.visible=false
   // Render shadow maps from the real camera, never from underneath the deck.
   const refresh=ts.needsUpdate;ts.needsUpdate=false
   renderer.setRenderTarget(rt);renderer.render(this.scene,m);renderer.setRenderTarget(null)
   ts.needsUpdate=refresh
   this.ground.visible=true;this.lastMirror=t
  }
  renderer.render(this.scene,cam)
 }
 dispose(){
  for(const o of this.packs)o.kit.removeFromParent()
  this.group.traverse(o=>{
   if(o.isMesh)o.geometry?.dispose()
   const mat=o.material
   if(mat?.userData.localMap)mat.map.dispose()
   mat?.userData.marks?.dispose();mat?.dispose()
  })
  this.sun.shadow.dispose();this.reflect.rt.dispose()
 }
}
