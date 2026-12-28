// The land: ridged noise, ledges, 100,000 raindrops of erosion, sun shadows baked over the height map.
import {rng} from './models.js';
export const MAP=768,N=1024;
// The maps. The ridge is a long pass; the others are square arenas, the same from both ends, so a duel is fair.
export const MAPS=[
 {id:'ridge',name:'چیایێ سەرمایێ',info:'ڕێکا چیای، بەفر و مژ',snow:1,az:-46,el:15,fog:.35,sun:[8.6,5.1,2.45],up:[.52,.80,1.38],dn:[.30,.36,.50],hz:[.62,.42,.24],gc:[1,1,1],rc:[1,1,1],exp:.55,trees:1},
 {id:'yard',name:'کارگەه',info:'کۆنتەینەر و برجەکێ بلند',arena:1,seed:3,hill:34,rough:26,snow:1,az:35,el:27,fog:.16,sun:[8.8,7.2,5.0],up:[.62,.86,1.22],dn:[.34,.37,.44],hz:[.30,.30,.28],gc:[1,1,1],rc:[1,1,1],exp:.52,trees:.5},
 {id:'village',name:'گوند',info:'خانی، کۆلان و سەربان',arena:1,seed:11,hill:26,rough:30,snow:1,az:118,el:11,fog:.24,sun:[9.4,4.3,1.75],up:[.56,.66,1.18],dn:[.34,.32,.42],hz:[.85,.42,.24],gc:[1,1,1],rc:[1,1,1],exp:.58,trees:1},
 {id:'desert',name:'بیابان',info:'دیوارێن کەڤن د ناڤ خیزی دا',arena:1,seed:29,hill:24,rough:34,snow:0,az:-120,el:40,fog:.05,sun:[8.6,7.1,5.0],up:[.50,.66,.92],dn:[.50,.34,.19],hz:[.18,.14,.08],gc:[.62,.36,.18],rc:[1.7,.95,.52],exp:.44,trees:0}];
export const HALF=27;
export const CZ=-56;
const FLOOR=1.8;
let cur=MAPS[0];
export const setMap=i=>cur=MAPS[i]||MAPS[0];
export const pathX=z=>Math.sin(z*.021)*7,pathY=z=>-z*.035+Math.sin(z*.05)*.6;
const P=new Uint8Array(512);{const r=rng(7),a=[...Array(256).keys()];for(let i=255;i>0;i--){const j=r()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]];}for(let i=0;i<512;i++)P[i]=a[i&255];}
const gr=(h,x,y)=>{switch(h&7){case 0:return x+y;case 1:return x-y;case 2:return -x+y;case 3:return -x-y;case 4:return 1.4*x;case 5:return -1.4*x;case 6:return 1.4*y;default:return -1.4*y;}};
export function noise(x,y){const X=Math.floor(x),Y=Math.floor(y),i=X&255,j=Y&255;x-=X;y-=Y;const u=x*x*x*(x*(x*6-15)+10),v=y*y*y*(y*(y*6-15)+10),A=P[i]+j,B=P[i+1]+j;const a=gr(P[A],x,y),b=gr(P[B],x-1,y),c=gr(P[A+1],x,y-1),d=gr(P[B+1],x-1,y-1);return a+(b-a)*u+(c+(d-c)*u-a-(b-a)*u)*v;}
const ss=(a,b,x)=>{x=Math.min(1,Math.max(0,(x-a)/(b-a)));return x*x*(3-2*x);};
const ridged=(x,y,o)=>{let a=.5,s=0,p=1;for(let i=0;i<o;i++){let n=1-Math.abs(noise(x,y));n*=n;s+=a*n*p;p=Math.min(1,n*1.6);a*=.5;const t=x*2.03+17;y=y*2.03-9;x=t;}return s;};
const outD=(x,z)=>Math.hypot(Math.max(0,Math.abs(x)-HALF),Math.max(0,Math.abs(z-CZ)-HALF));
function arena(x,z,oct){const o=cur.seed*31.7,q=outD(x,z),m=ss(3,30,q),fl=FLOOR+noise(x*.06+o,z*.06)*.24+noise(x*.3+o,z*.3)*.10;if(m<=0)return[fl,fl];
 const a=cur.az*Math.PI/180,l=Math.hypot(x,z-CZ),k=1-.8*ss(-.1,.75,(x*Math.sin(a)-(z-CZ)*Math.cos(a))/l),R=Math.max(0,q-3),big=cur.hill*(1-Math.exp(-R/60))*k; // lower hills where the sun stands
 const wx=x+noise(x*.012+o,z*.012)*22,wz=z+noise(x*.012+40+o,z*.012)*22,far=ss(330,900,l),G=(n)=>(ridged(wx*.0085+o,wz*.0085,n)-.38)*cur.rough*(.35+.65*k);
 let H=fl+m*(big+G(oct));if(far>0){const p=ridged(x*.0016+3+o,z*.0016+8,oct);H=H*(1-far)+far*(-40+p*p*330*(cur.snow?.8:.4));}
 const lo=fl+m*(big+G(2));return[H,lo*(1-far)+H*far];}
