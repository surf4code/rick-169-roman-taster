// YOU sitting on the ground: the base of every pose in which he sits. yaw = where he looks, hands by goal
import {K,ss,lerp,clamp} from './m.js';
import {nz,mix,rotY,blinks} from './acting.js';
export function sitBoy(t,o,q){const Y=q.yaw,P={};const br=Math.sin(t*2.1)*.5+.5;const f=(x,z,y=0)=>{const [a,b]=rotY(Y,x,z);return [a,o.plate(a,b)+y,b];};const v3=(x,y,z)=>{const [a,b]=rotY(Y,x,z);return [a,y,b];};
 P.pel=[0,(q.h??.152)+.004*br,0,-.16,Y,0];P.spi=[.16+(q.lean??.08)+.02*br,q.twist||0,.02*nz(t,.5,5)+(q.tilt||0)];
 const L=f(.118,.43,.014+(q.heel||0)),R=f(-.112,.40,.014+(q.heelR||0));P.fL=[...L,-.30+(q.heel||0)*3,Y+.26,0];P.fR=[...R,-.24+(q.heelR||0)*3,Y-.24,0];
 P.head=[(q.hx??-.05)+.012*nz(t,.8,6),Y+(q.hy||0)+.015*nz(t,.6,7),(q.hz||0)];
 const arm=s=>{const k=clamp(q.out??0);const kn=v3(s*.120,.345,.205);const [fx,fz]=rotY(Y,s*-.10,1),[bx,bz]=rotY(Y,s*.12,.55);const a={g:kn,gk:1-k,pg:[1,-.35,-.3],hxg:[fx*s,-.52,fz],backg:[bx*s,1,bz],curl:[.28,.26,.28,.34,.18],spread:.45,up:.004*br};
  const w=q.w||[.045,-.13,.295];a.w=[w[0]+.004*nz(t,1.8,40+s),w[1]+.004*nz(t,1.5,42+s),w[2]];a.p=[.7,-1,-.25];a.hx=q.hxv||[-.05,-.08,1];a.back=q.bk||[.25,-1,.10];a.curl=mix(a.curl,q.curl||[.10,.12,.16,.24,.02],k);a.spread=lerp(a.spread,.8,k);return a;};
 P.aL=arm(1);P.aR=arm(-1);const b=q.bl??blinks(t,3);const lid=Math.max(q.lid??.08,b);P.eye=[[q.gx||0,q.gy||0,lid,q.ir??.9],[q.gx||0,q.gy||0,lid,q.ir??.9]];P.brow=[[q.by||0,q.bt||0,.02,0],[q.by||0,q.bt||0,.02,0]];P.mouth=[.13,0,-.2,.3,0];P.talk=q.talk||[0,.4,0,0];P.talk2=[q.smile??0,0,0,1];P.face=[.8,q.big??1,0,0];P.sweat=[0,0,0];P.fly=[9,9,9];P.flyA=0;P.sit=0;return P;}
