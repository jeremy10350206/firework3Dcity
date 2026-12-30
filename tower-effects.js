// Taipei 101 visual choreography. All four sides launch from the tower's tier edges.
// The timeline advances with simulation time so delayed bursts remain synchronized
// even on devices using the slower Canvas compatibility renderer.
export function createTowerEffects({spawn,fx,colors,random=Math.random}){
 const TAU=Math.PI*2,rand=(a,b)=>a+(b-a)*random(),pick=a=>a[Math.floor(random()*a.length)];
 let time=0,queue=[],manualLevel=3,continuous=null,nextShot=0,step=0;
 const schedule=(delay,fn)=>{if(queue.length<240)queue.push({at:time+delay,fn});};
 function update(dt){
  time+=dt;
  // Never wait between scripted rounds: a fresh tier fires every 0.15 seconds.
  if(continuous){
   let emitted=0;
   while(time>=nextShot&&emitted<3){
    const settings=continuous();
    const phase=Math.floor(step/8)%2,level=phase?7-step%8:step%8;
    tier(level,settings.pal||'gold',settings.power??.85,settings.kind||'chrysanthemum',step%3!==1,phase);
    step++;nextShot+=.155;emitted++;
   }
   if(emitted===3&&nextShot<time)nextShot=time+.155;
  }
  const ready=[];
  for(let i=queue.length-1;i>=0;i--)if(queue[i].at<=time){ready.push(queue[i]);queue.splice(i,1);}
  ready.sort((a,b)=>a.at-b.at);for(const event of ready)event.fn();
 }
 function outwardBreak(x,y,z,a,pal,power,kind,withSound){
  const c=colors[pal]||colors.gold, ca=Math.cos(a),sa=Math.sin(a),n=kind==='ring'?30:24;
  if(withSound)fx.burst(x,y,z,.46+power*.28);
  for(let i=0;i<n;i++){
   const theta=i*2.399963,unit=1-2*(i+.5)/n,rad=Math.sqrt(1-unit*unit);
   let sideways=Math.cos(theta)*rad,vertical=Math.sin(theta)*rad,radial=Math.abs(unit);
   if(kind==='ring'){sideways=Math.cos(i/n*TAU);vertical=Math.sin(i/n*TAU);radial=.08;}
   const s=(36+power*31)*rand(.7,1.18),bias=27+power*23;
   const radialSpeed=bias+radial*s;
   const vy=vertical*s+9;
   spawn(x,y,z,ca*radialSpeed-sa*sideways*s,vy,sa*radialSpeed+ca*sideways*s,pick(c),
    rand(1.1,2.0)*(kind==='willow'?1.36:1),{size:rand(1.25,2.6),drag:.986,gravity:kind==='willow'?29:18,trail:kind==='willow'?.28:.14,twinkle:kind==='glitter'||random()<.2});
  }
  spawn(x,y,z,ca*14,3,sa*14,pick(c),.18,{size:10,drag:.99,gravity:0,trail:0});
 }
 function tier(level,pal,power,kind,secondary=true,phase=0){
  const c=colors[pal]||colors.gold,y=124+level*39,r=30-level*.25,gravity=28,drag=.996;
  fx.spray(0,y,0,.55+power*.45);
  for(let side=0;side<4;side++){
   const a=side*Math.PI/2,ca=Math.cos(a),sa=Math.sin(a);
   const originX=ca*r,originZ=sa*r;
   // Defined visual fan rays create long, airy streaks instead of a solid mass at the facade.
   for(let ray=0;ray<9;ray++){
    const u=(ray-4)/4,angle=a+u*.58,elev=.09+.40*(1-u*u)+(phase%2?-.16:0);
    const speed=(142+power*104)*(1-.10*Math.abs(u));
    for(let k=0;k<4;k++){
     const ang=angle+rand(-.022,.022),el=elev+rand(-.046,.046),v=speed*rand(.87,1.13);
     const offset=rand(-6,6);
     spawn(originX-sa*offset,y+rand(-1,1),originZ+ca*offset,
       Math.cos(ang)*Math.cos(el)*v,Math.sin(el)*v,Math.sin(ang)*Math.cos(el)*v,pick(c),
       rand(1.9,3.0),{size:rand(1.35,2.5),drag,gravity,trail:rand(.23,.37),twinkle:random()<.14});
    }
   }
   spawn(originX,y,originZ,0,0,0,pick(c),.13,{size:8,drag:.99,gravity:0,trail:0});
   if(secondary){
    // Outbound "comet" heads ignite into small directional breaks well away from the tower.
    const delay=rand(.95,1.15),ang=a+rand(-.16,.16),el=.27+(phase%2?-.13:.04);
    const speed=(173+power*92);
    const vx=Math.cos(ang)*Math.cos(el)*speed,vy=Math.sin(el)*speed,vz=Math.sin(ang)*Math.cos(el)*speed;
    spawn(originX,y,originZ,vx,vy,vz,pick(c),delay+.08,
      {size:2.7,drag,gravity,trail:.38,twinkle:false});
    const k=-Math.log(drag)*60,factor=(1-Math.exp(-k*delay))/k;
    const endX=originX+vx*factor,endZ=originZ+vz*factor,endY=y+vy*factor-gravity/k*(delay-factor);
    schedule(delay,()=>outwardBreak(endX,endY,endZ,ang,pal,power,kind,side===0||side===2));
   }
  }
 }
 function single(pal='gold',power=.75,kind='chrysanthemum'){
  tier(manualLevel,pal,power,kind,true,0);manualLevel=(manualLevel+1)%8;
 }
 function show(pal='gold',power=.85,kind='chrysanthemum',start=0){
  for(let wave=0;wave<2;wave++)for(let s=0;s<8;s++){
   const level=wave===0?s:7-s;
   schedule(start+wave*1.52+s*.135,()=>tier(level,pal,power,kind,level%2===1||wave===1&&level%2===0,wave));
  }
 }
 function finale(){
  show('gold',1,'chrysanthemum',0);show('white',1,'ring',2.5);show('mixed',1,'glitter',5.0);
 }
 function startContinuous(settings){continuous=settings;nextShot=time;step=0;}
 function stopContinuous(){continuous=null;}
 function clear(){continuous=null;queue.length=0;step=0;}
 return {update,single,show,finale,startContinuous,stopContinuous,clear};
}
