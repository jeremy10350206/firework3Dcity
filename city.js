import {fx} from './audio.js';
import * as THREE from 'three';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {EffectComposer} from 'three/addons/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/addons/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/addons/postprocessing/UnrealBloomPass.js';
import {OutputPass} from 'three/addons/postprocessing/OutputPass.js';
const $=s=>document.querySelector(s), scene=new THREE.Scene(), canvasEl=$('#scene');
let renderer;
try{renderer=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance',alpha:false});}catch(e){import('./fallback.js?v=3');throw e;}
renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.setClearColor(0x060813);renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.25;canvasEl.appendChild(renderer.domElement);
const camera=new THREE.PerspectiveCamera(49,innerWidth/innerHeight,1,18000);
const orbit=new OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.dampingFactor=.075;orbit.minDistance=120;orbit.maxDistance=4800;orbit.maxPolarAngle=Math.PI*.49;orbit.target.set(0,205,0);
scene.fog=new THREE.FogExp2(0x10172b,.00017);
scene.add(new THREE.HemisphereLight(0x95b5e5,0x262335,2.0));const moon=new THREE.DirectionalLight(0xa2bcff,2.3);moon.position.set(-500,1000,550);scene.add(moon);
const warm=new THREE.DirectionalLight(0xffc27d,.7);warm.position.set(400,180,-200);scene.add(warm);
const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));const bloom=new UnrealBloomPass(new THREE.Vector2(innerWidth,innerHeight),.75,.42,.77);composer.addPass(bloom);composer.addPass(new OutputPass());
let seed=9992;const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};const range=(a,b)=>a+(b-a)*rand();const pick=a=>a[Math.floor(rand()*a.length)];
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));const TAU=2*Math.PI;
function canvasTexture(w,h,fn){const c=document.createElement('canvas');c.width=w;c.height=h;fn(c.getContext('2d'));const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;}
function mat(c,rough=.78){return new THREE.MeshStandardMaterial({color:c,roughness:rough});}
const dummy=new THREE.Object3D(), boxGeo=new THREE.BoxGeometry(1,1,1);
function meshBox(w,h,d,x,y,z,material,parent=scene){const m=new THREE.Mesh(boxGeo,material);m.scale.set(w,h,d);m.position.set(x,y,z);parent.add(m);return m;}
function batches(geo,material,items){const m=new THREE.InstancedMesh(geo,material,items.length);for(let i=0;i<items.length;i++){const a=items[i];dummy.position.set(a[0],a[1],a[2]);dummy.scale.set(a[3],a[4],a[5]);dummy.rotation.set(0,a[6]||0,0);dummy.updateMatrix();m.setMatrixAt(i,dummy.matrix);}m.instanceMatrix.needsUpdate=true;m.computeBoundingSphere();scene.add(m);return m;}
// Deep atmospheric sky.
const skyGeo=new THREE.SphereGeometry(12000,40,24);
const skyMat=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,uniforms:{},vertexShader:'varying vec3 vP;void main(){vP=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 vP;void main(){float y=normalize(vP).y;vec3 top=vec3(.008,.012,.033), horizon=vec3(.045,.064,.12);vec3 c=mix(horizon,top,smoothstep(-.02,.72,y));float glow=pow(max(0.,1.-abs(y-.04)*5.),4.);c+=vec3(.018,.009,.021)*glow;gl_FragColor=vec4(c,1.);}`});
scene.add(new THREE.Mesh(skyGeo,skyMat));
const starPos=[],starColors=[];for(let i=0;i<1500;i++){let theta=range(0,TAU),y=range(.08,1),r=Math.sqrt(1-y*y);starPos.push(Math.cos(theta)*r*10500,y*10500,Math.sin(theta)*r*10500);let c=range(.22,.75);starColors.push(c,c,c*1.15)}
const starGeo=new THREE.BufferGeometry();starGeo.setAttribute('position',new THREE.Float32BufferAttribute(starPos,3));starGeo.setAttribute('color',new THREE.Float32BufferAttribute(starColors,3));scene.add(new THREE.Points(starGeo,new THREE.PointsMaterial({size:5,sizeAttenuation:true,vertexColors:true,transparent:true,opacity:.7,depthWrite:false})));
const groundSize=5200, pitch=165, cityHalf=15;const cityGround=canvasTexture(2048,2048,ctx=>{
 ctx.fillStyle='#21242b';ctx.fillRect(0,0,2048,2048);const px=2048/groundSize;
 for(let i=-cityHalf;i<=cityHalf;i++){const p=(i*pitch+groundSize/2)*px;ctx.fillStyle='#10141c';ctx.fillRect(p-12*px,0,24*px,2048);ctx.fillRect(0,p-12*px,2048,24*px);ctx.fillStyle='#51504b';ctx.fillRect(p-12*px,0,1.5*px,2048);ctx.fillRect(p+10.5*px,0,1.5*px,2048);ctx.fillRect(0,p-12*px,2048,1.5*px);ctx.fillRect(0,p+10.5*px,2048,1.5*px);ctx.strokeStyle='#54534e';ctx.lineWidth=.65;ctx.setLineDash([4,8]);ctx.beginPath();ctx.moveTo(p,0);ctx.lineTo(p,2048);ctx.moveTo(0,p);ctx.lineTo(2048,p);ctx.stroke();ctx.setLineDash([]);}
 for(let i=0;i<15000;i++){ctx.fillStyle=rand()>.5?'#ffffff07':'#00000013';let x=range(0,2048),y=range(0,2048);ctx.fillRect(x,y,range(1,4),range(1,4))}
});
const cityFloor=new THREE.Mesh(new THREE.PlaneGeometry(groundSize,groundSize),new THREE.MeshStandardMaterial({map:cityGround,color:0x9fa2b0,roughness:1}));cityFloor.rotation.x=-Math.PI/2;scene.add(cityFloor);
meshBox(16000,4,16000,0,-3,0,mat(0x121922));
// Distant hills around the Taipei basin.
for(let ring=0;ring<2;ring++){const positions=[],inds=[],N=168;for(let i=0;i<=N;i++){let a=i/N*TAU;let rad=3950+ring*850+180*Math.sin(5*a+1);let h=140+ring*95+130*Math.pow(.5+.5*Math.sin(a*9+ring),2)+106*Math.pow(.5+.5*Math.cos(a*17+2),3)+range(0,40);positions.push(rad*Math.cos(a),-10,rad*Math.sin(a),(rad+230)*Math.cos(a),h,(rad+230)*Math.sin(a),(rad+550)*Math.cos(a),0,(rad+550)*Math.sin(a));if(i<N){let o=i*3;inds.push(o,o+3,o+1,o+1,o+3,o+4,o+1,o+4,o+2,o+2,o+4,o+5)}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setIndex(inds);g.computeVertexNormals();scene.add(new THREE.Mesh(g,new THREE.MeshStandardMaterial({color:ring?0x171e37:0x111d2a,flatShading:true,side:THREE.DoubleSide,roughness:1})));}
function facadeTexture(style,rows,cols){return canvasTexture(128,256,ctx=>{
 const base=['#242b38','#28343c','#21373c','#39343a','#2b2d34','#31303a','#2f2c25','#172c3d'][style%8];
 const lit=['#ffe2aa','#ffe8c4','#d1e8ff','#ffffdb','#f8c990','#aac8d6','#fff0be'];
 ctx.fillStyle=base;ctx.fillRect(0,0,128,256);
 const ww=128/cols,hh=256/rows;
 for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){const x=i*ww,y=j*hh;ctx.fillStyle='#0a111b';ctx.fillRect(x+ww*.13,y+hh*.17,ww*.74,hh*.67);
 if(rand()<.41){ctx.fillStyle=pick(lit);ctx.globalAlpha=range(.28,.95);ctx.fillRect(x+ww*.18,y+hh*.20,ww*.64,hh*.60);ctx.globalAlpha=1;if(rand()<.4){ctx.fillStyle='#5b5c5966';ctx.fillRect(x+ww*.47,y+hh*.2,ww*.07,hh*.6);}} 
 else{ctx.fillStyle=rand()<.5?'#49677735':'#182c3d';ctx.fillRect(x+ww*.17,y+hh*.2,ww*.66,hh*.58);}
 ctx.fillStyle='#a6b1b21c';ctx.fillRect(x,y,ww,1);}
 for(let i=0;i<=cols;i++){ctx.fillStyle='#7a9eac3c';ctx.fillRect(i*ww,0,1.6,256);}
 ctx.fillStyle='#111926';ctx.fillRect(0,0,128,3);ctx.fillRect(0,253,128,3);
 });}
