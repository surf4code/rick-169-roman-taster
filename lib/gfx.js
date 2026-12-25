// Renderer: several pictures per film frame (lens + shutter), ink lines from depth/normal/id, bloom, light shafts, grade.
import * as T from '../vendor/three.module.js';
import {U,NOISE} from './glsl.js';
const FSV=`out vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}`;
export class Gfx{
 constructor(cv,w,h){this.w=w;this.h=h;const r=this.r=new T.WebGLRenderer({canvas:cv,antialias:false,alpha:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});
  r.setPixelRatio(1);r.setSize(w,h,false);r.outputColorSpace=T.LinearSRGBColorSpace;r.toneMapping=T.NoToneMapping;r.autoClear=false;r.info.autoReset=false;
  const g=r.getContext();g.getExtension('EXT_color_buffer_float');g.getExtension('OES_texture_float_linear');
  r.debug.onShaderError=(gl,p,v,f)=>{const a=gl.getShaderInfoLog(v)||'',b=gl.getShaderInfoLog(f)||'';const s=a.trim()?v:f;const log=(a.trim()||b||gl.getProgramInfoLog(p)||'');const src=(gl.getShaderSource(s)||'').split('\n');
    const L=[...log.matchAll(/ERROR: \d+:(\d+)/g)].slice(0,4).map(m=>m[1]+': '+src[m[1]-1]).join('\n');console.error('SHADER '+log.slice(0,900)+'\n'+L);};
  const rt=(W,H,o={})=>new T.WebGLRenderTarget(W,H,{type:T.HalfFloatType,format:T.RGBAFormat,minFilter:T.LinearFilter,magFilter:T.LinearFilter,depthBuffer:false,generateMipmaps:false,...o});
  this.rt=rt;const dt=new T.DepthTexture(w,h,T.FloatType);dt.minFilter=dt.magFilter=T.NearestFilter;
  this.main=rt(w,h,{count:2,depthBuffer:true,depthTexture:dt,minFilter:T.LinearFilter});this.main.textures[1].minFilter=this.main.textures[1].magFilter=T.NearestFilter;
  this.ink=rt(w,h,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});this.acc=[rt(w,h,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter}),rt(w,h,{type:T.FloatType,minFilter:T.NearestFilter,magFilter:T.NearestFilter})];
  this.res=rt(w,h);this.blo=[];let bw=w,bh=h;for(let i=0;i<7;i++){bw=Math.max(2,bw>>1);bh=Math.max(2,bh>>1);this.blo.push([rt(bw,bh),rt(bw,bh)]);}
  this.ray=[rt(w>>1,h>>1),rt(w>>1,h>>1)];
  const S=w>=960?4096:512;this.S=S;const sh=()=>{const d=new T.DepthTexture(S,S,T.FloatType);d.minFilter=d.magFilter=T.NearestFilter;return new T.WebGLRenderTarget(S,S,{depthBuffer:true,depthTexture:d,minFilter:T.NearestFilter,magFilter:T.NearestFilter});};
  this.shN=sh();this.shF=sh();U.uShN.value=this.shN.depthTexture;U.uShF.value=this.shF.depthTexture;U.uShT.value.set(1/S,1/S);
  this.fsS=new T.Scene();this.fsM=new T.Mesh(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)));this.fsM.frustumCulled=false;this.fsS.add(this.fsM);this.fsC=new T.Camera();
  const P=(fs,u)=>new T.ShaderMaterial({glslVersion:T.GLSL3,depthTest:false,depthWrite:false,blending:T.NoBlending,uniforms:u,vertexShader:FSV,fragmentShader:`in vec2 v;out vec4 o;${fs}`});this.P=P;
  this.mInk=P(`uniform sampler2D c,n,d;uniform vec2 px;uniform float near,far,w;uniform vec3 ink;
   float ld(vec2 p){float z=texture(d,p).x*2.-1.;return 2.*near*far/(far+near-z*(far-near));}
   void main(){vec4 C=texture(c,v);vec4 N=texture(n,v);float D=ld(v);
    // broken or much too bright single pixels would become white discs in the lens blur: take the neighbours instead
    {vec3 m=vec3(0.);for(int i=0;i<4;i++){vec2 q=vec2(i<2?1.:-1.,(i&1)==0?1.:-1.)*px*1.5;vec3 Q=texture(c,v+q).rgb;if(dot(Q,Q)<1e5)m=max(m,Q);}if(!(dot(C.rgb,C.rgb)<1e5))C=vec4(m,1.);float lm=max(m.r,max(m.g,m.b))*2.5+.6,lc=max(C.r,max(C.g,C.b));if(lc>lm)C.rgb*=lm/lc;}
    float e=0.;float st=N.w;float dm=D;
    for(int i=0;i<8;i++){float a=float(i)*.785398;vec2 q=v+vec2(cos(a),sin(a))*px*w;vec4 M=texture(n,q);float Q=ld(q);float s=max(N.w,M.w);if(s<=0.)continue;
      float k=0.;if(abs(M.z-N.z)>.002)k=1.;k=max(k,smoothstep(.02,.05,(abs(Q-D)-abs(Q-D)*.0)/min(Q,D)-.0)*step(.02,s)*step(abs(M.z-N.z),.002)*.9);
      vec2 dn=M.xy-N.xy;k=max(k,smoothstep(.55,.95,length(dn))*.8*min(N.w,M.w));
      if(Q<dm){dm=Q;st=M.w;}e=max(e,k*max(st,min(s,.0)));}
    e*=clamp(C.a,0.,1.);float f=exp(-dm*.0016)*clamp(1.25-dm*.0011,0.,1.);o=vec4(mix(C.rgb,ink+C.rgb*.10,e*f),D);}`,{c:{value:null},n:{value:null},d:{value:this.main.depthTexture},px:{value:new T.Vector2(1/w,1/h)},near:{value:.05},far:{value:6000},w:{value:1.25},ink:{value:new T.Vector3(.010,.008,.026)}});
  this.mDof=P(`uniform sampler2D c,a;uniform vec2 px;uniform float fd,ap,wt,sc,rot;
   float coc(float D){return min(abs(1./D-1./fd)*ap,sc);}
   void main(){vec4 C=texture(c,v);float R=coc(C.a);float lod=clamp(log2(max(R,.5)*.42),0.,3.);vec3 s=R>1.?mix(C.rgb,textureLod(c,v,lod).rgb,smoothstep(1.,3.,R)):C.rgb;float t=1.;
    if(sc>.6){for(int i=0;i<22;i++){float f=float(i)+.5;float r=sqrt(f/22.)*sc;float an=f*2.39996+rot+6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))+rot*.37));vec2 q=v+vec2(cos(an),sin(an))*r*px;vec4 Q=texture(c,q);Q.rgb=textureLod(c,q,lod).rgb;float k=coc(Q.a);float w=smoothstep(r-1.,r+1.,Q.a>C.a+.02*C.a?min(k,R):k);s+=Q.rgb*w;t+=w;}}
    vec3 x=s/t;x=min(x,vec3(24.));o=vec4(texture(a,v).rgb+x*wt,1.);}`,{c:{value:this.ink.texture},a:{value:null},px:{value:new T.Vector2(1/w,1/h)},fd:{value:3},ap:{value:0},wt:{value:1},sc:{value:0},rot:{value:0}});
  this.mCopy=P(`uniform sampler2D c;void main(){o=texture(c,v);}`,{c:{value:null}});
  this.mDown=P(`uniform sampler2D c;uniform vec2 px;uniform float th;void main(){vec3 s=vec3(0);float t=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);vec3 q=texture(c,v+vec2(x,y)*px).rgb;if(th>0.){float l=max(q.r,max(q.g,q.b));q*=smoothstep(th*.55,th*1.6,l);q=min(q,vec3(9.));}s+=q*w;t+=w;}o=vec4(s/t,1.);}`,{c:{value:null},px:{value:new T.Vector2()},th:{value:0}});
  this.mUp=P(`uniform sampler2D c,b;uniform vec2 px;uniform float k;void main(){vec3 s=vec3(0);float t=0.;for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){float w=(x==0?2.:1.)*(y==0?2.:1.);s+=texture(c,v+vec2(x,y)*px).rgb*w;t+=w;}o=vec4(texture(b,v).rgb+s/t*k,1.);}`,{c:{value:null},b:{value:null},px:{value:new T.Vector2()},k:{value:.8}});
  this.mMask=P(`uniform sampler2D c,d;uniform vec2 sp;uniform float asp;void main(){float z=texture(d,v).x;vec3 q=texture(c,v).rgb;vec2 e=(v-sp)*vec2(asp,1.);float r=length(e);o=vec4(z>.99999?min(q,vec3(3.))*smoothstep(.9,.0,r):vec3(0),1.);}`,{c:{value:null},d:{value:this.main.depthTexture},sp:{value:new T.Vector2()},asp:{value:w/h}});
  this.mRay=P(`uniform sampler2D c;uniform vec2 sp;uniform float L;${NOISE}void main(){vec2 dl=(sp-v)*L/40.;vec2 p=v+dl*hash12(gl_FragCoord.xy);vec3 s=vec3(0);float w=1.,t=0.;for(int i=0;i<40;i++){s+=texture(c,p).rgb*w;t+=w;w*=.972;p+=dl;}o=vec4(s/t,1.);}`,{c:{value:null},sp:{value:new T.Vector2()},L:{value:.8}});
  this.mFin=P(`uniform sampler2D c,b,r;uniform vec3 rayCol,lift,gain;uniform float bl,ex,sa,co,vig,seed,fade;uniform vec2 px;${NOISE}
   vec3 tone(vec3 x){vec3 a=x*(1.+x*.09)/(1.+x*.62);return a*1.16;}
   void main(){vec3 x=texture(c,v).rgb;x+=texture(b,v).rgb*bl+texture(r,v).rgb*rayCol;vec2 q=v-.5;float vg=1.-vig*smoothstep(.18,.62,dot(q,q)*1.35);x*=ex*vg;x=tone(x);
    float l=dot(x,vec3(.25,.62,.13));x=mix(vec3(l),x,sa);x=max(x,0.);x=x*gain+lift*(1.-x);
    x=mix(x*12.92,1.055*pow(max(x,1e-6),vec3(1./2.4))-.055,step(.0031308,x));x=clamp(x,0.,1.);x=mix(x,x*x*(3.-2.*x),co);
    float g=hash12(gl_FragCoord.xy+seed*61.7)+hash12(gl_FragCoord.yx*1.31+seed*17.1)-1.;x+=g*(.95/255.)*(1.+1.2*(1.-l));o=vec4(clamp(x,0.,1.)*fade,1.);}`,
   {c:{value:null},b:{value:null},r:{value:null},rayCol:{value:new T.Vector3()},lift:{value:new T.Vector3()},gain:{value:new T.Vector3(1,1,1)},bl:{value:.12},ex:{value:1},sa:{value:1.08},co:{value:.35},vig:{value:.4},seed:{value:0},fade:{value:1},px:{value:new T.Vector2(1/w,1/h)}});
 }
 quad(m,t){this.fsM.material=m;this.r.setRenderTarget(t);this.r.render(this.fsS,this.fsC);}
 shadow(scene,which,dir,focus,rad,depth,list){const r=this.r,rt=which==='N'?this.shN:this.shF;const c=this.shC||(this.shC=new T.OrthographicCamera());
  c.left=-rad;c.right=rad;c.top=rad;c.bottom=-rad;c.near=.1;c.far=depth*2;
  const up=Math.abs(dir.y)>.95?new T.Vector3(0,0,1):new T.Vector3(0,1,0);c.up.copy(up);c.position.copy(focus).addScaledVector(dir,depth);c.lookAt(focus);c.updateMatrixWorld();
  // snap to whole texels so that shadow edges do not crawl
  const S=this.S,tx=2*rad/S;const v=focus.clone().applyMatrix4(new T.Matrix4().copy(c.matrixWorld).setPosition(0,0,0).invert());const ox=v.x-Math.round(v.x/tx)*tx,oy=v.y-Math.round(v.y/tx)*tx;c.translateX(-ox);c.translateY(-oy);
  c.updateProjectionMatrix();c.updateMatrixWorld();const M=(which==='N'?U.uShNM:U.uShFM).value;M.multiplyMatrices(c.projectionMatrix,c.matrixWorldInverse);
  const vis=[];scene.traverse(o=>{if(o.isMesh||o.isPoints){vis.push([o,o.material,o.visible]);const d=o.userData.depth;const ok=d&&o.visible&&(!o.userData.sh||o.userData.sh.includes(which));if(ok)o.material=d;else o.visible=false;}});
  const keep=[U.uShN.value,U.uShF.value];if(which==='N')U.uShN.value=null;else U.uShF.value=null;
  r.setRenderTarget(rt);r.clear(true,true,false);r.render(scene,c);U.uShN.value=keep[0];U.uShF.value=keep[1];vis.forEach(([o,m,v])=>{o.material=m;o.visible=v;});}
 // one picture inside the film frame
 sub(scene,cam,i,n,lens,scale){const r=this.r;U.uSub.value=i;r.setRenderTarget(this.main);r.setClearColor(0,0);r.clear(true,true,false);r.render(scene,cam);
  const k=this.mInk.uniforms;k.c.value=this.main.textures[0];k.n.value=this.main.textures[1];k.near.value=cam.near;k.far.value=cam.far;k.w.value=scale;this.quad(this.mInk,this.ink);
  const d=this.mDof.uniforms;d.a.value=this.acc[0].texture;d.fd.value=lens.fd;d.ap.value=lens.apPx;d.wt.value=1/n;d.sc.value=Math.min(lens.max,lens.maxPx*1.6/Math.sqrt(n));d.rot.value=i*1.7;if(i===0){r.setRenderTarget(this.acc[0]);r.setClearColor(0,0);r.clear(true,false,false);}
  this.quad(this.mDof,this.acc[1]);this.acc.reverse();}
 finish(o){this.mCopy.uniforms.c.value=this.acc[0].texture;this.quad(this.mCopy,this.res);
  let src=this.res;this.mDown.uniforms.th.value=o.th??1;for(let i=0;i<this.blo.length;i++){this.mDown.uniforms.c.value=src.texture;this.mDown.uniforms.px.value.set(1/src.width,1/src.height);this.quad(this.mDown,this.blo[i][0]);this.mDown.uniforms.th.value=0;src=this.blo[i][0];}
  let up=this.blo[this.blo.length-1][0];for(let i=this.blo.length-2;i>=0;i--){const u=this.mUp.uniforms;u.c.value=up.texture;u.b.value=this.blo[i][0].texture;u.px.value.set(1/up.width,1/up.height);u.k.value=o.spread??.85;this.quad(this.mUp,this.blo[i][1]);up=this.blo[i][1];}
  const f=this.mFin.uniforms;f.r.value=this.ray[0].texture;const rs=o.ray||0;if(rs>0){this.mMask.uniforms.c.value=this.res.texture;this.mMask.uniforms.sp.value.copy(o.sp);this.quad(this.mMask,this.ray[0]);for(const L of [.55,.16]){this.mRay.uniforms.c.value=this.ray[0].texture;this.mRay.uniforms.sp.value.copy(o.sp);this.mRay.uniforms.L.value=L;this.quad(this.mRay,this.ray[1]);this.ray.reverse();}f.r.value=this.ray[0].texture;f.rayCol.value.copy(o.rayCol).multiplyScalar(rs);}else f.rayCol.value.set(0,0,0);
  f.c.value=this.res.texture;f.b.value=up.texture;f.bl.value=o.bloom??.1;f.ex.value=o.ex??1;f.sa.value=o.sa??1.08;f.co.value=o.co??.35;f.vig.value=o.vig??.4;f.seed.value=o.seed||0;f.fade.value=o.fade??1;if(o.lift)f.lift.value.set(...o.lift);if(o.gain)f.gain.value.set(...o.gain);this.quad(this.mFin,null);}
}
