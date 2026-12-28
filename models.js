// Geometry built from code: a mesh builder with bevels, then rifle, gloves, robots, props, trees.
import * as THREE from 'three';
export function rng(s){return()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296;};}
const V=(x,y,z)=>new THREE.Vector3(x,y,z);
export class B{
 constructor(){this.p=[];this.n=[];this.c=[];this.m=[];this.u=[];this.M=new THREE.Matrix4();this.G=new THREE.Matrix4();this.col=[.5,.5,.5];this.mat=0;}
 mt(mat,r,g,b){this.mat=mat;this.col=[r,g,b];return this;}
 at(x=0,y=0,z=0,rx=0,ry=0,rz=0,s=1){this.M.compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(s,s,s)).premultiply(this.G);return this;}
 group(x=0,y=0,z=0,rx=0,ry=0,rz=0){this.G.compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)),V(1,1,1));return this;}
 tri(a,b,c,na,nb,nc,ea=0,eb=ea,ec=ea,ua,ub,uc){
  const fx=(b.y-a.y)*(c.z-a.z)-(b.z-a.z)*(c.y-a.y),fy=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z),fz=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  if(fx*(na.x+nb.x+nc.x)+fy*(na.y+nb.y+nc.y)+fz*(na.z+nb.z+nc.z)<0){[b,c]=[c,b];[nb,nc]=[nc,nb];[eb,ec]=[ec,eb];[ub,uc]=[uc,ub];}
  const t=V(),N=new THREE.Matrix3().setFromMatrix4(this.M);
  for(const[q,n,e,w]of[[a,na,ea,ua],[b,nb,eb,ub],[c,nc,ec,uc]]){t.copy(q).applyMatrix4(this.M);this.p.push(t.x,t.y,t.z);t.copy(n).applyMatrix3(N).normalize();this.n.push(t.x,t.y,t.z);this.c.push(...this.col);this.m.push(this.mat,e);this.u.push(w?w[0]:0,w?w[1]:0);}}
 quad(a,b,c,d,na,nb,nc,nd,e=[0,0,0,0],u=[]){this.tri(a,b,c,na,nb,nc,e[0],e[1],e[2],u[0],u[1],u[2]);this.tri(a,c,d,na,nc,nd,e[0],e[2],e[3],u[0],u[2],u[3]);}
 box(w,h,d,b=.003,plain=false){
  const H=[w/2,h/2,d/2];b=Math.min(b,H[0]*.8,H[1]*.8,H[2]*.8);const ax=['x','y','z'],mk=(n,u,v,hn,hu,hv)=>{const r=V();r[ax[n]]=hn;r[ax[u]]=hu;r[ax[v]]=hv;return r;};
  for(let n=0;n<3;n++)for(const s of[-1,1]){const u=(n+1)%3,v=(n+2)%3,N=mk(n,u,v,s,0,0),U=H[u]-b,W=H[v]-b,g=Math.min(3*b,U*.45,W*.45);
   const o=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>mk(n,u,v,s*H[n],i*U,j*W));
   if(plain){this.quad(...o,N,N,N,N);continue;}
   const q=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>mk(n,u,v,s*H[n],i*(U-g),j*(W-g)));this.quad(...q,N,N,N,N);
   for(let k=0;k<4;k++){const l=(k+1)%4;this.quad(q[k],q[l],o[l],o[k],N,N,N,N,[0,0,.75,.75]);}}
  if(plain)return this;
  for(let n=0;n<3;n++){const u=(n+1)%3,v=(n+2)%3;for(const i of[-1,1])for(const j of[-1,1]){const L=H[n]-b,Nu=mk(n,u,v,0,i,0),Nv=mk(n,u,v,0,0,j);
    this.quad(mk(n,u,v,-L,i*H[u],j*(H[v]-b)),mk(n,u,v,L,i*H[u],j*(H[v]-b)),mk(n,u,v,L,i*(H[u]-b),j*H[v]),mk(n,u,v,-L,i*(H[u]-b),j*H[v]),Nu,Nu,Nv,Nv,[1,1,1,1]);}}
  for(const i of[-1,1])for(const j of[-1,1])for(const k of[-1,1])this.tri(V(i*H[0],j*(H[1]-b),k*(H[2]-b)),V(i*(H[0]-b),j*H[1],k*(H[2]-b)),V(i*(H[0]-b),j*(H[1]-b),k*H[2]),V(i,0,0),V(0,j,0),V(0,0,k),1);
  return this;}
 lathe(pr,seg=24,smooth=false){ // profile of [radius, y]
  const ns=[];for(let i=0;i<pr.length-1;i++){const dr=pr[i+1][0]-pr[i][0],dy=pr[i+1][1]-pr[i][1],l=Math.hypot(dr,dy)||1;ns.push([dy/l,-dr/l,l]);}
  const vn=pr.map((_,i)=>{const a=ns[Math.max(i-1,0)],b=ns[Math.min(i,ns.length-1)];return[a[0]+b[0],a[1]+b[1]];});
  for(let i=0;i<pr.length-1;i++){const e=ns[i][2]<.006&&!smooth?1:0,A=smooth?vn[i]:ns[i],C=smooth?vn[i+1]:ns[i];
   for(let k=0;k<seg;k++){const t=k/seg*6.28318,w=(k+1)/seg*6.28318,c=Math.cos(t),s=Math.sin(t),c2=Math.cos(w),s2=Math.sin(w);
    const a=V(pr[i][0]*c,pr[i][1],pr[i][0]*s),b=V(pr[i][0]*c2,pr[i][1],pr[i][0]*s2),d=V(pr[i+1][0]*c,pr[i+1][1],pr[i+1][0]*s),f=V(pr[i+1][0]*c2,pr[i+1][1],pr[i+1][0]*s2);
    const na=V(A[0]*c,A[1],A[0]*s),nb=V(A[0]*c2,A[1],A[0]*s2),nd=V(C[0]*c,C[1],C[0]*s),nf=V(C[0]*c2,C[1],C[0]*s2);
    if(pr[i][0]>1e-6)this.tri(a,b,f,na,nb,nf,e);if(pr[i+1][0]>1e-6)this.tri(a,f,d,na,nf,nd,e);}}
  return this;}
 cyl(r,h,seg=20,b=.002,r2=r){return this.lathe([[0,-h/2],[r-b,-h/2],[r,-h/2+b],[r2,h/2-b],[r2-b,h/2],[0,h/2]],seg);}
 ball(r,seg=14,sy=1){const p=[];for(let i=0;i<=seg/2;i++){const a=-Math.PI/2+Math.PI*i/(seg/2);p.push([Math.max(0,Math.cos(a)*r),Math.sin(a)*r*sy]);}return this.lathe(p,seg,true);}
 tube(pts,r,seg=8,rf){ // swept circle
  let up=V(0,1,0);const R=[];for(let i=0;i<pts.length;i++){const a=pts[Math.max(0,i-1)],b=pts[Math.min(pts.length-1,i+1)],t=b.clone().sub(a).normalize();if(Math.abs(t.dot(up))>.95)up=Math.abs(t.x)<.9?V(1,0,0):V(0,0,1);const x=up.clone().cross(t).normalize(),y=t.clone().cross(x);up=y;const q=rf?rf(i/(pts.length-1)):r;R.push([...Array(seg+1)].map((_,k)=>{const w=k/seg*6.28318,n=x.clone().multiplyScalar(Math.cos(w)).addScaledVector(y,Math.sin(w));return[pts[i].clone().addScaledVector(n,q),n];}));}
  for(let i=0;i<R.length-1;i++)for(let k=0;k<seg;k++){const a=R[i][k],b=R[i][k+1],c=R[i+1][k+1],d=R[i+1][k];this.quad(a[0],b[0],c[0],d[0],a[1],b[1],c[1],d[1]);}
  for(const[i,s]of[[0,-1],[R.length-1,1]]){const t=pts[Math.min(i+1,pts.length-1)].clone().sub(pts[Math.max(i-1,0)]).normalize().multiplyScalar(s);for(let k=0;k<seg;k++)this.tri(pts[i],R[i][k][0],R[i][k+1][0],t,t,t);}
  return this;}
 ext(poly,d,b=.003){ // polygon in XY pushed along Z, bevelled on both sides
  const n=poly.length,P=poly.map(p=>new THREE.Vector2(...p));if(THREE.ShapeUtils.area(P)<0)P.reverse();
  const en=P.map((p,i)=>{const q=P[(i+1)%n],e=q.clone().sub(p).normalize();return new THREE.Vector2(e.y,-e.x);});
  const off=k=>P.map((p,i)=>{const a=en[(i+n-1)%n],c=en[i],m=a.clone().add(c),l=m.lengthSq()/2;return p.clone().addScaledVector(m,-k/Math.max(l,.3));});
  const I=off(b),J=off(b*4),F=THREE.ShapeUtils.triangulateShape(J,[]);
  for(const s of[-1,1]){const N=V(0,0,s),z=s*d/2,g=(v,zz)=>V(v.x,v.y,zz);for(const[a,c,e]of F)this.tri(g(J[a],z),g(J[c],z),g(J[e],z),N,N,N);
   for(let i=0;i<n;i++){const k=(i+1)%n,en3=V(en[i].x,en[i].y,0);this.quad(g(J[i],z),g(J[k],z),g(I[k],z),g(I[i],z),N,N,N,N,[0,0,.75,.75]);this.quad(g(I[i],z),g(I[k],z),g(P[k],z-s*b),g(P[i],z-s*b),N,N,en3,en3,[1,1,1,1]);}}
  for(let i=0;i<n;i++){const k=(i+1)%n,N=V(en[i].x,en[i].y,0),z=d/2-b;this.quad(V(P[i].x,P[i].y,-z),V(P[k].x,P[k].y,-z),V(P[k].x,P[k].y,z),V(P[i].x,P[i].y,z),N,N,N,N);}
  return this;}
 screw(r=.004){this.lathe([[r,0],[r,.0012],[r*.8,.002],[r*.45,.002],[r*.4,.0008],[0,.0008]],12);return this;}
 plane(w,h,u=[[0,0],[1,0],[1,1],[0,1]]){const N=V(0,0,1);this.quad(V(-w/2,-h/2,0),V(w/2,-h/2,0),V(w/2,h/2,0),V(-w/2,h/2,0),N,N,N,N,[0,0,0,0],u);return this;}
 get tris(){return this.p.length/9;}
 geo(){const g=new THREE.BufferGeometry(),f=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k));f('position',this.p,3);f('normal',this.n,3);f('uv',this.u,2);f('aCol',this.c,3);f('aM',this.m,2);return g;}
}
const SAND=[.32,.275,.165],DARK=[.05,.052,.057],POLY=[.035,.036,.038];
const curve=(...p)=>new THREE.CatmullRomCurve3(p.map(q=>V(...q)));

