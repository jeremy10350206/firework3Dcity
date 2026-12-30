// Firework SFX are separate, licensed-for-this-project recordings; optional music
// is loaded from a user-provided music.mp3 or from the visitor's local device.
const $=s=>document.querySelector(s), clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const AudioContextClass=window.AudioContext||window.webkitAudioContext;
const music=new Audio();music.loop=true;music.preload='none';music.volume=.40;
const defaultMusic=new URL('./music.mp3',import.meta.url).href;
let objectURL=null, musicSourceSet=false, musicPausedByUser=false, musicUnavailable=false;
let context=null, master=null, buffers={}, soundOn=false, initialized=false, fired=false, loading=null, volume=.70;
let position={x:0,y:0,z:0,rx:1,rz:0}, lastSpray=-100,lastBurst=-100;const activeSources=new Set();
const status=$('#musicName');
const samples={launch:'launch.mp3',burst:'burst.mp3',spray:'spray.mp3'};
function setMusicSource(src,name){music.src=src;musicSourceSet=true;musicUnavailable=false;musicPausedByUser=false;status.textContent=name;$('#musicPlay').disabled=false;}
function prepareDefaultMusic(){if(!musicSourceSet)setMusicSource(defaultMusic,'music.mp3');}
function startMusic(){
 if(!fired||!soundOn||musicPausedByUser||musicUnavailable)return;
 prepareDefaultMusic();
 if(music.paused)music.play().catch(e=>{
  if(e.name==='NotSupportedError'||music.error){musicUnavailable=true;status.textContent='尚未放入 music.mp3，可選擇本機音樂';}
  else status.textContent='點選播放以啟用背景音樂';
 });
}
music.addEventListener('error',()=>{musicUnavailable=true;status.textContent=objectURL?'無法讀取此音檔':'尚未放入 music.mp3，可選擇本機音樂';});
music.addEventListener('playing',()=>{if(!objectURL)status.textContent=fired?'music.mp3 · 循環播放':'music.mp3 · 等待倒數';});
function refreshSoundButton(){
 const button=$('#soundToggle');button.classList.toggle('sound-off',!soundOn);button.setAttribute('aria-pressed',String(soundOn));
 button.title=soundOn?'關閉聲音':'開啟聲音';button.setAttribute('aria-label',button.title);$('#soundLabel').textContent=soundOn?'聲音開':'開聲音';
}
async function loadSamples(){
 if(loading)return loading;
 loading=Promise.all(Object.entries(samples).map(async ([key,file])=>{
  try{const res=await fetch(new URL('./assets/sfx/'+file,import.meta.url));if(!res.ok)throw Error('Missing sound effect '+file);buffers[key]=await context.decodeAudioData(await res.arrayBuffer());}
  catch(e){console.warn('Sound effect unavailable:',key,e.message);}
 }));
 return loading;
}
function enable(){
 initialized=true;soundOn=true;refreshSoundButton();
 if(AudioContextClass){
  try{
   if(!context){context=new AudioContextClass();master=context.createGain();master.gain.value=volume*.72;const limiter=context.createDynamicsCompressor();limiter.threshold.value=-12;limiter.knee.value=15;limiter.ratio.value=5;limiter.attack.value=.003;limiter.release.value=.22;master.connect(limiter);limiter.connect(context.destination);}
   master.gain.setTargetAtTime(volume*.72,context.currentTime,.02);context.resume().then(loadSamples).catch(e=>console.warn('Unable to enable audio',e));
  }catch(e){console.warn('Web Audio not available',e);}
 }
 startMusic();
}
function disable(){soundOn=false;refreshSoundButton();if(master&&context)master.gain.setTargetAtTime(0,context.currentTime,.02);music.pause();}
function toggle(){if(soundOn)disable();else{enable();if(master&&context)master.gain.setTargetAtTime(volume*.72,context.currentTime,.02);}}
$('#soundToggle').addEventListener('click',toggle);refreshSoundButton();
// A deliberate fire command is also a valid user gesture for unlocking sound.
for(const id of ['launch','towerFire','finale'])$('#'+id).addEventListener('click',()=>{if(!initialized)enable();},{capture:true});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!initialized&&!e.target.matches('input,button,summary'))enable();},{capture:true});
$('#musicFile').addEventListener('change',e=>{
 const file=e.target.files?.[0];if(!file)return;
 music.pause();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=URL.createObjectURL(file);setMusicSource(objectURL,file.name);
 if(!soundOn)enable();if(fired)startMusic();
});
$('#musicPlay').addEventListener('click',()=>{
 if(!music.paused){musicPausedByUser=true;music.pause();return;}
 musicPausedByUser=false;musicUnavailable=false;if(!soundOn)enable();
 if(!fired){status.textContent='等待倒數剩 7 秒';return;}
 prepareDefaultMusic();music.play().catch(()=>{status.textContent='無法播放音樂，請確認音檔或重新選取';});
});
$('#musicVolume').addEventListener('input',e=>{music.volume=Number(e.target.value)/100;$('#musicVolumeValue').textContent=e.target.value+'%';});
$('#fxVolume').addEventListener('input',e=>{volume=Number(e.target.value)/100;$('#fxVolumeValue').textContent=e.target.value+'%';if(master&&context)master.gain.setTargetAtTime(soundOn?volume*.72:0,context.currentTime,.03);});
function markFire(){if(!fired){fired=true;startMusic();}}
function resetShow(){
 fired=false;for(const src of activeSources){try{src.stop();}catch{}}activeSources.clear();lastSpray=lastBurst=-100;
 music.pause();music.muted=false;
 try{music.currentTime=0;}catch{}
 if(!objectURL)status.textContent=musicUnavailable?'尚未放入 music.mp3，可選擇本機音樂':'music.mp3 · 等待倒數';
}
function primeCountdown(){
 resetShow();musicPausedByUser=false;
 enable();prepareDefaultMusic();
 // Start muted in the actual click gesture, then restart the audible track at 7 s.
 // This avoids losing transient browser audio permission during the 3-second delay.
 musicUnavailable=false;
 try{music.currentTime=0;}catch{}
 music.muted=true;
 music.play().catch(e=>{if(e.name!=='AbortError'&&music.error){musicUnavailable=true;status.textContent='找不到 music.mp3 或無法播放';}});
}
function beginMusic(){
 fired=true;
 if(!soundOn||musicPausedByUser){music.pause();music.muted=false;return;}
 try{music.currentTime=0;}catch{}
 music.muted=false;
 startMusic();
}
function play(kind,x,y,z,power=1){
 markFire();if(!context||!soundOn||context.state!=='running'||!buffers[kind])return;
 if(kind==='spray'){if(context.currentTime-lastSpray<.10)return;lastSpray=context.currentTime;}
 if(kind==='burst'){if(context.currentTime-lastBurst<.16)return;lastBurst=context.currentTime;}
 if(activeSources.size>=42)return;
 const dx=x-position.x,dy=y-position.y,dz=z-position.z,dist=Math.hypot(dx,dy,dz);
 const pan=clamp((dx*position.rx+dz*position.rz)/Math.max(200,dist),-.88,.88);
 const src=context.createBufferSource();activeSources.add(src);src.buffer=buffers[kind];src.playbackRate.value=(kind==='burst'?1.04:1)*(0.93+Math.random()*.15);
 const gain=context.createGain();const attenuation=clamp(1/(1+dist/1900),.25,1);
 gain.gain.value=attenuation*clamp(power,.4,1.25)*(kind==='burst'?.9:kind==='spray'?.24:.32);
 if(context.createStereoPanner){const panner=context.createStereoPanner();panner.pan.value=pan;src.connect(gain);gain.connect(panner);panner.connect(master);src.onended=()=>{activeSources.delete(src);src.disconnect();gain.disconnect();panner.disconnect();};}
 else{src.connect(gain);gain.connect(master);src.onended=()=>{activeSources.delete(src);src.disconnect();gain.disconnect();};}
 const delay=kind==='burst'?Math.min(.45,dist/2500):Math.min(.18,dist/3500);
 src.start(context.currentTime+delay);
}
export const fx={
 primeCountdown,beginMusic,resetShow,
 listener(x,y,z,rx,rz){Object.assign(position,{x,y,z,rx,rz});},
 burst(x,y,z,power=1){play('burst',x,y,z,power);},
 launch(x,y,z,power=1){play('launch',x,y,z,power);},
 spray(x,y,z,power=1){play('spray',x,y,z,power);}
};
document.querySelectorAll('details.menu').forEach(d=>{d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('details.menu').forEach(other=>{if(other!==d)other.open=false;});});d.querySelectorAll('[data-preset],#reset').forEach(button=>button.addEventListener('click',()=>d.open=false));});
document.addEventListener('pointerdown',e=>{document.querySelectorAll('details.menu[open]').forEach(d=>{if(!d.contains(e.target))d.open=false;});});
