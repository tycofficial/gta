import * as T from './three.js?v=5'
export const panoramas=[
 {name:'外滩夜景',x:-381,z:-188,pano:'bund',author:'Greg Zaal',yaw:.71},
 {name:'徐汇滨江',x:-2078,z:8657,pano:'riverside',author:'Alex Radosnov',yaw:.25}
]
const $=id=>document.getElementById(id)
export function viewer(game,state){
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(73,1,.1,100)
 const globe=new T.Mesh(new T.SphereGeometry(25,72,48),new T.MeshBasicMaterial({side:T.BackSide}))
 globe.scale.x=-1;scene.add(globe)
 let yaw=0,pitch=0,current=null,token=0,last=0
 function render(){
 if(!current||!globe.material.map)return
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 cam.lookAt(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),-Math.cos(yaw)*Math.cos(pitch))
 game.renderer.render(scene,cam)
 }
 function zoom(delta){cam.fov=Math.max(28,Math.min(100,cam.fov+delta));render()}
 const pointers=new Map()
 const c=$('view')
 c.addEventListener('pointerdown',e=>{
 if(!current)return
 c.setPointerCapture(e.pointerId);pointers.set(e.pointerId,e);last=0
 })
 c.addEventListener('pointermove',e=>{
 let old=pointers.get(e.pointerId)
 if(!current||!old)return
 pointers.set(e.pointerId,e)
 if(pointers.size===2){
 const [a,b]=[...pointers.values()],d=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY)
 if(last>0)zoom((last-d)*.17)
 last=d;return
 }
 const speed=cam.fov*Math.PI/180/innerHeight
 yaw-=(e.clientX-old.clientX)*speed
 pitch=Math.max(-1.45,Math.min(1.45,pitch+(e.clientY-old.clientY)*speed))
 render()
 })
 for(const name of ['pointerup','pointercancel','lostpointercapture'])c.addEventListener(name,e=>{pointers.delete(e.pointerId);last=0})
 c.addEventListener('wheel',e=>{if(current)zoom(e.deltaY*.025)})
 window.addEventListener('resize',()=>requestAnimationFrame(render))
 $('panoPlus').onclick=()=>zoom(-12);$('panoMinus').onclick=()=>zoom(12)
 $('returnMap').onclick=()=>{
 ++token;current=null;pointers.clear();globe.material.map?.dispose();globe.material.map=null
 state('map')
 }
 return o=>{
 current=o;yaw=o.yaw-Math.PI/2;pitch=.08;cam.fov=76;pointers.clear()
 state('panorama')
 const t=++token
 $('panoname').textContent='加载实拍全景…'
 $('author').textContent=o.author+' · Poly Haven · CC0'
 $('author').href='https://polyhaven.com/a/shanghai_'+o.pano
 new T.TextureLoader().load('photos/'+o.pano+'.webp',texture=>{
 if(t!==token){texture.dispose();return}
 texture.colorSpace=T.SRGBColorSpace
 globe.material.map=texture;globe.material.needsUpdate=true
 $('panoname').textContent=o.name+' · 360° 实拍'
 render()
 },undefined,()=>{if(t===token)$('panoname').textContent='加载失败，请返回地图重试'})
 }
}
