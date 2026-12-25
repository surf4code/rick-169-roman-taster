// The empty pond: two people talk, a duck listens. Everything is a pure function of the time.
import * as T from './vendor/three.module.js';
import {U,mat,depthMat} from './lib/glsl.js';
import {S as SKY,makeSky,bakeMoon} from './lib/sky.js';
import {makeTerrain,H,pathD,pondR,roadZ,TOWN} from './lib/terrain.js';
import {makeActor} from './act.js';
import {makeTeen,JT} from './lib/teen.js';
import {makeDuck} from './lib/duck.js';
import {makeTown} from './lib/town.js';
import {makeGrass,makeFlowers,BEND,G} from './lib/grass.js';
import {mesh,ell,smin,smax,cone} from './lib/sdf.js';
import {M} from './lib/mouths.js';
import {K,spline,ss,lerp,clamp,hex,rng,n2,speak} from './lib/m.js';
import {B} from './lib/hero.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);const nz=(t,f,s)=>n2(t*f,s*7.7,s)*2-1;
export const TEEN=[['m1',.35],['m2',4.80],['m3',8.42]],BOY=[['y1',2.70],['y2',7.12]];
const YA=-.527,MR=[-1.30,.08,.93];// turn of the boy, place and turn of the skater
const rotY=(a,x,z)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];
const blink=(t,a)=>{let m=0;for(const b of a)m=Math.max(m,1-Math.abs(t-b)/.072);return clamp(m)*1.03;};
// short strong nod on a stressed word
const beat=(t,a)=>{let s=0;for(const [b,k] of a){const u=t-b;if(u>-.10&&u<.5)s+=k*(u<0?ss(-.10,0,u):Math.exp(-u*7));}return s;};
export const CAM=[
 [0,   [.02,1.16,3.70,  -.58,.88,-.05, 37,0, 3.6,5]],
 [2.20,[-.12,1.10,3.42,  -.58,.88,-.05, 37,0, 3.4,5]],
 [2.82,[-.72,.82,1.62,  -.01,.67,.06, 31,0, 1.5,5]],
 [4.45,[-.64,.81,1.52,  -.01,.68,.06, 30,0, 1.4,5]],
 [5.08,[.30,1.08,1.12,  -1.10,1.10,.17, 26.5,0, 1.6,6]],
 [6.85,[.22,1.08,1.05,  -1.10,1.11,.17, 25.5,0, 1.5,6]],
 [7.46,[-.44,.92,2.74,  -.56,.795,.04, 33,0, 2.6,4]],
 [10.2,[-.46,.90,2.56,  -.55,.80,.04, 32,0, 2.4,4]]];
