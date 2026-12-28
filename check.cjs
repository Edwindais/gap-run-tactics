'use strict'
// Zero external dependencies. Run from the unpacked project with Node.js 22.
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict')
const candidate=process.argv[2]==='--candidate'
if(process.argv.length>2&&(!candidate||process.argv.length!==3))throw Error('Usage: node check.cjs [--candidate]')
const M=require(candidate?'./candidate/relay.js':'./reference/relay.js')
const map=require('./reference/map.js'),replay=require('./reference/routes.js')
console.log('目标',candidate?'candidate/relay.js':'reference/relay.js')
const at=file=>path.join(__dirname,file)
let tests=0, place=''
function test(name,fn){
  place='初始化'
  try {fn();tests++;console.log('PASS',name)}
  catch(err){console.error('FAIL',name,'| 首个偏差',place);throw err}
}
function eq(value,expected,s,id='1+2'){
  place=s?'第 '+s.tick+' 步 · 车辆 '+id:'输入检查'
  assert.deepEqual(value,expected)
}
const set=(s,a,b)=>{for(const [i,p] of [a,b].entries())s.vehicles[i].pos=[...p]}
function step(s,n=1){
 for(let i=0;i<n;i++){
  M.step(s)
  const [a,b]=s.vehicles
  eq(M.same(a.pos,b.pos),false,s)
  for(const car of s.vehicles)eq(M.valid(car.pos),true,s,car.id)
 }
}
test('R1 • 地图与坐标',()=>{
 eq([map.W,map.H,map.exit,map.pads,map.spawn],[14,8,[13,3],[[4,1],[9,6]],[[0,4],[0,5]]])
 for(let y=0;y<map.H;y++)for(let x=0;x<map.W;x++){
  const p=[x,y],v=map.center(p)
  eq(map.cell({x:v[0],y:v[1]}),p)
 }
 for(const p of [[-1,0],[1,8],[14,0],[1.3,3],[2,1]]) eq(M.valid(p),false)
 const lines=fs.readFileSync(at('brief.md'),'utf8').replace(/\r/g,'').split('```text\n')[1].split('\n```')[0].split('\n')
 eq(lines.length,8)
 for(const [y,line] of lines.entries()){
  eq(line.length,14)
  for(const [x,token] of [...line].entries()){
   const xy=[x,y]
   const special=[...map.spawn,...map.pads,map.exit].findIndex(p=>M.same(p,xy))
   eq(token,special<0?(M.valid(xy)?'.':'#'):'12ABE'[special])
  }
 }
})
test('R1 • 独立测试网格上最短四步绕障及封路',()=>{
 const walls=new Set(['2,1'])
 eq(M.find([1,1],[3,1],walls),[[1,0],[2,0],[3,0],[3,1]])
 eq(M.find([1,1],[3,1],new Set([...walls,'1,0','1,2','0,1'])),null)
 eq(M.find([0,4],[0,4]),[])
})
test('R1 • 不可达的孤岛清除旧指令并停车',()=>{
 const s=M.init();M.drive(s,M.pads[0]);eq(M.drive(s,[12,7]),false,s,1)
 eq(s.notice.includes('不可达'),true,s,1);step(s,20);eq(s.vehicles[0].pos,[0,4],s,1)
})
test('R1 • 对照独立距离表，遍历全图可达与不可达目标',()=>{
 const visited=new Map([['0,4',0]]),q=[[0,4]]
 for(const [x,y] of q)for(const p of [[x+1,y],[x-1,y],[x,y+1],[x,y-1]]){
  if(!M.valid(p)||visited.has(String(p)))continue
  visited.set(String(p),visited.get(String([x,y]))+1);q.push(p)
 }
 for(let y=0;y<8;y++)for(let x=0;x<14;x++){
  const goal=[x,y],r=M.find([0,4],goal)
  eq(r?.length,visited.get(String(goal)))
  let p=[0,4];for(const cell of r||[]){eq(M.distance(p,cell),1);eq(M.valid(cell),true);p=cell}
  if(r)eq(p,goal)
 }
})
test('R2 • 交换发令和数组顺序，仍由 1 号先入',()=>{
 for(const order of [[0,1],[1,0]])for(const reverse of [false,true]){
  const s=M.init();set(s,[1,2],[3,2])
  for(const i of order){s.focus=i;M.drive(s,[2,2])}
  if(reverse)s.vehicles.reverse()
  step(s)
  eq(s.vehicles.find(c=>c.id===1).pos,[2,2],s,1)
  eq(s.vehicles.find(c=>c.id===2).pos,[3,2],s,2)
 }
})
test('R2 • 窄道相向交换、同一步跟进均被阻止',()=>{
 const s=M.init();set(s,[1,2],[2,2])
 s.vehicles[0].routes=[[2,2]];s.vehicles[1].routes=[[1,2]]
 step(s);eq(s.vehicles.map(c=>c.pos),[[1,2],[2,2]],s)
 s.vehicles[1].routes=[[3,2]];step(s,9)
 eq(s.vehicles.map(c=>c.pos),[[1,2],[3,2]],s)
 step(s,9);eq(s.vehicles[0].pos,[2,2],s,1)
})
test('R2 • 修改指令本身不使时间前进',()=>{
 const s=M.init();s.following=true;M.drive(s,M.pads[0])
 s.focus=1;M.drive(s,[0,6]);eq(s.following,false,s,2)
 eq([s.tick,s.hp,s.posts[0].hold],[0,3,0],s)
})
test('R2 • 手动令护卫离队按车号识别，不依赖数组顺序',()=>{
 for(const reverse of [false,true]){
  const s=M.init()
  if(reverse)s.vehicles.reverse()
  s.following=true;s.focus=s.vehicles.findIndex(v=>v.id===2)
  M.drive(s,[0,6]);eq(s.following,false,s,2)
  step(s);eq(s.vehicles[s.focus].pos,[0,6],s,2)
 }
})
test('R3 • 59 步暂停布令，第 60 步离塔与留塔',()=>{
 const s=M.init();set(s,[4,1],[3,2]);step(s,59);eq([s.posts[0].hold,s.posts[0].lit],[59,false],s,1)
 const t=structuredClone(s);M.drive(t,[4,2])
 eq([t.tick,t.posts[0].hold],[59,59],t)
 step(t);eq([t.posts[0].hold,t.posts[0].lit],[0,false],t,1)
 step(s);eq([s.posts[0].hold,s.posts[0].lit],[60,true],s,1)
 M.drive(s,[4,2]);step(s,9);eq(s.posts[0].lit,true,s)
})
test('R3 • 护卫独自驻守不能激活',()=>{
 const s=M.init();set(s,[4,2],[4,1]);step(s,60);eq([s.posts[0].hold,s.posts[0].lit],[0,false],s,2)
})
test('R3 • 第 20 步预警，第 40 步按曼哈顿距离拦截',()=>{
 for(const [p,blocked] of [[[1,5],true],[[1,6],false]]){
  const s=M.init();set(s,[0,4],p);step(s,20);eq(s.sounds.includes('warn'),true,s)
  step(s,19);eq(s.hp,3,s,1);step(s)
  eq([s.shot.blocked,s.hp],[blocked,blocked?3:2],s)
  step(s,100);eq(s.hp,blocked?3:1,s)
 }
})
test('R4 • 单塔无效、1799 胜、1800 超时和终态冻结',()=>{
 const escortOnly=M.init();set(escortOnly,[11,3],[12,3])
 for(const p of escortOnly.posts)Object.assign(p,{hold:60,lit:true})
 escortOnly.focus=1;M.drive(escortOnly,[13,3]);step(escortOnly)
 eq([escortOnly.vehicles[1].pos,escortOnly.phase],[[13,3],'run'],escortOnly,2)
 for(const [start,lit,goal] of [[1798,1,'run'],[1798,2,'won'],[1799,2,'lost']]){
  const s=M.init();set(s,[12,3],[12,4]);s.tick=start
  for(let j=0;j<lit;j++)Object.assign(s.posts[j],{hold:60,lit:true})
  M.drive(s,[13,3]);step(s);eq(s.vehicles[0].pos,[13,3],s,1);eq(s.phase,goal,s)
  if(goal!=='run'){const frozen=structuredClone(s);step(s,3);eq(s,frozen,s)}
 }
})
function runRoute(follow){
 const s=M.init(), frames=[]
 while(s.phase==='run'&&frames.length<1800){
  replay.canyon(M,s,follow)
  const [a,b]=s.vehicles
  eq(M.same(a.pos,b.pos),false,s)
  for(const c of s.vehicles)eq(M.valid(c.pos),true,s,c.id)
  frames.push([s.tick,[...a.pos],[...b.pos],...s.posts.map(p=>p.hold),s.cover,s.hp,s.phase,s.points])
 }
 return {frames,s}
}
function compareTrace(frames,expected){
 const fields=candidate?8:9 // Points are optional for a candidate.
 for(const row of frames)eq(row.slice(0,fields),expected[row[0]-1]?.slice(0,fields),{tick:row[0]})
}
test('R1–R4 • 跟随路线每步比对独立预期记录，334 步满耐久撤离',()=>{
 const {frames,s}=runRoute(true),gold=require('./evidence/steps.json')
 compareTrace(frames,gold.escort)
 eq([frames.length,s.phase,s.hp],[334,'won',3],s)
 if(!candidate)eq(s.points,1257,s)
 eq([frames[113][3],frames[266][4]],[60,60],s)
})
test('R1–R4 • 关闭跟随后 40、140、240 步分别掉血',()=>{
 const {frames,s}=runRoute(false),gold=require('./evidence/steps.json')
 compareTrace(frames,gold.solo)
 eq([frames[39][6],frames[139][6],frames[239][6]],[2,1,0],s)
 eq([s.tick,s.phase,s.hp],[240,'lost',0],s)
})
test('R4 • 全新初始化无上局残留',()=>{
 const previous=M.init();M.drive(previous,M.pads[0]);previous.following=true;step(previous,3)
 assert.ok(previous.vehicles[0].routes.length)
 const s=M.init()
 eq([s.tick,s.following,s.hp,s.vehicles.map(c=>c.pos),s.posts.map(p=>p.hold)],[0,false,3,[[0,4],[0,5]],[0,0]],s)
 if(!candidate)eq(s.points,0,s)
 eq(s.vehicles.map(c=>c.routes),[[],[]],s);step(s,12);eq(s.vehicles.map(v=>v.pos),[[0,4],[0,5]],s)
})
test('交付结构 • 两份独立工程、可解析脚本及全部本地美术',()=>{
 const vm=require('node:vm')
 for(const dir of ['starter','reference']){
  const page=fs.readFileSync(at(dir+'/index.html'),'utf8')
  for(const m of page.matchAll(/(?:src|href)="([^"]+)"/g)){
   if(m[1]==='data:,')continue
   assert.match(m[1],/^[a-z0-9.-]+$/)
   const raw=fs.readFileSync(at(dir+'/'+m[1]),'utf8')
   if(m[1].endsWith('.js')) new vm.Script(raw,{filename:m[1]})
  }
  for(const id of ['repair','guard','sweep','canyon']){
   const data=fs.readFileSync(at(dir+'/art/'+id+'.webp'))
   eq(data.subarray(8,12).toString(),'WEBP')
  }
 }
 eq(fs.readFileSync(at('starter/map.js'),'utf8'),fs.readFileSync(at('reference/map.js'),'utf8'))
})
console.log('PASS — '+tests+' 组检查，574 步路线回放')
