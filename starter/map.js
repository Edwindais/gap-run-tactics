// Integer (x,y), origin at top left. Render and rules use this same layout.
const Canyon=(()=>{
 const W=14,H=8,limit=1800,exit=[13,3],pads=[[4,1],[9,6]]
 const solids=[[1,1],[2,1],[3,1],[5,0],[5,1],[5,2],[8,1],[9,1],[10,1],[12,0],
       [2,3],[2,4],[2,5],[4,4],[5,4],[6,4],[6,5],[8,3],[10,3],[10,4],[11,4],
       [1,7],[3,6],[4,6],[8,5],[8,6],[11,6],[12,6],[13,6],[6,7],[11,7]]
 const walls=new Set(solids.map(p=>String(p))),dirs=[[0,-1],[1,0],[0,1],[-1,0]]
 const center=([x,y])=>[120+80*x,80+80*y]
 const cell=({x,y})=>[Math.floor((x-80)/80),Math.floor((y-40)/80)]
 const spawn=[[0,4],[0,5]]
 return {W,H,pads,exit,limit,dirs,walls,center,cell,spawn}
})()
if(typeof module!=='undefined')module.exports=Canyon
