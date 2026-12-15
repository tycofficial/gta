import {dist,clamp} from './geo.js?v=5'
const $=id=>document.getElementById(id)
let force=false,seen=false
try{force=localStorage.getItem('nightshift-touch')==='on'}catch{}
const hardware=()=>navigator.maxTouchPoints>0||matchMedia('(any-pointer:coarse)').matches||innerWidth<=900||seen
export const mobile=()=>force||hardware()
function layout(){
 document.documentElement.classList.toggle('mobile',mobile())
 $('touchMode').hidden=hardware()
 $('touchMode').textContent=mobile()?'切换键鼠':'切换触控'
}
export function bindControls({get,act,exit,engage,active,refresh}){
 const stick=$('stick'),knob=$('nub'),canvas=$('view')
 let control=null,look=null
 const holds=new Map()
 let pointerX=0,pointerY=0
 const axis=(x,z)=>{
 const g=get()
 if(g){g.steerInput=x;g.walkInput=z}
 }
 function release(){
 const g=get()
 if(g){g.keys.clear();g.stopExit=false;g.approach=false}
 holds.clear();control=look=null;axis(0,0)
 for(const b of document.querySelectorAll('#touch .down'))b.classList.remove('down')
 knob.style.transform=''
 }
 function sense(e){
 if(e.pointerType==='touch'&&!seen){seen=true;layout()}
 }
 window.addEventListener('pointerdown',sense,true)
 window.addEventListener('resize',()=>{release();layout()})
 window.addEventListener('blur',release)
 $('touchMode').onclick=()=>{
 force=!force;try{localStorage.setItem('nightshift-touch',force?'on':'off')}catch{}
 layout();refresh()
 }
 layout()
 function move(e){
 if(e.pointerId!==control||!active())return
 const b=stick.getBoundingClientRect(),r=b.width*.325
 let x=(e.clientX-b.left-b.width/2)/r,y=(e.clientY-b.top-b.height/2)/r
 if(get().drive)y=0
 const len=Math.hypot(x,y)
 if(len>1){x/=len;y/=len}
 const soft=a=>Math.abs(a)<.095?0:a
 if(get().drive)x=Math.sign(x)*Math.pow(Math.abs(x),1.38)
 axis(soft(x),soft(-y))
 knob.style.transform='translate('+x*r+'px,'+y*r+'px)'
 }
 stick.onpointerdown=e=>{
 if(control!==null||!active())return
 e.preventDefault();stick.setPointerCapture(e.pointerId);control=e.pointerId
 get().approach=false;stick.classList.add('down');move(e)
 }
 stick.onpointermove=move
 stick.onpointerup=stick.onpointercancel=stick.onlostpointercapture=e=>{
 if(e.pointerId!==control)return
 control=null;knob.style.transform='';stick.classList.remove('down');axis(0,0)
 }
 for(const b of document.querySelectorAll('[data-hold]')){
 const k=b.dataset.hold
 b.onpointerdown=e=>{
 if(!active())return
 e.preventDefault();b.setPointerCapture(e.pointerId)
 const g=get()
 if(k==='KeyW')g.gasTime=0
 holds.set(e.pointerId,k);b.classList.add('down');g.keys.add(k)
 }
 b.onlostpointercapture=b.onpointerup=b.onpointercancel=e=>{
 if(!holds.delete(e.pointerId))return
 if(![...holds.values()].includes(k)){get()?.keys.delete(k);b.classList.remove('down')}
 }
 }
 // A touch click can be suppressed directly after a camera swipe or while
 // a second finger is on the joystick. Handle the actual contact once.
 let lastTouch=-Infinity
 function action(id,fn){
 const el=$(id)
 let pending=null
 el.onpointerdown=e=>{
 if(e.pointerType!=='touch'||pending!==null||!active())return
 pending=e.pointerId;el.setPointerCapture(pending);el.classList.add('down')
 }
 el.onpointerup=el.onpointercancel=el.onlostpointercapture=e=>{
 if(pending!==e.pointerId)return
 pending=null;lastTouch=performance.now();el.classList.remove('down')
 const b=el.getBoundingClientRect()
 if(e.type==='pointerup'&&active()&&e.clientX>b.left-12&&e.clientX<b.right+12&&e.clientY>b.top-12&&e.clientY<b.bottom+12)fn()
 }
 el.onclick=e=>{if(active()&&(!e.detail||performance.now()-lastTouch>550))fn()}
 }
 action('vehicle',()=>{
 const g=get()
 if(g.indoor){exit();return}
 if(g.drive&&g.stopExit){g.stopExit=false;return}
 if(g.drive&&Math.abs(g.vel)>1){release();g.stopExit=true;return}
 if(!g.drive&&dist(g.P,g.park)>5){act('KeyR');return}
 release();act('KeyF')
 })
 action('use',()=>{
 const g=get(),r=g.indoor
 if(r&&!r.chatted&&r.z<.78){g.approach=true;return}
 engage()
 })
 action('horn',()=>act('KeyH'))
 action('changeCam',()=>act('KeyC'))
 action('jobsHand',()=>act('KeyJ'))
 $('jump').onpointerdown=e=>{e.preventDefault();const g=get();if(!g.drive&&!g.indoor&&g.jump===0)g.vy=4.8}
 canvas.onpointerdown=e=>{
 if(look!==null||!active())return
 canvas.setPointerCapture(e.pointerId);look=e.pointerId;pointerX=e.clientX;pointerY=e.clientY
 }
 canvas.onpointermove=e=>{
 if(e.pointerId!==look||!active())return
 const scale=e.pointerType==='touch'?1.55:1
 get().steer((e.clientX-pointerX)*scale,(e.clientY-pointerY)*scale)
 pointerX=e.clientX;pointerY=e.clientY
 }
 canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===look)look=null}
 return release
}
export function touchPanel(g,goal,near,free){
 const r=g.indoor,driving=g.drive,walking=!driving&&!r
 const here=goal&&dist(g.P,goal)<24
 const transit=here&&goal.kind==='ferry',finale=here&&goal.kind==='end'
 const car=r?'离开':g.stopExit?'取消停车':driving?'下车':dist(g.P,g.park)<=5?'上车':'召车'
 const call=r?(r.chatted?'':r.z>=.78?'交谈':g.approach?'走向柜台':'去柜台'):transit?'搭乘夜渡':finale?'选择结尾':walking&&near?'进店':walking?'交谈':''
 const label=(id,t)=>{const b=$(id);if(b.textContent!==t)b.textContent=t}
 label('carName',car);label('actName',r?.o.school&&call==='去柜台'?'去讲台':walking&&call==='进店'&&near?.school?'进校':walking&&call==='进店'&&near?.civic?'进大厅':call)
 $('use').hidden=!call
 $('vehicle').classList.toggle('primary',!call)
 $('touch').dataset.state=r?'room':driving?'drive':'walk'
 $('gasText').textContent=g.gasTime>1.7?'冲刺':'油门'
 $('jobsHand').hidden=!free||!!r
 $('changeCam').hidden=!!r
 if(r?.o.school)return r.chatted?'点「离开」返回街道':r.z>=.78?'点「交谈」听老师说':'推摇杆前进，或点「去讲台」'
 if(r)return r.chatted?'点「离开」返回街道':r.z>=.78?'点「交谈」听店主说':'推摇杆前进，或点「去柜台」'
 if(transit||finale)return '已到达 · '+call
 if(g.stopExit)return '正在停车，停稳后自动下车'
 if(walking&&near)return near.name
 if(walking)return '拖动空白处转身，推满摇杆奔跑'
 if(goal?.kind==='shop'&&dist(g.P,goal)<75)return '点「下车」，再进店'
 if(goal?.kind==='walk'&&dist(g.P,goal)<55)return '点「下车」，步行到光圈'
 if(g.time<6&&Math.abs(g.vel)<3)return '左手转向，右手按住油门'
 return ''
}
