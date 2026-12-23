/* Game coordinates: x to the right, forward along -z. Visual cover, collision,
   line of sight, navigation and the radar all read the same data. */
export const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
export const lerp=(a,b,t)=>a+(b-a)*t
export const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const range=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
export const angle=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z)
export function random(seed){
 let n=seed>>>0
 return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
}

const maps=[
 {
 name:'潮汐码头',time:'18:42',code:'PIER 07',sky:0,
 line:'黑潮团伙从押运车逃脱，在七号码头抢走一批武器。',
 finish:'码头已封锁。沿货运轨道追踪逃犯，前往中转仓。',
 points:[[-5,13],[2,0],[-5,-13]],
 // [x,z,width,depth,height,type] All positions are fictional.
 boxes:[
 [-13,18,8,2.7,2.85,0],[10,19,5,1.1,1.1,2],[4,15,2.4,2.4,1.66,1],
 [-15,8,2.7,8,2.85,0],[-8.8,8,3.2,1.1,1.1,2],[12,9.5,7,2.7,2.85,0],
 [-4.9,4,2.7,5.8,2.85,0],[7,4,3.4,1.5,1.22,1],[17,1,2.7,6,2.85,0],
 [-13,-1,3,3,1.92,1],[-1,-1.5,1.2,3.4,1.05,2],[10,-3,2.7,5,2.85,0],
 [-7,-6,8,2.6,2.85,0],[-16,-10,4,1.4,1.1,2],[4,-8,3.7,1.2,1.05,2],
 [15,-11,6,2.7,2.85,0],[1,-15,2.7,6.5,2.85,0],[-12,-16,2.7,5.2,2.85,0],
 [11,-19,3,3,2.1,1],[-6,-20,4.4,1.25,1.05,2]
 ],
 packs:[[-13,3],[14,-5],[6,20],[-17,-20]],
 waves:[['gun','gun','rush'],['gun','rush','gun','guard'],['rush','gun','gun','guard']]
 },
 {
 name:'中转仓库',time:'20:16',code:'DEPOT 12',sky:1,
 line:'仓库电源被切断。拦住增援，找出团伙首领的去向。',
 finish:'信号来自江畔楼顶，首领「渡鸦」正等直升机接应。',
 points:[[6,14],[-3,0],[6,-14]],
 boxes:[
 [-11,19,7,2.4,3.8,3],[12,19,6,2,1.6,1],[-4,12,3.2,5.4,3.6,3],
 [2,10,3.4,1.05,1.08,2],[13,11,3,6,3.6,3],[-15,12,2.7,5,2.85,0],
 [-10,5,6,1.5,1.5,1],[5,4,4,2.1,3.6,3],[15,3,4,1.1,1.2,2],
 [-8,0,2.2,2.2,1.08,1],[10,-1,2.4,5,3.6,3],[-16,-3,2.7,8,3.6,3],
 [1,-3,1.2,4,1.1,2],[-5,-7,6.2,2.4,3.6,3],[15,-7,4,3,2.25,1],
 [5,-9,4.4,1.1,1.1,2],[-11,-13,3,7.5,3.6,3],[12,-15,2.4,5,3.6,3],
 [-1,-16,2.5,6,2.85,0],[-8,-20,4,1.2,1.08,2],[6,-20,4,1.2,1.08,2]
 ],
 packs:[[-17,18],[16,6],[-14,-9],[14,-20]],
 waves:[['gun','rush','rush','gun'],['guard','gun','rush','gun'],['guard','rush','guard','gun','rush']]
 },
 {
 name:'云顶停机坪',time:'22:05',code:'SKYPORT 88',sky:2,
 line:'渡鸦正在呼叫撤离。守住停机坪，让黑潮无处可逃。',
 finish:'渡鸦已被击毙，黑潮全员覆灭。浦江重新亮起了航灯。',
 points:[[-6,13],[0,0],[6,-13]],
 boxes:[
 [-14,19,7,3,2.55,4],[7,19,5,1.2,1.12,2],[15,13,3,5.4,2.6,4],
 [-13,10,2.7,5,2.6,4],[5,12,2.8,2.8,1.92,1],[-1,8,4,1.15,1.15,2],
 [11,5,5.8,2.7,2.6,4],[-7,4,3.2,3.2,2.3,4],[-17,0,2.7,6,2.5,4],
 [15,-1,2.2,2.2,1.43,1],[-5,-2,1.2,3.4,1.12,2],[5,1.8,1.2,3.4,1.12,2],
 [8,-5,3,2.6,2.3,4],[-12,-7,5.4,2.5,2.6,4],[.5,-9,5,1.2,1.12,2],
 [15,-11,3,6,2.7,4],[-6,-13,2.8,2.8,1.92,1],[-16,-16,3,4.6,2.7,4],
 [-2,-19,6,2.7,2.6,4],[10,-19,4.5,1.25,1.12,2]
 ],
 packs:[[-17,14],[14,1],[17,-17],[-13,-12]],
 waves:[['gun','rush','guard','gun'],['guard','rush','rush','gun','guard'],['boss','gun','rush','guard','gun']]
 }
]
export const sectors=maps.map((m,k)=>({...m,id:k,total:m.waves.flat().length}))
export const W=20,D=24
export const CAP=3.35
export function block(x,z,w,d,h,type){
 return {x,z,w,d,h,type,l:x-w/2,r:x+w/2,t:z-d/2,b:z+d/2}
}