export function decalTexture(){const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.fillStyle='#000';x.font='700 150px Arial Narrow,Arial,sans-serif';x.textBaseline='middle';x.fillText('KEW 7',18,132);x.lineWidth=12;x.beginPath();x.moveTo(560,40);x.lineTo(536,70);x.lineTo(536,190);x.lineTo(560,220);x.stroke();x.font='700 118px Arial Narrow,Arial,sans-serif';x.fillText('10-4',580,100);x.font='700 40px Arial,sans-serif';x.fillText('RIDGE UNIT',582,196);x.fillRect(850,60,150,14);x.fillRect(850,90,110,14);x.fillRect(850,120,150,14);const t=new THREE.CanvasTexture(c);t.anisotropy=8;return t;}

export function rifle(){const R={};
 const b=new B(),side=(poly,w,x,y,z,bv=.003)=>b.at(x,y,z,0,Math.PI/2,0).ext(poly,w,bv); // polygon: x forward, y up
 // upper body
 b.mt(1,...SAND);side([[-.30,-.012],[-.285,.044],[.245,.044],[.262,.030],[.262,.006],[.10,-.004],[.085,-.022],[-.29,-.026]],.052,0,.01,0,.004);
 // side plates and recessed panels
 for(const s of[-1,1]){b.mt(1,.30,.255,.15);side([[-.285,-.020],[-.275,.012],[-.13,.012],[-.115,-.004],[-.115,-.020]],.006,s*.0275,.012,0,.0018);side([[-.10,-.012],[-.10,.018],[.035,.018],[.048,.006],[.048,-.012]],.006,s*.0275,.012,0,.0018);
  b.mt(2,...DARK);b.at(s*.0265,.034,-.02).box(.004,.010,.13,.001);
  for(let i=0;i<8;i++){b.mt(2,.02,.02,.022).at(s*.0262,.022,-.085-i*.0195,.28*s*0,0,0).box(.003,.024,.0085,.001);b.mt(1,...SAND).at(s*.0275,.022,-.0753-i*.0195).box(.0045,.028,.0085,.0014);}
  b.mt(2,.09,.09,.095);for(const[y,z]of[[.018,.27],[-.004,.24],[.018,.14],[-.004,.125],[.022,-.045],[.004,-.03],[.024,.09],[.004,-.23],[.036,-.235],[.004,-.08]])b.at(s*.0305,y,z,0,0,-s*Math.PI/2).screw(.0042);
  b.mt(15,.02,.02,.02);b.at(s*.0309,.018,s<0?.035:.04,0,s*Math.PI/2,0).plane(.13,.0325);}
 // rear butt, rubber pad
 b.mt(2,...POLY);side([[-.325,-.082],[-.325,.040],[-.298,.046],[-.296,-.070]],.046,0,.004,0,.005);for(let i=0;i<9;i++)b.at(0,-.066+i*.0125,.331).box(.040,.007,.008,.002);
 // lower rear housing
 b.mt(1,.27,.23,.135);side([[-.298,-.026],[-.296,-.075],[-.20,-.070],[-.185,-.040],[-.03,-.036],[-.02,-.020]],.046,0,.01,0,.004);
 // handguard underside
 b.mt(2,...POLY);side([[.09,-.006],[.085,-.030],[.235,-.026],[.255,.004]],.044,0,.008,0,.004);for(let i=0;i<9;i++)b.at(0,-.021,-.10-i*.0155).box(.047,.008,.007,.0015);
 // top rail with slots
 b.mt(2,...DARK);b.at(0,.0575,-.01).box(.020,.008,.51,.001);b.at(0,.062,-.01).box(.015,.004,.51,.0005);
 for(let i=0;i<44;i++)b.at(0,.0668,.238-i*.0115).box(.0225,.0065,.0062,.0012);
 // barrel, muzzle device
 b.mt(2,.06,.062,.066);const RZ=-Math.PI/2;b.at(0,.026,-.30,RZ).cyl(.0105,.11,28,.001);b.at(0,.026,-.272,RZ).cyl(.0165,.025,28,.002);
 const mz=[[.0105,0]];for(let i=0;i<5;i++){const y=.004+i*.012;mz.push([.0165,y],[.0178,y+.0012],[.0178,y+.007],[.0165,y+.0082],[.0125,y+.0085],[.0125,y+.0115]);}mz.push([.0165,.064],[.0178,.0655],[.0178,.074],[.0160,.076],[.0085,.076],[.0085,.03]);b.at(0,.026,-.335,RZ).lathe(mz,32);
 // side light with ringed head and cable
 b.mt(2,...DARK);b.at(-.036,.030,-.215,RZ).lathe([[0,-.045],[.009,-.045],[.0105,-.043],[.0105,.018],[.0115,.02],[.0115,.026],[.0145,.032],[.0155,.034],[.0155,.040],[.0142,.041],[.0142,.044],[.0155,.045],[.0155,.052],[.0142,.053],[.0142,.056],[.0155,.057],[.0155,.066],[.0142,.068],[.0128,.068],[.0128,.063],[0,.063]],28);
 b.mt(14,1,1,1);b.at(-.036,.030,-.2795,RZ).cyl(.0127,.001,24,.0002);
 b.mt(2,...POLY);b.at(-.031,.030,-.20).box(.012,.016,.024,.002);b.at().tube(curve([-.037,.033,-.172],[-.040,.046,-.15],[-.034,.052,-.12],[-.029,.049,-.09],[-.024,.056,-.07]).getPoints(26),.0021,8);b.at(-.022,.056,-.055).box(.010,.009,.036,.002);
 // charging handle
 b.mt(1,.62,.10,.03);b.at(-.038,.036,-.038).box(.022,.013,.018,.003);for(let i=0;i<4;i++)b.at(-.0495,.036,-.0445+i*.0045).box(.003,.0125,.0022,.0006);
 // grip, trigger, guard
 b.mt(2,...POLY);side([[-.045,-.026],[-.078,-.122],[-.040,-.130],[-.002,-.026]],.030,0,.004,0,.006);for(let i=0;i<10;i++)b.at(0,-.034-i*.0085,.026+i*.0028).box(.0325,.004,.030,.001);
 b.at().tube(curve([0,-.026,-.004],[0,-.052,-.012],[0,-.060,-.036],[0,-.050,-.064],[0,-.022,-.072]).getPoints(22),.0036,10);
 b.mt(2,.16,.16,.165);b.at().tube(curve([0,-.018,-.030],[0,-.032,-.026],[0,-.046,-.034]).getPoints(12),.0032,10);
 // selector, ejection port, bolt
 b.mt(2,.12,.12,.125);b.at(.030,.012,.175).box(.004,.022,.062,.0015);b.at(-.031,-.004,.03,0,0,Math.PI/2).cyl(.008,.006,20);b.at(-.035,-.004,.022,.5).box(.004,.006,.024,.0015);b.at(.031,-.004,.03,0,0,Math.PI/2).cyl(.008,.006,20);
 // folded stock along the left side
 b.mt(2,...DARK);b.at().tube(curve([-.036,-.020,.29],[-.040,-.022,.22],[-.040,-.022,.13],[-.036,-.018,.115]).getPoints(16),.0048,12);b.at().tube(curve([-.036,-.048,.29],[-.040,-.050,.22],[-.040,-.044,.15],[-.038,-.022,.12]).getPoints(18),.0048,12);b.at(-.037,-.034,.292).box(.014,.052,.012,.003);b.at(-.034,-.02,.115,0,0,Math.PI/2).cyl(.009,.02,20);
 for(let i=0;i<5;i++)b.at(-.0385,-.036,.16+i*.022,.5).box(.004,.028,.004,.001);
 // sling loop, tape wrap
 b.at(-.03,-.05,.26).tube(curve([0,0,-.008],[-.012,0,-.008],[-.014,0,0],[-.012,0,.008],[0,0,.008]).getPoints(16),.002,8);
 b.mt(12,.17,.145,.085);for(let i=0;i<3;i++)b.at(0,.0105,.093+i*.0072).box(.0600,.0735,.0066,.004);
 // sight: hood, base, knobs, screws
 b.mt(2,...DARK);b.at(0,.074,.015).box(.040,.012,.070,.003);b.at(0,.083,.015).box(.034,.010,.058,.002);
 for(const s of[-1,1]){b.at(s*.0255,.115,.005,0,0,0).ext([[-.0035,-.026],[-.0035,.016],[.0035,.022],[.0035,-.026]].map(([x,y])=>[x*s,y]),.044,.0012);b.at(s*.0185,.141,.005,0,0,-s*.78).box(.0205,.0062,.044,.0014);b.at(s*.0265,.092,.016,0,0,Math.PI/2).cyl(.0085,.010,24,.0015);for(let k=0;k<12;k++){const a=k/12*6.283;b.at(s*.0315,.092+Math.cos(a)*.0078,.016+Math.sin(a)*.0078,a,0,0).box(.004,.0016,.0025,.0004);}b.at(s*.0295,.122,.018,0,0,-s*Math.PI/2).screw(.003);b.at(s*.0295,.122,-.010,0,0,-s*Math.PI/2).screw(.003);b.at(s*.0205,.074,-.008,0,0,-s*Math.PI/2).screw(.0045);b.at(s*.0205,.074,.036,0,0,-s*Math.PI/2).screw(.0045);}
 b.at(0,.1475,.005).box(.028,.0062,.050,.0015);b.at(0,.0895,.005).box(.046,.006,.044,.0015);b.mt(1,.10,.10,.10);b.at(0,.092,.038).box(.022,.007,.012,.0015);
 b.mt(17,1,.1,.05);b.at(0,.117,-.009).plane(.0013,.0013);b.at(0,.117,-.0088).plane(.0001,.0001);
 R.glass=new B();R.glass.mt(14,1,1,1).at(0,.117,-.012,.06).plane(.048,.050).at(0,.117,.022,-.03).plane(.048,.050);
 // magazine with ribs (own mesh, it leaves the rifle on reload)
 const m=new B();m.mt(2,.055,.062,.045);for(let i=0;i<7;i++)m.at(0,-.010-i*.019,-.0006*i*i,.06*i*.55).box(.026,.0225,.058,.002);
 for(let i=0;i<6;i++)for(const s of[-1,1]){m.at(s*.0138,-.022-i*.019,-.0006*i*i,.06*i*.55).box(.003,.0045,.046,.0012);}for(const s of[-1,1])for(const z of[-.02,0,.02])m.at(s*.0138,-.066,-.004+z,.1).box(.0028,.092,.004,.001);
 m.mt(1,...SAND);m.at(0,-.136,-.022,.24).box(.031,.014,.066,.004);m.mt(9,.6,.3,.12);m.at(0,.003,.0,RZ).cyl(.0045,.03,12,.001);
 // hands
 const hand=(h,left)=>{h.mt(3,.034,.031,.029);const F=(pts,r)=>{const c=curve(...pts).getPoints(16);h.at().tube(c,r,12,t=>r*(1-.18*t)*(1+.10*Math.cos(t*18.8)));h.at(...pts.at(-1)).ball(r*.86,12);h.at(...pts[0]).ball(r*1.05,12);};return F;};
 const lh=new B();{const F=hand(lh);lh.at(-.012,-.052,0,.1,0,.35).ball(.043,24,.62);lh.at(-.022,-.060,.022,.4,0,.5).ball(.040,24,.75);
  for(let i=0;i<4;i++){const z=-.033+i*.0205,k=[.92,1,.97,.86][i];F([[.004,-.047,z],[.030,-.040,z-.002],[.0395*k,-.012,z-.003],[.034,.010*k,z-.003]],.0108);lh.mt(2,...POLY).at(.030,-.043,z-.002,0,0,.8).box(.020,.007,.016,.003);lh.mt(3,.034,.031,.029);}
  F([[-.034,-.048,.012],[-.044,-.020,-.006],[-.040,.004,-.026],[-.036,.013,-.040]],.0128);
  lh.mt(2,...POLY);lh.at(-.012,-.0785,0,.1,0,.3).box(.05,.008,.046,.003);
  // wrist and sleeve run back toward the elbow
  const S=curve([-.024,-.062,.030],[-.042,-.085,.075],[-.066,-.115,.13],[-.11,-.165,.25],[-.165,-.225,.42]).getPoints(64);
  lh.mt(3,.030,.028,.026).at().tube(S.slice(0,17),.034,24,t=>.031+.006*t+.0012*Math.sin(t*40));lh.mt(2,...POLY).at().tube(S.slice(13,17),.040,24);
  lh.mt(4,.05,.08,.14).at().tube(S.slice(16),.05,28,t=>.044+.022*t+.0032*Math.sin(t*46)+.0025*Math.sin(t*21+1)-(t<.03?.004:0));}
 const rh=new B();{const F=hand(rh);rh.at(.012,-.066,.040,.3,0,-.1).ball(.036,24,1.05);rh.at(.016,-.050,.062,.5,0,0).ball(.034,24,.9);
  for(let i=0;i<3;i++){const y=-.056-i*.0195;F([[.026,y,.030],[.024,y-.002,-.002+i*.004],[.002,y-.003,-.010+i*.004],[-.020,y-.002,.006+i*.004]],.0106);rh.mt(2,...POLY).at(.030,y,.012,0,.2,0).box(.007,.014,.020,.003);rh.mt(3,.034,.031,.029);}
  F([[.026,-.036,.030],[.024,-.032,.0],[.012,-.034,-.024],[.001,-.035,-.036]],.0100);F([[-.012,-.040,.062],[-.028,-.034,.046],[-.030,-.030,.024],[-.028,-.032,.008]],.0118);
  const S=curve([.020,-.070,.070],[.036,-.094,.115],[.060,-.13,.18],[.10,-.18,.30],[.15,-.23,.46]).getPoints(60);rh.mt(3,.030,.028,.026).at().tube(S.slice(0,15),.034,24,t=>.032+.005*t);rh.mt(2,...POLY).at().tube(S.slice(11,15),.040,24);rh.mt(4,.05,.08,.14).at().tube(S.slice(14),.05,28,t=>.044+.022*t+.003*Math.sin(t*44)+.002*Math.sin(t*19));}
 R.body=b;R.mag=m;R.lh=lh;R.rh=rh;
 // LEVEL 0: the toy version
 const z=new B();z.mt(0,.36,.29,.12).at(0,.0,.0).box(.06,.09,.50,0,true);z.mt(0,.10,.11,.15).at(0,.02,-.30).box(.035,.035,.14,0,true);z.mt(0,.95,.20,.01).at(0,.02,-.385).box(.052,.052,.045,0,true);z.mt(0,.11,.12,.16).at(0,.075,.02).box(.04,.05,.10,0,true);z.mt(0,.05,.05,.07).at(0,-.09,.05,.2).box(.035,.11,.05,0,true);z.at(-.01,-.07,-.17).box(.05,.06,.07,0,true);z.mt(0,.07,.17,.45).at(-.07,-.16,-.02,.55,-.35,0).box(.085,.085,.30,0,true);z.at(.05,-.17,.20,.5,.2,0).box(.085,.085,.30,0,true);R.toy=z;
 return R;}

