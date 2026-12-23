import {T} from '../models.js?v=5'

const cache=new Map()
const src=name=>new URL('art/'+name,import.meta.url)
const u8=(b,i,n)=>new Uint8Array(b,i,n)
export function asset(name){return cache.get(name)?.data}
export function prepare(name){
 if(!cache.has(name)){
  const entry={}
  cache.set(name,entry)
  entry.promise=read(name).then(data=>(entry.data=data)).catch(e=>{cache.delete(name);throw e})
 }
 return cache.get(name).promise
}
async function read(name){
 if(name.endsWith('webp')){
  const t=await new T.TextureLoader().loadAsync(src(name).href)
  t.colorSpace=name.includes('normal')||name.includes('arm')?T.LinearSRGBColorSpace:T.SRGBColorSpace
  t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4
  return t
 }
 const r=await fetch(src(name+'.bin'))
 if(!r.ok)throw Error(name+' '+r.status)
 let b=await r.arrayBuffer()
 if(u8(b,0,1)[0]===31)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const d=new DataView(b),len=d.getUint32(0,true)
 const {size,center,parts,points,textures}=JSON.parse(new TextDecoder().decode(u8(b,4,len)))
 let cursor=len+4
 const model=new T.Group()
 for(const [id,n,m,tint] of parts){
  const xyz=new Float32Array(3*n),norm=new Float32Array(3*n),uv=new Float32Array(2*n)
  for(let i=0;i<n;i++,cursor+=13){
   for(let k=0;k<3;k++){
    xyz[i*3+k]=center[k]+d.getInt16(cursor+k*2,true)*(size[k]/65534)
    norm[i*3+k]=d.getInt8(cursor+6+k)/127
   }
   uv[i*2]=d.getUint16(cursor+9,true)/65535
   uv[i*2+1]=d.getUint16(cursor+11,true)/65535
  }
  const index=Array.from({length:m},(_,i)=>d.getUint16(cursor+i*2,true));cursor+=m*2
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geo.setIndex(index);geo.computeBoundingSphere()
  const part=new T.Mesh(geo,null)
  part.name=id;part.userData.tint=tint;part.castShadow=part.receiveShadow=true
  model.add(part)
 }
 const maps=[]
 await Promise.all(textures.map(async ([id,bytes])=>{
  const url=URL.createObjectURL(new Blob([u8(b,cursor,bytes)],{type:'image/webp'}));cursor+=bytes
  try{
   const t=await new T.TextureLoader().loadAsync(url)
   t.flipY=false;t.anisotropy=4
   if(!id)t.colorSpace=T.SRGBColorSpace
   maps[id]=t
  }finally{URL.revokeObjectURL(url)}
 }))
 const [map,normalMap,orm]=maps
 const paint=new T.MeshPhongMaterial({map:map||null,normalMap:normalMap||null,side:T.DoubleSide,
  shininess:28,specular:0x313849})
 if(orm){
  paint.aoMap=orm;paint.aoMapIntensity=.78
 }
 for(const mesh of model.children){
  mesh.material=paint
  const c=mesh.userData.tint
  if(c)mesh.material=new T.MeshPhongMaterial({color:new T.Color(c[0],c[1],c[2]),side:T.DoubleSide,specular:0x23252a})
 }
 return {name,model,size,center,points,maps,paint}
}

// Batch identical static material groups after transforms. Models remain shared.
export class Scenery{
 constructor(){this.groups=new Map()}
 add(name,x,y,z,w,h,d,angle=0,tint=0xffffff,cast=true,sideways=false){
  const {model,size,center}=asset(name)
  const root=new T.Group()
  root.rotation.y=angle+(sideways?Math.PI/2:0)
  root.position.set(x,y,z)
  root.scale.set((sideways?d:w)/size[0],h/size[1],(sideways?w:d)/size[2])
  root.updateMatrix()
  const matrix=root.matrix.clone().multiply(new T.Matrix4().makeTranslation(-center[0],size[1]*.5-center[1],-center[2]))
  for(const mesh of model.children)this.append(mesh.geometry,matrix,mesh.material,tint,cast)
 }
 append(g,m,mat,tint,cast){
  const key=mat.uuid+(cast?'+':'-')
  if(!this.groups.has(key))this.groups.set(key,{p:[],n:[],uv:[],c:[],indices:[],mat,cast})
  const b=this.groups.get(key)
  const h=g.clone().applyMatrix4(m),col=new T.Color(tint)
  const off=b.p.length/3
  for(const v of h.attributes.position.array)b.p.push(v)
  for(const v of h.attributes.normal.array)b.n.push(v)
  for(const v of h.attributes.uv.array)b.uv.push(v)
  for(let i=0;i<h.attributes.position.count;i++)b.c.push(col.r,col.g,col.b)
  for(const v of h.index.array)b.indices.push(off+v)
  h.dispose()
 }
 flush(parent){
  for(const {p,n,uv,c,indices,mat,cast} of this.groups.values()){
   const g=new T.BufferGeometry()
   for(const [id,a] of [['position',p],['normal',n],['uv',uv],['color',c]])g.setAttribute(id,new T.Float32BufferAttribute(a,id==='uv'?2:3))
   g.setIndex(indices)
   const paint=mat.clone()
   paint.vertexColors=true
   const mesh=new T.Mesh(g,paint)
   mesh.castShadow=mesh.receiveShadow=cast
   parent.add(mesh)
  }
  this.groups.clear()
 }
}
