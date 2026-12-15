import {T} from './models.js'
export const night={value:0},head={value:new T.Vector3()},forward={value:new T.Vector3()}
export function glazing(sh){
 sh.uniforms.night=night
 sh.fragmentShader='uniform float night;\n'+sh.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float lightness=smoothstep(.31,.68,sampledDiffuseColor.r);
 diffuseColor.rgb=mix(diffuseColor.rgb,mix(diffuseColor.rgb*vec3(.19,.23,.42),sampledDiffuseColor.rgb*vec3(1.,.75,.62),lightness),night);`)
}
export function wetRoad(sh){
 Object.assign(sh.uniforms,{night,head,forward})
 sh.vertexShader='varying vec3 worldPos;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n worldPos = position;')
 sh.fragmentShader='varying vec3 worldPos;uniform vec3 head, forward;uniform float night;\n'+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
 vec3 eye=worldPos-cameraPosition;
 vec2 offset=worldPos.xz-head.xz;
 float u=dot(offset,forward.xz);
 float side=abs(dot(offset,vec2(forward.z,-forward.x)));
 float grain=fract(52.982*fract(dot(floor(worldPos.xz*19.),vec2(.06711056,.00583715))));
 float reflection=pow(max(0.,dot(normalize(eye.xz),vec2(.447,-.894))),10.);
 float moist=grain*.42+.58;
 diffuseColor.rgb*=.62+.5*grain;
 diffuseColor.rgb*=mix(1.,.34,night);
 diffuseColor.rgb+=mix(vec3(.28,.082,.025),vec3(.023,.058,.15),night)*reflection*.42*moist;
 float h=1.-smoothstep(.05,1.,abs(side-.72)/(.41+abs(u)*.14));
 diffuseColor.rgb+=vec3(.36,.035,.01)*h*smoothstep(-6.,-2.35,u)*step(u,-1.9)*moist;
 diffuseColor.rgb+=vec3(.16,.21,.23)*h*(1.-smoothstep(4.,18.,u))*smoothstep(1.,4.,u)*(.32+night)*moist;`)
}
