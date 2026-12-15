import {dist,key} from './geo.js'
export const spawn={x:-380,z:249,angle:-3.007}
export const scenes=[
 ['末班电台','沿中山东一路向北行驶',-407,27,'阿禾，我在整理你爸留下的录音。外滩报时钟响之前，来取最后一卷磁带。','drive'],
 ['旧唱片','停车下车，进入附近的一楼',-419,-120,'路口往西，亮着灯的那扇门。替我问问店主，还记不记得“浦江夜航”。','shop'],
 ['藏在 B 面','走到柜台前，与店主交谈',-419,-120,'磁带的纸套上，有人用铅笔写着“翻到背面”。','talk'],
 ['过桥的风','驶过外白渡桥，收录桥上的风声',-400,-604,'店主说，你爸录的是上海最后一班夜渡。带上录音机，去桥上补一段风声。','drive'],
 ['抢在钟声前','限时穿过两道光圈',-399,-303,'风声录到了。调音台只留了九十秒空档，沿江往南，赶回外滩！','race'],
 ['最后的汽笛','驶到江边，按 E 搭乘夜渡',-396,129,'钟声正好落在磁带的空白处。现在只差一声汽笛。把车开到渡口。','ferry'],
 ['另一端的听众','下车，步行到发光标记处',490,-151,'江对面，有人一直在等那卷磁带。她说自己是第一位听众。','walk'],
 ['零点放送','把录音送到上海中心附近',1060,511,'“那晚我值最后一班渡轮。你爸录下的那声汽笛，是我拉的。” 她把原来的片头递给你。','drive'],
 ['片尾留声','开到东方明珠附近，按 E 选择结尾',545,-254,'磁带转到最后。耳机里是你爸的声音：“阿禾，下一段，留给你。”','end']
]
export const sayings=[
 '唱片有两面，城市也有。想听另一面，就去江对岸。','锅里还热着。等你收车，再来吃碗葱油拌面。','今夜的茶泡得浓，慢点喝，别急着走。','这张底片里，外白渡桥上没有一辆车。','书里夹着一张旧船票。你看，才几分钱。','弯前先松油门，回正以后再加速。','手冲刚好。坐窗边吧，能看见灯一盏盏亮起来。','你这件红夹克，还缺一枚银扣子。','最后一笼生煎，刚出锅。','我这里的钟都慢两分钟，好让人赶上末班车。','晚香玉到晚上才香。要带一枝吗？','那台老收音机修好了，今晚还能听见夜航。'
]
export function navigate(city,p,q){
 const near=city.road(p.x,p.z,80,6),far=city.road(q.x,q.z,110,6)
 if(!near||!far||near.a===far.a)return []
 let open=[],scores=new Map(),visited=0
 const add=(x,z,g,prev)=>{
 const id=key(x,z)
 if((scores.get(id)??Infinity)<=g)return
 scores.set(id,g)
 const next={x,z,g,f:g+Math.hypot(x-far.x,z-far.z),prev}
 let lo=0,hi=open.length
 while(hi>lo){let mid=(hi+lo)>>1;if(open[mid].f>next.f)lo=mid+1;else hi=mid}
 open.splice(lo,0,next)
 }
 add(near.a.x,near.a.z,dist(near.a,p),null);add(near.a.u,near.a.v,Math.hypot(near.a.u-p.x,near.a.v-p.z),null)
 while(open.length&&visited++<2200){
 const t=open.pop();if(t.g>scores.get(key(t.x,t.z)))continue
 if((t.x===far.a.x&&t.z===far.a.z)||(t.x===far.a.u&&t.z===far.a.v)){
 const a=[];for(let n=t;n;n=n.prev)a.unshift({x:n.x,z:n.z});return a
 }
 for(let r of city.at(t.x,t.z)?.r||[]){
 if(r.w<5)continue
 if(t.x===r.x&&t.z===r.z)add(r.u,r.v,t.g+r.len,t)
 if(t.x===r.u&&t.z===r.v)add(r.x,r.z,t.g+r.len,t)
 }
 }return []
}
