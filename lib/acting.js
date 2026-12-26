// Helpers for acting: neutral poses, blinking, and a walk that is built from footfalls (a foot never slides, the body follows the feet).
import {ss,lerp,clamp,n2,K} from './m.js';
export const nz=(t,f,s)=>n2(t*f,s*7.7,s)*2-1;
export const mix=(A,B,k)=>A.map((v,i)=>v+(B[i]-v)*k);
export const rotY=(a,x,z)=>[x*Math.cos(a)+z*Math.sin(a),-x*Math.sin(a)+z*Math.cos(a)];
export const blink=(t,a)=>{let m=0;for(const b of a)m=Math.max(m,1-Math.abs(t-b)/.072);return clamp(m)*1.03;};
export const blinks=(t,seed,every=3.1)=>{const k=Math.floor(t/every),b=(k+.2+.6*n2(k*1.7,seed*3.1,seed))*every;return clamp(1-Math.abs(t-b)/.075)*1.03;};
// a hanging arm in the space of the chest, x points away from the body
export const HANG=(S,o={})=>{const L=S.J.ua+S.J.fa;return {w:[L*(o.x??S.hang??.16),-L*(o.y??.93),L*(o.z??.10)],p:[.35,-.1,-1],hx:[.06,-1,.18],back:[1,.05,.25],curl:[.22,.26,.30,.34,.2],spread:.15,up:0,...(o.a||{})};};
export const FACE=(o={})=>({eye:[[o.gx??0,o.gy??0,Math.max(o.lid??.10,o.bl??0),o.ir??1],[o.gx??0,o.gy??0,Math.max(o.lidR??o.lid??.10,o.bl??0),o.ir??1]],brow:[[(o.by??0)+(o.ba??0),o.bt??0,o.bc??0,0],[(o.by??0)-(o.ba??0),o.bt??0,o.bc??0,0]],talk:o.talk||[0,.4,0,0],talk2:[o.smile??.1,0,0,1],face:[0,o.big??1,0,o.under??0]});
export const STAND=(S,o={})=>{const J=S.J;return {pel:[0,J.pel[1]-.004,0,0,0,0],spi:[.03,0,0],head:[.02,o.hy||0,0],fL:[J.hipX*1.05,0,0,0,.14,0],fR:[-J.hipX*1.05,0,0,0,-.14,0],aL:HANG(S),aR:HANG(S),...FACE(o)};};
// F: [{s:1|-1 (left, right), a:start of the swing, b:landing, x,z,yaw}], begin: {L:[x,z,yaw],R:[x,z,yaw]}. o: h = lift, wide pitch, sw = body sway
export function gait(F,begin,o={}){const side=[1,-1].map(s=>{const st=s>0?begin.L:begin.R;const l=[{a:-1e9,b:-1e9,x:st[0],z:st[1],yaw:st[2]||0,y:st[3]||0}];F.filter(f=>f.s===s).forEach(f=>l.push({y:0,yaw:0,...f}));return l;});
 const foot=(i,t)=>{const l=side[i];let k=0;while(k+1<l.length&&t>=l[k+1].a)k++;const c=l[k];if(k===0||t>=c.b){const n=l[k+1];const pre=n?ss(n.a-.16*(o.slow||1),n.a,t):0;return {x:c.x,z:c.z,y:c.y,yaw:c.yaw,p:(o.heel??.35)*pre*pre,air:0,land:k?t-c.b:9};}const q=l[k-1],u=clamp((t-c.a)/(c.b-c.a)),e=u*u*(3-2*u);const h=(c.h??o.h??.05)*Math.sin(Math.PI*Math.pow(u,.85));const pt=lerp((o.heel??.35),-(o.toe??.22),ss(.05,.75,u))*(1-ss(.86,1,u));return {x:lerp(q.x,c.x,e),z:lerp(q.z,c.z,e),y:lerp(q.y,c.y,e)+h,yaw:lerp(q.yaw,c.yaw,e),p:pt,air:Math.sin(Math.PI*u),land:-1};};
 const raw=t=>{const L=foot(0,t),R=foot(1,t);const wl=1-L.air*.94,wr=1-R.air*.94,s=wl+wr;return [(L.x*wl+R.x*wr)/s,(L.z*wl+R.z*wr)/s,(L.yaw+R.yaw)/2,(L.y*wl+R.y*wr)/s];};
 return t=>{const L=foot(0,t),R=foot(1,t);const W=o.win||.20;let c=[0,0,0,0],n=0;for(let i=-4;i<=4;i++){const g=Math.exp(-(i*i)/6);const r=raw(t+(o.lead||0)+W*i/4);c=c.map((v,k)=>v+r[k]*g);n+=g;}c=c.map(v=>v/n);return {L,R,c};};}
// feet of gait() as the pose arrays of solve(), heel lift keeps the toes on the ground
export const feet=(g,ank,gy)=>['L','R'].map(k=>{const f=g[k];const y=f.y+gy(f.x,f.z)+(f.p>0?Math.sin(f.p)*ank:Math.sin(-f.p)*ank*.55);return [f.x,y,f.z,f.p,f.yaw,0];});
