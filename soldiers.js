// The people in the game: a textured body bent by 15 joints, two hands on the gun, and a fall.
import * as THREE from 'three';
import {PEOPLE,HANDS} from './people.js';
const V3=THREE.Vector3,M4=THREE.Matrix4,Qn=THREE.Quaternion,clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
// 0 pelvis 1 chest 2 head | left 3 upper arm 4 forearm | right 5 6 | left 7 thigh 8 shin 9 foot | right 10 11 12 | hands 13 left 14 right
export const JOINTS=15;
const un=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
export const SK=PEOPLE.map(P=>{const o=P.j.map(q=>new V3(q[0],q[1],q[2])),inv=P.j.map(q=>new M4().set(q[3],q[6],q[9],q[0],q[4],q[7],q[10],q[1],q[5],q[8],q[11],q[2],0,0,0,1).invert()),d=(a,b)=>o[a].distanceTo(o[b]),r=(a,b)=>o[a].clone().sub(o[b]);
 return{inv,ankle:o[9].y,thigh:d(7,8),shin:d(8,9),hipL:r(7,0),hipR:r(10,0),spine:r(1,0),neck:r(2,1),shL:r(3,1),shR:r(5,1),up:d(3,4),fore:d(4,13)};});
const mesh=P=>{const mk=ix=>{const g=new THREE.BufferGeometry(),a=(n,v,k,z)=>g.setAttribute(n,new THREE.BufferAttribute(v,k,z)),n4=new Int8Array(un(P.n)),b=new Uint8Array(un(P.a)),ps=new Int16Array(un(P.p)),p=new Float32Array(ps.length),m=new Uint8Array(b.length*4),n=new Int8Array(n4.length);
  for(let i=0;i<p.length;i++)p[i]=ps[i]/1e4;for(let i=0;i<b.length;i++){n[i*4]=n4[i*4];n[i*4+1]=n4[i*4+1];n[i*4+2]=n4[i*4+2];m[i*4]=20+n4[i*4+3];m[i*4+1]=b[i];}
  a('position',p,3);a('normal',n,4,true);a('uv',new Uint16Array(un(P.u)),2,true);a('aBI',new Uint8Array(un(P.b)),4);a('aBW',new Uint8Array(un(P.w)),4,true);a('aPx',m,4);g.setIndex(new THREE.BufferAttribute(new Uint16Array(un(ix)),1));return g;};return[mk(P.i),mk(P.l)];};
export const bodies=()=>PEOPLE.map(mesh);
export const ownArms=()=>mesh(HANDS)[0];
async function sheets(key,size){const c=document.createElement('canvas');c.width=c.height=size;const x=c.getContext('2d',{willReadFrequently:true}),D=new Uint8Array(size*size*4*PEOPLE.length);
 for(let i=0;i<PEOPLE.length;i++){const im=new Image();im.src='data:image/webp;base64,'+PEOPLE[i][key];await im.decode();x.drawImage(im,0,0,size,size);D.set(x.getImageData(0,0,size,size).data,i*size*size*4);}
 const t=new THREE.DataArrayTexture(D,size,size,PEOPLE.length);t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null;};return t;}
export const skins=small=>Promise.all([sheets('c',small?512:1024),sheets('t',512)]);

const a=new V3(),b=new V3(),c=new V3(),d=new V3(),e=new V3(),f=new V3(),pole=new V3(),q1=new Qn(),q2=new Qn(),eu=new THREE.Euler(0,0,0,'YXZ'),ONE=new V3(1,1,1),t1=new M4(),t2=new M4(),root=new M4(),pose0=new M4();
const at=(out,par,o,rx,ry,rz)=>{t1.compose(o,q1.setFromEuler(eu.set(rx,ry,rz)),ONE);return out.multiplyMatrices(par,t1);};
const frame=(out,o,y,back)=>{e.copy(back).addScaledVector(y,-back.dot(y)).normalize();f.crossVectors(y,e);return out.makeBasis(f,y,e).setPosition(o);};
// shoulder -> elbow -> wrist, the elbow pushed towards the pole
function arm(M,i,h,K,S,W){d.copy(W).sub(S);const L=clamp(d.length(),.12,(K.up+K.fore)*.995);d.normalize();const k=(K.up*K.up-K.fore*K.fore+L*L)/(2*L),hh=Math.sqrt(Math.max(0,K.up*K.up-k*k));pole.addScaledVector(d,-pole.dot(d)).normalize();
 c.copy(S).addScaledVector(d,k).addScaledVector(pole,hh);b.copy(S).sub(c).normalize();frame(M[i],S,b,pole);b.copy(S).addScaledVector(d,L);b.subVectors(c,b).normalize();frame(M[i+1],c,b,pole);
 a.set(0,-K.fore,0).applyMatrix4(M[i+1]);M[h].setPosition(a);}
