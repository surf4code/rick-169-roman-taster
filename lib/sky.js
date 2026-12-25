// Sky: painted gradient, milky way, 6000 stars, a moon with hundreds of real craters (baked), a sun with a living disc, lit clouds.
import * as T from '../vendor/three.module.js';
import {U,NOISE,mat} from './glsl.js';
import {rng} from './m.js';
export const S={uMoonTex:{value:null},uMoonR:{value:.085},uSunR:{value:.05},uSunUp:{value:0},uStar:{value:1},uRot:{value:new T.Matrix3()},uCT:{value:0},uCloud:{value:1},uCLit:{value:new T.Vector3()},uCSh:{value:new T.Vector3()},uCEdge:{value:new T.Vector3()},uInvV:{value:new T.Matrix4()},uTan:{value:new T.Vector2()},uMoonI:{value:1},uSunI:{value:0},uMoonUp:{value:new T.Vector3(0,1,0)}};
export function bakeMoon(gfx,N=2048){const a=gfx.rt(N,N,{type:T.FloatType}),b=gfx.rt(N,N,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});b.texture.anisotropy=4;
 const crater=`
 // bowl, raised rim, thrown out blanket, small peak in the middle
 float prof(float x,float big){float h=0.;if(x<1.)h=(x*x-1.)*(1.-.35*big*smoothstep(.6,.0,x));h=max(h,-.72);h+=.62*exp(-pow((x-1.02)/.15,2.));h+=.20*exp(-max(x-1.,0.)*2.4)*step(1.,x);h+=big*.42*exp(-x*x*38.);return h;}
 vec2 craters(vec3 p,float s,float dens,float r0,float r1,float seed){vec3 q=p*s;vec3 i=floor(q);float h=0.,al=0.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 c=i+vec3(x,y,z);vec3 r=hash33(c+seed);if(r.x>dens)continue;vec3 o=normalize((c+hash33(c+seed+9.1)));
   float rad=mix(r0,r1,r.y*r.y)/s;float d=length(p-o);d*=1.+.10*(vn3(p*s*3.+seed)-.5);float x1=d/rad;if(x1>3.)continue;float big=smoothstep(.030,.075,rad);h+=prof(x1,big)*rad*(.34-.12*big);al+=(1.-smoothstep(.9,1.5,x1))*(r.z-.45)*.25;}return vec2(h,al);}`;
 const m1=gfx.P(`${NOISE}${crater}
  float rays(vec3 p,vec3 c,float sd,float n){vec3 t=normalize(cross(c,vec3(0.,1.,.2)));vec3 b=cross(c,t);float r=length(p-c);float a=atan(dot(p,b),dot(p,t));float k=vn(vec2(a*n,sd))*vn(vec2(a*n*2.7+9.,sd));k=smoothstep(.22,.62,k+.08*vn3(p*30.));return k*exp(-r*2.1)*smoothstep(.03,.10,r)*smoothstep(1.5,.6,r);}
  void main(){vec2 q=(v-.5)*2.04;float r2=dot(q,q);if(r2>1.){q*=.9999/sqrt(r2);r2=dot(q,q);}vec3 p=vec3(q,sqrt(max(1.-r2,0.)));
   vec3 w=p+.22*vec3(fbm3(p*3.1,4)-.5,fbm3(p*3.1+7.,4)-.5,fbm3(p*3.1+13.,4)-.5);
   // seas: a few big dark plains with soft shores
   float sea=0.;sea=max(sea,1.-length((w-normalize(vec3(-.38,.44,.8)))*vec3(1.,1.15,1.))/.40);sea=max(sea,1.-length(w-normalize(vec3(.26,.40,.88)))/.27);sea=max(sea,1.-length(w-normalize(vec3(.44,.12,.88)))/.25);sea=max(sea,1.-length((w-normalize(vec3(-.55,-.02,.83)))*vec3(1.,.8,1.))/.36);sea=max(sea,1.-length(w-normalize(vec3(-.22,-.34,.9)))/.20);sea=max(sea,1.-length(w-normalize(vec3(.70,.30,.64)))/.15);
   float shore=smoothstep(-.05,.16,sea+.16*(fbm3(p*9.,4)-.5));
   float h=0.,al=0.;vec2 c;
   c=craters(p,5.,.30,.16,.42,1.);h+=c.x*mix(1.,.45,shore);al+=c.y;c=craters(p,9.,.42,.12,.40,21.);h+=c.x*mix(1.,.25,shore);al+=c.y;c=craters(p,18.,.50,.12,.40,41.);h+=c.x*mix(1.,.30,shore);al+=c.y;c=craters(p,37.,.55,.12,.38,61.);h+=c.x*mix(1.,.5,shore);al+=c.y*.8;c=craters(p,78.,.55,.12,.38,81.);h+=c.x*.9;al+=c.y*.6;c=craters(p,160.,.5,.14,.36,101.);h+=c.x*.8;
   h+=(fbm3(p*14.,6)-.5)*.018*(1.-shore*.8)+(fbm3(p*70.,4)-.5)*.0035;
   float ry=rays(p,normalize(vec3(.10,-.68,.72)),3.,5.5)*1.0+rays(p,normalize(vec3(-.36,.12,.92)),8.,6.)*.55+rays(p,normalize(vec3(.63,.05,.77)),15.,6.)*.35;
   // the big young crater in the south
   {vec3 c0=normalize(vec3(.10,-.68,.72));float x1=length(p-c0)/.070;h+=prof(x1,1.)*.070*.30;ry+=.5*smoothstep(1.7,.4,x1);c0=normalize(vec3(-.36,.12,.92));x1=length(p-c0)/.050;h+=prof(x1,1.)*.050*.30;}
   float alb=.88-.48*shore*(.82+.36*fbm3(p*6.+3.,5))+al*.35+(fbm3(p*22.,5)-.5)*.10*(1.-shore)+ry*.34;
   o=vec4(h,alb,shore,r2);}`,{});gfx.quad(m1,a);
 const m2=gfx.P(`uniform sampler2D c;${NOISE}void main(){vec2 q=(v-.5)*2.04;float r2=dot(q,q);float r=sqrt(r2);vec2 e=vec2(1./${N}.,0.);vec4 A=texture(c,v);
   float hx=texture(c,v+e).x-texture(c,v-e).x,hy=texture(c,v+e.yx).x-texture(c,v-e.yx).x;float k=float(${N})/(2.*2.04)*.5*2.;
   vec3 n=normalize(vec3(-hx*k,-hy*k,1.));vec3 L=normalize(vec3(-.62,.58,.62));float d=dot(n,L)/L.z;// relief light from the upper left, painted in steps
   float lap=(texture(c,v+e*3.).x+texture(c,v-e*3.).x+texture(c,v+e.yx*3.).x+texture(c,v-e.yx*3.).x-4.*A.x)*k*.5;
   float t=d+.06*(vn(v*90.)-.5);float st=mix(.52,.80,smoothstep(.50,.56,t));st=mix(st,1.,smoothstep(.80,.87,t));st=mix(st,1.13,smoothstep(1.22,1.30,t));st=mix(st,d,.30);
   float al=A.y;al=mix(al,floor(al*7.+.5)/7.,.45);vec3 hi=vec3(1.,.955,.84),lo=vec3(.40,.42,.62);vec3 x=mix(lo,hi,smoothstep(.30,1.0,al));x*=mix(vec3(.56,.55,.86),vec3(1.),smoothstep(.45,1.,st))*st;
   float ink=smoothstep(.40,.12,d)*.55+smoothstep(.05,.16,-lap)*.0+smoothstep(.06,.20,lap)*.16;x=mix(x,vec3(.16,.13,.30),sat(ink));
   float lim=sqrt(max(1.-r2,0.));x*=mix(.72,1.,smoothstep(0.,.55,lim));x=mix(x,x*vec3(.80,.84,1.08),smoothstep(.6,.05,lim)*.6);o=vec4(x,1.-smoothstep(.994,1.0,r));}`,{c:{value:a.texture}});gfx.quad(m2,b);gfx.r.setRenderTarget(null);a.dispose();S.uMoonTex.value=b.texture;return b;}
