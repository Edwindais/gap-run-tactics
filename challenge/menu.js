'use strict'
const $=id=>document.getElementById(id)
$('help').onclick=()=>document.querySelector('dialog').showModal()
function show(){
 const on=location.hash==='#canyon'
 $('home').hidden=on;$('standard').hidden=!on
 const frame=document.querySelector('iframe')
 frame.src=on?'reference/index.html':'about:blank'
 if(on){frame.onload=()=>frame.focus();return}
 frame.onload=null
 for(const id of ['ice','forge']){
  try{const record=JSON.parse(localStorage.getItem('gap-run-v2-'+id))
    if(Number.isInteger(record?.t)&&record.t>0&&[1,2,3].includes(record.stars))
      $(id).textContent='★'.repeat(record.stars)+'　最佳 '+(record.t/20).toFixed(2)+' 秒'
  }catch{}
 }
}
window.addEventListener('hashchange',show)
window.addEventListener('pageshow',show)
