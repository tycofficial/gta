import {View} from './view.js?v=1'
import {Match,arms} from './sim.js?v=1'
import {sectors,clamp} from './grounds.js?v=1'
import {mount,el,text,visible} from './interface.js?v=1'
import {Controls} from './controls.js?v=1'
import {Visor} from './hud.js?v=1'
import {loadField} from './field.js?v=1'
import {Radio} from './audio.js?v=1'
import {prepare} from './art.js?v=1'
import {gunParts} from './weapon.js?v=1'

const cacheKey='nightshift-ops-1'
const as2=n=>String(n).padStart(2,'0')
const clock=t=>as2(Math.floor(t/60))+'′'+as2(Math.floor(t%60))+'″'
const rule='与 4 名队友夺点。占领全部三点并守住 6 秒，或耗尽敌方兵力。'
const solo='击毙三波武装逃犯，清剿整片战区。'
const aim=on=>'辅助瞄准 · '+(on?'开':'关')
const desktop='WASD 移动，鼠标瞄准，左键射击，右键开镜。R 换弹，Q 换枪，C 蹲伏，空格跳跃，E 治疗，F 转向敌人，P 暂停。'
const handheld='左手摇杆移动，右手滑动瞄准。按住开火键并拖动可以跟枪。点弹药栏切换副武器，转向键寻找敌人。'
function getSettings(touch){
 const cfg={team:false,sector:0,primary:0,assist:touch,hard:false,sens:100,quality:0,best:{}}
 try{
  const stored=JSON.parse(localStorage.getItem(cacheKey))
  for(const key of ['sector','primary','quality'])if(Number.isInteger(stored?.[key])&&stored[key]>=0&&stored[key]<=(key==='quality'?3:2))cfg[key]=stored[key]
  if(typeof stored?.sens==='number')cfg.sens=clamp(stored.sens,45,175)
  for(const key of ['team','assist','hard'])if(typeof stored?.[key]==='boolean')cfg[key]=stored[key]
  if(stored?.best&&typeof stored.best==='object')cfg.best=stored.best
 }catch{}
 return cfg
}

