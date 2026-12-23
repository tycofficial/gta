import {T,Batch,texture,gradient} from '../models.js?v=5'
import {asset} from './art.js?v=1'
import {clamp,lerp} from './grounds.js?v=1'
import {arms} from './sim.js?v=1'
const {sin,cos,PI}=Math
const V=(...v)=>new T.Vector3(...v)
const iron=0x2d3743,edge=0x616979,rubber=0x121820,ink=0x09121a
const detail=new T.MeshPhongMaterial({vertexColors:true,specular:0x768499,shininess:37,side:T.DoubleSide})
const cloth=new T.MeshPhongMaterial({vertexColors:true,specular:0x273449,shininess:12,side:T.DoubleSide})
const glow=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const muzzle=gradient('#ff9241')
const optics=[.147,.096,.153,.082]
const offhands=[.294,.365,.325,.01]
export const gunParts=['rifle','shotgun','rifle','sidearm']
function engraved(shader){
 shader.vertexShader='varying vec3 local;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n local=position;')
 shader.fragmentShader='varying vec3 local;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
  // A cool reflected skylight along the receiver and a fine stippled finish.
  vec3 I=normalize(vViewPosition);
  vec3 ray=reflect(-I,normal);
  float fres=pow(1.0-max(0.0,dot(I,normal)),3.0);
  float grain=fract(52.982*fract(dot(floor(local.xy*2600.+local.z*4100.),vec2(.06711056,.00583715))));
  vec3 band=mix(vec3(.06,.088,.18),vec3(.45,.66,.87),smoothstep(.03,.5,ray.y));
  outgoingLight*=.90+grain*.17;
  outgoingLight+=band*(.025+.16*fres)+vec3(.09,.056,.027)*pow(max(0.,dot(ray,normalize(vec3(.5,.38,.1)))),18.);
  #include <opaque_fragment>`)
}
function ring(batch,x,y,start,end,r,R,col,n=32){
 for(let i=0;i<n;i++){
  const at=(j,d,z)=>[x+d*sin(j*2*PI/n),y+d*cos(j*2*PI/n),z]
  batch.quad(at(i,r,start),at(i+1,r,start),at(i+1,R,end),at(i,R,end),col,.79+.21*cos(i*2*PI/n))
 }
}
function sleeve(batch,a,b,r,R,c,n=14){
 const first=V(...a),dr=V(...b).sub(first).normalize(),x=V(0,1,0)
 if(Math.abs(dr.y)>.92)x.set(1,0,0)
 const z=x.cross(dr).normalize(),y=dr.clone().cross(z).normalize()
 function point(p,j,s){
  const ang=j*2*PI/n
  return V(...p).addScaledVector(y,s*cos(ang)).addScaledVector(z,s*sin(ang)).toArray()
 }
 for(let i=0;i<n;i++)batch.quad(point(a,i,r),point(b,i,R),point(b,i+1,R),point(a,i+1,r),c)
}
function optic(b,light,id){
 const y=optics[id],c=arms[id].color
 const scope=id===2
 const base=y-(scope?.052:.048)
 if(id!==3){
  b.box(0,base+.005,.055,.041,.016,.103,iron)
  for(const s of [-1,1]){
   b.box(.019*s,base+.004,.052,.008,.014,.11,rubber)
   for(let i=0;i<7;i++)b.box(.023*s,base+.005,.01+i*.013,.005,.008,.006,edge)
  }
 }
 if(id===3)return
 if(id===1){
  for(const s of [-1,1]){
   b.box(.018*s,y-.012,.077,.006,.026,.021,rubber)
   light.box(.018*s,y-.004,.065,.003,.004,.002,c)
  }
  b.box(0,.072,.625,.005,.023,.01,iron)
  light.ball(0,.084,.62,.0026,c)
  return
 }
 if(scope){
  for(const z of [-.009,.143]){
   b.box(0,y-.035,z,.037,.064,.026,rubber)
   ring(b,0,y,z-.014,z+.014,.033,.033,iron)
  }
  const segments=[[-.122,.039],[-.117,.04],[-.074,.04],[-.049,.028],[.186,.028],[.244,.043],[.295,.043]]
  for(let i=1;i<segments.length;i++){
   const [a,r]=segments[i-1],[z,R]=segments[i];ring(b,0,y,a,z,r,R,i%2?iron:rubber)
  }
  for(const z of [-.122,-.066,.238,.293]){
   ring(b,0,y,z,z+.004,.041,.041,edge)
   ring(b,0,y,z,z,.041,.033,iron)
  }
  for(let i=0;i<44;i++){
   const a=i*2*PI/44
   b.box(.04*sin(a),y+.04*cos(a),-.092,.004,.004,.031,rubber)
  }
  for(const z of [-.072,.251])ring(light,0,y,z,z+.002,.043,.043,c)
  b.pole(0,y+.024,.072,.021,.028,rubber,24)
  b.pole(0,y+.044,.072,.022,.005,edge,24)
  for(let j=0;j<16;j++)b.box(.021*sin(j*PI/8),y+.039,.072+.021*cos(j*PI/8),.003,.012,.003,iron)
 }else{
  // Sculpted reflex hood with an open centre, so the actual target stays visible.
  const path=[[-.031,-.03],[-.031,.011],[-.022,.023],[.022,.023],[.031,.011],[.031,-.03]]
  for(let i=1;i<path.length;i++){
   const point=(j,z,k)=>[path[j][0]*k,y+path[j][1]*k,z]
   b.quad(point(i-1,.031,1),point(i,.031,1),point(i,.076,1),point(i-1,.076,1),iron)
   b.quad(point(i-1,.031,.84),point(i,.031,.84),point(i,.076,.84),point(i-1,.076,.84),ink)
   for(const z of [.031,.076])b.quad(point(i-1,z,1),point(i,z,1),point(i,z,.84),point(i-1,z,.84),z===.031?edge:iron)
  }
  b.box(0,y-.033,.05,.061,.014,.061,iron)
  b.box(0,y-.039,.11,.046,.022,.069,iron)
  for(const s of [-1,1]){
   b.box(.029*s,y-.021,.052,.009,.035,.039,iron)
   b.box(.028*s,y-.023,.03,.006,.012,.002,edge)
   light.box(.018*s,y-.031,.018,.008,.002,.001,c)
   for(let j=0;j<2;j++){
    ring(b,.009*s,y-.042,.001,.015,.006,.006,rubber,12)
    ring(b,.009*s,y-.042,.001,.001,.006,.0001,edge,12)
   }
  }
  for(let i=0;i<7;i++)b.box(0,y-.028,.084+.008*i,.037,.002,.003,ink)
 }
}
function stripe(root,id){
 const t=texture(512,128,(g,w,h)=>{
  g.clearRect(0,0,w,h)
  g.fillStyle='#f5f2db';g.font='bold 58px Arial';g.fillText('N / '+arms[id].tag,12,63)
  g.font='bold 27px Arial';g.fillText('S H A N G H A I    //    N S – 07',13,106)
  g.fillStyle='#ff7636'
  for(let i=0;i<3;i++)g.fillRect(346+i*39,17,23,48)
 })
 for(const s of [-1,1]){
  const plate=new T.Mesh(new T.PlaneGeometry(.078,.0195),new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false,opacity:.85}))
  plate.rotation.y=s*PI/2
  plate.position.set(s*[.0178,.022,.018,.0163][id],[.026,.038,.026,.038][id],[.075,.17,.075,.038][id])
  root.add(plate)
 }
}
export function weapon(id){
 const root=new T.Group(),b=new Batch(),lines=new Batch(),c=arms[id].color
 const data=asset(gunParts[id]),base=data.model.clone(),paint=data.paint.clone()
 paint.onBeforeCompile=engraved
 paint.specular.set(0x6c7881);paint.shininess=47;paint.normalScale.set(.82,.82)
 if(id===2)paint.color.set(0x78abba)
 for(const child of base.children){child.material=paint;child.castShadow=false;child.receiveShadow=false}
 root.add(base)
 let [x,y,z]=data.points.muzzle
 optic(b,lines,id)
 if(id===0||id===2){
  for(const s of [-1,1]){
   b.box(.021*s,.044,.269,.008,.022,.17,iron)
   for(let j=0;j<13;j++)b.box(.025*s,.044,.195+j*.012,.005,.028,.006,edge)
   b.box(.017*s,.053,.12,.004,.009,.069,rubber)
   lines.box(.019*s,.053,.112,.002,.002,.052,c)
  }
  // Handguard, coated fore-end, witness marks and accessory torch.
  for(let j=0;j<20;j++)b.box(0,.081,.171+j*.0115,.027,.007,.005,iron)
  ring(b,-.035,.05,.292,.395,.016,.016,iron,16)
  ring(b,-.035,.05,.393,.421,.021,.021,rubber,16)
  ring(b,-.035,.05,.422,.422,.021,.0001,edge,16)
  for(let j=0;j<4;j++)ring(b,-.035,.05,.394+j*.006,.396+j*.006,.022,.022,edge,16)
  for(let j=0;j<3;j++)lines.box(.022,.048,.304-j*.012,.008,.021,.003,c)
  if(id===2){
   ring(b,x,y,.42,.636,.015,.015,iron)
   ring(b,x,y,.636,.829,.025,.025,rubber)
   for(let i=0;i<8;i++)ring(b,x,y,.643+i*.022,.645+i*.022,.026,.026,edge)
   ring(b,x,y,.83,.83,.025,0,iron);z=.83
   for(const s of [-1,1])b.box(.022*s,.002,.31,.012,.011,.27,rubber,.043*s)
  }
 }else if(id===1){
  for(const s of [-1,1])for(let i=0;i<4;i++){
   const v=-.119-i*.029
   b.box(s*.023,-.032,v,.01,.054,.023,rubber)
   b.pole(s*.027,-.054,v,.009,.048,0xae301d,12)
   b.pole(s*.027,-.006,v,.009,.009,0xc5a054,12)
  }
  ring(b,0,y,.642,.705,.017,.017,iron)
  ring(b,0,y,.705,.705,.017,.012,edge)
 }else{
  ring(b,0,y,.151,.236,.018,.018,rubber)
  for(let i=0;i<5;i++)ring(b,0,y,.164+i*.013,.167+i*.013,.019,.019,edge)
  ring(b,0,y,.236,.236,.018,.008,iron);z=.236
  for(const s of [-1,1]){
   b.box(.01*s,.061,-.023,.008,.012,.018,ink)
   lines.box(.01*s,.063,-.033,.004,.004,.001,c)
  }
 }
 b.mesh(root,detail);lines.mesh(root,glow);stripe(root,id)
 root.userData={tip:[x,y,z],id}
 return root
}

