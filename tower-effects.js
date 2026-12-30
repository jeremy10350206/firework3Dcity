// Shared visual choreography for WebGL and Canvas. Every comet originates on Taipei 101.
export function createTowerEffects({spawn,fx,colors,random=Math.random}){
 const TAU=Math.PI*2,rand=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)];
 let time=0,queue=[],manualLevel=3,continuous=null,nextShot=0,step=0,grand=false;
 const schedule=(delay,fn,airborne=false)=>{if(queue.length<240)queue.push({at:time+delay,fn,airborne});};
 // Each scene is a different combination of motion, color, tempo and shell shape.
 // The fountain underneath never pauses, even during the spherical aerial breaks.
 const scenes=[
  {length:24,motion:'fan',colors:['gold','gold','white'],shells:['chrysanthemum','sphere','chrysanthemum'],every:4,interval:.15},
  {length:24,motion:'sweep',colors:['blue','white','blue','pink'],shells:['ring','sphere','ring'],every:3,interval:.16},
  {length:28,motion:'comet',colors:['pink','gold','white','pink'],shells:['sphere','double','sphere'],every:3,interval:.17},
  {length:24,motion:'waterfall',colors:['gold','green','white','blue'],shells:['willow','sphere','willow'],every:4,interval:.16},
  {length:24,motion:'cross',colors:['green','blue','pink','white'],shells:['ring','double','sphere'],every:3,interval:.145},
  {length:28,motion:'fan',colors:['gold','mixed','white','gold'],shells:['double','sphere','glitter','ring'],every:3,interval:.13}
 ];
 const cycleLength=scenes.reduce((n,s)=>n+s.length,0);
 function cue(i,settings){
  let k=i%cycleLength,scene=scenes[0],sceneIndex=0;
  for(let s=0;s<scenes.length;s++){scene=scenes[s];sceneIndex=s;if(k<scene.length)break;k-=scene.length;}
  let wave=Math.floor(k/8),level=wave%2?7-k%8:k%8;
  if(scene.motion==='cross')level=[0,7,2,5,4,3,6,1][k%8];
  if(scene.motion==='comet')level=[3,5,7,6,4,2,1,0][k%8];
  const pal=settings.pal==='mixed'||!settings.pal?scene.colors[Math.floor(k/3)%scene.colors.length]:settings.pal;
  const autoKind=!settings.kind||settings.kind==='choreography';
  const chosen=autoKind?scene.shells[Math.floor(k/scene.every)%scene.shells.length]:settings.kind;
  const shell=k%scene.every===0?chosen:null;
  return {level,pal,power:settings.power??.85,shell,motion:scene.motion,phase:i%16,sidePair:(Math.floor(k/scene.every)+sceneIndex)%2,interval:scene.interval};
 }
 function grandCue(i,settings){
  return {level:[0,7,1,6,2,5,3,4][i%8],pal:['gold','white','mixed','gold'][Math.floor(i/3)%4],
    power:Math.min(1.12,Math.max(.95,(settings.power??.75)*1.32)),
    shell:i%2===0?['double','sphere','ring','sphere'][Math.floor(i/2)%4]:null,
    motion:i%8<4?'fan':'comet',phase:i,sidePair:Math.floor(i/2)%2,interval:.115};
 }
 function update(dt){
  time+=dt;
  if(continuous){
   let emitted=0;
   while(time>=nextShot&&emitted<3){
    const settings=continuous(),c=grand?grandCue(step,settings):cue(step,settings);
    tier(c.level,c.pal,c.power,c.shell,c.motion,c.phase,c.sidePair);
    if(grand&&step%4===0)tier(7-c.level,'white',c.power,step%8===0?'double':null,'cross',step,1-c.sidePair);
    nextShot+=c.interval;step++;emitted++;
   }
   if(emitted===3&&nextShot<time)nextShot=time+.15;
  }
  const ready=[];
  for(let i=queue.length-1;i>=0;i--)if(queue[i].at<=time){ready.push(queue[i]);queue.splice(i,1);}
  ready.sort((a,b)=>a.at-b.at);for(const event of ready)event.fn();
 }
 function outwardBreak(x,y,z,a,pal,power,kind){
  const c=colors[pal]||colors.gold,ca=Math.cos(a),sa=Math.sin(a);
  // A true three-dimensional sphere, rather than a directional blob or screen-space circle.
  // Near-uniform radii make the peony's outline round from every camera angle.
  const spherical=kind==='sphere'||kind==='double'||kind==='chrysanthemum'||kind==='willow'||kind==='glitter';
  const ring=kind==='ring',double=kind==='double',willow=kind==='willow',glitter=kind==='glitter';
  const n=ring?68:double?116:kind==='sphere'?100:willow?75:glitter?62:86;
  const radius=(ring?98:kind==='sphere'||double?116:kind==='chrysanthemum'?92:82)*(0.75+power*.4);
  const drift=ring?9:14;
  fx.burst(x,y,z,.68+power*.34);
  for(let i=0;i<n;i++){
   const inner=double&&i>=82,j=inner?i-82:i,count=inner?n-82:double?82:n;
   const theta=j*2.3999632297,u=1-2*(j+.5)/count,r=Math.sqrt(1-u*u);
   let dx=Math.cos(theta)*r,dy=u,dz=Math.sin(theta)*r;
   if(ring){const t=j/count*TAU;dx=Math.cos(t)*.1;dy=Math.sin(t);dz=Math.cos(t);}
   const v=radius*(inner?.51:1)*rand(.94,1.06),life=(willow?3.7:ring?2.65:2.75)*rand(.84,1.15);
   const burstColor=inner?pick(colors.white||c):pick(c);
   spawn(x,y,z,ca*(dx*v+drift)-sa*dz*v,dy*v+5,sa*(dx*v+drift)+ca*dz*v,burstColor,
    life,{size:rand(2.0,3.8),drag:willow?.991:.986,gravity:willow?27:10,trail:willow?.30:glitter?.09:.19,twinkle:glitter||random()<.15});
  }
  // Short flash and warm, slowly falling embers inside the round shell.
  spawn(x,y,z,ca*drift,4,sa*drift,pick(c),.21,{size:19,drag:.99,gravity:0,trail:0});
  if(spherical)for(let i=0;i<8;i++)spawn(x,y,z,rand(-24,24),rand(-16,22),rand(-24,24),pick(colors.white||c),rand(.38,.9),{size:rand(2,4),drag:.98,gravity:12,trail:.08,twinkle:true});
 }
 function tier(level,pal,power,shell,motion='fan',phase=0,sidePair=-1){
  const c=colors[pal]||colors.gold,y=124+level*39,r=30-level*.25,gravity=28,drag=.996;
  fx.spray(0,y,0,.55+power*.45);
  for(let side=0;side<4;side++){
   const a=side*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);
   const originX=ca*r,originZ=sa*r;
   const wide=motion==='fan'?.70:motion==='sweep'?.48:motion==='waterfall'?.27:motion==='comet'?.20:.50;
   const rays=motion==='comet'?5:motion==='waterfall'?7:9;
   const sweep=motion==='sweep'?Math.sin(phase*Math.PI/8)*.38:motion==='cross'?(side%2?-.3:.3)*(phase%2?1:-1):0;
   for(let ray=0;ray<rays;ray++){
    const u=2*ray/(rays-1)-1,angle=a+u*wide+sweep;
    let elev=.08+.39*(1-u*u),speed=(140+power*103)*(1-.1*Math.abs(u)),life=rand(1.8,2.7),grav=gravity,trail=rand(.24,.38);
    if(motion==='sweep'){elev=.18+u*.30+Math.sin(phase*Math.PI/8)*.16;speed*=1.04;}
    if(motion==='comet'){elev=.30+.47*(1-Math.abs(u));speed*=1.18;trail=.48;life=rand(1.55,2.25);}
    if(motion==='waterfall'){elev=-.08+u*.14;speed*=.76;life=rand(2.35,3.3);grav=46;trail=.38;}
    if(motion==='cross'){elev=(side%2?.38:.10)+u*.24;speed*=1.10;}
    for(let k=0;k<(motion==='comet'?3:4);k++){
     const ang=angle+rand(-.024,.024),el=elev+rand(-.045,.045),v=speed*rand(.86,1.12),offset=rand(-6,6);
     spawn(originX-sa*offset,y+rand(-1,1),originZ+ca*offset,
       Math.cos(ang)*Math.cos(el)*v,Math.sin(el)*v,Math.sin(ang)*Math.cos(el)*v,pick(c),
       life,{size:rand(1.4,2.65),drag,gravity:grav,trail,twinkle:random()<.17});
    }
   }
   spawn(originX,y,originZ,0,0,0,pick(c),.13,{size:8,drag:.99,gravity:0,trail:0});
   if(shell&&(sidePair===-1||side%2===sidePair)){
    // Two opposite sides per cue, rotating the active pair. This leaves room
    // for each fully round burst to be read as a separate shell beside the tower.
    const delay=rand(1.17,1.40),ang=a+rand(-.09,.09),el=motion==='comet'?.61:motion==='waterfall'?.37:rand(.22,.42);
    const speed=225+power*96,vx=Math.cos(ang)*Math.cos(el)*speed,vy=Math.sin(el)*speed,vz=Math.sin(ang)*Math.cos(el)*speed;
    spawn(originX,y,originZ,vx,vy,vz,pick(c),delay+.09,{size:4.2,drag,gravity,trail:.48,twinkle:false});
    const k=-Math.log(drag)*60,factor=(1-Math.exp(-k*delay))/k;
    const endX=originX+vx*factor,endZ=originZ+vz*factor,endY=y+vy*factor-gravity/k*(delay-factor);
    schedule(delay,()=>outwardBreak(endX,endY,endZ,ang,pal,power,shell),true);
   }
  }
 }
 function single(pal='gold',power=.75,kind='choreography'){
  tier(manualLevel,pal,power,kind==='choreography'?'sphere':kind,'fan',0,-1);
  manualLevel=(manualLevel+1)%8;
 }
 function show(pal='gold',power=.85,kind='choreography',start=0){
  for(let wave=0;wave<2;wave++)for(let s=0;s<8;s++){
   const level=wave===0?s:7-s,shell=s%3===0?(kind==='choreography'?(wave?'ring':'sphere'):kind):null;
   schedule(start+wave*1.52+s*.135,()=>tier(level,pal,power,shell,wave?'sweep':'fan',s,Math.floor(s/3)%2));
  }
 }
 function finale(){
  show('gold',1,'double',0);show('white',1,'ring',2.5);show('mixed',1,'sphere',5.0);
 }
 function startContinuous(settings){grand=false;continuous=settings;nextShot=time;step=0;}
 function startFinale(settings){grand=true;continuous=settings;nextShot=time;step=0;}
 function stopContinuous(){continuous=null;grand=false;}
 // End the launch sequence but let any comets already in flight complete their bursts.
 function finish(){continuous=null;grand=false;queue=queue.filter(event=>event.airborne);}
 function clear(){continuous=null;grand=false;queue.length=0;step=0;}
 return {update,single,show,finale,startContinuous,startFinale,stopContinuous,finish,clear,get pending(){return queue.length;}};
}
