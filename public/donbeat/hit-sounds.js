'use strict';

function donbeatHitSoundStore(mode, action) {
 return new Promise((resolve,reject)=>{
  const request=indexedDB.open('donbeat-hit-sounds',1);
  request.onupgradeneeded=()=>request.result.createObjectStore('sets');
  request.onerror=request.onblocked=()=>reject(request.error||new Error('打音の保存領域を開けません'));
  request.onsuccess=()=>{
   const db=request.result;
   let transaction,operation;
   try{
    transaction=db.transaction('sets',mode);
    operation=action(transaction.objectStore('sets'));
   }catch(error){db.close();reject(error);return}
   transaction.oncomplete=()=>{db.close();resolve(operation.result)};
   transaction.onabort=()=>{db.close();reject(transaction.error||new Error('打音を保存できません'))};
  };
 });
}

function initDonbeatHitSounds(get,audio,play) {
 const select=get('hitSoundSet'),custom=select.options[1],don=get('hitSoundDon'),ka=get('hitSoundKa');
 const status=get('hitSoundStatus'),save=get('hitSoundSave'),previews=[get('hitSoundPlayDon'),get('hitSoundPlayKa')];
 const preference='donbeat.hit-sound-set';
 let buffers=null,busy=true,stored=false;
 const message=text=>{status.textContent=text};
 const update=()=>{
  select.disabled=busy;custom.disabled=!buffers;
  don.disabled=ka.disabled=busy;
  save.disabled=busy||!don.files.length||!ka.files.length;
  previews.forEach(button=>{button.disabled=busy});
 };
 const remember=()=>{
  try{localStorage.setItem(preference,select.value);return true}
  catch{return false}
 };
 async function decodePair(files){
  if(files.some(file=>!file.size||file.size>10*1024*1024))throw new Error('空のファイルや10 MBを超える音源は使えません');
  return Promise.all(files.map(async file=>audio().decodeAudioData(await file.arrayBuffer())));
 }
 don.onchange=ka.onchange=update;
 select.onchange=()=>{
  const saved=remember();
  message(!saved?'使用する打音はこの画面を開いている間だけ保持されます。':
   select.value==='custom'?(stored?'セット2を使用中。':'セット2を使用中。ファイルは再読み込みすると消えます。'):'標準のセット1を使用中。');
 };
 previews.forEach((button,i)=>{button.onclick=async()=>{
  try{await audio().resume();play(i+1)}
  catch{message('試聴できませんでした。')}
 }});
 save.onclick=async()=>{
  const files=[don.files[0],ka.files[0]];
  if(busy||files.some(file=>!file))return;
  busy=true;update();message('打音を読み込んでいます…');
  try{
   const decoded=await decodePair(files);
   try{await donbeatHitSoundStore('readwrite',store=>store.put(files,'custom'));stored=true}
   catch{stored=false}
   buffers=decoded;custom.disabled=false;select.value='custom';
   const remembered=remember();
   don.value=ka.value='';
   message(stored&&remembered?'セット2を保存しました。':
    stored?'音源は保存しましたが、次回はセット2を選び直してください。':
    'セット2を使用中。端末に保存できなかったため、再読み込みすると消えます。');
  }catch{message('読み込めませんでした。ドンとカッの音声ファイルを確認してください。')}
  finally{busy=false;update()}
 };
 update();
 const ready=(async()=>{
  try{
   const files=await donbeatHitSoundStore('readonly',store=>store.get('custom'));
   if(!files){message('セット2を使うにはドンとカッの音声を選んでください。');return}
   buffers=await decodePair(files);stored=true;custom.disabled=false;
   let selected;
   try{selected=localStorage.getItem(preference)}catch{}
   if(selected==='custom'){select.value='custom';message('セット2を使用中。')}
   else message('標準のセット1を使用中。');
  }catch{message('保存した打音は読み込めませんでした。標準の打音を使用します。')}
  finally{busy=false;update()}
 })();
 return {ready,buffer:type=>select.value==='custom'?buffers?.[type===1?0:1]:null};
}
