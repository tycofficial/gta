import {T,Batch,person,label} from './models.js?v=5'
import {frontage} from './streets.js?v=5'

// Keep each photograph with the specific building it depicts.
export const interiors={
 bakery:[['pastry','月饼销售区']],
 bank:[['bankHall','门厅与石柱'],['bankDome','八角穹顶']],
 club:[['clubHall','大堂'],['clubCeiling','玻璃天窗']],
 customs:[['customsRoof','大厅航船镶嵌画']],
 peace:[['peaceHall','大厅拱窗和挂钟']]
}
const loader=new T.TextureLoader()
function panel(s,id,x,y,z,w,h,angle=0,opacity=1){
 const m=new T.MeshBasicMaterial({transparent:opacity<1,opacity,depthWrite:opacity===1,side:T.DoubleSide})
 const f=new T.Mesh(new T.PlaneGeometry(w,h),m)
 f.position.set(x,y,z)
 f.rotation.set(angle,Math.PI,0)
 f.visible=false
 const tex=loader.load('streets/'+id+'.webp',()=>{
 if(m.userData.retired){tex.dispose();return}
 tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;f.visible=true
 })
 m.map=tex;m.userData.room=true;s.add(f)
}
function community(o){
 const s=new T.Scene(),b=new Batch(),school=o.school
 const wood=0xa56d44,white=0xedeee2,blue=school?0x407d75:0x2261a1
 s.background=new T.Color(white)
 for(let i=-5;i<5;i++)for(let j=-8;j<6;j++)b.box(i+.5,-.102,j+.5,.995,.2,.995,(i+j)%2?0xc6c7b9:0xdbd6be)
 b.box(0,4.81,-1,10,.1,14,white);b.box(0,2.48,6,10,5,.15,white)
 for(const sign of [-1,1]){
 b.box(sign*5,2.48,-1,.14,5,14,white)
 b.box(sign*4.91,.63,-1,.05,1.26,14,blue)
 for(let i=-1;i<=1;i++){
 b.box(sign*4.89,2.63,i*3.8,.09,2.65,3.36,0x725e50)
 for(let t of [-1,1])for(let j of [-1,1])b.box(sign*4.83,2.63+t*.625,i*3.8+j*.8,.08,1.17,1.51,0xc3e7ed)
 b.box(sign*2.2,4.54,i*4,2.7,.11,.47,0xfff9d1)
 }
 if(school)for(let j=0;j<4;j++)for(let n=0;n<2;n++){
 const z=j*1.49-3.23,x=sign*(2.54+n*1.37)
 b.box(x,.84,z,1.17,.09,.69,wood);b.box(x,.48,z-.73,.66,.07,.48,wood)
 b.box(x,.86,z-.93,.62,.38,.07,wood)
 for(let q of [-1,1]){
 b.box(x+.45*q,.42,z,.064,.81,.5,0x596462)
 b.box(x+.24*q,.26,z-.73,.055,.46,.35,0x555e62)
 }
 if(n===1||j===1)b.box(x+.07,.91,z,.33,.048,.42,j%2?0x86aba1:0xdde6da)
 }
 else for(let j=-2;j<=1;j++)b.box(sign*3.4,.57,j*1.48,1.68,1.14,1.21,blue)
 }
 b.box(0,2.16,5.83,7.85,2.33,.11,school?0x1b4b42:blue)
 b.box(0,1.01,5.74,7.96,.11,.31,wood)
 b.box(0,.56,3.09,school?2.6:7,1.1,.82,wood)
 b.box(0,1.12,3.09,school?2.81:7.3,.1,.96,0xdac291)
 b.box(.65,1.22,3.04,.52,.1,.34,0x3b525b)
 b.mesh(s)
 const sign=label(school?'校园开放日   ·   城市的声音':o.name,'#fffae6',school?'#19463c':'#185395')
 sign.rotation.y=Math.PI;sign.position.set(0,2.37,5.74);sign.scale.x=1.54;s.add(sign)
 const person1=person(9);person1.position.set(0,0,4.13);person1.rotation.y=Math.PI;s.add(person1)
 s.add(new T.HemisphereLight(0xfff4e9,0xffdbb8,2.36))
 const lamp=new T.PointLight(0xfff7e0,65,14,1.87);lamp.position.set(0,4.1,1);s.add(lamp)
 return {s,person1,sign}
}
export function hall(o){
 if(o.school||o.civic)return community(o)
 const id=frontage(o)?.[1],photos=interiors[id]
 if(!photos)return
 const s=new T.Scene(),b=new Batch(),gold=0xb68c51,coal=0x3f322b,ivory=0xe1d0b5
 const wall=id==='peace'?0x83533c:id==='customs'?0xb3a391:0xddc4a6
 const H=id==='bank'?8.35:6.6
 s.background=new T.Color(wall)
 b.box(0,H+.13,0,11,.2,17,ivory)
 b.box(0,H/2,6.24,11,H,.24,wall)
 const [photo]=photos[0],roof=photos[1]?.[0]
 if(roof||id==='customs'){
 const texture=roof||photo
 panel(s,texture,0,H-.04,.2,10.2,12.4,Math.PI/2)
 panel(s,texture,0,.012,.2,10.2,12.4,-Math.PI/2,.105)
 }
 const W=id==='bank'?5.94:9.98
 if(id==='customs'){
 // Keep the photographed mosaic overhead. Frame a recessed entry below it.
 for(const x of [-2.4,0,2.4]){
 b.box(x,1.9,5.99,2.12,3.8,.17,coal)
 for(const sign of [-1,1]){
 b.box(x+.504*sign,1.88,5.86,.936,3.62,.14,0x504533)
 b.box(x+.504*sign,2.45,5.77,.768,2.11,.08,0x708081)
 b.box(x+.16*sign,1.43,5.63,.045,.6,.09,gold)
 }
 b.box(x,3.98,5.91,2.3,.21,.49,ivory)
 }
 b.box(0,4.51,5.78,9,.42,.37,ivory)
 b.box(0,4.36,5.53,9,.1,.08,gold)
 }else panel(s,photo,0,H*.5,6.04,W,H-.08)
 for(let j=-9;j<7;j++)for(let i=-5;i<=5;i++){
 const edge=Math.abs(i)===3||j===2||j===-5
 b.box(i,-.1,j,.998,.2,.998,edge?0x574642:(i+j)%2?0xc2ac93:0xcab9a4)
 if(!edge)b.box(i,.004,j,.125,.007,.125,coal,Math.PI*.25)
 }
 for(const side of [-1,1]){
 b.box(side*5.17,H/2,0,.2,H,17,wall)
 for(const y of [.23,1.18,H-.82,H-.35]){
 b.box(side*5.01,y,0,.23,.1,17,y>.5?gold:coal)
 b.box(0,y,6.1,10.3,.09,.08,ivory)
 }
 for(const z of [-4.65,.28,5.54]){
 const x=side*3.54
 b.box(x,.45,z,1.02,.9,1.02,ivory)
 b.pole(x,.89,z,.4,H-2,id==='bank'?0xc59972:ivory,24,.35)
 for(const y of [.18,.87,1.05,H-1.2,H-1.03,H-.74]){
 b.pole(x,y,z,.5,.115,y===.18?coal:gold,24)
 }
 b.box(x,H-.48,z,1.22,.8,1.22,ivory)
 }
 for(const z of [-2.29,2.95]){
 const x=side*4.99
 b.box(x,1.88,z,.15,3.71,3.25,coal)
 for(let i=-1;i<=1;i++){
 b.box(x-side*.1,1.88,z+1.02*i,.08,3.42,.89,0x79563d)
 b.box(x-side*.15,2.12,z+1.02*i,.08,2.6,.77,0xc9b59a)
 }
 b.box(x-side*.17,3.87,z,.24,.19,3.71,gold)
 }
 for(const z of [-2.6,2.6]){
 const x=side*2.8
 b.pole(x,H-1.65,z,.028,1.66,gold)
 b.pole(x,H-1.74,z,.42,.13,gold,18)
 for(let i=0;i<8;i++)b.ball(x+.31*Math.cos(i*.7854),H-1.89,z+.31*Math.sin(i*.7854),.134,0xffedd1,8,1.52)
 }
 }
 b.box(0,.53,3.17,3.88,1.06,.72,0x472c26)
 b.box(0,1.09,3.17,4.09,.12,.92,0xba9263)
 for(let i=-8;i<=8;i++)b.box(i*.22,.56,2.79,.035,.83,.04,gold)
 for(let i of [-1,1]){
 b.pole(1.44*i,1.17,3.16,.055,.37,gold)
 b.pole(1.44*i,1.49,3.16,.28,.26,0xffe3ad,18,.21)
 }
 b.mesh(s)
 const person1=person(o.idx);person1.position.set(0,.016,4.03);person1.rotation.y=Math.PI;s.add(person1)
 s.add(new T.HemisphereLight(0xfff5ea,0xffcca7,1.6))
 for(const x of [-2.6,2.6]){
 const bulb=new T.PointLight(0xffcd8f,62,12,1.9)
 bulb.position.set(x,H-2.25,1.9);s.add(bulb)
 }
 return {s,person1,photos,tilt:id==='customs'?.29:0,yaw:0}
}