// ---------- robots: 13 joints, 9 different parts. every part is its own piece, so they can break apart ----------
export function robotParts(){const A=[.045,.046,.050],D=[.05,.052,.055],P={},g=()=>new B(),Z=Math.PI/2;let b;
 P.pelvis=b=g();b.mt(10,...A).at(0,0,0).ext([[-.13,.05],[.13,.05],[.10,-.04],[.04,-.11],[-.04,-.11],[-.10,-.04]],.14,.010);b.mt(2,...D);b.at(0,-.02,0,0,0,Z).cyl(.045,.27,22,.006);b.at(0,.07,0).cyl(.05,.06,22,.005);for(const s of[-1,1])b.at(s*.07,.02,-.072,Z).screw(.010);
 P.torso=b=g();b.mt(2,...D);for(let i=0;i<5;i++)b.at(0,.03+i*.034,0).cyl(.052-.004*Math.abs(i-2),.024,20,.005);
 b.mt(10,...A).at(0,.33,0).ext([[-.20,.13],[.20,.13],[.225,.06],[.15,-.12],[.07,-.17],[-.07,-.17],[-.15,-.12],[-.225,.06]],.20,.018);
 b.at(0,.36,-.108).ext([[-.13,.07],[.13,.07],[.10,-.06],[.03,-.13],[-.03,-.13],[-.10,-.06]],.04,.010);b.at(0,.35,.12).box(.26,.24,.09,.014);for(let i=0;i<6;i++){b.mt(2,...D).at(0,.27+i*.032,.168).box(.18,.012,.02,.004);}
 for(const s of[-1,1]){b.mt(10,...A).at(s*.17,.475,0,0,0,-s*.25).box(.15,.045,.21,.014);b.mt(2,...D).at(s*.235,.42,0,0,0,Z).cyl(.052,.07,22,.007);b.mt(12,.02,.02,.02);b.at().tube(curve([s*.08,.20,-.09],[s*.12,.10,-.10],[s*.10,.02,-.07],[s*.05,-.02,-.02]).getPoints(14),.011,8);b.at().tube(curve([s*.10,.22,.08],[s*.14,.10,.10],[s*.10,.0,.06]).getPoints(14),.013,8);b.at().tube(curve([s*.09,.48,.09],[s*.11,.56,.07],[s*.05,.60,.03]).getPoints(12),.010,8);b.mt(2,.09,.09,.09);for(const y of[.40,.30])b.at(s*.10,y,-.128,-Z).screw(.010);}
 b.mt(2,...D).at(0,.51,0).cyl(.05,.05,20,.005);b.at(.14,.60,.12).cyl(.004,.30,8,.001);
 P.head=b=g();b.mt(2,...D).at(0,.02,0).cyl(.035,.09,18,.004);b.mt(10,...A).at(0,.13,0).ext([[-.075,.09],[.075,.09],[.095,.03],[.075,-.07],[.035,-.10],[-.035,-.10],[-.075,-.07],[-.095,.03]],.17,.014);b.at(0,.205,.01).box(.11,.03,.19,.010);b.at(0,.18,-.095,-.35).box(.15,.018,.05,.006);for(const s of[-1,1]){b.mt(2,...D).at(s*.095,.13,.01,0,0,Z).cyl(.038,.022,22,.004);b.mt(12,.02,.02,.02).at().tube(curve([s*.05,.05,.07],[s*.07,.0,.09],[s*.04,-.05,.07]).getPoints(10),.009,8);}
 b.mt(2,.03,.03,.032).at(0,.14,-.088,-Z).lathe([[.050,0],[.050,.016],[.044,.022],[.036,.022],[.034,.010]],28);b.mt(13,1,.05,.02).at(0,.14,-.098,-Z).ball(.034,18,.5);b.mt(2,...D).at(0,.05,-.085).box(.07,.022,.02,.005);
 const limb=(b,L,r,plate)=>{b.mt(2,...D).at(0,0,0,0,0,Z).cyl(r*1.25,r*2.1,22,.006);b.mt(2,.07,.072,.075).at(0,-L*.5,.01).cyl(r*.52,L*.9,16,.003);b.mt(10,...A).at(0,-L*.48,-.012,0,Z,0).ext([[r*1.05,L*.30],[r*.2,L*.36],[-r*.9,L*.24],[-r*.72,-L*.30],[r*.55,-L*.34],[r*.95,-L*.12]],r*plate,.008);b.mt(2,.12,.12,.12);for(const s of[-1,1]){b.at(s*r*plate/2,-L*.36,0,0,0,-s*Z).screw(.008);b.at(s*r*plate/2,-L*.6,0,0,0,-s*Z).screw(.008);}b.mt(2,.18,.18,.19).at(r*.5,-L*.5,r*.75,.06).cyl(.008,L*.66,10,.001);b.mt(12,.02,.02,.02).at().tube(curve([-r*.4,-.02,r*.7],[-r*.8,-L*.4,r*1.25],[-r*.3,-L*.92,r*.6]).getPoints(12),.008,8);return b;};
 P.uarm=limb(g(),.30,.047,1.5);
 P.farm=b=limb(g(),.29,.042,1.4);b.mt(2,...D).at(0,-.31,0).box(.06,.06,.07,.008);for(let i=0;i<3;i++)b.at(-.02+i*.02,-.37,-.012,-.2).box(.013,.08,.018,.004);b.at(.034,-.34,.02,0,0,.5).box(.012,.06,.016,.004);
 P.gun=b=limb(g(),.29,.042,1.4);b.mt(2,...D).at(0,-.34,0).box(.085,.16,.10,.010);b.mt(2,.06,.06,.062).at(0,-.52,-.01).lathe([[0,-.13],[.012,-.13],[.022,-.13],[.024,-.127],[.024,-.10],[.018,-.098],[.018,.10],[0,.10]],20);for(let i=0;i<6;i++)b.at(0,-.46-i*.022,-.01).cyl(.026,.010,18,.002);b.mt(5,.35,.05,.03).at(.05,-.33,.02).box(.03,.12,.07,.006);b.mt(12,.02,.02,.02).at().tube(curve([.05,-.28,.05],[.09,-.18,.06],[.05,-.05,.05]).getPoints(12),.010,8);
 P.thigh=limb(g(),.45,.062,1.6);
 P.shin=b=limb(g(),.43,.050,1.5);b.mt(10,...A).at(0,-.02,-.062,.1).box(.09,.12,.03,.010);b.mt(2,.18,.18,.19).at(0,-.25,.045,.05).cyl(.012,.26,12,.002);
 P.foot=b=g();b.mt(2,...D).at(0,0,0,0,0,Z).cyl(.040,.09,20,.005);b.mt(10,...A).at(0,-.045,-.045).box(.10,.05,.21,.012);b.mt(2,...D);for(const s of[-1,1])b.at(s*.028,-.052,-.165,.1).box(.042,.036,.08,.008);b.at(0,-.055,.075).box(.07,.030,.05,.007);
 const T={};b=T.torso=g();const red=[.62,.035,.02];b.mt(0,...red).at(0,.12,0).box(.62,.66,.56,0,true);b.mt(0,.85,.86,.92).at(0,.14,-.285).box(.38,.38,.02,0,true);b.mt(13,.015,.017,.03).at(0,.14,-.30).box(.15,.15,.02,0,true);b.mt(0,.03,.032,.05).at(0,.55,0).box(.045,.22,.045,0,true);b.mt(0,.92,.55,.02).at(0,.70,0).box(.13,.13,.13,0,true);for(const s of[-1,1])b.mt(0,.03,.032,.05).at(s*.37,.06,0).box(.12,.12,.12,0,true);
 b=T.thigh=g();b.mt(0,.03,.032,.05).at(0,-.22,0).box(.10,.48,.10,0,true);b=T.shin=g();b.mt(0,.03,.032,.05).at(0,-.20,0).box(.10,.46,.10,0,true);b=T.foot=g();b.mt(0,.025,.027,.04).at(0,-.02,-.03).box(.17,.12,.22,0,true);
 return{real:P,toy:T};}

