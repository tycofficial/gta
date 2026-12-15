import {T,Batch,label,enamel} from './models.js?v=5'
import {dist} from './geo.js?v=5'
import {touches,solid} from './contacts.js?v=5'
export const schoolName='上海市第十中学（蓬莱路校区）'
export const localStops=[
 {name:schoolName,x:-399,z:2247,building:true,kind:1},
 {name:'河南南路蓬莱路',x:-227.5,z:2376,bus:true,lines:'64 66 66区间 929 306'},
 {name:'蓬莱路口',x:-270,z:2176,angle:-1.04},
 {name:'黄浦区市场监督管理局',x:-223,z:2438,building:true,kind:2},
 {name:'敬业中学',x:-604,z:2349,building:true,kind:1},
 {name:'上海市第十中学（永宁街校区）',x:-549,z:2478,building:true,kind:1}
]
const pi=Math.PI
function sign(g,name,w,h,y,z,bg,fg='#fff'){
 const m=label(name,fg,bg)
 m.material.userData.free=true;m.scale.set(w/4.6,h,1);m.position.set(0,y,z);g.add(m)
 return m
}
export function coachModel(){
 const g=new T.Group(),b=new Batch(),steel=0x303d51,blue=0x008dc2,white=0xebeae4
 b.box(0,1.1,0,2.44,1.54,10.12,white)
 b.box(0,2.08,0,2.43,1.36,10.08,0x102838)
 b.box(0,2.87,0,2.45,.29,10.12,blue)
 b.box(0,3.05,0,2.34,.11,9.92,white)
 b.box(0,3.25,-1,1.8,.33,4.4,0xccd1cc)
 for(let i=0;i<12;i++)b.box(0,3.43,-2.8+i*.31,1.44,.03,.12,steel)
 for(const s of [-1,1]){
 b.box(s*1.24,.55,0,.06,.52,10.11,blue)
 b.box(s*1.24,.96,0,.06,.135,10.11,0x37bdb7)
 for(let j=0;j<=8;j++){
 const z=-4.9+j*1.23
 b.box(s*1.23,2.05,z,.06,1.35,.087,steel)
 if(j<8){
 b.box(s*1.222,2.05,z+.59,.06,1.08,1.09,0x254663)
 b.box(s*1.26,2.35,z+.59,.02,.035,1.1,steel)
 }
 }
 b.box(s*1.35,2.43,4.88,.42,.064,.092,steel)
 b.box(s*1.54,2.21,4.88,.17,.56,.23,0x141e2e)
 b.box(s*.93,.76,5.1,.47,.24,.085,0xfff6cb)
 b.box(s*1.01,.96,-5.1,.21,.72,.08,0xd83224)
 b.box(s*1.01,.98,-5.15,.22,.091,.02,0xffab4e)
 }
 for(const z of [4.17,-.27])for(const u of [-1,1]){
 b.box(-1.262,1.44,z+u*.336,.07,2.32,.66,0x1d2736)
 b.box(-1.307,1.72,z+u*.336,.03,1.6,.54,0x2d5362)
 }
 for(let i=0;i<6;i++)b.box(0,1.31-i*.109,-5.094,1.45,.069,.06,steel)
 for(const s of [-1,1]){
 b.box(0,.581,s*5.11,.56,.23,.06,0x8be785)
 b.box(0,2.72,s*5.1,2.26,.38,.1,0x121720)
 }
 const shell=b.mesh(g,enamel)
 const cab=new T.Group(),dash=new Batch()
 for(const side of [-1,1]){
 dash.box(1.15*side,2,5.11,.109,2.7,.15,steel)
 dash.box(1.21*side,1.58,4.23,.15,1.12,2,steel)
 dash.box(1.29*side,2.33,5.45,.19,.49,.16,0x384852)
 dash.box(1.29*side,2.33,5.35,.14,.42,.02,0x9db5c7)
 }
 dash.box(0,3,4.64,2.53,.21,1.64,steel)
 dash.box(0,1.45,4.79,2.48,.65,.78,0x233047)
 dash.box(0,1.81,4.82,2.43,.079,.62,0x404858)
 dash.box(.65,1.93,4.83,.4,.19,.06,0x0c3844)
 for(let i=0;i<7;i++)dash.box(.52+i*.046,1.94,4.79,.021,.07,.006,0x5bf7df)
 for(let i=0;i<4;i++)dash.box(-.84+i*.056,1.86,4.66,.04,.04,.12,i>1?0xcf4337:0x4bc3ac)
 const dashboard=dash.mesh(cab);dashboard.castShadow=false;dashboard.receiveShadow=false
 const wheel=new T.Mesh(new T.TorusGeometry(.249,.024,8,36),new T.MeshBasicMaterial({color:0x121723}))
 wheel.position.set(.32,1.86,4.55);wheel.rotation.x=.51;cab.add(wheel)
 const spokes=new Batch()
 spokes.box(0,0,0,.47,.036,.055,0x353b43)
 spokes.box(0,0,0,.14,.1,.08,0x181e22)
 spokes.box(0,-.135,0,.041,.221,.048,0x373840)
 spokes.mesh(wheel)
 cab.visible=false;g.add(cab)
 const wheels=[]
 for(const z of [-3.06,2.85])for(const s of [-1,1]){
 const t=new Batch()
 t.pole(0,-.18,0,.5,.34,0x171b22,22)
 t.pole(0,.17,0,.32,.05,0x9aabba,20)
 t.pole(0,.22,0,.14,.04,steel,10)
 const m=t.mesh(g,enamel);m.position.set(s*1.13,.5,z);m.rotation.z=-s*pi/2;wheels.push(m)
 }
 const faces=[1,-1].map(d=>{
 const m=sign(g,'公交',2.1,.335,2.72,d*5.17,'#151a22','#ffb443')
 if(d<0)m.rotation.y=pi
 return m
 })
 const route=line=>{
 if(g.userData.line===line)return
 g.userData.line=line
 for(const f of faces){
 const c=f.material.map.image,ctx=c.getContext('2d')
 ctx.fillStyle='#141721';ctx.fillRect(0,0,c.width,c.height)
 ctx.fillStyle='#ffb033';ctx.textAlign='center';ctx.font='bold 76px sans-serif'
 ctx.fillText(line?line+'  上海公交':'上海公交',256,81,484);f.material.map.needsUpdate=true
 }
 }
 g.userData={route,wheels,lights:[],cab,shell,wheel,faces}
 return g
}
export function stopPosition(city,f){
 const named=f.bus&&city.at(f.x,f.z)?.r.find(a=>a.name&&a.w>=6&&f.name.startsWith(a.name))
 const road=named&&city.road(f.x,f.z,29,6,named.name)||f.bus&&city.road(f.x,f.z,18,7)||city.road(f.x,f.z,39,5)
 if(!road)return
 const {a,x,z}=road
 const side=((f.x-x)*a.dz-(f.z-z)*a.dx)<0?-1:1
 const off=side*(a.w/2+1.37),lane=side*Math.max(0,a.w/2-1.66)
 return {x:x+off*a.dz,z:z-off*a.dx,angle:a.angle-side*pi/2,lane:{x:x+lane*a.dz,z:z-lane*a.dx,angle:a.angle+(side>0?pi:0)}}
}
function station(f){
 const g=new T.Group(),b=new Batch()
 for(const side of [-1,1]){
 b.pole(2.42*side,0,-.41,.065,2.88,0x556673)
 b.box(2.43*side,1.43,0,.08,2.77,1.12,0x526879)
 }
 b.box(0,2.85,0,5.54,.13,1.94,0x008879)
 b.box(0,1.69,-.51,4.95,1.62,.14,0xe7e6cf)
 b.box(0,.52,0,3.56,.16,.68,0x78462a)
 for(const s of [-1,1])b.box(s*1.4,.27,0,.1,.5,.45,0x354560)
 b.mesh(g)
 sign(g,f.name,4.87,.62,2.23,-.395,'#025954')
 sign(g,f.lines||'上海公交',4.73,.52,1.52,-.395,'#f0f1d4','#13494f')
 return g
}
function portal(f){
 const g=new T.Group(),b=new Batch(),school=f.school
 for(const side of [-1,1]){
 b.box(side*3.73,1.95,0,.58,3.93,.7,0xdfcfb7)
 b.box(side*3.73,.51,0,.7,1.02,.86,0x7a706e)
 if(school){
 b.box(side*6.45,.48,0,5.16,.94,.29,0xa68266)
 for(let j=0;j<21;j++)b.pole(side*(4+j*.245),.85,0,.033,1.35,0x36434d)
 b.box(side*6.45,2.04,0,5.16,.058,.09,0x36434d)
 }
 }
 b.box(0,3.65,0,8.15,1.02,.68,0xebe1ca)
 b.box(0,4.21,0,8.8,.16,1.12,0x3f4e52)
 if(f.name===schoolName){
 // The OSM sports pitch sits behind this gate. Use a small athletics court.
 b.box(0,.052,-28,36,.085,23,0x984f43)
 b.box(0,.12,-28,31,.031,18,0x357e70)
 for(let s of [-1,1]){
 b.box(s*14,.15,-28,.133,.02,15,0xf3dfbd)
 b.box(0,.15,-28+s*7.5,28,.02,.12,0xf3dfbd)
 b.pole(s*13,0,-28,.073,3.65,0x405265)
 b.box(s*13,3.15,-28,.1,1.15,1.95,0xe1e2d6)
 b.box(s*12.72,2.9,-28,.57,.06,.6,0xde532b)
 }
 b.box(0,.15,-28,.12,.02,15,0xf3dfbd)
 }
 b.mesh(g)
 sign(g,f.name,7.95,.94,3.68,.36,school?'#813331':'#153c62','#fff2c5')
 return g
}
export function streetFurniture(world,x,z,remove){
 const city=world.city,cache=world.streetProps??=new Map()
 world.sites=city.features(x,z,206)
 const keep=new Set()
 for(const f of world.sites){
 if(!f.bus&&!f.school&&!f.civic)continue
 if(keep.size>14)break
 if(cache.has(f)){keep.add(f);continue}
 const s=stopPosition(city,f)
 if(!s)continue
 let g
 if(f.bus){g=station(f);f.lane=s.lane}
 else g=portal(f)
 g.position.set(s.x,.05,s.z);g.rotation.y=s.angle
 f.gate={x:s.x,z:s.z}
 keep.add(f);cache.set(f,g);world.scene.add(g)
 }
 for(const [f,g] of cache)if(!keep.has(f)){remove(g);cache.delete(f)}
}
export function nextBus(game){
 if(game.coach||game.indoor)return
 const f=game.world.sites.find(q=>q.bus&&q.lane&&dist(q,game.P)<88)
 if(!f){game.waiting=null;game.bus.visible=false;return}
 if(game.waiting?.f===f)return
 const lane=f.lane
 for(const slide of [0,9,-9,15,-15]){
 const x=lane.x+Math.sin(lane.angle)*slide,z=lane.z+Math.cos(lane.angle)*slide
 if(touches(x,z,lane.angle,2,game.P.x,game.P.z,game.P.angle,+game.drive)||solid(game.city,x,z,lane.angle,2))continue
 if(!game.drive&&touches(x,z,lane.angle,2,game.park.x,game.park.z,game.park.angle,1))continue
 game.waiting={x,z,angle:lane.angle,f}
 game.bus.position.set(x,.094,z);game.bus.rotation.y=lane.angle
 game.bus.userData.route(f.lines.split(' ')[0]);game.bus.visible=true
 for(const u of game.world.traffic)if(touches(x,z,lane.angle,2,u.m.position.x,u.m.position.z,u.m.rotation.y,1))u.r=null
 return
 }
 game.waiting=null;game.bus.visible=false
}
