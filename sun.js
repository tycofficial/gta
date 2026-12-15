import * as T from './three.js?v=5'
import {night,mirror,reflectionMatrix,reflectance} from './light.js?v=5'
export class Sun{
 constructor(scene){
 const sun=this.sun=new T.DirectionalLight(0xffc38a,4.1)
 const hemi=this.hemi=new T.HemisphereLight(0xbbd3ff,0xe8af98,1.75)
 this.scene=scene
 sun.castShadow=true
 sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-49,right:49,bottom:-49,top:49,near:1,far:480})
 sun.shadow.camera.updateProjectionMatrix()
 sun.shadow.bias=-.00023
 sun.shadow.normalBias=.054
 sun.shadow.radius=2
 scene.add(sun,hemi,sun.target)
 this.target=new T.WebGLRenderTarget(8,8,{depthBuffer:true})
 mirror.value=this.target.texture
 this.reflCam=new T.PerspectiveCamera()
 this.dir=new T.Vector3()
 this.lastReflection=-1;this.lastShadow=-1
 this.setNight(0)
 }
 setNight(n){
 night.value=n
 this.sun.color.set(n?0x99bdff:0xffc58f)
 this.sun.intensity=n?1.32:4.65
 this.hemi.color.set(n?0x9fbaff:0xb5caff)
 this.hemi.groundColor.set(n?0x88698a:0xe3b5b9)
 this.hemi.intensity=n?.98:1.74
 this.lastReflection=-1
 }
 render(renderer,cam,subject,now,level){
 const {sun,target,reflCam:m,dir}=this
 cam.layers.enable(1)
 const d=cam.getWorldDirection(dir)
 const ts=renderer.shadowMap
 ts.enabled=true;ts.type=T.PCFSoftShadowMap;ts.autoUpdate=false
 const changed=Math.hypot(sun.target.position.x-subject.x,sun.target.position.z-subject.z)>24
 const redraw=changed||now-this.lastShadow>(level===2?0:level===1?.035:.082)
 if(redraw){
 const x=Math.round((subject.x+d.x*10)*4)*.25,z=Math.round((subject.z+d.z*10)*4)*.25
 sun.position.set(x+106,98,z-203);sun.target.position.set(x,0,z)
 ts.needsUpdate=true;this.lastShadow=now
 }
 const side=Math.round([240,420,650][level]/Math.max(cam.aspect,1))
 const w=Math.round(side*cam.aspect)
 reflectance.value=level===0?.64:1
 if(changed||target.width!==w||target.height!==side||now-this.lastReflection>[.19,.073,.033][level]||this.lastReflection<0){
 target.setSize(w,side)
 m.position.copy(cam.position);m.position.y=.11-cam.position.y
 m.fov=cam.fov;m.aspect=cam.aspect;m.near=.18;m.far=3500;m.up.set(0,-1,0)
 m.lookAt(m.position.x+d.x,m.position.y-d.y,m.position.z+d.z)
 m.updateProjectionMatrix();m.updateMatrixWorld()
 reflectionMatrix.value.multiplyMatrices(m.projectionMatrix,m.matrixWorldInverse)
 renderer.setRenderTarget(target);renderer.render(this.scene,m);renderer.setRenderTarget(null)
 this.lastReflection=now
 }
 renderer.render(this.scene,cam)
 }
}
