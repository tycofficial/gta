import {T} from '../models.js?v=5'
import {range,angle,wrap,clamp,CAP} from './grounds.js?v=1'
import {roles,eye} from './sim.js?v=1'
import {el,text,glyph,visible} from './interface.js?v=1'
const ally='#52edff',enemy='#ff4b49',warning='#ffce62',cream='#fffbee'
const {PI,sin,cos,min,max}=Math
const pad=n=>String(n).padStart(2,'0')
const point=new T.Vector3()
const bar=(id,x)=>{el(id).querySelector('i').style.transform='scaleX('+clamp(x,0,1)+')'}
const color=team=>team>0?ally:team<0?enemy:warning
export class Visor{
 constructor(m,touch){
  this.m=m;this.touch=touch
  this.canvas=el('visor')
  this.pen=this.canvas.getContext('2d')
  this.noteEnd=0;this.KO=0;this.wound=0;this.green=0;this.lastHit=-1;this.hurtAt=0;this.black=0
  this.lastGun=-1;this.feed=[];this.pops=[];this.hurt=[];this.next=0;this.textAt=0
  visible('flags',m.team);visible('tally',!m.team);visible('disabler',false)
  visible('reloadProgress',false);visible('capture',false);visible('victim',false)
  el('unitFeed').replaceChildren();text('strikeNotes','')
  el('strikeHUD').dataset.squad=+m.team
  this.resize()
 }
 resize(){
  const w=this.w=innerWidth,h=this.h=innerHeight
  const d=min(devicePixelRatio,1.65,Math.sqrt(1700000/w/h))
  this.canvas.width=Math.ceil(w*d);this.canvas.height=Math.ceil(h*d)
  const g=this.pen;g.setTransform(d,0,0,d,0,0);g.lineCap='round'
  const size=this.size=clamp(min(w,h)*.256,73,w<h?95:142)
  this.left=Math.max(10,parseFloat(getComputedStyle(el('stStick')).left)||12)
  this.top=el('strikeTools').offsetTop||12
 }
 note(str,d=2){
  text('strikeNotes',str);this.noteEnd=this.m.t+d
 }
 event(e){
  const m=this.m,t=m.t
  switch(e.type){
   case 'wave':
    if(e.wave>0)this.note('第 '+(e.wave+1)+' 波 · '+e.count+' 名逃犯接近',1.6)
    break
   case 'break':this.note('区域已清空 · 护甲补给 +20',1.8);break
   case 'message':this.note(e.text,1.55);break
   case 'kill':{
    const ours=e.source.side===1
    const b=document.createElement('div'),from=document.createElement('b'),to=document.createElement('b')
    from.style.color=ours?ally:enemy;from.textContent=e.source.name
    to.style.color=ours?enemy:ally;to.textContent=e.a.name
    b.append(from,document.createTextNode(e.head?'  ◆  ':'  ×  '),to)
    this.feed.push({node:b,t:t+3.6});el('unitFeed').prepend(b)
    if(e.source===m.player){
     this.KO=t+1.65
     const line=(e.head?'精准击杀':'击毙')+'  '+e.a.name
     text('victim',line+'   +'+(e.head?150:100))
     visible('victim',true)
    }
    if(e.a===m.player&&m.team)visible('disabler',true)
    break
   }
   case 'hit':
    this.lastHit=t+.16;this.dead=e.dead;this.head=e.head
    this.pops.push({until:t+.68,x:e.a.x,z:e.a.z,value:e.value,head:e.head})
    break
   case 'hurt':
    this.hurt.push({source:e.from,t:t+.84});this.wound=t+.43;break
   case 'flag':
    this.note((e.f.owner===1?'我方占领 ':e.f.owner===-1?'对方占领 ':'已中和 ')+e.f.key+' 点',1.42);break
   case 'pickup':this.green=t+.45;this.note('补给箱 · 生命和护甲已补满');break
   case 'heal':this.green=t+.45;this.note((m.team?'小队':'生命')+'恢复  +'+e.healed);break
   case 'respawn':visible('disabler',false);this.note('重新出击 · 短暂无敌',1.52);break
  }
 }
 update(){
  const m=this.m,p=m.player,t=m.t
  if(this.noteEnd<=t)text('strikeNotes','')
  visible('victim',this.KO>t)
  while(this.feed.length&&(this.feed[0].t<t||this.feed.length>(this.h<460?2:3)))this.feed.shift().node.remove()
  if(m.team){
   text('friendly',Math.ceil(m.blue));text('enemy',Math.ceil(m.red))
   let prompt=''
   for(const [i,f] of m.arena.points.entries()){
    const btn=el('orders').children[i]
    btn.style.setProperty('--side',color(f.owner))
    btn.style.setProperty('--progress',Math.round(Math.abs(f.level)*100)+'%')
    btn.style.setProperty('--fill',color(f.level))
    btn.classList.toggle('called',m.active?m.order===i:m.deployment===i)
    if(range(f,p)<=CAP)prompt=f.contest?'争夺 '+f.key+' 点':f.level===1?'已控制 '+f.key+' 点':(f.level<0?'中和 ':'占领 ')+f.key+' · '+Math.round(100*(1-Math.abs(f.level-1)%1))+'%'
   }
   if(m.hold>0)prompt=(m.arena.points[0].owner>0?'坚守':'夺回据点')+' · '+Math.ceil(6-m.hold)+' 秒'
   text('capture',prompt);visible('capture',!!prompt&&m.active)
   if(!m.active){
    const flag=m.arena.points[m.deployment]
    text('disabler','重生倒计时  '+Math.max(0,Math.ceil(m.respawn-t))+'   /   '+(flag?.owner===1&&!flag.contest?flag.key+' 点':'我方基地')+'  ·  点蓝旗选择位置')
   }
  }else{
   text('waveInfo',m.info.name+'  /  第 '+(m.wave+1)+' 波')
   const boss=m.units.find(a=>a.role==='boss'&&a.hp>0)
   text('scoreLine',m.nextWave?'增援倒计时 '+Math.ceil(m.nextWave-t):boss?'渡鸦  '+Math.ceil(boss.hp)+' HP':'击毙  '+pad(m.stats.kills)+' / '+m.info.total)
   bar('barLine',boss?boss.hp/boss.max:m.stats.kills/m.info.total)
  }
  text('life',Math.ceil(p.hp));text('shield','⬡ '+p.armor)
  bar('lifeMeter',p.hp/100);bar('armorMeter',p.armor/40)
  el('healthRow').classList.toggle('urgent',p.hp<32)
  if(this.lastGun!==m.weapon){
   this.lastGun=m.weapon
   el('armIcon').innerHTML=glyph(m.weapon)
   text('armLabel',m.gun.name+' · '+m.gun.mag)
  }
  const rounds=m.ammo[m.weapon];text('magValue',pad(rounds))
  el('magValue').classList.toggle('urgent',rounds<m.gun.mag*.25)
  visible('reloadProgress',!!m.reload)
  if(m.reload){
   el('reloadProgress').firstChild.textContent='换弹  '+m.reload.toFixed(1)+'s'
   bar('reloadProgress',1-m.reload/m.gun.load)
  }
  el('padreload').classList.toggle('on',!!m.reload)
  el('padaim').classList.toggle('on',m.input.aim)
  el('padduck').classList.toggle('on',m.input.crouch)
  el('padheal').classList.toggle('cooling',m.medic>0)
  el('padheal').lastElementChild.textContent=m.medic?Math.ceil(m.medic)+'s':'治疗'
 }
 radar(){
  const g=this.pen,m=this.m,p=m.player,r=this.size/2
  g.save();g.translate(this.left+r,this.top+r)
  g.fillStyle='#061828d9';g.strokeStyle='#cfe7f497';g.lineWidth=1.4
  g.beginPath();g.arc(0,0,r,0,2*PI);g.fill();g.stroke();g.clip()
  g.fillStyle='#58ebeb23';g.beginPath();g.moveTo(0,0);g.arc(0,0,r,-PI*.8,-PI*.2);g.fill()
  g.strokeStyle='#aceafa28';g.beginPath();g.arc(0,0,r*.5,0,2*PI);g.stroke()
  const scale=r/23
  g.save();g.rotate(-p.yaw);g.scale(scale,scale);g.translate(-p.x,-p.z)
  g.strokeStyle='#8da9c6';g.lineWidth=1/scale;g.strokeRect(-20,-24,40,48)
  g.fillStyle='#94badc5c'
  for(const b of m.arena.boxes)g.fillRect(b.l,b.t,b.w,b.d)
  for(const pack of m.arena.packs)if(pack.ready<=m.t){
   g.fillStyle='#86ffd5';g.fillRect(pack.x-1.2,pack.z-.33,2.4,.66);g.fillRect(pack.x-.33,pack.z-1.2,.66,2.4)
  }
  g.restore()
  for(const f of m.team?m.arena.points:[]){
   const a=angle(p,f)-p.yaw,d=min(r-8,range(p,f)*scale)
   g.fillStyle=color(f.owner);g.fillRect(sin(a)*d-5,-cos(a)*d-5,10,10)
   g.font='bold 9px Arial';g.textAlign='center';g.fillStyle='#0b2336';g.fillText(f.key,sin(a)*d,-cos(a)*d+3)
  }
  for(const a of m.units){
   if(!a.hp)continue
   const dir=angle(p,a)-p.yaw,d=min(r-4,range(p,a)*scale)
   g.fillStyle=color(a.side);g.beginPath();g.arc(sin(dir)*d,-cos(dir)*d,a.role==='boss'?4:2.75,0,PI*2);g.fill()
  }
  g.fillStyle='white';g.beginPath();g.moveTo(0,-6);g.lineTo(-4,4);g.lineTo(0,2);g.lineTo(4,4);g.closePath();g.fill();g.restore()
 }
 project(a,h,cam){
  point.set(a.x,h,a.z).project(cam)
  return point.z>0&&point.z<1&&Math.abs(point.x)<1&&Math.abs(point.y)<1
 }
 markers(cam){
  const m=this.m,t=m.t,p=m.player,g=this.pen,w=this.w,h=this.h
  let target=false,nearest=Infinity,behind=null
  g.textAlign='center'
  for(const a of m.units){
   if(!a.hp)continue
   const d=range(p,a)
   if(!this.project(a,1.39,cam)||!m.arena.sight(p,a,eye(p),1.58)){
    if(a.side<0&&d<nearest){nearest=d;behind=a}
    continue
   }
   if(a.side<0)target=true
   if(!this.project(a,2.04,cam))continue
   const x=w*(.5+.5*point.x),y=h*(.5-.5*point.y)
   const color=a.side>0?ally:a.role==='boss'?warning:enemy
   const size=clamp(32-d*.47,14,30)
   g.fillStyle=color;g.strokeStyle='#0a111ac9';g.lineWidth=1
   g.beginPath();g.moveTo(x-4,y-7);g.lineTo(x+4,y-7);g.lineTo(x,y-1);g.closePath();g.stroke();g.fill()
   if(a.hp<a.max||a.ready||a.side>0||a.role==='boss'){
    g.fillStyle='#091322ce';g.fillRect(x-size*.5-1,y-13,size+2,5)
    g.fillStyle=color;g.fillRect(x-size*.5,y-12,size*a.hp/a.max,3)
   }
   if((a.role==='boss'||a.side>0&&d<12)&&!m.zoom){
    g.font='bold 11px Arial, Microsoft YaHei';g.strokeText(a.name,x,y-16);g.fillText(a.name,x,y-16)
   }
  }
  if(m.team)for(const [j,a] of m.arena.points.entries()){
   if(!this.project(a,4.12,cam)||range(p,a)<4)continue
   const x=w*(.5+.5*point.x),y=h*(.5-.5*point.y)
   g.fillStyle='#051622dd';g.fillRect(x-18,y-9,36,17)
   g.fillStyle=color(a.owner);g.font='bold 11px Arial'
   g.fillText(a.key+' '+Math.round(range(p,a))+'m',x,y+3)
   if(m.order===j)g.fillRect(x-18,y-10,36,2)
  }
  if(!target&&behind&&!m.nextWave&&!m.team&&m.active){
   const dir=wrap(angle(p,behind)-p.yaw)
   const x=w/2+clamp(dir*1.4,-1,1)*min(w*.315,202)
   const y=h/2-40
   g.fillStyle='#0c1b2bd9';g.fillRect(x-40,y-11,80,22)
   g.fillStyle=cream;g.font='bold 11px Arial, Microsoft YaHei'
   g.fillText((dir<-.28?'◀  ':'')+'逃犯 '+Math.round(nearest)+'m'+(dir>.28?'  ▶':''),x,y+4)
  }
  this.pops=this.pops.filter(q=>q.until>t)
  for(const q of this.pops){
   if(!this.project(q,1.68,cam))continue
   const x=w*(.5+.5*point.x)+21,y=h*(.5-.5*point.y)-36*(.68-q.until+t)
   g.font='italic 900 '+(q.head?20:15)+'px Arial';g.lineWidth=2.3
   g.fillStyle=q.head?warning:cream;g.strokeStyle='#090f18a6';g.globalAlpha=clamp(3*(q.until-t),0,1)
   g.strokeText(q.value,x,y);g.fillText(q.value,x,y);g.globalAlpha=1
  }
 }
 draw(cam){
  const m=this.m,p=m.player,g=this.pen,w=this.w,h=this.h,t=m.t
  if(t>=this.textAt){this.update();this.textAt=t+.05}
  g.clearRect(0,0,w,h);g.save()
  g.translate(w/2,h/2)
  if(m.weapon===2&&m.zoom>.9&&m.active){
   const r=min(w,h)*.47
   g.fillStyle='#030a10f9';g.beginPath();g.rect(-w/2,-h/2,w,h);g.arc(0,0,r,0,PI*2,true);g.fill('evenodd')
   g.strokeStyle='#7da7b5';g.lineWidth=2;g.beginPath();g.arc(0,0,r-2,0,PI*2);g.stroke()
   g.strokeStyle='#0c1a22';g.lineWidth=1.3;g.beginPath()
   for(let i=-8;i<=8;i++){
    const a=r*i*.09,l=i%2?4:8
    g.moveTo(a,-l);g.lineTo(a,l);g.moveTo(-l,a);g.lineTo(l,a)
   }
   g.moveTo(-r,0);g.lineTo(r,0);g.moveTo(0,-r);g.lineTo(0,r);g.stroke()
  }
  g.restore()
  if(m.active)this.markers(cam)
  this.radar()
  if(!m.active)return
  g.save();g.translate(w/2,h/2)
  this.hurt=this.hurt.filter(v=>v.t>t)
  for(const q of this.hurt){
   const a=wrap(angle(p,q.source)-p.yaw)-PI/2
   g.strokeStyle='#ff4d34';g.lineWidth=5;g.globalAlpha=clamp((q.t-t)*2,0,1)
   g.beginPath();g.arc(0,0,min(w,h)*.229,a-.35,a+.35);g.stroke()
  }
  g.globalAlpha=1
  if(this.wound>t||this.green>t||p.hp<30){
   const grad=g.createRadialGradient(0,0,h*.21,0,0,Math.hypot(w,h)*.5)
   grad.addColorStop(0,'rgba(0,0,0,0)')
   grad.addColorStop(1,this.green>t?'rgba(31,255,160,.42)':'rgba(213,22,7,'+clamp(max(.24+sin(t*6)*.09,1.9*(this.wound-t)),.15,.75)+')')
   g.fillStyle=grad;g.fillRect(-w*.5,-h*.5,w,h)
  }
  const gap=5+m.bloom*7+m.pace*4+(m.weapon===1?7:0)
  g.shadowColor='#071723';g.shadowBlur=3;g.lineWidth=1.6;g.strokeStyle=cream
  if(m.zoom<.7)for(let j=0;j<4;j++){
   g.rotate(PI/2);g.beginPath();g.moveTo(gap,0);g.lineTo(gap+6,0);g.stroke()
  }
  g.fillStyle=m.zoom>.52?'#ff4125':m.aimAt?'#6effda':'white'
  g.beginPath();g.arc(0,0,m.zoom>.52?2.1:1.5,0,2*PI);g.fill()
  if(this.lastHit>t){
   g.strokeStyle=this.dead?'#ff583d':this.head?warning:'#fff';g.lineWidth=this.dead?3:2
   g.rotate(PI/4)
   for(let i=0;i<4;i++){
    g.rotate(PI/2);g.beginPath();g.moveTo(6,0);g.lineTo(this.dead?18:13,0);g.stroke()
   }
  }
  g.restore()
 }
}
