export const sq=(x,z)=>x*x+z*z,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const clamp=(x,l,h)=>Math.min(h,Math.max(l,x)),mix=(a,b,t)=>a+(b-a)*t
export function hash(x,z=0){let a=Math.imul(Math.floor(x*7),1597334677)^Math.imul(Math.floor(z*11),3812015801);a=Math.imul(a^(a>>>16),2246822519);a=Math.imul(a^(a>>>13),3266489917);return ((a^(a>>>16))>>>0)/4294967296}
export function nearest(x,z,a,b,c,d){
 const u=c-a,v=d-b,t=clamp(((x-a)*u+(z-b)*v)/(u*u+v*v||1),0,1)
 return sq(x-a-t*u,z-b-t*v)
}
export function contains(a,x,z){
 let hit=false
 for(let i=0,j=a.length-2;i<a.length;j=i,i+=2){
 let u=a[i],v=a[i+1],s=a[j],t=a[j+1]
 if((v>z)!=(t>z)&&x<(s-u)*(z-v)/(t-v)+u)hit=!hit
 }return hit
}
const names=['霓虹唱片','老周面馆','春江茶社','弄堂照相馆','夜航书店','日升车房','海鸥咖啡','淮海裁缝铺','阿婆小吃','东风钟表','江畔花房','晨光杂货']
export const owners=['阿强','小方','沈师傅','阿琴','老许','陆叔','小满','顾姐','陈伯','阿水','小戴','林姨']
export const places=[
 ['外滩',121.486,31.236],['陆家嘴',121.498,31.24],['豫园',121.491,31.227],['人民广场',121.475,31.232],['北外滩',121.504,31.251],['武康路',121.436,31.204],['静安寺',121.445,31.224],['徐家汇',121.437,31.195],['新天地',121.475,31.22],['虹桥枢纽',121.317,31.195],['浦东机场',121.80,31.15],['松江',121.228,31.032],['宝山',121.49,31.405],['嘉定',121.266,31.38],['崇明',121.397,31.626],['青浦',121.124,31.15],['金山',121.34,30.743],['临港',121.92,30.907],['奉贤',121.47,30.92],['闵行',121.386,31.11],['杨浦',121.525,31.30],['普陀',121.397,31.25],['长宁',121.41,31.21],['浦东',121.55,31.223],['朱家角',121.05,31.11],['五角场',121.515,31.301]
].map(([name,x,z])=>({name,x:Math.round((x-121.49)*95260),z:Math.round((31.24-z)*110880)}))
export const cell=256,key=(i,j)=>i+'_'+j,ID=(x,z)=>key(Math.floor(x/cell),Math.floor(z/cell))
const pack=x=>Math.floor((x+2048)/4096)
export async function decode(name){
 let r=await fetch('city/'+name+'.bin?v=5')
 if(!r.ok)throw Error('地图分区 '+name+' 下载失败')
 const body=r.body.pipeThrough(new DecompressionStream('gzip'))
 const data=await new Response(body).json()
 if(data.f){
 for(let v of data.f){
 let a=[v[1],v[2]]
 for(let i=3;i<v.length;i++)a.push(a[i-3]+v[i])
 a.push(a[0],a[1])
 data.b.push(['',a,v[0],v[0]>=18?1:2,1])
 }
 delete data.f
 }
 return data
}
let index
export function getAtlas(){
 if(!index)index=decode('atlas').then(a=>{a.files=new Set(a.tiles);return a}).catch(e=>{index=null;throw e})
 return index
}
export class City{
 constructor(){this.grid=new Map();this.parts=new Map();this.loaded=new Set();this.version=0}
 slot(i,j){
 let id=key(i,j),s=this.grid.get(id)
 if(!s){s={id,i,j,x:i*cell,z:j*cell,r:[],b:[],w:[],g:[],structures:[],streets:[],features:[]};this.grid.set(id,s)}
 return s
 }
 add(x,z,u,v,k,item,pad=0){
 for(let i=Math.floor((x-pad)/cell);i<=Math.floor((u+pad)/cell);i++)
 for(let j=Math.floor((z-pad)/cell);j<=Math.floor((v+pad)/cell);j++)this.slot(i,j)[k].push(item)
 }
 area(rings,type,name,realHeight=0,category=0,remote=0){
 const a=rings[0]
 let l=Infinity,t=l,r=-l,b=r
 for(let i=0;i<a.length;i+=2){l=Math.min(l,a[i]);r=Math.max(r,a[i]);t=Math.min(t,a[i+1]);b=Math.max(b,a[i+1])}
 const x=(l+r)/2,z=(t+b)/2,rand=hash(x,z),idx=Math.floor(rand*12)
 const item={x,z,l,t,r,b,a,rings,rand,idx,remote,named:!!name,name:name||names[idx],owner:owners[Math.floor(hash(z,x)*12)]}
 if(type==='b'){
 item.h=Math.min(170,6+Math.floor((Math.min(r-l,b-t)*.7+7)*(.2+hash(x+6,z)**3*5)/3)*3)
 if(x< -400&&x> -600&&Math.abs(z)<650)item.h=Math.min(52,24+Math.round(rand*6)*4)
 if(!name&&category&&category<6)item.name=['','邻里会客厅','弄堂人家','城市会客厅','城市阅览室','机修工坊'][category]
 item.category=category||(/饭店|酒店|大楼|大厦/.test(name)?3:/书店|书局|图书馆|大学/.test(name)?4:0)
 if(!item.category)item.category=[4,6,6,3,4,5,6,7,6,3,7,7][idx]
 if(category===2)item.h=4+Math.round(rand*2)*3
 if(category===1)item.h=12+Math.round(rand*11)*3
 if(category===5||category===4)item.h=Math.min(item.h,category===5?14:32)
 if(realHeight>=2)item.h=realHeight
 if(!name&&remote)item.name=category===1?'居民楼':'街坊住宅'
 if(name==='黄浦区市场监督管理局')item.civic=true
 if(/上海中心大厦|东方明珠电视塔|上海环球金融中心|金茂大厦/.test(name))item.landmark=true
 }
 this.add(l,t,r,b,type,item,type==='b'?20:0)
 this.slot(Math.floor(x/cell),Math.floor(z/cell)).structures.push([type,item])
 }
 unpack(data,seen){
 for(const [w,name,a,bridge,one] of data.r){
 if(bridge===2&&name.includes("外滩隧道"))continue
 let uid='r'+a[0]+':'+a[1]+':'+a.at(-2)+':'+a.at(-1)+':'+a.length+':'+a[2]
 if(this.loaded.has(uid))continue
 this.loaded.add(uid)
 for(let n=0;n<a.length-2;n+=2){
 const x=a[n]*.5,z=a[n+1]*.5,dx=a[n+2]*.5-x,dz=a[n+3]*.5-z,len=Math.hypot(dx,dz),m=Math.ceil(len/100)
 for(let f=0;f<m;f++){
 let x1=x+dx*f/m,z1=z+dz*f/m,x2=x+dx*(f+1)/m,z2=z+dz*(f+1)/m
 const road={x:x1,z:z1,u:x2,v:z2,w,name,bridge,one,len:len/m,dx:dx/len,dz:dz/len,angle:Math.atan2(dx,dz)}
 this.add(Math.min(x1,x2),Math.min(z1,z2),Math.max(x1,x2),Math.max(z1,z2),'r',road,40)
 this.slot(Math.floor((x1+x2)/cell/2),Math.floor((z1+z2)/cell/2)).streets.push(road)
 }
 }
 }
 for(const kind of ['b','w','g'])for(let data0 of data[kind]){
 const rings=kind==='b'?[data0[1]]:data0,a=rings[0]
 const id=kind+a[0]+'_'+a[1]+'_'+a[2]+'_'+a[3]+'_'+a.length
 if(this.loaded.has(id))continue
 this.loaded.add(id)
 for(let ar of rings)for(let n=0;n<ar.length;n++)ar[n]*=.5
 this.area(rings,kind,kind==='b'?data0[0]:'',data0[2],data0[3],data0[4])
 }
 for(const [name,x,z,kind,ring] of data.p||[]){
 const feature={name,x,z,kind,ring,school:kind===1,civic:kind===2,idx:3,category:4,owner:kind===1?'陈老师':'小周'}
 this.slot(Math.floor(x/cell),Math.floor(z/cell)).features.push(feature)
 }
 for(const [name,x,z,lines] of data.s||[]){
 this.slot(Math.floor(x/cell),Math.floor(z/cell)).features.push({name,x,z,lines,bus:true})
 }
 this.version++
 }
 async load(i,j){
 const k=key(i,j)
 if(!this.parts.has(k)){
 const p=(async()=>{if(k!=='0_0'&&!(await getAtlas()).files.has(k))return
 const data=await decode(k);this.unpack(data)})().catch(e=>{this.parts.delete(k);throw e})
 this.parts.set(k,p)
 }
 return this.parts.get(k)
 }
 around(x,z,r){
 const jobs=[]
 for(let i=pack(x-r);i<=pack(x+r);i++)for(let j=pack(z-r);j<=pack(z+r);j++)jobs.push(this.load(i,j))
 return Promise.all(jobs)
 }
 at(x,z){return this.grid.get(ID(x,z))}
 features(x,z,r){
 const a=[]
 for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)
 for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)
 for(let q of this.grid.get(key(i,j))?.features||[])if(Math.hypot(x-q.x,z-q.z)<r)a.push(q)
 return a.sort((u,v)=>Math.hypot(u.x-x,u.z-z)-Math.hypot(v.x-x,v.z-z))
 }
 road(x,z,range=40,min=5,name=null){
 let best=range*range,result
 const visit=s=>{if(!s)return
 for(const a of s.r){
 if(a.w<min||name&&a.name!==name)continue
 let t=clamp((x-a.x)*a.dx+(z-a.z)*a.dz,0,a.len),u=a.x+a.dx*t,v=a.z+a.dz*t,d=sq(x-u,z-v)
 if(d<best){best=d;result={x:u,z:v,d:Math.sqrt(d),a,angle:a.angle}}
 }}
 if(range<=40)visit(this.at(x,z))
 else for(let i=Math.floor((x-range)/cell);i<=Math.floor((x+range)/cell);i++)
 for(let j=Math.floor((z-range)/cell);j<=Math.floor((z+range)/cell);j++)visit(this.grid.get(key(i,j)))
 return result
 }
 building(x,z,r){
 let best=r*r,hit
 for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)for(const o of this.grid.get(key(i,j))?.b||[]){
 if(o.l>x+r||o.r<x-r||o.t>z+r||o.b<z-r)continue
 if(contains(o.a,x,z))return o
 for(let i=2;i<o.a.length;i+=2){
 const d=nearest(x,z,o.a[i-2],o.a[i-1],o.a[i],o.a[i+1])
 if(d<best){hit=o;best=d}
 }
 }return hit
 }
 water(x,z){
 for(const o of this.at(x,z)?.w||[]){
 if(x<o.l||x>o.r||z<o.t||z>o.b||!contains(o.a,x,z))continue
 if(!o.rings.slice(1).some(a=>contains(a,x,z)))return true
 }return false
 }
 blocked(x,z,r){
 if(Math.abs(x)>70000||Math.abs(z)>72000)return true
 const rd=this.road(x,z,12,4)
 if(rd&&rd.d<rd.a.w*.5)return false
 return this.water(x,z)||!!this.building(x,z,r)
 }
}
