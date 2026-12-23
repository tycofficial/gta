import {viewer} from './panoramas.js?v=5'
import {CitySound} from './sound.js?v=5'
import {T} from './models.js?v=5'
import {dist,places,clamp,hash} from './geo.js?v=5'
import {Atlas,radar,meters} from './map.js?v=5'
import {Game} from './engine.js?v=7'
import {spawn,scenes,sayings,navigate} from './story.js?v=5'
import {mobile,bindControls,touchPanel} from './touch.js?v=5'
import {localStops} from './transit.js?v=5'
const $=id=>document.getElementById(id)
const area=new URLSearchParams(location.search).get('area')
const startPlace=area==='penglai'?localStops[0]:area==='bus'?localStops[1]:null
if(startPlace){
 $('free').lastChild.textContent=startPlace.bus?'前往公交站':'探索蓬莱路'
 document.querySelector('#home footer').lastChild.textContent=' 黄浦 · 河南南路 蓬莱路'
}
const audio=new CitySound()
let muted=false,game,map,mode='home',story=false,index=0,credits=0,goal=null,race=0,timer=0,near=null,ending='',save=null,job=0,jobTimer=0
let msgTimer=0,last=0,hudTime=0,routeTime=0,frames=0,sample=0
const saveId='nightshift-local-1'
try{save=JSON.parse(localStorage.getItem(saveId));if(!Number.isInteger(save?.index)||save.index>8||save.index<0)save=null}catch{}
function store(){
 if(!story)return
 save=ending?null:{index:index===2?1:index,paint:game.paint,credits,x:game.P.x,z:game.P.z,angle:game.P.angle}
 try{if(save)localStorage.setItem(saveId,JSON.stringify(save));else localStorage.removeItem(saveId)}catch{}
}
function show(id,visible){$(id).hidden=!visible}
function text(id,str){if($(id).textContent!==str)$(id).textContent=str}
function state(s){
 mode=s
 for(const [id,visible] of Object.entries({home:s==='home',gallery:s==='gallery',viewer:s==='panorama',loading:s==='loading',hud:s==='play',dialog:['guide','pause','choice'].includes(s),tools:s==='home'||s==='play',map:s==='map'}))show(id,visible)
 release()
 if(s==='home')text('startlabel',save?'继续剧情':'开始剧情')
 audio.mute(muted||!['play','home'].includes(s))
 last=performance.now();hudTime=0
}
function speak(str,d=4){
 text('talk',str);show('talk',!!str);msgTimer=d
}
function updateGoal(o){
 goal=o;routeTime=0
 game.goal.visible=!!o
 if(o)game.goal.position.set(o.x,0,o.z)
}
function setScene(n,talk=true){
 index=n
 let [name,what,x,z,say,kind]=scenes[n]
 const a=game.city.road(x,z,550,7)
 if([6,7,8].includes(n)){
 if(a){x=a.x;z=a.z}
 else if(n===8){x=641;z=-160}
 }
 updateGoal({name,what,x,z,kind})
 if(kind==='race'){timer=90;race=0
 if(dist(game.P,{x:-400,z:-604})<100){game.vel=0;game.P.angle=game.camY=-.26;game.orbit=0}
 }
 if(talk)speak(say,6.8)
 store()
}
function next(){
 credits+=200;audio.play('mission');setScene(index+1)
}
function closeRoom(){release();game.leave();audio.play('door');if(story&&index===2)setScene(1,false);speak('',0)}
function entrance(g){
 const visit=g.arrival
 if(visit&&dist(g.P,visit)<7)return visit.door
 const gate=g.world.sites.find(q=>(q.school||q.civic)&&dist(q.gate||q,g.P)<18)
 if(gate)return gate
 let o=g.city.building(g.P.x,g.P.z,17)
 if(!o&&story&&index===1&&dist(g.P,goal)<40)o=g.city.building(goal.x,goal.z,48)
 return o
}
function interact(){
 const g=game,r=g.indoor
 if(r){
 if(r.z>=.78&&!r.chatted){
 r.chatted=true
 if(story&&index===2){next();speak(r.o.owner+'  /  你爸录的是最后一班夜渡。去外白渡桥，补一段桥上的风声。',9)}
 else{
 const line=r.o.school?'这里是校园开放日。欢迎来听街坊们录下的老城厢声音。':r.o.civic?'这里是便民服务大厅。沿河南南路往北走就是蓬莱路。':sayings[r.o.idx]
 speak(r.o.owner+'  /  '+line+(r.gift?'':'    + ¥50'),6)
 if(!r.gift){credits+=50;r.gift=true;audio.play('cash');store()}
 }
 }else closeRoom()
 return
 }
 if(story&&goal&&dist(g.P,goal)<24){
 if(goal.kind==='ferry'){travel({x:511,z:-160,name:'陆家嘴'},true);return}
 if(goal.kind==='end'){choice();return}
 }
 if(g.drive){speak('下车后，步行靠近建筑就能进入。',2.4);return}
 const o=entrance(g)
 if(o){
 release();g.enter(o);audio.play('door');if(story&&index===1&&dist(g.P,goal)<100)setScene(2)
 else speak(o.name+'  /  '+(o.school?'开放日 · ':o.civic?'服务台 · ':'店主 · ')+o.owner,3)
 return
 }
 const npc=g.world.people.find(a=>a.m.visible&&dist(a.m.position,g.P)<5)
 speak(npc?'路人  /  '+sayings[npc.i%sayings.length]:'请走近建筑外墙或街上的行人。',3.5)
}
function task(){
 const g=game
 if(goal||g.indoor)return
 const p=g.P,a=g.camY
 let q
 for(let i=0;i<8&&!q;i++){
 const angle=a+i*.76
 q=g.city.road(p.x+Math.sin(angle)*570,p.z+Math.cos(angle)*570,200,7)
 }
 if(!q){speak('附近没有委托，先去一条主路。');return}
 jobTimer=120;job=1;updateGoal({x:q.x,z:q.z,name:q.a.name||'街区路口',what:'限时送达录音带'})
 speak('夜班急送  /  两分钟内把母带送到光圈，报酬 ¥500。')
}
async function restartRace(){
 text('status','正在返回外白渡桥');show('retry',false);state('loading')
 try{
 const ok=await game.go({x:-400,z:-604,angle:-.26},true)
 if(!ok)throw Error('无法载入桥头')
 setScene(4,false);speak('已回到桥头，再试一次。沿江向南通过两道光圈。')
 state('play')
 }catch(e){error(e)}
}
function objective(dt){
 const g=game
 if(!goal||g.indoor)return
 let d=dist(g.P,goal)
 if(story){
 if(goal.kind==='drive'&&d<17&&g.drive)next()
 else if(goal.kind==='walk'&&!g.drive&&d<25)next()
 else if(goal.kind==='race'){
 timer-=dt
 if(timer<=0){restartRace();return}
 else if(d<21&&g.drive){
 if(!race){race=1;updateGoal({...goal,x:-409,z:14});audio.play('cash');speak('还差一道光圈，沿江继续往南。',3)}
 else next()
 }
 }
 }else if(job){
 jobTimer-=dt
 if(d<17&&g.drive){job=0;updateGoal(null);credits+=500;audio.play('cash');speak('夜班急送  /  母带准时送达   + ¥500')}
 else if(jobTimer<=0){job=0;updateGoal(null);speak('超时了，可以重新接单。')}
 }
 if(goal&&g.time>routeTime){routeTime=g.time+1.4;goal.route=dist(g.P,goal)<4800?navigate(g.city,g.P,goal):null}
}
const v=new T.Vector3()
function marker(){
 const m=$('marker')
 if(!goal||game.indoor){m.hidden=true;return}
 const d=dist(game.P,goal)
 v.set(goal.x,Math.min(32,5+d*.048),goal.z).project(game.camera)
 let X=v.x,Y=v.y
 if(v.z>1||v.z<0){
 X=Math.sin(Math.atan2(goal.x-game.P.x,goal.z-game.P.z)-game.camY-game.orbit)>0?-1:1;Y=.02
 }
 m.style.left=clamp(50+50*X,5,95)+'%';m.style.top=clamp(50-50*Y,25,76)+'%'
 m.firstElementChild.textContent=meters(d);m.hidden=d<6
}
function hud(){
 const g=game,p=g.P,r=g.indoor
 const sp=Math.round(Math.abs(g.vel)*3.6)
 const a=g.city.road(p.x,p.z,40,5)
 let addr=a?.a.name||g.city.road(p.x,p.z,24,7)?.a.name||places.reduce((a,b)=>dist(p,a)<dist(p,b)?a:b).name
 const d=goal?dist(p,goal):Infinity
 near=g.drive?null:entrance(g)
 text('place',r?r.o.name:addr)
 text('wallet','¥ '+credits.toLocaleString())
 text('chapter',story?(ending?'终章 · '+ending:'0'+(index+1)+' / 09   '+scenes[index][0]):job?'夜班急送':'自由探索')
 let target=goal?.what||(ending?'夜航电台 · 全篇完':'上海 · '+addr)
 let sub=goal?meters(d)+'  ·  '+(goal.name||'目的地'):ending?'继续在上海自由探索':'在地图上选择街区，或接一单夜班急送'
 if(goal?.kind==='race')sub='剩余 '+Math.ceil(timer)+' 秒  ·  '+race+' / 2   ·  '+meters(d)
 if(job)sub='剩余 '+Math.ceil(jobTimer)+' 秒  ·  '+meters(d)
 if(r){target=r.o.name+(r.o.school?'  /  教室':r.o.civic?'  /  服务大厅':'  /  一楼');sub=r.chatted?'交谈结束，可以离开':r.o.school?'校园开放日 · 走到讲台前和老师交谈':(r.o.civic?'办事员 · ':'店主 · ')+r.o.owner+'  /  走近柜台交谈'}
 const canBus=!r&&Math.abs(g.vel)<1&&(g.coach||g.waiting&&dist(g.waiting,p)<34)
 show('board',!!canBus)
 if(canBus)text('board',g.coach?'换回跑车':'驾驶公交')
 text('target',target);text('remaining',sub)
 show('inspect',!!r?.photos)
 show('speed',g.drive)
 if(g.drive)$('speed').innerHTML=String(sp).padStart(3,'0')+'<small>'+(g.vel<-.1?'R':'D')+' &nbsp; KM/H</small>'
 let hint=''
 if(r)hint=r.chatted?'E  离开':r.z>=.78?'E  与 '+r.o.owner+' 交谈':'W  走向柜台    /    E  离开'
 else if(d<24&&goal?.kind==='ferry')hint='E  搭乘夜渡'
 else if(d<24&&goal?.kind==='end')hint='E  播放最后一段录音'
 else if(!g.drive){
 if(near)hint='E  进入 '+near.name+(dist(p,g.park)<5?'    /    F  上车':'')
 else if(dist(p,g.park)<5)hint='F  上车    /    拖动视角改变步行方向'
 else hint='E  互动    /    R  召车    /    M  地图'
 }else if(index===1&&story&&d<90)hint='空格刹车    /    F 下车，向西侧楼房靠近'
 else if(sp<14)hint='WASD  驾驶    /    F  下车    /    M  地图'+(!story&&!job?'    /    J  接单':'')
 else hint='空格  手刹    /    C  视角    /    Esc  暂停'
 if(mobile())hint=touchPanel(g,goal,near,!story&&!job)
 if(g.coach&&g.drive&&!hint)hint='公交驾驶  ·  '+(g.bus.userData.line||'上海公交')
 text('hint',hint);radar(g,goal)
}
function resize(){if(mode!=='combat')game?.size();if(mode==='map')map.paint()}
function frame(now){
 requestAnimationFrame(frame)
 if(mode!=='play')return
 const g=game
 g.assist=!!(story&&index<=5&&goal)
 g.stopAt=story&&[1,5,6,8].includes(index)&&goal?goal:null
 let delta=Math.min(Math.max(0,(now-last)/1000),.12);last=now
 for(let t=delta;t>0;t-=1/90)g.step(Math.min(t,1/90))
 objective(delta);g.draw(delta);marker()
 audio.update(Math.abs(g.vel)*3.6,g.drive,!!g.indoor)
 if((msgTimer-=delta)<=0)show('talk',false)
 if(g.time>=hudTime){hud();hudTime=g.time+.13}
 if(g.quality===0){
 frames++;sample+=delta
 if(sample>3){
 if(frames/sample<29&&g.scale>.65){g.scale=Math.max(.62,g.scale-.14);g.size();if(g.scale<.8)g.world.detail=0}
 if(frames/sample>55&&g.scale<.99){g.scale=Math.min(1,g.scale+.06);g.size()}
 frames=0;sample=0
 }
 }
}
function error(e){
 console.error(e);text('status',/webgl/i.test(e.message)?'无法开启 3D，请启用浏览器硬件加速':'加载未完成，请检查网络后重试');show('retry',true)
}
async function start(isStory){
 audio.start();audio.play('click');state('loading');text('status','正在驶入上海');show('retry',false)
 try{
 await new Promise(r=>setTimeout(r,40))
 if(!game){
 game=new Game($('view'),sharedRenderer);sharedRenderer=game.renderer;map=new Atlas(game,travel,()=>state('play'))
 const panorama=viewer(game,state)
 $('pano').onclick=()=>panorama(map.target)
 $('returnMap').addEventListener('click',()=>map.paint())
 game.onhit=()=>audio.play('crash')
 game.onContact=person=>speak(person?'已停车，请让行':'发生碰撞，减速后绕行',1.4)
 game.onExit=()=>{release();game.toggle();audio.play('door');hudTime=0}
 }
 story=isStory;job=0;ending='';index=0
 credits=isStory&&save?save.credits:0
 const color=story&&save?save.paint||0:0
 for(let i=0;i<6&&game.paint!==color;i++)game.repaint()
 let point=story&&save?save:!story&&startPlace?startPlace:spawn
 if(!await game.go(point,point===spawn))await game.go(spawn,true)
 if(point===spawn){game.orbit=-1.04;game.looking=.65;game.sweep=true}
 if(story){await game.city.load(0,0);setScene(save?.index??0)}
 else{updateGoal(null);speak(startPlace?(startPlace.bus?'河南南路蓬莱路站  /  点「驾驶公交」，再按住油门。':'蓬莱路 225 号  /  点「下车」，再点「进校」。'):'自由探索  /  打开地图选点旅行，或下车进入街边建筑。',4)}
 state('play')
 }catch(e){error(e)}
}
async function travel(point,ferry=false){
 if(mode==='map'&&job){speak('急送途中不能快速旅行。',3);state('play');return}
 if(mode==='map'&&story&&goal?.kind==='race'){speak('计时中，请驾车穿过光圈。',3);state('play');return}
 text('status',ferry?'正在渡过黄浦江':'正在前往'+point.name);show('retry',false);state('loading')
 try{
 const ok=await game.go(point)
 if(!ok)speak('这个位置附近没有公路，请在地图上重新选点。')
 else if(ferry)next()
 else{
 const d=dist(game.P,point),street=game.city.road(game.P.x,game.P.z,8,4)?.a.name
 speak(d>45&&!game.arrival?'已到'+(street||'附近道路')+'，距'+point.name+' '+meters(d):'已抵达  /  '+point.name,2.8)
 if(story&&index===2)setScene(1,false)
 }
 state('play')
 }catch(e){error(e)}
}
function openMap(){
 if(mode==='map'){state('play');return}
 state('map');map.open(goal)
}
function reset(){if(game.indoor)closeRoom();if(!game.reset())travel(places[0]);else{state('play');speak('已将跑车移回公路',2)}}
let night=false
function lighting(){
 night=!night
 game.world.setLighting(+night)
 text('lighting',night?'切换黄昏':'切换夜景')
 state('play')
}
function cam(){game.camMode=(game.camMode+1)%3;game.orbit=game.pitch=0}
function dialog(guide=false){
 state(guide?'guide':'pause')
 show('strikeNow',!guide)
 text('heading',guide?'操作指南':'暂停')
 text('resume',guide?'返回':'继续游戏')
 show('manual',!mobile());show('tips',!mobile());show('handbook',guide&&mobile());show('attribution',guide)

 $('touchMode').hidden=(navigator.maxTouchPoints>0||innerWidth<=900||matchMedia('(any-pointer:coarse)').matches)
 for(let id of ['toMap','reset','camera','exit','quality','lighting','paint'])show(id,!guide)
 show('jobs',!guide&&!story&&!job)
 show('choiceA',false);show('choiceB',false)
}
function choice(){
 state('choice');show('attribution',false);show('strikeNow',false)
 text('heading','把谁的声音留给上海？')
 for(let id of ['manual','tips','resume','toMap','reset','camera','exit','quality','jobs','lighting','paint'])show(id,false)
 show('choiceA',true);show('choiceB',true);show('handbook',false);show('touchMode',false);text('resume','暂不选择');show('resume',true)
}
function finish(old){
 ending=old?'回声':'新声';updateGoal(null);credits+=2000;store();state('play');audio.play('mission')
 speak(old?'那晚，整座城市都听见了停航多年的汽笛。老船长给电台写了第一封信。':'你按下录音键。风、车流、你的笑声，成了新一季《浦江夜航》的片头。',12)
}
let photoIndex=0
function showPhoto(i){
 const r=game.indoor
 if(!r?.photos)return
 photoIndex=i%r.photos.length
 const [id,name]=r.photos[photoIndex]
 const caption=r.o.name+' · '+name
 $('original').src='streets/'+id+'.webp';$('original').alt=caption
 text('caption',caption);show('nextPhoto',r.photos.length>1)
 state('gallery')
}
$('board').onclick=()=>{
 if(mode!=='play'||!game.switchVehicle())return
 release();hudTime=0
 speak(game.coach?(game.bus.userData.line||'上海公交')+'  /  已坐到驾驶位，点相机切换视角':'已换回跑车',2.6)
 }