const hand=(y,x)=>{const Y=new V3(...y).normalize().negate(),X=new V3(...x);X.addScaledVector(Y,-X.dot(Y)).normalize();return new M4().makeBasis(X,Y,new V3().crossVectors(X,Y));};
const HR=hand([-.12,-.42,-.9],[1,0,0]),HL=hand([.80,.10,-.55],[.05,1,0]),HP=hand([.35,-.25,-.9],[-.8,.5,0]);
export function pose(p,K,G,el,time){const M=p.M,w=p.mv,s=Math.sin(p.ph),co=Math.cos(p.ph),am=p.aim,hf=p.hit,id=1-w,br=Math.sin(time*1.6+p.sd*9)*.012;
 root.compose(a.set(p.x,p.y,p.z),q1.setFromEuler(eu.set(0,p.yaw,0)),ONE);
 // which way the feet go: forwards, backwards or sideways, seen from the body; and how fast
 {const X=p.x-(p.ox??p.x),Z=p.z-(p.oz??p.z),v=Math.hypot(X,Z)*60;p.ox=p.x;p.oz=p.z;p.sv=(p.sv||0)+((v>12?0:v)-(p.sv||0))*.12;let F=1,A=0;if(v>.25&&v<12){const S=Math.sin(p.yaw),C=Math.cos(p.yaw),f=-(X*S+Z*C),r=X*C-Z*S;F=f<-.25*Math.hypot(f,r)?-1:1;A=clamp(Math.atan2(r*F,Math.abs(f)),-1,1);p.sw=(p.sw??1)+(F-(p.sw??1))*.14;p.hy=(p.hy||0)+(A-(p.hy||0))*.12;}}
 const run=clamp((p.sv-2)/2.4,0,1),sw=(p.sw??1)*(.50+.18*run),hy=(p.hy||0)*w,kb=.80+.55*run;
 const lf=(.07+sw*s)*w+.30*id,lk=(.17+kb*Math.max(0,co))*w+.34*id,rf=(.07-sw*s)*w-.15*id,rk=(.17+kb*Math.max(0,-co))*w+.24*id;
 const hip=K.ankle+Math.max(K.thigh*Math.cos(lf)+K.shin*Math.cos(lf-lk),K.thigh*Math.cos(rf)+K.shin*Math.cos(rf-rk))-.006;
 const tw=-.22-.30*am,pr=tw*.45*id+s*.12*w*(p.sw??1)-hy*.6,lean=-.10-(.08+.14*run)*w*(p.sw??1)-.10*am;at(M[0],root,a.set(0,hip,0),-.05*w,pr,co*.03*w);
 at(M[1],M[0],K.spine,lean+br+hf*.22,tw-pr+(p.hx||0)*hf*.8,0);
 // aiming, the cheek comes down to the stock
 at(M[2],root,a.copy(K.neck).add(b.set(.018*am,-.022*am,-.018*am)).applyMatrix4(M[1]).applyMatrix4(t2.copy(root).invert()),el*.75-.03-.06*am+hf*.25,Math.sin(time*.5+p.sd*20)*.22*(1-am)*id-.05*am,-.16*am);
 for(const[i,h,u,v,o]of[[7,K.hipL,lf,lk,.05],[10,K.hipR,rf,rk,-.05]]){at(M[i],root,a.set(h.x*Math.cos(hy)+h.z*Math.sin(hy),hip+h.y,h.z*Math.cos(hy)+h.x*Math.sin(hy)),u,-hy,-o*id);at(M[i+1],M[i],a.set(0,-K.thigh,0),-v,0,0);at(M[i+2],M[i+1],a.set(0,-K.shin,0),v-u-Math.max(0,i===7?co:-co)*.35*w,-tw*(i===7?0:.7)*-id+hy*.35,0);}
 // the gun: in the shoulder, or low across the chest
 a.copy(K.shR).add(b.set(-.050,.015+.085*am-.075*(1-am),-.095-.035*(1-am))).applyMatrix4(M[1]);q1.setFromEuler(eu.set(el,p.yaw,0));q2.setFromEuler(eu.set(-.50+s*.03*w,p.yaw+.66+co*.04*w,.10));q2.slerp(q1,am*am*(3-2*am));
 b.set(0,G.by,G.bz-p.heat*.03).applyQuaternion(q2);p.G.compose(a.sub(b),q2,ONE);
 t2.copy(p.G).multiply(HR);a.set(.030,.080,.012).applyMatrix4(t2);b.set(0,G.gy,G.gz).applyQuaternion(q2);M[14].copy(t2);const WR=a.clone().add(b);
 t2.copy(p.G).multiply(G.small?HP:HL);a.set(-.042,.070,0).applyMatrix4(t2);b.set(0,G.fy,G.fz).applyQuaternion(q2);M[13].copy(t2);const WL=a.clone().add(b);
 const cy=Math.cos(p.yaw),sy=Math.sin(p.yaw),side=(x,y,z)=>pole.set(cy*x+sy*z,y,-sy*x+cy*z);
 side(.75,-1,.25);arm(M,5,14,K,b.copy(K.shR).applyMatrix4(M[1]).clone(),WR);side(-.55,-1,.05);arm(M,3,13,K,b.copy(K.shL).applyMatrix4(M[1]).clone(),WL);
 p.mz.set(0,G.mz[0],G.mz[1]).applyMatrix4(p.G);}

