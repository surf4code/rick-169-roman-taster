// Real blades: every blade is a bent strip that keeps its length. Wind, feet, and the pressure wave bend it; near the plates it rides on them.
import * as T from '../vendor/three.module.js';
import {U,mat,depthMat} from './glsl.js';
import {SHARDF,RS,HN} from './terrain.js';
import {POND,GARDEN,SQUARE} from './mode.js';
import {rng} from './m.js';
export const BEND=`
${SHARDF}
uniform vec4 uWave; // front radius now, speed, flat radius, strength
float slam(){return uImp.w;}
// horizontal bend vector (length = angle in radians) for something rooted at w
vec2 bendAt(vec2 w,float stiff,float ph,float hgt){
 vec2 D=normalize(uWind.xy);float t=uT;float g=vn(w*.16-D*t*1.15);float g2=vn(w*.62-D*t*2.3+9.);float gust=smoothstep(.35,.85,g);
 vec2 b=D*(.10+.62*gust+.30*(g2-.35))*uWind.z;b+=vec2(-D.y,D.x)*(vn(w*.5+t*.6+31.)-.5)*.34*uWind.z;b+=.055*uWind.z*(1.+gust)*vec2(sin(t*(6.+ph*4.)+ph*44.),cos(t*(5.2+ph*3.)+ph*31.));
 b/=stiff;
 // pressure wave
 vec2 l=w-uImp.xy;float r=length(l);vec2 dr=l/max(r,.02);float s=slam();
 if(s>0.){float tau=s-waveT(r);float near=1.-smoothstep(uWave.z*.85,uWave.z*1.25,r+.35*(vn(w*3.)-.5));
  if(tau>0.){float hit=1.-exp(-tau*42.);float fall=1./(1.+r*.012);float reb=exp(-tau*2.1)*cos(tau*8.5)*1.25+exp(-tau*1.1)*.35;float flat_=1.62-.16*vn(w*31.)-.10*ph;float a=mix(reb*fall*uWave.w,flat_,near)*hit;b=mix(b,b*.25,near)+dr*a;b+=vec2(-dr.y,dr.x)*(vn(w*5.)-.5)*.7*hit*mix(exp(-tau*2.),1.,near);}
 }
 // feet push the blades aside
 for(int i=0;i<2;i++){vec4 F=uFoot[i],d=uFootD[i];vec2 e=w-F.xz;vec2 q=vec2(dot(e,vec2(d.y,-d.x)),dot(e,d.xy));float k=length(q/vec2(.080,.150));float dn=1.-smoothstep(.0,hgt*.9,F.y-.0);if(k<1.9&&dn>0.){vec2 o=normalize(e+1e-4);b=mix(b,o*1.5,dn*smoothstep(1.55,.95,k));}}
 return b;}
// point on the bent strip at arc length s (0..1), and its tangent
void strip(vec2 b,float len,float s,out vec3 o,out vec3 tg){float B=min(length(b),1.66);vec2 d=b/max(length(b),1e-4);float rf=mix(.28,.90,smoothstep(1.05,1.6,B));float f=B*rf,th=max(B*(1.-rf),1e-3);float a=f+th*s;
 o=vec3(d.x*(cos(f)-cos(a)),sin(a)-sin(f),d.y*(cos(f)-cos(a)))*len/th;tg=vec3(d.x*sin(a),cos(a),d.y*sin(a));}
vec3 rootAt(vec2 w,inout vec3 n){vec3 a=vec3(w.x,terrainH(w),w.y);float id=shardAt(w);if(id>=0.)shardMove(id,w-uImp.xy,a,n);return a;}
`;
const LODS=[ // tile size, blades, segments, from, to, width, height factor
 {s:1,n:2700,g:6,a:0,b:4.2,f:1.2,w:.0046},
 {s:2,n:3400,g:4,a:4.2,b:13,f:3,w:.0076},
 {s:6,n:5200,g:3,a:13,b:42,f:9,w:.0185},
 {s:20,n:5200,g:2,a:42,b:150,f:34,w:.062},
 {s:60,n:5200,g:1,a:150,b:420,f:80,w:.24},
];
export const G={uWave:{value:new T.Vector4(0,34,1.95,1)},uRing:{value:new T.Vector4()},uTuft:{value:1}};
const BV=`in vec4 bl;in vec4 b2;in vec4 tile;uniform vec4 uRing;out vec3 p;out vec3 nn;out vec4 k;out vec4 k2;
void main(){vec2 q=bl.xy;float rt=tile.w;q=rt<1.?q:rt<2.?vec2(1.-q.y,q.x):rt<3.?1.-q:vec2(q.y,1.-q.x);vec2 w=tile.xy+q*tile.z;float ph=fract(b2.x+hash12(tile.xy*.13));float r2=fract(b2.y+hash12(tile.xy*.37+3.));
 float D=length(vec3(w.x,terrainH(w),w.y)-uCam);float th=b2.z;
 // smooth hand over between the rings
 float inA=uRing.x<=0.?1.:smoothstep(uRing.x-uRing.z*.5*th,uRing.x+uRing.z*.5,D+uRing.z*.25*(th-.5));float outB=1.-smoothstep(uRing.y-uRing.w*.5,uRing.y+uRing.w*.5,D+uRing.w*.9*(th-.5));float keep=min(inA,outB);
 vec4 hn=texture(uHN,w/(2.*uHext.x)+.5),hf=texture(uHF,w/(2.*uHext.y)+.5);float nr=1.-smoothstep(${(HN*.9).toFixed(2)},${(HN*.975).toFixed(2)},max(abs(w.x),abs(w.y)));float path=mix(hf.y,hn.y,nr);float town=hf.z;
 float r0=length(w);
 float clump=vn(w*.9),cl2=vn(w*3.7+5.);float hgt=mix(.13,.30,smoothstep(.25,.8,clump))*(.62+.62*r2)*(.80+.45*cl2);hgt*=mix(.78,1.12,smoothstep(1.2,7.,r0))*mix(.40,1.,smoothstep(.35,2.7,length((w-vec2(.15,.55))*vec2(1.,.80))));if(ph>.965)hgt*=mix(1.05,1.55,smoothstep(1.,3.5,r0));hgt*=1.+.5*smoothstep(20.,90.,D);
 {vec4 fd=fieldAt(w);keep*=1.-smoothstep(.25,.6,fd.w);keep*=smoothstep(.2,1.6,fd.z);}keep*=smoothstep(.55,.15,path+.3*(ph-.5))*step(town*1.25,.35+ph*.8);${POND?'{float a=atan(w.y,w.x);float pr=length(w*vec2(.92,1.))*(1.+.075*sin(3.*a+1.)+.05*sin(5.*a+.4));keep*=smoothstep(3.10,3.55,pr+.5*(ph-.5));hgt*=1.+.9*smoothstep(4.4,3.5,pr)*step(.5,ph);hgt*=1.-.62*smoothstep(-2.9,-3.4,w.y)*smoothstep(-5.6,-4.4,w.y)*smoothstep(7.5,5.,abs(w.x+.5));float fr=smoothstep(1.2,2.4,w.y)*smoothstep(3.4,2.2,abs(w.x));hgt*=1.-.72*fr;keep*=smoothstep(.45,1.0,length(vec3(w.x,uCam.y-.1,w.y)-uCam));}':GARDEN?'{hgt*=mix(.46,1.,smoothstep(9.5,16.,r0));float dl=abs(w.y-6.6);keep*=smoothstep(3.0,3.25,dl);}':SQUARE?'keep*=smoothstep(27.,29.,r0);':''}float sid=shardAt(w);if(sid>=0.&&uImp.w>0.){float ed=texture(uShardId,(w-uImp.xy)/(2.*${RS.toFixed(3)})+.5).y;keep*=smoothstep(.012,.050,ed+.03*(ph-.5));}
 // never right in the lens
 float dc=length(vec3(w.x,uCam.y,w.y)-uCam);keep*=mix(1.,smoothstep(.12,.34,dc),step(uCam.y-terrainH(w),hgt*1.15));
 hgt*=keep;vec3 n0=terrainN(w,.15);vec3 root=rootAt(w,n0);
 vec2 lean=(vec2(b2.w,fract(b2.w*7.31))-.5)*1.15+ (vec2(vn(w*1.7),vn(w*1.7+20.))-.5)*.9;vec2 b=bendAt(w,mix(1.25,.75,r2),ph,max(hgt,.05))+lean*.55*(uImp.w>0.?.6:1.);
 float s=bl.w;vec3 o,tg;strip(b,hgt,s,o,tg);p=root+o;
 vec3 v=normalize(uCam-p);vec3 sd=normalize(cross(tg,v)+1e-5);float fa=bl.x*37.+bl.y*91.+ph*6.28;vec3 fs=normalize(cross(tg,vec3(cos(fa),0.,sin(fa)))+1e-5);if(dot(fs,sd)<0.)fs=-fs;vec3 side=normalize(mix(fs,sd,.62));
 float wd=uRing.w>0.?1.:1.;float W=WID*mix(.50,1.,smoothstep(.04,.20,hgt))*(.72+.65*fract(b2.x*3.7))*(1.-pow(s,2.4))*mix(1.,.62,s*0.)*smoothstep(0.,.3,keep);W=max(W,uPx*D*.42*(1.-s*.6)*step(.02,keep));
 p+=side*bl.z*W;vec3 fn=normalize(cross(side,tg));if(dot(fn,v)<0.)fn=-fn;nn=normalize(fn+side*bl.z*.55+n0*.35);k=vec4(bl.z,s,ph,r2);k2=vec4(clump,cl2,D,length(b));
 if(hgt<.004)p=vec3(0.,-500.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const BF=`in vec3 p;in vec3 nn;in vec4 k;in vec4 k2;
