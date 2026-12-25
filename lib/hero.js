// YOU as a sculpted 3D person: one skeleton, sculpted clothes with folds, real fingers, drawn living face, scarf cloth, a tiny knitted shoe on a string.
import * as T from '../vendor/three.module.js';
import {U,mat,depthMat} from './glsl.js';
import {mesh,smin,smax,sph,ell,box,cone,torus} from './sdf.js';
import {n3,ss,lerp,clamp,K,n2,rng} from './m.js';
const {abs,min,max,hypot,sin,cos,PI}=Math;const V=(x,y,z)=>new T.Vector3(x,y,z);
export const J={pel:[0,.62,0],spi:[0,.70,0],che:[0,.84,0],nec:[0,1.0,0],hea:[0,1.262,.006],hipX:.078,hipY:.605,kneY:.342,ankY:.088,shX:.128,shY:.948,ua:.180,fa:.172};export const HR=.225;
const A0=[.643,-.766,0]; // rest direction of the left arm
const SH=s=>[s*J.shX,J.shY,0],EL=s=>[s*(J.shX+A0[0]*J.ua),J.shY+A0[1]*J.ua,0],WR=s=>[s*(J.shX+A0[0]*(J.ua+J.fa)),J.shY+A0[1]*(J.ua+J.fa),0];
export const B={pel:0,spi:1,che:2,nec:3,hea:4,uL:5,fL:6,hL:7,uR:8,fR:9,hR:10,tL:11,sL:12,bL:13,tR:14,sR:15,bR:16,fgL:17,fgR:25,toy:33};export const NB=34;
// wrinkles: long soft ridges across a limb, strongest where it bends
const ridge=v=>{const a=1-abs(2*v-1);return a*a;};
const wr=(x,y,z,s,a,b)=>ridge(n3(x*a+s*9,y*b+(n3(x*9,y*9,z*9,7)-.5)*2.2,z*a,3));
function sleeve(ax,y,z,ex){ // arm in its own frame: t along, distance
 const dx=ax-J.shX,dy=y-J.shY;const t=dx*A0[0]+dy*A0[1];const u=-dx*A0[1]+dy*A0[0];const L=J.ua+J.fa-.012;const tt=clamp(t/L);let r=lerp(.064,.049,ss(0,.55,tt))+.006*ss(.62,1,tt);r+=.010*Math.exp(-(((t-J.ua)/.05)**2))*(z<0?1:.2);
 let d=hypot(u,z*.98)-r;d=max(d,-(t+.10));if(ex)d-=ex;return [d,t,u];}
const jacket=(x,y,z)=>{const s=x<0?-1:1,ax=abs(x);const yy=clamp((y-.56)/(.985-.56));const rx=lerp(.170,.150,ss(0,.35,yy))+.012*ss(.3,.75,yy)-.105*ss(.80,1.02,yy)**1.4,rz=lerp(.130,.112,ss(0,.35,yy))+.010*ss(.3,.7,yy)-.052*ss(.78,1.02,yy);
 const k=hypot(ax/rx,(z-.004)/rz);let d=(k-1)*min(rx,rz)*(k<1?1:.92);d=smax(d,y-1.0,.03);const hem=.575+.006*sin(Math.atan2(z,x)*3+1);d=smax(d,hem-y,.008);
 let [a,t]=sleeve(ax,y,z,0);const cuffT=J.ua+J.fa-.030;a=smax(a,t-cuffT,.006);
 let r=smin(d,a,.050);if(abs(r)<.03){
  const arm=ss(.02,-.01,a-d);const el=Math.exp(-(((t-J.ua)/.055)**2)),sh=Math.exp(-(((t-.05)/.05)**2)),cu=ss(cuffT-.09,cuffT-.01,t);
  const fa=(.0032+.0100*el*(z>-.01?1:.45)+.0055*sh+.0070*cu)*wr(t*1.,t*1.,z,s,4,31);
  const tw=(.0045+.0085*ss(.70,.60,y)*ss(.56,.60,y)+.0075*ss(.80,.92,y)*ss(.10,.15,ax))*wr(x*1.1,y+ax*.55,z,2,3.2,19);
  r+=lerp(tw,fa,arm)-.004;
  if(z>0&&arm<.4){const pk=box(ax-.088,y-.668,0,.040,.042,1,.008);const pf=box(ax-.088,y-.712,0,.044,.014,1,.006);const cp=box(ax-.072,y-.853,0,.030,.030,1,.006),cf=box(ax-.072,y-.884,0,.033,.011,1,.005);const rs=(v,h)=>h*ss(.0030,-.0030,v);r-=max(rs(pk,.0055),rs(pf,.0105),rs(cp,.0045),rs(cf,.0090))*(1-arm*2.);
   r-=.0055*ss(.0225,.0170,abs(x-.004));}
  // yoke and side seams
  r+=.0022*Math.exp(-(((y-.905+.02*ax)/.0035)**2))*(1-arm);r+=.0018*Math.exp(-((z/.004)**2))*(1-arm)*ss(.12,.14,ax)*ss(.88,.84,y);
 }
 // hollow at the hem and inside the cuffs
 const inn=(hypot(ax/(rx-.013),(z-.004)/(rz-.013))-1)*min(rx,rz);if(y<.66)r=smax(r,-max(inn,y-.645),.004);const [b,tb]=sleeve(ax,y,z,-.011);if(t>cuffT-.05)r=smax(r,-max(b,-(tb-(cuffT-.035))),.003);return r;};
const cuff=(x,y,z)=>{const ax=abs(x);const [a,t]=sleeve(ax,y,z,.0085);const c0=J.ua+J.fa-.062,c1=J.ua+J.fa-.020;let d=smax(a,max(c0-t,t-c1),.007);d+=.0022*sin(n3(ax*20,y*20,z*20,5)*12);const [b]=sleeve(ax,y,z,-.007);return smax(d,-max(b,-(t-(c1-.022))),.003);};
const collar=(x,y,z)=>{const ax=abs(x);const h=clamp((y-.945)/.085);const R=lerp(.070,.092,h)+.012*ss(.5,1,h);const a=Math.atan2(x,z);let d=abs(hypot(x*.96,(z+.006)*1.04)-R)-.0065;const top=1.022-.030*ss(1.0,.25,abs(a))+.006;d=smax(d,y-top,.008);d=smax(d,.935-y,.008);return smax(d,-(abs(a)-.0)*.09+.018,.006);};
const trousers=(x,y,z)=>{const s=x<0?-1:1,ax=abs(x);let p=ell(x,y-.612,z+.004,.128,.085,.104);const c=J.hipX+.004*ss(.6,.2,y);let l=max(hypot(ax-c,z-lerp(.002,-.006,ss(.5,.1,y)))-(lerp(.064,.083,ss(.36,.60,y))+.006*ss(.24,.10,y)-.004*Math.exp(-(((y-.34)/.06)**2))),y-.64);l=smax(l,.196-y,.004);let d=smin(p,l,.028);
 if(abs(d)<.03){const kn=Math.exp(-(((y-J.kneY)/.058)**2)),an=ss(.32,.215,y),cr=Math.exp(-(((y-.555)/.05)**2));d+=(.0030+.0105*kn*(z<.02?1:.55)+.0120*an+.0070*cr)*wr(ax*1.,y+.35*ax*(z>0?1:-1)*(1-an),z,s+4,4.5,lerp(24,34,an))-.0045;
  d-=.0022*ss(.004,.001,abs(z))*ss(.10,.12,ax); // side seam
 }
 if(y<.28)d=smax(d,-max(hypot(ax-c,z+.006)-.057,y-.25),.003);return d;};
