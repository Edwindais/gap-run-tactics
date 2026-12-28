// Frame-indexed inputs. All movement and damage still come from the live simulation.
const DemoRoutes=(()=>{
 function canyon(m,s,escort=true){
    if(s.tick===0){
      s.following=escort
      m.drive(s,m.pads[0])
    }
    if(s.tick===114)m.drive(s,m.pads[1])
    if(s.tick===267)m.drive(s,m.exit)
    m.step(s)
 }
 return {canyon}
})()
if(typeof module!=='undefined')module.exports=DemoRoutes