void main(){vec3 n=normalize(nn);float s=k.y,D=k2.z;
 vec3 root=vec3(.012,.036,.016),mid=mix(vec3(.034,.105,.030),vec3(.058,.150,.036),k2.x),tip=mix(vec3(.105,.240,.060),vec3(.195,.310,.075),k.w);
 vec3 c=mix(root,mid,smoothstep(.0,.42,s));c=mix(c,tip,smoothstep(.38,1.,s));
 c=mix(c,c*vec3(1.55,1.12,.60),smoothstep(.70,.95,k.z)*.65);c=mix(c,c*vec3(.62,.92,1.25),smoothstep(.30,.05,k.z)*.55);if(k.z>.965)c=mix(c,vec3(.34,.27,.10),smoothstep(.35,.7,s));
 float nr=1.-smoothstep(1.5,5.,D);float rib=smoothstep(.16,.04,abs(k.x));c*=1.+.30*rib*nr*smoothstep(.05,.3,s);float edge=smoothstep(.62,.95,abs(k.x));c*=1.-.62*edge*nr;
 float ao=mix(.16,1.,smoothstep(.02,.72,s));ao=mix(ao,.75,smoothstep(20.,120.,D)*.6);
 vec3 v=normalize(uCam-p);float nl=dot(n,uKeyDir);float sh=shadowAt(p,1.);float wrap=smoothstep(-.25,.75,nl);float tone=mix(.42,.72,smoothstep(.20,.28,wrap));tone=mix(tone,1.10,smoothstep(.62,.70,wrap));
 float tr=pow(sat(dot(-v,uKeyDir)*.6+.42),2.5)*smoothstep(.15,.9,s);
 vec3 am=mix(uGndAmb,uSkyAmb,.72)*ao;vec3 o=c*(am+uKeyCol*sh*(tone*ao*.62));o+=c*vec3(1.25,1.15,.45)*uKeyCol*tr*sh*1.35*ao+c*starL(p,n,.9)*(.35+.65*s);
 vec3 h=normalize(uKeyDir+v);float sp=pow(sat(dot(n,h)),26.);o+=uKeyCol*smoothstep(.30,.62,sp)*sh*smoothstep(.35,.85,s)*.055*(1.+1.5*step(D,8.));
 // silver line where the wind lays the meadow over
 o+=c*uKeyCol*smoothstep(.55,1.25,k2.w)*.22*sh*s;
 o+=(c*2.6+vec3(.17,.25,.42))*crest(p.xz)*(.25+.9*s)*(uSkyAmb*1.8+uKeyCol*.45);if(D<9.)o*=footAO(p.xz);oC=vec4(fogged(o,p),1.);oN=vec4(0.,0.,.03,0.);}`;
export function makeGrass(scene,q=1){const out=[];LODS.forEach((L,li)=>{const R=rng(100+li*7),n=Math.round(L.n*q),g=L.g;const V=g*2+1;const bl=new Float32Array(n*V*4),b2=new Float32Array(n*V*4),ix=new Uint32Array(n*(g*2-1)*3);let vi=0,ii=0;
  for(let i=0;i<n;i++){const x=R(),y=R(),a=R(),b=R(),c=i/n,d=R();const b0=vi;for(let s=0;s<g;s++)for(const sd of[-1,1]){bl.set([x,y,sd,s/g],vi*4);b2.set([a,b,c,d],vi*4);vi++;}bl.set([x,y,0,1],vi*4);b2.set([a,b,c,d],vi*4);vi++;
   for(let s=0;s<g-1;s++){const o=b0+s*2;ix.set([o,o+1,o+2,o+1,o+3,o+2],ii);ii+=6;}const o=b0+(g-1)*2;ix.set([o,o+1,o+2],ii);ii+=3;}
  const ge=new T.InstancedBufferGeometry();ge.setAttribute('position',new T.BufferAttribute(new Float32Array(n*V*3),3));ge.setAttribute('bl',new T.BufferAttribute(bl,4));ge.setAttribute('b2',new T.BufferAttribute(b2,4));ge.setIndex(new T.BufferAttribute(ix,1));
  const MX=900,td=new T.InstancedBufferAttribute(new Float32Array(MX*4),4);td.setUsage(T.DynamicDrawUsage);ge.setAttribute('tile',td);ge.instanceCount=0;
  const un={uWave:G.uWave,uRing:{value:new T.Vector4(L.a,L.b,li?LODS[li-1].f*.9:1,L.f*.9)}};const df={WID:(L.w/q**.5).toFixed(5)};
  const m=new T.Mesh(ge,mat({name:'grass'+li,side:T.DoubleSide,uniforms:un,defines:df,head:BEND,vs:BV,fs:BF}));m.frustumCulled=false;if(li<2){m.userData.depth=depthMat({uniforms:un,defines:df,head:BEND,vs:BV});m.userData.sh='N';}scene.add(m);out.push({L,m,ge,td,MX});});
 const v3=new T.Vector3(),fr=new T.Frustum(),pm=new T.Matrix4(),box=new T.Box3();
 return {parts:out,update(cam,H,shFocus){pm.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(pm);let tot=0;for(const o of out){const {L,td,ge}=o;const s=L.s,rad=L.b+L.f;const cx=cam.position.x,cz=cam.position.z;let n=0;const i0=Math.floor((cx-rad)/s),i1=Math.floor((cx+rad)/s),j0=Math.floor((cz-rad)/s),j1=Math.floor((cz+rad)/s);
   for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){const x=i*s,z=j*s;const nx=Math.max(x,Math.min(cx,x+s)),nz=Math.max(z,Math.min(cz,z+s));const mx=x+s/2,mz=z+s/2;const y=H(mx,mz);const dy=cam.position.y-y;const dmin=Math.hypot(nx-cx,nz-cz,Math.max(0,Math.abs(dy)-s*.35));if(dmin>L.b+L.f*.55)continue;const dmax=Math.hypot(Math.max(Math.abs(x-cx),Math.abs(x+s-cx)),Math.max(Math.abs(z-cz),Math.abs(z+s-cz)),Math.abs(dy)+s*.35);if(L.a>0&&dmax<L.a-L.f*.35)continue;
    const g=s*.32+.4;box.min.set(x-.25,y-g,z-.25);box.max.set(x+s+.25,y+g+.4,z+s+.25);const near=shFocus&&L.a<10&&Math.hypot(mx-shFocus[0],mz-shFocus[1])<shFocus[2];if(!near&&!fr.intersectsBox(box))continue;if(n<o.MX){td.array.set([x,z,s,Math.floor(((Math.sin(i*127.1+j*311.7)*43758.5453)%1+1)%1*4)],n*4);n++;}}
   ge.instanceCount=n;td.needsUpdate=true;tot+=n*L.n;}return tot;}};}

// ---------- flowers, seed clocks, dew: all bend with the same field ----------
const FV=`in vec4 pr;in vec4 fi;in vec4 fj;out vec3 p;out vec3 nn;out vec4 k;out vec3 q0;uniform float uOpen;
void main(){vec2 w=fi.xy;float ph=fj.x;float hgt=fi.z;vec3 n0=vec3(0,1,0);vec3 root=rootAt(w,n0);vec2 b=bendAt(w,1.15,ph,hgt)*.85+(vec2(fj.y,fj.z)-.5)*.7;
 float D=length(root-uCam);float dc=length(vec3(w.x,uCam.y,w.y)-uCam);float keep=mix(1.,smoothstep(.16,.42,dc),step(uCam.y-root.y,hgt*1.3));float sc=fi.w*keep;hgt*=keep;
 vec3 o,tg;float kd=pr.w;q0=position;
 if(kd<.5){strip(b,hgt,position.y,o,tg);vec3 v=normalize(uCam-(root+o));vec3 s=normalize(cross(tg,v));p=root+o+s*position.x*.0021*(1.3-.4*position.y);nn=normalize(cross(s,tg)+s*position.x*.6);k=vec4(kd,position.x,position.y,ph);}
 else {strip(b,hgt,1.,o,tg);vec3 face=normalize(tg+FACE*vec3(uKeyDir.x,0.,uKeyDir.z)*.8);vec3 t=normalize(cross(face,vec3(sin(ph*6.28),.2,cos(ph*6.28))));vec3 bt=cross(face,t);vec3 l=position,nl=pr.xyz;
  #ifdef OPEN
  float op=uOpen;float r=length(l.xz);if(kd<1.5){float a=(1.-op)*1.25*smoothstep(0.,.35,r);vec2 dr=l.xz/max(r,1e-4);l=vec3(dr.x*r*cos(a),l.y+r*sin(a),dr.y*r*cos(a));nl=normalize(nl+vec3(-dr.x,0.,-dr.y)*(1.-op));}
  #endif
  p=root+o+(t*l.x+face*l.y+bt*l.z)*sc;nn=normalize(t*nl.x+face*nl.y+bt*nl.z);k=vec4(kd,length(l.xz),position.y,ph);
  #ifdef CLOCK
  // the seeds let go when the wave comes
  float r=length(w-uImp.xy);float ta=uImp.w-waveT(r);if(kd>2.5&&ta>5.5)p=vec3(0.,-500.,0.);else if(kd>2.5&&ta>0.){vec3 dr=vec3(pr.x-.5,pr.y-.25,pr.z-.5)*1.5;float e=1.-exp(-ta*(1.6+2.*pr.x));p+=(dr*.40+vec3(0.,.18,0.)+normalize(vec3(w-uImp.xy,0.).xzy)*.45)*e*(.5+pr.y)+vec3(sin(ta*3.+pr.x*40.),.5*sin(ta*2.+pr.y*30.),cos(ta*2.6+pr.z*20.))*.05*e+vec3(uWind.x,.10,uWind.y)*.16*ta;}
  #endif
 }
 if(keep<.02)p=vec3(0.,-500.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
const FF=(col)=>`in vec3 p;in vec3 nn;in vec4 k;in vec3 q0;void main(){vec3 n=normalize(nn);vec3 v=normalize(uCam-p);if(dot(n,v)<0.)n=-n;vec3 c;float ao=1.;float tr=0.;
 if(k.x<.5){c=mix(vec3(.020,.060,.016),vec3(.070,.165,.030),k.z);ao=mix(.25,1.,k.z);}else{${col}}
 vec3 o=paint(c,n,p,ao,.08,0.);float th=pow(sat(dot(-v,uKeyDir)*.6+.42),2.)*tr;o+=c*uKeyCol*th*.6*shadowAt(p,1.);
 float D=length(uCam-p);oC=vec4(fogged(o,p),1.);vec3 q=normalize(mat3(viewMatrix)*nn);oN=vec4(q.xy*.5,.05+floor(k.w*97.)*.0021+k.x*.0007,k.x>.5&&D<7.?.55*(1.-smoothstep(3.,7.,D)):0.);}`;
function petals(n,len,wid,curl,cup,rows=5,cols=3,twist=0,notch=0){const P=[],Nn=[],I=[];for(let i=0;i<n;i++){const a=i/n*6.2832+twist*(i%2),ca=Math.cos(a),sa=Math.sin(a);const b=P.length/3,up=(i%2)*.012;for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++){const t=r/rows,u=c/cols*2-1;const w=wid*Math.pow(Math.sin(Math.min(1,t*.92+.10)*Math.PI*.62+.12),1.)*(1-.55*Math.pow(t,6));const x=t*len*(1-notch*(1-Math.abs(u))*Math.pow(t,8)),z=u*w;const y=up+cup*t-curl*t*t+.10*w*u*u*4*(.4+.6*t);P.push(ca*x-sa*z,y,sa*x+ca*z);const dy=(cup-2*curl*t)/len;const nx=-dy,nz=-.8*u*w*2;const l=Math.hypot(nx,1,nz);Nn.push((ca*nx-sa*nz)/l,1/l,(sa*nx+ca*nz)/l);}
  for(let r=0;r<rows;r++)for(let c=0;c<cols;c++){const o=b+r*(cols+1)+c;I.push(o,o+1,o+cols+1,o+1,o+cols+2,o+cols+1);}}return {P,Nn,I};}
function dome(r,h,seg=12,rg=5){const P=[],Nn=[],I=[];for(let j=0;j<=rg;j++)for(let i=0;i<=seg;i++){const a=i/seg*6.2832,b=j/rg*1.5708;P.push(Math.cos(a)*Math.cos(b)*r,Math.sin(b)*h,Math.sin(a)*Math.cos(b)*r);Nn.push(Math.cos(a)*Math.cos(b),Math.sin(b),Math.sin(a)*Math.cos(b));}for(let j=0;j<rg;j++)for(let i=0;i<seg;i++){const o=j*(seg+1)+i;I.push(o,o+seg+1,o+1,o+1,o+seg+1,o+seg+2);}return {P,Nn,I};}
const TYPES=[
 {id:'daisy',n:1500,h:[.17,.30],s:[.017,.026],face:.35,open:1,parts:[[petals(15,1,.155,.10,.02,4,2,.02),1],[dome(.36,.20),2]],col:`if(k.x<1.5){c=mix(vec3(.62,.60,.56),vec3(.93,.93,.90),smoothstep(.25,.7,k.y));c*=.90+.10*smoothstep(.2,.5,abs(fract(k.y*0.+atan(q0.z,q0.x)*30./6.2832)-.5)*2.);tr=.55;}else c=mix(vec3(.50,.20,.015),vec3(.92,.56,.04),vn(q0.xz*26.))*(.75+.4*q0.y*4.);`},
 {id:'poppy',n:330,h:[.24,.42],s:[.036,.052],face:.1,open:1,parts:[[petals(4,1,.72,-.16,.42,6,6,.0,.06),1],[dome(.20,.26),2]],col:`if(k.x<1.5){c=mix(vec3(.80,.060,.018),vec3(.95,.16,.045),k.y);c=mix(vec3(.05,.012,.03),c,smoothstep(.16,.40,k.y));c*=.86+.2*vn(vec2(atan(q0.z,q0.x)*14.,k.y*3.));tr=1.1;}else c=vec3(.035,.05,.02);`},
 {id:'corn',n:620,h:[.18,.34],s:[.017,.025],face:.2,open:1,parts:[[petals(11,1,.26,.05,.26,4,2,.06,.35),1],[petals(9,.55,.16,-.1,.40,3,2,.3,.3),2]],col:`c=k.x<1.5?mix(vec3(.10,.09,.62),vec3(.24,.33,.95),k.y):mix(vec3(.24,.06,.50),vec3(.45,.20,.80),k.y);tr=.5;`},
 {id:'butter',n:900,h:[.12,.24],s:[.011,.016],face:.2,open:1,parts:[[petals(5,1,.52,-.1,.36,4,3,.0,.04),1],[dome(.26,.24),2]],col:`c=k.x<1.5?mix(vec3(.72,.40,.01),vec3(.98,.74,.05),k.y):vec3(.60,.36,.02);tr=.6;`},
];
export function makeFlowers(scene,q,H,pathD){const R=rng(501);const O={uWave:G.uWave,uOpen:{value:1}};const meshes=[];
 const place=(n,h,s,seed)=>{const r=rng(seed),A=[],B=[];let gd=0;const cl=[];for(let i=0;i<Math.max(5,n/14);i++){const a=r()*6.283,d=1.0+Math.pow(r(),.75)*30;cl.push([Math.cos(a)*d,Math.sin(a)*d,.35+r()*1.5]);}
  while(A.length/4<n&&gd++<n*20){const c=cl[Math.floor(r()*cl.length)];const a=r()*6.283,d=Math.sqrt(-2*Math.log(1-r()*.98))*c[2]*.7;const x=c[0]+Math.cos(a)*d,z=c[1]+Math.sin(a)*d;if((x>0||POND)&&pathD(x,z)<1.1)continue;if(Math.hypot(x,z)<.42||Math.hypot(x-.06,z-.34)<.30)continue;{const sg=(ax,az,bx,bz)=>{const dx=bx-ax,dz=bz-az,u=Math.max(0,Math.min(1,((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-ax-dx*u,z-az-dz*u);};if(sg(.06,.3,.75,2.0)<.26||sg(0,0,.42,.92)<.20||sg(0,1.2,-.6,2.6)<.30)continue;}A.push(x,z,h[0]+(h[1]-h[0])*r(),s[0]+(s[1]-s[0])*r());B.push(r(),r(),r(),r());}return [new Float32Array(A),new Float32Array(B)];};
 const build=(parts,stemSeg=7)=>{const P=[],N=[],I=[];for(let s=0;s<=stemSeg;s++)for(const x of[-1,1]){P.push(x,s/stemSeg,0);N.push(0,0,0,0);}for(let s=0;s<stemSeg;s++){const o=s*2;I.push(o,o+1,o+2,o+1,o+3,o+2);}
  parts.forEach(([g,kd])=>{const b=P.length/3;P.push(...g.P);for(let i=0;i<g.Nn.length/3;i++)N.push(g.Nn[i*3],g.Nn[i*3+1],g.Nn[i*3+2],kd);g.I.forEach(i=>I.push(i+b));});const ge=new T.InstancedBufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(P,3));ge.setAttribute('pr',new T.Float32BufferAttribute(N,4));ge.setIndex(I);return ge;};
 TYPES.forEach((t,i)=>{const ge=build(t.parts);const [a,b]=place(Math.round(t.n*Math.min(1,q*1.2)),t.h,t.s,900+i*13);ge.setAttribute('fi',new T.InstancedBufferAttribute(a,4));ge.setAttribute('fj',new T.InstancedBufferAttribute(b,4));ge.instanceCount=a.length/4;const df={FACE:t.face.toFixed(2),OPEN:1};const m=new T.Mesh(ge,mat({name:t.id,side:T.DoubleSide,uniforms:O,defines:df,head:BEND,vs:FV,fs:FF(t.col)}));m.frustumCulled=false;m.userData.depth=depthMat({uniforms:O,defines:df,head:BEND,vs:FV});m.userData.sh='N';scene.add(m);meshes.push(m);});
 // dandelion clocks: 120 seeds with a parachute each
 {const P=[],N=[],I=[];const r=rng(9);const n=130;for(let i=0;i<n;i++){const y=1-(i+.5)/n*1.86,a=i*2.39996,s=Math.sqrt(1-y*y);const d=[Math.cos(a)*s,y,Math.sin(a)*s];const u=Math.abs(d[1])<.9?[0,1,0]:[1,0,0];const c=(p,q)=>[p[1]*q[2]-p[2]*q[1],p[2]*q[0]-p[0]*q[2],p[0]*q[1]-p[1]*q[0]];let t=c(d,u);const l=Math.hypot(...t);t=t.map(v=>v/l);const b=c(d,t);const id=[r(),r(),r()];const quad=(o,e,f,w0,w1)=>{const k=P.length/3;for(const [pp,w,sg]of[[o,w0,-1],[o,w0,1],[e,w1,-1],[e,w1,1]]){P.push(pp[0]+f[0]*w*sg,pp[1]+f[1]*w*sg,pp[2]+f[2]*w*sg);N.push(...id,3);}I.push(k,k+1,k+2,k+1,k+3,k+2);};
   const at=(x,y_,z)=>[d[0]*y_+t[0]*x+b[0]*z,d[1]*y_+t[1]*x+b[1]*z,d[2]*y_+t[2]*x+b[2]*z];quad(at(0,.16,0),at(0,.86,0),t,.008,.006);for(let h=0;h<7;h++){const w=h/7*6.283;const e=at(Math.cos(w)*.20,1.0,Math.sin(w)*.20);quad(at(0,.85,0),e,[-Math.sin(w)*t[0]+Math.cos(w)*b[0],-Math.sin(w)*t[1]+Math.cos(w)*b[1],-Math.sin(w)*t[2]+Math.cos(w)*b[2]],.007,.011);}}
  const core=dome(.15,.15,8,4);const ge=build([[core,2],[{P,Nn:N.filter((_,i)=>i%4<3),I},3]]);const [a,b]=place(Math.round(130*Math.min(1,q*1.2)),[.26,.40],[.026,.034],1313);
  // a few on purpose in the first picture
  const hand=POND?[]:[[-.95,.10,.29,.031],[-.55,.52,.33,.033],[.98,.05,.31,.032],[-.75,1.1,.29,.03],[1.25,1.15,.25,.028]];hand.forEach((h,i)=>{a.set(h,i*4);b.set([.2+i*.13,.5,.5,.5],i*4);});
  ge.setAttribute('fi',new T.InstancedBufferAttribute(a,4));ge.setAttribute('fj',new T.InstancedBufferAttribute(b,4));ge.instanceCount=a.length/4;const df={FACE:'0.0',CLOCK:1};const m=new T.Mesh(ge,mat({name:'clock',side:T.DoubleSide,uniforms:O,defines:df,head:BEND,vs:FV,fs:FF(`if(k.x>2.5){c=vec3(.80,.82,.86);tr=1.2;}else c=vec3(.20,.14,.07);`).replace('k.x>.5&&D<7.?','k.x>.5&&k.x<2.5&&D<3.?')}));m.frustumCulled=false;m.userData.depth=depthMat({uniforms:O,defines:df,head:BEND,vs:FV});m.userData.sh='N';scene.add(m);meshes.push(m);}
 return {O,meshes};}
// dew drops: tiny lenses sitting on the blades of the nearest tiles, thrown up at the touch, pulled down at the slam
export function makeDew(scene,grass){const L0=grass.parts[0],src=L0.ge,L=L0.L;const R=rng(100);const n=Math.round(src.getAttribute('bl').count/(L.g*2+1));const A=[],B=[],C=[];const bl=src.getAttribute('bl').array,b2=src.getAttribute('b2').array,V=L.g*2+1;const r=rng(4242);
 const I=[],Q=[];for(let i=0;i<n;i++){if(r()>.115)continue;const m=1+(r()<.35?1:0);for(let j=0;j<m;j++){const s=j?.35+.35*r():(.55+.43*Math.sqrt(r())),sz=(.0011+.0030*Math.pow(r(),2.2));const b=A.length/4;for(const c of[[-1,-1],[1,-1],[1,1],[-1,1]]){A.push(bl[i*V*4],bl[i*V*4+1],0,s);B.push(b2[i*V*4],b2[i*V*4+1],b2[i*V*4+2],b2[i*V*4+3]);Q.push(c[0],c[1],sz);C.push(r(),0,0);}C.splice(C.length-9,9,C[C.length-12],0,0,C[C.length-12],0,0,C[C.length-12],0,0);I.push(b,b+1,b+2,b,b+2,b+3);}}
 const ge=new T.InstancedBufferGeometry();ge.setAttribute('position',new T.Float32BufferAttribute(Q,3));ge.setAttribute('bl',new T.Float32BufferAttribute(A,4));ge.setAttribute('b2',new T.Float32BufferAttribute(B,4));ge.setAttribute('rr',new T.Float32BufferAttribute(C,3));ge.setIndex(I);ge.setAttribute('tile',L0.td);ge.instanceCount=0;
 const un={uWave:G.uWave,uRing:L0.m.material.uniforms.uRing,uLift:{value:new T.Vector4(-1,0,0,0)},uDew:{value:1}};
 let vs=BV.replace('out vec3 nn;out vec4 k;out vec4 k2;','out vec4 k;out vec3 cx;uniform vec4 uLift;uniform float uDew;in vec3 rr;').replace(/vec3 v=normalize\(uCam-p\);[\s\S]*$/,`vec3 v=normalize(uCam-p);float r=position.z*uDew;
  // touch: every drop lifts off softly and hangs; slam: straight down, hard
  if(uLift.x>0.){float d=length(w-uImp.xy);float ta=uLift.x-d*.16;if(ta>0.&&d<3.2){float u=1.-exp(-ta*3.2);float hh=(.10+.42*rr.x)*u*smoothstep(3.2,.4,d);vec3 a=p+vec3(sin(rr.x*50.)*.05*u,hh,cos(rr.x*70.)*.05*u);if(uLift.y>0.){float ts=max(uLift.y-waveT(d),0.);a.y-=.5*98.*ts*ts;if(a.y<root.y+.004)r=0.;}p=a;}}
  else if(uImp.w>0.){}
  vec3 sx=normalize(cross(vec3(0,1,0),v)),sy=cross(v,sx);cx=vec3(position.xy,hash12(bl.xy*99.));k=vec4(D,keep,0.,0.);r*=smoothstep(.22,.55,D);if(hgt<.03||D>4.5)r=0.;r=max(r,step(1e-6,r)*uPx*D*.55);p+=(sx*position.x+sy*position.y)*r+v*r*.6;if(r<=0.)p=vec3(0.,-500.,0.);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`);
 vs=vs.replace('out vec3 p;','out vec3 p;');
 const m=new T.Mesh(ge,mat({name:'dew',uniforms:un,defines:{WID:'0.004'},head:BEND,vs,fs:`in vec3 p;in vec4 k;in vec3 cx;void main(){float r=length(cx.xy);if(r>1.)discard;vec3 v=normalize(uCam-p);vec3 s=normalize(cross(vec3(0,1,0),v)),u=cross(v,s);vec3 n=normalize(s*cx.x+u*cx.y+v*sqrt(1.-r*r));
  vec3 rd=refract(-v,n,.75);vec3 sk=skyBase(normalize(vec3(rd.x,abs(rd.y)*.6+.15,rd.z)));vec3 gr=vec3(.05,.11,.03)*(uSkyAmb+uKeyCol*.5);vec3 c=mix(gr,sk*1.15,smoothstep(.25,-.45,cx.y));c*=mix(.45,1.15,smoothstep(1.,.55,r));
  vec3 h=reflect(-v,n);float g=max(dot(h,uKeyDir),0.);c+=uKeyCol*(smoothstep(.965,.985,g)*7.+pow(g,24.)*.5);vec3 bk=normalize(-uKeyDir*.6+v);c+=uKeyCol*pow(max(dot(-n,normalize(uKeyDir-v)),0.),3.)*1.2;c=mix(c,c*.35,smoothstep(.80,1.,r)*.8);oC=vec4(c,1.);oN=vec4(0.,0.,.031,0.);}`}));m.frustumCulled=false;scene.add(m);
 return {m,ge,un,sync(){ge.instanceCount=src.instanceCount;}};}