const pcuff=(x,y,z)=>{const ax=abs(x),c=J.hipX+.004;const r=.0775+.003*ss(.19,.24,y);let d=abs(hypot(ax-c,(z+.006)*.98)-r+.006)-.0068;d=smax(d,max(.190-y,y-.240),.007);return d+.0025*sin(Math.atan2(z,ax-c)*5+y*40)*.6;};
// boots in foot space: ankle axis x=0, ground y=0, toes +z
const fp=(x,z)=>{const t=clamp((z+.072)/.245);const w=.041+.013*sin(PI*Math.pow(t,1.15))*ss(.1,.6,t)+.004*(1-t);const cz=clamp(z,-.034,.118);const e=hypot(x/w,(z-cz)/.053)-1;return e*w;};
const sole=(x,y,z)=>{const e=fp(x*.94,z)-.0045;const toe=.010*ss(.10,.175,z);let d=smax(e,abs(y-.019-toe)-.019,.006);
 // arch, heel block and lugs
 d=smax(d,-box(x,y-.0,z-.012,.09,.011,.020,.004),.003);if(y<.02){const gz=((z+.5)/.026)%1;const g=max(abs(gz-.5)*.026-.0034,y-.0085-toe);const inner=max(-(e+.010),0);d=smax(d,-max(g,-(inner-.0)+.0),.002);d=smax(d,-max(abs(x)-.0032,y-.0085-toe),.002);}
 d+=.0014*sin(z*420)*ss(.028,.031,y)*0;return d+.0022*Math.exp(-(((y-.029-toe)/.0022)**2));};
const upper=(x,y,z)=>{const toe=.010*ss(.10,.175,z);let d=ell(x,y-.052-toe*.6,z-.112,.0535,.045,.066);d=smin(d,ell(x,y-.060,z+.028,.0485,.058,.050),.03);d=smin(d,cone(x,y,z,[0,.070,.066],[0,.118,.012],.046,.047),.035);d=smin(d,cone(x,y,z,[0,.10,-.010],[0,.185,-.012],.0475,.0525),.022);d=smax(d,.026+toe-y,.006);
 if(abs(d)<.02){const cap=hypot(x*.7,(z-.165)*.9,(y-.03)*.6);d-=.0032*ss(.088,.084,cap);d+=.0016*Math.exp(-(((cap-.0905)/.0018)**2));const hl=ss(-.030,-.036,z-.18*(y-.06));d-=.0028*hl;d+=(.0042*Math.exp(-(((y-.108)/.026)**2))*ss(.10,.0,z))*wr(x*2,y*1.4,z*2,1,7,34);
  d-=.0030*ss(.020,.0165,abs(x))*ss(.030,.045,z)*ss(.115,.095,z)*0;}
 d=smin(d,torus(x,y-.186,z+.012,.0500,.0105),.004);d=smax(d,y-.200,.004);return smax(d,-max(hypot(x,z+.012)-.0415,.15-y),.004);};
const tongue=(x,y,z)=>{const t=clamp((y-.09)/.13);let d=box(x,(z-lerp(.066,.052,t)-.010*ss(.7,1,t)),y-.155,lerp(.02,.027,t),.0065,.066,.006);return d;};
const lace=(()=>{const seg=[];const pt=(s,t)=>[s*lerp(.030,.030,t),lerp(.100,.183,t),lerp(.108,.040,t)+.004];for(let i=0;i<5;i++){const t=i/4.4;seg.push([pt(-1,t),pt(1,t+.03),.0046]);}for(let i=0;i<4;i++){const t=i/4.4;seg.push([pt(-1,t+.02),pt(1,t+.22),.0040],[pt(1,t+.02),pt(-1,t+.22),.0040]);}
 // bow
 const c=[0,.186,.050];const loop=(s)=>{const q=[[0,0,0],[s*.022,.012,.010],[s*.044,.006,.016],[s*.048,-.012,.016],[s*.026,-.012,.014],[0,0,.004]].map(p=>[c[0]+p[0],c[1]+p[1],c[2]+p[2]]);for(let i=1;i<q.length;i++)seg.push([q[i-1],q[i],.0042]);const e=[[0,0,.003],[s*.016,-.020,.020],[s*.026,-.046,.026]].map(p=>[c[0]+p[0],c[1]+p[1],c[2]+p[2]]);seg.push([e[0],e[1],.0038],[e[1],e[2],.0038]);};loop(1);loop(-1);
 return (x,y,z)=>{let d=sph(x-c[0],y-c[1],z-c[2]-.004,.0088);for(const [a,b,r]of seg)d=smin(d,cone(x,y,z,a,b,r,r),.0025);return d;};})();
