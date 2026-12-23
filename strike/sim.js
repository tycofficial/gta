import {Ground,clamp,lerp,range,angle,wrap,wall,random,W,D,CAP} from './grounds.js?v=1'

export const arms=[
 {name:'逐浪',type:'突击步枪',tag:'R–24',mag:24,rate:.106,load:1.52,damage:36,pellets:1,spread:.008,zoom:1.58,kick:.016,desc:'全自动连射 · 中距离压制',color:0xff793c},
 {name:'惊雷',type:'霰弹枪',tag:'S–08',mag:8,rate:.64,load:1.94,damage:24,pellets:10,spread:.066,zoom:1.32,kick:.068,desc:'十束散射 · 近距离爆发',color:0xffbe4b},
 {name:'长夜',type:'精确步枪',tag:'L–06',mag:6,rate:.84,load:2.15,damage:134,pellets:1,spread:.0028,zoom:3.3,kick:.049,desc:'高倍瞄具 · 远距离单发',color:0x46e7ea},
 {name:'星火',type:'手枪',tag:'P–12',mag:12,rate:.216,load:1.12,damage:46,pellets:1,spread:.012,zoom:1.37,kick:.025,desc:'轻便副武器',color:0x81a6cd}
]
export const roles={
 gun:{name:'枪手',hp:100,pace:2.9,reach:13,damage:10,burst:3,delay:1.78},
 rush:{name:'突击手',hp:76,pace:4.55,reach:6,damage:8,burst:4,delay:1.32},
 guard:{name:'重装手',hp:174,pace:2.2,reach:12,damage:13,burst:4,delay:1.91},
 boss:{name:'首领 · 渡鸦',hp:485,pace:2.75,reach:11,damage:15,burst:6,delay:1.19},
 mate:{name:'夜枭队员',hp:105,pace:3.25,reach:12,damage:11,burst:3,delay:1.56}
}
const {sin,cos,sqrt,abs,max,min}=Math
const smooth=(a,b,t)=>lerp(a,b,1-Math.exp(-t))
const clampedPitch=p=>clamp(p,-1.22,1.22)
const label=['阿舟','飞鱼','牧风','海盐','赤枫','老林']
const names=['赤蛇','灰鲨','疤狼','蝙蝠','野火','铁锚','灰狐','黑豹','夜鸦']
export const inputState=()=>({x:0,z:0,run:false,fire:false,aim:false,crouch:false})
export const eye=a=>a.y+(a.crouch?1.015:1.595)
const bodyY=a=>a.y+(a.crouch?.81:1.27)
const at=(a,y)=>({x:a.x,y,z:a.z})
const facing=(e,yaw,pitch)=>({x:sin(yaw)*cos(pitch),y:sin(pitch),z:-cos(yaw)*cos(pitch)})
const plus=(a,d,t)=>({x:a.x+d.x*t,y:a.y+d.y*t,z:a.z+d.z*t})
const between=(a,b)=>({x:b.x-a.x,y:b.y-a.y,z:b.z-a.z})

// Segment hit by a ray on an upright character. Separate head and body volumes.
function body(a,o,d,limit){
 const dx=a.x-o.x,dz=a.z-o.z,k=d.x*d.x+d.z*d.z||1e-10
 const mid=(d.x*dx+d.z*dz)/k,side=dx*dx+dz*dz-mid*mid*k
 const r=a.role==='boss'?.457:a.role==='guard'?.4:.337
 if(side>r*r||mid<-.5)return null
 const top=a.y+(a.crouch?1.23:1.89),neck=top-.4
 const segment=(rad,l,h)=>{
  if(side>rad*rad)return Infinity
  const delta=sqrt(max(0,(rad*rad-side)/k))
  const u=(l-o.y)/(d.y||1e-10),v=(h-o.y)/(d.y||1e-10)
  const t=max(0,mid-delta,min(u,v))
  return t<limit&&t<=min(mid+delta,max(u,v))?t:Infinity
 }
 const head=segment(.21,neck,top),chest=segment(r,a.y,neck)
 if(min(head,chest)===Infinity)return null
 return {t:min(head,chest),head:head<chest,a}
}

