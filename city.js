import {T,Batch,basic,texture,label,landmarks,car,person,gradient} from './models.js?v=5'
import {hash,mix,clamp,cell,key,dist} from './geo.js?v=5'
import {riverfront,bundWall} from './harbour.js?v=5'
import {wetRoad,night,head,forward,glazing} from './light.js?v=5'
import {architecture,frontage,signs} from './streets.js?v=5'
import {Sun} from './sun.js?v=5'
import {contact,solid} from './contacts.js?v=5'
import {streetFurniture} from './transit.js?v=5'
const PI=Math.PI
const skyMat=new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,uniforms:{night},
 vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 v;uniform float night;
 float noise(vec2 p){vec2 a=floor(p),f=fract(p);f=f*f*(3.-2.*f);vec4 r=fract(sin(dot(a,vec2(127.1,311.7))+vec4(0.,127.1,311.7,438.8))*43758.54);return mix(mix(r.x,r.y,f.x),mix(r.z,r.w,f.x),f.y);}
 void main(){vec3 d=normalize(v); float h=max(0.,d.y);
 vec3 sun=normalize(vec3(.48,.118,-.96));float s=length(d-sun);
 vec3 sky=mix(vec3(1.,.41,.21),vec3(.58,.153,.21),smoothstep(.01,.19,h));
 sky=mix(sky,vec3(.054,.073,.22),smoothstep(.1,.42,h));
 sky=mix(sky,vec3(.008,.021,.078),smoothstep(.34,.9,h));
 vec2 q=d.xz/(h+.09)*vec2(2.,4.);
 float f=.45+.13*sin(q.x+sin(q.y)*3.)+.08*sin(4.*q.y+sin(q.x*3.))+.06*cos(q.y*8.+sin(q.x*9.))+.025*sin(q.y*21.+q.x*4.);
 sky=mix(sky,vec3(.13,.082,.19)+vec3(1.,.24,.1)*max(0.,.69-h),smoothstep(.46,.78,f)*.7*smoothstep(0.,.21,h));
 sky+=vec3(1.,.39,.12)*pow(max(0.,1.-s),5.)+vec3(1.,.9,.5)*(1.-smoothstep(.049,.051,s));
 vec3 blue=mix(vec3(.15,.075,.22),vec3(.002,.006,.046),smoothstep(.0,.45,h));
 blue+=vec3(.11,.19,.24)*pow(max(0.,1.-s),8.)+vec3(.8,.9,.96)*(1.-smoothstep(.025,.026,s));
 gl_FragColor=vec4(mix(sky,blue,night),1.);
 #include <colorspace_fragment>
 }`})
// Plain architectural materials for locations without surveyed photographic coverage.
function facade(variant){
 const material=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
 material.onBeforeCompile=glazing
 return material
}
const walls=[0,1,2].map(facade)
const water=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{t:{value:0},night},
 vertexShader:`varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
 fragmentShader:`varying vec3 p;uniform float t;uniform float night;
 void main(){vec3 d=normalize(p-cameraPosition); float l=length(cameraPosition-p);
 float a=sin(1.26*p.z+.24*p.x+1.25*t+1.8*sin(.31*p.x))+cos(2.3*p.z+sin(.55*p.x+t)+.19*p.x)+.24*cos(p.x*3.1+p.z*1.5-t);
 a*=1.-.75*smoothstep(10.,150.,l);
 float s=exp(-abs(d.x-.45+.06*a)*10.)*step(d.z,0.);
 vec3 c=vec3(.023,.114,.19)+vec3(.092,.048,.066)*a*.42+vec3(.93,.34,.06)*s*(a*.38+.76);
 c=mix(c,vec3(.006,.023,.066)+s*vec3(.17,.24,.28),night);
 c+=pow(abs(sin(27.*d.z+1.15*a+.015*p.z)),15.)*vec3(.85,.31,.117)*(.15+night*.5);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`})
