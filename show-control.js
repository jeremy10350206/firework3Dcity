import {fx} from './audio.js?v=9';

// The clock is based on a monotonic deadline, never a frame-count decrement.
export function createCountdownClock({deadline,onTick,onMusic,onZero}){
 let last=-1,musicStarted=false,finished=false;
 return now=>{
  if(finished)return false;
  const remaining=Math.max(0,deadline-now);
  const shown=Math.ceil(remaining/1000);
  if(shown!==last){last=shown;onTick(shown);}
  if(!musicStarted&&remaining<=7000){musicStarted=true;onMusic();}
  if(remaining<=0){finished=true;onZero();return false;}
  return true;
 };
}
export function initShow({onStart,onFinale,onFinish,isSettled,onReset}){
 const root=document.querySelector('#experience'),button=document.querySelector('#showButton');
 const display=document.querySelector('#countdownDisplay'),number=document.querySelector('#countdownNumber');
 const controls=['launch','towerFire','finale','autoplay'].map(id=>document.getElementById(id));
 let state='ready',frameId=0,musicTimer=0,zeroTimer=0,hideTimer=0,advance=null;
 function setState(s){state=s;root.dataset.showState=s;button.textContent=s==='ready'?'開始倒數':s==='counting'?'取消倒數':s==='ending'?'收尾中…':'結束演出';button.disabled=s==='ending';controls.forEach(c=>c.disabled=s!=='running');}
 function clearTimers(){cancelAnimationFrame(frameId);clearTimeout(musicTimer);clearTimeout(zeroTimer);clearTimeout(hideTimer);}
 function reset(){clearTimers();advance=null;onReset();fx.resetShow();display.hidden=true;display.classList.remove('finished');setState('ready');}
 function finish(){
  if(state==='counting'){reset();return;}
  if(state!=='running')return;
  clearTimers();advance=null;display.hidden=true;
  setState('ending');onFinish();fx.resetShow();
  // Keep the renderer alive until the last airborne particle has faded naturally.
  const settle=()=>{if(state!=='ending')return;
   if(isSettled()){reset();return;}frameId=requestAnimationFrame(settle);
  };
  frameId=requestAnimationFrame(settle);
 }
 function start(){
  clearTimers();onReset();display.hidden=false;display.classList.remove('finished');number.textContent='10';setState('counting');
  // This happens directly within the Start button gesture, unlocking browser audio.
  fx.primeCountdown();
  const startAt=performance.now(),deadline=startAt+10000;
  advance=createCountdownClock({deadline,onTick:n=>number.textContent=String(n),
   onMusic:()=>fx.beginMusic(),
   onZero:()=>{if(state!=='counting')return;setState('running');onStart();hideTimer=setTimeout(()=>{display.classList.add('finished');hideTimer=setTimeout(()=>{if(state==='running')display.hidden=true;},250);},450);}
  });
  const tick=now=>{if(state==='counting'&&advance(now))frameId=requestAnimationFrame(tick);};
  frameId=requestAnimationFrame(tick);
  musicTimer=setTimeout(()=>{if(state==='counting')advance(performance.now());},3000);
  zeroTimer=setTimeout(()=>{if(state==='counting')advance(performance.now());},10000);
 }
 fx.watchMusic({
  onFinale:()=>{if(state==='running')onFinale?.();},
  onEnd:finish
 });
 button.addEventListener('click',()=>{if(state==='ready')start();else if(state==='running')finish();else if(state==='counting')reset();});
 setState('ready');
 return {get running(){return state==='running';},reset};
}