// ---------- trees ----------
export function spruce(seed,H=9){const r=rng(seed),b=new B();b.mt(7,.10,.075,.06);const N=14,pts=[...Array(N+1)].map((_,i)=>V((r()-.5)*.04*i/3,H*i/N-.25,(r()-.5)*.04*i/3));b.at().tube(pts,.2,11,t=>.20*(1-t)**.85+.012+(t<.06?(.06-t)*2.4:0));
 for(let i=0;i<6;i++){const a=i/6*6.283+r();b.at().tube(curve([Math.cos(a)*.12,.32,Math.sin(a)*.12],[Math.cos(a)*.34,.04,Math.sin(a)*.34],[Math.cos(a)*.75,-.18,Math.sin(a)*.75]).getPoints(5),.06,6,t=>.075*(1-t*.75));}
 for(let i=0;i<9;i++){const a=r()*6.28,y=.7+r()*1.4,l=.3+r()*.5;b.at().tube([V(0,y,0),V(Math.cos(a)*l*.5,y-.05,Math.sin(a)*l*.5),V(Math.cos(a)*l,y-.18,Math.sin(a)*l)],.012,4,t=>.018*(1-t*.8));}
 const K=62;for(let i=0;i<K;i++){const t=i/K,y=1.25+(H-1.5)*t**.92,a=i*2.39996+r()*.5,L=(2.05*(1-t)**.82+.22)*(.78+r()*.4),dr=.30-.55*t+r()*.12;
  const dx=Math.cos(a),dz=Math.sin(a),P=s=>V(dx*L*s,y+L*(-dr*s-.10*Math.sin(s*3.1)+.20*s*s*s),dz*L*s);
  b.mt(7,.09,.07,.055).at().tube([P(0),P(.35),P(.72)],.02,4,q=>.024*(1-q*.8)*(.5+L*.4));
  b.mt(11,.03,.06,.03);const sx=-dz,sz=dx;
  const frond=(o,d,l,w,ao)=>{const n=V(-d.z,0,d.x).normalize().cross(d).normalize();if(n.y<0)n.negate();const s=V().crossVectors(d,n).normalize();const m=o.clone().addScaledVector(d,l*.55),e=o.clone().addScaledVector(d,l);m.y-=l*.03;e.y-=l*.12;
   const q=(c,k,u,v)=>[c.clone().addScaledVector(s,k).addScaledVector(n,-Math.abs(k)*.35),[u,v]];const c0=q(o,0,0,0),c1=q(m,0,0,.55),c2=q(e,0,0,1);
   for(const g of[-1,1]){const nn=n.clone().addScaledVector(s,g*.35).normalize(),a0=q(o,g*w*.65,g,0),a1=q(m,g*w,g,.55),a2=q(e,g*w*.25,g,1);this_quad(c0,a0,a1,c1,nn,ao);this_quad(c1,a1,a2,c2,nn,ao);}};
  const this_quad=(a,c,d,e,n,ao)=>b.quad(a[0],c[0],d[0],e[0],n,n,n,n,[ao,ao,ao,ao],[a[1],c[1],d[1],e[1]]);
  const T=L>1?6:L>.6?4:2;for(let k=0;k<T;k++){const s=.22+.70*k/T,o=P(s),l=L*(.52-.34*s)*(.85+r()*.3);for(const g of[-1,1]){const d=V(dx*.62+sx*g*.78,-.24-dr*.2,dz*.62+sz*g*.78).normalize();frond(o,d,l,.085+.03*L,.35+.65*s);}}
  const tip=P(1).sub(P(.62)),tl=tip.length();frond(P(.55),tip.normalize(),tl*1.25,.10,1);}
 return b;}