// ------------------------------------------------ the boy in his hole
const boy=(t,o)=>{const P={};const br=Math.sin(t*2.2)*.5+.5;const sink=K([[3.92,0],[4.03,1,'out'],[60,1]],t),plop=beat(t,[[4.00,1]]);
 const f=(x,z,y=0)=>{const [a,b]=rotY(YA,x,z);return [a,o.plate(a,b)+y,b];};const v3=(x,y,z)=>{const [a,b]=rotY(YA,x,z);return [a,y,b];};
 const lean=K([[0,.10],[2.5,.08],[2.95,.18,'s'],[4.6,.12],[7.0,.10],[7.4,.30,'s'],[8.2,.28],[8.7,.10],[10,.09]],t);
 P.pel=[0,.152-.026*sink+.004*br,0,-.16,YA,0];P.spi=[.16+lean+.02*br-.05*plop,-.10+.10*nz(t,.4,3)*.3,.02*nz(t,.5,5)];
 const L=f(.118,.43,.014),R=f(-.112,.40,.014);P.fL=[...L,-.30,YA+.26,0];P.fR=[...R,-.24,YA-.24,0];
 const tk=speak(M,BOY,t);
 const nod=beat(t,[[2.95,.05],[3.42,.05],[3.88,.10],[7.28,.05],[7.80,.10]]);
 const hy=K([[0,-.80],[2.3,-.80],[2.9,-.72,'s'],[3.6,-.66],[4.4,-.72],[5,-.90],[7.0,-.90],[7.4,-.76,'s'],[8.3,-.76],[9.0,-.74],[9.45,-.72],[9.66,-.42,'s'],[10.2,-.40]],t);
 P.head=[K([[0,-.17],[2.5,-.15],[2.95,-.12],[3.8,-.06],[4.5,-.12],[7,-.10],[7.45,-.15,'s'],[8.2,-.13],[9,-.06],[9.5,-.05],[9.7,.0],[10.2,.01]],t)+nod+.012*nz(t,.8,6),hy+.015*nz(t,.6,7),K([[0,.04],[2.6,.05],[3.4,-.05],[4.4,.06],[7.1,.03],[7.6,-.09],[8.3,-.05],[9.5,0]],t)];
 // hands: on the knees, then "that much", then please
 const S=K([[2.55,0],[2.98,1,'s'],[3.45,1],[3.80,1.25,'s'],[4.02,1.25],[4.50,0,'s']],t),PL=K([[6.85,0],[7.30,1,'s'],[8.18,1],[8.62,0,'s']],t);
 const arm=s=>{const kn=v3(s*.120+s*.004*nz(t,.7,s+30),.345-.02*sink,.205);const wob=.010*nz(t,1.8,40+s);
  const a={g:kn,gk:1,pg:[1,-.35,-.3],hxg:null,backg:null,curl:[.28,.26,.28,.34,.18].map((v,i)=>v+.05*nz(t,.6,50+i+s)),spread:.45,up:.004*br+.02*S};const [fx,fz]=rotY(YA,s*-.10,1);a.hxg=[fx*s,-.52,fz];const [bx,bz]=rotY(YA,s*.12,.55);a.backg=[bx*s,1,bz];
  const sh_=[.115,-.045+.03*(S-1),.225],pl=[-.105,-.085,.245];const e1=clamp(S),e2=clamp(PL);const mix=(A,B_,k)=>A.map((v,i)=>lerp(v,B_[i],k));
  const w=mix(sh_,pl,e2);a.w=[w[0]+wob,w[1]+wob*.6+.018*beat(t,[[3.02,1],[3.88,1.4]])*(1-e2)-.012*beat(t,[[7.28,1],[7.80,1.5]])*e2,w[2]];a.p=mix([.45,-1,-.45],[1,-.75,-.1],e2);a.hx=mix([.62,.22,.75],[.06,.86,.50],e2);a.back=mix([.10,-1,.30],[1,.02,.06],e2);
  const ek=clamp(Math.max(e1,e2));a.gk=1-ek;a.curl=mix(a.curl,mix([.12,.16,.22,.30,.05],[.03,.03,.04,.06,.10],e2),ek);a.spread=lerp(a.spread,lerp(.8,.05,e2),ek);return a;};
 P.aL=arm(1);P.aR=arm(-1);
 const b=blink(t,[1.35,2.62,4.62,6.1,7.05,8.72,9.55]);const gx=K([[0,-.62],[2.4,-.60],[2.9,-.46],[4.5,-.50],[7.2,-.58],[9.40,-.55],[9.52,-.2,'lin'],[9.66,.40,'out'],[10.2,.40]],t),gy=K([[0,.42],[2.4,.42],[3,.30],[7,.18],[9.4,.12],[9.66,-.02],[10.2,-.02]],t);
 const lid=K([[0,.05],[2.5,.05],[2.9,.16],[4.4,.18],[7.0,.10],[7.3,.0],[8.2,.03],[8.9,.14],[9.5,.16],[9.72,.36,'out'],[10.2,.36]],t);P.eye=[[gx,gy,Math.max(lid,b),.90],[gx,gy,Math.max(lid,b),.90]];
 const by=K([[0,.05],[2.6,.05],[2.95,.02],[3.75,.03],[3.92,.10,'out'],[4.5,.05],[7.05,.05],[7.3,.12,'out'],[8.3,.10],[8.9,.03],[9.5,.0],[9.72,-.04],[10.2,-.04]],t),tl=K([[0,.18],[2.7,.22],[4.4,.25],[7.1,.30],[7.35,.46],[8.3,.44],[8.9,.20],[9.72,-.02],[10.2,-.02]],t);P.brow=[[by,tl,.02,0],[by+.02*ss(9.5,9.7,t),tl,.02,0]];
 P.mouth=[.13,0,-.2,.3,0];P.talk=tk.slice(0,4);P.talk2=[K([[0,-.45],[2.6,-.35],[4.6,-.40],[7,-.25],[8.3,-.35],[9.5,-.30],[9.72,-.10],[10.2,-.10]],t),0,0,1];P.face=[.8,K([[7.0,1],[7.35,1.06],[8.4,1.04],[9.4,1],[10.2,1]],t),0,0];P.sweat=[-.60,.50-.25*ss(3.9,6,t),ss(3.9,4.1,t)*(1-ss(5.6,6,t))];P.fly=[9,9,9];P.flyA=0;P.sit=0;return P;};