// Curved, articulated fingers, padded knuckles and a layered textile cuff.
function glove(s,sidearm){
 const group=new T.Group(),b=new Batch(),accent=new Batch()
 const pad=0x353f4e,thread=0x75808a,leather=0x1d2533
 const x=s*.035
 b.ball(x,-.015,0,.046,leather,16,1.23)
 b.ball(s*.032,-.032,-.026,.04,rubber,14,1.24)
 for(let i=0;i<4;i++){
  const z=.035-i*.022,y=-.014-i*.002
  const points=[[s*.059,y+.021,z-.023],[s*.058,y-.014,z],[s*.035,y-.038,z+.009],[s*.003,y-.038,z+.009],[-s*.019,y-.022,z+.008]]
  if(sidearm||s<0)for(const a of points){
   const yy=a[1];a[1]=a[2]-.016;a[2]=-yy-.01
  }
  for(let j=1;j<points.length;j++){
   sleeve(b,points[j-1],points[j],.012,.011,j===2?pad:leather,9)
   b.ball(...points[j],.0116,j===2?pad:leather,8)
  }
  b.ball(...points[1],.013,0x435265,10)
  b.ball(...points[0],.015,pad,10)
 }
 const thumb=[[s*.04,-.01,-.033],[s*.038,.028,-.012],[s*.025,.043,.026],[s*.016,.041,.048]]
 for(let j=1;j<4;j++){
  sleeve(b,thumb[j-1],thumb[j],.018,.014,pad)
  b.ball(...thumb[j],.015,leather,10,1.1)
 }
 for(let j=0;j<6;j++)b.ball(s*.078,-.023,-.035+j*.007,.0013,thread,6)
 const pts=[[s*.04,-.018,-.032],[s*.071,-.041,-.084],[s*.1,-.053,-.129],[s*.228,-.165,-.335],[s*.286,-.209,-.46]]
 for(let i=1;i<pts.length;i++){
  sleeve(b,pts[i-1],pts[i],.038+i*.008,.046+i*.008,i>2?0x293849:rubber)
  b.ball(...pts[i],.045+i*.008,i>2?0x263544:leather,14)
 }
 for(let j=0;j<6;j++){
  const point=t=>[s*(.078+t*.0026),-.045-t*.002,-.09-t*.0045]
  sleeve(b,point(j),point(j+1),.056,.056,j===1?thread:j===4?0xf57635:rubber,20)
 }
 if(s===1){
  b.box(.125,-.033,-.097,.025,.056,.057,rubber,-.39)
  b.box(.129,-.026,-.101,.026,.044,.042,pad,-.39)
  for(let j=0;j<4;j++)accent.box(.133,-.02,-.116+j*.006,.002,.011,.003,0x5affdf)
 }
 b.mesh(group,cloth);accent.mesh(group,glow)
 return group
}