// hand: fingers along +x, back of the hand +y, thumb +z
export const FJ=[[[.066,.002,.027],[.094,.000,.030]],[[.070,.003,.001],[.100,.001,.001]],[[.064,.001,-.025],[.090,-.001,-.028]],[[.026,-.006,.032],[.050,-.010,.052]]];const FE=[[.116,-.003,.032],[.124,-.002,.001],[.110,-.004,-.030],[.071,-.012,.066]];
const hand=(x,y,z)=>{let d=box(x-.040,y,z,.036,.0185,.036,.0180);d=smin(d,cone(x,y,z,[-.030,0,0],[.02,0,0],.0235,.0245),.02);for(let i=0;i<4;i++){const r=i===3?.0150:.0148;let f=smin(cone(x,y,z,i===3?[.020,-.004,.022]:[.046,0,FJ[i][0][2]*.9],FJ[i][0],r,r),cone(x,y,z,FJ[i][0],FJ[i][1],r,r*.97),.004);f=smin(f,cone(x,y,z,FJ[i][1],FE[i],r*.97,r*.90),.004);d=smin(d,f,i===3?.012:.0065);}return d;};
// scarf round the neck: two thick turns that lie on each other
const wrap=(x,y,z)=>{const a=Math.atan2(x,z);const R=hypot(x*1.0,(z+.002)*1.08);const w1=.985+.014*sin(a+.6)-.012*cos(a),w2=1.022+.012*sin(a*1.+2.4)-.010*cos(a);let d=ell(R-.098,y-w1,0,.036,.030,1);d=smin(d,ell(R-.088,y-w2,0,.033,.028,1),.006);if(abs(d)<.02){d+=.0060*ridge(((a*2.2+y*24+.5*n3(x*14,y*14,z*14,2))%1+1)%1)-.003;d-=.004*n3(x*12,y*12,z*12,8);}
 d=smin(d,ell(x-.055,y-.988,z+.098,.040,.044,.032),.012);return d;};