// ------------------------------------------------ the skater
const TB=(()=>{const m=(c,X,Y,Z)=>new T.Matrix4().makeBasis(V(...X),V(...Y),V(...Z)).setPosition(...c);return {arm:m([-.226,1.075,.055],[.0,-.985,.17],[1,0,0],[.0,.17,.985]),up:m([-.40,.424,.13],[1,.0,.0],[0,.06,-.998],[0,.998,.06])};})();
const teen=(t,o)=>{const P={};const cr=K([[2.42,0],[3.45,1,'ss'],[60,1]],t);const br=Math.sin(t*1.9+1)*.5+.5;const gl=o.gl,gr=o.gr;
 const heel=.55*cr;P.fL=[.135,gl,.10,0,.34,0];P.fR=[-.125,gr+Math.sin(heel)*.075,-.05,heel,-.26,0];
 const tk=speak(M,TEEN,t);const nod=beat(t,[[.46,.05],[1.32,.07],[1.98,.08],[5.05,.06],[5.36,.09],[6.20,.05],[6.62,.09],[8.72,.05],[8.92,.10]]);
 P.pel=[lerp(.022,-.01,cr)+.006*nz(t,.5,1),lerp(.868,.405,cr)+.004*br+(gl+gr)*.5,lerp(-.03,-.075,cr),lerp(.16,.36,cr),lerp(.06,0,cr),lerp(.05,0,cr)];
 P.spi=[lerp(.24,.30,cr)+.016*br+.10*ss(6.0,6.4,t)*0+K([[8.3,0],[8.8,.07],[10.2,.05]],t),lerp(-.05,.05,cr)+K([[.5,0],[1.0,.16,'s'],[2.0,.16],[2.4,0]],t),lerp(-.07,.0,cr)];
 P.head=[K([[0,.36],[.7,.32],[1.1,.10,'s'],[1.75,.10],[2.2,.36,'s'],[3.0,.38],[3.9,.12],[5.0,.10],[5.7,.10],[5.95,.20,'s'],[6.7,.14],[7.1,.18],[8.3,.20],[8.6,.08,'s'],[9.4,.12],[10.2,.13]],t)+nod+.014*nz(t,.8,11),K([[0,-.12],[.75,-.10],[1.12,.20,'s'],[1.55,.20],[1.95,-.08,'s'],[2.4,-.10],[3.6,.0],[5.0,.02],[5.75,.02],[6.0,.10],[7.0,.05],[7.5,-.22],[8.4,-.20],[9,-.26],[10.2,-.28]],t)+.015*nz(t,.6,12),K([[0,.04],[1.2,-.05],[2.2,.08],[5,.03],[5.4,-.08],[6.0,.02],[6.7,.10],[7.5,0],[8.5,-.10],[9.4,-.06],[10.2,-.05]],t)];
 const mix=(A,B_,k)=>A.map((v,i)=>lerp(v,B_[i],k));
 // left hand: points at the road, later films
 {const pt=K([[.40,0],[.86,1,'back'],[2.02,1],[2.42,0,'s']],t),ph=ss(2.7,3.6,t);const jab=beat(t,[[1.32,1],[1.98,1.2]]);const A0_={w:[.10,-.50,.05],p:[.3,-.1,-1],hx:[.10,-1,.15],back:[1,0,.1],curl:[.25,.28,.32,.36,.2],sp:.2};
  const A1={w:[.455+.02*jab,.055+.012*jab,-.045],p:[.05,-1,-.25],hx:[.975,.10,-.20],back:[-.1,.95,.30],curl:[-.02,1.0,1.05,1.0,.72],sp:0};const lift=K([[5.7,0],[6.05,1,'s'],[7.2,.8],[8.4,.7],[10.2,.75]],t);const A2={w:[.085+.004*nz(t,1.1,20),-.020+.060*lift+.004*nz(t,1.3,21),.335],p:[.8,-1,-.15],hx:[-.93,.02,lerp(-.22,-.62,ss(7.0,7.5,t))],back:[lerp(-.22,-.62,ss(7.0,7.5,t)),.10,.93],curl:[.42,.43,.44,.46,.18],sp:.05};
  const g=k=>mix(mix(A0_[k],A1[k],pt),A2[k],ph);P.aL={w:g('w'),p:g('p'),hx:g('hx'),back:g('back'),curl:g('curl'),spread:lerp(lerp(.2,0,pt),.05,ph),up:.02*pt+.004*br};}
 // right hand: the board under the arm, later standing beside him
 {const k=ss(2.6,3.4,t);const top=[-.40,.424+.415+gr*0,.155];P.aR={w:[.135,-.335,.075],p:[1,-.25,-.35],hx:mix([-.55,-.72,.25],[-.2,0,1],0),back:[.80,-.58,.05],curl:[.52,.52,.54,.56,.30],spread:.15,up:.004*br+.02*k,g:[top[0]-.0,top[1]+.045+(gl+gr)*.5,top[2]-.055],gk:k,pg:[1,.15,-.6],hxg:[-.05,-.22,.97],backg:[.05,1,.22]};if(k>0)P.aR.curl=mix([.52,.52,.54,.56,.30],[.42,.44,.46,.48,.35],k);}
 P.board=b=>{const k=ss(2.6,3.4,t);const A=b[B.che].clone().multiply(TB.arm);const U_=TB.up.clone();U_.elements[13]+=(gl+gr)*.5;if(k<=0)return A;if(k>=1)return U_;const p=[V(0,0,0),V(0,0,0)],q=[new T.Quaternion(),new T.Quaternion()],s=[V(1,1,1),V(1,1,1)];A.decompose(p[0],q[0],s[0]);U_.decompose(p[1],q[1],s[1]);return new T.Matrix4().compose(p[0].lerp(p[1],k),q[0].slerp(q[1],k),V(1,1,1));};
 const b=blink(t,[.72,2.10,3.7,5.74,7.62,8.30]);const gx=K([[0,.46],[.72,.46],[.86,.62,'out'],[1.75,.58],[1.98,.50],[2.2,.46],[4.6,.10],[5.66,.10],[5.80,-.05,'out'],[6.42,-.05],[6.56,.12,'out'],[7.1,.12],[7.5,.0],[8.34,.0],[8.48,.46,'out'],[9.3,.46],[9.50,.05],[10.2,.05]],t),gy=K([[0,-.45],[.72,-.40],[.86,-.05,'out'],[1.75,-.05],[1.98,-.42],[4.6,-.40],[5.66,-.40],[5.80,-.78,'out'],[6.42,-.78],[6.56,-.30,'out'],[7.1,-.30],[7.3,-.80],[8.34,-.80],[8.48,-.35,'out'],[9.3,-.35],[9.5,-.78],[10.2,-.78]],t);
 const lid=K([[0,.10],[1.1,.0],[2.2,.12],[4.7,.10],[5.2,.20],[5.7,.18],[6.0,.24],[6.55,.06],[7.1,.10],[7.4,.24],[8.35,.24],[8.5,.0,'out'],[9.3,.08],[9.6,.26],[10.2,.26]],t);P.eye=[[gx,gy,Math.max(lid,b),1],[gx,gy,Math.max(lid,b),1]];
 const by=K([[0,.0],[.5,.02],[.95,.12,'out'],[1.9,.10],[2.4,.02],[4.7,.0],[5.0,.06],[5.7,.05],[6.05,-.02],[6.6,.12,'out'],[7.1,.08],[7.5,.0],[8.35,.0],[8.52,.15,'out'],[9.4,.13],[9.8,.03],[10.2,.03]],t);const tl=K([[0,.10],[1,.22],[2.2,.05],[4.7,-.05],[6.0,-.02],[6.6,.14],[7.3,-.03],[8.5,.16],[9.5,.12],[10.2,-.04]],t);const cock=K([[4.9,0],[5.2,.06],[5.8,.02],[8.45,0],[8.6,.07],[9.5,.06],[10.2,.02]],t);P.brow=[[by+cock,tl,.01,0],[by-cock*.6,tl*.6,.0,0]];
 P.talk=tk.slice(0,4);P.talk[0]*=.86;P.talk2=[K([[0,-.05],[2.1,.0],[2.6,.20],[4.7,.35],[5.7,.85,'s'],[6.0,.55],[6.9,.80],[7.4,.35],[8.4,.40],[9.5,.95,'s'],[10.2,.90]],t),0,0,1];P.jaw=0;P.face=[0,K([[.7,1],[.95,1.07],[2,1.05],[2.4,1],[8.4,1],[8.55,1.07],[9.6,1.0]],t),0,.10*ss(5.5,5.8,t)];return P;};
