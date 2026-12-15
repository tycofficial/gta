import {decode,getAtlas,places,dist,clamp,contains,nearest} from './geo.js?v=5'
const $=id=>document.getElementById(id)
const indexed=new Map(),files=new Map()
let gazette,requestTime=0
function vectors(data){
 const result=[]
 for(let type of ['w','g','b','r'])for(let item of data[type]){
 const line=type==='r',building=type==='b',shapes=line?[item[2]]:building?[item[1]]:item
 const a=shapes[0],path=new Path2D()
 for(const ring of shapes){
 path.moveTo(ring[0]/2,ring[1]/2)
 for(let i=2;i<ring.length;i+=2)path.lineTo(ring[i]/2,ring[i+1]/2)
 if(!line)path.closePath()
 }
 let l=1e7,t=l,r=-l,b=-l
 for(let i=0;i<a.length;i+=2){l=Math.min(l,a[i]/2);r=Math.max(r,a[i]/2);t=Math.min(t,a[i+1]/2);b=Math.max(b,a[i+1]/2)}
 result.push({l,r,t,b,path,a,type,name:line?item[1]:building?item[0]:'',w:line?item[0]:0,tunnel:line&&item[3]===2})
 }
 for(const [name,x,z,kind,a] of data.p||[]){
 const path=new Path2D()
 if(a){path.moveTo(a[0]/2,a[1]/2);for(let i=2;i<a.length;i+=2)path.lineTo(a[i]/2,a[i+1]/2);path.closePath()}
 result.push({type:'p',name,kind,x,z,l:x,r:x,t:z,b:z,path})
 }
 for(const [name,x,z,lines] of data.s||[])result.push({type:'s',name,x,z,lines,l:x,r:x,t:z,b:z})
 return result
}
const tile=x=>Math.floor((x+2048)/4096)
export function requestDetails(m){
 clearTimeout(requestTime)
 if(m.z<.09)return
 requestTime=setTimeout(async()=>{
 if($('map').hidden)return
 let index=await getAtlas().catch(()=>null)
 if(!index)return
 const rx=Math.min(5400,innerWidth/m.z*.54),ry=Math.min(5400,innerHeight/m.z*.54)
 const jobs=[]
 for(let i=tile(m.x-rx);i<=tile(m.x+rx);i++)for(let j=tile(m.y-ry);j<=tile(m.y+ry);j++){
 const id=i+'_'+j
 if(!index.files.has(id))continue
 if(indexed.has(id)){let o=indexed.get(id);indexed.delete(id);indexed.set(id,o);continue}
 if(files.has(id))continue
 files.set(id,1)
 jobs.push(decode(id).then(a=>{
 indexed.set(id,vectors(a))
 while(indexed.size>(navigator.maxTouchPoints?10:16))indexed.delete(indexed.keys().next().value)
 }).catch(()=>{}).finally(()=>files.delete(id)))
 }
 if(jobs.length){await Promise.all(jobs);if(!$('map').hidden)m.paint(true)}
 },115)
}
export function drawDistricts(m,g,x,y,z,w,h){
 m.shapes=[]
 if(z<.09)return
 const L=x-w*.51/z,R=x+w*.51/z,T=y-h*.52/z,B=y+h*.52/z
 const roads=[],buildings=[],seen=new Set(),groups={w:[],g:[]}
 for(let i=tile(L);i<=tile(R);i++)for(let j=tile(T);j<=tile(B);j++){
 for(const s of indexed.get(i+'_'+j)||[]){
 if(s.r<L||s.l>R||s.b<T||s.t>B)continue
 const id=s.type+s.l+'_'+s.r+'_'+s.t+'_'+s.b
 if(seen.has(id))continue
 seen.add(id);m.shapes.push(s)
 if(s.type==='r')roads.push(s)
 else if(s.type==='b')buildings.push(s)
 else if(groups[s.type])groups[s.type].push(s)
 }
 }
 for(let k of ['g','w']){
 g.fillStyle=k==='g'?'#1c4745':'#125778'
 for(let a of groups[k])g.fill(a.path,'evenodd')
 }
 g.strokeStyle='#678093';g.lineWidth=.75/z
 for(let a of buildings){
 g.fillStyle=a.name?'#425773':'#2d425c'
 g.fill(a.path)
 if(z>.37)g.stroke(a.path)
 }
 for(const s of m.shapes)if(s.type==='p'&&s.kind===1){
 g.fillStyle='#219b9e45';g.strokeStyle='#60cfca';g.lineWidth=1.25/z;g.fill(s.path);g.stroke(s.path)
 }
 roads.sort((a,b)=>a.w-b.w);g.lineCap='round';g.lineJoin='round'
 for(let stage of [0,1])for(let a of roads){
 if(a.w<4&&z<.26)continue
 g.lineWidth=Math.max(.74/z,a.w*.84)+(stage?0:1.9/z)
 g.strokeStyle=!stage?'#0d202e':a.w>=13?'#d2a571':a.w>=10?'#95afc6':a.w>=6?'#70889e':'#3d5b75'
 if(a.tunnel){g.setLineDash([4/z,3/z]);g.globalAlpha=.62}
 g.stroke(a.path)
 if(a.tunnel){g.setLineDash([]);g.globalAlpha=1}
 }
}
function roadSamples(s,x,y,z,w,h){
 const a=s.a,candidates=[]
 let best=-Infinity
 for(let i=2;i<a.length;i+=2){
 const X=(a[i-2]/2-x)*z+w/2,Y=(a[i-1]/2-y)*z+h/2,dx=(a[i]-a[i-2])/2*z,dy=(a[i+1]-a[i-1])/2*z,ll=Math.hypot(dx,dy)
 if(ll<.1)continue
 const t=clamp(((w/2-X)*dx+(h/2-Y)*dy)/(ll*ll),.05,.95)
 const angle=Math.atan2(dy,dx),rot=angle>Math.PI/2?angle-Math.PI:angle< -Math.PI/2?angle+Math.PI:angle
 for(let q of ll>180?[t,.25,.75,.5]:[.5]){
 const px=X+dx*q,py=Y+dy*q
 if(px<0||py<0||px>w||py>h)continue
 let score=Math.min(ll,160)-Math.hypot(px-w/2,py-h/2)*.2
 if(score>best){candidates.unshift([px,py,rot]);best=score}else if(candidates.length<7)candidates.push([px,py,rot])
 }
 }
 return candidates
}
export function labels(m,g,w,h){
 const {x,y,z}=m
 const placed=[],used=new Map()
 for(const q of [m.g.P,m.target]){
 const X=w/2+(q.x-x)*z,Y=h/2+(q.z-y)*z
 placed.push([X-11,Y-11,X+11,Y+11])
 }
 const rect=$('map').getBoundingClientRect()
 for(let id of ['finder','maptools','travel','pins']){
 const el=$(id)
 if(!el||el.hidden)continue
 let r=el.getBoundingClientRect()
 if(r.width)placed.push([r.left-rect.left,r.top-rect.top,r.right-rect.left,r.bottom-rect.top+(id==='finder'?25:0)])
 }
 function add(name,px,py,ang,color,size,spacing=310,weight='600'){
 if(!name)return false
 const tx=name.length>18?name.slice(0,17)+'…':name
 g.font=weight+' '+size+'px "Microsoft YaHei",sans-serif'
 let a=g.measureText(tx).width/2,b=size*.54,dx=Math.abs(Math.cos(ang))*a+Math.abs(Math.sin(ang))*b,dy=Math.abs(Math.cos(ang))*b+Math.abs(Math.sin(ang))*a
 let l=px-dx-4,t=py-dy-3,r=px+dx+4,f=py+dy+3
 if(l<1||t<0||r>w||f>h)return false
 if(placed.some(([i,j,u,v])=>r>i&&l<u&&t<v&&f>j))return false
 if((used.get(name)||[]).some(([i,j])=>Math.hypot(px-i,py-j)<spacing))return false
 if(!used.has(name))used.set(name,[])
 used.get(name).push([px,py]);placed.push([l,t,r,f])
 g.save();g.translate(px,py);g.rotate(ang);g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';g.lineWidth=3.4
 g.strokeStyle='#0b1b2c';g.strokeText(tx,0,0);g.fillStyle=color;g.fillText(tx,0,0);g.restore();return true
 }
 if(z<.31)for(let o of places)add(o.name,w/2+(o.x-x)*z,h/2+(o.z-y)*z-10,0,'#ffd49d',14)
 if(z<.09)return
 const rows=m.shapes.filter(a=>a.name&&a.type==='r'&&(z>.39||a.w>=(z>.2?7:10))).sort((a,b)=>b.w-a.w)
 for(let s of rows){
 for(let [a,b,r] of roadSamples(s,x,y,z,w,h)){
 if(add(s.name,a,b,r,'#fff8e7',z>.55?14:12,335))break
 }
 }
 if(z>.23)for(const s of m.shapes){
 if(s.type!=='p'&&s.type!=='s')continue
 const bus=s.type==='s',key=bus||s.kind<3
 if(!key&&z<1.15||bus&&z<.52)continue
 const X=w/2+(s.x-x)*z,Y=h/2+(s.z-y)*z,col=bus?'#ffc576':s.kind===1?'#8affea':'#d8c9fc'
 if(key){
 g.beginPath();g.fillStyle=col;g.arc(X,Y,6.6,0,Math.PI*2);g.fill()
 g.font='bold 10px sans-serif';g.fillStyle='#07182a';g.textAlign='center';g.textBaseline='middle';g.fillText(bus?'B':s.kind===1?'学':'公',X,Y)
 }
 for(let dy of [-18,18,-32,-50,40,-68])if(add(s.name,X,Y+dy,0,col,key?13:11,175))break
 }
 if(z>.22)for(let s of m.shapes){
 if(s.name&&s.type==='b')for(const off of (z>=1?[0,-23,23]:[0])){
 if(add(s.name,w/2+((s.l+s.r)/2-x)*z,h/2+((s.t+s.b)/2-y)*z+off,0,'#bce7fc',z>1?13:11,195,'500'))break
 }
 }
}
export function pick(m,p){
 const x=m.x+(p.x-p.w/2)/m.z,z=m.y+(p.y-p.h/2)/m.z
 let road=null,d=Math.min(16/m.z,55),building=null,projection
 for(const s of m.shapes||[]){
 if(s.type==='s'||s.type==='p'){
 if(m.z>.22&&Math.hypot(s.x-x,s.z-z)*m.z<12)return {x:s.x,z:s.z,name:s.name,lines:s.lines,bus:s.type==='s',building:s.type==='p',kind:s.kind}
 continue
 }
 if(s.l>x+d||s.r<x-d||s.t>z+d||s.b<z-d)continue
 if(s.type==='b'&&contains(s.a,x*2,z*2))building=s
 if(s.type!=='r')continue
 const a=s.a
 for(let i=2;i<a.length;i+=2){
 let value=Math.sqrt(nearest(x,z,a[i-2]/2,a[i-1]/2,a[i]/2,a[i+1]/2))
 if(value<d){
 d=value;road=s
 const x0=a[i-2]/2,z0=a[i-1]/2,dx=a[i]/2-x0,dz=a[i+1]/2-z0
 const t=clamp(((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz||1),0,1)
 projection={x:x0+t*dx,z:z0+t*dz}
 }
 }
 }
 if(!building&&road)return {...projection,name:road.name||'选中道路',road:true}
 return {x,z,name:building?(building.name||'选中建筑'):road?.name||'自选位置',building:!!building}
}
export function findPlaces(m){
 const input=$('lookup'),panel=$('results'),pins=$('pins')
 $('listPins').onclick=()=>{input.blur();panel.hidden=true;pins.hidden=!pins.hidden;m.paint()}
 const hide=()=>{panel.hidden=true;pins.hidden=true;input.blur();m.paint()}
 m.canvas.addEventListener('pointerdown',()=>{if(!panel.hidden||!pins.hidden||document.activeElement===input)hide()})
 m.canvas.addEventListener('wheel',hide,{passive:true})
 input.onfocus=()=>{pins.hidden=true;input.select();search()}
 async function search(){
 if(!gazette)gazette=decode('names').catch(()=>{gazette=null;return []})
 const entries=await gazette
 if(document.activeElement!==input&&panel.hidden)return
 let term=input.value.trim().toLowerCase()
 if(/第四中学.*蓬莱|市四.*蓬莱|市十.*蓬莱|蓬莱校区|蓬莱路第二小学旧址/.test(term))term='第十中学（蓬莱'
 if(/食品监管|食药监|食品药品监管|河南南路800/.test(term))term='黄浦区市场监督管理局'
 if(term.includes('河南南路')&&term.includes('蓬莱路'))term='河南南路蓬莱路'
 panel.replaceChildren();panel.hidden=!term
 if(!term)return
 let list=entries.filter(([n])=>n.toLowerCase().includes(term)).map(([name,x,z,k,lines])=>({name,x,z,building:k===1||k>2,road:k===0,bus:k===2,kind:k===3?1:k===4?2:0,lines:k===2?lines:''})).concat(places.filter(p=>p.name.includes(term)))
 let score=o=>(o.name===term?0:o.name.startsWith(term)?1:2)*3e5+dist(m.g.P,o)
 list.sort((a,b)=>score(a)-score(b))
 let used=new Set()
 for(const o of list){
 const uid=o.bus?o.name+' '+o.lines:o.name
 if(used.has(uid))continue
 used.add(uid)
 const b=document.createElement('button');b.textContent=o.name+'  ·  '+(o.bus?'公交 '+o.lines:o.kind===1?'学校':o.building?'建筑':o.road?'道路':'地点')
 b.onclick=()=>{input.value=o.name;hide();m.focus(o);m.z=o.building?2.1:1.21;m.paint()}
 panel.append(b)
 if(used.size>=10)break
 }
 if(!used.size)panel.textContent=entries.length?'没有匹配的地图名称':'索引加载失败，请重试'
 }
 input.oninput=search
 input.onkeydown=e=>{e.stopPropagation();if(e.key==='Enter'&&!e.isComposing)panel.querySelector('button')?.click();if(e.key==='Escape')hide()}
 pins.addEventListener('click',()=>{pins.hidden=true;input.value='';m.paint()})
}
