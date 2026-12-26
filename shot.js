// One shot = a place, people, light and a camera as functions of the time. This file does what all shots have in common.
import * as T from './vendor/three.module.js';
import {U} from './lib/glsl.js';
import {S as SKY,makeSky,bakeMoon} from './lib/sky.js';
import {makeTerrain,H} from './lib/terrain.js';
import {makeGrass,G} from './lib/grass.js';
import {setLight} from './lib/light.js';
import {n2,clamp} from './lib/m.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);
export async function runShot(g,{w,h,q,P},name){const D=(await import('./shots/'+name+'.js')).default;const sc=new T.Scene(),cam=new T.PerspectiveCamera(40,w/h,.03,6000);const H0=H(0,0);
 U.uRes.value.set(w,h);U.uImp.value.set(9999,9999,-1,-1);{const t=new T.DataTexture(new Float32Array([-1,1,0,0]),1,1,T.RGBAFormat,T.FloatType);t.needsUpdate=true;U.uShardId.value=t;const s=new T.DataTexture(new Float32Array(8),1,2,T.RGBAFormat,T.FloatType);s.needsUpdate=true;U.uShard.value=s;}
 bakeMoon(g,q<1?128:2048);makeSky(sc);makeTerrain(sc,q);const c={sc,cam,g,q,P,H0,H,V,w,h};c.grass=D.grass===false?null:makeGrass(sc,q);const S=await D.build(c);
 const W={info:'',sc,cam,g,H0};
 const setCam=t=>{const c=S.cam(t);cam.position.copy(c.e);cam.fov=c.fov;cam.up.set(0,1,0);cam.lookAt(c.t);if(c.roll)cam.rotateZ(c.roll);if(c.shake){const a=c.shake,z=(s,f)=>(n2(t*f,s*3.3,s)-.5)*2;cam.rotateX(a*z(1,17));cam.rotateY(a*z(2,15));cam.rotateZ(a*1.2*z(3,13));}cam.updateMatrixWorld();cam.updateProjectionMatrix();if(c.foc!=null&&c.foc.isVector3)c.fd=Math.max(.15,c.foc.clone().sub(cam.position).dot(cam.getWorldDirection(V(0,0,0)))-(c.fo||0));else c.fd=c.foc??c.e.distanceTo(c.t);return c;};
 const pose=t=>{U.uT.value=t+(D.t0||0);G.uWave.value.set(0,60,1.95,1);U.uStar4.value.set(0,0,0,0);U.uFoot.value.forEach(v=>v.set(0,9,0,1));U.uStarC.value.set(1.5,.74,.20);SKY.uCT.value=(D.ct||12)+t*.05;S.pose(t);};
 const count=(t,n)=>{if(n<6)return n;const s=.55/60,pr=[];for(const u of[0,1]){pose(t+s*u);setCam(t+s*u);cam.matrixWorldInverse.copy(cam.matrixWorld).invert();const d=cam.getWorldDirection(V(0,0,0));pr.push([cam.position.clone().addScaledVector(d,30),...S.points(t+s*u)].map(v=>v.clone().project(cam)));}let m=0;for(let i=0;i<pr[0].length;i++){const a=pr[0][i],b=pr[1][i];if(Math.abs(a.x)<1.2&&Math.abs(a.y)<1.2&&a.z<1)m=Math.max(m,Math.hypot((a.x-b.x)*w/2,(a.y-b.y)*h/2)*1080/h);}return Math.max(n,Math.min(D.maxN||16,Math.ceil(m/2.4)));};
 W.frame=async(f,n)=>{const t=f/60,shut=.55/60;pose(t+shut/2);let c=setCam(t+shut/2);U.uCam.value.copy(cam.position);U.uPx.value=0;const inst=W.gr?W.gr.update(cam,H,[0,.2,4.2]):0;S.cull&&S.cull(cam);const sh=S.shadow(t);const kd=U.uKeyDir.value;g.shadow(sc,'N',kd,sh.N[0],sh.N[1],sh.N[2]||24,0);g.shadow(sc,'F',kd,sh.F[0],sh.F[1],sh.F[2]||200,0);
  n=count(t,n);pose(t+shut/2);setCam(t+shut/2);U.uCam.value.copy(cam.position);U.uPx.value=2*Math.tan(cam.fov*Math.PI/360)/h;
  for(let i=0;i<n;i++){const tt=t+shut*(i+.5)/n;pose(tt);c=setCam(tt);const ap=(c.ap||0)/1000,pxl=h/(2*Math.tan(cam.fov*Math.PI/360));const j=(i*5+2)%n,r=Math.sqrt((j+.5)/n),a=j*2.39996+.6,ox=Math.cos(a)*r*ap,oy=Math.sin(a)*r*ap,e=cam.projectionMatrix.elements,fd=c.fd;
   cam.translateX(ox);cam.translateY(oy);cam.updateMatrixWorld();cam.matrixWorldInverse.copy(cam.matrixWorld).invert();e[8]=-e[0]*ox/fd+(((i*.618034+.5)%1)-.5)*2/w;e[9]=-e[5]*oy/fd+((((i+.5)/n))-.5)*2/h;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();U.uCam.value.copy(cam.position);SKY.uInvV.value.copy(cam.matrixWorld);SKY.uTan.value.set(1/e[0],1/e[5]);
   g.sub(sc,cam,i,n,{fd,apPx:ap*pxl,max:h*.05,maxPx:h*.02*(ap>0?1:0)},1.25*h/1080);}
  g.finish({th:1.25,spread:.86,bloom:.085,ray:0,sp:new T.Vector2(0,0),rayCol:V(1,1,1),ex:1.0,sa:1.12,co:.37,vig:.36,seed:f%997,lift:[.012,.010,.016],gain:[1,1,1],...(S.grade?S.grade(t):{})});W.info='n '+n+' blades '+inst+' tris '+g.r.info.render.triangles;g.r.info.reset();};
 W.gr=c.grass;return W;}
