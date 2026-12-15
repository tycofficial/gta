import * as T from './three.js?v=5'
import {hash,mix} from './geo.js?v=5'
export {T}
import {lacquer} from './light.js?v=5'
export const basic=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
export const enamel=new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x87858c,shininess:36})
enamel.onBeforeCompile=lacquer
const lit=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
const colorCache=new Map()
function rgb(col){if(!colorCache.has(col))colorCache.set(col,new T.Color(col));return colorCache.get(col)}
const pi=Math.PI,white=0xffeee2,black=0x111629
export class Batch{
 constructor(){this.p=[];this.c=[];this.uv=[];this.idx=[]}
 quad(a,b,c,d,col,k=1,w=1,h=1,k2=k){
 const n=this.p.length/3,t=rgb(col)
 this.p.push(...a,...b,...c,...d);this.idx.push(n,n+1,n+2,n,n+2,n+3)
 for(let i=0;i<4;i++){const f=i<2?k:k2;this.c.push(t.r*f,t.g*f,t.b*f)}
 this.uv.push(0,0,w,0,w,h,0,h)
 }
 box(x,y,z,w,h,d,col,ang=0){
 const X=Math.cos(ang)*w/2,Z=-Math.sin(ang)*w/2,U=Math.sin(ang)*d/2,V=Math.cos(ang)*d/2
 const A=[x-X-U,y-h/2,z-Z-V],B=[x+X-U,y-h/2,z+Z-V],C=[x+X+U,y-h/2,z+Z+V],D=[x-X+U,y-h/2,z-Z+V]
 const up=([x,y,z])=>[x,y+h,z],a=up(A),b=up(B),c=up(C),e=up(D)
 this.quad(B,A,a,b,col,.76);this.quad(C,B,b,c,col,.65);this.quad(D,C,c,e,col,.92);this.quad(A,D,e,a,col,.82)
 this.quad(e,c,b,a,col,1.2);this.quad(A,B,C,D,col,.45)
 }
 pole(x,y,z,r,h,col,n=8,top=r){
 for(let i=0;i<n;i++){
 const u=2*pi*i/n,v=2*pi*(i+1)/n
 const p=(a,r,y)=>[x+Math.sin(a)*r,y,z+Math.cos(a)*r]
 const A=p(u,r,y),B=p(v,r,y),C=p(v,top,y+h),D=p(u,top,y+h)
 this.quad(A,B,C,D,col,.68+.22*Math.cos(u),1,1,.94+.2*Math.cos(u))
 this.tri(D,C,[x,y+h,z],col)
 }
 }
 ball(x,y,z,r,col,n=8,ratio=1){
 for(let j=0;j<n/2;j++){
 const a=pi*j*2/n-pi/2,b=a+pi*2/n
 this.pole(x,y+r*ratio*Math.sin(a),z,r*Math.cos(a),r*ratio*(Math.sin(b)-Math.sin(a)),col,n,r*Math.cos(b))
 }}
 tri(a,b,c,col,f=1){
 const i=this.p.length/3,t=rgb(col);this.idx.push(i,i+1,i+2);this.p.push(...a,...b,...c)
 for(let n=0;n<3;n++){this.c.push(t.r*f,t.g*f,t.b*f);this.uv.push(0,0)}
 }
 path(x,z,u,v,w,y,col,extra=0){
 const a=u-x,b=v-z,l=Math.hypot(a,b)||1,X=a/l,Z=b/l,p=Z*w*.5,q=-X*w*.5
 this.quad([x-p-X*extra,y,z-q-Z*extra],[x+p-X*extra,y,z+q-Z*extra],[u+p+X*extra,y,v+q+Z*extra],[u-p+X*extra,y,v-q+Z*extra],col)
 }
 mesh(parent,mat=basic){
 if(!this.p.length)return
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(this.p,3))
 g.setAttribute('color',new T.Float32BufferAttribute(this.c,3))
 g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));g.setIndex(this.idx)
 if(mat.isMeshLambertMaterial||mat.isMeshPhongMaterial)g.computeVertexNormals()
 const m=new T.Mesh(g,mat)
 m.castShadow=(mat.isMeshLambertMaterial||mat.isMeshPhongMaterial)&&!mat.polygonOffset
 m.receiveShadow=true
 parent?.add(m);return m
 }
}
export function texture(width,height,fn){
 const c=document.createElement('canvas');c.width=width;c.height=height
 fn(c.getContext('2d'),width,height)
 const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace
 t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t
}
export function gradient(col){
 return texture(128,128,g=>{let gr=g.createRadialGradient(64,64,0,64,64,64);gr.addColorStop(0,col);gr.addColorStop(.44,col+'70');gr.addColorStop(1,col+'00');g.fillStyle=gr;g.fillRect(0,0,128,128)})
}
const blackMap=gradient('#000000')
function shadow(parent,w,d){
 const m=new T.Mesh(new T.PlaneGeometry(w,d),new T.MeshBasicMaterial({map:blackMap,transparent:true,depthWrite:false,opacity:.92}))
 m.position.y=.03;m.rotation.x=-pi/2;parent.add(m)
}
const flare=gradient('#ff4217')
function glow(parent,x,y,z,w){
 const s=new T.Sprite(new T.SpriteMaterial({map:flare,blending:T.AdditiveBlending,transparent:true,depthWrite:false}))
 s.position.set(x,y,z);s.scale.set(w,w,1);parent.add(s);return s
}
export function car(paint=0xbad1ec,hero=false){
 const group=new T.Group(),b=new Batch(),glass=0x17243b,chrome=0xced4df
 const rows=[[-2.31,.87,.34,.73],[-2.02,.97,.24,.86],[-1.32,.99,.24,.91],[-.66,.96,.22,.96],[.84,.96,.22,.94],[1.58,1,.24,.9],[2.06,.97,.24,.8],[2.3,.84,.38,.64]]
 for(let i=1;i<rows.length;i++){
 let [z,w,y,h]=rows[i-1],[Z,W,Y,H]=rows[i]
 b.quad([-w+.1,h,z],[w-.1,h,z],[W-.1,H,Z],[-W+.1,H,Z],paint,1.2)
 for(let s of [-1,1]){
 b.quad([s*w,y,z],[s*W,Y,Z],[s*W,H-.12,Z],[s*w,h-.12,z],paint,.43,1,1,.78)
 b.quad([s*w,h-.12,z],[s*W,H-.12,Z],[s*(W-.1),H,Z],[s*(w-.1),h,z],paint,1.25)
 }
 }
 b.box(0,.51,-2.28,1.78,.51,.13,paint)
 b.box(0,.59,-2.36,1.75,.28,.07,black)
 b.box(0,.29,-2.31,1.78,.14,.16,black)
 b.box(0,.38,-2.405,.47,.15,.02,0x1960bc)
 b.box(0,.53,2.24,1.8,.35,.12,black)
 b.box(0,.3,2.26,1.91,.1,.18,paint)
 b.box(0,.685,-2.21,1.9,.13,.38,paint)
 const roof=[[-1.67,.81,.88],[-.64,.69,1.42],[.22,.68,1.43],[1.13,.81,.92]]
 for(let i=1;i<roof.length;i++){
 const [z,w,y]=roof[i-1],[Z,W,Y]=roof[i]
 b.quad([-w,y,z],[w,y,z],[W,Y,Z],[-W,Y,Z],i===2?paint:glass,.85,1,1,1.5)
 for(let s of [-1,1]){
 b.quad([s*.87,.91,z],[s*.87,.91,Z],[s*W,Y,Z],[s*w,y,z],glass)
 b.quad([s*w,y+.01,z],[s*W,Y+.01,Z],[s*(W+.06),Y-.03,Z],[s*(w+.06),y-.03,z],paint)
 }
 }
 const lights=[]
 for(let s of [-1,1]){
 b.box(s*.83,.955,-.69,.12,.24,.7,paint)
 b.box(s*.69,1.3,-.64,.07,.26,.11,paint)
 b.box(s*.79,1.11,-.21,.075,.47,.08,black)
 b.box(s*.985,.3,0,.055,.11,1.94,black)
 b.box(s*1.01,.98,.65,.24,.125,.19,paint)
 b.box(s*.6,.68,2.2,.51,.12,.15,0xfff8df)
 b.box(s*.46,.33,-2.397,.18,.09,.1,0x748294)
 for(let j of [0,1]){
 const x=s*(.48+.275*j)
 for(let k=0;k<12;k++){
 const a=pi*k/6
 b.box(x+.096*Math.sin(a),.592+.096*Math.cos(a),-2.405,.055,.05,.03,0xff240b)
 }
 b.box(x,.59,-2.397,.135,.125,.037,0xff6440)
 if(hero)lights.push(glow(group,x,.6,-2.49,.95))
 }
 if(hero)b.box(s*.68,1,-2.01,.058,.24,.15,black)
 }
 // Recessed number plate, diffuser, rear lamp housings, side sills and mirrors.
 b.box(0,.295,-2.391,1.83,.19,.077,0x182032)
 b.box(0,.452,-2.434,.52,.178,.027,0x226bb8)
 for(let i=-3;i<4;i++)b.box(i*.06,.452,-2.45,.026,.084,.009,0xe2eeff)
 for(let j=-3;j<=3;j++)b.box(j*.18,.198,-2.36,.03,.14,.24,0x222531)
 for(const s of [-1,1]){
 b.box(.76*s,.229,-2.428,.224,.117,.15,0x9faeb9)
 b.box(.76*s,.226,-2.514,.181,.079,.021,0x0b1323)
 b.box(.964*s,.275,0,.14,.087,2.52,0x1a2531)
 b.box(1.02*s,.733,-.45,.033,.038,.231,chrome)
 b.box(1.01*s,.985,.564,.209,.12,.056,0x162538)
 b.box(.617*s,.549,2.268,.581,.037,.043,0xfffae3)
 for(let j=0;j<3;j++)b.box(s*.469,.988+(.039*j),-1.47+.087*j,.42,.019,.047,0x192032)
 }
 if(hero){b.box(0,1.136,-2.03,2.04,.078,.32,black);b.box(0,1.18,-2.02,2.02,.025,.26,paint)
 for(let s of [-1,1])b.box(s*.99,1.15,-2.03,.06,.18,.43,black)}
 b.mesh(group,enamel)
 const wheels=[]
 for(let s of [-1,1])for(let z of [-1.42,1.45]){
 const wheel=new Batch()
 wheel.pole(0,-.14,0,.35,.28,0x101322,16)
 wheel.pole(0,.14,0,.255,.015,chrome,16)
 wheel.pole(0,.157,0,.225,.01,0x283245,12)
 for(let j=0;j<5;j++)wheel.box(0,.17,0,.038,.012,.46,chrome,j*pi/5)
 const m=wheel.mesh(group);m.position.set(s*.93,.357,z);m.rotation.z=-s*pi/2;wheels.push(m)
 }
 group.userData={wheels,lights};shadow(group,3.9,7.8)
 return group
}
export function person(i=0,hero=false){
 const group=new T.Group(),body=new Batch()
 const skin=[0xc99071,0xf0c3a1,0xb67c5b,0xefbe9c][i%4],top=hero?0xb92329:[0xd4a34e,0x358489,0x496185,0xba5549,0xded4bc,0x77526c,0x254461][i%7],leg=i%2?0x304365:0x181d2b
 const hair=[0x201c23,0x41332f,0x121726,0x4d3027][i%4],longHair=hero||i%4===2
 const size=hero?1:.926+hash(i,3)*.14
 group.scale.set(size*(.93+hash(i,9)*.12),size,size)
 body.pole(0,.762,0,.176,.186,leg,12,.155)
 body.pole(0,.9,0,.169,.375,top,14,.204)
 body.pole(0,1.275,0,.202,.099,top,14,.11)
 body.pole(0,.878,0,.18,.047,0x201f28,14)
 body.box(0,1.14,.194,.014,.414,.015,0xd7bfa2)
 body.pole(0,1.301,0,.083,.18,skin,10)
 body.pole(0,1.336,0,.135,.06,top,12,.12)
 body.ball(0,1.571,.015,.146,skin,12,1.25)
 body.ball(0,1.652,-.027,.163,hair,12,.958)
 body.ball(0,1.561,-.077,.14,hair,10,1.14)
 body.box(0,1.55,.162,.023,.042,.022,skin)
 body.box(0,1.489,.148,.05,.01,.012,0x945852)
 for(let s of [-1,1]){
 body.ball(.14*s,1.546,0,.023,skin,6,1.5)
 body.box(.055*s,1.588,.153,.026,.014,.013,0x201923)
 body.box(.056*s,1.615,.147,.053,.009,.013,hair)
 if(longHair)body.ball(.124*s,1.49,-.047,.056,hair,8,2.79)
 }
 if(longHair)body.ball(0,1.455,-.118,.141,hair,12,1.43)
 else if(i%3===0){body.pole(0,1.683,0,.173,.072,top,12,.13);body.box(0,1.693,.141,.243,.029,.152,top)}
 if(hero){
 body.pole(0,1.219,0,.204,.047,white,14)
 body.box(0,1.102,-.189,.128,.084,.015,0xe9dbab)
 for(let j=0;j<3;j++)body.box(j*.023-.023,1.108,-.203,.013,.057,.009,top,.23)
 }else if(i%4===1){
 body.box(0,1.11,-.193,.305,.378,.154,0x56443d)
 body.box(0,1.08,-.29,.267,.19,.055,0x7d6455)
 }
 const trunk=body.mesh(group,lit),limbs=[]
 for(const s of [-1,1]){
 let upper=new Batch(),lower=new Batch()
 upper.pole(0,-.398,0,.079,.41,leg,8,.102)
 lower.pole(0,-.359,0,.056,.38,leg,8,.083)
 lower.box(0,-.399,.046,.149,.101,.267,i%3?0x29242b:white)
 lower.box(0,-.452,.046,.15,.025,.273,0x9c9ba2)
 const thigh=upper.mesh(group,lit),knee=lower.mesh(thigh,lit)
 thigh.position.set(.098*s,.868,0);knee.position.y=-.392
 upper=new Batch();lower=new Batch()
 upper.pole(0,-.284,0,.063,.282,top,8,.082);upper.ball(0,0,0,.082,top,8)
 if(hero)upper.pole(0,-.145,0,.081,.05,white)
 lower.pole(0,-.235,0,.046,.258,hero||i%2?top:skin,8,.065)
 lower.ball(0,-.274,.004,.06,skin,8,1.33)
 const shoulder=upper.mesh(group,lit),elbow=lower.mesh(shoulder,lit)
 shoulder.position.set(.202*s,1.276,0);shoulder.rotation.z=s*.105
 elbow.position.y=-.27
 limbs.push([thigh,knee,shoulder,elbow])
 }
 shadow(group,1.35,1.08)
 group.userData.walk=(a,k)=>{
 trunk.position.y=Math.abs(Math.sin(a))*k*.053
 trunk.rotation.y=Math.sin(a)*k*.185
 for(let n=0;n<2;n++){
 const [leg,knee,arm,elbow]=limbs[n],p=a+n*pi,v=Math.sin(p)*k
 leg.rotation.x=v-.115*k
 knee.rotation.x=.06+Math.max(0,Math.cos(p))*.91*k
 arm.rotation.x=-v*.86+.07+k*.24
 elbow.rotation.x=-.17-k*(.54+Math.max(v,0)*.55)
 }
 }
 group.userData.walk(0,0)
 return group
}
export function label(text,fg='#ffeed6',bg='#711f28'){
 const t=texture(512,112,(g,w,h)=>{g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;g.fillRect(0,6,w,3);g.fillRect(0,h-9,w,3);g.font='900 62px Microsoft YaHei, sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(text,w/2,h/2,w-34)})
 return new T.Mesh(new T.PlaneGeometry(4.6,1),new T.MeshBasicMaterial({map:t,side:T.DoubleSide}))
}
export function landmarks(scene){
 const b=new Batch(),iv=0xe7c6a4,red=0xff4967,light=0xffdd9b
 let x=492,z=-215
 b.pole(x,0,z,17,353,iv,12,8)
 for(let i=0;i<3;i++){
 const a=pi*i*2/3
 b.pole(x+Math.sin(a)*11,0,z+Math.cos(a)*11,5,300,0xd59585)
 for(let j=0;j<15;j++)b.pole(x+Math.sin(a)*(64-j*3.35),j*6,z+Math.cos(a)*(64-j*3.35),6,8,iv)
 }
 for(let [h,r] of [[93,50],[265,36],[347,15]]){
 b.ball(x,h,z,r,red,24)
 for(let j=-2;j<=2;j++)b.pole(x,h+r*.18*j,z,r*Math.sqrt(1-(j*.18)**2)+1,2.9,j===0?light:0x99355b,24)
 }
 for(let j=0;j<5;j++)b.ball(x,151+j*17,z,17,iv,12,.5)
 b.pole(x,352,z,6,115,iv,10,.45)
 for(let i=0;i<7;i++)b.pole(x,365+i*15,z,5.7-.68*i,7,red)
 b.ball(x,467,z,3,red)
 x=1073;z=486
 for(let i=0;i<126;i++){
 const a=i*.015,r=66-i*.19
 for(let j=0;j<12;j++){
 const p=t=>{const q=t*pi/6+a,R=r*(1+.115*Math.cos(t*pi/2));return [x+Math.sin(q)*R,z+Math.cos(q)*R]}
 let [u,v]=p(j),[U,V]=p(j+1)
 b.quad([u,i*5,v],[U,i*5,V],[U,i*5+5.8,V],[u,i*5+5.8,v],i%14===0?light:0x85bad1,.58+.24*Math.cos(j*.6),1,1,1)
 }
 }
 x=1242;z=380
 b.box(x,207,z,69,414,69,0x6192b3)
 for(let i=0;i<2;i++)b.box(x-28+56*i,447,z,14,71,67,0x78b6d9)
 b.box(x,484,z,71,16,72,0xa3dbee)
 for(let j=0;j<53;j++)b.box(x,8*j,z,70,1.5,70,j%5?0x99bac7:light)
 x=1088;z=305
 for(let j=0;j<28;j++){
 let r=47-j*1.37;b.pole(x,14*j,z,r,14,0xb1aa9d,8);b.pole(x,14*j+12,z,r+3,2,light,8)
 }
 b.pole(x,389,z,8,33,iv,8,.4)
 b.mesh(scene)
}
