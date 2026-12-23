import {range,angle,clamp} from './grounds.js?v=1'

// Keep one context for the city, radio, UI and battlefield. The city bus is
// muted during deployment. All combat sources share a separate limiter.
export class Radio{
 constructor(ctx){
  this.samples=[];this.ctx=ctx;this.enabled=true
  if(!ctx)return
  this.bus=ctx.createGain()
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-16;limiter.attack.value=.003;limiter.ratio.value=7;limiter.release.value=.18
  this.bus.gain.value=.53;this.bus.connect(limiter);limiter.connect(ctx.destination)
  this.noise=ctx.createBuffer(1,ctx.sampleRate*.55,ctx.sampleRate)
  const signal=this.noise.getChannelData(0)
  for(let i=0;i<signal.length;i++)signal[i]=2*Math.random()-1
  for(let j=0;j<5;j++){
   fetch(new URL('art/shot'+j+'.wav',import.meta.url)).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(s=>this.samples[j]=s).catch(()=>{})
  }
  this.lastStride=0;this.nextBeat=0;this.beat=0
 }
 enable(on){
  this.enabled=!!on
  if(!this.bus)return
  this.bus.gain.setTargetAtTime(on?.54:0,this.ctx.currentTime,.028)
 }
 cue(frequency,end,duration,volume,kind='sine',delay=0,pan=0){
  if(!this.ctx||!this.enabled)return
  const c=this.ctx,time=c.currentTime+delay
  const v=c.createGain(),hiss=kind==='noise',src=hiss?c.createBufferSource():c.createOscillator()
  let o=src
  if(hiss){
   src.buffer=this.noise
   const filter=c.createBiquadFilter()
   filter.type='bandpass';filter.Q.value=.71;src.connect(filter);o=filter
  }else src.type=kind
  o.frequency.setValueAtTime(frequency,time)
  o.frequency.exponentialRampToValueAtTime(end,time+duration)
  v.gain.setValueAtTime(0,time);v.gain.linearRampToValueAtTime(volume,time+.004)
  v.gain.exponentialRampToValueAtTime(.0001,time+duration)
  o.connect(v);this.output(v,pan);src.start(time);src.stop(time+duration+.012)
 }
 output(node,pan=0){
  if(!pan||!this.ctx.createStereoPanner){node.connect(this.bus);return}
  const p=this.ctx.createStereoPanner();p.pan.value=pan;node.connect(p);p.connect(this.bus)
 }
 shot(i,vol=1,pan=0){
  if(!this.ctx||!this.enabled)return
  const s=this.samples[i]
  if(s){
   const v=this.ctx.createGain(),src=this.ctx.createBufferSource()
   src.buffer=s;src.playbackRate.value=.96+Math.random()*.08
   v.gain.value=vol*.97
   src.connect(v);this.output(v,pan);src.start()
  }else this.cue(3500,450,.13,vol*.65,'noise',0,pan)
  this.cue([160,116,125,200,173][i],39,.16,.32*vol,'sine',0,pan)
  if(i!==4)this.cue(5800,700,.054,vol*.23,'noise',.023,pan)
  if(i===1||i===2){
   this.cue(1700,470,.156,.22,'noise',.21)
   this.cue(780,3800,.13,.29,'noise',.38)
   this.cue(650,365,.052,.079,'triangle',.39)
  }
 }
 event(e,m){
  if(!this.enabled)return
  switch(e.type){
   case 'beam':if(e.first)this.shot(e.weapon);break
   case 'shot':this.shot(4,clamp(4/(range(m.player,e.a)+3),.09,.57),Math.sin(angle(m.player,e.a)-m.player.yaw)*.84);break
   case 'hit':this.cue(1460,540,.064,.155,'triangle');this.cue(3080,400,.092,.21,'noise');break
   case 'kill':
    if(e.source===m.player){
     this.cue(712,1050,.15,.12,'triangle')
     this.cue(1432,1760,.15,.098,'sine',.055)
    }
    break
   case 'swap':case 'reload':case 'loaded':
    this.cue(1590,470,.154,.25,'noise')
    this.cue(300,140,.086,.152,'triangle',.038)
    this.cue(880,2900,.105,.32,'noise',.09)
    if(e.type==='reload')this.cue(530,2300,.243,.21,'noise',.36)
    break
   case 'hurt':this.cue(131,45,.32,.37,'triangle');this.cue(5000,310,.19,.26,'noise');break
   case 'pickup':case 'heal':case 'respawn':
    this.cue(528,818,.21,.14);this.cue(981,1070,.215,.088,'sine',.09);break
   case 'wave':case 'flag':case 'break':this.cue(374,660,.29,.16,'triangle');break
   case 'end':{
    const tune=e.result==='won'?[220,330,440,554,659]:[293,261,220,164]
    tune.forEach((f,j)=>this.cue(f,f*.998,.62,.22,'triangle',j*.115))
    break
   }
  }
 }
 step(m){
  if(!this.enabled||!this.ctx)return
  if(m.t<this.since){this.nextBeat=0;this.lastStride=0}
  this.since=m.t
  if(!m.player.y&&m.walk-this.lastStride>3.16){
   this.lastStride=m.walk
   this.cue(119,52,.136,.11,'sine')
   this.cue(1270,286,.127,.165,'noise',.019)
  }
  if(this.nextBeat>m.t||m.result)return
  this.nextBeat=m.t+.263
  const n=this.beat++%32,low=m.player.hp<32&&m.active
  if(n%2===0)this.cue(low?110:79,38,.196,low?.17:.073,'sine')
  if(low&&n%2===1)this.cue(88,42,.151,.125,'sine')
  if(n%4===2)this.cue(4160,1270,.137,.05,'noise')
  if(n%4===0){
   const f=[55,55,65.4,65.4,49,49,41.2,49][n/4]
   this.cue(f,f,.78,.047,'triangle')
   this.cue(f*2,f*2,.43,.025)
  }
 }
}