export class Match{
 constructor({sector=0,team=false,primary=0,hard=false,assist=true,seed=2211}={}){
  this.rand=random(seed)
  this.arena=new Ground(sector)
  this.info=this.arena.info
  this.team=team;this.hard=hard;this.assist=assist;this.primary=primary
  this.player={id:0,x:0,z:20.4,y:0,hp:100,max:100,side:1,armor:40,vy:0,yaw:0,pitch:-.027,crouch:false,name:'你',role:'player',grace:0}
  this.t=0;this.serial=0;this.wave=0;this.nextWave=0;this.result='';this.doneAt=0
  this.stats={kills:0,heads:0,deaths:0,flags:0,shots:0,hits:0,heals:0,streak:0,best:0}
  this.ammo=arms.map(a=>a.mag);this.weapon=primary;this.reload=0;this.shot=0;this.bloom=0
  this.recoil=0;this.sway=0;this.zoom=0;this.switchTime=0;this.medic=0;this.lastHurt=-100
  this.walk=0;this.pace=0;this.tap=false;this.kick=0;this.aimAt=null;this.lastAim=-1
  this.input=inputState();this.units=[];this.bullets=[];this.events=[]
  this.blue=100;this.red=100;this.hold=0;this.deployment=-1;this.respawn=0;this.order=-1;this.orderUntil=0
  if(team){
   for(let i=0;i<4;i++)this.spawn('mate',1,i)
   for(let i=0;i<5;i++)this.spawn(['gun','rush','gun','guard','gun'][i],-1,i)
  }else this.sendWave()
 }
 get gun(){return arms[this.weapon]}
 get active(){return !this.result&&this.player.hp>0}
 emit(type,data={}){this.events.push({type,...data})}
 spawn(role,side,i,pos=null){
  const info=roles[role],id=++this.serial
  const hp=Math.round(info.hp*(this.hard&&side<0?1.16:1))
  const p=pos||{x:[-8,4,-4,15,0][i],z:side*(i===0?15.8:21.4)}
  const a={id,side,x:p.x,z:p.z,y:0,yaw:side<0?Math.PI:0,hp,max:hp,role,slot:i,
   name:side>0?label[i]:role==='boss'?'渡鸦':names[id%names.length],
   shoot:this.t+(this.team||this.hard?1:this.wave?1.7:2.55)+this.rand()*1.45,think:0,burst:0,dead:0,
   path:[],walk:this.rand()*6,pace:0,strafe:this.rand()>.5?1:-1,ready:false,aim:null,flinch:0}
  if(!this.arena.open(a.x,a.z))a.z=side*22.65
  this.units.push(a)
  return a
 }
 sendWave(){
  const p=this.player,list=this.info.waves[this.wave]
  this.nextWave=0
  // Avoid blind spawns on top of the player. Favour distinct, approachable lanes.
  const chosen=[]
  for(const [idx,role] of list.entries()){
   let best=-Infinity,spot
   if(!this.wave){
    const lane=[[[0,9],[-5.4,11.3],[6.1,8.1]],[[0,9],[6.3,13.4],[-7,12],[9,6]],
     [[0,10.3],[-6,12],[8.4,10],[-3.8,5.8]]][this.info.id][idx]
    spot={x:lane[0],z:lane[1]}
   }else{
    for(let trial=0;trial<100;trial++){
     const q={x:this.rand()*36-18,z:this.rand()*44-22}
     if(!this.arena.open(q.x,q.z,.85))continue
     const d=range(p,q),space=min(8,...chosen.map(a=>range(a,q)))
     const score=space*.85-abs(d-17-this.wave)*.45-max(0,10-d)*5-abs(wrap(angle(p,q)-p.yaw))*1.73+
       (this.arena.sight(p,q)?1.8:0)+this.rand()*1.45
     if(score>best){best=score;spot=q}
    }
   }
   chosen.push(spot);this.spawn(role,-1,idx,spot)
  }
  this.emit('wave',{wave:this.wave,count:list.length})
 }
 turn(x,y){
  if(!this.active)return
  const p=this.player
  p.yaw=wrap(p.yaw+x);p.pitch=clampedPitch(p.pitch-y)
  this.sway=clamp(this.sway+x*.27,-.05,.05)
 }
 lookTarget(maxAngle=.25,all=false){
  const p=this.player
  let target=null,score=Infinity
  for(const a of this.units){
   if(a.side>0||!a.hp)continue
   const yaw=angle(p,a),d=range(p,a)
   if(abs(wrap(yaw-p.yaw))>maxAngle)continue
   const h=this.arena.sight(p,a,eye(p),1.32)?1.32:this.arena.sight(p,a,eye(p),1.68)?1.68:0
   if(!h)continue
   const pitch=Math.atan2(h-eye(p),d)
   const diff=Math.hypot(wrap(yaw-p.yaw),pitch-p.pitch)
   if(!all&&diff>maxAngle)continue
   const weight=all?d+diff*4:diff+d*.0009
   if(weight<score){target={a,d,pitch,yaw,diff};score=weight}
  }
  return target
 }
 focus(){
  if(!this.active)return
  const p=this.player,t=this.lookTarget(Math.PI,true)
  const hidden=this.units.filter(a=>a.side<0&&a.hp).sort((a,b)=>range(a,p)-range(b,p))[0]
  if(!t&&!hidden)return
  if(t){p.yaw=t.yaw;p.pitch=t.pitch}
  else{
   const n=this.arena.path(p,hidden)[0]
   p.yaw=angle(p,n);p.pitch=-.03
   this.emit('message',{text:'目标在掩体后 · 向前绕行'})
  }
  this.recoil=0;this.lastAim=this.t
 }
 swap(){
  if(!this.active||this.switchTime>0)return
  this.weapon=this.weapon===3?this.primary:3
  this.switchTime=.32;this.reload=0;this.shot=max(.21,this.shot)
  this.input.aim=false;this.zoom=0;this.tap=false
  this.emit('swap')
 }
 load(){
  if(!this.active||this.reload||this.ammo[this.weapon]===this.gun.mag||this.switchTime>0)return
  this.reload=this.gun.load;this.emit('reload')
 }
 jump(){
  const p=this.player
  if(!this.active||p.y>0||p.vy>0)return
  p.vy=5.15;p.crouch=this.input.crouch=false
 }
 heal(){
  if(!this.active||this.medic>0)return
  let healed=0
  for(const a of [this.player,...this.units]){
   if(!a.hp||a.side<0||range(a,this.player)>8)continue
   const v=min(55,a.max-a.hp)
   a.hp+=v;healed+=v
  }
  if(!healed){this.emit('message',{text:this.team?'附近队员生命已满':'生命已满'});return}
  this.stats.heals+=healed;this.medic=14
  this.emit('heal',{healed})
 }
 giveOrder(i){
  if(!this.team||!this.active)return
  if(i===this.order)i=-1
  this.order=i;this.orderUntil=this.t+13
  this.emit('message',{text:i<0?'小队自由推进':'小队集结 · '+this.arena.points[i].key+' 点'})
  for(const a of this.units)if(a.side>0)a.think=0
 }
 trace(o,d,limit,side){
  limit=wall(this.arena.boxes,o.x,o.y,o.z,d.x,d.y,d.z,limit)
  if(d.y<0)limit=min(limit,-o.y/d.y)
  if(d.y>0&&this.info.id===1)limit=min(limit,(9-o.y)/d.y)
  for(const [a,b,end] of [[o.x,d.x,W],[o.z,d.z,D]]){
   if(!b)continue
   const t=(Math.sign(b)*end-a)/b
   if(o.y+t*d.y<=(this.info.id===1?9:1.05))limit=min(limit,t)
  }
  let hit=null
  const test=a=>{
   if(!a.hp||a.side===side||a.grace>this.t)return
   const h=body(a,o,d,limit)
   if(h){hit=h;limit=h.t}
  }
  if(side<0)test(this.player)
  for(const a of this.units)test(a)
  return {end:plus(o,d,limit),hit,t:limit}
 }
 shoot(){
  const p=this.player,g=this.gun,aim=this.zoom
  this.ammo[this.weapon]--;this.shot=g.rate;this.stats.shots++
  const o=at(p,eye(p))
  const target=this.aimAt
  // The camera eases into assisted aim, but every shot still crosses the world.
  const guide=target&&target.diff<(aim>.5?.095:.14)
  const yaw=guide?target.yaw:p.yaw
  const pitch=guide?target.pitch:p.pitch+this.recoil
  const spread=g.spread*(1-.57*aim)*(1+.55*this.pace+this.bloom)*(p.crouch?.64:1)
  const hits=new Map()
  for(let i=0;i<g.pellets;i++){
   const a=this.rand()*6.283,r=spread*sqrt(this.rand())*(i?1:.53)
   const d=facing(p,yaw+r*cos(a),pitch+r*sin(a))
   const {end,hit,t}=this.trace(o,d,76,1)
   if(hit){
    const h=hits.get(hit.a)||{dmg:0,head:false}
    const falloff=this.weapon===1?clamp(1.35-t*.047,.34,1):1
    h.dmg+=Math.round(g.damage*(hit.head?2.15:1)*falloff)
    h.head||=hit.head
    hits.set(hit.a,h)
   }
   if(i<4)this.emit('beam',{from:o,to:end,hit:!!hit,solid:t<75,weapon:this.weapon,first:!i})
  }
  if(hits.size)this.stats.hits++
  for(const [a,h] of hits)this.damage(a,h.dmg,p,h.head)
  this.recoil=min(.095,this.recoil+g.kick*(1-.42*aim)*(p.crouch?.7:1))
  this.kick=1;this.bloom=min(1,this.bloom+.29)
  if(!this.ammo[this.weapon])this.load()
 }
 damage(a,value,source,head=false){
  if(!a.hp||this.result)return
  const player=this.player
  if(a===player){
   const shield=min(value,a.armor)
   a.armor-=shield;value-=shield
   this.lastHurt=this.t;this.emit('hurt',{from:source,damage:value+shield})
  }else{
   a.flinch=.155
   if(source===player)this.emit('hit',{a,head,value,dead:a.hp<=value})
  }
  a.hp=max(0,a.hp-value)
  if(a.hp)return
  const byMe=source===player
  if(this.team){
   if(a.side>0)this.blue=max(0,this.blue-4)
   else this.red=max(0,this.red-4)
  }
  if(byMe){
   this.stats.kills++;this.stats.streak++
   if(head)this.stats.heads++
   this.stats.best=max(this.stats.best,this.stats.streak)
  }
  this.emit('kill',{a,source,head})
  if(a===player){
   this.stats.deaths++;this.stats.streak=0;this.tap=false;this.reload=0
   this.input=inputState();this.respawn=this.t+3
   if(!this.team)this.end('lost')
  }else{
   a.dead=this.t;a.back=this.t+4+this.rand()*1.5
  }
 }
 think(a){
  const p=this.player,ground=this.arena,r=roles[a.role],me=a.side
  a.think=this.t+.18+this.rand()*.12
  let target=null,d=Infinity
  const consider=o=>{
   if(!o.hp||o.side===me||o.grace>this.t)return
   const dist=range(o,a)
   if(dist<d&&dist<(this.team?22:40)&&ground.sight(a,o,1.43,bodyY(o))){
    d=dist;target=o
   }
  }
  consider(p)
  if(this.team)for(const b of this.units)consider(b)
  a.aim=target
  let flag=null,score=-Infinity,forced=false
  if(this.team){
   for(const [idx,f] of ground.points.entries()){
    const commanded=me===1&&this.order===idx&&a.slot!==3
    const value=(commanded?130:0)+(f.owner!==me?26:0)+(f.contest?10:0)
      +(a.slot%3===idx?12:0)-(range(a,f)*.82)+(f.owner===-me?7:0)
    if(value>score){score=value;flag=f;forced=commanded}
   }
  }
  let goal=flag||p
  if(flag){
   const t=a.slot*2.51
   const x=flag.x+sin(t)*1.55,z=flag.z+cos(t)*1.55
   if(ground.open(x,z,.62))goal={x,z}
  }
  a.strafe=this.rand()>.84?-a.strafe:a.strafe
  if(!forced&&target&&d<r.reach&&(!flag||range(flag,a)<CAP-.65||d<4)){
   const dir=angle(a,target),u=cos(dir)*a.strafe,v=sin(dir)*a.strafe
   const dist=(d<3.4?-1.7:.12)
   const x=a.x+u*1.3+sin(dir)*dist,z=a.z+v*1.3-cos(dir)*dist
   goal=ground.open(x,z,.54)&&ground.clear(a,{x,z})?{x,z}:a
  }
  a.path=goal===a?[]:ground.path(a,goal)
  if(!target){a.ready=false;a.burst=0;a.shoot=max(a.shoot,this.t+.52)}
 }
 bot(a,dt){
  if(!a.hp)return
  if(this.t>=a.think)this.think(a)
  a.flinch=max(0,a.flinch-dt)
  const target=a.aim,r=roles[a.role]
  const b=a.path[0]
  const canShoot=target&&target.hp>0&&target.grace!==Infinity&&this.arena.sight(a,target,1.43,bodyY(target))
  const facing=canShoot?target:b
  if(facing)a.yaw+=wrap(angle(a,facing)-a.yaw)*(1-Math.exp(-dt*11))
  const moving=b&&range(a,b)>.095
  const speed=moving?r.pace*(canShoot?.63:1)*(a.flinch?.38:1)*(this.hard&&a.side<0?1.16:1):0
  a.pace=smooth(a.pace,speed/r.pace,dt*12)
  if(moving){
   const v=angle(a,b);a.walk+=dt*speed*3.2
   this.arena.move(a,sin(v)*speed*dt,-cos(v)*speed*dt)
  }else if(b)a.path.shift()
  a.ready=!!canShoot&&this.t+.36>=a.shoot
  if(!a.ready||this.t<a.shoot||abs(wrap(angle(a,target)-a.yaw))>.35)return
  const muzzleSpeed=a.side===1?33:this.hard?32:25
  const d=range(a,target)
  const spread=(a.side===1?.033:this.hard?.025:this.team?.035:.046)*(a.flinch?2:1)
  const o=at(a,1.43),v=between(o,at(target,bodyY(target)))
  const err=spread*(this.rand()-.5)*max(d,4)*2
  v.x+=cos(a.yaw)*err;v.z+=sin(a.yaw)*err;v.y+=(this.rand()-.5)*spread*d
  const scale=muzzleSpeed/(Math.hypot(v.x,v.y,v.z)||1)
  v.x*=scale;v.y*=scale;v.z*=scale
  this.bullets.push({o,v,ttl:2.35,source:a,damage:Math.round(r.damage*(this.hard&&a.side<0?1.28:this.team?1:.82))})
  this.emit('shot',{a});a.flash=this.t
  if(!a.burst)a.burst=r.burst
  --a.burst
  a.shoot=this.t+(a.burst?.131:(r.delay+this.rand()*.54)*(this.hard&&a.side<0?.78:1))
 }
 projectiles(dt){
  for(let i=this.bullets.length-1;i>=0;i--){
   const b=this.bullets[i],{o,v,source}=b
   const {end,hit,t}=this.trace(o,v,dt,source.side)
   b.o=end;b.ttl-=dt
   if(hit)this.damage(hit.a,b.damage,source)
   if(hit||t<dt||b.ttl<=0||abs(end.x)>W+1||abs(end.z)>D+1){
    if(!hit&&t<dt)this.emit('impact',{to:end})
    this.bullets.splice(i,1)
   }
  }
 }
 stepPlayer(dt){
  const p=this.player,i=this.input
  if(!this.active)return
  const power=min(1,Math.hypot(i.x,i.z)),dir=p.yaw+Math.atan2(i.x,i.z)
  p.crouch=i.crouch&&!p.y
  const speed=power*(p.crouch?2.45:i.aim?3.1:i.run&&!i.fire?7.45:4.95)
  this.pace=smooth(this.pace,speed/7.45,dt*14)
  this.walk+=speed*dt*2.37
  this.arena.move(p,dt*sin(dir)*speed,-dt*cos(dir)*speed)
  p.vy-=dt*13.8;p.y=max(0,p.y+p.vy*dt)
  if(!p.y)p.vy=0
  this.zoom=smooth(this.zoom,+(i.aim&&!this.reload&&!this.switchTime),dt*17)
  this.recoil*=Math.exp(-11*dt);this.sway*=Math.exp(-12*dt)
  this.kick*=Math.exp(-17*dt);this.bloom=max(0,this.bloom-dt*1.67)
  this.switchTime=max(0,this.switchTime-dt);this.shot=max(0,this.shot-dt)
  this.medic=max(0,this.medic-dt)
  if(this.reload>0){
   this.reload=max(0,this.reload-dt)
   if(!this.reload){this.ammo[this.weapon]=this.gun.mag;this.emit('loaded')}
  }
  const shooting=i.fire||this.tap
  this.aimAt=this.assist&&(shooting||i.aim)?this.lookTarget(i.aim?.125:.237):null
  const aim=this.aimAt
  if(aim){
   const factor=1-Math.exp(-dt*(shooting?25:10))
   p.yaw+=wrap(aim.yaw-p.yaw)*factor
   p.pitch=lerp(p.pitch,aim.pitch,factor)
  }
  if(!this.reload&&!this.switchTime){
   if(!this.ammo[this.weapon])this.load()
   else if(shooting&&!this.shot){this.shoot();this.tap=false}
  }
  if(this.reload||this.switchTime)this.tap=false
  if(this.t-this.lastHurt>5.5&&p.hp<65)p.hp=min(65,p.hp+dt*6.5)
  for(const pack of this.arena.packs){
   if(pack.ready>this.t||range(pack,p)>1.46||(p.hp===100&&p.armor>=40))continue
   pack.ready=this.t+21;p.hp=100;p.armor=40;this.medic=0
   this.emit('pickup')
  }
 }
 separate(){
  const bodies=[this.player,...this.units]
  for(let i=0;i<bodies.length;i++){
   const a=bodies[i]
   if(!a.hp)continue
   for(let j=0;j<i;j++){
    const b=bodies[j]
    if(!b.hp||abs(a.x-b.x)>.86||abs(a.z-b.z)>.86)continue
    const d=range(a,b)
    if(d>.86)continue
    const v=angle(b,a),x=sin(v)*(.86-d),z=-cos(v)*(.86-d)
    const k=b===this.player?.9:.5
    this.arena.move(a,x*k,z*k);this.arena.move(b,-x*(1-k),-z*(1-k))
   }
  }
 }
 deploySpot(side,slot){
  const flag=this.arena.points[this.deployment]
  const root=side===1&&slot===-1&&flag?.owner===1&&!flag.contest?flag:{x:0,z:side*21}
  let best=-Infinity,spot=root
  for(let i=0;i<36;i++){
   const x=root.x+(this.rand()-.5)*(root===flag?5:34),z=root.z+(this.rand()-.5)*5
   if(!this.arena.open(x,z,.72))continue
   let score=0
   for(const a of [this.player,...this.units])if(a.hp){
    const d=range(a,{x,z})
    if(d<2.2)score-=80
    if(a.side!==side)score-=max(0,14-d)
   }
   if(score>best){best=score;spot={x,z}}
  }
  return spot
 }
 conquest(dt){
  if(this.t>this.orderUntil)this.order=-1
  const p=this.player
  let diff=0
  for(const f of this.arena.points){
   const inside=p.hp>0&&range(p,f)<=CAP
   let blue=+inside,red=0
   for(const a of this.units)if(a.hp&&range(a,f)<=CAP){
    if(a.side===1)blue++;else red++
   }
   f.contest=!!(blue&&red)
   const balance=(inside?1:0)+blue-red
   const old=f.owner
   f.delta=clamp(balance,-3,3)*.159
   if(!red&&!blue)f.delta=(old-f.level)*.34
   f.level=clamp(f.level+dt*f.delta,-1,1)
   if(f.level===1)f.owner=1
   else if(f.level===-1)f.owner=-1
   else if(f.level*f.owner<=0)f.owner=0
   if(f.owner!==old){
    if(inside&&f.owner===1)this.stats.flags++
    this.emit('flag',{f})
   }
   diff+=f.owner
  }
  this.blue=clamp(this.blue+min(0,diff)*dt*1.03,0,100)
  this.red=clamp(this.red-max(0,diff)*dt*1.03,0,100)
  this.hold=abs(diff)===3?this.hold+dt:0
  if(!this.red||this.hold>=6&&diff===3)this.end('won')
  else if(!this.blue||this.hold>=6&&diff===-3)this.end('lost')
  if(this.result)return
  if(!p.hp&&this.t>=this.respawn){
   Object.assign(p,this.deploySpot(1,-1),{hp:100,armor:40,grace:this.t+1.55,y:0,vy:0,yaw:0,pitch:-.04,crouch:false})
   this.weapon=this.primary;this.ammo=arms.map(a=>a.mag)
   this.medic=this.switchTime=this.zoom=this.recoil=this.shot=0
   this.emit('respawn')
  }
  for(const a of this.units.slice()){
   if(a.hp||a.back>this.t)continue
   this.units.splice(this.units.indexOf(a),1)
   this.spawn(a.role,a.side,a.slot,this.deploySpot(a.side,a.slot))
  }
 }
 end(result){
  if(this.result)return
  this.result=result;this.doneAt=this.t;this.input=inputState();this.tap=false
  this.emit('end',{result})
 }
 step(dt){
  if(this.result)return
  this.t+=dt
  this.stepPlayer(dt)
  for(const a of this.units)this.bot(a,dt)
  this.separate()
  if(!this.team&&!this.nextWave&&this.units.every(a=>!a.hp)){
   this.bullets.length=0
   if(this.wave+1===this.info.waves.length){this.end('won');return}
   this.nextWave=this.t+3.4
   this.player.armor=min(40,this.player.armor+20)
   this.emit('break')
  }
  this.projectiles(dt)
  if(this.team)this.conquest(dt)
  else if(this.nextWave&&this.t>=this.nextWave){
   this.units.length=0;this.wave++;this.sendWave()
  }
 }
}