// the player's own two arms, from shoulders beside the camera to the gun T. L: how far the left hand has left the gun, in gun space
export function viewArms(M,K,G,T,C,L){q2.setFromRotationMatrix(T);
 for(const[i,h,H,X,Y,Z,x,y,z,s]of[[5,14,HR,.030,.080,.012,0,G.gy,G.gz,1],[3,13,G.small?HP:HL,-.042,.070,0,L.x,G.fy+L.y,G.fz+L.z,-1]]){M[h].multiplyMatrices(T,H);const w=new V3(X,Y,Z).applyMatrix4(t2.copy(M[h]).setPosition(0,0,0)).add(b.set(x,y,z).applyMatrix4(T)),S=new V3(s*.20,-.27,.10).applyMatrix4(C);
  // never pulled off the gun: a shoulder that is too far away comes closer
  const r=(K.up+K.fore)*.97,l=S.distanceTo(w);if(l>r)S.lerp(w,1-r/l);pole.set(s*.8,-1,.2).transformDirection(C);arm(M,i,h,K,S,w);}}

// a body going down: knees give way, then it tips over and lies along the ground. dir 1 backwards, -1 forwards
export function fallStart(p,dir,slope){p.fall={dir,slope,M:p.M.map(m=>{const o=new V3(),q=new Qn();m.decompose(o,q,a);return[o,q];}),side:p.sd<.5?-1:1};}
export function fallPose(p,K){const F=p.fall,M=p.M,t=p.dead,k=clamp(t/.55,0,1),g=clamp((t-.10)/.62,0,1),th=g*g*(1.50-F.slope)+(t>.72?Math.sin(clamp((t-.72)/.22,0,1)*3.14)*-.05:0),D=F.dir,S=F.side,kn=k*(1-g*.45);
 t1.compose(a.set(p.x,p.y+.13*g,p.z),q1.setFromEuler(eu.set(0,p.yaw,0)),ONE);t2.makeRotationFromEuler(eu.set(th*D,0,0));root.multiplyMatrices(t1,t2);
 const lf=kn*(S>0?.85:.45),lk=kn*(S>0?1.35:.8),rf=kn*(S>0?.45:.85),rk=kn*(S>0?.8:1.35),q=D<0?.25:1,hip=K.ankle+Math.max(K.thigh*Math.cos(lf*q)+K.shin*Math.cos(lf*q-lk*q),K.thigh*Math.cos(rf*q)+K.shin*Math.cos(rf*q-rk*q));
 at(M[0],root,a.set(0,hip,0),-.12*k*D,S*.20*g,0);at(M[1],M[0],K.spine,(-.30*k+.32*g)*(D>0?1:.6),S*.12*g,S*.10*g);at(M[2],M[1],K.neck,(D>0?-.30:.25)*k+.2*g*D,S*.6*g,S*.12*g);
 for(const[i,h,u,v,o]of[[7,K.hipL,lf*q,lk*q,-1],[10,K.hipR,rf*q,rk*q,1]]){at(M[i],root,a.set(h.x,hip+h.y,h.z),u,o*-.25*g,o*.16*g);at(M[i+1],M[i],a.set(0,-K.thigh,0),-v,0,0);at(M[i+2],M[i+1],a.set(0,-K.shin,0),(v-u)*(1-g)-.45*g,o*-.5*g,0);}
 for(const[i,h,o,n]of[[3,K.shL,-1,13],[5,K.shR,1,14]]){const x=o===S?1.25:.55;at(M[i],M[1],h,D>0?.12:.25*k,0,o*(.15+x*g));at(M[i+1],M[i],a.set(0,-K.up,0),.55*k*(1-g*.5),0,o*.5*g*(o===S?-1:1));at(M[n],M[i+1],a.set(0,-K.fore,0),.15,0,0);}
 // from the last living pose into the fall
 const u=clamp(t/.30,0,1);if(u<1)for(let i=0;i<JOINTS;i++){M[i].decompose(a,q1,b);const[o,r]=F.M[i];a.lerpVectors(o,a,u);q2.copy(r).slerp(q1,u);M[i].compose(a,q2,ONE);}}
// joint matrices of one person into the picture that the graphics card reads
export function bones(D,row,p,K,sink){for(let i=0;i<JOINTS;i++){const m=pose0.multiplyMatrices(p.M[i],K.inv[i]).elements;let o=(row*JOINTS*3+i*3)*4;for(let r=0;r<3;r++){D[o++]=m[r];D[o++]=m[4+r];D[o++]=m[8+r];D[o++]=m[12+r]-(r===1?sink:0);}}}
