// The hill, the valley, mountains, and the ring of ground plates that breaks up around the foot.
import * as T from '../vendor/three.module.js';
import {U,mat,depthMat} from './glsl.js';
import {n2,fbm2,rng,lerp,ss,clamp,h2} from './m.js';
import {POND,GARDEN,SQUARE,FLAT} from './mode.js';
export const HN=FLAT?12:40,HFX=900,RS=2.35,CX=.06,CZ=.34; // map sizes, radius and centre of the breaking plate field
export const TOWN=SQUARE?[0,4]:GARDEN?[190,60]:[232,-22]; // town centre x,z
const seg=[[1.5,3.5],[7,8],[16,7],[27,1],[40,3],[56,14],[74,16],[92,4],[112,-10],[134,-12],[160,-22]];
export const roadZ=x=>-5.7+1.0*Math.sin(x*.055+.4);
export const pondR=(x,z)=>{const a=Math.atan2(z,x);return Math.hypot(x*.92,z)*(1+.075*Math.sin(3*a+1)+.05*Math.sin(5*a+.4))+.16*(n2(x*2.1,z*2.1,44)-.5);};
// Mill Lane runs along x in front of the garden, the lawn lies behind the gate at the origin
export const LANE=6.6;
function HG(x,z){const r=Math.hypot(x,z);let y=6+(n2(x*.9,z*.9,5)-.5)*.05+(n2(x*2.6,z*2.6,6)-.5)*.022+(fbm2(x*.021+5,z*.021+9,4,3)-.5)*7*ss(40,120,r);const d=Math.abs(z-LANE);y=lerp(y,5.86,(1-ss(2.6,3.3,d))*(1-ss(60,120,Math.abs(x))));const R=ss(200,620,r);y+=R*(fbm2(x*.0042+3,z*.0042+1,5,12))*105-R*12;return y;}
function HSQ(x,z){const r=Math.hypot(x,z);let y=6+(fbm2(x*.021+5,z*.021+9,4,3)-.5)*8*ss(110,190,r);const R=ss(220,620,r);y+=R*(fbm2(x*.0042+3,z*.0042+1,5,12))*105-R*12;return y;}
export function pathD(x,z){if(GARDEN)return Math.max(0,Math.abs(z-LANE)-2.75);if(SQUARE)return Math.max(0,Math.hypot(x,z)-26);if(POND)return Math.max(0,Math.abs(z-roadZ(x))-1.15);let m=1e9;for(let i=1;i<seg.length;i++){const [ax,az]=seg[i-1],[bx,bz]=seg[i];const dx=bx-ax,dz=bz-az;const t=clamp(((x-ax)*dx+(z-az)*dz)/(dx*dx+dz*dz));const d=Math.hypot(x-ax-dx*t,z-az-dz*t);if(d<m)m=d;}return m;}
export function waterD(x,z){const rx=46+34*Math.sin(z*.0105+.6)+18*Math.sin(z*.024);const hw=5.2+1.8*Math.sin(z*.05);const s=ss(80,125,z);const river=Math.abs(x-rx)-hw*s+(1-s)*40;const lx=(x-52)/105,lz=(z-455)/58;const l=Math.hypot(lx,lz);const lake=(l-1-.10*Math.sin(Math.atan2(lz,lx)*5+1))*70;return Math.min(river,lake);}
// a brook from the north that ends in a mill pond in front of the town: [distance to the bank, height of the water]
const brook=[[560,-600],[470,-440],[405,-352],[352,-318],[318,-262],[262,-236],[236,-190],[196,-172],[170,-140]];const blen=(()=>{const l=[0];for(let i=brook.length-1;i>0;i--)l.unshift(l[0]+Math.hypot(brook[i][0]-brook[i-1][0],brook[i][1]-brook[i-1][1]));return l;})();
export function water2(x,z){let m=1e9,lv=0;const wx=x+11*Math.sin(z*.045)+5*Math.sin(z*.11+x*.03),wz=z+9*Math.sin(x*.05+1);for(let i=1;i<brook.length;i++){const [ax,az]=brook[i-1],[bx,bz]=brook[i];const dx=bx-ax,dz=bz-az;const t=clamp(((wx-ax)*dx+(wz-az)*dz)/(dx*dx+dz*dz));const d=Math.hypot(wx-ax-dx*t,wz-az-dz*t);if(d<m){m=d;lv=lerp(blen[i-1],blen[i],t);}}
 const lx=(x-148)/46,lz=(z+122)/23;const l=Math.hypot(lx,lz);const pond=(l-1-.13*Math.sin(Math.atan2(lz,lx)*3+.6))*26;return pond<m-5.2?[pond,1.6]:[m-5.2,1.6+.016*lv];}
