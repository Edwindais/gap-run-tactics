const Campaign=(()=>{
'use strict'
const $=id=>document.getElementById(id),M=Tactics,D=Display
const id=new URLSearchParams(location.search).get('mission')==='forge'?'forge':'ice'
const ice=id==='ice',cfg=M.maps[id],touch=matchMedia('(pointer:coarse)').matches
const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
const dialogs=[$('guide'),$('restart'),$('finish')]
let s=M.create(id),selected=1,loaded=false,lastTime=null,clock=0,partial=0,speed=1,replay=null,which=0,history=[],noteTimer=0,audio=null,mute=true,trail=[],backToPlay=false,oldState=''
const goals=ice?[['1A','A 塔'],['1B','B 塔'],['1E','出口'],['2N','北闸'],['2S','南闸']]:
 [['1A','A 塔'],['1B','B 塔'],['1E','出口'],['2C2','西电站'],['2C1','东电站'],['1H1','西避难'],['1H2','东避难']]
function msg(txt,ms=1750){
 clearTimeout(noteTimer);$('toast').textContent=txt;$('toast').hidden=false
 noteTimer=setTimeout(()=>{$('toast').hidden=true},ms)
}
function sfx(kind){
 if(!audio||mute)return
 const prof={warn:[.21,1850,300],arm:[.3,650,3900],power:[.22,470,2600],tower:[.48,860,4400],guard:[.29,2600,410],damage:[.43,680,90],won:[.36,1100,4100],lost:[.51,1090,75],tap:[.06,2900,990]}[kind]
 if(!prof)return
 const [duration,h1,h2]=prof
 const buffer=audio.createBuffer(1,Math.floor(duration*audio.sampleRate),audio.sampleRate)
 const ar=buffer.getChannelData(0)
 for(let i=0;i<ar.length;i++)ar[i]=(Math.random()*2-1)*Math.min(i/36,1)*Math.pow(1-i/ar.length,1.8)
 const src=audio.createBufferSource(),vol=audio.createGain(),filter=audio.createBiquadFilter()
 filter.type=kind==='damage'?'lowpass':'bandpass';filter.Q.value=1.4
 filter.frequency.setValueAtTime(h1,audio.currentTime)
 filter.frequency.exponentialRampToValueAtTime(h2,audio.currentTime+duration)
 src.buffer=buffer;vol.gain.value=kind==='tap'?.15:.42
 src.connect(filter).connect(vol).connect(audio.destination);src.start()
}
function write(el,str){if(el.textContent!==str)el.textContent=str}
function stat(){
 const dist=M.dist(s.units[0].p,s.units[1].p),delta=s.next-s.t,warn=delta<=(ice?30:60)
 const count=Number(s.A===60)+Number(s.B===60)
 const playing=s.phase==='play',auto=replay!==null
 const snapshot=[s.t,s.A,s.B,s.cell,s.charge,s.hp,s.paused,dist,selected,s.follow,s.armed,s.phase,auto,loaded,s.advice,s.until,speed,s.actions.length].join('|')
 if(snapshot===oldState)return
 oldState=snapshot
 $('pause').disabled=!loaded||!playing
 write($('pause'),!s.paused?'暂停布令':s.t||auto?'继续行动':'开始行动')
 $('step').disabled=!loaded||!s.paused||!playing
 $('speed').disabled=!loaded||!playing
 write($('speed'),speed+'×')
 write($('time'),((cfg.limit-s.t)/20).toFixed(1)+'s')
 $('time').style.color=(cfg.limit-s.t<200)?'var(--hot)':''
 write($('distance'),dist+' 格')
 $('distance').style.color=dist<=2?'var(--teal)':'var(--hot)'
 write($('tick'),'第 '+s.t+' 步')
 write($('coords'),'1 号 ('+s.units[0].p+')　2 号 ('+s.units[1].p+')')
 $('hearts').setAttribute('aria-label','剩余 '+s.hp+' 点耐久')
 Array.from($('hearts').children).forEach((el,i)=>el.classList.toggle('empty',i>=s.hp))
 for(const n of ['A','B']){
  const isOn=s[n]===60
  $('node'+n).classList.toggle('on',isOn)
  const duration=ice?60:40
  $('fill'+n).style.width=Math.min(100,100*s[n]/duration)+'%'
  write($('tag'+n),ice?n==='A'?'双车同步压闸':'东岸驻守':isOn?'热浪同步完成':s[n]===40?'保持就绪，等待热浪':'维修车驻守 2 秒')
  write($('percent'+n),isOn?'在线':s[n]+'/'+duration+' 步')
 }
 write($('bonus'),s.t<=cfg.target?'★ 满耐久　★ '+cfg.target/20+' 秒内撤离':'速通时间已过，仍可争取撤离星')
 write($('phase'),(auto?'回放 · ':'')+(!playing?'已结束':s.paused?s.t===0?'部署中 · 时间静止':'战术暂停':'行动中'))
 write($('goalCount'),count+' / 2 在线')
 const countdown=Math.max(0,delta)
 write($('counter'),(countdown/20).toFixed(2)+'s')
 $('danger').classList.toggle('warn',warningActive())
 $('meter').style.width=Math.min(100,countdown*100/cfg.period)+'%'
 write($('hazard'),ice?(warn?'锁定警报':'距巡逻开火'):(warn?'热浪逼近':'距下次热浪'))
 const secured=M.cover(s)
 write($('safety'),ice?(secured?'两格内 · 可拦截':'间距过大 · 会受击'):M.safe(s)?'避难中 · 不会受伤':s.armed?(secured?'护盾生效范围内':'盾外 · 请靠近'):(s.cell?'护盾待命 · 警报时开启':'电量空 · 请补能'))
 write($('objective'),count===2?'驶向东侧出口':ice?(!s.gate?'双车分守，打开一座桥':'过'+(s.gate==='N'?'北':'南')+'桥，接通 B 塔'):count?'同步最后一座塔':s.armed?'保持护盾范围':'带盾迎浪，激活任一塔')
 const guide=M.status(s)
 const plain=ice?'1 号去 A，2 号选北闸或南闸。两车同时停稳 3 秒开桥。北稳南快，开桥前不要按 F。':'初始 1 格电，可先接塔或补电。1 号驻塔 2 秒，2 号靠近，热浪前 3 秒按 Q 开盾。'
 write($('guidance'),!s.t&&!s.actions.length?plain:guide)
 for(const j of [1,2]){
  const u=s.units[j-1]
  $('select'+j).disabled=auto||!playing||!loaded
  $('select'+j).setAttribute('aria-pressed',String(selected===j))
  write($('select'+j).querySelector('small'),u.blocked?'被挡':u.route.length?'约 '+(M.eta(s,u)/20).toFixed(1)+' 秒':j===2&&s.follow?'跟随中':j+' 号 · 驻守')
 }
 $('follow').setAttribute('aria-pressed',String(s.follow))
 $('follow').classList.toggle('caution',!!s.charge||!!s.link&&!s.gate)
 $('follow').firstChild.nodeValue=s.follow?'取消跟随 ':s.charge>0||s.link&&!s.gate?'跟随会中断 ':'护卫跟随 '
 for(const k of ['follow','stop'])$(k).disabled=!loaded||auto||!playing
 for(const el of $('quick').children){
   const dest=el.dataset.cmd.slice(1)
   el.disabled=auto||!playing||!loaded
   const done=s[dest]===60||s.gate===dest
   el.classList.toggle('link',done&&!dest.startsWith('C'))
   el.classList.toggle('lock',dest==='E'&&count<2||ice&&dest==='B'&&!s.gate)
   const label=el.dataset.title
   const station=dest==='A'||dest==='B'
   let text=label
   if(station){
     el.style.setProperty('--held',Math.min(100,100*s[dest]/(ice?60:40))+'%')
     el.classList.add('station')
     if(done)text=dest+' 在线'
     else if(s[dest]>0)text=dest+' '+(s[dest]===40&&!ice?'就绪':(s[dest]/20).toFixed(2)+'s')
   }
   write(el,text)
 }
 if(!ice){
  $('pulse').disabled=!playing||auto||!loaded||s.armed||!s.cell||!warn
  $('pulse').classList.toggle('live',s.armed||!!s.cell&&warn)
  $('pulse').firstChild.nodeValue=s.armed?'护盾已开 ':warn?'立即开盾 ':'护盾待命 '
  write($('charge'),s.charge?'补能 '+(s.charge/20).toFixed(2)+' / 2s':'电量 '+s.cell+' / 2')
  $('power').style.width=((s.cell+s.charge/40)*50)+'%'
 }
 const approaching=s.units[0].route.at(-1)
 const late=!ice&&approaching&&['A','B'].includes(M.tile(s,approaching))&&M.eta(s,s.units[0])+39>delta
 const detail=s.advice&&s.t<s.until?s.advice:late?'按当前路线赶不上本波同步，请注意避险。':touch?'先选车再点格子，或直接点目标派车。':ice?'空格暂停 · 两车距离 ≤ 2 格可自动拦截 · 青色为保护范围':'空格暂停 · 热浪前 3 秒可按 Q · 2 号独立驻站 2 秒补 1 格电'
 write($('log'),auto?'按原输入复演，暂停后仍可单步。重开可退出。':s.units.some(u=>u.blocked)?guide:detail)
}
function warningActive(){return s.next-s.t<=(ice?30:60)}
function showEvents(from){
 for(const e of s.events.slice(from)){
  sfx(e[1])
  if(['damage','power','tower'].includes(e[1])||e[1]==='guard'&&!ice)msg(e[2],1700)
 }
}
function send(cmd){
 if(!loaded||replay||s.phase!=='play')return
 const before=s.events.length
 const ok=M.act(s,cmd)
 showEvents(before)
 if(!ok){msg(s.advice);stat();return}
 if(cmd==='F')selected=1
 else if(cmd!=='Q')selected=Number(cmd[0])
 if(cmd==='F'||cmd==='Q'||s.advice.includes('未接通'))msg(s.advice)
 else{clearTimeout(noteTimer);$('toast').hidden=true}
 sfx('tap');stat()
}
function select(which){
 if(!replay&&s.phase==='play'){selected=which;stat();sfx('tap')}
}
function toggle(force){
 if(!loaded||s.phase!=='play')return
 s.paused=typeof force==='boolean'?force:!s.paused
 lastTime=null;stat()
}
function goHome(){
 for(const d of dialogs)if(d.open)d.close()
}
function reset(saved=null){
 goHome();s=M.create(id);selected=1;speed=1;clock=0;lastTime=null;partial=0;oldState=''
 D.clear();trail=[];replay=saved;which=0
 clearTimeout(noteTimer);$('toast').hidden=true
 if(saved){s.paused=false;msg('正在复演上一局')}
 stat()
}
function finish(){
 const success=s.phase==='won',auto=!!replay
 if(!auto)history=s.actions.map(x=>x.slice())
 $('flag').textContent=(auto?'回放完成　·　':'')+cfg.no+'　/　'+cfg.name
 write($('outcome'),s.over)
 write($('stars'),success?'★'.repeat(s.stars)+'☆'.repeat(3-s.stars):'')
 write($('summary'),'在线 '+(Number(s.A===60)+Number(s.B===60))+'/2　·　耐久 '+s.hp+'/3　·　'+(s.t/20).toFixed(2)+' 秒')
 let suggestion
 if(success){
  suggestion='成功撤离　'+(s.hp===3?'✓':'—')+' 满耐久　'+(s.t<=cfg.target?'✓':'—')+' 用时 ≤ '+(cfg.target/20)+' 秒'
  if(!auto){
   try{
    const key='gap-run-v2-'+id,prev=JSON.parse(localStorage.getItem(key))
    const best={t:Math.min(prev?.t||Infinity,s.t),stars:Math.max(s.stars,prev?.stars||0)}
    localStorage.setItem(key,JSON.stringify(best))
   }catch{}
  }
 }else if(ice){
   suggestion=!s.gate?'先派 1 号驻守 A，手动派 2 号去北闸，两车同时停稳 3 秒。过早按 F 会中断压闸。':s.B!==60?'桥已通。按 F 集结后再派维修车去 B 塔，驻满 60 步再出发。':'两塔都已接通。选中 1 号驶往东侧出口。'
 }else{
   suggestion=s.A===60&&s.B===60?'两塔都已激活，及时撤往出口。':!s.cell?'派 2 号去西电站驻守 40 步，电量 2/2 再按 F。维修车可在避难所等待。':'让维修车在塔上停满 40 步，护卫进入两格范围。热浪来前 3 秒开盾。'
 }
 write($('debrief'),suggestion)
 const records=s.events.map(e=>[e[0],e[2]]).concat(s.actions.map(e=>[e[0],'指令 '+e[1]]))
 records.sort((a,b)=>a[0]-b[0])
 $('journal').replaceChildren(...records.map(([step,txt])=>{const li=document.createElement('li');li.textContent='第 '+step+' 步　'+txt;return li}))
 $('finish').querySelector('details').open=false
 $('advance').textContent=success&&ice?'下一关':'返回选关'
 $('advance').href=success&&ice?'?mission=forge':'../index.html'
 $('finish').showModal()
}
function advance(single=false){
 if(s.phase!=='play'||s.paused&&!single)return
 if(replay){
   while(which<replay.length&&replay[which][0]===s.t)M.act(s,replay[which++][1])
 }
 const old=s.events.length
 M.step(s,single);showEvents(old)
 if(!reduce){
  for(const v of s.units)if(s.t-v.moved<7&&s.t%2===0){
    const [x,y]=D.point(v.previous)
    trail.push({x:x+(Math.random()-.5)*24,y:y+(Math.random()-.5)*24,life:1})
  }
  for(const p of trail){p.life-=.075;p.y-=1.15}
  trail=trail.filter(p=>p.life>0)
 }
 if(s.phase!=='play'){clearTimeout(noteTimer);$('toast').hidden=true;finish();stat()}
}
function frame(ts){
 const dt=lastTime==null?0:Math.max(0,(ts-lastTime)/1000)
 lastTime=ts
 if(!s.paused&&s.phase==='play'){
   partial+=dt*20*speed
   let budget=40
   while(partial+1e-7>=1&&budget-->0&&s.phase==='play'){advance();partial--}
 }
 if(!s.paused||!s.t)clock+=Math.min(.07,dt)
 stat()
 D.paint(s,selected,clock,trail)
 requestAnimationFrame(frame)
}
function single(){if(loaded&&s.paused){advance(true);stat()}}
function modal(d){
 if(!loaded||s.phase!=='play')return
 backToPlay=!s.paused;toggle(true);d.showModal()
}
function closePanel(d){
 if(d.open)d.close()
 if(backToPlay&&!document.hidden)toggle(false)
 backToPlay=false
}
document.body.classList.toggle('forge',!ice)
document.title=cfg.name+' · 风口接力'
$('no').textContent=cfg.no;$('name').textContent=cfg.name
$('next').textContent=ice?'挑战熔炉':'返回选关'
$('next').href=ice?'?mission=forge':'../index.html'
$('energy').hidden=ice
$('hazard').textContent=ice?'距巡逻开火':'距下次热浪'
$('rules').innerHTML=(ice?
 '<p><b>分守两处。</b> 派 1 号到 A 塔，2 号手动派到北闸或南闸。两车同时原地驻守 3 秒，A 塔上线，一座桥永久开放。跟随中的护卫不能独立压闸。</p><p><b>选桥。</b> 北闸距离 A 塔两格，能拦截巡逻机。南桥的路更短，但压闸时失去保护。巡逻机首次在 4.1 秒开火，之后每 5 秒一次。看准时机也能满耐久走南桥。</p><p><b>撤离。</b> 开桥后可按 F 重新集结。1 号过桥，在 B 塔驻守 3 秒，再去东侧出口。保护按两车横纵距离之和计算，两格内有效。</p>':
 '<p><b>补能。</b> 只有一格起始电量。手动派 2 号停在西电站或东电站 2 秒，每次补一格，最多两格。提前按 F 会停止充电。1 号可先去任意塔。</p><p><b>同步。</b> 每 8 秒一波热浪。1 号在塔上停满 2 秒，保持两车曼哈顿距离不超过两格。只在热浪前 3 秒能按 Q 消耗一格电量开启护盾。热浪抵达时同时满足以上条件，塔才会接通。</p><p><b>避险。</b> 护盾跟着护卫车移动。未受保护会损失 1 点耐久，1 号可在避难所躲过一波但不能接塔。同步两塔后，立即派 1 号到东侧出口。</p>')+
 '<p><b>控制。</b> 数字 1、2 选车，点击地图派路，S 驻守，F 切跟随，空格暂停，句号单步。地图下方可切换速度。快捷目标会直接调度对应车辆，橙色为维修车，青色为护卫车。两车在窄道互挡时，让一辆先退到旁边。按步号记录，1 秒等于 20 步。</p><p><b>星级。</b> 撤离、满耐久、用时不超过 '+cfg.target/20+' 秒各一星。重看本局使用同一规则和原输入。</p>'
$('helpTitle').textContent=cfg.name+' · 行动指南'
for(const [cmd,title] of goals){
 const b=document.createElement('button')
 b.dataset.cmd=cmd;b.dataset.title=title;b.className='t'+cmd[0]
 b.textContent=title;b.title='派 '+cmd[0]+' 号去'+title
 b.onclick=()=>{
   send(cmd)
 }
 $('quick').append(b)
}
$('sound').onclick=async()=>{
 try{if(!audio)audio=new AudioContext();if(audio.state==='suspended')await audio.resume()
 mute=!mute;write($('sound'),mute?'音效关':'音效开');sfx('tap')}catch{msg('浏览器未启用声音，仍可继续游戏。')}
}
$('follow').onclick=()=>send('F')
$('stop').onclick=()=>send(selected+'!')
$('select1').onclick=()=>select(1);$('select2').onclick=()=>select(2)
$('pause').onclick=()=>toggle()
$('step').onclick=single
$('pulse').onclick=()=>send('Q')
$('speed').onclick=()=>{speed=speed===1?2:speed===2?.5:1;stat()}
$('help').onclick=()=>modal($('guide'))
$('guide').addEventListener('close',()=>closePanel($('guide')))
$('retry').onclick=()=>{if(replay)reset();else modal($('restart'))}
$('cancel').onclick=()=>closePanel($('restart'))
$('restart').oncancel=e=>{e.preventDefault();closePanel($('restart'))}
$('confirm').onclick=()=>{backToPlay=false;reset()}
$('again').onclick=()=>reset()
$('replay').onclick=()=>reset(history.map(x=>x.slice()))
$('finish').oncancel=e=>e.preventDefault()
$('arena').onpointerdown=e=>{
 if(e.button!==0||!loaded||replay||s.phase!=='play')return
 D.clear()
 const {id,p}=D.hit(e,s)
 if(id>=0)select(id+1)
 else if(p[0]>=0&&p[0]<14&&p[1]>=0&&p[1]<8)send(selected+'@'+p)
}
$('arena').onpointermove=e=>{
 if(e.pointerType==='touch'||replay)return
 const p=D.hit(e,s).p
 D.hover(p[0]>=0&&p[0]<14&&p[1]>=0&&p[1]<8?p:null)
}
$('arena').onpointerleave=D.clear
$('arena').oncontextmenu=e=>e.preventDefault()
window.addEventListener('keydown',e=>{
 if(e.repeat||e.metaKey||e.ctrlKey||e.altKey||!loaded||dialogs.some(d=>d.open))return
 switch(e.code){
  case 'Space':e.preventDefault();toggle();break
  case 'KeyF':send('F');break
  case 'KeyS':send(selected+'!');break
  case 'KeyQ':if(!ice)send('Q');break
  case 'Digit1':case 'Digit2':select(e.code==='Digit1'?1:2);break
  case 'Period':single();break
  case 'Escape':toggle(true);break
 }
})
document.addEventListener('visibilitychange',()=>{if(document.hidden){toggle(true);backToPlay=false}})
stat()
D.init(id).then(()=>{
 loaded=true;$('loading').hidden=true;stat()
 requestAnimationFrame(frame)
}).catch(()=>write($('loading'),'地图未加载。请解压整个题包，保留 challenge 和 reference 的相对位置。'))
return {get state(){return s},get loaded(){return loaded},get selected(){return selected}}
})()
