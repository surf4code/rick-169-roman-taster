// Sculpting with distance fields: shapes melt into each other, then one smooth mesh is pulled out (surface nets) with exact normals.
const {sqrt,abs,min,max,hypot}=Math;
export const smin=(a,b,k)=>{const h=max(k-abs(a-b),0)/k;return min(a,b)-h*h*k*.25;},smax=(a,b,k)=>-smin(-a,-b,k);
export const sph=(x,y,z,r)=>hypot(x,y,z)-r;
export const ell=(x,y,z,a,b,c)=>{const k0=sqrt((x/a)**2+(y/b)**2+(z/c)**2),k1=sqrt((x/(a*a))**2+(y/(b*b))**2+(z/(c*c))**2);return k1<1e-9?-min(a,b,c):k0*(k0-1)/k1;};
export const box=(x,y,z,a,b,c,r)=>{const qx=abs(x)-a+r,qy=abs(y)-b+r,qz=abs(z)-c+r;return hypot(max(qx,0),max(qy,0),max(qz,0))+min(max(qx,qy,qz),0)-r;};
// capsule with two radii; returns [distance, parameter 0..1]
export const cone=(x,y,z,A,B,ra,rb)=>{const bx=B[0]-A[0],by=B[1]-A[1],bz=B[2]-A[2],px=x-A[0],py=y-A[1],pz=z-A[2];const h=Math.min(1,Math.max(0,(px*bx+py*by+pz*bz)/(bx*bx+by*by+bz*bz)));return hypot(px-bx*h,py-by*h,pz-bz*h)-(ra+(rb-ra)*h);};
export const torus=(x,y,z,R,r)=>hypot(hypot(x,z)-R,y)-r;
export function mesh(f,lo,hi,c){const nx=Math.ceil((hi[0]-lo[0])/c)+1,ny=Math.ceil((hi[1]-lo[1])/c)+1,nz=Math.ceil((hi[2]-lo[2])/c)+1;const D=new Float32Array(nx*ny*nz);
 // coarse pass first, fine only near the surface
 const S=4,far=c*S*1.05;for(let k=0;k<nz;k+=S)for(let j=0;j<ny;j+=S)for(let i=0;i<nx;i+=S){const x=lo[0]+(i+S/2)*c,y=lo[1]+(j+S/2)*c,z=lo[2]+(k+S/2)*c;const d=f(x,y,z);const skip=abs(d)>far*1.9;for(let kk=k;kk<min(k+S,nz);kk++)for(let jj=j;jj<min(j+S,ny);jj++)for(let ii=i;ii<min(i+S,nx);ii++)D[(kk*ny+jj)*nx+ii]=skip?d:f(lo[0]+ii*c,lo[1]+jj*c,lo[2]+kk*c);}
 const id=new Int32Array(nx*ny*nz).fill(-1),P=[],I=[];const at=(i,j,k)=>D[(k*ny+j)*nx+i];
 for(let k=0;k<nz-1;k++)for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){let m=0,sx=0,sy=0,sz=0,n=0;const v=[at(i,j,k),at(i+1,j,k),at(i,j+1,k),at(i+1,j+1,k),at(i,j,k+1),at(i+1,j,k+1),at(i,j+1,k+1),at(i+1,j+1,k+1)];for(let q=0;q<8;q++)if(v[q]<0)m|=1<<q;if(m===0||m===255)continue;
  const e=(a,b)=>{if((v[a]<0)===(v[b]<0))return;const t=v[a]/(v[a]-v[b]);const ax=a&1,ay=a>>1&1,az=a>>2&1;sx+=ax+((b&1)-ax)*t;sy+=ay+((b>>1&1)-ay)*t;sz+=az+((b>>2&1)-az)*t;n++;};e(0,1);e(2,3);e(4,5);e(6,7);e(0,2);e(1,3);e(4,6);e(5,7);e(0,4);e(1,5);e(2,6);e(3,7);id[(k*ny+j)*nx+i]=P.length/3;P.push(lo[0]+(i+sx/n)*c,lo[1]+(j+sy/n)*c,lo[2]+(k+sz/n)*c);}
 const q=(a,b,cc,d,fl)=>{if(a<0||b<0||cc<0||d<0)return;fl?I.push(a,b,cc,a,cc,d):I.push(a,cc,b,a,d,cc);};const ix=(i,j,k)=>id[(k*ny+j)*nx+i];
 for(let k=1;k<nz-1;k++)for(let j=1;j<ny-1;j++)for(let i=1;i<nx-1;i++){const a=at(i,j,k)<0;if(a!==(at(i+1,j,k)<0))q(ix(i,j-1,k-1),ix(i,j,k-1),ix(i,j,k),ix(i,j-1,k),a);if(a!==(at(i,j+1,k)<0))q(ix(i-1,j,k-1),ix(i-1,j,k),ix(i,j,k),ix(i,j,k-1),a);if(a!==(at(i,j,k+1)<0))q(ix(i-1,j-1,k),ix(i,j-1,k),ix(i,j,k),ix(i-1,j,k),a);}
 // slide onto the surface, exact normals
 const N=new Float32Array(P.length),h=c*.45;for(let v=0;v<P.length;v+=3){let x=P[v],y=P[v+1],z=P[v+2],gx=0,gy=1,gz=0;for(let it=0;it<2;it++){gx=f(x+h,y,z)-f(x-h,y,z);gy=f(x,y+h,z)-f(x,y-h,z);gz=f(x,y,z+h)-f(x,y,z-h);const l=hypot(gx,gy,gz)||1;gx/=l;gy/=l;gz/=l;if(it===0){const d=Math.max(-c*.7,Math.min(c*.7,f(x,y,z)*2*h/l*1));x-=gx*d;y-=gy*d;z-=gz*d;}}P[v]=x;P[v+1]=y;P[v+2]=z;N[v]=gx;N[v+1]=gy;N[v+2]=gz;}
 return {p:new Float32Array(P),n:N,i:new Uint32Array(I)};}