export function makeWorld(g,{w,h,q,P}){const sc=new T.Scene(),cam=new T.PerspectiveCamera(40,w/h,.05,6000);const H0=H(0,0);
 U.uRes.value.set(w,h);U.uImp.value.set(9999,9999,-1,-1);{const t=new T.DataTexture(new Float32Array([-1,1,0,0]),1,1,T.RGBAFormat,T.FloatType);t.needsUpdate=true;U.uShardId.value=t;const s=new T.DataTexture(new Float32Array(8),1,2,T.RGBAFormat,T.FloatType);s.needsUpdate=true;U.uShard.value=s;}
 bakeMoon(g,128);makeSky(sc);makeTerrain(sc,q);const gr=makeGrass(sc,q);const fl=makeFlowers(sc,q,H,(x,z)=>pondR(x,z)<3.5?0:pathD(x,z));
 const n0=sc.children.length;makeTown(sc,q);const twn=sc.children.slice(n0).filter(m=>/houses|street|lamps|lampglow|smoke/.test(m.material.name));const fru=new T.Frustum(),fm=new T.Matrix4(),ts=new T.Sphere(V(TOWN[0],10,TOWN[1]),150);const cull=()=>{fm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fru.setFromProjectionMatrix(fm);const v=fru.intersectsSphere(ts);twn.forEach(m=>m.visible=v);sc.children.forEach(m=>{if(m.userData.sector)m.visible=fru.intersectsSphere(m.userData.sector);});};
 props(sc,q);
 const plate=(x,z)=>H(x,z)-H0;const hero=makeActor(sc,q,{H0,plate,TOUCH:1e9,SLAM:1e9,act:boy,sit:true,wind:.62});
 const tn=makeTeen(sc,q);const root=new T.Matrix4().makeRotationY(MR[2]).setPosition(MR[0],H0,MR[1]);const gnd=(x,z)=>{const [a,b]=rotY(MR[2],x,z);return H(a+MR[0],b+MR[1])-H0;};const gl=gnd(.135,.13),gr_=gnd(-.125,-.02);const ph=tn.parts.slice(-2);
 const du=makeDuck(sc,q);const DP=[-.66,H(-.66,.66),.66];
 const W={info:'',sc,cam,g,H0};
 const FOC=[[0,0],[2.2,0],[2.75,1],[4.5,1],[5.0,0],[6.9,0],[7.4,.5],[10.2,.5]];
 const setCam=t=>{const c=spline(CAM,t);const sx=.0035,q_=(s,f)=>nz(t,f,s)*sx;cam.position.set(c[0]+q_(1,.5),c[1]+H0+q_(2,.6),c[2]);cam.fov=c[6];cam.up.set(0,1,0);cam.lookAt(V(c[3]+q_(3,.45),c[4]+H0+q_(4,.55),c[5]));cam.updateMatrixWorld();cam.updateProjectionMatrix();
  const k=K(FOC,t),d=cam.getWorldDirection(V(0,0,0));const hb=hero.rig.headPos,a=tn.headPos?tn.headPos.clone().sub(cam.position).dot(d)-.10:2,b=hb?V(hb.x,hb.y+H0,hb.z).sub(cam.position).dot(d)-.18:2;c[8]=Math.max(.4,k===.5?(a+b)/2:lerp(a,b,k));return c;};
 W.pose=t=>{U.uT.value=t+40;light();U.uWind.value.set(.92,.38,.42,0);G.uWave.value.set(0,60,1.95,1);fl.O.uOpen.value=1;U.uStar4.value.set(0,0,0,0);
  const p=hero.pose(t);U.uStar4.value.set(p.fL[0],p.fL[1]+H0+.10,p.fL[2],.10);
  const Q=teen(t,{gl,gr:gr_});tn.set(Q,root);ph.forEach(m=>m.visible=t>2.6);
  const dy=K([[0,-.70],[2.5,-.72],[2.72,.95,'s'],[4.55,.95],[4.75,-.80,'s'],[6.95,-.80],[7.15,.90,'s'],[8.30,.90],[8.48,-.80,'s'],[9.42,-.80],[9.58,.05,'s'],[10.2,.05]],t);const qk=beatQ(t);du.set(DP,.15,[-.12-.10*qk+.03*nz(t,.9,70),dy,K([[0,0],[2.72,.10],[4.75,-.10],[9.42,-.05],[9.58,.16],[10.2,.16]],t),.012*qk+.004*Math.sin(t*3)],qk,.0);
  return 1;};
 const count=(t,n)=>{if(n<6)return n;const s=.55/60,pr=[];for(const u of[0,1]){W.pose(t+s*u);setCam(t+s*u);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const d=cam.getWorldDirection(V(0,0,0));pr.push([tn.headPos.clone(),V(hero.rig.headPos.x,hero.rig.headPos.y+H0,hero.rig.headPos.z),cam.position.clone().addScaledVector(d,30),V(.4,H0+.4,1.0),V(hero.rig.wL.x,hero.rig.wL.y+H0,hero.rig.wL.z),tn.wl.clone()].map(v=>v.project(cam)));}let m=0;for(let i=0;i<6;i++){const a=pr[0][i],b=pr[1][i];if(Math.abs(a.x)<1.2&&Math.abs(a.y)<1.2&&a.z<1)m=Math.max(m,Math.hypot((a.x-b.x)*w/2,(a.y-b.y)*h/2)*1080/h);}return Math.max(n,Math.min(16,Math.ceil(m/2.4)));};
 W.frame=async(f,n)=>{const t=f/60,shut=.55/60;W.pose(t+shut/2);setCam(t+shut/2);U.uCam.value.copy(cam.position);const kd=U.uKeyDir.value;U.uPx.value=0;const inst=gr.update(cam,H,[0,.2,4.2]);cull();g.shadow(sc,'N',kd,V(-.62,H0+.75,.15),2.05,24,0);g.shadow(sc,'F',kd,V(0,8,-34),75,220,0);
  n=count(t,n);W.pose(t+shut/2);setCam(t+shut/2);U.uCam.value.copy(cam.position);U.uPx.value=2*Math.tan(cam.fov*Math.PI/360)/h;
  for(let i=0;i<n;i++){const tt=t+shut*(i+.5)/n;W.pose(tt);const c=setCam(tt);const ap=c[9]/1000,pxl=h/(2*Math.tan(cam.fov*Math.PI/360));const j=(i*5+2)%n,r=Math.sqrt((j+.5)/n),a=j*2.39996+.6,ox=Math.cos(a)*r*ap,oy=Math.sin(a)*r*ap,e=cam.projectionMatrix.elements,fd=c[8];
   cam.translateX(ox);cam.translateY(oy);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();e[8]=-e[0]*ox/fd+(((i*.618034+.5)%1)-.5)*2/w;e[9]=-e[5]*oy/fd+((((i+.5)/n))-.5)*2/h;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();U.uCam.value.copy(cam.position);SKY.uInvV.value.copy(cam.matrixWorld);SKY.uTan.value.set(1/e[0],1/e[5]);
   g.sub(sc,cam,i,n,{fd,apPx:ap*pxl,max:h*.05,maxPx:h*.02},1.25*h/1080);}
  g.finish({th:1.25,spread:.86,bloom:.075,ray:0,sp:new T.Vector2(0,0),rayCol:V(1,1,1),ex:1.0,sa:1.12,co:.36,vig:.34,seed:f%997,lift:[.012,.010,.014],gain:[1,1,1]});W.info='n '+n+' blades '+inst+' tris '+g.r.info.render.triangles;g.r.info.reset();};
 return W;}
