import {T,Batch,texture} from './models.js?v=5'
import {night} from './light.js?v=5'

// Each photo is tied to the front edge of its own OSM footprint. Endpoints run
// from left to right as viewed from the street, in local east/south coordinates.
export const fronts=[
 ['上海特别市临时政府旧址','former',-327,2201.5,-290,2177.5,9],
 ['上海音乐厅','concert',-1592,1195.5,-1620,1214.5,20],
 ['小桃园清真寺','mosque',-471.5,1950.5,-446.5,1942,11],
 ['杏花楼','bakery',-1000,433.5,-1027,440.5,28],
 ['上海铁路博物馆','railway',-1733,-1308,-1716,-1314,17],
 ['巴金图书馆','bajin',-1156,-1414.5,-1138,-1422.5,11],
 ['上海浦东发展银行','bank',-406.5,265,-417,182.5,28],
 ['上海海关','customs',-419.5,171.8,-424,131.5,35],
 ['外滩18号','chartered',-445,-31,-447.5,-60.5,24],
 ['怡和洋行大楼','jardine',-425,-234.5,-419.5,-281,28],
 ['中国银行大楼','boc',-442.5,-151,-439,-178.5,44],
 ['和平饭店','peace',-445.8,-111,-446.2,-139,39],
 ['中国工商银行','icbc',-437.5,-183,-433.5,-210,32],
 ['东方汇理银行大楼','orient',-416.5,-325.5,-416,-347.5,19],
 ['上海总会大楼','club',-297.5,477.5,-308,442.5,23],
 ['上海亚细亚大楼','asia',-284,517.5,-296,479,30],
 ['上海大厦','mansions',-458,-690,-405,-681,60],
 ['四行仓库','warehouse',-2264,-202.5,-2173,-264.5,19]
]
export const featured=fronts.map(([name,id,x,z,u,v,h])=>({
 name,building:true,real:true,inside:['bank','peace','club','customs','bakery'].includes(id),x:(x+u)/2,z:(z+v)/2
}))
export function photoArrival(city,point){
 const spec=fronts.find(([name,id,x,z])=>point.name===name&&Math.hypot(x-point.x,z-point.z)<160)
 if(!spec)return
 const [,id,x,z,u,v,h]=spec
 const dx=u-x,dz=v-z,len=Math.hypot(dx,dz)
 const X=(x+u)/2,Z=(z+v)/2
 const radius=id==='warehouse'||id==='former'||id==='bakery'?9:id==='bank'?27:21
 let spot=city.road(X-dz*radius/len,Z+dx*radius/len,70,id==='former'||id==='mosque'?4:7)
 if(spot)spot.look={x:X,z:Z,h}
 return spot
}
export function frontage(o){
 return fronts.find(([name,id,x,z])=>o.name===name&&x>=o.l-4&&x<=o.r+4&&z>=o.t-4&&z<=o.b+4)
}
const loader=new T.TextureLoader()
function projected(g,id,x,z,u,v,low,hi){
 const dx=u-x,dz=v-z,w=Math.hypot(dx,dz)
 let geo=new T.PlaneGeometry(w,hi-low)
 let material=new T.MeshLambertMaterial({color:0xe0c6a7,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-3})
 const mesh=new T.Mesh(geo,material)
 mesh.castShadow=true;mesh.receiveShadow=true
 // Local +Z points towards the street. Offset just enough to clear the wall.
 mesh.rotation.y=Math.atan2(-dz,dx)
 mesh.position.set((x+u)/2-dz*.36/w,(hi+low)/2,(z+v)/2+dx*.36/w)
 material.userData.free=true;mesh.visible=false;g.add(mesh)
 const tex=loader.load('streets/'+id+'.webp',()=>{
 if(mesh.userData.retired){tex.dispose();return}
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=6
 material.map=tex;material.color.set(0xfff5e8);material.emissive.set(0xffb865)
 material.emissiveMap=tex;material.emissiveIntensity=.19
 material.needsUpdate=true;mesh.visible=true
 })
 mesh.onBeforeRender=()=>{material.emissiveIntensity=night.value?.44:.115}
}
export function architecture(g,spec){
 const [,id,x,z,u,v,h]=spec
 const dx=u-x,dz=v-z,w=Math.hypot(dx,dz),a=Math.atan2(-dz,dx)
 const b=new Batch(),axis=(f,d)=>[x+dx*f+dz*d/w,z+dz*f-dx*d/w]
 function box(f,y,d,W,H,D,color){
 const [U,V]=axis(f,d)
 b.box(U,y,V,W,H,D,color,a)
 }
 const edge=0xbca88a,stone=0xd1bf9e
 projected(g,id,x,z,u,v,0,id==='bakery'?15:h)
 box(.5,h+.12,1,w+.6,.52,3.7,stone)
 box(.5,h-.63,.2,w+.45,.16,1.67,edge)
 box(.5,.35,0,w,.6,1.15,stone)
 const [X,Z]=axis(.5,11)
 if(id==='former'){
 for(let i=0;i<11;i++)box(.5,h+.2+i*.31,9,w-i*1.25,.35,20-i*1.69,0x95462d)
 }else if(id==='bank'){
 b.pole(X,h,Z,11,8,0x9d8d7e,20,10)
 b.pole(X,h+8,Z,10.8,.72,stone,20)
 b.ball(X,h+8.1,Z,10.25,0x998779,24,.94)
 b.pole(X,h+17,Z,1.8,2.8,stone,10)
 b.pole(X,h+19,Z,.1,5,edge)
 for(let i=0;i<6;i++)box(.394+i*.0424,9.5,-1.1,.55,18.5,.77,stone)
 box(.5,18.9,-.84,w*.24,.62,3,stone)
 }else if(id==='customs'){
 box(.5,h+3,9,21,6,17,stone)
 box(.5,h+10,9,14,10,14,edge)
 box(.5,h+16,9,12.4,4,12.4,stone)
 for(let i=0;i<4;i++){
 let A=a+i*Math.PI/2
 let [X,Z]=axis(.5,9)
 const U=X+Math.sin(A)*6.7,V=Z+Math.cos(A)*6.7
 projected(g,'clock',U-5.9*Math.cos(A),V+5.9*Math.sin(A),U+5.9*Math.cos(A),V-5.9*Math.sin(A),h+12,h+24)
 }
 box(.5,h+18,9,12.8,12,12.8,stone)
 box(.5,h+24,9,13.6,.6,13.6,edge)
 box(.5,h+26,9,7,4,7,0xab9365)
 box(.5,h+32,9,.15,10,.15,edge)
 box(.5,h+36,9,2.7,1.6,.04,0xe43422)
 }else if(id==='peace'){
 projected(g,'wing',-511,-98,-449,-110.6,0,h)
 box(.5,45,11,22,12,22,edge)
 projected(g,'peaceTop',...axis(.105,0),...axis(.895,0),h,52)
 for(let j=0;j<18;j++)box(.5,52+j*1.05,11,24-1.19*j,1.15,24-1.19*j,0x275356)
 b.pole(X,70,Z,.16,6,0x464145)
 }else if(id==='boc'){
 box(.5,50,10,19,12,19,edge)
 projected(g,'bocTop',...axis(.15,0),...axis(.85,0),h,56)
 box(.5,56,10,22,1.2,21,0x514d4e)
 for(let i=0;i<5;i++)box(.5,56+i*.58,10,20-i*3,.64,20-i*3,0x494550)
 }else if(id==='mansions'){
 box(.5,65,12,24,10,14,edge);box(.5,73,12,13,8,13,stone)
 }
 b.mesh(g)
}
function roadLabel(name,axis,flip,along){
 const t=texture(768,210,(c,w,h)=>{
 c.fillStyle='#f7f7ed';c.fillRect(0,0,w,h)
 c.fillStyle=axis?'#1276a0':'#117361';c.fillRect(6,6,w-12,h-12)
 c.fillStyle='#fff';c.textAlign='center';c.textBaseline='middle'
 c.font='bold 89px Microsoft YaHei,sans-serif';c.fillText(name,w/2,81,w-165)
 c.font='bold 48px Microsoft YaHei'
 if(along){
 c.font='bold 46px sans-serif'
 c.fillText('↑   向'+along,w/2,157)
 return
 }
 let sides=axis?['西','东']:['南','北'];if(flip)sides.reverse()
 c.fillText(sides[0],50,147);c.fillText(sides[1],w-50,147)
 c.fillRect(101,147,w-202,5)
 c.beginPath();c.moveTo(78,150);c.lineTo(111,135);c.lineTo(111,165);c.fill()
 c.beginPath();c.moveTo(w-78,150);c.lineTo(w-111,135);c.lineTo(w-111,165);c.fill()
 })
 t.anisotropy=4
 const m=new T.MeshBasicMaterial({map:t})
 m.userData.free=true
 return new T.Mesh(new T.PlaneGeometry(4.29,1.14),m)
}
// Place a northbound marker just beyond the first lamp on the Bund.
const bundPost={x:-380,z:249,dx:-.208,dz:-.978,angle:-.21,w:12,name:'中山东一路',fixed:true}
function junction(){
 const g=new T.Group(),b=new Batch()
 // The crossroads, crosswalks and signals follow the local OSM road geometry.
 for(const [x,z,angle,w] of [[-276,2161,.394,19],[-265,2188,.31,19],[-284,2187,-1.09,5.8],[-253.5,2161,-.96,5.5]]){
 for(let q=-w*.5+.47;q<w*.5;q+=.91){
 b.box(x+q*Math.cos(angle),.107,z-q*Math.sin(angle),.46,.012,3.4,0xe1dfd3,angle)
 }
 }
 for(const [x,z,yaw] of [[-281.8,2166.5,.35],[-252.4,2172.5,3.5],[-274,2188,-1],[-262,2157,2.1]]){
 b.pole(x,0,z,.079,4.74,0x40434a,8)
 b.box(x,4.34,z,.52,1.5,.34,0x182333,yaw)
 for(let i=0;i<3;i++)b.ball(x+.176*Math.sin(yaw),4.79-.45*i,z+.176*Math.cos(yaw),.152,i===(yaw<1&&yaw>0||yaw>3?2:0)?i===2?0x32ed91:0xfc4c37:0x303439,8)
 }
 const sign=roadLabel('蓬莱路',true,false)
 sign.position.set(-281.8,3.02,2166.6);sign.rotation.y=.37;g.add(sign)
 // This real shop image is archival. Its address within the block is approximate.
 projected(g,'fruit',-230,2158.95,-238,2163.75,.22,4)
 b.mesh(g);return g
}
export function signs(world,x,z,remove){
 if(Math.hypot(x+270,z-2176)<290){
 if(!world.junction){world.junction=junction();world.scene.add(world.junction)}
 }else if(world.junction){remove(world.junction);world.junction=null}

 // Face signs toward approaching traffic, using the actual intersecting street.
 const city=world.city,kept=new Set(),points=[],cache=world.posts??=new Map()
 const views=world.paths.filter(r=>r.name&&!r.bridge&&Math.hypot(x-r.x,z-r.z)<185)
 views.sort((a,b)=>Math.hypot(x-a.x,z-a.z)-Math.hypot(x-b.x,z-b.z))
 if(Math.hypot(x+380,z-249)<170)views.unshift(bundPost)
 for(const road of views){
 if(kept.size>21)break
 const {dx,dz,w}=road
 const cross=city.at(road.x,road.z)?.r.find(b=>b.name&&b.name!==road.name&&!b.bridge&&Math.abs(dx*b.dx+dz*b.dz)<.78&&Math.min(Math.hypot(b.x-road.x,b.z-road.z),Math.hypot(b.u-road.x,b.v-road.z))<4)
 if(!cross&&points.some(p=>p.n===road.name&&Math.hypot(p.x-road.x,p.z-road.z)<78))continue
 let n=cross?.name||road.name
 const px=road.fixed?-375.5:road.x+dx*10+dz*(w*.5+1.16),pz=road.fixed?232:road.z+dz*10-dx*(w*.5+1.16)
 if(points.some(p=>Math.hypot(p.x-px,p.z-pz)<22)||city.water(px,pz)||city.building(px,pz,.28))continue
 if(city.road(px,pz,3.6,8))continue
 points.push({x:px,z:pz,n:road.name});kept.add(road)
 if(cache.has(road))continue
 const g=new T.Group(),b=new Batch()
 b.pole(0,0,0,.071,3.95,0xb9c6c9,7);b.pole(0,0,0,.155,.29,0x424d61,8)
 b.box(0,3.51,0,4.32,1.16,.135,0xd1dadd)
 const ref=cross||road,axis=Math.abs(ref.dx)>Math.abs(ref.dz)
 for(let s of [-1,1]){
 const ahead=axis?(dx*s<0?'东':'西'):(dz*s<0?'南':'北')
 let f=roadLabel(n,axis,axis?dz*s<0:dx*s>0,cross?null:ahead)
 f.position.set(0,3.51,.084*s);f.rotation.y=s>0?0:Math.PI;g.add(f)
 }
 b.mesh(g);g.position.set(px,0,pz);g.rotation.y=road.angle
 world.scene.add(g);cache.set(road,g)
 }
 for(const [r,g] of cache)if(!kept.has(r)){remove(g);cache.delete(r)}
}
