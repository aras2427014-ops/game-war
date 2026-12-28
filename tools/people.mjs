// Turns Microsoft Rocketbox soldiers (MIT licence) into people.js.
// npm i --no-save assimpjs meshoptimizer; python3 tools/people_tex.py <src> <tmp>; node tools/people.mjs <src> <tmp>
// <src> holds the .fbx and .tga files of the avatars below, from github.com/microsoft/Microsoft-Rocketbox (Assets/Avatars/Professions).
import fs from 'fs';import path from 'path';import {createRequire} from 'module';
const[src,tmp]=process.argv.slice(2),need=createRequire(process.env.NODE_LIBS?path.join(process.env.NODE_LIBS,'x.js'):import.meta.url);
const ajs=await need('assimpjs')(),{MeshoptSimplifier:MS}=need('meshoptimizer');await MS.ready;
const WHO=[['Military_Male_03',1.82],['Military_Male_01',1.84],['Military_Male_04',1.80],['Military_Female_01',1.74]];
const T0=7000,T1=1900; // triangles near and far
// where each picture sits in the 1024 atlas, see people_tex.py
const AT={body:[0,0,640,640,1],head:[640,0,384,384,0],helmet:[640,384,384,256,2],equipment:[0,640,768,384,3]};
const mul=(a,b)=>{const r=Array(16).fill(0);for(let i=0;i<4;i++)for(let j=0;j<4;j++)for(let k=0;k<4;k++)r[i*4+j]+=a[i*4+k]*b[k*4+j];return r;};
const ap=(m,p,w=1)=>[0,1,2].map(i=>m[i*4]*p[0]+m[i*4+1]*p[1]+m[i*4+2]*p[2]+m[i*4+3]*w);
const rotm=(ax,a)=>{const c=Math.cos(a),s=Math.sin(a);return ax==='z'?[c,-s,0,0,s,c,0,0,0,0,1,0,0,0,0,1]:ax==='y'?[c,0,s,0,0,1,0,0,-s,0,c,0,0,0,0,1]:[1,0,0,0,0,c,-s,0,0,s,c,0,0,0,0,1];};
const sub=(a,b)=>a.map((x,i)=>x-b[i]),len=a=>Math.hypot(...a),nrm=a=>a.map(x=>x/(len(a)||1)),dot=(a,b)=>a.reduce((s,x,i)=>s+x*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
// the player's own arms: the same soldier, all the detail, the trigger finger straighter
const out=[];let own;
for(const[f,H,mine]of[...WHO,['Military_Male_01',1.84,1]]){const l=new ajs.FileList();l.AddFile(f+'.fbx',new Uint8Array(fs.readFileSync(path.join(src,f+'.fbx'))));const j=JSON.parse(new TextDecoder().decode(ajs.ConvertFileList(l,'assjson').GetFile(0).GetContent()));
 const G={},curl=process.env.CURL?+process.env.CURL:.85;const walk=(n,M)=>{let L=n.transformation;const m=/^Bip01 ([LR]) Finger(\d)(\d?)$/.exec(n.name);
  if(m){const thumb=m[2]==='0';const c=mine?(m[1]==='R'?(m[2]==='1'?.42:1):.80):curl;L=mul(L,rotm('z',thumb?.25:m[3]?c*1.1:c*.8));}
  const g=mul(M,L);G[n.name]=g;(n.children||[]).forEach(c=>walk(c,g));};walk(j.rootnode,[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
 // vertices in the resting pose, fingers bent around a grip
 const P=[],N=[],U=[],PT=[],BW=[],I=[];
 for(const m of j.meshes){const part=j.materials[m.materialindex].properties.find(p=>p.key==='?mat.name').value.split('_').slice(1).join('_'),A=AT[part];if(!A)continue;const o=P.length,nv=m.vertices.length/3,w=Array.from({length:nv},()=>[]);
  m.bones.forEach(b=>{const M=mul(G[b.name],b.offsetmatrix);b.weights.forEach(([v,x])=>w[v].push([b.name,x,M]));});
  for(let v=0;v<nv;v++){const p=m.vertices.slice(v*3,v*3+3),n=m.normals.slice(v*3,v*3+3);let a=[0,0,0],b=[0,0,0],t=0;for(const[,x,M]of w[v]){const q=ap(M,p),r=ap(M,n,0);for(let i=0;i<3;i++){a[i]+=q[i]*x;b[i]+=r[i]*x;}t+=x;}
   P.push(a.map(x=>x/t));N.push(nrm(b));U.push([(A[0]+m.texturecoords[0][v*2]*A[2])/1024,(A[1]+(1-m.texturecoords[0][v*2+1])*A[3])/1024]);PT.push(A[4]);BW.push(w[v].map(q=>[q[0],q[1]/t]));}
  for(const q of m.faces)I.push(o+q[0],o+q[1],o+q[2]);}
 // to game space: metres, y up, looking along -z
 const J=n=>{const g=G['Bip01 '+n];return[g[3],g[7],g[11]];};const up=nrm(sub(J('Head'),J('Pelvis'))).map(Math.round),rt=nrm(sub(J('R UpperArm'),J('L UpperArm'))).map(Math.round),bk=cross(rt,up);let lo=1e9,hi=-1e9;for(const p of P){const y=dot(p,up);lo=Math.min(lo,y);hi=Math.max(hi,y);}const s=H/(hi-lo),c0=J('Pelvis');
 const g=p=>[dot(sub(p,c0),rt)*s,(dot(p,up)-lo)*s,dot(sub(p,c0),bk)*s],gn=n=>[dot(n,rt),dot(n,up),dot(n,bk)];const X=P.map(g),Y=N.map(gn),Q=n=>g(J(n));
 // our 15 joints: where they sit and which way they point (bone along -y, back along z)
 const fr=(o,to)=>{if(!to)return[o,[1,0,0],[0,1,0],[0,0,1]];const y=nrm(sub(o,to)),z=nrm(sub([0,0,1],y.map(q=>q*y[2])));return[o,cross(y,z),y,z];};
 const k=[fr(Q('Pelvis')),fr(Q('Spine1')),fr(Q('Head')),...['L','R'].flatMap(q=>[fr(Q(q+' UpperArm'),Q(q+' Forearm')),fr(Q(q+' Forearm'),Q(q+' Hand'))]),...['L','R'].flatMap(q=>[fr(Q(q+' Thigh'),Q(q+' Calf')),fr(Q(q+' Calf'),Q(q+' Foot')),fr(Q(q+' Foot'))]),...['L','R'].map(q=>fr(Q(q+' Hand'),Q(q+' Finger2')))];
 const mp=n=>{n=n.replace('Bip01 ','');const q=n[0]==='R'&&n[1]===' '?1:0;if(/UpperArm/.test(n))return[[3+q*2,1]];if(/Forearm/.test(n))return[[4+q*2,1]];if(/Hand|Finger/.test(n))return[[13+q,1]];if(/Thigh/.test(n))return[[7+q*3,1]];if(/Calf/.test(n))return[[8+q*3,1]];if(/Foot|Toe/.test(n)&&n!=='Footsteps')return[[9+q*3,1]];if(n==='Pelvis')return[[0,1]];if(n==='Spine')return[[0,.5],[1,.5]];if(/Spine|Clavicle/.test(n))return[[1,1]];if(n==='Neck')return[[1,.5],[2,.5]];return[[2,1]];};
 const W=BW.map(b=>{const m=new Map();for(const[n,x]of b)for(const[i,y]of mp(n))m.set(i,(m.get(i)||0)+x*y);let a=[...m].sort((p,q)=>q[1]-p[1]).slice(0,4);const t=a.reduce((s,q)=>s+q[1],0);a=a.map(q=>[q[0],Math.round(q[1]/t*255)]);a[0][1]+=255-a.reduce((s,q)=>s+q[1],0);while(a.length<4)a.push([0,0]);return a;});
 // how far along the upper arm: for the coloured band
 const band=X.map((p,i)=>{let b=0;for(const q of[3,5]){const w=W[i].filter(z=>z[0]===q).reduce((a,z)=>a+z[1],0);if(W[i].some(z=>(z[0]===q+1||z[0]===(q===3?13:14))&&z[1]>90))b=255;else if(w>110)b=Math.max(1,Math.min(255,Math.round(dot(sub(k[q][0],p),k[q][2])*600)));}return b;});
 if(mine){const ok=v=>W[v].reduce((s,q)=>s+([3,4,5,6,13,14].includes(q[0])?q[1]:0),0)>200,t=[];for(let i=0;i<I.length;i+=3)if(ok(I[i])&&ok(I[i+1])&&ok(I[i+2]))t.push(I[i],I[i+1],I[i+2]);I.length=0;for(const x of t)I.push(x);}
 // fewer triangles
 const fp=new Float32Array(X.flat()),fa=new Float32Array(X.flatMap((_,i)=>[...Y[i],U[i][0],U[i][1]]));const simp=(ix,t,e)=>MS.simplifyWithAttributes(ix,fp,3,fa,5,[.4,.4,.4,1.5,1.5],null,t*3,e,[])[0];
 const i0=(mine?new Uint32Array(I):simp(new Uint32Array(I),T0,.03)),i1=mine?new Uint32Array(0):simp(i0,T1,.09),mapV=new Map();const re=ix=>Uint16Array.from(ix,v=>{if(!mapV.has(v))mapV.set(v,mapV.size);return mapV.get(v);});const a0=re(i0),a1=re(i1),vs=[...mapV.keys()];
 const b64=(a)=>Buffer.from(a.buffer,a.byteOffset,a.byteLength).toString('base64'),r4=a=>a.map(x=>+x.toFixed(4));
 const rec={h:H,j:k.map(q=>q.flatMap(r4)),p:b64(Int16Array.from(vs.flatMap(v=>X[v].map(x=>Math.round(x*1e4))))),n:b64(Int8Array.from(vs.flatMap(v=>[...Y[v].map(x=>Math.round(x*127)),PT[v]]))),u:b64(Uint16Array.from(vs.flatMap(v=>U[v].map(x=>Math.round(Math.min(1,Math.max(0,x))*65535))))),b:b64(Uint8Array.from(vs.flatMap(v=>W[v].map(q=>q[0])))),w:b64(Uint8Array.from(vs.flatMap(v=>W[v].map(q=>q[1])))),a:b64(Uint8Array.from(vs.map(v=>band[v]))),i:b64(a0),l:b64(a1)};
 if(mine)own=rec;else out.push({...rec,c:fs.readFileSync(path.join(tmp,f+'_c.webp')).toString('base64'),t:fs.readFileSync(path.join(tmp,f+'_n.webp')).toString('base64')});
 console.log(f,'verts',vs.length,'tris',a0.length/3,a1.length/3,'up',up,'right',rt,'joints',k.map(q=>q[0].map(x=>x.toFixed(2)).join()).join(' | '));}
const lic=fs.readFileSync(new URL('../LICENSE-rocketbox.md',import.meta.url),'utf8').trim();fs.writeFileSync(new URL('../people.js',import.meta.url),`/*\n${lic}\n*/\n// Generated by tools/people.mjs. Avatars: Microsoft Rocketbox, Copyright (c) 2020 Microsoft, MIT licence (see LICENSE-rocketbox.md).\nexport const PEOPLE=${JSON.stringify(out)};\nexport const HANDS=${JSON.stringify(own)};\n`);console.log('people.js',fs.statSync(new URL('../people.js',import.meta.url)).size);
