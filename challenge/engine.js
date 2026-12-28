/* Deterministic 20 Hz challenge simulation. Presentation and wall clocks live in play.js. */
const Tactics = (()=>{
'use strict'
const maps=typeof module==='object'?require('./levels.js'):Missions
const directions=[[0,-1],[1,0],[0,1],[-1,0]]
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
const dist=(a,b)=>Math.abs(a[0]-b[0])+Math.abs(a[1]-b[1])
function create(id){
 const cfg=maps[id]
 if(!cfg)throw Error('Unknown mission')
 const spots={}
 let c=0,h=0
 cfg.tiles.forEach((row,y)=>[...row].forEach((v,x)=>{
   if(!'.#~='.includes(v))spots[v==='C'?'C'+(++c):v==='H'?'H'+(++h):v]=[x,y]
 }))
 return {id,cfg,spots,t:0,phase:'play',hp:3,paused:true,follow:false,gate:null,
   units:[1,2].map(i=>({id:i,p:[...spots[i]],previous:[...spots[i]],moved:-10,route:[],angle:0})),
   A:0,B:0,link:null,cell:1,charge:0,chargedAt:'',armed:false,next:cfg.first,shielded:0,
   flash:null,events:[],actions:[],advice:'',until:0,score:0,over:'',stars:0,results:[]}
}
function tile(s,p){return s.cfg.tiles[p[1]]?.[p[0]]||'#'}
function open(s,p){
 if(!Array.isArray(p)||p.length!==2||!p.every(Number.isInteger))return false
 const k=tile(s,p)
 return k==='='?(s.gate==='N'&&p[1]===1)||(s.gate==='S'&&p[1]===6):k!=='~'&&k!=='#'
}
function route(s,from,to,avoid=null){
 if(!open(s,from)||!open(s,to))return null
 const queue=[from],seen=new Map([[String(from),null]])
 for(let i=0;i<queue.length;i++){
  const cur=queue[i]
  if(same(cur,to)){
    const pts=[]
    for(let q=cur;!same(q,from);q=seen.get(String(q)))pts.unshift(q)
    return pts
  }
  for(const d of directions){
    const p=[cur[0]+d[0],cur[1]+d[1]]
    if(open(s,p)&&(!avoid||!same(p,avoid))&&!seen.has(String(p))){seen.set(String(p),cur);queue.push(p)}
  }
 }
 return null
}
function signal(s,kind,txt){
 s.events.push([s.t,kind,txt])
 if(s.events.length>80)s.events.shift()
}
function hint(s,txt,yes=false){s.advice=txt;s.until=s.t+36;return yes}
function cover(s){return dist(s.units[0].p,s.units[1].p)<=2}
function safe(s){return s.id==='forge'&&tile(s,s.units[0].p)==='H'}
function nameAt(s,p){return Object.keys(s.spots).find(k=>!['1','2'].includes(k)&&same(s.spots[k],p))||p.join(',')}
function act(s,cmd){
 if(s.phase!=='play')return false
 const [repair,guard]=s.units
 if(cmd==='F'){
  const interrupted=!s.follow&&(s.charge||s.link&&!s.gate)
  s.follow=!s.follow;guard.route=[]
  guard.blocked=false
  if(s.follow){s.charge=0;s.chargedAt=''}
  hint(s,interrupted?(s.id==='ice'?'跟随中断压闸 · 重新派 2 号驻闸':'充电已中断 · 可手动派 2 号返回电站'):s.follow?'编队行进 · 手动派遣护卫可脱队':'护卫已独立，可单独派遣')
 }else if(cmd==='Q'){
  if(s.id!=='forge')return false
  if(s.armed)return hint(s,'本轮已经开盾 · 保持两格以内')
  if(s.next-s.t>60)return hint(s,'等热浪前 3 秒的警报再开盾')
  if(!s.cell)return hint(s,'无电量 · 派护卫去蓝色电站停 2 秒')
  s.cell--;s.armed=true
  signal(s,'arm','护盾启动，随护卫移动到本次热浪结束')
  hint(s,'护盾已启动 · 热浪到达时两车距离须 ≤ 2 格')
 }else{
  if(!/^[12]/.test(cmd))return false
  const id=Number(cmd[0]),v=s.units[id-1],tag=cmd.slice(1)
  const goal=tag==='!'?v.p:tag.startsWith('@')?tag.slice(1).split(',').map(Number):s.spots[tag]
  if(!goal)return false
  if(id===1&&same(goal,s.spots.E)&&(s.A!==60||s.B!==60)){
    const name=['A','B'].find(k=>s[k]!==60)
    return hint(s,'出口未开 · '+name+' 塔'+(s.id==='ice'?'还差 '+(60-s[name])+' 步':'需同步热浪')+'，上线后重新派车')
  }
  const other=s.units[2-id]
  const path=(!other.route.length&&!s.follow?route(s,v.p,goal,other.p):null)||route(s,v.p,goal)
  if(!path){
   if(s.id==='ice'&&s.gate&&tile(s,goal)==='=')return hint(s,'此桥已封闭 · 请从'+(s.gate==='N'?'北':'南')+'桥通行')
   if(s.id==='ice'&&!s.gate&&goal[0]>=6)return hint(s,s.A?'压闸还差 '+(60-s.A)+' 步 · 集结会清零':'桥闸关闭 · 1 号驻 A，2 号驻北闸或南闸')
   return hint(s,'目标不可达 · 原路线保持不变')
  }
  if(id===2){s.follow=false;if(path.length){s.charge=0;s.chargedAt=''}}
  v.route=path;v.blocked=false
  const target=({A:'A 塔',B:'B 塔',N:'北闸',S:'南闸',H1:'西避难所',H2:'东避难所',C1:'西电站',C2:'东电站',E:'出口'})[nameAt(s,goal)]||'('+goal+')'
  const leaving=id===1&&path.length&&['A','B'].some(k=>same(v.p,s.spots[k])&&s[k]>0&&s[k]<60)
  hint(s,leaving?'未接通就离塔会失去进度，按 S 可驻守':(id===1?'维修车':'护卫车')+(path.length?'前往 '+target+' · '+path.length+' 格':'原地驻守'))
 }
 s.actions.push([s.t,cmd]);return true
}
function move(s){
 const [a,b]=s.units
 const occupied=new Set(s.units.map(u=>String(u.p)))
 if(s.follow){
  const path=route(s,b.p,a.p)
  b.route=path?path.slice(0,-1):[]
 }
 for(const v of s.units){
  v.blocked=false
  if(v.route.length>1&&!s.follow){
    // A previously occupied shortcut may have cleared since this order was issued.
    const other=v.id===1?b:a
    const candidate=route(s,v.p,v.route.at(-1),other.p)
    if(candidate&&candidate.length<v.route.length)v.route=candidate
  }
  let goal=v.route[0]
  if(!goal)continue
  if(occupied.has(String(goal))&&!s.follow){
    const other=v.id===1?b:a
    const alt=route(s,v.p,v.route.at(-1),other.p)
    if(alt?.length&&!occupied.has(String(alt[0]))){
      v.route=alt;goal=alt[0]
    }
  }
  if(occupied.has(String(goal))){
    if(v.id===1&&s.follow){
      const escape=directions.map(([x,y])=>[b.p[0]+x,b.p[1]+y])
        .find(p=>open(s,p)&&!occupied.has(String(p))&&!a.route.some(q=>same(p,q)))
      if(escape)b.route=[escape]
      else v.blocked=true
    }else if(!s.follow)v.blocked=true
    continue
  }
  v.previous=v.p;v.p=v.route.shift();v.moved=s.t
  v.angle=Math.atan2(v.p[1]-v.previous[1],v.p[0]-v.previous[0])
  occupied.add(String(v.p))
 }
}
function hit(s,protectedNow,label){
 s.flash={t:s.t,ok:protectedNow,at:[...s.units[0].p]}
 if(!protectedNow)s.hp--
 else s.shielded++
 signal(s,protectedNow?'guard':'damage',label)
 hint(s,label)
}
function ice(s){
 const [a,b]=s.units
 const channel=tile(s,b.p)
 if(!s.gate){
  const ready=same(a.p,s.spots.A)&&!s.follow&&['N','S'].includes(channel)&&!b.route.length&&!a.route.length
  if(!ready||s.link!==channel)s.A=0
  s.link=ready?channel:null
  if(ready&&++s.A===60){
    s.gate=channel
    const msg=(s.gate==='N'?'北':'南')+'桥锁定通行，A 已上线'
    signal(s,'tower',msg);hint(s,msg)
  }
 }else if(s.B<60){
  s.B=same(a.p,s.spots.B)&&!a.route.length?s.B+1:0
  if(s.B===60){signal(s,'tower','B 塔上线');hint(s,'双塔已连接，维修车去出口')}
 }
 if(s.t===s.next-30)signal(s,'warn','巡逻机锁定维修车')
 if(s.t===s.next){
  const ok=cover(s)
  hit(s,ok,ok?'护卫成功拦截':'两车间距超过 2 格 · 耐久 −1')
  s.next+=s.cfg.period
 }
}
function forge(s){
 const [a,b]=s.units
 const k=tile(s,a.p)
 for(const name of ['A','B']){
  if(s[name]===60)continue
  s[name]=k===name&&!a.route.length?Math.min(40,s[name]+1):0
 }
 if(!s.follow&&s.cell<2&&tile(s,b.p)==='C'&&!b.route.length){
   const mark=String(b.p)
   if(s.chargedAt!==mark){s.charge=0;s.chargedAt=mark}
   s.charge++
  if(s.charge===40){
    s.cell++;s.charge=0;signal(s,'power','护卫充入 1 格电量')
    hint(s,'充能完成 · 及时回到维修车两格内')
   }
 }else{s.charge=0;s.chargedAt=''}
 if(s.t===s.next-60)signal(s,'warn','热浪倒计时 3 秒')
 if(s.t===s.next){
  const covered=s.armed&&cover(s)
  const shelter=safe(s)
  const linked=covered&&['A','B'].includes(k)&&s[k]===40
  const short=['A','B'].includes(k)&&s[k]<40
  hit(s,covered||shelter,linked?'稳压成功 · '+k+' 塔上线':shelter?'避难所吸收热浪':covered?(short?'挡住热浪，驻塔还差 '+(40-s[k])+' 步':'护盾挡住热浪，尚未完成新同步'):s.armed?'护盾距离不足 · 耐久 −1':'暴露在热浪中 · 耐久 −1')
  if(linked){s[k]=60;signal(s,'tower',k+' 塔同步成功')}
  s.armed=false
  s.next+=s.cfg.period
 }
}
function step(s,single=false){
 if(s.phase!=='play'||(s.paused&&!single))return
 s.t++
 if(s.t%8===1)move(s)
 if(s.id==='ice')ice(s);else forge(s)
 if(!s.hp||s.t>=s.cfg.limit){
   s.phase='lost';s.over=!s.hp?'耐久耗尽':'行动超时'
 }else if(s.A===60&&s.B===60&&same(s.units[0].p,s.spots.E)){
   s.phase='won';s.over='车队撤离'
   s.stars=1+Number(s.hp===3)+Number(s.t<=s.cfg.target)
   s.score=1000+s.hp*200+(s.cfg.limit-s.t)+s.shielded*25
 }
 if(s.phase!=='play')signal(s,s.phase,s.over)
}
function status(s){
 const [a,b]=s.units
 const aiming=(v,tag)=>same(v.route.at(-1)||v.p,s.spots[tag])
 const left=s.next-s.t, on=tile(s,a.p)
 if(s.phase!=='play')return s.over
 const stuck=s.units.find(v=>v.blocked&&v.route.length)
 if(stuck)return stuck.id+' 号被挡，先让另一辆车移到旁边空格'
 if(s.A===60&&s.B===60)return aiming(a,'E')?'正在撤离，注意最后一次威胁。':'双塔在线，派 1 号去东侧出口'
 if(s.id==='ice'){
  if(!s.gate){
  if(s.A)return '还差 '+(60-s.A)+' 步开'+(s.link==='N'?'北':'南')+'桥。现在按 F 会中断压闸。'
   if(aiming(a,'A')&&!s.follow&&(aiming(b,'N')||aiming(b,'S')))return aiming(b,'N')?'北线已部署 · 到位后等 3 秒开桥，再按 F 集结。':'南线已部署 · 能更早过桥，但压闸会失去保护。'
   if(!same(a.p,s.spots.A)&&!a.route.length)return '派 1 号去 A 塔，再派 2 号压住任一闸板'
   if(s.follow||!['N','S'].includes(tile(s,b.p)))return '手动派 2 号去北闸或南闸'
   return '让 1 号停在 A 塔，双车同时驻守 3 秒'
  }
  if(s.B>0)return '在 B 塔驻守 3 秒，保护维修车'
  if(aiming(a,'B'))return '正在赶往 B 塔。护卫靠近到两格内即可拦截。'
  return (s.gate==='N'?'北':'南')+'桥已开，按 F 重新集结，去 B 塔'
 }
 if(left<=60&&!safe(s)){
   if(['A','B'].includes(on)&&s[on]<40&&40-s[on]>left)
    return '本波来不及同步，还差 '+(40-s[on])+' 步。开盾保命或暂避。'
   if(!cover(s))return '热浪逼近！护卫靠近到 2 格内，或让 1 号避难'
   if(!s.cell&&!s.armed)return '没有电量！维修车可进避难所躲过热浪'
   if(!s.armed)return '现在按 Q 开盾，保持两车间距 ≤ 2'
   return '护盾已就绪，守住当前位置'
 }
 if(s.charge)return '护卫正在充电，充好后按 F 集结'
 if(s.cell<2&&!s.follow&&(aiming(b,'C1')||aiming(b,'C2')))return '已派护卫去电站。等电量达到 2/2，再按 F 集结。'
 if(s.cell===2&&!s.follow&&!cover(s))return '电量充满，按 F 集结。等警报出现再按 Q。'
 if(!s.cell&&!s.armed)return '派 2 号到蓝色电站充能，1 号可在避难所等候'
 if(['A','B'].includes(on)&&s[on]<60)return '停满 2 秒，等热浪前 3 秒按 Q 开盾'
 return '派 1 号去未亮的塔，2 号可先去蓝色电站补能'
}
// Lower bound on arrival, ignoring future changes to the other vehicle's route.
function eta(s,u){
 if(!u.route.length)return 0
 return 1+(8-s.t%8)%8+(u.route.length-1)*8
}
return {maps,create,step,act,open,route,dist,same,tile,cover,safe,status,nameAt,eta}
})()
if(typeof module==='object')module.exports=Tactics