function fill(batch,rings,y,col){
 const contour=rings.map(a=>{let r=[];for(let i=0;i<a.length-2;i+=2)r.push(new T.Vector2(a[i],a[i+1]));return r})
 const tris=T.ShapeUtils.triangulateShape(contour[0],contour.slice(1)),ar=contour.flat().map(v=>[v.x,y,v.y])
 for(const [a,b,c] of tris)batch.tri(ar[a],ar[b],ar[c],col)
}
function block(o,opaque,wb,lod){
 let {x,z,h,a,rand,r,l,t,b}=o
 if(o.landmark)return
 const photo=o.photo??=frontage(o)||false
 if(photo)h=photo[6]
 const heritage=x< -404&&x> -595&&z<533&&z> -510
 const mode=heritage?2:o.h>68?1:o.category===1?0:Math.floor(rand*3),mat=wb[mode],col=[0xd7c8bb,0x9aacbd,0xf1d5ad,0xb8bdca,0x93b4ca,0xddd6ca][Math.floor(hash(z,x)*6)]
 if(lod&&h<(o.remote?18:10))return
 for(let i=2;i<a.length;i+=2){
 const X=a[i-2],Z=a[i-1],U=a[i],V=a[i+1],len=Math.hypot(U-X,V-Z)||1
 const shade=.84+.25*(U-X)/len+.15*(V-Z)/len
 mat.quad([X,0,Z],[U,0,V],[U,h,V],[X,h,Z],col,.65*shade,Math.max(1,Math.round(len/(heritage?4.7:2.8))),Math.max(1,Math.round(h/(heritage?4.1:3.5))),shade*1.28)
 mat.styles??=[];mat.styles.push(mode,mode,mode,mode)
 if(!lod&&!photo&&len>5&&!o.remote){
 if(heritage)bundWall(opaque,X,Z,U,V,len,h)
 const rim=rand>.72?0xffac72:0x98a0b7
 opaque.path(X,Z,U,V,.48,h+.06,rim)
 if(h>10)opaque.path(X,Z,U,V,1.15,3.52,0x5f4d65)
 }
 }
 fill(opaque,[a],h,col)
 if(!photo&&!lod&&r-l>13&&b-t>13&&h>10)opaque.box(x,h+1,z,5,2.2,6,0x465570)
}
const roadMat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1})
const lineMat=roadMat.clone();lineMat.polygonOffsetFactor=-2;lineMat.polygonOffsetUnits=-2
roadMat.onBeforeCompile=wetRoad
function street(rd,base,marks,p,city){
 const {x,z,u,v,w,dx,dz,len}=rd
 base.path(x,z,u,v,w,.037+w*.0024,w<5?0x645d71:w<=8?0x49485a:0x35394f,w*.12)
 if(w<5.4)return
 if(rd.name==='蓬莱路'){
 const c=0x998f84
 for(let s of [-1,1]){
 const d=s*(w/2+.9)
 p.path(x+d*dz,z-d*dx,u+d*dz,v-d*dx,1.75,.122,c)
 p.path(x+(d-.85*s)*dz,z-(d-.85*s)*dx,u+(d-.85*s)*dz,v-(d-.85*s)*dx,.19,.154,0xe2d4b9)
 }
 if(len>16)for(const s of [-1,1]){
 const off=s*(w*.5+1.05),a=x+dx*7+dz*off,b=z+dz*7-dx*off
 p.pole(a,0,b,.084,6.7,0x41424a,7)
 p.box(a-dz*s,6.3,b+dx*s,2,.086,.1,0x37404a,rd.angle)
 p.box(a-1.94*dz*s,6.22,b+1.94*dx*s,.82,.12,.42,0xfff3b0,rd.angle)
 rd.lights??=[];if(rd.lights.length<2)rd.lights.push({x:a-1.94*dz*s,z:b+1.94*dx*s})
 }
 return
 }
 const shift=(d,t)=>[x+dx*t+dz*d,z+dz*t-dx*d]
 const stripe=(d,t,k,width,col)=>marks.path(...shift(d,t),...shift(d,k),width,.086,col)
 if(rd.one){if(w>=8)for(let t=0;t<len;t+=7)stripe(0,t,Math.min(t+3,len),.12,0xe1d9cc)}else if(w>=11){
 stripe(.12,0,len,.12,0xfbc456);stripe(-.12,0,len,.12,0xfbc456)
 }else for(let t=0;t<len;t+=8)stripe(0,t,Math.min(t+3.4,len),.15,0xffdfaa)
 for(let s of [-1,1]){
 stripe(s*(w*.5-.26),0,len,.13,0xf0e5d6)
 if(w>10&&!rd.one)for(let t=0;t<len;t+=7)stripe(w*.257*s,t,Math.min(t+3,len),.12,0xe1d9cc)
 if(len>16&&w>7){
 for(let t=6;t<len-3;t+=23){
 const [a,b]=shift(s*(w/2+1.7),t)
 if(city.road(a,b,4,6)||city.water(a,b)||city.building(a,b,.25))continue
 let n=hash(a,b)
 if(n<.52&&t>8||n<.27){
 p.pole(a,0,b,.18,3.6,0x393039,5)
 for(let k=0;k<6;k++){
 const e=k*2.38+n*7,arm=k===0?0:.75+hash(a,k)*.72,h=k===0?5.85:4.09+hash(b,k)
 const col=[0x73934d,0x45633c,0x577644,0x436345,0x5a7536,0x284b3c][k]
 if(k>0)p.pole(a+Math.sin(e)*arm*.51,2.5,b+Math.cos(e)*arm*.51,.075,h-2.58,0x493c30,4,.05)
 p.ball(a+Math.sin(e)*arm,h,b+Math.cos(e)*arm,1.0+hash(k,a)*.5,col,6,.85+hash(a,k)*.45)
 }
 }else{
 p.pole(a,0,b,.086,6.4,0x222e43,5)
 p.box(a-dz*s,6.4,b+dx*s,2.15,.09,.1,0x36425a,rd.angle)
 p.box(a-dz*s*2,6.29,b+dx*s*2,.76,.14,.35,0xffeb9d,rd.angle)
 rd.lights??=[];if(rd.lights.length<12&&!rd.lights.some(o=>Math.abs(o.x-a+dz*s*2)<.1&&Math.abs(o.z-b-dx*s*2)<.1))rd.lights.push({x:a-dz*s*2,z:b+dx*s*2})
 p.box(a,3.5,b,.58,1.75,.12,n>.78?0xfa5031:0x118691,rd.angle)
 }
 }
 }
 }
 if(w>=10&&len>28&&hash(x,z)>.76)for(let t=-w/2+1;t<w/2-.4;t+=1.05)stripe(t,2,5.5,.5,0xded8c6)
}
function remove(group){
 group.removeFromParent()
 group.traverse(o=>{o.userData.retired=true;o.geometry?.dispose();if(o.material?.userData.free){o.material.map?.dispose();o.material.dispose()}})
}
function chunk(s,lod,city){
 const g=new T.Group(),p=new Batch(),wb=walls.map(()=>new Batch()),wet=new Batch(),roads=new Batch(),marks=new Batch()
 for(const [kind,o] of s.structures){
 if(kind==='b')block(o,p,wb,lod)
 }
 if(!lod){
 for(const a of s.streets)street(a,roads,marks,p,city)
 roads.mesh(g,roadMat)?.layers.set(1);marks.mesh(g,lineMat)?.layers.set(1)
 }
 wb.forEach((b,i)=>{const m=b.mesh(g,walls[i]);if(m)m.geometry.setAttribute('styleId',new T.Float32BufferAttribute(b.styles,1))})
 p.mesh(g);return g
}
function groundPatch(o,kind){
 const b=new Batch(),g=new T.Group()
 fill(b,o.rings,kind==='w'?.013:.009,kind==='w'?0x3985a3:0x324d51);b.mesh(g,kind==='w'?water:basic)?.layers.set(1);return g
}
export class World{
 constructor(city){
 this.city=city;this.scene=new T.Scene()
 const scene=this.scene;scene.fog=new T.FogExp2(0xe89688,.00072)
 this.sky=new T.Mesh(new T.SphereGeometry(3100,40,20),skyMat);scene.add(this.sky)
 this.terrain=new T.Mesh(new T.PlaneGeometry(8000,8000),new T.MeshLambertMaterial({color:0x777481}))
 const paving=texture(256,256,g=>{g.fillStyle='#fff';g.fillRect(0,0,256,256);g.fillStyle='#c2c5cc';for(let i=0;i<256;i+=32){g.fillRect(i,0,1.5,256);g.fillRect(0,i,256,1.5)}})
 paving.repeat.set(1000,1000);this.terrain.material.map=paving
 this.terrain.rotation.x=-PI/2;scene.add(this.terrain);this.terrain.receiveShadow=true;this.terrain.layers.set(1)
 this.sun=new Sun(scene)
 landmarks(scene);this.ferry=riverfront(scene)
 this.meshes=new Map();this.patches=new Map();this.last=''
 this.lamps=[]
 const glowMap=gradient('#ffd9a2')
 for(let j=0;j<18;j++){
 const f=new T.Sprite(new T.SpriteMaterial({map:glowMap,transparent:true,opacity:.62,depthWrite:false,blending:T.AdditiveBlending}))
 const p=new T.Mesh(new T.PlaneGeometry(10,17),new T.MeshBasicMaterial({map:glowMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.35}))
 p.layers.set(1);p.rotation.x=-PI/2
 f.scale.set(4.1,4.1,1);scene.add(f,p);this.lamps.push([f,p])
 }
 this.signs=new Map();this.traffic=[];this.people=[]
 for(let i=0;i<15;i++){
 let m=car([0xe8b33e,0xe0e5eb,0x307295,0x7c2631,0x2f3f58,0xa6b7bd][i%6])
 scene.add(m);this.traffic.push({m,v:7+i%6*2,i})
 }
 for(let i=0;i<26;i++){
 let m=person(i);scene.add(m);this.people.push({m,v:1.1+(i%5)*.2,i})
 }
 this.actors=[...this.people,...this.traffic];for(const u of this.actors)u.body=this.people.includes(u)?0:1
 this.detail=1
 }
 update(x,z){
 const I=Math.floor(x/cell),J=Math.floor(z/cell),l=Math.round(x/44)+'_'+Math.round(z/44)+'_'+this.city.version+'_'+this.detail
 if(this.last===l)return
 this.last=l
 this.city.around(x,z,1250).catch(()=>{this.last=''})
 const keep=new Set(),patches=new Set(),cells=[]
 this.paths=[];this.sidewalks=[];this.buildings=[]
 const far=[660,965,1450][this.detail],near=[270,415,615][this.detail],rad=Math.ceil(far/cell)+1
 for(let i=I-rad;i<=I+rad;i++)for(let j=J-rad;j<=J+rad;j++){
 const s=this.city.grid.get(key(i,j))
 if(!s)continue
 const d=Math.hypot(s.x+128-x,s.z+128-z)
 if(d>far+150)continue
 let lod=d>near+150,id=s.id+'_'+lod
 keep.add(id);cells.push({s,lod,id,d})
 for(let k of ['w','g'])for(let o of s[k]){
 if(patches.has(o))continue
 patches.add(o)
 if(!this.patches.has(o)){let m=groundPatch(o,k);this.patches.set(o,m);this.scene.add(m)}
 }
 if(d<420){
 for(let a of s.streets){
 if(a.w>=5.5&&a.len>12)this.paths.push(a)
 if(a.w>=5.5&&a.len>12&&!a.bridge)this.sidewalks.push(a)
 }
 for(let [type,o] of s.structures)if(type==='b'&&Math.hypot(x-o.x,z-o.z)<180)this.buildings.push(o)
 }
 }
 for(let [k,m] of this.meshes)if(!keep.has(k)){remove(m);this.meshes.delete(k)}
 for(let [o,m] of this.patches)if(!patches.has(o)){remove(m);this.patches.delete(o)}
 for(let {s,id,lod} of cells.sort((a,b)=>a.d-b.d))if(!this.meshes.has(id)){
 let m=chunk(s,lod,this.city);this.meshes.set(id,m);this.scene.add(m)
 }
 this.signage(x,z);signs(this,x,z,remove);streetFurniture(this,x,z,remove)
 const cache=this.fronts??=new Map()
 const inside=new Set()
 for(const s of cells)for(let [kind,o] of s.s.structures)if(o.photo&&Math.hypot(x-o.x,z-o.z)<360){
 inside.add(o)
 if(!cache.has(o)){const m=new T.Group();architecture(m,o.photo);cache.set(o,m);this.scene.add(m)}
 }
 for(const [o,g] of cache)if(!inside.has(o)){remove(g);cache.delete(o)}
 }
 signage(x,z){
 const wanted=new Set(this.buildings.filter(o=>o.named||!o.remote&&o.category!==1&&o.category!==2).sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z)).slice(0,24))
 for(let [o,m] of this.signs)if(!wanted.has(o)){remove(m);this.signs.delete(o)}
 for(let o of wanted){
 if(o.photo||o.civic||this.signs.has(o))continue
 // Annexes in the Customs House footprint share the main entrance.
 if(o.l>=-452&&o.r<=-419&&o.t>=130&&o.b<=175)continue
 const a=o.a
 let best=Infinity,P
 for(let i=2;i<a.length;i+=2){
 const u=a[i]-a[i-2],v=a[i+1]-a[i-1],l=Math.hypot(u,v)
 if(l<4)continue
 const X=a[i]-u*.5,Z=a[i+1]-v*.5,r=this.city.road(X,Z,40,4)
 if(r&&r.d<best){best=r.d;P=[X,Z,Math.atan2(-v,u)+(v*(r.x-X)-u*(r.z-Z)>0?PI:0)]}
 }
 if(P){
 const [X,Z,ang]=P
 let g=new T.Group(),p=new Batch()
 p.box(0,1.48,0,3.9,2.96,.27,0x203650)
 for(let s of [-1,1]){
 p.box(1.1*s,1.49,.16,1.43,2.7,.04,0xd49061)
 p.box(1.82*s,1.48,.21,.1,2.94,.09,0xffca7f)
 }
 p.box(0,3.09,.27,5,.13,.8,0x20283b)
 p.mesh(g);const sign=label(o.name,'#fff5cd',['#b53625','#1c5e72','#243450'][o.idx%3])
 sign.material.userData.free=true;sign.position.set(0,3.66,.21);g.add(sign);g.position.set(X,0,Z);g.rotation.y=ang
 this.signs.set(o,g);this.scene.add(g)
 }
 }
 }
 lightsAt(P){head.value.set(P.x,0,P.z);forward.value.set(Math.sin(P.angle),0,Math.cos(P.angle))}
 setLighting(value){
 this.sun.setNight(value)
 this.scene.fog.color.set(value?0x413657:0xe89688)
 this.terrain.material.color.set(value?0x393451:0x766b76)
 basic.color.set(0xffffff)
 }
 simulate(P,dt,time){
 this.ferry(time)
 if(this.showAt!==this.last||this.brightness!==night.value){
 this.showAt=this.last;this.brightness=night.value
 const active=this.paths.flatMap(r=>r.lights||[]).sort((a,b)=>dist(P,a)-dist(P,b))
 this.lamps.forEach(([f,b],i)=>{
 const a=active[i];f.visible=b.visible=!!a&&dist(P,a)<126
 if(a){f.position.set(a.x,6.19,a.z);b.position.set(a.x,.098,a.z);f.material.opacity=.24+night.value*.6;b.material.opacity=.063+night.value*.44}
 })
 }
 this.lightsAt(P)
 water.uniforms.t.value=time
 for(let list of [this.traffic,this.people]){
 let ped=list===this.people,paths=ped?this.sidewalks:this.paths
 for(const unit of list){
 if(unit.i>=(ped?[12,20,26]:[8,12,15])[this.detail]){unit.m.visible=false;unit.r=null;continue}
 let {m,r}=unit
 if(unit.pause>time&&r)continue
 if(!r||dist(m.position,P)>(ped?140:250)){
 unit.r=null;m.visible=false
 for(let k=0;k<10&&paths.length;k++){
 r=paths[Math.floor(Math.random()*paths.length)]
 let d=Math.hypot(r.x-P.x,r.z-P.z)
 if(d<(ped?13:30)||d>(ped?110:215))continue
 unit.r=r;unit.dir=!ped&&r.one?r.one:Math.random()>.5?1:-1;unit.off=ped?(r.w/2+1.05)*unit.dir:r.one?0:-r.w*.247*unit.dir
 unit.t=Math.random()*r.len;m.visible=true;break
 }
 if(!unit.r)continue
 }
 let t=unit.t+dt*unit.v*unit.dir
 if(t<0||t>r.len){
 const end=t<0?{x:r.x,z:r.z}:{x:r.u,z:r.v}
 const choices=(this.city.at(end.x,end.z)?.r||[]).filter(a=>a!==r&&a.w>=5&&(dist(end,a)<.3||Math.hypot(a.u-end.x,a.v-end.z)<.3))
 const next=choices.sort((a,b)=>Math.abs(b.dx*r.dx+b.dz*r.dz)-Math.abs(a.dx*r.dx+a.dz*r.dz))[0]
 if(next&&!ped&&(!next.one||next.one===(dist(end,next)<.3?1:-1))){
 unit.r=r=next;unit.dir=dist(end,r)<.3?1:-1;t=unit.dir>0?0:r.len;unit.off=r.one?0:-r.w*.247*unit.dir
 }else{unit.dir*=-1;t=clamp(t,0,r.len)}
 }
 unit.t=t
 const X=r.x+t*r.dx+unit.off*r.dz,Z=r.z+t*r.dz-unit.off*r.dx
 if(ped&&(this.city.water(X,Z)||this.city.building(X,Z,.24)||this.city.road(X,Z,3.9,8))){unit.r=null;m.visible=false;continue}
 const yaw=r.angle+(unit.dir<0?PI:0)
 const obstacle=contact(this,X,Z,yaw,unit.body,unit)
 if(obstacle||(!ped&&this.city.building(X,Z,.83))){
 if(dist(m.position,{x:X,z:Z})>4||!m.visible){unit.r=null;m.visible=false;continue}
 unit.t=clamp(t-dt*unit.v*unit.dir,0,r.len)
 unit.pause=time+.14
 unit.jams=(unit.jams||0)+1
 if(ped){unit.dir*=-1;m.userData.walk(0,0)}
 else if(unit.jams>32&&dist(P,m.position)>36){m.visible=false;unit.r=null}
 continue
 }
 unit.jams=0;m.visible=true
 m.position.set(X,.102,Z);m.rotation.y=yaw
 if(ped)m.userData.walk(time*unit.v*4.4+unit.i,.5)
 }
 }
 }
}
