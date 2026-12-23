import {T,Batch} from '../models.js?v=5'
import {random} from './grounds.js?v=1'
import {asset} from './art.js?v=1'

const {PI,sin,cos}=Math

// Sky sphere and a stylised three-dimensional Pudong skyline across the water.
export function skyline(parent,k){
 const city=new T.Group()
 parent.add(city)
 const night=k===2
 const sky=new T.Mesh(new T.SphereGeometry(650,40,24),new T.ShaderMaterial({
  uniforms:{clouds:{value:asset('sky.webp')},dusk:{value:k===2?1:k===1?.63:0}},
  side:T.BackSide,depthWrite:false,
  vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader:`
   uniform sampler2D clouds;
   uniform float dusk;
   varying vec3 p;
   void main(){
    vec3 v=normalize(p-cameraPosition);
    float h=max(0.,v.y),t=atan(v.x,-v.z)/6.2831853+.13;
    vec3 tex=texture2D(clouds,vec2(t,.5+asin(h)/3.14159)).rgb;
    float detail=clamp(tex.r*.75+tex.b*.25,.04,1.);
    vec3 light=normalize(vec3(-.34,.23,-1.));
    float s=length(v-light);
    vec3 sunset=mix(vec3(1.3,.595,.25),vec3(.29,.42,.715),smoothstep(.015,.37,h));
    sunset=mix(sunset,vec3(.015,.065,.21),smoothstep(.22,.86,h));
    sunset*=.64+detail*.74;
    sunset+=vec3(1.,.522,.185)*pow(max(0.,1.-s),6.)+vec3(1.,.94,.52)*(1.-smoothstep(.04,.043,s));
    vec3 midnight=mix(vec3(.145,.105,.26),vec3(.009,.025,.105),smoothstep(.01,.36,h));
    midnight*=.55+detail*.69;
    float moon=length(v-normalize(vec3(.32,.36,-1.)));
    midnight+=vec3(.37,.64,.92)*(.5*exp(-7.*moon)+(1.-smoothstep(.031,.032,moon)));
    gl_FragColor=vec4(mix(sunset,midnight,dusk),1.);
    #include <colorspace_fragment>
   }`
 }))
 sky.renderOrder=-2;city.add(sky)
 const r=random(6129),b=new Batch(),glass=new Batch(),lit=new Batch()
 const base=night?-16:-1
 const palettes=[0x394e6a,0x314158,0x364b6b,0x716577,0x4c5267,0x354559]
 for(let j=0;j<208;j++){
  const a=(j+r())/208*PI*2,d=125+r()*123,x=sin(a)*d,z=-cos(a)*d,w=4.7+r()*10
  let h=11+r()**2*48
  if(Math.abs(a)<.36||a>PI*2-.36)h*=.47
  if(night)h+=12
  const col=palettes[j%palettes.length]
  const row=[[x-w*.5,z-w*.5],[x-w*.5,z+w*.5],[x+w*.5,z+w*.5],[x+w*.5,z-w*.5]]
  for(let i=0;i<4;i++){
   const [x0,z0]=row[i],[x1,z1]=row[(i+1)%4]
   glass.quad([x0,base,z0],[x1,base,z1],[x1,h,z1],[x0,h,z0],col,.39,Math.ceil(w/.88),Math.round(h/1.32),1)
  }
  b.box(x,h,z,w,.54,w,col)
  if(j%2===1)lit.box(x,h-.6,z,w+.13,.29,w+.13,j%3?0xffab62:0x53d7ff)
  if(j%3===0){
   b.pole(x,h,z,.25,4.3,col,5)
   lit.ball(x,h+4.4,z,.32,0xff314f,6)
  }
 }
 const wall=new T.ShaderMaterial({
  vertexColors:true,
  uniforms:{sunset:{value:night?1:.45}},side:T.DoubleSide,
  vertexShader:`varying vec2 tc;varying vec3 col;
   void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);tc=uv;col=color;}`,
  fragmentShader:`varying vec2 tc;varying vec3 col;uniform float sunset;
   void main(){
    vec2 win=abs(fract(tc)-.5);
    float glow=step(.645,fract(sin(dot(floor(tc),vec2(74.86,91.12)))*3932.5));
    float on=glow*step(win.x,.354)*step(win.y,.345);
    vec3 color=col*(1.-.58*sunset)+mix(vec3(1.,.57,.22),vec3(.17,.57,.91),step(.66,fract(tc.y*.089)))*on*sunset;
    gl_FragColor=vec4(color,1.);
    #include <colorspace_fragment>
   }`})
 glass.mesh(city,wall)
 // Pearl tower, the observation bridge, the setback tower and the twisting tower.
 const x=-23,z=-130,stone=0xaeb8cc
 b.pole(x,base,z,1.45,57-base,stone,20,.74)
 for(let j=0;j<3;j++){
  const a=j*2*PI/3
  b.pole(x+sin(a)*1.57,base,z+cos(a)*1.57,.68,44-base,0xffb092,10,.62)
  for(let i=0;i<22;i++)b.pole(x+sin(a)*(9-i*.32),i*.618,z+cos(a)*(9-i*.32),1.04,.77,stone,9)
 }
 for(const [h,radius] of [[15,7.1],[40,5.1],[51,2.18]]){
  b.ball(x,h,z,radius,0xc43357,26)
  for(let i=-2;i<=2;i++)lit.pole(x,h+i*radius*.225,z,radius*Math.sqrt(1-(i*.225)**2)+.14,.24,i%2?0xff7699:0xfbe3cc,32)
 }
 for(let i=0;i<5;i++)b.ball(x,23+i*2.49,z,2.09,0xb54f71,12,.54)
 b.pole(x,49,z,.48,18,stone,12,.08)
 for(let i=0;i<7;i++)lit.pole(x,53.5+i*1.8,z,.51-.04*i,.62,0xff406b,12)
 lit.ball(x,67,z,.32,0xffcacd)
 const tall=0x546783
 b.box(16,30,-153,10,63,10,tall)
 for(const s of [-1,1])b.box(16+s*4.23,66,-153,1.49,10,10,tall)
 b.box(16,71,-153,10,1.55,10,tall)
 for(let i=0;i<52;i++)lit.box(16,1.18*i,-153,10.12,.092,10.12,i%6?0x90b9ff:0xebd199)
 for(let i=0;i<36;i++){
  const r=6.14-i*.112
  b.pole(4,i*1.5,-127,r,1.5,0x94a3b4,8)
  lit.pole(4,i*1.5,-127,r+.052,.19,0xffbb70,8)
 }
 b.pole(4,54,-127,.52,7,stone)
 for(let j=0;j<85;j++){
  const r=10-j*.037,a=j*.023
  const p=(n,f)=>{const q=n*PI/12+a,R=r*(1+.14*cos(n*PI/4));return [32+sin(q)*(R+f),-169+cos(q)*(R+f)]}
  for(let n=0;n<24;n+=8){
   const [q,w]=p(n,.21)
   lit.box(q,j,w,.21,1.35,.21,0x7eeaff)
  }
 }
 // Added separately so the twisted tower can shade its own side panels.
 const twist=new Batch()
 for(let i=0;i<84;i++){
  const r=10-i*.037,a=i*.023
  for(let n=0;n<24;n++){
   const p=(n,v)=>{const q=n*PI/12+a+v*.023,R=(r-v*.037)*(1+.14*cos(n*PI/4));return [32+sin(q)*R,i+v,-169+cos(q)*R]}
   twist.quad(p(n,0),p(n+1,0),p(n+1,1),p(n,1),0x638ab9,.49+.27*cos(n*.58),2,1)
  }
 }
 twist.mesh(city,wall)
 const towers=b.mesh(city,new T.MeshPhongMaterial({vertexColors:true,side:T.DoubleSide,specular:0x897f76,shininess:15,fog:false}))
 towers.castShadow=towers.receiveShadow=false
 lit.mesh(city,new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,fog:false}))
 return city
}
