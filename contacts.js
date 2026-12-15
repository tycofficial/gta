// Horizontal oriented boxes for vehicles, a rounded contact surface for people.
// Player motion is substepped at 90 Hz. Distance checks avoid most SAT tests.
const shapes=[[.32,.32],[1.02,2.39],[1.26,5.14]]
export function touches(x,z,a,type,X,Z,A,other){
 const dx=X-x,dz=Z-z,one=shapes[type],two=shapes[other]
 if(Math.abs(dx)>one[1]+two[1]+.65||Math.abs(dz)>one[1]+two[1]+.65)return false
 if(!type&&!other)return dx*dx+dz*dz<.44
 if(!type||!other){
 const [w,h]=type?one:two,c=Math.cos(type?a:A),s=Math.sin(type?a:A)
 const q=Math.max(0,Math.abs(dx*c-dz*s)-w),r=Math.max(0,Math.abs(dx*s+dz*c)-h)
 return q*q+r*r<.12
 }
 const ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(A),sb=Math.sin(A)
 const c=Math.abs(ca*cb+sa*sb),s=Math.abs(sa*cb-ca*sb)
 return Math.abs(dx*ca-dz*sa)<one[0]+c*two[0]+s*two[1]&&
 Math.abs(dx*sa+dz*ca)<one[1]+s*two[0]+c*two[1]&&
 Math.abs(dx*cb-dz*sb)<two[0]+c*one[0]+s*one[1]&&
 Math.abs(dx*sb+dz*cb)<two[1]+s*one[0]+c*one[1]
}
export function contact(world,x,z,a,type,omit){
 for(const u of world.actors){
 if(u===omit||!u.m.visible||!u.r)continue
 const p=u.m.position
 if(touches(x,z,a,type,p.x,p.z,u.m.rotation.y,u.body))return u
 }
 const game=world.game
 if(!game)return null
 if(!game.drive||omit){
 const t=game.drive?game.P:game.park
 if(touches(x,z,a,type,t.x,t.z,t.angle,game.coach?2:1))return game
 }
 if(omit&&!game.drive&&touches(x,z,a,type,game.P.x,game.P.z,game.P.angle,0))return game
 const b=game.waiting
 if(b&&touches(x,z,a,type,b.x,b.z,b.angle,2))return b
 return null
}
export function solid(city,x,z,a,type){
 if(!type)return city.blocked(x,z,.32)
 const r=type===2?1.24:1.01,len=type===2?3.95:1.39
 const dx=Math.sin(a)*len,dz=Math.cos(a)*len
 return city.blocked(x,z,r)||city.blocked(x+dx,z+dz,r)||city.blocked(x-dx,z-dz,r)||
 (type===2&&(city.blocked(x+.5*dx,z+.5*dz,r)||city.blocked(x-.5*dx,z-.5*dz,r)))
}