// flat country with a shallow bowl that lost its water, a hole where somebody heavy sits, and a road behind it
function HP(x,z){const r=Math.hypot(x,z);let y=6.46+(fbm2(x*.021+5,z*.021+9,4,3)-.5)*8*ss(16,90,r)+(fbm2(x*.11,z*.11,3,8)-.5)*.55*ss(4.5,14,r)+(n2(x*.9,z*.9,5)-.5)*.09*ss(3.4,5,r)+(n2(x*2.3,z*2.3,6)-.5)*.035;
 const R=ss(200,620,r);y+=R*(fbm2(x*.0042+3,z*.0042+1,5,12))*105-R*12;
 const d=Math.abs(z-roadZ(x));if(Math.abs(x)<130){const k=(1-ss(1.35,3.0,d))*(1-ss(70,130,Math.abs(x)));y=lerp(y,6.98-.02*d*d-.15*clamp(z-roadZ(x),-1.3,1.3),k);y=lerp(y,6.95,(1-ss(3.0,9,d))*(z<roadZ(x)?1:0)*(1-k)*(1-ss(70,130,Math.abs(x))));}
 const pr=pondR(x,z);const k=1-ss(1.75,3.35,pr);if(k>0){const m=6.13+.10*ss(.6,2.4,pr)+.035*(n2(x*3.3,z*3.3,21)-.5)+.018*(n2(x*9,z*9,22)-.5);y=lerp(y,m,k);y+=.045*Math.exp(-(((pr-3.15)/.22)**2));}
 y+=.060*Math.exp(-(((r-.53)/.10)**2))*(.7+.6*n2(x*7,z*7,23));y=lerp(y,6.0+.012*(n2(x*12,z*12,24)-.5),1-ss(.24,.46,r));
 if(z>60){const w=waterD(x,z);const k=(1-ss(6,62,w))*ss(85,150,z);y=lerp(y,1.0+Math.max(0,w)*.03,k);}
 return y;}
export function H(x,z){if(POND)return HP(x,z);if(GARDEN)return HG(x,z);if(SQUARE)return HSQ(x,z);const r=Math.hypot(x,z);const hill=40/(1+Math.pow(r/92,2.6))+4.6*Math.exp(-Math.pow(r/9.5,2));
 let y=hill;const far=ss(30,170,r);
 y+=(fbm2(x*.021+5,z*.021+9,4,3)-.5)*9*ss(8,60,r)*(1-.86*townK(x,z));
 y+=(fbm2(x*.11,z*.11,3,8)-.5)*1.5*ss(3,16,r)*(1-.7*townK(x,z));
 y+=(n2(x*.9,z*.9,5)-.5)*.10*ss(.5,2.5,r)+(n2(x*2.3,z*2.3,6)-.5)*.035*ss(.4,2,r);
 // ridge of hills around the valley
 const R=ss(250,620,r);y+=R*(fbm2(x*.0042+3,z*.0042+1,5,12))*95-R*14;
 // side hills to the west and south so that the horizon has layers
 const pd=r<175&&x>-2?pathD(x,z):99;const k=1-ss(.5,1.9,pd);if(k>0&&r<170)y-=.10*k*ss(2.5,6,r);
 if(z>60){const w=waterD(x,z);const k=(1-ss(6,62,w))*ss(85,150,z);y=lerp(y,1.0+Math.max(0,w)*.03,k);}
 if(x>60&&z<-40&&z>-700&&x<700){const [w,l]=water2(x,z);const k=1-ss(3,58,w);if(k>0)y=lerp(y,l+Math.max(0,w)*.035,k);}
 return y;}
export function townK(x,z){const d=Math.hypot((x-TOWN[0])/1.0,(z-TOWN[1])/1.15);return 1-ss(85,150,d);}
// field map: distance to the border, number of the field, distance to the brook, how much field
export const FIELD={};
export function makeFields(q=1){const N=q<1?256:1024,E=450,S=2*E/N,d=new Float32Array(N*N*4);const C=54;const pt=(i,j)=>[i+.5+(h2(i,j,501)-.5)*.62+(j&1?.5:0),j+.5+(h2(i,j,502)-.5)*.62];
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)*S-E,z=(j+.5)*S-E,k=(j*N+i)*4;d[k]=9;d[k+2]=99;const r=Math.hypot(x,z);if(r<(FLAT?20:104)||r>640)continue;const w=!FLAT&&x>40&&z<-30?water2(x,z)[0]:99;d[k+2]=w;
  const u=x/C*.86+z/C*.30+.34*(fbm2(x*.012,z*.012,3,60)-.5),v=(z/C*.92-x/C*.26)*1.25+.34*(fbm2(x*.012+9,z*.012,3,61)-.5);const iu=Math.floor(u),iv=Math.floor(v);let a=9,A=null,ai=0,aj=0;const L=[];for(let q1=-2;q1<=2;q1++)for(let p1=-2;p1<=2;p1++){const P=pt(iu+p1,iv+q1);const D=(P[0]-u)**2+(P[1]-v)**2;L.push([D,P]);if(D<a){a=D;A=P;ai=iu+p1;aj=iv+q1;}}
  let b=9;for(const [D,P]of L){if(P===A)continue;const nx=P[0]-A[0],ny=P[1]-A[1],l=Math.hypot(nx,ny);const e=((A[0]+P[0])/2-u)*nx/l+((A[1]+P[1])/2-v)*ny/l;if(e<b)b=e;}
  d[k]=b*C*.93;d[k+1]=h2(ai,aj,503);}
 // only on gentle ground outside the town, away from water and the road
 const hN=q<1?128:300,hs=2*E/hN,hh=new Float32Array((hN+1)*(hN+1));for(let j=0;j<=hN;j++)for(let i=0;i<=hN;i++)hh[j*(hN+1)+i]=H(i*hs-E,j*hs-E);
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=(i+.5)*S-E,z=(j+.5)*S-E,k=(j*N+i)*4;const r=Math.hypot(x,z);if(r<(FLAT?20:104)||r>640)continue;const a=clamp((x+E)/hs,0,hN-1.001),b=clamp((z+E)/hs,0,hN-1.001),ia=a|0,ib=b|0,fa=a-ia,fb=b-ib,o=ib*(hN+1)+ia;const y=lerp(lerp(hh[o],hh[o+1],fa),lerp(hh[o+hN+1],hh[o+hN+2],fa),fb);const sl=Math.hypot(hh[o+1]-hh[o],hh[o+hN+1]-hh[o])/hs;
  let f=(FLAT?ss(GARDEN?70:SQUARE?120:26,GARDEN?90:SQUARE?140:34,r)*ss(2.2,4,pathD(x,z)):ss(112,136,r))*ss(.40,.24,sl)*ss(84,66,y)*(1-ss(.10,.35,townK(x,z)))*ss(4,9,d[k+2]);if(z>60)f*=ss(6,16,waterD(x,z));if(!FLAT&&r<176&&x>-2)f*=ss(2.2,4,pathD(x,z));if(r>330)f*=n2(x*.011,z*.011,95)<.70?1:0;d[k+3]=f;}
 const t=new T.DataTexture(d,N,N,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.LinearFilter;t.needsUpdate=true;U.uFld.value=t;FIELD.at=(x,z)=>{const i=Math.floor((x+E)/S),j=Math.floor((z+E)/S);if(i<0||j<0||i>=N||j>=N)return [9,0,99,0];const k=(j*N+i)*4;return [d[k],d[k+1],d[k+2],d[k+3]];};}
