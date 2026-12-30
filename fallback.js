import {fx} from './audio.js';
// Software-rendered 3D city: the same real-time camera and world-space particle controls.
const $=s=>document.querySelector(s), canvas=document.createElement('canvas'), ctx=canvas.getContext('2d',{alpha:false});$('#scene').append(canvas);
const PI=Math.PI,TAU=PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));let seed=9042;function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}const range=(a,b)=>a+(b-a)*rand(),pick=a=>a[0|rand()*a.length];let W,H,DPR;
function resize(){W=innerWidth;H=innerHeight;DPR=Math.min(devicePixelRatio,1.4);canvas.width=W*DPR;canvas.height=H*DPR;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(DPR,0,0,DPR,0,0);}
resize();addEventListener('resize',resize);$('.status span:last-child').textContent='相容 3D';
const cam={x:780,y:480,z:960},target={x:0,y:225,z:0};let yaw,pitch,dist=0,mode='orbit',drag=false,px=0,py=0,mouseButton=0,keys=new Set();let forward,right,up;
function orient(){let dx=target.x-cam.x,dy=target.y-cam.y,dz=target.z-cam.z;dist=Math.hypot(dx,dy,dz);yaw=Math.atan2(dx,dz);pitch=Math.asin(dy/dist);}
orient();
function basis(){forward=[Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)];right=[-Math.cos(yaw),0,Math.sin(yaw)];up=[-Math.sin(yaw)*Math.sin(pitch),Math.cos(pitch),-Math.cos(yaw)*Math.sin(pitch)];}
function project(x,y,z){let a=x-cam.x,b=y-cam.y,c=z-cam.z,depth=a*forward[0]+b*forward[1]+c*forward[2];if(depth<6)return null;let sc=H*.98/depth;return [W/2+(a*right[0]+b*right[1]+c*right[2])*sc,H/2-(a*up[0]+b*up[1]+c*up[2])*sc,depth,sc];}
function orbitPos(){cam.x=target.x-forward[0]*dist;cam.y=target.y-forward[1]*dist;cam.z=target.z-forward[2]*dist;cam.y=Math.max(8,cam.y)}
function toast(text){let e=$('#toast');e.textContent=text;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2000)}
const presets={overview:[780,480,960,0,225,0],street:[-125,24,215,0,240,0],aerial:[1170,1250,1370,0,130,0]};
function jump(name){let p=presets[name];Object.assign(cam,{x:p[0],y:p[1],z:p[2]});Object.assign(target,{x:p[3],y:p[4],z:p[5]});mode='orbit';orient();updateMode()}
function updateMode(){$('#orbit').classList.toggle('active',mode==='orbit');$('#fly').classList.toggle('active',mode==='fly');$('#mobileFlight').classList.toggle('active',mode==='fly');$('#help').textContent=mode==='orbit'?'拖曳旋轉 · 滾輪縮放 · 右鍵平移':'拖曳轉向 · WASD 移動 · Q/E 升降'}
$('#orbit').onclick=()=>{if(mode==='fly'){basis();target.x=cam.x+forward[0]*850;target.y=cam.y+forward[1]*850;target.z=cam.z+forward[2]*850;dist=850;mode='orbit';updateMode()}};$('#fly').onclick=()=>{mode='fly';updateMode();toast('自由飛行 · WASD / Q E / Shift')};document.querySelectorAll('[data-preset]').forEach(b=>b.onclick=()=>jump(b.dataset.preset));$('#reset').onclick=()=>jump('overview');
canvas.addEventListener('pointerdown',e=>{drag=true;px=e.clientX;py=e.clientY;mouseButton=e.button;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-px,dy=e.clientY-py;px=e.clientX;py=e.clientY;if(mouseButton===2&&mode==='orbit'){basis();target.x-=right[0]*dx*dist/900;target.z-=right[2]*dx*dist/900;target.y+=dy*dist/900;orbitPos();}else{yaw-=dx*.005;pitch=clamp(pitch+dy*.004,mode==='orbit'?-.88:-1.4,mode==='orbit'?.1:1.4);basis();if(mode==='orbit')orbitPos()}});canvas.addEventListener('pointerup',()=>drag=false);canvas.addEventListener('pointercancel',()=>drag=false);canvas.addEventListener('contextmenu',e=>e.preventDefault());canvas.addEventListener('wheel',e=>{e.preventDefault();basis();if(mode==='orbit'){dist=clamp(dist+e.deltaY*.9,120,4400);orbitPos()}else{cam.x-=e.deltaY*forward[0];cam.y-=e.deltaY*forward[1];cam.z-=e.deltaY*forward[2]}},{passive:false});
// World-space buildings and street layout; projected on every frame.
const structures=[],pitchGrid=165;
const facadeColors=['#30404d','#263d45','#3d3e48','#35404b','#34424b','#3b373b'];
function addBuilding(x,z,w,d,h,style,tower=false,y=0,topW=w,topD=d){structures.push({x,z,w,d,h,style:style%6,tower,y,topW,topD,windows:8192*rand()|0})}
for(let ix=-12;ix<12;ix++)for(let iz=-12;iz<12;iz++){let cx=(ix+.5)*pitchGrid,cz=(iz+.5)*pitchGrid,r=Math.hypot(cx,cz);if(r<165||r>2770)continue;let central=Math.exp(-((r/870)**2)),n=r<1020?4:2;for(let i=0;i<n;i++){let x=cx+(i%2?35:-35)+range(-7,7),z=cz+(i/2>=1?35:-35)+range(-7,7);let h=range(15,49)+central*range(15,125);if(r<620&&rand()<.15)h+=range(55,115);addBuilding(x,z,range(42,62),range(43,62),h,Math.floor(rand()*6));}}
for(let [x,z,w,d,h] of [[156,-96,50,55,230],[-195,90,63,47,205],[182,166,61,54,168],[-175,-184,72,58,147],[42,228,54,44,128],[245,-210,61,68,188]])addBuilding(x,z,w,d,h,0);
addBuilding(0,0,123,104,6,0,true,0);addBuilding(0,0,88,88,70,0,true,18,63,63);addBuilding(0,0,98,90,15,0,true,6);
for(let i=0;i<8;i++){let w=43-i*.65,top=63-i*.62,y=90+i*39;addBuilding(0,0,w,w,34,0,true,y,top,top);addBuilding(0,0,top+2,top+2,4,0,true,y+34,top+2,top+2);}
addBuilding(0,0,43,43,36,0,true,402,32,32);addBuilding(0,0,27,27,24,0,true,439,19,19);addBuilding(0,0,18,18,14,0,true,463,10,10);addBuilding(0,0,5,5,30,0,true,478,1,1);
const stars=Array.from({length:250},()=>[rand(),rand()*.6,range(.15,1.2),range(.2,.75)]);
const roadLines=[];for(let k=-12;k<=12;k++){const p=k*165;roadLines.push([p,-2150,p,2150],[-2150,p,2150,p])}
function poly(pts,fill,stroke,lineWidth=1){if(pts.some(p=>!p))return;ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(let i=1;i<pts.length;i++)ctx.lineTo(pts[i][0],pts[i][1]);ctx.closePath();ctx.fillStyle=fill;ctx.fill();if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=lineWidth;ctx.stroke()}}
function line(a,b,color,width=1){if(!a||!b)return;ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
function mixPoint(a,b,t){return [a[0]*(1-t)+b[0]*t,a[1]*(1-t)+b[1]*t]}
const facadeLit=['#f6d098','#ffedc7','#a6c6db','#f2b777','#ffe8a3'];
function drawFace(pts,building,face,depth){let b=building,tower=b.tower;const col=tower?(face%2?'#173c48':'#254c58'):facadeColors[(b.style+face%2)%facadeColors.length];poly(pts,col,tower?'#79979c55':'#0f1923',tower?.85:.4);
 let hpx=Math.max(Math.abs(pts[0][1]-pts[3][1]),Math.abs(pts[1][1]-pts[2][1])),wpx=Math.hypot(pts[0][0]-pts[1][0],pts[0][1]-pts[1][1]);if(wpx<4||hpx<4||b.h<8)return;
 let rows=clamp(Math.round(b.h/4),2,32),cols=clamp(Math.round((face%2?b.d:b.w)/5),3,12);
 if(depth>1700){rows=Math.min(rows,10);cols=Math.min(cols,6)}if(depth>2500){rows=Math.min(rows,6);cols=4}
 if(hpx/rows<1.35){rows=Math.max(2,Math.ceil(hpx/1.35));}if(wpx/cols<1.3)cols=Math.max(2,Math.ceil(wpx/1.3));
 for(let j=0;j<rows;j++){let t=(j+.43)/rows;let a=mixPoint(pts[0],pts[3],t),d=mixPoint(pts[1],pts[2],t);let aa=mixPoint(pts[0],pts[3],(j+.78)/rows),dd=mixPoint(pts[1],pts[2],(j+.78)/rows);for(let i=0;i<cols;i++){let hash=(b.windows*7+i*17+j*31+face*13)%53;if(hash%9>4)continue;let u=(i+.13)/cols,v=(i+.75)/cols;ctx.globalAlpha=hash%3===0?.94:.6;poly([mixPoint(a,d,u),mixPoint(a,d,v),mixPoint(aa,dd,v),mixPoint(aa,dd,u)],facadeLit[hash%5]);} }ctx.globalAlpha=1;
 if(tower){for(let i=0;i<=4;i++){const u=i/4;line(mixPoint(pts[0],pts[1],u),mixPoint(pts[3],pts[2],u),'#7faaaa88',.8)}line(pts[3],pts[2],'#b4eff6',1.3)}
}
function drawBuilding(b){let x=b.x,z=b.z,y=b.y,h=b.h,w=b.w/2,d=b.d/2,wt=b.topW/2,dt=b.topD/2;let p=[project(x-w,y,z-d),project(x+w,y,z-d),project(x+w,y,z+d),project(x-w,y,z+d),project(x-wt,y+h,z-dt),project(x+wt,y+h,z-dt),project(x+wt,y+h,z+dt),project(x-wt,y+h,z+dt)];if(p.some(x=>!x))return;if(p.every(q=>q[0]<-10||q[0]>W+10||q[1]<-10||q[1]>H+10))return;let visible=[];if(cam.z<z-d)visible.push(0);if(cam.x>x+w)visible.push(1);if(cam.z>z+d)visible.push(2);if(cam.x<x-w)visible.push(3);if(!visible.length)visible=[0,1,2,3];for(let f of visible)drawFace([p[f],p[(f+1)%4],p[4+(f+1)%4],p[4+f]],b,f,p[f][2]);if(cam.y>y+h){poly([p[4],p[5],p[6],p[7]],b.tower?'#31505b':'#252d38','#62717e44',.8);if(b.tower&&h===4){ctx.save();ctx.shadowColor='#97ddff';ctx.shadowBlur=7;for(let i=4;i<8;i++)line(p[i],p[4+(i-3)%4],'#c8f4ff',1.2);ctx.restore()}}}
const colors={gold:['#ffcc71','#ffe3b9','#ffb948'],pink:['#ff6aa5','#ff9bc7','#ffd5e9'],blue:['#62aaff','#9bcbff','#d9e7ff'],green:['#56f3ae','#a4ffc7','#d5ffe7'],white:['#fff1d6','#ffffff','#cceaff'],mixed:['#ffce7b','#ff67b2','#72b8ff','#6cefb7','#cc99ff']};
let particles=[],rockets=[],type='chrysanthemum',pal='gold',power=.75,auto=true,timer=.8,showTimer=0;function spark(x,y,z,vx,vy,vz,col,life,trail=.15,size=2,grav=11,drag=.97){if(particles.length<12000)particles.push({x,y,z,vx,vy,vz,col,life,max:life,trail,size,grav,drag})}
function burst(x,y,z,t=type,p=pal,pow=power){fx.burst(x,y,z,pow);let n=100+pow*130,v=75+pow*65;
 for(let i=0;i<n;i++){let a=i*2.399963,yy=1-2*(i+.5)/n,r=Math.sqrt(1-yy*yy),vx=Math.cos(a)*r,vy=yy,vz=Math.sin(a)*r;if(t==='ring'){a=i/n*TAU;vx=Math.cos(a);vy=Math.sin(a)*.9;vz=Math.sin(a)*.3}let speed=v*range(.72,1.08)*(t==='willow'?.8:1);spark(x,y,z,vx*speed,vy*speed,vz*speed,pick(colors[p]),range(2,3.6)*(t==='willow'?1.32:1),t==='willow'?.24:t==='glitter'?.08:.14,range(1.1,2.4),t==='willow'?20:10);}
}
function launch(t=type,p=pal,pow=power){let a=range(0,TAU),r=range(155,410);rockets.push({x:Math.cos(a)*r,z:Math.sin(a)*r,y:8,h:range(370,620),t:0,d:range(1,1.7),kind:t,pal:p,pow})}
function towerShow(p=pal,pow=power){
 for(let wave=0;wave<3;wave++)for(let s=0;s<8;s++){
  let level=wave===1?7-s:s;
  setTimeout(()=>{fx.spray(0,124+level*39,0,pow);for(let side=0;side<4;side++){let a=side*PI/2,r=30-level*.25;
    for(let k=0;k<35;k++){let q=a+range(-.29,.29),elev=range(-.10,.56),v=range(112,210)*(.63+pow*.58);
      spark(Math.cos(a)*r+range(-1,1),124+level*39,Math.sin(a)*r+range(-1,1),Math.cos(q)*Math.cos(elev)*v,Math.sin(elev)*v,Math.sin(q)*Math.cos(elev)*v,pick(colors[p]),range(1.4,2.7),.22,range(1.5,2.6),34,.991)}
    spark(Math.cos(a)*r,124+level*39,Math.sin(a)*r,0,0,0,'#fff1d2',.20,.05,10,0);
  }},wave*850+s*75)
 }setTimeout(()=>burst(0,535,0,'chrysanthemum',p,pow),2500)
}
function shoot(){launch();if(power>.6)launch();toast('煙火已發射')};
$('#launch').onclick=shoot;$('#towerFire').onclick=()=>{towerShow();toast('101 四面多層噴射煙火秀')};$('#finale').onclick=()=>{for(let i=0;i<21;i++)setTimeout(()=>{launch(pick(['ring','willow','chrysanthemum','glitter']),pick(Object.keys(colors)),1);if(i%10===0)towerShow('gold',1)},i*225);toast('盛大終章 · 煙火齊放')};
$('#autoplay').onclick=()=>{auto=!auto;$('#autoplay').classList.toggle('on',auto);$('#autoplay').setAttribute('aria-checked',auto);$('#showStatus').textContent=auto?'自動演出':'手動模式'};
document.querySelectorAll('[data-type]').forEach(el=>el.onclick=()=>{type=el.dataset.type;document.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('selected',el===x))});document.querySelectorAll('[data-palette]').forEach(el=>el.onclick=()=>{pal=el.dataset.palette;document.querySelectorAll('[data-palette]').forEach(x=>x.classList.toggle('selected',el===x))});$('#power').oninput=e=>{power=+e.target.value/100;$('#powerValue').textContent=e.target.value+'%'};
function hide(){let v=$('#experience').classList.toggle('hidden-ui');$('#restoreUI').hidden=!v}$('#hideUI').onclick=hide;$('#restoreUI').onclick=hide;$('#fullscreen').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{toast('目前瀏覽器不支援全螢幕')}};
addEventListener('keydown',e=>{if(e.target.matches('input,button')&&e.code==='Space')return;keys.add(e.code);if(e.code==='Space'){e.preventDefault();if(!e.repeat)shoot()}if(e.code==='KeyF'&&!e.repeat)hide();if(e.code==='KeyR')jump('overview')});addEventListener('keyup',e=>keys.delete(e.code));addEventListener('blur',()=>keys.clear());document.querySelectorAll('[data-key]').forEach(el=>{let k=el.dataset.key;el.addEventListener('pointerdown',e=>{el.setPointerCapture(e.pointerId);keys.add(k)});for(let ev of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(ev,()=>keys.delete(k))});
function update(dt){basis();fx.listener(cam.x,cam.y,cam.z,right[0],right[2]);if(mode==='fly'){const sp=(keys.has('ShiftLeft')?440:150)*dt;let f=(keys.has('KeyW')||keys.has('ArrowUp')?1:0)-(keys.has('KeyS')||keys.has('ArrowDown')?1:0),r=(keys.has('KeyD')||keys.has('ArrowRight')?1:0)-(keys.has('KeyA')||keys.has('ArrowLeft')?1:0);cam.x+=sp*(f*forward[0]+r*right[0]);cam.y+=sp*(f*forward[1]+(keys.has('KeyE')?1:0)-(keys.has('KeyQ')?1:0));cam.z+=sp*(f*forward[2]+r*right[2]);cam.y=clamp(cam.y,8,2800);cam.x=clamp(cam.x,-3600,3600);cam.z=clamp(cam.z,-3600,3600);}
 for(let i=rockets.length-1;i>=0;i--){let r=rockets[i];if(r.t===0)fx.launch(r.x,8,r.z,r.pow);r.t+=dt;let t=Math.min(1,r.t/r.d);r.y=8+r.h*(1-(1-t)**1.55);for(let k=0;k<3;k++)spark(r.x+range(-2,2),r.y,r.z+range(-2,2),range(-3,3),-35,range(-3,3),pick(colors[r.pal]),.6,.08,1.7,3);if(t>=1){burst(r.x,r.y,r.z,r.kind,r.pal,r.pow);rockets.splice(i,1)}}
 for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=dt;if(p.life<=0||p.y<0){particles[i]=particles[particles.length-1];particles.pop();continue;}let damp=p.drag**(dt*60);p.vx*=damp;p.vy*=damp;p.vz*=damp;p.vy-=p.grav*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
 if(auto){timer-=dt;showTimer+=dt;if(timer<0){launch(pick(['ring','willow','chrysanthemum','glitter']),pick(Object.keys(colors)),range(.7,1));if(rand()<.5)launch('chrysanthemum','gold',.85);timer=range(.75,1.5)}if(showTimer>10){towerShow('gold',.85);showTimer=0}}
 $('#altitude').textContent='高度 '+Math.round(cam.y)+' m';$('#needle').style.transform='rotate('+(yaw*180/PI+180)+'deg)';let m=project(0,540,0),mark=$('#landmark');if(m&&m[0]>0&&m[0]<W&&m[1]>60&&m[1]<H*.8){mark.style.left=m[0]+'px';mark.style.top=m[1]+'px';mark.style.opacity=1}else mark.style.opacity=0;
}
function draw(){let grad=ctx.createLinearGradient(0,0,0,H);grad.addColorStop(0,'#070c1c');grad.addColorStop(.6,'#19243a');grad.addColorStop(1,'#28313d');ctx.fillStyle=grad;ctx.fillRect(0,0,W,H);for(let s of stars){ctx.globalAlpha=s[3];ctx.fillStyle='#b5ccee';ctx.fillRect(s[0]*W,s[1]*H,s[2],s[2])}ctx.globalAlpha=1;
 // Render distant ridges and ground plane in perspective.
 let horizon=H*.5+Math.tan(pitch)*H*.98,base=clamp(horizon,0,H);
 ctx.fillStyle='#182335';ctx.beginPath();ctx.moveTo(0,H);for(let i=0;i<=W;i+=12){let n=34+23*Math.sin(i*.008+yaw*3)+13*Math.sin(i*.028+yaw);ctx.lineTo(i,base-n)}ctx.lineTo(W,H);ctx.fill();
 const ground=ctx.createLinearGradient(0,clamp(base,0,H-1),0,H);ground.addColorStop(0,'#1f2730');ground.addColorStop(1,'#151a20');ctx.fillStyle=ground;ctx.fillRect(0,base,W,H-base);
 for(let a of roadLines){let [x1,z1,x2,z2]=a;for(let k=0;k<24;k++){let t=k/24,u=(k+1)/24;let a1=project(x1+(x2-x1)*t,.3,z1+(z2-z1)*t),a2=project(x1+(x2-x1)*u,.3,z1+(z2-z1)*u);if(a1&&a2){line(a1,a2,'#0d131b',Math.max(.8,20*a1[3]));line(a1,a2,'#99916a65',Math.max(.25,a1[3]*.7));}}}
 // Depth-sort whole buildings, including individual Taipei 101 segments.
 const sorted=[];for(let b of structures){let p=project(b.x,b.y+b.h*.5,b.z);if(!p||p[0]<-W*.4||p[0]>W*1.4||p[1]<-H*.5||p[1]>H*1.5)continue;sorted.push([p[2],b])}sorted.sort((a,b)=>b[0]-a[0]);for(let [d,b] of sorted)drawBuilding(b);
 // Spark trails are projected from live particle positions and their velocity.
 ctx.globalCompositeOperation='lighter';for(let p of particles){let a=project(p.x,p.y,p.z);if(!a||a[0]<-30||a[0]>W+30||a[1]<-30||a[1]>H+30)continue;let f=Math.pow(p.life/p.max,.65),b=project(p.x-p.vx*p.trail,p.y-p.vy*p.trail,p.z-p.vz*p.trail);ctx.globalAlpha=f*.75;line(a,b,p.col,Math.max(.45,Math.min(2,p.size*a[3]*.7)));ctx.fillStyle=p.col;let s=clamp(p.size*a[3],.8,4);ctx.globalAlpha=f*.95;ctx.beginPath();ctx.arc(a[0],a[1],s*.65,0,TAU);ctx.fill();ctx.globalAlpha=f*.16;ctx.beginPath();ctx.arc(a[0],a[1],s*2.5,0,TAU);ctx.fill();}
 ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
}
burst(-215,480,-125,'chrysanthemum','gold',.9);burst(195,530,30,'chrysanthemum','pink',.85);burst(-310,390,210,'ring','white',.65);towerShow('gold',.8);
let last=performance.now(),first=true;function frame(now){let dt=Math.min(.06,Math.max(.01,(now-last)/1000));last=now;update(dt);draw();if(first){first=false;$('#loader').classList.add('hide');setTimeout(()=>$('#loader').remove(),700)}requestAnimationFrame(frame)}requestAnimationFrame(frame);