const HEAD=`uniform sampler2D uMoonTex;uniform float uMoonR,uSunR,uSunUp,uStar,uCT,uCloud,uMoonI,uSunI;uniform mat3 uRot;uniform vec3 uCLit,uCSh,uCEdge,uMoonUp;uniform mat4 uInvV;uniform vec2 uTan;
 vec3 dirOf(vec2 ndc){return normalize((uInvV*vec4(ndc*uTan,-1.,0.)).xyz);}
 // clouds: density of a drifting veil and of puffy banks above the horizon
 float veil(vec2 p){vec2 q=p+uCT*vec2(.055,.016);vec2 w=vec2(fbm(q*1.3+3.,4),fbm(q*1.3+17.,4))-.5;float f=fbm(q*vec2(1.,1.55)*1.25+w*1.5,6);return f;}
 float puffs(vec2 p){float s=0.;for(int k=0;k<3;k++){float sc=pow(2.1,float(k));vec2 g=p*sc+float(k)*7.;vec3 c=cell(g);s=max(s,(1.-c.x*1.12)/pow(1.55,float(k))*(k==0?1.:.86));}return s;}
 float bank(vec2 a){vec2 q=a+vec2(uCT*.012,0.);float base=fbm(vec2(q.x*1.1,3.),4);float mz=atan(uMoonDir.x,-uMoonDir.z);float cl=smoothstep(.10,.62,abs(a.x-mz-.02));float top=mix(-.01,.17,smoothstep(.34,.70,base))*mix(.22,1.,cl);float b=puffs(vec2(q.x*7.5,q.y*11.))*.085+fbm(q*vec2(22.,30.),4)*.035;return (top+b*mix(.6,1.,cl)-.065)-a.y;}`;
