// Things people carry or use. Every thing hangs on one bone of the person who holds it.
import {mesh,smin,smax,sph,ell,box,cone,torus} from './sdf.js';
import {B} from './hero.js';
const {abs,min,max,hypot,sin,cos,PI}=Math;
// Ruth's walking frame: origin on the ground in the middle of its four feet, she stands on the -z side
export const WG={gx:.232,gy:.815,gz:-.10};
export function addWalker(rig){const {addPart,skin,cc}=rig;const T=(x,y,z,a,b,r)=>cone(x,y,z,a,b,r,r);const r=.0125;
 const tube=(X,y,z)=>{const x=abs(X);let d=9;const A=[.262,.03,-.215],Bk=[.240,.745,-.165],C=[.232,.815,-.125],D=[.232,.815,.035],E=[.240,.745,.095],F=[.262,.03,.205];for(const [a,b] of [[A,Bk],[Bk,C],[C,D],[D,E],[E,F]])d=smin(d,T(x,y,z,a,b,r),.012);
  d=smin(d,T(x,y,z,[.249,.40,-.190],[.249,.40,.152],.0095),.008);d=min(d,T(x,y,z,[0,.62,.118],[.243,.62,.118],.0095));d=min(d,T(x,y,z,[0,.33,.160],[.251,.33,.160],.0095));
  d=smin(d,box(x-.243,y-.62,z-.118,.020,.022,.020,.006),.004);return d;};
 addPart('w_tube',skin(mesh(tube,[-.29,.02,-.24],[.29,.84,.23],cc(.0052)),()=>[[B.prop,1]]),rig.next(),`void main(){vec3 n=normalize(nn),v=normalize(uCam-p);vec3 c=vec3(.42,.45,.50);vec3 o=paint(c,n,p,1.,.05,.75);float b=smoothstep(.55,.8,n.y)+smoothstep(.35,.1,abs(n.y-.05))*.35;o+=(uSkyAmb*.30+uKeyCol*.12)*b;if(abs(r.y-.62)<.021&&abs(abs(r.x)-.243)<.022)o=paint(vec3(.10,.11,.13),n,p,1.,.05,.3);fin(o,1.);}`,{head:rig.head,ink:1.7});
 const soft=(X,y,z)=>{const x=abs(X);let d=T(x,y,z,[.232,.815,-.140],[.232,.815,.010],.0190);d+=.0016*sin(z*420);d=min(d,smax(T(x,y,z,[.262,.0,-.216],[.260,.060,-.212],.0195),-y,.004),smax(T(x,y,z,[.262,.0,.206],[.260,.060,.202],.0195),-y,.004));return d;};
 addPart('w_soft',skin(mesh(soft,[-.29,-.004,-.24],[.29,.84,.23],cc(.0046)),()=>[[B.prop,1]]),rig.next(),`void main(){vec3 c=r.y>.5?vec3(.42,.075,.045)*(.8+.3*smoothstep(-.2,.4,sin(r.z*420.))):vec3(.050,.045,.050)*(.8+.5*smoothstep(-.2,.4,sin(r.y*600.)));fin(sh(c,1.,.1),1.);}`,{head:rig.head,ink:1.7});
 // bicycle bell on the right hand grip, a little basket with a paper bag in front
 const bell=(x,y,z)=>{const X=x+.232,Y=y-.842,Z=z-.045;let d=smax(ell(X,Y,Z,.031,.024,.031),-Y-.002,.003);d=smin(d,smax(hypot(X,Z)-.0325,abs(Y+.002)-.0035,.002),.001);d=min(d,sph(X,Y-.025,Z,.0055));d=min(d,cone(X,Y,Z,[.020,-.006,-.022],[.045,-.004,-.034],.0042,.0060));return d;};
 addPart('w_bell',skin(mesh(bell,[-.28,.825,.0],[-.17,.880,.09],cc(.0019)),()=>[[B.prop,1]]),rig.next(),`void main(){vec3 n=normalize(nn);vec3 c=vec3(.60,.58,.52);vec3 o=paint(c,n,p,1.,.05,.9);o+=(uSkyAmb*.5+uKeyCol*.2)*smoothstep(.62,.80,dot(n,normalize(vec3(-.3,.8,.4))));fin(o,1.);}`,{head:rig.head,ink:1.5,back:.003});
 const bask=(x,y,z)=>{const X=x,Y=y-.555,Z=z-.205;const o=box(X,Y,Z,.150,.085,.075,.012);let d=smax(abs(o)-.0022,Y-.078,.002);const g=min(abs(((X/.030)%1+1)%1-.5),abs(((Y/.030)%1+1)%1-.5),0)*.030;const w=max(min(abs((((X+Z)/.026)%1+1)%1-.5)*.026-.0050,abs(((Y/.026)%1+1)%1-.5)*.026-.0050),-9);d=max(d,-max(-w,0)*0-(w>0?-w:0)*0+0*g+(abs(o)<.01?w:0));return min(d,abs(Y-.078)<.02?hypot(box(X,0,Z,.150,1,.075,.012),Y-.078)-.0048:9);};
 addPart('w_bask',skin(mesh(bask,[-.165,.46,.12],[.165,.645,.295],cc(.0036)),()=>[[B.prop,1]]),rig.next(),`void main(){fin(sh(vec3(.50,.36,.20)*(.8+.4*vn3(r*90.)),.9,0.),.9);}`,{head:rig.head,ink:1.2,back:.004});
 const bag=(x,y,z)=>{const X=x-.02,Y=y-.60,Z=z-.205;let d=box(X,Y,Z,.062+.006*sin(Y*40),.105,.045+.004*sin(Y*55+1),.012);d+=.004*sin(X*90+Y*40)*cos(Y*70-X*20);return smax(d,Y-.095-.010*sin(X*160),.002);};
 addPart('w_bag',skin(mesh(bag,[-.07,.48,.14],[.11,.72,.27],cc(.0034)),()=>[[B.prop,1]]),rig.next(),`void main(){vec3 c=vec3(.52,.34,.18)*(.82+.3*fbm3(r*40.,4));vec2 b=(r.xy-vec2(.02,.60))/.030;float d=length(b*vec2(1.,1.25));if(r.z>.2)c=mix(c,vec3(.36,.10,.05),smoothstep(.06,-.06,abs(d-.85)-.10)*.9+smoothstep(.05,-.05,max(d-.5,-b.y-.1))*.9);fin(sh(c,1.,0.),1.);}`,{head:rig.head,ink:1.6});}
