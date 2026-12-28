'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs'),path=require('node:path')
const T=require('./engine.js')
let count=0,stepCount=0
function group(title,run){
 try{run();console.log('PASS',title);count++}catch(err){
  console.error('FAIL',title);throw err
 }
}
function add(s,n){
 for(let i=0;i<n&&s.phase==='play';i++){
  T.step(s,true)
  stepCount++
  const [a,b]=s.units
  assert.ok(!T.same(a.p,b.p),'collision t='+s.t)
  assert.ok(T.open(s,a.p)&&T.open(s,b.p),'blocked cell t='+s.t)
  assert.ok(s.hp>=0&&s.hp<=3&&s.cell>=0&&s.cell<=2)
  if(s.phase==='won')assert.ok(s.hp>0&&s.A===60&&s.B===60&&T.same(a.p,s.spots.E)&&s.t<s.cfg.limit)
 }
}
function play(s,sequence){
 for(const token of sequence.split(' ')){
  if(token==='end')add(s,s.cfg.limit)
  else if(token[0]==='+')add(s,Number(token.slice(1)))
  else assert.ok(T.act(s,token),'Rejected: '+token+' at t='+s.t)
 }
 return s
}
function result(s,expected){assert.deepEqual([s.phase,s.t,s.hp,s.stars],expected)}
group('C0 关卡布局、素材、出生与重开隔离',()=>{
 for(const id of ['ice','forge']){
  const s=T.create(id),other=T.create(id)
  assert.ok(s.cfg.tiles.length===8&&s.cfg.tiles.every(t=>t.length===14))
  assert.ok(s.paused&&T.cover(s))
  assert.equal(fs.readFileSync(path.join(__dirname,'art',id+'.webp')).subarray(8,12).toString(),'WEBP')
  T.act(s,'1A');T.act(s,'F')
  for(let j=0;j<100;j++)T.step(s)
  assert.equal(s.t,0)
  add(s,40);assert.ok(s.t===40)
  assert.deepEqual(T.create(id),other)
 }
})
group('C1 关闭桥闸不能穿河或提前撤离',()=>{
 const s=T.create('ice')
 assert.ok(!T.route(s,s.units[0].p,s.spots.B))
 assert.ok(!T.act(s,'1E')&&!T.act(s,'1B')&&!T.act(s,'1@6,1'))
 assert.ok(!T.act(s,'1@-1,3')&&!T.act(s,'1@2.4,2'))
 assert.ok(!s.actions.length)
})
group('C2 同时驻守 59 步仍不能提前离开',()=>{
 const s=play(T.create('ice'),'1A 2N +123')
 assert.deepEqual([s.A,s.gate],[59,null])
 const stay=structuredClone(s);add(stay,1)
 assert.deepEqual([stay.A,stay.gate],[60,'N'])
 assert.ok(!T.open(stay,[6,6])&&T.open(stay,[6,1]))
 play(s,'F +1');assert.deepEqual([s.A,s.gate],[0,null])
})
group('C3 北线安全、南线抢时间、延迟压南闸保全耐久',()=>{
 result(play(T.create('ice'),'1A 2N +124 F 1B +176 1E end'),['won',337,3,2])
 result(play(T.create('ice'),'1A 2S +92 F 1B +136 1E end'),['won',265,2,2])
 result(play(T.create('ice'),'1A 2@3,4 +82 2S +78 F 1B +136 1E end'),['won',329,3,3])
})
group('C4 提前点出口不会打断 B 塔驻守',()=>{
 const s=play(T.create('ice'),'1A 2N +124 F 1B +172')
 assert.equal(s.B,56);assert.equal(T.act(s,'1E'),false)
 assert.equal(s.units[0].route.length,0)
 add(s,4);assert.equal(s.B,60)
})
group('C5 切闸时绕开停在 A 的维修车',()=>{
 const s=play(T.create('ice'),'1A 2N +82 2S +112')
 assert.ok(T.same(s.units[1].p,s.spots.S))
 assert.equal(s.A,50);add(s,10);assert.equal(s.gate,'S')
})
group('C6 补能的第 39 和 40 步、开盾窗口边界、重复按键',()=>{
 const s=play(T.create('forge'),'1A 2C2 +55')
 assert.deepEqual([s.charge,s.cell],[39,1])
 const early=structuredClone(s);play(early,'F +1');assert.equal(early.cell,1)
 add(s,1);assert.equal(s.cell,2)
 play(s,'F +43')
 assert.equal(T.act(s,'Q'),false);add(s,1)
 assert.equal(T.act(s,'Q'),true);assert.equal(T.act(s,'Q'),false)
 assert.equal(s.cell,1);add(s,60)
 assert.deepEqual([s.A,s.armed,s.hp],[60,false,3])
})
group('C7 同步要同时满足驻守、护盾与距离',()=>{
 for(const [len,at,arm,hp,online] of [[39,[4,2],true,3,60],[38,[4,2],true,3,39],[39,[4,2],false,2,40],[39,[2,2],true,2,40]]){
  const s=T.create('forge');s.t=159;s.units[0].p=s.spots.A;s.units[1].p=at;s.A=len
  if(arm)T.act(s,'Q')
  add(s,1);assert.deepEqual([s.hp,s.A],[hp,online])
 }
})
group('C8 避难所挡住热浪但不能点塔',()=>{
 const s=play(T.create('forge'),'1H1 2C2 +160')
 assert.deepEqual([s.A,s.B,s.hp,s.cell],[0,0,3,2])
})
group('C9 两种塔序与完全手动通关',()=>{
 result(play(T.create('forge'),'1A 2C2 +60 F +60 Q +40 1B +120 Q +40 1E end'),['won',369,3,3])
 result(play(T.create('forge'),'1B 2C2 +58 F +68 Q +34 1A +118 Q +42 1E end'),['won',425,3,2])
 result(play(T.create('forge'),'1A 2C2 +68 2@4,2 +60 Q +32 1B 2@10,5 +120 Q +40 1E end'),['won',361,3,3])
})
group('C10 错过第二波后从东电站补救',()=>{
 const s=play(T.create('forge'),'1A 2C2 +60 F +60 Q +40 +48 1B +76 Q +36')
 assert.equal(s.B,32);assert.equal(s.cell,0)
 result(play(s,'2C1 +96 F +24 Q +40 1E end'),['won',529,3,2])
})
group('C11 两关各 50 种纯跟随路线都无法通关',()=>{
 let n=0
 for(const id of ['ice','forge'])for(const order of ['AB','BA'])for(const a of [0,20,60,100,200])for(const b of [0,20,60,100,200]){
   const s=T.create(id);T.act(s,'F')
   T.act(s,'1'+order[0]);add(s,160+a)
   T.act(s,'1'+order[1]);add(s,160+b)
   T.act(s,'1E');add(s,1800)
   assert.equal(s.phase,'lost')
   assert.ok(s.A<60&&s.B<60) // A primed furnace at 40 has not synchronized.
   if(id==='ice')assert.equal(s.gate,null)
   n++
 }
 assert.equal(n,100)
})
group('C12 跟随加每波开盾仍不足以完成两塔',()=>{
 const s=play(T.create('forge'),'1A F +100 Q +60 1B +100')
 assert.equal(T.act(s,'Q'),false);add(s,1800)
 assert.deepEqual([s.A,s.B,s.phase],[60,40,'lost'])
})
group('C13 结局冻结，无额外指令或时间漂移',()=>{
 for(const id of ['ice','forge']){
  const s=play(T.create(id),'F 1A end'),stopped=structuredClone(s)
  assert.equal(T.act(s,'1E'),false);T.step(s,true)
  assert.deepEqual(s,stopped)
 }
})
console.log('PASS',count,'组挑战验证，',stepCount,'个模拟步')
