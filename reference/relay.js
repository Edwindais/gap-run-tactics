const Relay=(()=>{
 const {W,H,pads,exit,limit,dirs,walls,spawn}=typeof module==='object'?require('./map.js'):Canyon
 const same=(a,b)=>a[0]===b[0]&&a[1]===b[1]
 const distance=(p,q)=>Math.abs(p[0]-q[0])+Math.abs(p[1]-q[1])
 function valid(p,obstacles=walls){
   return Array.isArray(p)&&p.length===2&&p.every(Number.isInteger)&&p[0]>=0&&p[1]>=0&&p[0]<W&&p[1]<H&&!obstacles.has(String(p))
 }
 function find(start,goal,obstacles=walls){
    if(!valid(start,obstacles)||!valid(goal,obstacles))return null
    const list=[[start]],seen=new Set([String(start)])
    for(let j=0;j<list.length;j++){
      const path=list[j],from=path.at(-1)
      if(same(from,goal))return path.slice(1)
      for(const d of dirs){
        const p=[from[0]+d[0],from[1]+d[1]]
        if(valid(p,obstacles)&&!seen.has(String(p))){
          list.push([...path,p]);seen.add(String(p))
        }
      }
    }
    return null
 }
 function init(){
   return {tick:0,phase:'run',focus:0,points:0,shake:0,following:false,
     vehicles:spawn.map((pos,j)=>({id:j+1,pos:[...pos],from:[...pos],routes:[],angle:0,changed:-10})),
     posts:pads.map(pos=>({pos:[...pos],hold:0,lit:false})),hp:3,cover:true,firstMove:null,
     notice:'让护卫车紧跟，先派维修车开往左上方中继塔。',until:140,sounds:[],shot:null,history:[]}
 }
 function say(s,t){s.notice=t;s.until=s.tick+51}
 function drive(s,goal){
    if(s.phase!=='run')return false
    const actor=s.vehicles[s.focus],route=find(actor.pos,goal)
    if(!route){
       actor.routes=[]
       if(actor.id===2)s.following=false
       say(s,'目标不可达 · 已停车，请改选空地。')
       return false
    }
    actor.routes=route
    if(actor.id===2)s.following=false
    s.history.push([s.tick,actor.id-1,...goal])
    say(s,(actor.id===2?'护卫车':'维修车')+(route.length?' · 规划路径 '+route.length+' 格':' · 原地驻守'))
    return true
 }
 function advance(s){
   // All requests observe the same pre-move grid. Ties are resolved by vehicle number.
   const before=new Set(s.vehicles.map(v=>String(v.pos)))
   const actors=[...s.vehicles].sort((a,b)=>a.id-b.id)
   if(s.following){
      const [a,b]=actors
      const path=find(b.pos,a.pos)
      b.routes=path&&path.length>1?path.slice(0,-1):[]
   }
   for(const car of actors){
     if(!car.routes.length)continue
     const dest=car.routes[0]
     if(before.has(String(dest))){
       if(car.id===1&&s.following){
         const [a,b]=actors
         const other=dirs.map(d=>[b.pos[0]+d[0],b.pos[1]+d[1]]).find(q=>valid(q)&&!same(q,a.pos)&&!a.routes.some(p=>same(p,q)))
         if(other)b.routes=[other]
       }else say(s,'前方有友车占位，挪开它或开启跟随。')
       continue
     }
     if(!valid(dest)||distance(dest,car.pos)!==1){car.routes=[];continue}
     car.changed=s.tick;car.from=car.pos;car.pos=car.routes.shift()
     car.angle=Math.atan2(car.pos[1]-car.from[1],car.pos[0]-car.from[0])
     before.add(String(car.pos))
   }
 }
 function step(s){
   if(s.phase!=='run')return
   s.tick++;s.sounds=[];s.shake=Math.max(0,s.shake-1)
   if(s.firstMove===null&&s.vehicles.some(v=>v.routes.length))s.firstMove=s.tick
   if(s.firstMove!==null&&(s.tick-s.firstMove)%9===0)advance(s)
   const repair=s.vehicles.find(v=>v.id===1),patrol=s.vehicles.find(v=>v.id===2)
   const delta=distance(repair.pos,patrol.pos)
   s.cover=delta<=2
   for(const post of s.posts){
     if(post.lit)continue
     if(same(repair.pos,post.pos)){
       post.hold++
       if(post.hold===60){
         post.lit=true;s.points+=250;s.sounds.push('pickup')
         say(s,s.posts.every(p=>p.lit)?'双塔已上线，向右侧白色箭头撤离。':'已接通一塔，前往另一座。')
       }
     }else post.hold=0
   }
   if(s.tick%100===20)s.sounds.push('warn')
   if(s.tick%100===40){
     s.shot={step:s.tick,blocked:s.cover,aim:[...repair.pos]}
     if(s.cover){s.points+=30;s.sounds.push('beam');say(s,'护卫车拦截成功。')}
     else{s.hp--;s.shake=5;s.sounds.push('hurt');say(s,'维修车遭袭！让护卫车进入两格内。')}
   }
   if(!s.hp||s.tick>=limit)s.phase='lost'
   else if(same(repair.pos,exit)&&s.posts.every(p=>p.lit)){
      s.phase='won';s.points+=Math.ceil((limit-s.tick)/4)+s.hp*100
   }
 }
 return {W,H,exit,pads,walls,valid,same,distance,find,init,drive,step,advance,limit}
})()
if(typeof module!=='undefined')module.exports=Relay
