// Shared GLSL: noise, sky gradient, fog, painted light, shadows. Every material includes these.
import * as T from '../vendor/three.module.js';
export const U={ // shared uniforms (same objects in every material)
  uT:{value:0},uKeyDir:{value:new T.Vector3(0,1,0)},uKeyCol:{value:new T.Vector3()},uSkyAmb:{value:new T.Vector3()},uGndAmb:{value:new T.Vector3()},uRim:{value:new T.Vector3()},
  uSunDir:{value:new T.Vector3()},uMoonDir:{value:new T.Vector3()},uZen:{value:new T.Vector3()},uMid:{value:new T.Vector3()},uHor:{value:new T.Vector3()},uSunGlow:{value:new T.Vector3()},uMoonGlow:{value:new T.Vector3()},
  uHaze:{value:.0012},uMist:{value:new T.Vector3(6,7,.004)},uMistCol:{value:new T.Vector3()},
  uShN:{value:null},uShF:{value:null},uShNM:{value:new T.Matrix4()},uShFM:{value:new T.Matrix4()},uShT:{value:new T.Vector2(1/4096,1/4096)},uSub:{value:0},uDay:{value:0},
  uHN:{value:null},uHF:{value:null},uHext:{value:new T.Vector2(40,900)},
  uWind:{value:new T.Vector4(1,.3,1,0)}, // dir x,z, strength
  uImp:{value:new T.Vector4(0,0,-1,-1)}, // centre x,z, seconds since touch, seconds since slam
  uFoot:{value:[new T.Vector4(),new T.Vector4()]},uFootD:{value:[new T.Vector4(),new T.Vector4()]},
  uRes:{value:new T.Vector2(1920,1080)},uPx:{value:.001},uShard:{value:null},uShardId:{value:null},uCam:{value:new T.Vector3()},uClose:{value:0},uLampMap:{value:null},uLampOn:{value:1},uFillC:{value:new T.Vector3()},uStarC:{value:new T.Vector3(1.5,.74,.20)},uFld:{value:null},uStar4:{value:new T.Vector4(0,0,0,0)},uCrack:{value:0},
};
export const NOISE=`
float hash11(float p){p=fract(p*.1031);p*=p+33.33;p*=p+p;return fract(p);}
float hash12(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
vec2 hash22(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
vec3 hash32(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yxz+33.33);return fract((q.xxy+q.yzz)*q.zyx);}
float hash13(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
vec3 hash33(vec3 p){p=fract(p*vec3(.1031,.1030,.0973));p+=dot(p,p.yxz+33.33);return fract((p.xxy+p.yxx)*p.zyx);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*f*(f*(f*6.-15.)+10.);return mix(mix(hash12(i),hash12(i+vec2(1,0)),f.x),mix(hash12(i+vec2(0,1)),hash12(i+vec2(1,1)),f.x),f.y);}
float vn3(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(mix(hash13(i),hash13(i+vec3(1,0,0)),f.x),mix(hash13(i+vec3(0,1,0)),hash13(i+vec3(1,1,0)),f.x),f.y),mix(mix(hash13(i+vec3(0,0,1)),hash13(i+vec3(1,0,1)),f.x),mix(hash13(i+vec3(0,1,1)),hash13(i+vec3(1,1,1)),f.x),f.y),f.z);}
const mat2 RM=mat2(1.62,1.18,-1.18,1.62);
float fbm(vec2 p,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){s+=a*vn(p);n+=a;a*=.5;p=RM*p+vec2(7.3,3.1);}return s/n;}
float fbm3(vec3 p,int o){float a=.5,s=0.,n=0.;for(int i=0;i<o;i++){s+=a*vn3(p);n+=a;a*=.5;p=p*2.03+vec3(7.3,3.1,1.7);}return s/n;}
// cellular: x = distance to the nearest point, y = second, z = cell id
vec3 cell(vec2 p){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec2 g=vec2(x,y);vec2 o=hash22(i+g);vec2 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=hash12(i+g+7.7);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
vec3 cell3(vec3 p){vec3 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int z=-1;z<=1;z++)for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){vec3 g=vec3(x,y,z);vec3 o=hash33(i+g);vec3 r=g+o-f;float d=dot(r,r);if(d<a){b=a;a=d;id=hash13(i+g+7.7);}else if(d<b)b=d;}return vec3(sqrt(a),sqrt(b),id);}
float sat(float x){return clamp(x,0.,1.);}
`;
export const COMMON=`
#define PI 3.14159265
uniform float uT,uHaze,uSub,uDay,uPx,uClose,uLampOn;uniform vec4 uStar4;uniform float uCrack;uniform vec3 uFillC,uStarC,uKeyDir,uKeyCol,uSkyAmb,uGndAmb,uRim,uSunDir,uMoonDir,uZen,uMid,uHor,uSunGlow,uMoonGlow,uMist,uMistCol,uCam;uniform vec2 uRes,uHext;uniform vec4 uWind,uImp;uniform vec4 uFoot[2],uFootD[2];
uniform sampler2D uHN,uHF,uLampMap,uFld;uniform highp sampler2D uShN,uShF;uniform mat4 uShNM,uShFM;uniform vec2 uShT;uniform sampler2D uShard,uShardId;
${NOISE}
float terrainH(vec2 p){float n=texture(uHN,p/(2.*uHext.x)+.5).x;float f=texture(uHF,p/(2.*uHext.y)+.5).x;float k=smoothstep(uHext.x*.9,uHext.x*.98,max(abs(p.x),abs(p.y)));return mix(n,f,k);}
vec3 terrainN(vec2 p,float e){return normalize(vec3(terrainH(p-vec2(e,0))-terrainH(p+vec2(e,0)),2.*e,terrainH(p-vec2(0,e))-terrainH(p+vec2(0,e))));}
// the shock runs outwards and gets faster: arrival time at a distance, and the bright crest of it
float waveT(float r){return (sqrt(144.+50.4*r)-12.)/25.2;}
float crest(vec2 w){if(uImp.w<=0.||uImp.w>6.)return 0.;float r=length(w-uImp.xy);float ta=uImp.w-waveT(r);float k=46./(1.+r*.012);return (ta>0.?exp(-ta*ta*k):exp(-ta*ta*k*9.))*smoothstep(1.2,3.,r)*exp(-r*.0035);}
vec4 fieldAt(vec2 w){vec2 q=w/900.+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec4(9.,0.,99.,0.);return texture(uFld,q);}
float footAO(vec2 w){float a=1.;for(int i=0;i<2;i++){vec4 F=uFoot[i],d=uFootD[i];vec2 e=w-F.xz;vec2 q=vec2(dot(e,vec2(d.y,-d.x)),dot(e,d.xy));float k=length(q/vec2(.085,.165));a*=1.-.80*(1.-smoothstep(.70,1.75,k))*(1.-smoothstep(.0,.15,F.y));}return a;}
vec3 skyBase(vec3 d){float e=max(d.y,0.);vec3 c=mix(uHor,uMid,smoothstep(0.,.20,e));c=mix(c,uZen,smoothstep(.12,.72,e));
 float s=max(dot(d,uSunDir),0.);c+=uSunGlow*(pow(s,5.)*.30+pow(s,24.)*.45+pow(s,160.)*.6);
 float m=max(dot(d,uMoonDir),0.);c+=uMoonGlow*(pow(m,8.)*.22+pow(m,60.)*.30+pow(m,420.)*.45);return c;}
vec3 fogged(vec3 c,vec3 wp){vec3 v=wp-uCam;float L=length(v);vec3 d=v/max(L,1e-4);float f=1.-exp(-L*uHaze);
 float ka=exp(-(uCam.y-uMist.x)/uMist.y),dy=v.y/uMist.y;float I=abs(dy)>1e-3?(1.-exp(-dy))/dy:1.;float m=1.-exp(-uMist.z*min(ka*I,40.)*L);
 m*=.72+.5*vn(wp.xz*.018+uT*.02);m=sat(m);vec3 sk=skyBase(normalize(vec3(d.x,max(d.y,.015),d.z)));
 c=mix(c,sk*.92,f);return mix(c,mix(uMistCol,sk,.45),m*.92);}
`;
export const LIGHT=`
#ifndef FILLK
#define FILLK 0.
#endif
#ifndef RIMK
#define RIMK 0.
#endif

float shTap(sampler2D s,vec3 q){return step(q.z,texture(s,q.xy).x);}
float shadowAt(vec3 wp,float nl){
 vec4 a=uShNM*vec4(wp,1.);vec3 q=a.xyz/a.w*.5+.5;float ed=max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5));float an=hash12(gl_FragCoord.xy+uSub*17.3)*6.283;mat2 R=mat2(cos(an),sin(an),-sin(an),cos(an));
 if(ed<.49){q.z-=.0006+.0010*(1.-sat(nl));float s=0.;for(int i=0;i<5;i++){float fi=float(i);vec2 o=R*vec2(cos(fi*2.4),sin(fi*2.4))*sqrt((fi+.5)/5.)*1.7*uShT;s+=shTap(uShN,vec3(q.xy+o,q.z));}return s/5.;}
 a=uShFM*vec4(wp,1.);q=a.xyz/a.w*.5+.5;ed=max(max(abs(q.x-.5),abs(q.y-.5)),abs(q.z-.5));if(ed>.49)return 1.;q.z-=.0009+.0012*(1.-sat(nl));float s=0.;for(int i=0;i<4;i++){float fi=float(i);vec2 o=R*vec2(cos(fi*2.4),sin(fi*2.4))*sqrt((fi+.5)/4.)*1.3*uShT;s+=shTap(uShF,vec3(q.xy+o,q.z));}return s/4.;}
vec3 starL(vec3 p,vec3 n,float wrap){if(uStar4.w<=0.)return vec3(0.);vec3 e=uStar4.xyz-p;float d=length(e);return uStarC*uStar4.w*sat((dot(n,e/max(d,.001))+wrap)/(1.+wrap))/(1.+d*d*9.);}
// painted light: three tones with crisp borders, coloured shade, back rim
vec3 paint(vec3 alb,vec3 n,vec3 wp,float ao,float soft,float gloss){
 vec3 v=normalize(uCam-wp);
 #ifdef HERO
 {vec3 g=cross(dFdx(wp),dFdy(wp));float gle=length(g);if(gle>0.){g/=gle;if(dot(g,v)<0.)g=-g;n=normalize(mix(n,g,smoothstep(.10,.40,dot(g,v)-dot(n,v))));}}
 #endif
float nl=dot(n,uKeyDir);
 #ifdef SHOFF
 float sh=shadowAt(wp+uKeyDir*SHOFF,nl);
 #else
 float sh=shadowAt(wp+n*.004,nl);
 #endif

 float a=smoothstep(.02,.02+soft,nl)*sh,b=smoothstep(.42,.42+soft*1.6,nl)*sh;
 vec3 am=mix(uGndAmb,uSkyAmb,n.y*.5+.5)*(.35+.65*ao);
 float bk=1.;
 #ifdef HERO
 bk=mix(1.,.12,smoothstep(.15,-.6,dot(v,uKeyDir)));
 #endif
 vec3 c=alb*(am+uKeyCol*(a*.72+b*.34*bk)*bk*(.55+.45*ao)+starL(wp,n,.35));
 
 #ifdef HERO
 {vec3 fd=normalize(v+vec3(0.,.55,0.)+normalize(cross(vec3(0,1,0),v))*-.55);float f=dot(n,fd);c+=alb*uFillC*FILLK*(.30+.45*smoothstep(-.05,.05+soft,f)+.25*smoothstep(.30,1.,f))*(.4+.6*ao);}
 #endif
 float fr=pow(1.-sat(dot(n,v)),3.);float rl=smoothstep(.50,.72,fr)*sat(dot(uKeyDir,-v)*.7+.55)*smoothstep(-.35,.15,nl);c+=uRim*rl*RIMK*(.16+.70*alb)*mix(.35,1.,sh);
 if(gloss>0.){vec3 h=normalize(uKeyDir+v);float s=pow(sat(dot(n,h)),mix(20.,220.,gloss));c+=uKeyCol*smoothstep(.35,.55,s)*gloss*sh*.8;}
 return c;}
vec3 lampLight(vec3 alb,vec3 wp){if(uLampOn<=0.)return vec3(0);float ta=uImp.w-waveT(length(wp.xz-uImp.xy));float dk=ta>0.?1.-.93*exp(-pow(max(ta-.05,0.)/.62,4.)):1.;alb*=dk;vec2 q=wp.xz/(2.*uHext.y)+.5;vec4 l=texture(uLampMap,q);return alb*l.rgb*uLampOn;}
`;
export const OUT=`layout(location=0) out vec4 oC;layout(location=1) out vec4 oN;`; // oN: view normal .xy, id, ink strength
export function mat(o){const m=new T.ShaderMaterial({glslVersion:T.GLSL3,side:o.side??T.FrontSide,transparent:!!o.transparent,depthWrite:o.depthWrite??!o.transparent,depthTest:o.depthTest??true,blending:o.blending??(o.transparent?T.NormalBlending:T.NoBlending),premultipliedAlpha:o.pre??false,
  uniforms:{...U,...(o.uniforms||{})},defines:o.defines||{},vertexShader:COMMON+(o.head||'')+o.vs,fragmentShader:OUT+COMMON+LIGHT+(o.head||'')+o.fs});m.name=o.name||'';if(o.veil){m.blending=T.CustomBlending;m.blendSrc=T.SrcAlphaFactor;m.blendDst=T.OneMinusSrcAlphaFactor;m.blendSrcAlpha=T.ZeroFactor;m.blendDstAlpha=T.OneMinusSrcAlphaFactor;}return m;}
// depth-only twin for the shadow maps
export function depthMat(o){return new T.ShaderMaterial({glslVersion:T.GLSL3,side:o.side??T.DoubleSide,uniforms:{...U,...(o.uniforms||{})},defines:{DEPTH:1,...(o.defines||{})},vertexShader:COMMON+(o.head||'')+o.vs,fragmentShader:`out vec4 oC;${o.dfs||'void main(){oC=vec4(1.);}'}`});}
