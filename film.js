// The film: time, light, camera. Everything is a pure function of the time, so that any frame can be made on any machine.
import * as T from './vendor/three.module.js';
import {U} from './lib/glsl.js';
import {S as SKY,makeSky,bakeMoon} from './lib/sky.js';
import {makeTerrain,makeShards,H,pathD,CX,CZ,RS,TOWN} from './lib/terrain.js';
import {makeActor} from './act.js';
import {makeTown} from './lib/town.js';
import {makeProps} from './lib/props.js';
import {makeGrass,makeFlowers,makeDew,G} from './lib/grass.js';
import {K,spline,ss,sss,lerp,clamp,hex,rng,mixv,n2} from './lib/m.js';
export const TOUCH=13.2,SLAM=14.05;
const dirAE=(az,el)=>{az*=Math.PI/180;el*=Math.PI/180;return new T.Vector3(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));};
export const day=t=>K([[18.9,0],[21.4,.50,'s'],[23.8,.80,'lin'],[27.2,1,'s']],t);
// light through the night: five painted moments
const ENV={d:[0,.30,.52,.72,1],
 zen:['#060a2a','#0f1c52','#33498f','#4a70bb','#4d88d8'],mid:['#131d58','#33407f','#8d76b4','#a08fc4','#9cc0e8'],hor:['#3a4090','#8b6a9e','#ee947f','#ff9f62','#ffdcb4'],
 key:[['#8fb2ff',1.15],['#95a8ee',.7],['#c890a0',.12],['#ff9458',1.35],['#ffd2a0',1.75]],sky:[['#4458b8',.30],['#6272c0',.52],['#a58cc4',.70],['#a89ed2',.78],['#9ab4ee',.78]],gnd:[['#1d2656',.30],['#3a3a68',.48],['#6d5470',.55],['#8a6a5c',.6],['#94784e',.62]],
 rim:[['#b8ccff',1.15],['#a8b4f0',.8],['#ff9a80',.5],['#ff9a58',1.6],['#ffd9a4',2.1]],sg:[['#000000',0],['#5a2a50',.25],['#ff6040',.42],['#ff7a34',.40],['#ffa850',.34]],
 fi:[['#a9bcff',.47],['#a9b4f0',.38],['#d8a8b8',.34],['#ffc8a0',.16],['#ffd8b8',.10]],mg:[['#7f94ff',.26],['#7080d8',.25],['#8080b0',.08],['#8080a0',.03],['#8080a0',.02]],
 mist:[['#3a4590',.62],['#5c5c98',.85],['#c48aa0',.9],['#ffae84',.95],['#f3e6da',1.0]],cl:[['#aab8f4',.42],['#8d92d0',.6],['#ff9a90',.9],['#ffb27a',1.15],['#ffe0b0',1.12]],cs:[['#1b2458',.62],['#343868',.9],['#6f5a92',.9],['#8a6fa0',.9],['#a398c4',.92]],ce:[['#dfe6ff',.85],['#9098d0',.6],['#ff7a60',.9],['#ff9a50',1.4],['#ffc078',1.2]]};