export function toyTree(){const b=new B();b.mt(0,.30,.13,.04).at(0,1.1,0).box(.34,2.6,.34,0,true);const g=new THREE.IcosahedronGeometry(1.75,1),p=g.attributes.position;b.mt(0,.035,.30,.055).at(0,3.6,0);for(let i=0;i<p.count;i+=3){const a=V().fromBufferAttribute(p,i),c=V().fromBufferAttribute(p,i+1),d=V().fromBufferAttribute(p,i+2),n=a.clone().add(c).add(d).normalize();b.tri(a,c,d,n,n,n);}return b;}
export function rock(seed,det=4){const r=rng(seed),b=new B(),g=new THREE.IcosahedronGeometry(1,det*4),p=g.attributes.position;const pl=[...Array(13)].map(()=>[V(r()-.5,r()-.4,r()-.5).normalize(),.58+r()*.32]),w=[...Array(7)].map(()=>[V(r()-.5,r()-.5,r()-.5).multiplyScalar(9),r()*6.28]);
 const f=v=>{const d=v.clone().normalize();let k=1.05;for(const[n,h]of pl){const q=d.dot(n);if(q>.05)k=Math.min(k,h/q);}for(const[n,o]of w)k+=.013*Math.sin(d.dot(n)+o);return d.multiplyScalar(k).multiply(V(1,.72,.9));};b.mt(8,.11,.112,.118);
 const nor=(d)=>{const t=Math.abs(d.y)<.9?V(0,1,0):V(1,0,0),u=t.cross(d).normalize(),v=d.clone().cross(u),e=.05;const o=f(d);return f(d.clone().addScaledVector(u,e)).sub(o).cross(f(d.clone().addScaledVector(v,e)).sub(o)).normalize();};
 b.at();for(let i=0;i<p.count;i+=3){const q=[0,1,2].map(k=>V().fromBufferAttribute(p,i+k).normalize());b.tri(...q.map(f),...q.map(nor));}return b;}
export function stalks(seed){const r=rng(seed),b=new B();b.mt(16,.30,.20,.09);for(let i=0;i<9;i++){const a=r()*6.28,h=.35+r()*.75,l=.12+r()*.3,x=(r()-.5)*.25,z=(r()-.5)*.25,c=Math.cos(a),s=Math.sin(a),w=.007;let q=null;for(let k=0;k<=4;k++){const t=k/4,o=V(x+c*l*t*t,h*t*(1-.15*t),z+s*l*t*t),e=[o.clone().add(V(-s*w*(1-t*.7),0,c*w*(1-t*.7))),o.clone().add(V(s*w*(1-t*.7),0,-c*w*(1-t*.7))),t];if(q){const n=V(c,.4,s).normalize();b.at().quad(q[0],q[1],e[1],e[0],n,n,n,n,[0,0,0,0],[[0,q[2]],[1,q[2]],[1,t],[0,t]]);}q=e;}
  if(i%2)for(let k=0;k<4;k++){const o=q[0],n=V(c,.4,s);b.tri(o.clone(),o.clone().add(V((r()-.5)*.05,-.05-r()*.07,(r()-.5)*.05)),o.clone().add(V((r()-.5)*.05,.05,(r()-.5)*.05)),n,n,n,0,0,0,[0,.8],[0,1],[1,1]);}}return b;}

