// test: an old lady walks with her frame over the stones to the boy who sits
import * as T from '../vendor/three.module.js';
import {RUTH} from '../lib/cast.js';
import {makePerson} from '../lib/person.js';
import {addWalker,WG} from '../lib/things.js';
import {makeActor} from '../act.js';
import {makeTown} from '../lib/town.js';
import {gait,feet,nz,blinks,FACE,HANG,mix} from '../lib/acting.js';
import {sitBoy} from '../lib/boy.js';
import {setLight,LOOK} from '../lib/light.js';
import {U} from '../lib/glsl.js';
import {K,ss,lerp,clamp,spline} from '../lib/m.js';
const Z0=-3.05,ST=.255;// she walks along her own +z, starts Z0 away from the boy
const T0=[.30,2.02,3.74,5.46];const F=[];const FZ=[[0,0]];let fz=0;T0.forEach((a,i)=>{const n=i<3?ST:ST*.55;F.push({s:-1,a:a+.52,b:a+.96,x:-.092,z:(i+1)*ST*(i<3?1:.85)+.02,h:.030},{s:1,a:a+1.08,b:a+1.52,x:.092,z:(i+1)*ST*(i<3?1:.85),h:.030});FZ.push([a,fz],[a+.42,fz+n,'s']);fz+=n;});
const G=gait(F,{L:[.092,0,.10],R:[-.092,.03,-.10]},{h:.03,heel:.30,toe:.16,win:.34,lead:.06});
export function ruthPose(S,t,gy){const g=G(t),J=S.J;const P={};const [fl,fr]=feet(g,.072,()=>0);P.fL=fl;P.fR=fr;const zf=.36+K(FZ,t);let lift=0;for(const a of T0){const u=(t-a)/.42;if(u>0&&u<1)lift=Math.max(lift,Math.sin(Math.PI*u));}
 const sway=(g.c[0])*.75,push=ss(0,1,g.L.air)+ss(0,1,g.R.air);P.pel=[sway,J.pel[1]-.030-.012*push+.004*nz(t,.7,1),g.c[1]-.055,.12,.05*(g.R.air-g.L.air),-.045*(g.R.air-g.L.air)];P.spi=[.40+.03*push-.03*lift,-.05*(g.R.air-g.L.air),.05*(g.R.air-g.L.air)];
 const stop=ss(6.9,7.4,t);P.head=[.10-.04*push+.22*stop+.02*nz(t,.9,2),.03*nz(t,.5,3)+.10*stop,.03*nz(t,.6,4)+.10*ss(7.5,7.9,t)];
 // the frame: up a little, forward, down again
 const pit=-.10*lift;P.prop=()=>new T.Matrix4().makeTranslation(sway*.3,.028*lift,zf).multiply(new T.Matrix4().makeRotationX(pit));
 const ring=K([[7.0,0],[7.12,1,'out'],[7.24,0],[7.36,1,'out'],[7.5,0]],t);const arm=s=>({g:[s*WG.gx+sway*.3,WG.gy+.030+.028*lift,zf+WG.gz-.028],gk:1,pg:[1,-.25,-.8],hxg:[-.10,-.12,1],backg:[.10,1,.10],w:null,curl:[.62,.64,.66,.68,s<0?.35+.5*ring:.55],spread:.1,up:.018});
 P.aL=arm(1);P.aR=arm(-1);const b=Math.max(blinks(t,8,2.6),0);Object.assign(P,FACE({gx:.0,gy:lerp(-.45,-.62,stop),lid:.22,bl:b,by:.02+.03*stop,bt:-.02,smile:lerp(-.05,.35,ss(7.6,8.2,t)),big:1}));return P;}
export default {ct:20,async build(c){const {sc,q,V,H0,cam}=c;const S=RUTH;const ru=makePerson(sc,q,S,30);addWalker(ru);
 const n0=sc.children.length;makeTown(sc,q);const fru=new T.Frustum(),fm=new T.Matrix4();
 const YB=Math.PI*.5;const root=new T.Matrix4().makeRotationY(-YB).setPosition(-Z0,H0,.02);// she comes from +x and walks to -x
 const boy=makeActor(sc,q,{H0,plate:()=>0,TOUCH:1e9,SLAM:1e9,sit:true,wind:.35,act:(t,o)=>sitBoy(t,o,{yaw:YB-.25,out:K([[4.6,0],[5.6,1,'s']],t),hx:-.10,hy:-.12,gx:.12,gy:.30,by:.06,bt:.30,smile:lerp(-.35,-.1,ss(5,7,t)),bl:blinks(t,3,2.9)})});
 const CAM=[[0,[1.95,.30,1.75, 2.72,.42,.0, 34]],[2.4,[1.35,.34,1.95, 2.30,.52,.0, 36]],[5.6,[.55,.72,2.55, 1.25,.78,.0, 36]],[8.6,[.35,.92,2.60, .95,.86,.0, 34]]];
 return {pose(t){setLight(LOOK.warm);U.uWind.value.set(.9,.38,.35,0);const P=ruthPose(S,t);ru.set(P,root);boy.pose(t);},
  cam(t){const k=spline(CAM,t);return {e:V(k[0],k[1]+H0,k[2]),t:V(k[3],k[4]+H0,k[5]),fov:k[6],ap:5,foc:ru.headPos?ru.headPos.clone().setY(H0+k[4]):null,fo:.05};},
  cull(cm){fm.multiplyMatrices(cm.projectionMatrix,cm.matrixWorldInverse);fru.setFromProjectionMatrix(fm);sc.children.forEach(m=>{if(m.userData.sector)m.visible=fru.intersectsSphere(m.userData.sector);});},
  points:()=>[ru.headPos,ru.handL],shadow:()=>({N:[V(1.5,H0+.8,.1),2.5],F:[V(0,8,0),60,220]}),grade:()=>({ex:1.0})};}};
