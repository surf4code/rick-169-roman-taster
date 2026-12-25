// The performance: body, face, scarf and the little shoe as functions of time.
import * as T from './vendor/three.module.js';
import {U,mat,depthMat} from './lib/glsl.js';
import {makeHero,J,B,HR} from './lib/hero.js';
import {K,ss,lerp,clamp,n2,rng} from './lib/m.js';
const V=(x,y,z)=>new T.Vector3(x,y,z);const nz=(t,f,s)=>n2(t*f,s*7.7,s)*2-1;
export function perform(t,o){const {TOUCH,SLAM}=o;const T0=TOUCH,S0=SLAM,F=SLAM+.02;
 const wob=K([[0,.55],[4,.6],[8,.9],[10.6,1.5],[11.6,2.2],[12.6,1.4],[T0,.12],[S0,.05]],t);const after=ss(T0-.35,T0+.05,t);const br=Math.sin(t*2.1)*.5+.5;const jolt=t>S0?Math.exp(-(t-S0)*7)*Math.sin((t-S0)*30):0;const press=t>S0?(1-Math.exp(-(t-S0)*26))*Math.exp(-(t-S0)*2.3):0;
 const sw=nz(t,.55,1)*wob,sw2=nz(t,.8,2)*wob,tr=nz(t,9,3)*.012*(1+wob);
 // fall: first back, then forward onto the free foot
 const back=K([[10.9,0],[11.75,1],[12.35,0]],t);const fall=K([[11.95,0],[12.75,.72,'in'],[T0,1,'out'],[30,1]],t);
 const st=[-.074,0,-.03],land=[.066,0,.335];
 const dip=K([[1.25,0],[1.86,1,'s'],[1.98,1],[2.12,-.30,'out'],[2.5,0]],t);const hov=[.084+sw*.010,.158-.088*dip+.018*nz(t,1.3,4)*wob+tr*(.5+1.2*clamp(dip))+.06*back,.165+.02*sw2+.05*back];
 const fy=K([[11.95,1],[12.75,.42,'in'],[12.98,.13,'lin'],[T0,0,'out']],t);
 const gyS=o.plate(st[0],st[2]),gyL=o.plate(land[0],land[2]);
 const fx=lerp(hov[0],land[0],fall),fz=lerp(hov[2],land[2],ss(0,.9,fall)),fyy=lerp(gyL-.017*ss(T0-.02,T0+.45,t),hov[1],fy);
 const pitch=lerp(.10+.05*nz(t,.7,5),-.02,fall)+(fy>0&&fall>.2?-.16*Math.sin(Math.PI*clamp(fall)):0)-.10*ss(12.7,12.95,t)*(1-ss(T0-.02,T0+.35,t));
 const heel=K([[12.2,0],[T0,.32],[S0,.32],[S0+.1,.26]],t); // the back heel comes up a little in the lunge
 const P={};
 P.fL=[fx,fyy,fz,pitch,.10+.06*sw*(1-fall),.03*sw*(1-fall)];P.fR=[st[0],gyS-.013+Math.sin(heel)*.055,st[2]+.01*heel,heel,-.16,0];
 const pz=lerp(-.012-.035*back+sw2*.012,.150,fall),px=lerp(-.048+sw*.016,-.008,fall);const py=.606+.006*br-.004*Math.abs(sw)+lerp(0,-.098,ss(.3,1,fall))-.095*press+.045*jolt+(gyS+gyL)*.35*ss(.5,1,fall);
 const dk=K([[F-.02,0],[F+.10,1,'out3'],[17.0,.85],[18.6,0]],t),fl=K([[28.38,0],[28.44,1,'out'],[29.0,.25],[30,.15]],t);
 P.pel=[px,py-.075*dk+.070*ss(17,18.6,t),pz-.02*dk,lerp(.02,.10,fall)*(1-ss(17,18.6,t))-.10*back,.05*sw+.03,-.05*sw+lerp(.035,0,fall)];
 P.spi=[lerp(.08-.24*back+.05*sw2,.15*(1-ss(17,18.6,t)),fall)+.26*press+.34*dk-.07*jolt+.02*br-.05*fl,.10*sw2*(1-fall)-.16*ss(26.2,27.2,t),.13*sw*(1-fall*.95)];
 // head
 const hx=K([[0,.46],[5.3,.42],[5.75,.06],[6.9,.02],[7.6,-.03],[10.4,.02],[11.3,.05],[11.6,-.20],[12.4,.34],[T0,.26],[S0,.24],[S0+.10,.62,'out'],[17.0,.55],[18.6,.02],[27.45,.0],[27.62,.36],[27.80,.34],[28.05,.25],[28.36,.25],[28.44,-.06,'out'],[30,-.02]],t);
 const hy=K([[0,.08],[5.3,.05],[5.75,.02],[6.05,.02],[6.3,.16],[6.6,-.04],[7.0,.0],[T0,0],[26.4,-.28],[27.2,-.44],[27.62,-.34],[28.05,-.56],[28.36,-.56],[28.44,-.44,'out'],[29.2,-.48],[30,-.52]],t);
 P.head=[hx+.02*nz(t,.9,6),hy+.03*nz(t,.7,7)*(1-after),-.05*sw*(1-after)+.03*nz(t,.5,8)+.05*jolt];
 // arms: every pose is a wrist target in the space of the chest, x points away from the body: [wrist, elbow side, fingers, back of the hand, curls, spread, shoulder up]
 const A_={out:[[.375,.03,.06],[0,-1,-.4],[.95,.12,.10],[0,1,-.15],[.10,.06,.12,.16,.0],.8,0],
  bent:[[.245,.215,.08],[.35,-1,-.2],[.35,.92,.08],[-.95,.25,-.25],[.05,.0,.05,.10,.0],1,.01],
  low:[[.315,-.19,.10],[.25,-.35,-1],[.85,-.05,.25],[.1,1,0],[.12,.10,.14,.2,.0],.8,0],
  up:[[.165,.355,.05],[1,0,-.25],[.20,1,.05],[-.55,.1,-.85],[.0,.0,.03,.06,.0],1,.03],
  wide:[[.305,.225,.09],[.3,-1,-.3],[.65,.75,.10],[-.6,.55,-.4],[.0,.0,.0,.03,.0],1,.03],
  scare:[[.055,-.02,.255],[.95,-.75,.05],[.10,.95,.25],[.05,.22,-1],[.10,.06,.10,.16,.1],.9,.03],
  shoo:[[.170,.245,.205],[1,.15,-.25],[-.96,.12,-.05],[.10,.45,.88],[.02,.85,.95,1.0,.7],0,.02],
  duck:[[.118,.270,.055],[1,-.15,.35],[-.30,.95,.05],[1,.25,.05],[.20,.16,.18,.22,.1],.55,.055],
  peng:[[.090,-.380,.03],[.35,0,-1],[.93,-.08,.30],[.05,1,.05],[.0,.0,.0,.0,.0],.75,.018],
  one:[[.060,-.105,.360],[.7,-1,-.05],[.0,-.24,.97],[-.05,1,.24],[-.12,1.0,1.05,1.0,.72],.0,.015]};
 A_.one0=A_.one.map((v,i)=>i===4?[.62,1.0,1.05,1.0,.75]:v);const flat=n=>{const q=A_[n];return [...q[0],...q[1],...q[2],...q[3],...q[4],q[5],q[6]];};
 const kL=[[3.0,'out'],[4.05,'bent','back'],[4.8,'out','s'],[5.55,'low','s'],[5.85,'wide','out3'],[6.55,'scare','s'],[7.75,'scare'],[8.15,'out','back'],[8.75,'bent','s'],[9.15,'out','s'],[9.42,'up','back'],[9.95,'low','s'],[10.45,'bent','s'],[10.8,'out','s'],[12.45,'wide'],[T0,'wide'],[F,'wide'],[F+.11,'duck','out3'],[17.2,'duck'],[18.6,'peng'],[60,'peng']];
 const kR=[[3.0,'low'],[3.9,'out','s'],[4.6,'low','s'],[5.25,'bent','back'],[5.85,'wide','out3'],[6.62,'scare','s'],[7.35,'scare'],[7.85,'shoo','s'],[8.35,'shoo'],[8.62,'out','back'],[9.1,'low','s'],[9.42,'low'],[9.9,'up','back'],[10.45,'out','s'],[10.8,'out'],[12.45,'wide'],[T0,'wide'],[F,'wide'],[F+.13,'duck','out3'],[17.2,'duck'],[18.6,'peng'],[27.72,'peng'],[27.96,'one0','s'],[28.04,'one0'],[28.16,'one','out'],[28.38,'one'],[28.47,'peng','out3'],[60,'peng']];
 const wm=K([[10.75,0],[11.1,1],[12.35,1],[12.7,0]],t),ph=t*12.4;
 const arm=s=>{const q=K((s>0?kL:kR).map(k=>[k[0],flat(k[1]),k[2]||'s']),t);const o_=s>0?1:-1;const c=ph+(s>0?0:2.1);
  const w=[q[0]+.018*nz(t,1.9,41+s)*wob*(1-after)+.004*nz(t,8,51+s),q[1]+o_*sw*.05+.030*nz(t,1.5,43+s)*wob*(1-after)+.005*nz(t,9,53+s)*(t>F?1.4:1),q[2]+.020*nz(t,1.2,45+s)*wob*(1-after)];
  const W=[.255+.03*Math.cos(c*2),.06+.27*Math.sin(c),.06+.24*Math.cos(c)];for(let i=0;i<3;i++)w[i]=lerp(w[i],W[i],wm);const hxv=q.slice(6,9).map((v,i)=>lerp(v,[.55,.35+.8*Math.sin(c-.6),.3+.7*Math.cos(c-.6)][i],wm));
  return {w,p:q.slice(3,6).map((v,i)=>lerp(v,[.2,-1,-.4][i],wm)),hx:hxv,back:q.slice(9,12).map((v,i)=>lerp(v,[-.3,.8,-.5][i],wm)),curl:q.slice(12,17).map((v,i)=>v+.05*nz(t,1.7,60+i+s*7)*(i<4?1:0)),spread:q[17],up:q[18]+.010*br*.6-.02*press,pole:[0,-.3,-1]};};
 P.aL=arm(1);P.aR=arm(-1);
 // face
 const bl=x=>{const a=[2.1,4.7,5.62,7.32,9.0,10.3];let m=0;for(const b of a)m=Math.max(m,1-Math.abs(x-b)/.075);return clamp(m)*1.02;};
 const shut=K([[T0-.12,0],[T0+.02,1],[60,1]],t);let lL=K([[0,.30],[5.45,.30],[5.8,.02],[7.4,.02],[7.8,.24],[10.6,.10],[11.4,.0]],t),lR=lL;
 lL=Math.max(lL,bl(t));lR=Math.max(lR,bl(t));const oL=K([[26.62,1],[26.86,.52,'out'],[27.14,.50],[27.26,.02,'out'],[27.6,.22],[28.0,.10],[28.38,.10],[28.44,0,'out']],t),oR=K([[27.12,1],[27.26,.02,'out'],[27.6,.22],[28.0,.10],[28.38,.10],[28.44,0,'out']],t);
 const b2=clamp(1-Math.abs(t-27.92)/.07)+clamp(1-Math.abs(t-29.62)/.07);if(shut>.01){lL=Math.max(lL,shut>.99&&t>26.55?Math.max(oL,b2):shut);lR=Math.max(lR,shut>.99&&t>27.05?Math.max(oR,b2):shut);}
 const gx=K([[0,.05],[5.4,.05],[5.75,0],[6.0,0],[6.2,.80,'out'],[6.55,-.35],[6.95,.0],[7.7,.0],[26.55,-.35],[27.2,-.30],[27.45,.10],[27.62,.10],[27.86,-.55],[28.38,-.60],[28.44,0,'out'],[28.72,0],[28.84,-.85,'out'],[29.08,-.85],[29.20,.90,'out'],[30,.92]],t),gy=K([[0,-.85],[5.4,-.85],[5.75,.06],[6.0,.05],[6.2,.35,'out'],[6.55,.20],[6.95,-.62],[11.3,-.66],[11.7,-.2],[12.3,-.9],[26.55,.1],[27.4,.1],[27.55,-.95],[27.80,-.95],[27.98,-.72],[28.38,-.68],[28.44,.05,'out'],[30,.0]],t);
 const ir=K([[0,.92],[5.7,.92],[5.9,.78],[7.6,.8],[11.3,.75],[11.7,.52],[26.7,.86],[27.26,.86],[27.4,.66],[28.0,.80],[28.38,.80],[28.44,.52,'out'],[30,.62]],t);
 const jt=.02*nz(t,14,30);const xe=K([[6.7,0],[6.98,.92,'out'],[11.35,.92],[11.55,0]],t);P.eye=[[gx+jt-xe,gy,lL,ir],[gx+jt+xe,gy,lR,ir]];
 const sq=K([[T0-.1,0],[T0+.02,1],[26.5,1],[26.8,.9],[27.2,0]],t);const wr=K([[0,.9],[5.6,.9],[5.85,1.0],[11.3,.9],[11.7,.55],[13,.7],[26.4,.6],[27.3,.45],[27.7,.8],[28.38,.6],[28.46,1.0],[30,1.0]],t);
 const by=K([[0,.03],[5.6,.03],[5.85,.11],[7.4,.10],[7.8,.03],[11.4,.05],[11.7,.16],[T0-.1,.14],[T0+.02,-.075],[26.5,-.07],[26.8,-.03],[27.26,.13],[27.6,.05],[28.0,.10],[28.38,.10],[28.45,.17,'out'],[30,.12]],t);
 P.brow=[[by+(t>26.6&&t<27.26?.10:0)*ss(26.6,26.8,t),lerp(wr*.34,-.30,sq),.02,-.02*sq],[by,lerp(wr*.34,-.30,sq),.02,-.02*sq]];
 // mouth: width, open, curve, wobble
 const m=K([[0,[.12,0,-.35,.6,0]],[5.6,[.13,0,-.35,.6,0]],[5.85,[.075,.050,0,0,0]],[6.5,[.075,.045,0,0,0]],[6.95,[.075,.055,0,0,0]],[7.4,[.16,0,-.35,1.0,0]],[7.8,[.15,0,-.4,1.0,0]],[11.2,[.14,0,-.4,.9,0]],[11.6,[.12,.14,-.1,0,0]],[12.4,[.17,.21,-.1,0,0]],[T0-.05,[.17,.20,-.1,0,0]],[T0+.04,[.24,.075,-.15,.25,1]],[26.6,[.23,.070,-.18,.25,1]],[27.2,[.19,.06,-.2,.2,1]],[27.4,[.075,.055,0,0,0]],[27.9,[.075,.045,0,0,0]],[28.10,[.10,0,.10,0,0]],[28.38,[.10,0,.12,0,0]],[28.45,[.22,.06,-.25,.2,1]],[28.72,[.20,.05,-.25,.2,1]],[28.95,[.13,0,-.45,.9,0]],[30,[.15,0,-.5,1.0,0]]],t);P.mouth=m;
 P.face=[.75,K([[11.3,1],[11.7,1.10],[T0,1],[27.2,1],[27.35,1.10],[28.0,1.02],[28.38,1.02],[28.46,1.16,'back'],[30,1.10]],t),sq,0];
 P.sweat=[K([[0,.62],[30,.62]],t),K([[4.6,.62],[7.9,-.05,'in']],t),t>4.7&&t<7.9?ss(4.7,5.1,t):0];if(t>28.4)P.sweat=[-.62,K([[28.45,.52],[30,.10,'in']],t),ss(28.45,28.7,t)];
 // the firefly: comes in from the side, circles once, sits down on the nose, leaves when he falls (head space, in head radii)
 const fy_=[[5.7,[2.6,1.1,1.6]],[6.15,[1.25,.55,1.35],'lin'],[6.5,[-.35,.62,1.35]],[6.75,[-.30,.10,1.45]],[6.98,[.0,-.17,1.045],'out'],[11.45,[.0,-.17,1.045]],[11.9,[.9,1.3,1.6],'in'],[12.5,[2.2,3.2,1.2],'lin']];P.fly=K(fy_,t);P.flyA=ss(5.75,5.95,t)*(1-ss(12.2,12.5,t));P.sit=ss(6.95,7.0,t)*(1-ss(11.4,11.5,t));
 if(t>39){ // quiet standing, for the size sheet
  P.pel=[0,.618,0,0,0,0];P.spi=[.03,0,0];P.head=[.02,0,0];P.fL=[.082,0,0,0,.18,0];P.fR=[-.082,0,0,0,-.18,0];const A=s=>({d1:[.20*s,-1,.02],d2:[.10*s,-1,.20],hx:[.03*s,-1,.10],back:[1*s,0,.15],curl:[.22,.26,.30,.34,.2],spread:.1,up:0,fw:0,pole:[0,0,-1]});P.aL=A(1);P.aR=A(-1);P.eye=[[0,0,.12,.9],[0,0,.12,.9]];P.brow=[[.0,-.10,.02,0],[.0,-.10,.02,0]];P.mouth=[.12,0,.15,0,0];P.sweat=[0,0,0];P.face=[.75,1,0,0];P.flyA=0;}
 return P;}