const beatQ=t=>{let s=0;for(const b of[9.66,9.86]){const u=t-b;if(u>0&&u<.15)s=Math.max(s,Math.sin(Math.PI*u/.15));}return s;};
function light(){const s=(u,c,k=1)=>u.value.set(...hex(c,k));U.uDay.value=1;s(U.uZen,'#2f76d2');s(U.uMid,'#78b4ec');s(U.uHor,'#d6e8f0');s(U.uKeyCol,'#ffe4b8',1.60);s(U.uSkyAmb,'#a4c0f4',.82);s(U.uGndAmb,'#8f8a5c',.62);s(U.uRim,'#fff0d0',1.7);s(U.uFillC,'#ffe0c4',.17);s(U.uSunGlow,'#ffd890',.25);s(U.uMoonGlow,'#8080a0',0);s(U.uMistCol,'#e8f0f4');s(SKY.uCLit,'#ffffff',1.05);s(SKY.uCSh,'#a8bce0',.95);s(SKY.uCEdge,'#fff4e0',.6);
 const az=193*Math.PI/180,el=37*Math.PI/180;U.uSunDir.value.set(Math.sin(az)*Math.cos(el),Math.sin(el),-Math.cos(az)*Math.cos(el));U.uKeyDir.value.copy(U.uSunDir.value);U.uMoonDir.value.set(.2,-.6,.7).normalize();SKY.uStar.value=0;SKY.uSunI.value=1;SKY.uMoonI.value=0;SKY.uCT.value=12+U.uT.value*.05;SKY.uCloud.value=.72;U.uHaze.value=.00050;U.uMist.value.set(3,5,.0030);U.uLampOn.value=0;U.uStarC.value.set(1.5,.74,.20);}