// The near view uses its own projection. In particular a wall near the camera
// can never cut a hole through the stock or change a sight's zero.
export class Hands{
 constructor(){
  this.scene=new T.Scene();this.cam=new T.PerspectiveCamera(54,1,.012,4)
  this.cam.lookAt(0,0,1)
  const key=new T.DirectionalLight(0xffddba,3.6),rim=new T.DirectionalLight(0x9cdfff,3.35)
  key.position.set(-3,5,1);rim.position.set(3,1,-3)
  this.hot=new T.PointLight(0xff8832,0,1.4,2)
  this.scene.add(key,rim,this.hot,new T.HemisphereLight(0xe3efff,0xaab8cc,1.83))
  this.rig=new T.Group();this.scene.add(this.rig)
  this.left=glove(1,false);this.right=glove(-1,true);this.second=glove(1,true)
  this.flash=new T.Sprite(new T.SpriteMaterial({map:muzzle,blending:T.AdditiveBlending,depthWrite:false}))
  this.core=new T.Sprite(new T.SpriteMaterial({map:gradient('#fffaab'),blending:T.AdditiveBlending,depthWrite:false}))
  this.rig.add(this.left,this.right,this.second,this.flash,this.core)
  this.flash.scale.set(.42,.42,1);this.core.scale.set(.136,.18,1)
  this.models=[];this.last=-1;this.fired=-10
 }
 select(id){
  if(this.last===id)return
  if(this.model)this.model.visible=false
  if(!this.models[id]){this.models[id]=weapon(id);this.rig.add(this.models[id])}
  this.model=this.models[id];this.last=id;this.model.visible=true
  this.mag=this.model.getObjectByName('magazine')
  this.bolt=this.model.getObjectByName('bolt')||this.model.getObjectByName('slide')
  this.pump=this.model.getObjectByName('pump')
  const [x,y,z]=this.model.userData.tip
  this.flash.position.set(x,y,z+.064);this.core.position.set(x,y,z+.072)
  this.left.visible=id!==3;this.second.visible=id===3
 }
 draw(renderer,m,aspect){
  const id=m.weapon,t=m.t,rig=this.rig,ads=m.zoom
  this.select(id)
  const relax=1-ads,scoped=ads>.91&&id===2
  if(scoped||!m.player.hp)return
  const moving=m.pace*relax,breath=sin(t*2.65)*.0016*relax
  const roll=m.walk,bob=Math.abs(sin(roll))*.009*moving
  const reload=m.reload>0?1-m.reload/m.gun.load:0
  const down=sin(reload*PI),lift=sin(m.switchTime/.32*PI)
  const pump=id===1?Math.max(0,sin(clamp((t-this.fired-.12)/.39,0,1)*PI)):0
  const shake=m.kick
  const k=clamp(.65+aspect*.29,.66,1)
  const x=(-.148*k+sin(roll)*.011*moving+m.sway*.36)*relax
  const y=lerp(id===3?-.197:-.232,-optics[id],ads)+breath-bob+.012*shake
  const z=lerp(id===3?.424:.384,id===2?.4:.31,ads)-shake*.045
  rig.position.set(x+.013*down,y-.036*down-.28*lift,z+.046*down)
  rig.rotation.set(-.065*relax-.06*shake+.18*lift-.24*down,
   .13*relax+.4*down+sin(roll)*moving*.019,.035*relax+.67*down+m.sway+sin(roll)*.028*moving)
  const insert=sin(PI*clamp((reload-.17)/.56,0,1)),reach=sin(PI*clamp(reload/.94,0,1))**.42
  this.right.position.set(.005,id===1?.012:-.012,id===1?.035:-.01)
  this.second.position.set(0,-.034,.008)
  this.left.position.set(.003,-.002-insert*.16-.053*reach,lerp(offhands[id],.109,reach)-.114*pump)
  this.left.rotation.x=-.4*reach
  if(this.mag){this.mag.position.y=-.24*insert;this.mag.position.z=.029*insert}
  if(this.bolt)this.bolt.position.z=-.037*shake-.036*sin(clamp((reload-.72)/.28,0,1)*PI)
  if(this.pump)this.pump.position.z=-.114*pump
  const fire=clamp(1-(t-this.fired)/.079,0,1)
  this.flash.visible=this.core.visible=fire>.01&&ads<.85
  this.flash.material.opacity=fire*.84;this.core.material.opacity=fire
  this.hot.intensity=fire*.39
  if(fire>0)this.hot.position.copy(this.flash.position).applyQuaternion(rig.quaternion).add(rig.position)
  this.cam.aspect=aspect;this.cam.fov=aspect<1?68:54;this.cam.updateProjectionMatrix()
  renderer.autoClear=false;renderer.clearDepth();renderer.render(this.scene,this.cam);renderer.autoClear=true
 }
}