export function makeActor(sc,q,o){const rig=makeHero(sc,q,o);const H0=o.H0;const act_=o.act||perform;
 // ---- the small knitted shoe on a string ----
 {const M=rig.skin(rig.bootie(),()=>[[B.toy,1]]);rig.addPart('toy',M,16,`void main(){vec3 f=r;float row=floor(f.y*520.);vec3 c=mix(vec3(.93,.80,.46),vec3(.98,.93,.80),step(.012,f.y));float k=abs(fract(f.x*300.+f.z*300.+.5*mod(row,2.))-.5);c*=.78+.38*smoothstep(.0,.4,k);if(length(f-vec3(0.,.003,.016))<.0088)c=vec3(.78,.16,.20);fin(paint(c,normalize(nn),p,.95,.06,0.),1.);}`,{ink:1.5,back:.003});}
 const strU={uA:{value:V(0,0,0)},uB:{value:V(0,1,0)}};const strG=new T.BufferGeometry();{const p=[],i=[];for(let k=0;k<=8;k++)for(const s of[-1,1])p.push(s,k/8,0);for(let k=0;k<8;k++){const a=k*2;i.push(a,a+1,a+2,a+1,a+3,a+2);}strG.setAttribute('position',new T.Float32BufferAttribute(p,3));strG.setIndex(i);}
 const str=new T.Mesh(strG,mat({name:'string',side:T.DoubleSide,uniforms:strU,vs:`uniform vec3 uA,uB;out vec3 p;out float x;void main(){vec3 a=mix(uA,uB,position.y);vec3 v=normalize(uCam-a);vec3 s=normalize(cross(uB-uA,v));p=a+s*position.x*.0023;x=position.x;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fs:`in vec3 p;in float x;void main(){vec3 c=mix(vec3(.78,.16,.20)*(uSkyAmb+uKeyCol*.7),vec3(.012,.009,.03),step(.55,abs(x)));oC=vec4(c,1.);oN=vec4(0.,0.,.37,0.);}`}));str.frustumCulled=false;sc.add(str);
 // ---- the firefly ----
 const flU={uFp:{value:V(0,0,0)},uFa:{value:0},uFn:{value:V(0,0,1)}};{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);const m=new T.Mesh(g,mat({name:'fly',transparent:true,uniforms:flU,vs:`uniform vec3 uFp;uniform float uFa;out vec2 q;void main(){vec3 v=normalize(uCam-uFp);vec3 s=normalize(cross(vec3(0,1,0),v)),u=cross(v,s);vec3 p=uFp+v*.012+(s*position.x+u*position.y)*max(.075,uPx*length(uFp-uCam)*13.);q=position.xy;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(uFa<.01)gl_Position=vec4(2.,2.,2.,1.);}`,fs:`uniform float uFa;in vec2 q;void main(){vec2 b=q*6.2;float w=sin(uT*70.)*.35;float wing=min(length((b-vec2(.62,.62+w*.4))*vec2(1.,1.5)),length((b-vec2(-.62,.62+w*.4))*vec2(1.,1.5)))-.55;float body=length((b-vec2(0.,.10))*vec2(1.15,.85))-.52;float lamp=length((b+vec2(0.,.62))*vec2(1.,.95))-.50;float r=length(q+vec2(0.,.06));float pu=.78+.22*sin(uT*5.);vec3 c=vec3(1.5,1.15,.30)*pu;float g=exp(-r*7.)*.75+exp(-r*2.8)*.22*smoothstep(1.,.4,r);float a=g;vec3 o=c*g;if(wing<0.){o=mix(o,vec3(.75,.85,1.)*.55,.55);a=max(a,.55);}if(body<.12){o=body<0.?vec3(.10,.06,.05):vec3(.012,.009,.03);a=1.;}if(lamp<.12){o=lamp<0.?vec3(2.6,2.1,.62)*pu:vec3(.012,.009,.03);a=1.;}oC=vec4(o/max(a,.001),a*uFa);oN=vec4(0.);}`}));m.frustumCulled=false;m.renderOrder=35;sc.add(m);}
 // ---- scarf tails: cloth points held by lengths ----
 const HZ=240,tails=[{len:.80,w:.118,nx:5,ny:26,off:[.072,.998,-.114],dir:[.75,-.3,-.5]},{len:.40,w:.112,nx:5,ny:14,off:[.040,.992,-.124],dir:[.2,-.8,-.5]}];
 const rot=(v,b)=>V(...v).applyMatrix4(b);const bones=rig.bones;
 let simT=null;const tstart=-1.5;const toy={p:null,v:V(0,0,0)};const REC=120;const rec=[];
 const poseAt=t=>{const P=act_(t,o);rig.pose(P);return P;};
 const initSim=()=>{poseAt(tstart);for(const c of tails){c.x=[];c.o=[];const a=rot(c.off,bones[B.che]);for(let j=0;j<c.ny;j++)for(let i=0;i<c.nx;i++){const s=j/(c.ny-1)*c.len;const p=[a.x+c.dir[0]*s,a.y+c.dir[1]*s,a.z+c.dir[2]*s+(i/(c.nx-1)-.5)*c.w];c.x.push(p.slice());c.o.push(p.slice());}}
  const h=rot([.130,.645,.066],bones[B.pel]);toy.p=h.clone().add(V(.02,-.085,0));toy.o=toy.p.clone();toy.h=h;simT=tstart;rec.length=0;};
 const caps=()=>{const c=(b,p)=>V(...p).applyMatrix4(bones[b]);return [[c(B.che,[0,.80,0]),c(B.che,[0,.945,-.004]),.124],[c(B.pel,[0,.60,0]),c(B.spi,[0,.76,0]),.130],[c(B.uL,[J.shX,J.shY,0]),c(B.uL,[J.shX+.132,J.shY-.158,0]),.061],[c(B.uR,[-J.shX,J.shY,0]),c(B.uR,[-J.shX-.132,J.shY-.158,0]),.061],[c(B.hea,J.hea),c(B.hea,J.hea),HR+.012],[c(B.tL,[J.hipX,.58,0]),c(B.tL,[J.hipX,.36,0]),.090],[c(B.tR,[-J.hipX,.58,0]),c(B.tR,[-J.hipX,.36,0]),.090]];};
 const step=(t,dt,n)=>{poseAt(t);const cs=n%4===0||!step.c?(step.c=caps()):step.c;const heavy=t>o.SLAM,fl=t>o.TOUCH&&!heavy;const g=heavy?-98:fl?.9:-9.8;const wk=o.wind!=null?o.wind:K([[0,.95],[11.4,1.25],[12.6,.8],[o.TOUCH,.05],[14.2,.04],[16,.5],[21,.9],[24,.5],[30,.6]],t);
  const wind=(x,y,z)=>{const g0=.55+.9*n2(x*.8-t*1.7,z*.8+t*.3,40);const a=(n2(t*1.1+x,y*2,41)-.5)*1.2;return [wk*(6.2*g0),wk*(1.6*(n2(t*1.7+y,x*2.2-t*3.2,42)-.32)*2.2),wk*(1.2*g0+5.0*a)];};
  for(const c of tails){const {x,nx,ny}=c;const a=rot(c.off,bones[B.che]);const ax=V(0,1,0).transformDirection(bones[B.che]);const sx=c.len/(ny-1),sw=c.w/(nx-1);const drag=1-(heavy?.5:1.1)*dt;
   // wind pushes on the face of the cloth
   for(let j=1;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i,p=x[k],q0=c.o[k];const i0=Math.max(0,i-1),i1=Math.min(nx-1,i+1),j0=j-1,j1=Math.min(ny-1,j+1);const A=x[j*nx+i1],B_=x[j*nx+i0],C=x[j1*nx+i],D=x[j0*nx+i];const ux=A[0]-B_[0],uy=A[1]-B_[1],uz=A[2]-B_[2],vx=C[0]-D[0],vy=C[1]-D[1],vz=C[2]-D[2];let mx=uy*vz-uz*vy,my=uz*vx-ux*vz,mz=ux*vy-uy*vx;const l=Math.hypot(mx,my,mz)||1;mx/=l;my/=l;mz/=l;
     const w=wind(p[0],p[1],p[2]);const vxp=(p[0]-q0[0])/dt,vyp=(p[1]-q0[1])/dt,vzp=(p[2]-q0[2])/dt;const rx=w[0]-vxp,ry=w[1]-vyp,rz=w[2]-vzp;const f=(rx*mx+ry*my+rz*mz);const kk=heavy?1.5:3.4,kt=heavy?.35:.9;const acx=mx*f*kk+rx*kt,acy=my*f*kk+ry*kt+g,acz=mz*f*kk+rz*kt;
     const nxp=p[0]+(p[0]-q0[0])*drag+acx*dt*dt,nyp=p[1]+(p[1]-q0[1])*drag+acy*dt*dt,nzp=p[2]+(p[2]-q0[2])*drag+acz*dt*dt;q0[0]=p[0];q0[1]=p[1];q0[2]=p[2];p[0]=nxp;p[1]=nyp;p[2]=nzp;}
   const it=heavy?14:7;for(let r=0;r<it;r++){for(let i=0;i<nx;i++){const p=x[i];const e=(i/(nx-1)-.5)*c.w*.62;p[0]=a.x+ax.x*e;p[1]=a.y+ax.y*e;p[2]=a.z+ax.z*e;}
    const con=(k,m,L,s)=>{const p=x[k],r_=x[m];const dx=r_[0]-p[0],dy=r_[1]-p[1],dz=r_[2]-p[2];const l=Math.hypot(dx,dy,dz)||1e-6;const f=(l-L)/l*s;const wa=k<nx?0:.5,wb=m<nx?0:.5;const sm=wa+wb;if(!sm)return;const u=f*wa/sm,v=f*wb/sm;p[0]+=dx*u;p[1]+=dy*u;p[2]+=dz*u;r_[0]-=dx*v;r_[1]-=dy*v;r_[2]-=dz*v;};
    for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){const k=j*nx+i;if(j<ny-1)con(k,k+nx,sx,1);if(i<nx-1)con(k,k+1,j===0?sw*.62:sw,.9);if(j<ny-1&&i<nx-1){const L=Math.hypot(sx,sw);con(k,k+nx+1,L,.45);con(k+1,k+nx,L,.45);}if(j<ny-2)con(k,k+2*nx,2*sx,.10);if(i<nx-2)con(k,k+2,2*sw,.35);}
    if(r%3===2||r===it-1)for(let k=nx;k<nx*ny;k++){const p=x[k];for(const [A,B_,R] of cs){const bx=B_.x-A.x,by=B_.y-A.y,bz=B_.z-A.z,l2=bx*bx+by*by+bz*bz;const h=l2>1e-8?clamp(((p[0]-A.x)*bx+(p[1]-A.y)*by+(p[2]-A.z)*bz)/l2):0;const ex=p[0]-A.x-bx*h,ey=p[1]-A.y-by*h,ez=p[2]-A.z-bz*h;const d=Math.hypot(ex,ey,ez);if(d<R&&d>1e-6){const m=R/d;p[0]=A.x+bx*h+ex*m;p[1]=A.y+by*h+ey*m;p[2]=A.z+bz*h+ez*m;}}if(p[1]<.012)p[1]=.012;}}}
  // little shoe
  {const h=rot([.130,.645,.066],bones[B.pel]);const p=toy.p,v=p.clone().sub(toy.o).multiplyScalar(1-(heavy?6:.7)*dt);toy.o.copy(p);const w=wind(p.x,p.y,p.z);const kw=heavy?.05:.35;p.add(v);p.x+=w[0]*kw*dt*dt;p.y+=g*(fl?1.8:1)*dt*dt;p.z+=w[2]*kw*dt*dt;const c0=V(...J.pel).applyMatrix4(bones[B.pel]);for(let r=0;r<4;r++){const d=p.clone().sub(h);const L=.080;if(d.length()>L)p.copy(h).add(d.setLength(L));const e=V(p.x-c0.x,0,p.z-c0.z);const m=e.length();if(m<.166)p.add(e.multiplyScalar((.166-m)/m));}toy.h=h;}};
 const snap=()=>{rec.push({t:simT,c:tails.map(c=>Float32Array.from(c.x.flat())),p:toy.p.toArray(),h:toy.h.toArray()});};
 const simTo=t=>{if(simT===null){initSim();snap();}let n=Math.round((simT-tstart)*HZ);while(rec[rec.length-1].t<t+1e-6){for(let k=0;k<HZ/REC;k++){simT=tstart+(++n)/HZ;step(simT,1/HZ,n);}snap();}};
 // smooth slab from the cloth points
 const FU=3,FV=3;for(const c of tails){const nu=(c.nx-1)*FU+1,nv=(c.ny-1)*FV+1;c.nu=nu;c.nv=nv;const n=nu*nv;const g=new T.BufferGeometry();c.pos=new Float32Array(n*2*3);c.nor=new Float32Array(n*2*3);const uv=new Float32Array(n*2*3),ix=[];for(let s=0;s<2;s++)for(let j=0;j<nv;j++)for(let i=0;i<nu;i++)uv.set([i/(nu-1),j/(nv-1),s],(s*n+j*nu+i)*3);
   for(let j=0;j<nv-1;j++)for(let i=0;i<nu-1;i++){const a=j*nu+i;ix.push(a,a+nu,a+1,a+1,a+nu,a+nu+1);const b=n+a;ix.push(b,b+1,b+nu,b+1,b+nu+1,b+nu);}const side=(a,b)=>{ix.push(a,b,a+n,b,b+n,a+n);};for(let j=0;j<nv-1;j++){side(j*nu,(j+1)*nu);side((j+1)*nu+nu-1,j*nu+nu-1);}for(let i=0;i<nu-1;i++){side((nv-1)*nu+i,(nv-1)*nu+i+1);side(i+1,i);}
   g.setAttribute('position',new T.BufferAttribute(c.pos,3).setUsage(T.DynamicDrawUsage));g.setAttribute('normal',new T.BufferAttribute(c.nor,3).setUsage(T.DynamicDrawUsage));g.setAttribute('uvs',new T.BufferAttribute(uv,3));g.setIndex(ix);c.g=g;
   const vs=`in vec3 uvs;out vec3 p;out vec3 nn;out vec3 r;void main(){p=position;nn=normal;r=uvs;
    #ifdef HULL
    float D=length(p-uCam);float e=max(abs(uvs.x-.5)*2.-.8,0.)*5.;p+=normal*clamp(2.2*uPx*D*uRes.y/1080.,.0004,.006);
    #endif
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    #ifdef HULL
    vec4 b=projectionMatrix*viewMatrix*vec4(p+normalize(p-uCam)*.006,1.);gl_Position.z=b.z/b.w*gl_Position.w;
    #endif
    }`;const cut=`if(r.y>.925&&fract(r.x*11.)<.30+.25*smoothstep(.95,1.,r.y))discard;`;const id='.'+(38+tails.indexOf(c));
   const m=new T.Mesh(g,mat({name:'scarf',side:T.DoubleSide,defines:{HERO:1,FILLK:'1.',RIMK:'.4'},uniforms:{uTail:{value:0}},vs,fs:`in vec3 p;in vec3 nn;in vec3 r;${rig.SC}void main(){${cut}float L=${c.len.toFixed(2)};float y=r.y*L;float e=(1.-r.y)*L;float st=step(abs(e-.115),.016)+step(abs(e-.165),.007)+step(abs(e-.065),.007);vec3 c=knit(vec2(r.x*.118,y),clamp(st,0.,1.));c*=mix(1.,.72,smoothstep(.40,.5,abs(r.x-.5)));vec3 n=normalize(nn);if(dot(n,uCam-p)<0.)n=-n;vec3 o=paint(c,n,p,.95,.06,0.);vec3 v=normalize(uCam-p);o+=c*uKeyCol*pow(sat(dot(-v,uKeyDir)*.6+.42),2.5)*.55*shadowAt(p,1.);oC=vec4(fogged(o,p),1.);vec3 q=normalize(mat3(viewMatrix)*n);oN=vec4(q.xy,${id},.9);}`}));m.frustumCulled=false;m.userData.depth=depthMat({vs,dfs:`in vec3 r;void main(){${cut}oC=vec4(1.);}`});sc.add(m);
   const h=new T.Mesh(g,mat({name:'scarf_ink',side:T.BackSide,defines:{HULL:1},vs,fs:`in vec3 p;in vec3 nn;in vec3 r;void main(){${cut}oC=vec4(fogged(vec3(.012,.009,.030)+uRim*.004,p),1.);oN=vec4(0.,0.,${id},0.);}`}));h.frustumCulled=false;sc.add(h);}
 const cr=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
 const drawCloth=(c,X)=>{const {nx,ny,nu,nv,pos,nor}=c;const n=nu*nv;const tmp=c.tmp||(c.tmp=new Float32Array(n*3));const G=(i,j,k)=>{i=clamp(i,0,nx-1);j=clamp(j,0,ny-1);return X[(j*nx+i)*3+k];};const row=new Float32Array(4);
  for(let j=0;j<nv;j++){const fj=j/FV,j0=Math.min(Math.floor(fj),ny-2),tj=fj-j0;for(let i=0;i<nu;i++){const fi=i/FU,i0=Math.min(Math.floor(fi),nx-2),ti=fi-i0;for(let k=0;k<3;k++){for(let r=0;r<4;r++)row[r]=cr(G(i0-1,j0-1+r,k),G(i0,j0-1+r,k),G(i0+1,j0-1+r,k),G(i0+2,j0-1+r,k),ti);tmp[(j*nu+i)*3+k]=cr(row[0],row[1],row[2],row[3],tj);}}}
  const th=.0045;for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const a=(j*nu+Math.min(i+1,nu-1))*3,b=(j*nu+Math.max(i-1,0))*3,d=(Math.min(j+1,nv-1)*nu+i)*3,e=(Math.max(j-1,0)*nu+i)*3;const ux=tmp[a]-tmp[b],uy=tmp[a+1]-tmp[b+1],uz=tmp[a+2]-tmp[b+2],vx=tmp[d]-tmp[e],vy=tmp[d+1]-tmp[e+1],vz=tmp[d+2]-tmp[e+2];let x=uy*vz-uz*vy,y=uz*vx-ux*vz,z=ux*vy-uy*vx;const l=Math.hypot(x,y,z)||1;x/=l;y/=l;z/=l;const k=(j*nu+i)*3;const ed=i===0?-1:i===nu-1?1:0;const ul=Math.hypot(ux,uy,uz)||1;const m=k+n*3;for(let q=0;q<3;q++){const nn_=q===0?x:q===1?y:z,uu=(q===0?ux:q===1?uy:uz)/ul*ed;pos[k+q]=tmp[k+q]-nn_*th;pos[m+q]=tmp[k+q]+nn_*th;nor[k+q]=-nn_*(ed?.75:1)+uu*.65;nor[m+q]=nn_*(ed?.75:1)+uu*.65;}}
  // the index order above expects the lower side first
  for(let k=1;k<n*2*3;k+=3)pos[k]+=H0;c.g.attributes.position.needsUpdate=true;c.g.attributes.normal.needsUpdate=true;};
 rig.act=(t)=>{simTo(t);const i=clamp((t-tstart)*REC,0,rec.length-1.001),a=rec[Math.floor(i)],b=rec[Math.floor(i)+1]||a,u=i-Math.floor(i);
  const P=poseAt(t);const h=V(...a.h).lerp(V(...b.h),u),p=V(...a.p).lerp(V(...b.p),u);const y=h.clone().sub(p).normalize();const z=V(.35,0,1).addScaledVector(y,-y.dot(V(.35,0,1))).normalize();const x=y.clone().cross(z);rig.bones[B.toy].makeBasis(x,y,z).multiply(new T.Matrix4().makeScale(1.25,1.25,1.25)).setPosition(p.clone().addScaledVector(y,-.012));
  tails.forEach((c,k)=>{const A=a.c[k],B_=b.c[k];const X=c.X||(c.X=new Float32Array(A.length));for(let j=0;j<A.length;j++)X[j]=A[j]+(B_[j]-A[j])*u;drawCloth(c,X);});
  {const e=V(J.hea[0]+P.fly[0]*HR,J.hea[1]+P.fly[1]*HR,J.hea[2]+P.fly[2]*HR).applyMatrix4(rig.bones[B.hea]);const j=(1-P.sit);e.x+=.012*Math.sin(t*9)*j;e.y+=.012*Math.sin(t*11.3)*j;flU.uFp.value.set(e.x,e.y+H0,e.z);flU.uFa.value=P.flyA;const L=rig.FU.uFly.value;L.set(e.x,e.y+H0,e.z,P.flyA);}
  rig.lift(H0);strU.uA.value.copy(h).setY(h.y+H0);strU.uB.value.copy(p).addScaledVector(y,.024).setY(p.y+y.y*.024+H0);
  const F=rig.FU;for(let k=0;k<2;k++){F.uEye.value[k].set(...P.eye[k]);F.uBrow.value[k].set(...P.brow[k]);}F.uMouth.value.set(...P.mouth.slice(0,4));F.uMouth2.value.set(0,0,P.mouth[4],0);F.uFace.value.set(...P.face);if(P.talk){F.uTalk.value.set(...P.talk);F.uTalk2.value.set(...P.talk2);}rig.sw.uSw.value.set(P.sweat[0],P.sweat[1],P.sweat[2],0);
  [P.fL,P.fR].forEach((f,k)=>{const s=k?-1:1;const c=Math.cos(f[4]),n=Math.sin(f[4]);const g=o.plate(f[0],f[2]);U.uFoot.value[k].set(f[0]+n*.045,Math.max(0,f[1]-g),f[2]+c*.045,1);U.uFootD.value[k].set(n,c,0,0);});return P;};
 return {rig,pose:rig.act};}
