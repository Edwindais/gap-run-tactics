// Public starter API. Select, click and keyboard plumbing are implemented in view.js.
const Exercise = {
  initial(map) {
    return {tick:0, selected:0, target:null, cars:map.spawn.map(p=>[...p]), status:'点击道路查看坐标。'}
  },
  command(state,input,map) {
    if(input.type==='select') state.selected=input.index
    if(input.type==='target') state.target=input.cell
    state.status='收到 '+JSON.stringify(input)
    // TODO R1: validate targets, search and schedule a route.
    // TODO R2: implement command queue, tactical pause, follow and stop.
  },
  step(state,map) {
    // TODO R2: resolve simultaneous movement without overlap.
    // TODO R3: advance relay timers and resolve the patrol.
    // TODO R4: apply loss, timeout and evacuation priority.
  }
}