export function makeSky(scene){const u=S;const g=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
 const VS=`out vec2 n;void main(){n=position.xy;gl_Position=vec4(position.xy,.9999995,1.);}`;
 const base=new T.Mesh(g,mat({name:'sky',uniforms:u,head:HEAD,depthWrite:false,vs:VS,fs:`in vec2 n;void main(){vec3 d=dirOf(n);vec3 c=skyBase(d);
   // milky way
   vec3 r=uRot*d;if(uStar>.01){vec3 pn=normalize(vec3(.62,.42,.66));float b=dot(r,pn);vec3 q=r*2.2;float w=fbm3(q*1.6+3.,5);float band=exp(-pow((b+.12*(w-.5))/.17,2.));float dust=smoothstep(.42,.66,fbm3(q*3.2+9.,6));float cl=fbm3(q*5.+1.,5);
     vec3 mw=mix(vec3(.20,.26,.62),vec3(.72,.56,.74),cl)*band*(.25+cl*.9)*(1.-.75*dust*exp(-pow(b/.10,2.)));c+=mw*.115*uStar*smoothstep(-.02,.3,d.y);}
   // sun: white heart, golden soft rim, pressed a little flat and trembling near the ground, haze and thin cloud over its foot
   if(uSunI>0.){vec3 t=normalize(cross(vec3(0,1,0),uSunDir)),bt=cross(uSunDir,t);vec2 sp=vec2(dot(d,t),dot(d,bt))/uSunR;if(dot(d,uSunDir)<0.)sp=vec2(40.);float lowS=smoothstep(.17,.03,uSunDir.y),lowD=smoothstep(.11,.0,d.y);sp.y*=1.+.13*lowS;sp.y+=.05*lowS*sp.x*sp.x*step(sp.y,0.);
     float tr=(vn(vec2(d.y*420.,uT*2.6))-.5)*.075+(vn(vec2(d.y*1300.,uT*4.))-.5)*.030;sp.x+=tr*lowD*lowS*(.5+abs(sp.y));float x=length(sp);
     float disc=smoothstep(1.035,.955,x);float mu=sqrt(max(1.-x*x,0.));vec3 sc=mix(vec3(2.6,1.02,.20),vec3(5.2,3.3,1.15),smoothstep(.0,.45,mu));sc=mix(sc,vec3(9.5,8.6,6.4),smoothstep(.35,.92,mu));sc*=.95+.10*fbm(sp*5.+uT*.04,4);
     float hz=smoothstep(.0,.085,d.y);sc*=mix(vec3(.30,.17,.09),vec3(1.),hz);
     float g=max(x-1.,0.);float up=smoothstep(-.012,.010,d.y);vec3 gl=vec3(2.6,1.30,.42)*exp(-g*5.5)*.55+vec3(1.9,.88,.30)*exp(-g*1.5)*.36+vec3(1.25,.58,.24)*exp(-g*.42)*.20;
     c+=uSunI*gl*mix(.55,1.,hz)*mix(.4,1.,up);c=mix(c,sc*uSunI,disc*up);
     float az=atan(d.x,-d.z);float ly=0.;for(int i=0;i<3;i++){float fi=float(i);float e0=.043+.019*fi+.006*sin(az*9.+fi*2.);float w=.0052*(.5+fbm(vec2(az*13.+fi*7.+uCT*.05,fi),4));ly=max(ly,smoothstep(w,w*.25,abs(d.y-e0))*smoothstep(.40,.60,fbm(vec2(az*7.+fi*3.+uCT*.04,d.y*30.+fi*5.),5))*(1.-.22*fi));}
     vec3 lc=mix(vec3(.62,.30,.30),vec3(1.9,.85,.36),exp(-g*.9));c=mix(c,lc*mix(.8,1.15,uSunI),ly*.74*uSunI*smoothstep(.62,.30,abs(az-atan(uSunDir.x,-uSunDir.z)))*smoothstep(1.,.80,uDay));}
   // moon
   {vec3 t=normalize(cross(uMoonUp,uMoonDir)),bt=cross(uMoonDir,t);vec2 mp=vec2(-dot(d,t),dot(d,bt))/sin(uMoonR);float x=length(mp);if(dot(d,uMoonDir)>0.){
     float glow=exp(-max(x-1.,0.)*2.6)*.30+exp(-max(x-1.,0.)*.75)*.13;c+=uMoonGlow*glow*uMoonI*3.2*smoothstep(.96,1.02,x);
     
     if(x<1.03){vec4 M=texture(uMoonTex,mp/2.04+.5,uDay*2.2);vec3 mc=M.rgb;vec3 day=mix(c,mc*vec3(.95,.93,.98),.62*smoothstep(.25,.8,dot(mc,vec3(.33))));vec3 night=mc*1.30*vec3(1.,.985,.94);c=mix(c,mix(night,day,smoothstep(.25,1.,uDay)),M.a);}}}
   oC=vec4(c,1.);oN=vec4(0.);}`}));base.frustumCulled=false;base.renderOrder=-100;scene.add(base);
 // stars as small sharp lights
 const R=rng(11),N=6500,pos=new Float32Array(N*3),inf=new Float32Array(N*4);for(let i=0;i<N;i++){const z=R()*2-1,a=R()*6.283,s=Math.sqrt(1-z*z);pos[i*3]=s*Math.cos(a);pos[i*3+1]=z;pos[i*3+2]=s*Math.sin(a);const m=Math.pow(R(),9);inf[i*4]=m;inf[i*4+1]=R();inf[i*4+2]=R();inf[i*4+3]=R();}
 const sg=new T.InstancedBufferGeometry();sg.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));sg.setIndex([0,1,2,0,2,3]);sg.setAttribute('sp',new T.InstancedBufferAttribute(pos,3));sg.setAttribute('si',new T.InstancedBufferAttribute(inf,4));sg.instanceCount=N;
 const stars=new T.Mesh(sg,mat({name:'stars',uniforms:u,head:HEAD,transparent:true,depthWrite:false,blending:T.AdditiveBlending,vs:`in vec3 sp;in vec4 si;out vec2 q;out vec3 c;void main(){vec3 d=transpose(uRot)*sp;vec4 h=projectionMatrix*vec4(mat3(viewMatrix)*d*100.,1.);q=position.xy;float tw=.72+.28*sin(uT*(3.+si.y*7.)+si.z*40.);float sz=(1.15+si.x*4.2)*uRes.y/1080.;
   float ex=smoothstep(.0,.16,d.y);float md=acos(clamp(dot(d,uMoonDir),-1.,1.));ex*=smoothstep(uMoonR*1.02,uMoonR*2.6,md);c=mix(vec3(.72,.82,1.),mix(vec3(1.,.86,.66),vec3(1.),si.y),smoothstep(.2,.8,si.w))*(.30+3.4*si.x+.35*si.y)*tw*ex*uStar;if(ex*uStar<.004)sz=0.;
   gl_Position=vec4(h.xy+position.xy*sz*2./uRes*h.w*1.6,h.w*.9999994,h.w);if(h.w<0.)gl_Position=vec4(2.,2.,2.,1.);q=position.xy;}`,
  fs:`in vec2 q;in vec3 c;void main(){float r=length(q);float s=exp(-r*r*5.)+.22*exp(-abs(q.x)*9.-abs(q.y)*2.6)+.22*exp(-abs(q.y)*9.-abs(q.x)*2.6);oC=vec4(c*s*smoothstep(1.,.7,r),1.);oN=vec4(0.);}`}));stars.frustumCulled=false;stars.renderOrder=-90;scene.add(stars);
 const clouds=new T.Mesh(g.clone(),mat({name:'clouds',uniforms:u,head:HEAD,transparent:true,depthWrite:false,vs:VS,fs:`in vec2 n;
  void main(){vec3 d=dirOf(n);float A=0.;vec3 C=vec3(0.);vec3 KD=mix(uMoonDir,uSunDir,step(.42,uDay));
   if(d.y>.02){vec2 p=d.xz/(d.y+.16)*.92;float f=veil(p);vec2 lp=KD.xz/(max(KD.y,.03)+.16)*.92;vec2 ld=normalize(lp-p+1e-4);float f2=veil(p+ld*.075);
     float th=mix(.60,.50,uCloud);float a=smoothstep(th,th+.16,f);float thick=smoothstep(th+.03,th+.30,f);float l=smoothstep(-.02,.05,f-f2);l=mix(l,smoothstep(-.05,.12,f-f2),.4);
     float nm=max(dot(d,KD),0.);float edge=(1.-thick)*(pow(nm,14.)*.9+pow(nm,90.)*1.6);vec3 c=mix(uCSh,uCLit,l*(.45+.55*(1.-thick)))+uCEdge*edge;
     a*=smoothstep(.02,.16,d.y)*.86;a*=mix(1.,.78,pow(nm,60.));a*=1.-.86*step(.42,uDay)*(1.-smoothstep(uSunR*.95,uSunR*1.35,acos(min(nm,1.))));C=c;A=a;}
   {float az=PI*.5+atan(d.z,d.x);vec2 a=vec2(az,max(d.y,0.));float b=bank(a);float m=smoothstep(.0,.012,b)*smoothstep(-.005,.012,d.y);if(m>0.){float kz=PI*.5+atan(KD.z,KD.x);float dx=kz-az;dx=mod(dx+PI,2.*PI)-PI;vec2 ld=normalize(vec2(dx,KD.y-a.y+.05));float b2=bank(a+ld*.022);float l=smoothstep(.0,.022,b-b2);float l2=smoothstep(.004,.03,b);
      vec3 c=mix(uCSh*.9,uCLit*1.06,l*(1.-.45*l2));float nm=max(dot(d,KD),0.);c+=uCEdge*(1.-smoothstep(0.,.022,b))*(pow(nm,5.)*.5+pow(nm,40.));c=mix(c,skyBase(d),.30+.45*exp(-d.y*22.));C=mix(C,c,m);A=max(A,m*.96);}}
   oC=vec4(C,A);oN=vec4(0.);}`}));clouds.frustumCulled=false;clouds.renderOrder=-80;scene.add(clouds);return {base,stars,clouds};}