export const mask=(x,z)=>{if(cur.arena)return ss(3,30,outD(x,z));const d=x-pathX(Math.max(-150,Math.min(40,z)));return Math.max(ss(17,40,d),ss(19,42,-d),ss(-128,-175,z),ss(16,60,z));};
export function base(x,z,oct=7){
 if(cur.arena)return arena(x,z,oct);
 const zc=Math.max(-150,Math.min(40,z)),d=x-pathX(zc),m=mask(x,z),cy=pathY(zc);
 let h=cy+noise(x*.09,z*.09)*.35+noise(x*.3,z*.3)*.10+ss(8,18,Math.abs(d))*.7;
 if(m<=0)return[h,h];
 const R=Math.max(0,d-16),L=Math.max(0,-d-19);
 let big=R>0?95*(1-Math.exp(-R/85)):-120*(1-Math.exp(-L/110));
 const F=Math.max(0,-z-128),K=Math.max(0,z-22);big+=(F>0?70*(1-Math.exp(-F/110))*ss(-60,40,d):0)+(K>0?60*(1-Math.exp(-K/90))*ss(-60,40,d):0);
 const wx=x+noise(x*.012,z*.012)*22,wz=z+noise(x*.012+40,z*.012)*22,rg=ridged(wx*.0085,wz*.0085,oct);
 const far=ss(330,900,Math.hypot(x,z+50)),lo=h+m*(big+(ridged(wx*.0085,wz*.0085,2)-.35)*34);
 let H=h+m*(big+(rg-.42)*(50+far*70));
 if(far>0){const q=ridged(x*.0016+3,z*.0016+8,oct);H=H*(1-far)+far*(-40+q*q*330);}
 return[H,lo*(1-far)+H*far];}
