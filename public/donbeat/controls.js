'use strict';
const controls=(()=>{
 const $=id=>document.getElementById(id);
 const defaults=()=>({position:0,keys:['d','f','j','k']});
 let saved=defaults(),draft,waiting=-1;
 try{const x=JSON.parse(localStorage.getItem('donbeat.controls1'));if(x?.keys?.length===4&&new Set(x.keys).size===4&&Number.isInteger(x.position)&&x.position>=0&&x.position<=50)saved=x}catch{}
 const mobile=matchMedia('(pointer: coarse)').matches||/Android|iPhone|iPad|Mobile/.test(navigator.userAgent);
 document.body.classList.toggle('touchDrum',mobile);
 const pads=[...document.querySelectorAll('.pads [data-hit]')];
 const label=k=>k.toUpperCase();
 const apply=()=>pads.forEach((b,i)=>b.querySelector('small').textContent=label(saved.keys[i]));
 apply();
 const dialog=$('controlDialog'),range=$('positionRange'),buttons=[...dialog.querySelectorAll('[data-bind]')];
 $('keySettings').hidden=mobile;
 function render(){
  range.value=draft.position;
  $('positionValue').textContent=draft.position?'左から '+draft.position+'%':'自動（従来位置）';
  $('positionMarker').style.left=(draft.position||15)+'%';
  buttons.forEach((b,i)=>b.textContent=i===waiting?'入力待ち':label(draft.keys[i]));
 }
 $('controlOpen').onclick=()=>{draft={position:saved.position,keys:saved.keys.slice()};waiting=-1;$('bindNote').textContent='';render();dialog.showModal()};
 range.oninput=()=>{draft.position=+range.value===9?0:+range.value;waiting=-1;render()};
 buttons.forEach((b,i)=>b.onclick=()=>{waiting=i;$('bindNote').textContent='割り当てるキーを押してください。Escで中止';render()});
 window.addEventListener('keydown',e=>{
  if(!dialog.open)return;
  e.stopImmediatePropagation();
  if(waiting<0||e.key==='Tab')return;
  e.preventDefault();
  if(e.repeat)return;
  const key=e.key.toLowerCase();
  if(key!=='escape'){
   if(!/^[!-~]$/.test(key)||e.ctrlKey||e.altKey||e.metaKey){$('bindNote').textContent='半角英数字または記号を指定してください';return}
   const other=draft.keys.indexOf(key);
   if(other>=0)draft.keys[other]=draft.keys[waiting];
   draft.keys[waiting]=key;
  }
  waiting=-1;$('bindNote').textContent='';render();
 },true);
 $('controlReset').onclick=()=>{draft=defaults();waiting=-1;$('bindNote').textContent='';render()};
 $('controlSave').onclick=()=>{
  try{localStorage.setItem('donbeat.controls1',JSON.stringify(draft))}catch{alert('保存できないため今回のみ適用します')}
  saved=draft;apply();dialog.close();
 };
 return {index:e=>e.ctrlKey||e.metaKey||e.altKey?-1:saved.keys.indexOf(e.key.toLowerCase()),x:(w,original)=>saved.position?Math.max(30,w*saved.position/100):original};
})();