export class Operation{
 constructor(renderer,cityAudio,mobile){
  mount()
  this.mobile=mobile;this.settings=getSettings(mobile());this.phase='off';this.serial=0;this.pick=0
  this.cityAudio=cityAudio;this.view=new View(renderer);this.controls=new Controls(this)
  this.loop=t=>this.tick(t)
  this.bind()
 }
 store(){try{localStorage.setItem(cacheKey,JSON.stringify(this.settings))}catch{}}
 sound(){
  this.muted=!this.muted
  this.audio()
 }
 audio(){
  if(!this.muted){
   this.cityAudio.start()
   if(!this.radio&&this.cityAudio._ctx)this.radio=new Radio(this.cityAudio._ctx)
  }
  this.radio?.enable(!this.muted&&['play','end'].includes(this.phase))
  el('stAudio').classList.toggle('silent',this.muted)
  el('stAudio').setAttribute('aria-pressed',String(!this.muted))
 }
 open({squad,muted,returning,leave}){
  this.muted=muted;this.close=leave
  if(squad!==undefined)this.settings.team=squad
  text('stLeave',returning?'返回上海':'主菜单')
  this.scale=1;this.lobby()
  this.last=performance.now();this.frame=requestAnimationFrame(this.loop)
 }
 phaseTo(phase){
  this.phase=phase
  el('strike').dataset.phase=phase
  visible('strike',phase!=='off');visible('strikeHUD',phase==='play')
  visible('strikeLobby',phase==='lobby');visible('strikeWait',phase==='loading')
  visible('strikeTools',['lobby','play'].includes(phase));visible('stPause',phase==='play')
  visible('strikeModal',phase==='end'||phase==='pause')
  visible('stFull',document.fullscreenEnabled)
  if(phase!=='play')this.controls.free()
  this.radio?.enable(!this.muted&&['play','end'].includes(phase))
  this.last=performance.now()
 }
 bind(){
  const bind=(id,fn)=>el(id).onclick=fn
  bind('stExit',()=>this.leave());bind('stLeave',()=>this.leave())
  bind('stPause',()=>this.pause());bind('stAudio',()=>this.sound())
  bind('stFull',()=>{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen?.().catch(()=>{})})
  for(const [key,team] of [['asSolo',false],['asTeam',true]])bind(key,()=>{this.settings.team=team;this.labels()})
  for(const b of el('areas').children)b.onclick=()=>{this.settings.sector=+b.dataset.map;this.labels()}
  for(const b of el('chooseGear').children)b.onclick=()=>{this.settings.primary=+b.dataset.primary;this.select()}
  bind('stDifficulty',()=>{this.settings.hard=!this.settings.hard;this.labels()})
  for(const id of ['changeAssist','stAssist'])bind(id,()=>{
   this.settings.assist=!this.settings.assist
   if(this.match)this.match.assist=this.settings.assist
   this.labels()
  })
  bind('deploy',()=>this.deploy());bind('stBack',()=>this.lobby());bind('stAbort',()=>this.lobby())
  bind('stRetry',()=>this.deploy())
  bind('stGo',()=>{
   if(this.phase==='pause'){this.resume();return}
   if(this.match.result==='won'&&!this.settings.team){
    this.settings.sector=(this.settings.sector+1)%3
    this.lobby()
   }else this.deploy()
  })
  bind('stQuality',()=>{
   this.settings.quality=(this.settings.quality+1)%4
   this.scale=1;this.fit();this.labels();this.view.draw(0)
  })
  el('sens').oninput=e=>{this.settings.sens=+e.target.value;this.labels()}
  const v=el('showGun')
  let swipe=null
  v.onpointerdown=e=>{
   if(swipe||!el('materialLoad').hidden)return
   v.setPointerCapture(e.pointerId);swipe=e
  }
  v.onpointermove=e=>{
   if(swipe?.pointerId!==e.pointerId)return
   const preview=this.view.preview
   preview.offset+=(e.clientX-swipe.clientX)*.013
   preview.drag=clamp(preview.drag+(e.clientY-swipe.clientY)*.053,-6,6);swipe=e
   this.previewNext=0
  }
  v.onlostpointercapture=v.onpointerup=v.onpointercancel=()=>swipe=null
  window.addEventListener('resize',()=>{
   if(this.phase==='off')return
   this.controls.reset();this.fit()
   if(['pause','end'].includes(this.phase))this.view.draw(0)
  })
 }
 labels(){
  const {sector,primary,team,hard,sens,quality,assist,best}=this.settings
  const map=sectors[sector],g=arms[primary]
  text('briefCode','行动 0'+(sector+1)+'   /   '+map.code)
  text('battleRule',team?rule:'单人迎战 '+map.total+' 名武装逃犯，清剿全部三波敌人。')
  for(const [id,active] of [['asSolo',!team],['asTeam',team],['stDifficulty',hard],['stAssist',assist]])el(id).setAttribute('aria-pressed',String(active))
  for(const [i,b] of [...el('areas').children].entries())b.setAttribute('aria-pressed',String(i===sector))
  for(const [i,b] of [...el('chooseGear').children].entries())b.setAttribute('aria-pressed',String(i===primary))
  text('armTitle',g.tag+'   '+g.name);text('descGun',g.desc)
  text('stDifficulty',hard?'精英难度':'标准难度')
  text('stAssist',aim(assist));text('changeAssist',aim(assist))
  text('stQuality','画质 · '+['自动','流畅','均衡','精细'][quality]);el('sens').value=sens;text('sensLabel',sens+'%')
  const record=best[this.recordId()]
  text('bestMark',record?'本机最佳  '+clock(record.time)+'   /   '+record.kills+' 击杀':team?'5 对 5  ·  电脑队友  /  可重生':'本地战绩  /  尚未通关')
  this.store()
 }
 recordId(){const s=this.settings;return [+s.team,s.sector,+s.hard].join('-')}
 async select(){
  const pick=++this.pick,id=this.settings.primary
  this.labels();el('deploy').disabled=true;visible('materialLoad',true);text('materialLoad','正在准备装备')
  try{
   await prepare(gunParts[id])
   if(pick!==this.pick||this.phase!=='lobby')return
   this.view.preview.select(id);visible('materialLoad',false)
   this.previewNext=0;el('deploy').disabled=false
  }catch(e){
   if(pick!==this.pick)return
   console.warn(e);text('materialLoad','装备尚未载入，点武器重试')
  }
 }
 lobby(){
  ++this.serial
  this.phaseTo('lobby');this.view.clear();this.match=this.hud=null
  this.fit();this.select()
  el('stAudio').classList.toggle('silent',this.muted)
 }
 fit(){
  this.view.resize(this.settings.quality,this.scale)
  this.rect=el('showGun').getBoundingClientRect()
  this.previewNext=0
  this.hud?.resize()
 }
 async deploy(){
  if(!['lobby','end','pause'].includes(this.phase)||this.phase==='lobby'&&el('deploy').disabled)return
  const serial=++this.serial,m=new Match({...this.settings,seed:Date.now()})
  this.phaseTo('loading');this.audio()
  this.view.clear();this.match=null
  text('areaName',m.info.name);text('missionNo','0'+(m.info.id+1)+'   /   '+m.info.code+'   ·   '+m.info.time)
  text('areaLine',m.team?rule:m.info.line)
  text('loadingText','正在载入行动区域');el('deployment').firstElementChild.style.width='5%'
  try{
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   if(serial!==this.serial)return
   await loadField(m.info.id,progress=>{if(serial===this.serial)el('deployment').firstElementChild.style.width=(6+progress*82)+'%'})
   if(serial!==this.serial)return
   text('loadingText','正在准备光照与装备');el('deployment').firstElementChild.style.width='95%'
   this.match=m;this.sample=0;this.frames=0;this.scale=1;this.fit()
   this.view.setup(m)
   await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))
   if(serial!==this.serial)return
   this.phaseTo('play')
   this.hud=new Visor(m,this.mobile())
   this.controls.reset();this.waitStart=true
   visible('deployTip',true)
   text('deployTip',this.mobile()?'推摇杆移动 · 右侧滑动瞄准 · 按住开火':'单击进入战斗  /  WASD 移动 · 左键开火 · 右键瞄准')
   text('keysTip',this.mobile()?'':'Q 换枪　R 换弹　E 治疗　F 转向　P 暂停')
   this.hud.draw(this.view.camera)
   if(document.hidden)this.pause()
  }catch(e){
   if(serial!==this.serial)return
   console.error(e);text('loadingText','载入失败，请返回选装后重试')
  }
 }
 pause(){
  if(this.phase!=='play')return
  this.phaseTo('pause');this.labels()
  this.modal(true)
 }
 resume(){
  if(this.phase!=='pause')return
  this.phaseTo('play');this.controls.reset();this.controls.lock();this.audio()
  this.hud.resize();this.hud.draw(this.view.camera)
 }
 modal(pause){
  const m=this.match,won=m.result==='won',s=m.stats
  text('opLabel',m.info.name+'   /   '+(m.team?'小队夺点':'单人清剿')+'   /   '+(m.hard?'精英':'标准'))
  text('opTitle',pause?'行动暂停':won?m.team?'夺点胜利':'战区肃清':m.team?'据点失守':'行动失败')
  const assist=this.mobile()?'点上方字母指挥队友或选择重生点。':'U、I、O 指挥队友或选择重生点。'
  const goal=m.team?rule+assist:solo
  text('opDesc',pause?(this.mobile()?handheld:desktop)+goal+'  治疗覆盖周围 8 米内的队友。':
   m.team?'我方兵力 '+Math.ceil(m.blue)+'   /   敌方兵力 '+Math.ceil(m.red)+'   ·   占领 '+s.flags+' 点，阵亡 '+s.deaths+' 次。':
   won?m.info.finish:'剩余 '+(m.info.total-s.kills)+' 名逃犯。前往绿色补给箱可恢复全部生命和护甲。')
  const stats=[['击杀',s.kills],['命中率',Math.round(100*s.hits/(s.shots||1))+'%'],[m.team?'治疗':'精准击杀',m.team?s.heals:s.heads],['用时',clock(m.t)]]
  el('opStats').innerHTML=stats.map(([key,value])=>'<div><b>'+value+'</b><small>'+key+'</small></div>').join('')
  visible('opSettings',pause);visible('stRetry',pause||won&&!m.team)
  text('stGo',pause?'继续行动':won?m.team?'再战一局':m.info.id<2?'下一区域':'重新出击':'再试一次')
 }
 finish(){
  if(this.match.result==='won'){
   const record=this.settings.best[this.recordId()],m=this.match
   if(!record||m.t<record.time)this.settings.best[this.recordId()]={time:m.t,kills:m.stats.kills}
   this.store()
  }
  this.phaseTo('end');this.modal(false)
 }
 leave(){
  ++this.serial;this.phaseTo('off');cancelAnimationFrame(this.frame)
  this.view.clear();this.match=this.hud=null
  const r=this.view.renderer
  r.autoClear=true;r.setRenderTarget(null);r.shadowMap.needsUpdate=true
  this.close(this.muted)
 }
 tick(now){
  if(this.phase==='off')return
  this.frame=requestAnimationFrame(this.loop)
  if(this.phase==='lobby'){
   if(now>this.previewNext){this.view.preview.draw(this.view.renderer,now*.001,this.rect);this.previewNext=now+1000/30}
   return
  }
  if(this.phase!=='play')return
  const m=this.match,dt=clamp((now-this.last)*.001,0,.115)
  this.last=now
  this.controls.sample(dt)
  if(this.waitStart){
   const i=m.input
   if(i.x||i.z||i.fire||m.tap||i.aim||m.player.vy||m.switchTime||m.order>=0||i.crouch){
    this.waitStart=false;visible('deployTip',false);this.last=now
   }
  }
  if(!this.waitStart)for(let t=dt;t>0;t-=1/90)m.step(Math.min(t,1/90))
  for(const e of m.events){
   this.hud.event(e);this.view.event(e);this.radio?.event(e,m)
   if(e.type==='kill'&&e.a===m.player)this.controls.reset()
  }
  m.events.length=0
  if(!this.waitStart)this.radio?.step(m)
  this.view.draw(this.waitStart?0:dt);this.hud.draw(this.view.camera)
  if(m.result&&this.view.wallTime>m.doneAt+.82){this.finish();return}
  if(this.settings.quality===0){
   this.frames++;this.sample+=dt
   if(this.sample>2.5){
    const fps=this.frames/this.sample
    const next=clamp(this.scale+(fps<31?-.16:fps>55?.052:0),.61,1)
    if(next!==this.scale){this.scale=next;this.fit()}
    this.frames=this.sample=0
   }
  }
 }
}
