// Small maths: random, noise, easing, keyed tracks, colours.
export const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x, lerp=(a,b,t)=>a+(b-a)*t, sat=x=>clamp(x);
export const ss=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*(3-2*t);};
export const sss=(a,b,x)=>{const t=sat((x-a)/(b-a));return t*t*t*(t*(t*6-15)+10);};
export function rng(seed){let a=seed>>>0;return()=>{a=(a+0x6D2B79F5)|0;let t=Math.imul(a^(a>>>15),1|a);t=(t+Math.imul(t^(t>>>7),61|t))^t;return((t^(t>>>14))>>>0)/4294967296;};}
export function h2(x,y,s=0){let h=Math.imul(x|0,374761393)+Math.imul(y|0,668265263)+Math.imul(s|0,1274126177);h=Math.imul(h^(h>>>13),1274126177);return((h^(h>>>16))>>>0)/4294967296;}
export function h3(x,y,z,s=0){return h2(x+Math.imul(z|0,57),y+Math.imul(z|0,131),s);}
export function n2(x,y,s=0){const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*u*(u*(u*6-15)+10);v=v*v*v*(v*(v*6-15)+10);
  return lerp(lerp(h2(i,j,s),h2(i+1,j,s),u),lerp(h2(i,j+1,s),h2(i+1,j+1,s),u),v);}
export function n3(x,y,z,s=0){const k=Math.floor(z);let w=z-k;w=w*w*(3-2*w);const f=(q)=>{const i=Math.floor(x),j=Math.floor(y);let u=x-i,v=y-j;u=u*u*(3-2*u);v=v*v*(3-2*v);
  return lerp(lerp(h3(i,j,q,s),h3(i+1,j,q,s),u),lerp(h3(i,j+1,q,s),h3(i+1,j+1,q,s),u),v);};return lerp(f(k),f(k+1),w);}
export function fbm2(x,y,o=4,s=0){let a=.5,r=0,n=0;for(let i=0;i<o;i++){r+=a*n2(x,y,s+i);n+=a;a*=.5;const X=x*1.62-y*1.18+7.3;y=x*1.18+y*1.62+3.1;x=X;}return r/n;}
// keyed track: [[time,value,ease?],...]; value number or array. ease of a key = how the way TO that key moves.
const E={lin:t=>t,s:t=>t*t*(3-2*t),ss:t=>t*t*t*(t*(t*6-15)+10),in:t=>t*t,in3:t=>t*t*t,out:t=>1-(1-t)*(1-t),out3:t=>1-(1-t)**3,back:t=>{const c=1.70158;return 1+(c+1)*(t-1)**3+c*(t-1)**2;},hold:t=>t<1?0:1,
  el:t=>t<=0?0:t>=1?1:1+Math.pow(2,-9*t)*Math.sin((t*9-.75)*2.0944)};
export function K(keys,t){if(t<=keys[0][0])return keys[0][1];const n=keys.length;if(t>=keys[n-1][0])return keys[n-1][1];
  let i=1;while(keys[i][0]<t)i++;const a=keys[i-1],b=keys[i];const u=E[b[2]||'s']((t-a[0])/(b[0]-a[0]));
  return Array.isArray(a[1])?a[1].map((v,k)=>lerp(v,b[1][k],u)):lerp(a[1],b[1],u);}
// smooth spline through keys (monotone-ish cubic with time-aware tangents), for cameras. tension 0..1
export function spline(keys,t){const n=keys.length;if(t<=keys[0][0])return keys[0][1].slice();if(t>=keys[n-1][0])return keys[n-1][1].slice();
  let i=1;while(keys[i][0]<t)i++;const A=keys[i-1],B=keys[i],P=keys[i-2],N=keys[i+1];const h=B[0]-A[0],u=(t-A[0])/h;const u2=u*u,u3=u2*u;
  const slope=(p,c,q,k)=>{if(c[2]==='stop')return 0;if(!p||!q)return 0;const d0=(c[1][k]-p[1][k])/(c[0]-p[0]),d1=(q[1][k]-c[1][k])/(q[0]-c[0]);
    if(d0*d1<=0)return 0;const w1=2*(q[0]-c[0])+(c[0]-p[0]),w2=(q[0]-c[0])+2*(c[0]-p[0]);return (w1+w2)/(w1/d0+w2/d1);};
  return A[1].map((a,k)=>{const b=B[1][k],m0=slope(P,A,B,k)*h,m1=slope(A,B,N,k)*h;return(2*u3-3*u2+1)*a+(u3-2*u2+u)*m0+(-2*u3+3*u2)*b+(u3-u2)*m1;});}
export const lin=c=>c<=.04045?c/12.92:Math.pow((c+.055)/1.055,2.4);
export const hex=(s,k=1)=>[1,3,5].map(i=>lin(parseInt(s.slice(i,i+2),16)/255)*k);
export const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul=(a,k)=>[a[0]*k,a[1]*k,a[2]*k],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],len=a=>Math.hypot(a[0],a[1],a[2]),
  norm=a=>{const l=len(a)||1;return[a[0]/l,a[1]/l,a[2]/l];},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mixv=(a,b,t)=>a.map((v,i)=>lerp(v,b[i],t));
// speech: the mouth goes to every shape a little before its sound; closed lips really close
export function speak(M,lines,t){let V=[0,.4,0,0],on=0;for(const [id,at] of lines){const u=t-at,a=M[id];if(u<-.15||u>a[a.length-1][4]+.25)continue;on=1;let was=0;for(const p of a){const c=p[0]<.01;const k=ss(p[4]-(c?.050:was?.022:.060),p[4]+(c?.002:was?.034:.026),u);was=c;if(k<=0)break;V=V.map((v,i)=>lerp(v,p[i],k));}}return [...V,on];}