const H_=(v)=>Array.isArray(v)?hex(v[0],v[1]):hex(v);const pick=(k,d)=>{const a=ENV.d;let i=1;while(i<a.length-1&&a[i]<d)i++;const u=ss(0,1,(d-a[i-1])/(a[i]-a[i-1]));return mixv(H_(ENV[k][i-1]),H_(ENV[k][i]),clamp(u));};
export function light(t){const D=day(t);U.uDay.value=D;const s=(u,k)=>u.value.set(...pick(k,D));s(U.uZen,'zen');s(U.uMid,'mid');s(U.uHor,'hor');s(U.uKeyCol,'key');s(U.uSkyAmb,'sky');s(U.uGndAmb,'gnd');s(U.uRim,'rim');s(U.uFillC,'fi');s(U.uSunGlow,'sg');s(U.uMoonGlow,'mg');s(U.uMistCol,'mist');s(SKY.uCLit,'cl');s(SKY.uCSh,'cs');s(SKY.uCEdge,'ce');
 const moon=dirAE(lerp(1.6,2.6,t/18)+20*ss(0,1,D),lerp(12.6,12.2,t/18)-3.4*D),sun=dirAE(K([[18,169],[24.4,172,'lin'],[26.6,163,'s'],[30,164,'lin']],t),K([[18.5,-10],[21.3,-2.6],[23.6,4.9,'out'],[30,8.6,'lin']],t));U.uMoonDir.value.copy(moon);U.uSunDir.value.copy(sun);
 const useSun=D>.52;U.uKeyDir.value.copy(useSun?new T.Vector3(sun.x,Math.max(sun.y,.05),sun.z).normalize():moon.clone().setY(moon.y+.18).normalize());
 SKY.uStar.value=1-ss(.12,.5,D);SKY.uSunI.value=ss(.40,.55,D);SKY.uCT.value=t*.25+6.0*ss(18.6,24.0,t);SKY.uCloud.value=lerp(.30,.62,D);SKY.uMoonI.value=lerp(1,.25,D);const a=-.35*D-t*.0012;SKY.uRot.value.setFromMatrix4(new T.Matrix4().makeRotationAxis(new T.Vector3(.2,.75,.62).normalize(),a));
 U.uHaze.value=lerp(lerp(.0019,.00058,ss(0,.7,D)),.00036,ss(.75,1,D));const M=ss(.80,1,D);U.uMist.value.set(lerp(lerp(3,4,D),2.4,M),lerp(lerp(6,8,D),3.6,M),lerp(lerp(.0045,.0040,ss(.4,.8,D)),.034,M));U.uLampOn.value=1-ss(.45,.8,D);return D;}
// camera: [t,[eye xyz, target xyz, lens angle, roll, focus distance, aperture mm]] (heights from the hilltop)
export const CAM=[
 [0,   [.45,.150,.92,   .050,.165,.12, 31,0, .82,11]],
 [2.7, [.33,.200,.95,   .040,.185,.10, 31,0, .85,11]],
 [5.4, [.22,1.03,1.76,   .02,1.262,0, 27,0, 1.64,18]],
 [7.7, [.10,1.04,1.92,   .02,1.242,0, 26,0, 1.80,18]],
 [10.1,[-.50,-1.95,12.9, .04,1.02,0, 15.5,0, 12.9,10]],
 [11.5,[-.50,-1.90,12.6, .04,1.02,0, 14.6,0, 12.6,10]],
 [12.8,[.60,.36,1.26,   .06,.085,.30, 32,-2, 1.10,8]],
 [13.95,[.55,.33,1.20,  .06,.055,.32, 29,-2, 1.02,8]],
 [14.6,[.74,1.00,2.25,   .03,.42,.26, 45,-1, 2.2,5]],
 [15.2,[.70,1.40,3.00,  .02,.50,.18, 43,0, 3.2,4]],
 [16.15,[-3.6,8.3,4.8,   34,-3.4,-2.6, 46,0, 45,0]],
 [17.05,[-3.6,8.2,4.0,   78,-11.0,-9.4, 25,0, 140,0]],
 [18.1,[-3.6,6.4,3.5,   100,-11.0,-12.4, 12.8,0, 220,0]],
 [19.3,[-3.4,6.4,3.2,   100,-10.2,-11.6, 11.8,0, 220,0]],
 [21.5,[-2.4,5.6,1.8,   26,3.4,80, 40,0, 150,0]],
 [23.5,[-1.9,3.8,.8,    8.6,7.4,70, 17,0, 150,0]],
 [24.90,[-1.35,1.55,2.35, 6.2,.30,1.55, 36,0, 9,4]],
 [25.80,[-.42,.10,2.44, .02,-.035,1.34, 33,0, .72,3.4]],
 [26.20,[-.62,.15,2.36,  .00,.05,1.26, 33,0, .80,3.4]],
 [27.30,[-1.62,1.13,1.60, .02,1.125,.27, 28,0, 1.9,4]],
 [28.05,[-1.80,1.15,1.62, .05,1.115,.28, 28,0, 2.0,3.4]],
 [29.15,[-4.25,1.72,2.10, .90,.80,.36, 38,0, 4.6,2.5]],
 [30.0,[-4.45,1.78,2.18, .96,.80,.38, 38,0, 4.8,2.5]]];
