(()=>{
  const M=Canyon, $=id=>document.getElementById(id), canvas=$('field'),g=canvas.getContext('2d')
  let state=Exercise.initial(M), art={}, ready=false, last=0, carry=0
  const order=input=>{Exercise.command(state,input,M);render()}
  function render(){
    if(!ready)return
    g.drawImage(art.canyon,0,0,1280,720)
    const marker=(cell,color,r)=>{
      g.beginPath();g.arc(...M.center(cell),r,0,Math.PI*2);g.strokeStyle=color;g.lineWidth=5;g.stroke()
    }
    g.font='bold 23px system-ui';g.textAlign='center'
    M.pads.forEach((cell,i)=>{
      const [x,y]=M.center(cell);marker(cell,'#ffc361',38)
      g.fillStyle='white';g.fillText('AB'[i],x,y+8)
    })
    if(state.target)marker(state.target,'#f7faf1',26)
    state.cars.forEach((p,i)=>{
      const [x,y]=M.center(p)
      if(i===state.selected)marker(p,'#75fff1',38)
      g.drawImage(i?art.guard:art.repair,0,234,234,234,x-46,y-46,92,92)
      $(i?'two':'one').setAttribute('aria-pressed',String(i===state.selected))
    })
    g.drawImage(art.sweep,0,468,234,234,590,16,90,90)
    $('out').textContent='车 '+(state.selected+1)+' · '+state.status
  }
  canvas.onpointerdown=e=>{
    const b=canvas.getBoundingClientRect(), cell=M.cell({x:(e.clientX-b.left)*1280/b.width,y:(e.clientY-b.top)*720/b.height})
    const i=state.cars.findIndex(p=>p[0]===cell[0]&&p[1]===cell[1])
    order(i<0?{type:'target',cell}:{type:'select',index:i})
  }
  $('one').onclick=()=>order({type:'select',index:0})
  $('two').onclick=()=>order({type:'select',index:1})
  $('reset').onclick=()=>{state=Exercise.initial(M);carry=0;render()}
  window.onkeydown=e=>{
    if(e.repeat||e.ctrlKey||e.altKey||e.metaKey)return
    const t={KeyF:'follow',KeyS:'stop',Space:'pause'}[e.code]
    if(t){e.preventDefault();order({type:t})}
    if(e.code==='Digit1'||e.code==='Digit2')order({type:'select',index:e.code==='Digit1'?0:1})
  }
  function loop(t){
    carry+=last?Math.max(0,t-last):0;last=t
    let budget=40
    while(carry>=50&&budget-->0){Exercise.step(state,M);carry-=50}
    render();requestAnimationFrame(loop)
  }
  Promise.all(['canyon','repair','guard','sweep'].map(async id=>{
    const im=new Image();im.src='art/'+id+'.webp';await im.decode();art[id]=im
  })).then(()=>{ready=true;render();requestAnimationFrame(loop)}).catch(()=>{$('out').textContent='缺少本地图像，请确认整个目录均已解压。'})
})()
