import {decode} from './geo.js?v=5'
const $=id=>document.getElementById(id)
let images,fetching
export function initLens(m){
 const get=()=>fetching??=decode('lens').then(rows=>images=rows).catch(()=>{fetching=null;return []})
 const box=$('scenes'),pic=$('snapshot'),title=$('lensTitle'),status=$('lensStatus')
 let cursor=0,sorted=[],origin
 function view(i){
 if(!sorted.length)return
 cursor=(i+sorted.length)%sorted.length
 const {row,d}=sorted[cursor]
 const [x,z,name,date,src,author,license,link,source,road,local]=row
 const near=road&&!name.includes(road)?road+'附近 · ':''
 title.textContent=near+name+(date?' · '+date:'')
 $('lensDist').textContent=(d<1000?Math.round(d)+' 米':(d/1000).toFixed(1)+' 公里')+'  /  '+(cursor+1)+' · '+sorted.length
 $('lensAuthor').textContent=author+' ↗';$('lensAuthor').href=source
 $('lensLicense').textContent=license;$('lensLicense').href=link
 status.hidden=false;status.textContent=local?'正在加载实拍…':'正在从 Wikimedia Commons 加载…'
 pic.hidden=true
 pic.onload=()=>{status.hidden=true;pic.hidden=false}
 pic.onerror=()=>{status.hidden=false;status.textContent='这张照片暂时无法加载，点下一张或查看原图。'}
 pic.alt=name;pic.src=src
 $('lensPin').onclick=()=>{close();m.focus({name,x,z});m.z=1.8;m.paint()}
 }
 function close(){box.hidden=true;pic.onload=pic.onerror=null;pic.removeAttribute('src')}
 $('lensBack').onclick=close
 $('lensNext').onclick=()=>view(cursor+1)
 $('lensPrev').onclick=()=>view(cursor-1)
 $('lens').onclick=async()=>{
 $('lookup').blur();$('pins').hidden=$('results').hidden=true;box.hidden=false
 pic.hidden=true;status.textContent='查找附近实拍…';status.hidden=false
 origin=m.cameraPoint?.cx===m.x&&m.cameraPoint.cy===m.y?m.cameraPoint:{x:m.x,z:m.y}
 const list=await get()
 if(box.hidden)return
 sorted=list.map(row=>({row,d:Math.hypot(row[0]-origin.x,row[1]-origin.z)}))
 const rank=o=>o.d+(o.row[10]?0:135)+(/电线杆|路牌/.test(o.row[2])?130:0)+(/蓬莱路沿街$/.test(o.row[2])?-30:0)
 sorted.sort((a,b)=>rank(a)-rank(b))
 if(!sorted.length){status.textContent='加载失败，请返回地图重试';return}
 view(0)
 }
 let start
 pic.onpointerdown=e=>{start=e.clientX;pic.setPointerCapture(e.pointerId)}
 pic.onpointerup=e=>{const dx=e.clientX-start;if(Math.abs(dx)>42)view(cursor+(dx>0?-1:1))}
 document.addEventListener('keydown',e=>{
 if(box.hidden)return
 if(e.code==='Escape'){e.stopImmediatePropagation();close()}
 if(e.code==='ArrowRight')view(cursor+1)
 if(e.code==='ArrowLeft')view(cursor-1)
 },true)
 m.photos=()=>get().then(()=>{if(!$('map').hidden)m.paint(true)})
}
export function photoMarks(m,g,w,h){
 if(!images||m.z<.1)return
 const pts=new Set()
 g.save()
 for(const [x,z,,,,,,,,,local] of images){
 const a=w/2+(x-m.x)*m.z,b=h/2+(z-m.y)*m.z
 if(a<0||a>w||b<0||b>h||!local&&m.z<.4)continue
 let key=Math.round(a/32)*10000+Math.round(b/32)
 if(pts.has(key))continue
 pts.add(key)
 g.fillStyle=local?'#ffaf8e':'#9caeda';g.strokeStyle='#14293c';g.lineWidth=1.5
 g.beginPath();g.rect(a-4.5,b-3.5,9,7);g.fill();g.stroke()
 g.fillStyle='#152c45';g.beginPath();g.arc(a,b,2,0,6.283);g.fill()
 }
 g.restore()
}