// how much the lens follows the face of the hero
const FOLLOW=[[0,0],[3.6,0],[4.4,1],[12.2,1],[12.7,0],[14.1,0],[14.4,1],[15.2,1],[15.7,0],[26.02,0],[26.40,1],[30,1]];
// the hit: three still pictures first, then everything catches up
export const hold=t=>{const u=t-SLAM;return u<=0||u>=.62?t:SLAM+(u<.05?0:(u-.05)*.62/.57);};
export function makeWorld(g,{w,h,q,P}){const sc=new T.Scene(),cam=new T.PerspectiveCamera(40,w/h,.05,6000);const H0=H(0,0);const V=(x,y,z)=>new T.Vector3(x,y,z);
 U.uRes.value.set(w,h);U.uImp.value.set(CX,CZ,-1,-1);
 bakeMoon(g,q<1?256:2048);makeSky(sc);makeTerrain(sc,q);const sh=makeShards(sc,q);const gr=makeGrass(sc,q);const fl=makeFlowers(sc,q,H,pathD);const dew=makeDew(sc,gr);
 for(let i=0;i<sh.n;i++){sh.data.set([0,0,0,0],i*4);sh.data.set([sh.P[i][0],sh.P[i][1],0,0],(sh.data.length/2)+i*4);}sh.tex.needsUpdate=true;
 const n0=sc.children.length;makeTown(sc,q);const twn=sc.children.slice(n0).filter(m=>/houses|street|lamps|lampglow|smoke/.test(m.material.name));const fru=new T.Frustum(),fm=new T.Matrix4(),ts=new T.Sphere(V(TOWN[0],10,TOWN[1]),150);const cull=()=>{fm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fru.setFromProjectionMatrix(fm);const v=fru.intersectsSphere(ts);twn.forEach(m=>m.visible=v);sc.children.forEach(m=>{if(m.userData.sector){m.visible=fru.intersectsSphere(m.userData.sector);}});};
 const plate=(x,z)=>{let y=H(x,z)-H0,b=-1,bd=9;const lx=x-CX,lz=z-CZ;if(Math.hypot(lx,lz)<RS&&U.uImp.value.w>0){for(let i=0;i<sh.n;i++){const d=Math.hypot(sh.P[i][0]-lx,sh.P[i][1]-lz);if(d<bd){bd=d;b=i;}}const k=b*4;y+=sh.data[k]+sh.data[k+1]*(lx-sh.P[b][0])+sh.data[k+2]*(lz-sh.P[b][1]);}return y;};
 const pr=makeProps(sc,q,{H0,TOUCH,SLAM,sh,plate});
 const sA=pr.sign('./sign/a.png'),sB=pr.sign('./sign/b.png'),sC=pr.sign('./sign/c.png');const ready=Promise.all([sA.done,sB.done,sC.done]);
 const W={info:'',sc,cam,g,H0,sh};
 const setCam=(t)=>{t=hold(t);let c=spline(CAM,t);const fw=K(FOLLOW,t);if(fw>0&&W.hero&&W.hero.rig.headPos){const h=W.hero.rig.headPos;c[8]=lerp(c[8],Math.max(.3,Math.hypot(c[0]-h.x,c[1]-h.y,c[2]-h.z)-.19),fw);}if(W.view!=null){const v=VIEWS[W.view];c=[v[0],v[1],v[2],v[3],v[4],v[5],v[6],0,Math.hypot(v[0]-v[3],v[1]-v[4],v[2]-v[5]),2];}cam.position.set(c[0],c[1]+H0,c[2]);const tg=V(c[3],c[4]+H0,c[5]);const gy=H(cam.position.x,cam.position.z)+.05;if(cam.position.y<gy)cam.position.y=gy;cam.fov=c[6];cam.up.set(0,1,0);cam.lookAt(tg);cam.rotateZ(c[7]*Math.PI/180);{const u=t-SLAM;let a=0;if(u>0&&u<1.4)a=.030*Math.exp(-u*4.2);const v=t-17.86;if(v>0&&v<1.4)a+=.0016*Math.exp(-v*3.4);if(a>0){const q=(s_,f)=>(n2(t*f,s_*3.3,s_)-.5)*2;cam.rotateX(a*q(1,17));cam.rotateY(a*q(2,15));cam.rotateZ(a*1.2*q(3,13));if(u<1.4){cam.position.y+=a*.9*q(4,19);cam.position.x+=a*.6*q(5,16);}}}cam.updateMatrixWorld();cam.updateProjectionMatrix();return c;};
 W.setCam=setCam;W.setLight=light;
 const hero=P.get('opt')==='nohero'?null:makeActor(sc,q,{H0,plate,TOUCH,SLAM});W.hero=hero;
 // chalk: 10 beside the lifted boot, it breaks to 9 with the step, and the question at the end
 const signs=t=>{const put=(s,pos,az,sz,al,dr)=>{s.m.visible=al>.01;if(!s.m.visible)return;const u=s.un;u.uPos.value.set(pos[0],pos[1]+H0,pos[2]);const a=az*Math.PI/180;u.uRt.value.set(Math.cos(a),0,Math.sin(a));u.uUp.value.set(0,1,0);u.uSz.value.set(sz[0],sz[1],0,1);u.uAl.value=al;u.uDraw.value=dr;};
  put(sA,[-.145,.295+.005*Math.sin(t*1.6),.30],-24,[.078,.078],K([[.35,0],[.5,1],[2.9,1],[3.7,0]],t)*.95,K([[.45,-.1],[1.15,1.1,'s']],t));
  put(sB,[-1.02,.56,.55],-14,[.16,.16],K([[14.42,0],[14.48,1],[15.9,1],[16.4,0]],t)*.95,2);
  put(sC,[.44,1.80,1.24],73,[.80,.80*.42],K([[28.30,0],[28.42,1]],t)*.98,K([[28.38,-.1],[29.05,1.1,'s']],t));};
 W.pose=(t)=>{t=hold(t); // everything that moves, at time t
  U.uT.value=t;const D=light(t);const imp=U.uImp.value;imp.z=t-TOUCH;imp.w=t-SLAM;
  U.uWind.value.set(.92,.38,K([[0,.8],[11.4,1.05],[12.6,.7],[13.2,.12],[14.2,.10],[16,.6],[21,1.0],[24,.55],[30,.65]],t),0);G.uWave.value.set(0,60,1.95,1);
  dew.un.uLift.value.set(t-TOUCH,t-SLAM,0,0);dew.un.uDew.value=1;fl.O.uOpen.value=K([[0,.35],[19,.35],[25,1]],t);
  // the star: a slow pulse in the lifted boot, a burst through the cracks at the hit, embers afterwards
  const pul=.62+.38*Math.sin(t*2.6)**2;const sl=t-SLAM;W.star=(sl<0?K([[0,.34],[11.5,.34],[12.9,.55],[TOUCH,.8],[SLAM-.05,.10]],t)*pul:(sl<.03?2.6:2.2*Math.exp(-(sl-.03)*2.6))+.26*pul)*(1-.80*D);U.uStarC.value.set(...mixv([1.5,.74,.20],[1.5,1.22,.78],ss(-.02,.02,sl)*(1-.6*ss(.8,2.2,sl))));U.uCrack.value=sl<0?0:0*(1-Math.exp(-sl*60))*(1.25*Math.exp(-sl*1.35)+.10*pul)*(1-D);
  // plates: a jolt outwards from the foot, then they stay tilted
  const s=t-SLAM;for(let i=0;i<sh.n;i++){const [x,z]=sh.P[i],r=Math.hypot(x,z);const o=i*4,o2=sh.data.length/2+o;let y=0,tx=0,tz=0,tw=0,sx=0,sz=0;if(s>0){const R=((i*7919)%101)/101,R2=((i*104729)%97)/97;const u=s-r*.030;if(u>0){const hit=1-Math.exp(-u*30);const bounce=Math.exp(-u*5.5)*Math.sin(Math.min(u*17,3.14159*4))*.5;const rim=ss(.30,.62,r)*(1-ss(1.35,2.3,r));const am=(rim*(.55+.75*R));const dx=x/Math.max(r,.01),dz=z/Math.max(r,.01);
     y=hit*(-.115*(1-ss(.25,.62,r))+.088*rim*(.35+R)-.014*ss(1.3,2.2,r)*R)+.13*bounce*am;const tl=hit*(-.44*rim*(.55+.8*R)+.07*(1-ss(.0,.35,r)))*(1+bounce*.6);tx=dx*tl*-1+(R2-.5)*.20*hit*rim;tz=dz*tl*-1+(R-.5)*.20*hit*rim;tw=(R2-.5)*.26*hit*rim;sx=dx*hit*(.085*rim*(.5+R)+.022);sz=dz*hit*(.085*rim*(.5+R)+.022);}}
   sh.data[o]=y;sh.data[o+1]=tx;sh.data[o+2]=tz;sh.data[o+3]=tw;sh.data[o2]=x;sh.data[o2+1]=z;sh.data[o2+2]=sx;sh.data[o2+3]=sz;}sh.tex.needsUpdate=true;
  if(hero){const P=hero.pose(t);U.uStar4.value.set(P.fL[0],P.fL[1]+H0+.10+(t>SLAM?-.03:0),P.fL[2]+.03,W.star);}pr.set(t);signs(t);W.extra&&W.extra(t,D);return D;};
 const m4=new T.Matrix4();
 const LOOK=P.get('opt')==='hero';
 const count=(t,n)=>{if(n<6)return n;const sh_=.55/60,pr=[];const wr=[];for(const u of[0,1]){W.pose(t+sh_*u);setCam(t+sh_*u);if(hero){for(const k of['wL','wR']){const v=hero.rig[k];wr.push(V(v.x,v.y+H0,v.z).applyMatrix4(cam.matrixWorld.clone().invert()).applyMatrix4(cam.projectionMatrix));}}cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const d=cam.getWorldDirection(V(0,0,0));pr.push([V(CX,H0+.1,CZ),V(0,H0+.9,.1),cam.position.clone().addScaledVector(d,60)]);if(u===0){W._p=[pr[0][0].clone(),pr[0][1].clone(),pr[0][2].clone()];}W['q'+u]=W._p.map(v=>v.clone().project(cam));}
  let m=0;for(let i=0;i<3;i++){const a=W.q0[i],b=W.q1[i];if(Math.abs(a.x)<1.2&&Math.abs(a.y)<1.2&&a.z<1)m=Math.max(m,Math.hypot((a.x-b.x)*w/2,(a.y-b.y)*h/2)*1080/h);}
  if(wr.length===4)for(let i=0;i<2;i++){const a=wr[i],b=wr[i+2];if(Math.abs(a.x)<1.1&&Math.abs(a.y)<1.1&&a.z<1)m=Math.max(m,.75*Math.hypot((a.x-b.x)*w/2,(a.y-b.y)*h/2)*1080/h);}
  const k=t>SLAM-.02&&t<SLAM+.30?26:t>TOUCH-1.1&&t<TOUCH?12:0;return Math.max(n,Math.min(26,k),Math.min(16,Math.ceil(m/2.4)));};
 W.frame=async(f,n)=>{await ready;let t=f/60;if(LOOK){W.view=f%10;t=[0,6,11.9,14.6,27.6,40][Math.floor(f/10)];}const shut=.55/60;W.pose(t+shut/2);const c=setCam(t+shut/2);U.uCam.value.copy(cam.position);
  const foc=V(0,H0+.55,.1);const far=V(110,18,-10);const kd=U.uKeyDir.value;const cd=cam.position.distanceTo(foc);
  // shadows once per film frame
  U.uPx.value=0;const inst=gr.update(cam,H,[0,.2,4.2]);dew.sync();cull();g.shadow(sc,'N',kd,foc,clamp(cd*.55+1.2,2.6,4.2),30,0);t>25.4?g.shadow(sc,'F',kd,V(205,10,-95),300,460,0):g.shadow(sc,'F',kd,far,170,320,0);
  n=LOOK?n:count(t,n);W.pose(t+shut/2);setCam(t+shut/2);U.uCam.value.copy(cam.position);
  const px=2*Math.tan(cam.fov*Math.PI/360)/h;U.uPx.value=px;
  const ap=c[9]/1000,pxl=h/(2*Math.tan(cam.fov*Math.PI/360));const perm=i=>(i*5+2)%n;const sg=Math.sqrt(n);
  for(let i=0;i<n;i++){const tt=t+shut*(i+.5)/n;W.pose(tt);const cc=setCam(tt);const j=perm(i);const r=Math.sqrt((j+.5)/n),a=j*2.39996+.6;const ox=Math.cos(a)*r*ap,oy=Math.sin(a)*r*ap;const e=cam.projectionMatrix.elements;const fd=cc[8];
   cam.translateX(ox);cam.translateY(oy);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();e[8]=-e[0]*ox/fd+(((i*.618034+.5)%1)-.5)*2/w;e[9]=-e[5]*oy/fd+((((i+.5)/n))-.5)*2/h;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
   U.uCam.value.copy(cam.position);SKY.uInvV.value.copy(cam.matrixWorld);SKY.uTan.value.set(1/e[0],1/e[5]);
   g.sub(sc,cam,i,n,{fd,apPx:ap*pxl,max:h*.05,maxPx:h*.02*(ap>0?1:0)},1.25*h/1080);}
  const D=U.uDay.value;const sp=U.uSunDir.value.clone().multiplyScalar(1000).add(cam.position).project(cam);const facing=U.uSunDir.value.dot(cam.getWorldDirection(V(0,0,0)));
  const x=W.grade?W.grade(t):{};g.finish({th:lerp(.85,1.25,D),spread:.86,bloom:lerp(.10,.075,D)+(facing>.2?.022*ss(.2,.7,facing)*ss(.45,.6,D):0),ray:facing>.2?ss(.2,.6,facing)*ss(.5,.75,D)*.30:0,sp:new T.Vector2(sp.x*.5+.5,sp.y*.5+.5),rayCol:V(1.,.66,.36),ex:lerp(1.18,1.02,D),sa:lerp(1.12,1.10,D),co:.38,vig:.42,seed:f%997,lift:mixv([.010,.010,.030],[.016,.010,.014],D),gain:[1,1,1],...x});
  W.info='n '+n+' blades '+inst+' tris '+g.r.info.render.triangles;g.r.info.reset();};
 return W;}
// look sheet of the hero in plain light: frame n = view n
export const VIEWS=[[.9,1.0,2.7,0,.80,0,38],[2.8,1.0,.2,0,.80,0,38],[-1.5,1.1,-2.3,0,.84,0,38],[.35,1.36,.95,0,1.31,0,30],[.55,.35,.85,0,.16,.12,28],[.95,1.0,.65,.45,.95,.1,24],[0,.80,4.4,0,.78,0,22]];
