// look sheet: picture = person * 10 + view
import * as T from '../vendor/three.module.js';
import {RUTH,NORA,DAD} from '../lib/cast.js';
import {makePerson} from '../lib/person.js';
import {STAND} from '../lib/acting.js';
import {setLight,LOOK} from '../lib/light.js';
import {U} from '../lib/glsl.js';
export default {ct:12,async build(c){const {sc,q,V,H0}=c;const L=[RUTH,NORA,DAD].map((S,i)=>makePerson(sc,q,S,10+i*22));let k=0;
 return {pose(t){const f=Math.round((t-.004)*60);k=Math.min(L.length-1,Math.floor(f/10));setLight(LOOK.day);L.forEach((p,i)=>{p.show(i===k);const P=STAND(p.S,{lid:.12,smile:i===1?.6:.25});if(f%10===4){P.talk=[.7,.5,.1,.2];P.talk2=[.5,0,0,1];P.eye[0][0]=P.eye[1][0]=.5;}p.set(P,new T.Matrix4().makeTranslation(0,H0,0));if(!P.toy)p.bones[37].copy(p.bones[4]);});U.uWind.value.set(.9,.4,.3,0);},
  cam(t){const f=Math.round((t-.004)*60)%10,S=L[k].S,h=S.J.hea[1]+.17*S.head.k,m=h*.52,d=h*3.3;const E=[[0,1],[.62,.78],[1,0],[-.55,-.84],[.35,.94],[.2,1]][f]||[0,1];const face=f===4||f===5;const y=face?S.J.hea[1]:m;const D=face?S.head.k*(f===4?1.15:1.0):d;return {e:V(E[0]*D,H0+y+(face?.02:h*.08),E[1]*D),t:V(0,H0+y,0),fov:face?26:22,ap:face?1:0,foc:D-.1};},
  points:()=>[],shadow:()=>({N:[V(0,H0+.9,0),1.6],F:[V(0,8,-30),75]})};}};