export async function buildLand(tick){
 const h=new Float32Array(N*N),lo=new Float32Array(N*N),pr=new Float32Array(N*N),c=MAP/N;
 for(let j=0;j<N;j++){for(let i=0;i<N;i++){const x=(i+.5)*c-MAP/2,z=(j+.5)*c-MAP/2,[a,b]=base(x,z),m=mask(x,z),k=j*N+i;let H=a;
   if(m>.2){const T=5.5,w=(H+noise(x*.05,z*.05)*5)/T,f=w-Math.floor(w);H+=((Math.floor(w)+ss(.35,.95,f))-w)*T*.55*ss(.2,.7,m);}
   h[k]=H;lo[k]=b;pr[k]=1-ss(.0,.35,m);}
  if(j%64===0)await tick(0,j/N);}
 const h0=h.slice(),r=rng(99),DROPS=100000,g=[0,0,0];
 const grad=(x,y)=>{const i=x|0,j=y|0,u=x-i,v=y-j,k=j*N+i,a=h[k],b=h[k+1],d=h[k+N],e=h[k+N+1];g[0]=((b-a)*(1-v)+(e-d)*v);g[1]=((d-a)*(1-u)+(e-b)*u);g[2]=a*(1-u)*(1-v)+b*u*(1-v)+d*(1-u)*v+e*u*v;};
 const add=(x,y,q)=>{const i=x|0,j=y|0,u=x-i,v=y-j,k=j*N+i;h[k]+=q*(1-u)*(1-v);h[k+1]+=q*u*(1-v);h[k+N]+=q*(1-u)*v;h[k+N+1]+=q*u*v;};
 for(let n=0;n<DROPS;n++){let x=2+r()*(N-5),y=2+r()*(N-5),dx=0,dy=0,sp=1,w=1,s=0;
  for(let l=0;l<44;l++){grad(x,y);const o=g[2],ox=x,oy=y;dx=dx*.08-g[0]*.92;dy=dy*.08-g[1]*.92;const q=Math.hypot(dx,dy);if(q<1e-5)break;dx/=q;dy/=q;x+=dx;y+=dy;if(x<2||y<2||x>N-4||y>N-4)break;grad(x,y);const dh=g[2]-o,cap=Math.max(-dh,.01)*sp*w*2.2;
   if(s>cap||dh>0){const a=dh>0?Math.min(dh,s):(s-cap)*.3;s-=a;add(ox,oy,a);}else{const a=Math.min((cap-s)*.28,-dh*.8);s+=a;add(ox,oy,-a*.6);add(ox+1,oy,-a*.1);add(ox-1,oy,-a*.1);add(ox,oy+1,-a*.1);add(ox,oy-1,-a*.1);}
   sp=Math.min(4,Math.sqrt(Math.max(.01,sp*sp-dh*2)));w*=.97;}
  if(n%8000===0)await tick(1,n/DROPS);}
 for(let k=0;k<N*N;k++){h[k]=h[k]*(1-pr[k])+h0[k]*pr[k];if(pr[k]<1){const i=k%N,j=k/N|0,x=i*c,z=j*c,cr=1-Math.abs(noise(x*.19+3,z*.19)),c2=1-Math.abs(noise(x*.43,z*.43+8));h[k]-=(1-pr[k])*(ss(.86,1,cr)*1.5+ss(.84,1,c2)*.5);h[k]+=(1-pr[k])*noise(x*.6,z*.6)*.35;}lo[k]=lo[k]*(1-pr[k])+h[k]*pr[k];}
 const L={h,lo};
 L.at=(x,z,a=h)=>{let u=(x/MAP+.5)*N-.5,v=(z/MAP+.5)*N-.5;u=Math.max(0,Math.min(N-2,u));v=Math.max(0,Math.min(N-2,v));const i=u|0,j=v|0,p=u-i,q=v-j,k=j*N+i;return(a[k]*(1-p)+a[k+1]*p)*(1-q)+(a[k+N]*(1-p)+a[k+N+1]*p)*q;};
 L.ny=(x,z)=>{const e=1.2,a=L.at(x+e,z)-L.at(x-e,z),b=L.at(x,z+e)-L.at(x,z-e);return 2*e/Math.hypot(a,b,2*e);};
 return L;}
// highest shadow line above every point: walk from each point towards the sun over the height map
export function sunHeights(L,sun){const M=512,o=new Float32Array(M*M),c=MAP/M,f=Math.hypot(sun[0],sun[2]),dx=sun[0]/f,dz=sun[2]/f,t=sun[1]/f;for(let j=0;j<M;j++)for(let i=0;i<M;i++){const x=(i+.5)*c-MAP/2,z=(j+.5)*c-MAP/2;let m=-999;for(let s=3;s<330;s+=1.5+s*.03){const X=x+dx*s,Z=z+dz*s;if(Math.abs(X)>380||Math.abs(Z)>380)break;const q=L.at(X,Z)-s*t;if(q>m)m=q;}o[j*M+i]=m;}return o;}
