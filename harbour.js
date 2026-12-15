import {Batch,T} from './models.js?v=3'
const {hypot,cos,sin}=Math
const steel=0x3b5366,edge=0x8d999f
function beam(b,A,B,width,color){
 const [x,y,z]=A,[u,v,w]=B,X=u-x,Y=v-y,Z=w-z,d=hypot(X,Y,Z)||1,h=hypot(X,Z)||1
 const dx=Z/h*width,dz=-X/h*width,ex=-X/h*Y/d*width,ez=-Z/h*Y/d*width,ey=h/d*width
 const cross=([a,c,b],s,t)=>[a+s*dx+t*ex,c+t*ey,b+s*dz+t*ez]
 for(let i of [-1,1]){
 b.quad(cross(A,i,-1),cross(A,i,1),cross(B,i,1),cross(B,i,-1),color,i>0?.75:1.25)
 b.quad(cross(A,-1,i),cross(B,-1,i),cross(B,1,i),cross(A,1,i),color,i>0?1.45:.6)
 }
}
export function riverfront(scene){
 const truss=new Batch()
 const a=-420.5,c=-537,dx=28.5,dz=-104.5,len=hypot(dx,dz)
 function pos(t,s,y){return [a+t*dx+s*dz/len,y,c+t*dz-s*dx/len]}
 for(let i=0;i<16;i++){
 const t=i/16,u=(i+1)/16,h=6.8+sin(t*Math.PI*2)**2*1.8,H=6.8+sin(u*Math.PI*2)**2*1.8
 for(let side of [-1,1]){
 let s=side*5.83
 beam(truss,pos(t,s,h),pos(u,s,H),.25,edge)
 beam(truss,pos(t,s,.16),pos(u,s,.16),.21,steel)
 beam(truss,pos(t,s,i%2?.45:h),pos(u,s,i%2?H:.45),.19,edge)
 beam(truss,pos(t,s,h),pos(u,-s,H),.086,steel)
 beam(truss,pos(t,s*1.4,.96),pos(u,s*1.4,.96),.065,0xf2b968)
 let [x,y,z]=pos(t,s,0)
 truss.box(x,h/2,z,.27,h,.27,steel)
 truss.box(x,h+.2,z,.43,.15,.43,0xffd977)
 const [k,_,l]=pos(t,1.4*s,0);truss.box(k,.53,l,.1,1.08,.1,steel)
 }
 beam(truss,pos(t,5.83,h),pos(t,-5.83,h),.18,edge)
 }
 truss.mesh(scene)
 const boat=new T.Group(),b=new Batch()
 b.box(0,.48,0,8,1.25,30,0x293950);b.box(0,1.2,0,8.15,.23,30.18,0xe65539)
 for(let y of [1.45,3.7]){
 b.box(0,y+1,0,7.4,2,26,0xffd792);b.box(0,y+2,0,8.5,.3,27,0xe7e9df)
 for(let j=-6;j<=6;j++)b.box(0,y+1,j*2,.0+7.59,1.21,1.55,j%3?0x344559:0xffefb8)
 }
 b.box(0,6.72,6,4.5,1.85,6,0xbed2da);b.box(0,7.12,6,4.55,.71,6.12,steel)
 b.pole(0,5.5,-2,.12,7,edge);b.ball(0,12.5,-2,.24,0xff4422)
 b.mesh(boat);scene.add(boat)
 return t=>{boat.position.set(-90+65*Math.sin(t*.028),Math.sin(t*1.4)*.15,((t*4.8+310)%1280)-610);boat.rotation.z=sin(t*.91)*.015}
}
export function bundWall(b,X,Z,U,V,len,h){
 if(len<4)return
 const a=Math.atan2(Z-V,U-X),along=(t,y,s,w,d,col)=>b.box(X+(U-X)*t,y,Z+(V-Z)*t,s,w,d,col,a)
 along(.5,4.11,len,.56,2.1,0xe9b78f)
 along(.5,4.52,len,.14,2.27,0xffdc92)
 along(.5,h-.91,len,.65,1.78,0xe2c194)
 along(.5,h-.32,len,.18,2.13,0xffce8d)
 const n=Math.ceil(len/4.65)
 for(let i=0;i<=n;i++){
 const u=i/n
 along(u,2,.51,4,.99,0xb88671)
 along(u,h*.5+.72,.56,h-3,.62,0xf0d5ac)
 along(u,h-1.73,.82,.48,.94,0xffd8b2)
 along(u,4.78,.93,.6,.91,0xdcbba4)
 }
 for(let y=8;y<h-2;y+=4.1)along(.5,y,len,.29,.85,0xd4b496)
}
