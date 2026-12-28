'use strict'
const fs=require('node:fs'), path=require('node:path'),crypto=require('node:crypto')
const {spawnSync}=require('node:child_process'),assert=require('node:assert/strict')
const manifest=require('./challenge/standard-files.json')
assert.equal(Object.keys(manifest).length,34)
for(const [entry,hash] of Object.entries(manifest)){
 assert.match(entry,/^(?:[a-zA-Z0-9_-]+\/)*[a-zA-Z0-9_-]+\.\w+$/)
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync(path.join(__dirname,entry))).digest('hex'),hash,entry+' changed')
}
console.log('PASS 原始 34 个文件逐字节校验')
for (const script of ['check.cjs','challenge/check.cjs']){
 const job=spawnSync(process.execPath,[script],{cwd:__dirname,stdio:'inherit'})
 assert.equal(job.status,0,script)
}
const routes=require('./challenge/trials.json'),M=require('./challenge/engine.js')
assert.equal(routes.length,60)
assert.equal(new Set(routes.map(r=>r.player)).size,10)
assert.equal(new Set(routes.map(r=>r.commands)).size,56)
for(const row of routes){
 const [map,...actions]=row.commands.split(' ')
 const s=M.create(map)
 for(const action of actions){
  if(s.phase!=='play')break
  if(action==='end'||action.startsWith('+')){
   const n=action==='end'?s.cfg.limit:Number(action.slice(1))
   for(let t=0;t<n&&s.phase==='play';t++){
    M.step(s,true)
    assert(!M.same(s.units[0].p,s.units[1].p))
    assert(s.units.every(u=>M.open(s,u.p)))
   }
  }else M.act(s,action)
 }
 assert.deepEqual([s.phase,s.t,s.hp,s.gate,[s.A,s.B],s.stars,s.score,s.cell],
 [row.phase,row.tick,row.hp,row.bridge,row.progress,row.stars,row.points,row.energy],'trial '+row.run)
}
console.log('PASS 60 局复演 · 全部通过')
