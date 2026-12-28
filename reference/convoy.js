(()=>{
 const {$,c,plate,icon,arc,glow,label,circle,line}=Board,M=Relay
 const amber='#ffcf61',aqua='#8dfff3',red='#ff633d',blue='#083550'
 const point=Canyon.center,cell=Canyon.cell
 let hover=null,lastState=null,snappedThrough=-1
 const drawn=[]
 const reduce=matchMedia('(prefers-reduced-motion: reduce)')
 function ui(s,mode){
   $('clock').textContent='第 '+s.tick+' 步'
   $('coords').textContent='维修车 ('+s.vehicles[0].pos+') · 护卫车 ('+s.vehicles[1].pos+')'
   const left=(40-s.tick%100+100)%100
   $('risk').textContent=s.phase!=='run'?'行动结束':!left?'巡逻机开火':'距开火 '+(left/20).toFixed(2)+' 秒'
   $('risk').style.color=left<=20&&!s.cover?red:amber
   $('single').disabled=mode!=='paused'
   for(const k of ['guard','repair','follow','stop','goA','goB','goExit'])$(k).disabled=!Board.active
   for(const [i,k] of ['goA','goB'].entries()){
      const post=s.posts[i]
      $(k).textContent='AB'[i]+' 塔'+(post.lit?' · 在线':post.hold?' '+post.hold+'/60':'')
      $(k).classList.toggle('lit',post.lit)
   }
   $('stat0').textContent=s.hp+'/3'
   $('stat1').textContent=s.posts.filter(p=>p.lit).length+'/2'
   $('stat2').textContent=Math.ceil((M.limit-s.tick)/20)+' s'
   $('stat3').textContent=s.cover?'就位':'脱离'
   $('stat3').style.color=s.cover?aqua:red
   $('repair').setAttribute('aria-pressed',String(s.focus===0))
   $('guard').setAttribute('aria-pressed',String(s.focus===1))
   $('follow').setAttribute('aria-pressed',String(s.following))
   $('follow').textContent=s.following?'取消跟随':'护卫跟随'
   $('message').textContent=s.phase==='won'?'两座中继塔已接通，维修车安全撤离。':s.phase==='lost'?(s.hp?'时间耗尽 · 点重开再试。':'耐久耗尽 · 试试 F 护卫跟随。'):
   mode==='paused'?(s.notice.includes('不可达')?s.notice:'暂停布令 · 青色地块为护卫范围，可单步推进。'):s.tick<s.until?s.notice:
   s.posts.every(p=>p.lit)?'双塔在线，维修车前往右侧白色箭头。':s.cover?'保持护卫距离，在中继塔驻守三秒。':'注意红色瞄准线，让护卫车靠近维修车。'
 }
 function paint(s,t,mode){
    c.drawImage(Board.textures.canyon,0,0,1280,720)
    if(mode==='paused'){
       const [x,y]=s.vehicles[1].pos
       for(let u=x-2;u<=x+2;u++)for(let v=y-2;v<=y+2;v++){
          if(!M.valid([u,v])||Math.abs(x-u)+Math.abs(y-v)>2)continue
          const [a,b]=point([u,v])
          plate(a-37,b-37,74,74,'#08575353',6,'#99fffabf')
       }
    }
    if(hover&&Board.active){
       const [hx,hy]=point(hover)
       const valid=M.valid(hover)
       plate(hx-38,hy-38,76,76,valid?'#ffe88e33':'#d9382666',7,valid?amber:red)
       label(hover.join(','),hx,hy+27,valid?amber:'#ffbb9d',15)
    }
    const repair=s.vehicles[0]
    const time=s.tick%100,warning=time>=20&&time<40
    const drone=[620+330*Math.sin(t*.63),78+27*Math.sin(t*1.1)]
    const color=s.cover?aqua:red
    const target=point(repair.pos)
    for(let i=0;i<2;i++){
       const p=s.posts[i],[x,y]=point(p.pos)
       circle(x,y,36,null,'#221e20b6',5)
       if(p.lit)glow(x,y,71,aqua)
       arc(x,y,38,p.hold/60,p.lit?aqua:amber,6)
       label((i?'B':'A')+(p.lit?' · 在线':p.hold?' · '+p.hold+'/60':' · 3 秒'),x,y-57,p.lit?aqua:amber,18)
    }
    if(s.posts.every(p=>p.lit)){glow(...point(M.exit),65,aqua);label('撤离',1160,268,aqua)}
    else label('出口',1160,268,'#ffe6c8',16)
    const pts=[]
    if(lastState!==s){snappedThrough=-1;hover=null}
    if(mode==='paused')snappedThrough=s.tick
    lastState=s
    for(const v of s.vehicles){
       const progress=mode!=='run'||reduce.matches||v.changed<=snappedThrough?1:Math.min(1,(s.tick-v.changed+1)/8)
       const xy=point(v.pos),old=point(v.from)
       const cursor=xy.map((n,i)=>old[i]+(n-old[i])*progress)
       pts.push(cursor);drawn[v.id-1]=cursor
       const col=v.id===1?amber:aqua
       let last=cursor
       for(const step of v.routes){
          const p=point(step)
          line(...last,...p,blue,5);line(...last,...p,col,3,[8,5]);circle(...p,5,col,blue,1)
          last=p
       }
       if(v.routes.length)circle(...last,19,null,col,3)
    }
    if(s.cover)line(...pts[0],...pts[1],aqua,3,[6,8])
    if(warning){
       line(...drone,...target,'#c6242080',11);line(...drone,...target,'#ffe8b6',3,[11,9])
       arc(...target,43,(time-19)/20,red,6)
    }
    if(s.shot&&s.tick-s.shot.step<9){
       const to=point(s.shot.aim)
       line(...drone,...to,s.shot.blocked?aqua:red,7);if(s.shot.blocked)line(...pts[1],...drone,aqua,6)
       glow(...to,68,color)
    }
    for(let j=0;j<2;j++){
       const v=s.vehicles[j],p=pts[j],col=j?aqua:amber
       if(s.focus===j)circle(...p,36,'#ffffff44',col,4)
       icon(j?'guard':'repair',...p,92,v.angle)
       label(j?'2':'1',p[0]-25,p[1]+24,col,15)
    }
    icon('sweep',...drone,90,Math.atan2(target[1]-drone[1],target[0]-drone[0]))
    if(warning)label(s.cover?'拦截就绪':'即将遭袭',drone[0],drone[1]+50,color,18)
    if(mode==='paused')label('暂停布令',640,31,amber)
 }
 function order(s,action){
    if(action<2)s.focus=action
    if(action===2)M.drive(s,s.vehicles[s.focus].pos)
    if(action===3){
      s.following=!s.following;s.vehicles[1].routes=[];s.focus=0
      s.until=s.tick+42;s.notice=s.following?'护卫已跟随。选中任一中继塔出发。':'改为手动控制护卫车。'
    }
 }
 Board.start({map:'canyon',assets:['repair','guard','sweep'],hz:20,ordersOnPause:true,
    enter:'驶入峡谷',create:M.init,ui,paint,step:M.step,replay:s=>DemoRoutes.canyon(M,s),solo:s=>DemoRoutes.canyon(M,s,false),success:'双塔在线 · 撤离成功',fail:'接力中断',
    end:s=>'中继塔 '+s.posts.filter(p=>p.lit).length+'/2　·　耐久 '+s.hp+'/3　·　用时 '+(s.tick/20).toFixed(1)+' 秒',
    manual:'<p><strong>第一步</strong>　按 F 或点击「护卫跟随」。接着选维修车，点击 A 塔、B 塔和右侧出口。岩石不能穿过，自动按四向最短路绕行。</p><p><strong>中继站</strong>　每座塔需连续驻守 3 秒，提前离开会清零。护卫车只能防御，不能接通塔。</p><p><strong>巡逻机</strong>　瞄准线持续 1 秒，护卫车必须在射击时距离维修车不超过两格，按横向与纵向距离之和计算。每次未能拦截会掉 1 点耐久。</p><p>90 秒内完成任务。空格暂停后仍可下令。两车争格时 1 号优先，若前方被友车挡住可改变路线或启用跟随。</p>',
    ready(){
      ['repair','guard','stop','follow'].forEach((id,j)=>$(id).onclick=()=>{if(Board.active)order(Board.state,j)})
      ;['goA','goB','goExit'].forEach((id,j)=>$(id).onclick=()=>{
         if(!Board.active)return
         Board.state.focus=0
         M.drive(Board.state,j<2?M.pads[j]:M.exit)
      })
    },
    key(s,k){const idx=['Digit1','Digit2','KeyS','KeyF'].indexOf(k);if(idx>=0)order(s,idx)},
    pointer(s,e,p){
       if(e==='pointerleave'||e==='pointercancel'){hover=null;return}
       if(e==='pointermove'){const [x,y]=cell(p);hover=x>=0&&x<M.W&&y>=0&&y<M.H?[x,y]:null}
       if(e!=='pointerdown'||p.button!==0)return
       const grid=cell(p)
       let unit=lastState===s?drawn.findIndex(([x,y])=>Math.hypot(p.x-x,p.y-y)<=34):-1
       if(unit<0)unit=s.vehicles.findIndex(v=>M.same(v.pos,grid))
       if(unit>=0)order(s,unit)
       else M.drive(s,grid)
    }
 })
})()
