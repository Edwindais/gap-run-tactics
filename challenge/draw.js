/* The backdrop is Cycles-rendered; every interactive marker comes from the simulation. */
const Display=(()=>{
'use strict'
const M=Tactics,canvas=document.getElementById('arena'),g=canvas.getContext('2d')
const W=1280,H=720, art={},ink='#091a25',gold='#ffbd50',mint='#5ffaea',red='#ff6440',pearl='#fbf9e9'
const low=matchMedia('(prefers-reduced-motion: reduce)')
const point=([x,y])=>[120+x*80,80+y*80]
const grid=(x,y)=>[Math.floor((x-80)/80),Math.floor((y-40)/80)]
let hover=null,positions=[],last=null,snapped=-1
function panel(x,y,w,h,r,c,edge=null,weight=2){
 g.beginPath()
 if(g.roundRect)g.roundRect(x,y,w,h,r);else g.rect(x,y,w,h)
 if(c){g.fillStyle=c;g.fill()}
 if(edge){g.lineWidth=weight;g.strokeStyle=edge;g.stroke()}
}
function line(x,y,a,b,col,size=2,dash=[]){
 g.beginPath();g.moveTo(x,y);g.lineTo(a,b);g.strokeStyle=col;g.lineWidth=size
 g.setLineDash(dash);g.stroke();g.setLineDash([])
}
function circle(x,y,r,col,border=null,w=2,p=1){
 g.beginPath();g.arc(x,y,r,-Math.PI/2,Math.PI*(2*p-.5))
 if(col){g.fillStyle=col;g.fill()}
 if(border){g.lineWidth=w;g.strokeStyle=border;g.stroke()}
}
function halo(x,y,r,col){
 const a=g.createRadialGradient(x,y,0,x,y,r)
 a.addColorStop(0,col+'d0');a.addColorStop(1,col+'00');g.fillStyle=a;g.fillRect(x-r,y-r,2*r,2*r)
}
function tag(x,y,text,c,px=21,fill='#081925ea',edge=null){
 g.font='bold '+px+'px system-ui,"Microsoft YaHei",sans-serif'
 const w=g.measureText(text).width+19,h=px+12
 x=Math.min(W-5-w/2,Math.max(w/2+5,x));y=Math.min(H-4-h/2,Math.max(h/2+4,y))
 panel(x-w/2,y-h/2,w,h,7,fill,edge,1.5)
 g.fillStyle=c;g.textAlign='center';g.textBaseline='middle';g.fillText(text,x,y)
}
function sprite(c,id,x,y,size,angle){
 const f=((Math.round((angle+Math.PI/2)*12/Math.PI)%24)+24)%24
 c.drawImage(art[id],f%6*234+.5,Math.floor(f/6)*234+.5,233,233,x-size/2,y-size/2,size,size)
}
async function init(id){
 await Promise.all([id,'repair','guard','sweep'].map(async k=>{
  const img=new Image();img.src=(id===k?'art/':'../reference/art/')+k+'.webp'
  await img.decode();art[k]=img
 }))
 ;[1,2].forEach(n=>{
  const c=document.querySelector('#select'+n+' canvas').getContext('2d')
  sprite(c,n===1?'repair':'guard',50,50,117,n===1?-.35:Math.PI+.35)
 })
}
function hit(e,s){
 const b=canvas.getBoundingClientRect()
 const x=(e.clientX-b.left)*W/b.width,y=(e.clientY-b.top)*H/b.height
 const id=s===last?positions.findIndex(p=>Math.hypot(x-p[0],y-p[1])<=34):-1
 return {id:id>=0?id:s.units.findIndex(v=>M.same(v.p,grid(x,y))),p:grid(x,y)}
}
function dust(time,ice){
 if(low.matches)return
 for(let i=0;i<68;i++){
  const x=((i*319.93+time*(ice?22:14))%1330)-24
  const y=740-((i*147.18+time*(ice?-35-i%26:32+i%26)+1000000)%770)
  if(ice)circle(x,y,1.5+i%3*.42,'#ffffffad')
  else line(x,y,x+1,y-3-i%5,['#ffab4a98','#ff723568','#ffc081ab'][i%3],1.5)
 }
}
function bridge(s,t){
 for(const name of ['N','S']){
  const y=point(s.spots[name])[1],locked=s.gate!==name
  if(locked){
   panel(561,y-37,158,74,7,'#0c2238a8')
   for(let i=0;i<7;i++)line(578+18*i,y-25,557+18*i,y+23,'#ff784e9c',8)
   tag(640,y,s.gate?'封闭':'未通电','#ffbba3',18)
  }else{
   for(const d of [-1,1])line(556,y+d*35,724,y+d*35,mint,5)
   for(let j=0;j<4;j++){
    const x=572+((j*35+t*28)%140)
    for(let k of [-1,1])line(x,y+k*11,x+9,y,mint,5)
   }
  }
 }
}
function pads(s,t){
 for(const [k,pt] of Object.entries(s.spots)){
  if(k==='1'||k==='2')continue
  const [x,y]=point(pt),id=M.tile(s,pt)
  const tower=id==='A'||id==='B',exit=id==='E'
  const inactive=(exit&&(s.A!==60||s.B!==60))||(s.id==='ice'&&id==='B'&&!s.gate)||('NS'.includes(id)&&s.gate&&k!==s.gate)
  const live=tower?s[id]===60:exit?!inactive:id===s.gate
  let color=inactive?'#ced5d9':live?mint:tower||exit?gold:id==='H'?'#b6bbff':mint
  if(live)halo(x,y,65,mint)
  circle(x,y,32,'#0a2430ee',ink,6)
  circle(x,y,31,null,color,3)
  if(id==='C'){
   g.fillStyle=mint;g.beginPath();g.moveTo(x+5,y-22);g.lineTo(x-14,y+2);g.lineTo(x-2,y+2);g.lineTo(x-6,y+21);g.lineTo(x+15,y-5);g.lineTo(x+3,y-5);g.closePath();g.fill()
  }else if(id==='H'){
   line(x-15,y,x,y-13,color,5);line(x,y-13,x+15,y,color,5);line(x-10,y,x-10,y+11,color,4);line(x+10,y,x+10,y+11,color,4)
  }else if(exit){
   for(let i of [-10,3]){line(x+i-3,y-10,x+i+7,y,color,5);line(x+i+7,y,x+i-3,y+10,color,5)}
  }else{
   const gate=id==='N'||id==='S'
   g.font=gate?'bold 27px system-ui':'bold 35px Consolas,monospace';g.fillStyle=color;g.textAlign='center';g.textBaseline='middle';g.fillText(live?'✓':gate?(id==='N'?'北':'南'):k,x,y)
  }
  let str=tower?k+' 塔':({N:'北闸',S:'南闸',E:'出口',C1:'东电站',C2:'西电站',H1:'西避难',H2:'东避难'})[k]
  if(live)str+=' · '+(tower?'在线':'开放')
  if(tower&&!live&&s[k]>0){
    const max=s.id==='ice'?60:40
    circle(x,y,39,null,ink,9);circle(x,y,39,null,gold,6,s[k]/max)
    str+=' '+(s[k]===40&&max===40?'待热浪':s[k]+'/'+max+'步')
  }
  if(id==='C'&&s.charge>0&&M.same(s.units[1].p,pt)){
    circle(x,y,39,null,mint,6,s.charge/40);str='补能 '+s.charge+'/40步'
  }
  const yy=y+(id==='C'&&k==='C2'?54:-51)
  const compact=canvas.clientWidth<640
  if(compact&&['N','S'].includes(id))str=id==='N'?'北闸':'南闸'
  if(compact&&tower&&s[k]>0&&s[k]<60)str=k+' '+(s[k]===40&&s.id==='forge'?'就绪':(s[k]/20).toFixed(2)+'s')
  tag(x,yy,str,color,compact?26:19,ink+'f4',color)
 }
}
function paint(s,selected,elapsed,trail){
 if(s!==last){last=s;snapped=-1;hover=null}
 if(s.paused)snapped=s.t
 const ice=s.id==='ice',left=s.next-s.t,warning=left<=(ice?30:60)
 const t=low.matches?0:elapsed,hot=s.flash&&s.t-s.flash.t<12
 g.save();g.lineCap='round';g.lineJoin='round'
 g.drawImage(art[s.id],0,0,W,H)
 if(ice)bridge(s,t)
 const cx=point(s.units[1].p)
 if(s.paused||selected===2||s.armed){
   const [x,y]=s.units[1].p
   for(let i=x-2;i<=x+2;i++)for(let j=y-2;j<=y+2;j++){
     if(!M.open(s,[i,j])||M.dist([i,j],[x,y])>2)continue
     const [u,v]=point([i,j])
     panel(u-37,v-37,74,74,8,s.armed?'#05ffa853':ice?'#006a7e36':'#2aab9d29',ice?'#15616e87':'#6bffe997',1.7)
   }
 }
 if(!ice&&warning){
   const a=.09+.07*Math.sin(t*10)
   g.fillStyle='rgba(255,73,12,'+a+')';g.fillRect(0,0,W,H)
   for(const d of [1,-1]){
     const y=d>0?0:H,thick=50+1.6*(60-left)
     let fade=g.createLinearGradient(0,y,0,y+d*thick)
     fade.addColorStop(0,'#ff5315ae');fade.addColorStop(1,'#ff301200');g.fillStyle=fade;g.fillRect(0,y,W,d*thick)
   }
 }
 if(hot&&!ice){
   g.save();g.globalAlpha=.7*(1-(s.t-s.flash.t)/12)
   const r=(s.t-s.flash.t)*47+6
   for(const x of [0,W]){
    g.fillStyle=s.flash.ok?'#98fff435':'#ff894940'
    g.fillRect(x,0,(x?-1:1)*r,H)
    line(x+(x?-1:1)*r,0,x+(x?-1:1)*r,H,s.flash.ok?mint:gold,10)
   }g.restore()
 }
 pads(s,t)
  if(hover&&s.phase==='play'&&s.units.every(v=>!M.same(v.p,hover))){
  const [hx,hy]=point(hover)
  const actor=s.units[selected-1]
  const path=M.route(s,actor.p,hover)
  panel(hx-36,hy-36,72,72,6,path?'#fff6dc44':'#dc382255',path?pearl:red,3)
  if(path&&path.length){
   let p=point(actor.p)
   for(const grid of path){const q=point(grid);line(...p,...q,'#102735be',4,[6,7]);line(...p,...q,'#f6faffed',2,[6,7]);p=q}
  }
  tag(hx,hy+41,(path?path.length+' 格':'阻挡')+' · '+hover.join(','),pearl,15)
 }
 positions=s.units.map((u,j)=>{
  const ratio=(s.paused||low.matches||u.moved<=snapped||s.phase!=='play')?1:Math.min(1,(s.t-u.moved+1)/7)
  const dest=point(u.p),from=point(u.previous)
  return dest.map((n,i)=>from[i]+(n-from[i])*ratio)
 })
 for(let j=0;j<2;j++){
  let p=positions[j]
  const u=s.units[j],c=j?mint:gold
  for(let i=0;i<u.route.length;i++){
    const q=point(u.route[i])
    line(...p,...q,ink,8);line(...p,...q,c,4,[9,6])
    circle(...q,i===u.route.length-1?15:4,i===u.route.length-1?null:c,c,3)
    p=q
  }
 }
 if(M.cover(s))line(...positions[0],...positions[1],ice?'#075266':'#6ef7ef',4,[5,5])
 if(ice){
  const drone=[638+90*Math.cos(t*.81),310+115*Math.sin(t*.57)]
  if(warning){
   line(...drone,...positions[0],'#930d20b3',10);line(...drone,...positions[0],'#ffcf80',4,[10,7])
   circle(...positions[0],44,null,M.cover(s)?'#086a72':red,6,1-left/30)
  }
  if(hot){line(...drone,...point(s.flash.at),s.flash.ok?mint:red,6);if(s.flash.ok)line(...positions[1],...drone,mint,5)}
  circle(drone[0]+5,drone[1]+18,25,'#071d3244')
  sprite(g,'sweep',...drone,95,Math.atan2(positions[0][1]-drone[1],positions[0][0]-drone[0]))
 }
 for(const p of trail){
   if(low.matches)break
   g.globalAlpha=Math.max(0,p.life)*.55;circle(p.x,p.y,1.8+4*(1-p.life),ice?'#effaff':'#ffb255')
 }
 g.globalAlpha=1
 for(let j=0;j<2;j++){
   const pos=positions[j],v=s.units[j],col=j?mint:gold
   if(s.armed&&j===1){halo(...pos,79,mint);circle(...pos,47+Math.sin(t*7)*2,'#23ffff26',mint,4)}
   circle(...pos,31,'#07121e80')
   if(selected===j+1){
    circle(...pos,38,null,ink,7)
    circle(...pos,38,null,col,4)
   }
   sprite(g,j?'guard':'repair',...pos,98,v.angle)
   const x=pos[0]-26,y=pos[1]+26
   circle(x,y,15,ink,col,2)
   g.font='bold 20px Consolas';g.fillStyle=col;g.textBaseline='middle';g.textAlign='center';g.fillText(j+1,x,y)
 }
 if(hot){
   const [x,y]=point(s.flash.at)
   for(let i=0;i<12;i++){
    const a=i*2.4,d=(s.t-s.flash.t)*5+27
    line(x+Math.cos(a)*d,y+Math.sin(a)*d,x+Math.cos(a)*(d+8),y+Math.sin(a)*(d+8),s.flash.ok?mint:gold,4)
   }
   if(!s.flash.ok){g.strokeStyle='#f14426cc';g.lineWidth=22;g.strokeRect(0,0,W,H)}
 }
 dust(t,ice);g.restore()
}
return {init,paint,hit,point,hover:p=>{hover=p},clear:()=>{hover=null}}
})()