// ---------- props of the cable-car station. returns detailed + toy meshes and colliders ----------
export function props(hAt,pathX,pathY,map){
 const b=new B(),t=new B(),C=[],r=rng(77),Z=Math.PI/2;const RED=[.33,.045,.03],GREY=[.3,.3,.3],YEL=[.55,.33,.03],RUST=[.20,.045,.025],tg=[.33,.34,.39];
 const place=(x,z,ry,f,y)=>{y=y??hAt(x,z);b.group(x,y,z,0,ry,0);t.group(x,y,z,0,ry,0);f();};
 const box=(x,z,ry,w,d,y0,y1)=>C.push({x,z,c:Math.cos(ry),s:Math.sin(ry),hw:w/2,hd:d/2,y0,y1});
 const cir=(x,z,rad,h)=>{const y=hAt(x,z);C.push({x,z,r:rad,y0:y-1,y1:y+h});};
 const container=(x,z,ry,col=RED)=>place(x,z,ry,()=>{const y=hAt(x,z);b.mt(5,...col);b.at(0,1.32,0).box(2.36,2.44,5.9,.03);for(const s of[-1,1]){for(let i=0;i<19;i++)b.at(s*1.2,1.32,-2.72+i*.302).box(.07,2.2,.15,.025);for(const zz of[-2.98,2.98]){b.at(s*1.18,1.32,zz).box(.16,2.62,.16,.02);b.at(0,s>0?2.58:.08,zz).box(2.4,.14,.16,.02);}b.at(s*1.18,2.58,0).box(.14,.12,5.9,.02);b.at(s*1.18,.08,0).box(.14,.14,5.9,.02);}
   for(let i=0;i<7;i++)b.at(-1.0+i*.333,1.32,-3.0).box(.16,2.2,.05,.02);
   for(const s of[-.55,.55]){b.mt(5,...col).at(s,1.32,3.0).box(1.04,2.3,.06,.015);b.mt(2,.14,.14,.14);for(const q of[-.25,.25]){b.at(s+q,1.32,3.07).cyl(.022,2.35,10,.004);b.at(s+q,1.1,3.10).box(.05,.05,.12,.01);for(const h of[.4,1.6,2.2])b.at(s+q,h,3.06).box(.12,.05,.05,.01);}}
   t.mt(0,...tg).at(0,1.3,0).box(2.5,2.6,6,0,true);box(x,z,ry,2.5,6.1,y-1,y+2.64);});
 const barrier=(x,z,ry)=>place(x,z,ry,()=>{const y=hAt(x,z);b.mt(6,...GREY).at(0,.42,0).ext([[-.32,-.44],[.32,-.44],[.30,-.28],[.14,-.02],[.11,.46],[-.11,.46],[-.14,-.02],[-.30,-.28]],2.4,.03);b.mt(2,.1,.1,.1);for(const s of[-.8,.8]){b.at(0,.90,s).tube(curve([0,-.05,-.09],[0,.05,-.07],[0,.05,.07],[0,-.05,.09]).getPoints(10),.012,8);}t.mt(0,...tg).at(0,.45,0).box(.55,.9,2.4,0,true);box(x,z,ry,.6,2.4,y-1,y+.9);});
 const barrel=(x,z,col,tip)=>place(x,z,r()*6,()=>{b.mt(5,...col).at(0,tip?.3:.44,0,tip?Z:0).lathe([[0,-.44],[.27,-.44],[.29,-.45],[.30,-.44],[.30,-.42],[.29,-.41],[.29,-.17],[.305,-.155],[.305,-.13],[.29,-.115],[.29,.115],[.305,.13],[.305,.155],[.29,.17],[.29,.41],[.30,.42],[.30,.44],[.29,.45],[.27,.44],[.27,.42],[0,.42]],28);t.mt(0,...tg).at(0,.45,0).box(.55,.9,.55,0,true);cir(x,z,.34,tip?.6:.9);});
 const crate=(x,z,ry,s,oy=0)=>place(x,z,ry,()=>{const y=hAt(x,z);b.mt(7,.17,.11,.06);for(let i=0;i<5;i++)for(const q of[-1,1]){b.at(q*s*.47,oy+s*(.1+i*.2),0).box(.03,s*.185,s*.94,.006);b.at(0,oy+s*(.1+i*.2),q*s*.47).box(s*.94,s*.185,.03,.006);}for(let i=0;i<5;i++)b.at(s*(-.4+i*.2),oy+s*.985,0).box(s*.185,.03,s*.98,.006);for(const q of[-1,1])for(const w of[-1,1]){b.at(q*s*.49,oy+s*.5,w*s*.49).box(.07,s,.07,.008);}for(const q of[-1,1])b.at(q*s*.5,oy+s*.5,0,.78).box(.025,.08,s*1.15,.006);t.mt(0,...tg).at(0,oy+s/2,0).box(s,s,s,0,true);if(!oy)box(x,z,ry,s,s,y-1,y+s);});
 const lattice=(H,w0,w1)=>{const L=9;const q=(k,i)=>{const w=(w0+(w1-w0)*i/L)/2;return V([-w,w,w,-w][k],H*i/L,[-w,-w,w,w][k]);};b.mt(5,...RUST).at();for(let k=0;k<4;k++){b.tube([q(k,0).add(V(0,-1,0)),q(k,L)],.075,6);for(let i=0;i<L;i++){b.tube([q(k,i),q((k+1)%4,i+1)],.032,5);b.tube([q((k+1)%4,i),q(k,i+1)],.032,5);b.tube([q(k,i+1),q((k+1)%4,i+1)],.035,5);}b.mt(6,...GREY).at(q(k,0).x,.05,q(k,0).z).box(.7,.7,.7,.04);b.mt(5,...RUST).at();}};
 const pylon=(x,z)=>place(x,z,0,()=>{lattice(15,2.6,1.1);b.at(0,15.1,0).box(5.6,.3,.5,.03);b.at(0,15.7,0).box(4.6,.16,.3,.02);for(const s of[-1,1])for(let i=0;i<5;i++)b.mt(2,.12,.12,.12).at(s*2.5,15.45,-.9+i*.45,0,0,Z).cyl(.19,.10,18,.02);b.mt(5,...RUST);for(const s of[-1,1])b.at(s*2.5,15.3,0).box(.12,.12,2.3,.02);t.mt(0,...tg).at(0,7.5,0).box(1.1,16,1.1,0,true);t.at(0,15.2,0).box(5,.6,.8,0,true);for(const a of[-1,1])for(const c of[-1,1])cir(x+a*1.3,z+c*1.3,.4,9);});
 // a solid block that is drawn, casts shadow and stops bullets: walls, floors, steps
 const solid=(x,z,ry,w,h,d,mat,col,y0=0,bv=.03)=>{const y=map.arena?1.8:hAt(x,z),q=y0?0:.9;b.group(x,y+y0,z,0,ry,0).mt(mat,...col).at(0,(h-q)/2,0).box(w,h+q,d,bv);t.group(x,y+y0,z,0,ry,0).mt(0,...tg).at(0,(h-q)/2,0).box(w,h+q,d,0,true);box(x,z,ry,w,d,y+y0-q,y+y0+h);};
 const sand=(x,z,ry,n=4)=>place(x,z,ry,()=>{const y=hAt(x,z);b.mt(4,.20,.17,.11);for(let k=0;k<4;k++)for(let i=0;i<n-(k%2);i++)b.at((r()-.5)*.05,.12+k*.23,(i-(n-1-(k%2))/2)*.62,0,(r()-.5)*.16,0).box(.46,.25,.64,.10);t.mt(0,...tg).at(0,.45,0).box(.46,.95,n*.62,0,true);box(x,z,ry,.5,n*.62,y-1,y+.94);});
 // both halves of an arena are the same, turned half a circle round the middle
 const two=f=>{for(const s of[1,-1])f((x,z)=>[x*s,-56+z*s],s>0?0:Math.PI);};
 // a flat-roofed house you can walk through; outside steps lead up to the roof
 const house=(p,x,z,ry,w,d,col,steps=1)=>{const H=2.9,T=.34,c=Math.cos(ry),s=Math.sin(ry),W=(lx,lz,ww,hh,dd,y0=0,m=6,k=col)=>{const[X,Z]=p(x+c*lx+s*lz,z-s*lx+c*lz);solid(X,Z,ry+(p(0,0)[0]===p(1,0)[0]?0:p(1,0)[0]<0?Math.PI:0),ww,hh,dd,m,k,y0);};
  const wood=[.15,.09,.045];
  for(const q of[-1,1]){ // long sides: a door on one end, a window on the other
   const g=q*w/2,a=-d/2+1.1,e=a+1.3,f=d/2-2.3,h=d/2-1.1;W(g,(-d/2+a)/2*1,T,H,a+d/2);W(g,(e+f)/2,T,H,f-e);W(g,(h+d/2)/2,T,H,d/2-h);W(g,(a+e)/2,T,H-2.15,1.3,2.15);W(g,(f+h)/2,T,1.0,1.2);W(g,(f+h)/2,T,H-2.1,1.2,2.1);
   W(g,(a+e)/2,T+.1,.12,1.5,2.1,7,wood);W(g,(f+h)/2,T+.14,.08,1.4,1.0,7,wood);}
  for(const q of[-1,1])W(0,q*(d/2-T/2),w-T,H,T);
  W(0,0,w+.5,.26,d+.5,H,6,col.map(v=>v*.85));for(let i=0;i<Math.floor(d/1.1);i++)for(const q of[-1,1]){const[X,Z]=p(x+c*q*(w/2+.42)+s*(-d/2+.7+i*1.1),z-s*q*(w/2+.42)+c*(-d/2+.7+i*1.1));b.group(X,1.8+H-.13,Z,0,ry,0).mt(7,...wood).at(0,0,0,0,0,Z0).cyl(.09,.5,10,.01);}
  for(const q of[-1,1])W(q*(w/2+.05),0,.24,.5,d+.3,H+.26);W(0,-d/2-.05,w+.2,.5,.24,H+.26);
  if(steps)for(let i=0;i<10;i++)W(-w/2+.4+i*.5,d/2+.62,.52,(i+1)*.316,1.1,0,6,col.map(v=>v*.9));};
 const Z0=Math.PI/2;
 if(map.arena){
  if(map.id==='yard'){const BL=[.06,.12,.17],YL=[.30,.20,.05],GR=[.07,.13,.08];
   two((p,a)=>{const K=(x,z,ry,c)=>container(...p(x,z),ry+a,c),R=(x,z,ry)=>barrier(...p(x,z),ry+a),Cx=(x,z,ry,s)=>crate(...p(x,z),ry+a,s);
    K(-20,17,0,RED);K(-17.2,17,0,BL);K(-9,20.5,Z,YL);K(9,15.5,Z,GR);K(20,19,.12,BL);K(-21,2.8,.05,YL);K(-10.5,7.2,Z,RED);K(14.5,5.4,0,RED);K(22.3,7,0,GR);
    R(0,18,Z);R(3.2,9.8,.3);R(-4.6,13.2,-.2);R(18.4,12.6,Z);R(-14.6,1.8,.1);R(8.6,2,.1);
    Cx(-14.6,12.6,.2,1.2);Cx(-13.3,12.9,.5,.8);Cx(5.2,16.0,.1,.8);Cx(17,8.6,.3,.85);Cx(12.6,2.9,.2,1.1);Cx(12.7,1.8,.6,.8);Cx(-6.6,5.2,.4,.85);
    barrel(...p(3.9,16.5),RED,0);barrel(...p(4.4,17.2),[.07,.12,.15],0);barrel(...p(-17,8.4),YL,0);barrel(...p(-16.3,8.9),RED,0);barrel(...p(20.4,2.4),RED,1);
    sand(...p(0,24.5),Z+a,6);sand(...p(-24,11),a,4);sand(...p(24.5,14),a,4);});
   // the tower in the middle: two flights of steps up to a covered platform
   const c=[.30,.30,.30],S=(x,z,w,h,d,y0=0,m=6,k=c)=>solid(x,-56+z,0,w,h,d,m,k,y0);
   for(const x of[-2.6,2.6])for(const z of[-2.6,2.6])S(x,z,.5,3.0,.5);S(0,0,6,.3,6,3.0);
   for(const s of[-1,1]){for(let i=0;i<11;i++)S(s*(3.55),s*(-5.3+i*.62)-0,1.1,(i+1)*.3,.64);S(s*2.95,s*-1.6,.14,.9,2.6,3.3,5,YEL);S(0,s*2.95,5.8,.9,.14,3.3,5,YEL);for(const z of[-2.7,2.7])S(s*2.7,z,.16,2.5,.16,3.3,5,RUST);}
   S(0,0,6.4,.14,6.4,5.8,5,[.12,.13,.14]);S(0,0,1.3,1,1.3,3.3,6,c);barrel(-1.2,-56.6,RED,0);barrel(1.2,-55.2,[.07,.12,.15],0);
  }else if(map.id==='village'){const A=[.36,.27,.18],Bc=[.42,.34,.25],Cc=[.30,.24,.18],ST=[.26,.25,.23];
   two((p,a)=>{house(p,-14,14,0,6.4,8.5,A);house(p,3,17.5,Z,5.8,7.6,Bc);house(p,17.5,10,0,6,8,Cc);house(p,-19,-1,0,5.4,6.6,Bc,0);
    const w=(x,z,ry,L,h=1.5)=>solid(...p(x,z),ry+a,.4,h,L,6,ST);
    w(-7.4,9.6,0,7);w(-9.2,6,Z,4);w(10.8,13.4,0,5,1.1);w(11.8,4.6,Z,4.4);w(-13,3.6,Z,5,1.1);w(24.5,1.5,0,6,1.2);w(9.6,24,Z,7,1.2);w(-22,23,Z,6);
    crate(...p(-9.8,15),.2+a,.9);crate(...p(-9.7,16.2),.5+a,.8);crate(...p(12.6,17),.4+a,1.0);crate(...p(6.6,5.6),.3+a,.85);crate(...p(-3.4,9.5),.7+a,.8);crate(...p(22.8,12),a,.9);
    barrel(...p(-2.2,13.6),RED,0);barrel(...p(13.8,3.8),[.07,.12,.15],0);barrel(...p(-15.8,4.4),RUST,0);sand(...p(-3.5,24.6),Z+a,5);sand(...p(4.4,1.7),.5+a,4);});
   // the well in the square
   place(0,-56,0,()=>{const y=1.8;b.mt(6,...ST).at(0,.35,0).lathe([[0,-1.2],[1.25,-1.2],[1.25,.42],[1.18,.5],[.95,.5],[.9,.42],[.9,-.5],[0,-.5]],28);b.mt(7,.15,.09,.045);for(const s of[-1,1])b.at(s*1.05,1.4,0).cyl(.08,2.4,10,.01);b.at(0,2.5,0,0,0,Z).cyl(.07,2.5,10,.01);b.mt(7,.15,.09,.045).at(0,1.75,0).cyl(.16,.34,14,.01);b.mt(2,.04,.04,.04).at(0,2.2,0).cyl(.012,.7,6,.001);t.mt(0,...tg).at(0,.4,0).box(2.2,.9,2.2,0,true);cir(0,-56,1.25,.85);},1.8);
  }else{const M1=[.44,.26,.14],M2=[.36,.21,.11],W=(p,a)=>(x,z,ry,w,h,d,y0=0,c=M1)=>solid(...p(x,z),ry+a,w,h,d,6,c,y0,.07);
   two((p,a)=>{const q=W(p,a);
    // broken walls of an old fort, a gate, columns, a raised terrace with steps
    q(-13,8,0,.8,3.2,7);q(-13,3.4,0,.8,1.6,2.4);q(-9.6,11.4,0,6,2.4,.8);q(-5.6,11.4,0,2,1.1,.8);q(9,7.5,0,.8,3.4,5);q(9,3.6,0,.8,1.3,2.8);q(13,10,0,8,2.7,.8);q(18.4,10,0,2.8,1.2,.8);
    q(-20,18,0,8,1.5,7,0,M2);for(let i=0;i<4;i++)q(-15.7+i*.5,18,0,.55,1.5-(i+1)*.3,2.6,0,M2);q(-22.6,14.9,0,2.8,1,.6,1.5);q(-18,14.9,0,2.2,1,.6,1.5);
    q(3.5,20.5,0,.9,4.2,.9);q(-1.5,20.5,0,.9,4.2,.9);q(1,20.5,0,6.4,.7,1.1,4.2);
    for(const[x,z,h]of[[17,18,3.6],[21,18,1.4],[17,22,2.2],[21,22,3.9],[-20,4,2.8],[-22.5,-2,1.3],[22,3.5,3.1]]){solid(...p(x,z),a,1.3,.3,1.3,6,M2,0);b.group(p(x,z)[0],1.8,p(x,z)[1]).mt(6,...M1).at(0,h/2,0).cyl(.42,h,24,.03);t.group(p(x,z)[0],1.8,p(x,z)[1]).mt(0,...tg).at(0,h/2,0).box(.8,h,.8,0,true);cir(...p(x,z),.45,h);}
    crate(...p(-15.4,9.6),.3+a,1);crate(...p(6.8,9),.2+a,.85);crate(...p(12.2,8.3),.5+a,.9);sand(...p(1,14.2),Z+a,5);sand(...p(-6,5),.4+a,4);sand(...p(15.6,3.6),Z-.3+a,4);sand(...p(23.6,13),a,4);
    barrel(...p(-8,9.9),RUST,0);barrel(...p(20,8.6),RED,1);});
   const q=(x,z,ry,w,h,d,y0=0,c=M2)=>solid(x,-56+z,ry,w,h,d,6,c,y0,.07);q(0,0,0,7,1.2,7);for(const s of[-1,1]){for(let i=0;i<3;i++)q(0,s*(3.75+i*.5),0,3,1.2-(i+1)*.3,.55);q(s*2.8,s*2.2,0,.8,2.6,2,1.2,M1);q(s*2.2,s*-2.8,0,2,1.1,.8,1.2,M1);}q(0,0,Math.PI/4,1.2,1.3,1.2,1.2,M1);
  }
  b.group();t.group();return{real:b,toy:t,C};
 }
 const PY=[[12.5,26],[14.5,-38],[13,-101],[20,-168]];PY.forEach(p=>pylon(...p));
 b.group().mt(2,.04,.04,.042);for(let i=0;i<PY.length-1;i++)for(const s of[-2.5,2.5]){const[a,c]=[PY[i],PY[i+1]],ya=hAt(...a)+15.62,yc=hAt(...c)+15.62;b.at().tube([...Array(22)].map((_,k)=>{const q=k/21;return V(a[0]+(c[0]-a[0])*q+s,ya+(yc-ya)*q-3.2*4*q*(1-q),a[1]+(c[1]-a[1])*q);}),.035,5);}
 // cable cabins
 for(const[q,s,i]of[[.42,-2.5,1],[.62,2.5,0]]){const a=PY[i],c=PY[i+1],x=a[0]+(c[0]-a[0])*q+s,z=a[1]+(c[1]-a[1])*q,y=hAt(...a)+15.62+(hAt(...c)-hAt(...a))*q-3.2*4*q*(1-q);place(x,z,0,()=>{b.mt(5,...RED).at(0,-2.6,0).box(1.5,1.7,2.1,.14);b.mt(2,.03,.035,.04).at(0,-2.35,0).box(1.54,.7,1.8,.05);b.at(0,-2.35,0).box(1.2,.7,2.14,.05);b.mt(2,.1,.1,.1).at(0,-.9,0).box(.10,1.9,.14,.02);b.at(0,0,0).box(.16,.2,.8,.03);t.mt(0,...tg).at(0,-2.6,0).box(1.5,1.7,2.1,0,true);},y);}
 // frame gate over the road
 const gate=z=>{const x=pathX(z),y=hAt(x,z);place(x,z,0,()=>{b.mt(5,...RUST);for(const s of[-1,1]){b.at(s*4.4,2,0).box(.26,5,.26,.02);b.at(s*4.4,2,.0).box(.36,.12,.36,.02);b.at(s*4,3.9,0,0,0,s*.78).box(.12,1.2,.12,.015);}b.at(0,4.5,0).cyl(.0001,.0001,3);for(const q of[4.35,4.72])b.at(0,q,0,0,0,Z).cyl(.13,9.6,18,.01);for(let i=0;i<12;i++)b.at(-4.1+i*.75,4.53,0,0,0,i%2?.7:-.7).box(.05,.5,.05,.006);b.mt(5,...YEL).at(-1.2,3.95,.02).box(1.5,.55,.05,.01);t.mt(0,...tg);for(const s of[-1,1])t.at(s*4.4,2,0).box(.6,5.2,.6,0,true);t.at(0,4.6,0).box(9.4,.5,.5,0,true);},y);for(const s of[-1,1])cir(x+s*4.4,z,.32,5);};gate(-30);gate(-84);
 // bunker
 const bk=(x,z,ry)=>place(x,z,ry,()=>{const y=hAt(x,z);b.mt(6,...GREY).at(0,1.5,0).ext([[-3.6,-2.4],[3.6,-2.4],[3.2,1.35],[2.6,1.7],[-2.6,1.7],[-3.2,1.35]],8,.08);b.at(0,3.4,0).box(6.2,.35,8.6,.06);b.mt(6,.2,.2,.2);b.mt(2,.02,.02,.022).at(-3.36,1.9,1.2,0,0,-.1).box(.12,.36,2.2,.02);b.mt(5,.13,.15,.13).at(-3.42,1.0,-2,0,0,-.1).box(.10,2.1,1.1,.02);for(const q of[.4,1,1.6])b.mt(2,.1,.1,.1).at(-3.50,q,-1.6,0,0,-.1).box(.05,.06,.3,.01);b.mt(6,...GREY);for(const q of[-3.6,0,3.6])b.at(-3.35,1.4,q,0,0,.0).ext([[-.7,-1.7],[.2,-1.7],[.2,1.6],[-.1,1.6]],.45,.03);
   b.mt(5,.4,.4,.4).at(1,4.0,-2.6).cyl(.07,1.2,12,.01);b.at(1,4.9,-2.6,1.0,.6).lathe([[0,0],[.5,.09],[.9,.32],[1.12,.6],[1.14,.6],[.92,.29],[.5,.05],[0,-.05]],30,true);b.at(1,4.9,-2.6,1.0,.6).tube([V(0,0,0),V(0,.8,0)],.025,6);t.mt(0,...tg).at(0,1.7,0).box(6.8,3.7,8,0,true);box(x,z,ry,7.2,8.4,y-1,y+3.6);});
 bk(17.5,-22,.12);bk(-15.5,-72,Math.PI-.1);
 container(9.6,-14,.35);container(-9.5,-34,-.2,[.06,.12,.17]);container(11.0,-54,-.15);container(4.5,-64,1.35,[.30,.20,.05]);container(-6.5,-92,.5);container(12.2,-94,.1,[.06,.12,.17]);container(-11.5,-6,.1,[.30,.20,.05]);
 [[3.6,-20,.2],[-3.2,-26,.5],[6.2,-41,-.4],[-2.2,-48,1.2],[-8,-54,.1],[5.4,-77,1.0],[-2.6,-80,-.2],[3.5,-101,1.4],[-9,-106,.3],[-4.5,-6,.1],[1.0,-108,1.7]].forEach(q=>barrier(...q));
 [[7,-19.5],[7.7,-20.1],[-5.6,-41],[-5.1,-41.6],[8,-70],[8.6,-69.4],[-10.4,-88],[1.8,-60]].forEach((q,i)=>barrel(...q,i%3?RED:[.07,.12,.15],i%4===3));
 [[-6.2,-17,.3,1.1],[-6.4,-18.4,.1,1.0],[9.4,-46,.5,1.2],[-11,-61,.2,1.1],[-9.8,-61.4,.6,.9],[7.6,-88,.3,1.2],[-3.4,-98,.8,1.0]].forEach(q=>crate(...q));crate(-6.25,-17.05,.6,.8,1.1);crate(9.4,-46,.1,.8,1.2);
 // yellow railing on the drop side
 for(let z=6;z>-118;z-=3){const x=pathX(z)-19.5,z2=z-3,x2=pathX(z2)-19.5,y=hAt(x,z),y2=hAt(x2,z2);if(Math.sin(z*7.1)>.86)continue;b.group().mt(5,...YEL).at(x,y+.5,z).cyl(.04,1.3,10,.005);b.at();for(const h of[1.08,.6])b.tube([V(x,y+h,z),V(x2,y2+h,z2)],.032,8);t.group().mt(0,...tg).at(x,y+.5,z).box(.14,1.2,.14,0,true);}
 // poles and lamps
 let last=null;for(let i=0;i<5;i++){const z=2-i*29,x=pathX(z)-13.8+Math.sin(i*3)*.8,y=hAt(x,z);place(x,z,0,()=>{b.mt(7,.09,.07,.055).at(0,3.6,0,.02*Math.sin(i*5),0,.03*Math.cos(i*3)).cyl(.13,8.6,14,.02,.10);b.at(0,7.2,0).box(2.0,.13,.13,.015);b.mt(5,.4,.4,.38);for(const s of[-.85,-.3,.3,.85])b.at(s,7.35,0).lathe([[.02,-.08],[.05,-.06],[.05,-.03],[.03,-.02],[.05,0],[.03,.03],[.0,.06]],12);t.mt(0,...tg).at(0,3.6,0).box(.4,8.6,.4,0,true);});cir(x,z,.22,8);if(last)for(const s of[-.85,-.3,.3,.85]){b.group().mt(2,.03,.03,.03).at().tube([...Array(12)].map((_,k)=>{const q=k/11;return V(last[0]+(x-last[0])*q+s,last[1]+(y-last[1])*q+7.4-3.6*q*(1-q),last[2]+(z-last[2])*q);}),.012,4);}last=[x,y,z];}
 [[5.6,-10],[-5.2,-66],[6.6,-104]].forEach(([dx,z],i)=>{const x=pathX(z)+dx;place(x,z,i===1?Math.PI:0,()=>{b.mt(5,...RUST).at(0,2.9,0).cyl(.08,6.4,14,.01,.055);b.at().tube(curve([0,6.0,0],[-.3,6.5,0],[-1.0,6.6,0],[-1.7,6.4,0]).getPoints(14),.045,8);b.at(-1.8,6.32,0,0,0,.15).box(.6,.12,.24,.03);t.mt(0,...tg).at(0,3,0).box(.3,6.5,.3,0,true);});cir(x,z,.16,6);});
 b.group();t.group();return{real:b,toy:t,C};}