$('inspect').onclick=()=>showPhoto(0)
$('nextPhoto').onclick=()=>showPhoto(photoIndex+1)
$('closePhoto').onclick=()=>state('play')
function act(k){
 if(k==='KeyB'&&['home','pause','play'].includes(mode)){launchStrike();return}
 if(k==='Escape'){
 if(mode==='gallery'){state('play');return}
 if(mode==='panorama'){$('returnMap').click();return}
 if(mode==='map'||mode==='pause'||mode==='choice')state('play')
 else if(mode==='guide')state('home')
 else if(mode==='play')dialog()
 return
 }
 if(k==='KeyV'){$('audio').click();return}
 if(k==='KeyM'&&['play','map'].includes(mode)){openMap();return}
 if(mode!=='play')return
 if(k==='KeyF'){let m=game.toggle();if(m)speak(m,2);else audio.play('door')}
 if(k==='KeyC')cam()
 if(k==='KeyN')lighting()
 if(k==='KeyR')reset()
 if(k==='KeyE')interact()
 if(k==='KeyJ'&&!story)task()
 if(k==='KeyH')audio.play('horn')
}
for(const [id,label,fn] of [['paint','换车漆 ¥200',()=>{
 state('play')
 if(credits<200){speak('余额不足。完成剧情、接急送单或拜访店主可以赚取报酬。');return}
 credits-=200;audio.play('cash');speak('新车漆  /  '+game.repaint()+'   − ¥200');store()
}],['lighting','切换夜景',lighting],['jobs','夜班急送',()=>{state('play');task()}],['choiceA','保留父亲的原声',()=>finish(true)],['choiceB','录下今夜的上海',()=>finish(false)]]){
 const b=document.createElement('button');b.id=id;b.textContent=label;b.onclick=fn;$('actions').append(b)
}
$('audio').onclick=()=>{muted=!muted;$('audio').classList.toggle('muted',muted);audio.mute(muted);if(!muted){audio.start();audio.play('click')}}
$('full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})}
if(!document.fullscreenEnabled)show('full',false)
$('story').onclick=()=>start(true);$('free').onclick=()=>start(false)
$('guide').onclick=()=>dialog(true);$('pause').onclick=()=>dialog()
$('resume').onclick=()=>act('Escape')
$('exit').onclick=()=>{store();if(game.indoor)game.leave();state('home');audio.mute(true)}
$('reset').onclick=reset;$('camera').onclick=()=>{cam();state('play')}
$('quality').onclick=()=>{game.quality=(game.quality+1)%4;game.scale=1;game.size();text('quality','画质 · '+['自动','流畅','均衡','精细'][game.quality])}
$('toMap').onclick=$('radar').onclick=openMap;$('retry').onclick=()=>location.reload()
window.addEventListener('resize',resize)
window.addEventListener('keydown',e=>{
 if(mode==='combat'||e.ctrlKey||e.metaKey||e.altKey||e.target.tagName==='INPUT')return
 if(mode==='play'&&/^(Space|Arrow)/.test(e.code))e.preventDefault()
 if(!e.repeat)act(e.code)
 if(mode==='play')game.keys.add(e.code)
})
window.addEventListener('keyup',e=>game?.keys.delete(e.code))
window.addEventListener('blur',()=>game?.keys.clear())
document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='play')dialog()})
const release=bindControls({get:()=>game,act,exit:closeRoom,engage:interact,active:()=>mode==='play',refresh:()=>dialog(mode==='guide')})
let sharedRenderer,strike
async function launchStrike(squad){
 const returning=mode==='pause'||mode==='play'
 if(returning)store()
 state('loading');text('status','正在准备夜枭行动');show('retry',false)
 try{
  const {Operation}=await import('./strike/mode.js?v=1')
  sharedRenderer??=new T.WebGLRenderer({canvas:$('view'),antialias:true,alpha:false,powerPreference:'high-performance'})
  strike??=new Operation(sharedRenderer,audio,mobile)
  state('combat')
  strike.open({squad,returning,muted,leave:silent=>{
   muted=silent;$('audio').classList.toggle('muted',muted)
   if(game){
    game.world.sun.lastShadow=game.world.sun.lastReflection=-1
    game.size()
   }
   state(returning?'play':'home')
   if(!returning)audio.mute(true)
  }})
 }catch(e){error(e)}
}
$('combat').onclick=$('strikeNow').onclick=()=>launchStrike()
state('home');requestAnimationFrame(frame)
const opening=new URLSearchParams(location.search).get('mode')
if(['combat','squad','solo'].includes(opening))launchStrike(opening==='squad'?true:opening==='solo'?false:undefined)
