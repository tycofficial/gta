import * as T from './three.js?v=5'
export const night={value:0},head={value:new T.Vector3()},forward={value:new T.Vector3()}
export const mirror={value:null},reflectionMatrix={value:new T.Matrix4()},reflectance={value:1}
const pos=`varying vec3 wp;
uniform float night;
`
function surface(sh){
 sh.uniforms.night=night
 sh.vertexShader='varying vec3 wp;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n wp=(modelMatrix*vec4(position,1.)).xyz;')
 sh.fragmentShader=pos+sh.fragmentShader
}
export function glazing(sh){
 surface(sh)
 sh.vertexShader='attribute float styleId; varying vec3 pane;\n'+sh.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n pane=vec3(uv,styleId);')
 sh.fragmentShader='varying vec3 pane;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec2 id=floor(pane.xy), p=abs(fract(pane.xy)-.5);
 float variation=fract(sin(dot(id,vec2(31.83,17.11)))*2937.1);
 float distanceFade=1.-smoothstep(45.,165.,distance(cameraPosition,wp));
 float metal=step(.5,pane.z)*(1.-step(1.5,pane.z));
 float heritage=step(1.5,pane.z);
 vec2 size=mix(vec2(.365,.331),vec2(.48,.461),metal)-vec2(.08,.007)*heritage;
 vec2 line=smoothstep(size-.011,size,p);
 float windowArea=(1.-line.x)*(1.-line.y);
 float frame=max(1.-smoothstep(.011,.019,p.x),1.-smoothstep(.01,.019,abs(fract(pane.y)-.74)));
 vec3 normalWall=normalize(cross(dFdx(wp),dFdy(wp)));
 vec3 viewDir=normalize(wp-cameraPosition);
 vec3 ray=reflect(viewDir,normalWall);
 float fres=pow(1.-abs(dot(viewDir,normalWall)),2.);
 float horizon=1.-smoothstep(.0,.45,abs(ray.y));
 float sun=pow(clamp(dot(ray,normalize(vec3(.48,.115,-.96))),0.,1.),12.);
 vec3 tinted=mix(vec3(.036,.075,.134),vec3(.22,.33,.45),metal*.58+variation*.36);
 float shade=smoothstep(.0,.12,fract(pane.y));
 float inset=smoothstep(.0,.05,min(size.x-p.x,size.y-p.y));
 float ledge=smoothstep(.925,.98,fract(pane.y));
 vec3 stone=diffuseColor.rgb*(.56+.36*shade+.23*ledge);
 vec3 glass=tinted*(1.-frame*.68)*(.27+inset*.73);
 // Reduce shimmering in distant windows, shade the base next to the pavement.
 float detail=1.-smoothstep(.2,.68,max(fwidth(pane.x),fwidth(pane.y)));
 vec3 wallMix=mix(stone,glass,windowArea);
 diffuseColor.rgb=mix(mix(stone,glass,.46),wallMix,detail)*(.72+.28*smoothstep(0.,5.,wp.y));
 diffuseColor.rgb*=1.-.09*distanceFade*step(.94,fract(pane.y*9.))*(1.-windowArea);

 float lit=step(.79-.18*night,variation)*(1.-step(.97,variation));
 float blinds=mix(.68,1.,smoothstep(.39,.46,fract(pane.y*15.)));
 vec3 inside=mix(vec3(.96,.46,.146),vec3(.58,.78,1.),step(.91,variation));
 vec3 env=mix(vec3(.088,.15,.24),vec3(.82,.31,.135),sun+.12*horizon);
 totalEmissiveRadiance+=mix(.17,windowArea*inset,detail)*(1.-frame*.86)*
 (inside*mix(.27,lit*blinds,detail)*(.37+night*.81)+env*(.13+fres*.48+metal*.28)*(1.-night*.78));
 `)
}
export function wetRoad(sh){
 surface(sh)
 Object.assign(sh.uniforms,{head,forward,mirror,reflectionMatrix,reflectance})
 sh.fragmentShader=`uniform vec3 head,forward;
 uniform sampler2D mirror;
 uniform mat4 reflectionMatrix;
 uniform float reflectance;
 float grain2(vec2 p){
 vec3 a=fract(vec3(p.xyx)*vec3(.1031,.0973,.0921));
 a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);
 }
 `+sh.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 eye=wp-cameraPosition;
 vec2 delta=wp.xz-head.xz;
 float u=dot(delta,forward.xz);
 float side=abs(dot(delta,vec2(forward.z,-forward.x)));
 float grain=grain2(floor(wp.xz*41.));
 float g2=grain2(floor(wp.xz*9.));
 float film=.45+.21*sin(wp.x*2.3+sin(wp.z*1.8))+.14*sin(wp.z*1.45+wp.x*.8)+g2*.18;
 float wet=.12+.61*smoothstep(.36,.85,film);
 vec4 q=reflectionMatrix*vec4(wp,1.);
 vec2 uv=q.xy/q.w*.5+.5;
 float edge=smoothstep(0.,.09,min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y)))*step(.01,q.w);
 vec2 jitter=vec2(grain-.5,g2-.5)*vec2(.006,.037)*(1.1-wet*.67);
 vec3 sky=texture2D(mirror,clamp(uv+jitter,.002,.998)).rgb;
 float facing=abs(normalize(eye).y);
 float f=.115+.51*pow(1.-min(1.,facing),5.);
 outgoingLight*=.82+.41*grain;
 float v=edge*reflectance*f*(.35+wet*.85);
 outgoingLight=mix(outgoingLight,sky,clamp(v,.0,.53));
 float h=1.-smoothstep(.05,1.,abs(side-.69)/(.33+abs(u)*.14));
 outgoingLight+=vec3(.36,.028,.006)*h*smoothstep(-6.,-2.35,u)*step(u,-1.9)*(.5+wet);
 outgoingLight+=vec3(.18,.21,.23)*h*(1.-smoothstep(4.,18.,u))*smoothstep(1.,4.,u)*(.32+night)*(.46+wet);
 #include <opaque_fragment>`)
}
export function lacquer(sh){
 surface(sh)
 sh.fragmentShader=sh.fragmentShader.replace('#include <opaque_fragment>',`
 vec3 N=normalize(cross(dFdx(wp),dFdy(wp)));
 vec3 eye=normalize(wp-cameraPosition);
 vec3 reflection=reflect(eye,N);
 float f=1.-abs(dot(eye,N));
 float h=reflection.y;
 float sun=pow(max(dot(reflection,normalize(vec3(.48,.115,-.96))),0.),12.);
 vec3 horizon=mix(vec3(.022,.028,.047),mix(vec3(.96,.44,.26),vec3(.115,.194,.36),smoothstep(.01,.68,h)),smoothstep(-.21,.01,h));
 float gloss=smoothstep(.002,.01,diffuseColor.b);
 outgoingLight=mix(outgoingLight,horizon*(1.-night*.72),min(.68,.08+f*f*.66)*gloss);
 outgoingLight+=sun*vec3(.74,.31,.084)*gloss*(1.-night*.69);
 if(diffuseColor.r>.68&&diffuseColor.g<.22)outgoingLight+=vec3(.85,.065,.015);
 #include <opaque_fragment>`)
}