// Ray versus a vertical rectangular prism. dx, dy, dz can be non-unit.
export function wall(boxes,x,y,z,dx,dy,dz,lim=90,pad=0){
 const ix=1/(dx||1e-10),iy=1/(dy||1e-10),iz=1/(dz||1e-10)
 for(const o of boxes){
  const a=(o.l-pad-x)*ix,b=(o.r+pad-x)*ix,c=(o.t-pad-z)*iz,d=(o.b+pad-z)*iz
  const enter=Math.max(0,Math.min(a,b),Math.min(c,d))
  const exit=Math.min(lim,Math.max(a,b),Math.max(c,d))
  if(exit<enter)continue
  const f=-y*iy,g=(o.h-y)*iy
  if(Math.max(enter,Math.min(f,g))<=Math.min(exit,Math.max(f,g)))lim=Math.max(enter,Math.min(f,g))
 }
 return lim
}

export class Ground{
 constructor(sector){
  this.info=sectors[sector]
  this.boxes=this.info.boxes.map(b=>block(...b))
  this.points=this.info.points.map(([x,z],i)=>({x,z,key:'ABC'[i],level:0,owner:0,delta:0,contest:false}))
  this.packs=this.info.packs.map(([x,z])=>({x,z,ready:0}))
  this.nodes=[]
  for(const b of this.boxes)for(const x of [b.l-.61,b.r+.61])for(const z of [b.t-.61,b.b+.61]){
   if(this.open(x,z,.54))this.nodes.push({x,z,links:[]})
  }
  for(const [i,n] of this.nodes.entries())for(let j=0;j<i;j++){
   const q=this.nodes[j]
   if(this.clear(n,q)){
    n.links.push({n:q,d:range(n,q)});q.links.push({n,d:range(n,q)})
   }
  }
 }
 open(x,z,r=.45){
  return Math.abs(x)<W-r&&Math.abs(z)<D-r&&!this.boxes.some(o=>x>o.l-r&&x<o.r+r&&z>o.t-r&&z<o.b+r)
 }
 move(a,dx,dz,r=.39){
  if(this.open(a.x+dx,a.z,r))a.x+=dx
  if(this.open(a.x,a.z+dz,r))a.z+=dz
 }
 sight(a,b,y=1.38,h=1.32){
  return wall(this.boxes,a.x,y,a.z,b.x-a.x,h-y,b.z-a.z,1)===1
 }
 clear(a,b){
  return wall(this.boxes,a.x,.75,a.z,b.x-a.x,0,b.z-a.z,1,.39)===1
 }
 // Visibility graph with A*; the last node is the moving goal, not a grid cell.
 path(a,b){
  if(this.clear(a,b))return [b]
  const queue=[],closed=new Set()
  for(const n of this.nodes){
   n.cost=Infinity
   if(this.clear(a,n)){
    n.cost=range(a,n);n.prev=null;n.f=n.cost+range(n,b);queue.push(n)
   }
  }
  while(queue.length){
   let best=0
   for(let i=1;i<queue.length;i++)if(queue[i].f<queue[best].f)best=i
   let n=queue.splice(best,1)[0]
   if(this.clear(n,b)){
    const out=[b]
    while(n){out.unshift(n);n=n.prev}
    return out
   }
   closed.add(n)
   for(const {n:q,d} of n.links){
    if(closed.has(q)||n.cost+d>=q.cost)continue
    if(!Number.isFinite(q.cost))queue.push(q)
    q.cost=n.cost+d;q.prev=n;q.f=q.cost+range(q,b)
   }
  }
  return [b]
 }
}