const bootie=(x,y,z)=>{let d=ell(x,y+.012,z-.014,.0165,.0150,.0270);d=smin(d,cone(x,y,z,[0,-.008,-.012],[0,.018,-.013],.0150,.0155),.010);d=smax(d,-y-.0255,.004);d-=.0009*sin(y*620)*ss(.0,.004,y);d=smin(d,torus(x,y-.020,z+.013,.0145,.0052),.003);d=smax(d,-max(hypot(x,z+.013)-.0098,.004-y),.002);d=smin(d,sph(x,y-.003,z-.016,.0078),.0015);return d;};
const SK=`uniform mat4 uBone[${NB}];in vec4 bi;in vec4 bw;`;
const VS=`${SK}uniform float uInkW;out vec3 p;out vec3 nn;out vec3 r;
void main(){mat4 M=uBone[int(bi.x)]*bw.x+uBone[int(bi.y)]*bw.y+uBone[int(bi.z)]*bw.z+uBone[int(bi.w)]*bw.w;r=position;p=(M*vec4(position,1.)).xyz;nn=normalize(mat3(M)*normal);
 #ifdef HULL
 float D=length(p-uCam);p+=nn*clamp(uInkW*uPx*D*uRes.y/1080.,.0004,.0075);
 #endif
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const INKF=`in vec3 p;in vec3 nn;in vec3 r;uniform float uId;void main(){vec3 c=vec3(.012,.009,.030)+uRim*.004;oC=vec4(fogged(c,p),1.);oN=vec4(0.,0.,uId,0.);}`;
export function makeHero(scene,q=1){const bones=Array.from({length:NB},()=>new T.Matrix4());const UB={uBone:{value:bones}};const parts=[];
 const addPart=(name,M,id,fs,o={})=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(M.p,3));g.setAttribute('normal',new T.BufferAttribute(M.n,3));g.setAttribute('bi',new T.BufferAttribute(M.bi,4));g.setAttribute('bw',new T.BufferAttribute(M.bw,4));g.setIndex(new T.BufferAttribute(M.i,1));
  const un={...UB,uInkW:{value:o.ink??2.3},uId:{value:.2+id*.01},...(o.un||{})};const m=new T.Mesh(g,mat({name,uniforms:un,vs:VS,side:o.side,defines:{HERO:1,FILLK:'1.'},fs:`in vec3 p;in vec3 nn;in vec3 r;uniform float uId;${o.head||''}
   void fin(vec3 o_,float ink){oC=vec4(fogged(o_,p),1.);vec3 q=normalize(mat3(viewMatrix)*nn);oN=vec4(q.xy,uId,ink);}
   ${fs}`}));m.frustumCulled=false;m.userData.depth=depthMat({uniforms:un,vs:VS});scene.add(m);
  if(o.ink!==0){const h=new T.Mesh(g,mat({name:name+'_ink',uniforms:un,defines:{HULL:1},vs:VS,side:T.BackSide,fs:INKF}));h.frustumCulled=false;scene.add(h);parts.push(h);}parts.push(m);return m;};
 const skin=(M,f)=>{const n=M.p.length/3;M.bi=new Float32Array(n*4);M.bw=new Float32Array(n*4);for(let v=0;v<n;v++){const w=f(M.p[v*3],M.p[v*3+1],M.p[v*3+2]);let s=0;for(let k=0;k<4;k++){const e=w[k]||[0,0];M.bi[v*4+k]=e[0];M.bw[v*4+k]=e[1];s+=e[1];}for(let k=0;k<4;k++)M.bw[v*4+k]/=s;}return M;};
 const c=k=>k/Math.max(q,.12)**.7;
 const wJ=(x,y,z)=>{const s=x<0?-1:1,ax=abs(x);const dx=ax-J.shX,dy=y-J.shY;const t=dx*A0[0]+dy*A0[1],u=hypot(-dx*A0[1]+dy*A0[0],z);const arm=ss(-.035,.050,t)*ss(.115,.070,u),fo=ss(J.ua-.036,J.ua+.036,t);const u0=s>0?B.uL:B.uR,f0=s>0?B.fL:B.fR;const a=ss(.60,.70,y),b=ss(.74,.88,y);if(arm>.01)return [[u0,arm*(1-fo)],[f0,arm*fo],[B.che,(1-arm)*b],[B.spi,(1-arm)*(1-b)]];return [[B.pel,1-a],[B.spi,a*(1-b)],[B.che,a*b]];};
 const wT=(x,y,z)=>{const L=ss(-.02,.02,x),hip=ss(.635,.535,y),kn=ss(J.kneY+.040,J.kneY-.040,y);const s=L>.5;const a=s?L:1-L;return [[B.pel,1-hip],[s?B.tL:B.tR,hip*(1-kn)*a],[s?B.sL:B.sR,hip*kn*a],[s?B.tR:B.tL,hip*(1-kn)*(1-a)]];};
 const JK=skin(mesh(jacket,[-.41,.55,-.165],[.41,1.02,.165],c(.0048)),wJ);
 const S1=`vec3 sh(vec3 c,float ao,float gl){return paint(c,normalize(nn),p,ao,.05,gl);} float seam(float d,float along,float fr){return smoothstep(.0011,.0004,abs(d))*step(.35,fract(along*fr));}`;
 addPart('jacket',JK,1,`void main(){vec3 c=vec3(.52,.265,.105);float ax=abs(r.x);
   float t=(ax-${J.shX})*${A0[0]}+(r.y-${J.shY})*${A0[1]};float u=length(vec2(-(ax-${J.shX})*${A0[1]}+(r.y-${J.shY})*${A0[0]},r.z));float arm=smoothstep(-.01,.02,t)*smoothstep(.10,.075,u);
   float wv=sin(r.x*1500.+r.z*900.)*sin(r.y*1500.);c*=1.+.05*wv*smoothstep(1.4,.5,length(p-uCam));c*=.88+.24*fbm3(r*16.,4);c=mix(c,vec3(.66,.38,.17),smoothstep(.62,.78,fbm3(r*vec3(40.,40.,40.),3))*.22);
   // worn lighter edges, stitched seams
   if(r.z>0.&&arm<.5){float d1=min(abs(ax-.088)-.040,9.);vec2 a=vec2(ax-.088,r.y-.668);float pk=max(abs(a.x)-.0355,abs(a.y)-.0375);float pf=max(abs(ax-.088)-.0395,abs(r.y-.712)-.0095);float cp=max(abs(ax-.072)-.0255,abs(r.y-.853)-.0255);float cf=max(abs(ax-.072)-.0285,abs(r.y-.884)-.0065);
     float s=max(max(seam(pk,r.x+r.y,210.),seam(pf,r.x+r.y,210.)),max(seam(cp,r.x+r.y,210.),seam(cf,r.x+r.y,210.)));s=max(s,seam(abs(r.x-.004)-.0145,r.y,210.));c=mix(c,vec3(.92,.72,.42),s*.85);
     float in_=min(min(abs(max(abs(a.x)-.040,abs(a.y)-.042)),abs(max(abs(ax-.088)-.044,abs(r.y-.712)-.014))),min(abs(max(abs(ax-.072)-.030,abs(r.y-.853)-.030)),abs(max(abs(ax-.072)-.033,abs(r.y-.884)-.011))));in_=min(in_,abs(abs(r.x-.004)-.0200));c=mix(c,vec3(.10,.04,.02),smoothstep(.0019,.0007,in_)*.85);}
   if(arm<.5){float y1=r.y-.905+.02*ax;c=mix(c,vec3(.12,.05,.025),smoothstep(.0016,.0006,abs(y1))*.8);c=mix(c,vec3(.92,.72,.42),max(seam(y1-.0055,r.x+r.z,210.),seam(y1+.0055,r.x+r.z,210.))*.8);c=mix(c,vec3(.92,.72,.42),seam(r.y-.592,atan(r.x,r.z)*.15,210.)*.8);}
   float ao=mix(.55,1.,smoothstep(.0,.05,u-.0+step(.5,arm)))*mix(.62,1.,smoothstep(.58,.68,r.y+arm));ao*=mix(1.,.55,smoothstep(.94,.99,r.y)*(1.-arm));
   fin(sh(c,ao,0.),1.);}`,{head:S1});
 addPart('cuff',skin(mesh(cuff,[-.41,.62,-.10],[.41,.86,.10],c(.0040)),(x)=>[[x>0?B.fL:B.fR,1]]),2,`void main(){vec2 q=vec2(atan(r.z,abs(r.x)-.3)*.09,r.y+abs(r.x)*.8);float g=step(.5,fract(q.x*38.))*.5+step(.5,fract(q.y*38.))*.5;vec3 c=mix(vec3(.62,.50,.36),mix(vec3(.42,.075,.055),vec3(.12,.05,.06),step(.8,g)),step(.3,g));fin(sh(c,.9,0.),1.);}`,{head:S1});
 addPart('collar',skin(mesh(collar,[-.13,.92,-.14],[.13,1.05,.13],c(.0036)),()=>[[B.che,1]]),3,`void main(){float a=atan(r.x,r.z);vec3 c=vec3(.150,.062,.034)*(.72+.45*smoothstep(-.3,.5,sin(a*92.)));fin(sh(c,mix(.5,1.,smoothstep(.95,1.02,r.y)),0.),.8);}`,{head:S1});
 addPart('trousers',skin(mesh(trousers,[-.185,.17,-.135],[.185,.71,.135],c(.0046)),wT),4,`void main(){vec3 c=vec3(.050,.070,.165);float wv=sin((r.y*1.+r.x*.6+r.z*.6)*2100.);c*=1.+.10*wv*smoothstep(1.3,.4,length(p-uCam));c*=.80+.40*fbm3(r*13.,4);float kn=exp(-pow((r.y-${J.kneY})/.055,2.))*smoothstep(.0,.05,r.z);c=mix(c,vec3(.135,.175,.31),kn*.55*smoothstep(.3,.7,fbm3(r*30.,3)));c=mix(c,vec3(.13,.17,.30),smoothstep(.55,.75,fbm3(r*vec3(60.,9.,60.),3))*.35);
   float ax=abs(r.x);float sd=r.z-.0;c=mix(c,vec3(.75,.42,.16),step(.10,ax)*max(seam(sd-.006,r.y,190.),seam(sd+.006,r.y,190.))*.7);c=mix(c,vec3(.015,.02,.05),step(.10,ax)*smoothstep(.0022,.0008,abs(sd))*.7);
   float ao=mix(.45,1.,smoothstep(.62,.50,r.y))*mix(1.,.5,smoothstep(.05,.0,ax)*smoothstep(.30,.55,r.y));fin(sh(c,ao,0.),1.);}`,{head:S1});
 addPart('pcuff',skin(mesh(pcuff,[-.185,.175,-.105],[.185,.255,.100],c(.0036)),(x)=>[[x>0?B.sL:B.sR,1]]),5,`void main(){vec3 c=vec3(.16,.21,.36)*(.86+.2*sin((r.y+r.x*.5+r.z*.5)*1600.)*smoothstep(1.2,.4,length(p-uCam)));c=mix(c,vec3(.80,.50,.20),max(seam(r.y-.232,atan(r.z,abs(r.x)-.08)*.08,190.),seam(r.y-.198,atan(r.z,abs(r.x)-.08)*.08,190.))*.8);fin(sh(c,.95,0.),1.);}`,{head:S1});
 // boots, both feet from one sculpture (mirrored)
 const two=(f,lo,hi,cs)=>{const M=mesh(f,lo,hi,c(cs));const n=M.p.length/3;const p=new Float32Array(n*6),nn=new Float32Array(n*6),bi=new Float32Array(n*8),bw=new Float32Array(n*8),ix=new Uint32Array(M.i.length*2);for(let v=0;v<n;v++){const x=M.p[v*3],y=M.p[v*3+1],z=M.p[v*3+2];p.set([x+J.hipX,y,z],v*3);p.set([-x-J.hipX,y,z],(v+n)*3);nn.set([M.n[v*3],M.n[v*3+1],M.n[v*3+2]],v*3);nn.set([-M.n[v*3],M.n[v*3+1],M.n[v*3+2]],(v+n)*3);const w=ss(.125,.185,y)*.75;bi.set([B.bL,B.sL,0,0],v*4);bi.set([B.bR,B.sR,0,0],(v+n)*4);bw.set([1-w,w,0,0],v*4);bw.set([1-w,w,0,0],(v+n)*4);}
  for(let k=0;k<M.i.length;k+=3){ix.set([M.i[k],M.i[k+1],M.i[k+2]],k);ix.set([M.i[k]+n,M.i[k+2]+n,M.i[k+1]+n],k+M.i.length);}return {p,n:nn,bi,bw,i:ix};};
 const FT=`vec3 f=vec3(abs(r.x)-${J.hipX},r.yz);float lf=step(0.,r.x)*min(uStar4.w,1.6);`;
 addPart('boot',two(upper,[-.075,.015,-.095],[.075,.21,.19],.0030),6,`void main(){${FT}vec3 c=vec3(.215,.078,.032);c*=.70+.60*fbm3(f*26.,5);c=mix(c,vec3(.40,.19,.085),smoothstep(.58,.80,fbm3(f*vec3(70.,40.,40.),3))*.45);float toe=.010*smoothstep(.10,.175,f.z);float cap=length(vec3(f.x*.7,(f.z-.165)*.9,(f.y-.03)*.6));
   c=mix(c,vec3(.30,.120,.050),smoothstep(.088,.086,cap)*.5);c=mix(c,vec3(.03,.012,.012),smoothstep(.0022,.0008,abs(cap-.0905))*.8);c=mix(c,vec3(.86,.62,.32),max(seam(cap-.0835,atan(f.x,f.y)*.09,230.),seam(cap-.0800,atan(f.x,f.y)*.09,230.)));
   float hl=f.z-.18*(f.y-.06)+.033;c=mix(c,vec3(.03,.012,.012),smoothstep(.0020,.0007,abs(hl))*step(f.y,.17)*.8);c=mix(c,vec3(.86,.62,.32),seam(hl+.006,f.y,230.)*step(f.y,.165));
   c=mix(c,vec3(.075,.035,.028),smoothstep(.170,.176,f.y));float mud=smoothstep(.40,.62,fbm3(f*vec3(24.,30.,24.),4)+.55*smoothstep(.075,.03,f.y)-.28);c=mix(c,vec3(.105,.065,.040),mud*.7);
   vec3 glo=vec3(2.4,1.25,.35)*lf*(smoothstep(.0400,.0350,length(vec2(f.x,f.z+.012)))*step(.14,f.y)*1.2+.55*smoothstep(.020,.004,abs(f.x))*smoothstep(.09,.12,f.y)*smoothstep(.0,.03,f.z));fin(glo+paint(c,normalize(nn+.10*(vec3(vn3(f*160.),vn3(f*160.+9.),vn3(f*160.+19.))-.5)),p,mix(.55,1.,smoothstep(.02,.06,f.y)),.05,.38*(1.-mud)),1.);}`,{head:S1});
 addPart('sole',two(sole,[-.075,-.008,-.095],[.075,.055,.195],.0025),7,`void main(){${FT}vec3 c=mix(vec3(.052,.040,.044),vec3(.085,.062,.058),fbm3(f*40.,3));float toe=.010*smoothstep(.10,.175,f.z);float y=f.y-toe;c=mix(c,vec3(.55,.36,.19),smoothstep(.0270,.0285,y)*smoothstep(.0345,.033,y));c=mix(c,vec3(.93,.80,.52),smoothstep(.0290,.0296,y)*smoothstep(.0322,.0316,y)*step(.4,fract((f.z+f.x)*150.)));float mud=smoothstep(.45,.65,fbm3(f*vec3(30.,50.,30.),4)+.35*smoothstep(.018,.0,y));c=mix(c,vec3(.115,.070,.042),mud*.85);fin(paint(c,normalize(nn),p,.8,.05,.1),1.);}`,{head:S1});
 addPart('tongue',two(tongue,[-.04,.08,.02],[.04,.235,.09],.0030),8,`void main(){${FT}fin(vec3(2.0,.95,.24)*lf*(.35+.65*smoothstep(.026,.008,abs(f.x)))*.75+sh(vec3(.13,.052,.030)*(.8+.4*vn3(r*90.)),.8,0.),1.);}`,{head:S1});
 addPart('lace',two(lace,[-.062,.09,.02],[.062,.21,.13],.0022),9,`void main(){${FT}vec3 c=vec3(.86,.80,.68)*(.82+.2*sin((f.x*1.5+f.y)*900.));fin(sh(c,1.,0.),.8);}`,{head:S1,ink:1.6});
 // hands
 const hm=mesh(hand,[-.062,-.035,-.052],[.145,.035,.092],c(.0021));for(const s of[1,-1]){const n=hm.p.length/3;const M={p:hm.p.slice(),n:hm.n.slice(),i:hm.i.slice()};const b0=s>0?B.fgL:B.fgR,hb=s>0?B.hL:B.hR;skin(M,(x,y,z)=>{let bi=-1,bd=9;for(let i=0;i<4;i++){const d=min(cone(x,y,z,FJ[i][0],FJ[i][1],.012,.012),cone(x,y,z,FJ[i][1],FE[i],.012,.012));if(d<bd){bd=d;bi=i;}}
    const a=FJ[bi][0],b=FJ[bi][1],e=FE[bi];const t0=((x-a[0])*(b[0]-a[0])+(y-a[1])*(b[1]-a[1])+(z-a[2])*(b[2]-a[2]))/hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),t1=((x-b[0])*(e[0]-b[0])+(y-b[1])*(e[1]-b[1])+(z-b[2])*(e[2]-b[2]))/hypot(e[0]-b[0],e[1]-b[1],e[2]-b[2]);const w=ss(-.009,.009,t0),w2=ss(-.007,.007,t1);return [[hb,1-w],[b0+bi*2,w*(1-w2)],[b0+bi*2+1,w*w2]];});
   if(s<0){for(let v=0;v<n;v++){M.p[v*3+2]*=-1;M.n[v*3+2]*=-1;}for(let k=0;k<M.i.length;k+=3){const t=M.i[k+1];M.i[k+1]=M.i[k+2];M.i[k+2]=t;}}
   addPart('hand',M,s>0?10:11,`void main(){vec3 c=vec3(.78,.78,.85);fin(paint(c,normalize(nn),p,mix(.75,1.,smoothstep(-.03,.03,r.x)),.06,0.),1.);}`,{});}
 // neck, scarf turns, buttons
 addPart('neck',skin(mesh((x,y,z)=>cone(x,y,z,[0,.93,0],[0,1.10,0],.047,.047),[-.06,.90,-.06],[.06,1.13,.06],c(.006)),()=>[[B.nec,1]]),12,`void main(){fin(paint(vec3(.84,.84,.92),normalize(nn),p,.5,.06,0.),1.);}`);
 const SC=`uniform float uTail;vec3 knit(vec2 q,float st){vec2 g=vec2(q.x*150.,q.y*110.);float row=floor(g.y);float l=abs(fract(g.x)-.5);float v=smoothstep(.0,.5,abs(fract(g.y+l*.9)-.5));vec3 c=mix(vec3(.66,.055,.045),vec3(.90,.78,.62),st);return c*(.70+.42*v);}`;
 addPart('wrap',skin(mesh(wrap,[-.16,.93,-.15],[.16,1.075,.16],c(.0040)),()=>[[B.che,.7],[B.nec,.3]]),13,`void main(){float a=atan(r.x,r.z);vec3 c=knit(vec2(a*.10,r.y+a*.02),step(.93,sin(a*2.+1.2)));fin(sh(c,mix(.62,1.,smoothstep(.96,1.03,r.y)),0.),1.);}`,{head:S1+SC});
 const bt=[.615,.705,.795,.880];addPart('button',skin(mesh((x,y,z)=>{let d=9;for(const b of bt){const zz=.112+.006*ss(.6,.8,b);d=min(d,ell(x-.004,y-b,z-zz-.012,.0092,.0092,.0052));}return d;},[-.02,.59,.10],[.03,.90,.145],c(.0018)),(x,y)=>[[y<.66?B.pel:y<.75?B.spi:B.che,1]]),14,`void main(){fin(paint(vec3(.10,.055,.04),normalize(nn),p,1.,.05,.6),1.);}`,{ink:1.4});
 // head with its drawn face
 const hg=new T.SphereGeometry(HR,q<1?32:112,q<1?20:72);const HM={p:new Float32Array(hg.attributes.position.array),n:new Float32Array(hg.attributes.normal.array),i:new Uint32Array(hg.index.array)};for(let v=0;v<HM.p.length;v+=3){HM.p[v]+=J.hea[0];HM.p[v+1]+=J.hea[1];HM.p[v+2]+=J.hea[2];}skin(HM,()=>[[B.hea,1]]);
 const FU={uEye:{value:[new T.Vector4(0,0,0,1),new T.Vector4(0,0,0,1)]},uBrow:{value:[new T.Vector4(),new T.Vector4()]},uMouth:{value:new T.Vector4(.12,0,0,0)},uMouth2:{value:new T.Vector4(0,0,0,0)},uFace:{value:new T.Vector4(0,0,0,0)},uFly:{value:new T.Vector4(0,0,0,0)}};
 addPart('head',HM,15,`uniform vec4 uFly;uniform vec4 uEye[2],uBrow[2],uMouth,uMouth2,uFace;
  float el(vec2 q,vec2 r_){float k0=length(q/r_),k1=length(q/(r_*r_));return k0*(k0-1.)/max(k1,1e-4);}
  float seg(vec2 q,vec2 a,vec2 b,vec2 c,float w0,float w1){float d=9.;vec2 l=a;for(int i=1;i<=10;i++){float t=float(i)/10.;vec2 m=mix(mix(a,b,t),mix(b,c,t),t);vec2 e=m-l,f=q-l;float h=clamp(dot(f,e)/dot(e,e),0.,1.);float w=mix(w0,w1,abs(t-.05-.5)*2.);d=min(d,length(f-e*h)-w);l=m;}return d;}
  void main(){vec3 l=(r-vec3(${J.hea}))/${HR};vec2 q=l.xy;float aa=uPx*length(p-uCam)/${HR}*.75;
   vec3 sk=vec3(.80,.80,.86);vec3 n=normalize(nn);float fc=smoothstep(.02,.12,l.z);
   float bl=exp(-dot((vec2(abs(q.x)-.52,q.y+.20))/vec2(.17,.10),(vec2(abs(q.x)-.52,q.y+.20))/vec2(.17,.10)));sk=mix(sk,vec3(.95,.50,.52),bl*.42*fc*uFace.x);
   vec3 o=paint(sk,n,p,mix(.72,1.,smoothstep(-1.,-.55,l.y)),.10,0.);
   {vec3 e=uFly.xyz-p;float d=length(e);o+=sk*vec3(1.3,.86,.20)*uFly.w*(.78+.22*sin(uT*5.))*smoothstep(-.2,.6,dot(n,e/max(d,1e-3))+.25)*(.35/(1.+d*d*330.)+.16/(1.+d*d*60.));}
   vec3 lum=(mix(uGndAmb,uSkyAmb,.6)*1.1+uFillC*.85+uKeyCol*.30*smoothstep(-.4,.6,dot(n,uKeyDir)));vec3 ink=vec3(.012,.009,.030);
   for(int i=0;i<2;i++){float s=i==0?1.:-1.;vec4 e=uEye[i];vec2 c=vec2(s*.335,.03);vec2 R=vec2(.200,.268)*mix(1.,uFace.y,.999);vec2 z=q-c;float d=el(z,R);
     float top=R.y*(1.-2.*e.z)+.06*R.y*(1.-z.x*z.x/(R.x*R.x));float bot=-R.y+2.*R.y*uFace.w*.5;float lid=z.y-top;float cut=max(lid,bot-z.y);float dv=max(d,cut);
     vec3 w=vec3(.96,.97,1.)*max(lum*1.15,o*.55);w*=mix(.70,1.,smoothstep(.02,-.09,lid));
     vec2 iz=z-e.xy*vec2(.095,.120);vec2 ir=vec2(.138,.190)*e.w;float di=el(iz,ir);vec3 irc=mix(vec3(.030,.055,.28),vec3(.10,.20,.62),smoothstep(ir.y,-ir.y,iz.y));irc=mix(irc,vec3(.012,.014,.07),smoothstep(.0,-.02,el(iz,ir*.56)));irc=mix(irc,vec3(.010,.010,.05),smoothstep(-.022,-.010,di));
     vec3 ic=irc*(lum*1.5+.12);vec2 hz=iz-ir*vec2(-.34,.42);ic=mix(ic,vec3(1.25,1.28,1.35)*(lum+uKeyCol*.15+.12),smoothstep(aa,-aa,el(hz,ir*vec2(.36,.30))));ic=mix(ic,vec3(1.)*(lum+.1),smoothstep(aa,-aa,el(iz-ir*vec2(.36,-.40),ir*.15)));
     w=mix(w,ic,smoothstep(aa,-aa,di));
     float open=smoothstep(.96,.90,e.z);o=mix(o,w,smoothstep(aa,-aa,dv)*fc*open);
     float ln=abs(d)-.0125;ln=max(ln,cut-.012);float up=abs(lid)-.021;up=max(up,d-.018);up=max(up,-(e.z-.03)*9.);float ub=abs(d)-.022;ub=max(ub,max(cut,-(z.y-R.y*.25)));float k=min(min(mix(9.,ln,step(.5,open)),up),mix(9.,ub,step(.5,open)));
     if(e.z>.9){float sq=uFace.z;vec2 g=z+vec2(0.,R.y*.12);float a=seg(g,vec2(-.19*1.,mix(.00,.085,sq)*1.),vec2(0.,mix(-.10,.0,sq)),vec2(.19,mix(0.,-.0,sq)),.021,.013);if(sq>.5){float ss_=s;a=min(seg(g,vec2(-ss_*.17,.10),vec2(-ss_*-.02,.05),vec2(-ss_*-.15,.0),.021,.016),seg(g,vec2(-ss_*.17,-.10),vec2(-ss_*-.02,-.05),vec2(-ss_*-.15,.0),.021,.016));a=min(a,99.);}k=a;}
     o=mix(o,ink+lum*.01,smoothstep(aa,-aa,k)*fc);
     vec4 b=uBrow[i];vec2 bc=vec2(s*(.335+b.w),.44+b.x);float ca=cos(b.y*s),sa=sin(b.y*s);vec2 m=q-bc;m=vec2(ca*m.x-sa*m.y,sa*m.x+ca*m.y);float bd=seg(m,vec2(-.215,-.02),vec2(0.,.055+b.z),vec2(.215,-.02),.043,.020);o=mix(o,ink+lum*.01,smoothstep(aa,-aa,bd)*fc);}
   {vec2 m=q-vec2(uMouth2.x,-.42+uMouth2.y);float w=uMouth.x,op=uMouth.y,cu=uMouth.z,wb=uMouth.w;float x=m.x/w;float base=cu*(x*x-.4)*w*1.1+wb*.030*sin(m.x*46.+uT*31.)*step(abs(x),1.);float yu=base+op*.35*sqrt(max(1.-x*x,0.)),yl=base-op*sqrt(max(1.-pow(abs(x),2.6),0.));
     float ln;if(op<.012){ln=abs(m.y-base)-.021;ln=max(ln,abs(m.x)-w);ln=min(ln,min(length(vec2(m.x-w,m.y-(cu*.6*w*1.1))),length(vec2(m.x+w,m.y-(cu*.6*w*1.1))))-.021);o=mix(o,ink+lum*.01,smoothstep(aa,-aa,ln)*fc);}
     else{float sl=1.4/(1.+abs(x)*.0);float ins=max(m.y-yu,yl-m.y);ins=max(ins,abs(m.x)-w);float g=uMouth2.z;vec3 c=mix(vec3(.10,.012,.03),vec3(.62,.10,.12),smoothstep(.01,-.02,m.y-yl-op*.42));vec3 te=vec3(.95,.95,.97);float tl=smoothstep(.007,.003,abs(fract(m.x*11.)-.5)/11.)*.55+smoothstep(.008,.004,abs(m.y-(yu+yl)*.5))*.6;c=mix(c,te*(1.-tl*.75),g);c*=lum*1.25+.03;o=mix(o,c,smoothstep(aa,-aa,ins)*fc);o=mix(o,ink+lum*.01,smoothstep(aa,-aa,abs(ins)-.020)*fc*step(abs(m.x),w+.03));}}
   fin(o,.0);oN.w=.0;}`,{un:FU,ink:2.7});
 // sweat drop on the temple
 const sw={uSw:{value:new T.Vector4(0,0,0,0)}};
 const swM=new T.Mesh(new T.SphereGeometry(1,20,16),mat({name:'sweat',uniforms:{...UB,...sw},vs:`uniform mat4 uBone[${NB}];uniform vec4 uSw;out vec3 p;out vec3 nn;void main(){vec3 l=position;l.y+=max(l.y,0.)*1.0;l.xz*=1.-.55*smoothstep(0.,2.,l.y);vec3 d=normalize(vec3(uSw.x,uSw.y,.62));vec3 c=vec3(${J.hea})+d*${HR}*1.02+l*.0135*uSw.z;p=(uBone[4]*vec4(c,1.)).xyz;nn=normalize(mat3(uBone[4])*normal);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);if(uSw.z<.02)gl_Position=vec4(2.,2.,2.,1.);}`,fs:`in vec3 p;in vec3 nn;void main(){vec3 v=normalize(uCam-p),n=normalize(nn);float f=dot(n,v);vec3 c=mix(vec3(.30,.55,.95),vec3(.75,.90,1.),smoothstep(-.6,.5,n.y))*(uSkyAmb*1.3+uKeyCol*.4);c+=uKeyCol*smoothstep(.93,.97,dot(reflect(-v,n),normalize(vec3(.3,.7,.6))))*1.3+smoothstep(.93,.97,dot(reflect(-v,n),normalize(vec3(.3,.7,.6))))*.4;c=mix(vec3(.012,.012,.04),c,smoothstep(.25,.42,f));oC=vec4(c,1.);oN=vec4(0.);}`}));swM.frustumCulled=false;scene.add(swM);
 // ---- rig ----
 const X=V(1,0,0),Y=V(0,1,0),Z=V(0,0,1);const frame=(x,z)=>{const a=x.clone().normalize();const c_=z.clone().addScaledVector(a,-a.dot(z)).normalize();const b=c_.clone().cross(a);return new T.Matrix4().makeBasis(a,b,c_);};
 const rest=(m,p)=>new T.Matrix4().makeTranslation(-p[0],-p[1],-p[2]).premultiply(m);
 const RL=frame(V(...A0),Z).invert(),RR=frame(V(-A0[0],A0[1],0),Z).invert();const RLeg=frame(V(0,-1,0),Z).invert();
 const eul=(x,y,z)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(x,y,z,'YXZ'));
 const rig={bones,FU,sw,parts,B};
 // P: root, lean, twist ...; everything in metres and radians, hero space (origin on the hilltop)
 rig.pose=P=>{const set=(b,rot,pos,rp)=>{bones[b].copy(rot).setPosition(0,0,0);bones[b].multiply(new T.Matrix4().makeTranslation(-rp[0],-rp[1],-rp[2]));const e=bones[b].elements;e[12]+=pos.x;e[13]+=pos.y;e[14]+=pos.z;};
  const pr=eul(P.pel[3]||0,P.pel[4]||0,P.pel[5]||0),pp=V(P.pel[0],P.pel[1],P.pel[2]);set(B.pel,pr,pp,J.pel);const rel=(m,o,a,b)=>V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).applyMatrix4(m).add(o);
  const sr=pr.clone().multiply(eul(P.spi[0]*.5,P.spi[1]*.5,P.spi[2]*.5)),sp=rel(pr,pp,J.pel,J.spi);set(B.spi,sr,sp,J.spi);const cr=sr.clone().multiply(eul(P.spi[0]*.5,P.spi[1]*.5,P.spi[2]*.5)),cp=rel(sr,sp,J.spi,J.che);set(B.che,cr,cp,J.che);
  const np=rel(cr,cp,J.che,J.nec);const hr=eul(P.head[0],P.head[1],P.head[2]);const nr=new T.Matrix4().compose(V(0,0,0),new T.Quaternion().setFromRotationMatrix(cr).slerp(new T.Quaternion().setFromRotationMatrix(hr),.5),V(1,1,1));set(B.nec,nr,np,J.nec);const hp=rel(nr,np,J.nec,J.hea);set(B.hea,hr,hp,J.hea);rig.headPos=hp;rig.headRot=hr;rig.chest=cr;rig.chestPos=cp;rig.pelRot=pr;rig.pelPos=pp;
  // arms: direction of the upper arm, direction of the forearm (chest space for the upper arm so that it follows the body)
  for(const s of[1,-1]){const a=s>0?P.aL:P.aR;const sh=rel(cr,cp,J.che,[s*J.shX,J.shY+(a.up||0),(a.fw||0)]);const d1=V(...a.d1).normalize(),d2=V(...a.d2).normalize();const e=sh.clone().addScaledVector(d1,J.ua),w=e.clone().addScaledVector(d2,J.fa);const pole=V(...(a.pole||[0,0,1]));const R0=s>0?RL:RR;
   // forward side of the sleeve looks to where the elbow opens
   let hint=d2.clone().addScaledVector(d1,-d1.dot(d2));const bend=hint.length();hint=hint.normalize().multiplyScalar(ss(.05,.4,bend)).addScaledVector(pole,1-ss(.05,.4,bend)*.8);
   const m1=frame(d1,hint).multiply(R0),m2=frame(d2,hint).multiply(R0);const r1=[s*J.shX,J.shY,0];set(s>0?B.uL:B.uR,m1,sh,r1);set(s>0?B.fL:B.fR,m2,e,EL(s));
   // hand frame: x along the fingers, y = back of the hand
   const hx=V(...(a.hx||a.d2)).normalize();const by=V(...(a.back||[0,1,0]));by.addScaledVector(hx,-hx.dot(by)).normalize();const hz=hx.clone().cross(by);const hm_=new T.Matrix4().makeBasis(hx,by,hz).multiply(new T.Matrix4().makeScale(1.13,1.13,1.13));const hp_=w.clone().addScaledVector(hx,.004);hm_.setPosition(hp_);bones[s>0?B.hL:B.hR].copy(hm_);
   const cu=a.curl||[.3,.3,.3,.2],b0=s>0?B.fgL:B.fgR,mz=s;for(let i=0;i<4;i++){const j=FJ[i][0],k=FJ[i][1];const spread=(a.spread||0)*(i===0?1:i===2?-1:0);const q1=i<3?new T.Matrix4().makeRotationZ(-cu[i]*1.35).premultiply(new T.Matrix4().makeRotationY(-spread*mz*.35)):new T.Matrix4().makeRotationAxis(V(.5,0,-.4*mz).normalize(),cu[3]*.9*-1);const q2=i<3?new T.Matrix4().makeRotationZ(-cu[i]*1.5):new T.Matrix4().makeRotationY(cu[3]*.8*mz);
     const jj=V(j[0],j[1],j[2]*mz),kk=V(k[0],k[1],k[2]*mz);const M1=hm_.clone().multiply(new T.Matrix4().makeTranslation(jj.x,jj.y,jj.z)).multiply(q1).multiply(new T.Matrix4().makeTranslation(-jj.x,-jj.y,-jj.z));bones[b0+i*2].copy(M1);bones[b0+i*2+1].copy(M1.clone().multiply(new T.Matrix4().makeTranslation(kk.x,kk.y,kk.z)).multiply(q2).multiply(new T.Matrix4().makeTranslation(-kk.x,-kk.y,-kk.z)));}
   rig[s>0?'wL':'wR']=w;}
  // legs: two bone solution towards the ankle
  for(const s of[1,-1]){const f=s>0?P.fL:P.fR;const fr=eul(f[3]||0,f[4]||0,f[5]||0);const an=V(0,J.ankY,0).applyMatrix4(fr).add(V(f[0],f[1],f[2]));const h=rel(pr,pp,J.pel,[s*J.hipX,J.hipY,0]);const L1=J.hipY-J.kneY,L2=J.kneY-J.ankY;let D=an.clone().sub(h);let l=D.length();const mxl=(L1+L2)*.9995;if(l>mxl){l=mxl;}const u=D.clone().normalize();const pole=V(Math.sin(f[4]||0)*1+(f[6]||0),0,Math.cos(f[4]||0));const side=pole.addScaledVector(u,-u.dot(pole)).normalize();const ca=clamp((L1*L1+l*l-L2*L2)/(2*L1*l),-1,1);const kn=h.clone().addScaledVector(u,L1*ca).addScaledVector(side,L1*Math.sqrt(1-ca*ca));
   const d1=kn.clone().sub(h),d2=an.clone().sub(kn);const m1=frame(d1,side).multiply(RLeg),m2=frame(d2,side.clone().addScaledVector(d2.clone().normalize(),0)).multiply(RLeg);set(s>0?B.tL:B.tR,m1,h,[s*J.hipX,J.hipY,0]);set(s>0?B.sL:B.sR,m2,kn,[s*J.hipX,J.kneY,0]);set(s>0?B.bL:B.bR,fr,V(f[0],f[1],f[2]),[s*J.hipX,0,0]);}
 };
 rig.lift=y=>{for(const b of bones)b.elements[13]+=y;};
 // ---- cloth and string ----
 rig.SC=SC;rig.S1=S1;rig.bootie=()=>mesh(bootie,[-.03,-.035,-.04],[.03,.034,.052],c(.0014));rig.addPart=addPart;rig.skin=skin;return rig;}