export function makeTerrain(scene,q=1){makeFields(q);
 const tex=(ext,N)=>{const d=new Float32Array(N*N*4);for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=((i+.5)/N-.5)*2*ext,z=((j+.5)/N-.5)*2*ext;const k=(j*N+i)*4;d[k]=H(x,z);const r=Math.hypot(x,z);const pd=FLAT||r<190?pathD(x,z):99;
   d[k+1]=FLAT?1-ss(.10,.55,pd+.25*(n2(x*2.2,z*2.2,4)-.5)):r<175&&x>-2?(1-ss(.35,1.25+.5*n2(x*1.3,z*1.3,4),pd))*ss(2.5,5,r):0;d[k+2]=townK(x,z);d[k+3]=fbm2(x*.05,z*.05,3,30);}
  const t=new T.DataTexture(d,N,N,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.LinearFilter;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.needsUpdate=true;return t;};
 U.uHN.value=tex(HN,q<1?256:640);U.uHF.value=tex(HFX,q<1?256:768);U.uHext.value.set(HN,HFX);
 const FS=`in vec3 p;in vec3 nn;
 vec3 fieldCol(vec2 q,vec4 f,float L){float h=f.y;float an=fract(h*7.31)*3.14159;vec2 d=vec2(cos(an),sin(an));float a=dot(q,d),b=dot(q,vec2(-d.y,d.x));float pxm=uPx*L*3.;
  vec3 c;float rows=0.,sp=2.4;if(h<.20)c=vec3(.100,.200,.036);else if(h<.36)c=vec3(.145,.235,.044);else if(h<.53){c=vec3(.42,.30,.070);sp=3.2;rows=.35;}else if(h<.64){c=vec3(.40,.345,.150);sp=5.;rows=.45;}else if(h<.76){c=vec3(.155,.092,.048);sp=1.7;rows=.75;}else if(h<.87){c=vec3(.60,.46,.045);rows=.18;}else if(h<.94){c=vec3(.072,.150,.050);sp=1.9;rows=.65;}else{c=vec3(.150,.200,.045);}
  float m=fbm(q*.055+h*40.,4),g=vn(q*vec2(.9,.9)),st=vn(vec2(a*.05,b*.9));c*=(.74+.52*m)*1.12;c*=.90+.20*g*exp(-L*.003);c*=.90+.20*st;
  float ln=abs(fract(b/sp)-.5)*2.;float ff=smoothstep(sp*.55,sp*.12,pxm);c*=1.+rows*ff*(smoothstep(.25,.75,ln)-.55);
  float tram=smoothstep(.10,.04,abs(fract(b/21.)-.5))*smoothstep(21.*.08,21.*.02,pxm)*step(.36,h);c*=1.-.28*tram;
  if(h>.94)c=mix(c,vec3(.55,.085,.045),smoothstep(.56,.72,vn(q*1.4))*smoothstep(.4,.6,m)*.8);// poppies
  if(h<.20)c=mix(c,vec3(.50,.47,.30),smoothstep(.80,.88,vn(q*1.9+7.))*.5);
  c=mix(c,vec3(.105,.165,.036),smoothstep(3.6,2.0,f.x));c=mix(c,vec3(.020,.050,.016),smoothstep(1.5,.6,f.x));return c;}
 vec3 soilCol(vec2 q){float a=fbm(q*7.,5),b=vn(q*61.);vec3 c=mix(vec3(.040,.022,.014),vec3(.115,.066,.036),smoothstep(.3,.7,a));c=mix(c,vec3(.17,.11,.066),smoothstep(.70,.80,b)*.7);vec3 s=cell(q*23.);float st=smoothstep(.34,.26,s.x)*step(.72,s.z);c=mix(c,mix(vec3(.14,.13,.14),vec3(.30,.28,.27),s.z*3.-2.),st);return c;}
 void main(){
  #ifdef HOLE
  if(length(p.xz-uImp.xy)<${RS.toFixed(3)}-.004)discard;
  #endif
  float L=length(p-uCam);vec4 hf=texture(uHF,p.xz/(2.*uHext.y)+.5);vec4 hn=texture(uHN,p.xz/(2.*uHext.x)+.5);float nr=1.-smoothstep(${(HN*.9).toFixed(2)},${(HN*.975).toFixed(2)},max(abs(p.x),abs(p.z)));float path=mix(hf.y,hn.y,nr);
  vec3 n=normalize(nn);vec2 q=p.xz;
  float big=fbm(q*.035+3.,4),mid=fbm(q*.33,4),fi=fbm(q*2.7,4);
  vec3 g=mix(vec3(.030,.082,.020),vec3(.078,.150,.026),smoothstep(.3,.7,big));g=mix(g,vec3(.115,.145,.030),smoothstep(.55,.8,mid)*.55);
  // far meadow: strokes that read as grass
  float str=vn(vec2(q.x*3.1+q.y*.6,q.y*.75));float fine=vn(vec2(q.x*13.,q.y*4.));float far=smoothstep(12.,70.,L);g*=mix(.55+.35*fi,.80+.55*(str-.5)+.35*(fine-.5)*exp(-L*.012),far)*1.35;
  vec4 fd=fieldAt(q);
  // fields in the valley
  float fy=fd.w;if(fy>0.)g=mix(g,fieldCol(q,fd,L),fy);
  // woods on the far hills
  float wd=smoothstep(230.,330.,length(q))*(1.-fy);if(wd>0.){float w=smoothstep(.40,.52,fbm(q*.010+9.,4));vec3 tc=cell(q*.11);vec3 wc=mix(vec3(.026,.056,.026),vec3(.044,.082,.028),tc.z)*(1.1-.55*tc.x);g=mix(g*vec3(.8,.78,.85),wc,wd*w);n=normalize(n+vec3(tc.x-.4,0.,tc.y-.6)*.16*wd*w);}
  // river and lake
  float water=0.;float w=99.;if(q.y>78.){float rx=46.+34.*sin(q.y*.0105+.6)+18.*sin(q.y*.024);float hw=5.2+1.8*sin(q.y*.05);float s0=smoothstep(80.,125.,q.y);float rv=abs(q.x-rx)-hw*s0+(1.-s0)*40.;vec2 lq=(q-vec2(52.,455.))/vec2(105.,58.);float lk=(length(lq)-1.-.10*sin(atan(lq.y,lq.x)*5.+1.))*70.;w=min(rv,lk)+max(p.y-1.8,0.)*9.;}w=min(w,fd.z);if(w<9.){w+=1.6*(vn(q*.35)-.5);water=smoothstep(.5,-.5,w);g=mix(g,g*vec3(.45,.55,.5),smoothstep(5.,.4,w));g=mix(g,vec3(.24,.19,.12),smoothstep(1.7,1.,w)*.8);}
  vec3 s=soilCol(q);if(L>14.)s=mix(s,vec3(.115,.072,.042),.6);float pk=path;float under=(1.-smoothstep(4.,14.,L));
  #ifdef GARDEN
  under*=.40;
  #endif
 
  vec3 c=mix(mix(g*mix(1.,.45,under),s*.30,under*.55),s*1.5,smoothstep(.25,.6,pk+.25*(fi-.5)));
  float wet=0.,pud=0.;
  #ifdef POND
  {float a=atan(q.y,q.x);float r=length(q);float pr=length(q*vec2(.92,1.))*(1.+.075*sin(3.*a+1.)+.05*sin(5.*a+.4))+.16*(vn(q*2.1)-.5);float mu=smoothstep(3.42,3.18,pr);
   if(mu>0.){float f1=fbm(q*5.,5),f2=fbm(q*19.,4);vec3 m=mix(vec3(.050,.031,.020),vec3(.135,.088,.054),smoothstep(.30,.72,f1));m=mix(m,vec3(.185,.128,.080),smoothstep(2.3,3.1,pr)*.75);vec3 ce=cell(q*4.2+.25*vec2(vn(q*7.),vn(q*7.+5.)));float ck=smoothstep(.085,.015,ce.y-ce.x)*smoothstep(1.75,2.5,pr)*smoothstep(3.3,2.9,pr);m*=1.-.72*ck;m*=.80+.42*f2;
     m=mix(m,vec3(.050,.085,.022),smoothstep(.56,.70,fbm(q*3.1+3.,4))*smoothstep(1.3,2.2,pr)*.65);
     vec3 pb=cell(q*7.5);float sb=smoothstep(.26,.21,pb.x)*step(.80,pb.z);m=mix(m,mix(vec3(.17,.16,.16),vec3(.36,.33,.29),fract(pb.z*17.))*(1.1-pb.x*1.4),sb);
     float bw=fbm(q*1.25+vec2(3.7,1.2),4)+.05*(f1-.5);pud=smoothstep(.560,.570,bw-.30*smoothstep(2.2,2.95,pr)-.30*smoothstep(1.0,.60,r));pud=max(pud,smoothstep(.335,.30,length((q-vec2(-.60,.62))*vec2(.85,1.25))+.05*(f1-.5)));m=mix(m,m*.55,smoothstep(.520,.560,bw)*smoothstep(2.9,2.4,pr));wet=mu*(.55+.45*f2)*(1.-.6*smoothstep(2.2,3.1,pr));c=mix(c,m,mu);n=normalize(n+vec3(f1-.5,0.,f2-.5)*.55*mu);pud*=mu;}
   float rz=-5.7+1.0*sin(q.x*.055+.4);float rd=abs(q.y-rz);float ro=path*(1.-mu);if(ro>0.){float g1=vn(q*70.),g2=fbm(q*1.7,4);vec3 t=mix(vec3(.105,.103,.112),vec3(.165,.160,.160),g2);t*=.80+.42*g1;t=mix(t,vec3(.55,.52,.45),smoothstep(.055,.035,abs(q.y-rz))*step(.42,fract(q.x*.30))*.80*smoothstep(.25,.5,vn(q*9.)));t=mix(t,vec3(.52,.50,.44),smoothstep(.045,.03,abs(rd-1.05))*.55*smoothstep(.3,.5,vn(q*7.)));float fl=smoothstep(8.5,5.5,abs(q.x+.4));float bw=fbm(q*.55+vec2(8.1,2.2),4);t*=mix(1.,.50,fl*smoothstep(.36,.50,bw));pud=max(pud,fl*smoothstep(.555,.575,bw+.02*g2)*smoothstep(1.12,.95,rd));wet=max(wet,fl*.45);c=mix(c,t,smoothstep(.25,.6,ro+.2*(fi-.5)));}
  }
  #endif
  #ifdef GARDEN
  under*=.45;g*=1.0;{float d=abs(q.y-6.6);float ro=smoothstep(2.95,2.85,d+.05*(vn(q*3.)-.5));if(ro>0.){vec2 g=q*vec2(3.3,3.3);g.x+=.5*mod(floor(g.y*1.0),2.);vec3 ce=cell(g*.9);vec3 t=mix(vec3(.120,.115,.125),vec3(.235,.215,.205),ce.z);t*=mix(.38,1.,smoothstep(.03,.15,ce.y-ce.x))*(.78+.40*fbm(q*2.1,4));t=mix(t,vec3(.040,.060,.020),smoothstep(.10,.03,ce.y-ce.x)*smoothstep(.5,.7,fbm(q*.7,3)));t=mix(t,vec3(.34,.32,.30)*(.7+.5*vn(q*9.)),smoothstep(.10,.06,abs(d-2.86)));c=mix(c,t,ro);under*=1.-ro;pk=mix(pk,1.,ro);}}
  #endif
  #ifdef SQUARE
  {float r=length(q);float ro=smoothstep(27.,26.,r);if(ro>0.){float rg=floor(r*2.6);float an=atan(q.y,q.x);float nk=max(6.,floor(rg*6.2832/1.15));vec2 sf=vec2(fract(an/6.2832*nk+hash12(vec2(rg,3.))),fract(r*2.6));float id=hash12(vec2(rg,floor(an/6.2832*nk+hash12(vec2(rg,3.)))));float ed=min(min(sf.x,1.-sf.x)*r*6.2832/nk,min(sf.y,1.-sf.y)/2.6)+.012*(vn(q*22.)-.5);vec3 t=mix(vec3(.165,.150,.145),vec3(.320,.285,.250),id);t=mix(t,vec3(.26,.20,.17),step(.82,fract(id*7.3)));t*=.76+.46*fbm(q*3.3+id*9.,5);t*=mix(.30,1.,smoothstep(.004,.026,ed));t=mix(t,vec3(.045,.065,.022),smoothstep(.030,.010,ed)*smoothstep(.50,.72,fbm(q*.8,3)));c=mix(c,t,ro);n=normalize(vec3((vn(q*13.)-.5)*.10+smoothstep(.03,.0,ed)*(sf.x-.5)*.6,1.,(vn(q*13.+7.)-.5)*.10+smoothstep(.03,.0,ed)*(sf.y-.5)*.6));under*=1.-ro;pk=mix(pk,1.,ro);}}
  #endif
  float rock=smoothstep(.80,.66,n.y)*smoothstep(120.,300.,length(q));c=mix(c,vec3(.12,.11,.13)*(.6+.8*fbm(vec2(q.x*.05+q.y*.05,p.y*.23),4)),rock);under*=1.-wet;
  n=normalize(n+vec3(fi-.5,0.,mid-.5)*mix(.5,.12,far));
  vec3 o=paint(c,n,p,mix(1.,.45,under*(1.-smoothstep(.2,.6,pk))),.05,0.)+lampLight(c,p);o+=(c*1.8+vec3(.10,.15,.27))*crest(q)*(uSkyAmb*1.6+uKeyCol*.35)*(1.-water);
  #ifdef POND
  if(wet>0.){vec3 v=normalize(p-uCam);o+=uKeyCol*pow(sat(dot(reflect(v,n),uKeyDir)),40.)*wet*.35*shadowAt(p,1.);vec3 wn=normalize(vec3(vn(q*9.+uT*.6)-.5,14.,vn(q*9.+7.-uT*.5)-.5));vec3 r=reflect(v,wn);r.y=abs(r.y);float fr=.10+.90*pow(max(1.-sat(-v.y),0.),3.);vec3 wc=mix(c*uSkyAmb*.55,skyBase(r)*.95,fr);wc+=uKeyCol*smoothstep(.9985,.9995,dot(r,uSunDir))*1.5;o=mix(o,wc,pud*.93);}
  #endif
  if(water>0.){vec3 v=normalize(p-uCam);float rp=vn(vec2(q.x*.55,q.y*.16)+vec2(uT*.5,uT*.2))-.5,rq=vn(vec2(q.x*1.7,q.y*.5)-uT*.7)-.5;vec3 wn=normalize(vec3(rp*.10+rq*.06,1.,rq*.10));vec3 r=reflect(v,wn);r.y=abs(r.y);vec3 wc=skyBase(r)*.86+vec3(.004,.010,.016);
   vec3 sd=normalize(vec3(uSunDir.x,0.,uSunDir.z)),vd=normalize(vec3(v.x,0.,v.z));float da=length(vd-sd);float sp=vn(vec2(q.x*2.1,q.y*.75)+vec2(uT*2.2,-uT*1.1));float su=smoothstep(-.02,.06,uSunDir.y);wc+=su*vec3(3.0,1.55,.52)*(exp(-da*da*260.)*(.55+2.6*mix(.42,smoothstep(.56,.74,sp),exp(-L*.0035)))+exp(-da*da*40.)*.9*mix(.12,smoothstep(.70,.86,sp),exp(-L*.0035)));
   vec3 md=normalize(vec3(uMoonDir.x,0.,uMoonDir.z));da=length(vd-md);wc+=(1.-uDay)*vec3(.5,.6,1.)*exp(-da*da*60.)*smoothstep(.55,.8,sp);wc=mix(wc,wc*.55,smoothstep(.35,.0,p.y-1.6)*0.);o=mix(o,wc,water);}oC=vec4(fogged(o,p),1.);oN=vec4(0.,0.,.01,0.);}`;
 const VS=`out vec3 p;out vec3 nn;void main(){vec2 q=position.xz;float ne=max(abs(q.x),abs(q.y));p=vec3(q.x,terrainH(q),q.y);nn=terrainN(q,ne<${HN}.?.10:2.5);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
 const grid=(ax,az)=>{const nx=ax.length,nz=az.length,v=new Float32Array(nx*nz*3),ix=[];for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){v[(j*nx+i)*3]=ax[i];v[(j*nx+i)*3+2]=az[j];if(i<nx-1&&j<nz-1){const a=j*nx+i;ix.push(a,a+nx,a+1,a+1,a+nx,a+nx+1);}}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(v,3));g.setIndex(ix);return g;};
 const ax=[];{let x=0,s=.12;const h=[0];while(x<4){x+=s;h.push(x);}while(x<HN){s=Math.min(s*1.05,.7);x+=s;h.push(x);}while(x<2600){s*=1.045;s=Math.min(s,60);x+=s;h.push(x);}for(let i=h.length-1;i>0;i--)ax.push(-h[i]);h.forEach(v=>ax.push(v));}
 const m=new T.Mesh(grid(ax,ax),mat({name:'terrain',defines:POND?{POND:1}:GARDEN?{GARDEN:1}:SQUARE?{SQUARE:1}:{HOLE:1},vs:VS,fs:FS}));m.frustumCulled=false;m.userData.depth=depthMat({vs:VS});m.userData.sh='F';scene.add(m);
 return {FS};}
// -------- plates --------
export const NS=96; // rows in the transform texture
export function makeShards(scene,q=1){const R=rng(77);const P=[];const ring=(r,n,j)=>{const o=R()*6.28;for(let i=0;i<n;i++){const a=o+(i+(R()-.5)*j)/n*6.283,rr=r*(1+(R()-.5)*.16);P.push([Math.cos(a)*rr,Math.sin(a)*rr]);}};
 P.push([.02,.0]);ring(.36,7,.5);ring(.74,11,.55);ring(1.16,15,.6);ring(1.62,18,.6);ring(2.1,20,.6);const n=P.length;
 // clip every cell from a big disc polygon
 const cells=P.map((c,i)=>{let poly=[];for(let k=0;k<56;k++){const a=k/56*6.2832;poly.push([Math.cos(a)*RS,Math.sin(a)*RS]);}
  for(let j=0;j<n;j++)if(j!==i){const d=P[j],mx=(c[0]+d[0])/2,my=(c[1]+d[1])/2,nx=d[0]-c[0],ny=d[1]-c[1];const out=[];for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length];const da=(a[0]-mx)*nx+(a[1]-my)*ny,db=(b[0]-mx)*nx+(b[1]-my)*ny;if(da<=0)out.push(a);if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}poly=out;if(poly.length<3)break;}
  // subdivide and wobble the outline: the wobble depends on the place only, so neighbours fit exactly
  const o=[];for(let k=0;k<poly.length;k++){const a=poly[k],b=poly[(k+1)%poly.length];const L=Math.hypot(b[0]-a[0],b[1]-a[1]),m=Math.max(1,Math.ceil(L/.035));for(let s=0;s<m;s++){const t=s/m;o.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t]);}}
  return o.map(([x,y])=>{const r=Math.hypot(x,y),k=.075*ss(RS,RS-.25,r)*ss(.02,.15,r);return [x+(n2(x*7,y*7,1)-.5)*k*1.6+(n2(x*21,y*21,2)-.5)*k*.6,y+(n2(x*7,y*7,3)-.5)*k*1.6+(n2(x*21,y*21,4)-.5)*k*.6];});});
 // id map: which plate is under a point (for the grass)
 const N=q<1?128:512,id=new Float32Array(N*N*4);const inside=(p,x,y)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;}return c;};
 for(let j=0;j<N;j++)for(let i=0;i<N;i++){const x=((i+.5)/N-.5)*2*RS,y=((j+.5)/N-.5)*2*RS,k=(j*N+i)*4;let f=-1;if(Math.hypot(x,y)<RS){const o=P.map((p,m)=>[Math.hypot(p[0]-x,p[1]-y),m]).sort((a,b)=>a[0]-b[0]);for(let t=0;t<5;t++)if(inside(cells[o[t][1]],x,y)){f=o[t][1];break;}
   let e=1;if(f>=0){const c=cells[f];for(let s=0;s<c.length;s++){const a=c[s];const d=Math.hypot(a[0]-x,a[1]-y);if(d<e)e=d;}}id[k+1]=f<0?0:e;}id[k]=f;}
 const it=new T.DataTexture(id,N,N,T.RGBAFormat,T.FloatType);it.minFilter=it.magFilter=T.NearestFilter;it.needsUpdate=true;U.uShardId.value=it;
 const sd=new Float32Array(NS*2*4);const st=new T.DataTexture(sd,NS,2,T.RGBAFormat,T.FloatType);st.minFilter=st.magFilter=T.NearestFilter;st.needsUpdate=true;U.uShard.value=st;
 // geometry: top fan (rings towards the middle) + deep earth walls
 const pos=[],kind=[],sid=[],nor=[],ix=[];const DEEP=.62;
 cells.forEach((c,i)=>{const m=c.length;let mx=0,my=0;c.forEach(p=>{mx+=p[0];my+=p[1];});mx/=m;my/=m;const RN=5;const b0=pos.length/3;for(let r=0;r<=RN;r++)for(let k=0;k<m;k++){const t=r/RN;const bev=r===0?1:0;pos.push(lerp(c[k][0],mx,t),0,lerp(c[k][1],my,t));kind.push(bev,0);nor.push(0,1,0);sid.push(i);}
  for(let r=0;r<RN;r++)for(let k=0;k<m;k++){const a=b0+r*m+k,b=b0+r*m+(k+1)%m;ix.push(a,a+m,b,b,a+m,b+m);}
  // walls
  const HN_=9;let per=0;const w0=pos.length/3;for(let k=0;k<=m;k++){const p=c[k%m],a=c[(k-1+m)%m],b=c[(k+1)%m];if(k)per+=Math.hypot(p[0]-c[k-1][0],p[1]-c[k-1][1]);let nx=b[1]-a[1],ny=-(b[0]-a[0]);const l=Math.hypot(nx,ny)||1;nx/=l;ny/=l;for(let h=0;h<=HN_;h++){const t=h/HN_;const dep=DEEP*t;const taper=1-.42*t*t;const bump=(n2(per*9+i*13,dep*16,9)-.5)*.045*Math.min(1,t*5);pos.push(mx+(p[0]-mx)*taper+nx*bump,-dep,my+(p[1]-my)*taper+ny*bump);kind.push(2,per+i*3.7);nor.push(nx,.25*t,ny);sid.push(i);}}
  for(let k=0;k<m;k++)for(let h=0;h<HN_;h++){const a=w0+k*(HN_+1)+h,b=a+HN_+1;ix.push(a,b,a+1,a+1,b,b+1);}});
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('kd',new T.Float32BufferAttribute(kind,2));g.setAttribute('nor',new T.Float32BufferAttribute(nor,3));g.setAttribute('sid',new T.Float32BufferAttribute(sid,1));g.setIndex(ix);
 const VS=`in vec2 kd;in vec3 nor;in float sid;out vec3 p;out vec3 nn;out vec2 k;out vec3 q0;out float sd;${SHARDF}
 void main(){vec2 w=position.xz+uImp.xy;float h=terrainH(w);vec3 a=vec3(w.x,h+position.y,w.y);nn=kd.x>1.5?nor:terrainN(w,.06);q0=vec3(position.xz,position.y);shardMove(sid,position.xz,a,nn);p=a;k=kd;sd=sid;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`;
 const FS=`in vec3 p;in vec3 nn;in vec2 k;in vec3 q0;in float sd;
 void main(){vec3 n=normalize(nn);vec3 c;float ao=1.;float inkS=0.;vec2 q=q0.xy+uImp.xy;
  if(k.x<1.5&&!(k.x>1.001)){float a=fbm(q*8.,5);c=mix(vec3(.030,.020,.013),vec3(.085,.052,.030),smoothstep(.35,.7,a));float ms=smoothstep(.45,.62,fbm(q*3.1+5.,4));vec3 mo=mix(vec3(.040,.085,.018),vec3(.13,.19,.035),fbm(q*42.,3));c=mix(c,mo,ms*.85);c*=mix(vec3(.42,.50,.42),vec3(1.),smoothstep(.0,.6,uImp.w)*.0);ao=.40;n=normalize(n+vec3(vn(q*60.)-.5,0.,vn(q*60.+9.)-.5)*.55);}
  else {float d=-q0.z;float u=k.y;// layers of earth seen from the side
   float w=.018*sin(u*13.+sd)+.05*(fbm(vec2(u*5.,sd),3)-.5);float t=d+w;vec3 top=vec3(.040,.024,.016),mid=vec3(.150,.082,.042),low=vec3(.255,.150,.078),cl=vec3(.31,.215,.135);
   c=mix(top,mid,smoothstep(.09,.115,t));c=mix(c,low,smoothstep(.25,.285,t));c=mix(c,cl,smoothstep(.43,.47,t));
   float gr=fbm(vec2(u*34.,d*40.),4);c*=.70+.65*gr;c*=mix(1.,.80,smoothstep(.45,.55,vn(vec2(u*7.,d*60.))));{vec2 cq=vec2(u*95.,d*90.)+2.2*(vec2(vn(vec2(u*60.,d*60.)),vn(vec2(u*60.+7.,d*60.+3.)))-.5);vec3 cr=cell(cq);c*=mix(.80,1.06,smoothstep(.0,.35,cr.y-cr.x+.25*vn(vec2(u*30.,d*30.))));c*=.80+.40*cr.z;c=mix(c,c*vec3(1.35,1.2,1.05),step(.86,cr.z)*.8);}
   vec2 wq=vec2(u*17.,d*19.)+sd+.34*(vec2(vn(vec2(u*41.,d*44.)),vn(vec2(u*41.+9.,d*44.+5.)))-.5);vec3 s=cell(wq);float rad=mix(.14,.40,fract(s.z*7.3)*fract(s.z*3.1+.3));float st=smoothstep(rad,rad-.05,s.x)*step(.66,s.z)*smoothstep(.05,.10,t);vec3 sc=mix(vec3(.20,.18,.19),vec3(.42,.38,.34),fract(s.z*13.));vec3 s2=cell(wq+vec2(-.12,-.16));sc*=mix(.62,1.15,smoothstep(-.05,.06,s2.x-s.x));c=mix(c,sc,st);c=mix(c,vec3(.022,.014,.014),smoothstep(rad-.05,rad-.01,s.x)*smoothstep(rad+.06,rad+.01,s.x)*step(.66,s.z)*smoothstep(.05,.10,t)*.85);
   // fine roots hanging in the dark layer
   float rt=0.,rs=0.;for(int i=0;i<3;i++){float fi=float(i);float uu=u*(8.+fi*7.)+.9*(vn(vec2(u*5.+fi*9.,d*13.))-.5)+.35*(vn(vec2(u*17.+fi*3.,d*41.))-.5)+fi*4.;float f=abs(fract(uu)-.5);float id=hash12(vec2(floor(uu),fi+sd));float th=mix(.062,.030,fi*.5)*(.4+id)*(1.-d/(.12+.40*id));float ro=smoothstep(th,th*.45,f)*step(.42,id)*step(d,.10+.38*id);if(ro>rt){rt=ro;rs=clamp((fract(uu)-.5)/max(th,.004),-1.,1.);}}c=mix(c,vec3(.020,.012,.010),smoothstep(.0,.4,rt)*(1.-smoothstep(.4,.7,rt))*.6);c=mix(c,vec3(.25,.150,.078)*(.62+.62*smoothstep(-.6,.8,-rs))*(.8+.4*vn(vec2(u*50.,d*190.))),smoothstep(.45,.9,rt)*.9);
   // moss and matted grass on the upper edge
   float mb=smoothstep(.045,.012,d+.03*(vn(vec2(u*30.,1.))-.5));c=mix(c,mix(vec3(.035,.075,.018),vec3(.13,.20,.035),vn(vec2(u*90.,d*70.))),mb);
   n=normalize(n+vec3(gr-.5,(vn(vec2(u*50.,d*50.))-.5),gr-.5)*.7);ao=mix(1.,.20,smoothstep(.02,.55,d));inkS=.35;}
  vec3 o=paint(c,n,p,ao,.06,0.);if(k.x<1.5)o*=footAO(p.xz);oC=vec4(fogged(o,p),1.);vec3 vn_=normalize(mat3(viewMatrix)*nn);oN=vec4(vn_.xy*.5,.02+(k.x>1.5?.004:0.),inkS);}`;
 const m=new T.Mesh(g,mat({name:'plates',side:T.DoubleSide,vs:VS,fs:FS}));m.frustumCulled=false;m.userData.depth=depthMat({vs:VS});m.userData.sh='N';scene.add(m);
 // dark ground far below the gaps
 const pit=new T.Mesh(new T.CircleGeometry(RS,48).rotateX(-Math.PI/2),mat({name:'pit',vs:`out vec3 p;void main(){vec2 w=position.xz+uImp.xy;p=vec3(w.x,terrainH(w)-.66,w.y);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,fs:`in vec3 p;void main(){vec3 c=vec3(.028,.017,.015)*(.6+.8*fbm(p.xz*9.,4));float r=length(p.xz-uImp.xy);oC=vec4(fogged(c*(uSkyAmb+uKeyCol*.15+starL(p,vec3(0.,1.,0.),.6)),p),1.);oN=vec4(0.,0.,.02,0.);}`}));pit.frustumCulled=false;scene.add(pit);
 return {P,n,data:sd,tex:st,cells};}
// plate transform: row 0 = lift, tilt x, tilt z, twist; row 1 = plate middle x,z, slide outwards x,z
export const SHARDF=`
void shardMove(float id,vec2 l,inout vec3 a,inout vec3 n){if(id<-.5)return;vec4 A=texelFetch(uShard,ivec2(int(id+.5),0),0),B=texelFetch(uShard,ivec2(int(id+.5),1),0);
 vec2 d=l-B.xy;float dep=a.y-terrainH(a.xz);vec3 up=normalize(vec3(-A.y,1.,-A.z));float cs=cos(A.w),sn=sin(A.w);vec2 e=vec2(cs*d.x-sn*d.y,sn*d.x+cs*d.y)-d;
 a.y+=A.x+A.y*d.x+A.z*d.y;a.xz+=B.zw+e-vec2(A.y,A.z)*dep;n=normalize(n+vec3(-A.y,0.,-A.z)*max(n.y,0.)+vec3(0.,dot(n.xz,A.yz),0.));}
float shardAt(vec2 w){vec2 l=w-uImp.xy;if(dot(l,l)>${(RS*RS).toFixed(4)})return -1.;return texture(uShardId,l/(2.*${RS.toFixed(3)})+.5).x;}
`;