// ------------------------------------------------ reeds, lily pads, fish, fence
function props(sc,q){const R=rng(4711);const add=(P,N,K_,I,un,vs,fs,name,o={})=>{const ge=o.inst?new T.InstancedBufferGeometry():new T.BufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('normal',new T.Float32BufferAttribute(N,3));ge.setAttribute('kd',new T.Float32BufferAttribute(K_,2));ge.setIndex(I);if(o.inst){ge.setAttribute('ri',new T.InstancedBufferAttribute(new Float32Array(o.inst.flat()),4));ge.instanceCount=o.inst.length;}
  const m=new T.Mesh(ge,mat({name,side:T.DoubleSide,vs,fs,head:o.head||'',uniforms:un||{}}));m.frustumCulled=false;m.userData.depth=depthMat({vs,head:o.head||'',uniforms:un||{}});m.userData.sh=o.sh||'N';sc.add(m);if(o.ink){const hu=new T.Mesh(ge,mat({name:name+'_ink',side:T.BackSide,defines:{HULL:1},vs,head:o.head||'',uniforms:un||{},fs:`in vec3 p;in vec3 nn;in vec3 l;in vec2 k;void main(){oC=vec4(fogged(vec3(.012,.009,.02),p),1.);oN=vec4(0.,0.,.61,0.);}`}));hu.frustumCulled=false;sc.add(hu);}return m;};
 // reeds
 {const P=[],N=[],K_=[],I=[];const r=rng(12);const strip=(x,z,h,w,lx,lz,kd,seg=7)=>{const b=P.length/3;const a=r()*3.14;for(let i=0;i<=seg;i++){const s=i/seg;const cx=x+lx*s*s,cz=z+lz*s*s,cy=h*(s-.12*(lx*lx+lz*lz)/(h*h)*s*s*3);const ww=w*(kd?1:(1-Math.pow(s,3)));for(const sg of[-1,1]){P.push(cx+Math.cos(a)*ww*sg,cy,cz+Math.sin(a)*ww*sg);N.push(-Math.sin(a)*.8+Math.cos(a)*sg*.5,.3,Math.cos(a)*.8+Math.sin(a)*sg*.5);K_.push(kd,s);}}for(let i=0;i<seg;i++){const o=b+i*2;I.push(o,o+1,o+2,o+1,o+3,o+2);}return [x+lx,h*(1-.36*(lx*lx+lz*lz)/(h*h)),z+lz];};
  for(let i=0;i<17;i++){const a=r()*6.28,d=r()*.20,bend=r()<.3?.75:.32;strip(Math.cos(a)*d,Math.sin(a)*d,.75+r()*.75,.009+.006*r(),(r()-.5)*bend*1.6,(r()-.5)*bend*1.6,0);}
  for(let i=0;i<4;i++){const a=r()*6.28,d=r()*.16;const x=Math.cos(a)*d,z=Math.sin(a)*d,h=1.15+r()*.4,lx=(r()-.5)*.24,lz=(r()-.5)*.24;const e=strip(x,z,h,.0045,lx,lz,1);const b=P.length/3;for(let j=0;j<=6;j++)for(let k=0;k<=8;k++){const s=j/6,an=k/8*6.283,rr=.021*Math.sqrt(Math.max(0,1-Math.pow(Math.abs(s*2-1),6)));P.push(e[0]-lx*.10*(1-s)+Math.cos(an)*rr,e[1]-.24+.19*s,e[2]-lz*.10*(1-s)+Math.sin(an)*rr);N.push(Math.cos(an),0,Math.sin(an));K_.push(2,s);}for(let j=0;j<6;j++)for(let k=0;k<8;k++){const o=b+j*9+k;I.push(o,o+1,o+9,o+1,o+10,o+9);}}
  const inst=[];for(let i=0;i<900&&inst.length<46;i++){const a=R()*6.283,d=2.9+R()*1.3;const x=Math.cos(a)*d*1.05,z=Math.sin(a)*d;const p=pondR(x,z);if(p<2.95||p>3.65||z>1.5&&Math.abs(x)<2.2)continue;if(n2(a*2.2,3,8)<.42)continue;if(inst.some(e=>Math.hypot(e[0]-x,e[1]-z)<.26))continue;inst.push([x,z,.80+R()*.45,R()*6.28]);}
  const vs=`in vec2 kd;in vec4 ri;out vec3 p;out vec3 nn;out vec3 l;out vec2 k;void main(){float c=cos(ri.w),s=sin(ri.w);vec3 q=position*ri.z;q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z);nn=vec3(c*normal.x+s*normal.z,normal.y,-s*normal.x+c*normal.z);float g=vn(ri.xy*.5-uT*.7);float b=q.y*q.y*(.05+.10*g)*uWind.z+.012*q.y*sin(uT*3.1+ri.w*9.+position.x*30.);q.xz+=normalize(uWind.xy)*b;vec2 w=ri.xy;p=vec3(w.x,terrainH(w)-.03,w.y)+q;l=position;k=kd;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  add(P,N,K_,I,{},vs,`in vec3 p;in vec3 nn;in vec3 l;in vec2 k;void main(){vec3 n=normalize(nn);vec3 v=normalize(uCam-p);if(dot(n,v)<0.)n=-n;vec3 c=mix(vec3(.045,.095,.022),vec3(.20,.27,.065),k.y);if(k.x<.5)c=mix(c,vec3(.36,.29,.10),smoothstep(.55,1.,k.y+.3*vn(l.xz*60.)-.15)*.7);if(k.x>1.5)c=vec3(.145,.062,.026)*(.8+.4*vn(l.xy*400.));float ao=mix(.35,1.,smoothstep(.0,.35,l.y));vec3 o=paint(c,n,p,ao,.10,0.);o+=c*uKeyCol*pow(sat(dot(-v,uKeyDir)*.6+.42),2.5)*shadowAt(p,1.)*.8*ao;oC=vec4(fogged(o,p),1.);oN=vec4(0.,0.,.60,.35);}`,'reeds',{inst});}
 // lily pads lying on the mud, two flowers
 {const P=[],N=[],K_=[],I=[];const L=[[-1.55,1.15,.15],[-.2,1.55,.13],[.95,.95,.16],[1.45,-.2,.14],[-1.9,.2,.12],[.55,-1.35,.16],[-.9,-1.3,.15],[1.9,.7,.13],[-.45,-1.95,.14],[1.35,-1.35,.13],[.62,1.35,.11],[-2.2,-.7,.14]];const r=rng(77);for(const [x,z,rr]of L){const b=P.length/3,a0=r()*6.28;const y0=H(x,z)+.012;P.push(x,y0,z);N.push(0,1,0);K_.push(0,r());const kk=K_[K_.length-1];for(let j=1;j<=3;j++)for(let i=0;i<=26;i++){const a=a0+.16+i/26*(6.283-.32),d=rr*j/3;const X=x+Math.cos(a)*d,Z=z+Math.sin(a)*d;P.push(X,H(X,Z)+.010+(j===3?.018*(.5+.5*Math.sin(a*3+x*9)):.004),Z);N.push(j===3?-Math.cos(a)*.35:0,1,j===3?-Math.sin(a)*.35:0);K_.push(j/3,kk);}for(let i=0;i<26;i++){I.push(b,b+2+i,b+1+i);for(let j=0;j<2;j++){const o=b+1+j*27+i;I.push(o,o+1,o+27,o+1,o+28,o+27);}}}
  for(const [x,z]of[[.86,1.10],[-1.40,1.30]]){const y0=H(x,z)+.02;for(let ring=0;ring<3;ring++)for(let i=0;i<8-ring;i++){const a=i/(8-ring)*6.283+ring*.4,t=.35+ring*.42,b=P.length/3,Ln=.072-.010*ring;const d=[Math.cos(a)*Math.cos(t),Math.sin(t),Math.sin(a)*Math.cos(t)],s=[-Math.sin(a),0,Math.cos(a)];for(let j=0;j<=4;j++){const u=j/4,w=.019*Math.sin(Math.PI*Math.min(1,u*.86+.10))+.001;for(const sg of[-1,0,1]){P.push(x+d[0]*Ln*u+s[0]*w*sg,y0+d[1]*Ln*u+(sg?.006*u:0)+.012*u*u,z+d[2]*Ln*u+s[2]*w*sg);N.push(-d[0]*Math.sin(t)-s[0]*sg*.4,Math.cos(t),-d[2]*Math.sin(t)-s[2]*sg*.4);K_.push(2+u,ring/3);}}for(let j=0;j<4;j++)for(let k=0;k<2;k++){const o=b+j*3+k;I.push(o,o+1,o+3,o+1,o+4,o+3);}}}
  const vs=`in vec2 kd;out vec3 p;out vec3 nn;out vec3 l;out vec2 k;void main(){p=position;nn=normal;l=position;k=kd;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;add(P,N,K_,I,{},vs,`in vec3 p;in vec3 nn;in vec3 l;in vec2 k;void main(){vec3 n=normalize(nn);if(dot(n,uCam-p)<0.)n=-n;vec3 c;if(k.x<1.5){c=mix(vec3(.050,.150,.040),vec3(.105,.225,.050),k.y);c*=.82+.3*vn(l.xz*60.);c=mix(c,vec3(.30,.24,.07),smoothstep(.86,1.,k.x)*.6);c=mix(c,vec3(.10,.07,.045),smoothstep(.55,.7,fbm(l.xz*14.,3))*.7);}else c=mix(vec3(.85,.62,.10),mix(vec3(.90,.74,.80),vec3(.86,.30,.46),k.x-2.),smoothstep(2.02,2.2,k.x));oC=vec4(fogged(paint(c,n,p,1.,.07,.25),p),1.);vec3 vn_=normalize(mat3(viewMatrix)*n);oN=vec4(vn_.xy*.4,.62+k.y*.02,.6);}`,'lily');}
 // fish that do not understand the road
 {const M_=mesh((x,y,z)=>{let d=ell(x,y,z,.052,.070,.150);d=smin(d,ell(x,y-.0,z+.165,.020,.030,.060),.04);d=smin(d,smax(ell(x,y,z+.225,.009,.075-.0*z,.045),-(z+.262+abs_(y)*.35),.004),.012);d=smin(d,ell(x,y-.075,z+.005,.007,.034,.060),.012);d=smin(d,ell(Math.abs(x)-.050,y+.035,z-.055,.010,.018,.036),.008);return d;},[-.08,-.10,-.29],[.08,.13,.17],.0062/Math.max(q,.12)**.7);const n=M_.p.length/3;const kd=new Float32Array(n*2);const F=[[-2.35,-5.35,1.0,.1],[-1.25,-6.15,.85,.43],[.35,-5.25,.95,.77],[1.75,-6.0,1.05,.21],[-.75,-4.75,.70,.9],[1.35,.35,.62,.55]];
  const vs=`in vec2 kd;in vec4 ri;out vec3 p;out vec3 nn;out vec3 l;out vec2 k;void main(){float T_=uT*(1.5+.5*ri.w)+ri.w*17.;float cyc=fract(T_*.55);float on=smoothstep(0.,.08,cyc)*smoothstep(.62,.50,cyc);float fl=sin(T_*21.)*on;float jump=max(sin((cyc-.05)/.5*3.14159),0.)*step(cyc,.55)*step(.05,cyc);vec3 q=position,n=normal;l=q;float b=2.6*(.35*fl+.45*jump+.06*sin(uT*2.+ri.w*9.));q.x+=b*q.z*q.z;n=normalize(n+vec3(0.,0.,-2.*b*q.z*n.x));
   // lies on its side
   q=vec3(-q.y,q.x+.045,q.z);n=vec3(-n.y,n.x,n.z);float a=ri.w*6.28+floor(T_*.55)*1.7+jump*.9;float c=cos(a),s=sin(a);q=vec3(c*q.x+s*q.z,q.y,-s*q.x+c*q.z)*ri.z;nn=vec3(c*n.x+s*n.z,n.y,-s*n.x+c*n.z);p=vec3(ri.x,terrainH(ri.xy)+.17*jump*ri.z,ri.y)+q;k=vec2(ri.w,0.);
   #ifdef HULL
   p+=nn*clamp(1.8*uPx*length(p-uCam)*uRes.y/1080.,.0008,.010);
   #endif
   gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
  add(M_.p,M_.n,kd,Array.from(M_.i),{},vs,`in vec3 p;in vec3 nn;in vec3 l;in vec2 k;void main(){vec3 n=normalize(nn);vec3 a=k.x<.3?vec3(.80,.25,.045):k.x<.6?vec3(.42,.46,.50):vec3(.72,.40,.10);vec3 c=mix(a*1.0,vec3(.85,.80,.68),smoothstep(.0,-.05,l.y));vec2 s=vec2(l.z*70.,l.y*70.);vec3 ce=cell(s);c*=.80+.32*smoothstep(.0,.35,ce.y-ce.x);c=mix(c,a*.6,smoothstep(-.19,-.24,l.z));float e=length(vec2(l.z-.105,l.y-.018));c=mix(c,vec3(.95),smoothstep(.0165,.0150,e));c=mix(c,vec3(.01),smoothstep(.0095,.0080,e));oC=vec4(fogged(paint(c,n,p,1.,.05,.5),p),1.);vec3 v_=normalize(mat3(viewMatrix)*n);oN=vec4(v_.xy,.64,.8);}`,'fish',{inst:F,ink:true});}
 // fence on the far side of the road
 {const P=[],N=[],K_=[],I=[];const bx=(c,X,Y,Z,s)=>{for(const [n,u,v]of[[X,Y,Z],[X.map(a=>-a),Z,Y],[Y,Z,X],[Y.map(a=>-a),X,Z],[Z,X,Y],[Z.map(a=>-a),Y,X]]){const b=P.length/3;const ln=Math.hypot(...n);for(const [i,j]of[[-1,-1],[1,-1],[1,1],[-1,1]]){P.push(c[0]+n[0]+u[0]*i+v[0]*j,c[1]+n[1]+u[1]*i+v[1]*j,c[2]+n[2]+u[2]*i+v[2]*j);N.push(n[0]/ln,n[1]/ln,n[2]/ln);K_.push(s,0);}I.push(b,b+1,b+2,b,b+2,b+3);}};
  const r=rng(31);let pv=null;for(let x=-19;x<=24;x+=1.9){const z=roadZ(x)-2.25+.1*(r()-.5),y=H(x,z);const tl=(r()-.5)*.10;bx([x,y+.48,z],[.050,0,0],[tl*.5,.56,0],[0,0,.045],r());const now=[x+tl*.6,y,z];if(pv&&r()>.07)for(const h_ of[.42,.82]){const a=[pv[0],pv[1]+h_+(r()-.5)*.05,pv[2]+.055],b=[now[0],now[1]+h_+(r()-.5)*.05,now[2]+.055];const d=[(b[0]-a[0])*.53,(b[1]-a[1])*.53,(b[2]-a[2])*.53];const L=Math.hypot(...d);bx([(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],d,[-d[1]/L*.05,d[0]/L*.05,0],[-d[2]/L*.014,0,d[0]/L*.014],r());}pv=now;}
  add(P,N,K_,I,{},`in vec2 kd;out vec3 p;out vec3 nn;out vec3 l;out vec2 k;void main(){p=position;nn=normal;l=position;k=kd;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,`in vec3 p;in vec3 nn;in vec3 l;in vec2 k;void main(){vec3 n=normalize(nn);float up=step(.25,abs(n.x));float g=fbm(vec2(l.x*3.+l.z*3.,l.y*26.)+k.x*40.,4);vec3 c=mix(vec3(.23,.185,.145),vec3(.42,.36,.29),g);c*=.85+.3*k.x;oC=vec4(fogged(paint(c,n,p,1.,.05,0.),p),1.);vec3 v=normalize(mat3(viewMatrix)*n);oN=vec4(v.xy,.66+k.x*.02,.9);}`,'fence2',{sh:'F'});}
}
const abs_=Math.abs;