const roofM=mat(0x171d28),roofEdge=mat(0x414857),towerSideMaterials=[];
const groups=[],roofs=[],penthouses=[],trees=[],parkTiles=[],streetLights=[],streetPoles=[],signs=[];
for(let k=0;k<24;k++){let tall=Math.floor(k/8),style=k%8;let tex=facadeTexture(style,[12,23,38][tall],[5,7,9][tall]);let fmat=new THREE.MeshStandardMaterial({map:tex,emissiveMap:tex,emissive:0xffffff,emissiveIntensity:.78,color:0xb7c3d3,roughness:.78});groups.push({m:[fmat,fmat,roofM,roofM,fmat,fmat],items:[]})}
function building(x,z,w,d,h,style=0){const dist=Math.hypot(x,z);let tier=h<58?0:h<135?1:2;groups[tier*8+(style%8)].items.push([x,h/2+1,z,w,h,d]);roofs.push([x,h+1.8,z,w*1.03,2,d*1.03]);if(h>70&&rand()<.75){let ph=range(3,9);penthouses.push([x+range(-w*.15,w*.15),h+2+ph/2,z+range(-d*.15,d*.15),w*.32,ph,d*.3]);}if(h>160){signs.push([x,h+4,z,w*.7,2,d*.7]);}}
for(let ix=-cityHalf;ix<cityHalf;ix++)for(let iz=-cityHalf;iz<cityHalf;iz++){let cx=(ix+.5)*pitch,cz=(iz+.5)*pitch;let r=Math.hypot(cx,cz);if(r>3350||r<165)continue;let central=Math.exp(-((r/890)**2));let count=r<1250?4:(rand()<.65?4:2);
 if(rand()<.065&&r<1400){parkTiles.push([cx,.4,cz,137,.7,137]);for(let i=0;i<12;i++)trees.push([cx+range(-51,51),4,cz+range(-51,51),range(4,9),range(6,13),range(4,9)]);continue;}
 for(let i=0;i<count;i++){let a=i%2,b=Math.floor(i/2);let x=cx+(a?1:-1)*35+range(-6,6),z=cz+(b?1:-1)*35+range(-6,6);let w=range(36,61),d=range(35,62);let h=range(12,48)+central*range(4,105);if(r<700&&rand()<.16)h+=range(45,120);if(r>2000)h*=.48;if(Math.hypot(x,z)<120)continue;building(x,z,w,d,h,Math.floor(range(0,8)));}
 if(r<2200){for(let q=0;q<3;q++){let zz=cz+q*44-44;let xx=cx-69;streetLights.push([xx,8,zz,2.1,1.5,2.1]);streetPoles.push([xx,3.8,zz,.55,7.6,.55]);if(rand()<.4)trees.push([cx+67,3.5,zz,5,7,5]);}}
}
// Stylized major Xinyi commercial towers and the immediate plaza.
building(156,-96,50,55,230,2);building(-195,90,63,47,205,1);building(182,166,61,54,168,6);building(-175,-184,72,58,147,0);building(42,228,54,44,128,2);building(245,-210,61,68,188,3);
for(const {m,items} of groups)if(items.length)batches(boxGeo,m,items);batches(boxGeo,roofEdge,roofs);batches(boxGeo,roofM,penthouses);batches(boxGeo,new THREE.MeshBasicMaterial({color:0xffd58c}),signs);
batches(boxGeo,mat(0x23342d),parkTiles);
const foliage=new THREE.IcosahedronGeometry(1,1);batches(foliage,mat(0x213d34),trees);batches(boxGeo,mat(0x4b4c53),streetPoles);batches(new THREE.SphereGeometry(1,7,5),new THREE.MeshBasicMaterial({color:new THREE.Color(3.8,2.4,1.1)}),streetLights);
const podiumMat=mat(0x3a454c), paving=mat(0x43464e);meshBox(151,1,150,0,.6,0,paving);meshBox(123,6,104,0,3.5,0,podiumMat);
for(let i=0;i<16;i++){let a=i*TAU/16;trees.push([Math.cos(a)*67,4,Math.sin(a)*67,5,7,5]);const tr=new THREE.Mesh(foliage,mat(0x253e36));tr.position.set(Math.cos(a)*67,4,Math.sin(a)*67);tr.scale.set(5,7,5);scene.add(tr)}
// Taipei 101 — eight tiered bamboo-inspired glass segments, podium, crown and spire.
const tower=new THREE.Group();scene.add(tower);
const facade=canvasTexture(256,256,ctx=>{
 ctx.fillStyle='#0c2935';ctx.fillRect(0,0,256,256);
 for(let row=0;row<9;row++)for(let col=0;col<15;col++){let x=col*256/15,y=row*256/9;ctx.fillStyle=pick(['#163e4b','#1b4655','#254d58','#153943','#0c293a']);ctx.fillRect(x+1,y+2,15,25);if(rand()<.62){ctx.fillStyle=pick(['#e5b974','#ffdaa3','#9fc2c5','#e7ebc4','#fcf0c2']);ctx.globalAlpha=range(.15,.7);ctx.fillRect(x+3,y+6,11,16);ctx.globalAlpha=1;}ctx.fillStyle='#607d7b';ctx.fillRect(x,y,1.2,28);ctx.fillStyle='#70858a55';ctx.fillRect(x,y,17,1)}
 for(let q=0;q<5;q++){ctx.fillStyle='#7b969a77';ctx.fillRect(q*64-1,0,3,256)}ctx.fillStyle='#09222d';ctx.fillRect(0,0,256,5);ctx.fillRect(0,251,256,5);
});
const towerGlass=new THREE.MeshStandardMaterial({map:facade,emissiveMap:facade,emissive:0xffffff,emissiveIntensity:.95,metalness:.38,roughness:.39,color:0x97c0c9});
const darkMetal=new THREE.MeshStandardMaterial({color:0x183840,metalness:.7,roughness:.3});
const goldTrim=new THREE.MeshStandardMaterial({color:0x647876,metalness:.5,roughness:.3,emissive:0x2e786f,emissiveIntensity:.42});
const lightTrim=new THREE.MeshBasicMaterial({color:new THREE.Color(.75,1.65,1.8)});
const warmTrim=new THREE.MeshBasicMaterial({color:new THREE.Color(4.0,2.2,.8)});
function frustum(bottom,top,h,y,material,parent=tower){
 const v=[],uv=[],idx=[];let pts=[[-1,-1],[1,-1],[1,1],[-1,1]];
 for(let i=0;i<4;i++){let a=pts[i],b=pts[(i+1)%4],o=v.length/3;v.push(a[0]*bottom/2,-h/2,a[1]*bottom/2,b[0]*bottom/2,-h/2,b[1]*bottom/2,b[0]*top/2,h/2,b[1]*top/2,a[0]*top/2,h/2,a[1]*top/2);uv.push(0,0,1,0,1,1,0,1);idx.push(o,o+2,o+1,o,o+3,o+2)}
 const o=v.length/3;v.push(-top/2,h/2,-top/2,top/2,h/2,-top/2,top/2,h/2,top/2,-top/2,h/2,top/2);uv.push(0,0,1,0,1,1,0,1);idx.push(o,o+2,o+1,o,o+3,o+2);
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,material);m.position.y=y;parent.add(m);return m;
}
function belt(y,w,matl,h=1.1){meshBox(w,h,w,0,y,0,matl,tower);}
function edges(ybottom,ytop,wb,wt,material,width=.8){for(let sx of [-1,1])for(let sz of[-1,1]){const a=new THREE.Vector3(sx*wb/2,ybottom,sz*wb/2),b=new THREE.Vector3(sx*wt/2,ytop,sz*wt/2);const m=new THREE.Mesh(new THREE.CylinderGeometry(width,width,a.distanceTo(b),6),material);m.position.copy(a).lerp(b,.5);m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),b.sub(a).normalize());tower.add(m);}}
meshBox(98,15,90,0,13,0,towerGlass,tower);
frustum(88,63,68,54,towerGlass);edges(20,88,88,63,goldTrim,1.0);belt(88,66,goldTrim,3);
for(let s=0;s<8;s++){let y=90+s*39.0,wb=43.2-s*.65,wt=63-s*.62;
 frustum(wb,wt,34,y+17,towerGlass);edges(y,y+34,wb,wt,goldTrim,.72);belt(y+34,wt+1.7,darkMetal,4);belt(y+35.5,wt+2.2,lightTrim,.7);frustum(wt+1,wb-1,4,y+37,darkMetal);
 for(let side=0;side<4;side++){const a=side*Math.PI/2;let w=wt/2-.8;let lamp=meshBox(3,1,3,Math.cos(a)*w,y+34.5,Math.sin(a)*w,warmTrim,tower);}}
