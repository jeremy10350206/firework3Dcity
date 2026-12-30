// Optional background audio is supplied by the site owner or local file picker.
// Firework sounds use the provided SFX recordings, with an immediate synthesized
// noise/transient fallback so a network or decoding failure cannot silence them.
const $=s=>document.querySelector(s),clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
const AudioContextClass=window.AudioContext||window.webkitAudioContext;
const music=new Audio();music.loop=false;music.preload='none';music.volume=.40;
const defaultMusic=new URL('./music.mp3',import.meta.url).href;
let objectURL=null,musicSourceSet=false,musicPausedByUser=false,musicUnavailable=false;
let context=null,master=null,buffers={},soundOn=false,initialized=false,fired=false,loading=null,volume=0;
let finaleSent=false,musicEnded=false,watchers={},timelineTimer=0;
const SKIP_TAIL_SECONDS=20,FINALE_SECONDS=18;
let position={x:0,y:0,z:0,rx:1,rz:0},lastSpray=-100,lastBurst=-100;
const activeSources=new Set(),status=$('#musicName'),samples={launch:'launch.mp3',spray:'spray.mp3'};
const trackName=()=>objectURL?musicFileName:'music.mp3';
let musicFileName='';
function setMusicSource(src,name){music.src=src;musicSourceSet=true;musicUnavailable=false;musicPausedByUser=false;status.textContent=name;$('#musicPlay').disabled=false;}
function prepareDefaultMusic(){if(!musicSourceSet)setMusicSource(defaultMusic,'music.mp3');}
export function playbackEndTime(duration){return Number.isFinite(duration)&&duration>=0?Math.max(0,duration-SKIP_TAIL_SECONDS):Infinity;}
export function isFinaleWindow(duration,currentTime){
 const end=playbackEndTime(duration);
 return Number.isFinite(end)&&end>0&&currentTime>0&&currentTime<end&&end-currentTime<=Math.min(FINALE_SECONDS,end*.25);
}
function finishMusic(){
 if(!fired||musicEnded)return;
 musicEnded=true;clearInterval(timelineTimer);timelineTimer=0;
 // Stop playback itself before notifying the show controller, not merely hide the visuals.
 music.pause();music.muted=true;status.textContent=trackName()+' · 播放結束';watchers.onEnd?.();
}
function checkTimeline(){
 if(!fired||musicEnded)return;
 const cutoff=playbackEndTime(music.duration);
 if(Number.isFinite(cutoff)&&music.currentTime>=cutoff){finishMusic();return;}
 if(music.paused||finaleSent)return;
 if(isFinaleWindow(music.duration,music.currentTime)){finaleSent=true;watchers.onFinale?.();}
}
music.addEventListener('timeupdate',checkTimeline);
music.addEventListener('durationchange',checkTimeline);
music.addEventListener('ended',finishMusic);
music.addEventListener('error',()=>{musicUnavailable=true;status.textContent=objectURL?'無法讀取此音檔':'尚未放入 music.mp3，可選擇本機音樂';});
music.addEventListener('playing',()=>{status.textContent=trackName()+(fired?' · 播放中':' · 等待倒數');checkTimeline();});
function startMusic(){
 if(!fired||musicEnded||musicPausedByUser||musicUnavailable)return;
 prepareDefaultMusic();music.muted=!soundOn;
 if(music.paused)music.play().catch(e=>{
  if(e.name==='AbortError')return;
  if(e.name==='NotSupportedError'||music.error){musicUnavailable=true;status.textContent='無法播放 music.mp3，可選擇本機音樂';}
  else status.textContent='點選播放以啟用背景音樂';
 });
}
function refreshSoundButton(){
 const button=$('#soundToggle');button.classList.toggle('sound-off',!soundOn);button.setAttribute('aria-pressed',String(soundOn));
 button.title=soundOn?'關閉聲音':'開啟聲音';button.setAttribute('aria-label',button.title);$('#soundLabel').textContent=soundOn?'聲音開':'開聲音';
}
// Nonmusical effects: a sharp crack, low pressure-like thump, and decaying crackle.
function synthEffect(kind){
 const rate=context.sampleRate,len=Math.ceil(rate*(kind==='burst'?1.65:kind==='launch'?.52:.7));
 const buffer=context.createBuffer(1,len,rate),a=buffer.getChannelData(0);
 let low=0,mid=0,previous=0,crackle=0;
 for(let i=0;i<len;i++){
  const t=i/rate,n=Math.random()*2-1;
  low+=(n-low)*.026;mid+=(n-mid)*.14;
  const high=n-previous;previous=n;
  if(Math.random()<(kind==='burst'?.005:.012))crackle=Math.random();
  crackle*=.85;
  if(kind==='burst'){
   const attack=Math.min(1,t*360);
   a[i]=Math.tanh(attack*(n*.66*Math.exp(-t*39)+mid*2.8*Math.exp(-t*8.0)+low*4.6*Math.exp(-t*3.7)+high*crackle*.25*Math.exp(-t*2.5)));
  }else if(kind==='launch'){
   a[i]=(mid*.92+high*.12)*Math.sin(Math.PI*Math.min(1,t/.52))*Math.exp(-t*1.4);
  }else{
   a[i]=(n*.18+high*crackle*.32+mid*.35)*Math.min(1,t*75)*Math.exp(-t*4.5);
  }
 }
 return buffer;
}
function strengthenRecording(kind,decoded,fallback){
 const rate=context.sampleRate,n=Math.max(Math.ceil(decoded.duration*rate),fallback.length);
 const mix=context.createBuffer(1,n,rate),out=mix.getChannelData(0),noise=fallback.getChannelData(0);
 const channels=Array.from({length:decoded.numberOfChannels},(_,i)=>decoded.getChannelData(i));
 const sampleAt=i=>channels.reduce((sum,ch)=>sum+(ch[i]||0),0)/channels.length;
 let peak=0;for(let i=0;i<decoded.length;i++)peak=Math.max(peak,Math.abs(sampleAt(i)));
 const boost=peak>0?Math.min(5,Math.max(1,.9/peak)):1;
 for(let i=0;i<n;i++){
  const si=Math.min(decoded.length-1,Math.floor(i*decoded.sampleRate/rate));
  const s=i*decoded.sampleRate/rate<decoded.length?sampleAt(si)*boost:0;
  out[i]=Math.tanh(s*(kind==='burst'?1.7:.95)+(noise[i]||0)*(kind==='burst'?.88:.55));
 }
 return mix;
}
async function loadSamples(){
 if(loading)return loading;
 loading=Promise.all(Object.entries(samples).map(async ([key,file])=>{
  try{const res=await fetch(new URL('./assets/sfx/'+file,import.meta.url));if(!res.ok)throw Error('Missing sound effect '+file);
   const decoded=await context.decodeAudioData(await res.arrayBuffer());
   buffers[key]=strengthenRecording(key,decoded,buffers[key]);}
  catch(e){console.warn('Using built-in firework sound:',key,e.message);}
 }));
 return loading;
}
function enable(){
 initialized=true;soundOn=true;refreshSoundButton();
 if(AudioContextClass){
  try{
   if(!context){
    context=new AudioContextClass();master=context.createGain();master.gain.value=volume;
    const limiter=context.createDynamicsCompressor();limiter.threshold.value=-10;limiter.knee.value=12;limiter.ratio.value=8;limiter.attack.value=.002;limiter.release.value=.18;master.connect(limiter);limiter.connect(context.destination);
    for(const kind of Object.keys(samples))buffers[kind]=synthEffect(kind);
   }
   master.gain.setTargetAtTime(volume,context.currentTime,.02);
   context.resume().then(loadSamples).catch(e=>console.warn('Unable to enable audio',e));
  }catch(e){console.warn('Web Audio not available',e);}
 }
 if(fired)startMusic();
}
function disable(){soundOn=false;refreshSoundButton();if(master&&context)master.gain.setTargetAtTime(0,context.currentTime,.02);music.muted=true;}
$('#soundToggle').addEventListener('click',()=>soundOn?disable():enable());refreshSoundButton();
for(const id of ['launch','towerFire','finale'])$('#'+id).addEventListener('click',()=>{if(!initialized)enable();},{capture:true});
window.addEventListener('keydown',e=>{if(e.code==='Space'&&!initialized&&!e.target.matches('input,button,summary'))enable();},{capture:true});
$('#musicFile').addEventListener('change',e=>{
 const file=e.target.files?.[0];if(!file)return;
 if(fired){status.textContent='請先結束演出，再更換音樂';e.target.value='';return;}
 music.pause();if(objectURL)URL.revokeObjectURL(objectURL);objectURL=URL.createObjectURL(file);musicFileName=file.name;setMusicSource(objectURL,file.name);
 if(!soundOn)enable();
});
$('#musicPlay').addEventListener('click',()=>{
 if(!fired){status.textContent='等待倒數剩 7 秒';return;}
 if(musicEnded)return;
 if(!music.paused){musicPausedByUser=true;music.pause();return;}
 musicPausedByUser=false;musicUnavailable=false;if(!soundOn)enable();else startMusic();
});
$('#musicVolume').addEventListener('input',e=>{music.volume=Number(e.target.value)/100;$('#musicVolumeValue').textContent=e.target.value+'%';});
$('#fxVolume').addEventListener('input',e=>{volume=Number(e.target.value)/100;$('#fxVolumeValue').textContent=e.target.value+'%';if(master&&context)master.gain.setTargetAtTime(soundOn?volume:0,context.currentTime,.03);});
function resetShow(){
 fired=false;finaleSent=false;musicEnded=false;clearInterval(timelineTimer);timelineTimer=0;
 for(const src of activeSources){try{src.stop();}catch{}}activeSources.clear();lastSpray=lastBurst=-100;
 music.pause();music.muted=false;
 try{music.currentTime=0;}catch{}
 status.textContent=musicUnavailable?'無法讀取 music.mp3，可選擇本機音樂':trackName()+' · 等待倒數';
}
function primeCountdown(){
 resetShow();musicPausedByUser=false;
 enable();prepareDefaultMusic();musicUnavailable=false;
 try{music.currentTime=0;}catch{}
 // Unlock playback on the actual click; remain silent until the countdown cue.
 music.muted=true;
 music.play().catch(e=>{if(e.name!=='AbortError'&&music.error){musicUnavailable=true;status.textContent='找不到 music.mp3 或無法播放';}});
}
function beginMusic(){
 fired=true;musicEnded=false;finaleSent=false;
 try{music.currentTime=0;}catch{}
 music.muted=!soundOn;startMusic();
 clearInterval(timelineTimer);timelineTimer=setInterval(checkTimeline,50);checkTimeline();
}
function play(kind,x,y,z,power=1){
 if(kind==='burst'||volume<=0||!context||!soundOn||!buffers[kind])return;
 if(context.state==='suspended'){context.resume().catch(()=>{});return;}
 if(context.state!=='running')return;
 if(kind==='spray'){if(context.currentTime-lastSpray<.16)return;lastSpray=context.currentTime;}
 if(kind==='burst'){if(context.currentTime-lastBurst<.11)return;lastBurst=context.currentTime;}
 if(activeSources.size>=42)return;
 const dx=x-position.x,dy=y-position.y,dz=z-position.z,dist=Math.hypot(dx,dy,dz);
 const pan=clamp((dx*position.rx+dz*position.rz)/Math.max(200,dist),-.66,.66);
 const src=context.createBufferSource();activeSources.add(src);src.buffer=buffers[kind];src.playbackRate.value=(kind==='burst'?1:1)*(0.94+Math.random()*.12);
 const gain=context.createGain(),attenuation=clamp(1/(1+dist/3600),.5,1);
 gain.gain.value=attenuation*clamp(power,.5,1.3)*(kind==='burst'?1.5:kind==='spray'?.30:.65);
 if(context.createStereoPanner){const panner=context.createStereoPanner();panner.pan.value=pan;src.connect(gain);gain.connect(panner);panner.connect(master);src.onended=()=>{activeSources.delete(src);src.disconnect();gain.disconnect();panner.disconnect();};}
 else{src.connect(gain);gain.connect(master);src.onended=()=>{activeSources.delete(src);src.disconnect();gain.disconnect();};}
 const delay=kind==='burst'?Math.min(.18,dist/4500):Math.min(.1,dist/4000);
 src.start(context.currentTime+delay);
}
export const fx={
 primeCountdown,beginMusic,resetShow,
 watchMusic(callbacks){watchers=callbacks;},
 listener(x,y,z,rx,rz){Object.assign(position,{x,y,z,rx,rz});},
 // Visual shell breaks are intentionally silent.
 burst(){},
 launch(x,y,z,power=1){play('launch',x,y,z,power);},
 spray(x,y,z,power=1){play('spray',x,y,z,power);}
};
document.querySelectorAll('details.menu').forEach(d=>{d.addEventListener('toggle',()=>{if(d.open)document.querySelectorAll('details.menu').forEach(other=>{if(other!==d)other.open=false;});});d.querySelectorAll('[data-preset],#reset').forEach(button=>button.addEventListener('click',()=>d.open=false));});
document.addEventListener('pointerdown',e=>{document.querySelectorAll('details.menu[open]').forEach(d=>{if(!d.contains(e.target))d.open=false;});});
