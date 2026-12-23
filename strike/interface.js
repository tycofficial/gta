import {arms} from './sim.js?v=1'
import {sectors} from './grounds.js?v=1'

const icons={
 exit:'<path d="M20 12H4m7-7-7 7 7 7"/>',
 play:'<path d="M4 12h16m-6-6 6 6-6 6"/>',
 solo:'<circle cx="12" cy="12" r="7.5"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/><circle cx="12" cy="12" r="1"/>',
 squad:'<path d="M5 22V3h14l-3 5 3 5H5M2 21h7"/>',
 fire:'<path d="m6 17 8-10q2-2 7-3-1 5-3 7L10 21ZM4 15l8-10M2 19l5 4"/>',
 aim:'<circle cx="12" cy="12" r="8"/><path d="M1 12h7m8 0h7M12 1v7m0 8v7"/><circle cx="12" cy="12" r="1"/>',
 focus:'<path d="M3 9V3h6M3 15v6h6M21 9V3h-6m6 12v6h-6"/><path d="m12 7 5 5-5 5-5-5z"/>',
 heal:'<path d="M8.8 3h6.4v5.8H21v6.4h-5.8V21H8.8v-5.8H3V8.8h5.8Z" fill="currentColor"/>',
 jump:'<path d="M5 10l7-7 7 7m-7-7v14M5 20h14"/>',
 duck:'<circle cx="14" cy="5" r="2"/><path d="m12 9-5 5 8 .5-1 5M6 15l5 4H4m8-9 4 2 5-3"/>',
 reload:'<path d="M20 8a9 9 0 1 0 0 8M20 3v6h-6M10 9h3v7h-3z"/>',
 swap:'<path d="M3 7h17l-4-4m5 14H4l4 4"/>',
 pause:'<rect x="6" y="5" width="3" height="14" fill="currentColor"/><rect x="15" y="5" width="3" height="14" fill="currentColor"/>',
 audio:'<path d="M2 9h4l6-5v16l-6-5H2zM16 8q4 4 0 8m3-11q7 7 0 14"/>',
 full:'<path d="M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6"/>',
 settings:'<path d="M3 6h5m5 0h8M3 12h11m5 0h2M3 18h3m5 0h10"/><circle cx="10" cy="6" r="2"/><circle cx="16" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>',
 badge:'<path d="M3 4 12 2l9 2v9l-9 9-9-9Z"/><path d="m6 8 6 4 6-4m-9 6 3 2 3-2"/>',
 plus:'<path d="M12 4v16M4 12h16"/>',
 clock:'<circle cx="12" cy="12" r="9"/><path d="M12 6v6l5 3"/>'
}
export const svg=name=>'<svg viewBox="0 0 24 24" aria-hidden="true">'+icons[name]+'</svg>'
const path=[
 'M3 12h4l2-2h4V9h4v1h29V8h4v2h4v1h6v-.7h3V13h-9v1H35v3h-3l1 4-5 .6-1-6h-5l-1 5h-4l1-6H9L3 18z',
 'M1 15l16-4h13V9h33v2H31v1h23v2H34v-1h-5v2h-7l-1 1h-4l-1-2L2 20H1z',
 'M1 12h11l2-2h7V8h-4V5h19v4H25v1h24v1h13v-.5h2V13H46l-4 7-1-.6 2-6H30v5h-6v-5h-4l-2 6h-4l1-6H8l-7 4z',
 'M12 6h30V5h2v1h2v2h11v2H46v2H30v3h-6l-2 6h-9l3-10h-4z'
]
export const glyph=j=>'<svg class="weaponGlyph" viewBox="0 0 66 25" aria-hidden="true"><path d="'+path[j]+'"/></svg>'
export const el=id=>document.getElementById(id)
export function text(id,value){
 const e=el(id)
 if(e.textContent!==String(value))e.textContent=String(value)
}
export function visible(id,value){el(id).hidden=!value}
export function mount(){
 const section=document.createElement('section')
 section.id='strike';section.hidden=true
 section.innerHTML=`
 <div id="strikeHUD" hidden>
  <canvas id="visor"></canvas>
  <div id="unitFeed"></div>
  <div id="strikeTop">
   <div id="tally"><small id="waveInfo"></small><div id="scoreLine"></div><div id="barLine"><i></i></div></div>
   <div id="flags"><b id="friendly"></b><div id="orders"></div><b id="enemy"></b></div>
   <div id="capture" hidden></div>
  </div>
  <div id="strikeNotes" aria-live="polite"></div>
  <div id="victim" hidden></div>
  <div id="disabler" hidden></div>
  <div id="healthRow"><div class="lifeStat"><b>✚</b><strong id="life"></strong><span id="shield"></span></div><div id="lifeMeter"><i></i></div><div id="armorMeter"><i></i></div></div>
  <div id="gearRow"><button id="stSwap" aria-label="更换武器"><span id="armIcon"></span><div><strong id="magValue"></strong><small id="armLabel"></small></div><i></i></button></div>
  <div id="reloadProgress" hidden><span></span><i></i></div>
  <div id="stStick"><i></i></div>
  <div id="pad"></div>
  <div id="keysTip"></div>
  <div id="deployTip" hidden></div>
 </div>
 <div id="strikeLobby" hidden>
  <div class="armoryGlow"></div>
  <div class="combatName"><span>沪上夜行</span><i></i>NIGHTSHIFT &nbsp; / &nbsp; 07</div>
  <button id="stExit" class="stIcon" aria-label="返回"></button>
  <div class="dispatch">
   <small id="briefCode"></small>
   <h2>夜枭<span>行动</span></h2>
   <div id="forms"><button id="asSolo">单人清剿</button><button id="asTeam">小队夺点</button></div>
   <p id="battleRule"></p>
   <div id="areas"></div>
   <div id="bestMark"></div>
  </div>
  <div id="showGun" aria-label="拖动查看枪械模型">
   <div class="pinShape"></div>
   <div class="armoryLabel"><strong id="armTitle"></strong><span id="descGun"></span></div>
   <p id="materialLoad">正在准备装备</p>
  </div>
  <div id="chooseGear"></div>
  <div id="lobbyFoot">
   <button id="stDifficulty">标准</button>
   <button id="stAssist"></button>
   <button id="deploy" disabled><span>开始行动</span></button>
  </div>
 </div>
 <div id="strikeTools"><button id="stPause" aria-label="暂停"></button><button id="stAudio" aria-label="声音"></button><button id="stFull" aria-label="全屏"></button></div>
 <div id="strikeWait" hidden>
  <small id="missionNo"></small>
  <h2 id="areaName"></h2><p id="areaLine"></p>
  <div id="deployment"><i></i></div><small id="loadingText"></small>
  <button id="stAbort">返回选装</button>
 </div>
 <div id="strikeModal" hidden>
  <div id="operation">
   <small id="opLabel"></small>
   <h2 id="opTitle"></h2>
   <p id="opDesc"></p>
   <div id="opStats"></div>
   <div id="opSettings">
    <button id="changeAssist"></button><button id="stQuality"></button>
    <label for="sens">灵敏度 <input type="range" id="sens" min="45" max="175" step="5"><b id="sensLabel"></b></label>
   </div>
   <div id="opButtons">
    <button id="stGo" class="goButton"></button><button id="stRetry">重新挑战</button>
    <button id="stBack">选择装备</button><button id="stLeave">主菜单</button>
   </div>
  </div>
 </div>
 `
 document.body.append(section)
 for(const [id,i] of [['stExit','exit'],['stPause','pause'],['stAudio','audio'],['stFull','full']])el(id).innerHTML=svg(i)
 for(const [id,i] of [['asSolo','solo'],['asTeam','squad']])el(id).insertAdjacentHTML('afterbegin',svg(i))
 el('deploy').insertAdjacentHTML('beforeend',svg('play'))
 el('stSwap').querySelector('i').innerHTML=svg('swap')
 el('areas').innerHTML=sectors.map((a,j)=>'<button data-map="'+j+'"><i>0'+(j+1)+'</i><strong>'+a.name+'</strong><small>'+a.time+'</small></button>').join('')
 el('chooseGear').innerHTML=arms.slice(0,3).map((a,j)=>'<button data-primary="'+j+'">'+glyph(j)+'<span>'+a.type+'</span><small>'+a.mag+' 发</small></button>').join('')
 el('orders').innerHTML=['A','B','C'].map((a,i)=>'<button data-flag="'+i+'" aria-label="集结或重生在 '+a+' 点">'+a+'</button>').join('')
 el('pad').innerHTML=[['fire','开火'],['aim','开镜'],['heal','治疗'],['jump','跳跃'],['reload','换弹'],['duck','蹲伏'],['focus','转向目标']].map(([i,t])=>'<button id="pad'+i+'" data-act="'+i+'" aria-label="'+t+'">'+svg(i)+'<span>'+t+'</span></button>').join('')
}