frustum(43,32,36,420,towerGlass);edges(402,438,43,32,goldTrim,.8);belt(437,33,lightTrim,1);
frustum(27,19,24,451,towerGlass);belt(461,21,warmTrim,1.1);frustum(18,10,14,470,towerGlass);belt(477,12,goldTrim,2);
const spire=new THREE.Mesh(new THREE.CylinderGeometry(.5,2.7,30,12),warmTrim);spire.position.y=493;tower.add(spire);const beacon=new THREE.Mesh(new THREE.SphereGeometry(1.9,12,8),new THREE.MeshBasicMaterial({color:new THREE.Color(5,1.7,.4)}));beacon.position.y=508;tower.add(beacon);
// Symmetric traditional round facade medallions on the tower's lower section.
for(let s=0;s<4;s++){const a=s*Math.PI/2;let rr=35.5;let circle=new THREE.Mesh(new THREE.RingGeometry(3.1,4.6,32),warmTrim);circle.position.set(Math.sin(a)*rr,75,Math.cos(a)*rr);circle.rotation.y=a;tower.add(circle);}
// Animated city traffic: lights on the street network.
const numCars=230;const carData=[];const head=new THREE.InstancedMesh(boxGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(3.5,2.9,2.0)}),numCars);const tail=new THREE.InstancedMesh(boxGeo,new THREE.MeshBasicMaterial({color:new THREE.Color(3.0,.1,.06)}),numCars);scene.add(head,tail);
for(let i=0;i<numCars;i++){let d=rand()<.5?1:-1;carData.push({axis:rand()<.5?0:1,lane:Math.floor(range(-11,12))*pitch+d*5,d,p:range(-2100,2100),speed:range(14,34)})}
function updateTraffic(dt){let i=0;for(let c of carData){c.p+=c.d*c.speed*dt;if(c.p>2350)c.p=-2350;if(c.p<-2350)c.p=2350;let x=c.axis?c.p:c.lane,z=c.axis?c.lane:c.p;dummy.position.set(x,.8,z);dummy.rotation.set(0,0,0);dummy.scale.set(c.axis?4:1.8,.7,c.axis?1.8:4);dummy.updateMatrix();head.setMatrixAt(i,dummy.matrix);dummy.position.set(x-(c.axis?c.d*5:0),.75,z-(c.axis?0:c.d*5));dummy.updateMatrix();tail.setMatrixAt(i++,dummy.matrix)}head.instanceMatrix.needsUpdate=tail.instanceMatrix.needsUpdate=true;}
// Real-time fireworks simulation with ballistic trails and additive glow.
const palettes={gold:[0xffd785,0xffc45a,0xffedb9],pink:[0xff588b,0xff8ac4,0xffc1e3],blue:[0x55a1ff,0x84bcff,0xbedbff],green:[0x40edae,0x81fdb8,0xc8ffe0],white:[0xffffff,0xd9ecff,0xf9e8cf],mixed:[0xffd16c,0xff548f,0x59acff,0x69f5ae,0xc58bff]};
const maxP=20000,pPos=new Float32Array(maxP*3),pColor=new Float32Array(maxP*3),pAlpha=new Float32Array(maxP),pSize=new Float32Array(maxP),lPos=new Float32Array(maxP*6),lColor=new Float32Array(maxP*6);
const pGeo=new THREE.BufferGeometry();pGeo.setAttribute('position',new THREE.BufferAttribute(pPos,3).setUsage(THREE.DynamicDrawUsage));pGeo.setAttribute('color',new THREE.BufferAttribute(pColor,3).setUsage(THREE.DynamicDrawUsage));pGeo.setAttribute('aAlpha',new THREE.BufferAttribute(pAlpha,1).setUsage(THREE.DynamicDrawUsage));pGeo.setAttribute('aSize',new THREE.BufferAttribute(pSize,1).setUsage(THREE.DynamicDrawUsage));pGeo.setDrawRange(0,0);
const pMat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,vertexColors:false,uniforms:{pixelRatio:{value:renderer.getPixelRatio()}},vertexShader:`attribute vec3 color;attribute float aAlpha;attribute float aSize;varying vec3 vColor;varying float vAlpha;uniform float pixelRatio;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);gl_Position=projectionMatrix*mv;gl_PointSize=clamp(aSize*pixelRatio*750./max(1.,-mv.z),1.1,24.);vColor=color;vAlpha=aAlpha;}`,fragmentShader:`varying vec3 vColor;varying float vAlpha;void main(){float d=length(gl_PointCoord-vec2(.5))*2.;if(d>1.)discard;float a=exp(-d*d*5.5);float core=max(0.,1.-d*2.5);gl_FragColor=vec4(vColor*(.85+core*2.1),vAlpha*a);}`});
const sparksMesh=new THREE.Points(pGeo,pMat);sparksMesh.frustumCulled=false;scene.add(sparksMesh);
const lGeo=new THREE.BufferGeometry();lGeo.setAttribute('position',new THREE.BufferAttribute(lPos,3).setUsage(THREE.DynamicDrawUsage));lGeo.setAttribute('color',new THREE.BufferAttribute(lColor,3).setUsage(THREE.DynamicDrawUsage));lGeo.setDrawRange(0,0);const lMesh=new THREE.LineSegments(lGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.92,blending:THREE.AdditiveBlending,depthWrite:false}));lMesh.frustumCulled=false;scene.add(lMesh);
let particles=[],rockets=[],type='chrysanthemum',palette='gold',power=.75,auto=true,autoTimer=.5,showTimer=0;
const colorObj=new THREE.Color();
function spark(x,y,z,vx,vy,vz,color,life,size,drag=.975,grav=13,trail=.13,twinkle=false){if(particles.length>=maxP-1)return;const c=new THREE.Color(color);particles.push({x,y,z,vx,vy,vz,r:c.r*2.2,g:c.g*2.2,b:c.b*2.2,life,max:life,size,drag,grav,trail,twinkle,phase:range(0,6)});}
function explode(x,y,z,kind=type,pal=palette,pow=power){fx.burst(x,y,z,pow);let colors=palettes[pal]||palettes.gold;const base=66+pow*65;let n=Math.round(100+pow*145),life=kind==='willow'?4.2:2.7,speed=kind==='willow'?base*.8:base;let rot=range(0,TAU), tilt=range(-.7,.7);
 if(kind==='ring')n=Math.floor(n*.86);
 for(let i=0;i<n;i++){let phi=i*2.399963229728653,yy=1-2*(i+.5)/n,r=Math.sqrt(1-yy*yy),vx=Math.cos(phi)*r,vy=yy,vz=Math.sin(phi)*r;
 if(kind==='ring'){let a=i/n*TAU;let uu=Math.cos(a),vv=Math.sin(a);vx=uu*Math.cos(rot)-vv*Math.sin(rot)*Math.sin(tilt);vy=vv*Math.cos(tilt);vz=uu*Math.sin(rot)+vv*Math.cos(rot)*Math.sin(tilt);}
 const v=speed*range(.72,1.15),col=pick(colors);let size=kind==='glitter'?range(3,6):range(2.1,4.7);
 spark(x,y,z,vx*v,vy*v,vz*v,col,life*range(.7,1.37),size,kind==='willow'?.982:.965,kind==='willow'?19:10,kind==='willow'?.25:kind==='glitter'?.09:.15,kind==='glitter'||rand()<.12);
 }
 for(let i=0;i<18;i++)spark(x,y,z,range(-32,32),range(-32,32),range(-32,32),0xfff3c8,range(.35,.8),range(3,6),.97,8,.07);
 spark(x,y,z,0,0,0,pick(colors),.27,32,.97,0,0);
}
function launchAt(x,z,kind=type,pal=palette,pow=power,delay=0){const y=range(320,620)+pow*55;const launch={x,z,y:8,t:0,dur:range(1.0,1.9),targetY:y,driftX:range(-48,48),driftZ:range(-48,48),kind,pal,pow,delay};rockets.push(launch);}
function launchRandom(kind=type,pal=palette,pow=power,delay=0){let a=range(0,TAU),r=range(155,450);launchAt(Math.cos(a)*r,Math.sin(a)*r,kind,pal,pow,delay);}
function towerShow(pow=power,pal=palette){
 const colors=palettes[pal];
 for(let wave=0;wave<3;wave++)for(let s=0;s<8;s++){
  const level=wave===1?7-s:s;
  setTimeout(()=>{
   let y=124+level*39,r=30-level*.25;fx.spray(0,y,0,pow);
   for(let side=0;side<4;side++){
    const a=side*Math.PI/2;
    // Jets fan out from the physical edge of each floor, with bright launch flashes.
    for(let k=0;k<42;k++){
     let angle=a+range(-.28,.28),elev=range(-.10,.57),v=range(112,210)*(.63+pow*.58);
     let x=Math.cos(a)*r+range(-2,2),z=Math.sin(a)*r+range(-2,2);
     spark(x,y,z,Math.cos(angle)*Math.cos(elev)*v,Math.sin(elev)*v,Math.sin(angle)*Math.cos(elev)*v,pick(colors),range(1.4,2.7),range(2.1,4.5),.991,34,.22,true);
    }
    spark(Math.cos(a)*r,y,Math.sin(a)*r,0,0,0,0xffefd0,.21,23,.97,0,0);
   }
  },wave*850+s*75);
 }
 setTimeout(()=>explode(0,535,0,'chrysanthemum',pal,Math.min(1,pow+.15)),2500);
}
function finale(){for(let i=0;i<22;i++){setTimeout(()=>{launchRandom(pick(['chrysanthemum','ring','willow','glitter']),pick(Object.keys(palettes)),1);if(i===0||i===10)towerShow(1,'gold')},i*220)}toast('盛大終章 · 煙火齊放');}
function updateFireworks(dt){for(let i=rockets.length-1;i>=0;i--){let r=rockets[i];if(r.delay>0){r.delay-=dt;continue;}if(r.t===0)fx.launch(r.x,8,r.z,r.pow);r.t+=dt;let t=clamp(r.t/r.dur,0,1);let ease=1-(1-t)**1.55;r.y=8+r.targetY*ease;let x=r.x+r.driftX*t,z=r.z+r.driftZ*t;let col=pick(palettes[r.pal]);for(let k=0;k<3;k++)spark(x+range(-1,1),r.y,z+range(-1,1),range(-6,6),range(-50,-25),range(-6,6),col,range(.3,.7),range(2,4),.98,4,.075);
 if(t>=1){explode(x,r.y,z,r.kind,r.pal,r.pow);rockets.splice(i,1)}}
 let n=0,lines=0;for(let i=particles.length-1;i>=0;i--){let p=particles[i];p.life-=dt;if(p.life<=0||p.y<0){particles[i]=particles[particles.length-1];particles.pop();continue;}
 let damp=p.drag**(dt*60);p.vx*=damp;p.vy*=damp;p.vz*=damp;p.vy-=p.grav*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;let f=Math.pow(p.life/p.max,.67);if(p.twinkle)f*=.38+.62*Math.pow(.5+.5*Math.sin(p.life*25+p.phase),2);let o=n*3;pPos[o]=p.x;pPos[o+1]=p.y;pPos[o+2]=p.z;pColor[o]=p.r;pColor[o+1]=p.g;pColor[o+2]=p.b;pAlpha[n]=f;pSize[n]=p.size*(.6+.4*f);n++;
 if(p.trail>0){let k=lines*6,trail=p.trail*(.5+.5*f);lPos[k]=p.x;lPos[k+1]=p.y;lPos[k+2]=p.z;lPos[k+3]=p.x-p.vx*trail;lPos[k+4]=p.y-p.vy*trail;lPos[k+5]=p.z-p.vz*trail;lColor[k]=p.r*f*.68;lColor[k+1]=p.g*f*.68;lColor[k+2]=p.b*f*.68;lColor[k+3]=p.r*f*.015;lColor[k+4]=p.g*f*.015;lColor[k+5]=p.b*f*.015;lines++;}
 }
 pGeo.setDrawRange(0,n);for(let a of Object.values(pGeo.attributes))a.needsUpdate=true;lGeo.setDrawRange(0,lines*2);for(let a of Object.values(lGeo.attributes))a.needsUpdate=true;
 if(auto){autoTimer-=dt;showTimer+=dt;if(autoTimer<=0){let chosen=pick(['chrysanthemum','chrysanthemum','willow','ring','glitter']);let col=pick(['gold','gold','pink','blue','white','mixed']);launchRandom(chosen,col,range(.65,.95));if(rand()<.65)launchRandom('chrysanthemum',pick(['gold','pink','white']),range(.7,.95),.15);autoTimer=range(.65,1.5);}if(showTimer>10){towerShow(.85,'gold');showTimer=0;}}
}
// Camera navigation and controls.
let mode='orbit',keys=new Set(),dragging=false,lastX=0,lastY=0,flyEuler=new THREE.Euler(0,0,0,'YXZ'),transition=null;
const presets={overview:{pos:[780,480,960],target:[0,225,0]},street:{pos:[-125,24,215],target:[0,245,0]},aerial:{pos:[1170,1250,1370],target:[0,140,0]}};
function jump(name,animate=true){const p=presets[name];if(!p)return;if(mode==='fly')setMode('orbit');let toPos=new THREE.Vector3(...p.pos),toTarget=new THREE.Vector3(...p.target);if(animate){transition={from:camera.position.clone(),targetFrom:orbit.target.clone(),to:toPos,targetTo:toTarget,t:0};}else{camera.position.copy(toPos);orbit.target.copy(toTarget);camera.lookAt(toTarget);orbit.update();}}
jump('overview',false);
function setMode(m){if(m===mode)return;transition=null;mode=m;orbit.enabled=m==='orbit';$('#orbit').classList.toggle('active',m==='orbit');$('#fly').classList.toggle('active',m==='fly');$('#mobileFlight').classList.toggle('active',m==='fly');$('#help').textContent=m==='orbit'?'拖曳旋轉 · 滾輪縮放 · 右鍵平移':'拖曳轉向 · WASD 移動 · Q/E 升降';if(m==='fly'){flyEuler.setFromQuaternion(camera.quaternion,'YXZ');toast('自由飛行 · WASD / Q E / Shift');}else{let dir=new THREE.Vector3();camera.getWorldDirection(dir);orbit.target.copy(camera.position).addScaledVector(dir,Math.max(150,camera.position.distanceTo(new THREE.Vector3(0,200,0))*.6));orbit.update();}}
$('#orbit').onclick=()=>setMode('orbit');$('#fly').onclick=()=>setMode('fly');$('#reset').onclick=()=>jump('overview');document.querySelectorAll('[data-preset]').forEach(el=>el.onclick=()=>jump(el.dataset.preset));
renderer.domElement.addEventListener('pointerdown',e=>{transition=null;if(mode!=='fly')return;dragging=true;lastX=e.clientX;lastY=e.clientY;renderer.domElement.setPointerCapture(e.pointerId);});
renderer.domElement.addEventListener('pointermove',e=>{if(mode!=='fly'||!dragging)return;const dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;flyEuler.y-=dx*.0033;flyEuler.x=clamp(flyEuler.x-dy*.0033,-Math.PI*.49,Math.PI*.49);camera.quaternion.setFromEuler(flyEuler);});
renderer.domElement.addEventListener('pointerup',()=>dragging=false);renderer.domElement.addEventListener('pointercancel',()=>dragging=false);renderer.domElement.addEventListener('contextmenu',e=>e.preventDefault());
renderer.domElement.addEventListener('wheel',e=>{if(mode!=='fly')return;e.preventDefault();let dir=new THREE.Vector3();camera.getWorldDirection(dir);camera.position.addScaledVector(dir,-e.deltaY*.6);camera.position.y=Math.max(9,camera.position.y)},{passive:false});
let toastTimeout;function toast(txt){const e=$('#toast');e.textContent=txt;e.classList.add('on');clearTimeout(toastTimeout);toastTimeout=setTimeout(()=>e.classList.remove('on'),2000);}
function fireOnce(){launchRandom(type,palette,power);if(power>.6)launchRandom(type,palette,power,.12);toast('煙火已發射');}
$('#launch').onclick=fireOnce;$('#towerFire').onclick=()=>{towerShow(power,palette);toast('101 四面多層噴射煙火秀')};$('#finale').onclick=finale;
$('#autoplay').onclick=()=>{auto=!auto;$('#autoplay').classList.toggle('on',auto);$('#autoplay').setAttribute('aria-checked',auto);$('#showStatus').textContent=auto?'自動演出':'手動模式';$('#showStatus').previousElementSibling.style.background=auto?'#7be8ad':'#e0c18d';if(auto)autoTimer=0;};
document.querySelectorAll('[data-type]').forEach(el=>el.onclick=()=>{type=el.dataset.type;document.querySelectorAll('[data-type]').forEach(x=>x.classList.toggle('selected',x===el))});
document.querySelectorAll('[data-palette]').forEach(el=>el.onclick=()=>{palette=el.dataset.palette;document.querySelectorAll('[data-palette]').forEach(x=>x.classList.toggle('selected',x===el))});
$('#power').oninput=e=>{power=Number(e.target.value)/100;$('#powerValue').textContent=e.target.value+'%'};
function toggleUI(){const hidden=$('#experience').classList.toggle('hidden-ui');$('#restoreUI').hidden=!hidden;}
$('#hideUI').onclick=toggleUI;$('#restoreUI').onclick=toggleUI;
$('#fullscreen').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{toast('目前瀏覽器不支援全螢幕')}};
window.addEventListener('keydown',e=>{if(e.target.matches('input,textarea,select,button')&&e.code==='Space')return;if(['Space','KeyW','KeyA','KeyS','KeyD','KeyQ','KeyE','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();keys.add(e.code);if(e.repeat)return;if(e.code==='Space')fireOnce();if(e.code==='KeyF')toggleUI();if(e.code==='KeyR')jump('overview');});
window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>keys.clear());
document.querySelectorAll('[data-key]').forEach(el=>{const k=el.dataset.key;el.addEventListener('pointerdown',e=>{e.preventDefault();el.setPointerCapture(e.pointerId);keys.add(k)});for(const name of ['pointerup','pointercancel','lostpointercapture'])el.addEventListener(name,()=>keys.delete(k));});
const localMove=new THREE.Vector3(),forward=new THREE.Vector3(),right=new THREE.Vector3(),north=new THREE.Vector3(),projected=new THREE.Vector3();
function updateCamera(dt){if(transition){transition.t+=dt*1.3;let t=Math.min(1,transition.t);t=t*t*(3-2*t);camera.position.lerpVectors(transition.from,transition.to,t);orbit.target.lerpVectors(transition.targetFrom,transition.targetTo,t);orbit.update();if(transition.t>=1)transition=null;}else if(mode==='orbit')orbit.update();else{camera.getWorldDirection(forward);right.set(1,0,0).applyQuaternion(camera.quaternion);localMove.set(0,0,0);if(keys.has('KeyW')||keys.has('ArrowUp'))localMove.add(forward);if(keys.has('KeyS')||keys.has('ArrowDown'))localMove.sub(forward);if(keys.has('KeyD')||keys.has('ArrowRight'))localMove.add(right);if(keys.has('KeyA')||keys.has('ArrowLeft'))localMove.sub(right);if(keys.has('KeyE'))localMove.y+=1;if(keys.has('KeyQ'))localMove.y-=1;if(localMove.lengthSq()>0)camera.position.addScaledVector(localMove.normalize(),dt*(keys.has('ShiftLeft')||keys.has('ShiftRight')?440:150));camera.position.y=clamp(camera.position.y,8,2800);camera.position.x=clamp(camera.position.x,-3600,3600);camera.position.z=clamp(camera.position.z,-3600,3600);}
 camera.getWorldDirection(north);right.set(1,0,0).applyQuaternion(camera.quaternion);fx.listener(camera.position.x,camera.position.y,camera.position.z,right.x,right.z);$('#needle').style.transform='rotate('+(-Math.atan2(north.x,-north.z)*180/Math.PI)+'deg)';$('#altitude').textContent='高度 '+Math.round(camera.position.y)+' m';
 // Screen-space landmark marker, only if the spire is visible.
 projected.set(0,540,0).project(camera);const visible=projected.z>0&&projected.z<1&&Math.abs(projected.x)<.89&&Math.abs(projected.y)<.72&&mode==='orbit';const mark=$('#landmark');mark.style.opacity=visible?'1':'0';mark.style.left=((projected.x+1)*50)+'%';mark.style.top=((1-projected.y)*50)+'%';
}
window.addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);composer.setSize(innerWidth,innerHeight);pMat.uniforms.pixelRatio.value=renderer.getPixelRatio();});
let last=performance.now(),first=true;
function frame(now){const dt=Math.min(.05,Math.max(.001,(now-last)/1000));last=now;updateCamera(dt);updateTraffic(dt);updateFireworks(dt);beacon.visible=Math.sin(now/340)>.0;composer.render();if(first){first=false;$('#loader').classList.add('hide');setTimeout(()=>$('#loader').remove(),700);}requestAnimationFrame(frame);}
explode(-215,480,-125,'chrysanthemum','gold',.9);explode(195,530,30,'chrysanthemum','pink',.85);explode(-310,390,210,'ring','white',.65);towerShow(.8,'gold');requestAnimationFrame(frame);
