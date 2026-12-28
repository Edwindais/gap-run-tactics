/* Local input, sound effects and fixed-step frame driver. */
const Board=(()=>{
 const $=id=>document.getElementById(id)
 const canvas=$('field'),c=canvas.getContext('2d'),W=1280,H=720
 const modal=document.querySelector('dialog')
 const textures={},keys=new Set()
 let game,s,mode='loading',last=0,remaining=0,elapsed=0,fx=null,muted=true,best=0,key,demo=null
 const low=matchMedia('(prefers-reduced-motion: reduce)')
 const touch=matchMedia('(pointer:coarse)').matches
 const xy=e=>{const r=canvas.getBoundingClientRect();return {x:(e.clientX-r.left)/r.width*W,y:(e.clientY-r.top)/r.height*H,button:e.button}}
 function circle(x,y,r,col,edge=null,w=2){
    c.beginPath();c.arc(x,y,r,0,Math.PI*2)
    if(col){c.fillStyle=col;c.fill()}
    if(edge){c.strokeStyle=edge;c.lineWidth=w;c.stroke()}
 }
 function arc(x,y,r,q,edge,w=3){
    c.beginPath();c.arc(x,y,r,-Math.PI/2,(q*2-.5)*Math.PI)
    c.lineWidth=w;c.strokeStyle=edge;c.stroke()
 }
 function line(x,y,X,Y,col,w=2,dash=[]){
    c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.strokeStyle=col;c.lineWidth=w;c.setLineDash(dash);c.stroke();c.setLineDash([])
 }
 function glow(x,y,r,col,intensity=.68){
    const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,col);g.addColorStop(1,col+'00')
    c.save();c.globalAlpha=intensity;c.fillStyle=g;c.fillRect(x-r,y-r,2*r,2*r);c.restore()
 }
 function plate(x,y,w,h,col,r=5,edge){
   c.beginPath();if(c.roundRect)c.roundRect(x,y,w,h,r);else c.rect(x,y,w,h)
   c.fillStyle=col;c.fill()
    if(edge){c.lineWidth=1.8;c.strokeStyle=edge;c.stroke()}
 }
 function label(msg,x,y,col='#fff4d6',size=20,fill='#041b2cd9'){
    c.save()
    c.font='bold '+size+'px system-ui,sans-serif';c.textBaseline='middle';c.textAlign='center'
    const w=c.measureText(msg).width+22
    x=Math.max(3+w/2,Math.min(W-w/2-3,x))
    y=Math.max(6+size/2,Math.min(H-8-size/2,y))
    if(fill)plate(x-w/2,y-size*.8,w,size*1.6,fill,6)
    c.fillStyle=col;c.fillText(msg,x,y);c.restore()
 }
 function icon(id,x,y,size,heading=null){
    const im=textures[id]
    if(heading===null)c.drawImage(im,x-size/2,y-size/2,size,size)
    else{
       const frame=((Math.round((heading+Math.PI/2)*12/Math.PI)%24)+24)%24
       c.drawImage(im,(frame%6)*234+.5,Math.floor(frame/6)*234+.5,233,233,x-size/2,y-size/2,size,size)
    }
 }
 function sound(kind){
    if(muted||!fx)return
    const profile={shot:[.082,1690,204,.19],beam:[.24,1960,190,.31],warn:[.085,420,1580,.3],pickup:[.28,1450,5400,.24],
        hurt:[.35,760,100,.64],burst:[.32,845,80,.61],swap:[.22,122,1600,.45],click:[.09,2900,870,.22]}[kind]
    if(!profile)return
    const [life,from,to,vol]=profile
    const buf=fx.createBuffer(1,Math.floor(fx.sampleRate*life),fx.sampleRate),v=buf.getChannelData(0)
    for(let i=0;i<v.length;i++)v[i]=(Math.random()*2-1)*Math.min(1,i/47)*(1-i/v.length)**2
    const src=fx.createBufferSource(),filter=fx.createBiquadFilter(),gain=fx.createGain()
    src.buffer=buf;filter.type='bandpass';filter.Q.value=.65
    filter.frequency.value=from;filter.frequency.exponentialRampToValueAtTime(to,fx.currentTime+life)
    gain.gain.value=vol;src.connect(filter).connect(gain).connect(fx.destination);src.start()
 }
 function pop(title,html){
    if(mode==='run')pause()
    $('heading').textContent=title;$('copy').innerHTML=html;modal.showModal()
 }
 function reset(first=false,watch=false){
    keys.clear();s=game.create();remaining=0;last=0;elapsed=0
    mode=first?'ready':'run';$('portal').hidden=!first
    demo=watch?game.replay:null
   $('watch').textContent='护卫演示';$('watch').hidden=!first||!game.replay
   $('solo').hidden=!first
    $('restart').textContent=demo?'结束演示':'重开'
   $('enter').disabled=false;$('enter').textContent=game.enter
   if(!first&&watch)s.example=true
    $('pause').textContent='暂停';$('pause').disabled=first
    game.stopInput?.()
    game.ui(s,mode)
 }
 function end(){
    keys.clear();game.stopInput?.();mode=s.phase
    const win=mode==='won'
    $('portal').hidden=false;$('pause').disabled=true
    $('chapter').textContent=win?'MISSION COMPLETE':'TRIAL ENDED'
    $('modalTitle').textContent=win?game.success:!s.hp?'维修车损毁':'撤离超时'
    $('desc').textContent=game.end(s)
    $('enter').textContent='再试一次'
    if(demo){
       $('chapter').textContent='演示结束'
       $('enter').textContent='自己挑战'
       $('restart').textContent='重开'
       demo=null
    }
    $('watch').hidden=!game.replay;$('solo').hidden=false
    if(win&&!s.example&&s.points>best){
       best=s.points
       try{localStorage.setItem(key,String(best))}catch{}
    }
 }
 function pause(){
    if(mode!=='run'&&mode!=='paused')return
    const stopped=mode==='run'
    mode=stopped?'paused':'run'
    $('pause').textContent=stopped?'继续':'暂停'
    keys.clear();last=0;game.stopInput?.()
    $('portal').hidden=!stopped||!!game.ordersOnPause
    $('watch').hidden=true;$('solo').hidden=true
    if(stopped){
      $('chapter').textContent='PAUSED'
      $('modalTitle').textContent='暂时停下'
      $('desc').textContent=game.pauseTip||'当前进度已冻结。'
      $('enter').textContent='继续'
    }
    game.ui(s,mode)
 }
 function frame(time){
    const dt=last?Math.max(0,(time-last)/1000):0;last=time
    if(mode==='run'){
      remaining+=dt*game.hz*(demo?1:game.speed?.()||1)
      // Bound work per draw without losing elapsed simulation steps.
      let budget=40
      while(remaining>=1&&budget-->0){
        if(demo){s.example=true;demo(s)}
        else game.step(s,keys)
        for(const effect of s.sounds||[])sound(effect)
        remaining--
        if(s.phase!=='run'){end();break}
      }
      game.ui(s,mode)
    }
    if(mode==='run'||mode==='ready'&&!low.matches)elapsed+=dt
    if(mode==='paused'&&game.ordersOnPause)game.ui(s,mode)
    if(demo)$('message').textContent=mode==='paused'?'演示已暂停 · 可单步查看或继续。':s.following?'护卫演示 · 观察两车距离与拦截时刻。':'单车对照 · 路线相同，护卫车不跟随。'
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,W,H)
    c.lineCap='round';c.lineJoin='round'
    c.save()
    if(s.shake&&mode==='run'&&!low.matches)c.translate(Math.sin(elapsed*75)*s.shake,Math.cos(elapsed*110)*s.shake)
    game.paint(s,elapsed,mode)
    c.restore()
    $('high').textContent=best?'最佳 '+best:'PIXELRELAY LAB'
    requestAnimationFrame(frame)
 }
 async function start(opts){
    game=opts;key='px-'+game.map+'-best'
    try{best=Number(localStorage.getItem(key))||0}catch{}
    $('guide').onclick=()=>pop('操作指南',game.manual+'<p><strong>布令</strong>　暂停后青色地块表示护卫车的保护范围。用单步检查下一步，或按空格继续。驻守键 S 清除选中车辆的移动路线。竖屏时可直接用塔名与出口按钮调度维修车。</p><p><strong>对照</strong>　护卫演示与单车对照使用相同的维修车指令。观察第 40、140、240 步的开火结果。</p>')
    $('close').onclick=()=>modal.close()
    $('sound').onclick=()=>{
      if(!fx)fx=new AudioContext()
      muted=!muted;$('sound').textContent=muted?'音效关':'音效开'
      if(!muted){fx.resume();sound('click')}
    }
    $('pause').onclick=pause
    $('restart').onclick=()=>{
      if(demo){reset();return}
      if(mode==='loading')return
      if(mode!=='run'&&mode!=='paused')return reset()
      pop('重新开始？','<p>本局会从初始状态开始，最佳成绩会保留。</p><button id="okay">确定重开</button>')
      $('okay').onclick=()=>{modal.close();reset()}
    }
    const watch=document.createElement('button')
    const solo=document.createElement('button'),row=document.createElement('div')
    row.className='trials';watch.id='watch';watch.hidden=true
    solo.id='solo';solo.hidden=true;solo.textContent='单车对照'
    row.append(watch,solo);$('portal').append(row)
    solo.onclick=()=>{if(loadedReplay()&&mode!=='paused'){reset(false,true);demo=game.solo}}
    $('single').onclick=()=>{
       if(mode!=='paused')return
       if(demo){s.example=true;demo(s)}else game.step(s,keys)
       if(s.phase!=='run')end()
       game.ui(s,mode)
    }
    watch.onclick=()=>{if(loadedReplay()&&mode!=='paused')reset(false,true)}
    function loadedReplay(){return game.replay&&mode!=='loading'}
    $('enter').onclick=()=>{if(mode==='paused')pause();else reset()}
    document.addEventListener('visibilitychange',()=>{if(document.hidden&&mode==='run')pause()})
    window.addEventListener('blur',()=>{keys.clear();game.stopInput?.()})
    document.addEventListener('keydown',e=>{
      if(e.metaKey||e.ctrlKey||e.altKey||modal.open)return
      if(e.code.startsWith('Arrow')||e.code==='Space')e.preventDefault()
      if(e.repeat)return
      if(mode==='ready'&&(e.code==='Enter'||e.code==='Space')){e.preventDefault();reset();return}
      if(e.code==='KeyP'||e.code==='Escape'||game.ordersOnPause&&e.code==='Space'){pause();return}
      if(!demo&&(mode==='run'||mode==='paused'&&game.ordersOnPause)){keys.add(e.code);game.key?.(s,e.code)}
    })
    document.addEventListener('keyup',e=>keys.delete(e.code))
    canvas.addEventListener('contextmenu',e=>e.preventDefault())
    for(let ev of ['pointerdown','pointermove','pointerup','pointercancel','pointerleave'])canvas.addEventListener(ev,e=>{
       if(demo||mode!=='run'&&!(mode==='paused'&&game.ordersOnPause))return
       if(ev==='pointerdown'&&e.button!==0)return
       if(ev==='pointerdown')canvas.setPointerCapture(e.pointerId)
       game.pointer?.(s,ev,xy(e),e)
    })
    try{
      await Promise.all([game.map,...game.assets].map(async name=>{
        const img=new Image();img.src='art/'+name+'.webp';await img.decode();textures[name]=img
      }))
      game.ready?.();reset(true);requestAnimationFrame(frame)
    }catch(e){$('desc').textContent='素材加载失败，请检查文件是否完整。';console.error(e)}
 }
 return {start,$,circle,line,plate,icon,glow,label,arc,canvas,c,textures,W,H,mobile:touch,sound,
   get active(){return !demo&&(mode==='run'||mode==='paused'&&game.ordersOnPause)},get state(){return s},get mode(){return mode}}
})()
